//======================================================================================================================
// THE VIEWPORT ON A REAL WEBGPU (core/viewport.js, raytrace_main.js viewportFrame; 0.next). Run:
//   node lib/pathtracer/core/test/viewport.gpu.mjs
//
// OPTIONAL, AND LOUD ABOUT IT, as sppm.gpu.mjs is: the `webgpu` package and a Vulkan driver (lavapipe), or it says so and
// passes. VIEWPORT_SHOTS=<dir> writes each scene's picture there as a .ppm, to look at.
//
//   - WHERE THE RAYS END, a sphere and a box on a floor by hand, every pixel's depth against the closed form, perspective
//     and orthographic, at the centre and at a later sample's place -- so no cone carried a ray past a surface;
//   - THE CONES CHANGE NOTHING BUT THE STEPS, on scenes of the builder: the same rays marched from the eye;
//   - NO NOISE: the picture twice from other seeds, bit for bit; in one submission or in bands of rows, bit for bit;
//   - IT ENDS: VIEW_SAMPLES samples of the live loop's frames, then none, the picture untouched; a reset starts it again;
//   - THE PICTURE: a floor's middle is even, an outline is dark, a corner is darker than the open floor, a lamp glows.
// Never a time (CLAUDE.md): what it costs is Tests > viewport-cost's to say, on a real card.
//======================================================================================================================
import { readFileSync, writeFileSync } from 'node:fs'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
import { Buffer } from 'node:buffer'
import { pathToFileURL } from 'node:url'

let webgpu = null
try { webgpu = await import('webgpu') } catch {
    try { webgpu = await import(pathToFileURL(join(execSync('npm root -g').toString().trim(), 'webgpu/index.js')).href) } catch { }
}
if (!webgpu) { console.log('(viewport GPU check SKIPPED: no webgpu package. npm i -g webgpu to get it, and a Vulkan driver: lavapipe in a container.)'); process.exit(0) }

const M = await import('../../../../builder/model.js')
const { generate } = await import('../../../../builder/codegen.js')
const { CAMERAS, BENCH_FILES, benchUrl } = await import('../../../../bench/index.js')
const { WEBGPU } = await import('../../../tinywebgpu/src/tinywebgpu.js')
const V = await import('../viewport.js')
const U = await import('../uniforms.schema.js')
const { derive, LUMA } = await import('../photometry.js')
const { effective } = await import('../../quality.js')
const { RAYTRACER } = await import('../raytrace_main.js')
const { rayThrough } = await import('../genrays.js')
const { CAMERA } = await import('../../../camera.js')
const { engineCamera } = await import('../units.js')
const { defines, TOKENS, SHORT_TOKENS } = await import('../../../wgsl_shorthand.js')

Object.assign(globalThis, webgpu.globals)
let WG = null
try {
    globalThis.__dawn ??= webgpu.create([])
    WG = WEBGPU()
    await WG.init(0, { features: ['timestamp-query'] }, globalThis.__dawn)      // for the passes' times, best effort
    WG.defines = defines(TOKENS, SHORT_TOKENS)
} catch (e) {
    console.log(`(viewport GPU check SKIPPED: no WebGPU device -- ${e?.message ?? e}. In a container, apt-get install mesa-vulkan-drivers.)`)
    process.exit(0)
}
let pass = 0, fail = 0
const ok = (name, cond, extra = '') => { if (cond) { pass++; return } fail++; console.log(`FAIL  ${name}${extra ? '\n      ' + extra : ''}`) }
const quietly = async f => { const w = console.warn, l = console.log, i = console.info
    console.warn = console.log = console.info = () => { }; try { return await f() } finally { console.warn = w; console.log = l; console.info = i } }

