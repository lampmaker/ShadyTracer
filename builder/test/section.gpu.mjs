//======================================================================================================================
// THE CROSS-SECTION BOX on a WebGPU in node (Dawn). Run:
//   node builder/test/section.gpu.mjs     (optional: npm i -g webgpu, and lavapipe; says so and passes without)
//
// WHAT IT SHOWS: the scene's own SDF, codegen's and as data's, with a section box (builder/section.js) in a turned and
// scaled group, at points all round a glass ball with a die inside it and a second ball the box does not reach -- the
// distance, the surface's material and the medium against the cut worked out here in JS: each shape's exact distance,
// folded as the scene folds them (the nearest surface by |d|, the medium the least deep of those the point is inside),
// then max(d, -box), the box's material where its wall wins, the air inside it. So: the die is cut and not swallowed by
// the dome (what a group less a box would have done), the ball outside the box is untouched, and a point in the box is in
// nothing. Then the same with the box hidden: every point the scene without it.
// WHAT IT CANNOT SHOW: the picture, which is the user's.
//======================================================================================================================
import { execSync } from 'node:child_process'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

let webgpu = null
try { webgpu = await import('webgpu') } catch {
    try { webgpu = await import(pathToFileURL(join(execSync('npm root -g').toString().trim(), 'webgpu/index.js')).href) } catch { }
}
if (!webgpu) { console.log('(section GPU check SKIPPED: no webgpu package. npm i -g webgpu to get it, and a Vulkan driver: lavapipe in a container.)'); process.exit(0) }

const M = await import('../model.js')
const { generate } = await import('../codegen.js')
const { fromParent } = await import('../boxes.js')
const { WEBGPU } = await import('../../lib/tinywebgpu/src/tinywebgpu.js')
const { SCENE_PRELUDE } = await import('../../lib/pathtracer/core/scene_api.js')
const { computeUniformTypes, sceneConstantsWGSL, UniformSpec } = await import('../../lib/pathtracer/core/uniforms.schema.js')
const { derive } = await import('../../lib/pathtracer/core/photometry.js')
const { defines, TOKENS, SHORT_TOKENS } = await import('../../lib/wgsl_shorthand.js')

Object.assign(globalThis, webgpu.globals)
// the Dawn instance in a global: held in a local it was collected, and the next wait crashed (scenedata.gpu.mjs)
let WG = null
try {
    globalThis.__dawn ??= webgpu.create([])
    WG = WEBGPU()
    await WG.init(0, {}, globalThis.__dawn)
    WG.defines = defines(TOKENS, SHORT_TOKENS)        // as the page does (app.html)
} catch (e) {
    console.log(`(section GPU check SKIPPED: no WebGPU device -- ${e?.message ?? e}. In a container, apt-get install mesa-vulkan-drivers.)`)
    process.exit(0)
}
console.warn = () => { }

let pass = 0, fail = 0
const ok = (name, cond, extra = '') => { if (cond) { pass++; return } fail++; console.log(`FAIL  ${name}${extra ? '\n      ' + extra : ''}`) }

/* the uniforms the renderer would have: every schema default, what derive() works out for the scene, the scene's own */
const flat = v => typeof v === 'boolean' ? (v ? 1 : 0) : Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : v
function uniformBag(scene) {
    const v = Object.fromEntries(Object.entries(UniformSpec).map(([k, s]) => [k, s.def]))
    const out = { ...v, ...derive(v, { unit: scene.unit ?? 'm', extent: scene.extent ?? null, envRadius: scene.envRadius ?? null }) }
    for (const [k, u] of Object.entries(scene.uniforms || {})) out[k] = flat(u.def)
    return out
}
/* THE SCENE'S SDF AT A LIST OF POINTS: its distance and material, each point with a direction of its own */
async function field(scene, pts, dirs) {
    const prog = await WG.makeCompute(`${SCENE_PRELUDE}${sceneConstantsWGSL(scene)}${scene.wgsl}`, `
        _ = UB.res;
        let i = gid.x;
        if (i >= arrayLength(&evalIn) / 2u) { return; }
        let h = SDF(newRay(evalIn[2u * i].xyz, evalIn[2u * i + 1u].xyz, VEC4(1.0), 1.0));
        evalOut[3u * i] = h.s.w; evalOut[3u * i + 1u] = f32(h.m); evalOut[3u * i + 2u] = f32(h.a);`,
        computeUniformTypes(scene.uniforms), { evalIn: 'array<vec4<f32>>', evalOut: 'array<f32>', ...(scene.resources || {}) },
        { async: false, wg: [64, 1, 1] })
    await prog.ready
    const n = pts.length
    const input = new Float32Array(8 * n)
    for (let i = 0; i < n; i++) { input.set(pts[i], 8 * i); input.set(dirs[i], 8 * i + 4) }
    const inB = WG.createStorageBuffer(input), outB = WG.createStorageBuffer(12 * n)
    const buffers = scene.init ? await scene.init(WG) : {}
    prog.resources = { evalIn: inB.b, evalOut: outB.b, ...buffers }
    prog.uniforms = { ...uniformBag(scene), res: [64, 64] }
    prog.dispatch(Math.ceil(n / 64), 1, 1)
    const out = await outB.r(Float32Array)
    inB.b.destroy(); outB.b.destroy()
    return out
}


