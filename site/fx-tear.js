// The effect "rip the page": the sheet on top is torn in two, from the bottom up, along a ragged edge made fresh each
// time; going back, the same halves come in again and the edge zips shut. The real scenes never move: what tears are two
// copies, thrown away when the change is over.
// The interface is written at the top of fx.js.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seeds = new WeakMap(); // the edge each sheet was torn along, so that it comes back whole
let over = null;
function host() {
  if (over) return over;
  over = document.createElement('div');
  over.id = 'rip'; over.setAttribute('aria-hidden', 'true'); over.inert = true; over.hidden = true;
  document.body.append(over);
  return over;
}

// ---------------------------------------------------------------- the ragged edge
function random(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function noise(rnd, knots, amp) {
  const v = Array.from({ length: knots + 2 }, () => (rnd() - 0.5) * 2 * amp);
  return (s) => { const x = s * knots, i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return v[i] + (v[i + 1] - v[i]) * k; };
}
// points from above the top of the screen to below its foot
function edge(seed, W, H) {
  const rnd = random(seed);
  const a = W * (0.36 + rnd() * 0.28), lean = (rnd() < 0.5 ? -1 : 1) * W * (0.06 + rnd() * 0.12), b = clamp(a + lean, W * 0.28, W * 0.72);
  const wide = noise(rnd, 3, Math.min(34, W * 0.06)), mid = noise(rnd, Math.round(H / 55), Math.min(11, W * 0.022)), fine = noise(rnd, Math.round(H / 14), 4);
  const pts = [];
  for (let y = -80; y <= H + 80; y += 5) {
    const s = clamp((y + 80) / (H + 160));
    pts.push([a + (b - a) * s + wide(s) + mid(s) + fine(s) + (rnd() - 0.5) * 2.6, y]);
  }
  // the paper's white inside: how far it shows beside the rip, different on the two halves
  const band = (base) => { const w = noise(rnd, Math.round(H / 45), base * 0.8), q = noise(rnd, Math.round(H / 11), 2.2); return pts.map((_, i) => Math.max(1.6, base + w(i / pts.length) + q(i / pts.length) + rnd())); };
  return { pts, left: band(6), right: band(8), xs: pts.map((p) => p[0]) };
}
const xAt = (e, y) => e.pts[clamp(Math.round((y + 80) / 5), 0, e.pts.length - 1)][0];
const SVG = 'http://www.w3.org/2000/svg';
function svg(W, H) {
  const s = document.createElementNS(SVG, 'svg');
  s.setAttribute('width', W); s.setAttribute('height', H); s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.setAttribute('aria-hidden', 'true');
  return s;
}
function path(into, d, attrs) {
  const p = document.createElementNS(SVG, 'path');
  p.setAttribute('d', d);
  for (const [k, v] of Object.entries(attrs)) p.setAttribute(k, v);
  into.append(p);
}
const d = (pts) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y}`).join('L');

function copy(source) {
  const page = source.cloneNode(true);
  // styles the stage set from script are set again through the object model (the page's policy allows only that)
  const from = source.querySelectorAll('[style]'), to = page.querySelectorAll('[style]');
  from.forEach((el, n) => { to[n].style.cssText = el.style.cssText; });
  const src = source.querySelectorAll('canvas'), dst = page.querySelectorAll('canvas');
  src.forEach((c, n) => { if (c.id !== 'gl' && c.width && !c.hidden) dst[n].getContext('2d').drawImage(c, 0, 0); });
  page.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; img.decoding = 'sync'; });
  return page;
}
function build(tear) {
  const over = host(), source = tear.top.firstElementChild;
  over.hidden = false;
  const W = tear.W = innerWidth, H = tear.H = over.clientHeight || innerHeight;
  const e = tear.edge = edge(tear.seed, W, H);
  over.textContent = '';
  // the right half goes in first: where they overlap, the left one lies on top
  tear.pieces = [1, -1].map((side) => {
    const left = side < 0;
    const piece = document.createElement('div'), cut = document.createElement('div'), page = copy(source);
    piece.className = 'piece'; cut.className = 'cut';
    cut.style.setProperty('--leaf', tear.top.style.getPropertyValue('--leaf'));
    const corner = left ? -80 : W + 80;
    const poly = [[corner, -80], ...e.pts, [corner, H + 80]];
    cut.style.clipPath = `polygon(${poly.map(([x, y]) => `${(x + 80).toFixed(1)}px ${y + 80}px`).join(',')})`;
    // the shadow it throws, just past its own edge
    const shade = svg(W, H), o = left ? 1 : -1, line = d(e.pts.map(([x, y]) => [x + o * 2, y + 3]));
    for (const [width, alpha] of [[34, 0.018], [28, 0.022], [22, 0.028], [17, 0.033], [13, 0.04], [9, 0.048], [6, 0.058], [3, 0.07]]) path(shade, line, { fill: 'none', stroke: '#0b1238', 'stroke-width': width, 'stroke-opacity': alpha, 'stroke-linejoin': 'round' });
    // the fibre along the rip
    const fibre = svg(W, H), band = left ? e.left : e.right;
    const inner = e.pts.map(([x, y], n) => [x - o * band[n], y]);
    path(fibre, `${d(e.pts)}L${[...inner].reverse().map(([x, y]) => `${x.toFixed(1)} ${y}`).join('L')}Z`, { fill: '#fffdf7' });
    path(fibre, d(inner), { fill: 'none', stroke: '#8f86a8', 'stroke-width': 0.8, 'stroke-opacity': 0.45 });
    path(fibre, d(e.pts.map(([x, y], n) => [x - o * (1 + (n % 3)), y])), { fill: 'none', stroke: '#e6dcc6', 'stroke-width': 1, 'stroke-dasharray': '3 4 1 6' });
    fibre.style.left = fibre.style.top = '80px';
    cut.append(page, fibre);
    piece.append(shade, cut);
    over.append(piece);
    page.scrollTop = source.scrollTop;
    return piece;
  }).reverse(); // [left, right]
}
// t: 0 the sheet is whole, 1 both halves are gone
function paint(tear) {
  const { W, H, edge: e, t } = tear;
  const rip = clamp(t / 0.56), fall = clamp((t - 0.46) / 0.54);
  const climbed = 1 - (1 - rip) ** 1.7;
  const py = H * (1 - climbed), px = xAt(e, py); // the end of the rip: both halves turn about it
  const turn = 0.105 * rip ** 1.35 + 0.17 * fall ** 1.5;
  const lo = Math.min(...e.xs), hi = Math.max(...e.xs);
  tear.pieces.forEach((piece, n) => {
    const o = n ? 1 : -1;
    const away = n ? W - lo + 110 : hi + 110;
    const x = o * (3 * rip + away * fall ** 2), y = H * 0.13 * fall ** 2;
    piece.style.transform = `translate(${px + x}px, ${py + y}px) rotate(${-o * turn}rad) translate(${-px}px, ${-py}px)`;
  });
}
export default {
  change(from, to, direction, onProgress) {
    // forward, the sheet left is torn off what lies under it; back, the sheet reached is laid on top again
    const back = direction < 0, top = back ? to : from, under = back ? from : to;
    if (!back || !seeds.has(top)) seeds.set(top, (Math.random() * 1e9) | 0);
    const tear = { top, seed: seeds.get(top), t: back ? 1 : 0 };
    build(tear);
    paint(tear);
    under.classList.add('on');
    top.classList.remove('on');
    let raf = 0, answer = null;
    const toP = (t) => (back ? 1 - t : t);
    const stop = () => { cancelAnimationFrame(raf); answer?.(false); answer = null; };
    const set = (t) => { tear.t = t; paint(tear); onProgress(toP(t)); };
    return {
      drag(k) { stop(); set(back ? 1 - 0.62 * k : 0.56 * k); },
      run(goal) {
        stop();
        return new Promise((resolve) => {
          const start = tear.t, end = back ? 1 - goal : goal, span = Math.abs(end - start);
          if (!span) return resolve(true);
          const time = Math.max(160, (back ? 700 : 820) * span ** 0.7);
          let t0 = 0;
          answer = resolve;
          const frame = (now) => {
            t0 ||= now;
            const k = clamp((now - t0) / time);
            // the hand has pulled already when it lets go; from rest it eases in
            const eased = start > 0.02 && start < 0.98 ? 1 - (1 - k) ** 2 : k * k * (3 - 2 * k);
            set(start + (end - start) * eased);
            if (k < 1) raf = requestAnimationFrame(frame); else { answer = null; resolve(true); }
          };
          raf = requestAnimationFrame(frame);
        });
      },
      destroy() { stop(); over.hidden = true; over.textContent = ''; },
    };
  },
};
