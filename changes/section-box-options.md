bump: minor

**The section box has two settings: subtract or intersect, and whether its walls stop the optics trace's rays.**
*Intersect* keeps only what is inside the box, cut where its walls pass through a solid, and takes away the rest;
*subtract* is what the box did before. With *limit the rays* on, the box's walls are a ray limiter for the Optics
page: every ray that reaches one, from either side, ends there, as at a limiter object. A scene file is version 33 (a
box's `section` settings); a file of 32 reads unchanged, its box subtracting and stopping nothing.

**What to look at:** a section box's Properties, *mode* set to *intersect*: only what is inside the box left, the cut
faces in the box's material. Then *limit the rays* on, with the scene's analysis on, on the Optics page: the rays
drawn ending on the box's walls, and no light escaping past them.
