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

## Drawing clothes (built, `dress-want.js`)

- **"What shall it be?"** comes before the drawing: the free pencil first, then dress, crown, trousers, shirt, skirt, hat, mask, shoes, wand (cape and
  wings for the back). The picked shape lies dotted on the child and the camera looks closely at that part. The dots are an offer: what is drawn
  further away stays. A picked thing is what the child said (`data.want`), however it was drawn.
- **Both sides at once** (butterfly): on for a picked shape, off for the free pencil.
- **Help** (top left while drawing): exactly as drawn, a little, picture-perfect. The same setting as the slider for grown-ups, but it leaves finished clothes
  alone. The cloth and a pink edge show the result while the child draws.
- **Nobody sews with wire:** open lines are closed (`mend`), a zigzag on the head gets a band, a crown drawn over the eyes is a crown, short legs stay legs.
- Checks: `t_real.mjs crown|legs|on|want1|want2|want3` draws like people do; look at the pictures. `t_level.mjs` measures the help.

## Look of the child (built, `dress-avatar.js`)
From the tray of the children, the last button (comb and star), or through the golden mirror. Eight buttons at most: mirror, hair, eyes, face, skin, dice,
way back, ready; behind hair, eyes and face their own rows, long lists on pages. 14 hair styles in three lengths, hair colour, eyes, eye colour, skin, freckles,
rosy cheeks and glasses; a dice for a surprise; one button back to how it was. Every tap shows on the child at once and is saved.
Kept in `t.data.look`; `state.looks` remembers the look of every child that is not on the stage. Nothing chosen: the child looks as before.
Hair gives way to a hat or crown. **Checks** `t_avatar.mjs keep|hair|eyes|hats|time`.

## The magic mirror (built, `dress-mirror.js`, `likeness.js`, `face.js`, `ios/App/Face.swift`)

The child looks into a golden mirror and rubs the glass: where the finger was, the camera picture melts to the doll that is like the child, at the
same place and with the same face. A tap opens a window, the wand does it all. Then three hair styles to pick from, and "ready": the doll comes out.

