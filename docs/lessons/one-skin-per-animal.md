# One skin for an animal and all it wears

**Rule:** eyes, ears, tail, mane, legs and wings are points of the one skinned mesh of an animal. Coat and pattern are numbers of its shader. Nothing of it is an object of its own.

**Why:** on 2026-12-26 an animal cost about eight draw calls (body, eyes, lids, mouths, face, shadow), and twelve animals stand in the garden of a phone. With looks to choose from it would have become more.
Now it is two (skin and soft shadow), whatever it wears. A new look builds a new list of points in 1 to 3 ms (measured on a Mac, not on a phone), without a new shader, so nothing waits.

**How to apply**
- A new ear or tail is a new list of points in `creature-parts.js`, added at the END of its row in `LOOKS`: the number is what is saved.
- The colour of a point says what it is: a = 1 the child's painting, .5 an own colour, 0 an own colour that shines. A colour that changes a between two points gives a grey seam: keep a the same inside one part.
- A pattern taken from x and y is drawn out into bars at breast and back. `onSkin()` in the shader takes z there.
- What sits on the snout looks for the skin first (`tipOf`): the child's drawing may be shorter than the animal.
- The picked animal is laid over the drawing (`fit()`), and the line of the child counts only near it. So a potato, a single line and a scribble become a cat as well: `node t_look.mjs bad`.
