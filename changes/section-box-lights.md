bump: minor

**A section box that limits the rays now cuts the lights too.** With *limit the rays* on, no optics ray leaves a part
of a light the box takes away: outside an intersecting box, or inside a subtracting one. That light is counted as cut
at the source and left out of *emitted*. Moving the box (its frame or size) needs no compile. Also fixed: a ray
meeting one of the box's walls at a glancing angle could pass through it (the wall's normal faced the side the march
stopped on); the walls now stop a ray from either side.

**What to look at:** a lamp half inside an intersecting section box with *limit the rays* on, on the Optics page: the
emitted flux is about the share of the light's face inside the box, and no ray is drawn outside it. A lamp inside a
subtracting box emits nothing. The rendered picture is unchanged.
