# What a full place costs, and how to see it

**Rule:** count draw calls and new shader look-ups in a *full* place, not in an empty one, and let `t_same.mjs` prove that a change for speed
cost nothing in the picture.

**Why:** 2026-12-26, garden, dinosaurs and dress-up, measured on a Mac slowed four times with `t_speed.mjs`.
- See-through and double-sided (`transparent` + `DoubleSide`) is a trap in three.js: it turns the material round twice in every picture and works out
  its shader anew each time.
- Eight animals and eight butterflies had 80 small draws for eyes, lids, mouths, floor spots, bodies and feelers.
- A place was slow to open because of the *things* in it, not the place: the nearest edge of an outline was searched among all pieces, a million times.
- Pauses after the tick came from doing outline, body, buttons and the picture for the save in one picture.

**How to apply:**
- Many small meshes with one geometry and one material: `userData.crowd = 1` (or 2 with `kin` when only the colour differs). `worldkit-view.js` draws
  them in one go. Painting tables and samples stay out by themselves.
- Flat see-through things get `forceSinglePass: true`; glass is taken care of in `worldkit-view.js`.
- Distances to an outline: `nearest.js`, never a loop over all pieces.
- Work that can follow the picture that answers the finger: `soon(name, f)` in `worldkit.js`. Pictures for the save: `packSoon`.
- `node t_speed.mjs <world>` measures; `node t_same.mjs <world> <old page> <new page>` compares. Figures may stand differently when the order of the
  dice changes: look at the pictures, not only at the number.
- Not proven by a Mac: how long the graphics chip of a phone takes, heat, the delay of a real finger.
