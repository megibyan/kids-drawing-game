// A clock that can be stopped and moved by hand. Goes into the page before the game (addScriptToEvaluateOnNewDocument).
// CLK.hold() stops the time of the page; CLK.step(ms) moves it on: timers that are due, one round of animation frames, CSS animations. Until then it runs like any clock.
(() => {
  const P = performance, rNow = P.now.bind(P), D = Date, rRaf = requestAnimationFrame.bind(window), rTime = setTimeout.bind(window), rEvery = setInterval.bind(window), D0 = D.now() - rNow();
  let held = false, t = 0, off = 0, id = 1e6, rafs = new Map(), timers = new Map(), anims = new Map();
  const now = () => (held ? t : rNow() + off), guard = (f, ...a) => { try { f(...a); } catch (e) { rTime(() => { throw e; }); } };
  P.now = now;
  window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D0 + now()); } static now() { return Math.floor(D0 + now()); } };
  window.requestAnimationFrame = (f) => (rafs.set(++id, f), id);
  window.cancelAnimationFrame = (i) => { rafs.delete(i); };
  const add = (every) => (f, ms = 0, ...a) => { ms = Math.max(+ms || 0, every ? 4 : 0); timers.set(++id, { f, a, at: now() + ms, every: every ? ms : 0 }); return id; };
  window.setTimeout = add(false); window.setInterval = add(true);
  window.clearTimeout = window.clearInterval = (i) => { timers.delete(i); };
  const due = () => { for (let n = 0; n < 400; n++) { let b = null, k = 0; for (const [i, q] of timers) if (q.at <= now() && (!b || q.at < b.at)) { b = q; k = i; } if (!b) return; if (b.every) b.at = Math.max(b.at + b.every, now() - 50); else timers.delete(k); typeof b.f === 'function' && guard(b.f, ...b.a); if (b.every && b.at <= now()) b.at = now() + b.every; } };
  const round = () => { const l = rafs; rafs = new Map(); for (const f of l.values()) guard(f, now()); };
  rEvery(() => held || due(), 4);
  const loop = () => { if (!held) round(); rRaf(loop); };
  rRaf(loop);
  const css = (dt) => { for (const a of document.getAnimations()) { if (!anims.has(a)) { a.pause(); anims.set(a, 1); } const e = a.effect && a.effect.getComputedTiming().endTime; const c = (+a.currentTime || 0) + dt; if (e !== undefined && c >= e && e !== Infinity) { try { a.finish(); } catch { a.currentTime = c; } anims.delete(a); } else a.currentTime = c; } };
  window.CLK = {
    now, real: rNow, sleep: (ms) => new Promise((r) => rTime(r, ms)),
    hold() { if (!held) { t = now(); held = true; css(0); } return t; },
    go() { if (held) { off = t - rNow(); held = false; for (const a of anims.keys()) try { a.play(); } catch { /* over */ } anims.clear(); } },
    async step(ms) { t += ms; due(); css(ms); round(); await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); return t; },
  };
})();