- **Live:** the doll turns, blinks, smiles with the child. A wide open mouth sprays stars, a kiss pink sparks. Drawn hats sit on the child too.
- **A cartoon, not a portrait.** Measured: skin, hair (colour, length, curls, fringe, parting, fullness), brows, beard, eye colour, glasses and
  their shape, and how the face differs from the average one (`look.f`, a little stronger than it is; never what goes with somebody's origin). Everything
  can be changed in the editor afterwards. What the camera could not see stays as it was. Not measured: freckles.
- **Look values between the places of the lists:** `skin: 3.4`, `hairC` and `iris` as `'#rrggbb'`. Older versions pass over them.
- **Privacy:** needs a grown-up's press and hold (card, or the switch behind the gear). No picture is stored, logged or sent; only the look is saved.
  No photo button while the mirror is open. The camera is off behind the panel, the door, a hidden app, lost graphics, and the moment it is over.
- **Skin colours** may come out a little lighter than measured, never by a visible step, over the whole range: check with a sweep when `SKINS` changes.

**Finding it** (`dress-glass.js`): a golden mirror stands on the stage in every place, before everybody, glints every four seconds and shows the child whose turn
it is. The camera leaves room for it (`MIRROR.share`), so nobody stands behind it. The first row has the same way as a button: somebody seen from behind
looks into a mirror and there is the doll. One tap inside dress-up; the first time the grown-up's press and hold is added.
Without a camera, or when the card was closed without a yes, the mirror opens like a door and the editor is behind it. The card comes again after the next start.

**No doll without a measurement.** Until the skin is known the rubbed glass is only golden magic; the wand and the rubbing are remembered and the doll comes by
itself. Half answers are put together. When the doll is already out, a fuller answer only fills in what was missing; what is shown or was picked by hand
stays. A picture says what is missing: light, nearer, look here, one at a time. After 10 seconds without a result (5 when all but the skin is known) the skin
can be picked, then colour and style of the hair, from a neutral start and never from the child on the stage.

**What to do** is shown by a hand that really rubs. What it wipes does not count, so the work stays the child's; only when nobody helps
for a while does it open the glass itself.

**More like me** (`dress-tune.js`): person on the left, doll on the right, a finger moves the border. Rows for face, eyes, brows, nose (two pages), mouth, beard
and hair, less and more, in steps of .25. Two more hair styles and a lighter and a darker skin are one tap away. The editor uses the same rows.

**Checks** `t_mirror.mjs find|ask|no|null|late|partial|bare|fill|eyes|signs|tune|rub|wand|leave|none|whole|door`
(`door` with `./build-world.sh all`: the camera ends when the world rests). `null` to `eyes`: never the skin of the child on the stage.

**Proposed, not built: from the door straight to the mirror.** On the door the picture of the dress-up world gets a small golden mirror of its own (at least
2 cm on the glass) at its edge. A tap opens the world with `{ open: 'mirror' }`; `ready()` in `dress.js` then calls `toMirror(kit, who(kit))`. That makes one tap
from the door. It needs `door.js` and `worlds.js` to hand one word over; card, camera and ways out stay the same.

## A head of its own (built, `dress-face.js`)
Without `f`, `beard`, `top`, `vol` a child is built as always. With them, in three layers: the bone of the head is stretched (hats and masks go with it),
a soft push moves the skin (jaw, chin, cheeks), and nose, ears, eyes, mouth, beard and glasses are built anew. All of it stays in the two materials of the doll.

- `look.f` as in `level-up.md` E, and for the nose `noseBig`, `noseHump`, `noseTip` (1 up), `noseBend` (1 = to the right of the picture). `f: {}` = measured
  and quite average: this doll has a clear nose already. `look.grown` 0 child to 1 grown-up (left out: 0.6, with a beard 1) says how much of a nose that is.
- `top` 2 is parted on the doll's own left, the right side of the picture; 3 the other way round. Tied hair changes only its line over the forehead.
- `extra` 16 = large glasses. Without `beardC` a beard is a little darker than the hair; without `browC` grey hair has grey brows.
- The nose is a hill on the face (`noseHill`): `side` is its outline from the side, `mid` the line of its bridge from the front. The real light alone makes a dark
  bar under the tip that looks like a moustache, so the normals there are nearly flat and light, edge and nostrils are drawn. On dark skin more light is drawn.
  Under a mask it lies flat (`body.mask`).
- Skins and lips: full lips are the skin a little rosier, never a colour of their own. No wrinkles. Large ears do not come through hair that covers them.
- **Checks** `t_faces.mjs people|ends|nose|phone|tops|beards|moves|pics|hats|keep|time`: sheets of invented people in `out/faces-*.png`, to be looked at.

## Own play (built, `dress-play.js`)
| Step | What the child does | What happens |
|---|---|---|
| Ticket | picks one of four stories, or a play from the shelf | three scenes wait behind the curtain, each with a place and a light |
| Scene | draws what the story asks for, or any friend | it comes alive: stands, hops, flies, swims or sways, with a face if wanted |
| Red button | leads children and friends with the fingers, several at once; a tap is a trick | the ways are kept, up to 30 seconds; no countdown is shown |
| Green button | watches | scene after scene with curtain, applause and a bow |
| Shelf | plays it again, throws it away, brings it back | up to six plays |

**Data** `state.plays[]`: `{id, story, pic, scenes: [{set, mood, wish, got, who, from, tr, len, pic, voice, vat, vl}]}`. `tr` is `[time, who, x, z, y?]` or
`[time, who, 'a', trick]`; x is a share of the stage, so a play made upright also fits across. `state.gone` is the play thrown away last.
While a play is open `t.data.home` remembers where everybody stood; it is taken away on the way out and when the app opens again.
The children wear what they wear today, not what they wore then. Whoever was thrown away is left out.

**Voice** off until a grown-up allows it; recordings stay on the device and are not part of the cloud save.
- **The short way (`dress-talk.js`, stages `talk` and `said`):** a microphone in the first row, and among the buttons of a doll that was tapped. The doll
  listens (head to one side, looks at the child), 12 s at most; it stops by the red square or 1.5 s after the last word, and the doll says it at once, without
  the rests before and behind. One tap says it again, one records anew, a tap on another doll lets that one say it. One recording (`doll-said`) that the next
  one replaces; it is deleted on the way back to the first row. Check: `t_talk.mjs walk|rest|ways|no`.
- **Crossed means refused or switched off** (`voiceNo`), never "not asked yet": the owner twice did not find a microphone that looked switched off.
- **Found where it is used:** a microphone beside the red button. A tap brings the card for grown-ups (press and hold); after that a tap turns it
  on or off (`voiceRest`, kept on this device). The switch behind the gear takes the permission back.
- **Seen while recording:** a microphone beside the red square grows with the loudness; the doll that is led (else the child) moves its mouth, with a bubble
  beside it. If the microphone stops by itself, the sign is crossed. Without a sign nothing is recorded: door, card, panel and turning end it.
- **Heard at once:** after the red square the scene is shown with the voice (stage `heard`). One tap speaks to the same scene anew; the old voice goes only
  when the new one is kept. This also gives a voice to a scene that was played without one. Scenes with a voice carry the bubble on their picture.
- The music steps back and touches make no sound while the microphone is open. The loudness is only read, never saved.
- `vat`: seconds until the microphone was open, `vl`: length of the voice; a scene lasts until the last word.

**Left out of the approved drawing** the ring "tap where to draw": clothes already find their place by themselves.

**Checks** `t_play.mjs` (whole way), `t_play2.mjs fingers|close|turn|gone|late|wide`, `t_play3.mjs` (voice),
`t_play4.mjs walk|dub|ways|no` (finding and understanding the voice; the pretended microphone speaks).
