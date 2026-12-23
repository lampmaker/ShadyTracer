//======================================================================================================================
// VIEWPORT -- the picture for building a scene in, not for judging its light (0.next; the user, 2026-12-23: a very fast
// render method, no noise, for visualisation and scene building; the light matters less). renderMode 4 (quality.js).
//
// NOT A PATH TRACER. Sketch looks much like this and is one: its camera rays go through the whole wavefront chain, every
// iteration of it, and its rays are jittered at random. Here a pixel is one ray, the same ray every time, and a frame is
// three kernels, run once:
//
//   prog_viewport_march     how far the ray goes, on the scene's distance alone (scene_api.js FOLD_DIST). Two stages of
//                           one kernel: a CONE for every tile of VIEW_TILE x VIEW_TILE pixels, marched as far as nothing
//                           is near any ray in it, then every pixel's own ray from there;
//   prog_viewport_surface   what is there: the normal, the material's own colour, its glow. The full scene, once a pixel;
//   prog_viewport_shade     the picture: a fixed light (Sketch's three, at Sketch's level), corners darkened, edges drawn.
//                           It holds no scene, so it is compiled once and costs the same for every scene.
//
// NO RANDOM NUMBER ANYWHERE. The first frame after a change is whole: each ray through its pixel's centre. If nothing
// moves, VIEW_SAMPLES - 1 more follow at fixed places inside the pixel (a Halton sequence), averaged for smooth edges, and
// then no more are traced (raytrace_main.js viewportFrame): the frame only shows the picture again.
//
// WHAT IT LEAVES OUT: the scene's lights and environment (a plain background), shadows, reflections, everything seen
// THROUGH something -- glass and mirrors are paint of their own colour -- the haze, ray warps and the camera's lens.
//
// THE CORNERS ARE DARKENED FROM THE PICTURE'S OWN DEPTH, not by asking the scene for distances along the normal. That is
// the usual way with distance fields and it was not possible here: in the render copy a node farther than its bounding
// box's margin answers with its box's distance (builder/codegen.js), so every box would have thrown a dark halo -- what
// the step cache's cells showed (wavefront.js prog_stepcache_fill). The copy without boxes costs more to ask.
//======================================================================================================================

import { sceneCompute } from './images.js'
import { SCENE_PRELUDE_GIVEN, SCENE_PRELUDE_GIVEN_DIST, normalAtHitWGSL } from './scene_api.js'
import { ComputeUniformTypes, computeUniformTypes, sceneConstantsWGSL } from './uniforms.schema.js'

/** Whether settings ask for the Viewport's kernels: it is the mode, or the one a full picture is moved in. */
export const wantsViewport = u => (u?.renderMode | 0) === 4 || ((u?.moveFast | 0) !== 0 && (u?.moveMode | 0) === 4)

export const VIEW_TILE = 8                 // pixels a side of the tile one cone is marched for
export const VIEW_SAMPLES = 16             // samples until the picture is finished
export const VIEW_WG = 8                   // threads a workgroup, each way
/* A SUBMISSION'S ROWS. Windows resets the GPU when one submission runs about 2 s (raytrace_main.js NO SUBMIT LONG ENOUGH
   TO BE KILLED), and a heavy scene's whole march is one dispatch here. So the rows go in bands, a submission each: this
   many while nothing is known about the scene's time, then as many as keep one at about VIEW_BAND_MS. */
export const VIEW_BANDS_UNTIMED = 16, VIEW_BANDS_MAX = 64, VIEW_BAND_MS = 100
export const viewportBands = ms => ms == null ? VIEW_BANDS_UNTIMED : Math.min(VIEW_BANDS_MAX, Math.max(1, Math.ceil(ms / VIEW_BAND_MS)))