const { boxDistJS, cutJS } = await import('../section.js')
const len = v => Math.hypot(v[0], v[1], v[2])
const T = (x, y, z, r = [0, 0, 0], s = 1) => ({ pos: { x, y, z }, rot: { x: r[0], y: r[1], z: r[2] }, scale: s })
const PRIM = {
    sphere: (q, P) => len(q) - P.radius,
    box: (q, P) => boxDistJS(q, [P.size.x, P.size.y, P.size.z]),
}

/* the scene: a glass dome with a die inside it, a second ball off to the side; the box in a turned, scaled group */
const d = M.createDoc()
M.addMaterial(d, { id: 'glass', preset: 'glass' })
M.addMaterial(d, { id: 'grey', preset: 'diffuse' })
M.addMaterial(d, { id: 'red', preset: 'diffuse' })
const SHAPES = [
    { id: 'dome', prim: 'sphere', params: { radius: 0.5 }, material: 'glass', transform: T(0, 0, 0) },
    { id: 'die', prim: 'box', params: { size: { x: 0.1, y: 0.1, z: 0.1 }, rounding: 0 }, material: 'grey', transform: T(0.02, 0, -0.1, [0, 0, 15]) },
    { id: 'ball', prim: 'sphere', params: { radius: 0.3 }, material: 'red', transform: T(-1.6, 0, 0) },
]
for (const s of SHAPES) M.addObject(d, 'root', { id: s.id, primitive: s.prim, params: s.params, material: s.material, transform: s.transform })
const GT = T(0.1, 0, 0, [0, 0, 20], 1.5), BT = T(0.4, 0.05, 0, [0, 25, 0], 1)
M.addGroup(d, 'root', { id: 'frame', transform: GT })
M.addSectionBox(d, 'frame', { id: 'cut', transform: BT, size: { x: 0.8, y: 1, z: 1.2 } })
const cutMat = M.find(d, 'cut').node.material
const matId = id => d.materials.findIndex(m => m.id === id) + 2          // codegen: 0 air, 1 the default, then the list

function truth(p, withBox, mode = 'subtract') {
    let s = { d: 1e7, m: 0 }, insideW = -1e7, a = 0
    for (const S of SHAPES) {
        const t = S.transform, v = t.scale * PRIM[S.prim](fromParent(t, p), S.params)
        if (v < 0 && v > insideW) { insideW = v; a = matId(S.material) }
        if (Math.abs(v) < Math.abs(s.d)) s = { d: v, m: matId(S.material) }
    }
    if (!withBox) return { ...s, a }
    const b = GT.scale * BT.scale * boxDistJS(fromParent(BT, fromParent(GT, p)), [0.4, 0.5, 0.6])
    const c = cutJS(s.d, b, mode)
    return { d: c.d, m: c.cut ? matId(cutMat) : s.m, a: (mode === 'intersect' ? b > 0 : b < 0) ? 0 : a }
}

