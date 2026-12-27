KIT.md (base builder). The kit can be built on. Signatures at the top of worldkit.js stay as they are; additions are listed at the end here.

Read:  the comment at the top of worldkit.js (all of the API), then stub-world.js (a complete small world of 60 lines).
Yours: garden.js / wild.js / dress.js export gardenWorld / wildWorld / dressWorld. Today they are stand-ins: replace the whole file.
       words-<world>.js: German for every `name` of a button and every text. words.js merges them; Christmas wins if both have a key.

Build one world alone (nobody else's files are read, so nobody can break you):
       ./build-world.sh garden            -> out/w-garden.html
       ./build-world.sh garden -mine      -> out/w-garden-mine.html   (a second copy: PAGE=out/w-garden-mine.html node kit_test.mjs garden ...)
       ./build-world.sh all               -> out/w-all.html           (router, door, every world)
       The part after # in the address: de, en, notch (a phone with a notch), joined with &.
Test:  perl -e 'alarm 85; exec @ARGV' node kit_test.mjs garden c1 402x874
       checks c1 c2 c3 c4all c4one c4lose c4break c5 c6 c7 c8 c11 look; c9 only with `all`. More words after the size are kinds: ... c5 402x874 cat tree
       DPR=2 gives sharp pictures. They are in out/kt-*.jpg. Always look at them.
Own play-through: import { open } from './kit_test.mjs' (see its top).
In the page: window.G is the handle, G.kit the kit, G.debug() the state, window.S the errors.

Good to know
- The first things to decide: place(kit), camera, bounds, kinds. Everything else has a default.
- Parts: a creature is { kind, parts: { body, horn, ... } }. kit.begin({ kind, id, part }) asks for one more drawing. KIND.after() can ask for it by itself.
- thing.art.frame tells where on the paper something was drawn, so a horn can sit where the child put it.
- `light` sets the number of lamps once and for all. Use kit.hero(material) for ground and big things: it keeps colours true at night.
- samples(kit): hand in one object per new material, otherwise its first use costs a moment.
- Never write to thing.x / thing.z yourself while it walks: move body.root, the kit reads it when it saves.
- Names of buttons you must not use: door back sound camera grown time ready done undo unline recolour redraw smaller bigger bin chosen close-tray drop-bin.

Additions since the start (nothing was renamed or removed)
- WORLD.stop(kit), WORLD.turned(port, kit), WORLD.music. stop comes after all bodies are disposed.
- handle.pause(true|false): worlds.js calls it while the door is open.
- kitdemo: the example world, always built from stub-world.js: ./build-world.sh kitdemo. Use it to see whether a fault is in the kit or in your world.
- kit.puffed takes a coarser body when many things stand there (46, 34 from 8 things, 26 from 15). Give `fine` to decide yourself.
- A new thing without x is placed beside the others on the glass, no longer behind them. The size grip never lies under a button.
- t_kit.mjs: card, second finger, cancelled drag, clear and bring back, full memory, 24 things, damaged save, Reduced Motion (kitdemo only).
- c5 empties the place before each kind, so that nothing stands in front of the thing under test.
- The bin takes a carried thing only after the finger has travelled 80 logical px: on a low screen it can come up right under the finger.
- Saves: anything unknown or damaged is written back or kept under -bad; clearing and bringing back change places (-old). t_keep.mjs holds this.
- What the cloud passes over: only x, y, z of a thing itself, data.home, and state.sel, state.cur, state.dress. A new value that changes with nobody touching the glass
  must be added in sync.js (bare, essence) AND Cloud.swift (made), or two devices send for ever: run t_saves.mjs <world>, then u_sync.mjs and swift-sync-test/run.sh.
- debug().full: the memory is full; a picture of a full toy box stands under the door button ([data-sign=full]).
- Painting: a stroke may begin beside the body; it paints from the moment it reaches it. Only a stroke that begins clearly away from the body turns it.
- `fill` colours at once; tapping the body with it still works. The same colour twice is one step for undo.
- A button that has just come up where the finger tapped rests for 0.7 s (within 110 logical px of the tap). Buttons that stood there before, or further away, answer at once.
  Tests: T.act waits for it by itself; own drivers ask G.resting('<id>') first.
- The finish buttons show the child's own thing in that material. A world that puts its own pictures into finishIcons keeps those.
- Voices for plays: voice.js (its top says all). `voice: true` in the world puts the switch into the grown-ups' panel. Ask env.sound.on before voicePlay: a recording
  does not know the sound button. Test: node t_voice.mjs, node t_voice.mjs 402x874 no (refused). In a built page the functions are TreeLab.voice.
- Check `touch` (kit_test.mjs) plays all this with real touch events: node kit_test.mjs kitdemo touch 402x874. T.finger(points, ms) is the finger.
- The kit moves the finished picture clear of the buttons (`framed`, `subject`, `kit.fov`, `kit.plainView`, `kit.clearView`, `kit.hidden`): see docs/lessons/the-picture-gives-way-to-the-buttons.md.
  Test: node t_cover.mjs <garden|wild|dress> <size> [play,chosen,hands,paper,trays] [pics].

## One row on a phone, and the star
`ui.row(list, key)` folds the row to one line on a phone; `key` names the row, so that it stays open while it is the same one. `null` never folds (things to choose from). `def.whole` keeps the rows of a world whole. Reserved button names: `more9` (the folder), `hint9` (the star, hints.js). The star reads `aria-label`: the label says what the button does.
