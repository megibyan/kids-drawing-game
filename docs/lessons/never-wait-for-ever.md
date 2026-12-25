# Never wait for ever for the graphics

**Rules**
- Every wait for the graphics chip has a time limit. `ready1()` in `lab.js` asks for the link state after 4 s without progress; that question
  always gets an answer. `letGrow()` goes on after 9 s in any case. A place whose making fails is made again with the same tree.
- Test with `t_stuck.mjs`: `M=all` and `M=one` (shaders that never report ready), `M=lose` (lost graphics), `M=break` (making a place fails).
- "Works on my phone" is one chip. Ask which phone the tester has before saying a fault cannot be reproduced.

**Why:** build 5 (2026-12-25). On an iPhone 17 Pro the editing buttons never came and the buttons for trees and places did nothing. It was fine
on an iPhone 13 Pro and in the simulator. A shader that never reports `COMPLETION_STATUS_KHR` leaves the game in "growing" for ever, which looks
exactly like that. Whether this is what happened on the 17 Pro is **unverified**; the small line in the grown-ups' panel tells (p = shaders that
had to be pushed, then any errors). It stays on the device.
