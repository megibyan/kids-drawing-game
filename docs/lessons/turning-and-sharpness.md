# Turning the phone, sharpness, and taps next to a friend

**Rules**
- Turning the screen never rebuilds the place. `turnRound()` runs at the start of a frame, before anything is shown, and `settle9()` moves
  only what stands somewhere else (friends, presents, other trees, walkers, moon and sun).
- Sharpness starts at 2 and never goes below 1.5. It changes at most twice, only when the phone is steadily too slow. Hitches do not count.
- A tap that lands on a toy belongs to the toy, whoever stands beside it.

**Why:** build 4 (2026-12-25). Turning rebuilt everything: lag, stretched pictures and an error each time. The first launch's hitches counted as
"slow phone", so the picture went down to 0.8 step by step while playing: soft, and a visible jump each time. A toy hanging beside the robin
could not be chosen, because the robin took the tap, so its editing buttons never came.

**Measured** on an iPhone 13 Pro in the measuring app at sharpness 2: 54-56 pictures per second, room after 0.9 s, 2.8 s with new shaders.
Not checked: turning a real phone, iPad, flicker on a real phone.

**Tests:** `t_rot.mjs`, `t_tap.mjs`, `t_left.mjs` (close and reopen in every mode), `t_flick.mjs` (single flashing pictures).
