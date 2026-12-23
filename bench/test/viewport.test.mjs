//======================================================================================================================
// THE VIEWPORT BENCH (bench/viewport.js). Run:
//   node bench/test/viewport.test.mjs
//
// No GPU: how fast the Viewport is, is the user's card's to say. What is checked: four bench scenes six ways in order, one
// camera, environment and box measurer a scene, the as-data rows one scene object and the baked rows another (nothing but
// the settings changed within either); each row's settings the mode its label says, through the preset the page uses; the
// Viewport's kernels asked for in its rows alone; the last row the first again.
//======================================================================================================================
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { viewportTest, SCENES, WAYS } from '../viewport.js'
import { MODE, effective } from '../../lib/pathtracer/quality.js'
import { UniformSpec } from '../../lib/pathtracer/core/uniforms.schema.js'
import { wantsViewport } from '../../lib/pathtracer/core/viewport.js'

let pass = 0, fail = 0
const ok = (name, cond, extra = '') => { if (cond) { pass++; return } fail++; console.log(`FAIL  ${name}${extra ? '\n      ' + extra : ''}`) }
const warn = console.warn; console.warn = () => { }
const t = await viewportTest(async url => readFileSync(fileURLToPath(url), 'utf8'))
const C = t.cases, defaults = Object.fromEntries(Object.entries(UniformSpec).map(([k, s]) => [k, s.def]))
ok('a bench test of its own', t.id === 'viewport-cost' && t.kind === 'bench')
ok('every scene six ways, and the drift row', SCENES.every(Boolean) && C.length === SCENES.length * WAYS.length + 1, `${C.length} rows`)
const mode = { viewport: MODE.VIEWPORT, diffuse: MODE.SKETCH, sketch: MODE.SKETCH, draft: MODE.DRAFT }
SCENES.forEach(([key, label], s) => {
    const rows = C.slice(s * WAYS.length, (s + 1) * WAYS.length)
    ok(`${label}: its rows in order, each its label`, rows.every((r, i) => r.way === WAYS[i][0] && r.label === `${label}, ${WAYS[i][1]}`))
    ok(`${label}: one camera, environment and box measurer`, rows.every(r => r.camera === rows[0].camera && r.environment === rows[0].environment
        && r.measureBoxes === rows[0].measureBoxes))
    const data = rows.filter(r => r.data), bk = rows.filter(r => r.baked)
    ok(`${label}: four as data, two baked, one scene each`, data.length === 4 && bk.length === 2 && data.every(r => r.scene === data[0].scene && r.scene.data)
        && bk.every(r => r.scene === bk[0].scene && r.scene.baked))
    for (const r of rows) {
        const what = r.way.split('-')[1], e = effective({ ...defaults, ...r.environment, ...r.set })
        ok(`${r.label}: traced as its label says`, e.renderMode === mode[what] && (what === 'draft' || e.sketchDiffuse === (what === 'sketch' ? 0 : 1)),
            JSON.stringify(r.set))
        ok(`${r.label}: the Viewport's kernels only where it is the mode`, !!wantsViewport({ ...defaults, ...r.set }) === (what === 'viewport'))
    }
})
ok('the last row is the first again', C.at(-1).scene === C[0].scene && JSON.stringify(C.at(-1).set) === JSON.stringify(C[0].set) && /drift/.test(C.at(-1).label))

console.warn = warn
console.log(`viewport bench: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
