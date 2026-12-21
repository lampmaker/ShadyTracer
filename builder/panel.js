//======================================================================================================================
// PANEL -- the properties of whatever is selected in the builder's tree.
//
// ONE EDITOR PER VALUE. A node's parameters used to arrive on the Scene page as well, as
// generic scene-uniform sliders -- which wrote the uniform and never the document, so a scene
// tuned there and then saved came back as it was before. codegen no longer gives builder
// parameters a `gui`, and this panel is the one place they are edited: the document first,
// then the renderer.
//
// TWO KINDS OF EDIT, and the difference is the same one the renderer draws between a uniform
// and a constant:
//   LIVE        a parameter value. It is a uniform (codegen names it p_id), so BUILDER.live
//               pokes it and the next frame uses it -- no compile.
//   STRUCTURAL  an object's material, a material's code, the enable toggle. The shader text changes, so it
//               goes through apply(): probe compile, then setScene.
//   and a label is neither -- it only redraws the tree.
//
// LOCKED ROWS (model.js lockOf, setLock): "lock position" and "lock parameters" sit above the position, and a row a lock
// holds is drawn disabled, a vector without the + that opens its sliders -- so it shows its number and nothing here
// moves it. Its definition (the pencil, the cross, the +) and the code stay editable: a lock is against the slip of a
// hand on a value, and those are deliberate.
//
// THE SAME VALUES ARE PARAMETERS (builder/params.js, lib/shell/params.js): the timeline, a script,
// the command palette reach them by path. What happens after a value changes is makeAfter's, for
// this panel and those alike, so an edit here and an edit from a timeline cannot differ. Each row
// tells the registry when it changed a value, so everything else that shows it follows. It does NOT
// show the path: a tooltip on every row was too much for something wanted now and then (the user);
// the Parameters panel copies it on a right-click.
//======================================================================================================================

/**
 * @param table     a PropertyTable (the Builder page's) to put a folder in
 * @param BUILDER   installBuilder's object
 * @param onLabel   () => void -- a label changed; redraw the tree
 * @param onStructure () => void -- the shader changed; re-apply if the builder scene is showing
 * @param onApply   () => void -- compile and show the builder scene now (the code editor's apply)
 * @param params    the parameter registry (lib/shell/params.js), optional: told of each edit made here
 * @param environment () => the renderer's settings now (RT.get) -- what a scene without an environment of
 *                  its own shows, and takes with it when first edited (model.js ENVIRONMENT)
 * @param help      (page id, anchor) => void, optional -- open the Help at that page: a code box's "Functions you can
 *                  call…" (help/reference/code.md). Without it, no such button.
 */
import { openParamDialog } from './paramdialog.js'
import { sourceTable } from './sources.js'
import { shapesOf, isCsg } from './codegen.js'
import { recipeOf, parseRecipe, applyRecipe } from './recipe.js'
import { RAYFILES, rayBox } from '../optics/rayfiles.js'
import { raysXYZ } from '../lib/pathtracer/optics/zemax.js'
import { rayFileColour } from '../lib/pathtracer/optics/sources.js'
import { XYZtoxy, xyToCctDuv } from '../lib/pathtracer/core/colorimetry.js'
import { drawSpectrum } from '../lib/pathtracer/optics/spectrumchart.js'
import { cri } from '../lib/pathtracer/core/cri.js'
import { UNITS } from '../lib/pathtracer/core/photometry.js'
import { changeUnit } from './unitchange.js'
import { openUnitDialog } from './unitdialog.js'
import { visibilityOf, HAZE_G_MAX } from './hazebox.js'
import { warpOwner, WARP_NAMES } from './warp.js'
import { estimateBox } from './bounds.js'
import { makeAfter } from './params.js'
import { codeOnly, wgslTypeOf, isProfile, isPath } from './codegen.js'
import { codeHelper, placeInsert } from './codehelper.js'
import { imageTextureReads } from './coderef.js'
import { SEG, SEGBTN } from '../lib/pathtracer/strip.js'
import { lit } from '../lib/pathtracer/icons.js'
import { imageFromFile, slotKey, withHeights, PROJECTIONS, WRAPS, FILTERS, FACES, IMAGE_MAX_EDGE, HDR_TYPE } from './images.js'
import { RADIANCE_EFFICACY, PHOTO_WHITE_CD } from '../lib/pathtracer/core/envimage.js'

/** WHAT EACH ENVIRONMENT SETTING DOES (model.js ENVIRONMENT, the renderer's Lighting schema), said on its row. Every key
 *  has one (test/panel.check.mjs): a setting added to the schema with none fails there. Numbers are typical values, not
 *  measurements of this renderer. */
export const ENVIRONMENT_HELP = {
    envMode: 'What lights a scene without environment code of its own: the sun & sky, or the studio. A start below gives '
        + 'the scene its own code, and this no longer matters.',
    studioIlluminance: 'How much light the studio gives, in lux on a level surface facing up. An office is about 500 lx, '
        + 'an overcast day outdoors 10 000.',
    studioColor: 'The studio light\'s colour. Only its hue counts: the brightness is the lux above, whatever colour is chosen.',
    studioTop: 'How much more light comes from above than from the horizon: 0 the same from every direction, 1 twice as much '
        + 'straight up as at the horizon, and none from straight below.',
    sunHint: 'Whether the environment has a sun that light sampling and the sun\'s photons aim at: a cone where the rows '
        + 'below put it. The code says what is in it -- the sun & sky draws its disc there. Off for an environment with no '
        + 'sun (a studio, stars, a photograph without one): the cone would only be sampled for nothing.',
    sunOutside: 'The sunlight above the atmosphere, in lux on a surface facing the sun: the real sun gives 128 000. What reaches '
        + 'the ground -- about 95 000 at 45 degrees up -- and how bright the sky is follow from it and the air, so a low sun is '
        + 'dimmer, redder and lights a darker sky.',
    sunDiameter: 'How big the sun looks, in degrees: 0.53 is the real sun. Larger gives softer shadow edges, as a hazy sun does.',
    uSunAzimuth: 'Which way the sun is, as a compass bearing in degrees: 0 towards the scene\'s +y, 90 towards +x, -90 '
        + 'towards -x.',
    uSunElevation: 'How high the sun is, in degrees above the horizon: 90 overhead, 0 on the horizon, below 0 it has set.',
    uSkyTurbidity: 'Haze in the air: 0 the clearest; higher scatters more, for a hazier, paler sky, a dimmer, redder sun and a '
        + 'brighter glow round it.',
    envImageLuminance: 'How bright the image is: the luminance, in cd/m², of a pixel of value 1.0. 179 for a calibrated Radiance '
        + '.hdr (its own lm/W: the file then gives its real luminance); a photograph is set to a daylight sky\'s 5000 at its '
        + 'white when loaded -- set it by eye, or to what a light meter read there.',
    envImageTurn: 'The image turned about the vertical, in degrees, anticlockwise seen from above: where its middle faces.',
    envCache: 'On: the environment\'s code is run once a change, into a texture every ray reads -- fast, whatever the code costs '
        + '(a fractal of stars is slow). The sun\'s cone is still the code\'s own, exact. Off: the code for every ray. Detail finer '
        + 'than the texture\'s pixels is averaged.',
    envCacheSize: 'The texture\'s width in pixels (its height half that): 2048 is 0.18 degree a pixel. 4096 keeps finer detail '
        + '(small stars) and takes 128 MB of the graphics card\'s memory.',
}

/* THE VIEW'S ROWS' TOOLTIPS (0.66.0): the scene row's camera and exposure folders, the popovers' fields */
export const CAMERA_HELP = {
    mode: 'orbit: the camera turns about its target (drag to turn, wheel to come closer). fps: it stands where it is and looks about.',
    camtype: 'Perspective, as an eye or a lens sees; or orthographic, parallel: sizes do not shrink with distance, as a drawing.',
    azimuth: 'Which way round the target the camera stands, in degrees, from +x towards +y.',
    elevation: 'How high it looks from, in degrees from straight above: 90 is level, 0 looks straight down.',
    distance: 'How far from the target, in the scene\'s unit.',
    fov: 'The field of view, in degrees across the picture\'s height: smaller is a longer lens.',
    dimensions: 'The parallel view\'s width, in the scene\'s unit.',
    aperture: 'The lens\'s diameter, in the scene\'s unit: 0 is a pinhole, everything sharp; larger blurs what is off the focus.',
    focus: 'The distance in focus, in the scene\'s unit: 0 is the target\'s.',
    roll: 'The camera turned about its own line of sight, in degrees: positive turns the picture clockwise. Ctrl + drag on the picture turns it too.',
    target: 'What the camera looks at, in the scene\'s unit.',
    position: 'Where the camera stands, in the scene\'s unit.',
    pose: 'The whole camera as one value for the Timeline: where it stands, what it looks at, which way is up and its '
        + 'field of view. A track on it keys all of them at once. Flag it with \u25C7 to keep it offered while only animated values are.',
}
export const EXPOSURE_HELP = {
    whiteK: 'The white balance: the colour of light that should look white, as a camera\'s, in kelvin. 6506 is the screen\'s own white '
        + '(D65): no change. Daylight is about 5500, a sunlit white wall under the default sun and sky about 5200, a halogen lamp '
        + '3000. Only the picture shown changes: the light, the readings and the false-colour views do not.',
    whiteTint: 'The white balance\'s tint, green to magenta: the white\'s distance from the blackbody line, in thousandths (Duv x 1000).',
    whiteAuto: 'On: the white is what the environment puts on a level white surface -- the sun\'s light and the sky\'s together, as a '
        + 'camera\'s auto white balance takes a grey card lying in the open. The lamps are not counted. Off: the two rows above.',
    exposureEV: 'The exposure when auto exposure is off, as a camera\'s EV at ISO 100: 15 is a sunlit scene, 12 overcast, 7 an office, 2 a candle-lit room.',
    autoExposure: 'On: the picture is metered as it builds up, as a camera\'s meter would. Off: the EV above.',
    exposureComp: 'Auto exposure\'s correction, in stops: + brighter, - darker.',
    aeSpeed: 'How fast auto exposure follows the picture: the share of the way it goes each frame.',
    aeHeadroom: 'How many stops above white the brightest part of the picture may be before auto exposure darkens it.',
    toneMap: 'How light above white is brought into the picture: PBR Neutral keeps hues; AgX and the filmic curves look like a camera\'s; none clips.',
    contrast: 'More or less contrast, after the tone curve.',
    saturation: 'More or less colour, after the tone curve.',
    brightness: 'Lighter or darker, after the tone curve.',
}

