bump: minor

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