const W = 160, H = 120
const target = WG.device.createTexture({ size: [W, H], format: WG.format, usage: GPUTextureUsage.RENDER_ATTACHMENT }).createView()
const flat = v => v && typeof v === 'object' ? (Array.isArray(v) ? v : Object.values(v)) : v
const camOf = (o, camtype = 0) => {
    const RAD = Math.PI / 180, az = o.azimuth * RAD, el = (90 - o.elevation) * RAD
    const cam = CAMERA({ aspect: W / H, fov: o.fov ?? 40, up: [0, 0, 1] })
    if (camtype) cam.set({ camtype, dimensions: 3 })
    cam.setPose({ pos: [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)].map((d, k) => o.target[k] + o.distance * d), target: o.target, up: [0, 0, 1] })
    return cam
}
const bagFor = (scene, cam, camtype = 0, over = {}) => {
    const v = effective({ ...U.defaultUniformValues(), envMode: 0, autoExposure: 0, renderMode: 4, ...over })
    const derived = derive(v, { unit: scene.unit, extent: scene.extent, envRadius: scene.envRadius })
    const EC = engineCamera({ ...cam.getUniforms(), camLens: [0, 1, 0, 0] }, camtype, derived.sceneUnit)
    return Object.fromEntries(Object.entries({
        ...Object.fromEntries(Object.entries(scene.uniforms || {}).map(([k, u]) => [k, flat(u.def)])),
        ...Object.fromEntries(Object.entries(v).map(([k, x]) => [k, U.uniformToGPU(x, U.UniformSpec[k]?.type)])),
        ...derived, invView: EC.invView, invProjection: EC.invProjection, camPos: EC.camPos, camLens: EC.camLens, camtype })
        .filter(([k]) => k in U.ComputeUniformTypes || k in U.UniformSpec || k in (scene.uniforms || {})))
}
const make = async (scene, bag) => {
    const Q = { w: W, h: H, resetframecount: 1 }
    const R = RAYTRACER(WG, null, Q, scene)
    R.hud = () => { }
    R.kernelOptions = R.kernelOptionsOf(bag)
    await quietly(() => R.init())
    const frame = async (reset = false, count = 1, slice = true) => {
        Q.resetframecount = reset ? 1 : 0
        await quietly(() => R.trace(Q, bag, count, target, { slice }))
        Q.resetframecount = 0
        await WG.device.queue.onSubmittedWorkDone()
    }
    return { R, Q, frame, depths: async () => (await R.viewHit.r(W * H * 4, 0, Float32Array)).slice(),
             bits: async () => (await R.accumulation_u32.r(W * H * 16, 0, Uint32Array)).slice() }
}
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i])
const lumOf = bits => { const f = new Float32Array(bits.buffer); return Array.from({ length: W * H }, (_, i) => LUMA[0] * f[4 * i] + LUMA[1] * f[4 * i + 1] + LUMA[2] * f[4 * i + 2]) }
const shot = (name, bits, white) => {
    if (!process.env.VIEWPORT_SHOTS) return
    const f = new Float32Array(bits.buffer), out = Buffer.alloc(3 * W * H)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++)
        out[3 * (x + (H - 1 - y) * W) + c] = Math.round(255 * Math.min(1, Math.max(0, f[4 * (x + y * W) + c] / white)) ** (1 / 2.2))
    writeFileSync(join(process.env.VIEWPORT_SHOTS, `${name}.ppm`), Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), out]))
}

