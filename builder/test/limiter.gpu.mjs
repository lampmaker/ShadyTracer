//======================================================================================================================
// A RAY LIMITER STOPS WHAT REACHES IT (0.89.0), through the optics module and the builder's own scene on Dawn. The user
// (2026-12-21): "rays that escape are not stopped" by a rectangle limiter, around a TIR collimator. Two causes, each
// checked here with the fix and found broken without it:
//   - A FACE A CSG GROUP CUT AWAY named its shape at a hit on the limiter lying in its plane: every shape of a group
//     captured its tag straight into the scene's (scene_api.js fold), so the cut-away top of a cylinder that only
//     trims a slab -- the collimator's rim cylinder, its top at z = 60 -- was "nearer" than the limiter on it and took
//     the hit. That tag is no limiter, so the ray was reflected off the limiter's material instead of stopped. Now a
//     CSG group's shapes capture apart and the group keeps the one that makes its surface (codegen combineShapes,
//     scenedata.js JOIN): codegen and the scene as data.
//   - A LIMITER PAST THE SCENE'S RADIUS stopped nothing: the march calls a ray outside the radius heading out escaped
//     (wavefront.js LEFT THE SCENE). Now the optics trace marches as far as its detectors and limiters reach
//     (codegen opticsReach, optics/index.js uniforms).
// The scene: a light facing +z at the origin (it emits nothing below its plane), a CSG slab below it (a box trimmed by
// a cylinder whose cut-away top lies at z = Z), and a diffuse rectangle at z = Z, a limiter, wide enough that every
// ray meets it. Every ray then ends on the limiter: nothing escapes, nothing comes back.
// Run: node builder/test/limiter.gpu.mjs (needs `npm i -g webgpu` and a Vulkan driver: lavapipe in a container)
//======================================================================================================================
import { execSync } from 'node:child_process'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

let webgpu = null
try { webgpu = await import('webgpu') } catch {
    try { webgpu = await import(pathToFileURL(join(execSync('npm root -g').toString().trim(), 'webgpu/index.js')).href) } catch { }
}
if (!webgpu) { console.log('(limiter GPU check SKIPPED: no webgpu package. npm i -g webgpu to get it, and a Vulkan driver: lavapipe in a container.)'); process.exit(0) }
Object.assign(globalThis, webgpu.globals)
globalThis.__dawn ??= webgpu.create([])

const M = await import('../model.js')
const { generate } = await import('../codegen.js')
const { sourceTable, faceSource } = await import('../sources.js')
const { WEBGPU } = await import('../../lib/tinywebgpu/src/tinywebgpu.js')
const { defines, TOKENS, SHORT_TOKENS } = await import('../../lib/wgsl_shorthand.js')
const U = await import('../../lib/pathtracer/core/uniforms.schema.js')
const { derive } = await import('../../lib/pathtracer/core/photometry.js')
const { RAYTRACER } = await import('../../lib/pathtracer/core/raytrace_main.js')
const { createOptics } = await import('../../lib/pathtracer/optics/index.js')

let pass = 0, fail = 0
const ok = (name, cond, extra = '') => { if (cond) pass++; else { fail++; console.log(`FAIL  ${name}${extra ? '\n      ' + extra : ''}`) } }
const quietly = async f => { const l = console.log, w = console.warn; console.log = () => { }; console.warn = () => { }; try { return await f() } finally { console.log = l; console.warn = w } }

const WG = WEBGPU()
await WG.init(0, {}, globalThis.__dawn)
WG.defines = defines(TOKENS, SHORT_TOKENS)

