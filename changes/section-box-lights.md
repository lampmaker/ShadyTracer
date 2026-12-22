bump: minor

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
