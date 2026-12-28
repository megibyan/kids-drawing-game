// The picture card: a photo of the tree that the child frames, draws on, decorates and keeps.
// Also holds the drawing kit (pens, overlay shell, little pictures) that gift.js shares.
import { swallow } from './tap.js';
import { COLORS } from './ui.js';
import { t as tr } from './words.js';

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const canvasOf = (w, h = w) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
const hue = (k) => `hsl(${Math.round((k % 1) * 360)}, 90%, 58%)`;
const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- pens
// An ink item is plain data, in whole "paper units" so a drawing can be stored and drawn again at any size:
//   { k:'p', c, w, s, p:[x,y,x,y,...] }  a pen line      { k:'f', c, s }  paper poured full of colour
//   { k:'s', id, x, y, z }               a picture of one of the child's toys, z = its size
export const PENS = COLORS.map(([name, css]) => ({ name, css, c: css[0] === '#' ? css : name.toLowerCase() }));
const SPARK = ['#ffffff', '#ffe27a', '#ffc21f', '#ff9ed2', '#8fd9ff', '#e0a51c'];

function sparkle(g, x, y, r, c) {
  g.fillStyle = c; g.beginPath();
  if (r < 5) g.arc(x, y, r, 0, TAU);
  else for (let i = 0; i < 8; i++) { const a = i * TAU / 8, q = i % 2 ? r * .36 : r * 1.25; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  g.fill();
}

// Draws points `from`..end of one pen line; calling it point by point gives the same picture as calling it once.
export function drawLine(g, it, from = 0) {
  const p = it.p, n = p.length / 2, X = (i) => p[i * 2], Y = (i) => p[i * 2 + 1];
  if (it.c === 'glitter') {
    for (let i = from; i < n; i++) {
      const R = rng(it.s * 977 + i * 131 + 7), j = Math.max(0, i - 1), dx = X(i) - X(j), dy = Y(i) - Y(j), m = i ? Math.ceil(Math.hypot(dx, dy) / it.w * 34) : 16; R();
      for (let q = 0; q < m; q++) { const a = R() * TAU, d = Math.sqrt(R()) * it.w * .56, r = it.w * (.045 + R() ** 2 * .17), u = R(); sparkle(g, X(j) + dx * u + Math.cos(a) * d, Y(j) + dy * u + Math.sin(a) * d, r, SPARK[(R() * 6) | 0]); }
    }
    return;
  }
  g.lineCap = g.lineJoin = 'round'; g.lineWidth = it.w; g.strokeStyle = it.c;
  const start = (i) => { g.beginPath(); if (i < 2) g.moveTo(X(0), Y(0)); else g.moveTo((X(i - 2) + X(i - 1)) / 2, (Y(i - 2) + Y(i - 1)) / 2); };
  const seg = (i) => { if (!i) g.lineTo(X(0) + .1, Y(0)); else g.quadraticCurveTo(X(i - 1), Y(i - 1), (X(i - 1) + X(i)) / 2, (Y(i - 1) + Y(i)) / 2); };
  if (it.c === 'rainbow') { // short pieces, so that a quick swipe is as smooth as a slow one
    for (let i = from; i < n; i++) {
      const j = Math.max(0, i - 1), h = Math.max(0, i - 2), ax = (X(h) + X(j)) / 2, ay = (Y(h) + Y(j)) / 2, bx = (X(j) + X(i)) / 2, by = (Y(j) + Y(i)) / 2, m = Math.max(1, Math.ceil(Math.hypot(X(i) - X(j), Y(i) - Y(j)) / it.w * 5));
      for (let q = 1; q <= m; q++) { const f = (u) => [(1 - u) ** 2 * ax + 2 * u * (1 - u) * X(j) + u * u * bx, (1 - u) ** 2 * ay + 2 * u * (1 - u) * Y(j) + u * u * by], p0 = f((q - 1) / m), p1 = f(q / m); g.strokeStyle = hue((i + q / m) * .022 + it.s * .13); g.beginPath(); g.moveTo(...p0); g.lineTo(p1[0] + .1, p1[1]); g.stroke(); }
      if (i === n - 1) { g.beginPath(); g.moveTo(bx, by); g.lineTo(X(i) + .1, Y(i)); g.stroke(); }
    }
    return;
  }
  start(from); for (let i = from; i < n; i++) seg(i);
  g.lineTo(X(n - 1) + .1, Y(n - 1)); g.stroke();
}

export function drawFill(g, it, w, h) {
  if (it.c === 'glitter') { const R = rng(it.s + 5); for (let i = 0; i < w * h / 2600; i++) sparkle(g, R() * w, R() * h, w * (.002 + R() ** 2 * .009), SPARK[(R() * 6) | 0]); return; }
  if (it.c === 'rainbow') { const q = g.createLinearGradient(0, 0, w, h); for (let i = 0; i <= 6; i++) q.addColorStop(i / 6, hue(i / 7)); g.fillStyle = q; } else g.fillStyle = it.c;
  g.fillRect(0, 0, w, h);
}

// Pictures of toys arrive as data URLs; each is decoded once and kept. `cut` adds a white sticker edge.
const pics = new Map();
export function toyPic(url, cut = false) {
  if (!url) return null;
  let e = pics.get(url);
  if (!e) {
    e = { img: new Image(), ok: false, cut: null }; pics.set(url, e);
    if (pics.size > 60) pics.delete(pics.keys().next().value);
    e.ready = new Promise((done) => { e.img.onload = () => { e.ok = true; done(); }; e.img.onerror = () => done(); }); e.img.src = url;
  }
  if (!e.ok) return cut === 'entry' ? e : null;
  if (cut === 'entry') return e;
  if (!cut) return e.img;
  if (!e.cut) {
    const S = 320, k = 262, white = canvasOf(S), w = white.getContext('2d'); w.drawImage(e.img, (S - k) / 2, (S - k) / 2, k, k); w.globalCompositeOperation = 'source-in'; w.fillStyle = '#fff'; w.fillRect(0, 0, S, S);
    e.cut = canvasOf(S); const g = e.cut.getContext('2d'); g.shadowColor = 'rgba(30,20,60,.42)'; g.shadowBlur = 7; g.shadowOffsetY = 4; g.drawImage(white, 0, 0); g.shadowColor = 'transparent';
    for (let i = 0; i < 24; i++) g.drawImage(white, Math.cos(i * TAU / 24) * 12, Math.sin(i * TAU / 24) * 12); g.drawImage(e.img, (S - k) / 2, (S - k) / 2, k, k);
  }
  return e.cut;
}

// ---------------------------------------------------------------- little pictures for the buttons
export const svg = (p, k = 1) => `<svg aria-hidden="true" viewBox="0 0 48 48" style="width:${k * 100}%;height:${k * 100}%" fill="none" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
export const crayon = (x, y, c, k = 1, a = 38) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><path d="M0 0l-4-8h8z" fill="#ffe0b0"/><path d="M0 0l-1.700-3.400h3.400z" fill="${c}"/><rect x="-4" y="-25" width="8" height="17" rx="2" fill="${c}"/><path d="M-4-12h8M-4-21h8" stroke="#1b2a63" stroke-opacity=".45" stroke-width="1.400"/></g>`;
export const ICON = {
  check: svg('<path d="M9 25l10 11L39 13" stroke="#fff" stroke-width="6"/>', .7),
  undo: svg('<path d="M12 40h15a11 11 0 0 0 0-22H12" stroke="#2b78f0" stroke-width="6"/><path d="M20 6L7 18l13 12z" fill="#2b78f0" stroke="#2b78f0" stroke-width="3"/>', .76),
  back: svg('<path d="M29 10L14 24l15 14" stroke="#1b2a63" stroke-width="5"/>', .66),
};
export const dab = (big, pen) => `<span class="dab"><i style="background:${pen.css};height:${big ? 34 : 11}%;bottom:${big ? 8 : 17}%"></i>${svg(crayon(big ? 25 : 27, big ? 33 : 36, '#8a5a34', big ? 1.2 : .8))}</span>`;

// ---------------------------------------------------------------- the table everything lies on
export function paintTable(c, w, h, tint = 0) {
  c.width = w; c.height = h; const g = c.getContext('2d'), R = rng(8), n = Math.max(3, Math.round(h / 150)), bh = h / n, tones = tint ? ['#a9cfc6', '#a2c9bf', '#b0d5cc', '#a6ccc2'] : ['#d9a36c', '#d0985f', '#deab76', '#d49e67'], line = tint ? '60,110,100' : '110,60,24';
  for (let b = 0; b < n; b++) {
    g.fillStyle = tones[b % 4]; g.fillRect(0, b * bh, w, bh + 1);
    for (let i = 0; i < 26; i++) { const y = b * bh + R() * bh, a = R() * 5, f = .002 + R() * .004, o = R() * 9; g.strokeStyle = `rgba(${line},${.035 + R() * .07})`; g.lineWidth = .6 + R() * 1.8; g.beginPath(); for (let x = -10; x <= w + 20; x += 24) g.lineTo(x, y + Math.sin(x * f + o) * a); g.stroke(); }
    g.fillStyle = `rgba(${line},.34)`; g.fillRect(0, b * bh, w, 2); g.fillStyle = 'rgba(255,240,215,.22)'; g.fillRect(0, b * bh + 2, w, 2);
    const jx = w * (.2 + R() * .6); g.fillStyle = `rgba(${line},.25)`; g.fillRect(jx, b * bh, 2, bh);
  }
  const l = g.createRadialGradient(w * .5, h * .4, Math.min(w, h) * .2, w * .5, h * .45, Math.hypot(w, h) * .62); l.addColorStop(0, 'rgba(255,240,205,.32)'); l.addColorStop(.55, 'rgba(255,220,170,0)'); l.addColorStop(1, 'rgba(50,20,40,.42)'); g.fillStyle = l; g.fillRect(0, 0, w, h);
}

// ---------------------------------------------------------------- the overlay both studios stand on
const CSS = `
.sx{position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden;z-index:40;font-family:Fredoka,'Arial Rounded MT Bold',ui-rounded,system-ui,sans-serif;color:#1b2a63;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;touch-action:none;opacity:1;transition:opacity .16s}
.sx.in,.sx.out{opacity:0}.sx *{box-sizing:border-box}.sx>.tbl{position:absolute;inset:0;width:100%;height:100%}
.sx .pg{position:absolute;display:grid;gap:var(--g)}
.sx.land .pg{grid-template:"l m r" 1fr "c c c" auto / auto 1fr auto}.sx.port .pg{grid-template:"l" auto "m" 1fr "r" auto "c" auto / 1fr}
.sx .l{grid-area:l}.sx .m{grid-area:m;position:relative;min-width:0;min-height:0}.sx .r{grid-area:r}.sx .c{grid-area:c}
.sx .l,.sx .r,.sx .c{display:flex;flex-wrap:wrap;gap:var(--g);justify-content:center;align-items:center;min-width:0}
.sx.land .l,.sx.land .r{display:grid;grid-auto-flow:column;align-content:center;justify-items:center;align-items:center}
.sx .q{all:unset;width:var(--b);height:var(--b);flex:none;display:flex;align-items:center;justify-content:center;position:relative;border-radius:calc(var(--b)*.3);background:rgba(255,255,255,.95);box-shadow:0 3px 0 rgba(70,30,20,.22);cursor:pointer;touch-action:none;transition:transform .12s;box-sizing:border-box}
.sx .q>*{pointer-events:none}.sx .q.dn,.sx .q:active{transform:scale(.92)}.sx .q:focus-visible{outline:4px solid #1d6bff;outline-offset:3px}
.sx .q.on{box-shadow:0 0 0 calc(var(--b)*.075) #ffd257,0 0 0 calc(var(--b)*.1) rgba(27,42,99,.55);z-index:1}
.sx .q.go{background:#1f9d57;width:calc(var(--b)*var(--big));height:calc(var(--b)*var(--big))}.sx .q.go.hey{animation:sxhey .5s}
.sx .q.pen{border-radius:50%;border:calc(var(--b)*.05) solid rgba(255,255,255,.9)}.sx .q.pen.on{border-width:calc(var(--b)*.1);border-color:#fff;box-shadow:0 0 0 calc(var(--b)*.055) #1b2a63}
.sx .q img,.sx .q canvas{max-width:86%;max-height:86%;display:block}.sx .q[hidden]{display:none}.sx .q.dim{opacity:.45}
.sx .dab{position:relative;display:block;width:84%;height:84%}.sx .dab i{position:absolute;left:5%;width:84%;border-radius:99px;box-shadow:0 0 0 1.500px rgba(27,42,99,.3)}.sx .dab svg{position:absolute;inset:0}
.sx .pop{position:absolute;left:50%;bottom:0;transform:translateX(-50%);max-width:100%;background:rgba(255,255,255,.97);border-radius:calc(var(--b)*.38);padding:calc(var(--b)*.12);display:flex;gap:calc(var(--b)*.08);overflow-x:auto;touch-action:pan-x;box-shadow:0 10px 30px rgba(50,20,30,.4);z-index:6;scrollbar-width:none;animation:sxpop .22s cubic-bezier(.3,1.5,.5,1)}
.sx .pop::-webkit-scrollbar{display:none}.sx .pop .q{touch-action:pan-x;box-shadow:none;background:#eef3ff;width:calc(var(--b)*1.12);height:calc(var(--b)*1.12)}.sx .pop .q.on{background:#ffd257}
@keyframes sxpop{from{transform:translateX(-50%) translateY(20px) scale(.9);opacity:0}}@keyframes sxhey{40%{transform:scale(1.14)}}
@media (prefers-reduced-motion:reduce){.sx .q,.sx .pop,.sx .q.go.hey{animation:none;transition:none}}`;

/* One full-screen page with four button areas (l, r, c around m) and a drawing surface.
   on = { act(key, el, first), begin(p), extend(p), finish(p), cancel(p), lay(info), dragOut(key, p) }
   Coordinates are css px inside the overlay, whatever scale the host is drawn at. */
export function shell(host, { label, on, tint, counts }) {
  if (!document.getElementById('sx-css')) { const s = document.createElement('style'); s.id = 'sx-css'; s.textContent = CSS; document.head.append(s); }
  const root = document.createElement('div'); root.className = 'sx in'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', tr(label));
  root.innerHTML = '<canvas class="tbl"></canvas><div class="pg"><div class="l"></div><div class="m"></div><div class="r"></div><div class="c"></div></div><span style="position:absolute;visibility:hidden;padding:env(safe-area-inset-top,0) env(safe-area-inset-right,0) env(safe-area-inset-bottom,0) env(safe-area-inset-left,0)"></span>';
  host.append(root);
  const q = (s) => root.querySelector(s), area = { l: q('.l'), m: q('.m'), r: q('.r'), c: q('.c') }, info = { W: 0, H: 0, b: 84, port: false }, was = {}, live = new Map(), press = new Map();
  let closed = false, lastPointer = 0;
  function lay() {
    const r = host.getBoundingClientRect(), k = host.offsetWidth ? r.width / host.offsetWidth : 1, W = Math.round(r.width), H = Math.round(r.height); if (!W || !H) return;
    root.style.width = W + 'px'; root.style.height = H + 'px'; root.style.transform = Math.abs(k - 1) < .002 ? '' : `scale(${1 / k})`;
    const s = getComputedStyle(root.lastElementChild), inset = (window.NOTCH ? window.NOTCH() : [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(parseFloat)), port = H > W, small = Math.min(W, H) < 500;
    const pad = small ? 4 : 12, g = small ? (port ? 3 : 5) : port ? 10 : 6, iw = W - inset[1] - inset[3] - pad * 2, ih = H - inset[0] - inset[2] - pad * 2, per = (n) => (iw + g) / n - g, [nl, nr, nc] = counts(), low = small ? 52 : 84;
    const b = port ? clamp(per(7), low, small ? 84 : 96) : clamp(per(13), low, small ? 60 : 96), colsC = Math.floor((iw + g + .5) / (b + g)), rowsC = Math.ceil(nc / colsC), room = ih - rowsC * (b + g) - g;
    let big = 1; if (!port) for (const [el, n] of [[area.l, nl], [area.r, nr]]) { const fit = Math.max(1, Math.floor((room + g) / (b + g))), cols = Math.ceil(n / fit), rows = Math.ceil(n / cols); el.style.gridTemplateRows = `repeat(${rows},auto)`; if (el === area.r && cols === 1) big = clamp((room - n * (b + g)) / b + 1, 1, 1.28); } else { area.l.style.gridTemplateRows = area.r.style.gridTemplateRows = ''; big = clamp((iw - (nr - 1) * (b + g)) / b, 1, small ? 1.12 : 1.28); }
    root.className = `sx ${port ? 'port' : 'land'}`; root.style.setProperty('--b', b + 'px'); root.style.setProperty('--g', g + 'px'); root.style.setProperty('--big', big);
    q('.pg').style.cssText = `left:${inset[3] + pad}px;right:${inset[1] + pad}px;top:${inset[0] + pad}px;bottom:${inset[2] + pad}px`;
    if (info.W !== W || info.H !== H) paintTable(q('.tbl'), W, H, tint); Object.assign(info, { W, H, b, port, small }); on.lay(info);
  }
  const mid = () => { const a = root.getBoundingClientRect(), r = area.m.getBoundingClientRect(); return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height }; };
  const put = (name, html) => { if (was[name] !== html) { was[name] = html; area[name].innerHTML = html; } };
  const key = (e) => { const b = e.target.closest && e.target.closest('[data-k]'); return b && root.contains(b) ? b : null; };
  const pos = (e, o) => { const a = root.getBoundingClientRect(); return [e.clientX - a.left, e.clientY - a.top, o]; };
  function down(e) {
    e.stopPropagation(); if (closed || (e.pointerType === 'mouse' && e.button)) return; lastPointer = performance.now(); const [x, y] = pos(e), b = key(e), t = performance.now();
    if (e.target.closest('[data-free]') && !b) return;
    if (b) { b.classList.add('dn'); const late = 'up' in b.dataset, strip = !!b.closest('.pop'); press.set(e.pointerId, { b, k: b.dataset.k, x, y, late: late || strip, strip }); if (!strip) { e.preventDefault(); grab(e); } if (!late && !strip) on.act(b.dataset.k, b, true); else if ('hold' in b.dataset) on.act(b.dataset.k, b, 'hold', e.timeStamp); return; }
    e.preventDefault(); if (!e.target.closest('[data-draw]')) { on.act('away', null); return; }
    if (e.pointerType === 'touch' && Math.max(e.width || 0, e.height || 0) > 90) return; // the side of a hand
    for (const [id, p] of live) if (!p.moved && t - p.t > 350) { live.delete(id); if (!p.wait) on.cancel(p); } // a resting palm gives way to a finger
    if (live.size > 3) return; grab(e); const p = { id: e.pointerId, x, y, x0: x, y0: y, t, moved: false, wait: live.size > 0 }; live.set(e.pointerId, p); if (!p.wait) on.begin(p);
  }
  const grab = (e) => { try { root.setPointerCapture(e.pointerId); } catch (_) { /* the pointer is already gone */ } };
  function move(e) {
    e.stopPropagation(); const s = press.get(e.pointerId); if (s) { const [x, y] = pos(e); if (s.strip && on.dragOut && Math.abs(y - s.y) > 14 && Math.abs(y - s.y) > Math.abs(x - s.x)) { press.delete(e.pointerId); s.b.classList.remove('dn'); grab(e); const p = { id: e.pointerId, x, y, x0: x, y0: y, t: performance.now(), moved: true, wait: false }; live.set(e.pointerId, p); on.dragOut(s.k, p); } return; }
    const p = live.get(e.pointerId); if (!p) return; const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [], a = root.getBoundingClientRect();
    for (const c of list.length ? list : [e]) { p.x = c.clientX - a.left; p.y = c.clientY - a.top; if (Math.hypot(p.x - p.x0, p.y - p.y0) > 8) p.moved = true; if (p.wait) { if (!p.moved) continue; p.wait = false; on.begin(p); } on.extend(p); }
  }
  function up(e) {
    swallow(); e.stopPropagation(); const s = press.get(e.pointerId); if (s) { press.delete(e.pointerId); s.b.classList.remove('dn'); const [x, y] = pos(e); if (e.type === 'pointerup' && s.late && Math.hypot(x - s.x, y - s.y) < info.b * .6) on.act(s.k, s.b, 'up', e.timeStamp); else if ('hold' in s.b.dataset) on.act(s.k, s.b, 'off'); lastPointer = performance.now(); return; }
    const p = live.get(e.pointerId); if (!p) return; live.delete(e.pointerId); if (p.wait) { if (e.type === 'pointerup' && performance.now() - p.t < 260) { on.begin(p); on.finish(p); } return; } on.finish(p);
  }
  // Keyboards and switch control only send a click.
  const click = (e) => { e.stopPropagation(); const b = key(e); if (b && performance.now() - lastPointer > 600) on.act(b.dataset.k, b, 'click'); };
  const quiet = (e) => { e.stopPropagation(); if (!e.target.closest('[data-free],.pop')) e.preventDefault(); }, stop = (e) => e.stopPropagation();
  const ears = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['click', click], ['keydown', stop], ['touchmove', quiet], ['touchstart', stop], ['gesturestart', quiet], ['dblclick', quiet], ['contextmenu', quiet], ['dragstart', quiet], ['wheel', stop]];
  ears.forEach(([k, f]) => root.addEventListener(k, f, { passive: false }));
  const eye = new ResizeObserver(() => { if (!closed) lay(); }); eye.observe(host);
  return { root, area, info, put, mid, lay, live, get closed() { return closed; }, show: () => { lay(); requestAnimationFrame(() => root.classList.remove('in')); }, settle: () => { for (const [id, p] of live) { live.delete(id); if (!p.wait) on.finish(p); } },
    close: () => { if (closed) return; closed = true; swallow(); eye.disconnect(); root.classList.add('out'); setTimeout(() => { ears.forEach(([k, f]) => root.removeEventListener(k, f)); root.remove(); }, 170); } }; // stays long enough to swallow the click that follows the last touch
}
export const button = (k, name, html, cls = '', extra = '') => `<button class="q ${cls}" data-k="${k}" aria-label="${tr(name)}"${/\bon\b/.test(cls) ? ' aria-pressed="true"' : ''} ${extra}>${html}</button>`;
export const penRow = (pen) => PENS.map((p, i) => button(`pen:${i}`, p.name, '', i === pen ? 'pen on' : 'pen', `style="background:${p.css}"`)).join('');
export const sounds = (s) => ({ ding: (i, ...a) => { try { if (s && s.ding) s.ding(i, ...a); } catch (_) { /* sound is never needed */ } }, play: (n) => { try { if (s && s.play) s.play(n); } catch (_) { /* same */ } } });