/** Words of the depth buffer: a depth a pixel, then a cone's start a tile. */
export const viewportHitWords = (w, h) => w * h + Math.ceil(w / VIEW_TILE) * Math.ceil(h / VIEW_TILE)
/** Bytes of the surface buffer: two vec4 a pixel (normal and whether it glows; colour, or the glow's luminance). */
export const VIEW_SURFACE_BYTES = 32

const halton = (i, b) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b) } return r }
/** Where in its pixel the n-th sample's ray goes, from the centre, in pixels: the first through the centre itself. */
export const viewportJitter = n => n % VIEW_SAMPLES === 0 ? [0, 0]
    : [halton(n % VIEW_SAMPLES, 2) - 0.5, halton(n % VIEW_SAMPLES, 3) - 0.5]

/* The viewport's own uniforms, beside the engine's:
     viewCtl  the march's stage (0 the cones, 1 the pixels), the band's first row, the row after its last, edges drawn
     viewAt   the sample's place in its pixel (x, y) and its number since the picture started */
const VIEW_UNIFORMS = { viewCtl: 'vec4<u32>', viewAt: 'vec4<f32>' }

const VIEW_RAY_WGSL = /*wgsl*/`
struct ViewRay { o: vec3<f32>, d: vec3<f32>, }
/* THE RAY THROUGH A POINT OF THE PICTURE, in pixels from its corner: genrays.js's, with no lens and no random place */
fn viewRay(p: vec2<f32>) -> ViewRay {
    let xy = p / vec2<f32>(UB.res) * 2.0 - vec2<f32>(1.0);
    let x = xy.x * UB.invProjection[0][0];
    let y = xy.y * UB.invProjection[1][1];
    let right = UB.invView[0].xyz;
    let up = UB.invView[1].xyz;
    let fwd = UB.invView[2].xyz;
    if (UB.camtype == 0u) { return ViewRay(UB.camPos.xyz, normalize(right * x + up * y - fwd)); }
    return ViewRay(UB.camPos.xyz + right * x + up * y, -fwd);
}
fn viewPixelRay(px: vec2<u32>) -> ViewRay { return viewRay(vec2<f32>(px) + vec2<f32>(0.5) + UB.viewAt.xy); }
// half a pixel's size at a distance of 1 (perspective) or anywhere (orthographic)
fn viewHalfPixel() -> vec2<f32> { return abs(vec2<f32>(UB.invProjection[0][0], UB.invProjection[1][1])) / vec2<f32>(UB.res); }
fn viewTilesX() -> u32 { return (UB.res.x + ${VIEW_TILE - 1}u) / ${VIEW_TILE}u; }
`

/* THE MARCH. ONE SCENE CALL for both stages, in one loop: every call is a whole copy of the scene once inlined.
   THE CONE: the rays of a tile start together (or r0 apart, orthographic) and part by k a metre, so at s along them all
   are within r0 + k s of the middle one. The scene's distance d at t says a ball of radius d there is empty, so every ray
   is clear to the s where (s - t) + r0 + k s = d: s = (t + d - r0) / (1 + k). It stops where that gains less than the
   cone's own width, or where the middle ray itself would stop, and hands the pixels its last s -- never past a surface any
   of them could meet. k is the largest a tile has: two unit vectors differ by no more than the unnormalised ones they
   were made from, whose length is 1 at least; half a pixel more, for the sample's place in its pixel. */
