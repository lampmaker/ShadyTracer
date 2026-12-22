# Changelog — the raytracer

One entry per version, newest first. The version is `VERSION` in `version.js` beside this file, and
`test/version.test.mjs` holds the two to each other: the top entry is the version the code says it is.

**How a version is raised** (CLAUDE.md, *Versions*): a PR never edits this file or `version.js`. It merges into
`dev` with a change note, `changes/<slug>.md`: a `bump:` line, then its entry. The user's release
(`node release.mjs`) turns the notes on `dev` into one entry here, sets the version, and pushes `dev` to `main`.
- **Semver 0.x.** MINOR (0.**2**.0) for a feature, or for any change to a file format (a scene, project,
  workspace or library file's `version`). PATCH (0.1.**1**) for a fix, a document, or a test. The largest bump
  among a release's notes wins.

The exact code is the git revision. The page reads it live from `.git` and shows it beside the version,
for example "ShadyTracer 0.1.0 · 1819ac6 (main)". So no hash is written here.

**Each entry** says what changed and **what to look at**: what only the user's card or eye can confirm,
as PLAN.md does.

## 0.91.1 — 2026-12-22

**The rays drawn over the picture follow an edit sooner, and say when they are behind.** After an edit they could stay in
the old geometry for seconds, often with the bake already done. Three causes, read in the code:

- Once a bake was shown, the rays compiled their own kernels for the baked build and waited for them. An edit in that time
  put the editing build back, whose ray kernels were ready, and the rays still sat out the other compile. A compile for a
  scene no longer shown is now let go.
- For an edit that does compile, the rays' kernels were asked for only after the renderer's were done. They now compile
  beside them.
- The bake waits for an optics trace to end, and the live rays trace every frame, so with the rays on the bake seldom
  found its quiet moment. It now waits for an analysis, and for the live rays only while their kernels compile.

**Rays of before the last edit are drawn faint**, and the Rays group in the view's analysis drawer says what they wait
for: the scene being built, the ray trace compiling, or an analysis that has the module.

**What to look at:** with the rays shown and the bake on, wait until the status bar says baked and move an object within a
second or two: the rays should follow almost at once. Then add a shape the scene has none of yet: the rays go faint while
it compiles, and come back at full strength in the new geometry.

## 0.91.0 — 2026-12-22

**An optics run started right after an edit no longer fails when the background bake swaps its build in.** The run
compiled its kernels for the editing build, the bake swapped the baked build in meanwhile, and the run bound the baked
build's buffers to kernels made for the other: "BindGroup(0) resource validation failed. Missing: sceneData (binding 5),
scnRecs (binding 6)". An add-in that changes the scene and then runs the optics hit it every time (the caustics
add-in's Measure). The optics module now compiles again until its kernels are for the scene shown, binds that scene's
buffers, and says when it is tracing (`OPTICS.tracing()`); the bake waits for a trace to end before it swaps.

**What to look at:** make an edit that compiles (an object's optics role, say) and press ▶ Run in the Analysis pane at
once, with the background bake on: the run ends with its numbers, and the status bar says the bake after it.

**A section box now cuts the lights too.** A part of a light's face the box takes away (outside an intersecting box, or
inside a subtracting one) gives no light, in the rendered picture and in the optics trace. Light sampling and the
light's photons draw nothing from it, and the cut part no longer glows. On the Optics page that light is counted as cut
at the source and left out of *emitted*. Moving the box (its frame or size) needs no compile. Also fixed: with *limit the
rays* on, a ray meeting one of the box's walls at a glancing angle could pass through it (the wall's normal faced the
side the march stopped on); the walls now stop a ray from either side.

**What to look at:** a lamp half inside a section box. In the picture, the floor under it is lit by the half that is
left only. On the Optics page, the emitted flux is about the share of the light's face that is left, and with *limit
the rays* on and an intersecting box no ray is drawn outside the box. A lamp wholly inside a subtracting box gives no
light.

## 0.90.0 — 2026-12-22

**Projects can be kept as files in a folder on this PC.** In Chrome and Edge the Project panel has a second list under
the browser's, *Projects on this PC*: a folder chosen once (the File System Access API), where each project is one
`.json` file in the workspace format *Export ▸ Project file* writes, so the files can be backed up, put in git or a
synced folder, and imported anywhere. A project file put in the folder by hand is listed too; other files are left
alone. *+ New project here* makes one there, and a project's ⋯ has *Move to this PC* and *Move to this browser*,
for the one being worked on too. Edits are written into the file as they are made; the camera and settings are kept
beside it in the browser and written in with the next edit, Ctrl+S, or another project opened, so an orbit does not
rewrite the file every second. A file changed on the disk by anything else since the page read or wrote it is never
written over: the save is refused and said, and opening it again shows the disk's version. After a browser restart
the folder needs one click (*Allow*) before its projects are listed; the start line says so. Firefox and Safari have
no folder picker and show only the browser's list. A scene can be copied or moved into a project on this PC as into any other (Copy to project ▸ names it "(this PC)"). The autosave now logs a lasting refusal once instead of every
second.

**What to look at:** in the Project panel, *Choose a folder…*, pick an empty folder, then on the open project ⋯ ›
Move to this PC: a `.json` file with its name appears in the folder and the panel's line says *saved to
folder/file*. Edit something and look at the file's time. Restart the browser: the folder's projects wait for
*Allow*. Open the file in an editor, change a title, then edit in the page: the status bar refuses to write over it.

**A scene can be copied or moved to another project from the Project panel.** A scene card's ⋯ has *Copy to project ▸*
and *Move to project ▸*, listing the other projects kept in this browser; a card dropped on a project in the panel's
side column is copied into it, and with Shift held moved. The other project is written in the browser's store and not
opened: the scene goes at the end of its list, a title it already has numbered, with its camera and the pictures its
materials use. A move then deletes the scene here as Delete does, so Ctrl+Z brings it back here and the copy there
stays. A project another tab has open is greyed in the list and refused as a drop, because that tab holds it in memory
and would save over the added scene; the last scene of a project cannot be moved out of it.

**What to look at:** with two projects, a card's ⋯ › Copy to project ▸ › the other one, then open that project: the
scene is at the end. Drag a card onto a project row: the row lights green; drop with Shift held and the card leaves
this project. Ctrl+Z puts it back.

**The section box has two settings: subtract or intersect, and whether its walls stop the optics trace's rays.**
*Intersect* keeps only what is inside the box, cut where its walls pass through a solid, and takes away the rest;
*subtract* is what the box did before. With *limit the rays* on, the box's walls are a ray limiter for the Optics
page: every ray that reaches one, from either side, ends there, as at a limiter object. A scene file is version 33 (a
box's `section` settings); a file of 32 reads unchanged, its box subtracting and stopping nothing.

**What to look at:** a section box's Properties, *mode* set to *intersect*: only what is inside the box left, the cut
faces in the box's material. Then *limit the rays* on, with the scene's analysis on, on the Optics page: the rays
drawn ending on the box's walls, and no light escaping past them.

## 0.89.0 — 2026-12-21

**An add-in can keep its own data in the scene** (`st.scene`, docs/ADDINS.md). `st.scene.set(value)` keeps plain JSON
under `addins.<id>` in the scene shown, `st.scene.get()` reads it back, and `st.scene.onShown(fn)` says when another
scene is shown. The data is saved with the scene and goes wherever it goes: a project, an exported scene, a copy. An
optimiser's properties and targets, which name this scene's nodes, now travel with the scene instead of staying in
one browser. It is not an undo step, as a scene's script is not. The scene format's version is unchanged: a page that
predates this carries the data along unread.

**What to look at:** nothing changes on the page without an add-in that uses it. With one, save a project, reload,
and its data should be there; export the scene and load the file in another browser, and it should be there too.

**A ray limiter stops every ray that reaches it.** Two ways it let rays through, both found by tracing a rectangle
limiter over the TIR collimator on the real optics trace (`builder/test/limiter.gpu.mjs`):

- **Over a face a CSG group cut away.** Every shape of a CSG group used to name itself as "what was hit" wherever its own
  surface was nearest, even where the group had cut that surface away. A limiter lying in such a plane (the collimator's
  rim cylinder has its top at z = 60) lost about a third of its hits to the hidden face: that face is no limiter, so the
  ray was reflected off the limiter's material instead of stopped. Now each shape of a CSG group is asked apart, and the
  group keeps the one that makes its surface there, by the same rule as its material (codegen and the scene as data).
  The same answer serves clicking an object in the view and the measured bounding boxes, which now see only real
  surfaces too. The pick copies' text changed for every scene with a CSG group (the golden shaders refrozen for them;
  no render text moved).
- **Past the scene's radius.** A ray outside the scene's radius and heading out counts as escaped and meets nothing
  again, so a limiter or detector beyond the radius did nothing at all. The optics trace now marches out to at least
  the farthest limiter or detector (an estimate from their sizes, with 5 % to spare); the picture keeps the radius it has.

**What to look at:** a scene with a ray limiter, the rays overlay on: no ray should go on past the limiter, nor bounce back
off it -- whether the limiter lies in the plane of a cut-away face or beyond the scene's radius. Clicking a part of a CSG
group in the view should still select the part whose face it is.

**An analysis can be run on a fixed seed.** `optics.run(setup, { seed: 7 })` in a script (and an add-in's
`st.script`) draws every batch's rays from that whole number, so two runs of an unchanged scene read the same numbers,
and two settings compared on one seed differ by the settings, not by the draw. That is what an optimiser needs: until
now every batch drew a fresh seed from `Math.random` (`lib/pathtracer/optics/index.js`), so a merit read twice was two
numbers. The batches of a seeded run still differ from one another, so their spread is still the error bar. ▶ Run and
Live never use one: Live's rounds on one seed would be one round counted again. The seed is for that run alone; no
setting keeps it.

**What to look at:** in the Script panel, run `const a = await optics.run(null, { seed: 1 }); const b = await
optics.run(null, { seed: 1 }); log(a.totals.detected, b.totals.detected)` on a scene with a detector. The two numbers
should be identical, and a third run without a seed should differ from them by about the error bar. If they are not
identical on your card, the trace is not deterministic there, and that is worth knowing before an optimiser leans on it.

**A section box cuts the scene open.** **+** › *Section box* adds a box (model version 32): everything solid inside it is
taken away, and where its walls pass through a solid they are that solid's cut face, in the box's own material -- a matte
red *cross-section* material, made the first time, or any other. It cuts each object where it is, after every object has
folded into the scene's answer (codegen.js THE CROSS-SECTION, `max(d, -box)`), so an object inside another (the LED die in
its dome) keeps its own cut face instead of vanishing into a union, as a group of everything less a box would make it.
Every build has it -- codegen, as data, baked, the pick, the optics trace -- and its place and size are uniforms, so moving
or stretching it is live. Hidden, the scene is the text it was without one. Lights are cut in the picture but still shine
from their whole face. A file of version 31 reads unchanged; a builder of 31 refuses a file of 32.

**What to look at:** open a scene with something inside something else (the TIR collimator, or the optics test's lamp),
**+** › *Section box*. Is the +x half gone, with red faces where the solids were cut, the die inside the dome cut too
and not swallowed? Drag the box and stretch it with the gizmo's cubes: does the cut follow at once, without a compile?
Change its material in its Properties, and hide it with the eye: is the scene whole again? Glass cut open: the cut face
is opaque, so light that went through the glass's removed half now meets red -- say whether that reads right to you.

## 0.88.0 — 2026-11-25

**Add-ins: modules from outside this repository, loaded into the page as it starts** (`lib/addins/`,
`docs/ADDINS.md`). An add-in is an ES module with a declaration (`addin = { id, name, api: 1 }`) and two functions:
`register(st)`, called before the View entries are made and the layout restored, so its panels and commands keep their
place in a saved layout; and `start(st)`, once the page is up. `st` is the contract:

- the shell (panels, commands, the status bar, the palette), each under the add-in's id;
- the parameter registry, with the add-in's own settings under `addin/<id>/`;
- the scene script's API (settings by path, `settled()`, renders, the optics analysis);
- the builder (an edit is one step of undo and a compile);
- the renderer and the optics page, and a namespaced storage.

`st.unstable` hands over the page's own objects, with no promise across versions.

The page finds add-ins in `addins.json` beside `app.html` (empty here, written by a private deploy), in the address
(`?addins=`, `?addin=`), and in your own list under **Help › Add-ins…**. From the address, only the page's own origin
and `localhost` load without asking; anything else is asked about first and then remembered. A safe start loads none.
An add-in that fails, by a 404, a throw, a hang or the wrong API version, is said in the panel and stops nothing else.

`docs/addins/template/` is the start of a private repository: the public one as a submodule, an example add-in (one
setting swept against a detector's uniformity, the loop an inverse design is made of), and a workflow that publishes
both behind a login on Cloudflare Pages (not GitHub Pages, whose sites are public).

**What to look at:**
- With no add-in, the page starts as before.
- **Help › Add-ins…** says "None".
- Serving the template's copy locally with `?addins=/addins.json`:
  - **Analysis › Example: sweep a setting** opens its panel;
  - a live scene setting swept against a scene with a detector prints each step's U0, and leaves the setting at the
    best;
  - the panel says *started*.
- `?safe` loads none.

**The faceted reflector's `minWidth` is what it says: the narrowest a facet may be round its ring.** Until now it was
held at one ring's width, so a `minWidth` wider than a ring (`aperture / rings`) did nothing -- with many thin rings
the count barely halved, however large `minWidth` was set. It was held there because past it the facets are no longer
convex: at a halving, the middle triangle (from the coarse chord out to the next ring) can rise less steeply than
the ring inside it, a ridge on that ring, and the exact distance (the largest of the facets' plane distances) only
holds for a convex bowl. Now `minWidth` is not held. Where every ring's crease is a valley the shape is the same
exact distance as before; where one is a ridge (`facetConvex` in `core/shapes.js` tells, from the slopes, and
`shapes.test.mjs` checks it against the mesh's own convexity over 768 layouts), the shape is the heightfield of the
point's own band's facets, a bound both sides: `|z - h| / sqrt(1 + L^2)` (L the steepest facet), raised by the convex
hull's distance in the air and the bands' under the mirror, so about exact near most facets. With a wall, the wall's
back there is the mirror moved down by `wall` along the smooth paraboloid's normal at that radius -- about `wall`
thick, exactly where a facet is as steep as the paraboloid; moving each facet back along its own normal opened a step
where a ridge and a valley meet. A ring still halves at most once, and never below 3 or from an odd count.

A tie in the halving's test is gone with it: the shape read a ring's radius as `ro - dr` and its mesh
(`facetRings`) as `dr * i`, which split `2 r sin(pi / m) = minWidth` one way in each.

**What to look at:** a faceted reflector with, say, `aperture` 0.5, `rings` 12, `facets` 48 and `minWidth` 0.1 (a
ring is 0.042 wide): the count should now halve from 48 at the rim down to 3 near the centre, each facet round its
ring at least 0.1 wide wherever halving can make it so (48, 24, 12, 6, 3 inward). Before, the same settings stopped at
6 round the centre, with facets down to about a ring's width. Look at the creases where the count halves: the facets
meet edge to edge with no gap or step, solid (`solid` 1, glass) and as a mirror with its wall. A reflector whose `minWidth` is under a ring's width (the preset's 0.04 against 0.083)
renders as before. Where a ridge appears, rendering that reflector may be somewhat slower (the march takes shorter
steps near its steep facets); the preset is unaffected.

**Both parabolic reflectors have a `focusOffset`: the focus moved off the axis to a ring of that radius.** At 0 (where
a new one starts) the reflector is the paraboloid it was. Otherwise each half of the mirror, seen in a cut through the
axis, is the parabola whose focus sits `focusOffset` out from the axis in z = 0 -- the mirror `z = (r - focusOffset)^2
/ 4f - f`, turned about the axis -- so the foci make a ring, and a source as wide as that ring sends its edge out
parallel instead of its centre: room to tune the beam of an LED that is not a point. Positive puts each half's focus
on its own side (the mirror rises from the ring both ways: a bump on the axis); negative puts it across the axis
(each half focuses through the axis: a point there, like a cone's). The offset is a length, converted with the scene's
unit, and held at most the aperture.

The faceted reflector takes it too: its corners on that mirror, the apex included. A negative offset keeps the facets
convex wherever they were (the exact distance, as before); a positive one makes the bands inside the ring fall outward
-- a tent, whose sectors meet in ridges -- and the shape is then the facets' heightfield, the bound both sides that a
`minWidth` past a ring's width already gave (`facetConvex` takes the offset and says which). Its troughs (`rings` 0)
are the same heightfield with a positive offset.

The distance is never too large either way, and the code says on which side it is exact (`g2ParabolaOffset` in
`core/shapes.js`): the profile is the parabola and its mirror image across the axis, intersected for a negative offset
(exact in the bowl) and joined for a positive one (exact behind the wall). Both presets' code calls new functions,
`NparabolicOffset` and `NfacetedReflectorOffset`; the old `Ndish`, `Nparaboloid`, `Nparabolic` and
`NfacetedReflector` stay, the new ones at 0 bit for bit, so a scene saved before keeps its reflector as it was -- and
without the new parameter: insert a new reflector to get it. `shapes.test.mjs` holds the new shapes to their profile
and their mesh (and a ray from the ring leaving along +z, smooth and solid); `reflector.gpu.mjs` their WGSL to their
JS twins on Dawn.

**What to look at:** a new reflector from the + menu's Optics shapes (`aperture` 0.5, `focal` 0.125), a mirror
material, a light at its origin. Move `focusOffset` up to about 0.1 and down to about -0.1: the mirror should grow a
low bump on the axis and then a point there, the rim lower and higher, with no hole, seam or black ring at the axis or
at the ring's radius, mirror and `solid` 1 alike. The same on the faceted reflector: the facets should stay closed,
and with a positive offset the inner rings tilt down toward the rim. In the Optics page's far field, with a source
about as wide as the ring, watch the beam angle as the offset moves: nothing here has measured what it does to a beam.

## 0.87.0 — 2026-11-17

**The environment is code, in cd/m²: a physical sun and sky, a studio, stars or an image, and whatever you write.**
What surrounds a scene is one function in its Properties, `fn background(dir: VEC3) -> VEC3`. It returns the luminance
seen in direction `dir` (z up). That is both what a ray leaving the scene sees and all the light the surroundings cast.
The **environment code** box shows what the scene is lit by, word for word as the renderer compiles it, and the first
edit makes it the scene's own. Errors are listed at their own lines. **start from** offers four starts:
- **sun & sky**: physical. Sunlight of 128 klx above the air comes down through it, Rayleigh at Hansen & Travis's depths
  and haze by Angstrom's law, scattered once, worked out in 16 bands of the spectrum and added up as colour through
  CIE 1931, and the ozone's Chappuis band taking orange out (Serdyuchenko et al. 2014, 300 Dobson units). The sky's
  light and the sun's colour follow from that, so the sky is no longer set separately: about 91 klx and 4980 K from
  the sun and 11.5 klx from the sky with the sun 45° up, the zenith about 9800 K, and a low sun dimmer, redder and under
  a darker sky (15° up: 51 klx, 4080 K).
- **studio**.
- **stars**: a fractal night sky after Star Nest by Kali (Pablo Andrioli), wrapping the whole sky. Its depth, zoom,
  shift, luminance and peak are parameters, moved live.
- **image…**: a Radiance `.hdr`, PNG, JPEG or WebP panorama, kept in the scene's file. A `.hdr` reads at 179 cd/m² a
  unit; a photograph's white starts at 5000.

The rows shown are the settings the code reads. **Sun sampled directly** marks the cone that light sampling and the
sun's photons aim at, at the sun's azimuth, elevation and diameter; the code says what is in it.

**Parameters of your own**: + number… and + colour… under the code add a value the code reads by its name (`starZoom`),
moved live without a compile and animatable on the timeline; rename / remove renames it in the code too. Up to 16.

**The environment is drawn from a texture** (*Environment from a texture*, on by default; *Texture width* 1024, 2048 or
4096): the code is run once per change into an equirectangular texture, 2 × 2 samples a texel, and every ray reads that.
The sun's cone is still asked of the code exactly. So a heavy code such as the stars costs once per change rather than at
every ray. Off: the code for every ray, as before.

**White balance in Exposure** (◐): *White balance (K)* and *White tint* say which light looks white, as a camera's
white balance (Bradford, from the Darkroom), or *White from the environment* takes what the environment puts on a
level white surface, the sun's and the sky's light together. 6506 K and tint 0 is no change. The display's alone: the
light the picture holds, the readings and the false-colour views are untouched. A physical sun of 4980 K is warm
against the screen's D65 white, as on a camera set to daylight; *White from the environment* makes it white, and is
on by default in a scene lit by the sun & sky (the examples under it too; a scene's own setting wins). *start from*
sets it: on for the sun & sky, off for the studio, the stars and an image.

Light sampling now also draws from a map of where the environment is bright, baked on the GPU whenever the code or a
setting changes. So stars, a second moon or the sun in a photograph light the scene, instead of being found by chance.
Applying the code compiles only the kernels that hold it.

Files are model version 31. `sunIlluminance` becomes `sunOutside` (× 1.28) and `skyIlluminance` is dropped. A builder of
30 refuses such a file. Scenes made with the old defaults look much the same; a low sun is now dimmer and redder. The
library's thumbnails are drawn again. The Tests panel's photometry rows now compare against what the environment's map
measured; sun-only and sky-only are `envSky` 0 and `envSun` 0.

**What to look at:**
- Open *First steps*. The sun and sky should look as before, a little warmer. Move the sun down to 10°: it should go
  orange and dimmer, and the sky darker.
- *start from* › *stars*, auto exposure on. You should see the star fractal all round, with no seam. The floor and
  objects should now be lit by the stars, faintly and blueish, and settle as samples add up.
- *start from* › *image…* with an HDRI from Poly Haven or similar. The background should be the panorama, the right way
  round (its middle towards +x, not mirrored). Objects should be lit by it, and a sun in the picture should cast
  shadows. Try *Image turn*.
- *start from* › *studio*: as before.
- Type an error into the code: it should be listed under the box at its line, and Apply should refuse it. Undo should
  put the code back and compile it.
- *stars* with *Environment from a texture* on and off: on should be about as fast as the sun & sky once the texture is
  made (a short pause after each change), off as slow as before. The picture should look the same, and the sun's disc
  as sharp either way.
- *stars*: drag *starZoom* and *starLuminance*: the sky should follow without a compile. *+ number…* `twinkle`, use it
  in the code, Apply; rename it; remove it.
- *First steps* opens with ◐ › *White from the environment* on: the sunlit floor should look neutral, not beige. Off,
  at 6506 K and 0, it should look exactly as before. Move the sun to 10°: on, still neutral; off, orange.
- *start from* › *stars*: it should switch off (the stars keep their blue); back to *sun & sky*: on again.
- Tests › photometry, illuminance, cosine-law and render-modes: every ratio should read 1.

## 0.86.0 — 2026-11-16

**The photon map's radii go below a pixel.** *Photon map: radius (pixels)* now goes down to 0.05 (was 0.5), and
*radius inside glass* down to 0.1 (was 1), in Render settings' developer rows. A gather that small finds one photon or
none, so light through glass shows as separate dots at first and fills in as samples come in -- a look, not a speed-up.

**What to look at:** a glass object over a floor with the photon map on, the radius at 0.05: the floor behind the glass
grainy with dots, settling as samples add up. Whether it also reads darker than at 3 (a radius under the surface
tolerance may miss photons stored just off the surface -- not checked) is the thing to compare after a few hundred
samples.

**Ray warps: an object whose shape is a region where rays do what its code says.** Any object with code can have a
*ray warp* (Properties › ray warp › Add a ray warp). Its shape becomes a region, and its warp code runs at every march
step a ray takes inside it. The code can turn the ray (`dir`), move it (`pos`), tint what it carries (`tint`, per unit of
length), add light along it (`glow`) and end it (`stop()`). It reads where the ray is (`p` in the object's frame,
`world`), how deep (`dist`), the step (`ds`), `pathLength`, `bounces`, `isPhoton`, `rand()` and the object's own
parameters, which stay live and can be animated. *draw its surface* draws the object as well, in its material, and is off
by default. *step* is the longest step inside the region. `posWorld` and `dirWorld` set where the ray goes on and which
way in the scene's own frame, for a portal to another place (`posWorld = world + shift;`). It is for pictures, not
physics: light sampling's shadow rays pass straight through a warp, so a warp casts no shadow. What the camera sees
through a warp is lit by the camera's own paths, also under a lamp: a lamp's photons, which usually bring its light to
the picture in a straight line from the surface to the camera, are refused where that line enters a warp. The Optics page
traces warps too, without the glow. A new example, *Ray warps* (Modelling and rendering › Art), has a twist, a pull, a
shimmer, a glass ball glowing pink inside and a portal. Help › Ray warps explains the rest. Files are model version 30. A builder
of 29 refuses them rather than draw a warp's region as a solid.

**What to look at:**
- Open *Ray warps*. You should see:
  - the columns and balls behind the left box turned round about its upright axis;
  - the second region bending them round its middle;
  - the third region blurred, settling as samples add up;
  - the glass ball glowing pink towards its middle;
  - the thin portal on the far right showing the shapes 350 mm to its left.
- Light the same scene with a lamp instead of the sun or the studio (environment off). The warps should distort what is
  behind them just as under the sun. It may be a little grainier through them.
- Move each warp's parameter (*twist*, *pull*, *amount*, *strength*, the portal's *shift*). Each should change live, with no compile.
- Change a warp's code, its *step* or *draw its surface*. Each is a compile.
- A warp in a scene with the step cache on should look the same as with it off.
- Whether the grain through a warp is acceptable, and how the stepping looks at a coarse *step*, are the user's to judge.
  Nothing here was seen on a screen.

## 0.85.0 — 2026-11-14

**The camera rolls: a `roll` setting turns it about its own line of sight.** The Camera popover (⌖) has a **roll**
row in degrees, for a perspective and an orthographic camera, an orbit and a free one alike; positive turns the
picture clockwise. **Ctrl + drag** on the picture turns it too: that gesture turned the camera's `up` about the
world's z until now, which with the z-up every scene has did nothing. The roll is its own number rather than a turned
`up`, so an orbit still turns level about its target, and it is a Timeline track of its own (`view/camera/roll`, not
part of the ten-number pose). Every kernel and overlay reads the camera's right and up from `invView`, so the roll is
in the picture, the light's connections to the lens, the haze, the optics paths, the gizmo and the measure tool at
once. A scene keeps its roll in its view; a roll of 0 is no key, so a scene never rolled is byte for byte what it was,
and only a rolled one is refused by a builder of 0.84.0 ("not a camera setting").

Fixed beside it: a free (fps) camera given a position, target or `up` through `set` -- a scene's view put back, the
pose track, a script's `camera.set` -- did not move until the next drag or walk, because nothing marked its matrix
dirty (lib/camera.js set).

**What to look at:** open ⌖ and move **roll**: the picture turns about its centre, the horizon tilting clockwise for a
positive roll. Then orbit (drag) with a roll set: it should turn about the target as before, with the picture staying
tilted by the same angle. Ctrl + drag left and right on an empty part of the picture. Switch to another scene and
back: each keeps its own roll. Select an object with a roll set: the gizmo's arrows should sit on the object and turn
with the picture. A free (fps) camera's saved view, put back, should now land at once.

**A code box's caret no longer drifts below the line being edited.** A code box in the Properties panel is a
transparent textarea over a layer that draws the same text in colours, and the property table gives that layer the
textarea's line height, font and white-space once, as it makes it, from the textarea's computed style. The shell takes
a panel out of the document while another tab covers it, and there a computed style is empty: an object selected while
Properties was behind another tab (Parameters, say) got a layer with 16.9px lines under a textarea with 22px lines
(read in headless Chromium), so the caret stood 5px lower for every line down, and the layer's text lost its
indentation. The panel now builds what it built out of the page again once it is back in it
(`builder/panel.js`). The copy itself is the property table's (GUISTUFF, a submodule), and is still made once: this is
the host's side of it. `properties.check.mjs` builds a code box with the panel out of the page and holds the two line
heights equal.

**What to look at:** put the Parameters tab in front of Properties, select an object with code in the tree, then
bring Properties to the front and click into a line near the bottom of its code box: the caret is on the line you
clicked, and typing lands where the text is. If the caret still drifts, say which box (an object's code, a material's,
the Script panel) and at what browser zoom: that would be a second cause, not this one.

**The Darkroom shows a render while it runs, and Stop keeps it.** A render in the Darkroom used to show nothing until
its last sample, so whether it had enough samples was only seen at the end, and Abort threw the samples away. Now the
render so far is copied into the Darkroom after a second and then every *show every* seconds (a new row in Render; 0
shows it only at the end), or at once with **Show now**. It is the picture kept, so every developing box -- exposure,
white balance, tone, colour, curves, wheels, grading, finish, the histogram, the spot meter and the eyedropper -- works
on it while the samples come in. **Stop and keep** (it was Abort) ends the render and keeps what it has, its sample
count said; raising **samples** while it runs renders further. Save and Discard wait for the render's end: an export
reads the picture in strips, and the render copies into it between them. The progress line sits at the top of the
picture, not in its middle. The copies go into the buffer already kept (`develop.js` update), so watching costs one
buffer copy each time and no memory; the exposure the display metered is read with the first copy and the last.
A script's `render` is unchanged.

**What to look at:** Darkroom, a render of a few hundred samples at a size that takes a minute: the picture should
appear after about a second and sharpen every five; drag the exposure and a curve while it runs and see the picture
follow (each change may lag by about a sample's time, since the GPU finishes the sample in flight first -- say if
that is too slow); **Show now** at once; **Stop and keep** part way, and the caption and status should say the samples
kept; raise **samples** during a render and it should go on past the old number. Whether the live view or the render
slows down while the Darkroom is redrawn during it is a measurement only your card can make.

## 0.84.0 — 2026-11-08

**A coating on a metal now does something.** Before this, a metal's reflection never read the material's coating, so a
dichroic, a beam splitter or an anti-reflective layer on a material with metallic 1 changed nothing. A material that
was part metal had the coating only on its non-metal share. Now the stack lies over the metal. The coating reflects
its R, and what it passes reaches the metal, which reflects its own share back out through the coating. Every bounce
between the two is added as an intensity, which comes to 1 - (1 - R)(1 - F) / (1 - R F), with F the metal's Schlick
Fresnel (`core/materials_pbr.js` `metalFresnel`). The result is never less than the coating or the metal alone. A white
metal stays white, an AR layer leaves a metal as it was, and a full mirror coating makes a mirror. Turquin's energy
compensation takes its F0 from the same sum at normal incidence. An uncoated metal is the same code as before, bit for
bit. The light sampling, the photons, the photon map and the Optics trace (colour and by wavelength) all build the same
lobes, so they all see the change. Two approximations, both stated in the code: as on glass, R is the coating's at the
view's angle for every facet; and the metal's F is its reflectance in air, while a real metal under a dielectric layer
reflects somewhat less. `coating.gpu.mjs` gains eleven rows on Dawn. Smooth metals under a dichroic, a beam splitter,
an AR layer and every face are held to the bounces summed term by term. Rough metals, coated and not, are checked to be
sampled as they are evaluated. With the old metal lobe put back, the six rows that should change fail. The help's
Coatings section, the coating field's help and the panel's tooltip say what a coating does on a metal. The tutorial's
microfacets chapter cites the changed lines.

**What to look at:** a sphere with metallic 1, roughness about 0.05 and a dark grey colour (0.2 to 0.3), with the
coating "dichroic: reflects red". It should reflect its surroundings red-tinted: red near full, green and blue at the
grey metal's level, and toward orange or yellow near the rim, where the edge moves. Next, the same with a white or
silver colour: it should look almost unchanged (that is the physics: a bright metal already reflects what the coating
passes). Then a gold colour with "dichroic: reflects blue": gold with a blue sheen. An uncoated metal should look
exactly as before. The speed of an uncoated metal should not change, since it runs the same code. A coated metal adds a
few multiplies a reflection. This is unmeasured.

**Every code box has an Insert pane: what that code can set, read and call, one click a line in the code.** A material's
code block named six of its material's twenty-one fields in its opening comments, and nowhere said how to write the rest:
a coating's two reflectances are one packed number that `m.coatLow = ...` does not compile against, and a colour depth
written in code is in the scene's unit where the panel's is in mm. Under every code box (an object's, a group's, a
material's, its relief's, the scene's functions), **Insert** now lists, for that kind of block: what it can **set** --
for a material every field, grouped (surface, glass, coating, light), each as the line that sets it written from the
material's own values (`m.roughness = 0.35;`, `m = coatMaterial(m, 1u, 0.0, 1.0, 600.0, 20.0, 1.8);`,
`m.attenuationDistance = mm(5.0);`), with the panel's explanation on hover; for a relief `h` and `slope`; what it can
**read**, its own parameters by name among them; **recipes** that compile as they are (dichroics, a beam splitter, a
graded filter whose edge moves across the part, noise roughness, brushed and turned metal, colour by height; a relief's
grooves, rings, knurling, noise bumps, dents and print layers, each with its slope worked out); the **functions** that
kind of block reaches for, inserted with their arguments' names; and what **cannot be set** there, and why -- the surface
normal above all, which a material cannot change (a relief changes the shape instead). A search box finds a row by any
word it shows. A click puts the line at the caret, or at the end of a box never clicked into, as typing does: one undo
step, checked after the pause. A new material's opening comments are rewritten to say the syntax plainly and point to
it. Help › Reference › Functions for code gains the same tables, *What a material's code sets* and *What a relief's
code sets* (builder/coderef.js, one text for both). check-shaders compiles every line and recipe the pane offers in every
kernel, so a recipe that does not compile fails it.

**A scatter distance set in a material's code now scatters.** The walk inside a material is compiled into the march only
for a scene that needs it, and that was decided from the panel alone: a material whose code set `m.scatterDistance`
compiled clean and its rays walked nothing. Code naming it now compiles the walk in, as a panel value does; a scene whose
code does not name it is the text it was.

**What to look at:** open a material's *material code* box and its **Insert** pane: the lines carry the material's
values; click *Set · Coating*'s first row, Apply, and the material is a dichroic reflecting red; try a recipe under
*Recipes*. Choose a relief and open the relief code's Insert: *Knurled* should look knurled on an object wearing it. A
glass material with `m.transmission = 1.0; m.scatterDistance = mm(5.0);` in its code (and none in the panel) should now
render milky where before it rendered clear.

**A solid paraboloid, and a faceted parabolic reflector.** The **reflector** preset gains a live `solid` switch
(`Nparabolic`). At 0 it is the mirror with its wall, as before. At 1 it is the filled paraboloid, capped flat at the
rim (`Nparaboloid`): glass for a TIR reflector, or a tool to subtract from another shape for a parabolic cavity. A
new **faceted reflector** preset (+ › Optics, `NfacetedReflector`) is made of flat facets whose corners lie on the
paraboloid: `rings` rings of equal width, `facets` facets round the rim, and going inward the count halves wherever a
facet would be narrower than `minWidth`, so the centre has fewer facets than the rim. Where the count halves, each
coarse sector is closed with three triangles, so no gaps open. `facets` 0 makes it round, faceted along the radius
only. `rings` 0 makes it smooth along the radius, faceted round the axis only. Both 0 make it the smooth reflector.
It has the same `solid` and `wall` as the reflector, and every number is live, with no compile.

Each facet is a line in its sector's (u, z) half-plane: an extrusion turned round the axis and intersected. With the
corners on a paraboloid, the facets are the corners' lower convex hull, so the distance is the largest of the facets'
plane distances. It is exact inside (for glass, and for a cut) and a bound outside. It stays convex only while
`minWidth` is at most one ring's width: past that a coarse facet's plane rose through a finer ring (15 of 108 layouts
at 1.5 ring widths, 2026-11-07), so `minWidth` is held there. `shapes.test.mjs` holds every mode to the facets' mesh
by brute force, and checks convexity over 352 layouts. `reflector.gpu.mjs` runs the WGSL against its JS twin on Dawn.
Old scenes keep their reflectors' `Ndish` code unchanged.

**What to look at:**
- + › Optics › **faceted reflector** with a mirror material. As it starts there are 6 facets round the centre ring,
  then 12, then 24 out to the rim, with triangles where the count doubles. `facets`, `rings` and `minWidth` should move
  it live.
- `solid` 1 with a glass: a filled paraboloid, flat across the rim. Put it in a group with a box and switch its join
  to − : the box gets a parabolic cavity, faceted or smooth.
- In the Optics page, the faceted reflector's far field beside the smooth one's (the Parabolic reflector example
  with its reflector swapped).

**A light given by its spectrum now throws its own rainbow through a prism.** You reported two wrong pictures. The
450 nm LED (10 nm wide) threw a fan of blue from 380 to 510 nm through a prism, plus a band of red at the red end,
where it emits nothing. A red LED put a band of red in the violet. The picture's renderer carries three colour
channels, and a ray gets a wavelength only when it refracts into dispersive glass. That wavelength was drawn from
the channels' own weights, whatever the light emits, so each channel's light was spread over every wavelength that
channel covers. The 450 nm LED's colour at luminance 1 is (3.69, −4.60, 48.5). Its red part went where the red
channel's weights are, 83 % of them at 560–640 nm. The red LED's red lost the 4.6 % of the red channel's weights
that sit below 480 nm, in the violet. These figures come from the code's own weights, not from a measurement.

Now a photon from a light given by its spectrum carries that light's spectrum with it. That means a peak, a table
or a blackbody (a CCT on the locus). At the first dispersive glass the photon draws its wavelength from that
spectrum, in 1 nm cells from 380 to 780 nm, and takes that wavelength's exact colour, a negative channel and all.
So a narrow LED's light leaves the prism only at its own wavelengths, each in its own colour, and the rainbow still
adds up to the light's colour. Anything that coloured the photon before the glass carries over channel by channel.
The tables are in `core/lightspectra.js`. They sit in the renderer's learn buffer, past its microfacet tables (shade
has no binding to spare), and the picture's photon source writes them there. A photon names its table in `Ray.pix`.

**Not changed:**
- A light seen *through* a prism by the camera is still each channel spread. A camera path draws its wavelength at
  the glass before it knows which light it will reach. Only the camera's paths can reach a light behind a prism
  through a pinhole, so the LED itself, seen through the glass, still looks smeared. The rainbow it throws on a wall
  or floor comes from the photons, and is now right.
- A light given by RGB, xy or a CCT off the locus has no spectrum, and draws as before.
- Past 16 distinct spectra in a scene, the rest draw as before, and the console says how many.

**What to look at:** your two scenes again: the 450 nm LED (peaks `450 10 1`) and the red LED through the prism.
- The blue LED's rainbow on the wall should be a narrow blue band, with nothing at the red end.
- The red LED's should be a red band, with nothing in the purple.
- A white light given by a spectrum (a blackbody or a measured white LED) should still throw a full rainbow.
  Its colours should now be each wavelength's own, rather than each channel's share of one.
- The LED seen directly through the prism is unchanged (above).
- `core/test/prism.gpu.mjs` renders this on a simulated card: a beam through a 30° prism onto a wall. Both of your
  cases read nothing where they used to show red. The same lights given only by their colour, the old way, do show
  it there, so the check can fail.

**The detector map no longer stops converging under Live with Σ.** The map is made from a list of detector hits, and
the Analysis page keeps at most 500 000 of them; Live's rounds added up stopped adding to the map once the list was
full, while the totals and the far field went on (the user: "the 2d Map stops converging after a little while"). Past
the list each batch's hits are now binned as they come into the map's own cells (`lib/pathtracer/optics/detmap.js`
`mapSum`, the list's frame) and the map adds the sum in, every batch weighed alike -- exactly the map of all the hits,
for no smoothing, Gaussian and Epanechnikov (`illum.test.mjs`). A single ▶ Run with more hits than the list holds gets
the same. What reads the hits themselves stays at the list: the k-nearest smoothing (not linear in the hits), the
spectrum of a place, the hits' CSV and a script's map. Changing the map's cells, smoothing, detector or zoom during
Live starts the binned part over (the map is the list's alone until the next batch).

**What to look at:** Analysis, a detector map, Live with Σ on and a ray count that fills the list in a few rounds
(e.g. 1M a round on a scene that sends most rays to the detector): the map's note "about N hits per lit cell" should keep
rising round after round instead of stopping, and the map's grain keep fading. The map's flux and E max should not jump
when the list fills. With k nearest the map stays as it was at the list. Rounds past the list now read each batch's hits
back to bin them, so a round there may take a little longer than before (not measured).

**Image textures on surfaces: a material can show a PNG, JPEG or WebP, as its colour, as what a glowing screen shows, or to its
code** (scene version 29; `roadmap/TEXTURES.md` T1). A material's Properties have an **image textures** box: **+ image texture…**
reads one into the scene (scaled to 4096 pixels on its longer side if larger). The first image texture is the material's
colour:
- on a surface, its base colour;
- on a glowing material, its glow. A white pixel glows at the luminance, a black one not at all, and there a screen's dark
  glass shows: base colour, metallic, roughness, specular and specular tint, which a glowing material with an image texture now
  has.

Another image texture, or one set to *code only*, is read by the material's code: `sample(name)`, `mapped(name)`,
`sampleAt(name, uv)`. The code box's **Insert** pane lists these three under *Read* for each of the material's image textures, and a
relief's lists `heightAt(name, q)`.

A shape has no texture coordinates, so the image texture is **projected** in the object's pattern frame: planar, box,
triplanar, cylindrical or spherical. It moves and turns with the object and its pattern frame. On top of that it has a
size in real mm, an offset, a turn, a wrap across and up (repeat, mirror, clamp, none), smooth or pixels, its faces, and
colour or data. Every one of these is live; another image texture, its name in code, its use or taking it away is a compile.

The image is kept in the scene by its bytes, so an exported scene or project, a library item, a copy pasted or dragged
to another scene all carry it. A file keeps only the image textures its materials use. No undo step holds an image.

On the GPU every image of a scene is in one atlas texture, read by four `textureLoad`s with wrap and mirror exact and
each tap decoded from sRGB. Each kernel holding the scene is given its own texel read: the atlas where it reaches a
material, a stub where it does not (`core/images.js` `sceneCompute`). A scene without an image texture compiles to the text it
did. A new example, **Image textures**.

Verified on Dawn over lavapipe, not on hardware:
- the WGSL lookup is its JS twin's in every setting;
- the scene's own material reads the twin's, codegen and as data;
- a floor under a glowing checker reads its mean's light, 0.9905 ± 0.0078 with light sampling on and 0.9956 ± 0.0063
  off, against 0.9943.

**What to look at:** File › Examples › **Image textures**.
- The test card's bars should read white, yellow, cyan, green, magenta, red, blue from the left, the right way up, on the
  television, the poster and round the can, with the white ring at its centre. On the ball they are triplanar and
  mirrored.
- The television should glow, its black end of the ramp dark glass reflecting the room. The scene is dimly lit, so the
  screen's light should show on the floor in front of it.
- Then any material's **image textures** box: + image texture… with a photo of your own, and drag its width, offset, turn and wrap.
  Each should move the image texture at once, with no compile. *pixels* should give sharp pixels close up.
- Whether a large image texture costs speed is yours to say: an image texture costs four texel reads and one scene evaluation per hit
  on the material (inferred, not measured).

**A material's image texture can be its relief: a height in the shape itself, from a 16-bit height map too.** In the relief box,
**from an image texture:** and the image texture's name.
- **The height:** luminance times alpha, so white is `amplitude` mm up, black the surface, and *raise* -1 engraves.
- **Placement:** the image texture's own size, offset, turn and wrap, read planar along the object's z on every face, whatever
  the image texture's projection.
- **Smooth:** a cubic B-spline of the pixels, sixteen reads at every march step near the surface.
- **The slope bound:** worked out from the image's pixels when it is read, so the march never steps through.
- **16 bits:** a 16-bit greyscale PNG keeps its 65 536 heights (read by a decoder of its own: the browser gives 8 bits);
  any other image has 256.
- **In code:** a relief's code has the material's image textures by name, with `heightAt(texture, q)` returning the height and
  its bound.
- **Its image texture:** renaming the image texture renames it in the relief, and taking the image texture away takes its relief too.

Verified on Dawn over lavapipe, not on hardware: `heightAt` is its JS twin's to 1.1e-6 at 8 and 16 bits. Rays at 12° over
a steep relief stop on it and never past where they first meet it, codegen and as data, raised and engraved. With the
bound taken out, the same rays step through, so the test can fail.

**What to look at:** File › Examples › **Image textures** has an embossed plaque in front, lying on the floor.
- It should show a raised ring with a rounded shoulder, ripples inside it and a dome at the centre, 3 mm high in the
  low studio light, with no texel grid in its shading and no holes.
- Then put a height map of your own on a material (its **use** *code only* if it should not colour it) and choose the
  relief from it.
- Whether it costs speed near the surface is yours to say. Each step there is sixteen reads, and a steep image texture (small
  and high) makes the march take more steps: inferred, not measured.

**Saved camera views, and the whole camera as one Timeline value.** You can now keep the cameras you want to come
back to. Move about the scene, change things, then return to a view with one click. For animation, one Timeline track
can hold the whole camera.

**Saved views.** They sit at the foot of the camera popover (⌖), under Pick focus.
- **Save view** keeps the camera as it is now: its mode, perspective or orthographic, position and target, up, field
  of view or width, aperture and focus. It does not keep the exposure, so going back to a view leaves the brightness
  as it is.
- A new view is named *View 1*, *View 2* and so on, with the name selected so you can type over it.
- **Click a name** to put the camera back there at once. The row the camera is at now is lit (●).
- **Double-click a name** to rename it. Each name can be used once in a scene.
- **↻** saves the current camera under that name.
- **✕** deletes the view. It asks for a second click, because no undo brings a view back.

**Where they are kept.** The views belong to the scene: `doc.view.saved`, next to its camera (`builder/model.js` VIEW).
- They are saved in the scene's file and go with a duplicate.
- Like moving the camera, saving, renaming or deleting a view is not an undo step. An undo of an edit neither removes
  a view nor brings one back.
- A change of the scene's unit converts them, as it converts the camera (`builder/unitchange.js convertOutside`).
- A scene with no views is byte for byte what it was, and there is no file version change. A file that does have
  views is refused by a 0.83.0 builder ("view.saved: not part of a view").

**The camera as one value.** The Timeline's + track offers *Camera › pose (position, target, up, fov)*
(`view/camera/pose`, `lib/pathtracer/params.js` CAMERA POSE). It is ten numbers, so one key holds the whole camera.
- lib/timeline moves each number on its own between keys. A linear or smooth track moves the camera and its target
  in straight lines; a spline track follows a curve through the keys.
- An orbit camera stays an orbit, turning about the target the key gives it. A free (fps) camera takes the position as
  it is. Before this change a free camera could not be animated at all, because the azimuth, elevation and distance
  tracks move only an orbit.
- A unit change scales the eye and target of a pose key, never its up or field of view.
- **◇** before *pose* in the scene's camera folder flags it as animated.

**What to look at:**
- **Saved views:** in the camera popover, Save view, orbit away, then click the view: the picture should be exactly as
  it was. Save two views and check the lit row follows the camera. Reload the page and the views should still be
  there. Switch to another scene and it should have its own list.
- **The pose track:** in the Timeline, + track *Camera › pose*. Go to one view and key it, move the playhead, go to
  another view and key again, then play. The camera should move from the first view to the second.

**Checked here** (no picture seen):
- `builder/test/views.test.mjs` (new): the model's verbs and their refusals; a file there and back; a unit change and
  its undo; the real builder over a stand-in renderer.
- `lib/pathtracer/test/campose.test.mjs` (new): the pose on the real `lib/camera.js`, and a track halfway between two
  keys.
- `builder/test/viewlist.check.mjs` (new): the popover's list in headless Chromium.
- `unitchange.test.mjs`, `model.test.mjs` and `lib/shell/test/params.test.mjs` (extended).
- `builder/test/panel.check.mjs`.

**Sketch can show every surface as plain diffuse paint (Everything diffuse).** A new switch in the Render settings'
Quality box, shown while Sketch is chosen (`sketchDiffuse`): each surface a camera path meets is shaded as a
Lambertian of its material's own colour -- mirrors, metal, gloss and glass included, coatings and colour depth gone --
so a reflector or a lens reads as its shape in Sketch's flat light, and not as what it reflects or what is behind it.
Lamps, glowing surfaces and a light's faces keep their material. It is one swap of the material in the shade kernel
(materials_pbr.js sketchFlat, called from tracebasics.js pathMiddle); the scene is not recompiled. It applies only to a
Sketch the user chose (quality.js effective): a Standard picture traced as Sketch while moving keeps its glass, since
the row is hidden there. Off by default, so nothing changes until it is ticked.

**What to look at:** a scene with a mirror and a glass part (Office lighting, a lens example) in Sketch: tick
**Everything diffuse** and the mirror and the glass turn matte in their own colour, a lamp still glows; untick it and
they reflect and refract again. With Standard chosen and ⚡ set to Sketch, a move keeps the glass. Tests ›
render-modes' three new rows at the end: the mirror and the clear glass floor with the switch must read the
Lambertian sketch row (PASS), the mirror without it is reported beside them.

**`optics/test/spectral.gpu.mjs` runs again.** It made its detector floor the way a scene did before model version 27,
a material of type `detector`, which 0.83.0 moved to the object (an optics role), so the test threw `ModelError:
material type must be one of surface, emitter` before any check ran. Its floor is now a detector by
`setOpticsRole`, with the scene's `analysis` feature on (a role counts only then, as `toTree` reads it). Nothing in its
checks changed: on Dawn with lavapipe all 13 pass, the dichroic plate reading 0.9673 +- 0.0006 against its integral
0.9677.

**What to look at:** nothing in the page; `node lib/pathtracer/optics/test/spectral.gpu.mjs` (webgpu + lavapipe)
says 13 passed.

**A ray's wavelength at dispersive glass is now drawn in 1 nm steps instead of 10 nm, so a rainbow seen through glass
no longer changes colour in bands.** You asked whether the spectral resolution could go down to 1 nm, perhaps as a
setting. Two things used 10 nm:

- **The camera's wavelength draw.** A camera path, or the photon of a light given by RGB, xy or a CCT off the locus,
  draws its wavelength at the first dispersive glass. It drew it from 40 bins of 10 nm, and took its bin's colour.
  The wavelength itself was always anywhere in its bin, so the angle it bends by was never rounded. Only its colour
  was. So the colour in a rainbow seen through glass changed in 10 nm steps. Near 480 nm, where the hue turns fastest,
  two neighbouring bins were 0.136 apart in u′v′ (computed). The draw is now a table of 400 cells of 1 nm, built from
  the CIE's own 1931 table rather than the analytic fit. The largest step between two cells is 0.014, at 478 nm
  (computed). As before, each channel averages exactly 1 over the draw, and no weight is above 3. The fit's red end,
  where its red response stops at 733 nm, is gone from the draw: in the CIE table red responds to 780 nm.
- **A coating's reflectance per channel** stays at 10 nm. At 1 nm the same arithmetic moves the reflectance by at
  most 0.009 (computed, for an edge 0.01 to 30 nm wide anywhere from 390 to 770 nm). It would also add up 400 terms
  at every coated surface instead of 40.

**There is no setting**, because this change should not make anything slower:
- The new table sits in the learn buffer beside the lights' spectra (`core/lightspectra.js` `CAMERA_TABLE`), and
  the draw finds a cell by binary search: 9 reads where the old bins took a loop of up to 40.
- The draw runs once per ray, where it enters dispersive glass.
- Both points are read in the code. Nobody has timed it.

A second draw kept behind a switch would be code that nothing runs.

The optics bench row `optics-dispersion` now expects red −23.886°, green −24.177°, blue −24.859°. The old
10 nm bins gave −23.891°, −24.177°, −24.860°.

**What to look at:**
- A white light seen *through* a prism or a dispersive glass ball, the view where the camera's own draw shows: its
  rainbow fringes should change colour smoothly, without bands.
- The speed of a scene with dispersive glass should not change. If it does, the Render stats against the previous
  build's would show it, and the 10 nm bins can come back as an option.
- Tests > `optics-dispersion` expects the new angles above.

## 0.83.0 — 2026-11-06

**A ray file (or any light with no face) is seen through the camera's lens.** A ray file is no geometry: no camera ray
can meet it, and its photons connected only from the surfaces they landed on, so looking at the light itself through a
lens with an aperture showed nothing. Now each of its photons whose ray crosses the lens's disc -- straight from the
file, or after mirrors and smooth glass only -- adds itself to the pixel a real camera would put it on, with the thin
lens's own measurement, `Phi / (A_px A_L cos^4)` (`core/lens.js`, *A faceless light seen through the lens*). Only for
lights with no face: a ray file, or a source that is only a description. A rectangle or disc light keeps its face,
which the camera's rays see, and a collimated sheet keeps the glow it is given. A photon that has scattered off anything
else (a matte or glossy surface, the dust, a milky material) is that surface's to show, through its connection or the
photon map, and no longer counts at the lens, so nothing is counted twice.
- The march marks the step that crosses the disc (a step is free space, so a crossing is unblocked); shade queues a
  camera connection of length 0 there, and the occlusion kernel deposits it, never clamped as a firefly. A photon that
  leaves the scene short of the lens (a camera outside the scene's radius) is tested ahead of it.
- `Ray.ltMis` -2 (`LT_FACELESS`) marks such a photon while only delta events have turned it; bit 16 of the tag
  (`TAG_LENS_X`, free since 0.61.0) marks the crossing.
- Through a pinhole (aperture 0) such a light is still dark, and so in an orthographic view and the illuminance view.
- Checked on Dawn over lavapipe (`lenslight.gpu.mjs`, every kernel through `R.trace` and the real optics module; no
  picture seen, no card): a 25 cm Lambertian disc of 1000 lm, 1621 cd/m^2, 1 m from a lens of 10 cm radius focused on
  it. As a ray file of 2^20 rays: 4965 of them cross the lens clear of a black plate covering half the disc, and the
  picture of the clear half reads 1622 +- 13 and 1608 +- 10 cd/m^2 (the camera inside and outside the scene's radius)
  against the 1607 those rays make by the same arithmetic in JS; behind the plate 0. As a description: 1625 +- 12.
  In a mirror: 1625 +- 17. The white wall the light shines on reads 173 through the lens and 173 through a pinhole; with
  the scattered photons still counted at the lens it read 344, twice, and the test fails. With ray sets marked as before
  (-1) the clear half reads 0, the picture you saw, and the test fails.
- Speed not measured: the march asks one more question per step of these photons only (a camera ray or any other photon
  skips it on a flag read once a dispatch).

**What to look at:** import a ray file, set the Camera's aperture above 0 and focus on the source, and look at it
directly: the light should show where its rays leave, brighter where more of them point at you. A ray file is its rays:
only those that point into the aperture can ever be seen, so a small aperture or a file of few rays shows specks
(about rays x (aperture radius / distance)^2 of them for a Lambertian source), and a larger aperture fills it in. Seen
in a mirror or through clear glass it should show too. The surfaces it lights should look the same as before, with
the aperture at 0 and above it, and a rectangle or disc light should not change at all.

**Importing a STEP or STL file shows its progress in a dialog, and when something does not convert cleanly the dialog
asks before anything is pasted.** File › Import from file… (or a dropped file) opens a box over the view with the
file's name, what the conversion is doing (classifying points, building the formula, checking it -- each part of an
assembly in turn) and a bar, with Cancel, which stops the conversion. The same bar is in the status bar. A part that
converts cleanly is pasted at once and the box closes, as before. Otherwise it stays and says, part by part, what
happened: the shapes it became, how many of the conversion's check points disagree with the solid (small errors there:
a notch or a bump near an edge, which used to be reported nowhere), and why a part was refused. Each part of an
assembly has a box to leave it out, and **Import what converted** pastes the rest. The conversion reports its stages
(import/csg.js `onProgress`, import/index.js `convert`); the worker sends them at most ten a second
(import/progress.js); the dialog is builder/importdialog.js.

**What to look at:** import a part that takes a few seconds (your Onshape part from 2026-11-04 takes about half a
minute): the bar should move through its stages and the status bar's with it, and Cancel should stop it with nothing
pasted. That part has 6 points that disagree, so the box should stay open and say so; Import pastes it as before.
Import an assembly and untick one part: only the other should be pasted.

**An imported part's fillets come in as round joins: one exact rounded edge each, where they were a cylinder or a
torus cut into place.** A face of a STEP part that is a fillet -- a cylinder or a torus tangent to the two faces it
rounds, along its whole length -- is now those two faces joined by a round join of its radius (the new join shape),
a group of two shapes labelled *fillet R1*. Before, each was a curved surface with the planes and cones that say
where it ends, and those were where the import went wrong: on your Onshape part of 2026-11-04 (121 faces, 62 of them
1 mm fillets) 6 of OpenCascade's 3000 classified points came out on the wrong side, 4 deep inside read near zero (a
seam) and 9 read more than their distance (measured, Node; the black notches in your render are likely these, not
seen). Now: 0 on the wrong side, 0 over the distance, 0 seams; 3 points outside still read under a fifth of their
distance (a slower march there, not a wrong surface: each is above the hit tolerance). The formula is 95 literals where
it was 302, the part 139 shapes where it was 235 -- in 87 groups, as many as before, each fillet being a group of two --
and it converts in 15 to 17 s instead of 24 to 29 (the container). A part made like it in
OpenCascade, the holder (import/test/fixtures/holder.step: a filleted tray, an upright with a U slot and two slanted
slots, 40 fillets), was 7 points wrong and 178 shapes; it is 0 and 64. A fillet that is not exactly two faces' round
join -- one between a plane and a curved face met obliquely, the bottom of a U between parallel walls -- is left as
before and counted in the import dialog. The conversion also keeps two new kinds of thin sheet out of the formula
(import/csg.js: a fillet's anti-supports, and walls across a surface a fillet shares), and samples where each
fillet's two faces meet. STL files keep the old route: a mesh has no edges to tell a fillet's rails by.

**What to look at:** import your part again (or import/test/fixtures/holder.step). The U slot's rims and the slanted
slots should be clean, with no black notches on the uprights' faces; the rims round, without creases where a straight
fillet meets one round a corner. The import dialog should close by itself (nothing refused, nothing disagreeing).

**A STEP face on a B-spline is fitted with the nearest plane, cylinder, cone, sphere or torus: exactly when it is one,
and within a deviation you allow, shown red, when it is not.** Some exporters write every face as a B-spline. Those
faces now come in as the surfaces they are: a plate made all NURBS in OpenCascade imports as the plate's own 6 shapes.
A face that is truly freeform -- the sides of a block whose top is turned 3 degrees on its bottom, each 0.2 mm from any
plane or cylinder -- is refused at the default allowance (0.05 mm), and the import dialog says the deviation it would
import at. Type it into **Max surface deviation** and press **Re-convert**: the part comes in with those faces fitted,
their shapes red (a material of its own, *approximated face*) and called *fitted ...* in the tree. Untick **Show the
fitted faces in red** to give them the part's material instead. A surface of linear extrusion is fitted the same way;
a surface of revolution or an offset surface is still refused by name. Found on the way: a closed edge on a B-spline
(a NURBS circle, one vertex at both ends) was read as a single point, so a hole written that way had no rim; it is the
whole curve now, and B-spline edges are sampled at 48 points at least.

**What to look at:** import import/test/fixtures/twisted.step. The dialog should say it would import at 0.2 mm; type
0.2 and Re-convert. The block's four sides should be red, its top and bottom not, and with the box unticked all of it
should be the scene's material. Import import/test/fixtures/nurbsplate.step: it should look exactly like plate.step,
with nothing red.

**A light can be given by its spectrum.** *Colour by* has a fourth way, **spectrum**, beside RGB, CCT + Duv and xy.
- **A blackbody** at a temperature.
- **Peaks**: one a line, *nm FWHM weight*. One peak is a single-colour LED; a blue die and a broad phosphor hump make
  a white one.
- **A measured table** of nm against relative power, pasted or loaded with *Load CSV…*. The table may use commas,
  tabs or semicolons; with semicolons it may use decimal commas, as a European spreadsheet writes them.

**How it is coloured.** The colour is what the CIE 1931 2° observer's own table makes of the spectrum: the CIE's file
at 1 nm, now in the repository under its CC BY-SA 4.0 licence. The colour is carried exactly, as a chromaticity is,
and is live, with no compile. The readout under the colour also gives the light's luminous efficacy of radiation, in
lm per radiated watt.

**Typing a spectrum.** Peaks and tables are checked as you type. A problem is said at its line and column, and
nothing is put in until the text reads clean.

**Starting points.** *Start from* offers blackbodies, CIE illuminant A, single-colour LEDs (450, 470, 525, 590, 630
and 660 nm) and a white LED at 3990 K. These are models, not datasheets.

**Ray files with wavelengths.** A Zemax ray file with a wavelength per ray (its format 2) now takes the colour its
rays add up to; the panel shows it under the file's numbers. A flux-only file stays white, whatever wavelength its
header names, because many photometric files put a placeholder there.

**What it does not change.** The picture still traces the light as that colour, not wavelength by wavelength. The
Optics page can trace it by its spectrum when the scene asks: the spectral optics trace, below.
`lib/pathtracer/core/spd.js`, `core/cie1931.js`, `builder/lights.js`.

**What to look at:**
- A light set to *start from › LED red 630 nm* should look red. The Optics page's detector should read about x 0.704,
  y 0.296.
- A blackbody at 2700 K should match *CCT + Duv* at 2700 K, 0.
- Paste a CSV of a real LED's spectrum and check that its colour is the datasheet's.
- Run Tests › optics-colour: its two new rows, a deep red LED and a white LED given by their spectra, should read
  du'v' near 0.
- Load a spectral Zemax file, if you have one: it should show its colour.

**Each scene chooses its optics: dispersion, absorption inside and coatings.** The scene's row in the tree has a new
box, *optical features*. It has a switch for each of the three, and **Basic** (all off) and **Full** (all three on) above
them. A mix of the two reads Custom.
- **A feature off is not traced at all,** in the picture or on the Optics page. The scene is compiled as if no
  material had those fields: byte for byte the shader of the same scene without the values.
- **Its fields are not shown** on any material, in the Parameters panel or on the timeline. With dispersion off there
  is no Abbe number, with absorption off no colour depth, with coatings off no coating box.
- **The values are kept,** and come back when the feature is on. The box says which materials have a value it hides,
  for instance a library glass's Abbe number in a Basic scene.
- **Each change is a compile and one undo step.**
- **Full is the default** for a new scene, every example and every older file, so no picture changes until you
  choose.

**Dispersion is no longer a render setting.** Its row in Render settings › Paths and noise (0.74.0) is gone, Quality's
Standard and High no longer touch it, and switching it is now a compile rather than live, as you chose. A project
whose renderer had it off opens with dispersion off in each of its scenes. The Optics page now follows the scene
instead of always tracing dispersion. The scene file's version does not change: an older build opening a newer file
ignores the box and traces every feature. `builder/materials.js` FEATURES, `builder/model.js` setFeatures,
`builder/panel.js` featuresFolder; `roadmap/LIGHT_MODEL.md` step S0a.

**What to look at:**
- **Open the example *Dispersion in a prism*.** On the scene's row, in *optical features*, press **Basic**. After the
  compile the prism's fan of colours should be gone, every glass bending all colours alike. The flint's material
  should show no Abbe number, colour depth or coating box, and the box should say the flint has an Abbe number it is
  keeping.
- **Tick dispersion alone:** the fan comes back and the box reads Custom.
- **Press Full:** everything is as it was.
- **Then the Optics page with dispersion off:** a prism's exit angles should be the same for every colour.
- **How long a switch takes to compile on your card.**

**A detector or a ray limiter is an object, not a material, and each object is a detector of its own.** Select an
object: its Properties have an **optics analysis** box with a **role** (none, detector or ray limiter).
- Two objects of the same material can be one detector and one plain screen, or two detectors read apart, each with
  its own map on the Optics page.
- Making an object a **detector** is live, with no compile. The optics trace finds it by the object's tag, so the
  shader does not change.
- Making one a **ray limiter** is a compile, since the picture leaves it out.
- A group cut by CSG whose base is a limiter or a detector takes the role for every shape in it, as it takes the base's
  material. So an aperture's hole wall stops rays too, as before.

**What changed in materials and the Optics page.**
- A material's type is now **surface** or **glowing** only.
- The Optics page's far field "from" now lists the detector objects.
- A script's `optics.setup({ from })` takes a detector's name.

**A new optical feature, *optics analysis*** (the scene's row, *optical features*). It is not part of Basic, Full or
Expert. With it off:
- no object is a detector or a limiter (a role is kept, and does nothing);
- the Optics-Analysis box is not shown;
- the view offers neither the rays drawn over the picture nor the lux and luminance views.

The measure tool and the Analysis pane stay. **New scenes start with it off.** Every example and older file that had
a detector or a limiter opens with it on and the role on each object that wore one. Dropping the library's detector
screen into a scene switches it on. Scene format 27 (`builder/model.js` `OPTICS_ROLES`, v26to27;
`lib/pathtracer/optics/kernels.js` `optIsDetectorTag`; `builder/materials.js` FEATURES `analysis`).

**What to look at:**
- **Open *LED, lens and screen*.** Optics analysis should be on, the screen's optics analysis box should say detector,
  and ▶ Run in the Analysis pane should give the same map and numbers as before.
- **Give a second object the detector role.** The picture should not recompile, and after ▶ Run the map's *of* list
  should have both, each with its own numbers.
- **Make an object a ray limiter:** it should vanish from the picture (a compile) and still stop the rays.
- **Switch optics analysis off.** The optics analysis box, the rays in the view's drawer and the lux and luminance
  buttons should go, and a lux view that was on should go back to the photograph. Switch it on again and everything
  should come back.
- **A new scene:** no optics analysis box on its objects until you switch it on.

**3D print export asks what to print, and adds nothing to the scene.** File › Export ▸ 3D print (3MF / STL)… opens a
dialog. Choose **Selected object** or **Whole scene**:
- **Selected object** prints that object alone: an object, or a group and everything in it, with nothing of its
  neighbours. It is printed in its own frame, so its z is up on the bed.
- **Whole scene** prints everything solid in the world's frame, as before.

**How the box works.**
- The box starts fitted to what you chose, from the measured boxes. For the whole scene, lights and an endless floor
  are left out.
- The box is drawn dashed in the picture while the dialog is open.
- Type another size to cut it, or press **Fit** to fit it again.
- The cell, the colour count and the format are remembered in this browser for the next export.

**The export box is gone.** It was a node in the tree, added from **+** only so that its Properties could hold the
buttons, and it stayed in the scene afterwards. It is no longer in the **+** menu. A file that has one opens without it.
The scene format is now version 27, and an older build refuses a file of 27.

**How "Selected object" works.** The export makes a scene of that object alone and compiles a field kernel for it
(seconds, once per object), keeping every frame between the object and the world. What the groups above it *do* is
left out: their joins, blends and modifiers, and an array's other copies. A part subtracted from another is printed as
itself.

`builder/printdialog.js`, `builder/exportbox.js` (`fittedBox`, `subjectTree`), `RT.sampleField(input, n, own)`;
`builder/model.js` v26to27.

**What to look at:**
- **Select an object and choose File › Export ▸ 3D print…** The dashed box should fit the object, turned with it if
  it is turned. Export the 3MF and open it in Bambu Studio: is the object alone, upright in its own frame, the right
  size, and solid?
- **Then Whole scene:** the box should hold the scene's objects but not the floor or the lights. Type a smaller size
  and check that the print is cut there.
- **A scene saved with an export box** should open without it, with nothing else changed.
- **How long the first export of an object takes on your card** (its own compile).

**A ray file's colour is chosen as a rectangle's is, and can be its header's wavelength.** A ray-file light had no
colour rows: a spectral file took its rays' own colours and a flux-only file was white, whatever its header said. Its
Properties now offer what a rectangle or disc light does -- RGB, CCT + Duv, CIE xy, a spectrum -- with two more first:
*from the file* (the default: what it did before) and *its header's wavelength* (every ray at that one wavelength).
- At a wavelength the eye cannot see -- the user's ams-OSRAM LZ4-00R608 file says 854 nm, an infrared emitter -- the
  light shows nothing in the picture and lights nothing, as a camera would see it. Before, a flux-only file in watts
  was always shown as white light of that many lumens. Its rays still trace on the Optics page, in the file's watts.
- At a visible one, every ray is that wavelength's exact colour and carries it, so glass refracts it at its own index
  and a coating reflects it at that wavelength. The spectral optics trace takes it as a line 0.01 nm wide.
- The four other ways colour every ray of the file alike, its own wavelengths left aside.
- The line under the choice says what it comes to for the file loaded (`optics/sources.js rayFileColour`, the one place
  it is decided, for the Optics page and the panel alike).
- A ray file's default colour is its own (`builder/lights.js lightDefaults`), so RGB chosen for one is stored and read
  back as RGB, not dropped as the faces' default. No file version change: a builder from before refuses the two new
  values by name.
- Checked (no picture seen, no card): `optics.test.mjs` (each choice on a flux-only file at 854 nm and a spectral one,
  a chosen infrared wavelength giving its record K 0), `model.test.mjs` (stored and read back, refused on a rectangle),
  `lenslight.gpu.mjs` on Dawn over lavapipe (854 nm chosen: the mirror's image and the wall exactly 0; the same rays not
  chosen: white, 1742 cd/m^2 in the mirror, as before).

**What to look at:** select the ray-file light in the Builder. *Colour by* should offer *from the file*, *its header's
wavelength (854 nm)* and the four of a rectangle. With your LZ4-00R608 file at its header's wavelength, the picture
should be dark where it was dimly white, the line under the choice saying why, and the Optics page's numbers should not
change. Pick *RGB* or a CCT and the light should take that colour.

**A spectral ray file lights the picture in each ray's own colour.** A Zemax file with a wavelength on every ray (its
format 2) was drawn in one colour, what all its rays add up to: the wavelength of each ray was read and then dropped.
Now each of its rays lights the picture in that wavelength's exact colour, from the CIE's own table at 1 nm, so a light
whose colour changes with direction shows that change where its rays land, on the walls and through the camera's lens.
- Each ray keeps its wavelength in the packed ray data (`optics/sources.js placeRays`, the direction's fourth slot,
  which was always 0), only for a file with one a ray: a flux-only file's header wavelength is often a placeholder.
- The picture's photon carries its wavelength in its tag, as a dispersed ray does, so glass refracts it at its own
  index instead of drawing a wavelength. A coating now meets any ray that has a wavelength of its own (this one, or a
  dispersed ray) at that wavelength exactly, the same reflectance in every channel, not each channel's average
  (`materials_pbr.js makeLobes`). The average assumed each channel's light spread over that channel's wavelengths,
  which a single wavelength is not.
- A file in lumens gives each ray its luminous flux; one in watts its radiant flux times y-bar. A ray the eye cannot see
  carries nothing. The set is scaled so its mean luminance is what the light's flux says, as before, and the colours add
  up to the file's own colour (`zemax.js raysXYZ`) exactly (`optics.test.mjs`).
- The Analysis pane's own trace is unchanged: it traces such a file in its overall colour, its tallies in the file's
  unit. Its spectral trace still treats the file as a smooth spectrum of that colour; using each ray's own wavelength
  there is still to do (`roadmap/LIGHT_MODEL.md`).
- Checked on Dawn over lavapipe (no picture seen, no card; `lenslight.gpu.mjs`, `coating.gpu.mjs`): a disc whose left
  half emits 450 nm and right half 610 nm, seen through the lens in a mirror. Its 450 nm half reads 1765 +- 14 cd/m^2
  against the 1753 its rays make by the same arithmetic in JS (lm), and 249 +- 2 against 246 (W). Its colour per unit
  luminance is 450 nm's to 1e-3 in every channel, a negative green of -4.76 among them. A coating at a ray's own
  wavelength gives R(lambda) in every channel at 0 and 45 degrees and inside the glass; with the wavelength not handed
  to it, 12 checks fail.
- Speed not measured: a ray file's photon does one table read more when it starts, and a coating meeting a ray with a
  wavelength skips the per-channel average (41 exp and log) for one.

**What to look at:** load a spectral Zemax file (format 2), if you have one, and look at what it lights and at the
light itself through a lens with an aperture. The colour should vary where the file says it does, and over the whole
picture it should average to the colour its Properties give. Few samples are speckled in strong colours (each photon is
one wavelength) that settle into the real colour. A flux-only file should look exactly as before, and so should a
dichroic lit by an ordinary light.

**A join can round or chamfer its edge: a circular fillet, or a flat cut, of the blend's radius.** A shape in a group
has a new **edge** setting beside its join (Properties: *smooth blend*, *round (fillet)*, *chamfer*), and the recipe
writes it at a line's end (`subtract b  round 0.5`, or `round` alone at the group's blend). The smooth blend is what
every join was; **round** is a circular fillet of the blend's radius where two faces meet at a right angle -- two flat
faces, or a flat face across a cylinder, a cone or a prism's side: a hole's rim filleted is the torus it should be --
and a rounded corner, not quite a circle, at other angles. Its normal is analytic. Its distance reads the two shapes'
distances alone, never their normals: the first version read the angle between them, which the renderer's
distance-only march does not have, so the march stopped on the sharp corner while the shading saw the fillet, and the
fillets rendered black in every mode (your scene of 2026-11-04). It is also held to what it adds on the fillet itself,
so far from it, where the two sides no longer meet squarely, it never reads more than the true distance. **Chamfer** is the flat cut between the same two lines on the faces. Scene files go to
version 28 (`joinShape` on a node; absent is smooth, so older files read unchanged, and a builder of 27 refuses a file
of 28). The WGSL is scene_api.js `csgRound*` / `csgChamfer*`; builder/joins.js is its JS twin and has the derivation.
Codegen calls them for such a join, and the scene as data does only when the scene has one, so every other scene's
shader text is unchanged.

**What to look at:** a box with a cylinder subtracted, the cylinder's edge set to *round* and an own blend of a fifth
of its radius. The hole's rim should be a smooth quarter-round, lit like a torus, with no crease where it meets the top
face or the wall. Try *chamfer*: a flat ring at 45 degrees. Two boxes intersected, one turned 30 degrees, with the
second's edge round: the long edge where they meet should be rounded along its whole length.

**The Optics page can trace by wavelength, and a detector has a spectrum and a colour rendering index.**

**The spectral optics trace.** The scene's *optical features* have a fourth switch, **Spectral optics trace**. It is
off by default, and **Expert**, a new preset, is Full with it on. Full stays as it was.
- **Each Analysis ray carries three wavelengths of its light's spectrum** instead of a colour. They are drawn afresh for
  every ray, stratified through the eye's sensitivity (pbrt-v4's way; 1 200-2 700 rays for a colour within
  0.001 u′v′, computed).
- **A coating is worked out at each wavelength**, so a dichroic's edge falls where it is. The colour trace averages it
  over each channel, which in phase 0 read 6-10 % off in Y through edge filters on an LED.
- **A material's colour becomes a smooth spectrum of that colour.** Grey stays exactly flat.
- **A dispersive glass** collapses a ray to one of its wavelengths.
- **Which spectrum a light is traced with:** its own if it is given by a spectrum, a blackbody if it is a CCT with
  Duv 0. Any other light, ray files included, is traced as a spectrum of exactly its colour, and the chart says so.
- **The picture is not touched.** Its kernels are byte for byte what they were, and with the switch off the Optics page
  is the colour trace it always was. The spectral kernels are built from the colour trace's text with a few lines
  replaced, each found exactly once or the build stops. A detector hit is four numbers longer. Each switch is a
  compile and one undo step.

**The Spectrum chart**, a seventh kind in the Analysis pane (Analysis › New chart › Spectrum; in Layout: Analyse a tab
behind Encircled flux). It shows what the map's detector received, whole or zoomed, from 380 to 780 nm.
- The area under the line is filled in each wavelength's colour, with the eye's ȳ drawn faintly behind it.
- **rel** shows power relative to its peak, **W/nm** in watts per nanometre. Point at it to read a wavelength.
- Under it: xy, CCT and Duv, **Ra and R9 with their error bars**, the watts and how many hits it is made of.
- It saves as a CSV of nm and W/nm. Without the spectral trace it says where to switch it on.

**CRI**, by CIE 13.3, from the CIE's own tables (its 14 test samples and its daylight components, CC BY-SA 4.0, in
`lib/pathtracer/core/data`). It is checked against colour-science's implementation on the CIE's fluorescent and LED
illuminants: Ra within 0.04 and R9 within 0.2. Past a DC of 5.4e-3 it says the index means little. A light given by
its spectrum now has its **spectrum drawn** in its Properties, with "Ra · R9 · CCT · lm/W" under it. *Start from*
gains the CIE's nine LED illuminants (LED-B1 to B5, BH1, RGB1, V1 and V2).

`lib/pathtracer/optics/spectral.js`, `optics/spectrum.js`, `optics/spectrumchart.js`, `core/cri.js`,
`builder/materials.js` FEATURES; `roadmap/LIGHT_MODEL.md` S0 and S2. Not built yet: PPFD, melanopic EDI, TM-30, and a
ray file's own wavelengths.

**What to look at:**
- **Tests › optics-spectral**, a new row (Optics trace group). It covers a spectral LED's and a blackbody's exact xy
  through clear glass, a stand-in's, the dichroic of optics-coating by wavelength at 0° and 45°, and the CRI of CIE
  LED-B3 through glass against its own (84.8). On lavapipe every row read within 1.1e-3 of its ratio. On your card:
  the verdicts, and **how much longer the optics run takes** than optics-coating's at the same ray count.
- **The example *Dichroic combiner* with Expert pressed.** Its two lights are given by xy, so first the Spectrum chart
  should say they stand in as spectra of their colour. Then set them to *start from › LED red 630 nm* and *LED royal
  blue 450 nm*, and ▶ Run. The detector's spectrum should be two peaks at 630 and 450 nm, and its xy should agree with
  the map's colour.
- **A light set to *start from › CIE LED-B3*:** its Properties should draw the blue peak and the phosphor hump, and
  read about Ra 85 · R9 24 · 4103 K.
- **With the switch off:** the Spectrum chart says where to switch it on, and the Optics page reads exactly what it
  did before.

**Which spectral ray, computed before one is built.** A new test, `lib/pathtracer/core/test/spectralnoise.test.mjs`,
puts three ways a ray could carry a spectrum side by side on an LED's light: one wavelength a path, four hero
wavelengths (drawn Wilkie's way and pbrt-v4's), and 8, 16 or 40 fixed bands. The light goes through a grey, a
dichroic, an amber filter, two filters met at a gather, and a phosphor layer. For each way the test gives one path's
noise, summed exactly over every wavelength draw and checked against Monte Carlo, or the bias against a 0.1 nm
integral. Today's RGB is in the table too. Through an edge filter it is 6-10 % off in Y on these cases. The table
and what it leaves open are in `roadmap/PLAN.md` C 4. Nothing in the application changes.

**And a roadmap from it:** `roadmap/LIGHT_MODEL.md` -- what a ray carries (colour, polarisation, a medium), each
a scene's choice in an Optical features block that also decides which material fields are shown (dispersion off,
no Abbe numbers), with Basic / Optics / Expert presets; coatings from layer stacks as a table, phosphor, scattering
inside solids, polarisation, gratings, and what diffraction stays outside; the order, spectral detectors first.

**What to look at:** nothing on screen. The table in PLAN.md C 4 is the decision to take: the noise of hero
wavelengths against the bias and memory of bands, and whether the RGB coatings' Y error on an LED matters to you.
And `roadmap/LIGHT_MODEL.md`: whether the Optical features block and its order are what you want.

## 0.82.0 — 2026-11-03

**Scatter inside a material: milky glass, whose thickness shows.** Two new material fields, *scatter distance* (the
mean free path between scatterings, in mm whatever the scene's unit, as the colour depth) and *scatter forward*
(Henyey-Greenstein's g), make the volume itself scatter. A thick part is then milkier than a thin one: milky or opal
glass by the block, a light guide's diffusing body. Haze (0.81.0) scatters at the faces whatever the thickness; this
scatters inside.
- **Each scattering is a step of the march**, not a bounce, so a dense, thick part may need more Max Iterations to
  read its full brightness.
- **A beam is seen inside it: the photon map in the volume.** A collimated beam through slightly milky acrylic shows
  its track, as a laser's does. Photons are stored where they scatter in the glass, and a camera ray gathers them
  where it first scatters. Light sampling cannot reach inside smooth glass, so this is how that light reaches the
  picture; with the photon map off it is found only by chance (and a collimated beam not at all). Like the surface
  map, it starts a little soft and sharpens as samples come in. It needs two storage buffers more in the march; desktop
  adapters usually offer 16 a stage (tinywebgpu's note, not checked here), and on one with only the spec's 8 the beam
  stays unseen.
- **The Optics page's rays walk it too**, through the same march. No test runs that page with it yet.
- **Only a scene with a scattering material compiles the walk**; every other scene's march is the text it was.

The library gains *milky glass (scatters inside)*: a free path of 3 mm, g 0.7. Scene format 26; files of 25 open as
they rendered, with a clear volume.

**What changes for existing scenes:** a medium's absorption is now kept in f16, beside its scattering, because the
ray had no room for more. A colour depth's exp(-mu L) moves by at most 3e-4 over 10 m. Every kernel's text changed with
it.

**Checked without a GPU and on Dawn over lavapipe, not on hardware:**
- A walk in JS through an index-matched slab is held to Beer-Lambert, to energy and to the diffusion regime. The
  march's own walk passes what it passes at three depths.
- Milky spheres vanish in the furnace, with light sampling on and off.
- A floor lit through a milky slab reads one mean by the camera's own paths, the sun's photons and the photon map.

**What to look at:**
- A collimated beam (a builder light set to collimated) through a thin sheet of slightly milky glass, seen from the
  side, the photon map on: the beam's track should show inside the glass and sharpen with samples.
- The library's *milky glass* as a thin sheet and a thick block side by side: the thin one should show what lies behind
  it, the thick one glow.
- On the Optics page, the light guide example with a scatter distance.

**The photon map's keep is planned on the GPU, from the sample before.** When a sample's photons ask for more stores
than the map holds, it keeps a share of them, planned from what the sample before stored. The host planned it from a
readback. RT.step, which the Tests panel's image rows sample with, records every sample before the first readback
lands, so every sample of such a row ran on the first guess, a surface's two stores a photon.
- **Inside milky glass**, where a photon stores at every collision, every sample overflowed: `volume-map` read 0.546 on
  the user's card.
- **With a medium's higher guess** (256 a photon) it read 1.01, but on a map 30x too sparse: kept 0.00082 at the 64th
  sample.

A one-thread kernel now plans the keep at each sample's start, from the count still in the map's heads. The host hands
over only the first guess, for a fresh map. This holds for the surface map too, in any row the Tests panel samples. The
`volume-map` row pins the map's radius and capacity, and shows the map's columns: records, dropped, samples over, cut,
kept and radius.

**Measured on the user's Ampere:** `volume-light` agreed on three presses (within 0.25 %). `volume-map` read 1.0006 at
94a1903 (880 × 896), with the map at 0.85 of its room, kept 0.032, and nothing dropped or cut.

**The photon map has a radius of its own inside glass.** It is under Render settings › Light sources › Photon map,
*radius inside glass (pixels)*, with the developer settings shown. It defaults to 10 pixels, where the surface's is 3.
- **Why:** a gather inside glass finds what lies in a sphere, so what it finds goes as the radius cubed. At the
  surface's radius it found about 0.01 records on the bench's milky sheet, and a beam's track was grainy.
- **Its own grid:** the photons stored inside glass go on a grid of their own, and the radius shrinks over samples as a
  volume shrinks.
- **On Dawn:** twice the surface's radius read the same mean, and the spread across a lit slab's face fell from 0.172 to
  0.068.
- **The limit:** near the glass's own faces a large radius reads dark. The sphere sticks out of the glass and is divided
  as if whole, so keep the radius well under the glass's thickness.

**An image row in Tests waits for the kernels its settings ask for**, as a timing row did. Switching the photon map in a
scene that scatters builds every kernel again. The row's samples were refused while that ran ("trace while the scene's
pipelines are being built"), and a second press worked. The map's columns are read once the row's samples are done, not
from the first sample.

**What to look at:** the beam's track through slightly milky glass, the photon map on: smoother than before, and
sharpening as samples come in. If it is still grainy, raise the radius inside glass; if the glass reads dark near its
faces, lower it. Press `volume` and `volume-map` in Tests and paste them back: `volume-map` now gathers inside glass
at 10 pixels (its `r glass mm` column). `sppm` and `dichroics` take the same plan for the keep.

**A scene can hold a script: JavaScript that drives the scene and reads what it measures.** View › Script opens its
panel: an editor with JavaScript's colours and line numbers (an error's line marked), ▶ Run (Ctrl Enter), ■ Stop, Examples… and what the script prints. The script is the scene's, saved
with it and in its file (`script` in the document, outside the undo history as the view and the timeline are; no
format version change). It never runs on its own -- not when a scene is opened, shown or loaded -- because a scene is a
file people pass around and a script has the page's whole reach. What it is handed (tools/scriptapi.js): a setting as a
variable (`const pos = param(path)`: `pos.value = [1, 2, 4]`, `pos[0]`, `pos.z = 4`, a number in arithmetic as itself --
dragged in from the Parameters panel by its name, as that line on an empty line or the call inside code), every setting
by its path (`params.list`, `get`, `set`, `apply`, the animated ones alone; a mistyped path an error naming what is near;
`settled()` waits out a compile), the camera and the exposure, the live picture's samples and readings
(`picture.wait`, `measure`, `region`), `render()` into the Darkroom and `.save()` in any of its formats with the view's
look, the Darkroom's or settings of its own, the Analysis pane's run (`optics.run`, shown in the pane and the charts as
▶ Run's) and the numbers its charts show (I max, intensity in a direction, beam and field angles, flux in a cone, a
detector's illuminance map with its uniformity and encircled flux, the far field on a plane), files saved as CSV, JSON
or text. Five examples: settings read and written, a generative series of renders, the analysis's numbers, a lens's
setting searched by golden section for the highest peak, a turntable. **? Reference** in the panel opens every function a script can call beside the editor -- what each does and gives back, how
the analysis's numbers are made and how far to trust them, an example each that **insert** puts in at the caret -- and
the same text is Help › Reference › Script functions (help/reference.mjs writes it from tools/scriptref.js; a function
without words fails the test). Help › Scripts is the overview.

The Parameters panel's rows have a ⧉ that copies the path (right-clicking did, unseen).

**What to look at:** View › Script. Drag a setting's name from the Parameters panel onto an empty line and into
`const r = `. Open ? Reference, search "beam", insert an example. The colours should sit exactly under the caret, scrolling included. Run each example on a scene of yours -- the generative one needs a few settings
flagged animated (★) with a range; the lens one a setting flagged or its path typed, and a light. A render should show
in the Darkroom and download; an analysis should fill the pane and the charts as ▶ Run does, and the numbers the
script prints should be the ones the cards show. ■ Stop during a render or an analysis should end it.

## 0.81.0 — 2026-11-02

**Haze on any transmissive material, and light through frosted glass found by light sampling and the lights' rays
instead of by chance** (`roadmap/DIFFUSERS.md`). Three changes:
- **Rough glass's transmission is evaluated, not only sampled.** Two estimators can now follow light through a frosted
  face, in Standard and High. Light sampling aims through the face a path leaves glass by. A photon in glass connects
  out to the camera through the face it leaves by. Anisotropic rough glass too, so an elliptical diffuser is a
  material's own roughness and anisotropy.
- **Transmission and haze.** Transmission is how much passes through. The new field **haze** is how much of that is
  diffused, spread evenly on the far side, instead of going straight: a datasheet's haze (ASTM D1003). Roughness
  stays the narrow blur.
  - Clear acrylic with a veil is transmission 1, haze 0.06.
  - An opal diffuser, paper or a lampshade is haze 1.
  - Each face a ray crosses scatters it.
- **A face that both refracts and diffuses is now right when seen from inside.** This covers hazy glass, and any
  transmission between 0 and 1. From inside the glass, light used to get through where total internal reflection
  forbids it: a hazy glass sphere read 1.23 in the furnace with light sampling and 0.92 without. Light diffused into
  the glass past the critical angle was also never let out. Now it reads 1.

In Draft, Sketch and the Optics view all of it is followed as frosted glass always was. The Optics page's ray trace
samples it as it samples any material.

The library gains:
- *opal diffuser (50 %)*;
- *hazy acrylic (10 % haze)*: haze 0.059 a face, from a walk of the sheet;
- *diffuser film 10° (frosted polycarbonate)*, a thin sheet of rough glass whose roughness, 0.36, spreads a ray
  head-on by about 10° FWHM.

Scene format 25; files of 24 open as they rendered.

**What changes for existing scenes:**
- **Frosted glass** (roughness from 0.224 up) now counts as a diffuse bounce for Max Diffuse Bounces, as gloss always
  has: with a low cap, what lies behind frosted glass gets darker.
- **A material with transmission between 0 and 1** (half glass, half a diffuse body) renders differently where it is
  seen from inside: before, it gained light there.
- **Material2 is 112 bytes**, so a sample holds about 3 % fewer rays a batch (2.10 M where it held 2.16 M), which only
  shows as an extra batch on very large pictures with photons.

**Checked without a GPU and on Dawn over lavapipe, and pressed on an Ampere card** (`furnace-beyond` 14 of 14,
`transmission-parity` 16 of 16):
- The lobes' value, density and draw agree with each other, anisotropic too.
- A slab with one frosted, opal, anisotropically frosted or hazy face, seen from below under the sun, reads the same
  with light sampling and the photons on or off, each way round.
- Opal and hazy-glass spheres vanish in the furnace. Hazy glass needs 2000 march steps for that: light trapped past
  the critical angle walks long, and at the default 400 a smooth hazy sphere reads 0.992.

**What to look at:**
- In Standard, an LED (a builder light) behind a frosted cover, an opal sheet and the library's 10° film:
  - they should show the same brightness as before, with far less noise at equal samples;
  - in Draft they should look as they always did.
- The library's *hazy acrylic* over a checkerboard: the checks should stay sharp under a faint veil.
  - Haze 0.2 and 0.5 should be milkier but still show an image.
  - Haze 1 is an opal.

Press `light-vs-emitter` (its frosted and opal diffuser pairs) in Tests and paste it back. The investigation behind this is in
`roadmap/DIFFUSERS.md`, with what was decided and measured while it was built. It also says why a diffuser film of its
own was built and taken out again, and why translucency became haze.

**The live rays no longer switch themselves off when the scene is rebuilt.** The rays' loop stopped at the first trace
that failed, and a trace can fail for a moment whenever the scene is rebuilt under it: the renderer puts the new scene
in before its values are ready, and every structural edit opens that window -- so does the background bake, once the
edits stand still. The rays now do what the Live analysis already did: nothing is traced while a scene is being built,
a trace that fails with the scene swapped or a build begun under it is let go, and only a failure with the scene as it
was switches the rays off, saying why in the status line (`rays stopped: ...`).

**What to look at:** switch the rays on (the view's analysis drawer, RAYS) and edit the scene -- add or delete a
shape, change a group's join, then stop and let the bake swap in. The rays should stay on throughout. If they still
switch off, the status line under the run bar says `rays stopped:` and the reason: that message is the next clue.

**A large render no longer loses the GPU by cutting its work by the frame's average.** A 3840 x 2160 render in the
Darkroom lost its device after a few batches (`DXGI_ERROR_DEVICE_HUNG`, Windows' two-second watchdog). The engine cuts
a heavy frame into submissions of about 150 ms, sized by the last frame's time spread evenly over its batches and its
wavefront iterations. Neither is even: a batch of camera rays is a band of the picture, and the band holding the object
costs several times the band of sky; and inside a batch the first iterations carry nearly all the rays. Offscreen,
nothing slices a sample, so at 4K the batches are as large as the ray buffer allows. The first two samples of a render
are cut every iteration (untimed, and the second recorded before the first is done), so the third is the first one cut
by the average, which matches "after a few". That is the inferred cause: nobody has measured a submission's time
on the card. Now every submission is timed by its own done, and the longest one in the last frame of the same shape
caps the next frame's cut at its iterations x 150 ms / its time, never below one iteration. The cap can only make cuts
finer than the old rule, so a scene the old rule already cut safely is unchanged, and a fast frame measured whole
stays whole. `RT.hud.submitMs` is the longest submission of the last timed frame, and `RT.hud.submissions` how many
that frame made. One iteration of one batch that runs past two seconds would still be lost: the cut cannot go finer
than that.

**What to look at:** the same render again, 3840 x 2160 in the Darkroom, with the same scene and samples. It should
finish. While it runs, type `RT.hud.submitMs` and `RT.hud.splitEvery` in the console and paste back what they say.
A `submitMs` near or over 1000 with `splitEvery` 1 means one iteration of a band is close to the limit by itself. The
next fix would then be smaller batches, not finer cuts. The live view should feel the same as before.

**Pick focus: the lens focused on what is under the mouse.** The Camera popover (⌖▾) has a *Pick focus* button
under the lens's numbers. Clicked, the popover closes and the cursor becomes a cross over the picture; a press on the
picture focuses the lens on the surface under it -- the focus plane is put through the picked point, so it is sharp
wherever it is in the picture -- and while the button is held the focus follows the mouse over the surfaces. Let go,
it stays focused there and the mode is over. The press is the focus's alone: the camera does not turn, nothing is
selected, no measuring pin is placed. A press on the sky leaves the focus as it was; Esc or a press anywhere else
cancels. The button is there only for a perspective camera (an orthographic one has no lens).
`lib/pathtracer/focuspick.js`; headless-checked by `lib/pathtracer/test/focuspick.check.mjs`.

**What to look at:** a scene with depth, *Depth of field* for one, with the aperture above 0 (focus has no visible
effect at 0). ⌖▾ › *Pick focus*, then press on a near pawn, drag to a far one and back while holding, and let go:
the sharp band should follow the mouse and stay where it was released. Then check a plain drag orbits as before, and
that with the Measure tool's pin or ruler on, the focus press placed no pin.

**The *preview* marks taken off what the user has confirmed works.** The user went through the README's list of
features marked *preview* (built and tested without a GPU, not yet confirmed on real hardware) and said every one
works on their hardware but the Zemax ray files, not yet tried. Those features are unmarked now in the README and on
the front page, and their rows in `FEATURES.md` say **in use** with the date, their earlier status kept after it. The
Zemax ray files keep their mark everywhere.

**What to look at:** the README and the front page: *preview* only beside the Zemax ray files and in the legend.

**Opening another project in the Project panel stays in the panel.** Until now a click on a project switched straight
to the viewport and compiled the scene it was last left on -- seconds spent on a scene that may not be the one wanted.
Now the panel shows the project's scenes and compiles nothing; a click on a scene card compiles that one and brings the
picture back. Bringing the picture back without choosing (the Viewport tab, or *Back to …*) compiles the scene the
project was left on, and so does opening a project while the viewport is in view beside the panel. A scene that will
not compile leaves the empty scene, as before, rather than the last project's picture.

**What to look at:** in the Project panel, click another project: the panel should stay, its scene cards shown, the one
it was left on marked *not compiled yet*. Click a different scene: it compiles and the viewport comes forward. Open a
project again and click the Viewport tab instead: its last scene compiles.

## 0.80.0 — 2026-10-27

**shadytracer.com has a front page, and the app moved to `app.html`.** `/` was the app itself, which told a search
engine little and a new visitor less. It is now a page that says what ShadyTracer is: a button to the app, what it does
with the README's pictures, a section for lighting and optics design, the checks against known answers, the tutorial,
open source, and the questions people ask (what it needs, where work is kept, whether anything is uploaded), with the
README's ✓ and *preview* marks kept. It is static, dark like the app, and works without JavaScript; under its button a
line says whether this browser can run it, asked as the app asks. The app is `app.html` in the same folder, kept out
of search results, with Help › ShadyTracer homepage back to the front page. Projects are kept per site, not per page,
so nothing saved is lost. A link of the old kind, `/?safe` or `/?s=2048`, still opens the app; a shared link's
`?utm_source=` stays on the front page.

**Who makes it, and why**, just under the first picture, short and in the author's words: the lighting industry
(Philips Lighting, Lumileds, Invisua Lighting), Keuper Innovations and code+wood; the ray tracer they always wanted,
started on TinyWebGPU; how it is made -- the foundations by hand, finished with Claude Code under their direction -- and why it can be trusted: what checks it; and what a tip pays for. The bar's About goes there.

**The README's screenshots are JPEGs**, quality 85, under the same names: 16.0 MB for the nine as PNGs, 3.6 MB now,
the largest about 600 KB. The front page shows these same files, so a screenshot retaken is retaken for both.
`docs/screenshots/README.md` gives the command for a new one, and `test/seo.test.mjs` fails a PNG left there, a file
over 1 MB, and a picture whose size the front page no longer gives right.

**What to look at:** shadytracer.com/ shows the front page, and *Open ShadyTracer* opens the app with your projects
as you left them; the app starts as before at `app.html`; Help › ShadyTracer homepage opens the front page in a new
tab; the README's pictures on GitHub look as before. Once released, Search Console's URL inspection of `/` shows the
front page's text.

**The tutorial opens in its Minimal style, dark.** A reader who has chosen nothing sees *Minimal* on a dark page,
whatever their system's light or dark setting; until now it was the *Lab notebook*, light or dark as the system asked.
A style or theme chosen in the tutorial's bar is kept, as before, and wins. The defaults are named once, in
`tutorial/kit/styles.js`.

**What to look at:** open the tutorial in a private window (nothing chosen yet): Minimal, dark, on every page. Choose
another style or Light in the bar, reload: your choice stays.

## 0.79.1 — 2026-10-27

**The site says what it is to a search engine and a shared link.** The page's head has a real title, a description,
its canonical address, an icon, an Open Graph card (`docs/screenshots/social.jpg`, the hero shot cut to 1200 × 630)
and JSON-LD naming it a free web application. `#container` starts with a short introduction -- what ShadyTracer
does, the tutorial and the code linked -- which a crawler reads, since it has no WebGPU, and which is taken away
just before the window is built. A browser without WebGPU, or with WebGPU and no adapter (a headless one, a card
switched off), now stays on that introduction and says why, where the window used to be built and then left without a
picture. `robots.txt` and `sitemap.xml` are new: the sitemap lists
the app and every tutorial page, and each tutorial page has a description, a chapter's its line in the contents.
`test/seo.test.mjs` holds the page, the sitemap, the descriptions and robots.txt together.

**What to look at:** open the page: the introduction shows on the dark background while the modules load, then the
window as before; the tab title is the version as before, the tab icon new. In a browser without WebGPU, or with
hardware acceleration switched off, the introduction stays, with the reason in amber. Once deployed: a link to
shadytracer.com pasted into a chat shows the card, and Google Search Console can be given the sitemap.

## 0.79.0 — 2026-10-26

**A node inside an array is measured as one copy, not as all of them.** The boxes the culling uses are measured by
sampling, at a grid of points, which object's surface is nearest. Every copy of an object has the same tag, and each
point was put into the object's frame through its first copy. So a node inside an array was measured as all its copies
at once, and its group then put that box at every copy again:
- In Tests › Benchmarks › lightarray's ring of 16 rows of 16 lights, a 4 cm light measured 2.22 × 2.22 m. The ring's
  culling box measured 5.25 m across, where the ring is 2.2 m.
- Too big, never too small: nothing was cut off, but arrays were culled late.

Now the pick copy of the scene keeps which copy it is walking (`XF_COPY`, in codegen's copies loop and in the data
walk's ARRAY records), and the tag field returns it with each tag. `builder/boxes.js` puts each point into its own
copy's frame.
- The same light now measures 0.133 m, and the ring's box 2.44 m (2.20 m estimated).
- Where the copy number cannot be believed, a point goes through the first copy, as before. That happens when it says
  another count of arrays than the node is inside, or when the copies multiply past a u32.

The tag field is four words a point instead of two, read by one function (`core/field.js` `tagSample`) where the page
and five GPU tests each had their own. `builder/test/boxes.test.mjs` measures a ring of rows of beads with a sampler that
draws every copy. `builder/test/arraywindow.gpu.mjs` checks on Dawn that the pick copy names each face of the bench's
ring by its own copy, codegen and as data. The golden shaders: `scenes/parametric-part.json`'s pick texts, the one
document with an array.

**What to look at:**
- **Any scene with copies:** nothing should look different. Turn on the bounds overlay and select something inside an
  array: its box should be one copy's, not the whole array's.
- **Tests › Benchmarks › lightarray:** rows 5 and 6 (the window off) may be a little faster, their culling boxes being
  the array's true size now.

**A row or a ring of copies costs about what its nearest copies cost.** Measured on the user's Pascal card (Tests ›
Benchmarks › lightarray, f4a2a57): 256 copies of a small light in a ring of rows took 119.8 ms a sample, against 389.4
with every copy walked, and a row of 16 marched as 16 lights placed by hand do. Every copy of an array used to be
evaluated at every step of every ray. Measured on the user's Ampere card (Tests › Benchmarks › lightarray, 213642c): a floor under
256 copies of one small light took 465 ms of march and 160 ms of occlusion a sample, against 12 and 8 ms for one light.
Light sampling's pick of a face stayed flat at 20 ms, so the copies were the whole cost.

Now a group's copies that form a **row** (evenly spaced, each turned and scaled alike) or a **ring** (evenly turned about
the group's x, y or z axis) are evaluated only near the copy closest to the point (`builder/arrays.js`):
- Every other copy is bounded by its content's measured box:
  - a row's copy by the box's own distance, which grows each way from the nearest copy;
  - a ring's by the sphere round the box, and never below the ring-shaped band about the axis that every copy lies in.
- The nearest such bound stands in for all of them, as a skipped culling box does.
- Near a surface the picture's distances are exact. Elsewhere they are a lower bound, safe to march by.
- Any other list of copies is drawn as before. So is an array inside a joining group or under group code, and one
  whose box is not measured yet.
- A copies edit that turns a row or a ring into another shape compiles again. One that keeps it is live, as before.

**The first version of the window was slower, for two reasons, both fixed before the measurement above:**
- **Measured on the user's Pascal card (a81cac9):** the ring of 256 marched in 1007.5 ms a sample with the window,
  against 281.0 with it off.
- **Each step cost more.** The loop fetched each copy through a switch on a number that differs from pixel to pixel, and
  a GPU runs such a switch's cases one after another.
  - Measured at c9577ae: bench row 7, every copy fetched that way, marched in 399.6 ms against row 6's 279.3.
  - Now a window's copy is worked out from the first copy by the pattern (`arrays.js` `arrCopy`): moved along the row,
    or turned round the ring. It is the stored copy to f32's precision.
  - Measured: row 4 went from 1007.5 ms of march to 740.0.
- **The rays took more steps.**
  - At c9577ae only 34% of row 4's rays finished in the first 32-step march pass, against 77% of row 6's.
  - The cause: the bench's measured boxes held every copy of a node in an array (the change note
    `array-boxes-per-copy.md`), and the window bounded each copy by a sphere round such a box.
  - Counted on lavapipe with boxes measured as the bench measures them (`builder/test/arraywindow.gpu.mjs`, which now
    holds the count): 47.1 steps a camera ray with the window against 21.9.
  - With each copy measured as one, 32.1 against 21.4. With the box-shaped bounds above as well, 29.6 against 21.4
    (codegen) and 32.8 against 30.4 (as data); the row about 1.0 either way.
  - Inferred, not measured: what is left is the sphere round a ring's copy inside the lights' own plane, where the
    band says nothing. A bound by the angle about the axis would be the next step.

The bench gains three rows: rows 2 and 4 with the window off, and row 7, the ring's every copy fetched through the
switch from the window's first copy, which says what the switch costs. The test of the window is
`builder/test/arraywindow.gpu.mjs`. The Parametric part example's golden shader was refrozen: its heatsink fins are a
row of 9.

**What to look at:**
- **Tests › Benchmarks › lightarray:**
  - Row 4 (16 × 16 in a ring of rows) against row 6 (the same, window off) says what the window saves on your card:
    119.8 against 389.4 ms a sample on Pascal at f4a2a57.
  - Row 7 against row 6 is what the switch cost the first version (321.7 against 269.7 ms of march at f4a2a57).
- **The pictures:** any arrayed scene should look as it did, its copies never clipped or missing. Look at the
  Parametric part example's fins, the LED ring, and a row of lights seen close.
- **A copy moved off a row:** in the group's copies box, change one copy's place by hand. The scene recompiles and every
  copy is drawn.

**Help › Reference › Functions for code lists every function a code block can call.** An object's, a group's or a
material's code, and the scene's functions, are all compiled after the same library, and nothing listed what is in
it. The new page has each function's signature and what it does: putting a shape into the scene (`add_new`, `fold`,
`warp`, `foldRelief`), the joins (`csgUnion` and the older ones, with why `csgUnion` is the one to use), the shapes
with an exact normal (`Nsphere`, `NboxRounded`, `Nlens`, ...) and those with a distance only (`sd...`), the 2D pieces
the shapes of revolution are built from, noise, units, the material helpers, and what a scene with an outline or a
path makes for it (`extrude`, `revolve`, `tube`, `sweep`). Each says which built-in shapes and modifiers use it, and
whether it is exact or a bound where its code says. The page also has what each kind of block has in scope, and the
words the page rewrites before compiling, so a variable called `X` (which becomes `vec4<f32>`) is no longer a
mystery. The comments a new block starts with point to it, and every code box in Properties has a **Functions you
can call…** button under *Apply code* that opens Help at the page: at the material helpers for a material's code, at
the noise for a relief's, at the top for the rest.

Each function is a card of its own in the Help panel: its signature on a line of its own, the name in gold and the
types in green, what it does under it, and what uses it quieter still (`help/markdown.js`: a list item of a code span
and ` -- ` words; on GitHub the page is still a list).

The signatures are read from the shader library itself (`help/reference.mjs`), so the page cannot disagree with the
code, and `help/test/coverage.test.mjs` fails on a function the page names that the library no longer has, and on a
shape or join added to the library without words.

**What to look at:** Help (F1) › Reference › *Functions for code*: the page reads, its links work (to *Parameters and
code*, the Shapes and Modifiers pages, and the WGSL standard's list of built-ins). A new code node, group code,
material code and the scene's functions each start with a comment line naming the page. In each of those code boxes,
and a relief's, **Functions you can call…** opens the Help panel at the page, a material's at *Materials* and a
relief's at *Noise*, the Help panel opened (floating) if it was closed. Scrolling the page, each function should be
easy to pick out: a card, its name in gold.

**The Darkroom saves the light itself: OpenEXR, Radiance HDR and PFM, and the developed picture as 16-bit PNG, JPEG or
WebP.** The kept render is luminance in cd/m², and until now it could leave the page only through an exposure, a tone
curve and 8 bits. The Save box has a **format**:
- **PNG 8-bit** as before, now saying in the file how it was made (the build, the size, the samples, the develop
  settings, as text chunks);
- **PNG 16-bit**, the develop pass drawn at full size in float strip by strip (`develop.js` `developedRows`) and written
  at 16 bits, so a steep curve no longer bands in the file;
- **JPEG** and **WebP**, with a quality;
- **OpenEXR**, the light as the renderer made it (`develop.js` `lightRows`, `lib/pathtracer/darkroom/export/exr.js`):
  **absolute cd/m² in float32** by default, the sun and colours outside the gamut kept, or **exposed** (1.0 = white,
  half float if you like); Rec.709 chromaticities and `whiteLuminance` in the header, so a reader that honours it gets
  the renderer's numbers either way; ZIP-compressed;
- **Radiance HDR**, in Radiance's own units (cd/m² ÷ 179) with its Rec.709 `PRIMARIES`, clipped into the display gamut
  (RGBE holds no negative);
- **PFM**, the floats and nothing else.

The light formats carry no tone curve, grading or overlay, which the line under the format says, with what the file
will hold and how large it can be. A render of the illuminance view is saved as lux (×π, as the display shows it). An
export reads the picture back in strips of about 16 MB with its progress in the status and over the picture, so an 8K
EXR does not hold half a gigabyte twice over. Every writer is checked against a reader written in its test from the
format's specification (`lib/pathtracer/test/export.test.mjs`), and against ffmpeg where it is installed.

**What to look at:** Save picture… → Render → Save, each format in turn. Open the EXR in your own tools (Photoshop,
Affinity, Blender, DJV, or `exrheader`/`oiiotool`) and compare a pixel's value with the Darkroom's cd/m² readout at the
same place. The HDR and PFM open. A smooth gradient with a steep curve: banding in the 8-bit PNG, none in the 16-bit. A 4K
or 8K EXR finishes, its rows counting up. The file's text: the build and settings in the PNG's properties.

**The Darkroom's finishing tools and its recipe: output gamma, Levels, a Curves editor, colour wheels, vignette, grain
and dither; undo and redo, copy and paste, presets, and settings read back from a saved picture.** After the tone curve,
the picture now goes through these, in this order:
- an **output** transfer: sRGB as before, gamma 2.2, gamma 2.4 or linear;
- **Levels**: input black and white, a gamma for the midtones, output black and white;
- **Curves**: master, then red, green and blue, each drawn by hand in the side column. A click adds a point, a drag
  moves it, a double-click or a drag out of the square takes it away. **Luminance** puts the master curve on brightness
  alone, so colours keep their hue. The curves are monotone cubics (Fritsch–Carlson), so a curve never swings past its
  points (`lib/pathtracer/darkroom/curves.js`, `curveeditor.js`);
- **Colour wheels**: lift, gamma and gain (shadows, midtones, highlights). Drag a disc's dot towards a colour to tint
  that part of the picture, and use a slider each for its brightness. They are applied as an ASC CDL
  (`darkroom/wheels.js`, `grade.js` `cdlFromWheels`);
- the old contrast, saturation and brightness, unchanged;
- **Finish**: a **vignette** on the light, darkening or brightening towards the corners as a lens does (its strength
  in stops, where it starts, how round); **grain**, fixed to the picture's pixels so it is the same in every preview and
  save; and **dither** for the 8-bit files, against banding (off by default; never in the 16-bit PNG).

**The recipe** (`darkroom/recipe.js`):
- **Undo** and **Redo** for the look: the buttons, or Ctrl+Z and Ctrl+Y while the Darkroom has focus. The scene's own
  undo is left alone.
- **Copy** and **Paste** of the settings.
- **Presets** kept in this browser: apply one, save as, delete.
- **From a picture…**: the settings a PNG the Darkroom saved was developed with, read back out of the file.

An untouched develop is still the view's picture to the bit, held on Dawn with the new code in place. Each stage is
held to its JavaScript twin, and the grain and dither are held to the same hash as their twin's
(`lib/pathtracer/test/develop.gpu.mjs`).

**What to look at:** Levels' gamma on a flat picture. An S-curve, then Luminance, on a saturated one. A blue lift and a
warm gain on the same picture. A vignette at −1 stop. Grain at 100 %. Dither on a smooth gradient with a steep curve, in
an 8-bit PNG. Undo and redo after several changes; Ctrl+Z in the Darkroom does not undo the scene. A preset saved,
another look made, the preset applied. A PNG saved, every setting changed, then From a picture… with that PNG. An
untouched save as before.

**The Darkroom's tools that work on the light: white balance with an eyedropper, a spot meter, channel gains, a tone
equaliser, saturation, vibrance and hue, and an adjustable filmic curve.** The grading the Darkroom had acts on the
encoded picture, after the tone curve has decided what is white. These act on the light before it, as a camera's raw
tools do (`lib/pathtracer/darkroom/grade.js` says why, and is their JavaScript twin). The Develop box is now a column of
boxes in the order the picture is made:
- **Exposure**: EV, Meter, and **Spot meter**. Click the picture, and a 9 × 9 patch there becomes middle grey.
- **White balance**: the white's temperature and tint, which a Bradford adaptation takes to D65, so a warm lamp's
  scene is neutralised by setting the white to the lamp's temperature. **Pick a white**: click a surface that should
  be white or grey. Red, green and blue gains.
- **Tone**: the curve, now with a new **Hable, adjustable** (its white point, toe and shoulder; at its defaults it is
  the Hable curve). Below it, a **tone equaliser**: a gain in stops for each band of light from 7 stops below white to
  white, which lifts shadows or holds highlights without shifting hues.
- **Colour**: saturation, vibrance (it raises dull colours and leaves vivid ones alone) and hue, in Oklab.
- **Grading**: contrast, saturation and brightness as before.

Each box has a Reset. An untouched develop is still the view's picture to the bit: with every tool at its identity,
the develop pass runs the display's own per-pixel function. The new path at identity was held to it byte for byte on
Dawn, and each stage to its JavaScript twin (`lib/pathtracer/test/develop.gpu.mjs`). The histogram counts what the
tools make. Before and Split compare with the picture untouched. The EXR, HDR and PFM exports are still the light as
rendered, without these tools.

**What to look at:** a scene under a warm lamp. Pick a white on a wall: the cast goes, and Split shows before and after.
The spot meter on a face or a wall. The equaliser's −5 and −6 EV raised: shadows open, highlights stay. Vibrance against
saturation on a picture with both dull and vivid colours. The adjustable curve at its defaults against Hable, then its
shoulder moved. An untouched save as before.

**Save picture is the Darkroom: a tab beside the picture, the render shown as large as the tab.** File › Save picture…
used to open a floating panel whose preview was at most 320 pixels high, so a 4K render's noise, a firefly or a soft
edge could not be seen before the file was written. It now opens a tab in the viewport's place
(`lib/pathtracer/darkroom/viewer.js`): the kept render fills it, with Fit, 100 % (one picture pixel on one screen pixel,
drawn as a square, not blurred) and anything from 1/32 to 64 times, zoomed about the cursor by the wheel, moved by
dragging, double-click for 100 % and back; the keys 0, 1, 2, + and − and the arrows. **Before** (held, or `\`) shows the
picture as the view showed it, **Split** shows it left of a line you drag; **Clipping** stripes what is white in red and
black in blue; under the cursor, the pixel's place and its light in cd/m². The develop pass is told which part of the
picture to draw by four numbers (`rendertoscreen.js` `develop_prog`'s `view`), and a save and a scene's card still pass
the whole picture: run on Dawn, a save is byte for byte what the pass drew before (`lib/pathtracer/test/develop.gpu.mjs`).
Beside the picture, three boxes: **Render** (size, samples, Render, Abort), **Develop** (with a histogram of what a save
writes on top, counted on the GPU by `develop_histogram_prog`, and how much is at white and at black) and **Save**. While
the Darkroom covers the picture the live view is held, so the two do not share the GPU; a Darkroom floated beside the
picture, from a layout saved before, leaves it running. The rest of the editor -- export as EXR and HDR, white balance,
curves, levels -- is planned in `roadmap/DARKROOM.md`.

**What to look at:** File › Save picture… opens a tab beside Viewport. Render a picture: it appears fitted. Wheel over a
detail: it stays under the cursor. 400 %: the pixels are squares. Drag to move, double-click, the keys. Hold Before or `\`;
Split and drag its line. Clipping on a picture with a blown sky. The readout's cd/m² against the view's own readout. The
histogram moving with EV. A saved PNG as before. And whether the Develop sliders feel smoother now that the live view
waits while the Darkroom is in front.

**The page started whole again: the Darkroom's colour wheels no longer throw when made out of sight.** The page makes the
wheels at its start, in a Darkroom not yet shown, where a disc is 0 wide; its radius came out negative and `arc()`
threw (`IndexSizeError: The radius provided (-1.5) is negative`). The throw ended `installUI` there, so the Darkroom's
boxes after the wheels (Grading, the recipe and presets) and everything after it (the Developer switch, the boxes' visibility, the Tests menu) were
never made. A disc with no room is now not drawn until it has a size, which its ResizeObserver already waited for.
`darkroomtools.check.mjs` makes the curves editor and the wheels in a host not shown, and draws them once shown.

**What to look at:** no error in the console at the start; the Tests menu, the Developer switch and the Darkroom's
Grading box there; the colour wheels drawn when the Darkroom is first opened.

**A light inside an array is a light at every copy.** Until now a group's copies refused a light ("not drawn more than
once yet"). Now a rectangle, disc or ray-file light inside a group with copies is a whole light at each copy, in the
picture and as an Optics source. Arrays can nest.
- Each copy keeps the light's settings and has **its own flux**: a 10 lm light in 12 copies is 120 lm.
- A group's copies box can now make **a ring** (*Make them a ring*: count, ring radius, about the axis), as well as a
  row. A ring of LEDs is one LED in a ring of copies. The *circular array* modifier is group code, so it still draws no
  light.

How it works:
- Every copy is a face of its own: light sampling, the face table, the scene as data's light table and the photons'
  sources each hold one row per copy, in one order (`builder/lights.js`, *A LIGHT INSIDE ARRAYS*).
- The shader text stays one light's whatever the count: the pick and the total are one line per light, and `lightFace`
  is one case per light listing every copy.
- A hit on any copy is weighed by the light's first face. That is exact because the copies of an array with a light
  in it **share one scale**, which the model now holds: setting copies, adding a light, moving a node and loading a
  scene are all checked.
- An array with a light inside a joining group (CSG) is not drawn, and the Optics page lists the light as skipped
  with the reason. This is not refused, so that a join changed above cannot make a saved scene unreadable.

Also: `roadmap/LIGHT_CONTROL.md` is the investigation of programmable lights, with what this phase does and the next
two phases.
- Phase 2: a colour and intensity per copy.
- Phase 3: emission over angle and position, written as code and baked into a map.

There is a new benchmark, **Tests › Benchmarks › lightarray**: one light against 16 and 256 copies of it at the same
lumens, and 16 copies against the same 16 lights placed by hand.

**What to look at:**
- A row of LEDs: one rectangle light in a group, with *Make it an array: a row of copies* in the group's Properties.
  Every copy should glow and light the floor under it, the same as the same lights placed by hand.
- A ring: the same group, *Make them a ring*. With a ring radius of 0, the copies turn about the group's axis, as the
  circular array's do.
- The Optics page: each copy is a source ("… (copy 3 of 12)"), and the flux in the analysis is the copies' sum.
- Give two copies different scales: the panel refuses it and names the light.
- **Tests › Benchmarks › lightarray:** picking among 256 faces costs nothing measurable. Measured: shade, which holds
  light sampling's pick, read 11.6 ms a sample for one face and for 256 on Pascal (f4a2a57), and 20-21 ms for both on
  Ampere (213642c). What the copies did cost was evaluating every one at every step, which the window of an array
  addresses (`changes/array-window.md`).

**A light's face glows on the face alone, so light sampling off no longer reads a small light brighter than on.**
The face is a sheet of no thickness, and the march calls a point within the surface tolerance a hit, so a ray could
meet a rim around the face, as wide as the tolerance. That rim glowed. Light sampling aims at the face itself, and
MIS gives a small face's glow almost no weight, so the picture with light sampling on was right. With it off, every
path that met the rim counted it. Measured on lavapipe (`builder/test/lightface.gpu.mjs`), a 0.1 x 0.05 m face over a
matte floor against the closed form: light sampling off read 1.05 at the automatic 0.5 mm tolerance and 1.25 at ten
times it, and light sampling on read 1.00 at both. The gap shrank as the face grew (1.02, 1.007, 1.002 at two, four
and eight times the size). That is the 4 % gap a floor under twelve small lights showed with light sampling on
against off. Now the rim takes the back's material: black, or clear for a transparent light. The light's frame is
used, so each copy of a light tests its own face, codegen and the scene as data alike.

**What to look at:** a small rectangle or disc light over a floor, with light sampling on and off (Developer settings):
the pool of light should be equally bright, where before off was brighter by about the tolerance over the face's size.
The face seen directly loses an edge as wide as the tolerance, which should not be visible. In the
`light-vs-emitter` bench, every pair should read 1 and the one pair at the automatic tolerance about 0.82
(finding 7, now the emissive object's own fatness alone).

**The `light-vs-emitter` bench's 30 cm disc pairs run at a 10 um march tolerance**, as its 1 cm pairs did. With the
light exact where the camera sees it, they read 0.990-0.994 at the automatic tolerance (Ampere, 2026-10-23), against
0.995-1.000 before. That was the emissive disc's own excess, passing 0.1 % inside the bench's 1 % floor.

**The march asks the scene for its distance only: 2-35 % less GPU time a sample on five of six bench scenes, the same
picture** (`lib/pathtracer/core/scene_api.js` FOLD_DIST, `wavefront.js` prog_march and prog_surface, THE HIT ITSELF). Most
of a sample is sphere tracing, and every march step asked the scene for its whole answer -- each shape's normal turned
into the world frame, the material, the solid the point is in -- and read one number of it, the distance.
- **Now a step asks only that number.** The march is built against a second `add_new` and `fold` that keep the nearest
  surface's distance and nothing else.
- **The rest is asked once a hit.** The surface kernel asks the scene for the whole hit at the ray the march stopped.
  - It does so on a trip of the loop it already had, so no second copy of the scene is compiled into it.
  - It writes the hit back before the photon map and shade read it.
- **Measured on your Pascal**, Tests › marchdist (`ShadyTracer 0.78.0 · c3be0d6 (ccr-0f3a020a-590jz2) · nvidia pascal`,
  2026-10-25), GPU ms a sample, before → now:

  | scene | march | surface | the whole sample |
  |---|---|---|---|
  | dichroics, its light's photons | 177.8 → 144.0 | 21.1 → 42.0 | 283.7 → 270.9 (−4.5 %) |
  | the Noise library | 70.7 → 58.8 | 18.8 → 24.8 | 144.3 → 138.3 (−4.2 %) |
  | the Menger cubes | 49.6 → 41.2 | 4.8 → 7.4 | 90.6 → 88.7 (−2.1 %) |
  | the showcase | 17.3 → 8.8 | 3.8 → 6.0 | 50.9 → 44.6 (−12.4 %) |
  | the material test | 11.3 → 10.4 | 4.7 → 6.0 | 39.8 → 40.2 (+1 %) |
  | the optics bench | 49.3 → 10.2 | 5.5 → 12.5 | 91.9 → 59.3 (−35.5 %) |

  Its drift row read +1.5 %.
  - **The surface kernel gives back part of the march's saving:** 21 of the 34 ms on dichroics. It now makes the one
    full evaluation the march's last step used to make.
  - **Always on, as you asked:** it was the developer setting March on distance only for that run, and the setting is
    gone. A workspace that saved it has it ignored.
- **The same picture.** You saw it identical. On a software GPU (`builder/test/marchdist.gpu.mjs`):
  - every camera ray ends at the same place in the same steps, bit for bit;
  - the hit the surface kernel writes back is the full march's, field by field;
  - the whole renderer's pictures, with this march and with the full one put in its place, are the same pixel for pixel.
- **What stays the same:** the Optics page's trace keeps the full march, because its shading reads the march's hit
  directly. Shadow rays have an entry of their own.

**What to look at:** your scenes, as ever: nothing in the picture should differ from before, and a heavy scene should
be quicker. The Performance box has one row fewer.

**Shadow rays ask the scene for its distance only, as the march does: the occlusion kernel 8-83 % less GPU time on five
of six bench scenes, the same picture** (`lib/pathtracer/core/wavefront.js` prog_occlude and prog_occlude_emit). Every
shadow-ray step asked the scene for its whole answer and read one number of it, whether anything is in the way.
- **Now a step asks only that number.** The occlusion kernel is built against the same distance-only `fold` the march
  uses.
- **The exception, handled separately.** One shadow ray asks more: one aimed at a glowing surface, when something blocks
  it, takes the emission of what it met.
  - The distance-only kernel cannot answer that. So it marks the ray where it was blocked and leaves it in the queue, in
    the slot it held.
  - A small kernel of its own, holding the whole scene (`occlude_emit`), then asks the material at that ray and adds the
    emission, exactly as before. It runs after every round's preparation and once after the sample's last round.
  - The preparation sizes that kernel at zero when nothing was marked, so a scene with no glowing surfaces pays only
    for the empty dispatches.
- **Measured on your Pascal**, Tests › occludedist (`ShadyTracer 0.78.0 · 64535ad (ccr-0f3a020a-590jz2) · nvidia
  pascal`, 2026-10-25), GPU ms a sample, before → now:

  | scene | occlude (+ occlude_emit) | the whole sample |
  |---|---|---|
  | dichroics, its light's photons | 34.6 → 31.5 + 0.5 | 324.3 → 327.8 |
  | the Noise library | 40.9 → 50.1 + 2.3 | 165.4 → 196.0 |
  | the Menger cubes | 22.6 → 17.4 + 0.3 | 96.2 → 91.0 |
  | the showcase | 6.5 → 3.5 + 1.8 | 51.8 → 48.4 |
  | the material test | 4.9 → 4.1 + 0.2 | 46.7 → 43.5 |
  | the optics bench | 29.3 → 4.7 + 0.2 | 69.2 → 43.1 (−38 %) |

  Its drift row read −1.2 %.
  - **The Noise library's row is not understood.** Everything in its second row was slower, the march included (72.1
    → 87.4), and this change does not touch the march. The likely cause is the card's state during that row, not the
    change, but that is not shown.
  - **The shadow queue looked slower to drain** on the Menger cubes and the Noise library, with more shadow rays cut at
    the end of the sample. The two rows logged different samples: the shadow-ray counts already differed before any
    occlusion ran. On a software GPU both scenes' shadow rays go through every round the same both ways (below).
  - **Always on, as you asked:** it was the developer setting Shadow rays on distance only for that run, and the
    setting is gone, with Tests › occludedist. A workspace that saved it has it ignored.
- **The same picture.** You saw it identical. On a software GPU (`builder/test/occludedist.gpu.mjs`):
  - **The scenes' own shadow rays** (the optics bench as code and as data, the showcase, the material test, dichroics,
    the Noise library, the Menger cubes, Dusty beam), through the full kernel and this one: every deposit bit for bit,
    and every round's queue the same, with as many cut.
  - **Glowing-surface shadow rays at panels by hand**, one panel asking for its own point, also inside a haze box: the
    frame bit for bit.
  - **The whole renderer**, as built and with the full occlusion kernel put in its place: every pixel bit for bit, but 2
    of the showcase's 768 in f32's last place (1.5e-7). That is the same light added in another order: a blocked
    glowing-surface ray's light now lands one round later, among atomic float additions.
  - The march's own test now has the Noise library and the Menger cubes too, bit for bit.
- **Memory and compiling:** one more kernel a scene (16 where there were 15), and 16 bytes.

**What to look at:** your scenes, a glowing surface among them and the Menger cubes: nothing in the picture should
differ, now that there is no switch to compare with. The Performance box has one row fewer, and Tests has no
occludedist.

**The photon map's room grows with the picture, so a large save is no darker than a small one.** The map held a fixed
number of photons (the setting *Photon map: photons*, 2 million by default) whatever the picture's size. A larger
picture sends more photons, one a pixel by default, and the map's gather radius is in pixels, so its disc shrinks too:
at 3840 x 2160 the map kept 21% of its stores (1,700,191 kept, nothing dropped, no gather cut) where 1920 x 1080 kept
about 85%, and each gather found far fewer photons. A 4K save in the Optics view came out visibly darker than the same
scene at 1080p, and right with the setting raised to 16. The keep is exact on average, so the darkening is inferred to be
the noise it brings: bright pixels clip at white and give back less than they took. Now the setting is the room for a
1920 x 1080 picture and a larger one gets room in proportion: 8 million at 4K by default, 352 MB, capped by what one GPU
buffer may hold. Below 1920 x 1080 nothing changes. The room grows as a panel is dragged larger and is given back after
a save larger than the view; Save an image's memory estimate counts it.

**What to look at:** save the same scene at 1920 x 1080 and 3840 x 2160 with the photon map at its default 2 and the same
develop settings: the two should now match in brightness, as they did with 16. Render stats' photon-map line during a 4K
render should say a share near 1080p's rather than 0.21. A large live view (above 1920 x 1080) also gets the larger map:
say if its memory is a problem.

**The Save an image box's width and height stay as typed.** With "match view aspect" on, typing a width set both
sizes climbing a couple of pixels a frame, for ever: each size the box wrote came back from its row a frame later as
if typed, and the width worked out from the height was off by the rounding from the width typed. A row's echo of what
the box last settled is no longer taken for a change. With it off, a height of 1000 became 1001 when the view was an
odd number of pixels high: the rows snap to steps of 2 counted from the value they were made with, which was the view's
own size; they now start even. The rows live in `lib/pathtracer/savesize.js`, driven over the real property table by
`lib/pathtracer/test/savesize.check.mjs`.

**What to look at:** Render › Save an image. With "match view aspect" on, type a width: the height follows once and
both stay put. Turn it off and type 1000 × 1000: it stays 1000 × 1000. "Use the live size" with an odd-sized window
gives the even size next to it.

**A light's rays no longer go dimmer while the photon map runs.** With the photon map on, a sample's photons run first
in batches of their own. Each batch capped its shadow queue at its own ray count. But the queue also carries the
shadow rays the rounds before have not finished, and a light's photons connect to the camera at every surface they land
on. A batch of camera rays and photons together had room to spare, from the camera rays' unused places. A batch of
photons alone had none, and a connection past the cap was dropped with its light. Measured on Dawn over lavapipe, in
the `optics-mode` scene (a 1000 lm point source over a floor) with the map running every sample, the floor seen
directly read 0.94-0.97 of the picture with the map off. With the cap set to what the queue's buffers hold
(`raytrace_main.js`, shadowcap), it reads 1.000 +- 0.005. That this was the user's `optics-mode` full row reading under
the illuminance view at all six sensors in the 0.77.0 and 0.78.0 runs is inferred; the illuminance view is the one mode
the map never runs in.

**The optics trace no longer loses a ray on the last pass.** A ray that was going back to the march on a run's last
pass was written to a buffer nothing read, with nothing tallied. That was a grazing reflection still inside the hit
band of the floor it had left, declined there pass after pass. It is now counted lost, as the march's own flush counts
its rays (`optics/kernels.js` onward). `optics-balance` row 3 read a balance of 2.0e-6 for this, one ray in 400,000. On
Dawn 20 runs in 100 of that row did, and 0 in 100 after.

**The furnace's dichroic-on-every-face rows run at maxbounce 100 and maxiter 6000.** A coating that reflects nearly all
of a channel traps that light inside the sphere, and the furnace's caps cut those paths: maxiter 400 is the march's
steps over a whole path. That cut is what those rows' 0.9976 was (0.9971 in 0.77.0), not the coating. On Dawn the
sphere read 0.9960 at the old pins and 0.9999 +- 0.0006 at the new ones. The beam splitter's few 1e-4 under 1 is
different and stays: rays entering within the surface tolerance of the sphere's rim are trapped by total internal
reflection, and the shortfall moves with the tolerance (the furnace's note).

**Three test rules that failed on noise or on the wrong comparison, from the second 0.78.0 run.**
- **draft-lamps** warms each row up before it counts. The emitter list is found and published first, then the picture
  is cleared (the `clearLearned` block, which no test was using). Each row starts from a fresh list, and a Draft path finds
  the disc only by its seek rays, so the first samples of a Draft row were black. How many depended on timing: 0, 1 or
  2 of the 64 in the user's three runs (each 1/64 = 1.6 %). The lamps-only row's 0.984 against draft was one row's
  start-up against the other's. On Dawn a fresh Draft row read 0.971-0.981 of full and a warmed one 0.9994.
- **optics-colour's two mix rows** trace 250,000 rays a batch instead of 100,000. Each ray picks one LED, and that
  pick's noise alone went past their 0.002 in 7 runs of 40 on Dawn, and none of 40 at 250,000.
- **rr-bias** judges each RR-on row against the RR-off row at its own maxbounce. It judged every row against
  maxbounce 10, so the light past the tenth bounce counted as bias: 0.5 % on the user's scene.

**What to look at:** Tests > furnace: rows 27 and 28 should read about 1.000, and take longer than before. The extra
cost is not measured: 289 wavefront iterations a sample against 54. Tests > optics-mode: the full row should read with
the illuminance-view row at every sensor, x 1 about 1.1 or more. Tests > optics-balance: balance 0 on every row, run as
often as you like. Tests > draft-lamps: draft and lamps only about 1 of full, and the same as each other.
Tests > optics-colour: du'v' under 0.002 on both mix rows nearly every run. In the picture, a scene with lamps and
glass in view: the lamps' light on surfaces seen directly should no longer dim when the photon map wakes, which may
show as a few percent brighter than before.

## 0.78.0 — 2026-10-22

**Dichroics is an example** (File › Examples › Optical design): the user's own scene as they saved it -- two collimated
white light sheets, one 6500 K from the left and one 2830 K from the front, split into their colours by seven dichroic
plates (edges 470 to 680 nm) on a slate floor between two gallery walls, in a dim studio light, seen through an open lens.
It is the first example not made by `scenes/make.mjs`: the script lists it with no function and `made: false`, reads it
for its title and checks it, and never writes it. Its environment was made whole (the sun and sky settings it did not
name, at their defaults, so the scene shown before it leaves nothing in it); nothing else in the file was changed.

**What to look at:** File › Examples › Dichroics opens with the picture the scene was saved with -- the coloured beams on
the floor, the plates out of focus in front -- and opening another example after it leaves no blur behind.

**The Tests panel in groups, a verdict on every row, and the integrating sphere fixed.** The panel was some forty
buttons in the order they were written, and every report was read by eye. Now it is eight folders, each with its own
Run all first: *Light & units*, *Lights & emitters*, *Materials & energy*, *Estimators agree*, *Render modes*, *Optics
trace*, *Speed* and *Benchmarks*. The top Run all runs the first six, every test with a known answer. A test that
measures the scene you have loaded says **(your scene)** on its button.

Every row now reads **PASS**, **CHECK**, **FAIL**, **INFO** or **VOID** (`lib/pathtracer/verdict.js`).
- PASS: within 3σ of its answer (its own error bar) or the allowance its note gives, whichever is wider.
- CHECK: out to 5σ or twice the allowance. Rerun it first.
- FAIL: past that.
- INFO: no answer to hold it to (a speed, a reference row).
- VOID: nothing was measured. `emitters` on a scene with no emitter reads VOID, where it used to show a table of zeros.

The verdict is in the report's last column with the reason, in a line under the header, and in the JSON. A Run all
opens with a summary: one line a test, and every row that did not pass. The allowances are choices, read from each
test's note and from the 0.77.0 run on Pascal, and are tuned from the next run. Replayed through the rules, that run
would have read FAIL on the integrating sphere, on `draft-lamps`' lamps-only row (3% under Draft) and on `optics-mode`'s
x 0.5 sensor two stops down (5σ). It would have read CHECK on the furnace's dichroic coated on every face (0.997) and
on `sppm`'s map rows, whose reference has no error bar.

The integrating sphere in `optics-balance` read 0 because its scene was the furnace's *solid* ball: the source at its
centre sat inside an opaque solid, and no ray met a wall. It is now a hollow shell, material 1 between r = 1 and 1.1
round a cavity of air. The report's columns also widen to their widest number, which a millimetre scene's had run past.

**What to look at:**
- The Tests panel: the eight folders, each Run all, the "(your scene)" marks.
- Optics trace › `optics-balance`: the two integrating-sphere rows should read arrived 5.000 and 2.000, escaped 0, and
  PASS.
- Run all: the summary at the top. Do its FAILs and CHECKs match what you would judge from the numbers? An allowance
  too tight or too loose is the next thing to tune.

## 0.77.0 — 2026-10-21

**A ninth modifier, the circular array: copies of a group's children round its z axis.** In the group's + menu under
Modifiers (and the Library), with two numbers: `count` (1 to 64) and `reach`. The copies are 360 / count degrees
apart, the first where the children are; turn the group for another axis. A child off the axis is drawn `count`
times. A child across the axis, or copies that overlap, become one merged shape: the copies are combined by the
smallest distance in a Hit of their own, a true union, so a ring of overlapping glass is one piece of glass with no
faces inside it.
- **Why every copy is evaluated, and not the point folded into one slice** (polar domain repetition, which
  `roadmap/BUILDER.md` had planned): a fold asks one copy, and a slice narrows to nothing at the axis. A shape across
  the centre came out as a wedge of itself, and a copy crossing a slice's edge lost its tip. So each step asks every
  copy, and costs `count` evaluations of the children (read in the code's loop; not timed on hardware).
- **`reach` buys the speed back** for copies that stay near their own slice: within `reach` slices either side (0:
  inside its own, like a bolt circle's bolts or a gear's teeth; the first slice is centred on the group's +x). Then
  only the nearest copy and `reach` + 1 either side are asked, and the rest get a bound: at least a slice away in angle,
  and no nearer than the farthest copy asked, less twice the distance from the axis. That second term keeps a ray
  through the centre from crawling. A copy reaching farther than `reach` says is drawn wrong. At 32 (the start) every
  copy is asked, whatever the count.
- **Normals stay analytic**: each copy's frame is turned with it. A material's local point and frame (`p_local`, a
  grain) and the pick's tag are the winning copy's own: while those are recorded, the winning copy is asked once more
  outside the copies' own Hit, where a surface is recorded as the scene's.
- **Checked on Dawn over lavapipe** (`builder/test/circular.gpu.mjs`, new; arithmetic, not speed), at 4096 points
  around each case, in codegen, with visibility live, as data and baked. Every copy asked: the distance is the exact
  union everywhere (within 1e-4), for a ring of spheres, a box across the axis, a turned and scaled group with an odd
  count, one copy, and a plate less a bolt circle. With `reach`: never above the union, the union itself within 0.1 of a
  surface, on its side everywhere, and never under sin(slice) / (2 + sin(slice)) of it. The normal is the nearest
  copy's own. Capturing gives the same distance, the local point and frame the copy's, and the sphere's tag. Each of
  those checks was seen to fail against a copy of the code broken that way: one copy asked, normals not turned, no
  bound, no far term, no capture.
- **The Modifiers example** has a front row: eight spheres apart, and a block across the axis merged into a rosette
  of twelve. Its camera moved back to take the row in (a first guess).
- **Not changed:** several children in one copy still fold as a plain group's do, by the nearest surface, so two that
  overlap inside one copy keep their faces there. For one shape, put them in a group of their own with a blend above 0
  or a cut (a CSG group, `codegen.js isCsg`). A light in the group is not drawn, as in any group with code.

**What to look at:** the Modifiers example's front row. On the left, eight separate spheres. On the right, one
rosette with no seams or wedge edges where the copies cross. Made glass, it should be one piece with no faces inside.
Then set the spheres' `reach` to 0: the picture should not change. That it renders faster (3 copies asked of 8, not
8) is inferred from the code, not timed: only a card can say by how much.

**A triangular prism in the library, any triangle.** Library › Optics › *Triangular prism 25 mm, N-BK7*: a prism whose
triangle stands up in the xz plane, its base `width` along x and its `height` up z, run `depth` along y and centred.
`apex` is where the top stands along the base, as a fraction of it: 0 over the base's -x end (a right-angle prism,
the right angle there), 0.5 over its middle (isosceles), 1 over its +x end; past 0 or 1 it leans out over the base
(obtuse) and is still a triangle. All four are live (no compile while dragging). It starts as a 25 × 25 × 25 mm
right-angle prism in N-BK7 (n_d 1.5168, Abbe number 64.17, Schott's catalogue, the values `spectral.test.mjs` holds
BK7 to), so it disperses.
- **The shape is new, `Ntriprism`** in `lib/pathtracer/core/shapes.js`, on a new 2D piece `g2Triangle` (any
  counter-clockwise triangle, with its gradient), extruded along y with `g2Extrude`. It is exact on both sides, and its
  normal is the distance's analytic gradient, as the file's other shapes are. Width and height are taken as their
  size and never below 1e-6, so any value a slider or typed number gives is finite.
- **Tested without a GPU** (`core/test/shapes.test.mjs`, 35 new checks): five triangles (right-angled, isosceles,
  the right angle at +x, leaning out past the base, a sliver 0.05 high) checked against a reference polygon that shares
  no code with the shape: exact inside and out, the normal the gradient and unit length. Any parameters, zero and
  negative included, give a finite, 1-Lipschitz shape, and its corners are where the parameters put them. Moving the
  top to the wrong place in the JS failed 20 of them.
- **Not in the + menu.** It is a library item, a code node like the PMMA lens, and so not one of `plainshape.js`'s
  plain shapes: codegen gives it a bounding box.

**What to look at:** put the prism from the Library (Optics) into a scene in the sun or under a beam. It should be an
upright right triangle seen along y, the right angle at the left (-x) and the hypotenuse facing up and right. Drag
`apex` to 0.5 for an isosceles prism and to 1 to mirror it. White light through it should fan into colours, less than
the flint prism of *Dispersion in a prism* does. Its picture in the Library is rendered the first time the panel shows
it.

**Each object has a pattern frame: a material's pattern moved and turned on it, the shape left where it is.** A
patterned material is laid out in its object's own frame. Wood's log runs along the object's z, brushed metal's strokes
along its x, so one material on several objects ran the same way on each. *Lighting a room* showed it: one wood on the
table's legs and top, the grain along each leg's length and through the top's thickness, so the top showed end grain.
Turning the object to turn its grain turned the shape with it.
- **The pattern frame** (`model.js setPattern`, the scene format's version 24): a place and a turn, `{ pos, rot }` (no
  scale: every library material reads its point in real millimetres, `p_local * S_local`, and a scale would cancel
  there), on an object or a CSG group, in its own frame as a child's transform would be. A material's `p_local`,
  `R_local` (a grain's direction) and its relief are read in it. `S_local` is as it was. A version 23 file is read as 24
  with nothing changed. A builder of 23 refuses a file of 24 rather than lose every frame on its first save. A
  parameter may no longer be called `pat` (`pat_<id>` is the frame's uniform).
- **Whose frame:** a CSG group's material is read in the group's frame, so a CSG group has a frame of its own, and so
  does group code on its children's result (a round, a shell), whose code makes the one fold. A frame on one of their
  shapes moves only that shape's relief. The panel says so on that shape (`model.js patternOwner`). A plain group, or a
  twist or a bend, folds nothing of its own, so it has none to offer.
- **In the shader** (`codegen.js patterned, patIn`): only while a hit records its point (`LOCAL_CAPTURE`), around the
  object's block, a CSG group's own fold or a round's or shell's code, the frame moves `XF_P` and turns `XF_QM`, through the straight-material
  frame `fold` already records (`XF_STRAIGHT`). So the march itself pays one branch per patterned node. A relief
  reads its point through the frame directly. A node gets these lines only where they change something: some material
  in the scene reads its point, or the node's own material has a relief. Every other scene's text is byte for byte
  what it was, and so are the golden shaders of every document but *Lighting a room*.
- **The scene as data** (`scenedata.js`): a node in its pattern frame is compiled as before, as an object wearing a
  relief is. The records carry one frame a node, the shape's. Giving a node a frame is a compile; moving it after
  that is a uniform, live.
- **The properties panel**: a *pattern frame* box under the placement of each object, CSG group, round and shell,
  folded until it has one. *pattern at* and *pattern turn* edit it (the first value moved gives it one), and *Take it away* removes it.
- **A unit change** by the numbers converts the frame's place as it converts a position. By a scale, or a paste from
  another unit, the place stays, inside the frame the scale reaches.
- ***Lighting a room*** turns its table top's and its floor's frames 90° about y: the log along x, the top's length,
  where both showed end grain (the floor one log's rings, 4 m across).
- **Help:** Materials › *Turning a pattern: the pattern frame*. The wood library item's description points to it.
- Checked: `builder/test/pattern.test.mjs` (new: the model, the text, live through the builder over a stand-in, in
  codegen and as data); `builder/test/pattern.gpu.mjs` (new, Dawn over lavapipe: on 2048 points over every surface, the
  pick's capture in a frame is R^T (p - t) with frame F R, codegen's and as data, and the capture without one bit for
  bit everywhere else, a CSG shape's and a shelled shape's own frames included; a relief of q.z in a frame turned 90° about y is a relief of
  q.x without one, and without the frame another field); `check-shaders.mjs` with naga, the frames at the top level, on
  a CSG group and inside a straight group; `panel.check.mjs`.

**What to look at:** *Lighting a room*. The table top and the floor should show long stripes and arches along x, not
rings around a point, and the legs as before. Then any object wearing wood, brushed aluminium or a checker: select it
and open *pattern frame*. The first change compiles, taking about as long as giving it another material. After
that, dragging *pattern turn* should turn the grain live while the shape stays put, and *pattern at* should slide it.
On a part of a subtraction (a cut box), the box says to turn the group's frame instead.

**0.76.0 left its own version unwritten in seven files, and the release now writes it there.** The group material's
branch named its version as CLAUDE.md shows the placeholder, in backticks, and the release kept every placeholder in
backticks as the placeholder's own name. So FEATURES.md, `builder/model.js` (format 23's comment), three tests, two
headless checks and `tutorial/PLAN.md` still held the placeholder after the release; the run's list of files replaced was the same
sixteen for 0.75.3 as for 0.76.0, which was the sign. They say 0.76.0 now.
- **In backticks, the placeholder is its name only where something is said about it**: CLAUDE.md, CHANGELOG.md and a
  change note (`release.mjs` NAMES). Anywhere else the release makes it the version, backticks and all, and counts it
  as one, so a branch that writes it there and no note is refused as before.
- **CLAUDE.md** says so where it tells a PR to write the placeholder.

**The tutorial:** chapter 25 (Measure first) shows lines of CLAUDE.md this change does not touch, and needed nothing;
no chapter is about the release. `tutorial/PLAN.md` changed only in the version it names.

**What to look at:** nothing in the page. The next `node release.mjs --dry-run` lists every file that names its
version, whichever way it was written.

## 0.76.0 — 2026-10-21

**A group can give one material to everything in it.** Shapes that make one part are mostly the same stuff, and a
material dropped on a child changed only that child: a part of twelve shapes was twelve drops. Now a group has a
**material** in its Properties, and a material dropped on a group's row in the tree is the group's. Every object in the
group wears it instead of its own, also in groups inside it. The nearest group with a material wins, as a nested
group's blend is its own. **Exceptions work like a child's own blend.** An object with **own material** checked keeps
its own, and a material dropped on an object under such a group checks it. Each object keeps its own material
underneath, so choosing *(each its own)* for the group gives every object back what it had.
- **A material row of the tree can be dragged onto an object's or a group's row** too, and lands as a Library material
  dropped there does. The tree's widget keeps a material row among Materials, so the tree lets that one drop through
  itself (`tree.js` wear). Dragging materials to reorder them is unchanged.
- **Before, a material dropped on a group's row was put on every object in it**, replacing what each had. Now it is the
  group's, and what was there stays underneath.
- **Copied, pasted, dragged to another scene or kept in the library**, a node takes what it wears with it. An object
  copied out of such a group takes the group's material as its own, and a group inside takes it as its group material.
- **Scene format 23** (`builder/model.js` VERSION): a group's `material` and an object's `ownMaterial`. Version 22 files
  have neither and read unchanged. A builder of 22 refuses a file of 23, rather than show each object in its own
  material and save the scene without the group's. The examples and fixtures are re-stamped 23, nothing else changed.
- **Nothing new in the shader.** The group's material is put on each object in `model.js toTree`, before codegen, the
  scene as data and the bake. A scene with a group material compiles to exactly the text of the same scene with each
  object given that material itself (`model.test.mjs`). As data it is another record and the same text, no compile,
  checked on the five examples and fixtures that have a top-level plain group (`scenedata.test.mjs`). A scene with none
  is the text it was: the golden shaders are unchanged.
- **The tree** shows a group's material on its row, each object the material it wears, and `(own)` on one that keeps
  its own under a group's.

**What to look at:** in the Combining shapes example, select the group **die (16 mm)** and pick a **material** in its
Properties: the die and its dots should all change, and their rows in the tree should name it. Drag a different
material from the Library onto one dot: only that dot should change, its row reading `(own)`, and its Properties
showing **own material** checked. Uncheck it: it should wear the group's again. Choose
*(each its own)* on the group: every object should be back as it was. Then drag a material from the Library onto the
group's row in the tree, and one of the scene's own materials from the tree's Materials onto an object's row.

**A group used as one shape of a join is one shape: its children are a union.** A group whose children all join by
union is a plain group, and its children went into the scene one by one (`scene_api.js fold`). That keeps the nearest
surface by size, inside or out. It is what the march needs of separate objects, but it is not a union's signed
distance: at a point 0.6 inside one shape and 0.004 outside another that overlaps it, fold says +0.004, "outside".
When such a group is one of a CSG group's shapes (subtracted, intersected, or the base of a cut), the CSG group reads
that value as its operand, so wherever the group's children overlap it cut or kept the wrong part. The STEP/STL
import's GPU check found it (0.73.0, IMPORT.md 11.3), and the import stopped making such groups; groups built by hand
still had it. Measured on Dawn over lavapipe (`builder/test/csgshape.gpu.mjs`, new; arithmetic, not speed): a box less
a group of two overlapping spheres was wrong at 94 of 4096 points, by up to 0.59, 64 of them on the wrong side of the
surface, and every case the test makes was wrong the same way in codegen and as data. Now none is.
- **Such a group's children are combined first** (`codegen.js combinedGroups`), each child on its own and joined by a
  hard union (`csgUnion` at the group's blend, which is 0), exactly as a union group with a blend of 0 is. Plain groups
  inside it are combined the same way. **An array** that is one of the shapes combines its copies too: one combine
  around its loop, where each copy had been folded on its own and the copies' overlaps were wrong as well.
- **The scene as data** (`scenedata.js`) does the same: a CSG record, a union JOIN after each child, an END. An array
  gets a CSG record around it.
- **Fixed alongside, in the scene as data** (the editing build by default since 0.74.0, on a card with a ninth storage
  binding: `builder/demo.js` dataMode): a twist, mirror, round or shell whose own children join (a mirror of a box less
  a sphere) was walked as records that folded its children in one by one. Codegen combined them; the records drew the
  box and the sphere. Such a group is now compiled as before.
- **Not changed:** group code that is one of a CSG group's shapes (a mirror or a shell, say) is still handed its
  children as they fold. The top level, and a plain group outside any CSG group, still fold each child into the scene
  on its own, which keeps each child's material and the medium inside exact. The import still makes every group one
  fold of joins (`import/shapes.js` addPart: a part's own group is not a CSG group's shape unless it is pasted into one).
- **The import's mirror** (`import/test/docsdf.mjs`) combines such a group as codegen now does, so it still mirrors it.
- **The golden shaders moved for four documents**: test/fixtures/scenes/OpticsBench.json and OpticsBench2.json and
  their bench copies. Each pillar's cylinder and shell, and OpticsBench2's laser rig under its lens holder, are such
  groups. Checked against `dev`'s codegen before refreezing: no line left any text (whitespace aside), and the only
  lines added are those groups' combines and a blend uniform at 0 each. The tags did not move, nor did the other 46
  documents, the imported parts among them.
- **Its cost is not measured.** Each child of such a group now has an empty Hit of its own and a `csgUnion`, as in any
  CSG group (read in code). How much that adds per step on a card is a question for Tests on hardware.

**The tutorial:** chapter 3 (Building and bending shapes) says why a group that is one shape of a join is joined by a
hard union before it is folded; chapter 24 (From scene tree to shader) lists the bug among those its codegen has had.
Chapter 33 (Open problems) loses the limit 0.73.0 gave it, its card and its clause, and `roadmap/PLAN.md` and
IMPORT.md 11.3 say it is fixed. Chapter 29 (Noise, bias and checking) counted twelve `*.gpu.mjs` tests; there were
fifteen before this change and are sixteen with it, and it says sixteen. Chapters 0, 25 and 26 are tied to files this
change touches in lines they do not show, and needed nothing. No excerpt's code changed, so nothing was stamped.

**What to look at:** a group of two overlapping cylinders, set to subtract from a box: the cut follows both cylinders,
overlap and all, with no stray surface inside it, in the editing build and once it is baked. The same group
intersected with the box keeps exactly the cylinders' union. OpticsBench and OpticsBench2 should look as they did:
their groups are joined by union, and fold and a union differ only at points inside the shapes, so every surface seen
from outside is where it was. If either renders noticeably slower, the extra Hits are the place to look.

## 0.75.2 — 2026-10-21

**Pull requests merge into `dev`; a release you run moves `main`.** Every PR used to raise `VERSION` and add the
changelog's top entry itself, and name its version in comments, tests and the tutorial. Two branches in parallel
both took the next number, and the one merged second renumbered all of that by hand (5e068dc, eecc5ce). Now a PR
never picks the number: it adds a change note, `changes/<slug>.md` (a `bump: minor` or `bump: patch` line, then its
entry), and writes the placeholder `0.next` wherever it would name its version. Notes have names of their own and
the placeholder is the same on every branch, so branches no longer conflict over the version.
- **`release.mjs`** (VS Code: Terminal › Run Task › *Release dev → main*, or *Release: dry run*). It works in a
  temporary worktree of `origin`'s `dev`, so the checkout it is run from is never touched:
  - it merges `main` in when `main` has commits `dev` lacks, and stops on a conflict, naming the files;
  - the largest bump among the notes gives the version, and the notes become one changelog entry;
  - the placeholder becomes the number, except in backticks, where it is only its name;
  - a tutorial excerpt is re-stamped only when its stamp held before the number moved it;
  - the notes are deleted, the result is checked as `version.test.mjs` checks it, and it asks before anything is
    pushed;
  - `dev` and `main` are pushed in one atomic push, so both move or neither does.
- **`test/release.test.mjs`** (new): a note that does not parse, or a placeholder with no note, fails the PR that
  brings it, not the release after the merge. It also runs the whole release through real git against a bare
  repository: an upload on main merged in, two notes released as one version, a refused push and a conflict each
  moving nothing.
- **CLAUDE.md**, *Versions* and *Conventions*: the rule. `main` is what Pages serves, and only a release moves it, so
  a merge into `dev` is not deployed.
- **The tutorial:** `tutorial/stamp.mjs`'s `stampPage` takes an optional `should(attrs)`, so the release stamps only
  the excerpts it moved. Its own command stamps as before.

**What to look at:**
- Once `dev` exists (made from `main`) and is the default branch, Terminal › Run Task › *Release: dry run* shows
  the version now and the next patch, with this note and the entry it would write. Nothing is pushed.
- *Release dev → main* asks, then pushes. The Actions tab shows the `pages` run on `main`, and the page's title shows
  ShadyTracer 0.75.2 with main's hash: this note's own version, written as the placeholder.
- If `main`'s protection refuses your push, the release prints GitHub's words, and neither branch has moved.

## 0.75.1 — 2026-10-21

**The photon map's GPU test now runs the same way every time it is given the same seed, and each tolerance is the error
bar of what it compares.** The user ran `lib/pathtracer/core/test/sppm.gpu.mjs` four times on lavapipe (2026-10-21).
The renderer code was the same in the last three, and a different check failed in two of them: the overflow, then the
idle skip. Here a third one also failed once: Draft. None of the three was a fault in the renderer. No renderer code
changed. The comments in `core/sppm.js` now say what the keep promises.
- **Where the randomness came from** (measured here, on lavapipe):
  - Every sample's seed is drawn from `Math.random` (`utilities.js` `seed_vec4u32`), and the test passed none.
  - Rays take their places in the queues by `atomicAdd` and seed their random numbers by that place. lavapipe's
    threads change that order from run to run.

  With `Math.random` seeded alike, two runs differed from the first sample. With lavapipe single-threaded as well
  (`LP_NUM_THREADS` 0 or 1), they were identical bit for bit. The test now fixes both: `SPPM_GPU_SEED` (1 unless set,
  printed with the result) and `LP_NUM_THREADS=0` unless set. Seed 1, run four times, gave the same numbers to the
  last digit. Single-threaded, a run takes about 58 s here instead of 111. That is lavapipe's time only, and says
  nothing about a card.
- **The overflow check bet on the last sample.** The stores' keep plans a sample to fill 85 % of the map's room, from
  what the sample before asked. `raytrace_main.js` says so where it is chosen: "a sample asking more than the one
  before can still overfill it, and is counted". It is a plan, not a guarantee. With room for 200 records, a sample's
  kept count has an sd of 18 about a mean of 171 (measured, 2 × 200 samples). The headroom is about 1.6 sd, so one
  sample in twenty overflowed, dropping 0.25 % of the stores. The check required the last sample to overflow by
  nothing. It lost in the user's run 2 (219 kept) and in one of five runs here (206). It now reads every one of that
  render's 384 samples and holds what the keep promises:
  - each sample past the first keeps under 0.9;
  - on average they keep the planned share, to 3 %;
  - the stores dropped past the room are under 1 % of those kept;
  - and, as before, the picture is the camera's own.
- **Draft was held to the full picture, and it is 5 % under it.** Its camera paths end at the floor, so light that
  reaches the floor under the slab by way of a second diffuse surface never enters it. The test's comment called the
  gap "inferred: not separated", and the check, centred on 1 with a 5 % minimum, failed whenever the noise added to
  the gap (0.9163 ± 0.0239 here). Measured: Draft is 0.9476 ± 0.0052 of the full map. With the floor's albedo halved
  it is 0.9772 ± 0.0045: Draft halves (21198 → 10620 cd/m²) and so does the gap, as light that met two diffuse
  surfaces does. So the gap is the bounce light, not an error in Draft. Draft is now held to that share of the full
  map, within 3 sd: ±3 to 4 % around 0.948 in the runs here, where it was ±7 to 9 % around 1.
- **The idle skip's check rested on a race.** R.trace reads the map's header back without awaiting it, and the trace
  that had to be idle ran on that reading only if Dawn had delivered it before that trace began. Two 50 ms pauses were
  there to give it time. Each trace now waits for its own reading. The check holds the exact sequence: the first trace
  looking away runs the map, the next does not. The race is inferred, not shown: 32 instrumented rounds here, alone and
  two at once, and every full run passed. What failed in the user's run 4 was not recorded. The detail line now names
  every part.
- **Max Diffuse Bounces' new check (0.75.0) made the same kind of bet.** It required the camera's own picture under
  the cap to be below 1.04 of the full one. That fixed slack is about one standard error of the difference (two camera
  renders of about 3 % each), and at one diffuse bounce nearly all the light is kept (0.9890 ± 0.040, seed 1). So
  about one run in seven would fail (inferred from those errors). The check now allows three of their standard errors,
  and its line prints the batch-means error.
- **The error bars come from batch means:** the region's mean over each 16 samples, independent from one 16 to the
  next. The pixels' spread used before was right for the camera's own paths, and 1.5 times too small for Draft and the
  200-record map, whose pixels share photons.
- **Checked here,** on 0.73.1: seeds 1 to 6 single-threaded and seed 7 twice with 4 threads, 19 of 19 checks each
  time. On 0.75.0, whose Max Diffuse Bounces block adds four checks: seeds 1 to 4 single-threaded (the first six
  renders the same as before, to the last digit) and seed 7 with 4 threads, 23 of 23 each time. The largest excursion
  in any comparison was 2.39 sd (the threaded run's lens), against a tolerance of 3. Kept on average: 0.47 to 0.65 %
  over the plan. Dropped: 0.23 to 0.47 % of the stores. At one diffuse bounce the camera's own picture read 0.9890 to
  1.0213 of the full one.

**What to look at:** nothing on screen: no renderer code changed. `prog_sppm` differs by a comment, so it compiles
once more. On a run of `node lib/pathtracer/core/test/sppm.gpu.mjs`:
- The last line names the seed. A failure is repeated with `SPPM_GPU_SEED=<it>`.
- The keep's line: about 171 kept against 170 planned, and a few tenths of a percent dropped.

**The tutorial:** `tutorial/review/affected.mjs` lists ch. 19 (photon mapping, about `sppm.js`) and ch. 33 (open
problems, about `roadmap/PLAN.md`), and ch. 26 for a line of this file that only moved. In ch. 19, the keep's
excerpt, section 5 and section 6's "a buffer that filled" were read: none says the keep guarantees room. Its excerpt
of `fn sppmStore` takes in the comment above it, which now says the keep makes a full map "rare, not impossible". The
words beside the excerpt describe the code alone, so it was re-read and stamped, and nothing else changed. Ch. 33
does not quote the line of PLAN.md that changed.

## 0.75.0 — 2026-10-21

**(Built as 0.69.0; renumbered when merged with main, which took 0.69.0 to 0.73.1.)**

**Max Diffuse Bounces** (you: "different # of bounces for diffuse and optical (mirror, transparent) materials"; the
design you approved). It is a row in Render settings › Paths and noise, beside Max Bounces, 40 (all) by default.

**What it counts.** Bounces between matte or glossy surfaces on light's way to the camera, counted as Max Bounces and
Cycles count them: N bounces of indirect light, the last scatter into a light not one of them.
- **0** is the direct light alone, but through lenses, mirrors and glass, caustics included: what Draft shows, done
  exactly. **1** adds one bounce off a wall, and so on.
- **A diffuse bounce** is Draft's own split: the diffuse base, gloss rough enough for a photon to connect through, and a
  point in the dust.
- **Not counted** (Max Bounces still caps them): mirrors, clear glass, dichroics, near-mirror gloss and frosted glass.
- **Fewer reads Custom,** "Max Diffuse Bounces 2 (Standard: 40)". Standard and High put all of them back.
- **At or above Max Bounces it is not sent to the kernels at all** (photometry.js `diffuseCapOf`: the cap is 0, none). So
  the default traces exactly what it did. Every random stream and march cut-off reads as before.

**How it stays exact.** The picture's light comes from the camera's paths, the photons and the photon map, each owning a
part. A limit has to cut the same paths on every side, or light is counted twice or lost. Read in code
(`tracebasics.js` pathEnd, THE DIFFUSE CAP):
- **A camera path with none left** takes no light sample. A matte draw then ends it; past a mirror or glass it goes on,
  and what it meets there counts in full.
- **A light's photon** connects only with one left, and ends once it has none. The surface it lands on is the camera's
  first, a diffuse bounce on that side.
- **The photon map** stores only what a gather can count. The sun's photons, the map's own class and every camera-side
  hand-over are unchanged.
- **The Optics page** traces without it.

**Where the count lives.** The ray had no room left (112 bytes). The march-step counter's upper half holds it, and the
field is renamed `counts`, so any old read fails to compile (naga and Dawn found none left).

**Tested on the software GPU** (lavapipe, in the container; no picture looked at):
- **A new test,** `diffuse.gpu.mjs`, 63 checks:
  - a hit through the shade kernel's own stages at every cap: the light sample, the cut-off, the light's photon's
    connection and its end, the Optics page's rays never cut, the march steps kept;
  - **on a floor and a wall under the sun:** 0 bounces Draft's picture (1.0053 ± 0.0024). Light sampling off as on
    (1.0005 ± 0.0035 at 0, 0.9987 ± 0.0034 at 1), so a capped vertex counts nothing twice. 1 bounce 1.18 of 0, no limit
    1.04 of 1.
- **The dust test:** 0 diffuse bounces at Max Bounces 10 is single scattering, 0.9932 ± 0.0079 of the integral it already
  computes. (Max Bounces 1 is not single scattering; this is.)
- **The photon-map test,** the floor seen and lit through the slab: the sun's photons with the map against the camera's
  own paths, 0.971 ± 0.026 at 0 bounces and 1.026 ± 0.030 at 1. Its WGSL store rule is held to the JS one with caps.

**Also, a fix to 0.74.0:** Tests › image rows start from your own settings. They now force every diffuse bounce, and
dispersion as each glass sets it, as they force full path tracing and the scene's environment. A switch you left off no
longer changes a closed-form row.

**Tests › render-modes-cost:** two rows more, Standard at 0 and at 2 diffuse bounces. The same iterations a sample, so
what they save is shader time.

**What to look at:**
- **An LED-and-lens scene at 0 against Draft:** floors and walls lit directly, the lens's light on the floor, no light
  between walls. Draft makes its own approximations, so small differences are expected.
- **A room at 0, 1, 2 and 40:** brighter at each step. 40 is today's picture.
- **Tests › render-modes-cost:** what 0 and 2 cost against Standard and Draft. Paste the report.

**The tutorial**, reviewed against both versions (`affected.mjs`; 8 excerpts re-read, then stamped): ch. 2 and 26 the
march's `ray.counts`; ch. 3 `fold`'s bound now 1; ch. 4 the fastnormals measurement kept as history, the setting gone;
ch. 11 the Dispersion switch; ch. 13 Max Diffuse Bounces beside Max Bounces; ch. 14, 19 and 20 the cap's rule in light
sampling, the photon map's store and the dust; ch. 23 no Keep on move; ch. 24 the scene as data on by default; and
tutorial/PLAN.md's lines for those chapters. `tutorial.test.mjs` passes.

## 0.74.0 — 2026-10-21

**(Built as 0.65.0, then 0.68.0; renumbered when merged with main, which took 0.65.0 to 0.67.1 and then 0.68.0 to
0.73.1.)**

**A dispersion switch, three developer settings gone, the scene as data on by default, and the presets side by side**
(you: "an overview/table of the differences between the render quality settings", "dispersion on/off", "the keep on
move may be removed", "Fast normals ... just remove it", "Normal limit: same", "Scene as data -> normally on").

**Dispersion**, a row of its own in Render settings › Paths and noise, ticked by default.
- **Unticked:** every glass refracts at its index for the d line, as if its Abbe number were 0. No ray draws a
  wavelength, so there are no colour fringes, and none of the colour noise they carry.
- **Where it applies:** the camera's paths, every photon, and so the photon map, all from one place in the shade kernel
  (`materials_pbr.js` `processMaterial_advanced`).
- **A uniform, not a kernel option:** switching it compiles nothing.
- **The picture only, as you chose:** the Optics page's trace always traces dispersion as each material sets it
  (`optics/index.js`). A number measured there never depends on a render setting.
- **Presets:** off is less than the full picture, so it reads **Custom** ("Dispersion off (every glass at n_d)
  (Standard: as each glass sets it)"), and Standard or High ticks it again. Draft, Sketch and Optics leave it as set.
- **Stored the other way round,** as `dispersionOff` with 0 meaning on. A uniform a bag leaves out reads 0
  (tinywebgpu writes only what it is given into a zeroed buffer), so a GPU test naming only what it checks still
  traces dispersion.
- **Tested on the software GPU** (`dispersion.gpu.mjs`, lavapipe in the container), with a second pass switched off:
  - a fresh ray on Abbe-28 glass draws no wavelength, reflects white and refracts along Snell at n_d;
  - a ray already holding a wavelength keeps its tag and meets the glass at n_d.
  - 48 checks pass. No picture was looked at.

**Gone, with their rows** (a saved workspace that has them opens with a console line naming them ignored, once):
- **Keep on move** (`moveAverages`): a reset always restarts the picture. 0, the restart, was already its default.
- **Fast Normals** (`fastnormals`): the SDF's own normal is always used where it gives one, and the normal by
  differences (three more looks at the scene) only where it gives none.
  - On was the default. Off cost 4.3 times the frame (cost-sweep's first run, Pascal).
  - What it diagnosed, a primitive's own normal, `shapes.test.mjs` checks against the gradient.
  - The `fastnormals 0` row left cost-sweep.
- **Normal Limit** (`normallimit`): add_new's backface test keeps its default of 1 as a constant. At 1 no unit or zero
  normal fails it, only a NaN one, as before. Read in code: no picture changes.

**The scene as data is on by default** (`sceneData` 1): an edit that adds no code writes a buffer instead of compiling.
- **What it costs is the editing build's.** Measured on your Pascal (Tests › overhead, 0.22.19), the march as data was
  1.4 to 8.6 times codegen's on those rows.
- **A still picture is the bake's either way:** the bake compiles codegen's text with its values constants, and swaps it
  in once the edits stop.
- **On a device with 8 storage bindings a stage it stays codegen,** as before.
- **Your own workspace keeps the 0 it saved,** as with the bake in 0.35.0. Tick it once, or use Developer › Reset.

**The presets, side by side,** in the help (Render settings and saving pictures, *Quality*): what each traces, and why
Draft can be little faster than Standard. Read in code, not measured:
- Draft leaves out only the camera's bounce light. It keeps the sun's and the lights' photons, the photon map's second
  chain of iterations, and Standard's 24 wavefront iterations a sample (`raytrace_main.js`; the mode is never read there).
- What those cost was measured once elsewhere. On dichroics (Ampere, 0.61.2), the lights' rays alone were 65.7 % of a
  sample.

**Tests › render-modes-cost** (never run yet):
- Two more rows: Draft without the photon map, and Draft without the lights' rays.
- Every row now with the photon map on, as the page traces. Every other bench row still starts with it off.

**What to look at:**
- **A prism or dichroic scene,** Dispersion unticked: refracted light white, no fringes, the colour noise in glass gone.
  The Quality line reads Custom. Ticked, or Standard chosen: as before.
- **Render settings:** no Keep on move in Paths and noise. With Developer on, no Fast Normals or Normal Limit in Ray
  marching.
- **The console on the first load:** the removed settings named as ignored, if your workspace had them.
- **The scene as data:** on in a new workspace (Developer › Performance); a structural edit shows without a compile.
- **Tests › render-modes-cost,** on a scene where Draft feels no faster than Standard. Paste the report: its rows say
  how much of a Draft sample is the photons'.
## 0.73.1 — 2026-10-21

**The README brought up to date, with its pictures, and the site at shadytracer.com.** The user believed the README
was outdated, and added nine screenshots. It was: written mostly around 0.46 to 0.63, it said nothing of the photon map,
the haze box, the camera's lens, dispersion and coatings, the Quality presets, the bake, the ruler, the Points mode,
component bindings, the Help panel or GIF export. Its counts were old: 17 panels, 24 shapes, 49 built-in items and 18
materials, 1269 kernel builds, about forty test files, where there are 14 panels (plus a chart panel each), 26 shapes,
43 items and 42 materials, 6358 builds and 135 test files. Its *Not there yet* listed autosave, depth of field,
dispersion, the help's tracks and a light seen through its own lens, all built. The Files bullet described the File
menu as it was before 0.63.0. And it still claimed an adaptive per-sample budget, which went in 0.10.0. Every fact was
checked against the code, CHANGELOG, FEATURES.md, docs/TESTING.md and roadmap/PLAN.md before it was written.
- **README.md**: every section above; the three answered tests it lacked (`light-vs-emitter`, `haze`, `optics-mode`)
  and the full list waiting for a first press; the *Beam in dusty air* example; the missing keys (F1, the Points
  mode's, the timeline's, Ctrl's grid); the layout's `help/` and `ui-mockups/`; *Not there yet* in the plans' order,
  with the next steps they name. Each picture's caption now says what the picture shows: the old ones named scenes
  from before 0.54.0.
- **docs/screenshots/README.md**: the nine files taken, what each shows, and the three not taken.
- **FEATURES.md**: the same facts, nothing else (the haze box row, GIF, the counts, the help's tracks, the Files row,
  the scene format's version 22, the own-lens item done).
- **shadytracer.com** in the README, `docs/README.md` and the tutorial's chapter 0 (*How to read this*), for
  lampmaker.github.io.

**What to look at:** the README on GitHub once merged. Each caption against its picture; the ✓ and *preview* marks
against what you have seen on your card (✓ only where docs/TESTING.md records a closed-form answer on real hardware);
and the shadytracer.com links.

**Tests:** none changed: no code did. `version.test.mjs`, `funding.test.mjs` (the README still links the Sponsors
page) and `check-shaders.mjs` (6358 builds) pass, and every relative link and image in README.md, FEATURES.md and
docs/screenshots/README.md exists. **The tutorial:** chapter 0's one change is the link itself, read in place.
`affected.mjs` ties chapter 26 to a CHANGELOG line this entry moved down; the chapter cites it by its text, which is
unchanged, and `tutorial.test.mjs` passes. Nothing else in the tutorial needed to change. Written as 0.71.1; `main`
took that number first (the relief normal), then 0.72.0 (the unit change) and 0.73.0 (STEP and STL import), so this
is 0.73.1, its counts taken again after each merge; the import's own README and FEATURES lines kept beside these.

## 0.73.0 — 2026-10-21

**STEP and STL files import as the builder's own shapes.** The user asked to start on STL and STEP import and to see
whether converting a part into primitives with boolean operations would make it fast to trace. It does, for CAD
parts. File › Import from file… and a file dropped on the page take `.step`, `.stp` and `.stl`. Each solid in the
file becomes a group of boxes, cylinders, cones, spheres, tori and rounded prisms joined by union, intersect and
subtract: the solid exactly, its normals analytic, nothing on the GPU but the shader any scene is (roadmap/IMPORT.md
section 11).
- **STEP is read by our own reader** (`import/step.js`), not OpenCascade:
  - the faces' surfaces, their loops and edges, the units (inches, metres, an angle in degrees);
  - an assembly's placements, each part where it sits, named by its product.
- **STL from CAD is fitted back to the surfaces it was tessellated from** (`import/fit.js`): a 24-sided hole is a
  cylinder again, a fillet a torus, a chamfer a cone. For each test part, the STL gives back exactly the surfaces the
  STEP has.
- **The conversion** (`import/csg.js`, `shapes.js`):
  - a formula over the faces' half-spaces, each surface once, with separating surfaces where a curved surface's faces
    end;
  - four corner cylinders of one radius and the planes between them are one rounded rectangle's prism;
  - minimised so a plate is one box less four holes and a pocket, and a spherical lens two spheres and a cylinder;
  - no seam inside the solid, and a lower bound on the distance everywhere, so it marches safely;
  - turned into the builder's presets, cut to the part's size, and what is cut away reaching past it. The chamfer's
    cone and the rounded prism are written here, with their own normals (the preset cone has none);
  - every group it pastes one shape codegen combines: a union inside an intersection starts its fold, a union cut away
    is cut shape by shape, any other is closed with the part's box.
- **Into the scene being worked on as one undo step**, standing on z = 0 centred over the origin (the floor, pasted at
  the top of the scene; a selected group's own frame, pasted into it), in mm converted to the scene's unit, made of the scene's default material, converted in a Worker so the picture keeps going. Its axes
  are the file's: STEP does not say which way is up.
- **Refused by name, with why**, and the rest of the file still imported: a solid with a freeform (B-spline) face, a
  mesh that is not closed, a mesh whose curves fit no such surface (a scan: over 400 faces). Those need the distance
  grid of IMPORT.md sections 3-5, which is not built.
- **A new example, Imported parts** (Shapes): six parts made in OpenCascade, imported from their STEP files, and one
  again from its STL.
- **A new bench, Tests › imported** (`bench/imported.js`). It times the example as imported against the same with its
  rounded boxes (14 shapes each) and lens (3) as one preset each, and against the floor alone. That says what an
  imported part costs on the card, and what recognising such patterns would save. Nothing about render speed is
  measured yet.

**The user's Onshape part ("this file did not convert/import too well").** A 56 mm cup: a lid with a rounded square
whose corners stand out of its circle, hollowed from below by a smaller rounded square, two holes through the lid. In
Node, three things were wrong:
- **It was 44 shapes in 29 groups**, some boxes turned 52 degrees. Its circle is four faces, cut apart by the square's
  corners, and each face's separating planes stood at angles no face of the part has. Separators are now drawn per
  surface, across all its faces (these four need none), and the rounded squares are one prism each: **7 shapes in 2
  groups.**
- **It stood half under the floor**, at its file's coordinates. Every import now stands on z = 0 of where it is
  pasted: the floor, at the top of the scene.
- **Under its opening the value a march steps by fell to 0.38 mm where the walls were 2 to 20 mm away**: the cylinder
  and the pocket cut from it shared a cap just under the part, so a ray crept there. What is cut away now reaches a
  quarter of the part's size past it.

- **And the renderer cut holes in it**, as in the bracket, the boss and the rounded box, in this version as it first
  stood. A group of shapes joined only by union is a plain group to codegen, folded by the nearest boundary either way,
  not combined; as a shape of an intersection it reads "outside" inside one shape near another. Found by running the
  import's own WGSL on Dawn (`import/test/import.gpu.mjs`): the rounded box's rays went through its own rounded edges.
  The import now makes no such group. (The same holds for a union group built by hand inside a subtraction or an
  intersection: read in code, not changed here.)

The part now agrees with OpenCascade at all 3000 of its points, as the formula, the shapes and the scene document as
codegen combines it; on Dawn, rays through each test part end where the formula has its surface, with its normal. At the
user's word the file itself is a test part now (`import/test/fixtures/onshape.step`, as it came, its header holding no
name), beside a cup made like it (`cup.step` and `.stl`), which is in the example. Making its OpenCascade facts found
one thing in the fixture maker: OpenCascade's distance to a solid read from a STEP file is 0 inside it, so `make.py`
measures to the solid's shells, which gives every committed part's distances again to their 1e-6.

**What to look at:**
- Open the **Imported parts** example. On a white board: a plate with four holes and a pocket, an L bracket rounded
  inside and out with a hole in each leg, a round base with a boss (rounded where they meet, chamfered on top, a hole
  through it), a glass lens, two blue and red rounded boxes, and the cup, lid up. Does each look like that part, with
  no gap, sliver or stray surface, standing on the board rather than in it? The lens should refract like a lens.
- **Import your Onshape part again** (File › Import from file…). The status line should say 7 shapes, and the tree
  shows 2 groups. It stands on
  the floor lying on its side, its axis along y as in the file; turning it upright is a quarter turn about x.
- Then **import a STEP or STL file of your own** (File › Import from file…, or drop it on the page). Check the status
  line (parts, shapes, seconds; what was not converted and why), the tree (a group per part: its first shape the
  base, then what is subtracted), and the console's `[import]` line for each part.
- **Tests › imported**: paste the table back.

**Tests:**
- `import/test/step.test.mjs`, `stl.test.mjs`, `csg.test.mjs`, `import.test.mjs` against OpenCascade's own answers on
  its own parts and the user's file (`import/test/fixtures`, made by `make.py` with CadQuery: 21,000 classified points
  and an assembly).
  csg.test holds the formula, the shapes and the scene document as the shader computes it (`import/test/docsdf.mjs`)
  to the sign, the bound, and no value near zero far from the surface, a plain group folded as codegen folds it.
  import.test holds where the part stands, and that every group it makes combines into one shape.
- `import/test/import.gpu.mjs` (optional, webgpu and lavapipe): each test part marched on Dawn, codegen, as data and baked,
  against the formula: where the rays hit, their normals, and that they enter the solid.
- `bench/test/imported.test.mjs`.
- check-shaders, naga included, compiles the new example through every kernel.

**The tutorial:** `affected.mjs` ties chapter 25 to lines of CLAUDE.md and `bench/index.js` this change does not touch
(the benchmark's fixed stage and cameras), and chapter 26 to a line of this file it does not touch: nothing there needed
to change. Chapter 3 (Building and bending shapes) now names `import/` among what it is about, and its plan line the
conversion it will teach: the joins read backwards, separators per surface, cuts reaching past what they cut, the
rounded prism. Chapter 33 (Open problems), about `roadmap/PLAN.md`, gains a card and a clause among its limits: shapes
joined only by union, cut or intersected as one, folded instead of combined (the builder's, left open). No excerpt's
code changed, so nothing was stamped.

## 0.72.0 — 2026-10-21

**A change of the scene's unit asks how: keep the real size, by a scale or by the numbers, or keep the numbers.** The
user (2026-10-19): a new scene switched from cm to mm drew a box typed 10 "much too big", and 0.1 had to be typed to get
what looked like 10 mm. Looked into first: the `(mm)` beside the size was right. The shader got 10 and the engine
0.01 m (read in code: `photometry.js` UNITS, `tracebasics.js` engPerScene; and computed in node through the real model,
codegen and camera). What was wrong was everything around it. A unit change only reinterpreted the numbers, so a new
scene's camera, 4 cm from its centre (`project.js` NEW_SCENE_CAMERA), became 4 mm off, and its 25 cm world 25 mm. The
picture did not change, so nothing on screen said so. And `size` is a box's half size, so 10 was a 20 mm cube with the
camera inside it. The LED scene the user sent is built 100 times too small (a 35 µm LED, the camera 0.1 mm off), right
to the eye only against itself.
- **The question** (`builder/unitdialog.js`), beside the unit row when it is changed, three ways and Cancel:
  - *Scale the objects (real size kept)*: each top-level node's position and scale times the factor, the numbers
    inside it as they are -- what a library item pasted from another unit already got (`model.js` insertAsset). Exact
    for any code, since a node's code runs in its own frame.
  - *Convert the dimensions (real size kept)*: every position and every length the document says is one times the
    factor (a block's marked lengths, a light's size, a box's, a blend, a copy's place, a path's and a profile's
    points), the scales as they are. The built-ins' parameters that are per a length are divided by its power: an
    aspheric lens's a4 to a10, a twist's rate, a bend's amount, a ripple's frequency (`perLength`, new in
    `primitives.js` and `modifiers.js`). The scene's own blocks get their defaults and ranges converted; a built-in
    block stays the built-in, as + makes it in that unit. **What it cannot convert is listed before it is chosen**, from
    a trial on a copy: a number written in a node's own code, a parameter not marked as a length, a point that adds a
    plain number to a length, a binding that does, a compile-time whole number that would stop being one.
  - *Keep the numbers*: what every unit change did until now.

  Both real-size ways also convert the camera's lengths, the scene's radius and tolerance, the optics trace's reach,
  and the timeline's keys on what they converted. What is in real units already stays: a material's lengths (real mm),
  a haze box's mean free path, a light's flux and luminance, a ray file's rays (its own scale is divided under a scale,
  so its world scale stays). The conversion is `builder/unitchange.js`. It refuses only a problem it would make: one the
  scene had already does not stop it.
- **One undo step** (`builder/demo.js` setUnit). The view and the timeline are no part of an undo snapshot
  (`project.js` OUTSIDE_HISTORY), so the step says what it was, and its undo converts them back and its redo on again.
  A look around in between is kept. **The camera and the keys reach the renderer and the Timeline panel when the scene
  in its new unit is swapped in** (markShown, after its setScene; or a live sync), not before. Handed over at once,
  the old scene would be seen from ten times as far for the whole compile (inferred from the order of the code, and
  changed before it shipped: never seen). An
  orbit made meanwhile is kept, converted, and the meter's exposure changes write no camera in the old numbers.
- **A library item being edited** is saved in the unit its numbers are in now, whichever way; one with no size of its
  own (a built-in shape) stays so.
- **A transform's scale row reaches its value.** It was held to 0.01 to 10 by 0.01. A scale of 1000 or 0.001 (a
  conversion by scale; a paste from another unit, before this) showed as 10, or rounded to 0, and the first touch
  wrote that. Its reach now widens to hold the value, and it steps by a hundredth of the value's decade, as the
  parameter registry's entry does.
- **Parametric part** (example): the heatsink's pitch, fin height, base and depth are marked as lengths (`(mm)` beside
  them), so converting its dimensions converts them and everything bound to them.
- **Help**: Modelling › *Numbers are in the scene's unit* says the three ways; Optics › units, Parameters and the
  modifiers' reference ("per the scene's unit") follow.
- **Tests**: `builder/test/unitchange.test.mjs` (listed in CLAUDE.md, so CI runs it). Every example goes to another
  unit and back, and so does a scene of its own with blends, copies, lights in scaled groups and both boxes. It is
  measured in metres through the builder's own readings: every node's place, the estimate of its box, every light's
  face and flux, the blends, the camera, the radius, the tolerance. Both real-size ways leave all of it where it was
  and agree with each other. Also the asphere through its JS twin, and the undo and redo through the real builder over
  a stand-in renderer. A conversion of scale, lengths, blends or copies switched off fails it. `builder/test/panel.check.mjs`
  answers the question: Cancel, keep, convert. Not run: the picture, which no GPU here can show.

**What to look at:**
1. A new scene, unit → mm, *Scale the objects* or *Convert the dimensions*: the picture should stay as it was, during
   the compile too. Then + box with size 10: a 20 mm cube (size is half the side), seen whole from 40 mm.
2. The same with *Keep the numbers*: as before, the box around the camera.
3. Ctrl+Z after a conversion: the scene back in cm, the camera with it, no jump in the picture; Ctrl+Y on again.
4. The LED scene: its unit is right and its numbers 100 times too small. Typing a scale of 100 will not do it: the
   scale row widens to hold the value it has, and still holds a typed one to 10. Four unit changes will, each leaving
   the picture as it is: mm → cm *Keep the numbers*, cm → mm *Convert the dimensions*, and both again. The LED is then
   3.5 mm wide, its dome 1.75, its light 1.5, the camera 10.5 mm off (computed in node through the model on the file
   sent; the Base keeps its own scale of 0.01, so its size reads 175). Then the light's flux, 0.001 lm: lumens are
   absolute.

**The tutorial**: chapter 3's excerpt of the twist (`modifiers.js`) now shows `perLength`. Its note says what
`lengths` and `perLength` are for; it was re-read against the page and stamped. Chapter 30's plan (`tutorial/PLAN.md`)
now covers what a number means when the scene's unit changes, and `builder/unitchange.js` is among its files. Chapter
26's excerpt of `modifiers.js` did not change. Nothing else needed to.
## 0.71.1 — 2026-10-21

**No hard line round a relief cut from another relief.** The user's case: a group with a box of white plaster and a
sphere of knockdown stucco subtracted from it, a blend on. A thin dark line ran round the hole on the plaster,
farther out with the blend on and nearer with it at 0, and it went away when both wore the same relief. A CSG group
with a relief in it divides its result once by the steepest relief slope near the point, so the march does not step
through a bump. A relief farther than two amplitudes (plus 5/4 of the blend) from its own surface is skipped, so the
divisor on the plaster was the stucco's (4.67) inside that distance from the sphere and the plaster's (1.11) beyond it.
The normal is taken by differences of the field, and where the differences straddled that step it turned by up to
86° (measured in `relief.test.mjs`'s mirror of the two library materials, and on Dawn in the new
`reliefnormal.gpu.mjs`). Now the normal's looks read the group's result undivided (`scene_api.js NORMAL_LOOK`): a
normal needs only the field's direction, which the division does not change. The march still divides as before.
- In a scene with such a group, a hit that takes its normal by differences (a relief's surface, or a shape that gives
  no normal of its own) looks at the scene four times instead of three. The fourth look is at the hit itself, for the
  differences' base (`normalAtHitWGSL`), in the surface kernel and the optics trace. Every other scene's kernels do
  what they did. What the fourth look costs has not been measured, and the look count is a poor guide to it: an early
  run found that switching the shapes' own normals off cost 4.3× the whole frame (docs/TESTING.md, "Where the render
  time goes").
- The surface kernel's loop runs up to 9 trips (was 8), so it keeps its one spare trip after the new look.
- Not changed: a group under group code (a round, a twist, a relief modifier over it) still divides in a normal's
  look, because its code reads the value off the surface. A line can still show there.
- The golden shaders moved for scenes/lighting-room.json and scenes/office-lighting.json, one line each (the
  division at the group's top), checked against the old codegen before refreezing.

**What to look at:** the plaster box with the stucco sphere cut from it, blend on and at 0: no line round the hole on
the plaster. Elsewhere the surfaces look as they did. lighting-room and office-lighting are the two examples that take
the extra look: they should look as before, and if either renders noticeably slower than it did, that is where it
comes from.

## 0.71.0 — 2026-10-20

**A tip for the work: a ♥ Sponsor link at the menu bar's right end, a Help row, and the repository's Sponsor
button.** The user asked how to receive tips. Their GitHub Sponsors page was already live (one-time or monthly, a
custom amount), but nothing pointed to it: no `.github/FUNDING.yml`, nothing in the README, nothing in the app.
- **The menu bar**: *♥ Sponsor* after the title (*ShadyTracer 0.71.0 · rev (branch) © Matthijs Keuper*), the
  bar's last thing. It is a link, so its address shows on hover and it opens in a new tab. The shell gives the host
  that place as `S.barEnd`, as it gives `S.tools` after the menus (`lib/shell/shell.js`), with the same hairline
  before it.
- **Help › Support ShadyTracer…** opens the same page; **Help › About** now ends with where to find it.
- **`.github/FUNDING.yml`** (`github: lampmaker`) puts the Sponsor button in the repository page's header. GitHub
  reads the file from the default branch only, so the button appears once this is on main, and only with
  *Settings › General › Features › Sponsorships* ticked: a setting only the owner can change.
- **The README** links it in its first line and under *Licence and credits*.

**What to look at:** the menu bar's right end: *♥ Sponsor* after the title, the heart in pink, the menus' hover.
Clicking it, or Help › Support ShadyTracer…, opens github.com/sponsors/lampmaker in a new tab. On the repository
page, after the merge to main and with Sponsorships ticked, the ♥ Sponsor button in the header.

**Tests:** `test/funding.test.mjs` (new): FUNDING.yml's account, the page's one Sponsors address, the Help row and the
bar's link opening it, the README linking it, so the four cannot name different pages; it fails when FUNDING.yml
names another account. `lib/shell/test/example.check.mjs`: a button of the host's at the bar's right end, after the
title, the bar's last element and to the title's right on screen, and it runs. **The tutorial:** `affected.mjs` ties
chapter 25 to `CLAUDE.md:30-38`, which this change does not touch (only the list of tests moved). Nothing changed there.

## 0.70.0 — 2026-10-19

**Every picture and video saved is a file of its own, named with the time it was saved.** The user asked for it. A
save was always written under one name: `render.png` from Save picture, `polar.png` from a chart, `raytracer.mp4` from
the Timeline. The second save of a session was the browser's `render (1).png`, and which render was which was lost
once the folder was sorted. Now the name given is followed by the local date and time, largest unit first, with no `:`
(Windows refuses one) and no space, so the files sort as they were made: `render-2026-10-19_14-03-22.png`. A second
save of the same name in the same second gets `-2` (`lib/filename.js`).
- **Save picture › Develop › Save PNG**: the name in *file*, then the time. The *file* field keeps what you typed.
- **A chart's Save the chart (PNG)** in Optics: its kind (`map`, `polar`, `map-2` for a second map), then the time.
- **The Timeline's RECORD** (MP4, the ZIP of PNG frames, GIF): the export menu's *name*, then the time the recording
  started. The frames inside a ZIP keep `frame_00000.png`. lib/timeline is a vendored copy and was not changed:
  `tools/timeline.js` puts the stamp into the name for the moment the sequencer reads it and takes it out again, so the
  name typed stays in the menu and in the scene's file.
- `RT.saveImage()` and `RT.darkroom.save()` called without a filename save as `render-<the time>.png`; a filename
  given is used as it is.
- Not changed: a scene, project, workspace or library file, a timeline's `.timeline.json`, and the CSVs keep their names.

**What to look at:** Save picture, Render, then Save PNG twice: two files, `render-<date>_<time>.png` and the same
name with `-2` if they fell in the same second, and the status line names the file. In Optics, Save the chart (PNG)
on the map: `map-<date>_<time>.png`. In the Timeline, RECORD: `raytracer-<date>_<time>.mp4` (or the name you typed),
and the export menu's *name* still reads what you typed afterwards.

**Tests:** `test/filename.test.mjs` (the stamp in local time, sortable, nothing a file system refuses; twice in a
second told apart); `tools/test/timeline.check.mjs` (a film named with the time by `record()` and by the RECORD button,
the name typed still the setting and never kept into the scene; it fails both ways without the change in
`tools/timeline.js`); `optics/test/page.check.mjs` (a chart saved twice: its kind and the time, two files). Save PNG in
the darkroom needs WebGPU, so only your machine runs it. **The tutorial:** `affected.mjs` ties chapter 7 to
`develop.js` (it says a save keeps the light, nothing of the file's name) and chapters 25 and 27 to lines of
CLAUDE.md and the pathtracer README this change does not touch. Nothing changed there.

## 0.69.0 — 2026-10-19

**A light's flux and colour from its component's parameters.** The user asked whether a group's parameters, a colour and
a flux, could drive a light inside it: they could not. *From parameters* bound only what sits in a node's own parameters
(a light's width, height or radius), its placement, a blend and copies. A light's settings live in its `light`, not its
parameters, so none of them was a target (read in code: `bind.js` targetsOf read `node.params` alone). And a colour
parameter could not be read in an expression at all: the expression language took only `.x .y .z`, and the lookup
refused a colour outright.
- **A light binds its own settings**, named as the parameter registry names them: `light.flux`, `light.luminance`,
  `light.colour.r .g .b`, `light.cct`, `light.duv`, `light.xy.x .y`, `light.n`, `light.halfAngle`, `light.emitN` (a ray
  file: `light.flux` and `light.emitN`). `flux = ...` is answered with "write light.flux".
- **A binding holds the way the light is given with its value**: `light.flux` makes the light set by its flux,
  `light.luminance` by its luminance, `light.colour.*` coloured by RGB, `light.cct`/`light.duv` by CCT, `light.xy.*` by
  xy. A CCT bound into a light coloured by RGB would be a number nothing reads. So two ways at once are refused (at the
  line, and in a file), and the panel holds *brightness by* and *colour by* while one is bound, as it holds any bound
  row, the binding on its label. A value the light's checks refuse (a CCT out of range, a luminance on a collimated
  light) is said and the light keeps its last.
- **A colour parameter is read by its components**: `tint.r`, `tint.g`, `tint.b`.
- **A whole vector or colour binds in one line**: `light.colour = tint`, `pos = at`, `size = corner`, a parameter's
  name of the same kind, kept as one line a component.
- The parameter registry (and so the timeline) leaves out a bound light setting, as it leaves out any bound value; the
  Optics page's colour mix refuses a light whose brightness is bound (its flux would be undone by the next resolve).
- **A fix on the way:** a compile derived a flux-given light's luminance BEFORE it resolved the bindings, so a light's
  bound size (bindable before this version) or flux compiled with the luminance of the values before them, until the next live
  push. The bindings are resolved first now (`demo.js` build and bakeScene). `bindlive.test.mjs` fails with the old
  order.

**What is still not bindable** (help, *Component parameters*): a material's fields, because a material is shared by
every object wearing it, so a per-component colour is a material per component; a haze box or an export box (no *from
parameters* box, though the model would take their size and placement); a light's distribution, both faces and
transparent.

**What to look at:** a group with parameters `flux` (a number) and `tint` (a colour), a rectangle light inside it, and in
the light's *from parameters*: `light.flux = flux` and `light.colour = tint`, Apply. The light's *brightness by*, *flux*,
*colour by* and *colour* rows are greyed, their binding on each label. Drag the group's `flux` and `tint`: the light's
glow and what it lights should follow live, with no compile, in the picture and in an Optics trace.

**Tests:** `bind.test.mjs` (the light's targets, the slip, colour components, a whole value in one line, the modes
written and held, two ways refused in a line and a file, a refused value kept, what moves with a lamp's flux and what an
animated one keeps); `bindlive.test.mjs` (a lamp through the real builder, codegen and as data: compiled with the
resolved luminance, live with no compile, the registry); `panel.check.mjs` (the rows held, headless); `expr.test.mjs`
(the component message). **The tutorial:** no chapter is tied to the files changed (`affected.mjs`), and none describes
component parameters; the photometry chapter's flux-to-luminance line (`syncSources`) still holds. Nothing changed there.

## 0.68.0 — 2026-10-19

**The measure tool's ruler: where a point on a surface is, and the distances between points; a drag turns the view
with a pin or the ruler on, and moves a point or a pin it starts on.** You asked whether the measure tool's pick
could give the position of the picked point and make a distance meter from several points; then for each distance's
steps in x, y and z as red, green and blue lines, for the view to turn between two picks ("or just allow a drag in
picker mode"), and for points already placed to be moved.

**What was there (read in code):** a pin already picks the surface clicked (`RT.pick`, `core/pick.js`) and keeps the
world point, so that it can be projected again as the camera moves. That point was written to the CSV's x, y, z, but
never shown on the picture. With Pin on, every left press on the picture was the tool's: a drag did nothing, so a
surface the view did not show could not be reached without switching the tool off to turn the view.

**Now:**
- **A third switch in the analysis drawer's Measure group, the ruler** (an arrow between two end marks), beside pin
  and area. With it on, a click on a surface places a point named A, B, C… The label beside it gives its position,
  (x, y, z) in the scene's unit.
- **Each point joins the one before it in a line.** Each stretch of the line shows its length at its middle, and a
  line of two stretches or more shows its total (Σ) under its last point. **Shift-click** starts a new line, and so
  does switching the ruler off and on, or Escape.
- **Each stretch's steps along the axes**: the Points mode's legs, from its first point to its second, x then y then
  z, dashed in the axis colours (x red, y green, z blue), each labelled with its signed step, Δx, Δy, Δz. A step that
  rounds to 0 at the stretch's digits is not drawn. They are the same code as the Points mode's, not a copy (you saw
  the likeness): the stepping, the colours, the dashes and the width are in `lib/pathtracer/legs.js`, which
  `builder/pointsmode.js` now draws its legs with too. The ruler's points and lines are the Points mode's light grey;
  a green of their own read as the y leg.
- **A click on a point removes it**, and its neighbours are joined. Clear removes the points with the pins and the
  area.
- **A drag on a point moves it**, over the surfaces: it is picked again as the mouse goes (one pick at a time, then
  the newest place the mouse has reached) and stays where the last pick put it. Its name, its line and its place in
  the line are kept, so its stretches, legs and total follow. Over nothing (the sky), it waits where it last found a
  surface. **A pin moves the same way** and reads again where it lands; over the sky it stays on the screen, as a pin
  placed there does. The cursor is a hand over a point or a pin a press would take, and a ring marks the one being
  dragged.
- **A click where nothing is hit** (the sky) places nothing and shows "nothing to measure here" for a moment.
- **A drag elsewhere turns the view, with Pin or the ruler on**; a click (moving 3 px or less) still places. The press
  is kept from the camera until it has moved more than 3 px, then handed to it as the press it was, so a click's wobble
  does not turn the camera and restart a picture the pins are reading. The builder's selection now leaves alone a press
  that another tool has marked (`builder/overlay.js`, `defaultPrevented`), so the handed press selects nothing. The
  middle button (pan) and the wheel were never the tool's, before or now (read in code). **Area** keeps its drag: the
  drag is the rectangle. The builder's hover over its handles leaves the cursor alone too, while Pin or the ruler is on.
- **The digits are the surface tolerance's at that point** (`RT.tolerances`): the pick's march stops once it is within
  the tolerance of the surface (`core/pick.js`), so a finer digit would come from the march, not the shape. A scene
  100 mm in size with the automatic tolerance shows two decimals (0.01 mm). For a shape whose distance is a bound
  rather than exact, the surface can be further than that.
- **Like a pin, a point stays on the spot of the surface that was clicked**: it is projected again every frame, and a
  line running behind the camera is cut where it passes it (`genrays.js` clipToView). Unlike a pin, it reads nothing
  from the picture: its numbers are fixed once picked.
- **Save as CSV** adds a `point` row for each point (x, y, z, unit) and a `distance` row for each stretch (`A-B`, with
  the length in `value` and the step from A to B in x, y, z, so a height or a width can be read off). `M.readings()`
  gives `points` and `distances`.

**Checked:** `measure.test.mjs` (names, decimals, which points join, lengths, units mixed across scenes, the legs).
The shell's headless check (`example.check.mjs`) drives the real tool over a stand-in pick and camera: three clicks
and a Shift-click, a click on the sky, the lengths, the CSV, a point removed, the ruler off and on, Escape, Clear; and
with stand-ins for the camera's and the selection's listeners, a click heard by neither, a drag handed to the camera
where it began and marked, a 2 px wobble still a click, Pin the same, Area keeping its drag, and with nothing on a
press heard by both; a point dragged to a new place (its name, line and stretch following, the camera not told) and
onto the sky (waiting at its last surface), a pin dragged and dragged onto the sky, the cursor a hand over a point.
Over the real builder, `transform.check.mjs` (the selection, its hover) and `points.check.mjs` (the shared legs) still
pass. **Not seen on hardware.**

**What to look at:** open the analysis drawer (bottom right), switch on the ruler and click two points on a surface
whose size you know: a box's edge, or a lens's thickness. Does the length match, and do the coloured Δx, Δy, Δz
legs? Do the points and lines stay on the surface as you orbit? Do the labels stay readable over a busy picture? Then
drag to turn the view (the ruler still on) and click a point on a surface the first view did not show: the view
should turn, and the click should select no object. Then drag a point along the surface: do its lines and numbers
follow, and does it stay on the surface? Then Shift-click a fourth point, and check the Σ and the new line.

## 0.67.3 — 2026-10-19

**The comments and document lines the tutorial found wrong, corrected.** Writing the tutorial found thirteen places where
a comment or a document says what the code, or its own numbers, does not; chapter 33's board listed each as a card, with
its words. Twelve were words only. Each was checked against the code before it was rewritten (read in code, unless said).
The comments in the code each say in a line what they said before, or point to one that does; the history is here for
the documents. Nothing the renderer runs changed: the WGSL edits are inside comments.
- **`tracebasics.js`, light sampling's WHY:** the sun is 0.000067 sr (0.53° across, `photometry.js` sunCone), so a
  cosine-weighted bounce finds it about once in 47,000 with the sun overhead (its solid angle over π). It said "about
  0.03 steradian" and "once in two hundred": the old sun, drawn 21 times too wide, and the odds of a direction picked
  evenly.
- **`tracebasics.js`, the old random numbers:** counted over all 2³² states (the tutorial's test does), a window of
  0.0001 got 0.95× to 1.83× of its share and one of 0.001 0.96× to 1.04×, on a grid of 1/10,485 for seven-eighths of
  the states. It said 0.08× to 3.2×, 0.96× to 1.29× and about 1/2600.
- **`tracebasics.js` LUM_CODE:** the log code's step is 80 stops over 2²⁴ codes, 4.8e-6 of a stop. It said 2e-5.
- **`tracebasics.js`, Russian roulette:** since 0.10.0 every trace runs the worst-case iteration budget, which never
  shrinks (`raytrace_main.js`, THE ITERATION BUDGET IS THE WORST CASE), so roulette saves only the work inside an
  iteration. It said roulette should earn its keep "in a scene deep enough for the budget to shrink".
- **`wavefront.js` and `uniforms.schema.js`, the step cache's lazy fill:** in the run they cite (0.33.1,
  `roadmap/ARCHITECTURE.md`), filled once was 6 to 22% faster in eleven of the twelve pairs (six scenes, two looks), and
  2% apart, within the run's noise, in the twelfth. They said "on every scene".
- **`raytrace_main.js`, A SAMPLE OVER SEVERAL FRAMES:** the count of batches is rounded up (`Math.ceil`), so a batch can
  fall a little under SLICE_MIN_RAYS: 921,600 camera rays make 57 batches of about 16,168. It said "nor batches under
  SLICE_MIN_RAYS".
- **`raytrace_main.js`, what one buffer may hold:** a shade queue item is 272 bytes since 0.61.0 (493 k rays in a
  128 MiB binding), 288 only from 0.44.0 to 0.61.0, as the same file says above it. It said 288 "since 0.44.0".
- **`docs/TESTING.md`, `optics-farfield`:** cos⁵'s beam angle is 2 acos(0.5^(1/5)) = 58.95°, what `tests.js` expects. It
  said 58.98°.
- **`docs/TESTING.md`, `haze`:** the status starts with its answer, "**answered** by the third press", and the first two
  presses follow it. It began "open — the first press", though the same cell recorded the answer.
- **`roadmap/PLAN.md`:** frosted glass's "no evaluable BTDF" is cited by its words in `materials_pbr.js`, not as
  `materials_pbr.js:306` (it is at 368 today); the medium probe is `tracebasics.js` mediumBeyond, not
  `materials_pbr.js:626`; and item 4 says the camera has had a thin lens, with depth of field, since 0.43.0
  (`lens.js`, `genrays.js`), as the plan says further down, and that f-number, shutter, ISO and sensor are not built.
  It said depth of field was "not built".

**The tutorial** (`tutorial/`): the twelve cards are off chapter 33's board, which holds 42 now, and its step on what
the tutorial found says they were corrected in 0.67.3. Chapters 12, 13, 14, 16, 26, 28 and 31, which each told of one,
now say what the comment said until 0.67.3 and that it was corrected; their four excerpts of `tracebasics.js` were
re-read against their pages and stamped. Chapters 9, 17, 20, 21 and 30, named on a card, did not tell of it and are
unchanged. The tutorial's test now holds chapter 31's words to the row's 58.95°. The two rewritten sections, chapter
33's and chapter 14's, were each read by a new blank reader (`tutorial/review/REVIEWS.md`, round 10): chapter 33 now
tells the twist for a reader new to it, and chapter 3's "up to 15% shorter steps" for the exact divisor is up to 13%
(the divisor up to 15% larger: 1 / 1.1547, computed).

**Left open, for you to decide:** the one card that is code, not a comment. The twist and bend modifiers
(`builder/modifiers.js`) divide distances by `sqrt(1.0 + rate * rate * extent * extent)`, √(1 + c²), but a move can be
stretched by (c + √(c² + 4)) / 2, up to 15% more, so a 0.9 step can be about 3% longer than the distance (chapter 3,
measured by the tutorial's test in node: a plate tilted 45° at the edge of a twist's extent keeps a slope of 1.14). The
exact divisor, up to 15% larger, would make a twist's steps up to 13% shorter, so more of them. The code is unchanged
and the card stays.

**What to look at:**
- **The first start may compile slowly, once.** The comments in `tracebasics.js`'s shader code are part of the kernels'
  text, so the kernels that hold them are new to the browser's shader cache (inferred: it keeps a kernel by its text,
  as `docs/PERFORMANCE.md` says of shade). The picture should be the same as 0.67.2's; nothing it runs changed.
- **In the tutorial** (`/tutorial/`), chapter 33: the board's *found here* column holds one card, the twist's, and its
  step names the twelve corrected. Chapter 14's note beside the light-sampling excerpt is headed *A stale number,
  corrected*, and the excerpt ends on the comment's own line about what it said.

## 0.67.2 — 2026-10-18

**A developer tutorial beside the program: its plan, its figure kit, eight styles and all thirty-four chapters**
(you: "a tutorial for shadytracer, parallel to the program … that explains the inner workings of the code … interactive,
2D visualisations … a solid toolkit for that so it looks the same everywhere … start with a plan and list of contents,
then a few pages … make a few mockups of different styles"). Nothing in the application changed: the tutorial is
`tutorial/`, which Pages serves beside it.

- **The plan and contents** (`tutorial/PLAN.md`; the pages read the same contents from `tutorial/kit/chapters.js`):
  34 chapters in ten parts, from rays and distance fields through light, surfaces, path tracing, caustics and
  photons, haze, the GPU and wavefront tracing, to every speed trick and how its cost was measured. Each chapter has the
  same shape: the question, the idea with a live figure, the maths in a fold-out, the real code, the tricks stamped
  measured / read in code / inferred, what went wrong before, things to try.
- **Written as drafts:** chapter 0, *How to read this* (a chapter's parts, the figure key, why the flat world's light
  falls as 1/r and 3D's as 1/r², excerpts and stamps, where a measured number comes from, running the program and its
  tests); chapter 1, *Rays make a picture*; chapter 3, *Building and bending shapes* (the three joins hard and blended,
  the blend's normal and the warped fillet, which solid a point is in, a twist's step bound, a noise relief and its
  shell); chapter 4, *Which way is up* (normals by a shape's own formula, forward and central differences, the f32
  grain below the renderer's floor of 128 spacings, emulated with `Math.fround` as `floor.test.mjs` does); chapter 12,
  *Dice and averages* (π from darts with the renderer's own error bar, the spread against 1/√N, the old random numbers
  against PCG4D's); chapter 13, *Following a path* (a path's throughput, the bounce cap's lost light, Russian roulette
  off against on, as the engine plays it); chapter 15, *Two ways to the light* (Veach's plates in the flat world:
  lamp points, plate directions and MIS from the same random numbers, and the two densities and their weights);
  chapter 16, *Every glowing thing is a light* (glow found by the paths that hit it, Crofton's random lines, the
  brightness code); chapter 17, *The camera's lens* (the thin lens's blur by `lens.js`'s own `lensImage`, and a 3D
  picture with depth of field through its `lensDisc` and `lensRay`); chapter 5, *Measuring light* (lumens, candela, lux
  and luminance; a glowing panel whose pixels read the same at any distance while its lux falls as 1/d²; the sun's
  luminance from its illuminance and width by `photometry.js`'s own `discLuminance`; a white floor's ρE/π against the
  user's measured rows, 21,826 against 21,827.2); chapter 6, *Colour* (a band or a hot body against `spectral.js`'s
  colour-matching functions; the chromaticity diagram with a point to drag to its CCT, Duv, exact and clipped RGB; the
  user's three LEDs mixed by `colorimetry.js`'s own `mixToTarget`, 310.5 / 673.0 / 16.5 lm); chapter 7, *From light to pixels* (the meter as
  `autoexposure.js` runs it, mirrored on an outdoor scene and a lamp-lit room, black voting as it used to; the six
  tone curves ported from `rendertoscreen.js`; 8 bits kept linearly against sRGB); chapter 8, *Diffuse and mirror* (a matte point's bounce
  directions and cos θ circle, a room whose wall becomes a mirror the shadow rays cannot see through, the white furnace
  in the flat world, which gains mirrors); chapter 9, *Rough and shiny* (a GGX lobe and its
  visible-normal draws, E against the renderer's old and new table grids, the old density right only straight on, on
  a teaching mirror of `microfacet.js` that reproduces its comment's 0.97850); chapter 10, *Glass* (Snell and
  Fresnel at an interface, a pane's bounces summed to (1 − R)/(1 + R) and Beer–Lambert, parallel light through a
  ball, all on `optics/fresnel.js`); chapter 11, *Rainbows* (white light through a prism at each wavelength's
  index, Cauchy through n_d and the Abbe number, the wavelength draw whose weights average to 1, a dichroic coat on
  three channels); chapter 18, *Caustics* (a glass ball over a sunlit floor, its picture made by the camera's paths,
  by light tracing, by both with ShadyTracer's split of path space and by both without it, the caustic counted nearly
  twice; who counts each kind of path, a caustic seen through glass nobody's until the photon map; the learned
  emission map, 11.7% of photons connecting evenly and 61% learned; the flat world gains glass, a sun and a light
  tracer, held to the camera's own pictures); chapter 19, *Photon mapping* (the same ball behind a pane of glass, its
  caustic through the pane found by the camera only by chance and gathered from photons stored on the floor; a
  radius's blur against its noise; one point's estimate over 300 samples with the radius held, settling on the light
  averaged over its window, and shrinking by Knaus and Zwicker's schedule towards the exact value from 400,000 rays;
  the hashed grid with `sppm.js`'s own hash and sub-list rule, a collision, and the budget right on average over every
  start); chapter 20, *Dust in the air* (free flight drawn by `haze.js`'s own `hazeCollideJS`, and one ray's march
  stopped where its particle falls and moved back, the user's own sketch; Henyey–Greenstein by `hgEvalJS` and
  `hgSampleJS`; a sunbeam through a window into a dusty room, found by the phase function's bounces alone and by aiming
  at the sun from the air; the dust's furnace with its two controls, and the eye turned to the sky reading 1 with no
  noise, as the first press of the bench's haze row did; the flat world gains a haze box, held to the single-scattering
  integral); chapter 21, *A GPU for beginners* (128 rays as lanes in lock-step, each group as long as its slowest
  ray; a uniform struct laid out by WGSL's rules and ShadyTracer's own UB, by a mirror of tinywebgpu's packing that the
  test holds to the real one; the workgroups a pass over a picture asks for against the 65,535 limit the resolve kernel
  ran into); chapter 22, *Wavefront path tracing* (a sunlit room's 1024 paths run as ShadyTracer runs a sample, by a
  flat-world wavefront that reads what the path tracer reads: each iteration's queues, the drained tail, the worst-case
  budget, a short one flushing and cutting; one iteration kernel by kernel; one big kernel against the wavefront as
  lane-time in a model); chapter 23, *Adding up light on a GPU* (threads adding to one pixel by a plain load and store,
  an atomic add and a compare-and-swap loop, in lock-step or interleaved; the old fixed-point frame buffer against an
  f32 on a line of light values; a sample in batches by `photons.js`'s own `planBatches`); chapter 24, *From scene
  tree to shader* (a flat scene of one group as code with uniforms, baked by the engine's own `bake.js`, and as data,
  each edit counted as a uniform write or a compile; a kernel's inlined size by `wgslgraph.js` against
  `compileprogress.js`'s fitted compile model); chapter 25, *Measure first* (the plan that was reverted, told by the
  benchmark's first full run; one sample's compute passes as timestamps, the times a model and the reading the engine's
  own `kerneltime.js`, rounded as a browser rounds them; the same code's drift, and two builds compared in separate
  runs or interleaved under a model of it); chapter 26, *Fewer and cheaper steps* (a shelf of six objects, two with
  reliefs, and 48 camera rays with every step's cost counted: every object at every step, culling boxes on every object
  and on the dear ones only, the reliefs in their shell; why only at the root, a lens and a blend with one disc culled
  inside the join; one relief divided everywhere or shelled, with the modifier's slope bound or the measured one; the
  step cache's balls, its own cell and the cells ahead, and the fill that read the copy with boxes); chapter 27, *Faster
  compiles* (one scene's kernels compiled blocking the page, off its thread one at a time and all at once, from the
  user's measured times for six scenes; a builder session with the pipeline cache on or off, and the four kernels that
  declared the scene's uniforms before 0.10.0 doing so or not, each build predicted by `compileprogress.js`, every
  kernel's job in a table; the bar counting kernels against the bar by the clock, and a machine
  learning its own rate); chapter 28, *Feeling fast* (the governor frame by frame, today's rule held to the real
  `render-loop.js` and the one its comment says it replaced, hunting and tracing frames of no sample; a drag through
  the real `interaction.js` and `quality.js`, held or only poked; the slice's cap on a light scene, held to the real loop told what each
  frame traced; a heavy sample in slices and a heavy frame in submissions; six offscreen samples one in flight or two, in `runSamples`' own order); chapter 29, *Noise, bias and
  checking* (one pixel of a lamp-lit corner read four ways, the whole path, a bounce cap, a firefly clamp and a moving
  window, each with the error bar `measure.js` keeps, against a true value computed over a million paths: precise and
  wrong side by side; the white furnace with one disc, its rows and a control, on a working page and broken the two
  ways ShadyTracer's was, every row and the control reading 1; a thousand pixels' error bars against their real spread,
  and the bench's seRatio catching an EMA window taken for its count); chapter 30, *Numbers have grain* (a
  tolerance fattening every shape: a 2 cm lamp traced too large, in the flat world and by Steiner's formula in 3D, the
  bench's 1.22 and its pair's 0.82; two slabs whose 0.5 mm gap a ray leaving the first steps over; the tolerance's three
  terms against the distance from the origin by the engine's own tolerances.js and photometry.js, and the floor before
  0.36.0; a few lines of an engine kernel with one planted, through the real unitlint.js against the real boundary);
  chapter 31, *The optics bench* (a cos^n source's rays binned by direction with `farfield.js`'s own farBin into
  intensity on a polar diagram, its peak read high by the largest of many noisy bins and the beam angle with it, and
  pooling round the axis; the same source over a floor mapped by `detmap.js` plain, Gaussian and by the photon map's
  nearest hits; a ray total in a 32-bit float stalling at 2^24 against the optics kernels' integer pair);
  chapter 32, *A ray tracer in one page* (`tutorial/kit/onepage.js`, the figures' path tracer in 88 lines and no
  imports, read part by part: one ray marched where you aim it, the room's picture from 1 to 64 samples, aiming at the
  lamp, and a mirror in four lines; each part beside the engine's file it grew into; the test holds it to `flatland.js`'s
  picture on the same random numbers); chapter 33, *Open problems* (a board of 54 open items, each quoting its
  document and held to it by the test: 20 bench rows built and never run on a card, read from `docs/TESTING.md`'s own
  status column, with every row it calls open on the board; 9 numbers measured and not explained; 7 designs not built;
  4 limits stated; 13 comments and plan lines these chapters found saying what the code does not); chapter 2,
  *Shapes as distances*; chapter 14, *Aim at the light* (next event estimation); the contents
  map; a glossary of 150 terms, each linked from the pages with a card on hover or tap.
- **The kit** (`tutorial/kit/`): one pen draws every figure in the style's colours and line; a figure is a spec with
  state, controls, drag handles and steps that the paragraphs beside it trigger as they scroll by. The figures trace a
  flat world (`kit/flatland.js`): signed distance shapes from the help's 2D mirrors of `sdf.js`, sphere tracing, a
  camera, a path tracer with and without NEE whose per-pixel error bars are `core/measure.js`'s own. Code on a page is
  never pasted: it is found by name in today's file when the page opens (`kit/excerpt.js`), with its lines and a link
  to them.
- **3D where it shows more** (`kit/space.js`, z up as the engine's world): figures stay flat where a slice says it
  best and turn 3D where depth is the point. Chapter 1 shows the screen as a grid of pixels, its rays and the picture
  they make, turned by dragging. Chapter 2 sphere traces a small scene into a real picture and shows how many steps
  each pixel's ray took. Chapter 14 path traces a small room live, without and with NEE side by side. In 3D the real
  laws hold, so the test holds it to them: a point light's I cos θ / d², a glowing ball's π L sin² α, a room's pixel
  with and without NEE agreeing.
- **A stale comment caught:** the NEE comment in `tracebasics.js` says the sun is "about 0.03 steradian" and found by a
  cosine-weighted bounce "roughly once in two hundred tries". That was the old sun, drawn 21 times too wide (441 times
  the sky), and two hundred is the chance for a direction picked evenly; a cosine-weighted bounce finds that sun about
  once in a hundred. The real sun is 0.000067 steradian (0.53° across, `photometry.js`), found by such a bounce about once
  in 47,000. Chapter 14 quotes the comment and says so; the comment itself is unchanged.
- **A gap found in the twist's step bound, reported, not fixed:** the twist and bend modifiers
  (`builder/modifiers.js`) divide distances by √(1 + c²), c = rate × extent, which is how much the twist stretches a move
  along its axis; the most it stretches any move is (c + √(c² + 4)) / 2, up to 15% more. Measured by the tutorial's
  test (node, 64-bit, on a copy of the modifier's arithmetic): a plate tilted 45° at the edge of a twist's extent keeps a
  slope of 1.14 after the division, so a 0.9 step can be about 3% longer than the distance; a twisted box stays under 1.
  Chapter 3 shows it in the flat world and says so; the modifier is unchanged.
- **A comment's numbers that its own formula does not give, reported, not changed:** `tracebasics.js` says the old
  random number output `fract(f32(state) / 671040)` put 0.08× to 3.2× of a window's share into windows of 0.0001 and
  0.96× to 1.29× into windows of 0.001, on a grid of about 1/2600. Every one of the 2³² states counted (the tutorial's
  test, in node): 0.95× to 1.83× and 0.96× to 1.04×, on a grid of 1/10,485 for seven-eighths of the states (the grid
  wraps 3200 times, which 1/2600 leaves out). The old code is not in the history, which starts at 0.46.0. Chapter 12
  says both and keeps the comment's point: a bias in small windows that no number of samples removes.
- **A third comment number, smaller:** `tracebasics.js` LUM_CODE says the log code's step is "2e-5 of a stop"; from
  its own constants (80 stops over 2²⁴ codes) it is 4.8e-6. Chapter 16 says so; the comment is unchanged.
- **A comment's verdict out of date, reported, not changed:** the Russian roulette comment in `tracebasics.js` says
  roulette "should earn its keep in a scene deep enough for the budget to shrink". Since 0.10.0 the number of rounds a
  sample gets is the worst case, never shrunk (`raytrace_main.js`, "THE ITERATION BUDGET IS THE WORST CASE"), so
  roulette can save only the work inside a round. Chapter 13 says both, stamped read in code; whether that work is ever
  worth saving is not measured.
- **Eight styles, for every reader** (you: "make the style a dropdown, expect to add more styles later. We'll keep this
  in for everyone. give them names"; then "use different fonts for the lab notebook; more hand drawn technical. Add
  more Styles. I like the drafting sheet, but make versions with sans serif, thin lines, minimalistic as well"):
  *Lab notebook*, lettered throughout in Architects Daughter, an architect's even hand (it was Kalam headings over a
  book face); *Chalkboard*, chalk on a green board in the dark and marker on a whiteboard in the light; *Blueprint*;
  *Drafting sheet*, and three versions of it: *Drafting, sans serif* (IBM Plex, condensed capitals), *Drafting, fine
  line* (hairlines, light Jost capitals, no grain) and *Minimal* (no frame, a white page, thin lines, Inter); and
  *Risograph*. Each is light and dark, chosen by name from the menu at the top right of every page and kept on the
  reader's device. They are listed once, in `tutorial/kit/styles.js`; a new style is a CSS file, its `@import` and an
  entry there, and the test fails if a style misses a token or a dark colour. `tutorial/styles.html` shows each with a
  labelled sample and its key to the figures' colours, its cards made from the list. Their typefaces are kept in the
  repository (`tutorial/kit/fonts/`, 42 latin and greek woff2 files of 20 families, each family's OFL licence beside
  them, THIRD_PARTY.md), fetched once by `tutorial/kit/fonts/fetch.mjs`: the tutorial loads nothing from another site.
- **Colour words follow the style.** The text names what a figure draws by its colour ("blue while they bounce"), and
  the drafting styles draw it black and orange-red. Each style now names its own colours (`--say-*` tokens), and a
  word marked `data-say="cam"` is rewritten to the style's own when the page opens or the style changes, here and on a
  styles-page card alike; a figure's own labels ask the pen (`pen.say`). The test checks every marked word names a role
  every style names.
- **Every figure answers the hand** (you: "make images more interactive … try to make every chart, graph etc
  interactive, even if it is a little bit"): every chart reads out the values under the pointer (a tap on a phone), in
  a box beside it, from the kit (`kit/plot.js`, `pen.hover`, `pen.tip`), and the hand-drawn ones (the darts' spreads,
  the old random numbers' windows, the MIS plates' strips) say what they are pointed at too. Figures that had nothing
  to touch got controls: chapter 13's roulette (the walls, where roulette starts, and survivors keeping their β, the
  unfair game, which loses a third of the light: 0.233 against 0.346), its one path (the walls' albedo, a bounce
  limit, which pixel), chapter 12's spreads (how many estimates a column), chapter 15's plates (samples, new random
  numbers), chapter 16's glow finder (drag the ball out of sight, new paths), its random lines (new lines) and its
  brightness codes (a brightness of your choosing, both codes and what each reads back as), chapter 17's focus plane
  (drag it).
- **Chapter 14's room, quieter** (you: "show only NEE too. the image shows a lot of random lines, moving, its hard to
  see"): *Without NEE*, *NEE only* and *Both*, in the flat room and the 3D one; the flat room's drawn paths are three
  of the chosen pixel, traced from their own seed and still until *Other paths*, the pixel or the room changes (they
  were the last few the pictures traced, replaced every third sample), and *Show paths* hides them.
- **Shapes you can move** (you: "make SDF elements draggable (the blend mode is not very visible now, the shapes are
  too far apart)"): in chapter 2's distance field the circle and the box start touching, both drag by a handle at
  their middle, and a blend slider (shown only while they are blended) widens the fillet. The ball, the block and the
  wall of the march, the room's ball and block in chapter 1, and the block and the room's shapes in chapter 14 drag the
  same way.
- **Read by a blank reader** (you: "have every page read by an independent agent … that has no knowledge about
  shadytracer"): `tutorial/review/extract.mjs` writes each page as a reader meets it, text and figure screenshots, and
  a fresh agent that may read nothing else reads it as a beginner, answers a quiz and says where it got lost
  (`tutorial/review/README.md`). The first round's reports are kept whole, and every finding is answered in
  `tutorial/review/REVIEWS.md`. The worst were figures that did not show what their paragraph said: chapter 1's shadow
  ray hit the block, not the ball; chapter 2's squeezed circle stepped right over the shape while its readout said it
  stopped at the surface; chapter 14's blocked lamp was hidden entirely. All fixed, with a new figure for the cosine law
  (chapter 1, *Light at a slant*), the NEE fold-out rewritten, the sun's numbers made to agree, and two kit bugs found
  by them: a hidden control still showing, and an angle mark drawn the long way round. A second round of fresh
  readers, on the revised pages, answered every quiz question from the page alone and found the numbers consistent;
  what they found next (why one eye ray is enough, why aiming is quiet, why a ray inside a ball does not stop, a
  WGSL excerpt labelled JavaScript, colours shared between meanings in three styles) is fixed too, each finding
  answered in `REVIEWS.md`. A third round read the eight new chapters (0, 3, 4, 12, 13, 15, 16, 17) once each: every
  reader could say each chapter's idea back, and was lost where a step of maths assumed calculus, where a number in the
  text did not show its working against the readout (0.48 from a formula giving 0.175; 0.96 from numbers giving 0.98),
  or where a word named a colour or line the figure drew otherwise. Each chapter was revised for it, every finding
  fixed or answered in `REVIEWS.md`. A fourth round read the same eight again: round 3's fixes held, and the readers
  found three figures that did not show what their paragraphs said. Chapter 16's tight boxes were drawn off the canvas
  (`pen.rect` takes world units and was handed pixels); chapter 17's streak ran off the top of its picture; chapter 0's
  3D side could not be counted (it now catches 16 rays at r = 1 and 4 at r = 2, with a close-up). Chapter 16 now lists
  its cells as often as the engine does (every second sample, `EMIT_EPOCH`, tested against `raytrace_main.js`), so a
  one-sample picture aims at nothing yet; chapter 17 explains why a lens focuses and why a point camera cannot see a
  floor through glass, and shows the grain of a 2-sample picture; chapter 0 says how the renderer works before its key,
  and what a terminal and `localhost:8000` are. The key gained a glowing line. `tutorial/review/affected.mjs` died once
  the branch's diff passed `execFileSync`'s 1 MB default (ENOBUFS); its buffer is raised. Rounds five and six read
  chapters 5 to 11, two fresh readers each. The first found one gap in five of them, picking a direction with chance
  p and dividing by p, used as if known before chapter 12 teaches it: chapter 8 now teaches it where a renderer first
  picks a direction (a pupil asked at random, the answer times 30). They also found four statements that were wrong,
  each checked and fixed: the diamond ball's rays "going round" (no ray lit from outside is trapped in a ball: it
  meets the far side at the angle it was bent to; the rays cross inside at 0.704 radii, now marked), the colour
  diagram's edge crossing the map (the fitted curves fold back past 427 and 644 nm, and the edge was drawn from 380
  to 700), PBR Neutral's "lift" of the dark tones (it takes 0.04 off), and grazing light losing more to one
  reflection (it loses less). The second round found three of the first round's own sentences wrong (chapter 9's
  "top tenth" of a range that is its last hundredth, chapter 7's 18% grey "at 0.36", chapter 5's two rows with one
  listed), now fixed, and steps of reasoning said as facts, each now shown. Round seven read chapters 18 to 24. Every
  reader met words the page took from earlier chapters (sample, NEE, the flat world, lane, resolve), so each page now
  says them in a few sentences of its own. Five statements were wrong and are fixed: chapter 18's caustic seen through
  glass "missing from both" sides (the engine keeps it on the camera's side, found by chance); chapter 23 reading resolve's `n == 0` return and `UB.maxaverages` as they
  are not; chapter 24's section numbers; chapter 21's padding as described against its figure. The excerpt locator cut
  a function whose parameters hold braces at those braces; it now looks for the body after the parameter list. Round
  eight read them again: the recaps held, and following one reader's sum (49 rays stopped, 48 in the shade queue)
  showed chapter 22's model did not follow the engine. A ray out of steps goes to shade, and a path cut on the last
  pass hands nothing in and is left out of its pixel's average by resolve, where the model had counted it dark. With
  the engine's rule a short budget costs mostly samples, as the flush's comment says, and light only when very short
  (over 20 runs: the mean held at 12 and 10 iterations, fell 4% at 8 and 30% at 4); round seven had called that comment
  wrong, and the page and REVIEWS.md now say what the model shows.
- **Chapters 25 to 33** (round nine, two readers each): chapter 33's second reader caught "card" meaning a graphics card
  and a card on the board in one paragraph, and a step opening one card's box showed `pen.tip` running a wide box off
  the canvas's left edge (it checked only the right; now both, for every figure). Chapter 32's readers asked for
  pictures, a whole path and the lamp's outline being picked from, now drawn; and one reader's question found the page
  telling the old kit's error the wrong way round for its room (at four bounces aiming read brighter, the extra bounce
  outweighing the thin lamp). Chapter 31's first reader caught C's bins called 5° (they are
  15°, 24 to a turn) and the Gaussian map's middle, 831 lux, called the blur's bias: over 120 runs it averages 913, 4.4%
  under the true 955, and 831 is that and the run's noise; its second found the 0.7 curve's clearest rise above 1 left
  unexplained (0.7 is added as 0.75 while the total is 1 to 4 million) and the polar diagram unreadable without knowing
  where the light sits. Chapter 30's first reader asked why two
  slabs 0.5 mm apart read exactly one slab, and the answer corrected the page: not the ten tolerances a ray leaving a
  surface is moved on, but the twenty across at which the medium beyond a face is asked (`tracebasics.js`
  mediumBeyond); past the gap it finds glass, so the face between reads glass to glass. Its second reader found "the
  floor passes the setting far outside the scene" false for a capped scene, which the page now says. chapter 28's second reader did the page's arithmetic and
  found two sentences wrong: the slicing floor's batch count is rounded up, so 921,600 pixels make 57 batches of about
  16,168 rays, a little under the 16,384 the engine's comment says no batch goes under (reported, not changed); and
  every batch runs all the iterations, 24 at the defaults and 38 at High quality. Chapter 29's readers asked for the
  error bar's arithmetic, now a fold-out, and found its seRatio of 1.08 outside the "3%" given for its noise: measured,
  seRatio spreads by 3%, and that set is an unlucky draw, which the page now says. Chapter 28's first reader found its governor
  figure at odds with the code: the live view's 30 ms slice holds a light scene to the samples that fit it, which the
  figure left out; it now has the slice as a choice and a step of its own, held to the real loop. Chapter 27's second
  reader found the page saying every kernel once declared the scene's uniforms: it was four (the 0.10.0 entry and
  `genrays.js` say so), and the figure now models those four. The excerpt locator cut `export function` and
  `export async function` excerpts at their parameters' braces; it now passes the parameters for those too. Chapter 25's readers found two steps showing nothing new, four
  measures of spread called by one name, and the rounding's key idea missing; each is fixed, the last with a view of
  its own. Chapter 26's figures are tested against true distances, not the scene's own bounds: a box's distance can be
  more than a relief's divided field or a lens's formula, both underestimates, and never more than the truth. Its
  second reader found the sentence the argument rests on misleading ("a box's distance in place of what it holds"):
  the page now says what the code does, a skipped object leaving the union and the nearest skipped box capping the
  answer, and why that is safe under a smallest-of and not a largest-of.
- **The figures' own path tracer aimed at the wrong lamp, and one bounce too far** (found writing chapter 32, fixed in
  `tutorial/kit/flatland.js` and `kit/space.js`): the flat world's lamps are capsules, which the bounces hit, but its
  shadow rays went to points of the middle line, a lamp of no thickness; and the last surface of a path aimed at the
  lamp too, counting light one bounce further than a path without aiming reaches. In chapter 14's room bouncing read
  0.1326 ± 0.0014 and aiming 0.1213 ± 0.0004 (twelve bounces); allowed one, 0.0556 against 0.0870. The test's own room
  had a lamp 0.001 thick and too few paths to see it. Aiming now picks points of the outline facing the point (the far
  side sends it nothing) and the last surface does not aim, as pbrt stops; new tests hold a thick lamp to its closed
  form and a room to the same answer both ways at one bounce and at six, and the old kit fails them. What moved:
  chapter 8's room averages 0.1316 (was 0.1320); chapter 14's exact value is the capsule's, aiming's error bar ± 0.001,
  "about a fifth" for the smallest lamp (it said a sixth), and its fold-out and the NEE card say which points and not the
  last bounce; chapter 19's pane 0.323 without the map; chapter 20's room, one seeded run, retold from this run (its
  lucky pixel is 46 now).
- **Two things chapter 26 reports, not changed:** `wavefront.js` says the cache filled once was "6 to 22% faster" than the
  lazy fill "on every scene"; the run it cites found one scene, in one mode, 2% apart, within its noise
  (`roadmap/ARCHITECTURE.md`). And in the chapter's model a relief in its shell costs about its box test when far, so
  its box would no longer pay; every culling run on the card used the frozen Noise library, whose reliefs have no
  shell, so whether that holds is not measured.
- **Where to read more** (you: "add a box with recommended external references, eg where you learned the info. Inigo
  quilez definitely needs to be named. Probably more than once"): reading boxes beside the sections they belong to,
  every chapter at least one, from one list (`tutorial/kit/reading.js`) whose every link was opened and checked. Inigo
  Quilez is named all through chapter 2: his 2D and 3D distance functions (the code credits him shape by shape, and
  the box cites that line), his smooth minimum (chapter 2's blend is his quadratic one, its k four times his), his
  history of raymarching, distance estimation and interior SDFs for the "never too large" rule, his normals, and the
  two formulas of his that ShadyTracer measured and replaced, told with why his list is still where to start; and again
  in the glossary and in the plan for chapters 3, 4 and 26. "Where ShadyTracer learned it" is said only where the code's own comments credit the
  source, which the test checks.
- **The tutorial follows the code** (you: "any change to shadytracer will need a review of the tutorial to make sure it
  is still aligned"): a new section in CLAUDE.md makes it part of every PR. `node tutorial/review/affected.mjs` lists the
  chapters a branch touches: excerpts whose lines changed, citations, modules a figure runs, and chapters, planned
  ones too, that are about a changed file (`code` in `kit/chapters.js`, each path checked to exist).
- **A stamp written into a sentence, found and fixed:** `tutorial/stamp.mjs` took the first `>` after `<pre` as the
  tag's end, and chapter 2's excerpt of the 2D distance functions says `(x, y) => …` in its note, so the stamp went
  into the note and the page showed `data-hash="…">` in the middle of it. A tag now ends at the first `>` outside quotes
  (the stamper, `affected.mjs` and the test alike), the test stamps a page with such a note, and every page is checked
  for an attribute written inside another.
- **Two kit bugs, found by the new chapters:** a progressive figure was drawn once before its work was reset, so
  one that keeps its sums in state made by `reset` failed in the browser while the test, which resets first, passed
  (`kit/figure.js` resets first now); and `tutorial/test/pages.check.mjs` checked a list of six pages typed in when there
  were six, so no new chapter was ever opened in a browser by it (it reads the written chapters from the contents now).
- **Checked:** `node tutorial/test/tutorial.test.mjs` (in CI) holds the pages, links, glossary and excerpts to the
  contents and today's source, draws every figure and step into a recording canvas, and tests the flat world against
  2D closed forms (a point light's I h / (x² + h²), a lamp's L (sin φ₂ − sin φ₁), a room traced with and without NEE
  agreeing within their error bars). Measured headless in Chromium (`tutorial/test/pages.check.mjs`, Playwright 1.56.1,
  in the container): every page in every style and theme loads with no error and every figure draws. That says the
  pages run, not that they read well.

What to look at:
- **Chapter 5, Measuring light**: drag the panel from 2 m to 8 m and point at its pixels; widen the sun to 10°; the floor's
  chart beside your card's numbers. Are the four units clear before the sun arrives?
- **Chapter 6, Colour**: slide the band from blue to red; drag the point off the triangle to the royal blue; drag the
  green LED. Does the coloured diagram read in your style, light and dark?
- **Chapter 7, From light to pixels**: the room with the headroom slid from 0 to 12; the tone curves on the orange
  light. Do the swatches look as your screen shows ShadyTracer?
- **Chapter 8, Diffuse and mirror**: drag the lamp round the matte point; the room's wall made a mirror; the furnace
  at albedo 1, then 0.7, then a bounce limit of 1.
- **Chapter 9, Rough and shiny**: drag the light round the rough metal at roughness 0.6; the table chart at 0.3; the
  old density at 60° and 80°.
- **Chapter 10, Glass**: drag the ray past the critical angle from inside; the pane at 78° and coloured; the ball at
  index 1.33, 1.5 and 2.42.
- **Chapter 11, Rainbows**: the prism's fan with the Abbe number slid from 90 to 15; draw 10,000 wavelengths; tilt
  the coating to 45°.
- **Chapter 18, Caustics**: the first figure in all four modes, the sun widened to 8°; the learning figure sending ten
  samples. Is it clear which side counts which light?
- **Chapter 19, Photon mapping**: the map on and off through the pane, then the radius from 0.01 to 0.4 while pointing
  at pixel 25; the shrinking radius with α at 0.25 and 0.95; the grid's gather point dragged, and the budget's starts
  pressed through. Does the blur-against-noise trade come across?
- **Chapter 20, Dust in the air**: the free-flight sheet with the mean free path slid; *One ray's march*; the phase
  function at g 0.95 and −0.95; the room's three ways, then g from 0.95 to −0.9 with the sun aimed at; the furnace's
  four steps. Does the beam read as a beam in your style?
- **Chapter 21, A GPU for beginners**: the lanes with each width and both orders, pointing at a group; the engine's
  UB, pointing at boxes; the picture sizes flat and by rows. Is it enough to read chapters 22 to 24?
- **Chapter 22, Wavefront path tracing**: the iterations slider from 24 down to 4; *Next kernel* through iteration 1
  and 2; the shading cost from 1 to 80. Do the queues' boxes make the ping-pong clear?
- **Chapter 23, Adding up light on a GPU**: the race's three ways in lock-step and interleaved, *Run again*, 16
  threads; the contribution dragged from a millionth to the sun; the batches at each size, the photon map on.
- **Chapter 24, From scene tree to shader**: drag the ball and add one in each of the three ways, watching the compile
  count; the objects and call sites of the second figure.
- **Chapter 25, Measure first**: the three views of the first figure; the second's passes, by kernel and by iteration,
  then rounded to 100 µs (do the outlined zero-length passes read clearly?), and *One pass, rounded*, dragging the pass
  across a tick; the third's four readings, then the true difference from 0 to 30% in separate runs and interleaved,
  *Compare again*.
- **Chapter 26, Fewer and cheaper steps**: the first figure's three box settings with and without the shell, pointing at
  a ray; the second's lens and blend with B culled inside the join, P dragged; the shell's roughness slid from 0.04 to
  0.3; the step cache's three settings, pointing at a jump to see its ball. Is the cost model's bar enough to follow?
- **Chapter 27, Faster compiles**: the first figure's three ways for each scene; *Next step* through the session, then
  the cache off, and the four kernels declaring the scene's uniforms at *Open B* (seven compile, not three), pointing at
  a row for its job; the maths fold-out's table against the *Learning the machine* readout; the bar with the build at 0.5, 1.3 and 3 times its prediction, pointing at
  the curves; *Learning the machine* from 0.15 to 6.
- **Chapter 31, The optics bench**: the beam at 20,000 rays with *Other rays* pressed a few times (is the peak ever
  low?), then 2 million, then pooled; is "the light, shining up" at the diagram's foot clear? The map from 1,000 to
  100,000 rays, each smoothing; the tally's weight 0.7 from 2^20 to 2^26.
- **Chapter 32, A ray tracer in one page**: drag the aim along the box's top and up to the lamp; the picture from 1 to 64
  samples, then aiming at 16, then the mirror. Is the code beside each part enough to write your own?
- **Chapter 33, Open problems**: the board in each view, pointing at cards. Is it the list you would want to work
  from, and is anything open missing from it?
- **The flat world's lamp, after the fix**: chapter 14's aim figure (aiming ± 0.001 against bouncing's ± 0.009) and its
  room at the smallest lamp; chapter 8's room; chapter 20's room in its three ways.
- **Chapter 30, Numbers have grain**: the lamp from 1 µm to 3 mm and 0 to 75°, the red rays the tolerance adds; the
  gap across the point where ten tolerances pass 0.5 mm; the three terms with the point dragged out past the scene,
  and the old floor's step; each planted line in the lint.
- **Chapter 29, Noise, bias and checking**: the four readings, then *Other paths* a few times on each: does the
  whole path's band hold the true value, and the cut one never? The furnace on each page (do the strips read as a
  picture of a disc?); the error bars from 2 to 512 samples, true mean and window, and the window's wrong error bar.
- **Chapter 28, Feeling fast**: the governor at 5, 20 and 60 ms a sample, both rules, and today's with the slice on; the drag held and only poked, as
  Draft and Sketch; the heavy sample from 20 ms to 20 s at each size (at 640 × 360 and 10 s, the white lines every 5 of the 24 iterations); one and two in flight with the recording slid
  past the card's time. Does the drag's timeline match how the view feels to you when you pan?
- **Chapter 16's first figure**: 1 sample (boxes, nothing circled), then 8. Chapter 17's side view, *near*: the ray from
  the lens's top edge, in its own colour, and its mark on the picture; and its 3D picture's *the first 2* samples. Chapter 0's lamp figure at r = 1 and 2.
- **The new styles.** Lab notebook's new lettering; Chalkboard (try it dark); the three drafting versions side by side
  on `tutorial/styles.html`. Do the drafting ones read the colours right: the text says "black" where they draw black?
- **Pointing at a chart.** Any chart: chapter 13's bars and curves, chapter 15's strips and densities, chapter 16's
  codes. Is the box in the way, and is it there when a finger taps on a phone?
- **Chapter 14's room**: *NEE only*, *Other paths*, *Show paths*. Is it calm enough to follow now?
- **Chapter 13's roulette**: switch off *Survivors divide β by p* and watch the average fall.
- **The reading boxes.** Chapter 2 above all: are these the sources you would send a student to, and is anything you
  learned from missing?
- **Chapter 1, sections 5 and 6**: the shadow ray now meets the lit ball, then a point in the block's shadow; and the
  new beam at a slant.
- **The stamps**: point at READ IN CODE on any chapter; the card says what it means.
- **The styles.** The menu at the top right of any page, and `tutorial/styles.html`: are the names right, and does
  each read well in light and dark?
- **Dragging the shapes.** Chapter 2, section 1: *Blended*, then pull the circle away from the box and back.
- **The direction.** Are chapters 1, 2 and 14 pitched right for a high-school reader who wants to build a renderer:
  too much, too little, the right figures?
- **The figures by hand**: drag the eye and the lamp in chapter 1, the ray's start in chapter 2, the lamp's size in
  chapter 14, on a phone too. Do the handles and the scroll steps feel right?
- **The 3D figures**: turn them by dragging. Is the mix of flat and 3D right? Are the CPU pictures fast enough on your
  machine? Measured in node in the container: one sample of chapter 14's two 44 × 33 pictures takes 113 ms, and the
  figure spends at most 14 ms a frame on it, so it adds a few samples a second. What a browser on your machine does is
  not measured.

## 0.67.1 — 2026-10-17

**A scene card dragged or clicked while the cards redraw is no longer lost** (you: "fix the flaky card-drag check").
`projects.check`'s card drag failed about one run in two, on `main` too. It had two causes, and one of them is the
application's.

**The strip** (`builder/scenestrip.js`) redraws its cards whenever what they show changes: a picture taken, a compile
begun or ended, any edit, found by its look four times a second. A card replaced under the mouse lost what the mouse was
doing with it. Measured headless in Chromium (Playwright 1.56.1, in the container):
- A card dragged onto another, with the cards redrawn between the move and the release, gave 0 of 6 reordered. Each try
  was on a fresh page. Not redrawn, 6 of 6 reordered.
- A click on another card, redrawn between its press and its release, chose nothing 6 times of 6.

Now, from a press on a card, the redraw waits. It is made at the release, once the click is made. If the press started a
drag, it is made when the drag is over, since a drag swallows the release. With that, 6 of 6 of each. A redraw just
after the press, before the drag starts, lost nothing even before (6 of 6).

**The check** (`workspace/test/projects.check.mjs`):
- **Drags by the mouse itself**: press on whatever card is under it, move, release. Playwright's `dragAndDrop` finds the
  card first and presses after. A card redrawn in between had its press held back by Playwright: a `pointerdown` and
  no `mousedown`, then a drag Playwright started and did not follow. Measured with the strip redrawn on the hover, in
  four sets of 6 tries: 6, 4, 4 and 2 reordered. Every failure was that one, on the old strip and this one. In the check, the redraw was the scene removed just before the
  drag, which the strip's next look draws.
- **Waits for what it needs**: for the cards to show the project's scenes before a drag, and for the order after it,
  not a fixed 100 ms.
- **New steps** redraw the cards in the middle of a drag, and between a click's press and its release. They fail on
  the old strip.
- Run 10 times in a row: every run passed.

**What to look at:**
- Drag a card onto another just after an edit, or while a picture of a scene is coming in. It goes before the other,
  and the cards show the new order once you let go.
- Click another card just as its picture arrives. It is chosen, and shows in Properties.
- Hold the mouse down on a card. The cards do not change under it until you let go: a picture arriving then appears
  on the release.

## 0.67.0 — 2026-10-17

**Each scene keeps its own timeline.** You asked whether the animation timeline's settings could be part of a scene,
and agreed to the defaults proposed: no undo step, the film's settings the scene's and the encoder's yours, a duplicate
bringing its timeline.

**What was wrong (read in code):**
- The Timeline was one for the whole page, in the browser's storage (`raytracer.timeline`, `tools/timeline.js`). It
  was not in the scene, the project, a scene file or an example, and switching scenes kept it.
- A track names what it moves by the node's id, and ids repeat between scenes: `n1`, `n2` … in each
  (`builder/model.js` newId). A track on one scene's `n4` stayed live in another scene with an `n4` that has a
  parameter of the same name, and playing it moved that object. Not tried: nothing in the code stopped it.
- A camera's lengths are in the scene's unit, so a camera distance keyed at 20 was 20 mm in one scene and 20 m in
  the next.

**Now:**
- **The scene's file holds its timeline** (`builder/model.js` TIMELINE): the fps, the duration, the tracks and their
  keys, and the film's size, renders per frame, from and to, and file name. A scene file, a duplicate, a project and a
  workspace each come with it. The scene format's version does not move, as for the view in 0.66.0: an older builder
  carries the field along unread.
- **Shown with its scene**, at the moment the camera and exposure change hands (`builder/demo.js` markShown), and
  whole: what a scene leaves out is the default (30 fps, 8 s, 1920 × 1080, 64 renders a frame, no tracks), never the
  last scene's. Playback stops on a switch. The playhead stays, and nothing is applied to the scene until you move it
  or press play.
- **Written as it changes** into the scene shown. It is no undo step (it never was), and an undo leaves it as it is.
  It is saved as an edit is, though: within the second, and a second tab's copy is made by it (`BUILDER.saveRevision`).
  A scene deleted from its card and brought back with Ctrl+Z has its timeline again.
- **Format, bitrate and "to disk" are yours, not the scene's**: kept in this browser (`raytracer.timeline.export`), the
  same in every scene.
- **Your timeline from before this goes to the first scene shown after the update**, if that scene has no tracks of
  its own, and is then removed from the browser's storage. Where no scene of the project is shown (the safe start), it
  waits for the next start.
- **A scene shown while a video records**: the recording goes on with its own timeline, and the scene's comes in
  when it ends.
- **SAVE… and LOAD…** in the export drawer still write and read a `.timeline.json`. A file loaded becomes the scene's
  timeline.
- **A library item being edited is a scene of its own while open**, so it starts with an empty timeline, and the
  scene you came from has its own back when you leave. Keys set in an item's scene are not saved with the item: the
  library keeps its objects (read in code: `library/edit.js` save).

**Tested without a GPU:** the model (the field's checks, whole when read, the film's settings only), the project (out
of the history, carried across a restore, in a duplicate and a scene file), the builder over a stand-in renderer
(handed over as each scene is shown, kept into the scene shown during a compile, no undo step, saved, a deleted
scene's back), and the Timeline panel in headless Chromium (kept, another scene whole, the encoder's settings kept, a
scene shown while recording, a reload, the old timeline taken once).

**What to look at** (in the browser):
1. Key a value in one scene (the camera's azimuth), then open another: its Timeline is empty, at 30 fps and 8 s. Go
   back: your keys are there.
2. Give one scene a square film and another 1920 × 1080: the frame over the picture follows the scene. Choose PNG as
   the format: it stays PNG in every scene.
3. Reload: both keep their timelines. Export a scene file and open it: the timeline comes with it.
4. Your timeline from before this update should be in the first scene you see after it. Say if it went to another
   scene, or nowhere.
5. Set keys, then Ctrl+Z an edit: the keys stay.

## 0.66.0 — 2026-10-17

**Each scene keeps its own camera, exposure and surface tolerance** (you: "switching between scenes almost always causes
the camera and exposure to be wrong"; the information "should belong to the scenes").

**What was wrong (read in code):**
- The builder kept a camera per scene beside the documents. It put back only the fields it had. An example's camera
  has no field of view, projection or lens, so those stayed as the last scene left them: the next example after
  *Depth of field* kept its open lens (inferred from the code; not seen).
- A scene with no kept camera (a file opened, a duplicate) took the live camera's numbers in its own unit: 330 mm
  became 330 m.
- The exposure was one for the whole project. Nothing on a switch changed it, and the meter eased over from the last
  scene's EV.
- A surface tolerance typed in Render settings › Ray marching was one number, in metres, for every scene, example,
  library item and new project. The automatic one was already right per scene: 1e-4 of each scene's size,
  recomputed when it is swapped in.
- Each example's environment named three settings. Sun and sky brightness, the sun's size, the turbidity and the
  studio's colour were whatever the scene before had.

**Now:**
- **The scene's file holds its view**: the camera with every setting, its lens too, and the exposure with every
  setting (`builder/model.js` VIEW). It is written as it changes, and put back whole when the scene is shown. A scene
  file, an example, a duplicate and *Copy to* all come with it. Moving the camera or the exposure is still no undo
  step, and an undo never moves the camera.
- **The meter starts again on a switch**, so a dim room shown after a street meters at once.
- **The scene row's Properties** have two folders, **camera** and **exposure**, folded until you open one, and
  remembered. They hold the popovers' own fields and follow a drag in the picture. **◇** flags a camera or exposure
  value for the Timeline: the + track then offers it beside the scene's flagged values. Before, flagging any scene
  value hid the camera and exposure from that list.
- **The surface tolerance is the scene's**: *surface tolerance* on the scene row, after the radius, in the scene's
  unit, 0 automatic. It is live, one undo step, and saved with the scene. The Ray marching row is gone; its box still
  says the tolerance in use. The optics trace follows it too.
- **A scene's environment is shown whole**: what it leaves out is the default, never the last scene's.
- **Old projects and workspaces are read into this**: each scene gets its kept camera and the project's exposure, and a
  typed tolerance goes to the scene being worked on. A scene with no camera at all is seen from the camera there is,
  converted to its unit.
- **A scene deleted from its card and brought back with Ctrl+Z (0.63.0) comes back with its view.** Undo snapshots hold
  no view, so the builder keeps the last view of every scene by its key, as the old per-scene cameras were kept.

**Every example reviewed** (worked out from each file's sizes, nothing rendered):
- **Office lighting** opened from outside the room: the camera was at y −2.35 m, behind the outer wall (−2.1 m), looking
  at its unlit outside. It now stands inside, 1.8 m from the work plane, with a 70° field of view.
- **Lighting a room**: a 40° field at 1.4 m showed about 1 × 1.8 m of a 4 × 3 m room. It is 65° now.
- **Glass and liquid**: the water sits 10 µm inside its glass, under an automatic tolerance of 80 µm, so the march could
  not tell the two apart. The scene now sets 2 µm.
- **Parabolic reflector**: the automatic tolerance was 0.47 mm, set by the detector wall 2 m away, against a 1 mm wall,
  a 1 mm LED and an 8 mm focal length. The far field was traced with it too. The scene now sets 5 µm.
- **Every example's file is whole**: a camera at 40°, perspective, a pinhole (Depth of field keeps its 8 mm lens), the
  default exposure (auto), every environment setting. The other twenty frame their subject by the same arithmetic.

**What to look at** (on your card):
1. Open *Depth of field*, then any other example: nothing is blurred.
2. Set a manual EV in a sunlit scene, switch to a dim one and back: each keeps its own. Switching should meter at
   once, not fade over a second or two.
3. A mm scene and an m scene in one project: the camera is right in both, and right after a reload too. Delete one
   from its card, Ctrl+Z, open it: it is seen from its own camera.
4. The scene row: open **camera**, orbit in the picture, and its numbers follow. Flag the field of view (◇): the
   Timeline's + track offers it.
5. Type a surface tolerance in one scene; it is not in the next scene or in a new one. Render stats › Picture says
   "the scene's own".
6. **Each example, in the menu's order**: framed and lit as before, with nothing inherited from the one before.
   - *Office lighting* from inside the room.
   - *Lighting a room* at 65°: say if it is too wide.
   - *Glass and liquid*: the water's edge against the glass.
   - *Parabolic reflector*: its far-field beam angle, if you have a reading from before.
7. **The three bright subjects in a dark room**: *LED, lens and screen*, *Beam in dusty air* and *Dispersion in a
   prism*. By my arithmetic the meter sets for the room and the subject sits 7 to 20 stops over it, so the prism's
   spectrum is probably white rather than a rainbow (inferred). Set each until its subject reads and paste the EV or
   the compensation: it goes into that example's file.

## 0.65.0 — 2026-10-17

**The library's checker is a wave now, so its edges soften and its squares shrink to dots** (you: "the checker
material, use a smoothstep and sin function instead. that makes it possible to soften the edges or draw small
circles").

**The checker** (`library/items/materials.json`):
- It was `floor` and odd or even: a hard edge, nothing to turn. Now it is s = cos(x) cos(y) cos(z), each a full period
  over two squares, so s is +1 or -1 at a cube's centre and 0 where two cubes meet. The second colour is where s is
  above `level`, through a `smoothstep` `softness` wide either side of it.
- **Two new parameters.** `softness` (0 to 1): 0 the hard edge it had, 1 as soft as the wave itself. `level` (-1 to 1):
  0 the checker; towards 1, round dots of the second colour shrinking in alternate squares (a dot of radius r at
  level = cos(180° r / square), on a face through cube centres); towards -1, dots of the base colour in the others.
  Both start at 0, which is the checker it was, sharp.
- **Cos, not sin, and the squares move by half a square.** A cube's centre is now at the object's origin. With sin the
  floor's plane z = 0 would lie where two cubes meet: s = 0 all over, and the floor of *Depth of field* would show no
  squares. With cos the floor, and a box whose half-sizes are whole squares (the library's preview box: half-sizes of
  20 mm on 10 mm squares), have faces through centres.
- **What it costs: a face where two cubes meet shows no squares.** A flat face half a square off a centre (a 30 mm
  cube on 10 mm squares: its faces at 15 mm) is at s = 0 all over, because a smooth pattern is halfway between its two
  colours there; `floor` picked a side. Changing `square` for that object moves it off. Read from the code, not seen.
- *Depth of field* (`scenes/depth-of-field.json`) carries the new checker: made again by `node scenes/make.mjs`, which
  changed nothing else. A checker already in a project keeps its old code; put it in again from the library for this
  one. The test fixtures keep theirs (they are frozen).
- The golden shaders (`builder/test/fixtures/csg-v10`) refrozen for that one scene: its texts lost the old checker's
  four lines and gained the new one's and its two parameters' aliases, nothing else; no other document moved.

**What to look at:**
- The Library's checker: its picture redrawn, the preview box's faces in squares.
- *Depth of field*: the floor still a checker, each pawn standing on a square's centre.
- The checker on an object: `softness` blurring the edges; `level` at about 0.7 giving dots half a square across, and
  at -0.7 the reverse.

## 0.64.0 — 2026-10-17

**The Properties panel in boxes, like Render settings, and the boxes are the property table's own now** (you:
"a similar layout as the render settings: collapsible categories are boxed ... a feature/option of used library so
a style change gets applied consistently").

**Properties** (`builder/panel.js` `show`):
- The selection's own box comes first: Object, Group, Material or Scene, with its name, join, material, position and
  the other rows of its kind.
- Then each category is a box of its own: parameters, from parameters, code, block, copies, recipe, coating, relief,
  environment, functions, a light's emission, dust in the air, export for printing.
- A folder inside a category stays a small heading, set in, as in Render settings (a relief's parameters and its code).
- **One order changes.** A row that came after a category now sits in the selection's box, above every category: a
  group's position (which came after its recipe) and the scene's unit and radius (which came after its animated values).
- The scene's animated values stay at the top: their box goes above the Scene box.
- Category titles stay as they were, in lower case ("parameters", "code"), but now in the box title's style rather
  than small capitals.

**One look, from one place.** The boxes were rules in `lib/shell/shell.css` over Tweakpane's classes, with a second copy
for the Analysis pane in the same literal colours.
- GUISTUFF's `PropertyTable` now draws them: `new PropertyTable({ boxes: true })` boxes every top-level folder, and
  `addFolder({ icon })` puts an icon before a box's title.
- The shell gives the colours once, as `--pt-box-*` on `.shell-panel`. Render settings, Properties and the Analysis
  pane's Intensity and Map take them from the table. The Analysis results' box, which is not a table's, reads the same
  properties.
- `settingsui.js` `boxIcon(name)` now only names an icon's markup.
- The submodule moves to GUISTUFF main at d7a8f89, the merge of lampmaker/GUISTUFF#11. That also brings
  `bindingPrepper` widening a given range to hold its value (GUISTUFF 15be4e1, the general fix 0.59.1 asked for;
  `fitRange` here already did it for the builder's parameters). `builder/test/params.test.mjs` had held the old
  behaviour (a range of 0 to 10 kept for a value of 250). It now checks the new one: kept while it holds the value,
  widened when it does not, and the caller's own bounds never moved.

**What the move changed, measured headless (Chromium, every computed style and position of the Render settings test
page's seven boxes, before against after):**
- Nothing in Render settings, except the folds' indent strip inside a box, which is now `display: none`. It was
  already 0 wide: the shell's unitless `--tp-base-border-radius: 0` makes Tweakpane's `max(var(--bs-br), 4px)` invalid.
- **A box no longer clips what it holds** (the old rules had `overflow: hidden`). A colour picker opened in a box's last
  rows (a material's colour, a light's) would have been cut off at its border. In GUISTUFF's demo, headless, the picker
  now reaches past the box's border and is what the pointer meets there.
- The Analysis pane's Intensity and Map boxes get Render settings' 4 px at their foot (inferred from the rules: their
  copy had none).

**What to look at:**
- Properties, for an object, a group, a material, a light and the scene: one box for the selection, then a box for each
  category, in the Render settings' colours.
- A material's colour picker, opened: whole, not cut off.
- Another scene's card chosen over the tree (0.63.0's "Scene, not open"): its Properties are one box.
- Render settings and the Analysis pane: unchanged.
- In a popped-out Properties or Render settings window: still boxed.

## 0.63.0 — 2026-10-17

**C′, built: the project and its scenes over the tree, a Project panel, and a File menu of five rows.** You chose mockup
H's C′ (0.62.5) and said "go, undo stays put, project view is a dockable panel of its own. if it isnt open, open it in the
same pane as the viewport". UI_PLAN.md section 11.

**Over the tree**, one line holds the project's name and its scene count, with ▾ to fold the cards and ＋ for a new scene
(empty, a copy, an example). Under it is a card per scene, with its last picture and how long it took to open.
- A **click** on another card shows that scene in Properties: its picture, what is in it, its name to rename, and Open,
  Duplicate, Export and Delete. Nothing is compiled.
- **▶** or a **double-click** opens the scene.
- **⋯** or a right-click: Open, Duplicate, Export scene file…, Delete. Duplicating another scene puts the copy beside it
  and leaves you where you are.
- **Drag cards** to reorder them.
- **Drop a tree row on a card** to copy it into that scene; hold **Shift** to move it.
- The ▶ "not compiled" sits on the open scene's card, not over the tree.
- Undo and Redo are no longer here: they are on the menu bar.

**Undo stays put.** Undoing a change to the list of scenes keeps you on the scene you are working on, with nothing to
compile: a scene deleted, duplicated, renamed, reordered, a copy sent to another scene, a file's scenes added. Until now
each of these switched you to the scene it changed. Two exceptions: undoing a new scene takes you back where it was made
from, and a library item's open and close still follow their undo.

**The Project panel** replaces the Projects list over the page and File › Examples. It opens as a tab beside the picture
from the project's name or File › Projects….
- Your projects: open, new, rename, duplicate, download, delete (it asks first).
- This project's scenes, large.
- The examples, by who they are for.
- Choosing a scene, an example or a project brings the picture back.

**The menus: five, 29 rows (67 before).**
- **File** has five rows: New project · Projects… | Import from file… (Ctrl O) · Export ▸ (Scene file… / Project file… /
  3D print…) | Save picture….
  - There is no Save: the project is saved as it changes, and the status bar now says "✓ saved".
  - Ctrl S still writes at once, and saves a library item while one is open.
  - Import from file… asks of a project file whether to open it as a project of its own or add its scenes to this one.
- **No Render settings or Window menu.** Their commands are still in Ctrl K: type "render" or "window".
- **View** lost Help and the "Layout: X" rows.
- **Analysis** has one New chart ▸ row instead of six.

**What to look at on the card:**
- The cards' **pictures**. Each is taken from the picture on screen, about a second after it settles (32 samples, nothing
  moving), never by rendering again. Watch whether the view hitches or restarts when one is taken: it should not, but
  its cost was not measured.
- Open another scene from its card.
- File › Projects…, which should open as a tab beside the picture.
- ↶ ↷ on the menu bar, after Help.
- Delete another scene from its ⋯, then Ctrl Z: it comes back, and you stay where you are, with no compile.
- Drag a tree row onto another scene's card.

## 0.62.5 — 2026-10-17

**A mockup, H: the scenes of a project, and the menus with fewer rows; then C′, your choice, refined.** You asked for a fresh look at File, which
gives no overview of a project's scenes, and at the Render settings menu, which repeats the view's buttons and the pane.

**What is wrong today (read in code):**
- File has 19 rows, and a project's scenes appear only there, as names, under Switch to scene ▸.
- File mixes projects, scenes, the library item, three kinds of file and a picture.
- Two of its rows say Ctrl S.
- "Project" names two file formats.
- Every Render settings row can also be set in the pane or on the view. The Quality presets and Fast while moving
  are in three places each.
- Window repeats the buttons on each panel group's header.
- In all, seven menus have 67 rows.

**The mockup, `ui-mockups/h-scenes.html`** (also linked from the mockups' index):
- It shows today and four proposals on one made-up project.
- All four share one floor:
  - File shrinks to 6 rows: New project, Open, Projects and scenes, Save, Save picture, and Export ▸ for a scene file,
    a project file or a 3D print.
  - The Render settings and Window menus are gone. Their commands stay in Ctrl K.
  - In all, 30 menu rows.
  - A Project view replaces the Projects dialog and File › Examples. It shows the projects, this project's scenes as
    cards with pictures, and the examples.
- The four proposals differ in what you see of the other scenes while working:
  - **A:** the Project view only.
  - **B:** a quick list off the scene's row.
  - **C:** a strip of scene cards over the tree.
  - **D:** the whole project in the tree, each other scene a dimmed line.
- The reasoning and the questions for you are in section 11 of `roadmap/UI_PLAN.md`.

**Nothing in the application changed.**

**Your choice, C, refined: C′, the tab the mockup now opens on.** You chose C, the strip of scene cards. The changes
you asked for:
- **One line.** The project's name and the Scenes header share one line over the cards: ▾ folds them, the name opens
  the Project view, and ＋ adds a scene.
- **Undo and Redo leave the Scene panel.** They stay in Edit and on Ctrl Z / Ctrl Y, and ↶ ↷ now sit on the menu
  bar after the menus. The undo history covers the whole project, not one scene.
- **Save picture** stays where it was.

Your questions about Save and Open, answered from the code:
- **Save did nothing the autosave does not do within a second.** The row is gone. Ctrl S still works: it confirms
  the project is saved, or saves a library item while one is open. The status bar now says "saved in this browser".
- **Open never opened a project kept in the browser.** It only read a file from disk, so it is now
  **Import from file…**. A file with several scenes asks whether to open it as a project of its own or add its
  scenes to this one.

File now has 5 rows, and all the menus together have 29 rows instead of 67.

**What to look at** in C′:
- the Scene panel's first line: fold the cards, click the project's name, and use ＋;
- a card's ⋯ › Delete, then ↶ on the menu bar;
- File › Import from file… with the project file;
- the scenario buttons "editing a library item" (then Ctrl S), "storage refused" and "▶ not compiled".

The Menus tab now compares today with C′. A to D are still in the mockup, as they were.

## 0.62.4 — 2026-10-16

**The shell's browser check passes again.** `node lib/shell/test/example.check.mjs` failed one row: "a value set
elsewhere shows".

**The cause (read in code, and seen in its run):**
- The check writes `scene/disc/radius = 2.5` through the parameter registry. Then it filters the Parameters panel by
  "radius" and reads the first field.
- That only works while the disc is the only setting matching "radius". Since 0.60.0 the renderer's
  `Tracing › Photon map: radius (pixels)` matches too.
- `find` (`lib/shell/params.js`) gives both labels the same score, then sorts by path, and `renderer/` comes before
  `scene/`. So the photon map's row came first.
- In Chromium the first field read `3` (the photon map's radius). The disc's row, second, read `2.5`.
- Neither the shell nor the check had changed since 0.59.0. The value did reach the panel; the check was reading the
  wrong row.

**The fix:** the check now finds the row by what it is: `radius` under the `Disc` heading. On a failure it prints every
row it saw.

**Nothing in the application changed,** so there is nothing to look at on the card.

## 0.62.3 — 2026-10-16

**The `haze` row's baseline, from your third press** (0.62.2 · 565fdcb, Pascal, 819x1031). Against the no-box row
(999.768):
- the hidden box reads +0.0002 %;
- the dust with NEE off reads +0.002 %. Its paths bring back the sky or nothing, so this row is nearly noise-free, and
  0.62.1 had read it −0.042 %;
- with NEE on, +0.024 % at g 0.6, +0.015 % at 0, −0.010 % at −0.5. That is about 3, 2 and 1 of relSE/√pixels (0.008 %),
  an estimate that takes the pixels as independent;
- the controls read 0.152 and 0.4315.

Written into the row's note, `docs/TESTING.md` (answered), `roadmap/MEDIA.md` and `PLAN.md`. Nothing in the renderer
changed.

**What to look at:** nothing new. *Beam in dusty air* is still worth a look after 0.62.2's change to where the
collision is decided, if you haven't yet.

## 0.62.2 — 2026-10-16

**Dust no longer loses a few paths in ten thousand.** Your second `haze` press (0.62.1) measured properly: both
controls well below 1 (0.152 and 0.431). But the dust's rows read 0.9990-0.9994 against 0.9998 for the box hidden. That
is 3-8e-4 of the light lost even with NEE off, where an albedo-1 path brings back exactly the sky or nothing.

**What was wrong:** 0.62.0 decided a collision after the march, in the surface kernel, from the leg made again from
where it ended (`A = pos - dir * len`). A leg that escaped ended at the scene's radius, 400 m unless the scene gives one.
There f32's steps are 30 µm, so the start came out a few of them off, and a collision just past a bounce on the sphere
could land inside it. The path scattered from in there was lost. Measured in node (Dawn over lavapipe, the row's own
scene, NEE off), which ruled out the other causes:

| change | light lost |
|---|---|
| the 400 m radius | 3.5e-4 |
| a 5 m radius, the tolerance the same | 0.08e-4 |
| the bounce cap at 400, or the step budget at 4000 | no change |
| a smaller surface tolerance (0.1 mm) | 7.8e-4 (worse) |

**What changed:**
- **The collision is drawn as a leg starts, where the ray is.** A path ray's `tmax` was free (a shadow ray's and a
  probe's field). The march draws the distance on a leg's first pass and keeps it there (`hazeDraw`), and stops the ray
  when it gets there, moved back along its last step (`hazeAt`). Shade starts every leg it writes on with `tmax` 0.
- **The haze's code moved from the surface kernel to the march.** The surface kernel has none now, and the march without
  a box is the text it was.
- **`haze.gpu.mjs` has the row's own furnace, with its sphere, at the 400 m radius, NEE off.** 0.62.1's kernels lost
  3.9e-4 there, these 0.00e-4. The file's earlier furnace had no solid in it; a version with a sphere in this file's own
  scene lost only 0.5e-4 on the old kernels, and why it lost less is not known.

**Measured** (node, the row's scene, 32x32, NEE off): 0 lost at the automatic tolerance (3.5e-4 before), 0.6e-4 at a
0.1 mm tolerance (7.8e-4 before). The albedo-0.5 control still reads 0.42.

**What to look at:** press `haze` again. The dust rows should now read what the no-box row reads (0.9998 on your card:
the furnace's own), not 0.04 % under it. Both controls stay well below 1. Then *Beam in dusty air* again, to see
that nothing else changed.

## 0.62.1 — 2026-10-16

**The `haze` test looked at the sky, not the dust.** Your first press read 1.0000 with no noise on every row, the
control included, while the dust worked in your pictures. The test's camera named no target, so it orbited the point
your view was looking at. That point is in your scene's unit: a builder scene's 40 mm is 40 m in the test's metre
scene, so the camera looked at sky 40 m above the dust box. In node, with the view's target at [0, 0, 40], every row read
exactly the environment's 1000, a black sphere included.

**What changed:**
- **Every test camera now names its target**: the origin, which each was written for. Four had none (the floor, oblique,
  furnace and disc cameras), used by 13 tests. The furnace test's control would have read 1.000 the same way; the floor
  tests are probably unaffected (an endless floor reads the same anywhere), which is inferred, not measured. The runner
  already put your view's target back after a test that names one.
- **`haze` has a second control:** a black sphere without a box, as the furnace test has. It reads well below 1 only if
  the picture holds the furnace at all; the albedo-0.5 dust says whether the dust does anything.
- **`runwatch.test.mjs`** fails on any test camera, or row camera, without a target.

**Measured** (in node, Dawn over lavapipe, 32x32, through the real test runner, the view first on a millimetre scene with
its target 40 mm up): the black sphere 0.257 and the albedo-0.5 dust 0.424; the dust rows 0.9998-1.0040 at 128 samples.
That small picture cannot rule out a bias of a few tenths of a percent. Afterwards the view's target, distance and scene
were back as before.

**What to look at:** press `haze` again, from any scene. Both CONTROL rows well below 1; the dust rows near 1.000 with
noise above 0. Whether they hold to 1.000 at your size is the question this row asks.

## 0.62.0 — 2026-10-16

**Dust in the air: a haze box.** You asked for dust particles in the air, realistic and a way to see rays, perhaps only
inside a box so transparent materials stay clear. Decided with you: a haze box node, physical dust in the full renderer
first, real units.

**What it is:**
- **+ › Haze box.** The air inside it scatters and absorbs light. It has a **mean free path** in metres, how far light
  goes on average before it meets a particle (the panel shows the visibility beside it). It has an **albedo** (what a
  particle scatters rather than absorbs) and **g** (0 even, towards 1 forward: real dust about 0.6 to 0.8).
- **Only the air inside scatters.** Glass, water and solids inside the box stay clear.
- **What shows in it:** light beams, the sun's shafts, a lamp's glow. What is seen or lit through the box is dimmer.
- **One box a scene.** It draws a dashed outline when selected; move and stretch it with the gizmo. Its values are live
  (no compile).
- **Help:** Help › Render settings › *Dust in the air*, and the reference page *Haze box settings*.

**How it is traced** (`lib/pathtracer/core/haze.js`; README § *Dust in the air*):
- **Your own sketch is the method.** "The ray has moved XX: a random chance it met a particle; move it back YY" is
  free-flight sampling, exactly. After the march, the surface kernel draws where on the leg the ray met a particle and
  moves it back there.
- **"Scatter towards the camera" is light tracing's connection.** The lights' and the sun's photons connect to the
  camera from a point in the dust: that is how a lamp's beam behind a lens shows.
- **The camera's paths** sample the lights from a point in the dust, weighed against the phase function's own draw
  (MIS). Light can scatter many times.
- **Shadow rays** are dimmed by the dust they cross.
- **Modes:** Standard and High trace all of it; Draft, single scattering. Sketch and the Optics view leave the dust
  out. The illuminance view's camera sees through it; the light reaching the surface does not.

**What it cannot do yet** (`roadmap/MEDIA.md`, the phases after this one):
- A beam seen through glass or in a mirror is found only by chance, so it is noisy. A volume photon map is next.
- No scattering inside materials yet.
- The Optics page's numbers do not include the dust; its status line says so.
- At a lamp's scale, physical dust is faint. A 1 cm beam in dust with a 10 m mean free path is about 1/10 000 of the
  spot it lights (inferred, the arithmetic is in the help). The example uses dense dust in a dim room.

**Files and kernels:**
- Scene files are now **version 22**: a new object type. Older files open unchanged; a builder of 0.61 cannot open a
  file of 22.
- Without a haze box, every kernel's code is what it was, byte for byte. Only the uniform block they all share has
  five more vec4s, as the step cache's grid and the photon map's do; that is one cache miss after this update.

**Checked here:**
- On the CPU (`haze.test.mjs`): a collimated beam seen side on against its closed form, light sampling from the air by
  MIS, and an albedo-1 slab.
- On Dawn over lavapipe (`haze.gpu.mjs`, 2026-10-16):
  - a furnace read 0.997 to 1.002, and albedo 0.5 read 0.48;
  - sunlit dust in Draft read 0.996 to 1.010 of the integral;
  - with light sampling off it read 0.997 to 1.002 of on (a 60 degree sun, 2048 samples);
  - a box inside a glass block changed nothing, 1.0000 ± 0.0011;
  - dust under a glass slab gave one mean with the sun's photons and the photon map on and off;
  - a mirror's photons connecting from the dust gave the camera's own picture.
- check-shaders with naga: 6124 kernels.

**What to look at:**
1. File › Examples › *Beam in dusty air* (Optical design), Standard. The beam from the lens shows in the dust,
   brightest looking into it, and dims along its length. The PMMA block in it is clear inside. The spot on the
   screen is dimmer than with the box hidden.
2. The same in Draft: the beam, without the dust's glow around it.
3. Drag the box, stretch it, change its mean free path, colour and g: live, no compile.
4. Press **Tests › haze** and paste it back: ratio 1 on every row but the control. `secs` says what the dust costs.

## 0.61.4 — 2026-10-16

**A light's photons follow a move in the same frame as the object.** You saw it in `Reflector.json`, dragging the lamp
group up and down: the object kept up at about 15 fps, but its light updated a few times a second and lagged behind.

**The cause (read in code):**
- The reflector and the lamp's face are uniforms, written at every step of a drag.
- The picture's photons start from a source table the Optics page reads off the document. It read it on a half-second
  tick (`optics/page.js`), or once a round of the live rays while those were shown.
- So between reads, the photons left from where the lamp had been while its reflector had moved. Many started behind the
  reflector's new place and were stopped by it. That is likely the missing rays you saw (inferred).

**The fix:**
- After every live change, the host's `afterLive` hook (index.html) now reads the table again (`OPTICS.followScene`).
  That covers a gizmo drag, a slider and the timeline.
- So the photons start from the light's new place in the same frame as the geometry moved with it.
- A table is about 0.03 ms of CPU: measured on this laptop's CPU, `sourceTable` on three scenes.

**Not fixed, possibly still seen (inferred):**
- While the photon map runs, a sample is its photons first and its camera rays after (two batches).
- If a sample is slower than `sliceMs` (Developer › Performance), the live view spreads it over two frames. Its photons
  are then traced a frame before its camera rays, so the light can still trail the geometry by one frame.
- Render stats' "batch k/K" says whether that is happening.

**What to look at:** `Reflector.json`, drag the lamp group up and down. The light on the floor should move with the
reflector, not after it, and not thin out while it moves.

## 0.61.3 — 2026-10-16

**The photon map no longer darkens what it lights.** Your first dichroics bench run showed the map losing light: 1792
gathers a sample cut at 1280 x 720, and a third of its stores dropped at 1920 x 1080. Both were bias, not noise.

**How dark (measured here, on Dawn, an RTX 3080 Laptop):**
- The dichroics scene, with its own light's photons and the bench's camera.
- Over the pixels the map lights, against an exact map (no capacity reached, no gather cut), 0.61.2 read **0.355** of
  the light at 1280 x 720 and **0.274** at 1920 x 1080. The beam lines seen through the plates were about a third of
  their brightness.
- The cause, counted there: the collimated sheet lays its photons in lines. One cell's list held 8,315 records, and a
  gather stopped at 512.

**The fix** (`core/sppm.js`, *Neither full nor cut*). Both parts are exact in expectation, and noisier only where they
act:
- **A sample that would overfill the map keeps each store with a probability, its power divided by it.** The
  probability is the capacity's fill over what the sample before asked. It is 1 while everything fits. Render stats ›
  Picture says "% kept".
- **A cell too full to walk is subsampled, not cut.** Each record also goes on one of 32 sub-lists of its cell, drawn at
  random, and the cell is counted. A gather walks a cell's whole list while it fits its share of the budget. Past that
  it walks m of the sub-lists, weighing each record found by 32/m.
- A hard cap still bounds a thread's time, and a gather that reaches it is counted (the *cut* columns).
- A record is 44 bytes now (from 40), and the lists 12 MiB.

**Checked:**
- **The CPU twin:** the subsampled gather, the kept stores and both together average to the exact sum over 300 trials
  each.
- **The whole renderer on Dawn:** the slab test with room for 200 records (41% kept) and a gather budget of 8 reads the
  camera's own picture within its error bar.
- **dichroics on Dawn,** over the map's pixels against the exact map:

  | | 1280 x 720 | 1920 x 1080 |
  |---|---|---|
  | new (two or three seeds) | 0.965, 1.000 | 0.884, 0.891, 0.903 |
  | a second exact run | 0.978 | 0.894 |
  | 0.61.2 | 0.355 | 0.274 |

  The new map is within the run-to-run spread. Both sizes read 0 overflow and 0 cut.
- **Not measured: what it costs on your card.** It walks more records where it used to stop.

**Also:**
- The dichroics bench's map columns are read only from a trace that ran the map. Row 4 showed another trace's numbers.
- A `map kept` column on the bench, and a `kept` column on the `sppm` row.

**What to look at:**
- **dichroics, through the plates:** the beam lines on the floor should be clearly **brighter** than on 0.61.2 (about
  three times, inferred from the Dawn runs). At 1920 x 1080 more so.
- **Render stats › Picture:** "Photon map ... % kept" at 1920 x 1080. No *PHOTON MAP* warning.
- **Tests › dichroics again:** `map cut` and `dropped` at 0, and the `sppm` column for the new cost.

## 0.61.2 — 2026-10-16

**Render speed on a glass-and-light scene: work whose answer was exactly 0 skipped, and a bench to time the rest.** You
asked whether render speed can improve with nothing lost from the picture, on `dichroics.json`. The whole of the
audit, and what to measure next, is in `docs/PERFORMANCE.md` (STATUS 2026-10-16).

**Skipped (read in code: each multiplied by a value that is exactly 0 there):**
- **No connection or light sample at a surface with nothing to evaluate:** a mirror, clear glass, a dichroic, i.e. every
  lobe a delta and no base (`materials_pbr.js` `lobesNone`). A light's photons connect at every surface they land on,
  the plates included. Before, each built the lobes (a coating's 41 exp and log) and evaluated them for a 0. The light
  sample still draws its random numbers, so nothing after it moves.
- **No BSDF density for a delta event,** which reads it only to give weight 1. **No `envPdf` below the surface.**
- **Four albedo-table reads that nothing used,** each an atomic load: a dielectric's metal term, a coated lobe's
  average, the isotropic reads under an anisotropic lobe, and a base with no weight.
- **The photon map's gate in alpha, as the BSDF decides** (`sppm.js` `sppmEvaluable`). It compared roughness with the
  alpha floors. So the scene's silver mirror (roughness 0.02, alpha 4e-4, a delta) stored every photon of the sheet that
  landed on it, and every camera ray seen through glass gathered there, all for an f of 0.
- **No photon stored at the bounce cap.** No gather can count it: a gathering ray has at least two bounces.
- **`prog_sppm` asks the ray first.** Most rays leave on their tag alone, before the hit's material is read.

**Exact, measured here.** On Dawn, on an RTX 3080 Laptop (Ampere, D3D12), `ltConnect` and the shade bounce were run on
2,448 fixed rays (17 materials, 6 kinds of ray, 10 settings, lens on and off), one fixed seed each. Every output word was
identical to 0.61.1, the random-number state after each call included. Moving the early-out before the lens's draw
changed 1,440 of them, so the check can see a slip. The changes to the photon map change what it stores, not what it
gathers: `sppm.gpu.mjs` now holds `lobesEval` to exactly 0 wherever either gate skips work (396 materials, both floors),
and `sppm.test.mjs` checks by brute force that a record is stored exactly when some gather could count it.
**Not measured: how much time any of it saves.**

**Instruments:**
- **Tests > dichroics** (`bench/dichroics.js`; `BENCH.dichroics.view(n)` / `.run(...)`): the frozen scene, baked, under
  its studio light, lit by its own light's photons. It is the first bench row with the photon map on and with a builder
  light's photons. Its rows:
  - the map on and off at 1280 x 720 and at 1920 x 1080 (at 720p the map makes one wavefront chain two);
  - NEE off, and the lights' rays off;
  - the step cache;
  - the editing build;
  - row 1 again.

  Its columns add the map's photons, dropped and **cut**.
- **Bench rows can bring a light's photons** (`opticsLight`, as image rows could), a size of their own, and a test's
  own readings.
- **The light's photon kernel is timed as `opt_photons`.** It was "other".
- **The `sppm` image row has a `cut` column:** gathers stopped at 512 records. Above 0 the floor seen through glass reads
  **dark** there, a bias, not noise. That may be happening on this scene (inferred: a 20 lm sheet piles its photons into
  narrow strips).

**What to look at:**
- **dichroics at 100% and in Draft, before and after:** the same picture.
- **Tests > dichroics**, pasted back. Read `sppm`, `opt_photons`, `occlude` and `march`; rows 1-2 against 5-6; and
  `map cut`.
- **The `sppm` row's `cut` column.**
- **Live view:** Developer › GPU time a frame at 0, 15, 30 and 60, and whether "batch k/K" climbs.

## 0.61.1 — 2026-10-16

**The page's start: "Cannot access 'building' before initialization"** (your console, every page load on 0.61.0).
- **The cause (read in code):**
  - The camera is made inside the renderer's own start, and its constructor reports a change once. So the renderer's
    first update runs before the rest of its start has (`lib/pathtracer/index.js`, `camera.js` `syncOrbitPose`).
  - Since the photon map went on by default, that update finds the settings' kernel options different from the
    engine's starting ones (the map off). It starts the job that builds them.
  - The job's first step asked `building()`, which was declared further down and was not yet there. The job died with
    that error.
  - It had not happened before because every kernel option's default had matched the engine's start.
  - In 0.60.0 it happened only with the map switched on.
- **What it cost (read in code):** most likely only the error. The options were set before the job started, and the
  first build reads them, so the map's kernel was built anyway.
- **The fix:** the state the job reads is declared before the job can start. The job now waits for the first build, as
  it does for any other.
- **Why the tests missed it (measured here):**
  - The one test that starts the renderer with a real camera built it at once, before node reports a rejected promise.
  - A check now starts it as the page does: a real camera, the defaults, a task's turn before the first build. It saw
    the error on 0.61.0 and passes now (`build.test.mjs`).

**What to look at:** reload the page. The console has no `building` error, and Render stats › Picture shows the photon
map (photons stored, or *idle*).

## 0.61.0 — 2026-10-15

**The photon map on by default, a collimated beam seen through glass, and the two things it made redundant removed.**
You saw the photon map on your card ("this looks really good") and chose: on by default, a beam through glass, and away
with the lens's photons and the manifold connection.
- **On by default** (Light sources › *Seen through glass and mirrors*). **Idle where it adds nothing**: a gather marks the
  map (`SPPM_LOOKED`), and a whole sample in which no camera ray looked through glass or a mirror at a surface makes the
  traces after run without it -- one wavefront chain, the camera keeping that light, the same picture as with the setting
  off -- with a probe every 16 traces to look again. A new size, mode or scene starts it at once; **a camera move does
  not** (a drag in a scene without glass would otherwise pay for it every frame), so glass turned into view is picked up
  by the next probe, the picture correct and noisier until then. With no photons (the caustics and the lights' rays off)
  it does not run at all. A sample spread over several frames keeps the choice it began with. Render stats › Picture:
  *Photon map: idle* and why.
- **A collimated beam (or a light with no face) seen through glass.** No camera path can meet such a light, so its light
  reaches the picture only through its photons, and a surface it lights seen through glass was nobody's (read in code: the
  map stored only photons that had passed glass). Its photons are now stored at every surface they land on, glass passed
  or not, and gathered through every lobe, as its connections are (`sppm.js` `sppmUnmet`, `SPPM_ALL`).
- **Removed: the lens's photons (0.43.0)**, which counted the light behind glass only when a photon happened to cross the
  aperture -- the specks in your picture. The map counts it through any aperture or none. **The aperture stays**: depth of
  field, and connections to a point of the lens.
- **Removed: the manifold connection (0.44.0)**, never seen on a card: a photon on a surface *inside* glass joined to the
  camera through one refraction, by Newton's method in the surface kernel. The map gathers that too. Its setting
  (*Seen through glass (manifold)*) is gone; a workspace that has it says so in the console and ignores it. What it frees
  (measured from the kernels' text and the structs, not their speed): 12.7k characters of WGSL in the surface kernel (the
  demo scene's inlined to 53.6k with it), 16 of every shade-queue item's 288 bytes (272 now: the ray budget holds ~2.16 M
  rays in flight where it held ~2.10 M), and a bit of the ray's tag (16, kept free for a flag).
- **Kept as they measured:** the benchmark's rows start with the map off (`tests.js` BENCH_BASE: every run before was
  without it), and the `lt`, `emitters` and `small-caustic` tests pin it off (they measure light tracing's own split). The
  library's thumbnails are rendered without it, as before (its studio is a second renderer; the map there would be a
  second 80 MB). The save panel's batch count reckons with the photons' own batch. The `lens` and `manifold` tests are
  gone; `sppm`'s lens rows cover an aperture with the map.
- **Checked here** (none on a card like yours, no picture seen): `sppm.test.mjs`: a collimated beam under a slab, seen
  through it, 1.0002 of its closed form (T ρΦ / (Aπ)), blocks within 0.4 %; the gates for a light no camera path can meet;
  the slab cases as before (0.9969, 1.0032). `sppm.gpu.mjs` (Dawn over lavapipe): the gates' WGSL against the JS in the full
  renderer, Draft and Optics; the floor through a slab, the map 1.018 ± 0.025 of the camera's own paths, through a 6 cm
  lens 0.955 ± 0.029, Draft 0.979 ± 0.024; looking through the slab the map stays on, looking at the floor beside it alone
  it goes idle (one batch a sample). `build.test.mjs`: every rule of the idle skip on a stand-in device. `lens.gpu.mjs`:
  the class step by step, what the camera leaves the map, a hit shaded in shade's phases with the map on and off.
  `structs.gpu.mjs`: the shade item 272. check-shaders' four passes, naga included.

**What to look at:**
1. Your slab scene with **default settings**: the floor and wall behind the slab lit through it, without touching a
   setting. With the aperture: the same light, now only blurred by the depth of field -- no specks.
2. **A scene with no glass or mirror in view**: Render stats › Picture says *Photon map: idle*, and *Per sample* as before
   the map (compare with the map switched off). Turn the camera to look through glass: within 16 frames the light
   behind it comes in and the line shows photons stored.
3. **A collimated light (a beam) on a floor, seen through a glass pane**: the beam's spot on the floor through the pane.
4. If your workspace was saved while trying 0.60.0 with the map off, it opens with it off: switch it on once.

## 0.60.0 — 2026-10-15

**Seen through glass: the photon map.** Your picture (Standard/High, an aperture): a lamp, a glass slab standing before
a white floor and wall -- and through the slab, black with white specks. The floor and wall behind the slab, lit by the
lamp *through* the slab and seen *through* it, are light → glass → surface → glass → eye, and nothing drew that but by
chance (read in code): light sampling cannot aim through glass, a photon's connection to the camera is a straight line
the slab blocks, the manifold connection (0.44.0) takes only a surface *inside* the glass with one refraction to the
eye, and with an aperture the whole class belonged to the lens's photons -- one must leave the slab and happen to cross
the lens: the specks. In Optics nothing drew it at all. You chose photon mapping, the roadmap's open item since the lens.
- **The setting:** Renderer › Light sources › *Seen through glass and mirrors (photon map)*, **off by default** until you
  have seen it (its cost is not measured). In the full renderer, Draft and Optics; not in Sketch, the illuminance view or
  an orthographic camera. Developer: *Photon map: radius (pixels)* (3) and *photons (millions)* (2).
- **How** (`core/sppm.js`; probabilistic progressive photon mapping, Knaus & Zwicker 2011): each sample traces its photons
  first; every one that has passed glass or a mirror is stored where it lands on a diffuse or glossy surface. Then the
  sample's camera rays: one that has met only glass or mirrors since the eye gathers the photons stored within a radius of
  where it lands, through the surface's BSDF. The radius starts at 3 pixels at the distance in focus and shrinks every
  sample, so the light through the glass is a little soft at first and sharpens as samples come in. A beam's spot seen in
  a mirror, a ball's caustic seen through the ball and a lens's image of a lit floor are the same class and come with it.
- **How it splits the light:** it owns the lens's class (lens.js), by the same bookkeeping: the camera's paths leave it
  that light, the lens's photons stand down (an aperture now only gives depth of field there), the manifold connection
  keeps its part. In Draft and Optics a camera path ends at the surface it gathers on, so the map adds light nothing else
  there counts -- in Optics the lights' rays.
- **What it costs (inferred, not measured):** a sample is two wavefront chains while it is on (the photons, then the
  camera's rays: a camera ray must not gather before the sample's photons have landed), a kernel between the surface
  kernel and shade, and 40 bytes a photon -- 80 MB at the default two million, plus 4 MB. Render stats says how many it
  held and its radius, and warns if a sample had more photons than it holds.
- **Not covered:** a light no camera path can meet (a collimated beam, or one with no face) lighting a surface straight,
  seen through glass; and dispersive glass (an Abbe number): the camera's wavelength and the photon's are drawn apart, so a
  spectrum seen through a prism is mixed (inferred).
- **Checked here** (none of it on a card like yours, and no picture seen): `sppm.test.mjs` (no GPU): through a slab with
  air under it -- your case, two faces each way -- the map's picture over 48 samples is 0.9969 of the camera's own sum,
  and 1.0032 through a slab lying on the floor, blocks within 3.3 %; the grid against brute force; a gather in glass
  without its 1/n² planted and caught. `sppm.gpu.mjs` (the whole renderer on Dawn over lavapipe, 32 × 32): the floor
  seen through a slab, region mean against the camera's own paths -- the map 0.978 ± 0.025 (1.014 ± 0.027 in an earlier
  run), through a 6 cm lens 0.958 ± 0.024, the lens's photons 0.77 ± 0.33; Draft 0 without the map and 0.929 ± 0.025 of
  the full picture with it (Draft leaves out the bounce light); the floor beside the slab unchanged within 2 %.
  `build.test.mjs`: the kernel's place, the photons' batches first, the map emptied once a sample, the radius per
  sample. check-shaders' four passes, naga included: 5450 kernels.

**What to look at:**
1. Your slab scene, Standard or High: Light sources › *Seen through glass and mirrors* on. The floor and wall behind the
   slab, seen through it: lit, and smooth after a few samples (soft at first), as bright as the light through the glass
   should make them -- compare the floor seen past the slab's edge. With the aperture and without: the same light.
2. The same scene in **Optics**: the lamp's light on the floor and wall behind the slab, through it.
3. Render stats › Picture: *Photon map* -- millions stored and the radius in mm, shrinking. A *PHOTON MAP FULL* warning
   means raise *photons (millions)*.
4. Its cost on your card: Render stats › *Per sample* with it on and off. Then bench **`sppm`** (Tests): rows 1, 2 and 3
   one meanLuma, rows 4 and 5 one meanLuma; `secs` is the cost.

## 0.59.2 — 2026-10-13

**A first visit opens on the example's camera** (the user: "the camera is not right on a first open, it must be further
away"). The first visit's scene, *First steps*, comes with a camera of its own (scenes/make.mjs: 330 mm out, 25° above
the table), and the page handed it to the builder -- which puts a scene's camera back only when the scene shown
*changes*, and at the start it does not. So the page opened on the renderer's default, 20 of the scene's unit from the
origin: 20 mm, inside the tabletop scene. The builder now applies the starting scene's kept camera once, as it is made
(builder/demo.js). A return visit was not affected (the saved renderer settings carry the camera).

**Render stats: Speed and Picture on top, the warnings at the bottom** (the user: the remarks change all the time, so
the blocks under them kept jumping). The rows are Speed, Picture, Under the cursor, then the warnings
(core/utilities.js statsRows).

**What to look at:** open the page in a fresh profile (or a private window, nothing kept): *First steps* should be seen
whole, from above and to the side, not from inside it. In Render stats, the Speed block should stay put as the
warnings (Draft, flushed, photons short) come and go below it.

## 0.59.1 — 2026-10-12

**A parameter's slider reaches its value** (the user: "Screen size is 60 but max for the size property was set
to 10. so dragging the scene changes it immediately"). A parameter's range is its block's (the rectangle's width
and height stop at 10), and the property table widens a range to its value only when none is given -- so the RGBW
mixing example's 60 mm screen showed a slider pinned at its end, and the first drag wrote 10 over 60. The builder
panel now widens a parameter's range to hold its value as the row is drawn (`fitRange`, builder/panel.js), a
vector by its components, and the animated list's rows likewise; the block's range itself is not changed.
The general fix belongs in the property table (GUISTUFF, `bindingPrepper`), which is a pull request there first.

**What to look at:** the RGBW colour mixing example, the screen's width and height: the slider at its right end
at 60, and a small drag moving it by a little, not to 10.

## 0.59.0 — 2026-10-11

**The quality on the view, and ⚡ is now "fast while moving"** (the user: "the working of the toggle on the viewport
is a bit unclear; there are 5 modes ... a dropdown to the viewport icons that selects the mode ... use the existing
button to toggle automatic switching to sketch or draft when editing / moving the viewport").

Before this version, ⚡ flipped the mode between full and the last fast mode it had seen. That was one of five modes,
it was hidden, and it was forgotten on reload.

**The quality menu.** The toolbar at the top left now names the preset in force in a word (*Standard ▾*). This is
the one button there with a word, as asked. Its menu holds:
- the five presets, as the Render settings Quality box has them, with that box's line;
- *Custom* on the button when your settings are no preset's;
- a *While moving* row (below).

Choosing the preset already in force restarts nothing. The box, this menu and the Render settings menu now share one
rule for that (`quality.js applyPreset`).

**⚡ Fast while moving** (setting `moveFast`, on by default) has a choice of **Draft** or **Sketch** (`moveMode`,
Draft by default; Sketch for a heavy scene, as asked). It is set in the menu, in the Quality box, and by the Render
settings menu's commands.
- **When it switches:** while you orbit the camera, drag a gizmo or a point, or move a live value, a Standard, High
  or Custom picture traces as the chosen mode. The full picture comes back 0.4 s after the last move. A drag held
  still does not switch back until it is let go.
- **What it leaves alone:** Draft, Sketch and Optics are already light. Your settings are never written; only what
  is traced changes. Saves, timeline frames, Tests and `RT.step` always trace as set.
- **How you can tell:** ⚡ turns amber while it is doing it, and Render stats says *DRAFT WHILE MOVING*.
- **How it knows something is moving:** told explicitly, by the camera, the builder's live values and its drags
  (`interaction.js`, `RT.interacting`), never guessed from picture resets. A scene build or the switch itself would
  otherwise count as a move.

None of this has been seen in the page or on a card.

**What to look at:**
- The word at the top left follows the Quality box and the box follows the word: choose High in one and look at
  the other.
- With Standard or High and ⚡ on: orbit the camera. Does the picture trace as Draft while moving, ⚡ amber, and the
  full picture come back a moment after you stop?
- The same while dragging an object's gizmo, a Points handle, or a properties slider.
- Choose Sketch under *While moving* on a heavy scene. Does orbiting feel lighter?
- ⚡ off: nothing switches.
- Draft, Sketch or Optics chosen: moving changes nothing.
- A false-colour view: neither the word nor ⚡ is shown.

## 0.58.0 — 2026-10-11

**The page stays responsive on a heavy scene** (the user: "when renders take very long the whole UI becomes
unresponsive"). Before this change, a live frame was always at least one whole sample. It was cut into submissions
against Windows' two-second watchdog, but every piece went in at once, so a 500 ms sample was 500 ms of GPU in one
burst, and the browser's own drawing waited behind it. That last part is inferred: it matches the freeze reported here
and in `PERFORMANCE.md` P5.

Now the live view splits a slow sample into batches and runs a few each frame, about **Render settings › Performance ›
GPU time a frame** (30 ms by default) at a time. The frame that runs the last batch adds the sample to the picture.
- **The splitting:** it uses the batches a sample already runs in when it does not fit the ray buffer
  (`core/photons.js`), with more of them. Each batch is its share of the camera rays and of every photon, so the sum is
  the same estimate.
- **What updates:** the menus, panels and camera keep the screen's rate. The picture changes once a sample, as fast as
  before (its total GPU time is the same) but no faster. Render stats' Samples row reads *a sample over frames: batch
  k/K*.
- **Moving the camera:** the sample in progress is not thrown away. It finishes under the new view and replaces the
  picture, part old view and part new, in bands. The average then starts again from the new view alone. Throwing it
  away would show nothing at all for as long as a drag lasts.
- **Fast scenes:** a sample that fits in the time is not split. A frame now holds no more samples than fit, so the
  sample count the loop had grown on a light scene is no longer handed to a heavy one.
- **What is unchanged:** Save an image, Tests and `RT.step` trace whole samples. 0 puts the old behaviour back. The
  setting sits behind the Developer switch, like the rest of that box.

None of this has been seen on a card. Measured: nothing. Read in code: what is above. Inferred: that the browser
gets the GPU back between the pieces.

**What to look at:**
- Open the Noise library at 100% resolution with the loop running. Do the panels, sliders and a camera drag stay
  responsive? Compare with the Developer switch on and GPU time a frame at 0.
- The picture's brightness and noise should be the same either way. A fast scene (Surface materials) should look and
  run as before, and Render stats should show no *sample over frames*.
- Drag the camera on the heavy scene and let go. You will see banding while it moves; none should be left a second
  or so after it stops.
- Save an image should take as long as it did.
## 0.57.2 — 2026-10-11

**A subtraction's walls wear the cutter's material** (the user: "the material of the host object is also the material
of the subtracted section ... does not work for the dots on the dice"). A CSG group took the base's material
everywhere and switched only for a union's nearer child, so a hole cut by a charcoal cutter had white walls. Now each
part of the surface wears the material of the shape that makes it there, by the same test the join itself uses to
choose its side: a union's nearer, a subtraction's cutter where `-cutter > what is above`, an intersection's farther
(the second shape wherever it bounds the result; the user: "change it for intersect as well"). The same in codegen
(`builder/codegen.js` combine, `MAT_WINS`) and in the scene-as-data walk (`builder/scenedata.js`). Under a blend
the material changes hard at the blend's middle, as a union's always did. To keep a hole in the base's material,
give the cutter the base's material. The golden shaders moved by one line per subtract or intersect join, nothing
else (`builder/test/fixtures/csg-v10`).

**What to look at**: File ▸ Examples ▸ Combining shapes: the die's pips should now be charcoal, in the editing
build and once baked. Among the examples the die is the only join whose cutter has a material other than its base's
(read in the scene files), so no other example should look different.

## 0.57.1 — 2026-10-10

**The capped torus is where it is put again** (the user: "the capped torus ... does not render"). The builder guesses
an object's size from its parameters (`builder/bounds.js estimateBox`) and took every number for a length -- the
capped torus's `angle` of 270 (degrees) too. Its guess was 540 across for a ring of 0.42, and that guess decides where
a shape dropped on the picture stands (its bottom on the point hit: 270 above it, out of view), how the library frames
its picture (a speck), how a double-click frames it, where the measured boxes start looking, and the scene's size
for the automatic surface tolerance. The guess now counts only the parameters a shape's block lists as lengths (the
same list that gives the panel its units): a prism's `sides`, an aspheric lens's conic and coefficients, a twisted
bar's `turn` and a bent tube's `rounded` are no longer sizes either. Code that lists no lengths is guessed from every
number, as before. The shader was never wrong: it compiles, and its JS twin's distances check out.

**What to look at**: drag a capped torus from the library onto the floor in the picture -- it should sit on the floor
where you let go. Its library picture should fill the tile, and double-clicking it in the tree should frame it close.

## 0.57.0 — 2026-10-10

**Renderer is now Render settings**, both the panel and its menu (the user, 2026-10-10). The panel's id stays
`renderer`, and the `render.*` command ids stay the same, so a saved layout and a `show:renderer` link in the
help still find it. Every place that named it was changed too: the status bar's bake line, the Lamps only note in
the scene's properties, the fast preview's tooltip, the help pages, `PRECISION.md` and `FEATURES.md`.

A layout saved before the rename keeps each tab's title as it was then. The shell now gives a restored panel the
title the page registers (`lib/shell/shell.js`), so an old layout reads *Render settings* too and keeps its module
dot. `lib/shell/test/example.check.mjs` restores a layout carrying an old title and checks both; without the fix
it fails.

**What to look at**:
- the menu bar reads File, Edit, View, **Render settings**, Analysis, Window, Help;
- the panel's tab reads **Render settings**, with its dot, including in the layout you had before (reload
  without resetting it);
- Help › Contents › Render settings and saving pictures: its link opens the panel.

## 0.56.0 — 2026-10-10

**The help's two tracks are written** (the user: "explanation of SDF, what makes this system different than regular
cad; how to deal with object, materials, etc. trace settings; optical raytracing; features, limitations. Go deep. ...
split between regular users and optical designers"). 18 pages, in the Help panel (F1) and on GitHub under `help/`.

**Modelling and rendering**, for anyone making shapes and pictures, with no optics assumed:
- How shapes are made (distance functions, with the live explainer)
- How this differs from regular CAD
- Objects, groups and the tree
- Shapes from points
- Parameters and code
- Materials
- Light, environment and camera
- Render settings and saving pictures
- Projects, files and the library
- When something is wrong

**Optical design:**
- Optical design with ShadyTracer
- Light in numbers (units and colour)
- Sources
- Optical materials, detectors and limiters
- The analysis setup
- The charts
- How far to trust the numbers
- What the optics trace does not do: every known limitation, each with the file that states it.

**Every statement was checked against the code or the repository's own documents first.** Two of those
documents turned out to be wrong, and are corrected here:
- **Absorption through a material's thickness** was listed as missing in `FEATURES.md` §3.7 and in the README's *Not
  there yet*. It has been in since 0.37.0, as a material's colour depth: Beer-Lambert in the picture and in the optics
  trace, whose totals book what the medium absorbed (`optics/kernels.js` `O_VOL`).
- **The README's workspace section** still listed four layouts, including Render, which 0.53.0 removed.

Where a number has not been measured, the page says it is typical, or does not give it. The *not yet seen on
hardware* features (coatings, dispersion, the manifold connection, the far-field and flux-balance checks) are named
as such.

**What to look at:** read a page or two of each track in the panel. Then:
- Do the examples, commands and panels the links name open? (Each link is checked to exist, but not that it reads
  well.)
- Is anything said about the program that you know to be otherwise?

## 0.55.0 — 2026-10-10

**A Help panel** (the user: "an extensive help / tutorial system will have to be made"). **Help › Contents** or
**F1** opens it, floating over the work; View lists it too.

**What the panel has:**
- A contents list on the left, by track: Start, Modelling and rendering, Optical design, Reference. The page being
  read shows its own headings under its entry.
- The page on the right, with back, forward, home, and a search over every page.
- The last page read is opened again next time.

**The pages are markdown** in `help/`, and read the same on GitHub. They are drawn by a renderer of our own
(`help/markdown.js`), which escapes everything before marking anything up, so a page cannot put HTML into the panel.

**Links in a page can act on the program** (`help/links.js`):
- open an example (`example:first-steps.json`);
- run a command (`cmd:analysis.setup`);
- open a panel and outline it for a moment (`show:properties`), or outline a menu (`show:menu:Analysis`);
- go to another page or heading.

**An interactive SDF explainer** (`help/widgets.js`, on the page *How shapes are made*):
- A 2D distance field: inside and outside coloured, a line every 0.25 of distance, the surface white.
- A ray sphere-traced across it, with each step's circle drawn. Drag its start.
- Sliders for a blend, a subtraction's blend, rounding, a shell's thickness and a repeat's spacing. The blend is
  the renderer's own formula (`scene_api.js` `csgUnion`).

**Reference pages made from the program's lists** (`node help/reference.mjs`):
- every shape and modifier, with the comment its code starts with;
- every material field, relief and coating preset;
- every light setting.

Material fields and light settings have no text in the code, so `reference.mjs` holds one description each.
`help/test/coverage.test.mjs` fails when:
- a shape, field or setting is added without words;
- a reference page is not made again;
- a link goes nowhere, or a page is not listed.

**Pages so far:** *Welcome* (five minutes with the First steps example), *How shapes are made* (distance functions,
sphere tracing, combining, modifiers, what this is good at and what it is not), and the four reference pages.

**Coming next:** the two tracks' pages (modelling and rendering; optical design, with its limitations in full).

**What to look at:**
- F1 opens the panel, floating.
- Welcome's links open First steps, and outline Properties, the Library and the Renderer.
- On *How shapes are made*, the pictures draw. Drag the white dot: the ray's steps follow. Move a slider: the
  shape changes.
- Search finds "sphere tracing".
- Whether the panel's size, fonts and colours suit the window.

Also, the golden shaders were refrozen for `scenes/infinite-detail.json`. 0.54.1 moved its column, but the shaders
were not frozen again, so `codegen.test.mjs` failed on main. Only the scene's two uniform hashes change; its shader
text is the same.

## 0.54.1 — 2026-10-10

**Infinite detail: the columns are whole again** (the user: "only parts of pillars are shown"). The repeat modifier
folds space into one cell, half a spacing around its group's origin (`builder/modifiers.js`), and the example put
its column at (4, 4) m in a group 8 m apart: on the cell's corner, so every copy showed only the quarter of the
column inside its own cell. The group now sits at (4, 4) and the column at its centre: the same lattice, still
clear of the sponge, each column whole. Only `scenes/infinite-detail.json` (made again by `scenes/make.mjs`) changed.

**What to look at**: File › Examples › Infinite detail -- round columns, whole, in rows to the horizon.

## 0.54.0 — 2026-10-10

**New examples, grouped by audience and topic, in real sizes** (the user: "replace all example scenes ... SDF's may
be new to people and I want to be able to demonstrate all the features. consider correct dimensions"; split
"between regular users and optical designers").

**File › Examples** now has two headings:
- **Modelling and rendering**, with groups as submenus:
  - Start: First steps;
  - Shapes: Shape gallery, Combining shapes, Modifiers, From points, Parametric part, Infinite detail;
  - Materials: Material board, Relief and texture, Glass and liquid;
  - Light and camera: Lighting a room, Depth of field, Animation, Product shot.
- **Optical design**: LED, lens and screen; Aspheric condenser; Fresnel or plano-convex; Parabolic reflector;
  Light guide; RGBW colour mixing; Dispersion in a prism; Dichroic combiner; Office lighting.

Each row's tooltip says what the example shows. Each example opens with a **camera of its own**
(`BUILDER.load(text, { camera })`, kept as that scene's camera). A first visit starts on *First steps*, seen from
its camera.

**Made in code** (`scenes/make.mjs`) through the model's own API, with each size and its reason written beside it:
- a die 16 mm;
- a wine glass 210 mm tall, its wall 1.5 mm;
- a room 4 × 3 × 2.6 m;
- an LED die 1 × 1 mm of 100 lm;
- a flint prism at minimum deviation (incidence 54.1°);
- a plano-convex lens's LED at its front focal point (f − t/n);
- a dichroic plate's normal halfway between the two beams;
- a reflector's LED at its focus.

`node scenes/make.mjs` writes the scenes and `scenes/examples.js`, the menu's list. **None has been rendered**:
the container cannot. The geometry and the cameras are reasoned, not looked at.

**The old examples are test fixtures** (`test/fixtures/scenes/`): the tests were written against them. Every test
that went over "every bundled scene" now goes over the examples and the fixtures both (`test/scenes.mjs`). The
golden shaders were frozen again: the old scenes' entries were renamed to their new place, unchanged, and the 23
examples were added, with no other entry moved. check-shaders builds 5302 kernels (was 3646), all four passes clean
under naga.

**What the new examples found:**
- `liveUniformsOf` did not name a component parameter's bound values (0.52.1).
- `test/scenedata.test.mjs` assumed every material swap and every copy or delete is data alone. Putting on a relief
  material is a compile, and so is copying or deleting a shape whose points are compiled in. The test now says so
  rather than demanding otherwise.

**What to look at, every example:**
- it opens framed, nothing below the floor, nothing intersecting what it should not;
- the sizes look like the things they are;
- the light comes from a sensible side.

And these in particular:
- **Combining shapes**: the die's pips are on its faces (1 on top, 2 on the front, 3 on the right).
- **From points**: the wine glass is hollow and open at the top.
- **Parametric part**: changing `fins` in the heatsink's properties changes the fin count.
- **Glass and liquid**: the bottle is darker where it is thicker.
- **Lighting a room**: the camera is inside, looking at the window.
- **Optical design**: each example's detector, under Analysis › Analysis setup ▶ Run, shows a spot, beam or spectrum:
  - the prism's spectrum is about 3.5 mm across;
  - the reflector's beam is narrow;
  - the office's work plane reads in the hundreds of lux.

## 0.53.0 — 2026-10-10

**The Optics menu is the Analysis menu, and it holds everything about analysis** (the user). In it:
- **Analysis setup: show / hide** opens or closes the Analysis pane, as a tab beside the Renderer (where Design
  keeps it), or left of the picture when the Renderer is closed.
- **New chart: …** for each kind, as before.
- **Open chart ▸**: every chart there is, a ● on the open ones. View listed them, and a closed chart had no other
  way back.
- **Colour mixing**, the optics tool that was in View.

**View no longer lists the Analysis pane or the charts** (`menu: false`, `index.html`); View is the modelling and
rendering panels and the layouts.

**The Render layout is gone.** It was the picture, the Renderer and the stats: Design with the Analysis pane hidden
is the same arrangement. A saved arrangement is kept by its panels, not by a preset's name
(`lib/shell/shell.js` restore), so nothing saved named it.

**What to look at:** the menu bar reads File, Edit, View, Render, Analysis, Window, Help. Analysis › Analysis setup
closes the Analysis tab beside the Renderer and opens it again in the same place. Close a chart in the Analyse
layout, then bring it back from Analysis › Open chart ▸. View has no chart entries and no Analysis entry. The layout
switcher shows Design, Analyse, Animate.

## 0.52.1 — 2026-10-10

**`liveUniformsOf` names what is bound to a parameter** (`builder/animate.js`). Moving a component's parameter (a
group parameter that bindings read, `bind.js`) resolves its bindings again, and the live push writes every bound
value that moved: a plate's size, a fin's place, an array's copies. `liveUniformsOf` named only the parameter's own
uniform, so it said less than the push writes. That is the one thing it promises, and `test/animate.test.mjs`
holds it to it. No bundled scene had bindings, so the test never saw the gap; the heatsink example being made found
it. The test now also runs a component made in the test.

Whether a picture was ever wrong because of this is **not shown**: the bake already kept a flagged parameter's bound
uniforms, through `animatedKeys`, which followed `boundFrom`. This is a contract fix, not a fix for a seen bug.

**What to look at:** nothing new on screen.

## 0.52.0 — 2026-10-10

**The environment is in the scene's properties; the tree has no Environment row** (the user: "just move the
contents of that to the scene's properties"). A click on the scene's row at the root of the tree shows its
properties: label, unit, environment radius, and then an **environment** folder holding what the row did (the
source, sun and sky or studio, and that source's settings), marked ◆ when one of them is animated. No file
changes: the environment was always the scene document's (`doc.environment`, `builder/model.js`), never a node.
Render › Environment, a parameter revealed from the palette or the Parameters panel, and the environment's old id
all select the scene's row (`builder/tree.js` select). A node dropped at the scene's top level is counted among the
nodes as before; the Materials heading is now the only row that is not one.

**The studio colour can be set.** It always went back to white (the user). Tweakpane sets an object colour's r, g
and b on the object the binding reads; the row handed it a fresh copy each time, so the change was made on the copy
and lost. The colour is now bound to an object that stays, written on `change`, as a light's colour already was. The
same row and the same fault were in the Environment row's folder before this change.

**Every row of the scene's properties has a tooltip** saying what it is and what it does (the user): name, unit,
radius, each environment setting (`ENVIRONMENT_HELP` in `builder/panel.js`, with typical values such as the noon sun's
100 000 lx, and the sun's azimuth as a compass bearing from +y), instant hide / show, the functions block, and the
animated list. `builder/test/panel.check.mjs` fails on any titled row of the scene's properties without one, in the
studio and in sun and sky, and on any environment setting with no explanation.

**What to look at:** the tree starts with the scene's row and its objects, no Environment row. Click the scene's
row: Properties shows the environment folder under the radius. Switch Source to studio: the folder redraws with
the studio's settings. Pick a studio colour: it stays, and the picture takes its hue. Hover each row: a tooltip.
Render › Environment lands on the same place.

## 0.50.0 — 2026-10-10

**The library's materials reviewed for real sizes and optical constants, and four relief materials added**
(`library/items/materials.json`).

Reviewed, with what changed and the source:
- **Glass and clear plastics now disperse.** Each has its Abbe number V_d beside n_d, both from catalogue values
  (the user asked for realistic values; the numbers are typical published figures, not measured here):
  - clear, tinted and frosted glass are soda-lime, n_d 1.52, V_d 59;
  - polycarbonate is n_d 1.586, V_d 30.
- **Green tinted glass is coloured through its body:** a colour depth of 10 mm (`attenuationDistance`), so a thick
  part is darker than a thin one. Before, every crossing tinted it the same whatever the thickness. The 10 mm is a
  choice, not a measurement.
- **New for optics:**
  - **flint glass (F2)**: Schott F2, n_d 1.620, V_d 36.4, for prisms;
  - **PMMA (acrylic)**: n_d 1.491, V_d 57, for LED lenses and light guides.
- **Finer machining marks.** Brushed aluminium's streaks are 0.3 mm wide (were 0.6) and turned aluminium's are
  0.2 mm (were 0.4); a lathe's feed is about 0.05-0.3 mm a turn. Real brushing marks are finer still. These are the
  finest that still read on a 50 mm sample, a choice for the picture.
- **Leather's grain** is 0.2 mm deep (was 0.4).
- **Kept as they were:**
  - granite's 4 mm crystals, marble's veins 50 mm apart, terrazzo's 10 mm chips, wood's 3 mm rings, cork's 2.5 mm
    granules, galvanised steel's 10 mm spangles and carbon fibre's 2 mm tows;
  - the PLA's 0.2 mm layers and the hammered metal's 8 mm dents, 0.4 mm deep;
  - the metals' colours, which are the usual linear reflectances at normal incidence (gold 1.00/0.78/0.34,
    copper, aluminium, chrome).
- **Not changed, for the user to decide:** several diffuse colours are bright for what they are. Sandstone, wood
  and cork are 0.5-0.8 in linear terms, and concrete is 0.56, where such surfaces reflect roughly 0.3-0.45. These
  are colours, not sizes, and lowering them darkens every scene that uses them.

**New relief materials.** The relief is shape: the silhouette shows it, and it is paid at every march step near
the object.
- **white plaster**: a hand-trowelled wall, waves up to 0.3 mm over about 25 mm.
- **knockdown stucco**: blobs of plaster about 15 mm across, trowelled flat, 1 mm proud. This is new relief code:
  the noise relief through a smoothstep, so every top is cut level. Its `edge` and `soft` set how much wall
  shows between the blobs. Its slope bound is the noise relief's times the smoothstep's steepest, 1.5 / soft.
- **sand-float render**: sand grains about 1.5 mm across, up to 0.3 mm.
- **orange-peel paint**: gloss paint whose surface waves 0.015 mm over 3 mm, seen only in reflections. That is
  near the f32 floor far from the origin (`lib/pathtracer/PRECISION.md`), which its help says.

**What to look at:**
- The Library's Materials: the four new reliefs' thumbnails, and whether each reads as what it is named. The
  plaster is a judgement of scale.
- A prism or lens in flint glass, then in PMMA: colour fringes, larger in flint.
- A thick and a thin block of green tinted glass: the thick one darker.
- Brushed and turned aluminium: whether the finer streaks still show.

## 0.47.0 — 2026-10-10

**The numbers box at the view's top right folds.** It can be large and is not always wanted (the user). A chevron in
its head (▾) folds it to the head alone — the selection's name and unit — and ▸ opens it again; the choice is
remembered (`raytracer.builder.edit.readout`). Folded, it still shows what must be read: a refusal or a shape that
will not hold (a 'bad' note), and the typed entry Enter opens in the Points mode. The chevron is the one part of the
box that takes the mouse; the rest still lets the picture through, so a handle under it can be grabbed as before
(`builder/readout.js`; checked in `builder/test/transform.check.mjs`).

**What to look at:** select a shape in Transform mode, click ▾ at the box's top right: the numbers go, the name
stays, and the box is narrow. Reload: still folded. In Points mode press Enter on a point: the typed entry opens
in the folded box. Click ▸: the numbers are back.

## 0.46.0 — 2026-10-10

**ShadyTracer has a repository of its own, open source under MIT, and can run from GitHub Pages.** It lived in
`projects/raytracer` of the private RAYTRACER_WEBGPU monorepo, beside weavesim; it is now `lampmaker/ShadyTracer`,
with the application at the root (`index.html`, `builder/`, `optics/`, ...) and the code it is built on in `lib/`
as before. Entries below this one name files by their old paths (`projects/raytracer/...`, `lib/tinywebgpu.js`);
they are history and are left as written.

**TinyWebGPU and GUISTUFF are git submodules**, `lib/tinywebgpu/` and `lib/guistuff/`, pinned to a commit of their
own repositories, instead of copies. Both copies had moved ahead of their releases, so their additions went
upstream first: tinywebgpu 0.5.0 holds everything the copy had (async pipelines, the pipeline cache, `read` and
`uniform` buffers, `timePasses`), and GUISTUFF took the property table's and tree view's four edits. The code the
page runs is the code it ran, with one difference: a dispatch of a pipeline still compiling, with its resources
already set, now says "Pipeline is still compiling" rather than "No resources bound". A clone needs `--recursive`.

A 3MF export names its application "ShadyTracer scene builder", where it said "RAYTRACER_WEBGPU scene builder".

**The revision on GitHub Pages.** Pages never serves `.git`, so the deploy writes the commit into a `REVISION` file
beside `version.js`, and the page reads that when `.git` is not there (`.git` first: a local checkout is the truth).

**What to look at:**
- from a clone (`git clone --recursive`, `python3 -m http.server 8000`, then <http://localhost:8000/>): the page
  starts, a scene renders, the Builder, Library and Optics panels open, a panel pops out to a second window, and the
  title bar reads "ShadyTracer 0.46.0 · <hash> (<branch>)". Same origin as before, so your projects are kept;
- once Pages is on, <https://lampmaker.github.io/ShadyTracer/>: the same, the title bar naming the deployed commit
  with "(main)". It is a new origin, so it starts as a first visit: on *Builder demo*, with no projects of yours.

## 0.45.2 — 2026-10-10

**The application is called ShadyTracer.** It had no name of its own: the tab said "Raytracer-WEBGPU" until the
page started and "Raytracer 0.45.1 · ..." after, and a pop-out window "Raytracer · panel". All of them now say
ShadyTracer, as do the title bar's line, Help › Report and a test result's header, which all come from `NAME` in
`version.js`. Nothing a file saves carries the name (a file's `app` is the version and revision only), so every
saved scene, project and library opens as before. The docking layout's storage key stays `raytracer.layout`, so a
layout you arranged is kept. The repository and the `projects/raytracer` folder keep their names.

**What to look at:** the browser tab and the title bar read "ShadyTracer 0.45.2 · <hash> (<branch>)"; a panel
popped out to a second window reads "ShadyTracer · panel"; your workspace layout is the one you left.

## 0.45.1 — 2026-10-09

**The maximum distance is in the rays' popover too.** It cuts every drawn ray short, and it was only in the
Analysis pane's Advanced section, folded away, so what was cutting the rays could not be found. It is now also
in the Rays popover (the view's analysis drawer), under "interactions", as "max distance (0 = none)": the same
value as Advanced's, saved with the scene; each place follows the other.

**The rays' "path shown" is a length, not a share.** It was a share of the maximum distance, or of the longest
ray traced when there was none, so the same slider position meant another place after every trace and every
change of the distance. It is now an optical path length in the scene's unit, from 0 to 1000 (or to the maximum
distance, when the page opened with one). **Right-click the row** for the property table's min, max and step: the
slider's range is yours to set. At the slider's right end every ray is drawn whole ("end = all"), and a slider at
its end stays there when the range changes.

**What to look at:** open the Rays popover and find the max distance row; change it and watch the rays stop at the new
length, and Advanced's row show the same number (and the other way round); switch scenes and both show the
new scene's value. Then drag "path shown": the front should stop at the same place across traces; right-click
it, set a max of, say, 50, and the slider should span 0 to 50 with the rays redrawn within half a second.

## 0.45.0 — 2026-10-09

**One menu for each thing: the scene dropdown over the tree folded into File, and nothing in the menu bar said twice.**
You asked for it (2026-10-09: "lots of duplicate entries"). No entry was registered twice; the repeats were different
entries doing the same thing:
- **File is the one place for the project and its scenes.** The dropdown over the tree is gone; File now has, top to
  bottom: Projects…, New project, Import a project from a file… · New scene, **Switch to scene ▸** (● the one worked on),
  **Examples ▸**, Rename / Duplicate / Move up / Move down / Delete this scene · Open a file… · the library item's Save
  and Close (only while one is edited) · Save now · the three files · Save a picture. Switching is still a choice in a
  submenu (a compile). While a library item is edited, everything that switches, adds or opens is greyed, and only one
  row says Ctrl S.
- **The row over the tree** keeps the project's name (plain text now), the ▶ when the scene is not compiled, Undo, Redo.
- **View opens the panels, and only View.** Gone: Render › Renderer, Render stats, Tests, Save a picture; Optics ›
  Analysis; Edit › Add from the library, Find a setting (Help › Find a command…, Ctrl K, is the same palette), and the
  greyed Copy · paste hint; the Tools menu (View › Colour mixing still floats, View › Timeline still docks under the
  view). Save picture is File's alone, no longer in View.
- **The shell** (lib/shell) gained submenu rows (`items`) and panels with no View entry (`menu: false`).

**What to look at:** open each menu and look for anything listed twice. File › Switch to scene ▸ switches and compiles;
Examples ▸ adds a copy; Rename (a prompt), Duplicate, Move, Delete act on the scene worked on and Ctrl+Z undoes each.
Nothing over the tree but the name, ▶ and Undo / Redo. View › Colour mixing floats; View › Timeline docks below the view.

## 0.44.1 — 2026-10-09

**The rays' "light colour × flux" draws each ray's flux per channel.** It drew the ray's hue scaled to a brightest
channel of 1, times its luminance: RGB × Y / max(RGB), which is right for a white ray and nothing else. A ray a prism
has dispersed carries one wavelength, and drew at 0.72 of its flux when green, 0.21 when red and 0.07 when blue -- so a
white bundle of every wavelength summed to (0.35, 0.71, 0.14), computed over the wavelength draw (core/spectral.js), and
the prism's reflections, where the colours overlap again, came out green (yours, 2026-10-09). Now a line is the hue
(luminance 1) times the weight, which is the ray's RGB exactly, and the same bundle sums to (1, 1, 1). Undispersed white
rays draw exactly as before; the picture itself was never affected. optics/paths.js.

**What to look at:** the prism in *light colour × flux*: its reflections white or neutral, not green; the fan's blue and
red lines as strong as its green (blue was about ten times too dim). A white ray that meets no dispersive glass looks as
it did. The blend is additive, so *brightness* is the translucency: lower it where a dense bundle saturates to white.

## 0.44.0 — 2026-10-09

**Seen through glass: a photon that lands inside glass is connected to the camera through the glass's face.** The floor
inside the prism, lit through the glass and seen through it, came only by chance -- through 0.43.0's lens, a photon off
the floor had to happen to leave the glass towards it -- and the picture was noisy (yours, 2026-10-09: "picture is noisy;
I'd like to try the manifold"). Now every such photon is joined to the camera: the point on the glass's face where light
from it, bent by Snell, reaches the camera is found by Newton's method on the face (Hanika et al. 2015, manifold next
event estimation, a chain of one refraction), and the light it sends that way lands on the pixel it belongs to, as a
photon's connection does in air. With a pinhole too: no aperture needed.
- **The setting:** Renderer › Light sources › *Seen through glass (manifold)*, on by default -- it costs nothing where no
  photon lands inside glass, and off is the same picture, noisier there. Full renderer only; the photographic and
  luminance views; a perspective camera.
- **How it splits the light** (`core/manifold.js`): it counts light → glass or mirror → a diffuse or glossy surface
  inside a medium → one refraction into air → the camera. The camera's rays leave it exactly that (their first surface
  a refraction, then that surface, then glass or mirror to the sun, a glowing surface or a light's face), and the lens's
  photons leave it their share. Everything else is counted as before.
- **What it costs:** the surface kernel walks the solve one look at the scene at a time (so the scene is still compiled
  into it once): about 100 looks a photon under a flat face, 300 under a curved one (measured on lavapipe, not a speed).
  The shade queue's item grew 16 bytes (288): ~2.10 M rays in flight, from ~2.16 M. The ray's wavelength gave up one bit
  (0.012 nm a step) for the class's marker.
- **Not found:** a curved face that shows the surface twice gives one of its images; grazing exits at a dome's rim are
  found less often (on a test dome 5 % of the photons under it, under a percent of its light by the sum). Through two
  faces (a ball's caustic seen through the ball) or in a mirror: the lens's photons, as in 0.43.0. A coated face
  (0.39.0) is crossed at plain Fresnel.
- **Checked here:** `manifold.test.mjs` (no GPU): on a lamp-lit floor under glass the connection's picture is the
  camera's own -- a slab 0.997 ± 0.003 of its sum, a dome 0.999, blocks within 2 % (measured at ten times the committed
  samples). `manifold.gpu.mjs` (Dawn, lavapipe, 41 checks): the WGSL walk against the JS mirror on both; the surface
  kernel itself on a builder scene, its 256 photons answered on the mirror's pixels with its weights within 1 %, and
  nothing with the setting off, on the last pass, in Draft, the illuminance view, an orthographic camera, for a photon
  with no glass before or in air; shade's half queuing flux f exp(−μd) w. Planted mistakes (the 1/n², the absorption,
  the gate) were each caught. `lens.gpu.mjs` gains the class's marker and what the camera leaves to whom.
- **What to look at:**
  1. The prism scene, Full, aperture 0 (a pinhole): the floor inside the prism under the slit light, seen through the
     glass -- is it there now, and smooth? Then *Seen through glass* off: the same floor, grainy or black.
  2. The same with an aperture: it should stay smooth.
  3. Bench `manifold` (Tests): rows 1, 2 and 3 the same meanLuma, rows 4 and 5 the same; lt noise lower on 2 than 1;
     secs says what the solve costs.

## 0.43.0 — 2026-10-09

**The camera has a lens: an aperture and a focus, and photons can find it.** The floor inside the prism, lit through the
glass and seen through the glass, was black: light → glass → diffuse → glass → eye, which nothing made with a pinhole
camera (0.40.1). The user's idea: a camera with a lens of some diameter, working beside what is there.
- **The settings** (View › Camera): **aperture**, the lens's diameter, and **focus**, the distance in focus -- 0 is the
  target's, so an orbit stays sharp where it looks. Both in the scene's units; aperture 0 (the default) is the pinhole,
  the picture exactly as before. A perspective camera only. Saved with the camera (a workspace, a project's scenes).
- **The camera's rays** start on the lens's disc and pass through the pinhole's ray at the focus plane: depth of field.
  Light tracing's connections go to a point of the lens drawn the same way (`core/lens.js` says why the two agree).
- **Photons through the lens.** A photon of the sun, an emitter or a light that has passed glass or a mirror, scattered
  off a diffuse or glossy surface, and passed glass or a mirror again is tested against the lens on its way out; one
  that crosses it adds its light to the pixel its ray runs back along. The camera's rays then leave exactly that class
  of path to the photons (the sun's disc, an emitter, a light's face met after it) -- every other path as before, so
  the total is unchanged and only the noise moves. Only in the full renderer, the photographic and luminance views.
- **Checked here:** `lens.test.mjs` (no GPU): on a small lit patch, the camera's rays, photons through the lens and
  connections through the lens give the same picture, in and out of focus (measured: 1.005, 0.994 and 1.001 of the
  camera's sum at ten times the committed samples). `lens.gpu.mjs` (Dawn/lavapipe, 67 checks): genrays' rays through
  the focus plane at their pixel, a radius of 0 the pinhole bit for bit; the class's steps; a photon's lens hit, its
  pixel and weight, and nothing where it must not; a connection through the lens; a hit shaded in the shade kernel's
  own phases. check-shaders' four passes over every kernel and scene.
- **The bench and the library's thumbnails use a pinhole** unless a row names a lens, and put your lens back.
- **What to look at:**
  1. The prism scene with an aperture (try a tenth of the camera's distance to start, Renderer on Full): the floor
     inside the prism, under the slit light, seen through the glass -- is it lit now? It will be grainy: each photon
     must happen to cross the lens. A bigger aperture is less grainy and more blurred.
  2. Depth of field: an aperture, then the focus at a near and a far object.
  3. Bench `lens` (Tests): each lens's two rows must have the same meanLuma (light tracing on and off), and with it
     on the floor seen through the ball should be less grainy.
- **Not done:** whether something like NEE aimed at the camera could cut that grain -- your question, answered next.

## 0.42.0 — 2026-10-09

**The timeline exports an animated GIF.** You asked whether the animation engine could make a GIF as well. The export
menu (Timeline › ⚙ export › format) now offers *GIF (256 colours, loops)* beside MP4 and the PNG sequence.
- **Where it was made:** in the timeline library's canonical home, CODE_WOOD `LIBRARIES/TIMELINE` (commit 8f1a90f, its
  branch `claude/bold-wozniak-d2bxnu`), and synced into `lib/timeline` with `sync.mjs`; `PROVENANCE` names that commit.
  Nothing in `projects/raytracer` changed but its test: the menu lists whatever `ENCODERS` holds.
- **How (read in code):** no browser encodes GIF, so `lib/timeline/gif.js` writes it on the CPU: each frame its own
  256-colour palette, Floyd-Steinberg dithering, LZW, looping for ever. GIF times frames in hundredths of a second, so
  30 fps plays 3, 3, 4 cs and keeps time; above 50 fps frames are dropped, since browsers play a delay under 2 cs as
  10 cs. The bitrate field does not apply to it; *to disk* streams it as it does the others.
- **Measured here, not on your machine:** encoding a 1920×1080 frame took 0.3 to 0.4 s (node, this cloud container's
  CPU), and such a frame of a smooth gradient was about 1 MB. A path-traced frame's noise will likely make it larger
  (inferred). It is for short clips at a small size; for a long or large one, the PNG sequence through ffmpeg's
  `palettegen`/`paletteuse` (the README's command) gives the better GIF.
- **Tested:** `lib/timeline/test/gif.test.mjs` reads the files back with its own decoder, Pillow and ffmpeg (exact on
  256-colour noise, the clock at 25, 30 and 60 fps, streamed equal to collected); `tools/test/timeline.check.mjs`
  records one through the panel over the stand-in renderer and Chromium's own decoder reads each frame's colour back.

**What to look at.** Timeline › ⚙ export: choose GIF, a small size (say 640×360) and a few seconds, RECORD. The
download is `<name>.gif`: does it play in the browser and loop, at the speed the timeline plays, and do the soft
gradients and dark areas look acceptable dithered (a fine grain rather than bands)? How long a frame's encoding adds
next to the render, at the sizes you use, is yours to see.

## 0.41.0 — 2026-10-09

**Three performance options removed: the step cache's lazy fill, exact hits, and the candidate grid.** You asked for this
after the review of the performance work: "Remove the stepcache 0 option. Remove the exact hits code. Remove the
candidate grid." Each was a developer setting, and each had been measured on your Pascal as no general gain.
`roadmap/ARCHITECTURE.md`, *Removed in 0.41.0*, has the runs that decided it. (Written as 0.37.0; `main` took 0.37 to 0.40
first, so it is 0.41.0.)

What went:
- **The step cache's fill 0, "as rays go".** The march no longer fills a cell on a ray's first visit, so no atomics, no
  fill trips and no stand-in ray. When the cache is on, every cell is filled by its own pass before the trace, and the
  march and occlusion only read the cells.
  - *Step cache: fill* now reads *1 when the scene changes, 2 every frame*, and 1 is the default.
  - A saved 0 fills as 1.
  - Filled once was faster than the lazy fill on every scene of your stepcache run of 0.33.1.
- **Exact hits** (`sceneExact`, `builder/analytic.js`). With them went the march's moves onto a surface, the ray's object
  list, and the solids' table after a data scene's records.
  - The march now steps `stepscale` of the distance everywhere, as it did before 0.18.0.
  - The list of closed-form shapes stays, in `builder/plainshape.js`: codegen's dear-only boxes decide with it which
    nodes get no box test. Same 16 shapes, same rule.
  - **What that costs, seen by you in 0.40.1:** the prism scene's slit beam grazing the floor was drawn only with exact
    hits on. It now fades in every build, as 0.40.1 already said it does without them. You chose that on 2026-10-09,
    asked again after 0.40.1. 0.40.1's rule that the bake stands aside while exact hits are on (`BUILDER.bakeBlocked`,
    the status bar's "no bake: exact hits") went with them: there is nothing left for it to stand aside for.
- **The candidate grid** (`sceneGrid`, `builder/grid.js`, `builder/regrid.js`). With it went the renderer's
  `sceneEval`/`writeSceneData`, which only the grid used.
  - A scene as data is now always the plain culled walk.
  - Every copy of it reads its records from the uniform copy (`scnRecs`). With the grid or exact hits on, they were read
    from the storage buffer.
- **codegen refuses `grid`, `exact` and `listMax` by name.** A caller still asking for them gets an error, not a scene
  without them.
- **A saved workspace with `sceneGrid` or `sceneExact`** opens with a console line naming them as ignored, as `cull` did
  in 0.34.0.
- **The benches lost the rows that timed what went.**
  - Tests › stepcache: off, own cell, cells ahead at 1, 4 and 16 M (all filled once), then every frame; the optics bench as
    data last.
  - Tests › builds: the data rows are plain data now, so they cannot be compared with the data rows of earlier runs.
  - Tests › scenedata: codegen and as data.
  - Tests › scaling: as data only, 8 rows.

**Checked here** (none of it on a GPU like yours):
- check-shaders' four passes are clean, naga included: 3331 kernels.
- Every node test touched passes.
- On lavapipe, `builder/test/stepcache.gpu.mjs` passes: every camera and shadow ray ends as with the cache off, on the
  four codegen scenes and the optics bench as data. `units.gpu.mjs` passes too.

**What to look at:**
1. **Renderer › Performance** (Developer on) has no *candidate grid* or *exact hits* row. *Step cache: fill* reads
   *1 when the scene changes, 2 every frame*.
2. **Every bundled scene looks as before**, as code, baked, and with *Scene as data* on. Data scenes that had the grid or
   exact hits on are now the plain walk.
3. **With the step cache on**, the picture is as with it off, and *show its cells* still draws the orange band.
4. **A saved project loads.** If its workspace had the grid or exact hits, the console names `sceneGrid`/`sceneExact`
   as ignored.
5. If you rerun **Tests › stepcache** or **Tests › builds**, paste them: their rows changed, and the data rows are not
   comparable with earlier runs.

## 0.40.1 — 2026-10-09

**The bake stands aside while exact hits are on: it drew another picture.** The user's prism scene: a slit light's narrow
beam grazing the floor vanished from the picture once the scene was baked -- all of it or parts -- and the same with the
scene as data and exact hits off; with exact hits on it was there. Tilted down or made wider, the baked picture was right.
- **Why (read in code; the step count inferred):** exact hits (`builder/analytic.js`: where along the ray a shape's
  surface is) exist only in the scene as data (`demo.js exactMode`). The bake is codegen's text with its values constant
  -- compiled code, marched by distance. Marching by distance closes in on a surface it approaches at angle θ by a
  factor of about (1 − sin θ) a step: hundreds to thousands of steps at the beam's 0 to 0.5°, and a photon still
  marching at the end of its budget is lost. So the bake promised "the same picture" (it keeps the samples so far) and
  drew another one.
- **Now:** with exact hits on (Renderer › Developer), the bake does not start, and a baked scene shown is left for the
  editing build. The status bar says "no bake: exact hits", its tooltip why (`BUILDER.bakeBlocked`). Bake and exact hits
  are both developer settings; exact hits on means no bake until the baked build has them too -- the fix that keeps both
  (codegen with exact hits) is not built.
- **Not changed:** without exact hits, a beam grazing a surface still fades -- as data, as code or baked. Exact hits, or
  a beam that meets the floor at more than a degree or so, are what draws it.
- **The light inside the prism, on the floor it cuts** (the user expected it): not drawn, with exact hits on or off,
  read in code -- the path is light → glass → diffuse floor → glass → camera, which no strategy here makes: the light's
  photons connect to the camera only from a point in air (`ltConnect`), a shadow ray stops at the prism's face (occlusion
  is geometry only), and a camera path would have to find a 0.1 mm slit within its 0.5° beam. It needs photon mapping
  (PLAN.md: SPPM). What the second picture showed inside the prism without exact hits was not that light (inferred: grazing
  photons that reached the floor sheet without entering the glass, connecting as if in air).
- `scenes/Prism.json` (the user's) is in the golden shaders, frozen without moving any other.

**What to look at.** The prism scene with Renderer › Performance › bake on and exact hits on: the status bar says
ends "· no bake: exact hits", and the beam on the floor stays. Exact hits off: the bake comes after 2 s,
and the grazing beam is gone in it as in the editing build -- the same picture now, both without the beam.

## 0.40.0 — 2026-10-09

**Glass can disperse: a material's Abbe number, and a prism that splits white light into its colours.** The second
step of the user's spectral plan (the "looks right" method: the colour channels kept), after the dichroic.
- **What to set** (Properties › material, under ior): "Abbe number (dispersion)", V_d -- with ior as n_d, the two numbers
  a glass catalogue gives (BK7 1.517 and 64.2; a dense flint 1.75 and 28). 0, the default, is no dispersion. Lower is
  more dispersive. In the shader only while above 0, so every scene without one compiles to the text it did (the golden
  shaders pass); the first value is a compile, then live.
- **n(λ)** is Cauchy's A + B/λ² through n_d and V_d (`core/spectral.js cauchyN`): exact at the d line and in F − C;
  BK7's n_F and n_C come out within 6e-5 of the catalogue's (`core/test/spectral.test.mjs`).
- **How a ray gets a colour:** a ray has no wavelength until it is REFRACTED INTO a dispersive material. There one is
  drawn (each 10 nm bin by the three channels' summed weights, then uniform within it) and the ray's channels are
  weighed by what that wavelength is to them -- exactly 1 on average in each, at most 3 -- so a white beam leaves as a
  spread of single colours that average back to white. From then on every index it meets is n(its wavelength): out of
  the prism, into the next glass.
- **What a prism reflects stays white:** the reflect-or-refract choice and its Fresnel are the d line's, and only the
  refracted light carries a wavelength -- reflections get no colour noise. The Fresnel's own change with wavelength is
  left out at that first surface: head-on, from 380 to 780 nm, 0.0029 for BK7 and 0.0107 for the dense flint above
  (computed from the formula, not measured).
- **Where the wavelength lives** (the user's choice): the top 16 bits of `Ray.tag`, whose flags use bits 0-11; 0.006 nm
  a step. The Ray stays 112 bytes, nothing else grows. The one write of a whole tag a wavelength must outlive -- a camera
  path's first surface (`tracebasics.js pathEnd`) -- keeps those bits; starting rays and shadow rays write it whole, as
  before.
- **The coating's two reflectances are packed** into one word (two 16-bit unorms, 1.5e-5 a step) to make room for the
  Abbe number: Material2 stays 96 bytes. The scene file is version 21 (a 20 file gets Abbe 0).
- **Checked on a WebGPU in Node** (Dawn's Tint on lavapipe, a CPU driver: correctness, never speed;
  `core/test/dispersion.gpu.mjs`): the shade kernel's own bounce, 65 536 times a case, a ray at 45° onto n_d 1.75 glass
  -- reflected at the d line's Fresnel and white weight for weight; refracted along Snell at n(its wavelength) within
  1e-5, its medium's index n(λ), spanning 380-780 nm, averaging 1 − F in every channel; Abbe 0 as before, no wavelength;
  a ray already at 550 nm keeping it, reflecting and refracting at n(550). Found on the way: a loop around
  `processMaterial_advanced` segfaults lavapipe, on main's code as on this one; the test calls it once a thread.
- **Not covered:** a light that starts inside a dispersive material (an LED in dispersive silicone) gets no wavelength
  there, and leaves at n_d; rough dispersive glass refracts at n(λ) but a facet totally reflecting at n(λ) and not at
  n_d loses that ray; the optics trace's detectors read the colour (XYZ) of what arrives, not its wavelength -- the
  exact method (a wavelength per ray from the source's spectrum) is the next step.

**What to look at.**
1. **Tests › optics-dispersion** (new): a white beam through a 30° wedge of n_d 1.75. Abbe 0: every channel at
   -23.923°. Abbe 28: red -23.892°, green -24.177°, blue -24.860° -- ratio 1 within a few 1e-4.
2. **Tests › furnace**: three new rows, a dispersive white sphere, must read 1 (rough 0.3 as the rough glass row).
3. **The look:** a prism (the Builder's prism, 3 sides) of glass with ior 1.75 and Abbe 28 in the sun or under a small
   bright light, with light tracing on: a rainbow fan on the floor beside it; the prism seen against a white background
   shows coloured fringes at edges behind it. Expect colour noise in the refracted light that clears with samples (each
   path is one colour); the reflections should be clean.

## 0.39.0 — 2026-10-08

**A material can carry a coating: a dichroic, a beam splitter, an anti-reflective layer.** The user asked what spectral
calculation there is (none: a ray carries three channels, never a wavelength) and chose to start with the "looks right"
method -- the channels kept, a spectrum averaged per channel -- with dichroics first, a dispersive prism next, and the
exact method (a wavelength per ray) later for the optics analysis only.
- **What a coating is** (Properties › material › coating): a thin-film stack whose reflectance REPLACES the surface's
  Fresnel. R runs from "R below edge" to "R above edge" across an edge at "edge (nm)", "edge width (nm)" wide from 10 %
  to 90 %; the edge moves to shorter wavelengths as the light tilts, edge × √(1 − (n sin θ / stack index)²) -- the
  usual first-order dichroic blue shift. Transmitted is 1 − R. Presets: a dichroic reflecting red (above 600 nm), one
  reflecting blue (below 500 nm), a 50/50 beam splitter, an anti-reflective layer.
- **Where it is:** on the faces light ENTERS the material by; the faces it LEAVES by are AR (nothing reflects but total
  internal reflection), bare (the glass's own Fresnel) or the same coating. A plate with "entry faces (AR back)" is a
  real dichroic or plate beam splitter (a lossless stack reflects alike from either side).
- **Per channel** (`lib/pathtracer/core/spectral.js`): each channel reflects R averaged over its wavelengths -- the CIE
  1931 colour-matching functions in Rec.709, negative parts clipped, in 10 nm bins (a logistic edge integrates exactly
  over a bin, so the colour moves smoothly with the edge). **Exact** for an R that is the same at every wavelength (a
  beam splitter, an AR layer); **an approximation** for an edge: it assumes the light in each channel is spread over
  that channel's wavelengths, whatever the source really emits. The binning moves a step's reflectance by at most
  0.0092 against the unbinned weights (measured in `core/test/spectral.test.mjs`).
- **A coloured ray picks by what it carries:** a ray reflects with the channels' R weighed by its own colour, so a red
  ray at a red-reflecting dichroic reflects as often as red does, with weight 1. Picking by the largest channel, as an
  uncoated tint still does, sends most rays to the mirror and the passing colours to a few heavy ones: a blue ray
  through a dichroic reflecting 95 % of red carried weight 21.3 (measured on lavapipe with that rule put back,
  `core/test/coating.gpu.mjs`), up to 1000 as a channel's R reaches 1 (the pick's clamp; read in code).
- **Checked on a WebGPU in Node** (Dawn's Tint on lavapipe, a CPU driver: correctness, never speed): the shade kernel's
  own BSDF text with a coating, 200 000 picks a case -- its R per channel the JS mirror's within 1e-4, reflected R and
  passed 1 − R per channel within 0.005, a one-channel ray's weight exactly 1; AR, bare and coated back faces, total
  internal reflection, an opaque base, and the uncoated glass as before (`core/test/coating.gpu.mjs`, 38 checks).
- **The scene file is version 20** (every material has the six fields; a 19 file gets coating none). The coating is in
  the shader only while a material has one, so every scene without one compiles to the text it did (the golden shaders
  pass); putting one on is one compile, after that every value is live. The bundled scene files are saved at 20 (they
  were still at 18, which `scenes.test` reported as 10 failures).
- **Memory:** Material2 is 96 bytes (80), the shade queue item 272 (256): ~2.16 M rays in flight in the 1 GiB budget
  (~2.24 M), still over 1080p at one per pixel (computed from the sizes, not measured).
- **Not covered:** a cube beam splitter (an interface between two touching solids: not checked whether a ray inside one
  stops at a face it shares with the other -- a plate avoids the question); polarising beam splitters (no polarisation);
  a rough coating's glossy lobe is not compensated for what single scattering loses; the angle is the view's for every
  facet of a rough coating.

**What to look at.**
1. **Tests › optics-coating** (new): ratio 1 within a few 1e-3 on every row, balance 0. A 50/50 splitter with an AR back
   0.5 at 0° and 45°, bare back 0.4808, every face 1/3, an AR layer 1; the dichroic 0.8656 (0°), 0.5390 (45°),
   0.8231 (every face), a red light through it 0.4162; du'v' near 0 on the dichroic rows (the colour that comes out).
2. **Tests › furnace**: the six new coated rows must read 1 like the glass and plastic rows.
3. **The look:** a glass plate at 45° with the "dichroic: reflects red" preset under a white light: red in the
   reflection, cyan through it, and both shifting towards shorter wavelengths (the reflection more orange-yellow) as
   the plate tilts further. A "beam splitter 50/50" plate: two equal images, no tint.

## 0.38.1 — 2026-10-08

**A picture's size changes its resolution and nothing else: a sample with more rays than the buffer holds runs in
batches.** The user's save of two blue glass cubes in the sun came out with plain dark shadows, where the live view
showed blue light through the glass and its reflections -- "the picture size should have no impact on the rays traced".
- **Why (read in code; the save's size not confirmed):** the ray buffer holds about 2.31 M rays (`R.maxRays`). A sample
  was one fill of it: the camera rays came first, one a pixel, and light tracing's photons got what they left -- at one
  photon a pixel thinned out above ~1.15 Mpx, none from ~2.31 Mpx. With none the engine switches light tracing off, and
  the light only it carries (sun through glass) is gone. Above the cap the camera rays were cut as well: a 4K sample
  reached about a quarter of the pixels.
- **Now** every stream -- camera rays, emitter probes, sun photons, each optics source's photons -- is traced whole at
  any size. What does not fit runs in batches (`core/photons.js planBatches`): each a slice of every stream, the whole
  wavefront chain each, the sample folded into the picture once after the last. Each photon is divided by its source's
  count for the whole sample, so the batches add up to the estimate one fill would have made. Live view, save, the
  timeline and the benchmark alike; where everything fits (one batch) a sample is what it was.
- **The cost (inferred, not measured):** a large picture's sample now traces everything it asks, so it takes longer
  than it did -- about in proportion to the rays and photons, where before the cap held it to one buffer. A 1080p live
  view with light tracing at one photon a pixel is now 2 batches (it had about an eighth of its photons before).
  Submissions are cut by each batch's share of the frame's time, so no submission is longer than before.
- The Render stats' Samples row says "× N batches" when there is more than one; the save panel's note says so before
  the render ("a sample in N batches: every pixel, every photon") where it said "N% of pixels per sample";
  `RT.lightReport()` gives the batches.
- **What to look at:** Save picture at the size that lost the light -- the blue light through the cubes and the pale
  streak across them should be there, as in the view. A large live view (over ~1.15 Mpx with light tracing) should show
  its caustics as a small one does, and be slower per sample than before. If a picture of any size still differs from
  the view in anything but resolution and noise, paste `RT.lightReport()` after the render with the size.
## 0.38.0 — 2026-10-08

**Values flagged as animated: kept live in the bake, listed at the top of the scene, and the only ones the timeline offers.**
The user: "the Bake mode could use some uniforms. e.g. for animations, any variables that need to be animated should
be a uniform. Ideally, in the scene tree, properties can be flagged ... and these appear at the top of the scene in a
list of adjustable properties. The parameters list can then reflect only those properties."
- **The flag.** A ◇ before a live value's name in the properties panel (a parameter, position, rotation, scale, a
  group's blend, a join blend, a material's field, a light's setting, an environment setting) flags it; ◆ unflags it.
  One undo step, nothing compiled. A compile-time value, and one bound to a component's parameters, have no ◇: no
  uniform carries them. Kept on the node or material as `animate: [...]`, by the parameter registry's names, so a
  duplicate, a paste and a library item keep it. No file format version: a builder that does not know it loses the flag
  and nothing else (as the locks).
- **In the bake.** A flagged value stays a uniform in the baked scene (builder/animate.js says which: position,
  rotation and scale are one matrix, so flagging one keeps all three; a light's look is three; a component parameter
  keeps what is bound to it). Moving it while the baked scene is shown writes it there, and the bake stays shown.
  Moving anything else goes back to the editing build, as before. Flagged values moving (a timeline playing) no longer
  count as edits the bake waits out, so a bake can start, and be swapped in, while they play; those moved during the
  swap are pushed again once it is in.
- **No bake during a recording or a save** (`RT.offscreenBusy`): a swap would change the kernels under the frames being
  made. Read in code before this change, with frames slower than 2 s; with flagged tracks it would have been the rule.
- **The list.** The scene's row shows an "animated" folder first: each flagged value's control (a change there is the
  same as anywhere else), ⌖ to show where it lives, ◆ to unflag. The tree marks a row with flagged values ◆.
- **The Parameters panel and the timeline's + track** offer only the flagged values while any are, behind an "animated
  only" box (on by default; unticked, everything as before; one choice for both). A track on a value not flagged keeps
  playing, its header saying "(not animated)": it still leaves the bake.

- **Which build is shown, at the status bar's right** (the user: "it's hard to see any difference. Maybe show the
  render mode in the status bar?"): `baked · N animated live` (in yellow) or `editing · data+grid+exact` (the editing
  build's mode, as the developer switches make it), with `· baking…` while a bake compiles. Its tooltip says what last
  left the bake and why ("ball radius moved: not animated", or an apply), and the console says it once a time:
  `[bake] left for the editing build: ...`.
- **A flagged position dragged stays baked** -- read in code, and now tested through the real builder (baker.test):
  the gizmo's every move and the position row write the matrix into the baked scene, rotation and scale too, and
  nothing is applied.
- **Tests > animated: what the flags cost** (the user: "make a test where speed is compared: no bake, scene as data;
  bake, no uniforms (as it was); bake, some uniforms (let's say 4)"). Each bench scene three ways, back to back, one
  camera and measured boxes: as data with the grid and exact hits (the editing build, as Tests > builds has it), baked,
  and baked with four objects' positions flagged through the model (each one's matrix a uniform again; the four named
  in the row). Also `BENCH.animated.run(...rows)` from the console. Not run: its numbers are the card's.
- **params.test green again after 0.37.0's colour depth.** It failed 10 checks on main: the field is in the shader
  only while above 0, so at 0 its live entry named no uniform, which the test took for a value that moves nothing. Read in
  code, it does move: live() asks for the compile at its first value above 0 (demo.js). The test now says so for such a
  field, and drives it through the real builder from the registry: the compile asked once, then written live, back to 0
  with no compile. Its entry's tooltip says the first value above 0 compiles. Nothing the page does changed.
- **Known, not changed: undo leaves the bake**, even of a flagged value only. Undo compares the editing build's text
  with the scene shown's, and a baked text is never codegen's (index.html step, demo.js sync), so it applies.

**What to look at** (I cannot see the picture or time it):
- **Tests > animated**, the whole run pasted back: per scene, the third row's "gpu ms" against the second is what four
  animated positions cost the bake; against the first, whether the bake with them still beats the editing build.
- The status bar's right end: `editing · ...` after an edit, then `baked · 1 animated live` about 2 s later with a
  position flagged. Drag that object with the gizmo: it should stay `baked`. Drag one not flagged: `editing · ...`,
  then `baked` again 2 s after letting go, its tooltip naming what moved.
- Flag a node's position (◇ before "position"), put a timeline track on it, and wait about 2 s for the bake. Play: the
  object should move, the status bar should stay `baked`, and there should be no `[builder] scene applied` line when
  play starts.
- A track on a value not flagged, played: the bake should leave, as before.
- The scene row's "animated" list: typing a value there moves the object as the row's own control does.
- Recording a video with flagged tracks: no `[bake] ... shown baked` line during the recording.
- **Not measured: what a kept uniform costs against a folded constant.** A guess: one matrix read per evaluation for a
  kept transform, small against the whole step. Tests > bake on a scene with one transform flagged, against the same
  scene unflagged, would say.

## 0.37.0 — 2026-10-08

**Glass absorbs with its thickness (Beer-Lambert).** The user: two boxes of one transmissive material, one thicker,
transmitted the same. Read in code: a transmissive material's colour multiplied the ray at every crossing
(`materials_pbr.js`, the two refraction branches) and nothing along the path inside, so thickness could not matter
(`roadmap/PLAN.md` B2 had it as not built).
- **A material's COLOUR DEPTH** (Properties › material, "colour depth (mm)", real millimetres whatever the scene's
  unit): the depth at which light inside has been filtered to the material's colour. A ray keeps colour^(L / depth)
  per channel over a path L inside, and the surface no longer tints it. **0, the default, is the old rule**, so every
  saved scene renders as it did, and its shader text is the same (the field is in the shader only while above 0: the
  first value above 0 is one compile, after that a slider like the others).
- **The scene file is version 19** (every material has the field; an 18 file gets it at 0). A builder of 0.36 refuses
  a 19 file. A library item or clipboard asset from before gets the field at 0 as it goes in.
- **The optics trace counts what a volume absorbs** in its own tally, inside "absorbed" (the Results panel shows it
  as "of it inside, between surfaces"), so balance still reads 0. It is not split per object or material: a ray does
  not know which object its medium is.
- **Memory:** the shade queue item is 256 bytes (240): ~2.24 M rays in flight in the 1 GiB budget (2.31 M), still
  over 1080p at one per pixel. The Ray is still 112 bytes: the medium's absorption sits in its padding.
- **Not covered:** an Optics-page source emitting into a medium (its `emitN`) starts with no absorption until its
  first crossing; a patterned material's colour as a medium is read at the world point.

**What to look at.**
1. **Tests › optics-absorption** (new): every row ratio 1 within a few 1e-3, balance 0. The 200 and 400 mm slabs
   must now differ (0.4610, 0.2304); the depth-0 rows must read the same as each other (0.2308).
2. **In the builder:** a glass material, colour a tint, colour depth e.g. 10 mm; two boxes of it, 5 mm and 20 mm
   thick. The thick one should be visibly darker and more saturated; with depth 0 they look alike as before.
3. **Speed:** any scene, before and after: shade does one more branch a hit and the queue item is 16 bytes larger.
   Not measured.

## 0.36.0 — 2026-10-07

**The engine works in metres; the surface tolerance is shown, set in micrometres, and never finer than f32 resolves.**
The user saw a fixed, texture-like pattern zoomed in on a 0.4 mm sphere in the RGBW mixer's beam (an mm scene), and
asked what the scene's unit does, for an engine in one fixed unit, and for every tolerance written down.
`lib/pathtracer/PRECISION.md` is the whole answer; this is what changed.
- **The likely cause of the pattern (inferred, not yet seen gone):** the automatic tolerance is 1e-4 of the scene's
  estimated size, and the estimate counts the lens's curvature radius as a size, so the RGBW mixer reads 105 mm and gets
  10.5 µm (computed with `builder/bounds.js` on the file): 5% of the sphere's radius. The march stops anywhere in that
  shell. The PRNG is not it (read in code: nothing is seeded by position). A tolerance per pixel is the next step
  (`roadmap/PLAN.md`); the estimate itself is not changed here.
- **The tolerance row could not go below 10 µm.** Its step was 1e-5 m, and Tweakpane rounds what is typed to the step:
  a typed 1 µm became 0, which is automatic. The row is now in µm with a 1 nm step (stored in metres as before, so a
  saved workspace reads the same). **It is a box to type into, not a slider, with no upper limit** (asked for,
  2026-10-08): the slider ran from 0 to 500 000 µm, where a few µm could not be dragged to. 0 is automatic.
- **The engine is in metres.** Rays, hits, tolerances, the camera as the kernels read it, photons, light faces, the step
  cache and the optics trace. The scene's own code, the builder and every host tool stay in the scene's unit; the two
  meet only at one boundary (`core/scene_api.js`: `sceneAt`, `materialAt`, `lightFaceAt`, ...), which converts every
  length that crosses and multiplies, never divides, so a metre scene's numbers are exact. `core/unitlint.js`, in
  check-shaders, refuses any engine function that reaches the scene's side another way, for every kernel and scene.
  The unit changes no precision (f32 is relative); this is for one meaning per number. Measured on lavapipe: the noise
  library in mm and re-authored in m give the same ends for 2304 of 2304 rays, plainly, as data and with exact hits
  (`builder/test/units.gpu.mjs`).
- **The unit did not reach the engine on every path:** a scene edited as data kept the old unit, `updateScene` refused
  it, and the builder's live sync pushed the radius but not the unit or the extent. All three carry them now.
- **The pick stopped at 1000 scene units:** 1 m in an mm scene, where the picture reaches 1 km. It is 1 km now.
- **The f32 floor.** The tolerance at a point is now `max(setting, 1 nm, 128 × 2^-23 × the point's largest coordinate)`,
  taken at every step of the march and the shadow rays. The old floor was 1e-7 of a scene unit, 0.1 nm in an mm scene.
  The floor is 15 µm at 1 m from the origin, 0.15 mm at 10 m, 1.5 mm at 100 m (computed). Why 128 spacings: below about
  a hundred, a normal by differences is f32's noise (measured in an f32 emulation, `core/test/floor.test.mjs`, not on a
  GPU). It changes the automatic tolerance only beyond 6.5 times the scene's size from the origin (65 m for a scene of
  10 m or more); there the march takes coarser steps than before.
- **Every tolerance in one table** (`core/tolerances.js`), checked against the code by `core/test/tolerances.test.mjs`:
  each use, its multiple and why. `node lib/pathtracer/core/tolerances.js 0.0000105` prints it at any tolerance;
  `RT.tolerances()` in the console resolves it for the scene showing.
- **The tolerance shown:** Render stats › Picture, *Surface tolerance* and how it was chosen; and a line under
  Renderer › Ray marching.

**What to look at:**
1. **The pattern.** RGBW_mixer with your sphere. Render stats › Picture should read *Surface tolerance 10.5 µm,
   automatic: 1e-4 of the scene's 105 mm*. Then, with Developer on, type **1** in Renderer › Ray marching › Surface
   tolerance (µm) -- a box now, no slider; 2000 should take as well (or `RT.set({ eps: 1e-6 })` in the console). If the pattern goes, or shrinks to a few pixels, it was
   the tolerance. 0 puts automatic back. Tell me which.
2. **Every bundled scene looks as before.** Metre scenes go through the same arithmetic (times 1); mm and cm scenes
   should match within noise. A large floor or ground far out from the origin is where a difference would show, if any.
3. **In an mm scene:** measure pins, drops and gizmos land on the clicked point; the Optics page's rays and detector map
   are where they were; an orthographic camera works.
4. **Tests › scale, optics-refraction, small-caustic and light-vs-emitter** read as before.

## 0.35.4 — 2026-10-07

**A shadow offset from an object standing in front of a lamp-lit surface, fixed (the cause read in code, not yet seen
gone).** The user saw it: a lamp's light off a diffuse surface toward the camera, an object partly in front of that
surface, and a shadow round the object "as if the rays are blocked by the object but there is a bit of an offset".
- **What was wrong:** a light's photon reaches the picture through a shadow ray from where it lands, P, to the camera
  (`ltConnect`, `materials_pbr.js`). That ray asks whether the camera sees P, so it must run along the camera's own line
  of sight to P. It started a little off the surface (h = 20 times the march epsilon: 2 cm in a room, 2 mm in a 1 m
  scene) along the surface's normal, but kept the direction from P. That made a line parallel to the line of sight, h
  to one side of it all the way to the camera. Seen from the camera, an object at distance D was tested h/D away from
  where the picture draws it. The light past the object was cut off beside its edge, not at it: a dark band on one side
  of the object, and the surface's light painted onto the object on the other. The nearer the object is to the camera,
  the wider the band. Arithmetic, not a measurement: a room, the camera 1.5 m above the floor, an object 1 m away, 1200 px over 50°:
  the band was 15 to 27 px.
- **The fix:** the shadow ray now starts on the line of sight itself, as far along it as lifts it h off the surface.
  Only that stretch beside P, within h of the surface, goes untested. At grazing views (the line within about 15° of the
  surface) the start would run far along the line, so it stops at 4 h and takes the rest of the height along the
  normal, aimed at the camera. There the line is off by at most the angle the leftover height subtends at P, under a
  pixel in the case above. Light sampling toward a light's face already re-aimed from its moved start; the camera
  connection was the one shadow ray that did not.

**What to look at:** the scene where you saw it, as it was. The band beside the object should be gone, with the
surface's light now meeting the object's silhouette. Check both sides of the object: the dark band on one side and any
glow on the object's opposite edge. If a dark rim is still there **all round** the object, evenly, it is something else.
Tell me, and say which Quality preset and which light-source switches were on.

## 0.35.3 — 2026-10-07

*0.33.11 on its branch (lampmaker/RAYTRACER_WEBGPU#57). Renumbered when main came in: main had gone on from 0.33.10 to
0.35.2, and a fix raises the version above main's.*

**The lens-assembly copy rows culled without 0.33.1's safety net, fixed** (found checking 0.33.1 against its own rule: a
box that leaves out a part with a surface is never culled by).
- **What was wrong:** 0.33.1 gives no culling box to a group with a part that found no surface; the culling asks the boxes
  which parts those are. It asked in a way that took "can't say" for "none". The benchmark's view of the boxes for the
  lens-assembly copies (each copy given its original's box) could not say. So on Tests › scaling's copy rows and Tests ›
  scenedata's *lens assembly x n* rows, every node -- the stage and the original assembly too -- was culled as if no part
  had gone unfound: the optics bench, as data, where the pillars were found. Every other row, and the page, had the net.
- **The fix:** that view answers the question too, each copy with its original's answer. And boxes that cannot answer are
  now refused with an error rather than culled by, so the next view of the boxes cannot drop it silently.
- **0.33.1 checked again on the optics bench,** on a software GPU (lavapipe), boxes measured as the bench measures them:
  the pillars' cylinders n22, n24 and n28 have boxes, and the pillar's box reaches past the surface 0.33.0's box left out
  (its own z 12.73, the surface at 11.15). The four cylinders still without one (n25 and its three counterparts) are each
  inside a shell group whose own box holds them: their code makes them 0.70 tall, the shell's box is 0.85.

**What to look at:** nothing should move. Measured on the same software GPU, with the view answering: every node the
copy rows' records cull, stage and copies, still has its box at x 1, x 16 and x 32 (7/7, 52/52, 100/100). So Tests › scaling and Tests ›
scenedata's lens rows cull as before, and should time as before. If one of those rows ever lists a group without a box
because "a part found no surface", that is the net doing its job.

## 0.35.2 — 2026-10-07

*On main as 0.18.1 (lampmaker/RAYTRACER_WEBGPU#56). Renumbered when main came into this branch: this branch had gone
on from 0.18.0 to 0.35.1 first, its 0.19.0 dated three days before this entry, so the only number keeping this changelog
in version and date order is above this branch's.*

**Fixed**
- **Applying a group's own recipe changed the document.** If a group's first shape kept a join, a recipe that said
  "as the group is" removed that join when applied. A join on the first shape does nothing to the picture: the model
  keeps it, dormant, so a node dragged to the top still has its join when it is dragged down again. But the recipe
  has no way to write it, because the first line's op belongs to the other names on it. Applying used to write union
  over it anyway. OpticsBench's and OpticsBench2's lens holders are like this: their first box joins by intersect.
  This is the one failure in `builder/test/recipe.test.mjs`. It was there before 0.18.0.
  - A recipe that keeps the same first shape now leaves that shape's join and own blend as they are. Every shape after
    it still takes exactly what the recipe says. A recipe that moves another shape to the top still clears that
    shape's join, as before, and the shape that was first takes the join written for it.
  - The scene files are unchanged: a dormant join is valid (`model.js`, `OPS`).

**What to look at**
1. OpticsBench, the first **lensholder** group. Its recipe says *as the group is*. Press **Apply recipe**: the picture
   should not change. Then drag the first **box** below **box copy** in the tree. It should show **∩** and cut the
   holder as an intersection, as it does without the Apply first. Before this fix it showed ∪ after an Apply. Undo
   afterwards.

## 0.35.1 — 2026-10-07

**What you saw of 0.34.2, recorded** (`roadmap/ARCHITECTURE.md`, *The bake in the background*: the lights at the swap). A
document only. With the bake on, the light from the light sources stays on through the swap: no more flash.

**What to look at:** nothing new in the page.

## 0.35.0 — 2026-10-07

**Bake when the edits stop is on by default** (`core/uniforms.schema.js` sceneBake; you, 2026-10-07: "make bake default
on"). A feature.
- **What changes:** once nothing has been edited for two seconds, the builder's scene is compiled again in the
  background with every value a constant and swapped in, the picture kept; the first edit puts the editing build back.
  Until now that was a developer setting you had to switch on.
- **Saved projects keep what they saved:** every renderer setting is saved with a workspace, so a project saved with the
  bake off opens with it off. A new project, or a first visit, has it on. It is in Renderer › Performance (a developer's
  row) either way.
- **Not carried through a bake, as before:** with the step cache on, each bake's swap starts the picture over (the cache's
  box is set again for the new scene, and that restarts it). The Optics page's first trace after a bake compiles the
  optics kernels for the baked scene.

**What to look at:** open a new project (or one saved with the bake on), edit, wait two seconds: the status line should
say the scene was baked, and the picture should go on without a jump, the light from the light sources included (0.34.2).

## 0.34.2 — 2026-10-07

**The lights no longer go off for a frame or two after a bake** (`lib/pathtracer/optics/kernels.js` prog_opt_photons,
`optics/index.js` the picture's photon source). A fix.
- **What was wrong (read in code; whether it is all of what you saw is yours to say):** the kernel that sends the
  light-traced lights' photons into the picture was made again for every scene shown, because it took the scene's
  uniforms into its uniform struct. It reads none of them. Until it was made, a frame had no lights' photons. The bake
  swaps in a scene whose only uniforms are its culling boxes, so a new struct and a compile, and the picture is kept
  through the swap: those frames, without the lights' photons, were averaged into it.
- **Now** the kernel is made once, without the scene, and every scene finds it ready, the baked one and every edit build
  after it. `optics/test/drawn.test.mjs` swaps in a scene with other uniforms and checks it is ready at the first frame
  with nothing compiled; the code before this fails that check.

**What to look at:** with *Bake when the edits stop* on, edit a scene with light-traced lights (the RGBW mixer, an LED
scene), let it bake, and watch the light from the light sources through the swap: it should not dip. Also the first
frames after an ordinary edit, which went through the same gap.

## 0.34.1 — 2026-10-07

**What you saw of 0.34.0, recorded** (`roadmap/ARCHITECTURE.md`, *Made the builder's way*). A document only.
- The showcase, the demo and the Noise library with boxes on the dear nodes only: the same pictures, nothing missing.
- Renderer › Performance without "Skip far objects", and a saved project loading.

**What to look at:** nothing new in the page.

## 0.34.0 — 2026-10-07

**The builder puts a bounding box only on the objects worth one, and the setting "Skip far objects (bounding boxes)" is
gone** (`builder/codegen.js`, ONLY THE DEAR ONES; `core/uniforms.schema.js`; you, 2026-10-07: "yes, make dear-only the
default and remove the setting"). A feature.
- **What changes:** every scene the builder makes tests a box only on a top-level node dearer than its box: a group, a
  relief, an outline (a revolve or an extrusion), code with no answer along the ray. One plain shape (a sphere, a box, a
  cylinder, a lens, a light's face) gets no box test. Until now every top-level node had one, or none with the setting
  off. Your two boxcost runs: against every box, the showcase 13 and 15% faster, Surface materials 4 and 5%, the demo
  level, the Noise library 6% slower (still 72% faster than no boxes).
- **The setting is gone** from Renderer › Performance. A saved workspace that has it opens with a console line naming it
  ignored.
- **The bench keeps every box and none** for itself (Tests › boxcost, and the "bounding boxes off" rows). Every other
  codegen and baked row now times the builder's boxes, so a row compared with a run before 0.34.0 is a different build
  where the scene has plain shapes. Expected from boxcost (not measured on those rows): the Noise library's about 6%
  higher, the showcase's lower. In Tests › bench, Surface materials now has no box test at all, so its "bounding boxes
  off" row is the same text as the row before and says "= row 25".
- **Unchanged:** a scene as data still tests every record's box; what that costs on a plain shape was never measured.
  Every box is still measured in the page (the records, the grid and the step cache use them all).

**What to look at:** open the showcase, the demo and the Noise library and check each picture is as before, nothing cut
off or missing. A box too small now shows only on a group, a relief, an outline or code. Renderer › Performance should
list Bake, the three scene-as-data rows and the four step cache rows, and no "Skip far objects". Open a saved project
and check it loads (the console may name `cull` as ignored).

## 0.33.10 — 2026-10-07

**Your second boxcost run, recorded** (`roadmap/ARCHITECTURE.md`, after the first run's table: *Again, on 0.33.9*). A
document only.
- **It replicates the first:** every row within 4% of it, the drift row -0.3%. Two timings of one text in one run differ by
  about 4% (Surface materials' dear row is the boxes-off text again), so that is the smallest difference this test calls.
- **Dear only against every box measured, twice:** the showcase -14.8% (-13.4% before), Surface materials -4.4% (-4.6%),
  the demo level (+0.6%, -1.1%), the Noise library +5.8% (+5.6%), its occlusion higher both times. Against no boxes at all
  the Noise library is still -72% with dear only.

**What to look at:** nothing new in the page. Whether dear-only becomes the way the builder makes boxes is still yours to
say.

## 0.33.9 — 2026-10-07

**Your boxcost run with the dear-nodes row, recorded** (`roadmap/ARCHITECTURE.md`, under *The closest object per cell,
counted*: the measured table after the fourth row's description). A document only.
- **Boxes on the dear nodes only is the best box mode, or level with it, on all four scenes:** -72% against boxes off on
  the Noise library (all boxes: -74%), the boxes-off scene on Surface materials, -8% on the demo (all boxes: -7%), -5% on
  the showcase (all boxes: +9%).
- **A box on a plain shape costs twice:** its test, and a shorter step, because a skipped node is stood in for by its
  box's distance. With every box measured, fewer rays finished in the first march pass on Surface materials, the showcase
  and the demo than with no boxes; on the Noise library more, since its relief groups' own distance is the shorter one.
- Nothing in the page changes yet: the builder still makes every scene with all its boxes or none.

**What to look at:** nothing new in the page. Whether dear-only becomes the way the builder makes boxes is yours to say
(the reply that came with this version).

## 0.33.8 — 2026-10-07

**Tests › boxcost has a fourth row per scene: boxes on the dear nodes only** (`bench/boxcost.js`; `builder/codegen.js`,
the generation option `cull: 'dear'`, which only the bench sets). A test.
- **Why:** your boxcost run of 0.33.5 showed that on Surface materials, the demo and the showcase the bounding boxes'
  tests cost about what the culling saved. Those scenes are one plain shape a node, whose box test costs about as much as
  the shape itself.
- **What the row does:** the scene is made with a box test only where a top-level node is dearer than its box: a relief,
  an outline, code with no answer along the ray, any group. One plain shape (a sphere, a rounded box, a cylinder, a lens,
  a light's face, ...) is evaluated with no box test. Those boxes are measured as in the other rows.
- **On the four scenes**, counted from the generated text: the Noise library 6 box tests of 14, Surface materials none
  (that row is the boxes-off scene timed again, marked "= row"), the demo 6 of 8, the showcase 2 of 13.
- Nothing changes in the page: the builder still makes every scene with all its boxes or none.

**What to look at:** run **Tests › boxcost** (or `BENCH.boxcost.run()`) and paste the whole result. Per scene, compare
"boxes on the dear nodes only" against "boxes measured" and "boxes off". The picture should not change between a scene's
rows.

## 0.33.7 — 2026-10-07

**The LEDs light the picture again with exact hits on** (`lib/pathtracer/optics/index.js`, the picture's photons). A fix.
- **What was wrong:** with the scene as data and exact hits on (`sceneExact`), no light from RGBW_mixer's LEDs reached
  the floor or the detector in the picture: in the Optics preset the spot was simply gone, and in Standard the detector
  was darker. The analysis numbers (the optics trace) were never affected.
- **Why:** the kernel that makes the lights' photons for the picture was never given the three settings the march
  tolerance is made of, so it stepped each photon off its LED's face by nothing. Marching by distance let a photon
  leaving its face go on. Exact hits found the face just behind it, moved the photon back across it, and the face's
  black back took every one.
- **The fix:** the photon kernel is handed those three. A test (`optics/test/drawn.test.mjs`) now walks that kernel's
  text from its entry point and fails if it reads any setting it is not handed.
- **Measured on the container's software GPU** (RGBW_mixer as data, Optics preset, one camera): the picture's mean 3.6
  with exact hits before the fix, 22.9 after, and 22.3 without exact hits.

**What to look at:** RGBW_mixer with Scene as data and exact hits on, in the Optics preset and in Standard: the LEDs'
spot on the detector and their light on the floor, as with exact hits off.

## 0.33.6 — 2026-10-07

**Your filled-once and box-cost runs, recorded** (`roadmap/ARCHITECTURE.md`: *The cache filled once on the baked
build*, and the measured table under *The closest object per cell, counted*). A document only.
- **The step cache filled once on the baked build:** 20.5% faster on the optics bench, which makes baked with the cache
  that scene's fastest build. The showcase is 7.7% faster, at the edge of what a run can tell apart. The other scenes are
  level, except the Noise library, which this run cannot answer: its baked row read 23% faster than the same kernels an
  hour before.
- **What the bounding boxes' tests cost:** about a third of the GPU time on Surface materials, the demo and the showcase
  when every box is tested. The culling saves about as much as that, so on those three scenes the boxes come out between
  10% slower and 7.5% faster than no boxes at all. On the Noise library they save 74%.
- **What it points at, untested:** a box test only for nodes dearer than their box (reliefs, groups, code), not for one
  plain shape.

**What to look at:** nothing new in the page. The next step is yours to choose (the reply that came with this version).

## 0.33.5 — 2026-10-07

**Your builds run, recorded** (`roadmap/ARCHITECTURE.md`, beside the first builds run: the run of 0.33.1 · 4c78e94 on the
Pascal). A document only.
- **It ran on 0.33.1, so its cache rows are the old ones** (the cells ahead, filled as rays go), not the filled-once rows
  of 0.33.3. Whether the cache filled once beats the baked build is still open.
- **It agrees with the first builds run:** every scene's fastest build is the same row. That is baked on five scenes,
  baked with the cache on the Noise library, and data with the grid and exact hits on Surface materials. On the material
  test codegen and baked are level. 32 of 37 rows read within 4% of the first run.
- **One row moved beyond the noise:** the Menger cubes as data, 10.6% faster. Its grid's cells shrank from 124 m to
  16.5 m with the box fix (inferred cause). It is still 28 times codegen.

**What to look at:** reload until the page says 0.33.5. Then run only the baked rows against the baked, filled-once rows,
about three minutes (inferred from this run's rows): `BENCH.builds.run(2,3,7,8,12,13,17,18,22,23,27,28,35,36)` in the
console, and paste it back. Then Tests › boxcost.

## 0.33.4 — 2026-10-07

**Tests › boxcost: what the bounding boxes' tests cost** (you: "yes, add the box test cost row"). A test only.
- **Why:** the closest object per cell (0.33.3) would mostly save box tests, and whether those cost enough to matter only
  your card can say.
- **The rows:** the Noise library, Surface materials, the demo and the showcase, each three ways back to back.
  *Boxes off* is the scene made without boxes. *Boxes that never cull* is the same scene with its boxes, each set to hold
  everything: every box is tested at every step, and every object is still evaluated, as with no boxes. *Boxes measured*
  is the boxes as every bench row has them. The last row repeats the first as a drift check.

**What to look at:** run Tests › boxcost and paste it back. In each scene, *never cull* minus *off* in "gpu ms" (and march,
occlude) is what the box tests cost, with the same evaluations and steps. *Never cull* minus *measured* is what culling
saves. The picture should not change between a scene's three rows.

## 0.33.3 — 2026-10-07

**Tests › builds with the step cache filled once, and the closest object per cell counted** (you: "yes, add the builds
rows and do step 2").
- **Tests › builds:** its two cache rows are now the cache filled once, own cell (they were the cells ahead, filled as rays
  go): *baked, step cache filled once* and *as data, grid and exact hits, step cache filled once*. Your stepcache run had
  filled once faster than as rays go everywhere, and the own cell the better look on four of six scenes.
- **Step 2, the closest object per cell, counted on a software GPU** (steps and evaluations, not time; the full table is in
  `roadmap/ARCHITECTURE.md`, *The closest object per cell, counted*). Near surfaces the bounding boxes already leave one
  node to evaluate per step, or none: a scene call evaluates under one top-level node on six of seven bench scenes. So
  storing each cell's nearest object would save few evaluations (30% on the optics bench, 0 to 8% elsewhere). It would
  mostly save box tests (27 to 86% of them on six scenes), and what those cost is not known. **Not built**; the cheap test
  of what box tests cost is written down there.
- **Found on the way:** the box fix of 0.33.1 also made the optics bench's march take 15% fewer steps (21.9 a camera ray,
  25.7 before, software GPU): its boxes are tighter.

**What to look at:** run Tests › builds and paste it back. Read each scene's *baked, step cache filled once* row against
*baked*: that answers whether the cache pays on the build the bake mode shows.

## 0.33.2 — 2026-10-07

**Your stepcache run, recorded** (`roadmap/ARCHITECTURE.md`, *The step cache filled once, read-only*: the run of
0.33.1 · 4c78e94 on the Pascal). A document only.
- **Filled once is faster than filled as rays go in every scene,** with the same lookups: 11 to 22% less GPU time with
  the own cell on five scenes, 6 to 20% with the cells ahead.
- **Against the cache off:** the optics bench 27% faster, the optics bench as data 19%, OpticsBench2 and the showcase
  10%. The material test and the demo are level (within 7%, about how much two rows of the same kernels differed).
  Filled as rays go, the cache was no faster than off on four of these six scenes.
- **The own cell beats the cells ahead on four of six scenes.**
- **An edit frame's fill** costs 0.2 to 3.3 ms on the codegen scenes and 26 ms on the optics bench as data.

**What to look at:** nothing new in the page. The open question is whether filled once also beats the baked build, the
fastest build in your builds run.

## 0.33.1 — 2026-10-07

**Bounding boxes that left out part of a group, fixed** (found while building 0.33.0; you asked for it to be done here).
- **What was wrong:** the box measurement starts with a coarse search over the whole scene and widens it while something
  is missing. In the optics bench it widened three times, to 35 m cells. After that it kept only the widest search's
  findings, and the pillars' thin cylinders, found by the first search, were found by none after. So each lens pillar's
  box was measured without its top cylinders. With the scene as data, which culls groups inside groups, a ray near those
  cylinders could step past them: 0.61 by the box where the surface was 0.23 away.
- **The fix:** each part keeps what the finest search found, and is measured again from there. A part looked for afresh
  starts from the first search's cells, not the widened one's.
- **And a safety net:** a group with a part that can add to its shape but found no surface now gets no box at all, so it
  is never culled rather than culled wrongly. The console's `CULL_REPORT()` says which part. On the bench scenes, measured
  on a software GPU, no group is left unculled by it.
- **Counted on a software GPU,** objects with no box: the optics bench 24 -> 4 (the four left are inside the shell
  group, whose own box covers them), the Noise library 6 -> 1, the Menger cubes 3 -> 2 (the two hidden boxes). The
  Menger cubes' marble, given a box about 1 200 m wide until now, is about 160 m.

**What to look at:**
- The optics bench with *Scene as data* on: the tops of the three lens pillars, the cylinders the lens holders sit in.
  They should look whole and the same as with it off. If anything in them changes, that is where the boxes were wrong.
- The Menger cubes, as data with the grid: the marble's box was most of the grid's spread, so a speed difference there is
  possible. Measured only if you run Tests › builds again.

## 0.33.0 — 2026-10-07

**The step cache filled once, read-only** (your question: "writing the cache once and then using it in read-only mode
during the trace, does that help"). A new developer setting, *Step cache: fill*, in Renderer › Performance:
- **0, as rays go:** as before. A cell is filled the first time a ray asks for it.
- **1, once:** a pass of its own fills every cell before the frame, again whenever the scene changes (not when the camera
  moves). The march and the shadow rays then only read the cells: no atomic operations, no fill steps. Switching 0 to 1
  rebuilds the march.
- **2, every frame:** that pass before every frame. It is what a live edit pays, there to be timed.
- **No more orange around the bounding boxes** (your note: "I see orange glow around objects but also around their
  boundingboxes"). The fill now measures the distance to the objects, not to their boxes.
- **Counted on a software GPU** (steps, not time): with the cells filled once, a camera ray took fewer steps than with
  them filled as rays go on every bench scene. The optics bench went from 20.4 to 11.2, the material test from 20.0 to
  14.6, the demo from 33.5 to 32.9. Every ray still ended where it does with the cache off.
- **Tests › stepcache** has three new rows a scene: filled once (own cell, cells ahead) and filled every frame.

**Found on the way, and fixed in 0.33.1:** in the optics bench, the box measurement misses four thin cylinders in each
lens pillar. As data, that pillar's box leaves them out, so a ray can step past them.

**What to look at:**
- Performance: the step cache on, *fill* 1, *show its cells* ticked. The orange shell should hug the objects, with none
  around the boxes. The picture itself should not change when you switch the fill between 0, 1 and 2.
- Tests › stepcache, run and pasted back. Read each scene's "filled once" rows against its lazy rows with the same looks.
  The "every frame" row's `stepcache_fill` time is the price of one edit frame.

## 0.32.2 — 2026-10-07

**The step cache's cells shown: only the ones near surfaces** (your note: "the green is not useful; make the cells clear
instead of green. Now it's just a huge green blob with nothing else visible").
- **Green is gone.** A cell whose ball reaches past it, where a ray takes a step without asking the scene, is now clear,
  like an empty one.
- **Only the orange fog shows:** cells filled near a surface, whose ball is smaller than the cell. There a ray still
  evaluates the scene, so this is the band the cache cannot help with.

**What to look at:** Developer settings › Performance, the step cache on (1 or 2) and *show its cells* ticked. Let it
render a few seconds. You should see the objects, wrapped in a thin orange shell where the cache has been filled, with
nothing over the open space between them.

## 0.32.1 — 2026-10-07

**Your builds run, recorded** (`roadmap/ARCHITECTURE.md`, *Every option a build, not a test*: the run of 0.32.0 · 1eea9a8
on the Pascal). A document only.
- **Baked is the fastest build on five of the eight scenes,** 16 to 63% below codegen in GPU time, and level on the
  material test and the Noise library. The bake mode renders that build.
- **Two exceptions:** the Noise library is fastest baked with the step cache (11% below baked); Surface materials as data
  with the grid and exact hits (15% below baked).
- **The step cache costs more than it saves on most scenes:** slower on six of seven baked, faster only on the Noise
  library.
- **The data build is far off on the demo and the Menger cubes** (12.6 and 30.5 times codegen), a known gap made worse by
  exact hits.
- **The run's drift was 0.4%.**

**What to look at:** nothing new in the page.

## 0.32.0 — 2026-10-07

**Tests › builds: which build renders fastest, side by side** (your aim: "find the optimal solution(s) for highest
render speed and most flexible editing"; `bench/builds.js`).

For editing the answer is already the scene as data: it compiles nothing per edit. For rendering, the candidates were
each benched on their own (Tests › bake, › scenedata, › stepcache), never side by side and never combined. This runs
them together, per scene, on your card.
- **Each bench scene five ways, back to back,** with the same document, camera and measured boxes:
  - codegen (today's default);
  - baked (what the bake mode shows once the edits stop);
  - baked with the step cache;
  - as data with the grid and exact hits (the editing build);
  - that with the step cache.
- **Each row is its own build, compiled uncached,** so *compile ms* is what making it costs.
- **The Menger cubes have no cache rows:** their measured boxes include the marble, about 1200 m across, which would
  spread the cache over a kilometre. That is a known bug of the box measurement.

**What to look at:** run Tests › **builds** (about 40 rows, several minutes) and paste the report. For each scene, read
*gpu ms*, *march* and *occlude* down its rows: the lowest is the build to render that scene with. The picture should not
change between a scene's rows.

## 0.31.0 — 2026-10-07

**Bake mode: edit as now, render baked once the edits stop** (your ask: "yes, build the bake mode"; `builder/baker.js`;
`roadmap/ARCHITECTURE.md`, *The bake in the background*). In 0.28.1 your card measured baked kernels marching 16 to 68%
faster than codegen's, on seven of the eight bench scenes.
- **A switch in Renderer › Performance:** *Bake when the edits stop*, off by default.
- **On:** two seconds after the last edit, the scene shown is compiled again in the background, with every value written
  into the kernels as a constant. The editing build stays on screen while that compiles.
- **When every kernel is ready,** the baked scene is swapped in from the cache. The picture is kept, because it is the
  same picture: the samples so far and the light map stay.
- **The first edit after** (a value dragged, a node added, an undo) puts the editing build back at once, from the
  cache, and the bake starts again once you stop. The same scene baked again is found in the cache, so it does not
  compile twice.
- **Works with the scene as data or as code.** The culling boxes stay live in the baked scene, as the bench measured
  them. The status line says what each bake cost.
- **Not yet:** the optics module's kernels are not compiled ahead. It compiles its own for the baked scene the next time
  it runs.
- **Fixed, Tests › stepcache:** since 0.29.0 the cache off, own cell and cells ahead are three different builds, but the
  bench still compiled them once and called the other rows "= row 1". Each mode is now timed with its own compile.

**What to look at:**
- **Developer settings › Performance:** tick *Bake when the edits stop* and leave the scene alone for a few seconds.
  The status line says "baked: … kernels compiled in … s, swapped in … ms". The picture should go on converging, with
  no restart and no change.
- **Then drag a value:** it should move as before, with at most a short pause on the first step.
- **Tell me** whether the frame rate is visibly higher while baked, and whether the picture stutters while a bake
  compiles in the background (not measured; your card is the judge).

## 0.30.0 — 2026-10-07

**A Performance box in the Renderer panel** (your ask: "a special section in the render settings (now everything is
under ray marching) to test/optimize all the render & compile stuff ... with a tooltip (hover) section explaining. Make
sure that things that don't work together cannot be switched on both").

The box holds every way the scene can be built:
- the scene as data, its candidate grid, its exact hits;
- the bounding boxes;
- the step cache, its cells and the view of them.

*Ray marching* keeps only the march's own settings. The box shows with the Developer switch, as the rows did before.
- **A paragraph at the top** says that each switch is a different build: turning one compiles again, and an option
  switched off is not in the kernels at all (0.29.0).
- **Hover a row** for what it does, what it costs, and what it needs.
- **What does nothing without another setting is greyed and cannot be ticked** until that setting is on: the grid and
  exact hits without the scene as data, the step cache's cells and view without the cache. The tooltip names what to
  switch on. A value set while greyed is kept for when it applies again.

**What to look at:** Renderer › *Developer settings* on, then the **Performance** box under *Ray marching*.
- Hover each row and the box's title.
- Untick *Scene as data*: the grid and exact hits grey out.
- Set the step cache to 0: its cells and view grey out.

## 0.29.0 — 2026-10-07

**An option switched off costs nothing now** (your question: "if the bounding boxes are not used, does it still slow down
the code?"; `roadmap/ARCHITECTURE.md`, *Every option a build, not a test*).

Until now, two options stayed in the kernels when switched off, and a uniform skipped them at run time:
- **the step cache:** its lookups in every march and occlusion step;
- **the bounding boxes:** every box test, in codegen's scene and in the scene as data.

Each is now compiled in only when it is on, as you suggested ("they could be different compile options"). Off, the code
is not in the kernels at all, which the tests check by comparing kernel text.
- **Step cache on or off, or its cells shown:** the march and occlusion kernels, or the display pass, are built again.
  The compile bar shows it. Off, they are exactly what they were before the cache existed, and the cells use no memory.
- **Bounding boxes on or off** (the developer setting *Skip far objects*): the builder's scene is made again with or
  without them, like the *Scene as data* switches.
- **The benchmark:** the "bounding boxes off" rows are now scenes made without boxes, not the same scene with a switch
  off. A step cache row's kernels are built before its scene is timed or compiled. Nothing is compiled twice.

**What to look at:**
- **Developer settings, the step cache:** turn it on and off, and the view of its cells. Each change shows the compile
  bar, then the picture comes back the same.
- **Developer settings, *Skip far objects*:** turn it off in the builder. The scene compiles again and looks the same,
  only slower. Turn it back on.
- **Tests › bench and Tests › scaling:** the "bounding boxes off" rows now time a scene with no box code at all. Paste
  them if you run them, to set against the old rows.
- **Tests › stepcache:** the "off" rows are kernels without the cache now, not with it skipped. Paste it if you run it.

## 0.28.1 — 2026-10-07

**Your bake run, recorded** (`roadmap/ARCHITECTURE.md`, *A bake mode, tested*: the run of 0.28.0 · 273aa0d on the
Pascal). A document only.
- **Baked is faster on seven of the eight bench scenes:** the march 16 to 68% faster, occlusion 15 to 67%. The optics
  benches gain most: march and occlusion a third of codegen's, a sample 59% faster on the optics bench.
- **The Noise library is the exception:** 5% slower to march, 11% to occlude. Not yet explained.
- **Compiling baked is no slower anywhere:** OpticsBench2's scene kernels were ready in 2.5 s against 11.7 s, the
  optics bench's in 4.6 s against 8.5 s.
- **The GPU times held within 2%** from the first row to the drift check at the end. The wall clock rose 12%, from the
  page's CPU side.

**What to look at:** nothing new in the page.

## 0.28.0 — 2026-10-06

**Baked against codegen, a bench test** (your question: "what if the default mode is data, and there is a bake mode that
compiles everything ... Could that be better than current codegen?"; `roadmap/ARCHITECTURE.md`, *A bake mode, tested*).
- **Tests › bake:** each of the eight bench scenes twice, back to back. First as codegen makes it, every value (each node's
  transform, culling box and sizes, the materials) a uniform read at every step. Then baked, every value a constant
  written into the kernels, which the compiler can fold. Same document, camera and measured boxes; each row compiled
  uncached, so "compile ms" is what a bake costs.
- **The culling boxes stay uniforms in both:** the bench measures them after the compile, and a box not yet measured
  culls nothing. So the rows compare everything but the box values.
- **Checked on a software GPU:** on Dawn, the baked march, occlusion and surface kernels compile for all eight scenes.
  Every camera ray ends exactly as codegen's, with the same steps (one ray of 18 432 differs by one step).
  `check-shaders` builds and compiles the baked scenes too.
- **Engine:** a scene constant may now be a vector or a matrix (`builder/bake.js` uses that). Scalars are written as
  before; the golden shaders are unchanged.

**What to look at:** run Tests › **bake** and paste the report. For each scene, read the baked row's `march`, `occlude`
and `surface` against its codegen row, and its `compile ms`.
- **If baked is clearly faster,** a bake mode beats today's codegen: data for editing, baked for rendering.
- **If not,** today's codegen already is the bake.

The picture should not change between the two rows.

## 0.27.1 — 2026-10-05

**Main merged in: Save picture develops the light first, and the scene's row is the tree's root again** (main's 0.17.0 and
0.18.0, here 0.26.0 and 0.27.0 below).
- **Renumbered.** Main's two entries are 0.26.0 and 0.27.0 here. This branch had already used 0.17.0 and 0.18.0 for its
  own work, which its documents cite (the grid in the page, exact hits). Its entries 0.17.0 to 0.21.0 are also dated a
  day before main's two. So the only numbers that keep this changelog in version and date order are above this branch's.
  Where main's files cite them (FEATURES.md, UI_PLAN.md, three browser checks), they now say 0.26.0 and 0.27.0.
- **One conflict of substance: the display pass.** Main made what the display does to a pixel one function,
  `displayPixel`, shared by the live view and its new develop pass for saved pictures. This branch had put the step
  cache's cells view (0.25.0) into the live display. The view now comes after `displayPixel`, in the live display only,
  so a saved picture never carries it.
- **Two things only the merged tree had wrong, both caught by main's `develop.test.mjs`:**
  - Main's develop pass wrote a uniform `time`, which this branch removed in 0.22.3 because no shader read it.
    tinywebgpu refuses a name the pipeline doesn't declare, so every develop would have thrown. It no longer writes it.
  - The cells view's uniforms had come into the develop pass through the display's shared list. They're now the live
    display's own (`DisplayUniformTypes`), and its text is placed so that both passes still share `displayPixel` letter
    for letter.

**What to look at:** Save picture as main's 0.27.0 entry below lists it. Then, with Step cache at 2 and *show its cells*
on, save a picture: the fog must be in the view and not in the PNG.

## 0.27.0 — 2026-10-05

*On main as 0.18.0. Renumbered when main came into this branch (0.27.1): this branch had used 0.17.0 and 0.18.0
first, and its entries 0.17.0 to 0.21.0 are dated a day before main's two, so the only numbers keeping
this changelog in version and date order are above this branch's.*

**Added**
- **Develop a picture before saving it.** Save picture now renders first and saves second:
  - **Render** keeps the result as light: the linear values in cd/m², a copy on the GPU. The old Save PNG wrote the
    8-bit picture straight away, so the exposure and tone curve had to be right before a render that can take minutes.
  - **Develop** shows it on a preview with its own **EV100**, a **Meter** button (the EV from the picture's median
    luminance, as the view's Meter does), the **tone curve**, **contrast**, **saturation** and **brightness**. A
    luminance render can also be shown in false colour. A lux-on-surfaces render shows its false-colour scale instead.
  - The settings start as **the view's for that render**: the exposure the display used, the metered one when
    auto-exposure was on. Saved untouched, the PNG is the picture the old Save PNG wrote, including the optics paths
    when they are drawn. **As the view showed it** puts those settings back.
  - **Save PNG** writes at the full size, as often as wanted, from one render. A second render keeps the develop
    settings. **Discard the picture** gives back its memory (16 bytes a pixel: 33 MB at 1920 × 1080).
- The display and the develop pass share one function for each pixel's exposure, tone curve and grading
  (`rendertoscreen.js` `displayPixel`), so the two cannot drift apart. `RT.saveImage` is unchanged.
  `RT.renderPicture` and `RT.darkroom` are new, for scripts.
- Checked headless on the GTX 1080 Ti before review: Tint compiles the develop pass. A 480 × 270 render developed
  untouched equals the display's own output pixel for pixel with manual exposure and in false colour. With auto
  exposure, 4 of 518 400 values are 1/255 off (the EV turned into a multiplier in JavaScript, not on the GPU).

**What to look at**
1. **The live view looks exactly as before.** Its shader was split into a function, with no change meant: any change
   in brightness, colour or the false-colour views is a bug.
2. File › Save a picture: **Render** at 64 samples. The Develop section should appear under it with a preview of the
   picture, and the preview should look like the view.
3. **Save PNG** without touching anything. The file should match what the view showed, like a save from 0.26.0 (0.17.0 on main).
4. Move **EV100**, the **tone curve** and the grading. The preview should follow at once and the saved PNG should match
   the preview. Try **Meter** on a picture rendered too dark or too bright.
5. A **4K render**: the preview should be smooth rather than speckled (it averages up to 8 × 8 pixels each).
6. With the optics **paths** drawn: they should be on the saved PNG, in the right place and the right way up.
7. Render in **lux on surfaces**, then in **luminance**: the false-colour min, max and bands should change the preview.
   For luminance, switching to photographic should work too.

## 0.26.0 — 2026-10-05

*On main as 0.17.0. Renumbered when main came into this branch (0.27.1): this branch had used 0.17.0 and 0.18.0
first, and its entries 0.17.0 to 0.21.0 are dated a day before main's two, so the only numbers keeping
this changelog in version and date order are above this branch's.*

**Changed**
- **The scene is the tree's root row again**, as it was before 0.7.0. Its name heads the tree, with the Environment,
  the groups and objects, and Materials under it.
  - A click on it shows the scene's settings in Properties: its name, unit, radius, instant hide and show, and
    functions. For a library item being edited, its details.
  - Its **+** sits in the same column as a group's + and Materials' +, and opens the same menu.
  - Only its chevron folds it, as for every row (below).
  - It has no eye, lock, duplicate or delete. Scenes are renamed, duplicated, ordered and deleted in the menu.
- **A click on a row selects it, and only its chevron folds it.** A click on a group, a modifier, Materials or the
  scene used to fold or unfold it as well as select it, so a group picked to edit closed under the pointer. Now:
  - A click on the row selects it and Properties shows it. Nothing folds.
  - A click on the chevron folds or unfolds the row and changes no selection, so Properties keeps what it shows.
  - A double-click on a row still frames it in the view. A double-click on a chevron only folds and unfolds.
  - Folding the scene's row folds the whole tree. Picking something in the picture opens it again.
- **One row over the tree instead of two**: the project menu, a ▶ that appears only when the scene is not compiled,
  then Undo and Redo at the right.
  - **The menu's button names the project**, so the scene is named only once, on its row.
  - The + and ⚙ beside the old switcher are gone; the scene's row does what they did.
  - The Open button and the Save menu are gone from the toolbar. They are in the menu now.
- **The menu has two sections**:
  - **Scenes**: the project's scenes, each with rename, duplicate, up, down and delete; **+ New scene**;
    **Examples ▸**; **Import scenes from a file…** (Ctrl O); **Export this scene to a file**; **Export all scenes
    to a file**.
  - **Project**, with its name: **Projects…**; **New project**; **Import a project from a file…** (kept as a project
    of its own and opened, as the Projects list's Import does); **Export the project to a file** (scenes, renderer
    settings and cameras).
  - Each entry does what the matching File menu entry does. The File menu itself is unchanged, and Ctrl S and
    Ctrl O work as before.

**What to look at**
1. The Scene panel's top: one row, with the project's name ▾ on the left and Undo and Redo on the right. Does it fit
   at your panel's width?
2. The tree's first row is the scene's name. Its + should line up with the + on a group and on Materials. Click the
   row: Properties should show the scene's settings, and the tree should stay open. Click it again: still open.
   Click a group or a modifier: it should be selected and stay open. Click its chevron: it should fold, and
   Properties should still show what it showed. Is the chevron easy enough to hit?
3. Use the scene row's + to add a sphere. It should land at the scene's top level, after the last object.
4. Open the menu and check the Scenes section, then the Project section under a rule. Try **Export this scene to a
   file** (a download), and **Import scenes from a file…** with that file: the scene should come back as a copy,
   after the current one, and be worked on.
5. Edit a library item. The tree should show "back to …", with the item's row under it as the root, and the menu
   should say why it will not open.
## 0.25.0 — 2026-10-05

**The step cache's cells, shown** (your question: "is there a way to visualise the 3D grid?"). Advanced › Ray marching ›
**Step cache: show its cells**, a developer's switch.
- **What it draws:** every filled cell along each pixel's camera ray, as a light fog over the picture. **Green** where
  the cell's ball reaches past the cell, so a ray there can take a cached step. **Orange** where it doesn't: near a
  surface, a fill that bought nothing. Cells not yet filled are clear.
- **How:** the display pass walks each pixel's ray through the grid cell by cell; the scene is not involved. On a
  software GPU the walk was checked against brute force on a hand-made grid, from a perspective and an orthographic
  camera: every pixel agrees. Switching the view on or off does not empty the cells it shows.
- **Only in the photographic view, and only while Step cache is on.** While the cache is off its cells aren't kept up
  to date, so they aren't shown.

**What to look at:** on the optics bench, set Step cache to 2 and switch on *show its cells*. Fog should build up
within
a few frames where the rays go: green in the open space in front of and between the parts, orange hugging their
surfaces. **Orbit:** the fog should stay, and grow where the camera now looks. **Move a part:** it should vanish and
build up again. **If no fog appears at all, the cache isn't running in your page** (no box was given, or it's
switched off): tell me. Then compare the picture with the view off, at Step cache 0 and 2: it should not change.

## 0.24.1 — 2026-10-05

**Fix: Tests › stepcache failed at once with "Maximum call stack size exceeded"** (your report). The renderer's facade
(`lib/pathtracer/index.js`) copies its methods onto the engine object. Its `setStepCacheBox` replaced the engine's, then
called itself until the stack ran out, on the first box the bench or the page handed in. So the step cache never ran in
the page in 0.23.0 or 0.24.0. The facade now keeps the engine's own function, as it already did for `pick` and
`setScene`. The engine's re-cut on a new cell count also calls its own function now; before, it reached the facade's.
- **Why no test saw it:** every test drove the engine alone, and the facade was never built in one. `build.test.mjs` now
  builds it. For every engine method it replaces, it checks that the facade's version never calls itself and the engine
  never calls the replaced one. It also drives the step cache through it: a box, a trace, a new cell count.

**What to look at:** run Tests › **stepcache** again and paste the report. Then, as for 0.24.0, try Step cache 2 in the
page: orbit, then move a part. The picture must stay right throughout.

## 0.24.0 — 2026-10-05

**The step cache kept across camera moves, and its cell count a setting** (your two picks; `roadmap/ARCHITECTURE.md`,
*Kept across camera moves*).
- **Kept across camera moves.** The cells hold the scene's shape, which a camera doesn't move. Until now every reset of
  the picture emptied them, so an orbit paid every fill again. Now they're emptied only when anything but the camera
  changes: a scene value, a setting, another scene, the scene's data written.
- **Advanced › Ray marching › Step cache: cells (millions)**, a quarter to sixteen, four by default. Finer cells reach
  closer to surfaces but cost more fills; a change cuts the box again.
- **Tests › stepcache** now runs the cells-ahead mode at 1, 4 and 16 million cells for every scene: five rows a scene.
- **Checked on a software GPU:** a second camera over the full cache ends every ray as with the cache off, on every
  scene and way, with fewer steps where the cache already saved them.

**What to look at:** with Step cache at 2 on the optics bench, **orbit the camera**. The picture must stay right, with no
holes or ghosts, while moving and after. Then **move a part** and check the picture follows with no trace of where it
was: that's the cache being emptied on an edit. Then run Tests › **stepcache** and paste the report: compare each scene's
cells-ahead rows at 1, 4 and 16 million against each other and its "cache off" row.

## 0.23.0 — 2026-10-05

**A step cache, as a developer setting** (your idea; `roadmap/ARCHITECTURE.md`, *A lazy step cache, simulated*: *The
prototype*). Advanced › Ray marching › **Step cache**: 0 off (the default), 1 the cell the ray is in, 2 the cells ahead.
- **What it does:** a grid of cells over the scene's measured boxes, each filled on first visit with the distance at its
  centre. A ray inside a cell's empty ball moves to where it leaves the ball, with no SDF. It runs in the march and
  occlusion kernels, for codegen and data alike, through each kernel's one SDF call.
- **Emptied whenever the picture starts over**, which includes every camera move (the prototype's simple rule).
- **Checked on a software GPU** with the engine's own kernels: every ray ends the same with it on as off, and with 2 the
  steps fall (the optics bench 25.7 to 20.4 a camera ray) -- also as data. **Not with exact hits:** there one SDF call can
  take a ray to its hit, and the cache's shorter step comes first, so the steps rose (6.9 to 11.9 with the grid). The
  rays still end the same. Whether it is slower there is your card's to say: the bench's last scene is that one.
- **The engine's side checked without a GPU** (`build.test.mjs`): the box's cells, the new buffer bound, the grid in
  march's and occlusion's uniforms at every dispatch, emptied when the picture starts over and only then.
- tinywebgpu-level: nothing. The march and occlusion kernels have a new binding; the optics trace keeps it off.

**What to look at:** run Tests › **stepcache** and paste the report. Read each scene's `march` and `occlude` with the cache
(rows 2 and 3 of a scene) against its row with it off. If they fall, the cache pays on your card; if they rise, the
lookups cost more than the SDF calls they save. The last scene, the optics bench with exact hits, is where the cache may
lose. Also: switch Step cache to 2 in the page on the optics bench and look -- the picture should not change at all. Any
hole, ghost or missing shadow is a bug.

## 0.22.23 — 2026-10-05

**The step cache with the ray's direction, simulated** (your idea; `roadmap/ARCHITECTURE.md`, *A lazy step cache,
simulated*). A document only.
- **A filled cell certifies an empty ball,** so a ray can go to where it leaves that ball, or the ball of one of the two
  cells ahead of it. That saves 28 to 58% of the camera rays' full SDF calls and 22 to 56% of the shadow rays' on the eight
  bench scenes, and takes fewer steps than the plain march everywhere.
- **A correction:** 0.22.22 called the cache "not always sound" from a check stricter than safety needs. The direct check
  (a cached step's two ends on the two sides of a surface) found 0 to 6 in tens of thousands a scene, not yet traced.

**What to look at:** nothing changed in the page.

## 0.22.22 — 2026-10-05

**The step cache simulated on the six other bench scenes** (`roadmap/ARCHITECTURE.md`, *A lazy step cache, simulated*). A
document only.
- **They gain more than the Menger rows:** a fifth to just under a third fewer full SDF calls for camera rays, a fifth to
  nearly a half for shadow rays; the optics benches most (shadow rays -37% and -45%).
- **Not always sound as it stands:** on the Noise library with coarse cells, 3.5% of cached steps took a bound past the
  scene's own distance; no ray ended differently, but a cache would need the margin the grid gives compiled subtrees.
- What a lookup at every step costs is the card's to say: a prototype behind a developer switch would measure it.

**What to look at:** nothing changed in the page.

## 0.22.21 — 2026-10-05

**Your idea of a lazily filled step cache, simulated** (`roadmap/ARCHITECTURE.md`, *A lazy step cache, simulated*). A
document only.
- **Sound:** none of 2.1 million cached steps passed the true distance at its point.
- **Small:** with every cell filled, a tenth to a quarter fewer full SDF calls for camera rays, less for shadow rays, and
  almost nothing for one Menger cube, whose rays spend their steps at its surface. Most calls are near surfaces, where no
  distance cache can help. Not built.

**What to look at:** nothing changed in the page.

## 0.22.20 — 2026-10-05

**Your overhead run of 0.22.19 recorded** (`roadmap/ARCHITECTURE.md`, *Before step 5*). A document only.
- **The uniform copy halved the material test's cost a record** (93 to 46 ps): it marches 1.7 times codegen's, not 3.1.
- **It hardly moved the Menger rows** (8.8 to 8.6 and 5.3 to 5.0 times codegen's) or one cube (1.5 to 1.4). Their records
  cost about 100 ps each either way, so where those records are read from is not what they cost.

**What to look at:** nothing changed in the page.

## 0.22.19 — 2026-10-05

**The scene as data reads its records from a uniform buffer** (your choice: the test of what a record costs).
- **Why:** counted against your overhead run, a record walked costs as data about what a whole codegen step costs (93 to
  124 ps against 96 to 117), whatever the record. Inferred, not measured: the cost is the walk's reads from the scene's
  storage buffer, each waiting for the one before. A uniform buffer is read through the path GPUs keep for a value every
  thread reads alike, which is what the walk does.
- **What changed:** the header and records are copied into a uniform buffer of their own (64 KiB: 585 records), written
  with the scene's buffer, and the walk reads every record from it. A record past its room is read from the scene's
  buffer, so there is one text whatever the size. Parameters, lights and the grid stay where they were. With the grid or
  exact hits nothing changes, since neighbouring rays there walk different records. tinywebgpu learned a `uniform `
  marker for this, and the shader check now counts uniform buffers apart from storage ones.
- The arithmetic is unchanged; the software GPU tests compare the walk with codegen through it, including scenes with
  more records than the copy holds.

**What to look at:** run Tests › **overhead** again and paste the report. If the data rows' march falls toward codegen's,
the reads were the cost; if it does not move, they were not. The picture should not change, and codegen (the page's
default) is not touched.

## 0.22.18 — 2026-10-05

**Why small scenes are slower as data, counted** (your choice: option 1; `roadmap/ARCHITECTURE.md`, *Before step 5*). A
document only.
- **Counted on a software GPU:** the records the walk visits a step on each overhead row's camera rays: 11.0 for the Menger
  cubes, 5.2 without their warps, 1.0 for one cube, 4.1 for the material test. Codegen and data took the same steps.
- **Against your run's first march pass** (the same camera rays): as data, 93 to 124 ps of GPU a record walked on every
  row, whatever the record; as codegen, 96 to 117 ps a step. So data ÷ codegen is about the records walked a step: 9.9,
  6.7, 1.3 and 3.7 measured against 11.0, 5.2, 1.0 and 4.1 counted.
- **Inferred, not tested:** a record costs the chain of reads from the scene's buffer, each waiting for the last, rather
  than arithmetic. The test would be the records in a uniform buffer.

**What to look at:** nothing changed in the page.

## 0.22.17 — 2026-10-05

**Your two overhead runs of 0.22.16 recorded** (`roadmap/ARCHITECTURE.md`, *Before step 5*). A document only.
- **The frames were not the walk's cost:** the subtraction's frame out of its array changed nothing (5.1 to 5.3 times
  codegen's march), the warps' gave about a tenth (9.7 to 8.8). The rows whose shader did not change moved by as much as
  0.2, which is the run's noise.
- **The GPU was lost once,** in the first run, during the Menger cubes' one sample with the wavefront log; the second run
  of the same build was not. Not established as 0.22.16's.

**What to look at:** nothing changed in the page.

## 0.22.16 — 2026-10-05

**The data walk keeps its innermost open frame out of an indexed array** (your choice: option 1, the test of the frames'
cost).
- **Why:** after 0.22.14 the only rows still far behind codegen were the two whose data shader keeps frames, a
  subtraction's (`stack`) and the warps' (`astack`), each read and written by an index known only while the walk runs:
  at every shape's join, every answer folded in, every next copy. Inferred, not measured: a GPU compiler keeps such an
  array in memory rather than registers.
- **What changed:** the innermost open frame now lives in a variable of its own (`top`, `atop`); the arrays hold only the
  frames it is inside, and are touched only when a group opens or ends. Same arithmetic, same order. The arrays keep
  their size, so no edit compiles where it did not before. A test now fails if the walk indexes them anywhere else; the
  software GPU tests run the walk against codegen, nested groups and arrays in arrays included, unchanged.

**What to look at:** run Tests › **overhead** again and paste the report. If the Menger cubes' ratios (about 5 without
their warps, about 10 with them) fall toward the 1.3 to 3 of the other rows, the frames were the cost; if they do not move,
they were not. The picture should not change. Codegen, the page's default, is not touched.

## 0.22.15 — 2026-10-05

**Your overhead run of 0.22.14 recorded** (`roadmap/ARCHITECTURE.md`, *Before step 5*). A document only.
- **The read-only binding was most of the walk's bare cost:** one Menger cube as data went from 3.0 times codegen's march
  to 1.3, and the material test from 4.2 to 3.1.
- **It did nothing where the walk keeps frames** (a subtraction's, a warp's): the Menger cubes stay at about 5 and 10
  times. Those are the only rows whose data shader holds an array indexed at run time.

**What to look at:** nothing changed in the page.

## 0.22.14 — 2026-10-05

**The scene as data's buffer bound read-only** (your choice: the test of the walk's own cost).
- **Why:** one Menger cube as data marched 3.0 times its codegen row (0.22.12), and the two shaders do the same arithmetic:
  the difference is where the values come from. Codegen reads uniforms; the data walk reads the scene's buffer, which
  every kernel bound read_write (tinywebgpu's default) though none writes it.
- **What changed:** tinywebgpu understands a `read ` marker on a buffer's type (`'read array<vec4<f32>>'`) and binds it
  read-only in every pipeline that declares it; the scene's buffer has it. Nothing else moves; the shader checks compile
  every kernel with it, and the software GPU tests run the engine's march and the boxes with it, unchanged.

**What to look at:** run Tests › **overhead** again and paste the report. If one Menger cube's data / codegen ratio falls
from 3.0 toward 1, the binding was the cost. The picture should not change. A scene rendered as codegen, the page's
default (the scene as data is a developer setting), is not touched at all.

## 0.22.13 — 2026-10-05

**Your overhead run of 0.22.12 recorded** (`roadmap/ARCHITECTURE.md`, *Before step 5*). A document only.
- **The warps are about half the Menger cubes' gap:** made plain groups, data / codegen march falls from 9.2 to 4.9.
- **The walk itself costs about 3 times around a single object:** one Menger cube, nothing else, is 3.0. So most of what
  is left is the data walk's own machinery, not the number of records.

**What to look at:** nothing changed in the page.

## 0.22.12 — 2026-10-05

**A test of why small scenes are 3 to 9 times slower as data** (Tests › **overhead**, `bench/overhead.js`; what was
found so far is in `roadmap/ARCHITECTURE.md`, *Before step 5*).
- **Found, counted on a software GPU:** the Menger cubes and the demo take exactly the same steps a ray as data as as
  codegen, and the data walk visits only 8 to 11 records a step. So the gap is what one step costs on your card.
- **The new test**, codegen and as data each, about three minutes: the Menger cubes as they are; the same with the bend and
  the twist made plain groups (no warps); one Menger cube alone; the material test. How each ratio reads is in the
  architecture document.
- **Found on the way:** the Menger cubes' "knikker" group gets a bounding box about 1 200 m wide, the same failure as the
  lens's in 0.22.10, which its fix does not reach. It costs codegen and data alike, and is not the gap. Not fixed yet.

**What to look at:** run Tests › **overhead** on the Pascal and paste the whole report. Rows 5 and 6 show one Menger cube
nearer than the scene's camera; the rest of the page is unchanged.

## 0.22.11 — 2026-10-05

**Your scaling run of 0.22.10 recorded** (`roadmap/ARCHITECTURE.md`, step 4). A document only.
- **The 32-copy cliff is gone:** the lens assembly x 32 as data marches in 168.4 ms (1248.6 before the fix; I had
  estimated about 170).
- **As data, each object costs about 3.5 ms of march and 1.3 ms of occlusion**, steadily from 1 to 32 copies.
- **With the grid the cost is flat** from 4 to 32 copies (about 132 ms of march), but it costs more than the plain walk with
  few objects (100.5 against 59.8 at 1 copy). They cross at about 20 copies.

**What to look at:** nothing changed in the page.

## 0.22.10 — 2026-10-05

**Why 32 copies cost 20 times as much as 16: a bounding box measured wrong. Fixed.** (`roadmap/ARCHITECTURE.md`, step 4.)
- **What happened:** the bounding boxes are measured on a coarse grid of points over the whole scene, then on fine grids
  over what that found. With 32 copies the scene is big, so the coarse grid is coarse. It missed the lens inside its
  holder, grew three times to 49 cm points, and then two far-off points counted as the lens. No fine grid found the lens
  again, so the lens kept those two points as its box, padded by 49 cm. The lens assembly's box grew by 49 cm on every
  side, every copy got that box, and every ray walked every copy at every step.
- **The fix** (`builder/boxes.js`): something only the coarse grid found is measured once more on a fine grid laid
  over where the document says it is. The lens is then found at its own size.
- **Checked on a software GPU, counts not times:** at 32 copies a camera ray now takes 22.7 steps (was 37.2; 23.8 at 16)
  and walks 38.1 records a step (was 61.8; 21.3 at 16). That is one record more for each copy, the walk's own cost. The
  eight bench scenes measure exactly the same boxes as before, so no scene you have changes.
- **New test:** `bench/test/scaling.gpu.mjs` (optional, software GPU) counts this, and fails on the old code.
  `builder/test/boxes.test.mjs` replays the case with its stand-in GPU.

**What to look at:** run Tests › **scaling** again. The lens assembly x 32 as data should drop from about 1250 ms of march
to somewhere near 170 (my estimate, from 16's 113 and 3.5 ms a copy), and its grid rows mean something now (0.22.9).
Your scenes should look and run the same.

## 0.22.9 — 2026-10-05

**Your scaling run of 0.22.8 recorded, and the grid rows' boxes fixed** (`roadmap/ARCHITECTURE.md`, step 4).
- **As data, 1 to 16 copies cost little** (about 3.5 ms of march a copy). **At 32 every ray costs about 20 times more**,
  the camera's rays too, which never come near the hidden copies. Not known why: the records and the shader are built the
  same at 16 and 32 (read in code and checked in node). So a BVH is not shown to be the next step.
- **Fixed, a defect of the benchmark:** the copies 2 to 32 were given copy 1's box, but their parts got none. The records'
  walk never needed them; the candidate grid walks a part without a box everywhere outside its volume, so its rows timed
  that (62 such parts at 32). Every part now gets its counterpart's box, in the scaling bench and in the scenedata bench's
  x 32 rows, and `scaling.test.mjs` checks every node has one.

**What to look at:** nothing changed in the page. The grid rows of Tests › scaling (and the scenedata bench's x 32 grid and
exact rows) mean something now if you run them again.

## 0.22.8 — 2026-10-05

**The scaling benchmark's copy rows run as data** (your choice of the three: the test before a BVH). Tests › scaling
keeps its picture: one lens assembly framed, 1, 4, 16 and 32 of them in the scene, the copies behind the camera.
- **Rows 4-7 are the copies as data, rows 8-11 the same with the candidate grid.** They were codegen, whose x 16 and x 32
  were predicted at minutes to compile and never ran. As data every count is one text, so x 1 compiles and the others
  say "= row 4" (or 8).
- **Gone: x 32 with its bounding boxes off.** Unculled as data, every step would evaluate all 32 copies whole, and a
  dispatch that long risks losing the GPU, which ends the run. As codegen it never ran either.
- Row 12 is row 4 again, the drift check. Rows 1-3 (the optics benches as they are) are unchanged.

**What to look at:** run Tests › **scaling** on the Pascal (a few minutes) and paste the whole report, JSON included.
Whether `march`, `occlude` and `tail ms` grow from x 1 to x 32 decides whether a BVH is the next step
(`roadmap/ARCHITECTURE.md`, step 4, says how each answer reads).

## 0.22.7 — 2026-10-05

**Your scenedata run of 0.22.6 recorded** (`roadmap/ARCHITECTURE.md`, steps 3 and 4). A document only.
- **Step 4's check is met:** the lens assembly x 32 as data compiles in 1.8 s (52 s in 0.21.6), the optics bench's own
  text. Its grid and exact rows ran for the first time.
- **On the optics bench, the scene as data is now under codegen's march** (114.7 ms, 111.9 with the grid, against
  138.0), which is step 3's written check; exact hits are not (175.8). OpticsBench2 is 12% over, and its exact row got
  slower (58.2 -> 82.8 ms), for a reason not known.
- **The demo and the Menger cubes are about 9 times slower as data than as codegen,** in every data row, as before.
- **Most of x 32's time is a tail of a few rays** that still costs about 50 ms an iteration; why is a hypothesis with a
  test written beside it.

**What to look at:** nothing changed in the page.

## 0.22.6 — 2026-10-05

**Developer extras removed** (your choice). Nothing in the page linked to or called any of them.
- **The convergence test page** (`convergence.html`). TESTING.md keeps what it was for and the command that restores it
  from the repository's history.
- **`RT.profileCompile()`,** a console diagnosis of each kernel's compile time. The benchmark's uncached compile
  (`compileUncached`) gives per-kernel times too.
- **Embedding methods nothing called:**
  - `RT.sample(n)`, which did what `RT.step(n)` does; the README's "central verb" is now `step(n)`;
  - `recompile()`, `sceneState()`, `lastCompile()` and `resize()`;
  - the camera's `appendUniforms` and `syncFromConfig`, and two keys for depth-of-field controls no page has.
- **Kept, as you said:** the `normallimit` and `moveAverages` settings.

**What to look at:** nothing should change in the page.

## 0.22.5 — 2026-10-05

**The ray's-list test option removed.** Step 3's question was whether the per-ray list helps without exact hits. Your run
of 0.21.6 answered it: it ties codegen on the optics bench and is three times slower on the demo. So the option that
built it (`rayList`) and the scenedata bench's three "as data with the ray's list" rows are gone.
- The list with exact hits stays, behind the developer setting as before.
- The test that runs the list cut to 2 entries stays too: it is the only thing that exercises the list's overflow path.

**What to look at:** Tests › scenedata has four rows a scene again (codegen, as data, with the grid, with exact hits).
Nothing else changes.

## 0.22.4 — 2026-10-05

**The material's unread `model` field removed.** Every material carried it, and nothing read it: there has been one
microfacet model since `core/microfacet.js`, and old files already drop it when they load.
- Each hit waiting to be shaded is 16 bytes smaller: 240 instead of 256. A real WGSL compiler (Dawn on the software GPU)
  lays it out that way. So the 1 GiB ray budget holds about 2.31 M rays in flight instead of 2.24 M. That is counted,
  not timed.
- **The sizes are now checked.** The bytes a ray and a hit take were written by hand in three places, under a comment
  saying they "MUST match the WGSL structs", which nothing checked. They are in one place now (`tracebasics.js`), and a
  new optional test, `core/test/structs.gpu.mjs`, asks the compiler for its strides and holds the two to each other
  exactly.
- A material of yours, in a project in the browser, that sets `m.model` would no longer compile. None of the bundled
  scenes or library items does.

**What to look at:** everything should render exactly as before.

## 0.22.3 — 2026-10-05

**Dead code removed** (your choice from the list of unused paths). None of it ran, so nothing you see should change.
- **The old page shell:** `lib/pathtracer/viewport.js` and `lib/ui-shell.js`, replaced by `lib/shell` on 2026-09-27.
- **The live loop's GPU-timestamp timer** in `lib/render-cost.js`. A wavefront sample spans many passes, so it was never
  armed. The Render stats' "per sample" now says what it always was: wall clock. The benchmark's per-kernel GPU timer
  (`kerneltime.js`) is separate and stays.
- **`autobudget` and `flushTolerance`,** which did nothing since 0.10.0. Also gone: the 20 test rows that set them, and
  the `budget-image` and `budget-cost` rows, which the code marked as answering nothing.
- **Five uniforms no shader read:** `time`, `frame`, `flipbuffer`, `resetframecount`, `invViewProjection`. A code node of
  yours that read `UB.time` would no longer compile; none of the bundled scenes or library items does.
- **Shader helpers nothing called:**
  - four in the PBR material model (`materials_pbr.js`);
  - an unused central-difference normal;
  - the commented-out sheen and thin fields of the material struct, and some other commented-out code.
- **Kept on purpose:** helpers in the prelude your own code can call, even where nothing in the repository calls them,
  such as the spare samplers and seeds in `tracebasics.js` and the material makers.

**What to look at:**
- Everything should render as before.
- Render stats › Per sample should read "wall clock".
- Tests should show no `budget-image` or `budget-cost` rows.

## 0.22.2 — 2026-10-05

**TRACE2 removed.** The experimental tracing flow ("TRACE2 (cache first bounce; experimental)" in Renderer ›
Diagnostics) is gone, its switch with it. You no longer used it.
- It had no shader of its own, so compiles and render speed do not change.
- What goes: about 150 lines of the engine, the third ray buffer it allocated when switched on, and a second way of
  handing the kernels their uniforms that every change there had to keep right. It ran with next-event estimation and
  light tracing off, so its pictures were never the normal ones anyway.

**What to look at:** Renderer › Diagnostics (with the Developer switch on) now has only the uniform environment. Rendering
is otherwise exactly as before.

## 0.22.1 — 2026-10-05

**The Render stats panel is a table again, and one of them.** It had become a stream of run-together text, for two
reasons:
- **A growing stream:** the readout looked itself up in the page by its id at every repaint. When the panel was outside
  the page (a tab not shown, or popped out), the lookup failed, and a new readout was added four times a second. Now it
  keeps the one it made.
- **No line breaks:** its lines were text in a box that does not keep line breaks. Now each reading is a row: what it is,
  the number (right-aligned, in a column of its own), its unit, and a note in a fainter colour.

The rows: warnings first in amber (Draft, Sketch or Optics, lamps only, rays flushed, photons short), then **Speed**
(samples per second, per sample, CPU, queue, loop), **Picture** (samples averaged, photons, exposure) and **Under the
cursor** (luminance or illuminance, its error, what it is worth in samples). A section with nothing to show is left out.
The numbers are the same as before; only their layout changed.

**What to look at:** Render › Render stats. Leave it open while you render, switch its tab away and back, and pop it out:
it should always be one short table of the latest numbers, not a growing list.

## 0.22.0 — 2026-10-05

**Step 4: copies compile once** (`roadmap/ARCHITECTURE.md`, step 4). As data, the lens assembly x 32 is now the same
shader as x 1, byte for byte, with the same uniforms. It was 410 KB of shader text against 38 KB, and your card took 52 s
to compile it.
- **Why it was not:** in a scene whose materials read the local point (the optics bench's brushed aluminium and dirty glass
  do), round, shell, twist, bend, repeat and mirror groups were compiled as code. Each lens assembly's shell was code, once
  per copy.
- **What changed:** codegen now gives the local point the way the scene as data does, in the two cases where they
  differed: a child with no transform of its own under a twist, bend, repeat or mirror, and the shapes inside a round or
  shell. So those groups are data in such scenes too.
- **Pictures:** in the optics benches and the demo nothing can change (their shells sit in a CSG group already, and their
  twists' children all have transforms). Six scenes' shaders gained a few lines that do nothing there.

**What to look at:**
- **Tests > scenedata, the three "lens assembly x 32" rows.** Its `compile ms` as data should fall from 52 s to about the
  optics bench's data rows' (4.9 s; 23 s with exact hits). That is an expectation, not a measurement. Its grid and exact
  rows were skipped for their predicted compiles and should now run.
- **The optics benches' data rows' march may move.** Their lens assemblies are now walked as records, not called as
  one compiled function. Counted on a software GPU (records walked a ray, steps unchanged): the optics bench 347 -> 361
  as data and 42 -> 118 with the grid; OpticsBench2 166 -> 180 and 78 -> 240. What that costs on your card is yours to
  measure.
- Your scenes in the normal view should look exactly as before.

## 0.21.7 — 2026-10-05

**A document: the ray's-list test on the Pascal** (your scenedata run of 0.21.6, `roadmap/ARCHITECTURE.md` step 3).
- **The optics bench: a tie.** With the list its march takes 144.9 ms, against codegen's 145.2 (139.1 in the drift row)
  and 135.5 as data without the list.
- **The demo: three times slower with the list**, 700.5 ms against 229.7 as data. Exact hits there cost the same as the
  list alone (670.7).
- So the list is no general gain, and the next form of step 3 is yours to decide before any more code.
- **A correction.** A march pass stops a ray after 32 steps, so the rays in a given pass differ from row to row. The
  per-pass comparisons in 0.21.0's and 0.21.5's notes are withdrawn. The whole march is the comparison.

**What to look at:** nothing in the application changed.

## 0.21.6 — 2026-10-05

**A test: is the ray's list a gain without exact hits?** Tests > scenedata has a new fifth row for the optics bench,
OpticsBench2 and the demo: "as data with the ray's list". It uses the list of objects each ray passes, with no grid and no
exact hits. Compare it with the same scene's "as data" row and its codegen row. The list-size rows of 0.21.2 are gone: they
showed that the list's size is not the cost.
- Counted on a software GPU (records walked a ray, and steps; not times), on the optics bench: 92 (9.6 steps) against 347
  (24.2) for the plain walk, and 60 (5.5) with exact hits. The test checks that its hits are the plain march's on the three
  scenes.
- The box test the list uses came with exact hits' code; it is now emitted on its own when the list runs without them.

**What to look at:** Tests > scenedata, "the optics bench, as data with the ray's list", its march against "the optics
bench, codegen" (138.1 ms in your last run).
- **At or under it:** the list is worth keeping, and exact hits should ask each object once a ray, not at every step.
- **Over it:** this way of doing step 3 stops here, and we decide the next one together.

The other rows should be about as before.

## 0.21.5 — 2026-10-05

**A document: the list-size test on the Pascal** (your scenedata run of 0.21.4, `roadmap/ARCHITECTURE.md` step 3).
- **Step 3's check is still not met.** The optics bench with exact hits marches in 181.8 ms against codegen's 138.1
  (127.7 in the drift row). As data, without the grid or exact hits, it takes 134.8.
- **The list's size is not the cost.** Cut to 2, the optics bench got slower (236.8 ms) and the demo 11% faster.
- **Fewer steps, dearer steps.** Counted on a software GPU, exact hits take far fewer steps a ray: on the optics bench
  6.9 against 29.8 for the camera's rays, 10.4 against 24.9 for rays bounced off a surface. Yet on your card the camera's
  pass costs the same and the bounced rays' pass about twice as much. So each exact step costs several times a plain one.
  That is an estimate from counts and times together, not a measurement.
- The document says what would test the likely cause: the ray's list without exact hits.

**What to look at:** nothing in the application changed.

## 0.21.4 — 2026-10-05

**A document: the list-size test as far as it ran**, from your scenedata run of 0.21.2 on an NVIDIA Ampere card
(`roadmap/ARCHITECTURE.md`, step 3).
- **The optics bench's pair did not run.** That card's compiles took about twice the Pascal's, and its exact rows were
  predicted over the bench's 60 s limit.
- **The demo's pair ran:** march 406.9 ms with the list of 8, 352.9 with 2. That is 13% lower, less than the run's own
  drift (17% between its first row and the same row at the end). Both are about three times the demo's grid row
  (128.7). On the demo, holding the list is not what makes exact hits slow.

**What to look at:** nothing in the application changed. Step 3's question, on the optics bench, still needs a run on
the Pascal, where those rows compiled in 27 and 34 s.

## 0.21.3 — 2026-10-05

**Main merged in: its 0.11.0 to 0.16.0.** Their entries are below, between 0.16.1 and 0.10.4, under main's own
numbers:
- **Optics:** a Live analysis, the ray count typed as a number times a multiplier, one readback a round, and Live's
  rounds adding up only with Σ.
- **Optics:** the far field's axis typed as a vector, or flipped.
- **Builder:** an aspheric lens, which starts as a condenser exact on axis.
- **The Renderer panel** in boxes, with presets as buttons, the Developer switch on one line, and a switch for the
  lights' rays.

Nothing in this branch's path tracer changes with it. The lights' rays switch is read on the host, where the photons
are planned (`core/raytrace_main.js`), not in a shader, so it does not meet step 2's split of shade. The aspheric lens
has no answer along the ray, so with exact hits it is marched as code, as every such shape is.
- Six files conflicted. In each, both sides' changes are kept: the builder's properties panel (a bound row's label, and
  main's typed coefficients), its check (both new blocks), the optics trace's buffers (main's settings for a run, and
  this branch's rebinding of the scene's buffers), CLAUDE.md's test list, this changelog and `version.js`.
- **One change the merge needed beyond the conflicts.** Main's Renderer panel shows a setting only in one of its boxes,
  and this branch's three developer switches (scene as data, its grid, its exact hits) were in none, so they had
  vanished from the panel. `quality.test.mjs` caught it. They are in **Ray marching** now, after **Skip far objects**,
  and show with the Developer switch on, as before.
- **Three of this branch's entries are renumbered.** It had numbered them 0.11.0, 0.12.0 and 0.13.0 (the scene as data,
  blocks, arrays), and main had used those numbers first. They are now 0.10.2, 0.10.3 and 0.10.4, the only numbers
  that keep this list in order of version and date. Each says so, and the documents that cite them now name the new
  numbers. A file saved under one of the old numbers still names its build by its revision.

**What to look at:**
- Main's own entries below 0.16.1 list what to check for each of its features. In this build, start with the Renderer
  panel and an Optics Live run.
- With the Developer switch on, **Ray marching** should end with the three scene-as-data switches. The bench's scenedata
  rows set them themselves, so the bench does not depend on where they are shown.
- In node, headless Chromium and lavapipe, every test in CLAUDE.md's list passes on the merged tree but one,
  `builder/test/recipe.test.mjs`. It fails the same way on main and at every commit of this branch: the two optics
  benches' group recipes do not read back as a no-op. Whether the merged page renders is yours to say.

## 0.21.2 — 2026-10-05

**A test, and a fix it found: does holding the ray's list cost the march more than the records it saves?** Tests >
scenedata runs the optics bench and the demo a fifth time, right after their exact row, with the list holding 2 solids
instead of 8. Nothing else in those rows changes: the same records, camera, settings and boxes, and the same text but
the list's size (`bench/test/scenedata.test.mjs` checks this).
- **The fix.** When more boxes held a point than the list had room for, 0.21.0 kept the nearest ones and walked only
  those, leaving out a solid the ray was already inside. At 8 the GPU test's rays never met that case; at 2 it put 122 of
  the optics bench's 7 232 rays on another surface. Where the list cannot hold every box at a point, the whole walk now
  answers that step, as it did before the list. On the optics bench the test's rays count the same at 8 before the fix
  and after it.
- Counted on a software GPU in node (per ray, not times), lists made at 8 -> 2: the optics bench 1.44 -> 1.86, with
  records 60 -> 64 and 5.5 steps both ways. So the cut row mostly changes the list's size, not the work around it.
- `builder/test/exact.gpu.mjs` marches every scene at 2 against 8 for the same hits, and counts the lists made.

**What to look at:**
- **Tests > scenedata**, "the optics bench, as data with the grid and exact hits, the list cut to 2" against the row
  above it (0.21.0: 198.4 ms march). If the cut row's march is well under it, holding the list is what costs. If they are
  about the same, the list's size is not the cost. The demo's pair the same way (0.21.0: 648.2 ms).
- The other exact rows should be about as they were in 0.21.0, unless they met the fixed case.

## 0.21.1 — 2026-10-05

**A document: step 3's first increment recorded in `roadmap/ARCHITECTURE.md`** from your scenedata run of 0.21.0. Its
check is not met: the optics bench's march as data with exact hits took 198.4 ms against codegen's 161.4 (138.1 in the
drift row), and OpticsBench2's took 68.3 against 54.0.
- On the optics bench's camera rays the list matches codegen (22.2 ms against 23.3). The loss is on the rays leaving
  their first surface: 215 ns a ray against codegen's 101.
- Faster than 0.20.8's exact rows where shapes answer in closed form: the Noise library 396.8 -> 147.9 ms, the showcase
  27.3 -> 22.7, Surface materials 13.1 -> 11.9. The demo is slower: 430.0 -> 648.2.
- Exact rows compile longer: 27.1 s on the optics bench and 33.7 s on OpticsBench2, against 4.7 and 6.1 s as data.
- The BVH waits until the cost of the list's steps is understood. The document says what would test it.

**What to look at:** nothing in the application changed.

## 0.21.0 — 2026-10-04

**Step 3 of `roadmap/ARCHITECTURE.md`, its first increment: a march finds the ray's objects.** In the scene as data with
exact hits, a march (camera rays, photons, shadow rays) lists the objects whose boxes its ray crosses, once per pass.
At each step it evaluates only the objects whose box the ray is in, and it crosses the empty space to the next box in
one step. Exact answers decide the steps inside a box, as before. The grid now answers only the other questions: a
normal, a material's point, the medium.
- Every set of records the builder makes carries a table of its objects and their boxes in the world, so the list is
  never built from stale boxes.
- Counted in node on a software GPU (records walked per ray, steps per ray; not times): the optics bench 54 -> 60
  (6.1 -> 5.5 steps), OpticsBench2 81 -> 11, the showcase 8 -> 2, the material test 13 -> 5, the demo 128 -> 37
  (30.7 steps either way: its shapes are code), against the grid with exact hits as counted for 0.18.0. Every exact hit is one the plain
  march makes too.
- **Not changed:** exact hits are still not right in the picture. The GPU test above passed before this change as well,
  while they looked wrong to you.
- The scenedata bench runs the two optics benches first now: step 3's check is theirs, and the last run lost the GPU
  before reaching them.
- `builder/test/grid.gpu.mjs` failed one check since 0.20.2, when the grid stopped checking boxes by default; its
  comparison with the page's build now asks for the same check its own build makes.

**What to look at:**
- **Tests > scenedata, the first rows:** the optics bench's `march` in "as data with the grid and exact hits" against
  its codegen row (0.20.3: 138.8 ms). That is step 3's check. OpticsBench2 the same.
- **The exact rows' march elsewhere**, against your 0.20.8 run: Surface materials 13.1, the showcase 27.3, the demo
  430.0, the Noise library 396.8 ms.
- The Menger cubes' exact row lost the GPU last time and may again; it now comes after the rows that matter here.

## 0.20.9 — 2026-10-04

**A document and a note: step 2 recorded in `roadmap/ARCHITECTURE.md`** from your scenedata run of 0.20.8: compiling
faster, the picture the same but for exact hits; shade 13-21 ms of GPU a sample on every scene; on a scene change only
the scene's kernels compile, and in your run they were ready by 0.7-1.8 s in the codegen rows.
- The scenedata report's closing note said a data row needs a ninth storage binding. Since 0.20.8 no kernel has more
  than 8. It also says now that "compile ms" includes shade, which a real scene change takes from the cache.
- A bench test still read the old "gpu ms, march, shade, occlude: none" line, which 0.20.8 changed by adding surface
  after the test had run. It fails on 0.20.8 and passes now.

**What to look at:** nothing in the application changed.

## 0.20.8 — 2026-10-04

**Step 2 of `roadmap/ARCHITECTURE.md`: shade holds no scene.** A new kernel between the march and shade, the surface
kernel, asks the scene everything shade used to ask: the normal, the material, the object's own point, the medium
beyond. It writes the answers beside each hit, and shade reads them. The lights' faces that light sampling aims at are
copied into a table the same way. Shade's text is now the same for every scene, so a scene change takes it from the
cache and compiles the surface kernel instead.
- Kernel sizes, measured in node from the text (inlined characters, not times), the optics bench: shade 356 000 to
  113 000, the surface kernel 252 000, march 227 000 and occlusion 251 000 unchanged. Predicted from the compile model
  (inferred, not measured): the slowest kernel of a scene change from shade's 7.4 s to 4.6 s (surface and occlusion).
- **Checked for the same answers, on a software GPU in node (lavapipe), not on yours.** The last commit's shade and the
  new surface + shade ran on the same 4 096 marched hits: camera paths, photons, probes and seek rays, with fast normals
  off and on. Seven scenes, the optics bench as data among them. Every ray sent on, every shadow ray, the frame buffer,
  the counters and the emitter discovery came out bit for bit the same. Each branch was also broken on purpose (the
  light table, the medium's direction, the object's point, a probe's medium), and the comparison caught each one.
- Each hit's record in the shade queue is 256 bytes, up from 144, so the ray budget holds about 2.24 M rays in flight
  instead of 2.92 M. That still covers 1080p at one ray a pixel.
- Shade still has 8 storage bindings: the answers ride in the shade queue and the light table in the learn buffer. In
  data mode, shade drops from 9 to 8.
- Tests > bench has a `surface` column beside `shade`.

**What to look at:**
- **`compile ms`** in Tests > scenedata or bench, against 0.20.6's. Also the console's `compiled '...' (N of 15 from
  the cache)` on a scene change: N one more than the same change gave before (of 14), the one more being shade.
- **The picture unchanged:** the LED faces and what they light (light sampling now reads the table), glass, the Surface
  materials scene's patterns, and the Optics view and the Analysis charts (the optics trace reads the new queue layout).
- **Render time:** `surface` + `shade` against 0.20.6's `shade` in the bench rows. Each iteration now has one more
  dispatch, and 112 more bytes written and read per hit.

## 0.20.7 — 2026-10-04

**A document: step 1 recorded in `roadmap/ARCHITECTURE.md`** (compiling much faster on your card, the tests good),
and step 2 written out with what is left of the scene in shade: on the optics bench the SDF 207 000 of 339 000
inlined characters, the materials 19 000, the lights 5 000.

**What to look at:** the document's step 2. Nothing in the application changed.

## 0.20.6 — 2026-10-04

**Step 1 of `roadmap/ARCHITECTURE.md`: one copy of the scene in shade and in occlusion**, for compile time. Shade
asked the scene at two places and its materials at two, and a material that reads its object's own point (`p_local`)
ran the scene once more inside each; every call is a whole copy once the compiler inlines it. Now every question is a
trip of one loop with one scene call and one material call in it, and the object's point is captured on a trip of that
call rather than looked up again. Occlusion does the same for an emitter's point. The questions, their arguments and
their order are the same, so the picture should not change.
- Kernel sizes, measured in node from the text (inlined characters, not times): the optics bench's shade 979 000 to
  339 000, occlusion 441 000 to 234 000; optics bench 2's shade 583 000 to 239 000; the noise scene's shade 374 000 to
  185 000. Predicted from the compile model (inferred, not measured): the optics bench's shade about 30 s to about 7 s,
  occlusion about 10 s to about 4 s.
- `bench/test/copies.test.mjs` pins shade and occlusion at one scene call and one material call each, every scene.
- Not run on any GPU here: the kernels compile under naga, and nothing in node runs shade.

**What to look at:**
- **`compile ms`** in Tests > scenedata (or bench): shade's and occlusion's against 0.20.3's run, the optics bench first.
- **The picture unchanged**, with the fast normals both on and off: the Surface materials and Noise scenes (their
  patterned materials read `p_local`), glass (the medium beyond), and lights seen through a shadow ray (an emitter's
  colour).

## 0.20.5 — 2026-10-04

**A document: `roadmap/ARCHITECTURE.md`.** Where the scene should go: data rather than code, rays answered by the
objects they pass (a BVH, closed-form hits where a shape has one), shading without geometry, copies as instances;
and the order of that work, each step with the check on your card. Step 1 is next: one copy of the scene per kernel,
for compile time.

**What to look at:** the document. Nothing in the application changed.

## 0.20.4 — 2026-10-04

**Fixed: an exact hit handed shade the bound along the ray, not the scene's distance there** (0.1 of a tolerance where
the distance was 0.057 on the optics bench). Shade uses that number only for a normal taken by differences; on the
optics benches, in node, no exact hit had such a normal, so no visible change is expected.
- `builder/test/exact.gpu.mjs` now checks every exact hit's distance and normal against the scene's own, and follows
  camera rays through the glass for up to six bounces both ways: on the optics benches they agree except grazes
  (rays passing within a tolerance of a surface, which the plain march counts as hits).
- **Found, not fixed:** a ray that starts inside the floor plane heading deeper escapes with exact hits on (one random
  ray of the shapes scene, when it runs after the optics benches).

**What to look at:** nothing new; this does not explain what you saw on the optics scenes.

## 0.20.3 — 2026-10-04

**Fixed: a benchmark that lost the GPU sat on "...running" for ever** (you asked for a timeout or a device-lost check,
after the scenedata run lost the GPU at row 19). Nothing in the raytracer listened for a lost device, and a sample waits
for the GPU to say it is done, which after the loss it never did (inferred from the run not moving on).
- **A run now ends when the GPU is lost, or when a step takes too long**: a sample 60 s, a wait for the queue or the
  boxes 5 min. Compiles have no time limit, since they cannot be stopped once started; they are judged before they
  start (below). The rows done stay in the table. The row it stopped in keeps the samples it had timed, marked
  `STOPPED part way`. A line under the table says the row, its number and why: the browser's reason and the first line
  of its message, or which step took too long. On a lost GPU nothing that needs it is started (the scene, the live
  view), and the report says to reload.
- **The probable cause of that loss, removed** (inferred, not shown). The "one sample in flight" step sent each sample
  as ONE submission, which takes away the splitting that keeps a heavy sample under Windows' ~2 s GPU reset. The Menger
  cubes as data had run it at 1.35 s a sample. With the grid, the demo's row had been 1.56 times its data row, which
  would put this one past 2 s. Its console's last line was "one sample in flight...". Now a row is sent one submission
  a sample only when every timed sample was under the engine's own split (250 ms). The JSON's `pipelinedSubmits` says
  which way a row ran.

**Shorter benchmarks** (you: ten minutes of compiling is an order of magnitude too long).
- **A row whose compile is predicted over 60 s is not run.** The engine predicts a build from its kernels' text without
  compiling anything (`RT.predictCompile`). The row says `NOT RUN: predicted … to compile` with the prediction in its
  `compile ms` cell. At the starting rate that drops the scaling bench's lens assembly x 16 and x 32 (about 2.6 and 6.5
  minutes predicted), and the scenedata bench's lens assembly x 32 rows (below).
- **The prediction now grows faster than the text, as your compiles did.** Over the 16 uncached builds your Pascal
  timed (2–46 s), the time is 0.736 × the old linear prediction to the power 1.37: rms error 11%, worst 28%, where the
  line was 27% and 59%. The optics bench took 35 s where the line said 16. The compile bar uses it too, so it should
  sit at "taking longer than usual" less on big scenes.
- **The one-kernel-at-a-time compile runs only when a test asks for it.** It was a third compile of every compile row,
  and the question it answered (all at once is faster) is settled.

**Found, not yet fixed:** the lens assembly x 32 *as data* is still 410 KB of WGSL against 38 KB for one copy. Its
materials read `p_local`, and in such a scene a group with code (the pillar's shell) and every CSG group above it are
compiled, once per copy. About 3 minutes predicted, never measured. That is the next thing to fix.

**What to look at:**
1. **Tests > scenedata again.** It should run to the end. The lens x 32 rows should say `NOT RUN`. If the GPU is still
   lost, the report should say STOPPED, at which row, and why, instead of hanging; please paste it.
2. **The `pipelined` column** on the heavy rows (Noise with the grid, the demo with the grid, the Menger cubes): it now
   runs on the engine's submissions there, so it may read a little higher than before.
3. **Tests > scaling** should take minutes, with x 16 and x 32 `NOT RUN`, and their predictions in `compile ms`.

## 0.20.2 — 2026-10-04

**Fixed: the candidate grid called right boxes wrong, and ran slower than no grid** (your scenedata rows on 0.20.0:
Noise 1261.5 ms a sample with the grid against 358.4 without). The grid's build checked every solid's bounding box
against the distances it evaluated, and on a distance less than the way to the box called the box wrong and walked
that solid unculled outside the grid, at every step. The rule holds for an exact distance only: a relief's, a twist's
and a smooth join's are lower bounds, less than the way to a box that is right. It flagged 6 of Noise's boxes, one of
the showcase's and one of the demo's.
- **The page's boxes are now trusted, as culling already trusts them** (they are measured, and padded). The check stays
  for the tests, whose boxes are estimates (`checkBoxes`).
- Checked in node with the page's measured boxes: none of the boxes it flagged on the demo or the Menger cubes left a
  point of its solid outside, and on the showcase only the part of the bar buried in the floor, which the floor's box
  holds. Noise was not checked this way.

**What to look at:** Tests > scenedata again: the grid rows beside the data rows, Noise above all, and the `grid`
column no longer naming bad boxes. The pictures with the grid on should be the same as without.

## 0.20.1 — 2026-10-04

**Fixed: exact hits made surfaces look translucent and refraction wrong** (you saw it on Surface materials and the
builder demo). Since 0.18.0 an exact hit was moved exactly onto its surface. On the surface, the scene's distance is
as likely to be a hair negative as a hair positive. Shade reads the medium the ray is in from that sign, so a large
share of hits thought they had arrived from inside the object: diffuse surfaces looked see-through, and refraction ran
with the indices swapped. On the node WebGPU, a quarter of the showcase's exact hits (554 of 2295) recorded another
medium than the plain march.
- **An exact hit now stops a tenth of a tolerance short of its surface**, along the ray, on the side it came from,
  as the plain march always does (the plain march stops anywhere up to a whole tolerance short).
- **A surface the ray passed by a hair** (float rounding, or the grid's step into the next cell) is now reported a
  hair behind, and the march steps back to the right side. Before, it reported the surface as at the ray's own
  position, so the ray never stepped back.
- **A CSG group reports where its surface is** only when that is what bounds it. Otherwise a march could step back
  and forth across a hole's or cut's boundary for ever; two rays on OpticsBench2 did, until they ran out of steps.

**Checked here, not timed** (`builder/test/exact.gpu.mjs`, through the engine's own march on a CPU's WebGPU, with
bounding boxes measured as the page does). This test is now held to what would have caught the bug:
- Exact and plain hits agree on the medium and the side of the surface, on every scene.
- No exact hit lies on its surface.
- Lens hits land a tenth of a tolerance short: optics bench glass 14/15, frosted 17/18, dirty 7/8; OpticsBench2
  19/19.
- Every built-in shape with an answer lands there too.
- Records and steps per ray are as in 0.20.0.

**What to look at:** Surface materials and the builder demo with *exact hits* on, against off. They should be the same
picture: nothing translucent that isn't, refraction as with the switch off. The scenedata bench's exact rows timed
before this fix were timing wrong hits; they need running again.

## 0.20.0 — 2026-10-04

**Added: exact hits for outlines: the fresnel lens, revolved outlines and extrusions** (`builder/analytic.js`
profileRayWGSL). An outline you draw now answers along the ray, revolved or extruded, still behind the developer switch
*Scene as data: exact hits*.
- **Revolved:** each straight edge revolves to a cone, a cylinder or a ring, and each is found exactly. The fresnel
  lens's outline is all straight edges, so its hits are exact.
- **Fillets in a revolved outline** revolve to pieces of a torus, a quartic. An outline with a fillet answers by
  distance, as before.
- **Extruded:** each edge is a wall, each fillet a piece of a cylinder, and the caps are where the outline holds the
  crossing. All exact, fillets included.
- **A live profile** (one being edited in the picture, its points as uniforms) answers by distance until it is compiled.

**Checked here, not timed.** `builder/test/analytic.test.mjs` compares the answers with the outline's own distance
function, revolved and extruded, walked and bisected: the fresnel lens, a cup with slanted walls, the extrusion with its
fillets, an L. Through the engine's march (`builder/test/exact.gpu.mjs`, a made scene with every shape in its own
material, counts on a CPU's WebGPU), hits on the surface: fresnel lens 46/46, extrusion 71/71. The revolution primitive,
whose outline has fillets, is at 38/114, by distance as designed.

**What to look at:** a fresnel lens with *exact hits* on and off: the same picture. Through an optics trace, the rays
should agree within the noise.

## 0.19.1 — 2026-10-04

**Fixed: rounded boxes now give exact hits too** (`builder/analytic.js`). Since 0.18.0 a rounded box (the builder's box
has a 0.02 rounding by default) answered only with the plain box around it. That is exact on its flat faces, only a
bound at its rounded edges, and nothing at all from inside. It now finds the exact surface at the edges (quarter
cylinders) and corners (sphere pieces), from outside and from inside. The expensive search runs only when a ray
crosses near an edge or corner.

**Checked here, not timed.** `builder/test/analytic.test.mjs` compares rounded boxes, edges and corners included, with
their own distance function walked and bisected. Through the engine's march (`builder/test/exact.gpu.mjs`), hits that
now land on the surface:

| | before | now |
|---|---|---|
| showcase floor | 1322/1342 | 1342/1342 |
| showcase PMMA pillar | 125/128 | 128/128 |
| material test floor | 1447/1474 | 1473/1473 |
| demo chrome | 153/154 | 154/154 |

**What to look at:** as for 0.18.0. Box edges are where to look for anything cut off or holed, with *exact hits* on.

## 0.19.0 — 2026-10-04

**Added: exact hits for eight more shapes** (`builder/analytic.js`): the tube, the cone, the round cone, the dome, the
octahedron, the pyramid (any frustum), the prism and the reflector. With the 0.18.0 shapes, every built-in shape with
flat or quadric faces now answers along the ray. Still behind the developer switch *Scene as data: exact hits*.
- **The reflector** answers exactly from inside its bowl, which is its working side: the mirror is a paraboloid, so
  a ray from the focus is known to the float where it meets it. Its back wall is not a quadric, so from outside it
  answers by distance, as before.
- **Not yet:** the torus, the capped torus and the link (quartics), and outlines (revolutions, the fresnel lens,
  extrusions, tubes and sweeps along paths). These still answer by distance.

**Checked here, not timed.** `builder/test/analytic.test.mjs` compares every answer with its shape's own distance
function, walked and bisected, from outside and inside. `builder/test/exact.gpu.mjs` runs a made scene with every shape
in its own material through the engine's march (counts on a CPU's WebGPU):
- Every shape's hits land on its surface. The one exception is a disc hit on its rim, inside the tolerance.
- Steps per ray drop from 17.1 to 1.6.
- Records walked per ray: 289 with today's culled walk, 74 with exact hits, 47 with the grid, 14 with the grid and
  exact hits.

**What to look at:** as for 0.18.0. In a scene with these shapes, the picture with *exact hits* on should be the
picture with it off. A reflector with a light at its focus is the case worth an optics trace both ways.

## 0.18.0 — 2026-10-04

**Added: exact hits, behind a developer switch** (`builder/analytic.js`; `docs/PERFORMANCE.md` P3, *Exact hits*). This
follows your "exact analytics would be very welcome for optical raytracing accuracy". A march no longer creeps up on a
sphere, a lens or a box. It asks where along the ray the surface is, steps there in one go, and stops on the surface
itself, not up to a tolerance short of it.
- **The switch:** Renderer > Developer > *Scene as data: exact hits*. It needs *Scene as data*; it works with or
  without the candidate grid. Turning it recompiles the scene shown.
- **Which shapes:** sphere, box, cylinder, capsule, lens, disc, rectangle, plane, and light faces. A shape qualifies
  only if its code is still the single built-in line; any edit makes it an ordinary distance shape again.
  - A rounded box is exact on its flat faces and only a safe bound at its rounded edges.
  - A hard CSG group (union, subtract, intersect with no blend) of these shapes is bounded by the nearest of its parts,
    so a lens cut into a holder is nearly always hit exactly.
  - Smooth blends, code, twists, repeats and shells behave as before.
- **Every march uses it:** camera rays, shadow rays, photons and the optics trace. Normals, media, the pick, the
  bounding boxes and the grid's build still get plain distances.
- **Bounding boxes are tested along the ray.** A ray that misses a box never looks inside it, and with the grid a
  step through a cell may go to the cell's far side. Both are proven safe: a box holds its object, and a cell names
  every object that reaches into it.
- **Tests > scenedata has a fourth row per scene,** *as data with the grid and exact hits*, and the lens assembly x 32
  has one too.

**Counted on a CPU's WebGPU, not timed** (`builder/test/exact.gpu.mjs`). These are bench cameras and rays from inside
each scene. The plain and exact runs use the engine's own march kernel; records walked per ray come from a counting
march that follows the same stepping rule:

| scene | records walked a ray: culled (today) → grid → grid + exact | steps a ray: plain → exact |
|---|---|---|
| optics bench | 347 → 83 → 54 | 24.2 → 6.1 |
| OpticsBench2 | 166 → 92 → 81 | 22.1 → 10.2 |
| showcase | 254 → 19 → 8 | 18.5 → 2.4 |
| material test | 97 → 16 → 13 | 23.3 → 5.7 |
| demo | 276 → 131 → 128 | 33.0 → 30.7 (twists and code: nothing to answer) |

- **The same rays hit.** The only differences are rays that graze a surface or clip an edge within one tolerance:
  the plain march calls those hits, the exact one sees them pass.
- **Lens hits land on the surface.** Optics bench: glass 15/15, dirty glass 8/8, frosted glass 17/18; OpticsBench2:
  glass 19/19. That is a hundredth of a tolerance or less from the surface, where the plain march stops anywhere
  within one (median 0.7 of a tolerance). The one frosted-glass miss is a lens in its holder, where the holder's face
  is within a tolerance; it lands 0.29 of a tolerance off. Making that exact needs interval CSG, which is the next
  step.
- **The same with the grid:** the same hits in the same places.
- **The first runs found two bugs, both fixed and now tested:**
  - A surface a hair behind the point was read as "never". The ray went through the showcase's floor.
  - A move onto a bound that was not exact could stop the march farther from the surface than the plain march ever
    does.

**What to look at:**
1. **Tests > scenedata, the whole run, pasted back.** On each scene, compare *grid and exact hits* with *as data with
   the grid* (`march`, `occlude`, `shade`). An exact answer costs more arithmetic than a distance, and only your card
   can weigh that against the fewer records and steps.
2. **The picture with *exact hits* on, against off** (both with *Scene as data*), on the optics bench, OpticsBench2
   and the showcase. It should look the same. Anything missing, cut off or holed, especially at box edges and where
   a lens meets its holder, is a bug: please send a screenshot.
3. **An optics trace through a lens, both ways** (Analysis). The rays and the far field should agree within the noise.
   If they differ, the exact one is the one to believe, and I would like to see both.

## 0.17.0 — 2026-10-04

**Added: the candidate grid in the page, behind a developer switch, and in the scene-as-data bench**
(`builder/regrid.js`; `docs/PERFORMANCE.md` P3, *The candidate grid*). This is step 2 of the grid from 0.16.1. With
the switch on, each point of a march evaluates only the few objects its grid cell names, instead of every object.
- **The switch:** Renderer > Developer > *Scene as data: candidate grid*. It needs *Scene as data* on as well. Turning
  either one recompiles the scene shown.
- **Rebuilt after every change, at rest.** Every change to the scene (a slider, a box measured, an edit applied
  without a compile, a compile) is written without a grid first. So the picture never uses a grid built for the scene
  as it was before. The grid is built again on the GPU 150 ms after the changes stop, by the scene's own code, and
  written in. A drag builds once, when you let go.
- **Not before the boxes.** The grid's extent comes from the measured bounding boxes. While the switch is on, the page
  measures every object's box, as it does with culling on. Until then the scene draws as it does without a grid.
- **The picture is not restarted** when a grid goes in. Near every surface the grid gives the scene's own distance, so
  it should be the same picture.
- **The console says what each build came to:** `[grid] built in … ms: … solids (… without a box), … top cells, …
  leaves; … solids a point on average, … at most; … KiB, … evaluations`. A box the build finds wrong is a warning
  naming it. That solid is then evaluated everywhere, so it is correct but slower.
- **Tests > scenedata has a third row per scene**, *as data with the grid*, and a `grid` column (solids a point walks,
  average and most; the grid's size; how long it took to build). The grid is built after the row's boxes are measured,
  so building it is not in the timing.
- **The lens assembly x 32 has no codegen row any more.** You reported it still compiling after ten minutes. It runs as
  data and as data with the grid.

**Checked here, not timed** (a CPU's WebGPU says nothing about your card's speed): on all 8 bundled scenes the grid
matches the scene's own distance and hits. The page's own route (the renderer's kernel plus the page's build) produces
the same grid as the test's (`builder/test/grid.gpu.mjs`). A build overtaken by a change is never written, a drag
builds once, and nothing is built before a box is known (`builder/test/regrid.test.mjs`). check-shaders passes,
naga included.

**What to look at:**
1. **Tests > scenedata, the whole run, pasted back.** On each scene, compare the *as data with the grid* row's
   `march`, `occlude` and `shade` with *as data* and with *codegen*. Include the `grid` column. Grid against no grid is
   the question this answers; the counts predict 3-25x fewer records walked per ray.
2. **The picture, with both switches on** (Developer: *Scene as data*, then *candidate grid*). Open the optics bench and
   OpticsBench2, and wait for the `[grid] built` line in the console. The picture should look exactly as it does with
   the grid switch off. Anything missing, cut off, holed or dark that is not there with the switch off is a bug:
   please send a screenshot and the console's `[grid]` lines.
3. **Drag a slider** that moves an object, then let go. The object should be right while dragging and after, and a new
   `[grid] built` line should appear once you let go. Any `[grid] ... nearer than their boxes say` warning is worth
   pasting.

## 0.16.1 — 2026-10-04

**Added, not yet in the page: the candidate grid, as a prototype and its tests** (`builder/grid.js`;
`docs/PERFORMANCE.md` P3, *The candidate grid*). This follows your idea: a 3D grid that tells a ray which objects to
evaluate. Nothing you see changes yet.
- **What a cell holds:** the solids that can be nearest somewhere in it, and a floor under all the others. The scene's
  own evaluator builds it, by evaluating each solid once at each cell's centre. So it works for any code, a customer's
  included, with no bounds declared.
- **What a cell gives:** exactly the full scene's distance near surfaces, and never more than it anywhere.
- **Adaptive:** crowded cells are split finer; far from every surface a cell lists nothing and gives its floor.
- **Boxes are checked, not trusted.** A box that misses part of its solid is caught at build time, and that solid is
  treated as unbounded.

**Counted on a CPU's WebGPU, not timed** (`builder/test/grid.gpu.mjs`, from each bench scene's own camera). Today's
culling walk is compared with the grid, and the boxes are my estimates, not the page's measured ones:

| scene | records walked per camera ray, culled → grid | steps per camera ray, culled → grid (field's own) |
|---|---|---|
| optics bench | 472 → 55 | 25.8 → 19.0 (17.0) |
| OpticsBench2 | 176 → 37 | 22.0 → 21.7 (20.5) |
| Noise library | 451 → 20 | 32.2 → 16.7 (15.7) |
| Surface materials | 440 → 19 | 31.4 → 16.1 (15.2) |
| showcase | 521 → 20 | 40.1 → 20.3 (17.8) |
| material test | 80 → 28 | 19.9 → 18.5 (18.4) |

Today's culling roughly doubles the steps on the small scenes, which codegen pays too (it culls by the same rule). The
grid keeps the field's own step count. demo and Menger cubes are left out of the table: my estimated boxes are wrong for
their code shapes, and the build caught them.

**Also checked:** the grid's distance never above the scene's, and the scene's own wherever the floor didn't decide it
(4096 points a scene, 8 scenes); the camera's rays hitting what the full scene hits. check-shaders compiles grid mode
with naga.

**What to look at:** nothing in the page yet. Step 2 wires the grid into the scene as data, and Tests > scenedata gets a
row with it.



**Fixed: a library item, a copy or a paste now brings the helper functions its code calls** (`builder/helpers.js`;
`docs/PERFORMANCE.md` P3, call 7). The scene's *functions* block holds WGSL helpers any code may call. An item used to
carry its code and materials but none of those helpers, so a lens whose code called `lensSag(...)` arrived in another
scene without it: a compile error there, or that scene's own `lensSag`, which can be another shape.
- An item now carries every helper its code, its materials and their reliefs read (functions, constants, structs), and
  the ones those read, each with the comment lines above it.
- Put into a scene, the helpers it lacks are added to that scene's *functions*; ones it already has, the same, are not
  added twice.
- **One the scene has differently is refused**, with nothing changed and the status line naming it: "'lensSag' in this
  scene's functions is not the one the pasted code calls: rename one of them first". Using the scene's own would
  quietly change the item's shape.
- In the library's pictures, two items from two scenes with different helpers of one name cannot share a picture
  scene: the second one's picture fails alone, and its neighbours are drawn.
- An item whose code calls no helper is exactly what it was, so nothing in the library shows as changed.

**What to look at:**
1. In a scene's *functions*, add `fn bump(x: f32) -> f32 { return x * 1.2; }`; make a code object that calls it, e.g.
   `C = add_new(C, Nsphere(p, bump(0.5)), MATERIAL);`. Select it in the tree, Ctrl+C, switch to another scene, Ctrl+V.
   That scene's *functions* now ends with `bump`, and the object compiles there.
2. Give the second scene's `bump` another body and paste the object again: refused, and the status line says why.



**Added: component parameters** (scene format version 18; `builder/bind.js`; `docs/PERFORMANCE.md` P3; you: "component
parameters would be nice"). A group's parameters can now drive the values inside it. A lens group with `diameter`
sizes its body and its holder; an LED strip with `count` and `pitch` makes its own array.
- Properties > a node inside a group with parameters > **from parameters**: one `target = expression` a line, e.g.
  `radius = diameter / 2`, `size.x = diameter + 2 * gap`, `pos.z = height`, `copies.count = count`. The names it can
  read are listed above the box. A mistake is shown at its line and column as you type; Ctrl+Enter or Apply binds it.
- **What can be bound:** a number parameter, or one component of a vector or colour (`size.x`, `tint.r`); the position,
  rotation and scale (`pos.z`, `rot.x`, `scale`); a group's blend and a child's own join blend (`blend`,
  `join.blend`); and a plain group's copies, as a row (`copies.count`, `copies.pitch`, `copies.along = y`).
- **What it can read:** the parameters of the groups above it, nearest first. A group's own parameters too, but only
  for its placement, blend and copies, never for its parameters: nothing can be bound to itself.
- **Changing a group's parameter moves everything bound to it, live** -- from the panel, the parameter registry or the
  timeline alike. In the default mode each bound value is a uniform written. An array whose count changes compiles,
  as a count typed in does; with *Scene as data* on it does not.
- A bound value is **held**: its row in the panel is greyed out with its expression on the label, the picture has no
  handle for it, and the numbers' panel says "from parameters". It is not offered to the timeline: the parameter it
  reads is.
- Renaming a group's parameter rewrites the bindings that read it. Renaming it to a name a nearer group has is
  refused, since the binding would then read that one. Removing it, or making it a vector, is refused while a binding
  reads it. A bound parameter of an object, renamed or removed, takes its binding with it.
- A bound node moved out of its component keeps its last values, and says why it no longer follows.
- A component in the library keeps its bindings; inserted elsewhere, they read the inserted copy's parameters.
- **Changed:** a group with parameters but no code can now be an array (an LED strip owns its count).

**The file:** version 18. Version 17 files load unchanged. A builder of 0.14 refuses a version 18 file rather than
drop its bindings on the next save. The bundled scenes are re-saved at 18; only their version number changed.

**What it costs the picture:** nothing, read in code (`bind.js` header). Bindings are resolved in JavaScript and
written into the document's values, so codegen's text for a bound scene is the text of the same values typed in
(`test/bind.test.mjs` compares the two).

**What to look at:**
1. Make a group, add a parameter `diameter` (its parameters header, +). Put a cylinder in it. In the cylinder's *from
   parameters*: `radius = diameter / 2`, Ctrl+Enter. Drag the group's `diameter`: the cylinder grows, with no
   "compiling" in the status line.
2. In the same box, `radius = diamter / 2`: the line and column of the misspelt name, in red.
3. A group with parameters `count` 4 and `pitch` 1, a sphere in it, and in the group's own *from parameters*:
   `copies.count = count` and `copies.pitch = pitch`. Change `count` to 6: six spheres, after one compile (none with
   *Scene as data* on). Change `pitch`: live.
4. Select the bound cylinder: no stretch cubes in the picture, its radius row greyed, and the numbers' panel at the top
   right says "from parameters".



**Added: modifiers as data** (`builder/scenedata.js`, `builder/codegen.js`; `docs/PERFORMANCE.md` P3, the before
and after kinds). This applies only with the developer switch *Scene as data* on. Until now, a group with code was
compiled together with everything inside it. So moving, adding or deleting anything under a twist, a repeat or a
shell meant a compile, and the optics bench's lens assemblies (each under a shell) were compiled code.
- A group whose code only **moves the point its children see** (twist, bend, repeat, mirror, or your own code of that
  shape) is now a record. Its code runs as a function, and its children are records in the frame it leaves.
- A group whose code only **works on what its children gave** (round, shell, or your own) is now a record too. Its
  children fold into a Hit of their own, and its code then runs on that Hit.
- **Which kind a group is comes from its code.** Nothing is declared, and the file format does not change.
  - *Before*: the code ends with `C = children(C, p);` and does not name `C` before that.
  - *After*: the code starts with `var H = children(emptyHit(r), p);` and does not warp after it.
  - Anything else stays compiled as before: displace and the noise relief, which read the CSG chain above them; code
    that calls its children twice; any group code in a scene whose materials read `p_local`.
- **The optics bench is now data throughout:** nothing in it is compiled as a subtree. Demo's twist and demoscene's
  twist are data too. The noise library's reliefs are still compiled.
- A group's parameters (a twist's rate, a shell's thickness) are written to the buffer, not to uniforms.

**Checked without a GPU of the user's:** on Dawn over a CPU Vulkan, data and codegen agree on every bundled scene and
on a scene made for this: field, materials, normals, picks, and culling with the same boxes
(`builder/test/scenedata.gpu.mjs`). The made scene has every modifier, turned and scaled, holding CSG groups, arrays
and other modifiers; it also has one inside an array, one as a subtracted shape, and a relief under a twist and under
a round. Three deliberately broken evaluators each failed it. All four check-shaders passes are clean, including naga
on a new scene with both kinds. Nothing here says how fast it is, or what it looks like.

**Fixed:** with *Scene as data* on, a block with a parameter called `o` and more parameters after it did not compile.
The functions read each parameter's slot from an offset that was also called `o`, so the parameter hid it from the
ones declared after it. The offset is now `_slots`,
which no parameter can be called (a parameter's name starts with a letter). check-shaders has the case: with the old
name, 9 kernels fail naga.

**What to look at** (Developer > *Scene as data* on):
1. **OpticsBench:** select a lens inside an assembly and move it, duplicate it, delete it. None of these should say
   "compiling" in the status line. The picture should be the same as with the switch off.
2. **demo:** add a box inside the twisted group, then move it. No compile; it twists with the rest.
3. Change a twist's rate or a shell's thickness. It is live either way, as before.
4. **Tests > scenedata**, the OpticsBench and demo rows, against their codegen rows. This is the gate (call 5 in
   PERFORMANCE.md): whether the loop is within 10% of codegen's march, occlude and shade times.

## 0.16.0 — 2026-10-04

**Changed**
- **The Renderer panel is in boxes**, outlined like the Analysis pane's sections, each with its icon:
  - **Quality** at the top. The presets are buttons now, not a dropdown: **Preview** (Sketch, Draft), **Accurate**
    (Standard, High), and Optics on its own. A line under them says what the chosen one traces. On settings of your
    own it says what differs from the nearest preset, for example "Max Bounces 12 (Standard: 10)". When a
    false-colour view is on, it also says that the view traces in full whatever is chosen.
  - **The Developer switch** is now one line at the foot of the Quality box, where it was a box of its own at the
    bottom of the panel. The line holds the switch, a count of developer settings not at their default, and
    **Reset**. The count names them in its tooltip, and it turns amber while the switch hides them. Reset is greyed
    when there is nothing to put back.
  - **Light sources**: a checkbox for each kind of light and whether it is traced:
    - **Sun, sky or studio**: the scene's environment. Unticked is lamps only.
    - **Caustics (sun, glowing surfaces)**: what was "Light Tracing (caustics)".
    - **Lights' rays**: new, below.
    - **Photons per pixel**, as before.
    With the developer settings on, three folders follow: light sampling (NEE and its shares), the photon map, and
    the glowing surfaces' search.
  - **Paths and noise**: bounces and the firefly clamp. With the developer settings on, also Russian roulette and
    the averaging windows.
  - **Render size**, as before.
  - **Ray marching** and **Diagnostics** hold the developer settings that were in Tracing and in "Normals and
    diagnostics". TRACE2 moved into Diagnostics; it was in a folder of its own.
- **Switches are checkboxes**, not sliders from 0 to 1. This also applies to **Auto exposure** in the view's
  exposure menu.
- **Each row's tooltip** says what the setting does. The Parameters panel shows the same text.

**Added**
- **Lights' rays** on/off (`lightRays`), in Light sources and the Render menu. It switches off the light objects'
  photons. Before, nothing could: unticking caustics left them running.
  - Off, the camera's paths count a light's visible face themselves. The light still reaches the picture, but
    through glass it is much noisier.
  - Off, a point light, a ray file and a collimated beam light nothing: only their photons carry their light.
  - The HUD says "LIGHTS' RAYS OFF", and Save picture says the picture is made without them.
  - Standard and High quality switch it back on. The measurement bench pins it on for every row.

**What to look at**
1. The Renderer panel. Are the boxes drawn as in the Analysis pane? Does Quality's row of five buttons fit on one
   line at your panel's width? Do the line's words change as you click from Sketch to High?
2. Click ⚡ on the view's toolbar. Draft (or Sketch) should light up in the Quality box, and Standard should light up
   again when you click ⚡ a second time.
3. A scene with an LED behind a lens: untick **Lights' rays**. The spot should go noisy or dark, the HUD should say
   so, and the Quality line should read "Lights' rays (light objects) off (Standard: on)". Tick it again, or click
   Standard, and the spot should come back.
4. The foot of the Quality box: **Developer settings**, the count and **Reset** should sit on one line. Tick it.
   Light sources should gain its three folders, and Ray marching and Diagnostics should appear under Render size.
   Move one of them (Max Iterations, say) and untick: the count should read "1 not at default" in amber, and Reset
   should put it back.

## 0.15.0 — 2026-10-04

**Added**
- **A custom axis**: **axis** in the Analysis pane's Intensity data offers **custom (a vector)** after the scene's
  lights. It brings a field, **axis x, y, z**, for γ = 0 in the world's x, y, z: for a beam that does not run along
  any light's axis. Three numbers separated by commas or spaces. Anything else, or 0, 0, 0, is refused with a word
  under the run bar, and the field shows the vector as it was. C = 0 is the world's +x made square to the axis, or +y
  when the axis runs along x.
- **Flip direction**, under **axis** in the Analysis pane's Intensity data. γ = 0 then runs along the light's −z
  instead of its +z, for a beam that leaves the other way, such as a light facing into a reflector. Before, such a
  beam had its peak at γ ±180° in the polar diagram and I – γ.
  - C = 0 stays where it was, so the frame turns half a turn about it: γ becomes 180 − γ, and C 90 and C 270 change
    places. It is turned, not mirrored.
  - Like choosing another axis, it needs the analysis traced again: Live picks it up from its next round, and after
    ▶ Run the charts say to run it again.

**What to look at**
1. Axis › custom, then type the beam's direction, for example `1, 0, 0` for a beam along +x. After ▶ Run (or the
   next Live round), I – γ should peak at 0°.
2. A scene whose beam peaks at ±180° in I – γ. Tick **flip direction**, then ▶ Run (or watch Live). The peak should
   be at 0°, and the polar diagram's beam should point down the chart, where it pointed up.

## 0.14.0 — 2026-10-04

**Changed**
- **Live's rounds add up only with Σ**, the new switch beside Live on the run bar. It is **off at first**: each round
  is shown on its own, that many rays every time, so two results compare like for like, as in 0.11.0. With Σ on,
  the rounds add up while nothing changes, as in 0.12.0 and 0.13.0, and start over when something does. Switching
  Σ either way while Live runs lets go of what was added up: with it on, the sum starts again from the next round.

**What to look at**
1. Live with Σ off: the run bar reads `live · 1,000 rays · … s a round` every round, and the charts jitter by the
   noise of that many rays.
2. Click Σ (it turns green): the run bar reads `live · N rays in M rounds`, and M should climb while nothing moves.
3. Click it off again: back to one round at a time.

## 0.13.0 — 2026-10-04

**Added**
- **An aspheric lens** (+ › Shapes › Optics › aspheric lens), for a condenser. It has two faces, each an even asphere:
  `z(r) = c r² / (1 + √(1 − (1 + k) c² r²)) + a4 r⁴ + a6 r⁶ + a8 r⁸ + a10 r¹⁰`, with `c = 1 / r`. Each face's sag is
  measured into the lens from its vertex at ± thickness/2:
  - a positive radius bulges out, 0 is flat, a negative radius is hollowed in;
  - `k` is the conic constant: 0 a sphere, −1 a paraboloid, below −1 a hyperboloid;
  - the a's are in the scene's unit.
  A datasheet in Zemax's signs lists the face the light enters by in this sense. For the face it leaves by, negate
  `r` and the a's (`k` stays). It is a glass by its material, like the lens.
- **It starts as a condenser** that is exact on axis: diameter 1, thickness 0.3, a hyperboloid face (r 0.5,
  k −2.25 = −n²) over a flat one. In glass of n 1.5, a light on the axis 1 unit beyond the curved face's vertex
  (z = 1.15 from the lens's centre) leaves the flat face as a parallel beam. The shapes test traces 40 rays from that
  point through the face's own normal with Snell's law, and every one runs along the axis to within 1e-9.
- **Its distance is a bound on both sides, never too large**, which glass needs. Each face's height above its
  surface is divided by the steepest the face can be inside the aperture, worked out from its parameters. So it
  holds for any values the sliders give. Its normal is exact. Steep faces march in shorter steps for it: a face at
  60° at the rim halves them. Its cost per frame is not measured.
- **Its ranges are wide** (diameter and thickness up to 1000, radius ±10 000): ranges are not converted with the
  scene's unit, and a 25 mm condenser in a millimetre scene is 25 of them.

**Fixed**
- **A number parameter with no range** can now be typed below 0 and above 100, and shows its own digits.
  - The property table gave such a number a range of its own, 0 to 100 widened to its first value, so −0.5 typed
    in became 0. That held for a lens's a's, and for any parameter a person added without a range.
  - It also showed the number to two decimals, so an a4 of 1.6e-5 read 0.00. It now reads `1.6e-5`.
  - These fields have no slider; arrow keys still step by 1.

**Known limit**
- **The a's are in the scene's unit, and are not converted** when the lens moves to a scene of another unit (the
  library, a copy to another scene). Its lengths are converted; the a's are not, so retype them there.

**What to look at**
1. Builder › + › Shapes › Optics › aspheric lens in a centimetre scene. Give it a glass (n 1.5) and put a small light
   on the axis 1.15 above its centre, shining down. Turn on the rays. They should leave the flat face parallel.
2. The same lens in the picture: it should look like a smooth plano-convex lens, with no speckles or holes. Speckles
   at its rim would mean the bound is not holding.
3. Type a datasheet's values: r, k and the a's, e.g. an a4 of `1.6e-5`. The field should show what you typed, and a
   negative one should stay negative.
4. Its frame rate against the spherical lens, the same size, in the same scene.

## 0.12.0 — 2026-10-04

**Measured before it, on the user's machine** (0.11.0): a Live round of 4 batches took 1.4 s with the picture
running and 0.2 s with it stopped (`RT.stop()`), at 1 000 rays and at 100 000 alike. So the time was waiting, not
tracing.

**Faster**
- **One readback a round, where there were sixteen.** Each batch was read back four times (tallies, far field,
  the hits' count, the hits), and every readback waits for everything submitted before it, the picture's frames
  included. Now each batch's results are copied on the GPU into a slot of their own as soon as it is traced, and a
  run reads a group of batches back at once: as many as fit in 32 MB, which is a whole round of up to about
  800 000 rays (with a detector in the scene; more without). The rays' own trace reads once where it read twice. No number changes; only when they are read.
- How fast a round is now is **not measured**. Inferred: about the 0.2 s a round took with the picture stopped,
  plus about one picture frame.

**Added**
- **Live's rounds add up while nothing changes.** Each round is merged into one estimate: the error bars shrink,
  the far field smooths and the map fills in, as the picture does. The run bar reads
  `live · 12,000 rays in 12 rounds · 0.21 s a round`. It starts over from one round whenever the picture starts
  over (a scene value, the camera, the scene, a light), or when the trace's own settings or the ray count change.
  A round during which something changed is shown on its own and not kept. So while you drag something, each round
  is shown alone, as in 0.11.0; once you let go, the rounds add up.
  - **The camera starts it over too**, since it starts the picture over. That is safe, but orbiting to look at
    something throws the rounds so far away.
  - **The map stops filling in at 500 000 detector hits**, the same limit as ▶ Run. The totals and the far field go
    on converging. To keep the script's work down while it adds up, the map is made again only when the kept hits
    have grown by a quarter. For half a million hits, rescaling and mapping took about half a second in Node on the
    build machine, which is not your computer.
- `RT.resets()`: how many times the picture has been asked to start over.

**Fixed**
- **A run keeps the settings it started with.** A setting changed during a ▶ Run used to apply from the next batch
  on. Now it applies from the next run.
- **Each batch is scaled by the lights it was traced with**, not the ones there when it is read back.
- **The readback is the same size every round.** Reading each batch's hits at their own count made a new staging
  buffer size almost every batch, and tinywebgpu keeps up to four buffers of every size it has seen. With Live
  left on that was GPU memory growing without bound (read in the code, not seen).

**What to look at**
1. RGBW_mixer, Live at `1 × 1k` with the picture running. Please paste "s a round". It was 1.4 s; with the
   picture stopped it was 0.2 s. Then `100 × 1k`. Now it should grow with the count, where it did not before.
2. Leave it still. The run bar's rays and rounds should climb, the polar diagram should smooth out, and the
   cards' "±" should shrink.
3. Move the lens with the gizmo. While you drag, the rounds should read one at a time. When you let go they
   should climb again. Orbiting the camera starts it over too.
4. If the rounds never climb with nothing moving (always `1,000 rays`, no "in N rounds"), something resets the
   picture every frame. Please say so: then the counting is wrong somewhere.
5. ▶ Run at `1 × 10M`. It should take less time than in 0.11.0 for the same rays (fewer waits), and give the same
   numbers within their error bars.

## 0.11.0 — 2026-10-04

**Added**
- **Live analysis.** A **Live** switch on the Analysis pane's run bar, beside ▶ Run. While it is on, the analysis
  runs again and again. Each round is what ▶ Run does (that many rays, in at least four batches, each number with
  its standard error) on fresh rays, for the scene as it is at that moment. Every chart, card and total shows the
  last whole round, swapped in when the round ends, so they follow each edit in the Builder. A round does not add
  to the one before, so the noise of the ray count stays as it is. Switching Live off lets the round in progress
  go, and the charts keep the last whole round. ▶ Run is disabled while Live is on, and Live while ▶ Run runs. The
  run bar reads `live · 1,000 rays · 0.20 s a round`. A round that fails stops Live and says why under the run bar.
- **Live goes on through a structural edit.** The renderer puts a new scene in `RT.scene` before it builds it,
  and the scene's uniforms in after. A trace in between can be refused by name ("Unknown uniform"), and that
  would have stopped Live on the very edit it is for. So no round starts while a scene is being built or swapped
  in (the run bar says `live · waiting for the scene to build`), and a round the scene changed under, or during
  which a build began, is let go rather than stopped on. The renderer says when it is building through a new
  `RT.sceneBusy()`, the host's own test for when to present a frame.
- **The ray count is a number times a multiplier**: × 1, × 10, × 100, × 1k, × 10k, × 100k, × 1M or × 10M. It
  was a field in millions, with at least 10 000 rays. Now it is anything from 1 ray to 50 million. Typing 500k
  or 2M in the number sets the multiplier too. ▶ Run traces that many in all, and Live that many each round.

**Changed**
- **The rays drawn over the picture are only ever a trace's.** The optics module copies the rays' paths into a
  buffer of its own after each of their traces (and each step), and draws that copy. It drew whatever was in the
  trace buffer, which an analysis fills with its own batches. So during ▶ Run, with the rays shown, it drew each
  batch's paths in turn (read in the code, not seen on screen), and with Live it would have done that every round.
  Now the rays stay on screen as they were, then follow the scene again once ▶ Run is over. During Live they are
  traced once between rounds.
- **An analysis gives the rays back their random numbers.** Each batch draws its own, and the last batch's used
  to stay, so after a ▶ Run the rays drawn were a different set. They are now the same set as before.
- **The rays switched on during a ▶ Run** start when it ends. Before, they switched themselves off again with
  "rays stopped: a trace is already running".

**What to look at**
1. Optics: the run bar reads `1` and `× 1M`. ▶ Run should behave as before: four batches, the charts filling as
   they come, `1,000,000 rays · time` when done.
2. Choose `× 1k` and press **Live**. The button turns green (`■ Live`), ▶ Run greys out, and the run bar says
   `live · 1,000 rays · N s a round`. Every chart, the cards and Totals should change every round. Move a lens
   or a light in the Builder: the polar diagram and the map should follow within a round or two.
3. Raise the count (`100 × 10k` is a million) with Live on. Rounds should take longer and the charts move less
   from round to round. How long a round takes on the card is not measured; please paste the run bar's number for
   a light scene and a heavy one at 1 000 and at 100 000 rays.
4. With the rays shown (the view's RAYS) and Live on: the rays should look exactly as they do with Live off. No
   flicker, no long rays traced to the end flashing over them. Moving a light, they should follow it as before,
   once a round.
5. Press Live again in the middle of a round with many rays (`5 × 1M`). It should stop at the end of the batch it
   is in, not the round. The charts keep the round before, and the run bar says the rays and the time.
6. With Live on, make a structural edit (add a shape, or change a material's type). The run bar should say
   `live · waiting for the scene to build` while the scene compiles, and then go on with rounds of the new scene.
   Live should not stop. If it stops, the message under the run bar says why: please paste it.
7. With the rays shown, press ▶ Run. The rays should stay as they were during the run, then follow edits again
   after it, and be the same rays as before the run (the same lines, not a new random set).

## 0.10.4 — 2026-10-04

*This branch numbered it 0.13.0. Main had already used 0.13.0 for its own entry, so it took 0.10.4 when main was merged in (0.21.3).*

**Added: arrays** (scene format version 17; `docs/PERFORMANCE.md` P3, call 4; the user: "a group of components placed
at positions defined by an array"). A plain group can have **copies**, up to 16. Its children are drawn once at each
copy, and their code is in the shader once however many copies there are.
- Properties > a group > *copies*: **Make it an array** makes a row (count, pitch, axis). Each copy's place is then
  typed, one a line: `x, y, z`, and `rx, ry, rz, scale` after it to turn or scale that copy. *No copies* makes it a
  plain group again. The tree marks an array `× n`.
- Moving copies is live. Changing the count compiles in the default mode; as data (the developer switch) it does not.
- An array can hold anything a plain group can: objects, CSG groups, other arrays. It cannot hold a light yet, since
  light sampling needs each face once, where it is. A group with code or with joins among its children cannot be an
  array; put that group inside one.
- Something inside an array is shown, measured and moved where its **first** copy is.
- Culling sees every copy: an array's box holds them all.

**Checked without a GPU of the user's:** on Dawn over a CPU Vulkan, an array gives the same field, normals and picks as
the same copies written out as groups. That holds in codegen and as data, with turned and scaled copies, a CSG group
in each, and an array inside an array (`builder/test/scenedata.gpu.mjs`). Nothing says how fast it is, or what it
looks like.

**Changed:** in the scene as data, a value of a node inside a compiled subtree (group code, a relief) is live only
through that subtree's uniforms. A count changed there compiles, as it must.

**What to look at:**
1. Make a group with a lens in it (or anything), then Properties > copies > *Make it an array* with 5 along x at the
   lens's width. Five lenses; the march kernel's size in the status line after the compile should be about what it
   is with one (each copy adds a uniform and a line of a switch, not the lens's code again).
2. Type a place, Apply: that copy moves, no "compiling" in the status. Turn one: `x, y, z, 0, 0, 45, 1`.
3. Change the count: a compile (default), none with *Scene as data* on.
4. Select the lens inside: its handles are on the first copy.

## 0.10.3 — 2026-10-04

*This branch numbered it 0.12.0. Main had already used 0.12.0 for its own entry, so it took 0.10.3 when main was merged in (0.21.3).*

**Changed: the scene file format, version 16 — blocks** (`builder/model.js`; `docs/PERFORMANCE.md` P3, the
architecture agreed with the user). A scene now keeps a list of **blocks**: a piece of code with its parameters'
names, kinds, defaults, ranges, constants and lengths. An object or a group with code names a block and keeps only
its own values.
- **Editing a block's code or parameters changes every node that uses it.** Duplicating an object shares its block.
  Properties > *block* says which block it is and how many use it, and offers **Make a copy for this one alone** (a
  variant), a name, and another block of the scene's to use instead.
- **Built-in blocks** (every primitive and modifier, e.g. `sphere@1`) are read-only. The first edit to a sphere's
  code or parameters gives that sphere a copy of its own, so editing one preset sphere still changes only that one.
- A constant's *value* is still each object's own; two values compile to two functions.
- Version 15 files load as before: each distinct code with its schema becomes one block. Every bundled scene was
  re-saved at version 16 and compiles to the same shader, byte for byte (`codegen.test`'s frozen shaders). The
  optics benches' files are about 25% smaller.
- Pasting, the clipboard and the library carry an item's blocks with it. A block the scene already has (the same
  code and schema) is reused; one with the same name and other code is added beside it (`lens 2`), never over it.
  Library items saved before this version get their blocks as they are put in. To keep a block in the library,
  keep an object that uses it (*Keep* in the Library panel). The library's export file is version 2.

**Fixed**
- A built-in block took the name and the values of whichever node first used it (a library item's floor).

**Not fixed, found:** `recipe.test` fails on the optics benches, at this version and the one before. Applying a
group's recipe unchanged clears the dormant join its first shape carries, and another test says it should. Which
one is right is the user's call.

**What to look at:**
1. Open the optics bench (or any scene). Select an object: Properties shows *block: …* and how many use it. Select
   a lens and edit its code, then Apply: every lens with the same block changes.
2. Duplicate an object with code of its own, edit one copy's code: both change. Then *Make a copy for this one
   alone* on one, edit it: only that one changes.
3. Edit a preset sphere's code: only that sphere changes, and its block row no longer says *built in*.
4. Open a scene saved before this version (or a library item made before): it looks and renders as it did.

## 0.10.2 — 2026-10-03

*This branch numbered it 0.11.0. Main had already used 0.11.0 for its own entry, so it took 0.10.2 when main was merged in (0.21.3).*

**Added**
- **The scene as data, behind a developer switch** (Renderer > Developer > *Scene as data*, off by default;
  `builder/scenedata.js`, `docs/PERFORMANCE.md` P3). A builder scene becomes a table of records that one loop in the
  shader walks, instead of one block of code per node. The shader holds each distinct piece of object code once (a
  *block*), the loop, and whatever the loop does not handle yet, compiled as before: group code, an object wearing a
  material's relief, and a CSG group with either inside it.
  - **An edit that adds no code compiles nothing**: a node added that is a copy of one there, deleted, moved to
    another group, hidden, given another of the scene's materials -- and undoing any of them. The builder writes the
    records and the picture follows; the console says `scene applied as data: no compile`. New code, a new material,
    or CSG nested deeper than 8 groups still compiles (the deep CSG scene is made as before, and says why).
  - **Culling goes deeper**: every node under plain groups is skipped by its own box, where codegen skipped the top
    level only.
  - Off on a device that offers only 8 storage buffers a shader stage: the shade kernel needs a ninth for the
    scene's buffer.
  - It stays a developer's switch until the bench below says the loop is not slower (call 5: march, occlude and shade
    GPU time within 10% of codegen's).
- **A bench for that gate** (Tests > **scenedata**; `bench/scenedata.js`): every bench scene, the two optics benches
  and 32 lens assemblies, each as codegen and then as data, back to back, then the first row again.

**Fixed**
- The renderer could not take a scene with GPU buffers of its own, which no scene had until now: binding them threw
  (`resources` is write-only), the first scene's `init` was never called, the scene before was never freed, and the
  optics trace kept a freed buffer bound when the same scene was set again.
- An undo that changed only values left a codegen scene unculled until a box changed (the boxes' uniforms were put
  back to "unknown", and the page believed it had sent them).

**Checked without a GPU of the user's**: the loop's distances, materials, normals and picks equal codegen's on every
bundled scene, and culling with the same boxes gives the same field (`builder/test/scenedata.gpu.mjs`, on Dawn over a
CPU Vulkan; optional, and says so when it cannot run). None of this says how fast it is, or what it looks like.

**What to look at:**
1. Press Tests > **scenedata** (about five minutes; leave the window alone) and paste the whole report. The columns
   that decide are `march`, `occlude` and `shade` of each "as data" row against the "codegen" row above it.
2. Turn on Renderer > Developer > *Scene as data*. The scene is made again once. Then, in the Noise library or the
   optics bench: duplicate an object, delete it, drag one into another group, hide one, give one another material.
   Each should take effect at once, with no "compiling" in the status, and look as it did with the switch off.
3. With the switch on, check a pick (a click in the picture selects the right node, also after a duplicate) and the
   boxes (the toolbar's box button) on a scene with groups.

## 0.10.1 — 2026-10-03

**Added**
- **A scaling benchmark** (Tests > **scaling**; `bench/scaling.js`). It times how a sample's cost grows with the
  number of objects in the scene, which decides whether P3 needs a BVH (`docs/PERFORMANCE.md` P3, step 0).
  - The optics bench and OpticsBench2 as they are, frozen in `bench/scenes/`, and the optics bench with its culling
    off. Neither optics scene had ever been timed.
  - The optics bench's lens assembly 1, 4, 16 and 32 times. Every copy row shows the same picture: one assembly
    framed, the other copies standing behind the camera. The march tolerance and the scene's radius are the same in
    every copy row, so the count is the only thing that changes. Then 32 with culling off, and 1 again as a drift
    check.
  - A copy row measures the culling boxes of the stage and the first assembly only, and gives every copy the first
    one's box (a box is in its node's own frame). Measuring all 640 nodes on the GPU would take minutes.
  - Not in these rows: the lights' photons. The page lights only the builder's own scene with them.

**What to look at:** press Tests > **scaling** (a few minutes; leave the window alone) and paste the whole report.
The columns that decide: `march` and `occlude` across rows 4-7 (1, 4, 16, 32 copies), and `compile ms` across the
same rows. `await BENCH.scaling.view(4)` shows what the copy rows render: the same picture in each of them.

## 0.10.0 — 2026-10-03

**Measured** on the user's GTX 1080 Ti, interleaved against 6b54026, the review's code (`docs/PERFORMANCE_REVIEW.md` §10.8): shade
compiles in 38-48% less time in every benchmark scene (the Noise library 11.4 → 5.9 s); a fresh structural edit
of the Noise library with the picture rendering took 4.9-5.9 s where it took 14-18 s; a sample's JavaScript is
44-74% less; a light scene's save renders a third faster (materials, 57 → 39 ms a sample). GPU time a sample is
unchanged, except that showcase and demo now run all 24 iterations (8-13% slower) where an accident had cut them
to 10 and 14. The pictures agree with it within the tests' own spread.

**Added**
- **A pipeline cache in `lib/tinywebgpu.js`.** A compute kernel whose text this GPU has already compiled in
  this session is reused, not compiled again. That covers a scene switched back to, an undo or redo of a
  structural edit, a scene change that fails and puts the scene before back, and the studio's renderer
  building kernels the main one already has (today the few with no scene in them). The key is the kernel's
  whole text, not a hash, so one kernel can never be handed another's pipeline. It keeps at most 48 kernels,
  and 24 million characters of their text, and drops the one used longest ago first. Only the compiled
  pipeline is shared. Each renderer keeps its own uniforms and bindings.
- **The console says how many came from the cache:** `[pathtracer] compiled 'scene' in 0.0 s from the request
  (14 of 14 from the cache)`. `RT._lastCompile` carries `fromCache` and `total`.
- **The measurements stay uncached.** The benchmark's `compile ms` and `compile seq` columns, and
  `RT.profileCompile()`, compile every kernel themselves and put nothing in the cache.
- **The builder's check never enters the cache.** Since 0.9.5 it makes a shader module and no pipeline, so the
  code editor's probe on every pause in typing cannot push the live scene's kernels out.
- **A pipeline is kept only once it is known to have no error of any kind.** A kernel compiled without
  `async` is checked for internal (backend) and out-of-memory errors as well as validation ones before it
  goes in the cache, so a failed compile is tried again rather than handed out. (Today the build compiles
  with `async`, whose failures were never kept.)
- **The `setScene ms` column changes meaning.** For a scene this session has already compiled it now reads
  about 0, so it is not comparable with earlier runs.
- **The "compiling the scene" bar moves by the clock.** It counted kernels ready, and nine of the thirteen are
  ready within a second, so it jumped to 12 of 13 and sat there until the shade kernel was done. Now the
  renderer predicts the build's time from the biggest kernel's size with every call inlined
  (`lib/pathtracer/core/compileprogress.js`). Measured on the 1080 Ti over 24 kernel and scene pairs, that size
  predicted a kernel's compile within a third on average (rms 33%), shade within 26% in every scene, and small
  kernels off by up to 85%. The plain text length was off by 366% rms. The bar moves with the time against that prediction and says
  "about N s left", then "taking longer than usual" once past it. It never reaches the end before the build
  does. The rate starts at the 1080 Ti's 15.2 ms per 1000 characters and is learned again on each computer from
  its own builds (kept in the browser). A build faster than a quarter of the prediction teaches nothing: after a
  reload the browser's own cache can answer, and the Noise library then built in 0.2 s, not 6.3 s (measured on
  the 1080 Ti, headless). No one build moves the rate more than twice, so a stalled one does little harm. A build
  all from the cache shows the count as before. The console's `compiled` line gives the time from the request,
  which is the interval the prediction is of, beside the prediction. `wgslgraph.js` moved to `lib/pathtracer/core` for it.

**Changed**
- **Four kernels no longer change with the scene.** Ray generation, resolve, the light tracer's photons and
  the emitter list's collect pass declared the scene's own uniforms, though none of them reads one. So their
  text changed with every scene, and with every edit that added or removed one of the scene's parameters, and
  each change compiled them again. They now declare only the uniforms every scene has. A scene change then
  finds them in the pipeline cache, and the studio's renderer shares them with the main one.
  `check-shaders.mjs` fails if any of the four differs between two scenes.
- **The uniforms are written once a trace, then only what moves.** March, shade and occlude were handed every
  uniform (up to 457 in OpticsBench) on every wavefront iteration, and the other kernels every sample, each
  value packed one by one. Now each kernel gets the whole set at its first write in a trace. After that it
  gets only the seed, the clock, the averaging window and the last-pass flag. The bytes the GPU receives are
  the same. Recording one sample at 1280x720 took 4-25 ms before and 0.5-2.4 ms after, across the ten
  bundled scenes (measured in node on a recording device, `bench/shaderstats.mjs` JS ms; that is this
  computer's JavaScript, not a browser and not a GPU time).
- **The shade kernels hold the BSDF fewer times.** Every call is a whole copy once the compiler inlines it, so
  each evaluation now has one call site. Light tracing's connection builds the camera's lobes once and
  evaluates them once, its floor chosen at run time; the `ltEvalBsdf` helper is gone. The three lights of light
  sampling (a light's face, an emitter, the environment) each choose a direction, a density and a radiance, and
  the lobes are evaluated once after them. The bounce takes its pdf once for both of its weights. Sketch's three
  lights are the passes of a loop the compiler cannot unroll. Each light keeps its own random draws, guard,
  divisor and threshold. Copies in shade and the optics shade: makeLobes 4 → 2, lobesEval 9 → 3, lobesPdf 6 → 3,
  misWeight 5 → 3. Inlined size (`bench/shaderstats.mjs`, static, not a compile time): shade 75K smaller in
  every scene, for example the Noise library 500K → 426K, Builder demo 245K → 170K, OpticsBench 1031K → 956K.
- **The pick kernel holds the scene once instead of eight times.** The march, the capture and the six points of
  the fallback normal are the passes of one loop with one SDF call. They are the same points in the same order
  with the same arithmetic. Inlined size: Noise library 487K → 63K, OpticsBench 1610K → 203K. It compiles on the
  first click after a scene change.
- **`bench/test/copies.test.mjs` pins those counts** for every bundled and benchmark scene, in shade, the
  optics shade and pick, so a call site that comes back fails a test.
- **Saving a picture, the timeline's frames and the library's pictures keep one sample in flight.** The next
  sample is recorded while the GPU runs the one before, where each was waited for in turn. Same samples, same
  kernels, same picture. In the benchmark this took a sample from 257.6 to 225.0 ms in the Noise library and
  from 57.5 to 42.9 ms in materials (measured by the user, GTX 1080 Ti, 1280x720, 0.9.2 · e1c7aad). That was
  before the uniforms change above cut the recording, so the gain now should be smaller. A timeline frame's
  samples overlap only within the frame. The library's live tile still draws on samples 1, 2, 3, 4 and then
  every second one, but after a stop it can now take two samples to give the view back, where it took one.
  `renderFrame` still defaults to one at a time, so the benchmark's single samples are unchanged.
- **Every sample runs the full iteration budget: the worst case, `(maxbounce + 1) + ceil(maxiter / 32)`.**
  The adaptive budget is gone. Its shrink never fired when it should, because `used` reads the budget itself
  whenever one path is still going. It did fire by accident: from a fresh start with a stale reading it dropped to
  4 iterations and climbed back only to 8, which is how the benchmark's materials row ran 8, 24 and 8 iterations
  in three runs (measured by the user, GTX 1080 Ti). And it never followed a rise in the worst case: High quality
  (maxbounce 24, worst case 38) kept running 24 iterations. Now light scenes run all their iterations. At 8
  iterations, 0.32% of materials' paths were cut short; at 24, 15 paths a sample. That costs a light scene the time
  outside the GPU of the extra iterations: materials went from 53.7 to 85.6 ms a sample between 8 and 24
  iterations, before this version's uniform writes cut the recording (measured by the user, GTX 1080 Ti); not
  measured since. `budgetOverride` still pins the count. `autobudget` and `flushTolerance` still exist, so old
  scripts and the test bench's rows can set them, but they do nothing. The `budget-image` and `budget-cost` tests
  now compare a render with itself, and their notes say so. The counters are read back every frame, with
  `autobudget` off too, so the HUD's and the cost tests' `used` and `flushed` are never left over from before.

**Fixed**
- **A shadow ray in the last pass is traced to the end, not counted lit after 32 steps.** Nothing traces the
  last pass's shadow rays again, and one still marching after 32 steps was treated as unoccluded: a bright
  bias. In the Menger cubes that was 3,945 of the last pass's 6,253 shadow rays (measured by the user, GTX 1080
  Ti, the benchmark's wavefront log). The last pass now runs the occlusion test again on what is left, round after
  round, 32 steps each as on every pass, until every shadow ray is blocked, reaches its light, or runs out of
  `maxiter`: 13 rounds at the default `maxiter` 400. Only shadow rays out of `maxiter` are still counted lit, and
  the benchmark's `cut` column now counts only those. No dispatch marches further than before: a draft that marched
  the last pass up to `maxiter` steps in one dispatch was running when the user's page lost its GPU
  (`DXGI_ERROR_DEVICE_HUNG`) on a heavy scene. That was not established as the cause, but the rounds rule it out.
  The rounds come in pairs, and a heavy frame may end a submission between pairs, as it may between iterations.
  Each round costs three small dispatches, and almost always over an empty queue (not measured). The build has a
  14th kernel for them, the shadow queue's own flip.
- **A heavy frame is not cut more coarsely because the budget grew.** A frame over 250 ms is cut into submissions
  of about 150 ms, so that none nears Windows's 2 s limit. The cut assumed every iteration costs the same, and
  they do not: the first few carry nearly all the rays. More iterations, which cost almost nothing, made each one
  seem cheaper and put more of the heavy first ones in one submission. High quality's 38 iterations would have cut
  a 600 ms frame every 9 iterations instead of every 6. Now the frame's time is divided by at most 24 iterations,
  so no submission is coarser than at 24.
- **A frame of a new shape is cut every iteration until it has been timed.** The cut is sized from the last
  frame's time, so raising `maxiter` or `maxbounce`, or choosing High quality, sent the next frame, the new worst
  case at once, with the old frame's time: a fast frame's reading would have left it uncut, one submission
  several times as long (inferred in review, not seen). A frame time now counts only for frames with the same
  iterations and `maxiter` as the one it timed.
- **`check-shaders.mjs` runs its lint pass on Windows.** It started `npx` without a shell, which fails there
  (`npx` is `npx.cmd`), so the pass always said SKIPPED.
- **A structural edit no longer waits behind the live picture.** The builder's apply checked the new scene
  with the render loop still submitting frames, and only `setScene` stopped the loop and drained it. With the
  loop running, applying a scene already compiled once in the Noise library took 1.4-6.8 s, and 0.2 s with
  it paused (measured on a GTX 1080 Ti, headless Chrome). The apply now holds the loop from before its check
  until the new scene is in and the values set during the compile are replayed. Held is not paused: the loop
  stays running, the play/pause control does not change, and it draws again on its own when the apply ends,
  whether the scene compiled, was refused, or threw. Meanwhile the picture does not move. That is the check
  (9-59 ms in the Builder demo, measured with another window rendering) and then the compile, during which the loop was already stopped. For a host, `RT.hold()`
  returns the release, and holds nest (`lib/render-loop.js` `held`, `makeHolds`).
- **A frame queued behind another is no longer timed with its wait.** `R.frameMs` decides how finely a heavy
  frame is cut into submissions, so that no submission nears Windows's 2 s limit. It was timed from recording
  to done, so with two frames queued (the live loop, or a save keeping one in flight) a frame also counted the
  wait for the one before. A 200 ms frame could read over 250 ms and be cut into submissions it did not need.
  It now counts from its recording or the frame before it ending, whichever is later, and every frame is timed,
  up to four at a time. A frame left untimed past that makes the next reading too long, and a reading too long
  cuts finer, which is the safe side.
- **A light inside a CSG group is drawn and traced.** It was treated as if it were under group code, so it had
  no face in the picture and the optics trace skipped it. Its rays never showed, and nothing in the view said
  why (OpticsBench2's laser: the disc light sits in a group inside the CSG group `lensholder`). A combine moves
  nothing, so the light is now where its transforms say, as under a plain group. It is drawn after the
  combine of its outermost CSG group, through the frames of the groups between, so it is never unioned into a
  shape or cut by one. The CSG shape's own code is unchanged. A light under group code is still not drawn
  (code can move it anywhere), and the trace still skips it.
- **The Rays view says when a light is not traced, and why.** With the rays on, the RAYS group of the view's
  analysis drawer names each light the trace skips with its reason, or says there is no light to trace and
  how to add one. The rays' settings list the lights the rays start from, and the ones they do not.

**What to look at**
1. Switch scene A → B → A. The second A should come up at once, and its console line should read about
   0.0 s with `14 of 14 from the cache` (14 kernels since the shadow flip below; 13 before). The `[builder] scene applied: ... pipelines N ms` line should be
   small too.
2. Make a structural edit (add a shape), wait for it to compile, then undo and redo. Each should apply
   without a compile wait.
3. Nothing in the picture should change. A cached pipeline is the same compiled text.
4. A kernel that comes from the cache logs no compile warnings. Its first compile still logged them.
5. Nothing in the picture should change from the uniforms being written once a trace, in any scene, with
   NEE and light tracing on or off. Let a scene accumulate for a few seconds. Then drag one of the scene's
   own sliders (a material's colour) while it renders: the picture should follow at once.
6. The console should show no `Unknown uniform` error in any scene. Check with TRACE2 on too (Experimental ›
   TRACE2), which is the one other path that hands these kernels their uniforms.
7. The benchmark's `record ms` column should fall. Compare it with runs of the code before, interleaved.
8. Nothing in the picture should change from the BSDF being evaluated once. Look at light sampling with
   faces, emitters and the sky (a scene with a lamp and an emissive object, NEE on), light tracing through
   glass (caustics), and Draft and Sketch. The benchmark's `compile seq` for shade should fall.
9. Click a surface without an exact normal, such as a blended shape or a relief. The gizmo should sit on it
   and face along the surface as before. The first click after a scene change should be quicker.
10. With the picture rendering (not paused), make a structural edit in a heavy scene such as the Noise library
    (hide a node, then show it again). It should apply in about the time of its compile. The console's
    `[builder] scene applied: probe P ms, pipelines Q ms, total T ms` should have T close to P + Q, where it
    was seconds more. Afterwards the picture should go on rendering by itself and the play/pause button should
    never have changed. Do the same with a scene that does not compile (a typo in a node's code). The picture
    should keep rendering the last scene that did.
11. Save a PNG (64 samples) and export a short timeline. Each should finish sooner than in the build before, and
    the pictures should look the same, with no frame darker, brighter or noisier than its neighbours. Abort a
    save halfway: it should still stop and give the view back.
12. In the Library, rest the pointer on a tile so it renders live. It should converge as before, and the main
    view should come back when you leave the tile.
13. Save a PNG of the Noise library, then type `RT.frameMs` in the console. It should be about one sample's GPU
    time (the benchmark's `gpu ms` for that scene and size), not about twice that.
14. Choose High quality and read the iterations on the HUD's speed line (`[Nx38 it]`, or `RT.hud.iterations`
    in the console). It should read 38. 24 means the budget did not follow the worst case. At the default
    quality it should read 24 in every scene, and stay there.
15. Run the benchmark. Every row's `budgetTimed` in the JSON should be its own worst case throughout, 24 at
    the defaults. Light rows such as materials may be slower than in runs where they sat at 8 iterations.
    Compare only interleaved runs.
16. In the same run, the `cut` column should fall to about 0 in every scene, and to the `maxiter` cuts alone in
    the Menger cubes (about 1,000 at the full budget in the second run). Pictures with NEE on should look the
    same. Where a shadow is cast through a long, thin gap, it may be a touch darker than before, never brighter.
17. Open the heaviest scene you have (the Noise library, or one of your own with everything on) with NEE
    on, at High quality, and leave it rendering. The GPU must not be lost (`DXGI_ERROR_DEVICE_HUNG` in the console). `RT.hud.splitEvery`
    is how many iterations go in a submission: it should be no larger than at the default quality for the same
    scene.
18. Make a structural edit in a heavy scene (the Noise library: add a shape). The compile bar, over the view
    and in the status bar, should move steadily rather than jump near the end and wait. After a build or two
    its "about N s left" should be roughly right. Compare the console's `compiled ... in X s from the request ...
    predicted Y s`. Then reload the page on that scene and edit again: the reload's build may come from the
    browser's cache in a fraction of a second, and the edit after it should still be predicted about right.
19. Open OpticsBench2 and click Rays. The laser's rays should start at its disc light inside the lens holder,
    and the lens holder should look as it did. The picture is now lit by the laser too, and the drawer should
    say nothing under the RAYS buttons.
20. Put a light in a group with code, such as a Twist modifier, and click Rays. The RAYS group under its
    buttons should name the light and say it is not traced because it is inside group code. With no light in
    the scene at all it should say there is no light to trace. Switch the rays off and the note goes.

## 0.9.5 — 2026-10-03
*Numbered 0.9.3 on the branch it was made on (`claude/brave-tesla-q2y8za`); `main` took 0.9.3 first, for the P3
design, so it is renumbered here (CLAUDE.md, Versions).*

**Faster** (compile time; nothing in the picture should change)
- **The builder's check before a structural edit no longer builds a pipeline.** The probe that says which node
  broke a scene used to be compiled into a full pipeline and waited for, about 1.2-3.1 s before every
  structural edit and on every pause in the code editor's typing (recorded, `PERFORMANCE.md`). Its messages
  always came from the shader module alone, and that takes tens of milliseconds (measured: 27-33 ms for a
  march kernel's module on the Pascal card). It is the module alone now. A kernel only the driver refuses is
  still reported, by the build itself.
- **The shade kernel holds half as many copies of the scene.** Shading a hit asks the scene three things: its
  normal, its material and the medium beyond it. The emitter probes and the paths each asked all three in
  their own functions, and the compiler pastes the whole scene in at every call. Now each question is asked
  at one place for both. The Noise library's shade kernel holds the scene's SDF 4 times instead of 8, and its
  materials 2 times instead of 4.
  - Measured here (static): shade's inlined size falls 13-37% across the benchmark's scenes.
  - Forecast, from the Pascal card's measured rate per size: the Noise library's shade compile from 10.7 to
    about 6.7 s, Surface materials from 7.0 to about 4.7 s, materials from 2.5 to about 2.2 s.

**What to look at**
1. A structural edit in the builder: the console line `[builder] scene applied: probe .. ms, pipelines .. ms`.
   The probe should read tens of milliseconds, not seconds. A typo in a code node is still named at its node
   and line.
2. The pictures, unchanged: a glass scene (the medium beyond a surface), an emissive object with emitter photons
   on (the probes), the illuminance view, Draft mode. These Tests check themselves: `furnace`, `illuminance`,
   `emitters`, `lt`, `render-modes`, `optics-refraction`.
3. The compile, on the same card as before: `await BENCH.run(1, 25, 33)`. Read `compile ms`, `compile seq` and
   the JSON's `compileSeqEach.shade` against the earlier runs (Noise library: shade alone 10.5-12.0 s), and the
   `shade` column for its run time.

## 0.9.4 — 2026-10-03
*Made on 2026-10-02 and numbered 0.9.2 on the branch it was made on (`claude/brave-tesla-q2y8za`); `main` took 0.9.2 first, for the P3
design, so it is renumbered here (CLAUDE.md, Versions). Build stamps in measurements of the time still read `0.9.2`.*

**Added** (measurement only: nothing a render does has changed, and no picture can move)
- **A performance review**, `docs/PERFORMANCE_REVIEW.md`. It covers render and compile speed from the
  architecture down, ranks twenty-seven improvements on ease and gain, and sets them against `PERFORMANCE.md`'s
  plan.
- **Three columns in the benchmark:**
  - `gaps`: the GPU time between kernels that no kernel ran.
  - `tail ms`: the GPU time of the wavefront iterations that marched under a tenth of the first one's rays,
    from one more sample a row with a new wavefront log. The JSON carries every iteration's rays and kernel ms.
  - `compile seq`: the same 13 kernels compiled uncached one at a time, against the parallel compile beside
    it. The JSON adds each kernel's time, and what the march's text takes to validate with no pipeline made.
  - The compile rows now take about twice as long. Each row takes one sample more.
- **`await BENCH.run(1, 25, ...)`** in the console runs some of the benchmark's rows.
- **`node projects/raytracer/bench/shaderstats.mjs`** works without a GPU. For each bundled scene it prints
  each kernel's size with every call inlined, its copies of the scene, and what recording one sample asks of
  the CPU. `--bench` does the same for the benchmark's own scenes.
- **The first measured run** (the user's Pascal card) is the review's §10. It re-ranks the list and adds two
  items: one sample in flight offscreen (#24), and the shadow rays the last pass cuts short (#25).
- **Two more columns, from what that run left open:**
  - `record ms`: the JavaScript that records a sample, to its last submit.
  - `cut`: shadow rays a sample ended without a surface or their light, and so counted as lit. A new word in
    the GPU counters counts them. The JSON also keeps the iteration budget each row ran at.
  - The renderer's counters are now sized from their struct, in one place for the renderer and the optics
    trace both.
- **The second run** is the review's §10.5. The JavaScript is 6-12 ms of the 50-57 ms a sample spends outside
  the GPU; the rest is the browser's, about 1.9 ms an iteration in every scene, and some samples skip most of it.
  Cut shadow rays are a few per million at the full budget. The list gains #26, a sample cut into submissions.
- **For what that run left open:**
  - `pipelined`: ms a sample with the next one recorded while the GPU runs this one. Offscreen rendering
    (`renderFrame`) takes an `inFlight` option for it, and its loop is now a module of its own
    (`lib/pathtracer/samples.js`) with a test. Saves, the timeline and the studio keep the default, one at a time.
  - Each timed sample's wall clock and recording, in the JSON.
  - Rows 35 and 36: materials and row 1 with a submission per wavefront iteration (`R.submitEvery`, a renderer
    property for measuring, 0 = as before). Appended, so no row's number changes.
- **The third run** is the review's §10.6. One sample in flight took 13-25% off a sample (#24, measured). The
  iteration budget's drops to 8-18 iterations are, read in code, a shrink from the start state landing on the
  floor of 4 (#27, left as it is: exact or faster is the user's choice). The same kernels read 185 to 256 ms of
  GPU time over the evening, so the card drifts.
- **For the A/B the third run asks for:** `BENCH.run` takes rows in the order given, a row twice runs twice. Each
  row's JSON has the budget for every warm-up and timed sample, and the readings it started from.

**What to look at**
1. Nothing in the picture. Every render path is the one 0.9.1 had. The counter for cut shadow rays adds one
   atomic per such ray in the occlusion pass, and changes nothing it decides. The log and the timers run only
   inside the benchmark's own extra sample.
2. Optics: a trace runs and its counts read as before. It shares the counters' layout, which grew by a word.
3. A save (and its progress bar) works as before. It runs through the new sample loop, one sample at a time.
4. In the console, on the same card: `RT.autobudget = false`, then `await BENCH.run(33, 35, 33, 35, 1, 36, 1,
   36)`, then `RT.autobudget = true`. Paste the whole report back, JSON included. Each row against its pair says
   what a submission per iteration does; the repeats' spread is the card's drift.

## 0.9.3 — 2026-10-03

**Documented**
- **The scene as data: the architecture agreed** (`docs/PERFORMANCE.md` P3). A scene holds **blocks**, which are
  code and the parameters it declares, and **components**, which say which block they use and hold its values,
  a transform and a material. A component has no code and generates none. Adding, moving, regrouping or
  re-parameterising components would compile nothing; only a new block, or a block's code edited, would.
  - Editing a block's code changes every component that uses it; a variant is a duplicate of the block.
  - A scene's own blocks are in its file and can be copied to the library. A library component is components
    only; the blocks it uses go with it, and an identical block is reused rather than added again.
  - A group's code can no longer call its children; the evaluator calls a group's block before its children,
    after them, between two of them, or once per point of a list. That last kind is a loop, and gives arrays of
    components at positions from data. A large array has to become entries in a BVH, or every step near it pays
    for every copy.
  - Component parameters: a group's own values, with expressions inside it resolved on the CPU, so changing one
    compiles nothing.
  - Found in the code: a library item does not carry the scene's `functions` block, so an object whose code
    calls a helper would arrive in another scene without it (not tested).

  - **The open questions decided** (the user: "Make the calls on any decisions"), fifteen calls in P3, each with
    its reason. Among them: a library component is inserted as a copy, never a live link; the shader holds the
    blocks the scene uses, plus any compiled since it was opened; the new evaluator replaces today's generated
    code only if the bundled scenes are no more than 10% slower with it; materials are blocks; lights stay built
    in.

**What to look at:** nothing changes in the application. Read P3's *The architecture: blocks and components*,
and its calls, and say which you would decide differently.

## 0.9.2 — 2026-10-03

**Documented**
- **The scene as data, and speed for scenes of many objects** (the user: "maybe switch from the current
  code-based system (every object is a code block) to a database or array based system?"). `docs/PERFORMANCE.md`
  P3 is now a design, not a paragraph. It says what a step costs today and what grows with the number of objects,
  and what the change buys: no compile for a structural edit, exact boxes for stock shapes, no limit on scene
  size. What it does not buy by itself is speed; that comes from a BVH over the data, which it makes possible.
  - **A limit found:** every node's transform, parameters and box live in one uniform buffer of at most 64 KiB.
    Worked out from the code, not measured: about 500 single shapes at the top level, or 36 copies of the optics
    bench's lens assembly with live visibility on, fill it. Past that a scene cannot run.
  - **Worked out from the scene files:** 130 of the bundled scenes' 139 objects, and all their groups, are stock
    shapes and modifiers that could be data. The optics bench is stock throughout.
  - **An order**, each step measured before the next. It starts with two benchmark rows that do not exist yet: the
    optics bench timed, and 1 to 32 copies of its lens assembly, to see whether the march grows with the number
    of objects.

**What to look at:** nothing changes in the application. Read P3 in `docs/PERFORMANCE.md`, and say whether its
step 0, the two benchmark rows, should be built next.

## 0.9.1 — 2026-10-02

**Fixed**
- **Sun caustics in a small scene.** The sun's photons cross a square through the scene, 15 m half-size, whose
  learned map is 128 × 128 cells, each 23 cm. A 25 cm scene fit in a few cells, so even a photon aimed at the right
  cell met a 1 cm lens about one time in 500 (arithmetic on the code's numbers, not measured). The square is now
  never wider than the scene's radius: in a 25 cm scene a cell is 4 mm. The total cannot change, because the camera
  side keeps every path a photon could not have taken, whatever the square's size. Scenes with the default 400 m
  radius (every scene from before 0.9.0) keep the 15 m square exactly.
- **Light sampling of small glowing objects** (emissive materials; lights from the + menu were not affected). Light
  sampling aims at a sphere around the hits seen on the object, and that sphere was padded by a fixed 2 cm: around
  a 1 cm emitter, a sphere four times its size, most of whose cone missed it. Points within 2 cm of an emitter got no
  light sampling towards it at all. The padding is now the surface tolerance, and the search grid (also 15 m) is
  capped at the scene's radius like the photon square.
- What was learned is forgotten when the square or the grid changes size, as on a scene swap. Before, dragging the
  radius would have left the emitter grid aiming at positions from the old size.
- The bench took its light-tracing mask before the test's own scene and camera were set. That was harmless while
  the only test with a mask (`lt`) had neither.

**What to look at**
1. A small scene with a glass object in the sun, light tracing on: the caustic should be much less noisy than in
   0.9.0 after the same number of samples.
2. A small glowing object lighting its surroundings: the light around it should be cleaner.
3. Press **`small-caustic`** and **`small-emitter`** (Tests) and paste them back. Every row must hold its meanLuma
   (caustic) or its columns at 1 (emitter); `conn/photon`, `lt noise` and `seMax` say what the caps bought, against
   the rows that put the old square or the old 2 cm back.

## 0.9.0 — 2026-10-02

**Changed**
- **The environment radius is the scene's own** (the user: "I want the scene properties to contain the environment
  radius"). It is in the Scene settings (⚙ beside the scene's name), right after the unit, **in the scene's unit**,
  and it left the Environment folder, where it was a renderer setting in metres shared by every scene. It is live:
  dragging it changes the picture at once, with no compile, and is one undo step. Changing the unit relabels it and
  keeps the number, as it does for every length in the scene.
  - **Scene files are version 15.** A version 14 file's radius moves out of its environment onto the scene. A radius
    of exactly 400 m, the old default, is simply dropped, because every environment that was edited holds it. A
    scene without a radius has 400 m, whatever its unit, so every bundled scene looks as before.
- **A new scene is in centimetres, with a 25 cm radius**, and it opens with the camera close: looking at the origin
  from 4 cm, at the usual angle. Before, it kept wherever the last scene's camera was.
- **Every + shape fits a 1-unit cube** (the user: "sphere is now larger than cube ... ideally 1x1"). The sphere is
  1 across instead of 2. The capsule, torus, cone, round cone, octahedron, capped torus, link, dome, Fresnel lens,
  reflector, extrusion and revolution are smaller too, with their proportions kept. A shape already in a scene keeps
  its size, and so does an old (version 8) file.

**Added**
- **Double-click a node in the tree: the camera glides to it.** It frames the node's box and keeps the direction
  you were looking from. A group is framed whole. For a plane, the status says it has no end, and the camera stays.

**Fixed while testing**
- A double-click on a group's row did nothing: its first click redraws the tree, and the browser then sends no
  double-click event. The second click is counted instead (`tree.check` caught it).

**What to look at**
1. + New scene: ⚙ shows unit cm and environment radius (cm) 25, and the camera is close. + sphere gives a 1 cm
   sphere, about a third of the view high. The sky starts 25 cm out, so an infinite plane ends there.
2. Drag the radius below the scene's size: whatever lies beyond it vanishes at once, and Ctrl+Z brings it back.
3. The + shapes side by side: each is about 1 unit across. The modifiers were sized for the old shapes (a repeat
   spaces them 2 apart) and may look loose now.
4. Double-click tree rows: an object, a group, a plane.
5. Menger cubes and Demo look exactly as before.
- **Expected, not measured:** in a 25 cm scene the sun's caustics are probably much noisier than in a room. Its
  photons still cross a 30 m square, so most of them miss so small a scene (PLAN.md, L5).

## 0.8.0 — 2026-10-02

**Added**
- **A scale and twist per path point.** The user: "tube: scale, so change diameter per point / sweep: scale
  (x,y and both) and rotation".
  - A point is `x, y, z`, then a fillet, scale x, scale y and twist in degrees, each optional; left off they
    read 0, 1, scale x's, and 0.
  - The values change evenly along a straight and hold round a bend (the user's choice).
  - A tube reads scale x alone, as its diameter (the user's choice: round only).
  - The rounded tube stays **exact** outside: round cones along the straights, torus arcs round the bends.
  - A sweep or flat tube whose section turns or scales along a straight is a **bound**, so the march takes
    shorter steps there. How much that costs on a GPU is not measured. In shapes.test the bound is at least
    0.068 of the true distance, at worst, and its slope never above 1.
  - A path whose values are all the default is the same shader text as before.
  - A live path, or one being edited, writes its values as uniforms with no compile.
  - The scene format stays version 14. An older build refuses a file with such a point, by that point's
    number, and never reads it wrong.
- **The Points mode drags them.** At the selected path point, its section is drawn as it is swept there,
  with a second gizmo on it:
  - a sweep gets a cube for scale x and one for scale y, the dashed circle for both, and a violet arc
    about the path for its twist;
  - a tube gets the circle alone.
  - Ctrl puts a scale on 0.1 and a twist on 15°.
  - The panel at the top right shows the values, and Enter types them.
  - The panel's path text takes up to seven numbers a line.
- **A new shape, the twisted bar** (From points): a bar swept along a live path. It turns by `turn` degrees
  along its first straight, holds that round the bend, and narrows to 0.6 along the second.

**Changed**
- **A path or profile being edited, or live, is a loop in the shader**, over its slots, each read by its index.
  It used to be written out slot by slot, so a sweep's section was copied into the shader once per block. The
  light guide in Points mode (4 points, 8 spare) had its section at 51 places, and on the user's machine that
  compile took 70 s; it now has it at 5 places, however many points it has room for. The loop stops at the
  last slot in use, so the spare ones cost nothing while it renders. Compiled paths and profiles are written
  as before.
  - The loop's bound now goes through `noUnroll` (tracebasics.js), as every loop around the scene does. Its
    first bound said "at most this many slots", and the user found the compile only "a bit better". The likely
    reason (inferred, not measured) is that the compiler unrolled the loop back into a copy per slot.
  - **Measured on the user's machine**, entering Points mode, after both changes:
    - the light guide went from 70 s to 15.5 s (`compiled 'built' in 15.5 s; ready at (ms): shade 15528,
      occlude 3175, march 2978`; the builder's probe 2.3 s);
    - the twisted bar takes 12.0 s (shade 12010, occlude 2205, march 1836; probe 1.5 s).
  - Nearly all of what is left is shade, which holds about ten copies of the scene (`docs/PERFORMANCE.md`, P1).

**Fixed**
- Tint warned "code is unreachable" in the tube's function, in every kernel, when every path in the scene had
  a scale or twist.
- **A sweep through a sharp corner, with a section that does not straddle the path** (a profile beside its
  path, as the asymmetric L): just inside the face between a segment and the corner, the distance read too
  deep. In node it stepped 40 times the step across that face, so glass there could be marched through. The
  same held where a section reaches past a fillet's centre. Such a bend now counts its end faces too. With
  the section clear of the axis nothing changes, and the distance inside stays exact.

**To look at:**
1. The bent tube: in its route, give point 2 a fifth number, `0.5, -0.5, 0, 0.2, 2`. The tube should be twice
   as thick there, tapering along both straights. Check it with `rounded` 1 and 0, and as glass: no stepping
   through, no dark rims.
2. Points mode on the bent tube, point 2: drag the dashed circle out. The tube thickens there live, with no
   compile, the section's outline following it. Hold Ctrl for steps of 0.1; Escape puts it back.
3. Add › From points › **twisted bar**: a quarter turn along the first straight, held round the bend, narrowing
   along the second. Move its `turn` slider: no compile. Speckles or holes anywhere would mean the bound is too
   loose there.
4. Points mode on the twisted bar: drag a point's two cubes (scale x and y), its circle and its violet arc.
5. The frame rate on the twisted bar against the light guide (the same kind of section with no values): what
   the varying form costs.
6. ~~The light guide in Points mode: how long entering it takes now~~ -- **measured**: 15.5 s, from 70 s
   (Changed, above). Still open: the same `[pathtracer] compiled 'built' …` line for the light guide in
   Transform mode, not edited. Set beside the 15.5 s, it says whether any of that is still the path's own or
   all the scene's. Then drag a point and
   its section's handles: the picture should follow as it did once the compile was in. Whether a loop marches
   slower than the straight code did while editing is not known; the frame rate in Points mode against
   Transform says.

## 0.7.1 — 2026-10-02

**Fixed**
- **A scene that does not compile stuck the page, and every reload with it** (the user: a material that would
  not compile; a defective library material). Since 0.7.0 the page starts on your scene as it was left, and a
  material's code is in the scene while it is being typed, before it compiles. The first compile threw, and
  everything after it on the page never ran: the render loop and the autosave. So nothing done afterwards was
  kept, not even a new scene, and the next reload compiled the same scene. Before 0.7.0 the page always started
  on a bundled scene, which compiled. Now:
  - **A start whose scene does not compile** goes on with an empty scene. The status says which scene and what is
    wrong (the node and the line, as the code editor says it). The page works as usual: fix the code, or switch
    scenes; **▶ beside the scene's name** compiles it.
  - **A safe start** compiles nothing of yours: add `?safe` to the address, or it happens by itself when the last
    start never finished (closed, reloaded, or stuck while compiling, for a scene that hangs rather than fails).
    The ▶ compiles the scene when you are ready.
  - **A scene the renderer refuses after the compile check passed it** (a kernel the check does not cover) no longer
    leaves the renderer holding a scene it cannot draw, with its picture frozen: the scene before is put back and
    the status says it does not compile. The same when a project you open does not compile: the empty scene,
    not the last project's picture.
  - **"does NOT compile" now says what** in the status bar: the first line of the report (node, line, message),
    not just "see console".
  - **The library's pictures** no longer compile a part that has already failed again for each item in it (each
    a pause of the view); a part with a defective item is tried again when it changes.

**To look at:**
1. **Your stuck project**: reload. It should start on an empty scene, with the status naming the scene and the
   error, and the ▶ beside its name. Fix the material (or delete it, or switch scenes) and the picture comes back.
   If the page still sticks, open it with `?safe` (for example `index.html?safe`) and say what the console says.
2. Type a material's code so it is wrong, wait a second, reload: the same as 1, not a stuck page.
3. The library's defective material: its picture missing (with a warning in the console), the other pictures
   made, and the view not paused again and again.

## 0.7.0 — 2026-10-02

Scenes and projects, as decided by the user the same day (UI_PLAN.md section 10). No file format changed: a
project kept in the browser is a workspace, the format File › Save already wrote.

**Added**
- **Projects kept in the browser.** The project you work on is saved in the browser (IndexedDB) as it changes,
  so a **refresh comes back to it**: its scenes, the scene being worked on, the renderer's settings, every
  scene's camera, and a library item that was being edited (reopened, Save and Close over the view). The undo
  history is not kept. An edit made just before a reload is kept too (written to localStorage as the page goes).
- **File › Projects…**, the list of projects kept here: open one, **+ New project**, rename, duplicate,
  download as a workspace file, import a file, delete (it asks; no undo). Each row says its scenes, when it last
  changed, and whether it is open here or in another tab. Its foot says where they live, and offers to ask the
  browser to keep them for good.
- **A second tab on the same project works on its own copy**, saved as "<name> (copy)" once something is edited
  in it, never over the first tab's work. The switcher says "not saved yet" until then.
- **The scene switcher**, over the tree: the scene being worked on, its **+** (add to the scene: the menu the
  scene's row had) and its **⚙** (the scene's settings in Properties: name, unit, instant hide and show,
  functions), and the project's name. Its dropdown: Projects… at its head, the project's scenes (click one to
  switch; rename, duplicate, up, down, delete on hover), + New scene, and **Examples ▸**, a submenu. Nothing
  switches while a library item is edited.
- **Examples**: the bundled scenes, in the switcher's Examples submenu (and File › Open an example…). One opens as
  a copy in your project.
- **Submenus in the shell's popup menus** (`lib/shell/menu.js`), which the + and the Examples use.
- **Copy to / Move to another scene**: right-click an object, group or material in the tree. Nothing compiles in
  the scene it goes to; a move recompiles this one. One undo step.

**Changed**
- **The tree shows one scene**, the one being worked on, and **no row for the scene itself**: its Environment,
  objects and Materials are the top level, and the switcher names the scene. Clicking a row can no longer
  switch scenes. The scene row's ▶ (compile and show) went with it: a scene compiles when it changes, and when
  it is switched to. A library item's ✓ and × were on its row: they are the strip's over the view.
- **The toolbar has no New scene button**: it is in the switcher's list and the File menu. A + there beside the
  switcher's + would have meant two things.
- **A page starts on your project, not on the nine bundled scenes.** A first visit starts on one lightweight
  demo scene, *Builder demo* (5.4-6.2 s to compile on your Ampere card in PERFORMANCE.md's runs 3-4; *Material
  test* was faster, at 3.7-4.1 s, but is a test chart). `FIRST_VISIT` in `scenes/index.js` changes it.
- **Ctrl+S saves the project in the browser** at once. It used to download every scene as a file. The three
  files are under File (*… to a file*) and the toolbar's Save menu.
- **Opening a workspace file makes it a project of its own** in the list, and opens it. It used to replace
  everything open. A scene or project file still joins the project.
- **Ctrl+C / Ctrl+V go through the system clipboard**, so a copied object also pastes in another tab, another
  project, or after a reload.

**To look at:**
1. The Scene panel: the switcher over the tree, with the scene's name, its + and ⚙, and the project's name. The
   tree starts at Environment. Try the + (Shapes ▸ Primitives ▸ sphere) and the ⚙ (Properties shows the scene).
   Open the list: switch scenes, + New scene, rename (✎), up and down, delete and Ctrl+Z, Examples ▸. Say if the
   list reads well, and if the buttons that show on hover are findable.
2. Reload the page (F5) after some edits and a camera move: the same scene, contents and view should come back.
   Then the same with a library item open for editing: it should come back open, strip and all.
3. Open the page in a second tab: the switcher should say "not saved yet"; edit something there, then look at
   File › Projects… in either tab: a "(copy)" project, and the first tab's project unchanged.
4. File › Projects…: open, new, rename, duplicate, download, delete.
5. Right-click an object: Copy to and Move to another scene; then switch to it and see it there.
6. Ctrl+C on an object, Ctrl+V in another tab's tree.
7. **The first visit** (a fresh browser profile, or after clearing the site's data): Builder demo alone. Say if
   another scene should be the first one.
8. An example opens from the camera the view has, as any scene shown for the first time always has. Say if
   examples should come with a camera of their own.

## 0.6.0 — 2026-10-02

**Added**
- **Lock position and lock parameters**, per object, so a slip of the hand in edit mode cannot move or
  resize it. The user: "objects could use a 'lock position' and 'lock parameters' option that prevents
  accidental changing position/rotation or object size, scale when in edit mode".
  - **Lock position** holds the position and rotation. **Lock parameters** holds the values of the
    parameters (a box's size, a cylinder's radius, a path's or a profile's points) and the scale.
  - A group, a light and an export box can be locked too. A group's lock is its own: what is inside it
    can still be moved.
  - **In the properties panel**: two checkboxes, *lock position* and *lock parameters*, just above the
    position. The rows they hold are greyed out and cannot be changed; a vector's **+** sliders are gone
    while locked. The parameters' ✎, × and +, and the code, stay editable.
  - **In the picture**: a locked position has no arrows, squares, centre ring or arcs; locked parameters
    have no stretch cubes and no scale circle, and the **Points** button stays but is disabled (its
    tooltip says why). A press where a hidden handle would be is the camera's. A small padlock follows
    the name, and the numbers panel at the top right says what is locked.
  - **In the tree**: a lock beside the eye on every object and group. A click on an open lock locks both,
    a click on any lock opens both; a node with only one locked shows a dimmer lock.
  - Saved with the scene, and kept by a copy, a paste and a library item. A lock is never in the shader:
    locking compiles nothing. Each toggle is one undo step.
  - **Not locked**: the timeline, a script, the command palette and the Parameters panel still change a
    locked node (they are deliberate, and a timeline should not stop at a lock), and so does an undo. A
    light's own settings (luminance, colour, beam) and a group's blend are not parameters, so they stay
    editable. Dragging a locked node into another group in the tree keeps its own numbers, but it then
    sits where its new group puts it.
  - The scene file's version is unchanged: the locks are two optional fields, and a build that does not
    know them loses only the lock.

**To look at:**
1. Select a box, tick *lock position*: the arrows, squares, centre ring and arcs vanish, the cubes and the
   dashed circle stay, a padlock appears after the name, and position and rotation are greyed out in the
   panel. Try dragging where an arrow was: the camera turns, the box stays.
2. Tick *lock parameters* as well: no handles at all. On a bent tube or an extrusion, the Points button
   is greyed out.
3. The lock in the tree, beside the eye: click it on an object and check both boxes in the panel tick;
   click again and both clear. Say whether the extra column makes the tree too wide.
4. Say whether a group's lock should also hold what is inside it. It does not now.

## 0.5.0 — 2026-10-02

**Added**
- **Each chart's settings are on the chart**, in a strip along its top (`lib/pathtracer/strip.js`), no longer
  in the Analysis pane. The user: "put the controls for the chart (what it shows) into the chart itself".
  - The strip follows its rules from 2026-09-27: a value is said once, by its control; two or three choices
    are a row of short words (lin / log, steps / % / off, peak / centroid / pressed); longer lists are a
    dropdown; every control has a tooltip.
  - Controls that only apply sometimes appear when they do: log's decades, the true colour's brightness,
    Δu′v′'s target and its CCT and Duv or x and y, and ‹ (back to the whole detector) while zoomed.
  - The saves, ⧉ and ✕ are at the strip's right end.
  - The Analysis pane keeps the run bar, the data the charts are made from, and the results. Its Chart
    section, and with it the selected chart and its accent edge, are gone.
- **More than one chart of a kind**, each with its own settings (`optics/charts.js`). The user: the map's
  "shows" was one setting for every map, and they wanted to "compare 2D map of intensity and 2D map of CCT".
  - A chart's **⧉** makes another like it, opened to its right, with its settings copied. Change the one
    thing to compare.
  - An added chart is "Map 2", "Polar 2" and so on, listed in View like any panel. Its **✕** removes it.
    The first chart of each kind stays (the Analyse layout opens those six); it can only be closed.
  - The charts and every chart's settings are **kept between visits**, as the layout is. Before this, a
    chart's settings went back to the defaults on reload.
- **The profiles and the rings have their own "shows"**. They used to follow the map's. They start on the
  illuminance; *True colour* and *Colour only* are the map's alone.

**Changed**
- **The Optics menu's charts are its "New chart: …" entries only** (the six "… chart" entries are gone). Each
  opens the first chart of its kind when that is closed, and makes another when it is open.
- **On a map, a plain drag no longer zooms.** Press and hold: the point the profiles, rings and encircled
  flux are taken about goes there and follows the pointer, and the readout shows the value under it.
  **Shift-drag zooms**; double-click still goes back to the whole detector.
- What the maps are made of (the detector, area, cells, smoothing) is still one set, in the Analysis pane's
  Map folder, and so are a zoom and the point. Every map zooms together and marks the same point.

**Fixed**
- `strip.js`'s `show()` gave a control shown again `display: ''`, which stacked a segmented choice's words
  in a column. Nothing had shown one again until the map's target did. It now puts back the control's own
  display.

**To look at:**
1. Analyse layout, ▶ Run on a scene with colour (RGBW_mixer). Every chart has its strip at the top, and the
   Analysis pane has no Chart section. Say whether the strips read well at your panel widths; in a narrow
   panel they wrap onto two or three lines.
2. On the map's strip, ⧉: a **Map 2** should open to the right of the map, with the same settings. Set its
   dropdown to CCT. Point at either map: the other should mark the same place with a small circle, and each
   map's readout should give its own quantity there (lux in one, K in the other).
3. Set Map 2 to *Δu′v′ from target*: own / CCT / xy appear. Choose CCT; K and Duv fields appear. Type a CCT and
   press Enter: the map and the Δu′v′ card change.
4. Hold the left button on a map and move: the dashed cross and the **profiles should follow** the pointer
   with no zoom rectangle, and the Profiles, Rings and Encircled flux strips should say *pressed*. Say whether
   it keeps up at 256 cells; that has not been measured.
5. **Shift-drag** on a map: the rectangle, then the zoom on both maps, and ‹ in the maps' strips. Double-click
   or ‹ to go back.
6. Optics menu: only "New chart: …" entries. Close the Polar chart, then *New chart: Polar*: it should come
   back. Again: a Polar 2.
7. Reload the page: Map 2 should come back where it was, still showing CCT. Then ✕ it.

## 0.4.0 — 2026-10-02

**Added**
- **The Optics view**, a fifth Quality preset (Renderer panel › Quality › *Optics (light rays, flat
  light)*), for looking at what the optics do to the lights' light:
  - every surface is shaded by Sketch's flat light, which follows the scene's environment;
  - the rays from the builder's lights are traced through lenses, mirrors, glossy and rough-metal
    reflectors and frosted glass, show where they land, and **stop at the first diffuse surface**: no
    diffuse bounces, so no glow of bounce light around a beam;
  - **Flat light** (a row under Quality, in this view only) dims the flat shading in stops, so a beam
    weaker than the daylight still shows. It starts at -4 (a sixteenth of Sketch's), 0 is Sketch's own,
    and at -12 it is off and only the lights' light remains;
  - **Photons per Pixel** sets how many rays the lights send. It now shows whenever the lights' rays run
    (it used to hide when the sun's caustics were switched off, though it still set the lights' count);
  - not traced in this view: the sun's caustics, and light from glowing *materials* (they only glow);
    the measuring views still trace in full.
- **Bench rows**: `optics-mode` (the view against the lux arithmetic, and full against it), and two
  more pairs in `light-vs-emitter`. Both pressed on the user's Ampere card the same day: the Optics
  view's floor reads 0.994-0.999 of the closed form, full 1.02-1.14 (the light it bounces back),
  and the Draft and Optics pairs 0.995, as the full pair.

**Fixed**
- **Draft could show a light's direct light too dark on a diffuse surface**, most for a large panel
  light. Found by reading the code: the light's rays kept only their share of it for a camera path
  that, in Draft, never goes on to the light. No fast mode shares that light now. Since the fix, Draft
  reads within 0.02% of full on the bench's open floor; how dark it was before was not measured.

**To look at:**
1. A scene with a light behind a lens or in a reflector (Optics_test_3 LED, RGBW_mixer), Quality ›
   Optics: the shapes flat-lit as in Sketch, and the light's spot or beam on the surfaces it reaches,
   sharp-edged, with no bounce glow round it. The HUD's first line says OPTICS.
2. Move Flat light: towards 0 the shading gets brighter against the beam, as in Sketch; at -12 only
   the light's spots and its own face should remain. Say whether -4 is a good place for it to start.
3. A light's spot seen in a mirror or through a lens is **not** shown in this view (as in Draft). Say if
   that is something you want.
4. Draft on a scene with a large panel light: its light on the floor near it should now match
   Standard's direct light. It may have been darker before.
5. ~~Press `optics-mode` and `light-vs-emitter`~~: done, both hold (above).

## 0.3.0 — 2026-10-02

The branch after PR #38: the view's controls grouped, one Transform gizmo, and the selection's numbers in a
panel. All three were confirmed working on the user's hardware the same day. Then the Points mode on the same
gizmo, every point's legs, Ctrl to the grid in Transform, and more shapes that stretch, not yet seen.

**Added**
- **The Analyse drawer**, bottom right of the view (`lib/pathtracer/viewtools.js`). One button opens captioned
  groups:
  - **Display**: the three views and the false-colour range;
  - **Measure**: the measure tool, its clear and save greyed while there is nothing to clear or save;
  - **Rays**: the optics rays.
  Closed, its button shows a badge for whatever is still on. On the top-left strip, switches sit in outlined
  pills and menus carry a caret (`icons.js` `iconPill`, `menuButton`).
- **One Transform gizmo** in place of Move and Scale (`builder/overlay.js`):
  - the arrows, squares, centre ring and quarter arcs, as before;
  - a **cube on each of the shape's own axes** that stretches it by its own sizes, as its preset names them
    (`primitives.js` `stretch`, `builder/stretch.js`): a box's `size.x`, a cylinder's radius or height. It is
    live, held in the slider's range, and never goes through zero;
  - a dashed circle outside the arrows for uniform scale;
  - larger handles.
- **The selection's numbers** in a semi-transparent panel at the view's top right (`builder/readout.js`):
  - position, rotation, scale, the lengths as written and the measured bounds;
  - while a handle is held, what it did and the numbers it changed, in bold.
  The Points mode's numbers and its typed entry moved there from beside the point. The panel lets the mouse
  through.
- **The Points mode on the Transform gizmo** (`builder/gizmodraw.js`, one module for both; every part a switch). At
  the selected point:
  - its arrows, as before but Transform's length;
  - a **square** per pair of coordinates, which moves two and keeps the third exactly;
  - the centre ring;
  - the arcs, cubes and circle hidden until points turn and scale.
- **Every point's legs**: a switch on the view's toolbar, beside the bounding boxes', shown in Points mode. It draws
  every point's dotted steps from the one before, and the selected point's are twice as thick. Off by default,
  remembered.
- **More shapes stretch**:
  - rectangle lights (width, height) and disc lights (radius);
  - the export box (size);
  - the torus and capped torus (ring, in x and y);
  - the link (span, in y).
  The panel shows what a cube changes even when it is not marked a length.

**Changed**
- The view's first drawer group is called **Display** ("Shows" at first).
- **Ctrl in Transform** snaps a move to the grid at the node, the Points mode's (about 24 px apart on screen), not
  a fixed 0.1; a size to the same grid in the node's own units. The panel says the step.

**Removed**
- The **fast drag** switch, with the half resolution and the tenth of the photons while a handle was held. A drag
  renders at full quality; ⚡ is the way to a lighter picture.
- `pointedit.js` `placeBox`, which put the Points readout beside its point. Nothing uses it now.

**To look at:** the drawer, Transform and the panel are confirmed. New:
- **Points mode, on the bent tube:**
  - point 2's squares: drag the blue one, and z stays;
  - the legs switch at the top: every step is dotted and point 2's is thicker. Is it readable, or too busy?
- **Transform, with Ctrl:**
  - drag an arrow close up and far away: the step changes, and the panel says it.
- **New stretches:**
  - a rectangle light's two cubes: its luminance or flux follows, as set;
  - an export box's three cubes;
  - a torus wider in x and y;
  - a link longer in y.

## 0.2.0 — 2026-10-02

**Added**
- **A fifth ray colouring, "light colour × flux"** (Rays popover › colour by). Each ray is drawn in its
  light's colour, as "light colour" draws it, at a brightness proportional to the flux the ray still
  carries along that leg. The scale is linear, so where rays overlap the brightness adds up to the
  flux through there.
  - "Light colour" stays as it was: every ray at full strength, whatever it has lost.
  - The colour is the one the ray carries: its light's, times any coloured glass it has passed.
  - What dims a ray is absorption (a diffuse or metal surface's colour, tinted glass). Clear glass
    does not, because reflection or refraction is picked at random rather than split. Every ray leaves
    its light at the same strength, so a brighter light shows as more rays, not brighter ones; rays
    from a Zemax ray file start at the file's own weights.

**To look at:** show the rays over a scene with a light, a white or grey diffuse surface and a clear
lens, and switch colour by between "light colour" and "light colour × flux". In the new mode the rays
should be in the light's colour, just as bright as "light colour" up to the first diffuse or coloured
surface, and dimmer after it (a grey of 50% halves them). Through the clear lens they should not dim.
With a tinted glass, the rays after it should change colour and dim. The brightness slider should
scale both modes alike.

## 0.1.1 — 2026-10-02

**Fixed**
- **A light's rays started off its face.** A rectangle or disc light's rays were moved 20 march
  tolerances in front of the face before they were traced (`optics/kernels.js` `SOURCE_RAY`). That is
  the distance a bounce steps off a surface. In RGBW_mixer it came to 0.21 mm, off 1 mm dies whose
  lightguide begins 0.20 mm in front of them. So every ray began just inside the guide, and was drawn
  from there.
  - They now start 2 tolerances off. That is enough, because a ray leaving a flat face only gets
    farther from it.
  - They are drawn from the point on the face.
  - Bounces still step off by the full offset (`roadmap/PLAN.md`, *Thin air gaps*).

**To look at:** RGBW_mixer with the rays drawn, zoomed onto the four dies and the lightguide's entrance.
The rays should leave the LED faces, cross the 0.2 mm gap and bend at the guide's face. Before, they
started at the guide's face. In a metre scene a light's photons now start about 18 mm closer to its
face, so `light-vs-emitter` may move a little; its error bars are about as wide as that.

## 0.1.0 — 2026-10-02

The first numbered version: `main` as of PR #38 (the Points mode, live chains in slots), plus PR #39.
What was built before this point is inventoried in `FEATURES.md` with the evidence for each line; git
history has the rest.

**Added**
- **A version and its revision**, shown in the window title, Help › About, the first line of
  Help › Report, and the head of every test and benchmark result (`version.js`; the renderer's
  `installUI` takes a `build` line).
  - The revision is the commit the server's checkout is on, read from `.git` at start-up. Wherever
    `.git` is not served, only the version shows.
- **Saved files record which version wrote them**, as `app`, for example `"app": "0.1.0+1819ac6"`,
  right after their format `version`. This covers a scene, the project, the workspace and an
  exported library. Reading a file drops it, so it never enters a document, the undo history or a
  thumbnail's key.
- `roadmap/IMPORT.md`: what CAD and mesh import would take, format by format, and what optics needs.
  This is an investigation; nothing is built.

**Changed**
- The documents are reorganised: the plans are in `roadmap/` (`PLAN.md` first), the reference in
  `docs/`, and `README.md` beside this file says which is which.
  - Obsolete files are deleted, and the rest are trimmed to what is open, what is unproven, the
    decisions with their reasons, and every measurement.

**Fixed**
- Comments in `raytrace_main.js` and the renderer's `index.js` gave the old ray sizes: a Ray of 96 B,
  a Hit of 128 B, ~3.35 M rays. They are 112 B and 144 B, which gives ~2.92 M rays in the 1 GiB
  budget.

**To look at:** served from the checkout as the README says, the title bar should read
"Raytracer 0.1.0 · " followed by the commit's short hash and branch. The same line should head
Help › About, the report Help › Report copies, and any test's popup. File › Save the current scene, open
the file in a text editor, and look for `"app": "0.1.0+…"` after `"version"`. Open the file again: it
loads as before.
