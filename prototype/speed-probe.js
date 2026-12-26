// Runs in the page before anything else (speed.mjs in Chrome, START_JS in the app of the simulator) and notes when things happen, in ms since the page was asked for.
// Only for measuring; it is never part of the game.
(() => {
  const P = (window.PROBE = { t: {}, gap: 0, late: 0, gl: { calls: 0, tris: 0, programs: 0 }, frames: null, app: 0 });
  const g = () => window.G || window.game, put = (k) => { if (P.t[k] === undefined) P.t[k] = Math.round(performance.now()); };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') P.t.paint = Math.round(e.startTime); }).observe({ type: 'paint', buffered: true }); } catch (e) { /* not there */ }
  const G2 = window.WebGL2RenderingContext && WebGL2RenderingContext.prototype;
  if (G2) for (const [k, n, i] of [['drawElements', 1, 0], ['drawArrays', 2, 0], ['drawElementsInstanced', 1, 4], ['drawArraysInstanced', 2, 3]]) { const f = G2[k]; G2[k] = function (...a) { P.gl.calls++; if (a[0] === 4) P.gl.tris += a[n] / 3 * (i ? a[i] : 1); return f.apply(this, a); }; }
  if (G2) { const f = G2.linkProgram; G2.linkProgram = function (p) { P.gl.programs++; return f.call(this, p); }; }
  // calls that hold everything up: name, ms, when, size of the canvas (0: not in the page)
  P.slow = []; if (G2 && window.PAUSE9) for (const k of Object.getOwnPropertyNames(G2)) { const d = Object.getOwnPropertyDescriptor(G2, k); if (typeof d.value !== 'function') continue; const f = d.value; G2[k] = function (...a) { const t = performance.now(), r = f.apply(this, a), e = performance.now() - t; if (e > 40) P.slow.push([k, Math.round(e), Math.round(t), this.canvas && this.canvas.isConnected ? this.canvas.width : 0]); return r; }; }
  if (window.PAUSE9) { const C = HTMLCanvasElement.prototype, f = C.getContext; C.getContext = function (k, ...a) { const t = performance.now(), r = f.call(this, k, ...a), e = performance.now() - t; if (e > 40) P.slow.push(['getContext ' + k, Math.round(e), Math.round(t), 0]); return r; }; }
  // script of one picture: everything that runs in requestAnimationFrame
  const raf = window.requestAnimationFrame.bind(window); let at = 0, sum = 0, was = [0, 0];
  window.requestAnimationFrame = (f) => raf((t) => { const a = performance.now(); try { f(t); } finally { const d = performance.now() - a; if (P.frames) { if (at !== t) { if (at) P.frames.push([+sum.toFixed(2), P.gl.calls - was[0], Math.round(P.gl.tris - was[1])]); at = t; sum = 0; was = [P.gl.calls, P.gl.tris]; } sum += d; } } });
  P.count = (ms) => new Promise((ok) => { at = 0; sum = 0; was = [P.gl.calls, P.gl.tris]; P.frames = []; setTimeout(() => { const F = P.frames.slice(1); P.frames = null; const mid = (i, q = .5) => { const s = F.map((f) => f[i]).sort((a, b) => a - b); return s[Math.floor(s.length * q)] || 0; }, avg = (i) => F.reduce((a, f) => a + f[i], 0) / Math.max(1, F.length); ok({ pictures: F.length, script: +avg(0).toFixed(2), mid: mid(0), p95: mid(0, .95), calls: Math.round(avg(1)), callsMax: mid(1, 1 - 1e-9), tris: Math.round(avg(2)) }); }, ms); });
  P.reset = () => { P.t = {}; P.gap = P.late = 0; P.zero = performance.now(); P.gl.programs = 0; last = performance.now(); done = false; raf(look); };
  let last = 0, done = false, polled = 0;
  function look() {
    const n = performance.now(); if (P.t.touch !== undefined) { P.gap = Math.max(P.gap, Math.round(n - last)); if (n - last > 50) P.late += Math.round(n - last - 50); } last = n;
    const q = g(); let there = !P.want; if (!there && q) try { there = q.debug().world === P.want && !document.querySelector('.dr'); } catch (e) { /* not yet */ } if (q && there) { put('game'); if (document.querySelector('.f,.xt,.dr,.wk')) put('screen'); if (document.querySelector('canvas.f')) put('touch');
      if (n - polled > 40) { polled = n; let d; try { d = q.debug(); } catch (e) { d = {}; } const w = !P.want || d.world === P.want; if (w) { if (d.stage && d.stage !== 'making') put('touch'); if (d.ready) put('ready'); if (d.ready && d.waiting === 0) { put('whole'); done = true; } } } }
    if (!done) raf(look);
  }
  raf(look);
  P.say = () => { const z = P.zero || 0, o = {}; for (const k in P.t) o[k] = P.t[k] - Math.round(z); return { ...o, gap: P.gap, late: P.late, programs: P.gl.programs }; };
})();
