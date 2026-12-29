# Little tasks: the design

Why: `docs/research/learning.md`. Owner's wish of 2026-12-27: ask the age, then a learning question about every 5 minutes.

1. **Age first.** Three cakes with candles: 3-4, 5-6, 7-8. Understood without reading. It can be skipped; then no task comes. Kept on this device only. Behind the gear: age, and tasks off, every 5 or every 10 minutes.
2. **When.** After 5 minutes of real play (a resting screen does not count), only in the open place, never while drawing, painting, carrying or with a card open.
   A friend shows a bubble. A tap opens it. Whoever does not tap goes on playing; the bubble leaves by itself and nothing is said about it.
3. **What.** The child's own drawings are what is counted, compared and put in rows. Spoken in all seven languages, always shown as well.
4. **Wrong does not exist.** First miss: the hint shows the way (things are counted one by one). Second: fewer answers. Then the friend does it together with the child.
5. **Steps.** Two solved at once without help: a step up. Two with help: a step down. Each skill on its own. No points, no streaks, no praise for coming back.
6. **After it** something small happens in the place, the same whether help was needed or not.
7. This changes one rule: the voice may ask, but only inside an opened task.

Skills: `count`, `give`, `more`, `pattern`, `shape`, `sum`, `less`, `groups`. Later: drawing the answer (a shape, the other half of a butterfly), letters.
`learn.js` holds the rules without screen or 3D; `t_learn.mjs` checks them in node.

**The voice.** Recordings made once and packed into the app, one file for each language (`ios/App/voices`); the game never speaks with a voice of the
device, so a text without a recording is only seen. `prototype/voices/README.md` tells how they are made and how to change to another service. Whoever changes a sentence, or lets a task use new
numbers, runs `t_voices.mjs`: it fails for every text without a recording. A new `speak()` in `learn-ui.js` has to be told to `spoken()` there.