// ---------------------------------------------------------------- frames
const LONG = 1600, SHORT = 1200;
const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const ball = (g, x, y, r, c, hi = .55) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); const q = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r); q.addColorStop(0, `rgba(255,255,255,${hi})`); q.addColorStop(.45, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(60,0,30,.28)'); g.fillStyle = q; g.fill(); };
const star5 = (g, x, y, r, c, a = 0) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const t = a - Math.PI / 2 + i * TAU / 10, d = i % 2 ? r * .5 : r; g.lineTo(x + Math.cos(t) * d, y + Math.sin(t) * d); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = r * .22; g.strokeStyle = c; g.stroke(); g.fill(); };
// Evenly spaced points round a rectangle: [x, y, angle of the outward side]
function around(x, y, w, h, step) { const o = [], nx = Math.round(w / step), ny = Math.round(h / step); for (let i = 0; i < nx; i++) o.push([x + w * i / nx, y, -Math.PI / 2]); for (let i = 0; i < ny; i++) o.push([x + w, y + h * i / ny, 0]); for (let i = 0; i < nx; i++) o.push([x + w - w * i / nx, y + h, Math.PI / 2]); for (let i = 0; i < ny; i++) o.push([x, y + h - h * i / ny, Math.PI]); return o; }

export function bow(g, x, y, s, c, dark = 'rgba(60,0,30,.3)') { // a soft ribbon bow, s = half its width
  const loop = (m) => { g.save(); g.translate(x, y); g.scale(m * s, s);
    g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-.1, .35, -.42, .72, -.62, 1.02); g.lineTo(-.4, .98); g.lineTo(-.3, 1.14); g.bezierCurveTo(-.2, .7, .02, .4, .06, 0); g.fill(); g.fillStyle = dark; g.globalAlpha = .55; g.fill(); g.globalAlpha = 1;
    g.fillStyle = c; g.beginPath(); g.moveTo(0, -.02); g.bezierCurveTo(-.25, -.5, -.85, -.72, -1, -.4); g.bezierCurveTo(-1.1, -.1, -.95, .3, -.72, .34); g.bezierCurveTo(-.45, .36, -.2, .16, 0, .1); g.fill();
    const q = g.createLinearGradient(-.6, -.55, -.5, .4); q.addColorStop(0, 'rgba(255,255,255,.5)'); q.addColorStop(.35, 'rgba(255,255,255,0)'); q.addColorStop(1, dark); g.fillStyle = q; g.fill();
    g.fillStyle = dark; g.beginPath(); g.moveTo(-.1, .02); g.bezierCurveTo(-.4, -.3, -.8, -.36, -.84, -.16); g.bezierCurveTo(-.84, .06, -.5, .16, -.1, .06); g.fill(); g.restore(); };
  loop(1); loop(-1); g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; box(g, -.17, -.17, .34, .36, .12); g.fill(); const q = g.createLinearGradient(0, -.17, 0, .19); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(.4, 'rgba(255,255,255,0)'); q.addColorStop(1, dark); g.fillStyle = q; g.fill(); g.restore();
}
function peppermint(g, x, y, r) { g.save(); g.translate(x, y); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.clip(); g.fillStyle = '#e3263c'; for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r * .5, -r * .1, r * 1.05, r * .1); g.lineTo(r * .8, r * .85); g.quadraticCurveTo(r * .42, r * .3, 0, 0); g.fill(); } g.restore(); const q = g.createRadialGradient(x - r * .3, y - r * .4, r * .1, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.5)'); q.addColorStop(.5, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(90,0,20,.35)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }

function twig(g, x, y, a, L, R, tone) { // one fir twig with flat needles
  const dx = Math.cos(a), dy = Math.sin(a), n = Math.round(L / 5); g.lineCap = 'round'; g.strokeStyle = '#5a4028'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx * L, y + dy * L); g.stroke();
  for (let i = 0; i < n; i++) { const u = i / n, m = L * (.27 - .16 * u) * (.85 + R() * .3); for (const s of [-1, 1]) { const b = a + s * (.95 - .45 * u + (R() - .5) * .2), px = x + dx * L * u, py = y + dy * L * u; g.strokeStyle = tone[(R() * tone.length) | 0]; g.lineWidth = 5; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(b) * m * .6, py + Math.sin(b) * m * .6, px + Math.cos(b - s * .25) * m, py + Math.sin(b - s * .25) * m); g.stroke(); } }
}
function snowCap(g, x, y, w, R) { // a soft heap: humps on a rounded base, blue in its own shade
  const n = 3 + (w / 45 | 0), bumps = Array.from({ length: n }, (_, i) => { const u = (i + .5) / n - .5; return [x + u * w + (R() - .5) * 8, y - w * .1 * (1 - 4 * u * u) + (R() - .5) * 6, w / n * (.62 + R() * .3) * (1 - Math.abs(u) * .7)]; });
  const heap = (dy, c, grow = 0) => { g.fillStyle = c; g.beginPath(); for (const [a, b, r] of bumps) { g.moveTo(a + r + grow, b + dy); g.arc(a, b + dy, r + grow, 0, TAU); } g.moveTo(x + w * .5, y + dy); g.ellipse(x, y + dy, w * .5 + grow, w * .1 + grow, 0, 0, TAU); g.fill(); };
  heap(9, 'rgba(6,30,34,.35)', 2); heap(4, '#b9d6ee'); heap(0, '#fff');
}

