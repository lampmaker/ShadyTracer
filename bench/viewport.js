//======================================================================================================================
// WHAT THE VIEWPORT COSTS (0.next; the user, 2026-12-23: a very fast render without noise, for visualising and building a
// scene, where the light matters less). A bench test of its own (Tests > viewport-cost).
//
// THE QUESTION: whether one fixed ray a pixel (lib/pathtracer/core/viewport.js) is fast enough to build in, on the
// user's card, and how much of that is the mode rather than the build. The scene as data is what is shown while edits
// come (builder/scenedata.js), and in the builds run of 0.33.1 it took many times the baked scene's time, so a mode
// that only wins on the baked build would not help an edit. If the as-data Viewport row is still slow, the next step is
// triangles (a mesh per object), not a cheaper shade.
//
// THE ROWS, each scene's back to back -- one document, camera, environment and set of measured boxes:
//   as data: Viewport; Sketch, everything diffuse; Sketch; Draft       what the preview modes cost during an edit
//   baked: Viewport; Sketch, everything diffuse                        ...and once the edits have stopped
// Sketch with everything diffuse is the nearest picture there was: one flat-lit surface a pixel, through the whole
// wavefront chain. A Viewport row's sample is a whole frame of it: the cones, the march, the surface and the shade. In the
// page it draws 16 of them and then none, so at rest it costs only the display.
// The photon map is off in every row, as in every bench (tests.js BENCH_BASE); the page's Draft has it on.
// Not compiled uncached: the question is the frame. The last row is the first again.
//======================================================================================================================

import * as Model from '../builder/model.js'
import { baked } from '../builder/bake.js'
import { BENCH, benchUrl, sceneOf, boxesFor } from './index.js'
import { SCENES as ALL } from './scenedata.js'
import { liveInBench } from './bake.js'
import { presetValues } from '../lib/pathtracer/quality.js'

/** The bench scenes it runs: a plain one, the demo, the warped cubes and the one that is mostly relief. */
export const SCENES = ['showcase', 'demo', 'Menger_cubes', 'noise'].map(key => ALL.find(s => s[0] === key))

const VIEW = presetValues('viewport'), SKETCH = presetValues('sketch')
/** The ways, in the order of a scene's rows: [key, label, baked?, settings]. */
export const WAYS = [
    ['data-viewport', 'as data, Viewport', false, VIEW],
    ['data-diffuse', 'as data, Sketch (everything diffuse)', false, { ...SKETCH, sketchDiffuse: 1 }],
    ['data-sketch', 'as data, Sketch', false, { ...SKETCH, sketchDiffuse: 0 }],
    ['data-draft', 'as data, Draft', false, presetValues('draft')],
    ['baked-viewport', 'baked, Viewport', true, VIEW],
    ['baked-diffuse', 'baked, Sketch (everything diffuse)', true, { ...SKETCH, sketchDiffuse: 1 }],
]

/** The test as a bench test. `load(url)` returns a file's text: fetch in the page, readFileSync in node. */
export async function viewportTest(load) {
    const cases = []
    for (const [key, label, file, camera] of SCENES) {
        const doc = Model.parse(await load(benchUrl(file)))
        const measureBoxes = boxesFor(doc), environment = doc.environment ? structuredClone(doc.environment) : {}
        const data = sceneOf(doc, `viewport-${key}-data`, true), bake = baked(sceneOf(doc, `viewport-${key}-baked`), { live: liveInBench })
        for (const [way, how, isBaked, set] of WAYS)
            cases.push({ label: `${label}, ${how}`, scene: isBaked ? bake : data, camera, environment, measureBoxes, set: { ...set }, way,
                         ...(isBaked ? { baked: true } : { data: true }) })
    }
    cases.push({ ...cases[0], label: `${cases[0].label}, again (drift check)` })
    return {
        id: 'viewport-cost', kind: 'bench',
        title: 'What the Viewport costs: Viewport, Sketch and Draft on the scene as data, Viewport and Sketch baked, 1280 x 720, fixed camera',
        note: 'One sample per trace, each awaited; wall clock, then GPU time per kernel. Each scene as data (what is shown while'
            + ' you edit): Viewport, Sketch with everything diffuse, Sketch, Draft; then baked (once the edits stop): Viewport,'
            + ' Sketch with everything diffuse. The same document, camera and measured boxes; the photon map off. Read "gpu ms"'
            + ' down a scene\'s rows: under about 16 ms, an edit or a camera move is drawn at 60 frames a second. A Viewport'
            + ' picture is whole after one sample; the others\' are noisy or jagged after one. The last row is the first again:'
            + ' if it differs from row 1, so may every row. Save the whole text with the machine\'s name. (bench/viewport.js.)',
        size: BENCH.size, warmup: BENCH.warmup, timed: BENCH.timed, kernels: BENCH.kernels, pipelined: BENCH.pipelined,
        cases,
    }
}
