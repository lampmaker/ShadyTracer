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
    eq('a file of 31 is read, and is version 32 with nothing changed', [back.version, back.root.children.map(c => c.id)], [M.VERSION, ['dome', 'die', 'lamp']])
    ok('version 32 is this one', M.VERSION === 32)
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