/*----------------------------------------------------------------------------------------------------------------------
  A SPHERE, A BOX AND A LAMP ON A FLOOR, by hand
----------------------------------------------------------------------------------------------------------------------*/
const S = { c: [-0.5, 0, 0.45], r: 0.45 }, B = { c: [0.6, 0.2, 0.3], h: [0.3, 0.3, 0.3] }, L = { c: [0.1, -0.9, 0.15], r: 0.15 }
const v3 = a => `VEC3(${a.map(x => x.toFixed(4)).join(', ')})`
const byHand = {
    id: 'viewport-hand', title: 'viewport-hand', unit: 'm', extent: 3, envRadius: 8, uniforms: {},
    wgsl: /*wgsl*/`
fn getMaterial2(C: Hit, checkInside: bool) -> Material2 {
    let idx = select(C.m, C.a, checkInside);
    var m = makeDefaultMaterial();
    if (idx == 1u) { m = makeDiffuse(vec3<f32>(0.6, 0.6, 0.6), 1.0); }
    if (idx == 2u) { m = makeDiffuse(vec3<f32>(0.8, 0.3, 0.2), 1.0); }
    if (idx == 3u) { m = makeGlassSmooth(vec3<f32>(0.5, 0.7, 0.9), 1.5); }
    if (idx == 4u) { m = makeDiffuse(vec3<f32>(0.0), 1.0); m.emissive = vec3<f32>(5000.0, 4000.0, 3000.0); }
    return m;
}
fn handBox(p: VEC3, h: VEC3) -> FLOAT { let q = abs(p) - h; return length(max(q, VEC3(0.0))) + min(max(q.x, max(q.y, q.z)), 0.0); }
fn SDF(r: Ray) -> Hit {
    var C = emptyHit(r);
    C = add_new(C, Nplane(r.pos), 1u);
    C = add_new(C, Nsphere(r.pos - ${v3(S.c)}, ${S.r}), 2u);
    C = add_new(C, VEC4(0.0, 0.0, 0.0, handBox(r.pos - ${v3(B.c)}, ${v3(B.h)})), 3u);
    C = add_new(C, Nsphere(r.pos - ${v3(L.c)}, ${L.r}), 4u);
    return C;
}`,
}
const sphere = (o, d, s) => { const p = o.map((x, k) => x - s.c[k]), b = p[0] * d[0] + p[1] * d[1] + p[2] * d[2], D = b * b - (p[0] ** 2 + p[1] ** 2 + p[2] ** 2 - s.r ** 2); return D < 0 ? Infinity : -b - Math.sqrt(D) }
const box = (o, d) => { let a = -Infinity, b = Infinity; for (let k = 0; k < 3; k++) { const x = (B.c[k] - B.h[k] - o[k]) / d[k], y = (B.c[k] + B.h[k] - o[k]) / d[k]; a = Math.max(a, Math.min(x, y)); b = Math.min(b, Math.max(x, y)) } return a <= b && a > 0 ? a : Infinity }
// the nearest of them along a ray, and by how much a miss of a rounded edge could be a hair's
const closed = (o, d) => { const f = d[2] < 0 ? -o[2] / d[2] : Infinity
    const t = Math.min(f, sphere(o, d, S), sphere(o, d, L), box(o, d)); return Math.hypot(...o.map((x, k) => x + d[k] * t)) > 8 + 1e-3 ? Infinity : t }
