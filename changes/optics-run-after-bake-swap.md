bump: patch

**An optics run started right after an edit no longer fails when the background bake swaps its build in.** The run
compiled its kernels for the editing build, the bake swapped the baked build in meanwhile, and the run bound the baked
build's buffers to kernels made for the other: "BindGroup(0) resource validation failed. Missing: sceneData (binding 5),
scnRecs (binding 6)". An add-in that changes the scene and then runs the optics hit it every time (the caustics
add-in's Measure). The optics module now compiles again until its kernels are for the scene shown, binds that scene's
buffers, and says when it is tracing (`OPTICS.tracing()`); the bake waits for a trace to end before it swaps.

**What to look at:** make an edit that compiles (an object's optics role, say) and press ▶ Run in the Analysis pane at
once, with the background bake on: the run ends with its numbers, and the status bar says the bake after it.
