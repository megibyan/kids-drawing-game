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

## What a shader costs on a new device (app in a simulator that never ran the game)

- **Reading a texture is the dear part, not the calculating.** One large material cut off line by line: 20 ms without any texture, about 220 ms with the
  first one, about 700 ms with shadow and surroundings. Taking out lamps, loops or unused functions changed nothing. A blur of three lines costs 270 ms.
- So a good stand-in reads no texture, and merging two shaders is no gain if the merged one reads one texture more ("has a picture" was tried: nothing won).
- Each *different* fragment shader costs. A different switch with the same resulting text costs 1-8 ms.
- **First picture = stand-ins only.** Hidden samples and things of several materials asked for dear shaders behind the cover, and one tiny shader waited
  behind them. The pane nobody draws on had eight shaders of its own before the first picture.
- **A stand-in must paint like its material.** If the colour is worked out in the shader, a plain stand-in is white (leaves, grass, cloth, no eyes).
  `userData.paints` lets the stand-in use the same code for colour and shape. Look at the first picture while the large shaders are held back.
- three.js did not report a stand-in whose shader failed to link: the cape was simply missing. Ask `getShaderInfoLog` and `getProgramInfoLog` yourself.

## A hot phone, and thousands of thin needles (2026-12-28, iPhone 13 Pro, app, heat level "serious")

- The Christmas tree cost half of each picture: 23 pictures a second, while the other worlds kept 60. Not the shader (a much cheaper one gained 2 ms of 37)
  but the **number of tiny triangles that reach the glass**. Closed cones are drawn from one side only, branches pointing away from us are folded up in the
  vertex shader (`hBack`), a slow phone redraws the shadows every fourth picture: about 45, and up to 60.
- Find the dear part by leaving things out: patch the draw calls of WebGL in the running app (no shadows, no crowds, one-pixel scissor) and compare each with
  the full picture **right before and after**. A hot phone swings between 20 and 50 every 14 seconds with the very same work, so single numbers mean nothing.
- A thin triangle gives colours below zero at its edge. `MeshLambertMaterial` does not cut them off: one such dot became endless and the glow painted the whole screen white.
- "A softer picture did not help" is only true when it is 30 before and 30 after (power saving). Everything else is heat.
