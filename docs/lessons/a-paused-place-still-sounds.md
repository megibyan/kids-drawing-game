# A paused place still sounds

**Rule** Whatever runs outside the picture loop (microphone, voice, timers) must be ended by every way out: the door, the photo card, another world,
a save that arrives, turning the device. In the kit these are `rest(kit)`, `stop()` and `start(kit)`.

**Why** 2026-12-26: pausing stopped the pictures, so the scene stood still while the microphone went on, and a recording ran into the next world and
replaced the good one there. All tests were green; a reviewer who had not written the code found it by reading.

**How to apply** For each new thing that sounds or records, list the ways out and test each (`t_play3.mjs`). Give every take its own name and delete
the old one only after the new one ended well.
