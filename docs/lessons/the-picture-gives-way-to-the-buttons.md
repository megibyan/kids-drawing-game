# The picture gives way to the buttons

**Rules**
- Where the buttons really are decides what of the glass is free: their boxes are measured (`boxesNow` in `worldkit.js`), never guessed from the size of the screen.
  Rows wrap to two or three lines on a phone, and every tray has another height.
- The camera of a world stays where the world put it. The kit moves the finished picture aside and makes it a little smaller (`setViewOffset` and `fov`),
  so `px`, `ray` and `frameOf` stay right and nothing in the save changes.
- Whoever asks "how far does the glass reach" uses `kit.fov`, not `kit.cam.fov`. Otherwise a smaller picture lets the animals walk further out,
  they are covered again, and the picture shrinks once more.
- Nothing moves under a finger, while drawing or painting, or because somebody only walks past a button. For a trifle (cost under 0.12) nothing moves either.
- Whoever takes the camera over calls `kit.plainView()` first (the journey does).

**Why:** on 2026-12-27 the owner saw buttons over things on a phone. Measured with full places: a flower lay 58 % under buttons on 375x667,
a pterosaur 42 % on 320x568, an apple with its tools open 34 %.

**How to apply:** `node t_cover.mjs <world> <size>` counts the squares of every thing under the boxes of the buttons, in play, chosen, let go at a button, made bigger.
Give a small phone its own safe area (20 at the top, 0 below): with that of a phone with a notch the numbers are worse than the truth.
