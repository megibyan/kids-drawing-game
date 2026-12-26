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
