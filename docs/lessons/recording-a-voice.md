# Recording a voice beside the game's sound

**Rules**
- The app records with `playAndRecord` + `mixWithOthers` + `defaultToSpeaker` and afterwards sets the app's one category again (`playback`, `mixWithOthers`).
  The session stays active: ending it could stop the music.
- Always call `voiceStop()` when a scene ends, even if `voiceRecord()` has not answered yet. Opening the microphone takes time.
- The limit of 3 s covers a slow microphone: then the recording is dropped and the child goes on without voice.

**Why:** measured 2026-12-26 in the simulator (iOS 27.2): web sound kept running at full speed before, during and after a recording, and the category was
back each time. Opening the microphone took 0.25 s, but more than 3 s the first time on a freshly made, busy simulator.
Not checked: a real device (loudness of the music while recording, silent switch, phone call, headphones).

**How to apply:** `Voice.swift` logs each step with the category in Debug builds ("voice: ..."). The browser version is tested by `t_voice.mjs`.
