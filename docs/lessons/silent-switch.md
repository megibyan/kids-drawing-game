# The silent switch: the game's own sound button decides

**Rule:** the audio category is `playback` (native and `navigator.audioSession.type`), so the button works on a silent phone. A phone on
silent only makes the game *start* without sound; that is never saved.

**Why:** iOS has no question for the switch. `Silent.swift` plays half a second of nothing as a system sound: on silent it ends at once.
Measured 2026-12-25: iPhone on silent 16-72 ms, simulator (has no switch) 550-1180 ms. The limit is 250 ms.
Not checked: a real phone with the switch on "ring", and hearing the sound on a silent phone.

**How to apply:** the answer can come before the page exists or before the saved game is loaded. Both cases are handled (`hush()`, `mute9`)
and tested in `t_silent.mjs`.