export let prog_viewport_march = async (WG, scene) =>
    await sceneCompute(WG, scene, `${SCENE_PRELUDE_GIVEN_DIST}${sceneConstantsWGSL(scene)}${scene.wgsl}${VIEW_RAY_WGSL}`,
        /*wgsl*/`
            let cones = UB.viewCtl.x == 0u;
            let px = vec2<u32>(gid.x, gid.y + UB.viewCtl.y);
            let tiles = UB.res.x * UB.res.y;
            var at = tiles + px.x + px.y * viewTilesX();
            var vr: ViewRay;
            var t = 0.0;
            var r0 = 0.0;
            var k = 0.0;
            if (cones) {
                if (any(px * ${VIEW_TILE}u >= UB.res)) { return; }
                vr = viewRay((vec2<f32>(px) + vec2<f32>(0.5)) * ${VIEW_TILE}.0);
                let wide = length(viewHalfPixel()) * ${VIEW_TILE + 1}.0;
                if (UB.camtype == 0u) { k = wide; } else { r0 = wide; }
            } else {
                if (px.x >= UB.res.x || px.y >= UB.viewCtl.z) { return; }
                vr = viewPixelRay(px);
                t = viewHit[tiles + px.x / ${VIEW_TILE}u + (px.y / ${VIEW_TILE}u) * viewTilesX()];
                at = px.x + px.y * UB.res.x;
            }
            var ray = newRay(vr.o, vr.d, VEC4(1.0), 1.0);
            var found = false;
            for (var i = 0u; i < noUnroll(UB.maxiter); i++) {
                ray.pos = vr.o + vr.d * t;
                let d = abs(sceneAt(ray, false).s.w);
                // the renderer's own ends of a ray (wavefront.js prog_march): on a surface, too far, out of the scene
                if (d < marchTol(ray.pos)) { found = true; break; }
                if (t > 1000.0 || (dot(ray.pos, vr.d) > 0.0 && dot(ray.pos, ray.pos) > UB.envRadius * UB.envRadius)) { break; }
                if (cones) {
                    let next = (t + d * UB.stepscale - r0) / (1.0 + k);
                    if (next - t <= r0 + k * t) { t = max(t, next); break; }
                    t = next;
                } else { t += d * UB.stepscale; }
            }
            // a ray out of steps found nothing: the background, never a surface it did not reach
            viewHit[at] = select(-1.0, t, cones || found);
        `,
        { ...computeUniformTypes(scene.uniforms), ...VIEW_UNIFORMS },
        { viewHit: 'array<f32>', ...(scene.resources || {}) },
        { async: true, wg: [VIEW_WG, VIEW_WG, 1] }
    )

/* WHAT IS THERE: prog_surface's questions (wavefront.js) without the medium beyond, which nothing here asks -- the hit
   itself, its normal (the scene's own, else three differences from a base), the material, and the material again once its
   own point is captured where it reads one. One scene call and one material call, in one loop, for the same reason. */
