//======================================================================================================================
// Tests for the cross-section box (section.js; model version 32). Run: node builder/test/section.test.mjs
//
// The box as a document object: added with a material of its own (the scene's cross-section material, made once), one a
// scene, refused a join, a pattern frame, an optics role, a warp, a group's material over its own; saved and loaded, a file
// of 31 read. In codegen's tree it is no node but the root's `section`, with the transforms above it; hidden, none, and the
// scene's text is what it was without one. The cut itself is the last line of SDF in every copy -- codegen's, the scene as
// data's, the pick's -- and its frame and size are uniforms under the names an object's have, so moving it is live. A unit
// change scales its size, the gizmo's cubes stretch it, the registry has its rows, the outline and focus have its corners.
// What it cuts, on a GPU, is section.gpu.mjs's; how it looks is the user's to judge.
//======================================================================================================================
import * as M from '../model.js'
import { generate, SECTION_FN } from '../codegen.js'
import { sectionNode, sectionFit, cutJS, boxDistJS, SECTION_COLOUR, SECTION_MATERIAL_LABEL } from '../section.js'
import { boxCorners } from '../hazebox.js'
import { stretchOf } from '../stretch.js'
import { focusBox } from '../focus.js'
import { sceneParams } from '../params.js'
import { changeUnit } from '../unitchange.js'
import { uniformName } from '../codegen.js'

let pass = 0, fail = 0
const ok = (name, cond, extra = '') => { if (cond) { pass++; return } fail++; console.log(`FAIL  ${name}${extra ? '\n      ' + extra : ''}`) }
const eq = (name, got, want) => ok(name, JSON.stringify(got) === JSON.stringify(want), `got  ${JSON.stringify(got)}\n      want ${JSON.stringify(want)}`)
const throws = (name, fn, match) => {
    try { fn() } catch (e) { ok(name, !match || match.test(e.message), `threw: ${e.message}`); return }
    ok(name, false, 'did not throw')
}
const T = (pos = [0, 0, 0], rot = [0, 0, 0], scale = 1) => ({ pos: { x: pos[0], y: pos[1], z: pos[2] }, rot: { x: rot[0], y: rot[1], z: rot[2] }, scale })

/* a scene to cut: a glass ball with a die inside it, a floor, a light */
function scene() {
    const d = M.createDoc()
    const glass = M.addMaterial(d, { id: 'glass', preset: 'glass' })
    M.addMaterial(d, { id: 'grey', preset: 'diffuse' })
    M.addObject(d, 'root', { id: 'dome', primitive: 'sphere', material: glass.id })
    M.addObject(d, 'root', { id: 'die', primitive: 'box', material: 'grey', params: { size: { x: 0.1, y: 0.1, z: 0.1 } } })
    M.addLight(d, 'root', { id: 'lamp', shape: 'rectangle' })
    return d
}