const orbit = { azimuth: -60, elevation: 62, distance: 4, target: [0, 0, 0.3], fov: 45 }
for (const camtype of [0, 1]) {
    const name = camtype ? 'orthographic' : 'perspective'
    const bag = bagFor(byHand, camOf(orbit, camtype), camtype)
    const P = await make(byHand, bag)
    for (let n = 0; n < 4; n++) {
        await P.frame(n === 0)
        const t = await P.depths(), j = V.viewportJitter(n)
        let bad = 0, edge = 0, hits = 0, past = 0
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            const at = (a, b) => rayThrough((x + 0.5 + j[0] + a) / W * 2 - 1, (y + 0.5 + j[1] + b) / H * 2 - 1, bag, camtype)
            const r = at(0, 0), want = closed(r.o, r.d), got = t[x + y * W] < 0 ? Infinity : t[x + y * W]
            if (want < Infinity) hits++
            if (got === want || Math.abs(got - want) < 0.01 * want) continue
            // a ray grazing an edge may stop on it within the tolerance: only where the closed form changes a tenth of a pixel away
            const near = [[0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]].map(([a, b]) => { const q = at(a, b); return closed(q.o, q.d) })
            if (near.some(w => !(Math.abs(w - want) < 0.01 * want))) edge++
            else { bad++; if (got > want) past++ }
        }
        ok(`${name}, sample ${n}: every pixel's depth the closed form's`, bad === 0 && hits > W * H / 3 && edge < 60, `${bad} wrong (${past} past the surface), ${edge} at an edge, ${hits} hits`)
    }
    if (camtype) continue

    // no noise, and no band to be seen
    await P.frame(true)
    const one = await P.bits(), px = W * H
    const Q2 = await make(byHand, bag)
    Q2.R._viewPxMs = 1000 / px                         // a second a sample: ten bands
    await Q2.frame(true)
    ok('the first frame again, from another renderer and in bands of rows: bit for bit', same(one, await Q2.bits()))
    ok('...and the bands were ten', V.viewportBands(1000) === 10 && V.viewportBands(null) === V.VIEW_BANDS_UNTIMED && V.viewportBands(1) === 1)
    ok('the first frame is whole: one sample at every pixel', one.every((x, i) => i % 4 !== 3 || x === 1))

    const lum = lumOf(one), depth = await P.depths()
    const E = bag.sketchE / Math.PI
    shot('hand-1', one, E)
    const pixelOf = p => {                               // where a point is in the picture: the nearest ray, by brute force
        let best = null
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            const r = rayThrough((x + 0.5) / W * 2 - 1, (y + 0.5) / H * 2 - 1, bag, 0), q = p.map((a, k) => a - r.o[k])
            const s = q[0] * r.d[0] + q[1] * r.d[1] + q[2] * r.d[2], m = Math.hypot(...q.map((a, k) => a - s * r.d[k]))
            if (!best || m < best.m) best = { m, x, y }
        }
        return best
    }
    const lumAt = p => { const q = pixelOf(p); return lum[q.x + q.y * W] }
    const open = lumAt([0, -1.6, 0]), corner = lumAt([-0.2, -0.33, 0])
    ok('the corner where the sphere stands on the floor is darker than the open floor', corner < 0.93 * open, `${corner / E} against ${open / E}`)
    { const a = [lumAt([-0.3, -1.6, 0]), open, lumAt([0.3, -1.6, 0])]; ok('the open floor is even but for the headlight\'s angle: no line, no pattern', Math.max(...a) / Math.min(...a) < 1.08, a.join(' ')) }
    ok('the lamp shows its own luminance', Math.abs(lumAt([0.1, -0.95, 0.2]) / (5000 * LUMA[0] + 4000 * LUMA[1] + 3000 * LUMA[2]) - 1) < 1e-3, String(lumAt([0.1, -0.95, 0.2])))
    /* the outline: down the sphere's middle column, its topmost pixel is an edge -- a third or less of the one below it */
    const col = pixelOf([-0.5, 0, 0.85]).x
    let top = H - 1; while (top > 0 && !(sphere(rayThrough((col + 0.5) / W * 2 - 1, (top + 0.5) / H * 2 - 1, bag, 0).o, rayThrough((col + 0.5) / W * 2 - 1, (top + 0.5) / H * 2 - 1, bag, 0).d, S) < Infinity)) top--
    ok('the sphere\'s outline is one dark pixel', lum[col + top * W] < 0.45 * lum[col + (top - 2) * W] && depth[col + top * W] > 0, `${lum[col + top * W]} over ${lum[col + (top - 2) * W]}`)
    const N = await make(byHand, { ...bag, viewLines: 0 })
    await N.frame(true)
    const bare = lumOf(await N.bits())
    ok('...and not with the edge lines off, everything else the same', bare[col + top * W] > 0.6 * bare[col + (top - 2) * W]
        && lum.every((x, i) => x === bare[i] || x < bare[i]))

    // it ends
    for (let k = 1; k < V.VIEW_SAMPLES; k++) await P.frame(false, 5)
    const done = await P.bits()
    ok('a frame of the live loop is one sample however many are asked: VIEW_SAMPLES of them after as many frames', done[3] === V.VIEW_SAMPLES && P.R.sampled === 1, `${done[3]}`)
    await P.frame(); await P.frame()
    ok('...then none, the picture untouched', P.R.sampled === 0 && same(done, await P.bits()))
    shot('hand-16', done, E)
    await P.frame(true)
    ok('...and a reset starts it again, from the same first frame', P.R.sampled === 1 && same(one, await P.bits()))
    await P.frame(true, V.VIEW_SAMPLES, false)
    ok('a save asks for as many at once and gets the same picture', same(done, await P.bits()))
    const D = done.map((x, i) => i % 4 === 3 ? 0 : x), F = new Float32Array(D.buffer)
    ok('every value finite and none negative', F.every(x => Number.isFinite(x) && x >= 0))

    // ITS PASSES TIMED AS THE BENCH ASKS (tests.js measureBench): each under its own name, the count one sample's
    if (P.R.timeKernels(true)) {
        await P.frame(true, 1, false)
        const kt = await P.R.kernelTimes()
        P.R.timeKernels(false)
        ok('its passes timed by name, the shade once, a march more than surfaces (the cones)', kt?.count?.viewport_shade === 1 && kt.count.viewport_surface >= 1
            && kt.count.viewport_march === kt.count.viewport_surface + 1, JSON.stringify(kt?.count))
        ok('...and the picture is the untimed one', same(one, await P.bits()))
    } else console.log('(no timestamp-query on this device: the passes\' times not checked)')

    // BACK TO THE PATH TRACER AND IN AGAIN: neither's state left in the other's
    bag.renderMode = 0
    await P.frame(true, 1, false)
    ok('Standard after it traces', (await P.bits()).some((x, i) => i % 4 === 3 && x === 1) && P.R.budget > 0)
    bag.renderMode = 4
    await P.frame(true)
    ok('...and the Viewport after that is itself, bit for bit', same(one, await P.bits()))
}