export function installBuilderPanel(table, BUILDER, { onLabel = () => { }, onStructure = () => { }, onApply = () => { }, params = null,
                                                      environment = () => ({}), itemSample = null, view = null, help = null } = {}) {
    const M = BUILDER.model
    // the selection's own box, and the boxes of its categories after it (show says why they are apart)
    let folder = null, boxes = [], shownId = null

    /* A BINDING WHOSE CHANGE REACHES US FROM EVERY CONTROL IT HAS. PropertyTable gives a vec3
       a '+' that opens per-component sliders, and those report through binding._onChange --
       which only its own bindControls() sets. A plain addBinding().on('change') never sees
       them: the sliders moved the value in the document and nothing told the renderer, so
       dragging them did nothing on screen while the text field worked. Setting _onChange
       here, before PropertyTable's zero-timeout reads it, closes that; the refresh makes the
       vec3's own text follow the popup. */
    /* EVERY EDIT IS AN UNDO STEP, keyed by the control that made it: a drag on one slider, or
       a burst of typing in one field, coalesces into one step (history.js). */
    const A = makeAfter({ live: (id, k) => BUILDER.live(id, k), commit: key => BUILDER.commit?.(key), structure: () => onStructure(),
                          syncSources: () => BUILDER.syncSources?.(), onLabel: () => onLabel() })
    const live = (id, k) => A.live(id, k)
    const edited = key => BUILDER.commit?.(key)
    /* A ROW AS A PARAMETER: the registry told when it changed a value. The path is builder/params.js's
       spelling; a row with no entry there (a label, a choice) says nothing. */
    const said = path => { try { params?.changed(path, 'panel') } catch { } }
    /** A row's tooltip, on its label: what it is and what it does (the user, 2026-10-10: the scene's properties "make
     *  sure it has tooltips & explanations"). */
    const rowTip = (b, text) => { const l = b?.element?.querySelector?.('.tp-lblv_l'); if (l) l.title = text; return b }

    /* A NUMBER STAYS A NUMBER. Tweakpane's number field evaluates what is typed, and 0/0 is NaN; a NaN then made the
       field's own range NaN (propertytable.js widens a range to hold the value), so nothing typed after could put it
       right, and Tweakpane cannot draw one with no step -- the panel stopped at that row (the user, 2026-10-02). A
       change that is not a finite number is put back to the last one that was. */
    const keepFinite = (obj, key, b, last) => {
        if (typeof obj[key] !== 'number' || Number.isFinite(obj[key])) return false
        obj[key] = Number.isFinite(last) ? last : 0
        try { b.refresh() } catch { }
        return true
    }
    const bind = (folder, obj, key, opts, handler, path) => {
        const b = folder.addBinding(obj, key, opts)
        let last = obj[key]
        const h = ev => { if (keepFinite(obj, key, b, last)) return; last = obj[key]; handler(ev); if (path) said(path) }
        b._onChange = ev => { h(ev); try { b.refresh() } catch { } }
        b.on('change', h)
        if (path) flagRow(b, path)
        return b
    }

    /* ANIMATED (model.js setAnimated; the user, 2026-10-08): a ◇ before a value's name flags it as one to animate, ◆
       unflags it. A flagged value stays a uniform in the bake, so a timeline playing it keeps the baked scene shown;
       the scene's row lists the flagged values first, and the Parameters panel and the timeline's + track offer only
       those while any are. Offered where the registry has the value as LIVE (builder/params.js) -- not a compile-time
       one, nor one bound to its component's parameters (the registry has neither): there is no uniform to keep. One
       undo step; the tree is redrawn for its mark. The registry's entries are read once per panel drawn. */
    let entries = null
    const entryOf = path => {
        /* ...the scene's, and its view's: the camera and the exposure are the renderer's entries, at the renderer's paths
           (lib/pathtracer/params.js), which a timeline track names; the flag is the scene's (model.js setAnimated) */
        if (!entries) { entries = new Map(); try { for (const pre of ['scene', 'view/camera', 'view/exposure']) for (const e of params?.list?.(pre) || []) entries.set(e.path, e) } catch { } }
        return entries.get(path)
    }
    const FLAG_TIP = {
        on: 'Animated: kept a uniform when the scene is baked, listed first on the scene row, and offered alone by the timeline\'s + track. Click to unflag.',
        off: 'Flag as animated: kept a uniform when the scene is baked, so a timeline moving it does not leave the bake',
    }
    const flagIcon = (path, onToggle = () => { }) => {
        const doc = BUILDER.doc
        const on = M.isAnimated(doc, path)
        const transform = /\/transform\//.test(path) ? '\nPosition, rotation and scale are one uniform: all three stay live.' : ''
        const i = icon(on ? '\u25C6' : '\u25C7', (on ? FLAG_TIP.on : FLAG_TIP.off) + transform, el => {
            const now = !M.isAnimated(BUILDER.doc, path)
            try { M.setAnimated(BUILDER.doc, path, now) } catch (e) { console.warn('[panel]', e.message); return }
            edited(null)
            onLabel()
            el.textContent = now ? '\u25C6' : '\u25C7'
            el.title = (now ? FLAG_TIP.on : FLAG_TIP.off) + transform
            el.style.opacity = now ? '1' : '0.55'
            onToggle(now)
        })
        Object.assign(i.style, { marginLeft: '0', marginRight: '4px' })
        if (on) { i.style.opacity = '1'; i.onmouseleave = () => { i.style.opacity = M.isAnimated(BUILDER.doc, path) ? '1' : '0.55' } }
        else i.onmouseleave = () => { i.style.opacity = M.isAnimated(BUILDER.doc, path) ? '1' : '0.55' }
        i.className = 'builder-animate'
        return i
    }
    /* THE SCENE'S ANIMATED VALUES, at the top of the scene's row (the user, 2026-10-08: "these appear at the top of the
       scene in a list of adjustable properties"): each flagged value's control, through its registry entry -- so a
       change here is what the same change anywhere else is (makeAfter: the uniform, the undo step) -- with ⌖ to show
       where it lives and ◆ to unflag it. A vector is its numbers, x y z (a colour's r g b among them). A flag that
       names nothing any more (a node removed by hand from a file), or a value that is no longer live (made
       compile-time: model.js drops the flag then, a file may not), is listed so, to be unflagged. */
    function animatedFolder(parent, doc) {
        const paths = M.animatedPaths(doc)
        if (!paths.length) return
        /* the panel's first box, above the scene's own (its folder is the table's: show), so that what a timeline moves
           stays at the top of the scene as the user asked; Tweakpane's `index` puts it there */
        const at = table.children.findIndex(c => c.element === parent.element)
        const af = parent.addFolder({ title: `animated · ${paths.length}`, ...(at >= 0 ? { index: at } : {}) })
        { const t = af.element?.querySelector?.('.tp-fldv_t'); if (t) t.title = 'The values marked animated (◆), wherever they are in the scene: each stays a live value in the baked scene, so the Timeline can move it without a compile' }
        const redraw = () => { const at = shownId; setTimeout(() => { if (shownId === at) show(at) }) }
        const XYZ = ['x', 'y', 'z', 'w']
        for (const path of paths) {
            const e = entryOf(path)
            let b
            if (!e || e.kind === 'structural') {
                b = af.addBinding({ v: e ? `${e.label}: compile-time now` : `${path}: not in the scene` }, 'v', { readonly: true, label: '' })
            } else {
                const dims = e.dims | 0 || 1
                const r = dims === 1 && !e.options ? fitRange({ min: e.min, max: e.max }, e.get()) : e
                const opts = { label: String(e.label ?? path), ...(e.options ? { options: e.options } : {}),
                               ...(dims === 1 && r.min != null ? { min: r.min } : {}), ...(dims === 1 && r.max != null ? { max: r.max } : {}),
                               ...(dims === 1 && e.step != null ? { step: e.step } : {}),
                               // no range: open, as typedOpts says why (a range of PropertyTable's own clamps a negative to 0)
                               ...(dims === 1 && !e.options && e.min == null && e.max == null ? { min: -Infinity } : {}) }
                const H = dims === 1
                    ? { get v() { return e.get() }, set v(x) { e.set(x); said(path) } }
                    : { v: Object.fromEntries(e.get().map((x, i) => [XYZ[i], x])) }
                b = af.addBinding(H, 'v', opts)
                if (dims > 1) b.on('change', () => { e.set(XYZ.slice(0, dims).map(c => +H.v[c])); said(path) })
                { const l = b.element.querySelector('.tp-lblv_l'); if (l) l.title = `${e.label}${e.unit ? ` (${e.unit})` : ''}${e.help ? '\n' + e.help : ''}\nAnimated: kept live in the baked scene, for the Timeline to move` }
            }
            const label = b.element.querySelector('.tp-lblv_l')
            if (!label) continue
            label.prepend(flagIcon(path, on => { if (!on) redraw() }))
            if (!label.title) label.title = `${path}: flagged animated, but no live value carries it here -- a compile moves it`
            if (e?.reveal) label.appendChild(icon('\u2316', 'Show where this is set', () => { try { e.reveal() } catch (x) { console.warn('[panel]', x.message) } }))
        }
    }
    function flagRow(b, path) {
        const e = entryOf(path)
        if (!e || e.kind === 'structural') return
        const label = b?.element?.querySelector?.('.tp-lblv_l')
        if (label) label.prepend(flagIcon(path))
    }

    /* A PATH'S VERDICT FOLLOWS ITS NODE'S PARAMETERS: a slider on `rise` can make a path that names it unsound (it then
       draws nothing), so each path editor's check runs again when one of its node's values changes here */
    const rechecks = new Map()          // node id -> [check]
    const recheck = id => { for (const f of rechecks.get(id) || []) try { f() } catch { } }
    /* A SLIDER DRAGGED WHILE THE PANEL IS REDRAWN went on following the mouse -- Tweakpane listens on the document --
       on its element, detached and 0 wide, and wrote NaN into the document (measured headless: 0.33 became NaN). So a
       redraw ends a drag begun in the panel first, with the mouse released where the pointer is: released at (0, 0)
       it set the slider to its minimum. */
    const doc0 = table.container?.ownerDocument ?? globalThis.document
    let pointer = { x: 0, y: 0 }, dragIn = false
    doc0?.addEventListener('mousemove', e => { pointer = { x: e.clientX, y: e.clientY } }, true)
    doc0?.addEventListener('mousedown', e => { dragIn = [folder, ...boxes].some(f => f?.element?.contains(e.target)) }, true)
    doc0?.addEventListener('mouseup', () => { dragIn = false }, true)
    const endDrag = () => {
        if (!dragIn) return
        dragIn = false
        try { doc0.dispatchEvent(new MouseEvent('mouseup', { clientX: pointer.x, clientY: pointer.y, bubbles: true })) } catch { }
    }
    // a build while the table is out of the document is built again once it is in it (the end of this function says why)
    const host = table.element ?? table.container ?? null
    let builtOut = false
    const clear = () => {
        builtOut = !!host && !host.isConnected
        endDrag()
        for (const f of [...boxes, folder]) try { f?.dispose() } catch { }
        folder = null; boxes = []; rechecks.clear(); entries = null; viewFolders.length = 0
    }

    /* THE VIEW'S FOLDERS FOLLOW THE VIEW (0.66.0): a drag in the picture, the popover, a timeline -- the renderer tells
       (view.watch), and an open folder is refreshed once a frame at most; a folded one costs nothing */
    const viewFolders = []
    let following = 0
    view?.watch?.(() => {
        if (following || !viewFolders.length) return
        following = (globalThis.requestAnimationFrame ?? (f => setTimeout(f, 16)))(() => {
            following = 0
            for (const f of viewFolders) if (f.expanded) try { f.refresh() } catch { }
        })
    })

    /* WHAT A MATERIAL ITEM IS SHOWN ON, while it is edited (library/edit.js): one of the studio's sample
       shapes at one of its sizes, or "its own" once changed by hand. The host hands the hook in --
       { choices, sizes, of(doc) -> { shape, size } | 'own' | null, set(doc, shape, size) } -- because the
       shapes are the library's, and the builder does not import it. Structural (a different shape is a
       different shader) and one undo step; saved as the item's preview. Choosing one keeps the other; the
       size is offered only for one of the shapes (pick a shape first, for a sample of its own). */
    const sampleRow = (folder, doc) => {
        if (!itemSample || doc.libraryItem?.kind !== 'material') return
        const now = itemSample.of(doc)
        const std = now && typeof now === 'object' ? now : null
        const opts = Object.fromEntries(itemSample.choices.map(k => [k, k]))
        if (now === 'own') opts['its own'] = 'own'
        if (now == null) opts['(none)'] = ''
        /* the size as TEXT: a number binding with options is still a number to PropertyTable, which gives one
           with no range of its own a maximum of max(value, 100) -- 200 was clamped, snapped back to 50, and
           no change was ever reported */
        const S = { sample: std?.shape ?? (now === 'own' ? 'own' : ''), size: String(std?.size ?? itemSample.sizes[0]) }
        const pick = (shape, size) => {
            const id = shownId
            try { itemSample.set(doc, shape, size) } catch (e) { console.warn('[builder] sample:', e.message); return }
            edited(null)
            onLabel(); onStructure()
            // after this change event has finished: the binding that fired it is disposed
            setTimeout(() => { if (shownId === id) show(id) })
        }
        const tip = (b, text) => { const l = b.element.querySelector('.tp-lblv_l'); if (l) l.title = text }
        const b = folder.addBinding(S, 'sample', { label: 'sample', options: opts })
        tip(b, 'The shape the material is shown on, here and in its picture -- real size, in mm')
        b.on('change', ev => { if (itemSample.choices.includes(ev.value)) pick(ev.value, +S.size) })
        if (!std) return
        const z = folder.addBinding(S, 'size', { label: 'sample size',
            options: Object.fromEntries(itemSample.sizes.map(v => [`${v} mm`, String(v)])) })
        tip(z, 'How big it is: a pattern that is large in life -- marble\'s veins, concrete\'s stains -- shows on the larger one')
        z.on('change', ev => pick(std.shape, +ev.value))
    }

    /* ANOTHER SCENE'S CARD (builder/scenestrip.js, 0.63.0): a card over the tree chosen with one click -- selecting it
       compiles nothing, so what it shows is read from the project, not the renderer: its picture, its name (renamed
       here, as the open scene is by its label), what is in it, and what can be done with it, by the host's hands
       (`actions`: open, duplicate, exportScene, remove, rename). */
    let card = null
    const showScene = (key, opts = {}) => {
        clear()
        shownId = null
        const s = BUILDER.projectModel.scene(BUILDER.project, key)
        card = s ? { key, ...opts } : null
        if (!s) return
        const { picture = null, info = '', actions = {} } = opts
        folder = table.addFolder({ title: 'Scene, not open' })
        const t = folder.element?.querySelector?.('.tp-fldv_t')
        if (t) t.title = 'A scene of this project, not the one being worked on: choosing it compiled nothing. Open it to work on it.'
        const L = { label: s.doc.title }
        const lb = rowTip(folder.addBinding(L, 'label', { label: 'label' }), 'The scene\'s name: its card, and the file it saves as')
        lb.on('change', ev => { const v = String(ev.value ?? '').trim(); if (v && v !== s.doc.title) actions.rename?.(key, v) })
        const pic = document.createElement('div')
        pic.className = 'builder-scene-pic'
        Object.assign(pic.style, { height: '120px', margin: '4px 6px 6px', borderRadius: '4px', overflow: 'hidden', background: '#0b0d0f',
            display: 'grid', placeItems: 'center', color: '#5d6b77', font: '11.5px system-ui, sans-serif', textAlign: 'center' })
        if (picture) {
            const img = document.createElement('img')
            Object.assign(img.style, { width: '100%', height: '100%', objectFit: 'cover', display: 'block' })
            img.src = picture; img.alt = ''
            pic.appendChild(img)
        } else pic.textContent = 'no picture yet: it is taken while the scene is shown'
        lb.element.before(pic)
        if (info) folder.addBinding({ info }, 'info', { readonly: true, label: '', multiline: true, rows: Math.min(4, info.split('\n').length) })
        if (actions.open) folder.addButton({ title: '▶ Open it (a compile)' }).on('click', () => actions.open(key))
        if (actions.duplicate) folder.addButton({ title: 'Duplicate (you stay here)' }).on('click', () => actions.duplicate(key))
        if (actions.exportScene) folder.addButton({ title: 'Export scene file…' }).on('click', () => actions.exportScene(key))
        if (actions.remove) folder.addButton({ title: 'Delete (Ctrl+Z brings it back)' }).on('click', () => actions.remove(key))
    }

    const show = id => {
        clear()
        card = null
        shownId = id ?? null
        if (shownId == null) return
        const doc = BUILDER.doc
        // the environment is the scene's since 0.52.0: its old id (a parameter revealed, a saved selection) shows the scene
        if (shownId === M.ENVIRONMENT_ID) shownId = doc.root.id
        const mat = M.material(doc, shownId)
        const found = mat ? null : M.find(doc, shownId)
        if (!mat && !found) return
        const node = mat || found.node

        const title = mat ? 'Material' : node.id === doc.root.id ? 'Scene'
            : node.kind === 'group' ? 'Group' : 'Object'
        // the kind, not the id: the id is internal, and the label -- the name -- is the first row
        folder = table.addFolder({ title })
        /* EVERY CATEGORY A BOX OF ITS OWN, as the Render settings' are (the user, 2026-10-17: "a similar layout as the
           render settings: collapsible categories are boxed"). The boxes are the table's (`boxes`, its host's: GUISTUFF
           draws them, in the shell's colours), and a table boxes its top-level folders -- so a folder a helper puts in
           the selection's (parameters, code, copies, coating, environment, ...) is made the table's instead, after the
           selection's own box. The helpers are as they were, each handed the selection's folder. What they add to a
           category is in its box, folders and all (a relief's parameters and its code, set in). Only an order changes:
           a row a helper adds after a category -- a group's position after its recipe, the scene's unit after its
           animated values -- is in the selection's box, above every category. The animated values are still the
           scene's first: their box goes above the scene's own (animatedFolder). */
        folder.addFolder = params => { const f = table.addFolder(params); boxes.push(f); return f }
        if (node.id === doc.root.id) {
            const t = folder.element?.querySelector?.('.tp-fldv_t')
            if (t) t.title = 'The scene\'s own settings: its name, its unit and how far it reaches, what lights it from outside, and '
                + 'what every object and material in it can call'
        }

        // ---- label: redraws the tree, nothing else
        const L = { label: node.label }
        rowTip(folder.addBinding(L, 'label', { label: 'label' }), node.id === doc.root.id
            ? 'The scene\'s name: the tree\'s top row, its card over the tree, and the file it saves as'
            : 'Its name in the tree. Only a name: nothing refers to it, so it can be anything').on('change', ev => {
            M.rename(doc, node.id, ev.value)
            if (node.id === doc.root.id) doc.title = ev.value
            edited(`${node.id}.label`)
            onLabel()
        })

        // ---- how it joins the others in its group (model version 14): right under the name
        if (!mat) joinControls(folder, doc, node, found.parent)

        if (mat) {
            // the item being edited is this material: what it is shown on, first
            if (mat.id === doc.libraryItem?.subject) sampleRow(folder, doc)
            /* EVERY FIELD IS LIVE: each is a uniform (codegen, <field>_<id>), so a colour or a
               roughness changes the next frame without a compile. Only the code is structural,
               and it applies on request like a code node's. */
            /* ---- ITS TYPE (model version 11), and then only the settings that type uses
               (materials.js FIELDS_OF): a surface has no emission, a glowing surface (emitter) is its emission alone.
               (A detector and a ray limiter were types too until 0.83.0: an object's role now, its Optics-Analysis box.)
               Structural: the shader assigns only the type's fields. The panel is rebuilt so the list follows the type. */
            const Ty = { type: M.typeOf(mat) }
            const tyB = folder.addBinding(Ty, 'type', { label: 'type', options: { 'surface': 'surface', 'glowing': 'emitter' } })
            // the long explanations were the option names; they are the tooltip now
            const tyL = tyB.element.querySelector('.tp-lblv_l')
            if (tyL) tyL.title = 'glowing: emits light\n(a detector or a ray limiter is an object\'s role: its Optics-Analysis box)'
            tyB.on('change', ev => {
                M.setMaterialType(doc, mat.id, ev.value)
                edited(null)
                onStructure()
                // after this change event has finished: the binding that fired it is disposed
                setTimeout(() => { if (shownId === mat.id) show(mat.id) })
            })
            // what the scene's features leave in (model.js setFeatures: dispersion off, no Abbe number)
            const all = M.materialFieldsOf(mat).filter(k => M.fieldShown(doc, k))
            // the coating's fields in a folder of their own, below (coatingFolder)
            const fields = all.filter(k => k !== 'coating' && !M.MATERIAL_FIELDS[k].coat)
            if (fields.length) {
                for (const k of fields)
                    bind(folder, mat.params, k, { label: M.MATERIAL_FIELD_LABELS[k] ?? k, ...(M.MATERIAL_FIELDS[k].gui || {}) }, () => live(mat.id, k), `scene/${mat.id}/${k}`)
            }
            if (all.includes('coating')) coatingFolder(folder, mat)
            // its pictures (version 29): after what the surface is, before its own parameters and code, which read them
            imagesFolder(folder, doc, mat)
            // and its own, for its code to read: added, edited and deleted like a code node's
            paramsFolder(folder, mat, M.customParams(mat), {}, true)
            // an empty block shows how to use one; comments alone compile to nothing
            if (!String(mat.code || '').trim()) mat.code = M.MATERIAL_CODE_TEMPLATE
            codeEditor(folder, mat, { kind: 'material', title: 'material code', names: `m, p, n, C, p_local, R_local, S_local, its parameters${(mat.images ?? []).length ? `, its image textures (${mat.images.map(x => x.name).join(', ')}) by sample(), mapped() and sampleAt()` : ''}`,
                values: () => mat.params, params: () => [...paramRows(mat, M.customParams(mat)), ...imageTextureReads('material', (mat.images ?? []).map(x => x.name))] })
            // its relief LAST (the user, 2026-09-30): the shape it gives, after what the surface is
            reliefFolder(folder, doc, mat)
            return
        }
        if (node.kind === 'group') {
            if (node.id !== doc.root.id) {
                groupBlend(folder, node)
                groupMaterial(folder, doc, node)
                recipeEditor(folder, doc, node)
                transform(folder, node)
                patternFolder(folder, doc, node)
                copiesFolder(folder, doc, node)
                /* DOES THE MATERIAL FOLLOW THE WARP (model.js setStraightMaterial; the user, 2026-09-30: a print's
                   layers twisted with its shape): for a group whose code can bend space. Structural -- it changes
                   what the shader reads -- and one undo step. */
                if (M.groupHasCode(doc, node)) {
                    const S = { follows: !node.straightMaterial }
                    const b = folder.addBinding(S, 'follows', { label: 'material follows the warp' })
                    const l = b.element.querySelector('.tp-lblv_l')
                    if (l) l.title = 'Unchecked: the materials of everything in this group -- their colour code and their relief -- are laid out'
                        + ' as if it, and every group inside it, had not bent space. The shape still bends: a print\'s layers stay level on a'
                        + ' twisted shape, wood stays put as the shape moves through it.'
                    b.on('change', ev => { M.setStraightMaterial(doc, node.id, !ev.value); edited(null); onStructure() })
                }
                /* ITS CODE, AND PARAMETERS FOR IT: added and edited like a code node's. The editor
                   shows the template while there is no code, through a holder -- writing the
                   template into the group would put a block of comments into every group anyone
                   ever clicked, and into the saved file with it. */
                /* ITS BLOCK (model.js version 16): the code and the parameters' schema, which every group using it shares --
                   so the parameters are read through the node's view, and the code written to the block (setCode: a
                   built-in modifier's is copied for this group first, a group without code gets a block of its own) */
                if (node.block) blockRow(folder, doc, node)
                paramsFolder(folder, M.viewOf(doc, node), Object.keys(node.params || {}), {}, true)
                bindFolder(folder, doc, node)
                const holder = { id: node.id,
                    get code() { const c = M.codeOf(doc, node); return String(c || '').trim() ? c : M.GROUP_CODE_TEMPLATE },
                    set code(v) { M.setCode(doc, node.id, v) } }
                const sharers = () => { const b = M.blockOf(doc, node); return b ? M.usersOf(doc, b.id).map(n => n.id) : [] }
                codeEditor(folder, holder, { kind: 'group', title: 'group code', names: 'C = children(C, p) calls what is in it; p, C, r, and its parameters', same: sharers,
                    params: () => paramRows(M.viewOf(doc, node), Object.keys(node.params || {})) })
            } else {
                // the values flagged as animated, first: what a timeline moves, in one place
                animatedFolder(folder, doc)
                /* A LIBRARY ITEM BEING EDITED (library/edit.js): its name is the label above; what the library
                   lists and finds it by is here -- its category, its tags, its help (the tooltip). Kept in the
                   scene until it is saved, and each an undo step, as any edit. */
                const li = doc.libraryItem
                if (li?.details) {
                    const D = li.details
                    const H = {
                        get category() { return D.category ?? '' }, set category(v) { D.category = v },
                        get tags() { return (D.tags || []).join(', ') }, set tags(v) { D.tags = String(v).split(',').map(t => t.trim()).filter(Boolean) },
                        get help() { return D.help ?? '' }, set help(v) { D.help = v },
                    }
                    const tips = { category: 'The library lists it under this', tags: 'Separated by commas: the tag row finds it by them',
                                   help: 'Its tooltip in the library' }
                    for (const k of ['category', 'tags', 'help']) {
                        const b = folder.addBinding(H, k, { label: k })
                        b.on('change', () => edited(`libraryItem.${k}`))
                        const l = b.element.querySelector('.tp-lblv_l')
                        if (l) l.title = tips[k]
                    }
                    sampleRow(folder, doc)
                }
                /* THE SCENE'S UNIT. Every number in the scene is in it -- radius 1 is a metre,
                   a centimetre or a millimetre. Changing it ASKS how (unitdialog.js, unitchange.js; the user,
                   2026-10-19): keep the real size by scaling the objects, keep it by converting their
                   dimensions -- the camera, the radius and the tolerance converted with them -- or keep the
                   numbers, the scene shrinking or growing by the factor, as every change did until 0.72.0.
                   That last one was the only one, and on a new scene it hid itself: cm to mm left the
                   picture as it was, the camera 4 mm off in a world 25 mm wide, and a box typed 10 swallowed
                   the camera. Structural, because it reaches the renderer with the scene object (codegen's
                   `unit`), which is where the march epsilon and the surface offsets are rescaled from. Light
                   does not change: radiance has no length in it. */
                const U = { unit: BUILDER.doc.unit ?? 'm' }
                const ub = rowTip(folder.addBinding(U, 'unit', { label: 'unit',
                    options: Object.fromEntries(Object.keys(M.UNITS).map(u => [u, u])) }),
                    'What 1 means in every length of this scene: a metre, a centimetre or a millimetre. Changing it asks how: '
                    + 'keep the real size -- scaling the objects, or converting their dimensions, the camera, the radius and the '
                    + 'tolerance with them -- or keep the numbers, a sphere of radius 1 staying 1, so the whole scene grows or '
                    + 'shrinks by the factor. Light needs no change -- a luminance has no length in it. A material\'s own lengths '
                    + 'are real mm whatever this is. A compile.')
                // the radius row's label says the unit (and a default radius is 400 m said in it): the panel again
                const redraw = () => setTimeout(() => { if (shownId === node.id) show(shownId) })
                ub.on('change', ev => {
                    const doc = BUILDER.doc, to = ev.value
                    if (to === (doc.unit ?? 'm')) return
                    openUnitDialog(ub.element, { doc, to, onCancel: redraw, onChoose: how => {
                        try {
                            // the builder's own (demo.js): one undo step that carries the camera back across its undo
                            if (BUILDER.setUnit) BUILDER.setUnit(to, how)
                            else { changeUnit(doc, to, how); edited(null) }
                        } catch (e) { return e.message || String(e) }
                        onStructure()
                        redraw()
                    } })
                })
                /* THE SCENE'S RADIUS (model.js envRadius, version 15): where it stops and the sky begins -- in
                   the Environment folder until 0.9.0, as a renderer setting in metres; the user wanted it here,
                   with the unit it is in. Live: the renderer reads it off the scene object (RT.updateScene), so a
                   drag shows at once and compiles nothing; one undo step per drag (makeAfter live). A number
                   field, not a slider: from a 25 cm optic to a 400 m street, no one range fits. */
                const R = { get radius() { return M.envRadiusOf(BUILDER.doc) },
                            // what the model refuses (0, NaN typed) is not written; keepFinite puts the field back
                            set radius(v) { if (Number.isFinite(v) && v > 0) M.setEnvRadius(BUILDER.doc, v) } }
                const rb = bind(folder, R, 'radius', { label: `environment radius (${unitName()})`, min: 1e-6 },
                    () => A.live(BUILDER.doc.root.id, 'envRadius'))
                const rl = rb.element?.querySelector?.('.tp-lblv_l')
                if (rl) rl.title = 'Where the scene stops: a ray beyond it sees the sky, and anything placed beyond it is not drawn. In the scene\'s unit.'
                /* THE SCENE'S SURFACE TOLERANCE (model.js setTolerance, 0.66.0): the Renderer panel's row in um until then,
                   one for every scene. Live, as the radius (RT.updateScene), and one undo step a drag. What that row
                   learned holds here: A BOX TO TYPE INTO, NO RANGE (the user, 2026-10-08: "dont make it a slider, just a
                   number I can type in") -- a min alone is a box -- and NO STEP, which Tweakpane takes as a rounding of what
                   is typed (0.000001 became 0: uniforms.schema.js eps); the format only shows it, to six figures. */
                const TL = { get tolerance() { return M.toleranceOf(BUILDER.doc) },
                             set tolerance(v) { if (Number.isFinite(v) && v >= 0) M.setTolerance(BUILDER.doc, v) } }
                rowTip(bind(folder, TL, 'tolerance', { label: `surface tolerance (${unitName()}, 0 = auto)`, min: 0,
                    format: v => String(+(+v).toPrecision(6)) }, () => A.live(BUILDER.doc.root.id, 'tolerance')),
                    'How close a ray must come to a surface to have hit it, in the scene\'s unit. 0 is automatic: 1e-4 of the '
                    + 'scene\'s size, at most 1 mm (Render stats > Picture says the one in use). Set it finer for a thin gap '
                    + '-- a liquid against its glass, a coating on a lens -- or for a small part in a large scene. Saved with the '
                    + 'scene; the optics trace uses it too.')
                // ...and what it sees there: the sun and sky, or the studio (a row of the tree of its own until 0.52.0)
                environmentFolder(folder, doc)
                // ...and which optics it has: dispersion, absorption, coatings (model.js setFeatures, 0.83.0)
                featuresFolder(folder, doc)
                // ...and how it is looked at: its camera and its exposure (model.js VIEW, 0.66.0)
                cameraFolder(folder, doc)
                exposureFolder(folder, doc)
                /* HIDE WITHOUT RECOMPILING (model.js setLiveVisibility): the eye becomes a uniform
                   written. Changing it recompiles once, so the shader has (or drops) the hidden nodes. */
                const LV = { live: !!BUILDER.doc.liveVisibility }
                rowTip(folder.addBinding(LV, 'live', { label: 'instant hide / show' }),
                    'On: the eye in the tree hides and shows a thing at once, every object staying in the shader behind a '
                    + 'switch -- a little slower to draw. Off: hiding one compiles the scene without it, and it costs nothing '
                    + 'while hidden. Turning this on or off is a compile.')
                    .on('change', ev => { M.setLiveVisibility(BUILDER.doc, ev.value); edited(null); onStructure() })
                /* The scene's functions block, edited through a holder whose `code` IS
                   doc.functions -- so the code editor, its error box and its undo keying work
                   unchanged, with errors reported against the reserved id 'functions'. */
                if (!String(doc.functions || '').trim()) doc.functions = M.FUNCTIONS_TEMPLATE
                const holder = { id: 'functions',
                    get code() { return BUILDER.doc.functions }, set code(v) { BUILDER.doc.functions = v } }
                codeEditor(folder, holder, { kind: 'functions', title: 'functions', names: 'WGSL helpers any code node or material in this scene can call', owner: node.id })
            }
            return
        }

        // ---- a light has no material: its placement, its size, and how it emits
        if (node.type === 'light') {
            transform(folder, node)
            if (M.hasFace(node.light)) paramsFolder(folder, node, Object.keys(node.params || {}), {}, false)
            bindFolder(folder, doc, node)
            lightFolder(folder, node)
            return
        }

        // ---- a haze box: where it is, how big, and its dust (hazebox.js; the renderer's core/haze.js)
        if (node.type === 'haze') {
            transform(folder, node)
            paramsFolder(folder, node, ['size'], {}, false)
            hazeFolder(folder, node)
            return
        }

        /* ---- a section box (section.js, version 32): what its cut faces are made of, where it is, how big. Everything
                solid inside it is cut away; moving or sizing it is live, its material a compile */
        if (node.type === 'section') {
            objectMaterial(folder, doc, node)
            const l = folder.element?.querySelector?.('.tp-lblv_l')
            if (l) l.title = 'What the cut faces are made of: where the box\'s walls pass through a solid. Any material of the scene\'s.'
            /* ITS TWO SETTINGS (version 33, section.js): subtract or intersect, and whether the optics trace meets the cut --
               each the shader's text, so a compile */
            const S = M.sectionSettings(node), V = { mode: S.mode, limitRays: S.limitRays }
            const set = patch => {
                try { M.setSection(doc, node.id, patch) } catch (e) { console.warn('[builder]', e.message); return }
                edited(null)
                onLabel(); onStructure()
            }
            rowTip(folder.addBinding(V, 'mode', { label: 'mode', options: { 'subtract (cut away inside)': 'subtract', 'intersect (keep only inside)': 'intersect' } }),
                'Subtract: everything solid inside the box is cut away. Intersect: only what is inside the box is kept, everything outside it cut away. '
                + 'Either way the cut faces are in the box\'s material')
                .on('change', ev => set({ mode: ev.value }))
            rowTip(folder.addBinding(V, 'limitRays', { label: 'limit the rays' }),
                'On: the box\'s walls stop the optics trace\'s rays, as a ray limiter does -- a ray that reaches a wall ends there. '
                + 'Only for the optics trace (the Optics page), with the scene\'s analysis on; the picture is not changed')
                .on('change', ev => set({ limitRays: !!ev.value }))
            transform(folder, node)
            paramsFolder(folder, node, ['size'], {}, false)
            folder.addBinding({ note: (S.mode === 'intersect' ? 'Only what is inside this box is kept; everything outside it is cut away. '
                : 'Everything solid inside this box is cut away. ') + 'Its walls are the cut faces, in its material. '
                + 'Lights still shine whole. Hide it (the eye in the tree) to see the scene uncut.' },
                'note', { readonly: true, multiline: true, rows: 3, label: '' })
            return
        }

        // ---- material: structural
        objectMaterial(folder, doc, node)

        // ---- placement right under the material, then where its pattern is laid out, then the parameters
        transform(folder, node)
        patternFolder(folder, doc, node)
        // ---- what it does for the optics trace, while the scene's analysis is on (model.js OPTICS_ROLES)
        opticsRoleFolder(folder, doc, node)

        // ---- parameters: live. Bound to the document's own values, so the document IS what
        //      the slider edits; the renderer is told afterwards.
        /* ITS BLOCK (model.js version 16): its code and its parameters' names, kinds, ranges and constants are the
           block's, shared by every object that uses it -- an edit here reaches them all, as the row above says; a
           built-in (a primitive's) is copied for this object at its first edit, so a sphere edited is that sphere.
           The values are this object's own. */
        blockRow(folder, doc, node)
        paramsFolder(folder, M.viewOf(doc, node), Object.keys(node.params || {}), {}, true)
        bindFolder(folder, doc, node)
        const holder = { id: node.id, get code() { return M.codeOf(doc, node) }, set code(v) { M.setCode(doc, node.id, v) } }
        const sharers = () => { const b = M.blockOf(doc, node); return b ? M.usersOf(doc, b.id).map(n => n.id) : [] }
        codeEditor(folder, holder, { kind: 'object', title: 'code', names: 'p, C, MATERIAL, and its parameters: C = add_new(C, <shape>, MATERIAL)', same: sharers,
            params: () => paramRows(M.viewOf(doc, node), Object.keys(node.params || {})) })
        // ---- what the march does inside it, if it is a ray warp (model.js version 30, warp.js)
        warpFolder(folder, doc, node)
    }

    /* A RAY WARP (model.js setWarp, version 30; builder/warp.js, lib/pathtracer/core/warp.js; the user, 2026-11-15, for art):
       this object's shape a region in which the march runs the warp's code at every step -- the ray bent, moved, tinted,
       glowing, stopped. Offered folded on every object with code; Add gives it the template (the straight step) and a step
       of about a fiftieth of its size. Every row here is the shader's text: a compile each, one undo step each. */
    function warpFolder(parent, doc, node) {
        if (!M.canWarp(node)) return
        const w = node.warp
        const f = parent.addFolder({ title: w ? `ray warp${w.draw ? ' · drawn' : ''}` : 'ray warp', expanded: !!w || !!foldState()['object.warp'] })
        f.on('fold', ev => keepFold('object.warp', ev.expanded))
        const t = f.element?.querySelector?.('.tp-fldv_t')
        if (t) t.title = 'A region of space where rays do what you write: this object\'s shape is the region, and its warp code runs at '
            + 'every step a ray takes inside it -- turn the ray (dir), move it (pos), tint it, make it glow, stop it. For pictures, not '
            + 'physics: shadows stay straight. Help > Ray warps.'
        const change = fn => {
            try { fn() } catch (e) { console.warn('[builder]', e.message); return }
            edited(null)
            onStructure()
            setTimeout(() => { if (shownId === node.id) show(node.id) })
        }
        if (!w) {
            const note = { note: 'Off. With a ray warp this object\'s shape becomes a region in which the march runs your code at every '
                + 'step: bend rays, move them, tint them, add glow, stop them. Its surface is not drawn unless you ask.' }
            f.addBinding(note, 'note', { readonly: true, multiline: true, rows: 3, label: '' })
            f.addButton({ title: 'Add a ray warp' }).on('click', () => change(() => {
                const b = estimateBox(doc.root, node, doc)
                const size = b ? Math.hypot(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1], b.hi[2] - b.lo[2]) : null
                M.setWarp(doc, node.id, M.newWarp(M.warpStepFor(size)))
            }))
            return
        }
        const S = { draw: w.draw, step: w.step }
        rowTip(f.addBinding(S, 'draw', { label: 'draw its surface' }).on('change', ev => change(() => M.setWarp(doc, node.id, { draw: !!ev.value }))),
            'Off: the shape is only the region, invisible -- what you see is what is behind it, warped. On: the shape is drawn too, in its '
            + 'material (a glass ball whose inside twists), and rays go into it as into any object.')
        rowTip(f.addBinding(S, 'step', { label: `step (${doc.unit ?? 'm'})`, min: 0 }).on('change', ev => {
            if (!(ev.value > 0) || ev.value === node.warp?.step) return
            change(() => M.setWarp(doc, node.id, { step: +ev.value }))
        }), 'The longest step a ray takes inside the region, in the scene\'s unit. Smaller follows a bend more smoothly and costs more '
            + 'steps: a ray stops when it runs out (Render settings > Ray marching > Max Iterations). Larger looks stepped. Tint and glow '
            + 'are per unit of length, so they do not change with it.')
        const holder = { id: warpOwner(node.id), get code() { return node.warp?.code ?? '' }, set code(v) { if (node.warp) node.warp.code = String(v) } }
        codeEditor(f, holder, { kind: 'warp', title: 'warp code', names: WARP_NAMES, owner: node.id,
            params: () => paramRows(M.viewOf(doc, node), Object.keys(node.params || {})) })
        f.addButton({ title: 'Remove the ray warp' }).on('click', () => change(() => M.setWarp(doc, node.id, null)))
    }

    /* AN ARRAY (model.js copies, version 17): the group's children drawn at each of its copies -- one copy of their code
       in the shader however many places. Made a row (n along an axis, a pitch apart), then each copy's place typed, one a
       line: x, y, z, and rx, ry, rz, scale after them for a copy turned or scaled. The same count is live -- a uniform a
       copy, or the records of a scene as data -- and another count a compile in codegen. A plain group's only: one with
       code or joins has none (setCopies says why). One undo step each. */
    /* THE PATTERN FRAME (model.js setPattern, version 24; the user, 2026-10-21: "some of the materials have an axis/
       direction, e.g. wood. Make that adjustable ... per object"): where this node's material lays its pattern out -- its
       rings, strokes, squares, its relief -- moved and turned in the node's own frame while the shape stays. Folded and
       offered until it has one; the first value moved gives it one (the shader's text: a compile), every one after is a
       uniform (live). The rows edit a draft, copied into the node: a node without one has nothing to bind to. */
    function patternFolder(folder, doc, node) {
        if (!M.canPattern(node) || node.id === doc.root.id) return
        const owner = M.patternOwner(doc, node.id)
        // a plain group (or a twist, a bend: code on the point) folds nothing of its own: offered only to take one away
        if (node.kind === 'group' && !M.foldsAsOne(doc, node) && !node.pattern) return
        const pf = folder.addFolder({ title: node.pattern ? 'pattern frame · moved' : 'pattern frame', expanded: !!node.pattern })
        const ownerLabel = owner ? M.find(doc, owner)?.node.label ?? owner : null
        const note = owner === node.id ? null
            : owner ? `A shape of '${ownerLabel}', which folds its shapes into the scene as one: its material is laid out in that group's `
                + 'frame, so turn the pattern there. Here the frame moves only the relief of its material, if it has one.'
            : 'This group folds nothing of its own (its children fold into the scene one by one): each of them has its own pattern '
                + 'frame. This one changes nothing.'
        if (note) {
            const box = document.createElement('div')
            Object.assign(box.style, { font: '12px/1.35 monospace', whiteSpace: 'pre-wrap', padding: '4px 6px', margin: '2px 4px 6px',
                borderRadius: '3px', background: 'rgba(0,0,0,0.25)', color: '#ffd180' })
            box.className = 'builder-pattern-said'
            box.textContent = note
            pf.element.append(box)
        }
        const D = structuredClone(node.pattern ?? M.patternIdentity())
        const put = () => {
            if (!node.pattern) {
                try { M.setPattern(doc, node.id, D) } catch (e) { console.warn('[builder]', e.message); return }
                edited(null); onStructure()
                return
            }
            Object.assign(node.pattern.pos, D.pos); Object.assign(node.pattern.rot, D.rot)
            live(node.id, 'pattern')
        }
        const tip = 'Where its material\'s pattern is laid out, in its own frame: wood\'s rings, a brushed metal\'s strokes, a checker\'s '
            + 'squares and its relief move and turn with this, the shape does not. Rotation in degrees about x, then y, then z, as the '
            + 'transform\'s. Only a material that reads its point (p_local, R_local) or has a relief shows it.'
        // labels of their own: the transform's rows above are "position" and "rotation", and a row is found by its label
        rowTip(bind(pf, D, 'pos', { label: `pattern at (${unitName()})` }, put), tip)
        rowTip(bind(pf, D, 'rot', { label: 'pattern turn °' }, put), tip)
        if (node.pattern) pf.addButton({ title: 'Take it away: the object\'s own frame' }).on('click', () => {
            M.setPattern(doc, node.id, null)
            edited(null); onStructure()
            const at = shownId; setTimeout(() => { if (shownId === at) show(at) })
        })
    }

    function copiesFolder(folder, doc, node) {
        // a block with no code is the group's parameters alone (model.js version 18): an LED strip's count is its own
        if (M.groupHasCode(doc, node) || isCsg(node)) return
        /* MADE BY ITS BINDINGS (copies.count, copies.pitch): said, and nothing here to type -- a resolve makes the row
           again from them, and would undo what was typed */
        const rowBound = Object.keys(node.bind || {}).filter(t => t.startsWith('copies.'))
        if (rowBound.length && node.copies) {
            const cf = folder.addFolder({ title: `copies · ${node.copies.length} · from parameters`, expanded: false })
            cf.addBinding({ note: rowBound.map(t => `${t} = ${node.bind[t]}`).join('\n') }, 'note', { readonly: true, label: 'bound', multiline: true, rows: rowBound.length })
            return
        }
        const cf = folder.addFolder({ title: node.copies ? `copies · ${node.copies.length}` : 'copies (an array)', expanded: !!node.copies })
        const box = document.createElement('div')
        Object.assign(box.style, { font: '12px/1.35 monospace', whiteSpace: 'pre-wrap', padding: '4px 6px', margin: '2px 4px 6px',
            borderRadius: '3px', background: 'rgba(0,0,0,0.25)' })
        box.className = 'builder-copies-said'
        const say = (text, color = '#ff8a80') => { box.textContent = text; box.style.color = color }
        const again = () => { const at = shownId; setTimeout(() => { if (shownId === at) show(at) }) }
        const put = list => {
            const before = node.copies?.length ?? 0
            try { M.setCopies(doc, node.id, list) } catch (e) { say(e.message); return false }
            // the same count: live; another, or none, changes the text (codegen: a uniform a copy)
            if (!(list && list.length === before && BUILDER.live(node.id, 'copies'))) onStructure()
            edited(null)
            again()
            return true
        }
        const R = { n: node.copies?.length ?? 3, pitch: 1, axis: 'x', radius: 1 }
        const count = () => Math.max(1, Math.min(M.ARRAY_MAX, R.n | 0))
        cf.addBinding(R, 'n', { label: 'count', min: 1, max: M.ARRAY_MAX, step: 1 })
        cf.addBinding(R, 'pitch', { label: `pitch (${unitName()})` })
        cf.addBinding(R, 'axis', { label: 'along', options: { x: 'x', y: 'y', z: 'z' } })
        cf.addButton({ title: node.copies ? 'Make them a row' : 'Make it an array: a row of copies' })
            .on('click', () => put(M.copiesRow(count(), +R.pitch || 0, R.axis)))
        // a ring as copies (model.js copiesRing): what draws a ring of lights, which the circular array (group code) does not
        cf.addBinding(R, 'radius', { label: `ring radius (${unitName()})` })
        cf.addButton({ title: node.copies ? 'Make them a ring (about the axis above)' : 'Make it an array: a ring of copies (about the axis above)' })
            .on('click', () => put(M.copiesRing(count(), +R.radius || 0, R.axis)))
        if (!node.copies) { cf.element.append(box); return }
        const num = v => +(+v).toPrecision(9)
        const text = t => {
            const more = [t.rot.x, t.rot.y, t.rot.z, t.scale]
            return [t.pos.x, t.pos.y, t.pos.z, ...(more.some((v, i) => i < 3 ? v !== 0 : v !== 1) ? more : [])].map(num).join(', ')
        }
        const draft = { text: node.copies.map(text).join('\n') }
        const b = cf.addBinding(draft, 'text', { label: 'places', multiline: true, lineNumbers: true, rows: Math.max(3, Math.min(17, node.copies.length + 1)) })
        const l = b.element.querySelector('.tp-lblv_l')
        if (l) l.title = `one copy a line: x, y, z in the group's frame (${unitName()}) -- and rx, ry, rz (degrees) and scale after them to turn or scale it. At most ${M.ARRAY_MAX}.`
        b.element.after(box)
        const read = () => {
            const lines = draft.text.split('\n').map(x => x.trim()).filter(Boolean), out = [], bad = []
            lines.forEach((x, i) => {
                const v = x.split(/[\s,]+/).filter(Boolean).map(Number)
                if (!(v.length === 3 || v.length === 7) || !v.every(Number.isFinite)) bad.push(`line ${i + 1}: "${x}" is not x, y, z (or x, y, z, rx, ry, rz, scale)`)
                else out.push({ pos: { x: v[0], y: v[1], z: v[2] }, rot: { x: v[3] ?? 0, y: v[4] ?? 0, z: v[5] ?? 0 }, scale: v[6] ?? 1 })
            })
            return bad.length ? (say(bad.join('\n')), null) : out
        }
        const apply = () => { const list = read(); if (list) put(list) }
        cf.addButton({ title: 'Apply places  (Ctrl+Enter)' }).on('click', apply)
        cf.addButton({ title: 'No copies: a plain group' }).on('click', () => put(null))
        setTimeout(() => {
            const ta = b.element.querySelector('textarea')
            ta?.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); apply() } })
        }, 0)
    }

    /* THE BLOCK A NODE USES (model.js version 16), in one folder: which it is and how many use it -- so it is plain that
       editing the code below edits them all -- its name, another of the scene's blocks to use instead, and a copy
       of its own for this node (a variant: the user, "duplicate the block and edit the new one"). Each structural,
       one undo step, and the panel drawn again a tick later (a control's own event must not dispose it). */
    function blockRow(folder, doc, node) {
        const B = M.blockOf(doc, node)
        if (!B) return
        const users = M.usersOf(doc, B.id).length
        const bf = folder.addFolder({ title: `block: ${B.label}${users > 1 ? ` · ${users} use it` : ''}`, expanded: false })
        const again = () => { edited(null); onStructure(); const at = shownId; setTimeout(() => { if (shownId === at) show(at) }) }
        const note = B.builtin ? `built in (${B.builtin}): read-only -- editing this object's code or parameters gives it a copy of its own`
            : users > 1 ? `shared: editing its code or its parameters changes all ${users} that use it`
            : 'this object\'s alone'
        bf.addBinding({ note }, 'note', { readonly: true, label: '' })
        if (!B.builtin) {
            const H = { get name() { return B.label }, set name(v) { M.renameBlock(doc, B.id, v) } }
            bf.addBinding(H, 'name', { label: 'name' }).on('change', () => { edited(`${B.id}.label`); const at = shownId; setTimeout(() => { if (shownId === at) show(at) }) })
        }
        // another block of the scene's, of its kind: values kept for the parameters both have
        const others = (doc.blocks || []).filter(b => b.kind === B.kind)
        if (others.length > 1) {
            const opts = Object.fromEntries(others.map(b => [`${b.label}${b.builtin ? ' (built in)' : ''} · ${M.usersOf(doc, b.id).length}`, b.id]))
            bf.addBinding({ block: B.id }, 'block', { label: 'use', options: opts }).on('change', ev => {
                if (ev.value === B.id) return
                try { M.useBlock(doc, node.id, ev.value) } catch (e) { console.warn('[builder] use block:', e.message); return }
                again()
            })
        }
        if (users > 1 || B.builtin) bf.addButton({ title: 'Make a copy for this one alone' }).on('click', () => {
            try { M.splitBlock(doc, node.id) } catch (e) { console.warn('[builder] split block:', e.message); return }
            again()
        })
    }

    /* THE SCENE'S ENVIRONMENT (model.js ENVIRONMENT): the renderer's own sun-and-sky settings, by its
       own schema -- the labels, ranges and options its Environment panel had -- but kept in the scene.
       Only the chosen source's settings (gui.showIf); choosing another source redraws the folder. Each
       control writes through a holder, so the change goes where the registry's does (makeAfter).
       A folder of the Scene's since 0.52.0, marked ◆ when one of its values is animated, as its tree row was. */
    /* THE SCENE'S VIEW, ITS CAMERA AND ITS EXPOSURE (model.js VIEW; the user, 2026-10-17: "the scene main property field
       contains collapsible segments for camera and exposure ... This is also where these parameters could be flagged as
       animated"). The values are the scene's, the controls the view's: these are the popovers' own fields -- the camera's
       bindings (lib/pathtracer/params.js camBindings, through the host's view.cameraBindings), the exposure's schema
       entries -- so a change here is the change the popover makes, the scene keeps it the same way (demo.js keepView),
       and it is no undo step either: looking is not an edit. Only while the scene is the one shown: the renderer's camera
       is the scene before's until its compile ends. Folded until opened; remembered. */
    const viewFolder = (parent, doc, key, title, tip) => {
        const animated = (doc.root.animate || []).some(k => String(k).startsWith(`view/${key}/`))
        const f = parent.addFolder({ title: `${title}${animated ? '  \u25C6' : ''}`, expanded: !!foldState()[`scene.${key}`] })
        f.on('fold', ev => keepFold(`scene.${key}`, ev.expanded))
        const t = f.element?.querySelector?.('.tp-fldv_t')
        if (t) t.title = tip
        if (BUILDER.showing === false) {
            f.addBinding({ note: 'Shown once the scene is: its compile has not ended' }, 'note', { readonly: true, label: '' })
            return null
        }
        viewFolders.push(f)
        return f
    }
    function cameraFolder(parent, doc) {
        const binds = (() => { try { return view?.cameraBindings?.() || [] } catch { return [] } })()
        if (!binds.length) return
        const f = viewFolder(parent, doc, 'camera', 'camera', 'Where the scene is seen from, kept with the scene: the camera popover over the '
            + 'picture, here. Moving the camera is no undo step. ◇ flags a value for the Timeline.')
        if (!f) return
        const shown = (() => { try { return view?.cameraShown?.() || {} } catch { return {} } })()
        const redraw = () => setTimeout(() => { if (shownId === doc.root.id) show(shownId) })
        for (const [k, target, options] of binds) {
            const b = rowTip(f.addBinding(target, k, options), CAMERA_HELP[k] ?? k)
            if (shown[k] === false) b.hidden = true
            if (k === 'mode' || k === 'camtype') b.on('change', redraw)
            flagRow(b, `view/camera/${k}`)
        }
        /* THE POSE (lib/pathtracer/params.js CAMERA POSE, 0.84.0): no field of its own -- it is the rows above, together
           -- but a value the Timeline can key, so a row for its flag */
        const pose = rowTip(f.addBinding({ pose: 'position, target, up, fov' }, 'pose', { readonly: true }), CAMERA_HELP.pose)
        flagRow(pose, 'view/camera/pose')
    }
    function exposureFolder(parent, doc) {
        if (!view?.exposure) return
        const f = viewFolder(parent, doc, 'exposure', 'exposure', 'How bright the picture is made, kept with the scene: the exposure popover '
            + 'over the picture, here. No undo step. ◇ flags a value for the Timeline.')
        if (!f) return
        for (const [k, sp] of Object.entries(M.VIEW_EXPOSURE)) {
            const { showIf: _, help: __, dev: ___, ...gui } = sp.gui
            const H = { get v() { try { return view.exposure()[k] ?? sp.def } catch { return sp.def } },
                        set v(x) { try { view.setExposure(k, x); said(`view/exposure/${k}`) } catch (e) { console.warn('[panel] exposure', e) } } }
            const b = rowTip(f.addBinding(H, 'v', { ...gui }), EXPOSURE_HELP[k] ?? gui.label ?? k)
            flagRow(b, `view/exposure/${k}`)
        }
    }

    /* THE SCENE'S OPTICAL FEATURES (model.js setFeatures, materials.js FEATURES; roadmap/LIGHT_MODEL.md S0a): a switch a
       feature, and Basic and Full over them as Quality's buttons are (lib/pathtracer/settingsui.js addQuality: in a
       separator blade, since Tweakpane places each blade by its index). A feature off hides its material fields and
       leaves them out of the shader; the line under the switches says which materials have a value hidden. Every
       change is one undo step and a compile -- "everything through the compile" (the user, 2026-11-02). */
    /* AN OBJECT'S OPTICS ROLE (0.83.0, model.js OPTICS_ROLES): a box of its own, offered while the scene's optics analysis is
       on (its optical features). A detector is a live change -- the trace finds it by the object's tag, so the shader's text
       is the same and the scene's data carries it (codegen detectorTags) -- a ray limiter a compile, since the picture
       leaves its object out. Each object is its own detector: its own map on the Optics page. */
    function opticsRoleFolder(parent, doc, node) {
        if (!M.featuresOf(doc).analysis || !M.canHaveRole(node)) return
        const role = M.roleOf(node)
        const f = parent.addFolder({ title: `optics analysis${role ? ` · ${role === 'limiter' ? 'ray limiter' : 'detector'}` : ''}`,
            expanded: role != null || !!foldState()['object.optics'] })
        f.on('fold', ev => keepFold('object.optics', ev.expanded))
        const t = f.element?.querySelector?.('.tp-fldv_t')
        if (t) t.title = 'What this object does for the Optics page\'s trace. Detector: the trace stops on it and records every ray '
            + 'that arrives -- its own illuminance map and far field. Ray limiter: the same, and the picture does not show it, to cut '
            + 'the rays off where a cross-section is wanted. Each object is a detector of its own.'
        const R = { role: role ?? 'none' }
        rowTip(f.addBinding(R, 'role', { label: 'role', options: { none: 'none', detector: 'detector', 'ray limiter': 'limiter' } })
            .on('change', ev => {
                const was = M.roleOf(node)
                try { M.setOpticsRole(doc, node.id, ev.value === 'none' ? null : ev.value) } catch (e) { console.warn('[builder]', e.message); return }
                if (M.roleOf(node) === was) return
                edited(null)
                onStructure()
                setTimeout(() => { if (shownId === node.id) show(node.id) })
            }), 'none: an ordinary object\ndetector: the optics trace stops on it and records the rays (no compile)\nray limiter: a detector the picture does not show (a compile)')
        const note = { note: role === 'limiter' ? 'Not in the picture; the Optics page\'s rays stop on it and are recorded.'
            : role === 'detector' ? 'Drawn as its material says; the Optics page\'s rays stop on it and are recorded: its map and far field.'
            : 'An ordinary object. A detector records the Optics page\'s rays that reach it.' }
        f.addBinding(note, 'note', { readonly: true, multiline: true, rows: 2, label: '' })
    }

    function featuresFolder(parent, doc) {
        const presetNow = M.featurePresetOf(doc)
        const folder = parent.addFolder({ title: `optical features${presetNow === 'full' ? '' : ` · ${presetNow}`}`,
            expanded: !!foldState()['scene.features'] })
        folder.on('fold', ev => keepFold('scene.features', ev.expanded))
        const t = folder.element?.querySelector?.('.tp-fldv_t')
        if (t) t.title = 'Which optics this scene has. A feature off is not traced, in the picture or on the Optics page, and its '
            + 'fields are not shown on any material -- their values are kept, and come back when it is on. Basic: none of them, '
            + 'for a scene that needs no more than colour and glass. Full: every material feature (the default). Expert: Full, '
            + 'and the Optics page traced by wavelength. Each change is a compile.'
        const set = values => {
            const before = JSON.stringify(M.featuresOf(doc))
            try { M.setFeatures(doc, values) } catch (e) { console.warn('[builder]', e.message); return }
            if (JSON.stringify(M.featuresOf(doc)) === before) return
            edited(null)
            onStructure()
            said('scene/features')
            // after the change event has finished: the bindings that fired it are disposed by the redraw
            setTimeout(() => { if (shownId === doc.root.id) show(shownId) })
        }
        const blade = folder.addBlade({ view: 'separator' })
        const el = blade.element
        el.replaceChildren()
        Object.assign(el.style, { padding: '4px 4px 2px', height: 'auto' })
        const seg = document.createElement('div')
        Object.assign(seg.style, SEG, { width: 'fit-content' })
        for (const [id, p] of Object.entries(M.FEATURE_PRESETS)) {
            const b = document.createElement('button')
            b.type = 'button'
            b.textContent = p.label
            b.dataset.preset = id
            b.title = { basic: 'No dispersion, absorption inside or coatings: their fields hidden on every material',
                        full: 'Every material field shown; the Optics page traces colour (the default)',
                        expert: 'Full, and the Optics page traces by wavelength: spectra at the detectors, their CRI' }[id] ?? p.label
            Object.assign(b.style, SEGBTN, { padding: '0 9px' })
            lit(b, presetNow === id)
            b.setAttribute('aria-pressed', String(presetNow === id))
            b.onclick = () => set(p.values)
            seg.appendChild(b)
        }
        const line = document.createElement('div')
        line.className = 'features-line'
        Object.assign(line.style, { font: '12px/1.35 var(--sh-sans, system-ui, sans-serif)', color: 'var(--sh-muted, #8fa3b3)',
                                    margin: '6px 2px 2px', whiteSpace: 'normal' })
        line.textContent = { custom: 'Custom: some features on, some off.', basic: 'Basic: no dispersion, absorption inside or coatings.',
                             full: 'Full: every material feature; the Optics page traces colour.',
                             expert: 'Expert: every feature, and the Optics page traces by wavelength.' }[presetNow]
        el.append(seg, line)
        // the presets' features, then those the presets leave alone (analysis), after a line
        const keys = Object.keys(M.FEATURES)
        for (const k of [...M.PRESET_FEATURES, ...keys.filter(k => !M.PRESET_FEATURES.includes(k))]) {
            const f = M.FEATURES[k]
            if (!M.PRESET_FEATURES.includes(k) && k === keys.filter(n => !M.PRESET_FEATURES.includes(n))[0]) folder.addBlade({ view: 'separator' })
            const H = { get on() { return M.featuresOf(doc)[k] }, set on(v) { set({ [k]: !!v }) } }
            rowTip(folder.addBinding(H, 'on', { label: f.label.toLowerCase() }), f.help)
        }
        /* WHAT IS HIDDEN, said once here rather than on each material: a value a library item or an older file brought */
        const hidden = M.hiddenByFeatures(doc)
        const words = Object.entries(hidden).map(([name, mats]) =>
            `${mats.length === 1 ? `${mats[0]} has` : `${mats.length} materials have`} ${M.FEATURES[name].hides} (${M.FEATURES[name].label.toLowerCase()} off)`)
        if (words.length) {
            const note = { note: `Kept, not traced: ${words.join('; ')}.` }
            folder.addBinding(note, 'note', { readonly: true, multiline: true, rows: Math.min(4, words.length + 1), label: '' })
        }
    }

    /* THE ENVIRONMENT (0.87.0; builder/sky.js, lib/pathtracer/core/environment.js): its code, background(dir) in cd/m^2,
       and the rows its code reads. The code box shows what the scene is lit by -- its own code, or the default's preset for
       its envMode, the very text the renderer compiles -- and the first edit makes it the scene's. Its ROWS ARE THE
       CODE'S: a setting is shown when the text reads it (UB.<name>), so the sun & sky shows the sun above the air and the
       haze, the studio its lux, colour and top, the stars none; the sun's hint -- whether light sampling aims at a sun --
       always, with its place and size while it is on or the code reads the sun's place. Every row is live; the code is a
       compile of the kernels that hold it alone. */
    const SUN_ROWS = ['sunDiameter', 'uSunAzimuth', 'uSunElevation']
    function environmentFolder(parent, doc) {
        const animated = (doc.root.animate || []).some(k => String(k).startsWith('environment/'))
        const folder = parent.addFolder({ title: `environment${animated ? '  ◆' : ''}` })
        const t = folder.element?.querySelector?.('.tp-fldv_t')
        if (t) t.title = 'What lights the scene from beyond its radius, and what a ray that leaves it sees: the environment\'s '
            + 'code, in cd/m², and the settings it reads. Kept in the scene\'s file; every value live, the code a compile.'
        const base = () => { try { return environment() || {} } catch { return {} } }
        // the scene's, whole (model.js environmentOf: what it leaves out is the default it is shown with), else the renderer's
        const now = k => (M.environmentOf(doc) ?? base())[k] ?? M.ENVIRONMENT[k].def
        const mode = now('envMode') | 0
        const reads = M.skyReads(M.skyTextOf(BUILDER.doc, mode))
        /* LAMPS ONLY (the renderer's, lib/pathtracer/quality.js): the view is lit by the scene's own lights
           and this environment is set aside -- kept, not changed. Said here, where moving the sun would
           otherwise do nothing visible. environment() is the renderer's whole state (RT.get), so it has it. */
        if ((base().lampsOnly | 0) === 1)
            folder.addBinding({ note: 'Lamps only is on (Render settings): this environment is not lighting the view' }, 'note', { readonly: true, label: '' })
        const sunRows = (now('sunHint') | 0) !== 0 || reads.sun
        for (const [k, sp] of Object.entries(M.ENVIRONMENT)) {
            // envMode is the default's switch, made by a start below; a row the code does not read is no row
            // ...and the texture the code is run into (core/envmap.js), whatever the code: how it is drawn, not what
            const shown = k === 'sunHint' || k === 'envCache' || (k === 'envCacheSize' ? (now('envCache') | 0) === 1
                : SUN_ROWS.includes(k) ? sunRows : k !== 'envMode' && reads.names.has(k))
            if (!shown) continue
            const { showIf, ...gui } = sp.gui
            const vec = String(sp.type).startsWith('vec3')
            const put = x => {
                if (!A.environment(doc, k, vec ? { r: +x.r, g: +x.g, b: +x.b } : x, {}, base)) return
                said(`scene/environment/${k}`)
                if (k === 'sunHint' || k === 'envCache') setTimeout(() => { if (shownId === doc.root.id) show(shownId) })
            }
            /* A COLOUR IS BOUND TO AN OBJECT THAT STAYS, and written on 'change' -- as a light's colour is. Tweakpane sets
               an object colour's r, g and b on the object the binding reads, and never assigns it: through a getter
               that handed out a copy each time, the studio colour was changed on the copy and thrown away, and the row
               went back to white (the user, 2026-10-10). A number is assigned, so its setter is called. */
            const H = vec ? { v: { ...now(k) } } : { get v() { return now(k) }, set v(x) { put(x) } }
            const b = rowTip(folder.addBinding(H, 'v', { ...gui }), ENVIRONMENT_HELP[k])
            if (vec) b.on('change', () => put(H.v))
            flagRow(b, `scene/environment/${k}`)
        }
        skyCode(folder, doc, mode, base)
    }

    /* THE ENVIRONMENT'S CODE (builder/sky.js): edited through a holder whose `code` reads what the scene is lit by and
       writes doc.sky, as the functions block's holder does -- its errors at its own lines (SKY_ID) -- and what to start it
       from: the renderer's presets, each with its sun hint. A start replaces the code, so code of the user's own, which
       is none of the starts, is asked about first; an undo brings it back either way. A start, or the first edit of the
       default's text, sets envMode to 2 (the scene's code): the default's studio (1) would hold the sun's cone off. */
    function skyCode(folder, doc, mode, base) {
        const env = (k, v) => A.environment(doc, k, v, {}, base) && said(`scene/environment/${k}`)
        const again = () => setTimeout(() => { if (shownId === doc.root.id) show(shownId) })
        /* AN IMAGE OF THE SURROUNDINGS (core/envimage.js): a .hdr, PNG, JPEG or WebP into the scene's pictures and named its
           environment's image; a photograph's white made a daylight sky's (envimage.js PHOTO_WHITE_CD), a .hdr's units
           Radiance's. `then` after it is in. What went wrong is said where it was asked for. */
        const chooseImage = then => {
            const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.hdr,.rgbe,image/png,image/jpeg,image/webp' })
            input.onchange = async () => {
                const file = input.files?.[0]
                if (!file) return
                try {
                    const got = await imageFromFile(file)
                    M.addImage(BUILDER.doc, got)
                    M.setEnvImage(BUILDER.doc, got.key)
                    if (got.scaled) console.warn(`[builder] '${file.name}' was ${got.scaled.width} x ${got.scaled.height}: scaled to ${got.entry.width} x ${got.entry.height}`)
                    env('envImageLuminance', got.entry.type === HDR_TYPE ? RADIANCE_EFFICACY : PHOTO_WHITE_CD)
                    then(got)
                } catch (e) { console.warn('[builder]', e.message); pictureError.set('#environment', e.message); again() }
            }
            input.click()
        }
        if (pictureError.has('#environment')) { folder.addBinding({ why: pictureError.get('#environment') }, 'why', { readonly: true, label: 'not read', multiline: true, rows: 2 }); pictureError.delete('#environment') }
        if (M.skyReads(M.skyTextOf(BUILDER.doc, mode)).image) {
            const e = BUILDER.doc.envImage ? BUILDER.doc.images?.[BUILDER.doc.envImage] : null
            const info = e ? `${e.name}: ${e.width} x ${e.height}` : BUILDER.doc.envImage ? 'its image is not in this scene: choose it again' : 'no image yet: choose one'
            folder.addBinding({ info }, 'info', { readonly: true, label: 'image' })
            folder.addButton({ title: 'Choose an image…' }).on('click', () => chooseImage(() => { edited(null); onApply(); again() }))
        }
        const pick = { start: '' }
        const options = { 'choose…': '', ...Object.fromEntries(M.SKY_PRESETS.map(p => [p.label, p.id])) }
        rowTip(folder.addBinding(pick, 'start', { label: 'start from', options }),
            'Replaces the environment\'s code below with a start: the sun & sky (physical: the sunlight above the air, '
            + 'scattered once), the studio, a fractal of stars, or an image of the surroundings (a .hdr, PNG, JPEG or WebP '
            + 'panorama, 360 x 180 degrees) -- each the renderer\'s own text, to read and change. A compile.')
            .on('change', ev => {
                const p = M.SKY_PRESETS.find(x => x.id === ev.value)
                if (!p) return
                const had = BUILDER.doc.sky ?? ''
                const own = M.hasSky(had) && !M.SKY_PRESETS.some(x => x.code === had)
                if (own && !globalThis.confirm?.(`Replace your environment code with "${p.label}"? (Undo brings it back.)`)) return again()
                const start = () => {
                    BUILDER.doc.sky = p.code
                    // ...with the parameters it reads (the stars' depth, zoom ...), in place of any the code before had
                    if (p.params?.length) BUILDER.doc.skyParams = structuredClone(p.params)
                    else delete BUILDER.doc.skyParams
                    env('envMode', 2)
                    env('sunHint', p.sunHint)
                    /* ...and the view's white from the environment with it (model.js litBySunSky): on under the sun & sky,
                       whose 5000 K sun is beige against the screen's white, off for the others, whose colour is the point */
                    try { view?.setExposure?.('whiteAuto', p.id === 'sunsky' ? 1 : 0); said('view/exposure/whiteAuto') } catch (e) { console.warn('[panel] exposure', e) }
                    edited(null)
                    onApply()
                    again()
                }
                // the image's start asks for its picture first, and starts nothing if none is chosen
                if (p.id === 'image') chooseImage(start)
                else start()
            })
        const holder = { id: M.SKY_ID,
            get code() { return M.skyTextOf(BUILDER.doc, mode) },
            set code(v) {
                const first = !M.hasSky(BUILDER.doc.sky)
                BUILDER.doc.sky = v
                if (first && mode !== 2) setTimeout(() => { env('envMode', 2); if (mode === 1) env('sunHint', 0) })
            } }
        codeEditor(folder, holder, { kind: 'sky', title: 'environment code', owner: doc.root.id,
            names: `fn ${M.SKY_FN}(dir: VEC3) -> VEC3: the luminance, cd/m², seen in direction dir (a unit vector, z up), and the `
                + 'light the environment casts; sunDirection(), inSunDisc(dir), UB.<setting> and the prelude\'s shapes and noise -- '
                + 'not the functions block or the scene\'s parameters; its own parameters by name (the rows below)' })
        skyParamRows(folder, doc)
    }

    /* THE CODE'S OWN PARAMETERS (0.87.0; model.js skyParams, core/environment.js ENV_PARAM_SLOTS): a row each, live (makeAfter
       skyParam), flagged for the timeline as any value; then a number or a colour added by name, and one renamed -- in
       the code too, where it is a word of it -- or taken away. Those three are the code's text: an undo step and a
       compile. At most sixteen, the environment's slots. */
    function skyParamRows(folder, doc) {
        const list = M.skyParamsOf(BUILDER.doc)
        const again = () => setTimeout(() => { if (shownId === doc.root.id) show(shownId) })
        const structure = (next, code = BUILDER.doc.sky) => {
            const was = { sky: BUILDER.doc.sky, params: BUILDER.doc.skyParams }
            BUILDER.doc.sky = code
            try { M.setSkyParams(BUILDER.doc, next) } catch (e) {
                BUILDER.doc.sky = was.sky
                if (was.params) BUILDER.doc.skyParams = was.params; else delete BUILDER.doc.skyParams
                console.warn('[builder]', e.message); globalThis.alert?.(String(e.message)); return
            }
            edited(null); onApply(); again()
        }
        const own = M.hasSky(BUILDER.doc.sky)
        if (list.length) folder.addBlade({ view: 'separator' })
        for (const q of list) {
            const path = `scene/environment/param/${q.name}`
            const put = v => { if (A.skyParam(BUILDER.doc, q.name, v)) said(path) }
            let b
            if (Array.isArray(q.value)) {
                const [x, y, z] = q.value
                const H = { v: q.colour ? { r: x, g: y, b: z } : { x, y, z } }
                b = folder.addBinding(H, 'v', { label: q.name, ...(q.colour ? { color: { type: 'float' } } : {}), ...(q.step ? { x: { step: q.step }, y: { step: q.step }, z: { step: q.step } } : {}) })
                b.on('change', () => put(q.colour ? [+H.v.r, +H.v.g, +H.v.b] : [+H.v.x, +H.v.y, +H.v.z]))
            } else {
                const H = { get v() { return M.skyParamsOf(BUILDER.doc).find(x => x.name === q.name)?.value ?? q.value }, set v(x) { put(+x) } }
                b = folder.addBinding(H, 'v', { label: q.name, ...(q.min !== undefined ? { min: q.min } : {}), ...(q.max !== undefined ? { max: q.max } : {}), ...(q.step ? { step: q.step } : {}) })
            }
            rowTip(b, `A parameter of the environment's code: written ${q.name} in it, moved live (no compile). `
                + 'The texture the environment is drawn from is made again as it moves.')
            flagRow(b, path)
        }
        // adding one needs code of the scene's own to read it: the default's text is no one's to change by a parameter
        if (!own) return
        const ask = (what, then) => {
            const name = globalThis.prompt?.(`The new ${what}'s name, as the code will read it:`)
            if (name == null || !name.trim()) return
            then(name.trim())
        }
        if (list.length < M.ENV_PARAM_SLOTS) {
            folder.addButton({ title: '+ number…' }).on('click', () => ask('number', name => structure([...list, { name, value: 1 }])))
            folder.addButton({ title: '+ colour…' }).on('click', () => ask('colour', name => structure([...list, { name, value: [1, 1, 1], colour: true }])))
        }
        if (!list.length) return
        const pick = { which: '' }
        rowTip(folder.addBinding(pick, 'which', { label: 'rename / remove', options: { 'choose…': '', ...Object.fromEntries(list.map(q => [q.name, q.name])) } }),
            'Renames a parameter, in the code too where it is a word of it, or takes it away (an empty name). A compile.')
            .on('change', ev => {
                const q = list.find(x => x.name === ev.value)
                if (!q) return
                const to = globalThis.prompt?.(`Rename '${q.name}' to (empty takes it away; the code then no longer has it):`, q.name)
                if (to == null || to.trim() === q.name) return again()
                const name = to.trim()
                if (!name) return structure(list.filter(x => x !== q))
                structure(list.map(x => x === q ? { ...x, name } : x), M.replaceWords(BUILDER.doc.sky, new Map([[q.name, name]])).text)
            })
    }


    /* A LIGHT (model version 10, lights.js): a rectangle, a disc or a Zemax ray file. Its size is its
       parameters (live, like any node's); then how it looks to the camera -- colour, and luminance or
       flux, the other shown as it follows -- and how it emits, which is the optics module's and the
       picture's photons' (read when they run). Both faces and transparency change the shader (what
       its back is), so they re-apply. A ray file shows what its file holds; where its rays start
       becomes its box, so the selection shows where it is. */
    function lightFolder(folder, node) {
        const doc = BUILDER.doc
        const L = M.lightOf(node)
        const H = lightHeld(node)
        const set = (patch, how = 'quiet') => {
            if (how === 'structure') {
                try { M.setLight(doc, node.id, patch) } catch (e) { console.warn('[builder]', e.message); return }
                edited(`${node.id}.light`)
                onStructure()
            } else if (!A.light(doc, node, patch)) return
            for (const k of Object.keys(patch)) said(`scene/${node.id}/light/${k}`)
            if (how !== 'quiet') setTimeout(() => { if (shownId === node.id) show(node.id) })
        }
        const f = folder.addFolder({ title: L.shape === 'rayfile' ? 'ray file' : `${L.shape} light` })
        if (L.shape === 'rayfile') {
            const parsed = L.file ? RAYFILES.get(L.file) : null
            if (L.file && !parsed) RAYFILES.restore(L.file).then(p => { if (p && shownId === node.id) show(node.id) })
            const info = { text: !L.file ? 'no file chosen'
                : !parsed ? `${L.file}: not loaded in this browser -- choose it again`
                : [`${L.file}: ${parsed.header.description || '(no description)'}`,
                   `${parsed.header.count.toLocaleString()} rays, ${parsed.total.toPrecision(4)} ${parsed.header.fluxUnit}`
                   + `${parsed.header.fluxUnit === 'W' ? ' (taken as lm)' : ''}, units ${parsed.header.units}`
                   + `${parsed.header.wavelength ? `, ${(parsed.header.wavelength * 1000).toFixed(0)} nm` : ''}`,
                   ...(parsed.header.rotated ? ['the file\'s rotation applied (x, y, z order: unverified)'] : []),
                   ...spectralLine(parsed)].join('\n') }
            f.addBinding(info, 'text', { readonly: true, label: '', multiline: true, rows: 3 + (parsed?.header?.format === 2 ? 1 : 0) })
            f.addButton({ title: 'Choose ray file (.DAT)...' }).on('click', () => {
                const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.dat,.DAT' })
                input.onchange = async () => {
                    const file = input.files?.[0]
                    if (!file) return
                    try {
                        const p = await RAYFILES.load(file)
                        const mpu = UNITS[doc.unit] ?? 1
                        const [lo, hi] = rayBox(p)
                        set({ file: file.name, box: [lo.map(v => v / mpu), hi.map(v => v / mpu)] }, 'reshow')
                    } catch (e) { info.text = `could not read ${file.name}: ${e.message}`; try { table.refresh?.() } catch { } }
                }
                input.click()
            })
            /* ITS COLOUR (0.83.0): from the file, its header's wavelength, or any of a rectangle's four ways -- the same rows,
               with the file's two first (lights.js RAYFILE_COLOUR_BY; optics/sources.js rayFileColour says what each
               comes to, and the line under them says it for this file) */
            colourBindings(f, node, L, set, H, parsed)
            const V = { own: L.flux != null, flux: L.flux ?? parsed?.total ?? 0, emitN: L.emitN }
            H.tip(f.addBinding(V, 'own', { label: 'set the flux', ...H.opts('flux') }).on('change', ev => set({ flux: ev.value ? (V.flux || 1) : null }, 'reshow')), 'flux')
            const lp = k => `scene/${node.id}/light/${k}`
            if (V.own) flagRow(H.tip(f.addBinding(V, 'flux', { label: 'flux (lm)', min: 0, ...H.opts('flux') }).on('change', ev => set({ flux: Math.max(0, +ev.value || 0) })), 'flux'), lp('flux'))
            flagRow(H.tip(f.addBinding(V, 'emitN', { label: 'emits into n', min: 1, max: 3, step: 0.001, ...H.opts('emitN') }).on('change', ev => set({ emitN: ev.value })), 'emitN'), lp('emitN'))
            return
        }
        const V = { colour: { ...L.colour }, by: L.flux != null ? 'flux' : 'luminance', luminance: L.luminance, flux: L.flux ?? 0,
                    distribution: L.distribution, n: L.n, halfAngle: L.halfAngle, twoSided: L.twoSided, transparent: L.transparent, emitN: L.emitN }
        const flux = () => sourceTable(doc).sources.find(x => x.id === node.id)?.flux ?? 0
        colourBindings(f, node, L, set, H)
        H.tip(f.addBinding(V, 'by', { label: 'brightness by', options: { 'luminance (cd/m\u00b2)': 'luminance', 'flux (lm)': 'flux' }, ...H.opts('flux', 'luminance') })
            .on('change', ev => set({ flux: ev.value === 'flux' ? (flux() || 100) : null }, 'reshow')), 'flux', 'luminance')
        const lp = k => `scene/${node.id}/light/${k}`
        if (V.by === 'flux') flagRow(H.tip(f.addBinding(V, 'flux', { label: 'flux (lm)', min: 0, ...H.opts('flux') }).on('change', ev => set({ flux: Math.max(0, +ev.value || 0) })), 'flux'), lp('flux'))
        else flagRow(H.tip(f.addBinding(V, 'luminance', { label: 'luminance (cd/m\u00b2)', min: 0, ...H.opts('luminance') }).on('change', ev => set({ luminance: Math.max(0, +ev.value || 0) })), 'luminance'), lp('luminance'))
        const info = { text: V.by === 'flux' ? `luminance ${(+L.luminance || 0).toPrecision(4)} cd/m\u00b2 (from the flux)`
                                             : `flux ${flux().toPrecision(4)} lm (from the luminance)` }
        f.addBinding(info, 'text', { readonly: true, label: '' })
        f.addBinding(V, 'distribution', { label: 'distribution', options: { 'cos^n (1 = Lambertian)': 'cosine',
            'uniform cone': 'uniform', 'collimated': 'collimated' } })
            .on('change', ev => set({ distribution: ev.value, ...(ev.value === 'collimated' && V.by !== 'flux' ? { flux: flux() || 100 } : {}) }, 'reshow'))
        if (V.distribution === 'cosine') flagRow(H.tip(f.addBinding(V, 'n', { label: 'n (cos^n)', min: 0, max: 200, step: 0.1, ...H.opts('n') }).on('change', ev => set({ n: ev.value })), 'n'), lp('n'))
        if (V.distribution !== 'collimated') flagRow(H.tip(f.addBinding(V, 'halfAngle', { label: 'cone half angle (deg)', min: 0.5, max: 90, step: 0.5, ...H.opts('halfAngle') })
            .on('change', ev => set({ halfAngle: ev.value })), 'halfAngle'), lp('halfAngle'))
        f.addBinding(V, 'twoSided', { label: 'both faces' }).on('change', ev => set({ twoSided: ev.value }, 'structure'))
        f.addBinding(V, 'transparent', { label: 'transparent (other light passes)' }).on('change', ev => set({ transparent: ev.value }, 'structure'))
        flagRow(H.tip(f.addBinding(V, 'emitN', { label: 'emits into n', min: 1, max: 3, step: 0.001, ...H.opts('emitN') }).on('change', ev => set({ emitN: ev.value })), 'emitN'), lp('emitN'))
    }
    /* A LIGHT'S SETTINGS FROM PARAMETERS (bind.js, 0.69.0): a bound setting's row held as a bound parameter's is -- a
       change here would be undone by the next resolve -- and so is the choice its binding holds (bind.js LIGHT_MODES:
       light.flux holds "brightness by", light.cct "colour by"), the binding on the label. opts(...settings) is the row's
       options, tip(row, ...settings) its label; a setting is a light's key, 'colour' for all three of light.colour.* */
    /* A SPECTRAL RAY FILE'S COLOUR (0.83.0; zemax.js raysXYZ): what its rays' wavelengths add up to, said beside its
       other numbers -- the colour the Optics page and the picture's photons give it. A flux-only file has none of its own. */
    function spectralLine(parsed) {
        const c = raysXYZ(parsed)
        // (what that means for its colour is the colour rows' line, below: rayFileColour)
        if (!c) return parsed?.header?.format === 2 ? ['its wavelengths are outside what the eye sees'] : []
        const xy = XYZtoxy(c.xyz), cd = xyToCctDuv(xy[0], xy[1])
        return [`colour from its ${c.rays.toLocaleString()} rays' wavelengths: x ${xy[0].toFixed(4)} y ${xy[1].toFixed(4)}`
            + (cd.inRange && Math.abs(cd.duv) <= 0.05 ? ` · ${Math.round(cd.cct)} K` : '')]
    }

    function lightHeld(node) {
        const lb = Object.entries(node.bind || {}).filter(([t]) => t.startsWith('light.'))
        const by = keys => lb.filter(([t]) => keys.some(k => t === `light.${k}` || t.startsWith(`light.${k}.`))).map(([t, e]) => `${t} = ${e}`)
        return {
            opts: (...keys) => lockedOpts(by(keys).length > 0),
            tip: (b, ...keys) => { const w = by(keys); return w.length ? rowTip(b, `from parameters: ${w.join(', ')}`) : b },
        }
    }

    /* A LIGHT'S COLOUR, four ways (lights.js colourBy): an RGB hue, a CCT and Duv, CIE xy -- the
       last two as a datasheet gives an LED, and exact however far outside the display's gamut -- or its
       spectrum (0.83.0; core/spd.js), below in spectrumBindings. Below them, what it comes to in the other
       terms. Switching the way keeps the colour: the new fields start at the current colour's own values
       (a spectrum a blackbody at its CCT, or a table of the current spectrum). */
    /* A RAY FILE (0.83.0; `parsed`, its file as RAYFILES holds it, or null): two more ways first, from the file and at its
       header's wavelength, and for those the line says what this file comes to (optics/sources.js rayFileColour) */
    function colourBindings(f, node, L, set, H = lightHeld(node), parsed = undefined) {
        const ch = M.lightChromaticity(L)
        const C = { by: L.colourBy, colour: { ...L.colour }, cct: L.cct, duv: L.duv, x: L.xy.x, y: L.xy.y }
        const rayfile = L.shape === 'rayfile'
        const hdr = parsed?.header?.wavelength
        const options = { ...(rayfile ? { 'from the file': 'file', [`its header's wavelength${hdr ? ` (${(hdr * 1000).toFixed(0)} nm)` : ''}`]: 'wavelength' } : {}),
                          'RGB': 'rgb', 'CCT + Duv': 'cct', 'CIE xy': 'xy', 'spectrum': 'spectrum' }
        H.tip(f.addBinding(C, 'by', { label: 'colour by', options, ...H.opts('colour', 'cct', 'duv', 'xy') }), 'colour', 'cct', 'duv', 'xy')
            .on('change', ev => {
                const patch = { colourBy: ev.value }
                if (ev.value === 'cct' && ch.inRange) Object.assign(patch, { cct: Math.round(ch.cct), duv: +Math.max(-0.05, Math.min(0.05, ch.duv)).toFixed(4) })
                if (ev.value === 'xy') patch.xy = { x: +ch.x.toFixed(4), y: +ch.y.toFixed(4) }
                if (ev.value === 'rgb') patch.colour = M.lightDisplayRGB(L)
                if (ev.value === 'spectrum' && ch.inRange && Math.abs(ch.duv) < 0.01 && !node.light?.spectrum)    // none of its own yet
                    patch.spectrum = { kind: 'planck', T: Math.round(ch.cct) }
                set(patch, 'reshow')
            })
        // what the colour comes to, re-read from the document after every change
        const text = c => `x ${c.x.toFixed(4)} y ${c.y.toFixed(4)}`
            + (c.inRange ? ` · ${Math.round(c.cct)} K, Duv ${c.duv >= 0 ? '+' : ''}${c.duv.toFixed(4)}` : '')
            + (c.ler !== undefined ? ` · ${c.ler.toFixed(0)} lm/W radiated` : '')
            + (c.outOfGamut ? ' · outside the display gamut: traced exactly, shown desaturated' : '')
        const fileSays = () => !parsed ? 'what it comes to is the file\'s: choose or load it'
            : rayFileColour(parsed, { colourBy: C.by }).say
        const own = C.by === 'file' || C.by === 'wavelength'
        const info = { text: own ? fileSays() : text(ch) }
        let infoB = null
        const put = patch => {
            set(patch)
            info.text = text(M.lightChromaticity(M.lightOf(M.find(BUILDER.doc, node.id)?.node)))
            try { infoB?.refresh() } catch { }
        }
        const lp = k => `scene/${node.id}/light/${k}`
        if (C.by === 'rgb') flagRow(H.tip(f.addBinding(C, 'colour', { label: 'colour', color: { type: 'float' }, ...H.opts('colour') }).on('change', () => put({ colour: { ...C.colour } })), 'colour'), lp('colour'))
        if (C.by === 'cct') {
            flagRow(H.tip(f.addBinding(C, 'cct', { label: 'CCT (K)', min: 1000, max: 15000, step: 10, ...H.opts('cct') }).on('change', ev => put({ cct: ev.value })), 'cct'), lp('cct'))
            flagRow(H.tip(f.addBinding(C, 'duv', { label: 'Duv', min: -0.05, max: 0.05, step: 0.0005, ...H.opts('duv') }).on('change', ev => put({ duv: ev.value })), 'duv'), lp('duv'))
        }
        if (C.by === 'xy') {
            const xy = () => ({ x: C.x, y: C.y })
            H.tip(f.addBinding(C, 'x', { label: 'x', min: 0.001, max: 0.8, step: 0.0001, ...H.opts('xy') }).on('change', () => { if (C.x + C.y < 1) put({ xy: xy() }) }), 'xy')
            H.tip(f.addBinding(C, 'y', { label: 'y', min: 0.001, max: 0.9, step: 0.0001, ...H.opts('xy') }).on('change', () => { if (C.x + C.y < 1) put({ xy: xy() }) }), 'xy')
        }
        if (C.by === 'spectrum') spectrumBindings(f, node, L, set, put)
        infoB = f.addBinding(info, 'text', { readonly: true, label: '', ...(own ? { multiline: true, rows: 2 } : {}) })
    }

    /* A LIGHT BY ITS SPECTRUM (0.83.0; core/spd.js, lights.js `spectrum`): a blackbody's temperature, peaks typed one a
       line ("nm fwhm weight"), or a measured table pasted or loaded from a CSV -- and a starting point from the presets.
       Every change live, as a colour is (its exact RGB at Y = 1: no compile), one undo step a light's edit. Text is
       checked as it is typed, and only what reads clean is put in; a problem is said at its line and column, as the
       recipe's are. Switching the kind keeps the colour where it can: a blackbody at the CCT it had, a table of the
       spectrum it had, sampled every 5 nm. */
    function spectrumBindings(f, node, L, set, put) {
        const S = L.spectrum ?? M.LIGHT_DEFAULTS.spectrum
        const K = { kind: S.kind, preset: '' }
        rowTip(f.addBinding(K, 'kind', { label: 'spectrum', options: { 'blackbody': 'planck', 'peaks (LED)': 'peaks', 'measured table': 'table' } }),
            'A blackbody at a temperature; Gaussian peaks, as a single-colour LED (one) or a white one (a blue die and a phosphor hump); '
            + 'or a measured spectrum, nm against relative power, from a CSV.')
            .on('change', ev => {
                const ch = M.lightChromaticity(L)
                let next
                if (ev.value === 'planck') next = { kind: 'planck', T: ch.inRange ? Math.round(ch.cct) : 4000 }
                if (ev.value === 'peaks') next = S.kind === 'peaks' ? S : structuredClone(M.SPD_PRESETS['LED white, about 4000 K (blue die and phosphor)'])
                if (ev.value === 'table') {
                    const points = []
                    for (let l = 380; l <= 780; l += 5) points.push([l, +M.spdAt(S, l).toPrecision(6)])
                    const top = Math.max(...points.map(q => q[1])) || 1
                    next = { kind: 'table', name: '', points: points.map(([l, v]) => [l, +(v / top).toPrecision(6)]) }
                }
                if (next && !M.spdProblems(next).length) set({ spectrum: next }, 'reshow')
            })
        rowTip(f.addBinding(K, 'preset', { label: 'start from', options: { '(choose)': '', ...Object.fromEntries(Object.keys(M.SPD_PRESETS).map(k => [k, k])) } }),
            'A spectrum to start from: a blackbody, CIE illuminant A, a single-colour LED as one Gaussian of its typical peak and width (a model, not a datasheet), a white LED as a blue die and a phosphor hump near 4000 K, or one of the CIE\'s measured LED lamps (CIE 015).')
            .on('change', ev => { if (ev.value) set({ spectrum: structuredClone(M.SPD_PRESETS[ev.value]) }, 'reshow') })
        /* THE SPECTRUM, DRAWN (0.83.0; optics/spectrumchart.js), and what it renders colours like: its CRI (core/cri.js,
           CIE 13.3) beside its CCT and efficacy -- redrawn as it changes (put below), in a separator blade as Quality's
           buttons are (settingsui.js addQuality says why) */
        const blade = f.addBlade({ view: 'separator' })
        const el = blade.element
        el.replaceChildren()
        Object.assign(el.style, { padding: '4px 4px 2px', height: 'auto' })
        const cv = document.createElement('canvas')
        cv.className = 'builder-spectrum-plot'
        Object.assign(cv.style, { width: '100%', height: '110px', display: 'block', borderRadius: '3px' })
        const line = document.createElement('div')
        line.className = 'builder-spectrum-line'
        Object.assign(line.style, { font: '12px/1.35 var(--sh-sans, system-ui, sans-serif)', color: 'var(--sh-muted, #8fa3b3)', margin: '4px 2px 2px' })
        el.append(cv, line)
        const plot = s => {
            const values = []
            for (let l = 380; l <= 780; l += 2) values.push(M.spdAt(s, l))
            try { drawSpectrum(cv, { values, lo: 380, step: 2, compact: true }) } catch (e) { console.warn('[panel] spectrum', e) }
            const r = cri(s), sm = M.spdSummary(s)
            line.textContent = [r ? `Ra ${r.Ra.toFixed(0)} · R9 ${r.R[8].toFixed(0)}${r.valid ? '' : ' (far off the locus: little meaning)'}` : 'no CRI (no CCT)',
                sm?.cct ? `${Math.round(sm.cct)} K` : null, sm ? `${sm.ler.toFixed(0)} lm/W` : null].filter(Boolean).join(' · ')
        }
        // drawn once the canvas has its size (it is in the page after this call returns)
        requestAnimationFrame(() => plot(S))
        const putDrawn = patch => { put(patch); if (patch.spectrum) plot(patch.spectrum) }
        const lp = `scene/${node.id}/light/spectrum`
        if (S.kind === 'planck') {
            const T = { T: S.T }
            flagRow(rowTip(f.addBinding(T, 'T', { label: 'temperature (K)', min: 1000, max: 15000, step: 10 }).on('change', ev => {
                const next = { kind: 'planck', T: ev.value }
                if (!M.spdProblems(next).length) putDrawn({ spectrum: next })
            }), 'A blackbody\'s temperature: its spectrum is Planck\'s law, its colour on the Planckian locus at that CCT exactly.'), lp)
            return
        }
        // peaks or a table: text, checked as it is typed
        const isPeaks = S.kind === 'peaks'
        const draft = { text: isPeaks ? M.peaksText(S) : M.tableText(S) }
        const b = f.addBinding(draft, 'text', { label: isPeaks ? 'peaks' : 'table', multiline: true, rows: Math.max(3, Math.min(10, draft.text.split('\n').length + 1)) })
        rowTip(b, isPeaks ? 'One peak a line: its wavelength (nm), its full width at half maximum (nm), and its share of the power. 450 20 1 is a royal blue die; add 580 125 5.35 and it is a white LED near 4000 K.'
            : 'A measured spectrum: nm and relative power a line, separated by a comma, a tab or a semicolon (then a comma may be the decimal point). Headings and # lines are skipped.')
        const box = document.createElement('div')
        Object.assign(box.style, { font: '12px/1.35 monospace', whiteSpace: 'pre-wrap', padding: '4px 6px', margin: '2px 4px 6px',
                                   borderRadius: '3px', background: 'rgba(0,0,0,0.25)' })
        box.className = 'builder-spectrum-said'          // what the check said, for test/panel.check.mjs to read
        b.element.after(box)
        const say = (text, color) => { box.textContent = text; box.style.color = color }
        const take = text => {
            let next
            try { next = isPeaks ? { kind: 'peaks', ...M.parsePeaks(text) } : { kind: 'table', name: S.name ?? '', ...M.parseSpdCsv(text) } }
            catch (e) { say(e.message, '#ff8a80'); return }
            const bad = M.spdProblems(next)
            if (bad.length) { say(bad.join('\n'), '#ff8a80'); return }
            putDrawn({ spectrum: next })
            say(isPeaks ? `${next.peaks.length} peak${next.peaks.length === 1 ? '' : 's'}: in use` : `${next.points.length} points, ${next.points[0][0]}-${next.points.at(-1)[0]} nm: in use`, '#81c784')
        }
        say(isPeaks ? `${S.peaks.length} peak${S.peaks.length === 1 ? '' : 's'}` : `${S.points.length} points, ${S.points[0][0]}-${S.points.at(-1)[0]} nm`, '#9aa7b0')
        let timer = 0
        // the textarea is Tweakpane's, rewired by PropertyTable on a zero timeout: attach after that (codeEditor)
        setTimeout(() => {
            const ta = b.element.querySelector('textarea')
            if (ta) ta.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => take(ta.value), 300) })
        })
        if (!isPeaks) {
            /* A CSV FROM A FILE: read as text into the table, which then reads it as typed text would be */
            f.addButton({ title: 'Load CSV…' }).on('click', () => {
                const inp = document.createElement('input')
                inp.type = 'file'; inp.accept = '.csv,.txt,.tsv,text/csv,text/plain'
                inp.onchange = async () => {
                    const file = inp.files?.[0]
                    if (!file) return
                    const text = await file.text()
                    let next
                    try { next = { kind: 'table', name: file.name, ...M.parseSpdCsv(text) } }
                    catch (e) { say(`${file.name}: ${e.message}`, '#ff8a80'); return }
                    const bad = M.spdProblems(next)
                    if (bad.length) { say(`${file.name}: ${bad.join('; ')}`, '#ff8a80'); return }
                    set({ spectrum: next }, 'reshow')
                }
                inp.click()
            })
        }
    }

    /* A HAZE BOX'S DUST (hazebox.js): its mean free path in real metres whatever the scene's unit, its albedo, its g --
       live, as the renderer's own uniforms (makeAfter's haze, demo.js pushHaze). The visibility beside the mean free path
       is the number a weather report gives (Koschmieder), and the scale note is why a small scene shows little. */
    function hazeFolder(folder, node) {
        const doc = BUILDER.doc
        const S = M.hazeSettings(node)
        const V = { mfp: S.mfp, albedo: { ...S.albedo }, g: S.g }
        const f = folder.addFolder({ title: 'dust in the air' })
        const ft = f.element?.querySelector?.('.tp-fldv_t')
        if (ft) ft.title = 'The dust: how far light goes between particles, what they scatter of it, and which way. Every value live'
        const vis = { get text() { const m = M.hazeSettings(node).mfp
            return `visibility ${visibilityOf(m) < 1 ? `${(visibilityOf(m) * 100).toPrecision(3)} cm` : `${visibilityOf(m).toPrecision(3)} m`}; `
                + 'only the air inside scatters (not glass or solids). Real room dust is tens of metres; a small scene shows a beam '
                + 'best looking into the light, or with less other light.' } }
        let visLine = null
        const put = patch => {
            if (!A.haze(doc, node, patch)) return
            for (const k of Object.keys(patch)) said(`scene/${node.id}/haze/${k}`)
            try { visLine?.refresh() } catch { }
        }
        rowTip(f.addBinding(V, 'mfp', { label: 'mean free path (m)', min: 0.001, max: 1000, step: 0.001 }),
            'How far light goes, on average, before it meets a particle: real metres, whatever the scene\'s unit. Smaller is denser')
            .on('change', ev => put({ mfp: Math.max(0.001, +ev.value || S.mfp) }))
        visLine = f.addBinding(vis, 'text', { readonly: true, label: '', multiline: true, rows: 3 })
        rowTip(f.addBinding(V, 'albedo', { label: 'albedo (colour)', color: { type: 'float' } }),
            'What a particle scatters of the light it meets, per channel; the rest it absorbs. White dust is 1')
            .on('change', () => put({ albedo: { r: Math.min(1, Math.max(0, V.albedo.r)), g: Math.min(1, Math.max(0, V.albedo.g)), b: Math.min(1, Math.max(0, V.albedo.b)) } }))
        rowTip(f.addBinding(V, 'g', { label: 'g (forward scattering)', min: -HAZE_G_MAX, max: HAZE_G_MAX, step: 0.01 }),
            'Which way it scatters: 0 evenly, towards 1 forward (real dust, about 0.7: a beam brightest looking into it), towards -1 back')
            .on('change', ev => put({ g: Math.min(HAZE_G_MAX, Math.max(-HAZE_G_MAX, +ev.value || 0)) }))
    }

    /* THE PARAMETERS FOLDER, an object's or a material's: bound to the document's own values,
       so the document IS what the slider edits and the renderer is told afterwards. `editable`
       adds the + and each row's pencil and cross. */
    function paramsFolder(folder, owner, keys, typeGui, editable) {
        if (!keys.length && !editable) return
        const consts = owner.constants || {}
        const pf = folder.addFolder({ title: 'parameters' })
        if (editable) headerPlus(pf, owner)
        /* ONE ROW THAT CANNOT BE DRAWN DOES NOT TAKE THE REST WITH IT: a NaN stopped show() at its row -- every
           parameter after it missing, and a pick, which shows the panel, failing (the user, 2026-10-02) */
        for (const k of keys) {
            try { paramRow(pf, owner, k, typeGui, editable, consts) } catch (e) { console.error(`[panel] parameter '${k}' could not be shown:`, e) }
        }
    }
    /* A NUMBER WITH NO RANGE is typed, not slid -- an aspheric lens's a4 of 1.6e-5, its a10 of 2e-13 (primitives.js) --
       and Tweakpane shows a number to the decimals of its first value, at least two: 0.00 for both, and for any that
       started at 0, a value a person would type over. Shown here in as many digits as it has, in exponent form when
       small or large. */
    const asTyped = v => !Number.isFinite(v) ? String(v) : v === 0 ? '0'
        : Math.abs(v) < 1e-3 || Math.abs(v) >= 1e7 ? v.toExponential() : String(+v.toPrecision(10))
    /* ...AND NOT HELD TO [0, 100]: the property table gives a number with no range one of its own, 0 to 100 widened to
       its value (propertytable.js bindingPrepper), so a negative a4 typed in became 0 -- as did any parameter a person
       added without a range. A minimum of -Infinity alone is a range given, and an open one: a field, no slider. */
    const typedOpts = range => range.step != null ? {} : range.min == null && range.max == null ? { min: -Infinity, format: asTyped } : { format: asTyped }
    /* A RANGE WIDENED TO HOLD ITS VALUE: a range is a slider's reach, not a limit on the value. The RGBW mixing
       example's screen is 60 mm wide on a rectangle whose range stops at 10 (its block's), and the property table
       widens a range only when none is given (propertytable.js bindingPrepper) -- so the slider stood at its end and
       the first drag wrote 10 over the 60 (the user, 2026-10-12). Widened as drawn, never written back: the block's
       range stays what it says. A vector widens by its largest and smallest component. */
    function fitRange(range, v) {
        const nums = typeof v === 'number' ? [v] : v && typeof v === 'object' ? Object.values(v).filter(x => typeof x === 'number') : []
        const finite = nums.filter(Number.isFinite)
        if (!finite.length) return range
        const lo = Math.min(...finite), hi = Math.max(...finite)
        return { ...range, ...(range.min != null && lo < range.min ? { min: lo } : {}), ...(range.max != null && hi > range.max ? { max: hi } : {}) }
    }
    function paramRow(pf, owner, k, typeGui, editable, consts) {
        /* the range: the owner's own, else its type's -- so parameters are sliders, not
           bare numbers -- widened to hold the value (fitRange) */
        const range = fitRange(owner.ranges?.[k] || typeGui[k] || {}, owner.params[k])
        const name = `${k}${unitSuffix(owner, k)}`
        // a node's "lock parameters" (LOCKED ROWS above); a material or a relief has none
        /* ...and a value BOUND to its component's parameters (model.js version 18): held, its expression on the label --
           a drag would be undone by the next resolve */
        const bound = Object.entries(owner.bind || {}).filter(([t]) => t === k || t.startsWith(k + '.'))
        const locked = M.lockOf(owner).params || bound.length > 0
        let b
        const v = owner.params[k], pk = M.paramKind(v)
        if (pk === 'profile' || pk === 'path') {
            b = pointsEditor(pf, owner, k, name, pk, locked)
            if (editable) rowIcons(b, owner, k)
            return
        }
        /* NOT A NUMBER (NaN, or null, which is what JSON keeps of one): a text to type a number into, and its pencil
           and cross -- a slider over NaN could not be drawn, nor moved off it */
        if (v === null || (typeof v === 'number' && !Number.isFinite(v))) {
            b = brokenNumber(pf, owner, k, name, locked)
            held(b, locked, 'lock parameters')
            if (editable) rowIcons(b, owner, k)
            return
        }
        if (consts[k]) {
            /* COMPILE-TIME: the value is in the shader text, so a change is structural --
               and it waits for the control to settle, since every step is a compile. */
            b = pf.addBinding(owner.params, k, { label: `${name} ⚙`, ...range,
                ...(consts[k] !== 'f32' ? { step: 1 } : {}), ...lockedOpts(locked) })
            const l = b.element.querySelector('.tp-lblv_l')
            if (l) l.title = `compile-time (${consts[k]}): every change recompiles`
            let last = v
            b.on('change', ev => {
                if (keepFinite(owner.params, k, b, last)) return
                last = owner.params[k]
                if (ev.last === false) return
                A.structure(); said(`scene/${owner.id}/${k}`); recheck(owner.id)
            })
        } else b = bind(pf, owner.params, k, { label: bound.length ? `${name} =` : name, ...range, ...(pk === 'number' ? typedOpts(range) : {}),
                                               ...lockedOpts(locked, pk === 'vector') },
                        () => { live(owner.id, k); recheck(owner.id) }, `scene/${owner.id}/${k}`)
        held(b, locked, 'lock parameters')
        if (bound.length) { const l = b?.element?.querySelector('.tp-lblv_l'); if (l) l.title = `from parameters: ${bound.map(([t, e]) => `${t} = ${e}`).join(', ')}` }
        if (editable) rowIcons(b, owner, k)
    }
    function brokenNumber(pf, owner, k, name, locked = false) {
        const t = { text: String(owner.params[k]) }
        const b = pf.addBinding(t, 'text', { label: `${name} ⚠`, ...lockedOpts(locked) })
        const l = b.element.querySelector('.tp-lblv_l')
        if (l) l.title = `${k} is not a number: type one`
        b.on('change', ev => {
            const text = String(ev.value).trim(), n = Number(text)
            if (!text || !Number.isFinite(n)) return
            owner.params[k] = n
            if (owner.constants?.[k]) A.structure(); else live(owner.id, k)
            said(`scene/${owner.id}/${k}`); recheck(owner.id)
            const at = shownId; setTimeout(() => { if (shownId === at) show(at) })
        })
        return b
    }

    /* A PROFILE (model.js setProfile) or A PATH (setPath): its points as text, one a line -- x, y for a profile, x, y,
       z for a path, and a fillet radius if it has one -- checked as it is typed (core/shapes.js profilePieces and
       pathPieces, through the model: every problem by its point number) and applied with Apply or Ctrl+Enter, one
       undo step and a compile: the points are the shader's own text. The recipe editor's pattern (recipeEditor): a
       draft, a verdict under it, nothing touched until applied.
         A PATH's entries may name the node's parameters (builder/expr.js: `0.5, 0.5, rise`), and a path may be LIVE
       (model.js setPathLive): its pieces uniforms, so Apply writes them with no compile, and a slider on a name moves
       it -- the user's way to try values, then switch back to compiled once it is right (2026-10-01). */
    /* A PROFILE the same way since 2026-10-02 ("do the same live mode for profiles"): its live mark is the node's
       (model.js liveProfiles), since its value is a bare list. A PATH's point may carry three numbers more after its
       fillet (2026-10-02): its cross-section's scale x, scale y and twist -- `more` says what may follow the form,
       `most` how many a point may have. */
    const POINTS = {
        profile: { form: 'x, y', more: 'fillet', most: 3, points: v => v, set: M.setProfile, exprs: true,
            isLive: (owner, k) => !!owner.liveProfiles?.includes(k), setLive: M.setProfileLive, names: v => M.pointNames(v),
            title: (k, live) => 'a closed outline, one point per line: x, y -- and a fillet radius to round that corner -- each a number or an expression of this object\'s parameters (w, -w/2, corner.x). The code turns it into a shape: extrude(' + k + ', p, height) or revolve(' + k + ', p). '
                + (live ? 'LIVE: Apply (Ctrl+Enter) and a slider on a name change it with no compile, unless a point is added or a fillet appears or goes; untick live once it is right'
                    : 'Compiled in: Apply (Ctrl+Enter) recompiles, and so does a slider on a name it reads') },
        path: { form: 'x, y, z', more: 'fillet, scale x, scale y, twist', most: 7, points: v => v.path, set: M.setPath, exprs: true,
            isLive: (owner, k) => owner.params[k].live === true, setLive: M.setPathLive, names: v => M.pathNames(v),
            title: (k, live) => 'an open path, one point per line: x, y, z -- then a fillet radius to round that corner, and the cross-section\'s scale x, scale y and twist in degrees there, as many as it needs (0, 1, scale x and 0 when left off; they change evenly along a straight and hold round a bend; a tube reads scale x alone, its diameter) -- each a number or an expression of this object\'s parameters (rise, -w/2, corner.x). The code sweeps along it: tube(' + k + ', p, radius, rounded) or sweep(' + k + ', outline, p). '
                + (live ? 'LIVE: Apply (Ctrl+Enter) and a slider on a name move it with no compile, unless a point is added, or a scale or twist first appears or every one goes back to its default; untick live once it is right'
                    : 'Compiled in: Apply (Ctrl+Enter) recompiles, and so does a slider on a name it reads') },
    }
    const pointsText = pts => pts.map(p => p.join(', ')).join('\n')
    const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/
    function parsePoints(text, { form, more, most, exprs }) {
        const lines = text.split('\n').map(l => l.trim()), errors = [], points = []
        const n = form.split(',').length              // numbers a point has, before its fillet
        while (lines.length && !lines.at(-1)) lines.pop()
        lines.forEach((l, i) => {
            // an expression may hold spaces (w / 2): where entries can be expressions, commas part them when there are any
            const parts = (exprs && l.includes(',') ? l.split(',') : l.split(/[\s,]+/)).map(x => x.trim()).filter(Boolean)
            const vals = parts.map(x => NUMBER.test(x) ? Number(x) : exprs ? x : NaN)
            if (!l) errors.push(`line ${i + 1}: empty -- a point is ${form} (and ${most > n + 1 ? `then ${more}` : `a ${more}`})`)
            else if (parts.length < n || parts.length > most || !vals.every(v => typeof v === 'string' || Number.isFinite(v)))
                errors.push(most > n + 1 ? `line ${i + 1}: "${l}" is not ${form}, then ${more} if it has them`
                    : `line ${i + 1}: "${l}" is not ${form} or ${form}, ${more}`)
            else points.push(vals)
        })
        return { points, errors }
    }
    function pointsEditor(pf, owner, k, name, kind, locked = false) {
        const P = POINTS[kind], now = () => P.points(owner.params[k])
        const isLive = P.isLive(owner, k)
        const draft = { text: pointsText(now()) }
        {
            /* LIVE OR COMPILED: structural either way (the shader changes), one undo step */
            const mode = { live: isLive }
            const lb = pf.addBinding(mode, 'live', { label: `${k}: live` })
            const ll = lb.element.querySelector('.tp-lblv_l')
            if (ll) ll.title = `live: the ${kind}'s pieces are uniforms -- Apply and a slider on a name it reads change it with no compile. Untick once it is right: compiled, its numbers are the shader's text`
            lb.on('change', ev => {
                try { P.setLive(BUILDER.doc, owner.id, k, ev.value) } catch (e) { console.warn('[panel] live:', e.message); return }
                A.structure()
                const at = shownId; setTimeout(() => { if (shownId === at) show(at) })
            })
        }
        const b = pf.addBinding(draft, 'text', { label: isLive ? name : `${name} ⚙`, multiline: true, lineNumbers: true,
            rows: Math.max(4, Math.min(14, now().length + 1)) })
        const l = b.element.querySelector('.tp-lblv_l')
        if (l) l.title = locked ? `locked: untick "lock parameters" to change its points` : P.title(k, isLive)
        const box = document.createElement('div')
        Object.assign(box.style, { font: '12px/1.35 monospace', whiteSpace: 'pre-wrap', padding: '4px 6px',
            margin: '2px 4px 6px', borderRadius: '3px', background: 'rgba(0,0,0,0.25)' })
        box.className = `builder-${kind}-said`          // what the check said, for the headless check to read
        b.element.after(box)
        const say = (text, color) => { box.textContent = text; box.style.color = color }
        const check = () => {
            const r = parsePoints(draft.text, P)
            if (r.errors.length) { say(r.errors.join('\n'), '#ff8a80'); return null }
            const trial = structuredClone(BUILDER.doc), same = pointsText(r.points) === pointsText(now())
            try { P.set(trial, owner.id, k, r.points) } catch (e) {
                const problems = (e.problems || [e.message]).join('\n')
                /* the path as it is, unsound at today's values: a slider took it there, and it draws nothing */
                const names = P.names(owner.params[k])
                say(same && names.length ? `draws nothing now -- ${problems}\n(with ${names.map(n => `${n} = ${JSON.stringify(owner.params[n])}`).join(', ')})` : problems, '#ff8a80')
                return null
            }
            say(same ? `as it is: ${r.points.length} points` : 'reads clean: Apply to make it so', '#81c784')
            return r.points
        }
        rechecks.set(owner.id, [...(rechecks.get(owner.id) || []), check])
        const apply = () => {
            // LOCKED: shown, read-only, and Apply (or Ctrl+Enter) changes nothing (LOCKED ROWS above)
            if (locked) return
            const pts = check()
            if (!pts) return
            try { P.set(BUILDER.doc, owner.id, k, pts) } catch (e) { say(e.message, '#ff8a80'); return }
            /* live: written as uniforms, no compile (demo.js liveValue asks the host for one if it now has more points
               than its room, codegen.js livePointsUpdate); one undo step either way */
            if (isLive) { A.live(owner.id, k, { quiet: true }); edited(null) } else A.structure()
            said(`scene/${owner.id}/${k}`)
            const at = shownId; setTimeout(() => { if (shownId === at) show(at) })
        }
        pf.addButton({ title: `Apply ${k}  (Ctrl+Enter)`, disabled: locked }).on('click', apply)
        let timer = 0
        // the textarea is Tweakpane's, rewired by PropertyTable on a zero timeout: attach after that (recipeEditor)
        setTimeout(() => {
            const ta = b.element.querySelector('textarea')
            if (!ta) return say('(editor not found -- PropertyTable changed?)', '#ff8a80')
            // PropertyTable has just made it writable (it starts as Tweakpane's read-only monitor)
            if (locked) ta.readOnly = true
            ta.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(check, 300) })
            ta.addEventListener('keydown', e => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); clearTimeout(timer); apply() }
            })
        }, 0)
        check()
        return b
    }

    /* THE SCENE'S UNIT beside a length: " (cm)" after a parameter marked as one (model.js setLength), after
       a light's size (always a length), and after the position -- a reminder that radius 1 is a metre in
       one scene and a centimetre in the next (the user, 2026-09-28). */
    const unitName = () => BUILDER.doc.unit ?? 'm'
    /* a relief's lengths are real millimetres whatever the scene's unit (its owner says so), and so are a
       material's own: its code reads the point in mm (MATERIAL_CODE_TEMPLATE), because a material has no
       size of its own -- the leather is the same on a sofa in metres and a strap in millimetres */
    const unitOf = owner => owner.unit ?? (M.material(BUILDER.doc, owner.id) ? 'mm' : unitName())
    const unitSuffix = (owner, k) => (owner.type === 'light' || M.isLength(owner, k)) ? ` (${unitOf(owner)})` : ''

    /* A MATERIAL'S COATING (materials.js coating, 0.39.0): a dichroic, a beam splitter, an AR layer -- what the surface
       reflects instead of its Fresnel. Where it is, then a preset, then its values, shown only while it has one (none
       of them is in the shader otherwise). Putting one on is a compile (demo.js live: `coating` is `only`); the rest is
       live. A preset is one undo step, and turns the coating on (entry faces, AR back) when it was off. */
    function coatingFolder(folder, mat) {
        const cf = folder.addFolder({ title: 'coating' })
        const redraw = () => setTimeout(() => { if (shownId === mat.id) show(mat.id) })     // its values come or go
        const cb = bind(cf, mat.params, 'coating', { label: 'coating', ...M.MATERIAL_FIELDS.coating.gui },
                        () => { live(mat.id, 'coating'); redraw() }, `scene/${mat.id}/coating`)
        const cl = cb.element.querySelector('.tp-lblv_l')
        if (cl) cl.title = 'A thin-film stack whose reflectance replaces the surface\'s Fresnel: on the faces light enters the material by,'
            + ' and on those it leaves by nothing (AR back), the bare surface, or the same coating (every face).'
            + '\nA plate with "entry faces (AR back)" is a real dichroic or plate beam splitter.'
            + '\nEach colour channel reflects R averaged over its wavelengths; transmitted is 1 - R.'
            + '\nOn a metal, what the coating passes reaches the metal and is reflected back through it.'
        const P = { preset: '' }
        cf.addBinding(P, 'preset', { label: 'preset', options: { '(choose)': '', ...Object.fromEntries(Object.keys(M.COAT_PRESETS).map(k => [k, k])) } })
            .on('change', ev => {
                if (!ev.value) return
                const was = M.hasCoating(mat.params)
                Object.assign(mat.params, M.COAT_PRESETS[ev.value])
                if (!was) mat.params.coating = 1
                /* off before: the compile builds from the document, values and all; on: each value is a uniform. One
                   undo step either way. */
                for (const k of was ? M.COAT_FIELDS : ['coating']) A.live(mat.id, k, { quiet: true })
                edited(null)
                redraw()
            })
        if (!M.hasCoating(mat.params)) return
        for (const k of M.COAT_FIELDS)
            bind(cf, mat.params, k, { label: M.MATERIAL_FIELD_LABELS[k] ?? k, ...(M.MATERIAL_FIELDS[k].gui || {}) }, () => live(mat.id, k), `scene/${mat.id}/${k}`)
    }

    /* A MATERIAL'S PICTURES (model version 29; builder/images.js, lib/pathtracer/core/images.js; roadmap/TEXTURES.md T1).
       + picture… reads a PNG, JPEG or WebP into the scene (scaled to IMAGE_MAX_EDGE on its longer side when larger, said)
       and gives the material a slot showing it -- its colour if no other slot is. Each slot's placement, wrap, filter and
       faces are its uniform, so each is LIVE (demo.js liveValue). Its picture, its name in code, whether it is the
       material's colour, and taking it away change the shader's text: a compile and an undo step each. A slot naming a
       picture the scene does not have reads transparent (images.js says when that can be), and says so here. */
    const pictureError = new Map()
    function imagesFolder(folder, doc, mat) {
        const pf = folder.addFolder({ title: 'image textures' })
        const redraw = () => setTimeout(() => { if (shownId === mat.id) show(mat.id) })
        const glows = M.typeOf(mat) === 'emitter'
        const structural = () => { edited(null); onStructure(); redraw() }
        const choose = then => {
            const input = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/png,image/jpeg,image/webp' })
            input.onchange = async () => {
                const file = input.files?.[0]
                if (!file) return
                try {
                    const got = await imageFromFile(file)
                    // a .hdr is light, for the environment (core/envimage.js): a texture's atlas holds 8 bits a channel
                    if (got.entry.type === HDR_TYPE) throw new Error(`'${file.name}' is a Radiance HDR: an image of the surroundings for the environment (the scene's environment code, start from: image…), not a material's texture`)
                    M.addImage(BUILDER.doc, got)
                    if (got.scaled) console.warn(`[builder] '${file.name}' was ${got.scaled.width} x ${got.scaled.height}: scaled to ${got.entry.width} x ${got.entry.height} (the longest edge an image may have is ${IMAGE_MAX_EDGE})`)
                    then(got)
                } catch (e) { console.warn('[builder]', e.message); pictureError.set(mat.id, e.message); redraw() }
            }
            input.click()
        }
        // what went wrong reading the last file, said once where it was asked for
        if (pictureError.has(mat.id)) { pf.addBinding({ why: pictureError.get(mat.id) }, 'why', { readonly: true, label: 'not read', multiline: true, rows: 2 }); pictureError.delete(mat.id) }
        const add = pf.addButton({ title: '+ image texture…' })
        add.element.title = 'An image texture: a PNG, JPEG or WebP, placed on every object wearing this material by a projection in the object\'s pattern frame.'
            + (glows ? ' A glowing material glows with it: its white at the luminance above, its black not at all -- the surface below shows there.'
                     : ' The first is the material\'s base colour; the others are for its code (sample(texture)).')
        add.on('click', () => choose(got => {
            try { M.addImageSlot(BUILDER.doc, mat.id, got.key) } catch (e) { console.warn('[builder]', e.message); return }
            structural()
        }))
        for (const slot of mat.images ?? []) {
            const sf = pf.addFolder({ title: `${slot.name}${slot.use === 'colour' ? (glows ? ' (its glow)' : ' (its colour)') : ''}` })
            const e = doc.images?.[slot.image]
            const info = e ? `${e.name}: ${e.width} x ${e.height}` : 'its image is not in this scene: choose it again'
            sf.addBinding({ info }, 'info', { readonly: true, label: '' })
            sf.addButton({ title: 'Choose another image…' }).on('click', () => choose(got => {
                try { M.setImageSlot(BUILDER.doc, mat.id, slot.name, { image: got.key }) } catch (err) { console.warn('[builder]', err.message); return }
                structural()
            }))
            const set = (patch, compile) => {
                try { M.setImageSlot(BUILDER.doc, mat.id, slot.name, patch) } catch (err) { console.warn('[builder]', err.message); redraw(); return false }
                if (compile) structural()
                return true
            }
            const N = { name: slot.name }
            rowTip(sf.addBinding(N, 'name', { label: 'name in code' }), 'What the material\'s code calls it: sample(' + slot.name + ') is the image texture at the hit, mapped(' + slot.name
                + ') the position on it, sampleAt(' + slot.name + ', uv) the image texture at a position of your own. A compile.')
                .on('change', ev => { if (ev.value !== slot.name) set({ name: String(ev.value).trim() }, true) })
            const Use = { use: slot.use ?? 'colour' }
            rowTip(sf.addBinding(Use, 'use', { label: 'use', options: { [glows ? 'its glow' : 'its colour']: 'colour', 'code only': 'none' } }),
                glows ? 'Its glow: the image texture glows, its white at the luminance above. Code only: the material\'s code reads it. A compile.'
                      : 'Its colour: the image texture is the base colour, the material\'s own where it is transparent. Code only: the material\'s code reads it. A compile.')
                .on('change', ev => set({ use: ev.value }, true))
            const lv = () => live(mat.id, slotKey(slot.name))
            const opts = list => Object.fromEntries(list.map(k => [k, k]))
            rowTip(bind(sf, slot, 'projection', { label: 'projection', options: opts(PROJECTIONS) }, () => { lv(); redraw() }),
                'How the point is put on the image texture, in the object\'s pattern frame: planar along its z; box, one of six faces by the normal; triplanar, the three blended;'
                + ' cylindrical round its z (across, the distance round in mm); spherical, the whole image once over a sphere.')
            rowTip(bind(sf, slot.size, 'x', { label: 'width (mm)', min: 0.001, step: 0.1 }, lv), 'One copy of the image texture, across, in real millimetres whatever the scene\'s unit.')
            rowTip(bind(sf, slot.size, 'y', { label: 'height (mm)', min: 0.001, step: 0.1 }, lv), 'One copy of the image texture, up, in real millimetres.')
            /* the height that keeps the image's own proportions at the width there is: the image undistorted */
            const fit = sf.addButton({ title: 'Height from the image\'s aspect ratio' })
            fit.element.title = 'Sets the height to the width times the image\'s own height over its width: one copy is then undistorted. The width stays.'
            fit.on('click', () => {
                if (!e) return
                slot.size.y = Number((slot.size.x * e.height / e.width).toPrecision(6))
                lv(); redraw()
            })
            rowTip(bind(sf, slot.offset, 'x', { label: 'offset x (mm)', step: 0.1 }, lv), 'Where the image texture\'s centre is, in its plane, in mm. The pattern frame moves it with everything else the material lays out.')
            rowTip(bind(sf, slot.offset, 'y', { label: 'offset y (mm)', step: 0.1 }, lv), 'Where the image texture\'s centre is, up, in mm.')
            rowTip(bind(sf, slot, 'turn', { label: 'turn (deg)', min: -360, max: 360, step: 0.1 }, lv), 'The image texture turned in its own plane, anticlockwise.')
            const wrapTip = 'repeat: copies side by side; mirror: every other copy flipped, so the edges meet with no seam; clamp: the edge pixels go on; none: one copy, the material\'s own value outside it.'
            rowTip(bind(sf, slot, 'wrapU', { label: 'wrap across', options: opts(WRAPS) }, lv), wrapTip)
            rowTip(bind(sf, slot, 'wrapV', { label: 'wrap up', options: opts(WRAPS) }, lv), wrapTip)
            rowTip(bind(sf, slot, 'filter', { label: 'filter', options: opts(FILTERS) }, lv), 'smooth: between pixels, mixed; pixels: each pixel a sharp square (an LED wall, pixel art).')
            if (slot.projection === 'planar')
                rowTip(bind(sf, slot, 'faces', { label: 'faces', options: opts(FACES) }, lv), 'front: only where the surface faces the frame\'s +z; both: front and back (the back mirrored, as a slide seen from behind); all: every face, its edges smeared across the sides.')
            if (slot.projection === 'triplanar')
                rowTip(bind(sf, slot, 'sharpness', { label: 'blend sharpness', min: 1, max: 64, step: 0.1 }, lv), 'How quickly the three projections hand over where the surface turns: higher is a sharper seam.')
            rowTip(bind(sf, slot, 'colour', { label: 'colour (sRGB)' }, lv), 'On: the image is colour, decoded from sRGB to light. Off: data -- a roughness map or a mask, read as its numbers.')
            sf.addButton({ title: 'Take it away' }).on('click', () => {
                try { M.removeImageSlot(BUILDER.doc, mat.id, slot.name) } catch (err) { console.warn('[builder]', err.message); return }
                structural()
            })
        }
    }

    /* A MATERIAL'S RELIEF (materials.js RELIEFS): a height on every object wearing it -- in the shape, the
       silhouette too -- in real millimetres. The choice is structural (a function and a wrapper in the
       shader); its parameters are live, owned by `<id>#relief`, so the + and each row's pencil and cross
       are the model's own parameter operations; its code is checked as the material's is, its errors
       reported at its own lines. Choosing a preset over code of one's own replaces it: an undo step. */
    function reliefFolder(folder, doc, mat) {
        const rf = folder.addFolder({ title: 'relief' })
        const preset = M.reliefPresetOf(mat.relief)
        const OWN = '#own', PIC = '#picture:'
        /* A RELIEF FROM A PICTURE (0.84.0; materials.js pictureRelief): one choice for each of the material's pictures */
        const reads = M.pictureReliefOf(mat.relief)
        const options = { none: '', ...Object.fromEntries(Object.entries(M.RELIEFS).map(([k, r]) => [r.label, k])),
            ...Object.fromEntries((mat.images ?? []).map(x => [`${M.PICTURE_RELIEF_LABEL}: ${x.name}`, PIC + x.name])) }
        if (mat.relief && !preset && !reads) options['code of its own'] = OWN
        const R = { relief: mat.relief ? (preset ?? (reads ? PIC + reads : OWN)) : '' }
        const b = rf.addBinding(R, 'relief', { label: 'relief', options })
        const l = b.element.querySelector('.tp-lblv_l')
        if (l) l.title = 'A height on the surface of every object wearing this material, in real millimetres -- in the shape itself,'
            + ' the silhouette too. Its noise is paid at every march step near those objects.'
        b.on('change', async ev => {
            if (ev.value === OWN) return
            const pic = String(ev.value).startsWith(PIC) ? ev.value.slice(PIC.length) : null
            if (pic) {
                /* ITS HEIGHTS' BOUND, worked out from its pixels before the relief is made (images.js withHeights): a
                   picture read before pictures had one is decoded once now */
                const slot = mat.images.find(x => x.name === pic), entry = doc.images?.[slot?.image]
                if (entry && !entry.heights) { try { await withHeights(entry) } catch (e) { console.warn('[panel] the image\'s heights could not be read:', e?.message ?? e) } }
            }
            try { M.setRelief(doc, mat.id, pic ? 'picture' : ev.value || null, pic ? { picture: pic } : {}) } catch (e) { console.error('[panel] relief:', e); return }
            edited(null)
            onStructure()
            setTimeout(() => { if (shownId === mat.id) show(mat.id) })
        })
        if (!mat.relief) return
        if (reads) {
            /* WHAT A PICTURE'S RELIEF IS NOT, said where it is chosen: planar whatever the picture's projection, on every
               face, and flat while its picture has no heights' bound (an entry from before, or one not in the scene) */
            const slot = (mat.images ?? []).find(x => x.name === reads), entry = doc.images?.[slot?.image]
            const notes = []
            if (!entry) notes.push(`its image is not in this scene: the relief is flat`)
            else if (!entry.heights) notes.push('its image\'s heights are not worked out yet: choose the relief again')
            if (slot && slot.projection !== 'planar') notes.push(`read planar, along the object's z (the image texture's colour is ${slot.projection})`)
            notes.push(`on every face: the sides of a box show its edge${slot?.wrapU === 'none' && slot?.wrapV === 'none' ? '' : ' (wrap none and a black border keep them flat)'}`)
            if (entry?.bits === 16) notes.push('16 bits a pixel: 65 536 heights')
            else if (entry) notes.push('8 bits a pixel: a step of amplitude / 255 (a 16-bit grey PNG has 256 times finer)')
            rf.addBinding({ notes: notes.join('\n') }, 'notes', { readonly: true, label: '', multiline: true, rows: notes.length })
        }
        const owner = { id: M.reliefOwner(mat.id), unit: 'mm', get params() { return mat.relief.params },
            get constants() { return mat.relief.constants }, get ranges() { return mat.relief.ranges }, get lengths() { return mat.relief.lengths } }
        paramsFolder(rf, owner, Object.keys(mat.relief.params || {}), {}, true)
        const holder = { id: M.reliefOwner(mat.id), get code() { return mat.relief.code }, set code(v) { mat.relief.code = v } }
        codeEditor(rf, holder, { kind: 'relief', title: 'relief code', names: 'q (mm, in the frame of the object wearing it) -> h (mm, outward), slope (a bound on its gradient)', owner: mat.id,
            params: () => [...paramRows(owner, Object.keys(mat.relief?.params || {}).filter(k => k !== 'amplitude')),
                ...imageTextureReads('relief', (mat.images ?? []).map(x => x.name))] })
    }

    /* A CODE NODE'S (OR A MATERIAL'S) PARAMETERS are edited where they are shown: a + in the folder's header adds
       one, and a pencil and a cross after each name edit or delete it. Each change alters what
       the shader declares, so it is structural, one undo step, and redraws the panel -- a tick
       later, because these run inside a control's own event and disposing it mid-dispatch
       raises a TpError. */
    const iconCss = { cursor: 'pointer', marginLeft: '5px', opacity: '0.55', fontSize: '12px', userSelect: 'none' }
    const icon = (text, title, onClick) => {
        const i = document.createElement('span')
        i.textContent = text; i.title = title
        Object.assign(i.style, iconCss)
        i.onmouseenter = () => { i.style.opacity = '1' }
        i.onmouseleave = () => { i.style.opacity = '0.55' }
        i.onclick = e => { e.stopPropagation(); e.preventDefault(); onClick(i) }
        return i
    }
    /* the row shown, redrawn -- not `node.id`: a holder (a material's relief, the functions block) has an
       id of its own that is no row */
    const restructured = () => { edited(null); onStructure(); const at = shownId; setTimeout(() => show(at), 0) }
    // which code folders are open, per kind and per whether they hold code: a convenience, per browser
    const FOLD_KEY = 'raytracer.properties.codeOpen'
    const foldState = () => { try { return JSON.parse(localStorage.getItem(FOLD_KEY)) || {} } catch { return {} } }
    const keepFold = (key, open) => { try { localStorage.setItem(FOLD_KEY, JSON.stringify({ ...foldState(), [key]: open })) } catch { } }

    /* The + sits INSIDE the folder's header bar, left of the fold mark. Appended plainly it
       wrapped onto a second line, under the header and behind the first row -- in the page,
       clickable by a script, invisible to a person. */
    function headerPlus(pf, node) {
        const header = pf.element.querySelector('.tp-fldv_b') || pf.element
        header.style.position = 'relative'
        const plus = icon('+', 'Add a parameter', el => editParam(el, node, null))
        Object.assign(plus.style, { position: 'absolute', right: '28px', top: '50%', transform: 'translateY(-50%)',
            margin: '0', fontSize: '15px', fontWeight: 'bold', lineHeight: '1', padding: '0 4px', opacity: '0.8' })
        plus.onmouseleave = () => { plus.style.opacity = '0.8' }
        header.appendChild(plus)
    }

    function rowIcons(b, node, k) {
        const label = b.element.querySelector('.tp-lblv_l')
        if (!label) return
        label.appendChild(icon('\u270E', `Edit ${k}: name, kind, live or compile-time, range`, el => editParam(el, node, k)))
        label.appendChild(icon('\u00D7', `Delete ${k}`, () => {
            /* REFUSED, SAID: a parameter a path names stays (model.js removeParam), and the refusal went nowhere but an
               uncaught error -- the cross did nothing, as far as anyone could see (the user, 2026-10-02) */
            try { M.removeParam(BUILDER.doc, node.id, k) } catch (e) { rowNote(b, e.message); console.warn('[panel]', e.message); return }
            restructured()
        }))
    }
    /* a line under a row, in red, until the panel is next drawn: what an operation on it refused, and why */
    const rowNote = (b, text) => {
        b.element.parentElement?.querySelector?.('.builder-param-said')?.remove()
        const box = document.createElement('div')
        Object.assign(box.style, { font: '12px/1.35 monospace', whiteSpace: 'pre-wrap', padding: '4px 6px', margin: '2px 4px 6px',
            borderRadius: '3px', background: 'rgba(0,0,0,0.25)', color: '#ff8a80' })
        box.className = 'builder-param-said'
        box.textContent = text
        b.element.after(box)
    }

    /** The dialog, for a new parameter (k null) or an existing one. Applied as model
     *  operations in an order that cannot half-fail: every one is checked on a copy first. */
    function editParam(anchor, node, k) {
        const cur = k == null ? { name: '', kind: 'number', mode: '', range: null, length: false }
            : { name: k, kind: M.paramKind(node.params[k]), mode: node.constants?.[k] || '', range: node.ranges?.[k] || null,
                length: M.isLength(node, k) }
        openParamDialog(anchor, cur, {
            title: k == null ? 'New parameter' : `Parameter ${k}`, unit: unitOf(node),
            // a profile or a path is a code object's (model.js setParamKind): not offered to a group, a material or a relief
            kinds: node.kind === 'object' && node.type === 'code' ? undefined : ['number', 'vector', 'colour'],
            onApply: v => {
                if (!v.name) return 'a name is needed'
                // try everything on a copy, so a refusal leaves the document as it was
                const trial = structuredClone(BUILDER.doc)
                const run = doc => {
                    let key = k
                    if (key == null) { M.addParam(doc, node.id, v.name, 0); key = v.name }
                    else if (v.name !== key) { M.renameParam(doc, node.id, key, v.name); key = v.name }
                    M.setParamKind(doc, node.id, key, v.kind)
                    M.setConstant(doc, node.id, key, v.kind === 'number' ? (v.mode || null) : null)
                    M.setRange(doc, node.id, key, v.kind === 'number' ? v.range : null)
                    M.setLength(doc, node.id, key, !!v.length)
                }
                try { run(trial) } catch (e) { return e.message || String(e) }
                run(BUILDER.doc)
                restructured()
            },
        })
    }

    /* THE TRANSFORM: live. It is one mat4 uniform per node (codegen xf_<id>), so moving,
       turning or scaling anything is a uniform write, never a compile -- the same as a
       parameter. Rotation is in degrees, applied about x, then y, then z. */
    function transform(folder, node) {
        const t = node.transform
        if (!t) return
        const tf = folder     // placement sits in the node's own list, not a folder of its own
        const push = () => live(node.id, 'transform')
        const at = `scene/${node.id}/transform/`
        /* ITS LOCKS, above what they hold: one undo step each and nothing compiled (a lock is not the shader's); the
           tree is redrawn for its lock, and this panel, a tick later as elsewhere, for the rows a lock disables */
        const L = M.lockOf(node)
        for (const [k, label, tip] of LOCK_ROWS) {
            const b = tf.addBinding(L, k, { label })
            const l = b.element.querySelector('.tp-lblv_l')
            if (l) l.title = tip
            b.on('change', ev => {
                M.setLock(BUILDER.doc, node.id, k, ev.value)
                edited(null)
                onLabel()
                const was = shownId; setTimeout(() => { if (shownId === was) show(was) })
            })
        }
        /* ...and its bindings (model.js heldOf, version 18): a value from its component's parameters is held as a lock
           holds it, the binding on the label's tooltip */
        const Hd = M.heldOf(node), bt = which => Object.entries(node.bind || {}).filter(([x]) => x.startsWith(which)).map(([x, e]) => `${x} = ${e}`)
        const boundRow = (b, which) => { const w = bt(which); if (!w.length) return; const l = b?.element?.querySelector('.tp-lblv_l'); if (l) l.title = `from parameters: ${w.join(', ')}` }
        const pb = bind(tf, t, 'pos', { label: `position (${unitName()})`, ...lockedOpts(Hd.position, true) }, push, at + 'position')
        held(pb, L.position, 'lock position'); boundRow(pb, 'pos.')
        const rb = bind(tf, t, 'rot', { label: 'rotation °', ...lockedOpts(Hd.position, true) }, push, at + 'rotation')
        held(rb, L.position, 'lock position'); boundRow(rb, 'rot.')
        /* A SCALE OUTSIDE 0.01 TO 10 IS A REAL ONE: a library item or a paste from another unit, and a unit changed by
           scaling the objects (unitchange.js), put 1000 on a metre part in a mm scene and 0.001 the other way. The slider
           held to 0.01 to 10 by 0.01 showed 10, and the first touch wrote it -- or 0.001 rounded to 0. So its reach
           widens to hold the value (fitRange, as a parameter's), and its step is a hundredth of the value's decade. */
        const sStep = Math.min(0.01, 10 ** Math.floor(Math.log10(t.scale > 0 ? t.scale : 1)) / 100)
        const sb = tf.addBinding(t, 'scale', { label: 'scale', ...fitRange({ min: 0.01, max: 10 }, t.scale), step: sStep, ...lockedOpts(Hd.params) })
        sb.on('change', () => {
            // a zero or negative scale divides the point by nothing or mirrors the field
            if (!(t.scale > 0)) t.scale = 0.01
            push()
            said(at + 'scale')
        })
        flagRow(sb, at + 'scale')
        held(sb, L.params, 'lock parameters'); boundRow(sb, 'scale')
    }
    const LOCK_ROWS = [
        ['position', 'lock position', 'Its position and rotation stay as they are: no arrows, squares, centre or arcs in the picture, '
            + 'and their rows here cannot be changed. The timeline and an undo still move it'],
        ['params', 'lock parameters', 'Its parameters\' values and its scale stay as they are: no stretch cubes, scale circle or Points '
            + 'mode in the picture, and their rows here cannot be changed. Its code, and what its parameters are, can still be '
            + 'edited; the timeline and an undo still change them'],
    ]
    /** What a row a lock holds is given: disabled, and a vector without the + whose sliders would still move it. */
    const lockedOpts = (on, vector = false) => on ? { disabled: true, ...(vector ? { sliders: false } : {}) } : {}
    /** A row a lock holds says so on its label. */
    const held = (b, on, which) => {
        if (!on) return
        const l = b?.element?.querySelector('.tp-lblv_l')
        if (l) l.title = `locked: untick "${which}" to change it`
    }

    /* A GROUP'S BLEND: the smoothness of every join among its children that has none of its own (model
       version 14 -- the op that sat beside it is each child's join now, in the child's panel). A uniform
       and live, EXCEPT where it decides whether the group combines at all: a group whose children all
       join by union with no blend folds them into the scene one by one, and one with a blend combines
       them into a single shape first (codegen isCsg), which is different code. */
    function groupBlend(folder, g) {
        /* The rule (live, or a compile) is makeAfter's blend. The control writes through a holder, so the
           rule sees the value before the change -- bound to g.blend, the control had already written it,
           and the rule had to be kept here as well, a copy. */
        const H = { get blend() { return g.blend }, set blend(v) { A.blend(g, v); said(`scene/${g.id}/blend`) } }
        const b = folder.addBinding(H, 'blend', { label: 'blend', min: 0, max: 2, step: 0.001 })
        const l = b.element.querySelector('.tp-lblv_l')
        if (l) l.title = 'how smoothly its children join, where one has no blend of its own'
        flagRow(b, `scene/${g.id}/blend`)
    }

    /* WHAT AN OBJECT IS MADE OF. Under a group that gives its objects a material (model.js version 23), the group's,
       unless it keeps its own: "own material" says which, as "own blend" does for a join -- unchecked, the group's is
       shown and the object's own stays underneath, given back when it is checked or the group's is taken away. Each
       row structural: another material is another number in the shader, or another record. */
    function objectMaterial(folder, doc, node) {
        // a section box wears its own whatever a group above gives (model.js notShape): no "own material" row
        const from = M.notShape(node.type) ? null : M.materialGroupAbove(doc, node.id)
        if (from) {
            const O = { own: node.ownMaterial === true }
            const ob = folder.addBinding(O, 'own', { label: 'own material' })
            const l = ob.element.querySelector('.tp-lblv_l')
            if (l) l.title = `Unchecked: it wears the material its group '${from.label}' gives everything in it. Checked: its own.`
            ob.on('change', ev => {
                M.setOwnMaterial(doc, node.id, ev.value)
                edited(null); onLabel(); onStructure()
                setTimeout(() => { if (shownId === node.id) show(node.id) })
            })
            if (node.ownMaterial !== true) {
                const label = M.material(doc, from.material)?.label ?? from.material
                folder.addBinding({ material: `${label} · from ${from.label}` }, 'material', { readonly: true, label: 'material' })
                return
            }
        }
        // not a material: the shader's built-in grey for an object wearing none (model.ensureMaterial says why it was renamed)
        const opts = { '(none: the built-in grey)': '' }
        for (const m of doc.materials) opts[`${m.label} (${m.id})`] = m.id
        const Mt = { material: node.material ?? '' }
        folder.addBinding(Mt, 'material', { label: 'material', options: opts }).on('change', ev => {
            M.setMaterial(doc, node.id, ev.value || null)
            edited(null)
            onLabel(); onStructure()
        })
    }
    /* A GROUP'S MATERIAL (model.js version 23; the user, 2026-10-21: "a material setting for groups that override the
       materials of the children"): one every object in it wears over its own, the nearest such group winning; what
       keeps its own ("own material" on it) keeps it. None, and each wears its own -- what every group did before. */
    function groupMaterial(folder, doc, node) {
        const opts = { '(each its own)': '' }
        for (const m of doc.materials) opts[`${m.label} (${m.id})`] = m.id
        const b = folder.addBinding({ material: node.material ?? '' }, 'material', { label: 'material', options: opts })
        const l = b.element.querySelector('.tp-lblv_l')
        if (l) l.title = 'A material every object in this group wears instead of its own -- except one with "own material"'
            + ' checked, and what is in a group inside with a material of its own. Each object keeps its own underneath.'
        b.on('change', ev => {
            M.setMaterial(doc, node.id, ev.value || null)
            edited(null)
            onLabel(); onStructure()
        })
    }

    /* A GROUP'S RECIPE (recipe.js): how its children combine, as text -- `union a, b, c` / `subtract d` -- in the
       letters the tree shows. It edits a DRAFT the panel holds, never the document: checked on a pause, its
       errors listed at their lines under it; Apply (or Ctrl+Enter) replays it through the model's own operations
       as ONE undo step, then the panel is drawn afresh from the document -- so what the recipe says and what the
       document holds can never be two things. The look and the keys are the code editor's; folded or open is
       remembered for boolean groups and for plain ones apart, and is open for a boolean one never set. */
    /* COMPONENT PARAMETERS (model.js version 18; builder/bind.js): this node's values as expressions of the parameters
       of the groups above it -- a holder's height from its lens's diameter, an array's copies from its own count. As
       text, one `target = expression` a line, checked as typed (by line and column) and applied with Apply or
       Ctrl+Enter: the recipe editor's pattern, below. Applying writes the values and pushes them live
       (BUILDER.pushBound); one only a compile can make (an array's count in codegen) asks for it. One undo step. Shown
       where there is something to bind to -- a group above with parameters, a group's own for its placement and copies
       -- or bindings already there. */
    function bindFolder(folder, doc, node) {
        const scope = M.bindNames(doc, node.id)
        if (!scope.length && !node.bind) return
        const n = Object.keys(node.bind || {}).length
        const draft = { text: M.bindingsOf(doc, node.id) }
        const bf = folder.addFolder({ title: n ? `from parameters · ${n}` : 'from parameters', expanded: n > 0 })
        const head = bf.element.querySelector('.tp-fldv_b')
        if (head) head.title = node.type === 'light'
            ? 'its values as expressions of the parameters of the groups above it, one a line -- light.flux = flux,  light.colour = tint (a colour parameter whole, or light.colour.r = tint.r),  light.cct = kelvin,  width = w,  pos.z = height'
            : 'its values as expressions of the parameters of the groups above it, one a line -- radius = diameter / 2,  pos.z = height + gap,  size.x = w,  size = corner (a vector whole),  copies.count = n'
        const names = scope.map(s => `${s.names.join(', ')}  (${s.own ? 'its own: for its placement and copies' : s.label})`).join('\n') || 'no group above has parameters'
        bf.addBinding({ names }, 'names', { readonly: true, label: 'names', multiline: true, rows: Math.max(1, Math.min(4, scope.length)) })
        const b = bf.addBinding(draft, 'text', { label: 'bindings', multiline: true, lineNumbers: true,
            rows: Math.max(3, Math.min(12, draft.text.split('\n').length + 1)) })
        const l = b.element.querySelector('.tp-lblv_l')
        if (l) l.title = `what it can bind: ${M.bindTargets(doc, node.id).join(', ')}`
        const box = document.createElement('div')
        Object.assign(box.style, { font: '12px/1.35 monospace', whiteSpace: 'pre-wrap', padding: '4px 6px',
            margin: '2px 4px 6px', borderRadius: '3px', background: 'rgba(0,0,0,0.25)' })
        box.className = 'builder-bind-said'          // what the check said, for test/panel.check.mjs to read
        b.element.after(box)
        const say = (text, color) => { box.textContent = text; box.style.color = color }
        const check = () => {
            const r = M.readBindings(doc, node.id, draft.text)
            if (r.errors.length) say(r.errors.map(e => `line ${e.line}:${e.col}  ${e.message}`).join('\n'), '#ff8a80')
            else say(draft.text.trim() === M.bindingsOf(doc, node.id).trim() ? (n ? 'as it is' : 'nothing bound') : 'reads clean: Apply to make it so', '#81c784')
            return r
        }
        const apply = () => {
            if (check().errors.length) return
            let r
            try { r = M.setBindings(doc, node.id, draft.text) } catch (e) { say(e.message, '#ff8a80'); return }
            edited(null)
            BUILDER.pushBound?.(r.changed)
            const mine = r.problems.filter(m => m.startsWith(`'${node.id}' `))
            if (mine.length) say(mine.join('\n'), '#ffb74d')
            const at = shownId
            setTimeout(() => { if (shownId === at) show(at) })
        }
        bf.addButton({ title: 'Apply  (Ctrl+Enter)' }).on('click', apply)
        let timer = 0
        setTimeout(() => {
            const ta = b.element.querySelector('textarea')
            if (!ta) return say('(editor not found -- PropertyTable changed?)', '#ff8a80')
            ta.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(check, 300) })
            ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); clearTimeout(timer); apply() } })
        }, 0)
        check()
    }

    function recipeEditor(folder, doc, g) {
        const draft = { text: recipeOf(g) }
        const key = `recipe:${isCsg(g) ? 'csg' : 'plain'}`
        const rf = folder.addFolder({ title: 'recipe', expanded: foldState()[key] ?? isCsg(g) })
        const head = rf.element.querySelector('.tp-fldv_b')
        if (head) head.title = 'how its children combine, top to bottom: union a, b, c / subtract d  blend 0.02 -- the letters are the tree\'s; "a label" and @id work too'
        rf.on('fold', ev => keepFold(key, ev.expanded))
        const verdict = text => { try { rf.title = text ? `recipe · ${text}` : 'recipe' } catch { } }
        const b = rf.addBinding(draft, 'text', { label: 'recipe', multiline: true, lineNumbers: true,
            rows: Math.max(3, Math.min(12, draft.text.split('\n').length + 1)) })
        const box = document.createElement('div')
        Object.assign(box.style, { font: '12px/1.35 monospace', whiteSpace: 'pre-wrap', padding: '4px 6px',
            margin: '2px 4px 6px', borderRadius: '3px', background: 'rgba(0,0,0,0.25)' })
        box.className = 'builder-recipe-said'          // what the check said, for test/panel.check.mjs to read
        b.element.after(box)
        const say = (text, color) => { box.textContent = text; box.style.color = color }
        const check = () => {
            const r = parseRecipe(draft.text, g)
            verdict(r.errors.length ? `${r.errors.length} error${r.errors.length === 1 ? '' : 's'}` : '')
            if (r.errors.length) say(r.errors.map(e => `line ${e.line}:${e.col}  ${e.message}`).join('\n'), '#ff8a80')
            else say(draft.text === recipeOf(g) ? 'as the group is' : 'reads clean: Apply to make it so', '#81c784')
            return r
        }
        const apply = () => {
            const r = check()
            if (!r.plan) return
            try { applyRecipe(doc, g.id, r.plan) } catch (e) { say(e.message, '#ff8a80'); return }
            edited(null); onLabel(); onStructure()
            setTimeout(() => { if (shownId === g.id) show(g.id) })
        }
        rf.addButton({ title: 'Apply recipe  (Ctrl+Enter)' }).on('click', apply)
        let timer = 0
        // the textarea is Tweakpane's, rewired by PropertyTable on a zero timeout: attach after that (codeEditor)
        setTimeout(() => {
            const ta = b.element.querySelector('textarea')
            if (!ta) return say('(editor not found -- PropertyTable changed?)', '#ff8a80')
            ta.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(check, 300) })
            ta.addEventListener('keydown', e => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); clearTimeout(timer); apply() }
                if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey) {
                    e.preventDefault()
                    ta.setRangeText('    ', ta.selectionStart, ta.selectionEnd, 'end')
                    ta.dispatchEvent(new Event('input'))
                }
            })
        }, 0)
        check()
    }

    /* HOW A NODE JOINS THE OTHERS IN ITS GROUP (model version 14): union, subtract or intersect what is
       above it, top to bottom -- the first shape is the base and its join waits unused until it is not
       first. Structural: another join is other shader text. Its own blend is a checkbox (structural: the
       combine then reads another uniform) and a slider, live by makeAfter's joinBlend. Nothing at the top
       level, which is always a plain union, nor for a light or an export box, which are not shapes of it. */
    function joinControls(folder, doc, node, parent) {
        if (!parent || parent === doc.root || node.type === 'light' || node.type === 'export' || node.type === 'haze' || node.type === 'section') return
        const base = shapesOf(parent)[0] === node
        const again = () => setTimeout(() => { if (shownId === node.id) show(node.id) })
        const J = { join: node.join ?? 'union' }
        const jb = folder.addBinding(J, 'join', { label: base ? 'join (base)' : 'join',
            options: { 'union  ∪': 'union', 'subtract  −': 'subtract', 'intersect  ∩': 'intersect' } })
        const jl = jb.element.querySelector('.tp-lblv_l')
        if (jl) jl.title = base ? 'the first shape of its group is what the others join: this applies only once it is not first'
                                : 'how it meets what is above it in its group'
        jb.on('change', ev => {
            try { M.setJoin(doc, node.id, ev.value) } catch (e) { console.warn('[builder]', e.message); return }
            edited(null); onLabel(); onStructure()
        })
        /* ITS SHAPE (model version 28): what its blend makes of the edge -- the smooth blend, a circular fillet, a flat
           chamfer -- of its own blend or its group's. Structural: another function is called (codegen joinFn) */
        const S = { shape: node.joinShape ?? 'smooth' }
        const sb = folder.addBinding(S, 'shape', { label: 'edge', options: { 'smooth blend': 'smooth', 'round (fillet)': 'round', 'chamfer': 'chamfer' } })
        const sl = sb.element.querySelector('.tp-lblv_l')
        if (sl) sl.title = 'what the blend radius makes of the edge where it meets what is above it: smooth, a circular fillet, or a flat cut between the same two lines'
        sb.on('change', ev => {
            try { M.setJoinShape(doc, node.id, ev.value) } catch (e) { console.warn('[builder]', e.message); return }
            edited(null); onLabel(); onStructure()
        })
        const O = { own: node.joinBlend != null }
        folder.addBinding(O, 'own', { label: 'own blend' }).on('change', ev => {
            try { M.setJoinBlend(doc, node.id, ev.value ? parent.blend : null) } catch (e) { console.warn('[builder]', e.message); return }
            edited(null); onLabel(); onStructure(); again()
        })
        if (node.joinBlend == null) return
        const H = { get v() { return node.joinBlend }, set v(x) { A.joinBlend(parent, node, x); said(`scene/${node.id}/join/blend`) } }
        flagRow(folder.addBinding(H, 'v', { label: 'join blend', min: 0, max: 2, step: 0.001 }), `scene/${node.id}/join/blend`)
    }

    /* THE CODE EDITOR. PropertyTable's own multiline binding -- line numbers and the GLSL
       highlighter, which is close enough for WGSL's comments, numbers and operators -- bound
       straight to node.code, so its input handler writes the document itself.

       What it does not do is announce an edit: it is a readonly monitor underneath with the
       ticker disposed, so no 'change' ever fires. The editor therefore listens to the same
       textarea's input events for its own purposes.

       CHECK ON A PAUSE, APPLY ON REQUEST. Typing pauses run the probe compile, which does not
       touch the render, and the errors that belong to this node are listed under the editor
       at the line numbers in its gutter -- that mapping is the whole reason emit.js exists.
       Only Ctrl+Enter or the button applies, because setScene is seconds and a half-typed
       line should not cost them. */
    /* `owner` is the row the editor is shown on. It is not always the holder's id: the functions block's
       errors are reported against 'functions' while the scene's row shows it, and comparing the shown row
       with the holder's id stopped every check of the functions block at "checking..." -- its errors were
       never listed. */
    /* A FOLDER OF ITS OWN, WHICH FOLDS (the user, 2026-09-30): a new material's code block is fifteen lines of
       help, and a panel of three editors is mostly code. Folded or open is remembered per kind of code AND
       per whether it has any beyond comments -- one fold of an object's code must not hide every object's
       from then on -- and, never set, it is open when there is code and folded when there are only
       comments. The folder's title carries the check's verdict, so a folded one still says it is broken;
       the names in scope are the header's tooltip (a title is one line and would be cut). */
    /* `same`: the other nodes whose errors are this code's -- a block's other users (model.js version 16): the scene as
       data compiles a block once, its errors reported against the first node that uses it */
    const CODE_HELP_AT = { material: 'materials', relief: 'noise', warp: 'noise' }
    /* A BLOCK'S OWN PARAMETERS as the Insert pane lists them: each by the name its code reads, its type, and its unit --
       a material's and a relief's lengths are real mm, a node's in the scene's unit (unitOf) */
    const paramRows = (owner, keys) => keys.map(k => {
        const v = owner.params?.[k]
        if (isProfile(v)) return { name: k, type: 'an outline', text: 'pass its name: extrude(' + k + ', p, height), revolve(' + k + ', p), profile(' + k + ', q)' }
        if (isPath(v)) return { name: k, type: 'a path', text: 'pass its name: tube(' + k + ', p, radius, 0.0), sweep(' + k + ', outline, p)' }
        const t = wgslTypeOf(v).replace('vec2<f32>', 'VEC2').replace('vec3<f32>', 'VEC3').replace('vec4<f32>', 'VEC4')
        const colour = v && typeof v === 'object' && 'r' in v
        return { name: k, type: colour ? 'VEC3' : t, text: colour ? 'a colour, linear RGB 0..1' : M.isLength(owner, k) ? `a length, ${unitOf(owner)}` : 'a parameter of this block' }
    })
    function codeEditor(folder, node, { kind = 'object', title = 'code', names = '', owner = node.id, same = () => [], values = () => null, params = () => [] } = {}) {
        const lines = s => String(s || '').split('\n').length
        if (typeof node.code !== 'string') node.code = ''
        const key = `${kind}:${codeOnly(node.code).trim() ? 'code' : 'comments'}`
        const open = foldState()[key] ?? !!codeOnly(node.code).trim()
        const cf = folder.addFolder({ title, expanded: open })
        const head = cf.element.querySelector('.tp-fldv_b'), headText = cf.element.querySelector('.tp-fldv_t')
        if (head && names) head.title = names
        if (headText && names) headText.title = names
        cf.on('fold', ev => keepFold(key, ev.expanded))
        // a stale check may finish after the folder is gone: the title then is nobody's
        const verdict = text => { try { cf.title = text ? `${title} · ${text}` : title } catch { } }
        const b = cf.addBinding(node, 'code', {
            label: title, multiline: true, rows: Math.max(8, Math.min(24, lines(node.code) + 2)),
            highlighting: 'glsl', lineNumbers: true,
        })
        if (names) rowTip(b, `WGSL: ${names}. Ctrl+Enter applies it.`)
        const box = document.createElement('div')
        Object.assign(box.style, {
            font: '12px/1.35 monospace', whiteSpace: 'pre-wrap', padding: '4px 6px',
            margin: '2px 4px 6px', borderRadius: '3px', background: 'rgba(0,0,0,0.25)',
        })
        b.element.after(box)
        const apply = cf.addButton({ title: 'Apply code  (Ctrl+Enter)' })
        apply.on('click', () => onApply())
        /* WHAT IT CAN SET, READ AND CALL (builder/codehelper.js, the user, 2026-11-07): a click puts a line in at the caret
           -- or, in a box never clicked into, at its end, under the comments it starts with. The text goes in as typing
           does: setRangeText and an input event, which PropertyTable's own handler writes to the document and the
           editor's below takes as an edit (an undo step, a check after the pause). Open or folded is remembered per kind. */
        let caretAt = null
        const insert = (text, { line = true } = {}) => {
            const ta = b.element.querySelector('textarea')
            if (!ta) return
            const at = placeInsert(ta.value, caretAt, text, { line })
            ta.setRangeText(at.text, at.start, at.end, 'end')
            const rows = lines(ta.value) + 2
            if (rows > ta.rows && rows <= 24) ta.rows = rows
            ta.dispatchEvent(new Event('input'))
            ta.focus()
            ta.setSelectionRange(at.caret, at.caret)
            caretAt = at.caret
        }
        const insertKey = `insert:${kind}`
        const helper = codeHelper({ kind, values, params, insert, open: foldState()[insertKey] ?? false, onFold: o => keepFold(insertKey, o) })
        apply.element?.after(helper.el)
        /* WHAT THERE IS TO CALL (the user, 2026-10-24, of the reference of the functions code can call: "add that
           button"): Help at that page, at the part a block of this kind reaches for first -- a material's helpers, a
           relief's noise -- and at its top for the rest. `help(page, anchor)` is the host's (app.html opens its Help
           panel there); a host that gives none, as a test page, gets no button rather than one that does nothing. */
        if (help) cf.addButton({ title: 'Functions you can call…' }).on('click', () => help('ref-code', CODE_HELP_AT[kind] ?? null))

        let seq = 0, timer = 0
        const say = (text, color) => { box.textContent = text; box.style.color = color }
        const run = async () => {
            const mine = ++seq
            say('checking…', '#9e9e9e')
            let r
            try { r = await BUILDER.check({ quiet: true }) }
            catch (e) { if (mine === seq) say('check failed: ' + (e.message || e), '#ff8a80'); return }
            if (mine !== seq || shownId !== owner) return         // a newer edit, or moved on
            const ours = new Set([node.id, ...same()])
            const own = r.messages.filter(m => ours.has(m.node))
            const other = r.messages.filter(m => !ours.has(m.node) && m.type === 'error')
            const ownErrors = own.filter(m => m.type === 'error').length
            verdict(ownErrors ? `${ownErrors} error${ownErrors === 1 ? '' : 's'}` : own.length ? 'warnings' : '')
            if (!own.length && !other.length) return say('compiles clean', '#81c784')
            const out = own.map(m => `${m.type} line ${m.line}:${m.col}  ${m.message}`)
            /* Someone else's error still blocks the apply, so say where it is rather than
               letting "compiles clean" and a refused apply contradict each other. */
            if (other.length) out.push(`(and ${other.length} error(s) elsewhere: ` +
                other.slice(0, 2).map(m => m.node ? `${m.node}:${m.line}` : `generated line ${m.generatedLine}`).join(', ') + ')')
            say(out.join('\n'), own.some(m => m.type === 'error') || other.length ? '#ff8a80' : '#ffd54f')
        }

        /* The textarea is Tweakpane's and exists as soon as the binding does; PropertyTable
           rewires it on a zero timeout, so attach after that to see the final element. */
        setTimeout(() => {
            const ta = b.element.querySelector('textarea')
            /* the Insert pane under the check's messages: Tweakpane puts each button before the next element after the
               editor, so the messages end below the buttons -- and the pane went above them, between the Apply button
               and what the check says */
            box.after(helper.el)
            if (!ta) return say('(editor not found -- PropertyTable changed?)', '#ff8a80')
            // where the caret was last, for the Insert pane: its click takes the focus away
            for (const ev of ['keyup', 'mouseup', 'select', 'blur']) ta.addEventListener(ev, () => { caretAt = ta.selectionEnd })
            ta.addEventListener('input', () => {
                edited(`${node.id}.code`)       // a burst of typing is one undo step
                clearTimeout(timer); timer = setTimeout(run, 500)
            })
            ta.addEventListener('keydown', e => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onApply() }
                // a tab key that indents instead of leaving the field
                if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey) {
                    e.preventDefault()
                    ta.setRangeText('    ', ta.selectionStart, ta.selectionEnd, 'end')
                    ta.dispatchEvent(new Event('input'))
                }
            })
        }, 0)
        run()
    }

    const refresh = () => card ? showScene(card.key, card) : show(shownId)

    /* BUILT WHILE OUT OF THE PAGE, BUILT AGAIN ONCE IN IT (the user, 2026-11-11: in a code box "the cursor can stand a
       line lower than the place you are editing ... the first line is fine, further down it gets worse"). A code box is
       a transparent textarea over a layer that draws the same text in colours, and PropertyTable's highlighter gives the
       layer the textarea's line height, font and white-space ONCE, from getComputedStyle, as it makes it. The shell
       takes a panel's element out of the document while another tab covers it (dockview, unless `renderer: 'always'`),
       and a computed style out of the document is all empty strings: something selected while Properties was behind
       Parameters built a layer with none of them, which then inherited a row's 16.9px lines under a textarea's 22px
       (read in headless Chromium, builder/test/properties.check.mjs) -- 5px more for every line down. The copy belongs
       to GUISTUFF (lib/guistuff, a submodule: not ours to change here); until it copies again on its own, what was
       built out of the page is built again when it comes in, where nothing typed can be lost: it was not on screen.
       Every build starts in clear(), which is where it is noted (show has twenty callers in here). */
    if (host && globalThis.ResizeObserver) new ResizeObserver(() => {
        if (!builtOut || !host.isConnected) return
        builtOut = false
        refresh()
    }).observe(host)

    return { show, showScene, shown: () => shownId, card: () => card?.key ?? null, refresh }
}