const XF = (z = 0) => ({ pos: { x: 0, y: 0, z }, rot: { x: 0, y: 0, z: 0 }, scale: 1 })
const Z = 20                         // the limiter, and the cylinder's cut-away top
/** The scene in mm, its radius `radius`; `role` the rectangle's (null: none, a plain diffuse sheet). */
function scene({ radius = 500, role = 'limiter' } = {}) {
    const doc = M.createDoc({ title: 'limiter' })
    doc.unit = 'mm'
    M.setEnvRadius(doc, radius)
    M.setOpticsMaxDist(doc, 0)
    M.setFeatures(doc, { analysis: true })
    const white = M.addMaterial(doc, { label: 'white', preset: 'diffuse' }).id
    M.addLight(doc, 'root', { shape: 'rectangle', label: 'source', transform: XF(0), params: { width: 2, height: 2 }, flux: 100 })
    const slab = M.addGroup(doc, 'root', { label: 'slab', transform: XF() })
    M.addObject(doc, slab.id, { primitive: 'box', label: 'slab', params: { size: { x: 50, y: 50, z: 2 }, rounding: 0 }, material: white, transform: XF(-10) })
    // a cylinder 50 across from z = -20 to Z: it only trims the slab, and its top is a face the intersection cuts away
    M.addObject(doc, slab.id, { primitive: 'cylinder', label: 'trim', params: { radius: 50, height: Z + 20 }, material: white, join: 'intersect', transform: XF((Z - 20) / 2) })
    const lim = M.addObject(doc, 'root', { primitive: 'rectangle', label: 'limiter', params: { width: 4000, height: 4000 }, material: white, transform: XF(Z) })
    if (role) M.setOpticsRole(doc, lim.id, role)
    return doc
}

async function trace(doc, { data = false, rays = 20000, bagEdit = null } = {}) {
    const sc = generate(...M.generateArgs(doc, { id: 'limiter', data }))
    const R = RAYTRACER(WG, null, { w: 4, h: 4, resetframecount: 0 }, sc)
    R.hud = () => { }
    await quietly(() => R.init())
    const v = { ...U.defaultUniformValues() }
    const derived = derive(v, { unit: sc.unit, extent: sc.extent, envRadius: sc.envRadius })
    const bag = { ...Object.fromEntries(Object.entries(v).map(([k, x]) => [k, U.uniformToGPU(x, U.UniformSpec[k]?.type)])), ...derived,
                  ...Object.fromEntries(Object.entries(sc.uniforms || {}).map(([k, u]) => [k, U.uniformToGPU(u.def, u.type)])) }
    if (bagEdit) bagEdit(bag, sc)
    const RT = { get scene() { return R.scene }, get learn() { return R.learn }, uniformBag: () => bag, photonSources: [], overlays: [],
                 redraw() { }, invalidate() { }, cam: { getUniforms: () => ({ camPos: [0, 0, 50], invView: new Array(16).fill(0), invProjection: new Array(16).fill(1) }), get: () => ({ camtype: 0 }) } }
    const O = createOptics(RT, WG)
    O.settings.maxDist = 0
    O.setSources(sourceTable(doc).sources.map(faceSource))
    await quietly(() => O.run({ rays, batches: 1 }))
    const r = O.results, val = x => x?.value ?? x
    return { scene: sc, emitted: val(r.emitted), escaped: val(r.escaped), detected: val(r.detected), lost: val(r.lost), cut: val(r.cut) ?? 0 }
}

// WITHOUT A ROLE the rectangle is a plain diffuse sheet: what it sends back escapes below -- so a reflection is seen
{
    const r = await trace(scene({ role: null }))
    console.log(`  a plain sheet: ${r.escaped.toFixed(1)} of ${r.emitted.toFixed(1)} lm escape, ${r.detected.toFixed(1)} detected`)
    ok('a plain diffuse sheet sends most of the light back, to escape (what a missed limiter does)', r.escaped > 0.5 * r.emitted, `${r.escaped}`)
}

