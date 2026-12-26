// Added after speed-probe.js in the app of the simulator (speed-sim.sh): goes through all changes between two worlds by the picture in the door, twice,
// and leaves the times as a save called "speed", which the app writes into a file.
(async () => {
  const z = (ms) => new Promise((r) => setTimeout(r, ms)), W = ['xmas', 'garden', 'wild', 'dress'], out = { start: null, first: {}, again: {} }, g = () => window.game || window.G;
  const until = async (f, ms = 25000) => { for (const e = performance.now() + ms; performance.now() < e;) { try { if (f()) return true; } catch (e) { /* not yet */ } await z(30); } return false; };
  const press = (b) => { const r = b.getBoundingClientRect(), o = { bubbles: true, cancelable: true, composed: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, button: 0 }; for (const t of ['pointerdown', 'pointerup']) b.dispatchEvent(new PointerEvent(t, { ...o, buttons: t === 'pointerdown' ? 1 : 0 })); b.dispatchEvent(new MouseEvent('click', { ...o, detail: 1 })); };
  const tell = () => webkit.messageHandlers.store.postMessage({ k: 'speed', v: JSON.stringify(out) });
  await until(() => PROBE.t.whole !== undefined || (document.querySelector('.dr') && PROBE.t.screen !== undefined), 40000); out.start = PROBE.say(); tell(); let at = g().debug().world;
  if (window.START9) { const n = performance.getEntriesByType('navigation')[0] || {}, r = performance.getEntriesByType('resource').map((e) => [e.name.split('/').pop(), Math.round(e.startTime), Math.round(e.responseEnd)]); out.start = { ...out.start, html: Math.round(n.responseEnd || 0), files: r, ran: window.RAN9, dom: Math.round(n.domContentLoadedEventEnd || 0), origin: Math.round(performance.timeOrigin) }; out.done = true; return tell(); }
  if (window.PAUSE9 && g().resters) { // nobody touches the glass for a while: are the others ready, and did the picture on the screen stand still meanwhile?
    let last = performance.now(), gaps = [], when = [], on = true; const t0 = last, f = (t) => { const n = performance.now(); if (n - last > 50) { gaps.push(Math.round(n - last)); if (n - last > 200) when.push([Math.round(last), Math.round(n - last), g().resters.map((e) => e.id + (e.whole ? '+' : '')).join()]); } last = n; if (on) requestAnimationFrame(f); }; requestAnimationFrame(f);
    await until(() => g().resters.length >= 3 && g().resters.every((e) => e.whole), 45000); on = false; out.pause = { ms: Math.round(performance.now() - t0), stops: gaps.length, sum: gaps.reduce((a, b) => a + b, 0), longest: Math.max(0, ...gaps), when, gaps: gaps.sort((a, b) => b - a).slice(0, 8), resters: g().resters, slow: PROBE.slow }; out.done = true; return tell(); }
  const go = async (w, to) => {
    await z(1200); for (let i = 0; i < 4 && !document.querySelector('.dr'); i++) { const b = document.querySelector('[data-act=door],[data-act=places]'); if (b) press(b); await z(500); }
    const b = document.querySelector(`[data-world=${w}]`); if (!b) { to[at + '>' + w] = 'no door'; return; }
    PROBE.want = w; const t = performance.now(); let answer = 0; PROBE.reset(); PROBE.zero = t; requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = () => { answer = Math.round(performance.now() - t); }; c.port2.postMessage(0); }); press(b);
    await until(() => PROBE.t.whole !== undefined && !document.querySelector('.dr')); const r = PROBE.say(); to[at + '>' + w] = [answer, r.screen, r.touch, r.ready, r.whole, r.gap, r.programs]; at = w; tell();
  };
  const trip = ['garden', 'wild', 'dress', 'xmas', 'wild', 'garden', 'dress', 'garden', 'xmas', 'dress', 'wild', 'xmas'];
  for (const w of trip) await go(w, out.first); for (const w of trip) await go(w, out.again); out.errors = window.__e || []; out.done = true; tell();
})();
