# What is in this repository — every feature, and how far along it is

Written 2026-09-30 against `main` at `aeef5b9`, for deciding what this could be sold as. It is
an inventory, read from the code and from the status documents, not a plan. It covers the
raytracer and what it is built on. It was written in the RAYTRACER_WEBGPU monorepo; on 2026-10-10
the application moved into this repository of its own, and the lines about the repository itself
(the table below, sections 10, 11 and 13) were brought up to date then.

**How sure each line is.** CLAUDE.md's rule applies: know or think. Nothing below was run on a
GPU by whoever wrote it — the container has none. Every hardware status is copied from where
the user's own measurements are recorded (`docs/TESTING.md`, `PLAN.md`,
`PERFORMANCE.md`, `SURFACES.md`, `roadmap/BUILDER.md`), with the card and date where they give one.
The Node tests named here were run in the container on 2026-09-30 and all pass.
On 2026-10-27 the user went through the README's *preview* list and said every item works on their
hardware but the Zemax ray files, not yet tried; the rows it covers say **in use** with that date, their
earlier status kept after it.

| status | meaning |
|---|---|
| **verified** | a known-answer bench passed on the user's hardware |
| **in use** | the user has used it on hardware and said it works; no known-answer test |
| **built** | in the code and reachable in the UI; checked without a GPU (Node or headless tests) or not at all; **not recorded as seen on hardware** |
| **script** | in the code, reachable only from the console, a URL flag or the API |
| **planned** | in a plan document; no code found |

Several "built" entries (the shell, the library, the timeline) have code comments quoting the
user's feedback on them, so they have probably been used; the status documents just do not say
so. See *Docs that disagree* at the end.

---

## At a glance

| | what it is | open | where it stands |
|---|---|---|---|
| **ShadyTracer** | A browser application: a physically based path tracer in real light units (cd/m², lux), a scene builder over signed-distance geometry, and a non-sequential optics trace for LED and luminaire optics — far field, illuminance maps, colour — over the same scene | `app.html` | Renderer, light units and refraction **verified**; builder **in use**; the optics analysis and the measuring **in use** (2026-10-27), Zemax ray files **built** |
| **TinyWebGPU** | A single-file WebGPU micro-framework | `lib/tinywebgpu/` (submodule) | Public at `lampmaker/tinywebgpu`, MIT; 0.5.0 took in everything this application's copy had grown |
| **Shared libraries** | Application shell (docking, palette, parameters), keyframe timeline with MP4 and GIF export, property table / tree view, render loop and cost meter | `lib/` | Used by the raytracer |

About 62 000 lines of JavaScript, WGSL and HTML (vendored libraries and the toolkit's release tree
included) and 8 600 lines of documentation, weavesim not counted. Everything runs in the browser,
on the user's own GPU; there is no server.

---

## 1. The renderer — `lib/pathtracer/`

### 1.1 Engine

| feature | status | evidence |
|---|---|---|
| **Wavefront path tracer on WebGPU**: rays live in GPU buffers; march, shade and occlusion kernels; GPU-side counters drive indirect dispatch | in use | `lib/pathtracer/README.md`, `core/wavefront.js`, `core/raytrace_main.js` |
| **Signed-distance scenes**: every surface is WGSL distance code; no meshes anywhere | in use | `core/scene_api.js` (`SCENE_PRELUDE`) |
| **Embeddable component**: `createPathTracer({gpu, ctx, scene, CAMERA})`, `sample(n)`, an opt-in loop, `set`/`get` of every setting, `pick(x, y)`, `setScene`, `invalidate` | script | `lib/pathtracer/index.js`; README § *The API* |
| **Offscreen rendering** at any size: `beginOffscreen` / `renderFrame` / `grabFrame` / `endOffscreen` (the timeline's host contract) | built | `index.js` |
| **Pipelines compiled off the main thread**, so a heavy scene does not freeze the tab | in use | README § *Compile off-thread* |
| **Ray budget capped by memory** (~2.31 M rays): a sample with more rays and photons runs in batches, so every size traces one camera ray a pixel and every photon -- the size changes the resolution, never the light | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built | README § *The ray budget is capped; a sample in batches* |
| **Bounding-box culling**: each top-level object's box measured on the GPU, far objects skipped | **measured**: Noise library 250 vs 989 GPU ms/sample with boxes off (3.95×), other scenes 3–13 % (Ampere, 2026-09-30) | `builder/boxes.js`; `PERFORMANCE.md` |
| **Per-kernel GPU timing** (timestamp queries) | measured in the benchmark | `lib/render-cost.js`, `core/kerneltime.js` |

### 1.2 How light is found

| feature | status | evidence |
|---|---|---|
| BSDF sampling | verified (every bench) | |
| **Next-event estimation with MIS** toward the sun and sky | verified: unbiased and 3.8× quieter with sun and sky; `nee-split` never run | TESTING.md `nee` |
| **Light tracing for caustics**: photons from the sun through glass and mirrors, connected to the camera; where photons go is **learned** (a 128×128 map) | **verified**: the split is exact, means within 0.03 % on every row (Ampere); in the caustic region the learned map reaches equal noise ~40× sooner than without light tracing (the run after the material review) | PLAN.md *Light tracing*, *Open* item 1 |
| **Emissive surfaces as lights, nothing declared**: discovered from the paths that hit them, sampled by NEE with MIS, and sending photons along random lines (Crofton) | **verified** (Pascal, third run): every row within 0.31 % | PLAN.md *Emissive surfaces* |
| Russian roulette | verified unbiased (`rr-bias`) | TESTING.md |
| Caustics seen *through* glass or in a mirror | **the photon map** (0.60.0; **on by default since 0.61.0**, Light sources › *Seen through glass and mirrors*): photons stored where they land past glass or a mirror, gathered by the camera's rays that reach that surface through glass or a mirror, a radius shrinking every sample; in the full renderer, Draft and Optics; a collimated beam's photons stored wherever they land (0.61.0); idle where nothing is seen through glass or a mirror (0.61.0). **Seen** on the user's card (2026-10-15: "this looks really good"), its cost not measured; `sppm.test.mjs` (0.997 and 1.003 of the camera's own sum, a collimated beam 1.000 of its closed form), `sppm.gpu.mjs` (the whole renderer on lavapipe, within its error bar; the idle skip); bench `sppm` not pressed. Before it, the lens's photons (0.43.0) and the manifold connection (0.44.0), both removed in 0.61.0 | `core/sppm.js`; PLAN.md C *The photon map* |
| **Dust in the air: a haze box** (0.62.0): the air inside one box per scene scatters light -- a mean free path in metres, an albedo per channel, a Henyey-Greenstein g -- lit by light sampling (MIS) and by photons connected from the air; glass and water inside it stay clear; its values live. Draft scatters once; Sketch, the Optics view and the optics trace leave it out | **seen** on the user's hardware in several scenes (2026-10-16); **verified**: `haze` (Pascal, 0.62.2), albedo-1 dust within 0.024 % with NEE, 0.002 % without; `haze.test.mjs`, `haze.gpu.mjs` | `core/haze.js`, `builder/hazebox.js`; MEDIA.md |
| **The camera's lens**: aperture and focus (Camera popover), depth of field; a perspective camera's | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built (0.43.0), not yet seen; `lens.test.mjs`, `lens.gpu.mjs` | `core/lens.js` |
| **A light with no face seen through the lens** (a ray file, a described source): its rays that cross the lens's disc, straight or by mirrors and smooth glass, land where a real camera puts them; dark through a pinhole, as before | built (0.83.0); checked on Dawn over lavapipe (`lenslight.gpu.mjs`: a ray file's picture through the lens what its rays make, within 1 %; a described disc and its mirror image at its luminance; the wall it lights the same as through a pinhole); **not seen on hardware** | `core/lens.js` *A faceless light seen through the lens* |
| **Pick focus** (Camera popover, 2026-10-28): the popover closes, a press on the picture focuses the lens on the surface under the mouse -- the focus plane through the picked point -- following it while held, done when let go; Esc or a press elsewhere cancels | built (0.81.0); headless-checked (`focuspick.check`: the real toolbar, popover and camera, a stand-in pick; no orbit or other listener during the press); **not seen on hardware** | `lib/pathtracer/focuspick.js`, `app.html` |
| **Draft** (fast mode): a path stops at the first diffuse or glossy surface it meets, which gets the direct light from the sun, the sky and the lamps (one shadow ray, weight 1); mirrors, clear and frosted glass and near-mirror gloss are followed; light tracing as set; seek rays find lamps the camera cannot see | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built 2026-10-01; naga-compiled; `render-modes`, `draft-lamps` not pressed; **not seen on hardware** | README § *Draft, Sketch and Optics*; `core/materials_pbr.js` FAST MODES |
| **Sketch** (fast mode): the same stop, a fixed headlight / top / fill light and no shadow rays, no photons | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built 2026-10-01; **not seen on hardware** | same |
| **Viewport** (0.next): no path tracing -- one fixed ray a pixel on the distance alone, started from a cone a tile of 8 x 8, a fixed light, screen-space darkening in corners, lines along outlines and sharp edges; no noise, whole in one frame, 16 samples for the edges and then idle; glass and mirrors as paint, no shadows; also a mode to move in | built 2026-12-23; checked on Dawn over lavapipe (`viewport.gpu.mjs`: depths against closed forms, the same bits every time); **speed not measured (Tests > viewport-cost), not seen on hardware** | README § *The Viewport*; `core/viewport.js` |
| **Optics** (view mode): Sketch's flat light (dimmable in stops, or off) and the builder's lights' rays traced through lenses, mirrors and glossy reflectors to the first diffuse surface, where they show and stop; no bounce light | built 2026-10-02; **`optics-mode` holds** (Ampere: the floor's direct light 0.994-0.999 of the closed form, full above it); the picture **not yet seen** | README § *Draft, Sketch and Optics*; PLAN.md *The Optics view* |
| Draft and Optics: a light's photons keep the whole of its direct light on a diffuse surface (no MIS share with a camera path that stops there) | built 2026-10-02; **verified** (Ampere): `light-vs-emitter`'s Draft and Optics pairs 0.995, as full's; how dark Draft was before, inferred only | same |
| **Lamps only**: the view lit by the scene's own emitters, sun, sky and studio light off, the scene's environment untouched | built 2026-10-01; Node-tested (`quality.test.mjs`); `render-modes` row not pressed | `lib/pathtracer/quality.js` `effective` |
| Path guiding | removed (never shown to help) | PLAN.md |