// THE LIMITER IN THE PLANE OF A CUT-AWAY FACE, codegen and as data
for (const data of [false, true]) {
    const r = await trace(scene(), { data })
    const how = data ? 'as data' : 'codegen'
    console.log(`  the limiter over the cut-away face (${how}): ${r.detected.toFixed(2)} detected, ${r.escaped.toFixed(3)} escaped, ${r.lost.toFixed(3)} lost of ${r.emitted.toFixed(1)} lm`)
    ok(`the limiter stops every ray, over a face a CSG group cut away too (${how}): none escape`, r.escaped < 1e-3 * r.emitted, `${r.escaped}`)
    ok(`...all of them detected there (${how})`, Math.abs(r.detected - r.emitted) < 1e-3 * r.emitted, `${r.detected} of ${r.emitted}`)
}

// THE LIMITER PAST THE SCENE'S RADIUS (10 mm, the limiter at 20)
{
    const r = await trace(scene({ radius: 10 }))
    console.log(`  the limiter past the radius: ${r.detected.toFixed(2)} detected, ${r.escaped.toFixed(3)} escaped of ${r.emitted.toFixed(1)} lm (reach ${r.scene.opticsReach})`)
    ok('the scene says how far its limiters reach (codegen opticsReach): past the limiter', r.scene.opticsReach > Z, `${r.scene.opticsReach}`)
    ok('a limiter past the scene\'s radius still stops every ray', r.escaped < 1e-3 * r.emitted && Math.abs(r.detected - r.emitted) < 1e-3 * r.emitted, `${r.escaped} escaped, ${r.detected} detected`)
}
{
    const sc = generate(...M.generateArgs((() => { const d = scene(); M.setOpticsRole(d, M.find(d, 'root').node.children.at(-1).id, null); return d })(), { id: 'x' }))
    ok('...and a scene with no limiter or detector says nothing of a reach (the radius as it was)', !('opticsReach' in sc))
}

/* A SECTION BOX WHOSE WALLS STOP THE RAYS (0.90.0, version 33; section.js limitRays; the user, 2026-12-21: "the rays stop at
   the edge of the box"). The light alone with a diffuse sheet over it at z = Z: an intersecting box round the light, its
   walls stopping every ray before the sheet -- and the same box stopping none, the sheet cut away, every ray escaping; a
   subtracting box over the light whose floor is below the sheet, past the scene's radius too. */
function boxScene({ mode = 'intersect', limitRays = true, radius = 500, place = XF(0), size = { x: 30, y: 30, z: 10 } } = {}) {
    const doc = M.createDoc({ title: 'section limiter' })
    doc.unit = 'mm'
    M.setEnvRadius(doc, radius)
    M.setOpticsMaxDist(doc, 0)
    M.setFeatures(doc, { analysis: true })
    const white = M.addMaterial(doc, { label: 'white', preset: 'diffuse' }).id
    M.addLight(doc, 'root', { shape: 'rectangle', label: 'source', transform: XF(0), params: { width: 2, height: 2 }, flux: 100 })
    M.addObject(doc, 'root', { primitive: 'rectangle', label: 'sheet', params: { width: 4000, height: 4000 }, material: white, transform: XF(Z) })
    const b = M.addSectionBox(doc, 'root', { transform: place, size })
    M.setSection(doc, b.id, { mode, limitRays })
    return doc
}
const boxSceneAt = (at, size, mode = 'intersect', limitRays = true) =>
    boxScene({ mode, limitRays, size, place: { pos: { x: at.x, y: 0, z: 0 }, rot: { x: 0, y: 0, z: 0 }, scale: 1 } })
