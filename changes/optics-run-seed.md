bump: minor

**An analysis can be run on a fixed seed.** `optics.run(setup, { seed: 7 })` in a script (and an add-in's
`st.script`) draws every batch's rays from that whole number, so two runs of an unchanged scene read the same numbers,
and two settings compared on one seed differ by the settings, not by the draw. That is what an optimiser needs: until
now every batch drew a fresh seed from `Math.random` (`lib/pathtracer/optics/index.js`), so a merit read twice was two
numbers. The batches of a seeded run still differ from one another, so their spread is still the error bar. ▶ Run and
Live never use one: Live's rounds on one seed would be one round counted again. The seed is for that run alone; no
setting keeps it.

**What to look at:** in the Script panel, run `const a = await optics.run(null, { seed: 1 }); const b = await
optics.run(null, { seed: 1 }); log(a.totals.detected, b.totals.detected)` on a scene with a detector. The two numbers
should be identical, and a third run without a seed should differ from them by about the error bar. If they are not
identical on your card, the trace is not deterministic there, and that is worth knowing before an optimiser leans on it.