// Each frame: win = the hole for the photo [left, top, right, bottom, corner]; back paints the card, over paints on top of photo and card.
export const FRAMES = [
  { id: 'white', name: 'White photo', win: [62, 62, 62, 210, 6],
    back(g, W, H) { g.fillStyle = '#fffdf7'; g.fillRect(0, 0, W, H); const R = rng(3); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(120,90,60,${R() * .05})`; g.fillRect(R() * W, R() * H, 2 + R() * 5, 1.5); } },
    over(g, W, H, x, y, w, h) { g.strokeStyle = 'rgba(40,30,60,.28)'; g.lineWidth = 3; g.strokeRect(x + 1, y + 1, w - 2, h - 2); const q = g.createLinearGradient(0, y, 0, y + 26); q.addColorStop(0, 'rgba(30,20,50,.3)'); q.addColorStop(1, 'rgba(30,20,50,0)'); g.fillStyle = q; g.fillRect(x, y, w, 26); } },
  { id: 'ginger', name: 'Gingerbread', win: [150, 150, 150, 150, 46],
    back(g, W, H) {
      g.fillStyle = '#b8692f'; g.fillRect(0, 0, W, H); const q = g.createRadialGradient(W / 2, H / 2, SHORT * .4, W / 2, H / 2, W * .62); q.addColorStop(0, '#cf8443'); q.addColorStop(.7, '#bd6e33'); q.addColorStop(1, '#8a4719'); g.fillStyle = q; g.fillRect(0, 0, W, H);
      const R = rng(12); for (let i = 0; i < 1500; i++) { const l = R() < .5; g.fillStyle = l ? `rgba(255,205,140,${.1 + R() * .2})` : `rgba(90,40,10,${.08 + R() * .2})`; g.beginPath(); g.ellipse(R() * W, R() * H, 1.5 + R() * 5, 1.5 + R() * 3, R() * 3, 0, TAU); g.fill(); } },
    over(g, W, H, x, y, w, h) {
      const icing = (path, lw) => { g.lineJoin = g.lineCap = 'round'; g.save(); g.shadowColor = 'rgba(70,25,5,.55)'; g.shadowBlur = 8; g.shadowOffsetY = 7; g.strokeStyle = '#fff8ef'; g.lineWidth = lw; path(); g.stroke(); g.restore(); g.strokeStyle = 'rgba(214,180,160,.55)'; g.lineWidth = lw * .3; g.save(); g.translate(0, lw * .22); path(); g.stroke(); g.restore(); g.strokeStyle = '#fff'; g.lineWidth = lw * .45; g.save(); g.translate(0, -lw * .1); path(); g.stroke(); g.restore(); };
      icing(() => { g.beginPath(); for (const [i, [px, py, a]] of around(26, 26, W - 52, H - 52, 34).entries()) { const d = i % 2 ? 14 : -4; g.lineTo(px - Math.cos(a) * d, py - Math.sin(a) * d); } g.closePath(); }, 13);
      const pts = around(x - 12, y - 12, w + 24, h + 24, 48); g.save(); g.shadowColor = 'rgba(70,25,5,.5)'; g.shadowBlur = 7; g.shadowOffsetY = 6; g.fillStyle = '#fff8ef'; for (const [px, py] of pts) { g.beginPath(); g.arc(px, py, 29, 0, TAU); g.fill(); } g.restore(); icing(() => box(g, x - 10, y - 10, w + 20, h + 20, 46), 30);
      const cols = ['#e8304a', '#ffc42e', '#2fb35f', '#3a8df5', '#ff7dbb', '#8a4be6']; around(84, 84, W - 168, H - 168, 152).forEach(([px, py, a], i) => { const corner = (px < 90 || px > W - 90) && (py < 90 || py > H - 90); g.save(); g.shadowColor = 'rgba(70,25,5,.6)'; g.shadowBlur = 9; g.shadowOffsetY = 7; g.fillStyle = '#000'; g.beginPath(); g.arc(px, py, corner ? 50 : i % 2 ? 23 : 31, 0, TAU); g.fill(); g.restore(); if (corner) peppermint(g, px, py, 52); else ball(g, px, py, i % 2 ? 24 : 32, cols[i % 6], .8); }); } },
  { id: 'pine', name: 'Snowy branches', win: [104, 104, 104, 104, 20],
    back(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#153f35'); q.addColorStop(1, '#0f2f2b'); g.fillStyle = q; g.fillRect(0, 0, W, H); },
    over(g, W, H, x, y, w, h) {
      const R = rng(31), tones = [['#0e3a2c', '#14493a', '#1a5542'], ['#1d6347', '#267a55', '#1a5a43'], ['#2f8f60', '#46a874', '#277a54', '#6dc091']]; g.strokeStyle = 'rgba(8,24,24,.45)'; g.lineWidth = 16; box(g, x, y, w, h, 20); g.stroke();
      tones.forEach((t, k) => around(18, 18, W - 36, H - 36, [66, 78, 104][k]).forEach(([px, py, a]) => { const run = a + Math.PI / 2 * (R() < .5 ? 1 : -1); twig(g, px + (R() - .5) * 30, py + (R() - .5) * 30, run - Math.sin(run - a) * -(.32 + R() * .4), [150, 140, 122][k] * (.85 + R() * .35), R, t); }));
      const caps = around(30, 30, W - 60, H - 60, 118); caps.forEach(([px, py, a]) => { const flat = Math.abs(Math.sin(a)) > .5; if (R() < (flat ? .8 : .42)) snowCap(g, px - Math.cos(a) * (10 + R() * 40), py - Math.sin(a) * (4 + R() * 30) - 8, (flat ? 90 : 58) + R() * (flat ? 80 : 34), R); });
      const berry = (bx, by, s) => [[0, 0], [30, 9], [12, 30]].forEach(([dx, dy]) => ball(g, bx + dx * s, by + dy * s, 19 * s, '#dc2036', .9)); [[96, 84, 1.35], [W - 150, 96, 1.2], [110, H - 128, 1.2], [W - 142, H - 132, 1.4], [W * .5 - 20, 52, 1.05], [64, H * .5, 1], [W - 96, H * .47, 1.05], [W * .36, H - 80, 1]].forEach(([a, b, s]) => berry(a, b, s));
      for (let i = 0; i < 70; i++) { const px = R() * W, py = R() * H; if (px > x + 60 && px < x + w - 60 && py > y + 60 && py < y + h - 60) continue; g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(px, py, 2.500 + R() * 5, 0, TAU); g.fill(); } } },
  { id: 'night', name: 'Stars at night', win: [112, 118, 112, 205, 70],
    back(g, W, H) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#121a52'); q.addColorStop(.6, '#2d3f96'); q.addColorStop(1, '#6b6fc4'); g.fillStyle = q; g.fillRect(0, 0, W, H); const R = rng(5); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${.25 + R() * .7})`; g.beginPath(); g.arc(R() * W, R() * H * .92, 1.2 + R() * 3, 0, TAU); g.fill(); } },
    over(g, W, H, x, y, w, h) {
      const R = rng(9); g.strokeStyle = '#ffd66b'; g.lineWidth = 9; box(g, x - 9, y - 9, w + 18, h + 18, 78); g.stroke(); g.strokeStyle = 'rgba(255,214,107,.45)'; g.lineWidth = 3; box(g, x - 24, y - 24, w + 48, h + 48, 92); g.stroke();
      const hill = (y0, a, f, o, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let i = 0; i <= 60; i++) g.lineTo(W * i / 60, y0 + Math.sin(i / 60 * f + o) * a); g.lineTo(W, H); g.fill(); }; hill(H - 128, 26, 9, 1, '#a9b8ec');
      const tree = (tx, ty, s) => { g.fillStyle = '#2c4a86'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(tx, ty - s * (1.5 - k * .32)); g.lineTo(tx - s * (.26 + k * .13), ty - s * (.92 - k * .34)); g.lineTo(tx + s * (.26 + k * .13), ty - s * (.92 - k * .34)); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.moveTo(tx, ty - s * 1.5); g.lineTo(tx - s * .12, ty - s * 1.22); g.quadraticCurveTo(tx, ty - s * 1.3, tx + s * .12, ty - s * 1.22); g.fill(); };
      const n = Math.round(W / 190); for (let i = 0; i < n * 2; i++) tree(W * (i + .5) / n / 2 + (R() - .5) * 40, H - 78 + R() * 20, 52 + R() * 34);
      hill(H - 74, 16, 7, 3, '#eef3ff'); for (let i = 0; i < n; i++) { const hx = W * (i + .5) / n + (R() - .5) * 30, hy = H - 40, s = 56 + R() * 16; g.fillStyle = ['#d9534f', '#e39a3b', '#7a5bd0', '#3f9d8f'][i % 4]; g.fillRect(hx - s * .5, hy - s * .7, s, s * .72); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(hx - s * .72, hy - s * .62); g.lineTo(hx, hy - s * 1.32); g.lineTo(hx + s * .72, hy - s * .62); g.quadraticCurveTo(hx, hy - s * .78, hx - s * .72, hy - s * .62); g.fill(); g.save(); g.shadowColor = '#ffd86b'; g.shadowBlur = 22; g.fillStyle = '#ffe58a'; g.fillRect(hx - s * .28, hy - s * .48, s * .2, s * .24); g.fillRect(hx + s * .08, hy - s * .48, s * .2, s * .24); g.restore(); }
      hill(H - 26, 9, 12, 0, '#ffffff'); g.save(); g.shadowColor = 'rgba(255,220,120,.9)'; g.shadowBlur = 34;
      g.fillStyle = '#ffe9a3'; g.beginPath(); g.arc(118, 124, 78, .35, Math.PI * 1.55); g.bezierCurveTo(70, 70, 82, 172, 118 + Math.cos(.35) * 78, 124 + Math.sin(.35) * 78); g.fill();
      [[W - 92, 96, 54, .2], [W - 210, 56, 26, -.2], [W - 60, 230, 24, .3], [56, H * .36, 26, -.3], [58, H * .58, 38, .15], [W - 56, H * .47, 34, -.15], [W * .32, 56, 28, .2], [W * .5, 60, 38, -.1], [W * .68, 52, 24, .1], [W - 58, H * .68, 22, 0], [262, 60, 20, 0]].forEach(([a, b, r, t]) => star5(g, a, b, r, '#ffd257', t)); g.restore(); } },
  { id: 'candy', name: 'Candy stripes', win: [136, 136, 136, 136, 44],
    back(g, W, H) { g.fillStyle = '#dff5ec'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffffff'; for (let j = 0; j < H / 34; j++) for (let i = 0; i < W / 34; i++) { g.beginPath(); g.arc(i * 34 + (j % 2) * 17 + 8, j * 34 + 8, 5, 0, TAU); g.fill(); } },
    over(g, W, H, x, y, w, h) {
      const T = 92, o = 34, r = 92; g.save(); g.shadowColor = 'rgba(80,10,30,.5)'; g.shadowBlur = 16; g.shadowOffsetY = 8; g.strokeStyle = '#fff'; g.lineWidth = T; box(g, o + T / 2, o + T / 2, W - 2 * o - T, H - 2 * o - T, r); g.stroke(); g.restore();
      g.save(); g.beginPath(); g.roundRect(o, o, W - 2 * o, H - 2 * o, r + T / 2); g.roundRect(o + T, o + T, W - 2 * (o + T), H - 2 * (o + T), r - T / 2); g.clip('evenodd');
      for (let d = -H; d < W + H; d += 116) { g.fillStyle = '#e3263c'; g.beginPath(); g.moveTo(d, 0); g.lineTo(d + 58, 0); g.lineTo(d + 58 - H, H); g.lineTo(d - H, H); g.fill(); g.fillStyle = '#f7a9b3'; g.beginPath(); g.moveTo(d + 80, 0); g.lineTo(d + 90, 0); g.lineTo(d + 90 - H, H); g.lineTo(d + 80 - H, H); g.fill(); }
      const ring = (inset, lw, c) => { g.strokeStyle = c; g.lineWidth = lw; box(g, o + inset, o + inset, W - 2 * (o + inset), H - 2 * (o + inset), Math.max(8, r + T / 2 - inset)); g.stroke(); }; for (let i = 0; i < 7; i++) { ring(i * 2, 9, 'rgba(110,0,30,.07)'); ring(T - i * 2.500, 11, 'rgba(110,0,30,.085)'); } ring(27, 13, 'rgba(255,255,255,.5)'); ring(27, 6, 'rgba(255,255,255,.75)'); g.restore();
      for (const [px, py] of [[86, H - 86], [W - 86, H - 86], [W - 86, 86]]) { g.save(); g.shadowColor = 'rgba(80,10,30,.5)'; g.shadowBlur = 14; g.shadowOffsetY = 7; g.fillStyle = '#fff'; g.beginPath(); g.arc(px, py, 80, 0, TAU); g.fill(); g.restore(); peppermint(g, px, py, 82); }
      g.save(); g.shadowColor = 'rgba(40,20,20,.45)'; g.shadowBlur = 14; g.shadowOffsetY = 8; g.translate(122, 122); g.rotate(-.7); bow(g, 0, 0, 116, '#1f9d57', 'rgba(0,50,25,.42)'); g.restore(); } },
  { id: 'knit', name: 'Knitted', win: [152, 152, 152, 152, 30],
    back(g, W, H) {
      const cw = 40, ch = 34, nx = W / cw, ny = Math.ceil(H / ch) + 1, white = '#fbf4e8', red = '#c9283b', green = '#1f7a52'; g.fillStyle = '#7f1424'; g.fillRect(0, 0, W, H);
      const colour = (i, j) => { // a green edge, then a white zigzag on red
        const ei = Math.min(i, nx - 1 - i), ej = Math.min(j, ny - 2 - j), deep = Math.min(ei, ej), k = (ei < ej ? j : i) % 4; return deep <= 0 ? green : deep - 1 === [0, 1, 2, 1][k] ? white : red; };
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = colour(i, j), px = i * cw, py = j * ch - 6; for (const s of [-1, 1]) { const x0 = px + cw / 2 + s * cw * .27; g.save(); g.translate(x0, py + ch * .5); g.rotate(s * -.5); g.fillStyle = 'rgba(50,0,15,.4)'; g.beginPath(); g.ellipse(1, 3, cw * .23, ch * .68, 0, 0, TAU); g.fill(); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, cw * .225, ch * .66, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.26)'; g.lineWidth = 2.500; g.beginPath(); g.moveTo(-cw * .08, -ch * .42); g.lineTo(-cw * .08, ch * .36); g.stroke(); g.strokeStyle = 'rgba(60,0,20,.16)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cw * .06, -ch * .4); g.lineTo(cw * .06, ch * .42); g.stroke(); g.restore(); } } },
    over(g, W, H, x, y, w, h) { // a crocheted edge round the photo
      g.save(); g.shadowColor = 'rgba(40,0,15,.6)'; g.shadowBlur = 12; g.shadowOffsetY = 6; for (const [px, py] of around(x, y, w, h, 30)) { g.fillStyle = '#fbf4e8'; g.beginPath(); g.arc(px, py, 18, 0, TAU); g.fill(); } g.restore();
      for (const [px, py, a] of around(x, y, w, h, 30)) { g.strokeStyle = 'rgba(150,110,90,.5)'; g.lineWidth = 3; g.beginPath(); g.arc(px, py, 11, a - 1.1, a + 1.6); g.stroke(); } } },
];
const frameOf = (id) => FRAMES.find((f) => f.id === id) || FRAMES[0];