export let prog_viewport_surface = async (WG, scene) =>
    await sceneCompute(WG, scene, `${SCENE_PRELUDE_GIVEN}${sceneConstantsWGSL(scene)}${scene.wgsl}${normalAtHitWGSL(scene.wgsl)}${VIEW_RAY_WGSL}`,
        /*wgsl*/`
            let px = vec2<u32>(gid.x, gid.y + UB.viewCtl.y);
            if (px.x >= UB.res.x || px.y >= UB.viewCtl.z) { return; }
            let i = px.x + px.y * UB.res.x;
            let t = viewHit[i];
            if (t < 0.0) { return; }
            let vr = viewPixelRay(px);
            let ray = newRay(vr.o + vr.d * t, vr.d, VEC4(1.0), 1.0);
            const Q_MATERIAL: u32 = 3u;     // 0-2 are the normal's differences
            const Q_CAPTURE: u32 = 4u;
            const Q_HIT: u32 = 5u;
            var q = Q_HIT;
            var hit: Hit;
            var n = VEC3(0.0);
            var g = VEC3(0.0);
            var base = 0.0;
            var based = !NORMAL_AT_HIT;     // whether the differences' base is the hit's own value (prog_surface, base)
            // at most 8: the hit, the base, three differences, the material, its capture's trip, and one to spare
            for (var trip = 0u; trip < noUnroll(8u); trip++) {
                if (q != Q_MATERIAL) {
                    var look = ray;
                    if (q < 3u && based) { look.pos = ray.pos + VEC3(f32(q == 0u), f32(q == 1u), f32(q == 2u)) * normalTol(ray.pos); }
                    NORMAL_LOOK = q < 3u;
                    let h = sceneAt(look, q == Q_CAPTURE);
                    NORMAL_LOOK = false;
                    if (q == Q_HIT) {
                        hit = h;
                        base = h.s.w;
                        n = h.s.xyz;
                        q = select(0u, Q_MATERIAL, length(n) > 0.0);
                        if (q == Q_MATERIAL) { n = normalize(n); }
                        continue;
                    }
                    if (q < 3u) {
                        if (!based) { base = h.s.w; based = true; continue; }
                        g[q] = h.s.w - base;
                        q = q + 1u;
                        if (q == 3u) { n = select(-vr.d, normalize(g), length(g) > 0.0); }
                        continue;
                    }
                }
                // the hit as the renderer asks about it (scene_api.js pathFacing): the normal turned out of what we are in
                var asked = hit;
                asked.s = VEC4(select(n, -n, hit.s.w < 0.0), hit.s.w);
                LOCAL_WANTED = false;
                let m = materialAt(asked, false);
                if (LOCAL_WANTED && !LOCAL_READY) { q = Q_CAPTURE; continue; }
                let glows = max(m.emissive.x, max(m.emissive.y, m.emissive.z)) > 0.0;
                // for the light, a normal turned to the eye
                viewSurface[2u * i] = VEC4(select(n, -n, dot(n, vr.d) > 0.0), select(0.0, 1.0, glows));
                viewSurface[2u * i + 1u] = VEC4(select(clamp(m.baseColor, VEC3(0.0), VEC3(1.0)), m.emissive, glows), 0.0);
                break;
            }
        `,
        { ...computeUniformTypes(scene.uniforms), ...VIEW_UNIFORMS },
        { viewHit: 'array<f32>', viewSurface: 'array<vec4<f32>>', ...(scene.resources || {}) },
        { async: true, wg: [VIEW_WG, VIEW_WG, 1] }
    )

/* THE PICTURE, into the accumulation the display, the meter and the saves read (resolve's layout: the mean, and how many
   samples are in it).
   THE LIGHT: Sketch's shares (materials_pbr.js SKETCH_HEAD, SKETCH_TOP, SKETCH_FILL) of Sketch's level, so an exposure set
   for the scene suits both.
   THE CORNERS: VIEW_TAPS places round the pixel, on a spiral, the same for every pixel of a sample and turned from one
   sample to the next. What stands above the surface there, near enough, takes light away.
   THE EDGES, one pixel wide: where the next pixel is farther by a step (its point is off this surface's plane AND this
   point off its plane, so a floor seen at a glancing angle is no edge), or nothing; and, fainter, where the surface turns
   sharply without a step -- asked of two of the four neighbours, or both sides of a crease would draw it. */
