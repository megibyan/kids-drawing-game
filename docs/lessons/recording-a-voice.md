# Recording a voice beside the game's sound

**Rules**
- The app records with `playAndRecord` + `mixWithOthers` + `defaultToSpeaker` and afterwards sets the app's one category again (`playback`, `mixWithOthers`).
  The session stays active: ending it could stop the music.
- Always call `voiceStop()` when a scene ends, even if `voiceRecord()` has not answered yet. Opening the microphone takes time.
- The limit of 3 s covers a slow microphone: then the recording is dropped and the child goes on without voice.

- Show what the microphone is for at the place where it is used, and play the voice back at once. A switch behind the gear is not found, and a voice that
  is heard only in the premiere is not understood (owner, on a real device, 2026-12-26).
- The voice belongs one tap away in the first row, and a button that was never used must not look switched off (owner, twice not found, 2026-12-27).
- The end of speech is measured against how loud the child was (a quarter of the loudest), not against silence: the music goes on softly.
- Read the loudness by asking (`level`, about every 55 ms); the quiet of the room is the zero, not a fixed number.

**Why:** measured 2026-12-26 in the simulator (iOS 27.2): web sound kept running at full speed before, during and after a recording, and the category was
back each time. Opening the microphone took 0.25 s, but more than 3 s the first time on a freshly made, busy simulator.
In the simulator (same day) the answer to `level` took up to 9 ms, and a quiet room gave -51 to -44 dB.
Not checked: a real device (loudness of the music while recording, silent switch, phone call, headphones).

**How to apply:** `Voice.swift` logs each step with the category in Debug builds ("voice: ..."). The browser version is tested by `t_voice.mjs` and `t_play4.mjs`.
Chrome reads a sound file as microphone only with `--disable-features=AudioServiceSandbox`; without it there is silence and no error.