function paintFront(g, photo, id, W, H) { // in card units
  const f = frameOf(id), [l, t, r, b, c] = f.win, x = l, y = t, w = W - l - r, h = H - t - b;
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.roundRect(x, y, w, h, c); g.clip('evenodd'); f.back(g, W, H); g.restore();
  g.save(); box(g, x - 1, y - 1, w + 2, h + 2, c); g.clip(); g.fillStyle = '#26356f'; g.fillRect(x - 1, y - 1, w + 2, h + 2);
  if (photo && photo.width) { const k = Math.max(w / photo.width, h / photo.height), pw = photo.width * k, ph = photo.height * k; g.imageSmoothingQuality = 'high'; g.drawImage(photo, x + (w - pw) / 2, y + (h - ph) / 2, pw, ph); }
  g.restore(); g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); f.over(g, W, H, x, y, w, h); g.restore();
}
function paintBack(g, W, H) {
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, W, H); const R = rng(17); for (let i = 0; i < 1100; i++) { g.fillStyle = `rgba(150,110,70,${R() * .06})`; g.fillRect(R() * W, R() * H, 2 + R() * 6, 1.5); }
  g.lineWidth = 9; around(40, 40, W - 80, H - 80, 46).forEach(([x, y, a], i) => { g.strokeStyle = i % 2 ? '#e3263c' : '#1f9d57'; g.lineCap = 'round'; const s = Math.abs(Math.cos(a)) > .5 ? [0, 1] : [1, 0]; g.beginPath(); g.moveTo(x - s[0] * 9, y - s[1] * 9); g.lineTo(x + s[0] * 9, y + s[1] * 9); g.stroke(); });
}
function paintInk(g, items, art, skip) { for (const it of items) { if (it === skip) continue; if (it.k === 'p') drawLine(g, it); else { const c = toyPic(art[it.id], true); if (c) g.drawImage(c, it.x - it.z / 2, it.y - it.z / 2, it.z, it.z); } } }

