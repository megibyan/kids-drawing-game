# Level up: garden, dinosaurs and unicorns, and speed

Asked for on 2026-12-26: the two younger worlds as good as Christmas and dress-up, and everything as fast as possible. Rules and checks of `worlds.md` stay valid.

## A. What was missing
| | Christmas, dress-up | Garden, wild (before) |
|---|---|---|
| Drawing | dotted shapes, both halves at once, a line shows what it becomes | a sheet or the bare place; a tree became a dark bush, an animal a lump |
| Making it your own | tree covers, finishes, cloth, hair, faces | colour and size |
| Afterwards | lights, walkers; the theatre | nothing to do together |

## B. What gets built
**1. Easy drawing in both worlds** (`wants.js`). A drawing begins with "What shall it be?": free pencil first, then pictures that lie dotted on the paper.
Dots are an offer; own ideas stay. Open lines are closed. A shaky drawing by a four-year-old must be recognised by a stranger as the thing that was picked.
- Garden: trees (round, fir, palm, willow, heart, bush), flowers (tulip, daisy, sunflower, rose, bell), animals (cat, dog, rabbit, duck, hedgehog, horse), fruit, butterfly.
- Wild: long-neck, three-horn, plate-back, big-jaw, flying dinosaur, unicorn, winged horse, little dragon; horns, plates, wings and tails to pick as well.

**2. A picked thing is that thing.** `data.want` steers how it is built: a fir has needles, a palm fronds, a willow hanging twigs; a horse has a mane and long legs,
a duck a beak and two legs, a long-neck a neck that bends. A free drawing stays what was drawn.

**3. Make it your own** (creatures, both worlds): eyes, mouth, ears, tail, coat (smooth, fur, scales, wool, spots and stripes) and a dice. Every tap shows at once.
One row of buttons, the same in both worlds. Plants: leaf, blossom and trunk styles in the same way.

**4. Garden: a playground for the animals.** The child draws a thing and the animals use it by themselves: a **house** (they move in, light at night), a **ball**
(they chase it), a **swing** on a drawn tree, a **slide**, a **boat** on the pond. A tap makes an animal go there at once. Two animals at most at a thing.

**5. Wild: a journey.** A button starts a walk with the friends the child has made. At three places the way ends and **the child draws what helps**:
a bridge over the river, a ladder or stairs up a rock, a light for the dark cave. Any line works and becomes the thing; nothing can fail. At the end a surprise:
a nest with a new egg to paint. Leaving is possible at any time, without any loss.

**6. Speed**, for all worlds. Numbers in C.

Not in this round: new worlds, new sound recordings, purchases, anything online.

## C. Checks
- L-1 `t_garden_real.mjs`, `t_wild_real.mjs`: shaky drawings, open lines, several strokes, too small, too low. Pictures are looked at: recognisable, no wire, no lump.
- L-2 every want at 402x874 and 1194x834: made, alive, chosen, changed, kept after reopening.
- L-3 playground and journey: whole way, leaving at every stage, turning at every stage, reopening at every stage, five fingers, 0, 1 and 8 animals.
- L-4 old saves of both worlds open unchanged (things without `want` look as before).
- L-5 all of `kit_test.mjs` for both worlds, German without English left, no button overlaps at 402x874, 874x402, 834x1194, 1194x834, 320x568.
- L-6 speed, before and after, same machine, nothing else running: time to first picture, to the first touch that draws, to the place; time to change worlds;
  longest pause while drawing, finishing, choosing; milliseconds of script, draw calls, triangles and bytes for each picture, empty and with 24 things; size of the game file.
  Goals: at least a third less script time and draw calls in a full place, no pause above 50 ms on the Mac while the child acts, line under the finger within one picture.
  No loss of picture quality: pictures before and after lie side by side.

## D. Who owns what (one owner per file)
| Stream | Files | Builds |
|---|---|---|
| garden-plants | `garden.js`, `plants.js`, `garden-place.js`, new `garden-want.js`, `t_garden_real.mjs` | B1, B2, B3 for plants and all garden trays |
| garden-play | `garden-life.js`, new `garden-play.js`, `t_garden_play.mjs` | B4 |
| wild-friends | `wild.js`, `wild-life.js`, `wild-egg.js`, `wild-gifts.js`, `wild-close.js`, `wild-herd.js`, new `wild-want.js`, `t_wild_real.mjs` | B1, B2 for friends and parts |
| wild-journey | `wild-place.js`, `wild-fx.js`, `wild-touch.js`, new `wild-journey.js`, `t_wild_journey.mjs` | B5 |
| creatures | `creatures.js`, new `creature-look.js`, `t_look.mjs` | B2, B3 for bodies of both worlds |
| speed-kit | `worldkit.js`, `worldkit-view.js`, `worldkit-ui.js`, `finish.js`, `relief.js`, `garden-shade.js`, `garden-slim.js` | B6 for the three newer worlds |
| speed-start | `game.js`, `lab.js`, `glow.js`, `worlds.js`, `door.js`, `sound*.js`, `build*.sh`, `ios/` | B6 for the start, Christmas, changing worlds, the app |

