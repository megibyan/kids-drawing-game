# Worlds: the design every builder follows

Status 2026-12-26. Christmas is one world of four. Research behind the choice: `docs/research/themes.md`.

## A. Decision
The child draws something and it comes alive in 3D. Every world is that sentence again. Nothing is ready-made that the child could draw.

| Id | World | The child draws | What comes alive |
|---|---|---|---|
| `xmas` | Christmas (exists, `game.js`) | tree, toys, lights, snowflakes | tree grows, toys walk |
| `garden` | Garden with animals | a tree or flower outline, its fruit, leaf or blossom; an animal outline and its fur | plant grows out of the ground and bears the child's fruit; animals puff up, get legs and eyes, walk, eat the fruit, sleep at night |
| `wild` | Dinosaurs and unicorns | a creature, then its horn, spikes, wings or tail | it hatches from an egg the child painted, stomps or gallops, answers taps |
| `dress` | Dress-up stage | a dress, cape, trousers or crown on a figure, its pattern | the cloth becomes 3D on a princess, knight, superhero or pirate, who twirls and walks a stage |

**Age** 3 to 8, both girls and boys. **No licensed or look-alike characters.** Figures in `dress`: at least four, different skin and hair, never sexualised, plain
long-sleeved body suit under everything.

**Rules for all worlds** (from `.claude/rules/kids-game-rules.md` and from what playing with children showed us)
1. No reading needed. A picture button must show what will HAPPEN, not a noun (the firefly button was taken for a bee and nobody knew what it did).
   The first time a tool opens, a ghost finger shows it once, in the scene, for under 3 s; any touch ends it.
2. A ready button ends a drawing. Weird outlines are kept, never corrected into a stock shape. Help is a light tidy only.
3. Everything made can be chosen by a tap, changed (redraw, recolour, pattern, size, place) and taken away. Everything taken away can be brought back.
4. A thing is only removed when it is clearly dragged away or put in the bin. A failed drop returns it.
5. Patterns drawn inside an outline are kept: closed loops become holes, lines are raised (`relief.js`).
6. A tap on a made thing always goes to that thing, never to a bystander.
7. Every touch answers at once. Nothing blocks: no growing, hatching or walking stops the child from drawing on.
8. The last state is saved after each change and is there on reopening.
9. No countdown, streak, pleading, sad face, shop, link or text prompt. Animals are never hungry, ill or lonely.
10. Sound on/off is always visible. Reduced Motion has a calm variant. Buttons keep clear of the notch and the home bar.
11. Touch areas at least 2 cm on the glass for what a small child must hit; never fewer than 64 logical px.
12. Speed: first picture under 1 s, place under 3 s on a phone, 50+ pictures a second at sharpness 2. Never wait for the graphics without a time limit.

## B. Contract
Working tree: one folder, one owner per file. Christmas stays in `game.js`/`lab.js`/`ui.js`.

| File | Owner | What |
|---|---|---|
| `worldkit.js` | base, frozen afterwards | what every new world needs, see below |
| `worlds.js` | base, then door | registry, starts and stops worlds, remembers the last one |
| `creatures.js` | animals | outline -> living creature; used by `garden` and `wild` |
| `wild.js`, `wild-*.js` | animals | the dinosaur and unicorn land |
| `garden.js`, `garden-*.js`, `plants.js` | garden | the garden and what grows |
| `dress.js`, `dress-*.js`, `cloth.js` | dress | figures, cloth, stage |
| `game.js`, `ui.js`, `sync.js`, `words.js` part `XMAS`, `door.js` | door | Christmas changes, picker, saves across devices |
| `words-<world>.js` | each world's owner | English keys to German; `words.js` merges them (base sets this up) |
| `t_<world>*.mjs` | each world's owner | play-throughs |

**A world** is `export const <id>World = { id, name, icon(size) -> svg, start(host, env) -> handle }`.
`env = { save, load, sound, lang, notch, calm, door(), picture(blob), health(line) }`. `door()` opens the picker.
`handle = { stop(), debug(), silent(), cloud(c) }`. `debug()` returns at least
`{ stage, ready, waiting, pushed, dpr, things: [{ id, kind, x, y, r, selected }], undo, bin, ills }` with screen positions, for tests.
Only one world is alive. `stop()` saves, frees the graphics context, sounds, timers and listeners.

**Save keys** `world-garden-v1`, `world-wild-v1`, `world-dress-v1`; last world `world-last`. Text JSON with `at` (ms). Pictures as JPEG or PNG data URLs,
at most 512 px. Under 1.5 MB for a world. `grow-tree-v1` keeps its format; old saves must open.

**worldkit.js** gives: renderer and frame loop with the sharpness rule, time-limited shader waits (`ready1`), low stand-ins or a prepared cover while loading,
rotation without rebuilding, layout and logical size, buttons and trays in the style of `ui.js`, the drawing layer (stroke in, ready, undo, tidy), the painting table with
pens, patterns, fill, photo, puffed bodies (`puffGeometry`, `relief`, `finish`), picking with "nearest made thing wins", drag with safe drop, select ring and its tools
(redraw, recolour, smaller, bigger, bin), undo and bring-back bin, day/night slider, ghost finger, sound, save, photo card (`card.js`), parent panel line.

## C. Checks (each is a test or a named picture)
C-1 every world: empty start -> draw -> ready -> alive within 5 s, at 402x874, 874x402, 834x1194, 1194x834.
C-2 close and reopen at every stage: same things, all buttons.
C-3 rotate at every stage: complete picture within 100 ms, no error.
C-4 `M=all|one|lose|break` of `t_stuck` for every world: never stuck.
C-5 choose, redraw, recolour, resize, move, bin, bring back for every kind of thing; 10 small moves never remove anything.
C-6 weird outlines: dot, line, zigzag, spiral, five fingers, very long scribble. Always something alive, never an error.
C-7 German: no English left, nothing cut off.
C-8 40 fast random taps for 20 s: no error, no dead button.
C-9 switch worlds 12 times: memory and contexts do not grow, each world comes back as it was.
C-10 all earlier Christmas tests stay green.
C-11 no button overlaps another or the notch at the four sizes and 320x568.