const sizeOf = (o) => (o === 'p' ? [SHORT, LONG] : [LONG, SHORT]);
const fresh = (state, o) => { // a safe copy of a stored card, turned to the shape of this photo
  const s = state && state.v === 1 ? JSON.parse(JSON.stringify(state)) : {}, from = sizeOf(s.o || o), to = sizeOf(o), kx = to[0] / from[0], ky = to[1] / from[1];
  const turn = (list) => (Array.isArray(list) ? list : []).map((it) => (it.k === 'p' ? { ...it, p: it.p.map((v, i) => Math.round(v * (i % 2 ? ky : kx))) } : { ...it, x: Math.round(it.x * kx), y: Math.round(it.y * ky) }));
  return { v: 1, o, frame: frameOf(s.frame).id, front: turn(s.front), back: turn(s.back), art: s.art || {} };
};

/* The finished card as a canvas. Everything but the toy stickers is drawn at once; stickers appear as soon as their
   pictures are decoded, so wait for `await canvas.ready` before copying it if the card was never open in this session. */
export function composeCard(state, photo, w, h, side = 'front') {
  const o = w && h ? (h > w ? 'p' : 'l') : photo && photo.height > photo.width ? 'p' : 'l', [W, H] = sizeOf(o), c = canvasOf(w || W, h || H), s = fresh(state, o), g = c.getContext('2d'), items = side === 'back' ? s.back : s.front;
  const draw = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fffdf7'; g.fillRect(0, 0, c.width, c.height); const k = Math.min(c.width / W, c.height / H); g.setTransform(k, 0, 0, k, (c.width - W * k) / 2, (c.height - H * k) / 2); if (side === 'back') paintBack(g, W, H); else paintFront(g, photo, s.frame, W, H); g.beginPath(); g.rect(0, 0, W, H); g.save(); g.clip(); paintInk(g, items, s.art); g.restore(); g.setTransform(1, 0, 0, 1, 0, 0); };
  draw(); const late = [...new Set(items.filter((i) => i.k === 's').map((i) => s.art[i.id]))].filter((u) => u && !toyPic(u));
  c.ready = late.length ? Promise.all(late.map((u) => toyPic(u, 'entry').ready)).then(() => { draw(); return c; }) : Promise.resolve(c); return c;
}

// ---------------------------------------------------------------- the card table
const CARD_CSS = `
.sx .cd{position:absolute;perspective:1600px}.sx .cd .turn{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .55s cubic-bezier(.4,.1,.3,1.2)}.sx .cd.bk .turn{transform:rotateY(180deg)}
.sx .cd .f{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:10px;overflow:hidden;box-shadow:0 2px 3px rgba(50,20,10,.35),0 14px 30px rgba(50,20,10,.42)}.sx .cd .f.b{transform:rotateY(180deg)}.sx .cd canvas{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
.sx .cd .f::after{content:"";position:absolute;inset:0;border-radius:10px;background:linear-gradient(115deg,rgba(255,255,255,.16),rgba(255,255,255,0) 32%);box-shadow:inset 0 0 0 1.500px rgba(255,255,255,.35);pointer-events:none}
.sx .cd.land1{animation:cdland .85s cubic-bezier(.3,.9,.4,1) both}@keyframes cdland{0%{transform:translateY(-115%) rotate(-24deg) scale(1.25)}52%{transform:translateY(0) rotate(5deg) scale(1.05)}70%{transform:rotate(3deg) scale(.985)}100%{transform:none}}
.sx .cd .dev{position:absolute;inset:0;background:#efe6d2;animation:cddev 1.5s .25s ease-out both;pointer-events:none}@keyframes cddev{to{opacity:0}}
.sx .flash{position:absolute;inset:0;background:#fff;animation:cddev .5s ease-out both;pointer-events:none;z-index:9}
.sx .lift{position:absolute;pointer-events:none;z-index:5;transition:transform .14s cubic-bezier(.3,1.8,.5,1);filter:drop-shadow(0 8px 8px rgba(40,20,40,.35))}
.sx .q.fr{background:none;box-shadow:none;border-radius:12px}.sx .q.fr canvas{max-width:100%;max-height:100%;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 2px 2px rgba(50,20,10,.5));border-radius:4px}.sx .q.fr.on{background:#ffd257;box-shadow:0 0 0 calc(var(--b)*.06) #ffd257,0 0 0 calc(var(--b)*.085) rgba(27,42,99,.55)}
.sx .q.save{background:rgba(255,255,255,.5);box-shadow:none;flex-direction:column}.sx .q.save svg.p{width:50%;height:50%}.sx .q.save small{font-size:max(9px,calc(var(--b)*.115));line-height:1;font-weight:500;text-align:center}.sx .q.save .ring{position:absolute;inset:-7%;width:114%;height:114%}
.sx .res{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:8}.sx .res svg{width:min(40%,220px);height:auto;filter:drop-shadow(0 8px 14px rgba(20,60,30,.4));animation:cdok .5s cubic-bezier(.3,1.7,.5,1) both}@keyframes cdok{from{transform:scale(0) rotate(-30deg)}}
.sx .big{position:absolute;inset:0;background:rgba(30,18,44,.86);z-index:12;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:16px}.sx .big img{min-height:0;flex:0 1 auto;max-width:94%;max-height:calc(100% - 130px);border-radius:8px;-webkit-touch-callout:default;user-select:auto;-webkit-user-select:auto;touch-action:auto;box-shadow:0 12px 40px #0008}.sx .big p{margin:0;color:#fff;font-size:clamp(17px,2.4vw,24px);font-weight:500;text-align:center}.sx.land .big.low{flex-direction:row;flex-wrap:nowrap}.sx.land .big.low img{max-width:62%;max-height:100%}.sx.land .big.low div{flex-direction:column}.sx .big div{display:flex;gap:18px;align-items:center;justify-content:center}
@media (prefers-reduced-motion:reduce){.sx .cd .turn{transition:none}.sx .cd.land1,.sx .res svg{animation:cdfade .4s both}.sx .flash{display:none}@keyframes cdfade{from{opacity:0}}}`;
const HOLD = 2000;

