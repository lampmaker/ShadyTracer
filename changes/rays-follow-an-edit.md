bump: patch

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