### 1.3 Materials

| feature | status | evidence |
|---|---|---|
| One layered model: **GGX** with visible-normal sampling, **exact dielectric Fresnel** from the IOR, **Kulla–Conty** energy coupling, **multiple-scattering metal**, tables integrated on the GPU at start | **verified**: `furnace` every material to 0.04 %; `bsdf-parity` agrees | README § *Materials*; TESTING.md |
| **Anisotropy along a grain** (brushed, turned, radial), with its own tables | verified (`furnace` anisotropic rows) | SURFACES.md phases 1, 1b |
| Visible brush streaks | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built | SURFACES.md phase 1c |
| **Rough (frosted) glass** | open: read 0.959 in the furnace, explained as single-scatter loss; reads **0.944 since, unexplained** | SURFACES.md *Open* |
| **Light through frosted glass found, not stumbled on** (0.81.0): rough refraction evaluated, so light sampling aims through the face a path leaves glass by and a photon in glass connects out to the camera (over n^2) -- the full renderer only | built; **verified on Dawn over lavapipe**: `transmission.test.mjs` (value, density and draw agree), `transmission.gpu.mjs` (a slab frosted on one face reads the same with light sampling and the sun's photons on or off, 1.0014 and 1.0036 at 12x samples); **pressed on hardware** (Ampere, 2026-11-02, 86ed2ca): `furnace-beyond` 14 of 14 and `transmission-parity` 16 of 16, light sampling and the photons within 0.4 % of the camera's own paths, but for one row at 1.3 %, inside its error bar (TESTING.md); the picture not yet confirmed | README § *Materials*, *The side beyond*; DIFFUSERS.md |
| **Transmission and haze** (0.81.0): transmission how much passes, haze how much of that is diffused (ASTM D1003's haze) -- clear glass with a veil (haze 0.06), an opal diffuser, paper, a lampshade (haze 1); library *opal diffuser (50 %)*, *hazy acrylic (10 % haze)* | built; **verified on Dawn**: furnace opal 1.0010 / 0.9981 under gloss with light sampling, 1.0000 / 0.9995 without, hazy glass 0.9995 / 1.0001 at 2000 march steps; an opal and a hazy face each way round within their error bars; **pressed on hardware** (Ampere, 2026-11-02): furnace opal 1.0001 / 1.0000, hazy glass 0.99975 / 0.99974, the opal and hazy faces within 0.3 % of the camera's own paths (TESTING.md); the picture not yet confirmed | README § *Materials*; DIFFUSERS.md B1 |
| **Scatter inside a material** (0.82.0): a free path (mm) and g beside the colour depth, so a thick part is milkier than a thin one -- milky glass, a light guide's body; walked in the march, a collision a march step; library *milky glass (scatters inside)* | built; **verified on Dawn**: an index-matched slab passes what a JS walk does at depths 1, 3, 6 (within 2 error bars); milky spheres vanish in the furnace (1.0000, 0.9998); a floor lit through a milky slab, photons and the map on and off, one mean; **not seen on hardware** | README § *Materials*; DIFFUSERS.md A |
| **A beam seen inside milky glass** (0.82.0): the photon map in the volume -- photons stored where they scatter in the glass, the camera gathering where it scatters -- so a collimated beam's track shows, as a laser's in hazy acrylic | built; **verified on Dawn**: a sunlit milky slab seen side on reads 0.952 +- 0.042 of the camera's own paths; **not seen on hardware**: `volume-map` | README § *Materials*; MEDIA.md phase 2 |
| **Diffuser films as rough glass** (0.81.0): a thin sheet frosted on both faces, anisotropy for an elliptical one (up to 10:1); library *diffuser film 10° (frosted polycarbonate)*, roughness 0.36 from a walk of two rough faces | built; the walk held by `transmission.test.mjs` (10° within 0.6); **not seen on hardware** | README § *Materials*; DIFFUSERS.md |
| Glass, mirror, metal, plastic, Lambertian, emitter presets | in use | `builder/materials.js` |
| **Material code**: any material field can be WGSL (checker, stripes, grain examples ship) | in use | `builder/codegen.js` |
| **Image textures** (0.84.0; roadmap/TEXTURES.md T1): a PNG, JPEG or WebP kept in the scene by its bytes, placed by a projection in the object's pattern frame -- planar, box, triplanar, cylindrical, spherical -- with a size in mm, an offset, a turn, a wrap per axis (repeat, mirror, clamp, none), smooth or pixels, its faces; a surface's base colour, a glowing material's glow (its white at the luminance, a screen's dark glass under its black), or read by code (`sample`, `mapped`, `sampleAt`); every image of a scene in one atlas read by four loads; example *Image textures* | built; **verified on Dawn over lavapipe**: the WGSL lookup its JS twin's in every setting (`core/test/images.gpu.mjs`), the scene's getMaterial2 the twin's, codegen and as data (`builder/test/images.gpu.mjs`), a floor under a glowing checker 0.9905 +- 0.0078 and 0.9956 +- 0.0063 of under a grey of its mean against the means' 0.9943, light sampling on and off; **not seen on hardware** | `core/images.js`, `builder/images.js`; help *Materials* › *Image textures* |
| **A relief from an image texture** (0.84.0; roadmap/TEXTURES.md T4): a material's image texture as its relief -- luminance times alpha, `amplitude` mm, raised or engraved -- read planar at the image texture's own placement, smooth (a cubic B-spline of its pixels), its slope bound worked out from the pixels on import so the march never steps through; 16-bit grey PNGs read by a decoder of their own; *Image textures*' embossed plaque | built; **verified on Dawn over lavapipe**: heightAt the JS twin's to 1.1e-6 at 8 and 16 bits (`core/test/images.gpu.mjs`); rays at 12 degrees over a steep relief (bound 16, steepest 6.9) stop on it and never past its first crossing, codegen and as data, raised and engraved -- and with the bound taken out they step through (`builder/test/images.gpu.mjs`); **not seen on hardware** | `core/images.js` heightAt, `materials.js` pictureRelief |
| **Surface noise library**: value, gradient, fBm, Worley, each with its analytic gradient and a proved or measured Lipschitz bound | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; Node-tested | `core/noise.js`, `core/test/noise.test.mjs` |
| Weathering masks and mixtures (patchy rust, edge wear, dust cover, wet), bump that conserves energy, sheen, a clear coat over anything, interference films (tarnish, anodised titanium), hair | planned (SURFACES.md phases 3–9). Dichroic, beam-splitter and AR coatings are in: §3.6 | |

### 1.4 Light in physical units

| feature | status | evidence |
|---|---|---|
| **Buffers hold luminance in cd/m²; illuminance in lux** | **verified**: a white floor reads ρE/π to 0.1 % under every light and strategy (`photometry`, Pascal, third run: 0.9984–1.0001) | README § *Units*; TESTING.md |
| **The environment is code** (0.87.0): `background(dir)` in cd/m², the scene's own WGSL in the scene row's environment, edited with its errors at their own lines; what an escaped ray sees and all the light the surroundings cast. Starts: sun & sky, studio, stars, an image | built 2026-11-17; Node-tested (`sky.test.mjs`); every kernel naga-compiled with each start; **not seen on hardware** | `core/environment.js`, `core/sdf.js` THE ENVIRONMENT, `builder/sky.js` |
| **Sun & sky, physical** (0.87.0): sunlight above the air (128 klx) through Rayleigh (Hansen & Travis depths) and aerosol (Angstrom, by turbidity), scattered once in a plane-parallel atmosphere, in 16 spectral bands to RGB by CIE 1931; the disc what the air lets through. with ozone (Chappuis band, Serdyuchenko 2014, 300 DU). About 91 klx and 11.5 klx at 45°, the sun 4980 K and the zenith 9800 K (a JS copy of the code; within 60 K of the same model at every nm) | built; a JS copy held to the code's numbers; **not seen on hardware**. It replaced a sun of set illuminance and a sky normalised on the GPU to a set lux (verified on the photometry bench, Pascal, third run) | `core/environment.js` |
| **The sun as a hint** (0.87.0): a cone light sampling and the sun's photons aim at, its place and size the sun rows; the code says what is in it | built; Node-tested (`photometry.test.mjs`) | `core/sdf.js` inSunCone |
| **Light sampling from a map of the environment** (0.87.0): an equal-area map of where the environment is bright, baked on the GPU when the code or a setting changes; a third strategy beside the sun's cone and the cosine lobe, by MIS -- stars, two moons, a sun in a photograph light the scene | built; the tables and a JS mirror of the WGSL that reads them Node-tested (drawn directions match the density); **not run on a GPU** | `core/envmap.js` |
| **An image of the surroundings** (0.87.0): a Radiance `.hdr`, PNG, JPEG or WebP panorama, equirectangular, kept in the scene's file; 179 cd/m² a unit for a `.hdr`, a set white for a photograph; turned | built; the `.hdr` reader Node-tested against the darkroom's writer; **not seen on hardware** | `core/envimage.js`, `builder/images.js` |
| **The environment code's own parameters** (0.87.0): + number / + colour under the code, read by name, live in sixteen vec4 slots (`envP0..15`, no compile), animatable; renamed in the code too; the stars' five | built; Node-tested (`sky.test.mjs`: the slots, the columns typed, the refusals; `project.test.mjs`: live and undone) and in headless Chromium (`panel.check.mjs`); **not seen on hardware** | `core/environment.js` envWithParams |
| **The environment from a texture** (0.87.0): the code run once a change into an equirectangular rgba32float texture (1024, 2048 or 4096 wide, 2 × 2 a texel), read by every ray outside the sun's cone, which still asks the code | built; text Node-tested (`sky.test.mjs`); **not measured, not seen on hardware** | `core/envmap.js` ENV_CACHE_* |
| **Studio light**: a set illuminance, a top-light share, a tint -- a start of the environment's code now | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built | `core/environment.js` |
| **Scene unit** m / cm / mm; tolerances follow the scene's size automatically | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; `scale` bench not pressed | README § *The scene unit* |
| **The scene's radius** (where it stops and the sky begins) is the scene's own property, in its unit, in the Scene settings (a click on the scene's row) beside the unit -- live, no compile; it was the Environment's, in metres. A **new scene** is in cm with a 25 cm radius, seen from close by (2026-10-02) | built 2026-10-02 (0.9.0); node-tested (`model`, `photometry`, `project.test`) and headless-checked (`panel.check`); **not seen on hardware** | `model.js` envRadius, `photometry.js` envRadiusMetres, `project.js` NEW_SCENE |
| **Exposure**: EV100, GPU auto-exposure (trimmed log-mean, highlight headroom, eased), compensation, meter-and-lock | in use ("looked at on hardware") | `core/autoexposure.js` |
| **The view's white balance** (0.87.0): a temperature and tint, or taken from what the environment puts on a level white surface; Bradford, the display's alone (no reading changes), the identity at 6506 K; the environment's white on by default under the sun & sky | built; Node-tested (`sky.test.mjs`: the identity exact, a 3000 K blackbody neutral, auto from the measure); **not seen on hardware** | `core/whitebalance.js` |
| **Seven tone curves**: clip, Khronos PBR Neutral (default), AgX, AgX punchy, ACES fitted, Reinhard, Hable | in use | `rendertoscreen.js` |
| **Exact colour addition**: colours outside the Rec.709 gamut keep a negative channel; the display clips once per pixel | **verified**: three LEDs mixed to 4000 K read 3999.9 K, Δu′v′ 6e-5 (Pascal) | TESTING.md `optics-light` |
| **Every pixel carries an error bar** (standard error of its luminance), shown under the cursor | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; `error-bar` bench not pressed; Node-tested | `core/measure.js` |
| Sun position from date and place; CIE standard skies; multiple scattering in the sky | not there | |

### 1.5 Seeing and measuring light in the picture

| feature | status | evidence |
|---|---|---|
| **Three views**: photographic; **lux on surfaces** (every visible surface's illuminance, whatever its material); **luminance in cd/m²**; both measuring views in log false colour with bands and a legend | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; `illuminance`, `cosine-law`, `disc-light` benches not pressed | `lib/pathtracer/viewtools.js`; README § *The illuminance view* |
| **Measure tool**: pins that stay on the clicked surface and re-read as the picture converges; a rectangle's mean ± error, min, max, **U0**; each reading's colour as **CCT + Duv** or CIE xy, an area's **Δu′v′** spread; **CSV** | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; Node-tested | `lib/pathtracer/measure/tool.js` |
| **Measure tool's ruler** (0.68.0): points picked on surfaces with their (x, y, z) in the scene's unit, each joined to the last, each stretch's length, its Δx Δy Δz as red, green and blue legs (the Points mode's, `lib/pathtracer/legs.js`), and a line's total, Shift-click a new line, shown to the surface tolerance's digits; in the CSV. With a pin or the ruler on, a click places, a drag on a pin or a point moves it over the surfaces, and a drag elsewhere turns the view | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built 2026-10-19; Node-tested (`measure.test`) and headless-checked over a stand-in pick, camera and selection (`example.check`); **not seen on hardware** | `lib/pathtracer/measure/tool.js` |
| Point sensors and work-plane grids that are not visible surfaces | planned | PLAN.md *Next* item 2 |
| **CRI** (0.83.0): Ra, R9 and R1-R14 by CIE 13.3, from the CIE's own tables, of a light given by its spectrum (its Properties) and of what a detector received (the Spectrum chart), with DC said past 5.4e-3 | built; node-tested (`cri.test`: the CIE's fluorescent and LED illuminants against colour-science's numbers, Ra within 0.04, R9 within 0.2), headless-checked (`panel.check`, `page.check`), the detector's through the trace on lavapipe (`spectral.gpu`); `optics-spectral` **not yet pressed** | `core/cri.js`, `core/ciedata.js`, `optics/spectrum.js` |
| Glare (UGR), TM-30, PPFD, melanopic EDI | not there; TM-30 and the weighted tallies planned with spectral detectors | `roadmap/LIGHT_MODEL.md` S2 |

### 1.6 Output

| feature | status | evidence |
|---|---|---|
| **Quality presets**: Viewport (0.next), Sketch, Draft, Standard, High quality, Optics -- buttons at the top of the Render settings panel, Preview (Viewport, Sketch, Draft) and Accurate (Standard, High), with a line saying what the one in force traces or what Custom changed (0.16.0; a dropdown before); the palette (the Render settings menu until 0.63.0). On the view's toolbar (0.59.0), the preset in force named in a word, a menu of the presets, and **⚡ fast while moving** (a full picture traced as Draft, Sketch or the Viewport while the camera, a drag or a live value moves). The measuring views always trace in full | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built 2026-10-01, the buttons 2026-10-04, the toolbar's menu and ⚡ 2026-10-11 (headless, `example.check.mjs`; not seen in the page); the panel checked headless (`renderer.check.mjs`); `render-modes-cost` not pressed | `lib/pathtracer/quality.js`, `settingsui.js`, `viewtools.js` |
| **The Render settings panel in boxes** (the Renderer panel until 0.57.0) (0.16.0): Quality, Light sources, Paths and noise, Render size, and a developer's Ray marching and Diagnostics, outlined as the Analysis pane's sections; switches as checkboxes; each row's help as its tooltip | built 2026-10-04; checked headless (`renderer.check.mjs`); not seen in the page | `settingsui.js` `RENDERER_BOXES`; the boxes GUISTUFF's `PropertyTable` `boxes` (0.64.0), coloured by `lib/shell/shell.css` `--pt-box-*` |
| **The Properties panel in boxes** (0.64.0): the selection's own box (its name, join, material, position and the rows of its kind), then a box a category -- parameters, code, copies, coating, relief, environment, a light's emission, ...; the scene's animated values the first box. One look with Render settings and the Analysis pane's data: GUISTUFF's `PropertyTable` draws the boxes, in the shell's `--pt-box-*` colours | built 2026-10-17; checked headless (`properties.check.mjs`, `panel.check.mjs`); not seen in the page | `builder/panel.js` `show`, `app.html` `propsTable` |
| **Light sources, each switched**: the environment (lamps only), the caustics of the sun and glowing surfaces (`lt`), and the **lights' rays** (`lightRays`, 0.16.0: the light objects' photons, which nothing turned off before), with their photons per pixel | built 2026-10-04; the switch run through `R.trace` without a GPU (`build.test.mjs`); not seen on hardware | `raytrace_main.js` (photon sources), `core/uniforms.schema.js` |
| **Developer switch**: the settings a user has no reason to move (march, light-sampling shares, the bench's A/B switches, diagnostics) hidden behind one switch at their defaults; one line at the foot of the Quality box (0.16.0) with a count of any that are not, named in its tooltip, and a reset | built 2026-10-01, the line 2026-10-04; checked headless | `settingsui.js`; `gui.dev` in `core/uniforms.schema.js` |
| **Save a PNG** at any size up to 16384 px, 1–16384 samples, stoppable (0.85.0: Stop keeps what is rendered; it was Abort, which kept nothing); 8-bit | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built | `index.js` `installOutputUI` |
| **Develop before saving** (0.27.0): the render kept as light; EV (and a meter), tone curve, contrast, saturation, brightness -- or the false-colour scale -- on a preview, then PNGs at full size, as many as wanted from one render | built 2026-10-05; the arithmetic and the darkroom on a stand-in device (`develop.test.mjs`), the shader through naga; run headless on the user's GTX 1080 Ti by the agent that built it: Tint compiles it, an untouched develop of a 480 × 270 render equals the display's own output pixel for pixel (manual, false colour; auto exposure 4 of 518 400 values 1/255 off), the panel's Render, Meter and Save PNG ran; not yet judged by eye | `lib/pathtracer/develop.js`, `rendertoscreen.js` `develop_prog` |
| **The Darkroom** (0.79.0): Save picture as a tab beside the picture, the kept render filling it -- Fit, 100 %, 1/32 to 64 times about the cursor (wheel, drag, double-click, keys), pixels drawn square past 100 %; before and after (held, and a split line); the pixel under the cursor in cd/m²; clipping stripes; a histogram of what a save writes; Render, Develop and Save as boxes beside it; the live view held while it covers it | built 2026-10-25; the view's arithmetic (`darkroom.test.mjs`), the viewer headless over a stand-in (`darkroom.check.mjs`), the develop pass and histogram on Dawn/lavapipe (`develop.gpu.mjs`: a save byte for byte the pass before the view); seen in the page by the user 2026-10-25 ("looks great") | `lib/pathtracer/darkroom/`, `develop.js`, `rendertoscreen.js` `develop_prog`, `develop_histogram_prog`; `roadmap/DARKROOM.md` |
| **The Darkroom's render watched as it goes** (0.85.0): the render so far shown in the Darkroom after a second and then every *show every* seconds (or at once by Show now), developed by every box while it runs; Stop and keep ends it with what it has; samples raised during it render further; Save and Discard wait for its end | built 2026-11-08; the sample loop's stop, live target and copy point on fakes (`samples.test.mjs`), the darkroom's copy into the kept picture on a stand-in device (`develop.test.mjs`), the viewer's update headless (`darkroom.check.mjs`); not yet seen in the page | `lib/pathtracer/samples.js`, `index.js` `renderPicture`, `installOutputUI`, `develop.js` `update`, `darkroom/viewer.js` `update` |
| **The Darkroom's finishing tools and recipe** (0.79.0): output transfer (sRGB, gamma 2.2 or 2.4, linear), Levels, a Curves editor (master, R, G, B, luminance mode; monotone cubics), lift/gamma/gain colour wheels as an ASC CDL, a vignette on the light, grain fixed to the picture's pixels, dither for 8-bit files; undo and redo (Ctrl+Z in the Darkroom), copy and paste, presets in this browser, settings read back from a saved PNG | built 2026-10-25; the arithmetic (`curves.test.mjs`, `grade.test.mjs`, `recipe.test.mjs`), each stage's WGSL against it and an untouched develop still the display's bytes on Dawn/lavapipe (`develop.gpu.mjs`), the curves editor and wheels headless (`darkroomtools.check.mjs`); not yet seen in the page | `lib/pathtracer/darkroom/curves.js`, `curveeditor.js`, `wheels.js`, `recipe.js`, `grade.js` |
| **The Darkroom's light tools** (0.79.0): before the tone curve -- white balance (temperature and tint by Bradford to D65, an eyedropper), a spot meter, channel gains, a tone equaliser (8 bands, -7 EV to white, in stops), saturation, vibrance and hue in Oklab; a new curve, Hable adjustable (white, toe, shoulder); boxes in the order the picture is made, each with a Reset; untouched, the display's own function | built 2026-10-25; the arithmetic (`grade.test.mjs`), each stage's WGSL against it and the new path at identity byte for byte the display's on Dawn/lavapipe (`develop.gpu.mjs`), the picks headless (`darkroom.check.mjs`); not yet seen in the page | `lib/pathtracer/darkroom/grade.js`, `rendertoscreen.js` `developPixel` |
| **Export from the Darkroom** (0.79.0): the developed picture as PNG 8 or 16 bits, JPEG, WebP; the light itself as OpenEXR (absolute cd/m² float32 by default, or exposed and half; Rec.709 chromaticities, whiteLuminance, ZIP), Radiance HDR (cd/m² ÷ 179, Rec.709 primaries) and PFM; a lux render saved as lux; the build and settings in the PNG's and EXR's text; read back in 16 MB strips | built 2026-10-25; each writer against a reader written from its specification and against ffmpeg (`export.test.mjs`), the strips and the 16-bit path on Dawn/lavapipe (`develop.gpu.mjs`); not yet seen in the page | `lib/pathtracer/darkroom/export/`, `develop.js` `lightRows`, `developedRows` |
| Video | see §6 | |

---

## 2. The scene builder — `builder/`

Core editing is **in use** (PLAN.md *The scene builder* records the core as "confirmed working by the
user on real hardware"). What PLAN.md or BUILDER.md marks unconfirmed is marked **built**.

| feature | status | evidence |
|---|---|---|
| **Scenes as documents**: groups and objects under a root, a material list, an environment, a WGSL functions block; format version 23, every older version upgraded on load; every problem listed on a failed load, nothing half-loaded | in use | `model.js` |
| **Projects of several scenes**; the tree shows the one being worked on, **its row the root** (a click shows its settings, its + in the + column; 0.26.0); **a click on any row selects it, only its chevron folds it** (0.26.0); **over it, one line for the project and a card per scene** (0.63.0, mockup H C′): its last picture (taken from the live one once settled, `RT.thumbnail`) and how long it took to open; a click shows it in Properties without compiling, ▶ or a double-click opens it, ⋯ duplicates (another beside it, staying), exports, deletes, a drag reorders, a tree row dropped on it is copied there (Shift: moved); ＋ an empty scene, a copy, an example; the ▶ of a scene not compiled on its card. **Undo of a change to the list of scenes stays on the scene being worked on** (0.63.0). Undo / Redo on the menu bar. A row's right-click **Copy to / Move to** another scene, compiling nothing there (2026-10-02; until then every scene was a row of the tree, and touching one switched and compiled) | built 2026-10-02, the root row 2026-10-05, the cards 2026-10-17; node-tested (`tree.test`, `scenestrip.test`, `project.test`) and headless-checked (`workspace/test/projects.check`); **not seen on hardware**, the cards' pictures least of all | `project.js`, `tree.js`, `scenestrip.js`, `toolbar.js`, `workspace/scenepics.js` |
| **Twenty-six shapes** (15 primitives, 6 optics, 5 from points), each an editable code node from the start; the first ten sphere, box, cylinder, capsule, torus, cone, **lens** (diameter, thickness, two signed radii), rectangle, disc, plane, the rest in the rows below; or blank WGSL | built ("one kind of object", not confirmed) | `primitives.js` |
| **Shapes from points**: a **profile** parameter -- an outline, one point a line, `x, y` and a fillet radius to round a corner -- that a node's code turns into a shape with `extrude(outline, p, height)` or `revolve(outline, p)`; edges and fillet arcs, the distance exact both sides; presets extrusion, revolution, **Fresnel lens** | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; node-tested and panel-checked, not confirmed | `core/shapes.js` (profilePieces), `codegen.js`, `panel.js`, `core/test/shapes.test.mjs` |
| **Sweeps along a path**: a **path** parameter -- an open line, one point a line, `x, y, z` and a fillet radius to round a corner (none: a sharp one), and since 2026-10-02 the section's scale and twist there (the row below) -- along which a node's code sweeps a tube, `tube(route, p, radius, rounded)` with rounded or flat ends, or a profile, `sweep(route, outline, p)`; segments and fillet arcs, the cross-section carried without twisting; outside exact at any bend however tight, inside never too deep (no faces inside at the joints); presets **bent tube**, **light guide** | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; node-tested and panel-checked, not confirmed | `core/shapes.js` (pathPieces, pathWGSL), `codegen.js`, `panel.js`, `core/test/shapes.test.mjs` |
| **Live paths**: a path's points may be expressions of the object's parameters (`rise`, `-w/2`, `corner.x`); a **live** path's pieces are uniforms, so a slider on such a parameter -- or a typed edit -- moves it with no compile, unless it is given more points than it has room for (since 2026-10-02 the chain is slots, each on or off: a corner made straight, a point taken away, is written); a value that makes it unsound draws nothing and the editor says why; untick live to compile its numbers in. The bent tube preset is live, with a `rise` | built; node-tested (the live text equals the compiled one, an update equals a fresh compile) and panel-checked; **confirmed working on hardware by the user, 2026-10-02** | `builder/expr.js`, `codegen.js` (livePointsUpdate), `demo.js` (liveValue), `panel.js` |
| **Live profiles**: the same for a profile -- its outline's points may name the object's parameters, and a **live** profile (listed on its object) changes extrude, revolve and a sweep's cross-section with no compile, unless it is given more points than it has room for (a fillet appearing or going is written, into its slot, since 2026-10-02); a corner turning concave or a point leaving the axis is written live | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; node-tested (the live outline equals the compiled one, an update equals a fresh compile) and panel-checked, not confirmed | `builder/expr.js`, `model.js` (liveProfiles), `codegen.js` (profileUniformDecls, livePointsUpdate), `panel.js` |
| **Points drawn in the picture**: the overlay's **Points** mode, beside Transform (Move and Scale until 2026-10-02), for an object with a path or a profile -- its points as dots numbered as the text box numbers them, the curve as the shader is given it (red, with the reason, when it is not sound), an arrow per coordinate along the object's own axes (none along one written as an expression), a diamond that sets a corner's fillet and stops at the largest that fits, dotted legs and a readout to the point before; a coordinate written as a parameter's name moves that parameter, within its slider's range; Delete, Insert or +, Enter to type a point's entries as written; Ctrl snaps to the grid shown; a profile's **plane** button looks square at its plane (orthographic, with a grid) and back. A path or profile is compiled live while it is edited, with room for 8 points more, so a drag, a point put in or taken out, compiles nothing; and back when the mode is left | built 2026-10-02; node-tested (`pointedit.test`) and headless-checked over the real builder and camera (`points.check`); **confirmed working on hardware by the user, 2026-10-02** ("pretty sweet"; the slots: "works, adding points is fast now") | `builder/pointedit.js`, `pointsmode.js`, `overlay.js`; `codegen.js` (forceLive), `demo.js` (editPoints) |
| **Every + shape fits a 1-unit cube** (2026-10-02: the sphere was 2 across, the cube 1): sphere, capsule, torus, cone, round cone, octahedron, capped torus, link, dome, Fresnel lens, reflector, extrusion and revolution made smaller, their proportions kept; old files keep their sizes | built 2026-10-02 (0.9.0); node-tested (`model`, `codegen.test`), **not seen** | `primitives.js` (SIZES) |
| **Double-click a node in the tree**: the camera glides to it -- its box framed, the viewing direction kept (2026-10-02) | built 2026-10-02 (0.9.0); node-tested (`focus.test`, through the real camera) and headless-checked (`tree.check`); **not seen on hardware** | `builder/focus.js`, `tree.js`, `app.html` focusOn |
| **Each scene its own view and tolerance** (0.66.0): the camera (every setting, its lens too) and the exposure (every setting) saved in the scene's file, written as they change, put back whole on a switch -- nothing left from the scene before; also in the scene row's Properties as two folders, where a value is flagged for the Timeline. The surface tolerance is the scene's (its Properties, in its unit), the optics trace's too. Old projects read into it | built 2026-10-17; node-tested (`model`, `project`, `store`, `scenes`, `animate`), headless-checked (`panel.check`, `projects.check`, `edit.check`); **not seen on hardware** | `builder/model.js` VIEW, `demo.js` keepView, `project.js` adoptViews, `panel.js` cameraFolder |
| **A scale and twist per path point** (2026-10-02): after a point's fillet, its cross-section's **scale x, scale y and twist** in degrees (left off: 1, scale x's, 0), changing evenly along a straight and held round a bend; a tube reads scale x alone, its diameter. The rounded tube stays exact outside (round cones); a sweep or flat tube whose section changes along a straight is a bound (shorter march steps there). A path whose values are all the default is the shader text it was; a live or edited one writes its values as uniforms. In the **Points** mode, the selected point's section is drawn with its own gizmo -- a sweep's cubes for scale x and y, its circle for both, an arc for the twist; a tube's circle -- Ctrl on 0.1 and 15°, typed entry and the panel take them. Preset **twisted bar** | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built 2026-10-02; node-tested (`shapes.test`: slope never over 1, never too large or too deep against the slices, the rounded tube exact; `codegen.test`, `pointedit.test`, `project.test`) and headless-checked (`points.check`, `panel.check`); **not seen on hardware**; its cost per frame not measured | `core/shapes.js` (pdCone, swSegLocalV, swSegFoldV, pathWGSL vary), `codegen.js`, `pointedit.js`, `pointsmode.js`, `gizmodraw.js` |
| **Shapes in groups**: the + menu's Shapes is Primitives, Optics and From points, and the library tags each built-in shape with its group; the **pyramid** a rectangular base and top (base x, y; top x, y; height: an apex or a frustum), the **prism** a regular polygon whose number of sides is a live slider | built; node-tested, not confirmed | `primitives.js` (SHAPE_GROUPS), `tree.js`, `library/store.js`, `core/shapes.js` (Nfrustum, Nprism) |
| **Eight more shapes**, each normal its distance's gradient: round cone, pyramid, octahedron, capped torus, link, tube, **dome** (base on z = 0), **parabolic reflector** (focus at the node's origin); every distance exact or a stated bound, never too large inside | built; node-tested, not confirmed | `core/shapes.js`, `primitives.js`, `core/test/shapes.test.mjs` |
| **Aspheric lens** (2026-10-04): two even-asphere faces -- radius, conic constant, a4 to a10 each -- a rim; it starts as a condenser exact on axis (a hyperboloid of k = -n^2 over a flat face). Its distance a bound both sides, from the steepest the faces can be inside the aperture; its normal exact. Its a's typed from a datasheet, shown in their own digits | built 2026-10-04 (0.13.0); node-tested (`shapes.test`: never too large, any parameters, and 40 rays from the condenser's focus leaving parallel to 1e-9), naga-compiled, panel-checked; **not seen on hardware**; its cost per frame not measured | `core/shapes.js` (Nasphere), `primitives.js`, `panel.js` |
| **Booleans per child**: each child of a group joins what is above it by union, subtract or intersect, with the group's smooth blend or its own (format version 14; version 10 files compile to exactly the shader they did) | in use (confirmed 2026-09-30) | `codegen.js`, `builder/test/fixtures/csg-v10` |
| **A group's material** (format version 23, 0.76.0): a group gives one material to every object in it, over their own, the nearest group's winning; an object with *own material* keeps its own, as a child's own blend; resolved before codegen, so the shader is the one of each object given that material itself | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; node- and headless-tested, **not seen on hardware** | `model.js` wornMaterial, `builder/test/model.test.mjs`, `scenedata.test.mjs`, `panel.check.mjs`, `drop.check.mjs` |
| **Joins in the tree, and a group's recipe**: a clickable ∪ / − / ∩ per child, the group's row as `a ∪ b ∪ c − d`; a recipe (`union a, b, c` / `subtract d`) typed, checked at its lines, applied as one undo step | built; headless-tested, not confirmed | `tree.js`, `recipe.js`, `builder/test/tree.check.mjs`, `recipe.test.mjs` |
| **Nine modifiers** (groups whose code wraps their children): twist, bend, repeat, mirror, **circular array** (0.77.0), round, shell, displace, **noise relief** | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built ("group code", not confirmed) | `modifiers.js` |
| **Write any node in WGSL**, with typed parameters (number, vector, colour; live or compile-time; ranges; length in the scene unit); errors come back **at the user's own line and column** 500 ms after typing stops | in use | `emit.js`, `validate.js`, `panel.js` |
| **Live vs structural edits**: parameters, transforms, blends and material values are uniforms (no recompile); structure recompiles | in use | PLAN.md |
| **In-picture editing**: GPU picking; move arrows, plane squares, a screen-plane ring, rotation arcs; uniform scale; local axes; Ctrl snaps; Esc cancels (a drag at full quality: the half resolution while dragging, and its switch, removed 2026-10-02) | in use (click-selection depth rules built) | `overlay.js`, `gizmo.js`, `selection.js` |
| **The Points mode with the Transform gizmo** (2026-10-02): at the selected point, the gizmo's arrows, plane squares (a square moves two coordinates, the third exactly kept) and centre ring, drawn by the one module the Transform mode uses (`gizmodraw.js`), its arcs, cubes and circle hidden; **every point's legs** (the dotted steps from the point before) behind a switch on the view's toolbar, the selected point's twice as thick | built 2026-10-02; node-tested (`pointedit.test`) and headless-checked (`points.check`); **confirmed working on hardware by the user, 2026-10-02** ("works") | `builder/gizmodraw.js`, `pointsmode.js`, `pointedit.js` |
| **The numbers in a panel** at the view's top right (2026-10-02): the selection's position, rotation, scale, its lengths as written and its measured bounds (≈, along its own axes, times every scale above it), in the scene's unit; while a handle is held what it did and the numbers it changed in bold; over a stretch cube what it would change. The Points mode's point numbers and its typed entry are in the same panel. It lets the mouse through, and sits below the library's strip | built 2026-10-02; node-tested (`readout.test`) and headless-checked (`transform.check`, `points.check`); **confirmed working on hardware by the user, 2026-10-02** | `builder/readout.js`, `overlay.js`, `pointsmode.js` |
| **More stretches, Ctrl to the grid** (2026-10-02): a stretch cube on rectangle lights (width, height), disc lights (radius), the export box (size), the torus and capped torus (ring, in x and y) and the link (span, in y) -- left out where it would be forced (a round tube's thickness, the reflector, the shapes from points); the panel shows what a cube changes. Ctrl snaps a move and a size to the grid at the node (the Points mode's), and the panel says the step | built 2026-10-02; node-tested (`stretch.test`, `readout.test`) and headless-checked (`transform.check`); **confirmed working on hardware by the user, 2026-10-02** ("works") | `builder/stretch.js`, `lights.js`, `exportbox.js`, `primitives.js`, `overlay.js` |
| **One Transform gizmo** (2026-10-02): Move and Scale as one mode, every handle at once -- the arrows, squares, centre and arcs, a **stretch cube** on each of the shape's own axes, and a dashed circle outside them for uniform scale; the handles larger (arrows 110 px, grab 11). A cube stretches the shape by its **own sizes** -- a box's `size.x`, a cylinder's radius or height, a pyramid's base and top -- as its preset names them (`stretch`), live, in the slider's range, Ctrl to the grid; a sphere, a torus, a group or code of one's own get the circle only | built 2026-10-02; node-tested (`stretch.test`) and headless-checked over the real builder and camera (`transform.check`); **confirmed working on hardware by the user, 2026-10-02** | `builder/overlay.js`, `stretch.js`, `gizmo.js`, `primitives.js` |
| **Lock position, lock parameters** (2026-10-02): per node (an object, a group, a light, an export box), saved with the scene. Position locks the position and rotation, parameters lock the parameters' values (sizes, a path's or profile's points) and the scale. In the picture a lock's handles are not drawn, the Points mode is offered but disabled, and a padlock follows the name; in the properties panel two checkboxes above the position, and the rows they hold disabled; in the tree a lock beside the eye (a click locks or opens both). Against the hand only: the timeline, a script and an undo still change a locked node | built 2026-10-02; node-tested (`model.test`, `tree.test`, `readout.test`) and headless-checked (`transform.check`, `points.check`, `panel.check`, `tree.check`); **not seen on hardware** | `builder/model.js`, `overlay.js`, `panel.js`, `tree.js`, `readout.js` |
| **Undo / redo** across the whole project: 100 steps, edits coalesced | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built | `history.js` |
| **Clipboard**: copy, paste, duplicate nodes and materials, across scenes -- and through the system clipboard, so across tabs, projects and reloads (2026-10-02) | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; the system clipboard headless-checked | `tree.js` |
| **Instant hide/show** without a recompile | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built | `model.js` `liveVisibility` |
| **Files**: Export ▸ a scene, the project (the workspace format: every scene, its view, the renderer settings), a 3D print; Import from file…, Ctrl O or a file dropped on the page -- a scene file joins the project, a project or workspace file asks: a project of its own, or its scenes added here (0.63.0); a refused file names its first problem in the status bar and all of them in the console | in use (the asking: built 0.63.0, headless-checked in `projects.check`) | `filemenu.js`, `app.html` openText, `project.js` |
| **Projects kept in the browser** (2026-10-02): the project being worked on saved in IndexedDB as it changes -- its scenes, the scene worked on, the renderer's settings, every scene's camera, a library item being edited -- so a reload comes back to it (not the undo history); the **Project panel** (0.63.0; a dialog until then; the project's name over the tree, or File › Projects…, opens it as a tab beside the picture) lists them: open, new, rename, duplicate, download, delete (asks), with this project's scenes and the examples; **File** is five rows (New project, Projects…, Import from file… -- a project file asks: a project of its own, or its scenes here -- Export ▸, Save picture…), no Save: the status bar says it is saved; a **second tab** on a project works on its own copy, kept once it is edited (Web Locks); one that cannot be read is kept as it was; Ctrl+S writes at once | built 2026-10-02; node-tested (`workspace/test/store.test`) and headless-checked over real IndexedDB and locks (`projects.check`); **not seen on hardware** | `workspace/` |
| **STEP and STL import as shapes** (0.73.0, 2026-10-21): File › Import from file… or a dropped `.step`, `.stp` or `.stl`; each solid becomes a group of the builder's own presets (box, cylinder, sphere, torus, and a cone and a rounded rectangle's prism with their own normals) joined by union, intersect and subtract -- a formula over its faces' half-spaces with separators where a curved surface's faces end, minimised, no seam inside and no skin over an opening, a lower bound on the distance. STEP read by our own reader (units, assemblies' placements, products' names); an STL from CAD fitted back to its planes, cylinders, cones, spheres and tori first. Converted in a Worker, pasted as one undo step in the scene's unit, the scene's default material, standing on z = 0 where it is pasted (the file's axes kept). A B-spline face, an open mesh or a scan (over 400 faces) refused by name, with why. The example Imported parts; Tests › imported | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; node-tested against OpenCascade's own classification of its own parts (`import/test/step.test`, `stl.test`, `csg.test`, `import.test`: 21,000 points, the user's own Onshape file among them, and an assembly, every one agreeing, the scene document as the shader computes it too; each STL giving back its STEP's surfaces; the user's Onshape part, 44 shapes in 29 groups, now 7 in 2; `import.gpu.mjs`: each part marched on Dawn against its formula); compiled by check-shaders with naga; **not seen on hardware**, no render time measured | `import/`, `bench/imported.js`, `roadmap/IMPORT.md` section 11 |
| Mesh import (OBJ, PLY, 3MF, glTF) or CAD import (IGES), freeform faces and scans | **not there**; the routes in `roadmap/IMPORT.md` (sections 2-5, 2026-10-02) and what is next (section 11.5) | |
| Ellipsoid, polar repeat, smoother blend profiles | planned | `roadmap/BUILDER.md` |

---

## 3. Optics — `lib/pathtracer/optics/`, `optics/`

A **non-sequential Monte Carlo trace** over the same scene, march and materials the picture uses,
so the numbers and the picture cannot disagree. Rays are weighted, never killed; tallies are exact
integer fixed-point, and **emitted = escaped + lost + absorbed** balances to zero. A run is split
into batches, so **every number carries a standard error**. Target: LED and luminaire optics.

### 3.1 Sources

| feature | status | evidence |
|---|---|---|
| **Light objects** in the builder, as many as wanted, placed with the handles: **rectangle**, **disc**, **Zemax ray file** | **in use** for the rectangle and the disc (the Zemax ray file not yet tried): the user said it works on their hardware, 2026-10-27 -- before that: built (the merge that made them objects was not seen on a GPU when made; the `light-vs-emitter` presses have rendered disc lights since) | `builder/lights.js`; PLAN.md *Every light is defined in the builder* |
| **Distribution**: Lambertian / cosⁿ, uniform cone, collimated; any of them limited to a cone | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; sampling Node-tested against closed forms | `optics/kernels.js`, `optics/test/optics.test.mjs` |
| **Amount**: flux in **lm** or luminance in **cd/m²**, the other derived | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built | `builder/sources.js` |
| **Colour** as RGB, **CCT + Duv**, or **CIE xy**, carried exactly | **verified** (`optics-colour`, Pascal: single lights exact to 1e-8) | `core/colorimetry.js` |
| **Colour by spectrum** (0.83.0): a blackbody, Gaussian peaks (an LED's die, a phosphor's hump) or a measured table from a CSV, coloured by the CIE's own 1931 table at 1 nm and carried as its exact chromaticity; its luminous efficacy of radiation said; presets (blackbodies, illuminant A, single-colour LEDs, a white LED at 3990 K); a Zemax file with a wavelength a ray (format 2) coloured by its rays | built; Node-tested (`spd.test`: illuminant A's xy within 2e-5, the table's sums; `model.test`), headless-checked (`panel.check`); `optics-colour` has two rows of spectral lights, **not yet pressed**; traced as that colour, not by wavelength (S2) | `core/spd.js`, `core/cie1931.js`, `builder/lights.js`, `roadmap/LIGHT_MODEL.md` S1 |
| **Transparent or opaque, one- or two-sided, the index it emits into** (an LED die inside silicone) | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built | `builder/lights.js` |
| **Optics sources light the rendered picture** at their real brightness (the lens's spot on a screen, readable in lux) | **verified** (`optics-light`, Pascal: lux within error, hue error 1e-7) | PLAN.md |
| Point source | script (the benches use it) | `optics/sources.js` |
| Glowing geometry as an optics source; "set lumens" on it | planned | PLAN.md phase 4 |
| IES / EULUMDAT as a source | planned | PLAN.md phase 6 |
| Watts, radiometric units | not there: watts are taken as lumens | `optics/README.md` |

### 3.2 Zemax / OSRAM ray files

| feature | status | evidence |
|---|---|---|
| **Read Zemax OpticStudio binary source files** (.DAT): flux-only and spectral records, m / in / cm / ft / mm, the file's own placement; refused with the numbers if malformed | built; Node round-trip test; the real OSRAM sample's checks skip here (file absent) | `optics/zemax.js` |
| **A spectral ray file's rays in their own colours** (0.83.0): in the picture each ray of a file with a wavelength a ray lights what it reaches in that wavelength's exact colour and refracts at its own index; a coating meets any ray with its own wavelength at that wavelength exactly; lm and W files, a ray the eye cannot see carrying nothing | built; Node-tested (`optics.test.mjs`: the colours add up to the file's own); checked on Dawn over lavapipe (`lenslight.gpu.mjs`, `coating.gpu.mjs`); **not seen on hardware** | `optics/kernels.js` RAY_COLOUR, `optics/sources.js` RAY COLOURS |
| **A ray file's colour chosen** (0.83.0): from the file (its default), at its header's wavelength (outside what the eye sees, no light in the picture), or a rectangle's four ways | built; Node-tested (`optics.test.mjs`, `model.test.mjs`); headless-checked (`panel.check.mjs`); checked on Dawn over lavapipe (`lenslight.gpu.mjs`: 854 nm chosen, exactly 0); **not seen on hardware** | `optics/sources.js` rayFileColour, `builder/lights.js` |
| Kept in the browser (IndexedDB) by name, so a reload keeps it | built | `optics/rayfiles.js` |
| Limits: the rotation convention is unverified; the wavelength is read and discarded; rays are resampled with replacement | stated in the code | |
| Writing ray files | script (test only) | `zemax.js` `writeZemax` |
| LightTools, TracePro, Radiant, TM-25 ray files | not there | |

### 3.3 The trace and what it counts

| feature | status | evidence |
|---|---|---|
| **Detector** and **ray limiter** material types (a limiter is invisible in the picture: a cross-section of a beam) | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built. **Moved (0.83.0)**: an object's optics role now, not a material's type -- the next row | `builder/model.js` `MATERIAL_TYPES` |
| **Detector** and **ray limiter** as an **object's role** (0.83.0): its Optics-Analysis box, each object its own detector (by its tag, a live change), a limiter a compile; shown with the scene's **optics analysis** feature, which also offers the rays overlay and the lux and luminance views; older files' detector materials become roles, analysis on | **built, NOT yet seen**: `model.test`, `codegen.test`, `hazebox.test`; check-shaders | `builder/model.js` `OPTICS_ROLES`, `lib/pathtracer/optics/kernels.js` `optIsDetectorTag` |
| **Totals**: emitted, escaped, absorbed, on detectors, lost; per object and per material: arriving, absorbed, hits — each ± standard error | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built | `optics/page.js` |
| **Refraction, Fresnel, total internal reflection** | **verified** (`optics-refraction`, Pascal, 400 k rays a row): slab at 0/45/70° within 2 SE, TIR exact, glass ball 0.9997, wedge exit angle to 2e-6°, balance 0 | TESTING.md |
| Energy balance, absorbing and reflecting floors, integrating sphere | `optics-balance` pressed (0.77.0): all but the integrating sphere pass, whose scene was a solid ball; the hollow shell (0.78.0) not yet pressed | TESTING.md |
| **Rays drawn over the picture**, live while objects move: up to 20 000 rays, coloured by remaining flux, step, plain or the light's colour; an **optical-path-length slider** that sweeps the light through the system | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built | `optics/paths.js` |
| **Live analysis**: the analysis again and again, every chart, card and total following each edit; with **Σ** the rounds adding up while nothing changes (starting over when the picture does), without it each round on its own, to compare; one readback a round; the ray count a number times × 1 … × 10M | built 2026-10-04 (0.11.0, 0.12.0, Σ 0.14.0); **confirmed working by the user** (tracing and analysis, 2026-10-04); headless-checked over a stand-in (`page.check.mjs`), the readback and what is drawn Node-tested on recording devices (`readback.test.mjs`, `drawn.test.mjs`); a round was 1.4 s with the picture running and 0.2 s without it before 0.12.0 (measured by the user); since, **not measured** | `optics/page.js`, `optics/index.js` (publish) |
| Ray filters (by source position, direction, fate) | planned | PLAN.md |

### 3.4 Far field — luminous intensity

| feature | status | evidence |
|---|---|---|
| **Type C (C, γ) grid**, fed by escaping rays or by one detector; γ from 0.25°, C from 1° | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; `optics-farfield` not pressed; binning mirrored and Node-tested | `optics/farfield.js` |
| **Intensity in cd or cd/klm**, with an error per bin; rotational-symmetry pooling | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; Node-tested (Lambertian I₀ = Φ/π to 1e-4) | |
| **Beam angle (50 %) and field angle (10 %)** per C plane, **I max**, **optical efficiency**, **zonal flux** (0–30, 0–60, 0–90, 90–180°) | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; Node-tested | |
| **Polar diagram** (up to 9 C planes, linear or log, ±1 SE band) and **I–γ chart** (auto-zoom to narrow beams) | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; drawn into a recording canvas by `charts.test.mjs` | `optics/polar.js`, `optics/cartesian.js` |
| Intensity table as **CSV** | built | |
| **IES LM-63 / EULUMDAT export** | **planned** — the grid it would need exists | PLAN.md phase 5 |
| Isocandela map, a pinned reference run, a datasheet overlay, colour against angle | planned | ANALYTICS.md |

### 3.5 Illuminance — detector maps

| feature | status | evidence |
|---|---|---|
| **Illuminance map in lux** on a detector (plane fitted to the hits), 8–256 cells, zoom by Shift-dragging; the button held moves the profiles' point | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; Node-tested (a uniform square reads exactly 2500 lx); the pointer driven headless by `page.check.mjs` | `optics/detmap.js` |
| **Any number of charts of a kind**, each with its own settings on its own strip (an illuminance map beside a CCT map; profiles and rings with their own quantity), kept between visits | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; `chartset.test.mjs`, `page.check.mjs`; not yet seen by the user | `optics/charts.js`, `lib/pathtracer/strip.js` |
| **Smoothing**: none, Gaussian, Epanechnikov (flux-conserving), k-nearest photon-map estimate | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; Node-tested | |
| **E max / mean / min, U0 = min/mean, Ud = min/max**, lit area, noise per cell, a warning when the detector is not flat | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built | |
| **Isolux lines**, **profiles** along both axes, **radial profile**, **encircled flux with r50 / r90** | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; Node-tested (r50 = R/√2 on a disc) | `optics/illum.js` |
| **Virtual plane** from the far field (E = I cos³γ / h²), no new trace | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; exact for a point source only; square to the axis only | `illum.js` `virtualPlane` |
| Map, hits and chart **CSV**; any chart as **PNG** | built | `optics/page.js` |
| Limits: a ray stops at the first detector; the page keeps 500 000 hits per analysis | stated in the code | |

### 3.6 Colour

| feature | status | evidence |
|---|---|---|
| Rays carry three exact channels; detectors read **XYZ** back exactly through neutral optics | **verified** (`optics-colour`) | `core/colorimetry.js` |
| **CIE xy, u′v′, CCT and Duv** (ANSI C78.377 sign), the Planckian locus 1000–15000 K | Node-tested (illuminant A 2856 K, D65 6504 K) | |
| Detector colour, **colour uniformity Δu′v′** (max, rms), maps of CCT, x, y, Duv, Δu′v′ from a target | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built | `optics/quantities.js` |
| **Colour mixing tool**: three of the scene's lights, a target CCT + Duv or xy and a total flux → the fluxes, written as one undo step | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built | `optics/page.js` |
| **Coatings: dichroics, beam splitters, AR layers** -- R(λ) with an edge that moves with the angle, averaged per colour channel; on the entry faces, the back AR, bare or coated | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built (0.39.0), not yet seen; `optics-coating` and furnace rows | `core/spectral.js`, `core/materials_pbr.js` |
| **Dispersion** -- an Abbe number with the index (Cauchy through n_d and V_d); a refracted ray takes a wavelength and its colour, a prism splits white light | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built (0.40.0), not yet seen; `optics-dispersion` and furnace rows | `core/spectral.js`, `core/materials_pbr.js` |
| **The scene's optical features** (0.83.0): a box on the scene's row with a switch for dispersion, absorption inside, coatings and the spectral optics trace, and Basic (none), Full (the first three, the default and every older scene) and Expert (all) over them; a feature off is not traced, in the picture or on the Optics page, and its fields are not shown on any material, their values kept and the box saying which; each change a compile and an undo step; dispersion's render setting (0.74.0) gone into it | built; node-tested (`model.test`, `codegen.test`: byte for byte the scene without those values; `params.test`, `project.test`: an old project's switch into its scenes), headless-checked (`panel.check`), the bounce on lavapipe (`dispersion.gpu`); **not seen on hardware** | `builder/materials.js` FEATURES, `builder/model.js` setFeatures, `builder/panel.js` featuresFolder, `roadmap/LIGHT_MODEL.md` S0a |
| **The spectral optics trace** (0.83.0): a scene feature (*Spectral optics trace*, off by default; the *Expert* preset is Full with it) tracing the Analysis pane's rays at three wavelengths each, drawn from the light's own spectrum (or a stand-in of exactly its colour): a material's colour as a smooth spectrum, a coating's edge at each wavelength, dispersion collapsing a ray to one; the picture unchanged, its kernels byte for byte | built; node-tested (`optics.test`, `build.test`, `codegen.test`, `model.test`), the kernels on lavapipe (`spectral.gpu`: a white LED's colour within 2.2e-5 u'v', a dichroic plate 0.9672 ± 0.0006 against its integral 0.9677 where the colour trace reads 0.8345); `optics-spectral` **not yet pressed** | `optics/spectral.js`, `optics/kernels.js`, `roadmap/LIGHT_MODEL.md` S0, S2 |
| **The Spectrum chart** (0.83.0): what a detector received by wavelength, 5 nm bins, relative or W/nm, with its xy, CCT, Duv, Ra and R9 and their error bars; a CSV; a light's spectrum drawn in its Properties with its CRI and efficacy | built; node-tested (`spectrum.test`, `charts.test`), headless-checked (`page.check`, `panel.check`); **not seen on hardware** | `optics/spectrum.js`, `optics/spectrumchart.js`, `optics/page.js` |
| Filters by measured spectrum; phosphor conversion; a ray file's per-ray wavelength in the spectral trace | planned | `roadmap/LIGHT_MODEL.md` S4, S5 |

### 3.7 Physics not yet in the optics trace

All planned, in PLAN.md *The plan from here* (**bulk absorption (Beer–Lambert)** was listed here and has been in
since 0.37.0: a material's colour depth); a
**reflectance for an LED's own face** (light sent back onto a die is lost); (**a light seen through
its own lens** was here, and is done: step L4 of *Lights*, held by `light-vs-emitter`'s L4 rows on
Ampere); **air gaps thinner than the surface offset** are jumped (measured:
reads one slab; workaround: set the tolerance by hand); a **stratified source pick** (a mix's
colour noise is only the random pick); **polarisation** (−0.3 % at 45°, −3 % at 70° on a slab,
measured). (Aspheric and Fresnel lenses are shapes now: *Builder*.)

---

## 4. Export for 3D printing — `builder/exportbox.js`, `mesh.js`, `print.js`

| feature | status | evidence |
|---|---|---|
| An **export box** placed with the handles marks what to print | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built — "NOT yet seen on hardware or in a slicer". **Replaced (0.83.0)** by the next row | PLAN.md *Export for 3D printing* |
| **File › Export ▸ 3D print…** asks: the **selected object** alone (a scene of it, compiled for the export) or the **whole scene**, cut by a box fitted to it (the measured boxes; lights and open floors left out), drawn while the dialog is open, resizable; nothing added to the scene | **built, NOT yet seen**: `exportbox.test` (the fitted box, the object alone, the grid, the whole export against a stand-in field) | `builder/printdialog.js`, `builder/exportbox.js` |
| The SDF sampled on the GPU, meshed by **marching tetrahedra** into a closed surface, coloured per triangle from the materials, reduced to at most 16 colours | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; Node-tested closed and outward; lib3mf opened a written file as manifold | |
| **3MF with colour** (aimed at Bambu Studio's filament mapping) or **binary STL**, in mm | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built | |
| Limits: features under one cell vanish; edges bevelled; ~3 M triangles for a 10 cm cube at 0.4 mm, no decimation; meshing on the main thread | stated in PLAN.md | |

---

## 5. The library — `library/`

| feature | status | evidence |
|---|---|---|
| **43 built-in items**: the 26 shapes, 8 modifiers, 3 lights and 6 material presets; **46 named materials** (plastics and paints, plaster, stucco and render, metals plain, brushed, turned, anodised, galvanised and hammered, clear / tinted / frosted / flint glass, an opal diffuser, a diffuser film, hazy acrylic and milky glass, PMMA, polycarbonate, stone, wood, cork, leather, rubber, concrete, rust…); **5 optics assemblies** (PMMA lens Ø 18 mm, LED die 2 × 1 mm 100 lm, detector screen, a triangular prism in N-BK7 by width, height, depth and the top's place along the base, a whole LED-lens-screen bench) | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built | `store.js`, `items/*.json` |
| **Your own items**: keep the selection, rename, remove; export and import as `library.json`; kept in IndexedDB | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; headless-tested | `panel.js` |
| **Your own items on this PC** (0.next): a file each in `library/` of the folder Projects on this PC uses, moved either way | built; headless-tested over the browser's private folder; not tried on a real one | `library/folder.js`, `panel.js` |
| **Search**, kind filters, grid or list | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; headless-tested | |
| **Drag onto the tree or the picture**: a material onto the object under the pointer (kept as its own under a group's), or onto a group's row as the group's; a material row of the tree onto an object's or a group's row the same way; a node stands on the surface it was dropped on; units converted | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; headless-tested | `builder/test/drop.check.mjs` |
| **Rendered thumbnails**: a second, hidden path tracer renders each item in a studio while the main view is idle; cached by content; a tile renders live under the pointer | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built | `thumbs.js`, `studio.js` |

---

## 6. Timeline and video — `tools/`, `lib/timeline/`

| feature | status | evidence |
|---|---|---|
| **Keyframes on any live parameter**: camera, a light's flux, an object's position, the sun… with linear / smooth / spline / step interpolation and easing | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; headless-tested over a stand-in renderer | `tools/timeline.js` |
| **Each scene its own timeline** (0.67.0): the fps, duration, tracks and keys, and the film's size, samples, range and name saved in the scene's file, written as they change into the scene shown, put back whole when it is shown -- nothing left from the scene before; no undo step, saved as an edit is. The encoder's format, bitrate and "to disk" are the browser's. The page's one timeline from before goes to the first scene shown | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built 2026-10-17; node-tested (`model`, `project`, `timeline`), headless-checked (`timeline.check`); **not seen on hardware** | `builder/model.js` TIMELINE, `demo.js` keepTimeline, `tools/timeline.js` showScene |
| **Record**: every frame rendered offscreen at the export size with its own samples | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built | |
| **MP4** (H.264, else VP9 or AV1, in MP4; Chromium only), a looping **GIF** (256 colours a frame, dithered; any browser; 0.42.0) or a **ZIP of PNG frames** (any browser); stream to disk where the browser allows; named with the time the recording started (0.70.0) | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; the GIF read back exactly by its own decoder, and by Pillow and ffmpeg where installed (`gif.test.mjs`) and recorded headless (`timeline.check.mjs`) | `lib/timeline/encoders.js`, `gif.js` |
| WebM | **not there** (README.md said so; corrected) | |

---

## 7. The application shell — `lib/shell/`

| feature | status | evidence |
|---|---|---|
| **Menu bar, docked panels, status bar**; 14 panels and one for each optics chart opened, each can be dragged, stacked, floated, maximised, **popped out to another window** (second monitor) -- the picture stays in the main window | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built | `lib/shell/shell.js`, `app.html` |
| **Layout presets** Design, Analyse, Animate (Render dropped in 0.53.0: Design with the Analysis pane hidden); your own named layouts; the last layout restored | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built | |
| **Command palette** (Ctrl K) that also finds settings and sets them (`name = value`) | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built | `lib/shell/paramspanel.js` |
| **Parameters panel**: every renderer and scene setting by a path, typed exactly, ⌖ jumps to its control | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built; Node-tested | `lib/shell/params.js` |
| Help panel (F1), its links that open examples, run commands and point at panels; reference pages made from the program's lists; an SDF explainer | **in use**: the user said it works on their hardware, 2026-10-27 -- before that: built (0.55.0), not yet seen; the two tracks written (0.56.0): ten pages of modelling and rendering, eight of optical design, with a welcome and five reference pages; no guided tour yet | help/README.md, `help/index.js` |
| **A scene's script** (0.82.0, 2026-11-03): JavaScript kept in the scene, run with ▶ in the Script panel (never on its own) -- every setting by its path, the camera, the live picture's readings, a render kept in the darkroom and saved in any of its formats, the Analysis pane's run and its numbers (I max, beam angles, flux in a cone, a detector's map, encircled flux); examples for a generative series, a turntable and a one-setting lens search | built; node-tested (`tools/test/script.test`) and headless-checked (`script.check`); **not seen on hardware** | `tools/script.js`, `tools/scriptapi.js` |
| A study panel: parameter sweeps and an optimiser | planned (the parameter registry is the groundwork; a script can sweep and search one by hand since 0.82.0) | UI_PLAN.md |

Also: a stale-cache check that reloads changed files at start-up, and Help › Report, which copies
a diagnostic report of the page's light and files.

---

## 8. What checks it

| | what | evidence |
|---|---|---|
| **In-page known-answer benches** (one button each, on the user's card): `photometry`, `error-bar`, `illuminance`, `cosine-law`, `disc-light`, `render-modes`, `draft-lamps`, `scale`, `furnace`, `haze`, `bsdf-parity`, `rr-bias`, `nee`, `nee-split`, `lt`, `emitters`, `small-caustic`, `sppm`, `small-emitter`, `light-vs-emitter`, `optics-light`, `optics-mode`, `optics-balance`, `optics-farfield`, `optics-refraction`, `optics-absorption`, `optics-coating`, `optics-dispersion`, `optics-colour`, and cost tests | status per bench in TESTING.md | `lib/pathtracer/tests.js`, `builder/lightbench.js` |
| **The benchmark**: a frozen scene at 1280 × 720, one change per row, GPU time per kernel, an uncached compile per scene; five full runs on a GTX 1080 Ti and an Ampere card | measured | `bench/`, PERFORMANCE.md |
| **`check-shaders`**: every module parses; every kernel built against every scene (6358 builds on 2026-10-21) and checked for undeclared names, reachable bindings and binding limits; eslint; naga where installed | runs in Node | `lib/pathtracer/core/check-shaders.mjs` |
| **136 test files** (list in CLAUDE.md): 104 in Node, 17 headless in Chromium, 15 on a WebGPU in Node over lavapipe -- light units, error bars, colorimetry, noise, the photon map, the haze, the lens, dispersion and coatings, optics, far field, illuminance, charts, Zemax, the builder's model, codegen, history, mesher, 3MF, the library, projects in the browser, the timeline, the shell, the help, the tutorial | run in Node; headless ones need Playwright, the GPU ones `webgpu` and lavapipe | |

For selling, this is the evidence behind any claim of accuracy: the light is checked against
closed-form answers on real hardware, and every number carries its error bar.

---

## 9. Bundled scenes

**The Project panel's examples** (`scenes/index.js`), each opened as a copy into the project with a camera of its own: 26 scenes
made in code (`scenes/make.mjs`) in real sizes (Image textures, 0.84.0, among them), and one the user made in the page (Dichroics, 0.78.0), by audience -- **Modelling and rendering** (Start; Shapes: the gallery,
combining, modifiers, from points, a parametric part, infinite detail; Materials: the board, relief and texture,
glass and liquid, image textures (an embossed plaque among them); Light and camera: a room, depth of field, animation, a product shot) and **Optical design** (an
LED and lens, a beam in dusty air (0.62.0), an aspheric condenser, Fresnel against plano-convex, a parabolic
reflector, a light guide, RGBW mixing, a prism's dispersion, a dichroic combiner, dichroics, office lighting). **Built (0.54.0)**;
the geometry and cameras were reasoned, not looked at, when they were made. The README's screenshots (2026-10-21)
show Material board, Relief and texture, LED lens and screen, Product shot, RGBW colour mixing and Glass and liquid
rendered on the user's card. A first visit starts on *First
steps*. The examples before 0.54.0 are test fixtures (`test/fixtures/scenes/`).

---

## 10. TinyWebGPU and the shared libraries

- **TinyWebGPU** (`lib/tinywebgpu/`, a git submodule): a no-build WebGPU framework — uniform
  structs and binding layouts generated from a plain object, compute and render pipelines, async
  compiles and a pipeline cache, indirect dispatch, frame batching, texture upload. **Public at
  `lampmaker/tinywebgpu`, MIT, © Matthijs Keuper, 0.5.0**, not on npm. Until 0.5.0 this application
  ran its own copy, well ahead of the release; the submodule ended that.
- **`lib/timeline/`**: keyframes, sequencer, editor, recorder, MP4, GIF and PNG-ZIP encoders. A vendored
  copy of the author's CODE_WOOD library.
- **`lib/guistuff/`** (a git submodule: property table, tree view, split pane — the author's public
  GUISTUFF, MIT), **`lib/shell/`**, **`lib/render-loop.js`**, **`lib/render-cost.js`**,
  **`lib/camera.js`**.

---

## 11. Requirements

- A browser with **WebGPU** (the TinyWebGPU README says Chrome/Edge 113+, Firefox 141+ on Windows,
  Safari 26+; the raytracer states no minimum), served over **http(s)** — `file://` does not work.
- A **real GPU**. Software adapters are for tests only; the user's results are from NVIDIA cards:
  Pascal (the benchmark names a GTX 1080 Ti) and Ampere. The benchmark's runs name Chrome 154 on
  Windows; the other results record no browser.
- **No network at run time**: every library is in the repository or one of its two submodules, so
  the page works offline once served. A clone needs `--recursive` (or `git submodule update --init`).
- MP4 export needs WebCodecs (Chromium).

---

## 12. File formats

| read | written |
|---|---|
| Scenes, projects, workspaces (`.json`, every version) | Scenes, projects, workspaces (`.json`) |
| Zemax ray files (`.DAT`) | **PNG** pictures; **MP4**, **GIF** or PNG-ZIP video |
| **STEP** and **STL** solids, as shapes (`import/`) | |
| Library files (`.json`), timeline files (`.timeline.json`) | **3MF with colour**, **STL** |
| | **CSV**: measure readings, intensity table, illuminance map, detector hits; chart PNGs |
| | Library files (`.json`), timeline files (`.timeline.json`) |

Since 0.1.0 every scene, project, workspace and library file written records the application's version
and git revision that wrote it, as `app` (`version.js`, `CHANGELOG.md`); reading ignores it.

Not read: meshes other than STL, CAD other than STEP (IGES, native formats), IES, EULUMDAT, HDRI (what each mesh
and CAD format would take is in `roadmap/IMPORT.md`). Not written: IES, EULUMDAT, EXR, reports.

---

## 13. Licensing and provenance (facts, not advice)

- **`lampmaker/ShadyTracer` is open source under the MIT licence** (`LICENSE`), © Matthijs Keuper.
  The app shows "ShadyTracer © Matthijs Keuper". It was private, with no licence, while it lived in
  RAYTRACER_WEBGPU.
- **Vendored third-party code**, all MIT: dockview 8.3.1 (full licence included), mp4-muxer 5.2.1
  (full licence in the file), Tweakpane 4.0.4, modified, and Heroicons SVGs in the tree view (both
  inside GUISTUFF). `THIRD_PARTY.md` lists them all, with the full text of each licence.
- **The author's own libraries**: TinyWebGPU (public, MIT), GUISTUFF (public, MIT, its `LICENSE`
  added 2026-10-10), the timeline (vendored from CODE_WOOD, no licence statement of its own; in this
  repository it is under this repository's MIT licence).
- **Who wrote it**: of the 342 commits in this (shallow) history, weavesim's included, 270 are
  authored by an AI coding assistant, 72 by the user. Outside weavesim, 17 blocks carry an AI
  assistant's "generated by" marker, and `lib/camera.js` is marked throughout as generated by
  another assistant. `lib/utils.js` is the user's own and off limits to tools.

---

## 14. Docs that disagree with the code (found while writing this)

- `README.md` and `lib/README.md` said the timeline exports **WebM**; it writes MP4 and PNG-ZIP.
  Corrected in the same commit as this file.
- Resolved 2026-10-02, when the raytracer's documents were trimmed: TESTING.md's `photometry` status, the
  two rough-glass readings (SURFACES.md's STATUS has both, in order), ANALYTICS.md's "What exists today",
  PLAN.md's builder version and undo, ui-mockups/INVENTORY.md (deleted), and the "not yet seen" build
  logs of UI_PLAN.md and PLAN.md.