//----------------------------------------------------------------------------------------------------------------------
// the box in the document
//----------------------------------------------------------------------------------------------------------------------
{
    const d = scene()
    const before = generate(...M.generateArgs(d))
    ok('a scene without a section box: no sectionCut in its text', !before.wgsl.includes(SECTION_FN) && sectionNode(d) === null)
    const s = M.addSectionBox(d, 'root', { id: 'cut', size: { x: 2, y: 3, z: 4 } })
    eq('a section box is an object of type section, with a size', [s.kind, s.type, s.params], ['object', 'section', { size: { x: 2, y: 3, z: 4 } }])
    const mat = M.material(d, s.material)
    eq('...wearing the scene\'s cross-section material, made for it: matte, the section colour', [mat?.label, mat?.params.baseColor, mat?.params.roughness, mat?.params.transmission],
        [SECTION_MATERIAL_LABEL, { ...SECTION_COLOUR }, 1, 0])
    eq('...and a sound document', M.validate(d), [])
    eq('it saves and loads as it was', M.find(M.parse(M.serialize(d)), 'cut').node, s)
    throws('one a scene: a second is refused', () => M.addSectionBox(d, 'root', { id: 'more' }), /one a scene/)
    const two = structuredClone(d); two.root.children.push({ ...structuredClone(s), id: 'cut2' })
    ok('...and a file with two does not load', M.validate(two).some(p => /second section box/.test(p)), M.validate(two).join('; '))
    const n = d.materials.length
    M.remove(d, 'cut')
    const s2 = M.addSectionBox(d, 'root', { id: 'cut' })
    eq('the cross-section material is made once: a box taken away and added again wears the same one', s2.material, s.material)
    eq('...and nothing was added doing so', d.materials.length, n)
    M.setMaterial(d, 'cut', 'grey')
    eq('its material is any of the scene\'s', M.find(d, 'cut').node.material, 'grey')
    throws('a flat box is refused', () => M.addSectionBox(M.createDoc(), 'root', { size: { x: 1, y: 0, z: 1 } }), /size/)
    throws('addObject will not make one', () => M.addObject(d, 'root', { type: 'section' }), /addSectionBox/)
    throws('it takes no parameters of its own', () => M.addParam(d, 'cut', 'radius', 1), /no parameter/)
    throws('a material that is not the scene\'s is refused', () => M.addSectionBox(M.createDoc(), 'root', { material: 'nope' }), /no material/)
    // not a shape of its group (model.js notShape)
    const g = M.addGroup(d, 'root', { id: 'grp', label: 'g' })
    M.move(d, 'cut', 'grp', 1)
    M.addObject(d, 'grp', { id: 'first', primitive: 'sphere' }, 0)
    throws('it has no join', () => M.setJoin(d, 'cut', 'subtract'), /not one of its group's shapes/)
    throws('...no "own material" (no group\'s material is over its own)', () => M.setOwnMaterial(d, 'cut', true), /not a shape/)
    M.setMaterial(d, 'grp', 'glass')
    eq('...it wears its own under a group that gives its objects one', M.wornMaterial(d, 'cut'), { material: 'grey', group: null })
    ok('...no pattern frame', !M.canPattern(M.find(d, 'cut').node))
    ok('...no optics role', !M.canHaveRole(M.find(d, 'cut').node))
    ok('...no ray warp', !M.canWarp(M.find(d, 'cut').node))
    const bad = structuredClone(d); M.find(bad, 'cut').node.pattern = { pos: { x: 0, y: 0, z: 0 }, rot: { x: 0, y: 0, z: 0 } }
    ok('a file with a pattern on one does not load', M.validate(bad).length > 0)
    void g
}

//----------------------------------------------------------------------------------------------------------------------
// an older file
//----------------------------------------------------------------------------------------------------------------------
{
    const d = scene()
    const f = JSON.parse(M.serialize(d)); f.version = 31
    const back = M.parse(JSON.stringify(f))
    eq('a file of 31 is read, and is this version with nothing changed', [back.version, back.root.children.map(c => c.id)], [M.VERSION, ['dome', 'die', 'lamp']])
    M.addSectionBox(d, 'root', { id: 'cut' })
    const g = JSON.parse(M.serialize(d)); g.version = 32
    const back32 = M.parse(JSON.stringify(g))
    eq('a file of 32 with a box is read, its box subtracting and stopping no ray, as 32\'s did',
        [back32.version, M.sectionSettings(M.find(back32, 'cut').node)], [M.VERSION, { mode: 'subtract', limitRays: false }])
    ok('version 33 is this one', M.VERSION === 33)
}

//----------------------------------------------------------------------------------------------------------------------
// its two settings (version 33): subtract or intersect, and whether its walls stop the optics trace's rays
//----------------------------------------------------------------------------------------------------------------------
{
    const d = scene()
    M.addGroup(d, 'root', { id: 'frame', label: 'frame', transform: T([1, 2, 3], [0, 0, 30], 2) })
    M.addSectionBox(d, 'frame', { id: 'cut', transform: T([0.5, 0, 0], [10, 0, 0], 1.5), size: { x: 2, y: 3, z: 4 } })
    const box = () => M.find(d, 'cut').node
    eq('a new box subtracts and stops no ray, nothing stored', [M.sectionSettings(box()), box().section], [{ mode: 'subtract', limitRays: false }, undefined])
    const sub = generate(...M.generateArgs(d))
    M.setSection(d, 'cut', { mode: 'intersect' })
    eq('intersect set, and stored', box().section, { mode: 'intersect' })
    const fn = t => t.slice(t.indexOf(`fn ${SECTION_FN}(`), t.indexOf('\n}', t.indexOf(`fn ${SECTION_FN}(`)))
    for (const data of [false, true]) {
        const sc = generate(...M.generateArgs(d, { data }))
        const how = data ? 'as data' : 'codegen'
        ok(`${how}: intersect cuts with the box's own distance`, /let c = box;/.test(fn(sc.wgsl)) && !/let c = -box;/.test(fn(sc.wgsl)), fn(sc.wgsl))
        ok(`${how}: ...in the pick and optics copies too`, /let c = box;/.test(fn(sc.pickWgsl)) && /let c = box;/.test(fn(sc.opticsWgsl)))
    }
    ok('subtract cuts with its negative', /let c = -box;/.test(fn(sub.wgsl)))
    const back = M.parse(M.serialize(d))
    eq('...saved and read back', back.root.children.find(c => c.id === 'frame').children[0].section, { mode: 'intersect' })
    M.setSection(d, 'cut', { mode: 'subtract' })
    eq('back to subtract: nothing stored, the text the one it was', [box().section, generate(...M.generateArgs(d)).wgsl === sub.wgsl], [undefined, true])
    throws('a mode that is neither refused', () => M.setSection(d, 'cut', { mode: 'union' }), /mode/)
    throws('...a setting it has not', () => M.setSection(d, 'cut', { colour: 1 }), /no setting/)
    throws('...limitRays not true or false', () => M.setSection(d, 'cut', { limitRays: 'no' }), /limitRays/)
    throws('...and on anything but a section box', () => M.setSection(d, 'dome', { mode: 'intersect' }), /not a section box/)
    eq('...each refusal changing nothing', box().section, undefined)

    // ITS WALLS A RAY LIMITER: in the optics copies only, tagged last, among the roles -- with the analysis on
    M.setSection(d, 'cut', { limitRays: true })
    eq('limitRays set, and stored', box().section, { limitRays: true })
    {
        const sc = generate(...M.generateArgs(d))
        ok('the analysis off: no wall, the optics copies the picture\'s', sc.opticsWgsl === sc.wgsl && !/abs\(box\)/.test(sc.wgsl) && sc.detectorTags.length === 0)
    }
    M.setFeatures(d, { analysis: true })
    const plainDoc = structuredClone(d); M.setSection(plainDoc, 'cut', { limitRays: false })
    for (const data of [false, true]) {
        const sc = generate(...M.generateArgs(d, { data }))
        const plain = generate(...M.generateArgs(plainDoc, { data }))
        const how = data ? 'as data' : 'codegen'
        ok(`${how}, the rays limited: the walls in both optics copies`, /let w = abs\(box\);/.test(fn(sc.opticsWgsl)) && /let w = abs\(box\);/.test(fn(sc.opticsPickWgsl)), fn(sc.opticsWgsl))
        ok(`${how}: ...and still the cut there`, /let c = -box;/.test(fn(sc.opticsWgsl)))
        ok(`${how}: ...not in the picture's copy or the pick's: the text of the box that stops nothing`, sc.wgsl === plain.wgsl && sc.pickWgsl === plain.pickWgsl)
        const tag = sc.opticsTags.length
        eq(`${how}: the box the optics pick's last tag, and a role the kernels stop a ray at`, [sc.opticsTags[tag - 1], sc.detectorTags.includes(tag)], ['cut', true])
        ok(`${how}: ...its wall capturing that tag`, fn(sc.opticsPickWgsl).includes(`HIT_TAG = ${tag}u;`), fn(sc.opticsPickWgsl))
        ok(`${how}: ...and the picture's pick no tag for it`, !sc.tags.includes('cut'))
        // the lights it cuts (0.91.0): where the optics generator finds the box, and its walls' tag for the shade
        eq(`${how}: the box handed to the optics trace -- its mode, size, frames and walls' tag`,
           [sc.sectionClip?.mode, sc.sectionClip?.sizeDef?.length, sc.sectionClip?.chain?.map(g => g.def.length), sc.sectionClip?.tag],
           ['subtract', 3, M.toTree(d).section.chain.map(() => 16), tag])
        ok(`${how}: ...its size's and frames' uniforms the scene's own`,
           [sc.sectionClip.size, ...sc.sectionClip.chain.map(g => g.name)].every(k => k in (sc.uniforms || {})), JSON.stringify(sc.sectionClip))
        ok(`${how}: ...and when it stops no ray, the box still handed over, its walls no tag`, plain.sectionClip?.mode === 'subtract' && plain.sectionClip.tag === 0)
        ok(`${how}: the box's question for light sampling in every copy (SECTION_BOX, sectionBoxPoint, sectionBoxHalf)`,
           [sc.wgsl, sc.pickWgsl, plain.wgsl].every(w => /const SECTION_BOX: u32 = 1u;/.test(w) && /fn sectionBoxPoint\(/.test(w) && /fn sectionBoxHalf\(/.test(w)))
    }
    M.setSection(d, 'cut', { mode: 'intersect' })
    ok('intersecting, the walls too', /let c = box;/.test(fn(generate(...M.generateArgs(d)).opticsWgsl)) && /let w = abs\(box\);/.test(fn(generate(...M.generateArgs(d)).opticsWgsl)))
    M.setSection(d, 'cut', { mode: 'subtract' })
    M.addObject(d, 'root', { id: 'stop', primitive: 'sphere', material: 'grey', transform: T([4, 0, 0]) })
    M.setOpticsRole(d, 'stop', 'limiter')
    {
        const sc = generate(...M.generateArgs(d))
        const n = sc.opticsTags.length
        ok('beside a limiter object: both roles, the box\'s tag still the last',
            sc.opticsTags[n - 1] === 'cut' && sc.detectorTags.includes(n) && sc.detectorTags.includes(sc.opticsTags.indexOf('stop') + 1))
    }
    const t = M.toTree(d)
    eq('codegen\'s tree carries both settings', [t.section.mode, t.section.limitRays], ['subtract', true])
    M.setFeatures(d, { analysis: false })
    eq('...limitRays false in it while the analysis is off', M.toTree(d).section.limitRays, false)
}

//----------------------------------------------------------------------------------------------------------------------
// codegen's tree, and the text
//----------------------------------------------------------------------------------------------------------------------
{
    const d = scene()
    M.addGroup(d, 'root', { id: 'frame', label: 'frame', transform: T([1, 2, 3], [0, 0, 30], 2) })
    M.addSectionBox(d, 'frame', { id: 'cut', transform: T([0.5, 0, 0], [10, 0, 0], 1.5), size: { x: 2, y: 3, z: 4 } })
    // the same scene without the box: its material stays, so the materials' numbers are the same
    const none = structuredClone(d); M.find(none, 'frame').node.children = []
    const plain = generate(...M.generateArgs(none))
    const plainData = generate(...M.generateArgs(none, { data: true }))
    const tree = M.toTree(d)
    eq('in the tree it is the root\'s section, not a node: its size, material and frames outermost first',
        [tree.section.id, tree.section.size, tree.section.material, tree.section.chain.map(c => c.id)],
        ['cut', { x: 2, y: 3, z: 4 }, M.find(d, 'cut').node.material, ['frame', 'cut']])
    const ids = []; const go = n => { ids.push(n.id); (n.children || []).forEach(go) }; go(tree)
    ok('...and no node of the tree', !ids.includes('cut'))
    for (const data of [false, true]) {
        const sc = generate(...M.generateArgs(d, { data }))
        const how = data ? 'as data' : 'codegen'
        const sdf = t => t.slice(t.indexOf('fn SDF('), t.indexOf('\n}', t.indexOf('fn SDF(')))
        ok(`${how}: SDF ends with the cut`, /C = sectionCut\(C, (p|r\.pos)\);[^\n]*\n\s*return C;\s*$/.test(sdf(sc.wgsl)), sdf(sc.wgsl).slice(-200))
        ok(`${how}: ...in the pick copy too`, /sectionCut\(C/.test(sdf(sc.pickWgsl)))
        ok(`${how}: ...and in the optics copy`, /sectionCut\(C/.test(sdf(sc.opticsWgsl)))
        eq(`${how}: its frames and size are uniforms under an object's names (live: demo.js liveValue)`,
            ['xf_frame', 'xf_cut', uniformName('cut', 'size')].map(k => sc.uniforms[k]?.type), ['mat4x4<f32>', 'mat4x4<f32>', 'vec3<f32>'])
        eq(`${how}: ...its size's value the box's`, sc.uniforms[uniformName('cut', 'size')].def, [2, 3, 4])
        ok(`${how}: the cut face is the box's material`, sc.wgsl.includes(`C.m = matid_${M.find(d, 'cut').node.material};`))
    }
    M.setEnabled(d, 'cut', false)
    ok('hidden, the scene is the text it is without one', generate(...M.generateArgs(d)).wgsl === plain.wgsl)
    ok('...as data too', generate(...M.generateArgs(d, { data: true })).wgsl === plainData.wgsl)
    ok('...and no box handed to the optics trace, no light cut', generate(...M.generateArgs(d)).sectionClip === undefined)
    M.setEnabled(d, 'cut', true); M.setEnabled(d, 'frame', false)
    ok('...and so is a box whose group is hidden', !generate(...M.generateArgs(d)).wgsl.includes(SECTION_FN))
}

//----------------------------------------------------------------------------------------------------------------------
// the cut, as numbers (what the shader computes, section.js cutJS)
//----------------------------------------------------------------------------------------------------------------------
{
    const h = [1, 1, 1]
    eq('in the box, in nothing: the distance to its wall, no surface there', cutJS(0.3, boxDistJS([0, 0, 0], h)), { d: 1, cut: true })
    eq('in the box, in a solid: still the wall (the solid is gone)', cutJS(-0.5, boxDistJS([0.5, 0, 0], h)), { d: 0.5, cut: true })
    eq('outside it, in a solid deeper than the wall is far: the wall is the surface, the cut face', cutJS(-0.5, boxDistJS([1.2, 0, 0], h)).cut, true)
    eq('outside it, in a solid nearer its own surface: that surface', cutJS(-0.1, boxDistJS([1.5, 0, 0], h)), { d: -0.1, cut: false })
    eq('outside it, in air: the scene as it was', cutJS(0.2, boxDistJS([3, 0, 0], h)), { d: 0.2, cut: false })
    // never longer than the scene's own distance outside the box (the march never steps through what is left)
    let worst = 0
    for (let i = 0; i < 2000; i++) {
        const q = [Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 6 - 3], d = Math.random() * 4 - 2
        const b = boxDistJS(q, h)
        if (b > 0 && d > 0) worst = Math.max(worst, cutJS(d, b).d - d)
    }
    eq('outside the box and outside every solid, the cut changes nothing', worst, 0)
    // INTERSECT: only what is inside the box kept
    eq('intersect, outside the box in a solid: the wall, cut', cutJS(-0.5, boxDistJS([1.5, 0, 0], h), 'intersect'), { d: 0.5, cut: true })
    eq('...inside it, in a solid nearer its own surface than the wall: that surface', cutJS(-0.1, boxDistJS([0.5, 0, 0], h), 'intersect'), { d: -0.1, cut: false })
    eq('...inside it, in a solid deeper than the wall is near: the wall, the cut face', cutJS(-0.8, boxDistJS([0.5, 0, 0], h), 'intersect'), { d: -0.5, cut: true })
    eq('...inside it, in air: the scene as it was', cutJS(0.2, boxDistJS([0, 0, 0], h), 'intersect'), { d: 0.2, cut: false })
    let worstI = 0
    for (let i = 0; i < 2000; i++) {
        const q = [Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 6 - 3], d = Math.random() * 4 - 2
        const b = boxDistJS(q, h)
        if (b < 0 && d > 0) worstI = Math.max(worstI, cutJS(d, b, 'intersect').d - d)
        // never above the larger of the two distances (a lower bound where each is): max(d, box) exactly
        worstI = Math.max(worstI, Math.abs(cutJS(d, b, 'intersect').d - Math.max(d, b)))
    }
    eq('intersect: inside the box and outside every solid it changes nothing, and it is max(d, box) everywhere', worstI, 0)
}

//----------------------------------------------------------------------------------------------------------------------
// a new box's place, a unit change, the gizmo, the registry, the outline
//----------------------------------------------------------------------------------------------------------------------
{
    const f = sectionFit({ lo: [-1, -2, 0], hi: [1, 2, 3] })
    eq('a new box cuts away the +x half, a tenth of the largest size beyond the rest',
        [f.transform.pos, f.size], [{ x: 0.7, y: 0, z: 1.5 }, { x: 1.4, y: 4.8, z: 3.8 }].map(v => v))
    eq('...and none for no box', sectionFit(null), null)

    const d = scene()
    M.addSectionBox(d, 'root', { id: 'cut', transform: T([1, 0, 0]), size: { x: 2, y: 3, z: 4 } })
    for (const how of ['dimensions', 'scale']) {
        const e = structuredClone(d)
        changeUnit(e, 'mm', how)
        const C = boxCorners(e, 'cut')
        eq(`a unit change (${how}): the box where it was, in mm`, [C[0], C[7]].map(c => c.map(v => Math.round(v))), [[0, -1500, -2000], [2000, 1500, 2000]])
    }
    eq('the gizmo\'s cubes stretch its size', stretchOf(M.find(d, 'cut').node), { x: [{ k: 'size', c: 'x' }], y: [{ k: 'size', c: 'y' }], z: [{ k: 'size', c: 'z' }] })
    const rows = sceneParams(d).filter(r => r.path.startsWith('scene/cut/'))
    ok('the registry has its place and its size, live', rows.some(r => r.path === 'scene/cut/size' && r.kind === 'live'), rows.map(r => r.path).join(', '))
    const C = boxCorners(d, 'cut')
    eq('its outline\'s corners', [C[0], C[7]], [[0, -1.5, -2], [2, 1.5, 2]])
    eq('a double click frames it', [focusBox(d, 'cut').lo, focusBox(d, 'cut').hi], [[0, -1.5, -2], [2, 1.5, 2]])
}

console.log(`section: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