export function openCard(host, { photo, start, onClose, save, sound, toys = [] } = {}) {
  if (!document.getElementById('cd-css')) { const s = document.createElement('style'); s.id = 'cd-css'; s.textContent = CARD_CSS; document.head.append(s); }
  const S = fresh(start, photo && photo.height > photo.width ? 'p' : 'l'), [W, H] = sizeOf(S.o), snd = sounds(sound), calm = isCalm(), past = { front: [], back: [] };
  let side = 'front', pen = 0, tool = 'thick', toy = toys[0] || null, strip = false, rect = null, k = 1, ring = null, blob = null, timers = [], turned = 0, lastDing = 0, seed = S.front.length + S.back.length, over = null;
  toys.forEach((t) => toyPic(t.thumb)); Object.values(S.art).forEach((u) => toyPic(u, 'entry').ready.then(() => { if (!sh.closed) inkAll(); }));
  const later = (f, ms) => { const t = setTimeout(() => { if (!sh.closed) f(); }, ms); timers.push(t); return t; };
  const sh = shell(host, { label: 'Picture card', on: { act, begin, extend, finish, cancel, lay, dragOut }, counts: () => [FRAMES.length + (host.clientHeight > host.clientWidth ? 1 : 0), 4 + (toys.length ? 1 : 0) + (host.clientHeight > host.clientWidth ? 0 : 1) + 1, PENS.length] });
  sh.area.m.innerHTML = '<div class="cd" data-draw><div class="turn"><div class="f a"><canvas></canvas><canvas></canvas><div class="dev"></div></div><div class="f b"><canvas></canvas><canvas></canvas></div></div></div>';
  const card = sh.root.querySelector('.cd'), [baseF, inkF, baseB, inkB] = card.querySelectorAll('canvas'), ctx = { front: inkF.getContext('2d'), back: inkB.getContext('2d') };
  if (!calm) { const f = document.createElement('div'); f.className = 'flash'; sh.root.append(f); later(() => f.remove(), 520); } card.classList.add('land1'); later(() => card.classList.remove('land1'), 900); later(() => { const d = card.querySelector('.dev'); if (d) d.remove(); }, 1800);
  snd.play('camera'); later(() => { snd.play('land'); snd.ding(4); }, calm ? 60 : 420);

  // --- picture of the card on the screen
  function lay() {
    pieces = []; buttons(); const m = sh.mid(); k = Math.min((m.w - 16) / W, (m.h - 16) / H); const w = Math.floor(W * k), h = Math.floor(H * k); rect = { x: m.x + (m.w - w) / 2, y: m.y + (m.h - h) / 2, w, h };
    Object.assign(card.style, { left: (m.w - w) / 2 + 'px', top: (m.h - h) / 2 + 'px', width: w + 'px', height: h + 'px' });
    const d = Math.min(2, window.devicePixelRatio || 1), cw = Math.min(W, Math.round(w * d)), ch = Math.round(cw * H / W); for (const c of [baseF, inkF, baseB, inkB]) { c.width = cw; c.height = ch; }
    base(); inkAll(); thumbs();
    piece(() => { const g = baseB.getContext('2d'); g.setTransform(cw / W, 0, 0, cw / W, 0, 0); paintBack(g, W, H); flipPic(); });
  }
  // What the child cannot see yet (the back of the card, the little frame pictures) is painted one piece per picture, so that the card lands without a jerk
  let pieces = [], pieceAt = 0;
  function piece(f) { pieces.push(f); if (!pieceAt) pieceAt = requestAnimationFrame(nextPiece); }
  function nextPiece() { pieceAt = 0; if (sh.closed) { pieces = []; return; } const f = pieces.shift(); if (f) f(); if (pieces.length && !pieceAt) pieceAt = requestAnimationFrame(nextPiece); }
  function base() { const g = baseF.getContext('2d'); g.setTransform(baseF.width / W, 0, 0, baseF.width / W, 0, 0); paintFront(g, photo, S.frame, W, H); }
  function inkAll(skip) { for (const s of ['front', 'back']) { const g = ctx[s], f = g.canvas.width / W; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.setTransform(f, 0, 0, f, 0, 0); paintInk(g, S[s], S.art, skip); } flipPic(); }
  // --- buttons
  const saveBtn = () => button('save', 'For grown-ups: press and hold to save the card', `${'<svg class="p" aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="#1b2a63" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"><path d="M24 5v23M14 19l10 10 10-10"/><path d="M7 31v11h34V31"/></svg>'}<small>${tr('For<br>grown-ups')}</small><svg class="ring" aria-hidden="true" viewBox="0 0 100 100" fill="none"><rect x="4" y="4" width="92" height="92" rx="27" stroke="#1f9d57" stroke-width="8" pathLength="100" stroke-dasharray="0 100"/></svg>`, 'save', 'data-up data-hold');
  function buttons() {
    const P = PENS[pen], port = sh.info.port;
    sh.put('l', FRAMES.map((f) => button(`frame:${f.id}`, f.name, `<canvas data-f="${f.id}"></canvas>`, 'fr')).join('') + (port ? saveBtn() : ''));
    sh.put('r', (port ? '' : saveBtn()) + '<span data-tools style="display:contents"></span>' + button('undo', 'Undo', ICON.undo) + button('flip', 'Turn the card over', '<canvas width="150" height="150"></canvas>') + button('done', 'Done', ICON.check, 'go', 'data-up'));
    const html = button('tool:thin', 'Thin pen', dab(false, P), tool === 'thin' ? 'on' : '') + button('tool:thick', 'Thick pen', dab(true, P), tool === 'thick' ? 'on' : '') + (toy ? button('tool:toy', 'Stickers of your toys', `<img alt="" draggable="false" src="${toy.thumb}" style="filter:drop-shadow(0 0 1px #fff) drop-shadow(0 2px 3px rgba(30,20,60,.55))">`, tool === 'toy' ? 'on' : '') : ''), t = sh.area.r.querySelector('[data-tools]'); if (t.dataset.was !== html) { t.dataset.was = html; t.innerHTML = html; }
    sh.put('c', penRow(pen)); sh.area.l.querySelectorAll('.fr').forEach((e) => { const on = e.dataset.k === `frame:${S.frame}`; e.classList.toggle('on', on); e.setAttribute('aria-pressed', on); });
    const u = sh.area.r.querySelector('[data-k=undo]'); u.classList.toggle('dim', !S[side].length && !past[side].length);
    let p = sh.area.m.querySelector('.pop'); if (strip && !p) { p = document.createElement('div'); p.className = 'pop'; p.innerHTML = toys.map((t, i) => button(`toy:${i}`, t.name || 'Toy', `<img alt="" draggable="false" src="${t.thumb}">`)).join(''); sh.area.m.append(p); } else if (!strip && p) p.remove(); flipPic();
  }
  function thumbs() { const z = Math.round(Math.max(60, sh.info.b) * Math.min(2, window.devicePixelRatio || 1)), f = z / Math.max(W, H); let small = photo; if (photo && photo.width > 700) { small = canvasOf(photo.width * 480 / photo.width, photo.height * 480 / photo.width); small.getContext('2d').drawImage(photo, 0, 0, small.width, small.height); }
    sh.area.l.querySelectorAll('canvas').forEach((c) => { c.width = W * f; c.height = H * f; piece(() => { const g = c.getContext('2d'); g.scale(f, f); paintFront(g, small, c.dataset.f, W, H); }); }); }
  function flipPic() { // the button shows the other side of this very card
    const c = sh.area.r.querySelector('[data-k=flip] canvas'); if (!c) return; const g = c.getContext('2d'), o = side === 'front' ? [baseB, inkB] : [baseF, inkF], m = 116 / Math.max(W, H), w = W * m, h = H * m; g.clearRect(0, 0, 150, 150); g.save(); g.translate(75, 66); g.transform(1, -.1, 0, 1, 0, 0); g.shadowColor = 'rgba(40,20,60,.5)'; g.shadowBlur = 6; g.fillStyle = '#fff'; g.fillRect(-w / 2, -h / 2, w, h); g.shadowColor = 'transparent'; o.forEach((i) => { if (i.width) g.drawImage(i, -w / 2, -h / 2, w, h); }); g.restore();
    g.lineCap = g.lineJoin = 'round'; for (const [c1, lw] of [['#fff', 20], ['#ff7a1f', 11]]) { g.strokeStyle = g.fillStyle = c1; g.lineWidth = lw; g.beginPath(); g.moveTo(28, 116); g.quadraticCurveTo(75, 146, 114, 122); g.stroke(); g.lineWidth = lw - 5; g.beginPath(); g.moveTo(106, 106); g.lineTo(128, 108); g.lineTo(120, 130); g.closePath(); g.fill(); g.stroke(); }
  }
  // --- hands
  const unit = (p) => [Math.round((p.x - rect.x) / rect.w * W), Math.round((p.y - rect.y) / rect.h * H)];
  const remember = () => { past[side].push(S[side]); if (past[side].length > 60) past[side].shift(); };
  const WIDE = { thin: 14, thick: 46 };
  function begin(p) {
    skipIntro(); if (strip) { strip = false; buttons(); } const [x, y] = unit(p); p.side = side;
    if (tool === 'toy' && toy) { const hit = [...S[side]].reverse().find((i) => i.k === 's' && Math.hypot(i.x - x, i.y - y) < i.z * .5); remember(); if (hit) { p.old = hit; p.st = { ...hit }; p.dx = hit.x - x; p.dy = hit.y - y; inkAll(hit); } else { p.st = make(x, y); p.dx = p.dy = 0; } S[side] = S[side].filter((i) => i !== hit); lift(p); snd.ding(5); return; }
    p.it = { k: 'p', c: PENS[pen].c, w: WIDE[tool] || 46, s: ++seed, p: [x, y] }; remember(); S[side] = [...S[side], p.it]; drawLine(ctx[side], p.it, 0); tick(y);
  }
  const make = (x, y) => { S.art[toy.id] = toy.thumb; return { k: 's', id: toy.id, x, y, z: 270 }; };
  function extend(p) {
    const [x, y] = unit(p); if (p.st) { p.st.x = clamp(x + p.dx, 0, W); p.st.y = clamp(y + p.dy, 0, H); hover(p); return; }
    const l = p.it.p, n = l.length, d = Math.hypot(x - l[n - 2], y - l[n - 1]); if (d < 7) return; l.push(x, y); drawLine(ctx[p.side], p.it, n / 2); tick(y);
  }
  const tick = (y) => { const t = performance.now(); if (t - lastDing > 110) { lastDing = t; snd.ding(Math.floor((1 - y / H) * 9), 0, .035, .4); } };
  function finish(p) {
    if (p.st) { drop(p); if (p.old && !p.moved) p.st.z = p.st.z > 430 ? 170 : Math.round(p.st.z * 1.35); S[p.side] = [...S[p.side], p.st]; paintInk(ctx[p.side], [p.st], S.art); if (!toyPic(S.art[p.st.id])) toyPic(S.art[p.st.id], 'entry').ready.then(() => { if (!sh.closed) inkAll(); }); snd.play('stick'); snd.ding(7); }
    buttons();
  }
  function cancel(p) { if (p.st) drop(p); S[p.side] = past[p.side].pop() || []; inkAll(); }
  function lift(p) { p.el = canvasOf(320); p.el.className = 'lift'; const c = toyPic(S.art[p.st.id], true); if (c) p.el.getContext('2d').drawImage(c, 0, 0); sh.root.append(p.el); hover(p); if (!calm) requestAnimationFrame(() => { p.el.style.transform = 'scale(1.18)'; }); }
  function hover(p) { const z = p.st.z * k; Object.assign(p.el.style, { width: z + 'px', height: z + 'px', left: rect.x + p.st.x * k - z / 2 + 'px', top: rect.y + p.st.y * k - z / 2 + 'px' }); }
  function drop(p) { p.el.remove(); }
  function dragOut(key, p) { toy = toys[+key.split(':')[1]]; tool = 'toy'; strip = false; skipIntro(); buttons(); p.side = side; remember(); const [x, y] = unit(p); p.st = make(x, y); p.dx = p.dy = 0; lift(p); snd.ding(5); }
  const skipIntro = () => { card.classList.remove('land1'); };
  // --- choices
  function act(key, el, how, at) {
    const [a, v] = key.split(':'); if (over && a !== 'shut') return; if (a === 'save') { holdSave(how, at); return; } if (a === 'away') { if (strip) { strip = false; buttons(); } return; }
    skipIntro(); sh.settle();
    if (a === 'pen') { pen = +v; if (tool === 'toy') tool = 'thick'; strip = false; snd.ding(+v); }
    if (a === 'tool') { strip = v === 'toy' ? !strip : false; tool = v; snd.ding(v === 'thin' ? 6 : v === 'thick' ? 3 : 7); }
    if (a === 'toy') { toy = toys[+v]; tool = 'toy'; strip = false; remember(); const n = S[side].filter((i) => i.k === 's').length, it = make(W * [.24, .76, .3, .7, .5][n % 5] | 0, H * [.72, .7, .3, .28, .76][n % 5] | 0); S[side] = [...S[side], it]; popIn(it); snd.play('stick'); snd.ding(7); }
    if (a === 'frame' && S.frame !== v) { S.frame = v; if (side === 'back') turn(); base(); if (!calm) card.animate([{ transform: 'scale(.965)' }, { transform: 'scale(1.015)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); snd.play('frame'); snd.ding(2 + FRAMES.findIndex((f) => f.id === v)); }
    if (a === 'undo') { if (past[side].length) S[side] = past[side].pop(); else if (S[side].length) S[side] = S[side].slice(0, -1); inkAll(); snd.ding(1); }
    if (a === 'flip') turn();
    if (a === 'done') { finishUp(); return; } if (a === 'shut') { over.remove(); over = null; snd.ding(3); }
    buttons();
  }
  function popIn(it) { if (calm) { inkAll(); return; } inkAll(it); const p = { st: it }; lift(p); p.el.animate([{ transform: 'scale(.2) rotate(-25deg)' }, { transform: 'scale(1.25) rotate(6deg)' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' }); later(() => { p.el.remove(); inkAll(); }, 290); }
  function turn() { side = side === 'front' ? 'back' : 'front'; turned++; card.classList.toggle('bk', side === 'back'); snd.play('flip'); snd.ding(side === 'back' ? 3 : 6); }
  // --- keeping it: a grown-up step
  function holdSave(how, at) { // timed by the touch itself, so a busy moment cannot turn a short press into a long one
    const arc = sh.area.r.parentNode.querySelector('.ring rect'), show = (u) => arc.setAttribute('stroke-dasharray', `${u * 100} 100`);
    if (how === 'click') { prepare(); blob.then(send); return; } // switch control and keyboards cannot hold
    if (how === 'hold') { if (ring) return; sh.settle(); prepare(); ring = { at, t: performance.now(), raf: 0, full: false }; snd.ding(0); const go = () => { if (!ring || sh.closed) return; const u = clamp((performance.now() - ring.t) / HOLD); show(u); if (u >= 1 && !ring.full) { ring.full = true; snd.ding(8); } ring.raf = requestAnimationFrame(go); }; go(); return; }
    if (!ring) return; const full = at - ring.at >= HOLD; cancelAnimationFrame(ring.raf); ring = null; show(0); if (full && how === 'up') { if (blob.now) send(blob.now); else blob.then(send); } // called while the finger lifts: Safari only opens the share sheet from inside a touch
  }
  function prepare() { const c = composeCard({ ...S }, photo, W, H, side); const b = c.ready.then(() => new Promise((r) => c.toBlob(r, 'image/jpeg', .93))); b.then((x) => { b.now = x; }); b.look = () => c.toDataURL('image/jpeg', .93); blob = b; }
  async function send(b) {
    let r = 'unavailable'; const mine = blob; try { if (save && b) r = await save(b, tr(side === 'back' ? 'tree-card-back.jpg' : 'tree-card.jpg')); } catch (_) { r = 'unavailable'; } if (sh.closed) return;
    if (r === 'saved') { const e = document.createElement('div'); e.className = 'res'; e.setAttribute('role', 'status'); e.setAttribute('aria-label', tr('Saved')); e.innerHTML = '<svg viewBox="0 0 100 100" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="50" cy="50" r="46" fill="#1f9d57" stroke="#fff" stroke-width="6"/><path d="M28 52l16 17 29-36" stroke="#fff" stroke-width="11"/></svg>'; sh.area.m.append(e); snd.play('saved'); [4, 6, 8].forEach((n, i) => snd.ding(n, i * .09)); later(() => e.remove(), 1700); return; }
    const no = r === 'declined'; if (no) snd.ding(2); // refused in the system's own question: say so, or the button looks broken
    over = document.createElement('div'); over.className = `big${sh.info.small && !sh.info.port ? ' low' : ''}`; over.dataset.free = ''; over.innerHTML = `${no ? '' : `<img alt="${tr('The finished card')}" data-free src="${mine.look()}">`}<div><p>${no ? tr('Photos are not allowed. You can change that in the settings of this device.') : tr('Press and hold the picture to save it')}</p>${button('shut', 'Close', ICON.check, 'go', 'data-up style="width:max(64px,var(--b));height:max(64px,var(--b))"')}</div>`; sh.root.append(over);
  }
  function finishUp() { timers.forEach(clearTimeout); if (ring) cancelAnimationFrame(ring.raf); sh.settle(); const used = new Set([...S.front, ...S.back].filter((i) => i.k === 's').map((i) => i.id)); for (const id of Object.keys(S.art)) if (!used.has(id)) delete S.art[id]; const out = JSON.parse(JSON.stringify(S)); snd.play('done'); snd.ding(9); sh.close(); if (onClose) onClose(out); }
  sh.show(); return { close: finishUp, get state() { return JSON.parse(JSON.stringify(S)); } };
}
