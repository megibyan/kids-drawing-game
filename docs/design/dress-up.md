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

## Look of the child (built, `dress-avatar.js`)
From the tray of the children, the last button (comb and star): 14 hair styles in three lengths, hair colour, eyes, eye colour, skin, freckles,
rosy cheeks and glasses; a dice for a surprise; one button back to how it was. Every tap shows on the child at once and is saved.
Kept in `t.data.look`; `state.looks` remembers the look of every child that is not on the stage. Nothing chosen: the child looks as before.
Hair gives way to a hat or crown. **Checks** `t_avatar.mjs keep|hair|eyes|hats|time`.

## Own play (built, `dress-play.js`)
| Step | What the child does | What happens |
|---|---|---|
| Ticket | picks one of four stories, or a play from the shelf | three scenes wait behind the curtain, each with a place and a light |
| Scene | draws what the story asks for, or any friend | it comes alive: stands, hops, flies, swims or sways, with a face if wanted |
| Red button | leads children and friends with the fingers, several at once; a tap is a trick | the ways are kept, up to 30 seconds; no countdown is shown |
| Green button | watches | scene after scene with curtain, applause and a bow |
| Shelf | plays it again, throws it away, brings it back | up to six plays |

**Data** `state.plays[]`: `{id, story, pic, scenes: [{set, mood, wish, got, who, from, tr, len, pic, voice}]}`. `tr` is `[time, who, x, z, y?]` or
`[time, who, 'a', trick]`; x is a share of the stage, so a play made upright also fits across. `state.gone` is the play thrown away last.
While a play is open `t.data.home` remembers where everybody stood; it is taken away on the way out and when the app opens again.
The children wear what they wear today, not what they wore then. Whoever was thrown away is left out.

**Voice** off until a grown-up turns it on; recordings stay on the device and are not part of the cloud save.

**Left out of the approved drawing** the ring "tap where to draw": clothes already find their place by themselves.

**Checks** `t_play.mjs` (whole way), `t_play2.mjs fingers|close|turn|gone|late|wide`, `t_play3.mjs` (voice).
