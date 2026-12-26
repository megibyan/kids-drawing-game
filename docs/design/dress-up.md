# Dress-up: sewing room, look of the child, own play

Part of `worlds.md`. The owner approved the order: clothes first, then the look of the child, then the own play.

## Sewing room (built)

| Button | What the child does | What happens |
|---|---|---|
| Patterns for the cloth | draws on a round frame of the own cloth; every line appears in six arms, both ways round | sewn on, raised like embroidery |
| Once / along the hem / everywhere | taps | the same drawing is laid out anew |
| Little picture | draws one shape | as before, beside the new pattern |
| How the cloth is made | smooth, pleats, frills, quilted, petals | the form itself changes, not only its colour |

**Data** `t.data.cut` (one of `CUTS` in `cloth.js`), `t.data.sew` 1 to 3, part `star` (a see-through picture, saved as PNG with `clear`).

**Cloth** 76 cells over the larger side instead of 46, a rolled hem on every open edge, folds that grow towards the hem.
The heights of a cut are written twice, in `cutHeight` (form) and in the shader `CUT` (light): change both together.

**Checks** `t_sew.mjs` at every size: the sheet is ready at once, the six arms are the same, three ways to sew it on, five cuts, no error.

## Look of the child (in work)
Hair style, length and colour, eyes, eye colour, skin, extras; kept in `t.data.look`. Nothing chosen: the child looks as before.

## Own play (approved, next)
Tap where to draw, a drawn friend, a story, drawn things that move, playing with a finger and the own voice, premiere, shelf of plays.
The voice stays off until a grown-up turns it on, and never leaves the device.