/* points: random in a box round everything, and a line through the die along x (in, at and past the cut) */
let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const pts = []
for (let i = 0; i < 4000; i++) pts.push([rnd() * 4 - 2.2, rnd() * 2.4 - 1.2, rnd() * 2.4 - 1.2, 0])
for (let i = 0; i <= 200; i++) pts.push([-0.6 + 1.4 * i / 200, 0.01, -0.1, 0])
const dirs = pts.map(() => [0, 0, 1, 0])

async function check(name, withBox, data, mode = 'subtract') {
    const doc = structuredClone(d)
    if (!withBox) M.setEnabled(doc, 'cut', false)
    M.setSection(doc, 'cut', { mode })
    const scene = generate(...M.generateArgs(doc, { data }))
    const out = await field(scene, pts, dirs)
    let worst = 0, mats = 0, media = 0, cutSeen = 0, at = null
    pts.forEach((p, i) => {
        const t = truth(p, withBox, mode), g = { d: out[3 * i], m: out[3 * i + 1], a: out[3 * i + 2] }
        const e = Math.abs(g.d - t.d)
        if (e > worst) { worst = e; at = { p, t, g } }
        // the material and medium only where the answer is not a near tie (f32 against f64)
        const tie = SHAPES.some(S => Math.abs(Math.abs(S.transform.scale * PRIM[S.prim](fromParent(S.transform, p), S.params)) - Math.abs(t.d)) < 1e-4 && matId(S.material) !== t.m)
        if (!tie && Math.abs(t.d) > 1e-4 && g.m !== t.m) mats++
        if (!tie && g.a !== t.a) media++
        if (t.m === matId(cutMat)) cutSeen++
    })
    ok(`${name}: the distance at every point within 1e-5`, worst < 1e-5, JSON.stringify(at))
    ok(`${name}: the surface's material at every point`, mats === 0, `${mats} differ`)
    ok(`${name}: the medium at every point`, media === 0, `${media} differ`)
    if (withBox) ok(`${name}: the cut face is the surface somewhere (${cutSeen} points)`, cutSeen > 100)
}
for (const data of [false, true]) {
    await check(`${data ? 'as data' : 'codegen'}, cut`, true, data)
    await check(`${data ? 'as data' : 'codegen'}, the box hidden`, false, data)
    await check(`${data ? 'as data' : 'codegen'}, intersect (version 33)`, true, data, 'intersect')
}

/* ITS WALLS A RAY LIMITER (version 33, limitRays, with the analysis on): the optics copy's distance the cut scene's or the
   box's wall's, |box|, whichever is nearer -- the picture's copy the cut scene's alone */
{
    const doc = structuredClone(d)
    M.setSection(doc, 'cut', { limitRays: true })
    M.setFeatures(doc, { analysis: true })
    for (const data of [false, true]) {
        const scene = generate(...M.generateArgs(doc, { data }))
        const outO = await field(Object.assign(Object.create(scene), { wgsl: scene.opticsWgsl }), pts, dirs)
        const outR = await field(scene, pts, dirs)
        let worstO = 0, worstR = 0
        pts.forEach((p, i) => {
            const t = truth(p, true), w = Math.abs(GT.scale * BT.scale * boxDistJS(fromParent(BT, fromParent(GT, p)), [0.4, 0.5, 0.6]))
            worstO = Math.max(worstO, Math.abs(outO[3 * i] - (w < Math.abs(t.d) ? w : t.d)))
            worstR = Math.max(worstR, Math.abs(outR[3 * i] - t.d))
        })
        const how = data ? 'as data' : 'codegen'
        ok(`${how}, the rays limited: the optics copy the cut scene with the box's walls in it at every point`, worstO < 1e-5, `worst ${worstO}`)
        ok(`${how}: ...and the picture's copy the cut scene alone`, worstR < 1e-5, `worst ${worstR}`)
    }
}

/* the die is cut, not swallowed: on the line through it, a point inside the die and outside the box is the die's */
{
    const scene = generate(...M.generateArgs(d))
    const p = [-0.075, 0.0, -0.1, 0]
    const out = await field(scene, [p], [[0, 0, 1, 0]])
    const t = truth(p, true)
    ok('the die in the dome, outside the box: still the die (a union would have swallowed it)', out[1] === matId('grey') && t.m === matId('grey') && out[0] < 0,
       `got d ${out[0]} m ${out[1]}, truth ${JSON.stringify(t)}`)
}

console.log(`section GPU: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