/*----------------------------------------------------------------------------------------------------------------------
  SCENES OF THE BUILDER: the rays from the cones' starts against the same rays from the eye
----------------------------------------------------------------------------------------------------------------------*/
for (const key of ['showcase', 'materials', 'dichroics']) {
    const doc = M.parse(readFileSync(benchUrl(BENCH_FILES[key]), 'utf8'))
    const data = key === 'materials'                              // one of them as data, as the page edits
    const scene = generate(...M.generateArgs(doc, { id: 'built', data }))
    if (data) scene.buffers = await scene.init(WG)
    const bag = bagFor(scene, camOf(CAMERAS[key]))
    const P = await make(scene, bag)
    await P.frame(true)
    const from = await P.depths(), all = await P.R.viewHit.r((W * H + 300) * 4, 0, Float32Array)
    shot(key, await P.bits(), bag.sketchE / Math.PI)
    P.R.viewHit.clear()
    const lines = [1, 0, H, 0]
    P.R.prog_viewport_march.uniforms = { viewCtl: lines, viewAt: [0, 0, 0, 0] }
    P.R.prog_viewport_march.dispatch(Math.ceil(W / V.VIEW_WG), Math.ceil(H / V.VIEW_WG), 1)
    const eye = await P.depths()
    const started = all.slice(W * H, W * H + 300).filter(x => x > 0).length
    let bad = 0, hits = 0
    for (let i = 0; i < W * H; i++) { if (eye[i] >= 0) hits++; if ((eye[i] < 0) !== (from[i] < 0) || (eye[i] >= 0 && Math.abs(from[i] - eye[i]) > 2e-3 * eye[i])) bad++ }
    ok(`${key}${data ? ', as data' : ''}: the cones move no hit (a ray grazing an edge may fall either way: 1 in 1000)`, bad <= W * H / 1000 && hits > W * H / 10, `${bad} of ${hits}`)
    ok(`${key}: the cones got somewhere`, started > 250, `${started} of 300 tiles`)
}
console.log(`viewport on the GPU: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
