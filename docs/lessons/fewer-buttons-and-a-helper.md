# Fewer buttons on a phone, and a star that says what they do

**What went wrong.** On a phone the tools filled three rows, up to a third of the glass, and children could not tell what the pictures meant.

**What helped**
- One row on a phone (`prototype/fold.js`). What does not fit lies in a folder that shows small pictures of what is inside, so nothing vanishes
  without a trace. The green tick and the way back always stay outside. Tablets are unchanged.
- The width of a row is added up from known button widths, not measured: a world that gets ready out of sight has no size yet.
- The bar for day and night is a sun until it is touched.
- A star (`prototype/hints.js`) goes from button to button: large picture, words, voice. Its words come from the `aria-label` of the button, so a new
  button is explained as soon as it has a name. A name therefore has to say what the button does, not what it is called.

**What to watch**
- A button in the folder is still in the page, with no size. A test that looks for buttons must leave out `.in9`, or open the folder first
  (`kit_test.mjs` does it by itself).
- `more9` and `hint9` are reserved names for buttons. A tray that shows things to choose from passes no key to `ui.row` and is never folded.
- The folder may be opened by the star only once, or the two take turns for ever.
- A button placed by hand at the top must be named in the first style lines of `ios/App/web/index.html`, or it lies under the notch of an iPhone.
  A desktop browser has no notch and does not show it; the simulator does.
- Names said by the star are recorded from `prototype/voices/names.mjs`. A new name is spoken by the voice of the device until it is recorded.

**Checked** in a desktop browser at 320x568, 375x667, 402x874, 667x375, 874x402 and 834x1194: `node t_hints.mjs <size> <world> [rows|star]`.
The Christmas world also in the simulator (iPhone 17e): ten buttons told, the star below the notch. Whether children understand the star is not known yet.