`words-garden.js`, `words-wild.js`: both streams of that world, own block each. A hook in somebody else's file: at most a few lines, marked in the report.

**Seams, fixed now**
- `wants.js`: `makeWants(table, opts)`. Frozen; ask the lead for a change.
- `t.data.want`: id of the picked shape. Animal ids: `cat dog rabbit duck hedgehog horse`; friends: `longneck threehorn plateback bigjaw flyer unicorn pegasus dragon`.
- `creatures.js`: `makeCreature(plan, { ..., want, look })`; `creature.setLook(look)` changes it at once. `look = { eye, mouth, ear, tail, coat, mark, mane }`, small integers, all optional,
  saved in `t.data.look`. `creature.still(on)`, `wish(...)` stay as they are; new wishes `ride` (`{ at: () => ({x, y, z, tilt}), done }`) for swing, slide and boat.
- `creature-look.js`: `lookTray(kit, thing, { creature })` opens the row; `lookPic(pic, thing)` is the picture of its button.
- `garden-play.js`: `playKinds(g)` -> kinds to spread into `kinds`, `playStep(dt, now, kit, g)`, `playPics` for the tray "Something for the animals".
- `wild-journey.js`: `journeyButton(kit, X)`, `journeyRow(kit)`, `journeyTouch(...)`, `journeyStep(dt, now, kit)`; stage name `journey`; `kit.state.journey` for reopening.

## E. The mirror, second round
The owner tried it on a real device: hard to find, and the doll looked nothing like them. Until now only skin, hair and eye colour, hair length and curls and glasses are taken over.

**Goal:** a good caricature. Somebody who knows the person picks their doll out of eight. Children and grown-ups, beards included.

| Stream | Files | Builds |
|---|---|---|
| face-measure | `ios/App/Face.swift`, `ios/face-test/`, `likeness.js`, `face.js` | the numbers below, from ARKit's face geometry where there is one, else from Vision |
| face-doll | `dress-body.js`, new `dress-face.js` | a doll's head that shows them, in 3D and in the small pictures |
| mirror-find | `dress-mirror.js`, `dress-avatar.js`, `dress-stage.js`, `dress.js` | finding the mirror, choosing, correcting |

**Seam** `look.f`, all optional, -1..1 in steps of .125, 0 = the doll of today. Left out: as today.
`wide long jaw chin cheek` head and face | `eyeGap eyeBig eyeOpen eyeTilt` | `browUp browArch browThick` | `noseWide noseLong` | `mouthWide lips` | `ears`.
Beside it in `look`: `browC` '#rrggbb'; `beard` 0 none, 1 stubble, 2 moustache, 3 goatee, 4 short full, 5 long full, `beardC`; `top` how the hair lies: 0 as the style, 1 fringe, 2 parted left,
3 parted right, 4 swept back, 5 high forehead; `vol` -1..1 fullness of the hair; `extra` as before, glasses also by shape (round, square, large).
`grown` 0, .5 or 1: only how much of a nose the doll has. Sides: `noseBend` 1 = right of the picture; `top` counts from the doll itself (2 = right of the picture), the camera from the mirror; `likeness.js` turns it (`t_like.mjs`).
Exaggerate: what differs from the average of that age is drawn 1.5 to 2 times stronger, inside friendly limits. Never uglier: no wrinkles, scars, spots or weight jokes.
The numbers are coarse on purpose. No picture and no point of a face is stored, logged or sent.

## F. Voice and hidden switches
The owner on a real device: did not understand how the voice is used, and had no chance to find the switches for voice and mirror behind the gear.
**Rule:** a permission is asked where the thing is, at the moment it is wanted; the switch behind the gear is only the second way, for taking it back.

Stream `voice`, files `dress-play.js`, `voice.js`, `ios/App/Voice.swift`, `t_play*.mjs`: a microphone beside the red button of the own play, off at first; a tap brings the card for
grown-ups (press and hold, as for the mirror), after that a tap turns it on or off. While recording it is seen that the voice is heard (the microphone moves with the loudness);
when watching it is seen and heard that this is the own voice (the child on the stage moves its mouth with it). Afterwards one tap says the scene again. Never a recording without a visible sign.