export const VIEW_TAPS = 12
export let prog_viewport_shade = async WG =>
    await WG.makeCompute(/*wgsl*/`${VIEW_RAY_WGSL}
struct ViewPoint { p: vec3<f32>, n: vec3<f32>, t: f32, }
fn viewPoint(px: vec2<i32>) -> ViewPoint {
    let q = vec2<u32>(clamp(px, vec2<i32>(0), vec2<i32>(UB.res) - vec2<i32>(1)));
    let i = q.x + q.y * UB.res.x;
    let vr = viewPixelRay(q);
    let t = viewHit[i];
    return ViewPoint(vr.o + vr.d * t, viewSurface[2u * i].xyz, t);
}
`,
        /*wgsl*/`
            if (gid.x >= UB.res.x || gid.y >= UB.res.y) { return; }
            let i = gid.x + gid.y * UB.res.x;
            let me = viewPoint(vec2<i32>(gid.xy));
            var c = vec3<f32>(0.35 * UB.sketchE / 3.14159265);          // the background
            if (me.t >= 0.0) {
                let s0 = viewSurface[2u * i];
                c = viewSurface[2u * i + 1u].xyz;
                // a pixel's size at this point
                let size = 2.0 * viewHalfPixel().y * select(1.0, me.t, UB.camtype == 0u);
                if (s0.w == 0.0) {
                    let reach = max(4.0, 0.06 * f32(UB.res.y));
                    var dark = 0.0;
                    for (var a = 0u; a < ${VIEW_TAPS}u; a++) {
                        let turn = 2.39996323 * (f32(a) + 0.5 + UB.viewAt.z * ${VIEW_TAPS}.0);
                        let off = reach * sqrt((f32(a) + 0.5) / ${VIEW_TAPS}.0) * vec2<f32>(cos(turn), sin(turn));
                        let to = vec2<i32>(gid.xy) + vec2<i32>(round(off));
                        if (any(to < vec2<i32>(0)) || any(to >= vec2<i32>(UB.res))) { continue; }
                        let there = viewPoint(to);
                        if (there.t < 0.0) { continue; }
                        let v = there.p - me.p;
                        let l = length(v);
                        if (l <= 0.0) { continue; }
                        let near = max(0.0, 1.0 - l / (1.5 * reach * size));
                        dark += max(0.0, dot(v, me.n) / l - 0.1) * near;
                    }
                    let open = clamp(1.0 - 2.5 * dark / ${VIEW_TAPS}.0, 0.0, 1.0);
                    let view = viewPixelRay(gid.xy).d;
                    let light = 0.6 * max(0.0, -dot(me.n, view)) + 0.25 * max(0.0, me.n.z) + 0.15;
                    c = c * (light * open * UB.sketchE / 3.14159265);
                }
                if (UB.viewCtl.w != 0u) {
                    var line = 1.0;
                    for (var e = 0u; e < 4u; e++) {
                        let by = select(vec2<i32>(0, select(1, -1, e == 3u)), vec2<i32>(select(1, -1, e == 2u), 0), e % 2u == 0u);
                        let to = vec2<i32>(gid.xy) + by;
                        if (any(to < vec2<i32>(0)) || any(to >= vec2<i32>(UB.res))) { continue; }
                        let there = viewPoint(to);
                        if (there.t < 0.0) { line = min(line, 0.25); continue; }
                        let v = there.p - me.p;
                        let off = min(abs(dot(v, me.n)), abs(dot(v, there.n)));
                        if (off > 3.0 * size) { if (there.t > me.t) { line = min(line, 0.25); } }
                        else if (e < 2u && dot(me.n, there.n) < 0.8) { line = min(line, 0.55); }
                    }
                    if (s0.w == 0.0) { c = c * line; }
                }
            }
            let had = f32(min(accumulation_u32[4u * i + 3u], u32(UB.viewAt.z)));
            let old = vec3<f32>(bitcast<f32>(accumulation_u32[4u * i]), bitcast<f32>(accumulation_u32[4u * i + 1u]), bitcast<f32>(accumulation_u32[4u * i + 2u]));
            if (had > 0.0) { c = (old * had + c) / (had + 1.0); }
            accumulation_u32[4u * i] = bitcast<u32>(c.x);
            accumulation_u32[4u * i + 1u] = bitcast<u32>(c.y);
            accumulation_u32[4u * i + 2u] = bitcast<u32>(c.z);
            accumulation_u32[4u * i + 3u] = u32(had) + 1u;
            // the error bar (prog_resolve): none, these samples are not drawn at random
            moments[2u * i] = 0.0;
            moments[2u * i + 1u] = 1.0 / (had + 1.0);
        `,
        { ...ComputeUniformTypes, ...VIEW_UNIFORMS },
        { viewHit: 'array<f32>', viewSurface: 'array<vec4<f32>>', accumulation_u32: 'array<u32>', moments: 'array<f32>' },
        { async: true, wg: [VIEW_WG, VIEW_WG, 1] }
    )
