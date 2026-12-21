//======================================================================================================================
// CROSS-SECTION BOX -- the scene cut open (model version 32; the user, 2026-12-21: "a cross-section object (a box) at
// scene level, and the cut faces a colour of their own. It can be done by hand with a box, but that is risky: you have to
// make a group and change objects").
//
// A BOX IS AN OBJECT OF ITS OWN TYPE, `type: 'section'`, as the haze box is (hazebox.js) and for the same reason: its shape
// has to stay known -- codegen cuts every object with it exactly -- and a code node's cannot. It has what every object
// has: a place in the tree, a transform the handles move and turn, a size (its `size` parameter, the full edge lengths in
// its own frame, centred on its origin, stretched by the Transform gizmo's cubes). And a MATERIAL, which the haze box has
// not: what the cut faces are made of -- a matte colour by default (SECTION_COLOUR), any material of the scene's.
//
// WHAT IT DOES: everything solid inside the box is taken away, and where the box's walls pass through a solid they are
// that solid's new surface, in the box's material. One a scene (model.js refuses a second): nobody asked for more, and two
// boxes cutting would need saying whether they cut together or one after the other.
//
// NOT A GROUP AROUND THE SCENE LESS A BOX, which is what doing it by hand means and what the user had in mind. A group
// that subtracts makes its children ONE shape, a union, so whatever sits inside something else vanishes into it: the LED
// die in its silicone dome, a lens in its holder, the glass in a lamp (codegen.js combinedGroups says why a CSG group's
// shapes are a union). And it would put every object in one CSG group, where the per-object culling boxes do nothing.
// Instead codegen cuts the scene's own answer once, after every object has folded into it (codegen.js THE CROSS-SECTION):
//   d' = max(d, -box)
// with d the scene's distance as the march has it -- the nearest surface by |d|, negative inside a solid. Each object is
// cut where it is, the die and the dome alike, and every scene build has it -- codegen, as data, baked, the pick, the
// optics trace -- because it is the last line of the one function they all compile. A lower bound wherever d is one (a
// culled node's box too): the march never steps through a cut face. Inside the box the medium is the air's, so a ray (or
// the camera) there is in nothing.
//
// LIGHTS ARE CUT TOO: a light's face inside the box is not drawn, but the light still shines from the whole of it -- light
// sampling and the photons start from its face as it is set (lightFace), so the picture is lit as the whole lamp lights
// it. What the user asked for is a view inside; leaving a cut-off light dark would change the lighting being looked at.
//
// TWO SETTINGS (version 33; the user, 2026-12-21: "give it two more options: either subtract or intersect mode, and should
// the box limit the rays too"), `section` on the node over SECTION_DEFAULTS, a setting at its default not stored:
//   mode       'subtract' takes away what is inside the box (d' = max(d, -box)); 'intersect' keeps only what is inside it
//              and takes away the rest (d' = max(d, box)) -- one part of an assembly looked at alone, its cut faces where
//              the box's walls pass through it. Either way a lower bound wherever d is one, and the air where the box has
//              taken the solid away. A compile: the sign is in the text.
//   limitRays  whether the box's walls stop the optics trace's rays, as a ray limiter does (the user: "the rays stop at the
//              edge of the box"): every ray that reaches a wall, from either side, ends there -- a light inside an
//              intersecting box traces only to its walls, one outside a subtracting box no further than them. Only in
//              the optics copies (codegen.js emitSection's `wall`), never in the picture, and like every optics role only
//              while the scene's analysis is on (model.js toTree). Off by default: a box of version 32 stopped nothing.
//
// Pure functions over the document or codegen's tree, so tested in node (test/section.test.mjs).
//======================================================================================================================

export const SECTION_PARAMS = Object.freeze({ size: Object.freeze({ x: 1, y: 1, z: 1 }) })
/** Which of its parameters the Transform gizmo's cube on each axis multiplies (stretch.js), as the haze box's. */
export const SECTION_STRETCH = Object.freeze({ x: ['size.x'], y: ['size.y'], z: ['size.z'] })
/** The cut faces' colour when the scene has no material for them yet: a matte red, as section drawings hatch theirs --
 *  a choice, not seen. */
