// The effect "page turn": a drawing pad bound at the top. The sheet in hand is peeled from its bottom corner up and over,
// and the next one lies underneath. The sheets stay live elements: the part still flat is cut with clip-path, and the back
// of the paper, its roll and its shadows are painted on one canvas above them. The interface is written at the top of fx.js.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
let canvas = null, g = null, W = 0, H = 0, dpr = 1;
let ear = null, onEar = null; // the turned-up corner of a resting sheet, as a place to click
const EAR = 30, EAR_DEG = 48;
let lying = []; // what is painted at rest: a sheet scrolled under a finger is not painted again for nothing

function host() {
  if (canvas) return;
  canvas = document.createElement('canvas');
  canvas.id = 'turn-paper';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  g = canvas.getContext('2d');
  // a pointer's shortcut only: the dots and the keys do the same job, so it is not focusable and not read out
  ear = document.createElement('div');
  ear.id = 'turn-ear';
  ear.setAttribute('aria-hidden', 'true');
  ear.hidden = true;
  ear.addEventListener('click', () => onEar?.());
  document.body.append(ear);
}
const ground = (leaf) => leaf.style.getPropertyValue('--leaf');
// the dog-ear at rest: the corner is folded up and the next sheet peeps out from under it
function dogEar(leaf, next) { fold(EAR, EAR_DEG, back(leaf), ground(next)); }
function wipe() {
  const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2);
  if (w !== W || h !== H || d !== dpr) {
    W = w; H = h; dpr = d;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
}
// the back of each sheet, by its ground
function back(leaf) {
  const root = getComputedStyle(document.documentElement), colour = ground(leaf);
  const probe = document.createElement('canvas').getContext('2d');
  const is = (token) => { probe.fillStyle = root.getPropertyValue(`--${token}`).trim(); const a = probe.fillStyle; probe.fillStyle = colour; return a === probe.fillStyle; };
  return is('field') ? '#c4deff' : is('ink') ? '#35447f' : '#f0e7d2';
}

// Everything on one side of the fold: n is its direction, d its distance from the top left corner.
function half(poly, nx, ny, d, beyond) {
  const out = [], side = (p) => (p[0] * nx + p[1] * ny - d) * (beyond ? 1 : -1);
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], a = side(p), b = side(q);
    if (a >= 0) out.push(p);
    if (a * b < 0) { const k = a / (a - b); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); }
  }
  return out;
}
function trace(poly) {
  g.beginPath();
  poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
}
// A fold `s` px deep from the bottom right corner, at `deg` to the horizontal. Returns the part of the sheet still flat.
function fold(s, deg, colour, under) {
  const a = (deg * Math.PI) / 180, nx = Math.cos(a), ny = Math.sin(a);
  const d = W * nx + H * ny - s;
  const rect = [[0, 0], [W, 0], [W, H], [0, H]];
  const flat = half(rect, nx, ny, d, false), off = half(rect, nx, ny, d, true);
  if (off.length < 3) return flat;
  const flap = off.map(([x, y]) => { const k = 2 * (x * nx + y * ny - d); return [x - k * nx, y - k * ny]; });
  const fx = nx * d, fy = ny * d; // a point on the fold
  if (under) { trace(off); g.fillStyle = under; g.fill(); } // nothing lies there yet: paint the sheet that will
  // the lifted paper's shadow on the sheet below
  const reach = 14 + Math.min(s, 320) * 0.22;
  let shade = g.createLinearGradient(fx, fy, fx + nx * reach, fy + ny * reach);
  shade.addColorStop(0, 'rgba(10,18,56,.42)');
  shade.addColorStop(0.35, 'rgba(10,18,56,.16)');
  shade.addColorStop(1, 'rgba(10,18,56,0)');
  trace(off); g.fillStyle = shade; g.fill();
  // the back of the sheet, with its own soft shadow
  g.save();
  g.shadowColor = 'rgba(10,18,56,.34)';
  g.shadowBlur = Math.min(8 + s * 0.12, 34) * dpr;
  g.shadowOffsetY = Math.min(3 + s * 0.04, 14) * dpr;
  trace(flap); g.fillStyle = colour; g.fill();
  g.restore();
  // the roll of the paper along the fold: a shaded crease, then the light on the round of it
  const bend = Math.min(16 + s * 0.45, 150);
  shade = g.createLinearGradient(fx, fy, fx - nx * bend, fy - ny * bend);
  shade.addColorStop(0, 'rgba(10,18,56,.30)');
  shade.addColorStop(0.09, 'rgba(10,18,56,.05)');
  shade.addColorStop(0.3, 'rgba(255,255,255,.62)');
  shade.addColorStop(0.62, 'rgba(255,255,255,.08)');
  shade.addColorStop(1, 'rgba(10,18,56,.07)');
  trace(flap); g.fillStyle = shade; g.fill();
  g.lineWidth = 1; g.strokeStyle = 'rgba(22,35,92,.2)'; g.stroke();
  return flat;
}

