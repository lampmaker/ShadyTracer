bump: minor

**The section box has two settings: subtract or intersect, and whether it limits the optics trace's rays.** *Intersect*
keeps only what is inside the box, cut where its walls pass through a solid, and takes away the rest; *subtract* is
what the box did before. With *limit the rays* off, the Optics page's rays go through the whole scene as built and
the cut is only the picture's: the optics copies of the scene are made without it. A scene file is version 33 (a
box's `section` settings); a file of 32 reads unchanged, its box subtracting and limiting the rays.

**What to look at:** a section box's Properties, *mode* set to *intersect*: only what is inside the box left, the cut
faces in the box's material. Then *limit the rays* off, on the Optics page: the rays and the charts those of the
whole lamp while the picture stays cut.
