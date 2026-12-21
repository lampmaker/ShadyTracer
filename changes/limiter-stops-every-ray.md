bump: patch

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
