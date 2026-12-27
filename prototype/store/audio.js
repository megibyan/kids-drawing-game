// The sound of the page is written down instead of played: every AudioContext is an offline one whose clock is the clock of the page (clock.js).
// The game plans its notes against `currentTime`, so what is rendered at the end is what a phone would have played. No helper beside the page: sounds are there at once.
(() => {
  const RATE = 48000, LONG = 200, all = []; window.Worker = undefined;
  const Off = window.OfflineAudioContext;
  window.AudioContext = window.webkitAudioContext = function () {
    const c = new Off(2, RATE * LONG, RATE), t0 = performance.now();
    Object.defineProperties(c, { currentTime: { get: () => (performance.now() - t0) / 1000 }, state: { get: () => 'running' }, resume: { value: async () => {} }, suspend: { value: async () => {} }, close: { value: async () => {} }, outputLatency: { value: 0 } });
    all.push([c, t0]); return c;
  };
  /** Stereo samples between two moments of the page's clock (ms), as base64 of Float32, left and right by turns. */
  window.SOUND = async (ranges) => {
    const parts = [];
    for (const [c, t0] of all) parts.push([await Off.prototype.startRendering.call(c), t0]);
    return ranges.map(([a, b]) => {
      const n = Math.round(((b - a) / 1000) * RATE), o = new Float32Array(n * 2);
      for (const [buf, t0] of parts) for (let k = 0; k < 2; k++) { const d = buf.getChannelData(k), s = Math.round(((a - t0) / 1000) * RATE); for (let i = 0; i < n; i++) o[i * 2 + k] += d[s + i] || 0; }
      const u = new Uint8Array(o.buffer); let q = ''; for (let i = 0; i < u.length; i += 32766) q += btoa(String.fromCharCode(...u.subarray(i, i + 32766))); return q;
    });
  };
  const at = Object.getOwnPropertyDescriptor(Event.prototype, 'timeStamp'), seen = new WeakMap();
  Object.defineProperty(Event.prototype, 'timeStamp', { get() { if (!seen.has(this)) seen.set(this, performance.now()); return seen.get(this); }, configurable: true });
})();