// Does writing lie in the corner? (a sheet read half way down on a phone) Then the corner stays flat.
function written(leaf) {
  const W = innerWidth, H = innerHeight, walk = document.createTreeWalker(leaf, NodeFilter.SHOW_TEXT), range = document.createRange();
  for (let n; (n = walk.nextNode());) {
    if (!n.textContent.trim() || n.parentElement.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) === false) continue;
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) if (r.width > 1 && r.right > W - 46 && r.left < W && r.bottom > H - 46 && r.top < H) return true;
  }
  return false;
}

export default {
  // nothing is changing: `leaf` is up; `next` lies under it (null on the last sheet); `turn` goes there
  rest(leaf, next, turn) {
    host();
    onEar = turn;
    const flat = !next || written(leaf), now = [leaf, flat, innerWidth, innerHeight, devicePixelRatio];
    ear.hidden = flat;
    if (now.every((v, i) => v === lying[i])) return;
    lying = now;
    wipe();
    if (!flat) dogEar(leaf, next);
  },
  change(from, to, direction, onProgress) {
    host();
    ear.hidden = true;
    lying = [];
    // onwards the sheet left is peeled off what lies under it; back, the sheet reached comes down on top again
    const top = direction > 0 ? from : to, under = direction > 0 ? to : from, colour = back(top);
    let p = 0, raf = 0, answer = null, dragged = false;
    const draw = () => {
      wipe();
      const t = direction > 0 ? p : 1 - p; // 0 the top sheet lies flat, 1 it has gone over
      if (t <= 0.0005) { top.style.clipPath = ''; dogEar(top, under); return; }
      // it lifts from the dog-ear and straightens as it goes over
      const deg = 62 + 28 * t * t * (3 - 2 * t) - (62 - EAR_DEG) * (1 - clamp(t / 0.2));
      const rad = (deg * Math.PI) / 180;
      const flat = fold(EAR + t * (W * Math.cos(rad) + H * Math.sin(rad) + 40 - EAR), deg, colour);
      top.style.clipPath = flat.length > 2 ? `polygon(${flat.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})` : 'polygon(0 0, 0 0, 0 0)';
    };
    const set = (v) => { p = v; draw(); onProgress(p); };
    const stop = () => { cancelAnimationFrame(raf); answer?.(false); answer = null; };
    top.classList.add('turn-top');
    under.classList.add('turn-under');
    draw();
    return {
      // the sheet's corner follows the finger: two screens of pull would turn it whole, one going back
      drag(k) { stop(); dragged = true; set(clamp(k * 0.55 * (direction > 0 ? 0.5 : 0.92))); },
      run(goal) {
        stop();
        const start = p, span = Math.abs(goal - start);
        if (!span) return Promise.resolve(true);
        // after a finger it carries on and slows; on its own it eases in and out
        const thrown = dragged;
        const ms = !thrown ? clamp(260 + span * 480, 300, 760) : goal ? clamp(span * (direction > 0 ? 700 : 620), 260, 640) : 280;
        return new Promise((resolve) => {
          let t0 = 0;
          answer = resolve;
          const frame = (now) => {
            t0 ||= now;
            const k = clamp((now - t0) / ms);
            set(start + (goal - start) * (thrown ? 1 - (1 - k) ** 3 : k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2));
            if (k < 1) raf = requestAnimationFrame(frame); else { answer = null; resolve(true); }
          };
          raf = requestAnimationFrame(frame);
        });
      },
      destroy() {
        stop();
        top.classList.remove('turn-top');
        under.classList.remove('turn-under');
        top.style.clipPath = '';
        wipe();
      },
    };
  },
};
