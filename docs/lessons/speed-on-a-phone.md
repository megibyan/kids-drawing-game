# The first picture must never wait for the graphics

**Rule:** never draw something whose shader is not ready, never ask the graphics driver a question while it is building one, and measure
inside an app on a phone, not on a Mac.

**Why:** 2026-12-25, iPhone 13 Pro, inside a WKWebView. The first launch after every update froze for 19 s, later launches for 1 s.
- About 70 shaders were built while the game waited. Large ones take up to 0.5 s each and are built one after another.
- `COMPLETION_STATUS` is not the end: the first *drawing* with a shader costs another 0.1-0.2 s. Twenty in one picture were a freeze of 4 s.
- Any question to WebGL (uniforms, status) waits for every shader still in the making.
- iOS keeps finished shaders between launches of the same app, so only a launch with new shaders shows the problem.
- An empty picture cost 9.9 ms of 16.6: the stock glow pass blended back into the multisampled picture, and an unused depth buffer was copied.

**How to apply:**
- `lab.js`: until its own shader is there, a thing is drawn with a tiny stand-in (`low`). Real ones are asked for one at a time (`lane`)
  and come in only in quiet moments (`quiet`). A new kind of material needs no extra work, but a new shader *variant* costs time: reuse.
- `glow.js`: the glow is added in the last step. Do not go back to `UnrealBloomPass` + `OutputPass`.
- Long calculations are generators cut into slices (`labBit`, `bakeBit`, `friendsBit`); sounds are computed in a worker (`sound-helper.js`).
- Measure with a different random line in every shader, otherwise the cache hides the problem.
- After the change: room visible after 3-6 s on the very first launch (drawing works after 0.3-0.8 s), about 1 s later; 11.7 ms per picture instead of 19.9.
  Not measured: iPad, other iPhones, a hot phone over a long time.