export const SECTION_COLOUR = Object.freeze({ r: 0.8, g: 0.12, b: 0.08 })
export const SECTION_MATERIAL_LABEL = 'cross-section'
/** Its settings at their defaults: what a box of version 32 did. */
export const SECTION_DEFAULTS = Object.freeze({ mode: 'subtract', limitRays: false })
export const SECTION_MODES = Object.freeze(['subtract', 'intersect'])
/** A box's settings, its own over the defaults. */
export const sectionSettings = node => ({ ...SECTION_DEFAULTS, ...(node?.section || {}) })

/** Everything wrong with a section box, as strings (its material is checked as any object's, model.js validate). */
export function sectionProblems(n) {
    const p = [], id = n.id
    const s = n.params?.size
    if (!s || !['x', 'y', 'z'].every(k => Number.isFinite(s[k]) && s[k] > 0)) p.push(`'${id}': a section box needs a size {x, y, z} > 0`)
    for (const k of Object.keys(n.params || {})) if (k !== 'size') p.push(`'${id}': a section box has no parameter '${k}'`)
    if (n.code !== undefined) p.push(`'${id}': a section box has no code`)
    if (n.constants !== undefined || n.ranges !== undefined) p.push(`'${id}': a section box has no constants or ranges`)
    if (n.section !== undefined) {
        const S = n.section
        if (!S || typeof S !== 'object' || Array.isArray(S)) p.push(`'${id}': a section box's settings are an object`)
        else {
            for (const k of Object.keys(S)) if (!(k in SECTION_DEFAULTS)) p.push(`'${id}': a section box has no setting '${k}'`)
            if ('mode' in S && !SECTION_MODES.includes(S.mode)) p.push(`'${id}': a section box's mode is ${SECTION_MODES.map(m => `'${m}'`).join(' or ')}`)
            if ('limitRays' in S && typeof S.limitRays !== 'boolean') p.push(`'${id}': a section box's limitRays is true or false`)
        }
    }
    for (const k of ['light', 'haze', 'warp', 'pattern', 'opticsRole', 'ownMaterial', 'join', 'joinBlend', 'joinShape'])
        if (n[k] !== undefined) p.push(`'${id}': a section box has no ${k}`)
    return p
}

/** The section box's node in a document, the first one, or null (one a scene: model.js). */
export function sectionNode(doc) {
    let found = null
    const go = n => { if (found || !n) return; if (n.kind === 'object' && n.type === 'section') { found = n; return } (n.children || []).forEach(go) }
    go(doc?.root)
    return found
}

/** A box that cuts away the +x half of what lies within `box` ({ lo, hi } in the world), a margin beyond it on every other
 *  side: where a new section box starts, so it shows something at once in a scene of any size and unit. The cut plane
 *  through the middle, x = the box's centre -- the half section an assembly drawing shows. null for no box. */
export function sectionFit(box, margin = 0.1) {
    if (!box || !box.lo || !box.hi || box.lo.some((v, k) => !(Number.isFinite(v) && Number.isFinite(box.hi[k]) && box.hi[k] >= v))) return null
    const ext = box.hi.map((v, k) => v - box.lo[k]), m = Math.max(...ext) * margin || 1
    const c = box.lo.map((v, k) => (v + box.hi[k]) / 2)
    const lo = [c[0], box.lo[1] - m, box.lo[2] - m], hi = [box.hi[0] + m, box.hi[1] + m, box.hi[2] + m]
    return { transform: { pos: { x: (lo[0] + hi[0]) / 2, y: (lo[1] + hi[1]) / 2, z: (lo[2] + hi[2]) / 2 }, rot: { x: 0, y: 0, z: 0 }, scale: 1 },
             size: { x: hi[0] - lo[0], y: hi[1] - lo[1], z: hi[2] - lo[2] } }
}

/** THE CUT, AS THE SHADER MAKES IT (codegen.js sectionCut), for the tests: the scene's distance `d` at a point whose
 *  signed distance to the box is `box` (negative inside), in `mode` -> { d, cut }: the distance after it, and whether the box's wall
 *  is the surface there (the section's material). */
export function cutJS(d, box, mode = 'subtract') {
    const c = mode === 'intersect' ? box : -box
    return c > d ? { d: c, cut: true } : { d, cut: false }
}
/** A box's signed distance, half-sizes h, at q in its frame: what the shader computes (sdBox's). */
export function boxDistJS(q, h) {
    const b = q.map((v, k) => Math.abs(v) - h[k])
    return Math.hypot(...b.map(v => Math.max(v, 0))) + Math.min(Math.max(...b), 0)
}
