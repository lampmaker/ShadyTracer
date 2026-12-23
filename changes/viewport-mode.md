bump: minor

**Viewport: a preview without noise, for building a scene.** A new first choice in Quality. It traces no paths: one fixed
ray a pixel finds the shape, which is drawn in its own colour under a fixed light, with corners darkened and lines along
outlines and sharp edges. The first frame is the whole picture; the next fifteen smooth the edges, and then nothing is
traced until something changes. Glass and mirrors look like paint, lamps glow but light nothing, and there are no shadows,
no background, no dust, no ray warps and no depth of field. It can also be the mode a full picture is moved in (*While
moving* in the quality menu). *Edge lines*, in the Quality box, switches the lines off. While its shaders compile the first
time, the picture is Sketch's.

**A test for its speed**: Tests > viewport-cost times it beside Sketch and Draft on four frozen scenes, as they are
during an edit and as they are once baked. How fast it is on a real card is not measured yet.

**What to look at:** Quality › **Viewport**, on a scene of your own and on the demo. Orbit: the picture should be whole and
still at once, without grain. Look at outlines, sharp edges and the corners where objects meet the floor: are the lines
and the darkening right, too strong, or in the way? Drag an object. Stop, and the GPU should go nearly idle. Then
Standard, with Viewport under *While moving*. Last, Tests › **viewport-cost**, and paste the whole report.
