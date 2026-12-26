# A desktop browser hides faults of the app

**Rules**
- Run each new screen once in the real app on a simulator before calling it finished: fresh start, notch, home bar, iPad.
- Use real touch in browser tests (`TOUCH=1`, `Input.dispatchTouchEvent`), not only the mouse.
- Canvas `filter` does nothing in WebKit. Blur by drawing a small canvas over itself (`blurred()` in `worldkit.js`).
- Soft see-through pictures for 3D come from `soft()` in `look-kit.js`, never straight from a clear canvas. WebKit adds noise to gradients, differently in
  red, green and blue; many faint layers become coloured specks (mist, smoke).
- Whoever takes something away on `pointerup` must swallow the late `click` that follows a touch (`tap.js`).
- Only one side shifts buttons for the notch: the kit does it for its worlds, the page (`index.html`) for Christmas.

**Why:** 2026-12-26. Three worlds passed all checks in headless Chrome. The app then showed blocky hills behind the drawing (no blur), the day slider
on top of the camera button (shifted twice), and a first screen without any way to the new worlds. A critic with real touch found that the picker's
back arrow reopened the picker: the click landed on the button below. No mouse test had seen it.

**How to apply:** `ios/App` with a probe script in a private simulator set; look at the picture, do not only read the state.