for (const data of [false, true]) {
    const how = data ? 'as data' : 'codegen'
    const r = await trace(boxScene(), { data })
    console.log(`  an intersecting section box stopping the rays (${how}): ${r.detected.toFixed(2)} detected, ${r.escaped.toFixed(3)} escaped of ${r.emitted.toFixed(1)} lm`)
    ok(`a section box's walls stop every ray (${how}): none escape`, r.escaped < 1e-3 * r.emitted, `${r.escaped}`)
    ok(`...all of them counted there (${how})`, Math.abs(r.detected - r.emitted) < 1e-3 * r.emitted, `${r.detected} of ${r.emitted}`)
}
{
    const r = await trace(boxScene({ limitRays: false }))
    ok('the same box stopping nothing: the sheet cut away, every ray escapes', r.escaped > 0.99 * r.emitted && r.detected < 1e-3 * r.emitted, `${r.escaped} escaped, ${r.detected} detected`)
}
{
    // a subtracting box from z = 10 to 30, wide: its floor under the sheet, past a radius of 5
    const r = await trace(boxScene({ mode: 'subtract', radius: 5, place: XF(20), size: { x: 4000, y: 4000, z: 20 } }))
    console.log(`  a subtracting box over the light, past the radius: ${r.detected.toFixed(2)} detected, ${r.escaped.toFixed(3)} escaped (reach ${r.scene.opticsReach})`)
    ok('a subtracting box\'s floor stops every ray before the sheet, past the scene\'s radius too', r.escaped < 1e-3 * r.emitted && Math.abs(r.detected - r.emitted) < 1e-3 * r.emitted, `${r.escaped} escaped, ${r.detected} detected`)
}

/* ...AND THE LIGHT IT CUTS (0.next; the user, 2026-12-22: "a part of the source outside the box should give no light; with
   subtract, no light inside the box"). The light's face is 2 x 2 mm at the origin. */
for (const data of [false, true]) {
    const how = data ? 'as data' : 'codegen'
    // an intersecting box over the +x half of the face: only that half shines, and every ray of it stops at the walls
    const r = await trace(boxSceneAt({ x: 7.5 }, { x: 15, y: 30, z: 10 }), { data })
    console.log(`  an intersecting box over half the light (${how}): ${r.emitted.toFixed(2)} emitted, ${r.cut.toFixed(2)} cut at the source, ${r.detected.toFixed(2)} detected, ${r.escaped.toFixed(3)} escaped`)
    ok(`half the light's face inside an intersecting box: half its light, the other half cut at the source (${how})`,
        Math.abs(r.emitted - 50) < 2 && Math.abs(r.emitted + r.cut - 100) < 1e-6, `${r.emitted} emitted, ${r.cut} cut`)
    ok(`...what shines all stopped at the walls, none escaping (${how})`, r.escaped < 1e-3 * 100 && Math.abs(r.detected - r.emitted) < 1e-3 * 100, `${r.escaped} escaped, ${r.detected} detected`)
}
{
    // a subtracting box over the whole light: nothing shines
    const r = await trace(boxSceneAt({ x: 0 }, { x: 10, y: 10, z: 10 }, 'subtract'))
    ok('a light wholly inside a subtracting box gives no light', r.emitted < 1e-6 && Math.abs(r.cut - 100) < 1e-6 && r.detected < 1e-6 && r.escaped < 1e-6,
       `${r.emitted} emitted, ${r.cut} cut, ${r.detected} detected, ${r.escaped} escaped`)
}
{
    // the box moved live (its frame's uniform written, no new scene): over the whole light, so all of it shines again
    const doc = boxSceneAt({ x: 7.5 }, { x: 15, y: 30, z: 10 })
    const id = M.sectionNode(doc).id
    const r = await trace(doc, { bagEdit: (bag, sc) => { const m = [...bag[`xf_${id}`]]; m[12] = 0; bag[`xf_${id}`] = m } })
    ok('the box moved by its uniform alone, over the whole light: all of it shines', Math.abs(r.emitted - 100) < 1e-6 && r.cut < 1e-6, `${r.emitted} emitted, ${r.cut} cut`)
}
{
    // not limiting the rays: the light still cut (its face is cut away with the rest), the rest going on past the walls
    const r = await trace(boxSceneAt({ x: 7.5 }, { x: 15, y: 30, z: 10 }, 'intersect', false))
    ok('the rays not limited: the light still cut, what shines going on past the box', Math.abs(r.emitted - 50) < 2 && Math.abs(r.emitted + r.cut - 100) < 1e-6 && r.escaped > 0.9 * r.emitted,
       `${r.emitted} emitted, ${r.cut} cut, ${r.escaped} escaped`)
}

console.log(`limiter on Dawn: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
