// One touch, one answer. A button that acts when the finger is lifted may be gone, or something else may lie under the finger, when the browser
// sends the click that belongs to the same touch. swallow() keeps that late click from everybody. It waits for exactly one touch: the next
// pointerdown ends it, so a quick second tap counts. Clicks from the keyboard, from VoiceOver (detail 0) and from code (not trusted) pass.
let armed = false;
export function swallow() {
  armed = true;
}
// listening from the start, so that these belong to nobody's place (letgo.js)
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', () => (armed = false), true);
  window.addEventListener(
    'click',
    (e) => {
      if (!armed || !e.isTrusted || !e.detail) return;
      armed = false;
      e.stopImmediatePropagation();
      e.preventDefault();
    },
    true,
  );
}

// A picture was chosen and is gone at once; small children tap twice. For a moment the same spot is deaf, or the second tap would press what
// lay below the picture. Everywhere else, and a moment later, every touch counts as always.
let spot = null;
export function deaf(x, y, ms = 550) {
  spot = { x, y, to: performance.now() + ms };
}
if (typeof window !== 'undefined')
  for (const k of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click'])
    window.addEventListener(
      k,
      (e) => {
        if (!spot || !e.isTrusted || (k === 'click' && !e.detail)) return;
        if (k === 'pointerdown') {
          spot.id = performance.now() < spot.to && Math.hypot(e.clientX - spot.x, e.clientY - spot.y) < 70 ? e.pointerId : null;
          if (spot.id === null) return void (spot = null);
        }
        if (spot.id === undefined || (k === 'pointerup' && e.pointerId !== spot.id)) return; // the touch that chose, or another finger
        e.stopImmediatePropagation();
        if (e.cancelable) e.preventDefault();
      },
      { capture: true, passive: false },
    );
