# A picked shape is built, not guessed

**Rules**
- What the child has picked is saved with the thing (`data.want`), and its own builder makes it (`garden-grow.js`). Reading the kind from the
  outline is only for free drawings.
- A free drawing without a trunk or stem gets one (`footed`). A crown is full from the start: leaves come together with the boughs.
- New ways of building are only for new things (`data.v`). Things from older saves go the old way, corner by corner.
- A button is shown only where its effect can be seen: a bush has no trunk to change.
- A guarded `require` of a part that may be missing hides every mistake in it. Build once with the part in place and look for its button.

**Why:** a drawn tree often became a dark little bush. Bare twigs grew first and leaves last (4.6 s), an outline without a trunk stayed on
the ground, and the child's ink lines were read as dark blue paint.

**A check that lied:** the fingerprint of a plant read every third number, so it saw only red. Red to yellow looked like "nothing changed".
Read every number.

**Tests** (browser on a Mac, not a phone): `t_garden_real.mjs` with `trees`, `blooms`, `tree`, `flower`, `fruit`, `animal`, `fly`, `keep`, and
`old`, which needs a build of the older game (`OLD=...`).
