# A new thing is seen, and one line is enough for it

**Rules**
- What a child has just made stands where it is seen: the place is chosen on the glass (small shadow pictures of what stands in front, of the buttons, of what it
  would cover), not only on the ground (`prototype/garden-spot.js`). In a full garden it takes the least hidden place, and a smaller size.
- Whatever the child moved by hand has `data.put` and is not pushed away by something new.
- A drawing nothing can be done with (one line for a house) gets the missing walls *before* the outline is made (`garden-poor.js`, in `mend`).
  The outline that is saved is then the finished one, so older saves are drawn as before.
- The buttons of the playing screen are not there while a thing is being drawn. `kit.edge()` remembers them.

**Why:** on 2026-12-26 one slanted line for a house gave a floating roof plank without a door, and on the phone a new swing hung on a tree behind the
slide, where nobody saw it. The old check compared widths at the ground and took a swing on a tree without looking at the glass.

**How to apply:** `t_garden_play.mjs poor` draws twelve poor drawings for each of the five things; `t_garden_play.mjs seen` sends rays through the glass and
counts how much of a new thing is really to be seen. The door of a house depends on the tidied outline: test the outline with little help and with much.

**Learned after the merge (2026-12-26)**
- Rectangles were wrong by up to 0.4 for a roof, a slide or a flower, so a small change of size tipped the choice. The pictures in 24 squares agree with the
  rays to about 0.1. Before turning the weights, print the estimate beside the ray count.
- `ui.rect('time')` was always null: the slider has `data-time`, not `data-act`. Nobody noticed that the space under it counted as free.
- A ray also hits what is invisible. A swing on a tree kept its hidden frame, and the finger got the swing instead of the boat behind it: take the layers away too.
- A choice among several places (which bough, which side) is saved with the thing, or the next look for a place moves it.
- Judge an outline with the same help (`tidy`, `fine`, `plain`) with which it is made, not with a guess.
