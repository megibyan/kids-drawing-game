# Something laid over every world

**Rules** for anything that `worlds.js` shows over the places (the little tasks, a door, a notice)
- Register window listeners before the first `start()`. A listener added while a world is running counts as that world's and is removed with it (`letgo.js`).
- Ask the place on the screen for the state of the sound (its button, or `debug().sound`). `sound.on` is only brought up to date when a world is left.
- Look at the stage again while it is shown, not only when it is about to be shown: the child goes on playing underneath.
- A hint that is only spoken is no hint with the sound off. Every one has a picture.
- Give each spoken number its time. One every 0.6 s cuts off the long ones: "fünfundzwanzig" took 1.55 s with a Mac voice.
- In a pattern, shuffle which picture stands for which place, else one picture is always the answer.

**Why:** the review of 2026-12-27 found all of these in the little tasks after their own tests were green. Those tests began at the door, where no world
owns a listener, and never changed the world, switched the sound off, or began a drawing with the bubble on the screen.

**How to apply:** `t_learn_review.mjs` holds one check for each. Not checked: the voice on a real device.
