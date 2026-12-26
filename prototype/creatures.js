// Any outline a child draws becomes a living soft toy with real depth.
// readCreature() turns the drawing into a plan (what is head, leg, tail, ear), makeCreature() builds and moves the body.
// Units of the drawing: -1..1, y up, the painting covers -1.15..1.15 (the same as puffGeometry in lab.js).
// Headings are angles in the floor plane: 0 = to the right (+x), PI/2 = towards the viewer (+z).
import * as THREE from 'three';
import { along } from './nearest.js';
import { soft } from './look-kit.js';
import { LOOKS, makeBag, ballOf, lidOf, mouthOf, droop, ear as putEar, tail as putTail, mane as putMane, hairOf, shadesOf, foot } from './creature-parts.js';
import { ANIMALS, isAnimal, animalPlan, animalBody } from './creature-animals.js';
export { LOOKS } from './creature-parts.js';
export { ANIMALS, isAnimal, animalLine } from './creature-animals.js';

const TAU = Math.PI * 2,
  PI = Math.PI;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
const step = (a, b, x) => smooth((x - a) / (b - a || 1e-6));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const rand = (a, b) => a + Math.random() * (b - a);
const near = (s, to, rate, dt) => s + (to - s) * (1 - Math.exp(-rate * dt));
const bell = (t) => (t <= 0 || t >= 1 ? 0 : Math.sin(PI * t));
const UV = 2.3;

// ===================================================================== the drawing as a distance field
const N = 104,
  GS = 1.24,
  CELL = (2 * GS) / (N - 1);
const at = (i) => -GS + i * CELL;
const idx = (v) => clamp(Math.round((v + GS) / CELL), 0, N - 1);

function resample(p, n) {
  const a = [0];
  for (let i = 1; i < p.length; i++) a.push(a[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const L = a[a.length - 1] || 1,
    o = [];
  for (let i = 0, k = 1; i < n; i++) {
    const t = (i / n) * L;
    while (k < p.length - 1 && a[k] < t) k++;
    const f = clamp((t - a[k - 1]) / (a[k] - a[k - 1] || 1));
    o.push([lerp(p[k - 1][0], p[k][0], f), lerp(p[k - 1][1], p[k][1], f)]);
  }
  return o;
}
const box = (p) => {
  let x0 = 1e9,
    x1 = -1e9,
    y0 = 1e9,
    y1 = -1e9;
  for (const [x, y] of p) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  return { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0 };
};
/** Distance to the outline on a grid, positive inside (every part the line goes round counts as inside). */
function distances(pts, fat = 0) {
  const d = new Float32Array(N * N),
    L = along(pts, true);
  for (let j = 0; j < N; j++) {
    const y = at(j);
    for (let i = 0; i < N; i++) {
      const x = at(i);
      d[j * N + i] = (L.inside(x, y) ? 1 : -1) * Math.sqrt(L.near(x, y).d2) + fat;
    }
  }
  return d;
}
function sample(g, x, y) {
  const u = clamp((x + GS) / CELL, 0, N - 1.001),
    v = clamp((y + GS) / CELL, 0, N - 1.001),
    i = u | 0,
    j = v | 0,
    a = u - i,
    b = v - j,
    k = j * N + i;
  return (g[k] * (1 - a) + g[k + 1] * a) * (1 - b) + (g[k + N] * (1 - a) + g[k + N + 1] * a) * b;
}
function spread(on, far = 99) {
  // distance of every cell to the nearest cell that is on (two chamfer sweeps are enough here)
  const d = new Float32Array(N * N),
    D = Math.SQRT2;
  for (let k = 0; k < N * N; k++) d[k] = on[k] ? 0 : far;
  for (let j = 1; j < N; j++)
    for (let i = 1; i < N - 1; i++) {
      const k = j * N + i;
      d[k] = Math.min(d[k], d[k - 1] + 1, d[k - N] + 1, d[k - N - 1] + D, d[k - N + 1] + D);
    }
  for (let j = N - 2; j >= 0; j--)
    for (let i = N - 2; i > 0; i--) {
      const k = j * N + i;
      d[k] = Math.min(d[k], d[k + 1] + 1, d[k + N] + 1, d[k + N + 1] + D, d[k + N - 1] + D);
    }
  for (let k = 0; k < N * N; k++) d[k] *= CELL;
  return d;
}
function pieces(on) {
  const id = new Int16Array(N * N).fill(-1),
    list = [];
  for (let s = 0; s < N * N; s++) {
    if (!on[s] || id[s] >= 0) continue;
    const q = [s];
    id[s] = list.length;
    for (let h = 0; h < q.length; h++)
      for (let w = 0; w < 4; w++) {
        const o = q[h] + (w === 0 ? -1 : w === 1 ? 1 : w === 2 ? -N : N);
        if (o >= 0 && o < N * N && on[o] && id[o] < 0) {
          id[o] = list.length;
          q.push(o);
        }
      }
    list.push(q);
  }
  return { id, list };
}

// Fill the silhouette with water from below: parts that stay separate for a good while before they meet are legs.
function findLegs(on) {
  const label = new Int16Array(N * N).fill(-1),
    parts = [];
  const root = (k) => {
    while (parts[k].into >= 0) k = parts[k].into;
    return k;
  };
  let bottom = -1,
    top = 0;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++)
      if (on[j * N + i]) {
        if (bottom < 0) bottom = j;
        top = j;
      }
  const H = top - bottom + 1,
    tall = Math.max(0.13 * H, 0.15 / CELL);
  const isLeg = (P, j, k) => P.tip - bottom <= 0.26 * H && j - P.tip >= tall * k && P.cells < 2.2 * (j - P.tip) ** 2;
  for (let j = Math.max(1, bottom); j <= top; j++) {
    for (let i = 0; i < N;) {
      if (!on[j * N + i]) {
        i++;
        continue;
      }
      let e = i;
      while (e < N && on[j * N + e]) e++;
      const below = [];
      for (let x = Math.max(0, i - 1); x <= Math.min(N - 1, e); x++) {
        const l = label[(j - 1) * N + x];
        if (l >= 0) {
          const r = root(l);
          if (!below.includes(r)) below.push(r);
        }
      }
      let me;
      if (!below.length) {
        me = parts.length;
        parts.push({ tip: j, into: -1, sx: 0, n: 0, cells: 0, x0: i, x1: e });
      } else {
        const real = below.filter((r) => isLeg(parts[r], j, 1));
        if (real.length > 1) {
          const legs = parts.map((p, r) => r).filter((r) => parts[r].into < 0 && isLeg(parts[r], j, 0.8));
          return {
            legs: legs
              .map((r) => ({ r, x: parts[r].sx / parts[r].n, tip: at(parts[r].tip), a: at(parts[r].x0), b: at(parts[r].x1 - 1) }))
              .sort((a, b) => a.x - b.x),
            hip: at(j) - CELL / 2,
            label,
            root,
          };
        }
        me = below.reduce((a, b) => (parts[b].tip < parts[a].tip ? b : a));
        for (const r of below)
          if (r !== me) {
            parts[r].into = me;
            parts[me].cells += parts[r].cells;
          }
      }
      const P = parts[me];
      P.cells += e - i;
      P.x0 = i;
      P.x1 = e;
      for (let x = i; x < e; x++) {
        label[j * N + x] = me;
        if (j - P.tip < 4) {
          P.sx += at(x);
          P.n++;
        }
      }
      i = e;
    }
  }
  return { legs: [], hip: 0, label, root };
}
/**
 * Two narrow tips side by side at the top are ears. Returns { x, y: the skull between them, tips: [[x, y], [x, y]], slit } or null.
 * slit: the pen closed the gap between two long ears; it has to be opened again from the top down to slit.
 */
function findEars(on, b, lines) {
  const top = new Float32Array(N).fill(-9),
    i0 = idx(b.x0),
    i1 = idx(b.x1);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (on[j * N + i]) top[i] = at(j);
  const run = (i, j) => {
    if (!on[j * N + i]) return 0;
    let l = i,
      r = i;
    while (l > 0 && on[j * N + l - 1]) l--;
    while (r < N - 1 && on[j * N + r + 1]) r++;
    return (r - l + 1) * CELL;
  };
  // a narrow slab that gets wide further down: how far down it goes
  const slab = (i, j) => {
    const w = run(i, j);
    if (w < 0.18 || w > 0.8) return null;
    let q = j;
    while (q > 0 && on[q * N + i] && run(i, q) < 1.35 * w) q--;
    return on[q * N + i] ? { w, y: at(q) } : null;
  };
  const tips = [];
  for (let i = i0; i <= i1; i++) {
    // a tip is higher than everything round it until the outline has gone down a little on both sides
    let l = i,
      r = i;
    while (l >= i0 && top[l] <= top[i] && top[l] > top[i] - 0.035) l--;
    while (r <= i1 && top[r] < top[i] + (r === i ? 1 : 0) && top[r] > top[i] - 0.035) r++;
    if ((l >= i0 && top[l] > top[i]) || (r <= i1 && top[r] >= top[i])) continue;
    tips.push({ i: (l + r) >> 1, x: at((l + r) / 2), y: top[i], w: (r - l - 1) * CELL });
  }
  const high = tips.filter((t) => t.y > b.y1 - 0.34 * b.h);
  let best = null;
  for (let k = 0; k + 1 < tips.length; k++) {
    const p = tips[k],
      q = tips[k + 1],
      d = q.x - p.x;
    if (!high.includes(p) || !high.includes(q) || d > 0.85 || Math.abs(p.y - q.y) > 0.19 || Math.max(p.w, q.w) > 0.36) continue;
    if (tips.some((t) => t !== p && t !== q && Math.min(Math.abs(t.x - p.x), Math.abs(t.x - q.x)) < 0.5 && t.y > Math.min(p.y, q.y) - 0.2)) continue;
    let v = p.i;
    for (let i = p.i; i <= q.i; i++) if (top[i] < top[v]) v = i;
    const y = top[v],
      deep = Math.min(p.y, q.y) - y;
    if (d > 0.5 && deep < d * 0.3) continue; // two humps
    const s = d < 0.5 ? slab(v, idx(y) - 2) : null,
      long = s ? Math.min(p.y, q.y) - s.y : 0;
    const e = {
      x: at(v),
      y,
      tips: [
        [p.x, p.y],
        [q.x, q.y],
      ],
      slit: null,
    };
    if (s && long > 0.26 && long > 0.75 * s.w) e.slit = e.y = Math.min(y, s.y + 0.12);
    if (!best || d < best.tips[1][0] - best.tips[0][0]) best = e;
  }
  if (best || high.length !== 1 || !lines.length) return best;
  // no gap left at all: the line between the ears is still there as a drawn line
  const t = high[0],
    s = slab(t.i, idx(t.y) - 2);
  if (!s || t.y - s.y < 0.3) return null;
  const line = lines.find((l) => {
    const q = box(l);
    return q.h > 0.4 * (t.y - s.y) && q.w < 0.16 && q.y1 > t.y - 0.3 && Math.abs((q.x0 + q.x1) / 2 - t.x) < 0.2 * s.w;
  });
  if (!line) return null;
  const x = (box(line).x0 + box(line).x1) / 2,
    y = Math.max(s.y + 0.05, box(line).y0);
  return {
    x,
    y,
    tips: [
      [x - s.w / 4, t.y],
      [x + s.w / 4, t.y],
    ],
    slit: y,
  };
}
/** A long thing of even width: its middle line. The ends are the two U-turns of the outline; from one of them both sides are walked at once. */
function middleLine(pts, thick) {
  const n = pts.length,
    at9 = (i) => pts[((i % n) + n) % n];
  let L = 0;
  for (let i = 0; i < n; i++) L += Math.hypot(at9(i + 1)[0] - pts[i][0], at9(i + 1)[1] - pts[i][1]);
  const w = Math.max(2, Math.round((thick * 1.5) / (L / n))),
    turn = pts.map((p, i) => {
      let t = 0;
      for (let k = -w; k < w; k++) {
        const a = at9(i + k - 1),
          c = at9(i + k),
          d = at9(i + k + 1);
        t += wrap(Math.atan2(d[1] - c[1], d[0] - c[0]) - Math.atan2(c[1] - a[1], c[0] - a[0]));
      }
      return t;
    });
  const way = Math.sign(turn.reduce((s, t) => s + t, 0)) || 1,
    gap = (i, j) => {
      const d = Math.abs(i - j);
      return Math.min(d, n - d);
    };
  let e0 = 0;
  turn.forEach((t, i) => {
    if (t * way > turn[e0] * way) e0 = i;
  });
  let e1 = -1;
  turn.forEach((t, i) => {
    if (gap(i, e0) > w * 2 && (e1 < 0 || t * way > turn[e1] * way)) e1 = i;
  });
  if (e1 < 0) return { line: [], mean: 9, most: 9 };
  const far = (i, j) => Math.hypot(at9(i)[0] - at9(j)[0], at9(i)[1] - at9(j)[1]),
    up = (e1 - e0 + n) % n,
    down = n - up,
    line = [pts[e0].slice()];
  let i = 0,
    j = 0,
    sum = 0,
    most = 0,
    k = 0;
  while (i < up || j < down) {
    const a = i < up ? far(e0 + i + 1, e0 - j) : 9,
      b = j < down ? far(e0 + i, e0 - j - 1) : 9,
      c = i < up && j < down ? far(e0 + i + 1, e0 - j - 1) : 9;
    if (c <= a && c <= b) {
      i++;
      j++;
    } else if (a < b) i++;
    else j++;
    const p = at9(e0 + i),
      q = at9(e0 - j),
      d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    line.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]);
    sum += d;
    most = Math.max(most, d);
    k++;
  }
  return { line, mean: sum / k, most };
}

// ===================================================================== what the child drew inside
function insideLines(inside) {
  // strokes as they are, or the saved form of relief.js (whole 1/250)
  if (!inside) return [];
  if (Array.isArray(inside)) return inside.filter((s) => s && s.length);
  const open = (A) =>
    (A || []).map((a) => {
      const o = [];
      for (let i = 0; i < a.length; i += 2) o.push([a[i] / 250, a[i + 1] / 250]);
      return o;
    });
  const out = [...open(inside.c || inside.h), ...open(inside.t), ...open(inside.l), ...open(inside.s)];
  for (const [x, y, r] of inside.d || [])
    out.push(Array.from({ length: 9 }, (_, i) => [x / 250 + (Math.cos((i / 8) * TAU) * r) / 250, y / 250 + (Math.sin((i / 8) * TAU) * r) / 250]));
  return out;
}
function drawnFace(lines, b) {
  const small = [],
    wide = [];
  for (const s of lines) {
    const q = box(s),
      z = Math.max(q.w, q.h),
      e = s[s.length - 1],
      shut = Math.hypot(e[0] - s[0][0], e[1] - s[0][1]) < Math.max(0.05, z * 0.45);
    const c = [(q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2];
    if (z < 0.5 && (z < 0.1 || (shut && Math.min(q.w, q.h) > z * 0.45)) && c[1] > b.y0 + b.h * 0.38)
      small.push({ x: c[0], y: c[1], r: clamp(z / 2, 0.05, 0.24) });
    else if (!shut && q.w > 0.12 && q.w < 1.1 && q.h < q.w * 0.85) wide.push({ x: c[0], y: c[1], w: q.w });
  }
  const eyes = []; // a dot inside a ring is the pupil of that ring
  small.sort((a, c) => c.r - a.r);
  for (const e of small) if (!eyes.some((o) => Math.hypot(o.x - e.x, o.y - e.y) < o.r * 0.9)) eyes.push(e);
  eyes.sort((a, c) => c.y - a.y);
  let out = [];
  for (const e of eyes) {
    // two of about the same size and height are a pair
    const m = eyes.find((o) => o !== e && Math.abs(o.y - e.y) < 0.2 && Math.abs(o.x - e.x) < 0.95 && Math.max(o.r, e.r) < 2.2 * Math.min(o.r, e.r));
    if (m) {
      out = [e, m];
      break;
    }
  }
  if (!out.length && eyes.length && eyes.length < 4) out = [eyes[0]]; // many dots are a pattern, not eyes
  if (eyes.length > 7) out = [];
  out.sort((a, c) => a.x - c.x);
  const low = out.length ? Math.min(...out.map((e) => e.y)) : 9,
    mid = out.length ? out.reduce((s, e) => s + e.x, 0) / out.length : 0;
  const mouth = out.length ? wide.filter((m) => m.y < low && m.y > low - 0.7 && Math.abs(m.x - mid) < 0.5).sort((a, c) => c.y - a.y)[0] || null : null;
  return { eyes: out, mouth };
}

// ===================================================================== reading: outline -> plan
const round = (p) => p.map(([x, y]) => [Math.round(x * 250) / 250, Math.round(y * 250) / 250]);
const circle = (r = 0.8) => Array.from({ length: 49 }, (_, i) => [Math.cos((i / 48) * TAU) * r, Math.sin((i / 48) * TAU) * r * 0.92]);

/**
 * outline: closed or open line [[x, y], ...]; inside: lines drawn in it (arrays of points) or a relief of relief.js; texture: canvas or THREE.Texture or null.
 * Never fails: a dot becomes a round one, a line a snake.
 * Returns { view: 'side'|'front'|'snake', gait: 'walk'|'biped'|'waddle'|'hop'|'slither'|'swim'|'flutter', dir, legs, limbs, eyes, mouth, ... }.
 */
export function readCreature(outline, inside = null, texture = null, { view = null, want = null, dir = 0 } = {}) {
  return want && isAnimal(want) ? animalOf(readDrawing(outline, inside, texture, 'side', dir), want) : readDrawing(outline, inside, texture, view, dir);
}
const herds = new WeakMap(); // the plans of animals, by the plan of the drawing
/** The same drawing as the animal the child has picked (data.want). */
export function animalOf(plan, want) {
  const free = plan.free || plan;
  if (!isAnimal(want)) return plan;
  if (!herds.has(free)) herds.set(free, {});
  const all = herds.get(free);
  if (!all[want]) {
    free.at = (x, y) => sample(free.D, x, y);
    free.grid = (f) => {
      const d = new Float32Array(N * N);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) d[j * N + i] = f(at(i), at(j));
      return d;
    };
    free.seat = seats(free.D);
    all[want] = animalPlan(free, want);
  }
  return all[want];
}
/** (x, y) -> the nearest place well inside the drawing: there is always paint of the child. */
function seats(D) {
  const of = new Int32Array(N * N).fill(-1);
  let deep = 0;
  for (let k = 0; k < N * N; k++) deep = Math.max(deep, D[k]);
  const edge = Math.min(0.055, deep * 0.5),
    q = [];
  for (let k = 0; k < N * N; k++)
    if (D[k] > edge) {
      of[k] = k;
      q.push(k);
    }
  for (let h = 0; h < q.length; h++) {
    const k = q[h],
      i = k % N;
    for (const o of [i ? k - 1 : -1, i < N - 1 ? k + 1 : -1, k - N, k + N])
      if (o >= 0 && o < N * N && of[o] < 0) {
        of[o] = of[k];
        q.push(o);
      }
  }
  return (x, y) => {
    if (sample(D, x, y) > edge) return [x, y];
    const k = of[idx(y) * N + idx(x)];
    if (k < 0) return [x, y];
    // what lies outside mirrors a little of what is inside: with one point for all of it the soft edge of a stroke became a big spot of a colour nobody chose
    const X = at(k % N),
      Y = at((k / N) | 0),
      l = Math.hypot(X - x, Y - y) || 1,
      m = (edge * (1 - Math.exp(-l * 4))) / l;
    return [X + (X - x) * m, Y + (Y - y) * m];
  };
}
function readDrawing(outline, inside, texture, wanted, facing = 0) {
  let pts = (outline || []).filter((p) => p && Number.isFinite(p[0]) && Number.isFinite(p[1])).map((p) => [p[0], p[1]]),
    fit = { k: 1, x: 0, y: 0 };
  let b = pts.length ? box(pts) : { w: 0, h: 0 };
  const big = Math.max(b.w, b.h);
  if (pts.length < 3 || big < 1e-3) {
    pts = circle();
    b = box(pts);
  } else if (big > 2.3 || big < 1.2 || Math.abs(b.x0 + b.x1) > 0.5 || Math.abs(b.y0 + b.y1) > 0.5) {
    // other units: bring it to -1..1
    const k = 2 / big;
    fit = { k, x: (-(b.x0 + b.x1) / 2) * k, y: (-(b.y0 + b.y1) / 2) * k };
    pts = pts.map(([x, y]) => [x * k + fit.x, y * k + fit.y]);
  }
  pts = round(pts);
  const e = pts[pts.length - 1];
  if (e[0] !== pts[0][0] || e[1] !== pts[0][1]) pts.push(pts[0].slice());
  const P = resample(pts, 220);
  let D = distances(P),
    on = new Uint8Array(N * N),
    area = 0,
    fat = 0;
  const count = () => {
    area = 0;
    for (let k = 0; k < N * N; k++) {
      on[k] = D[k] > 0 ? 1 : 0;
      area += on[k];
    }
    area *= CELL * CELL;
  };
  count();
  let half = 0;
  for (let k = 0; k < N * N; k++) half = Math.max(half, D[k]);
  if (area < 0.2 || half < 0.085) {
    fat = 0.15 - Math.min(half, 0.08);
    for (let k = 0; k < N * N; k++) D[k] += fat;
    count();
    half += fat;
  } // a thin line gets a body
  {
    // loose crumbs from self-crossing lines are left out
    const q = pieces(on);
    if (q.list.length > 1) {
      const main = q.list.reduce((a, c) => (c.length > a.length ? c : a)),
        id = q.id[main[0]];
      for (let k = 0; k < N * N; k++)
        if (on[k] && q.id[k] !== id) {
          on[k] = 0;
          D[k] = -CELL;
        }
    }
  }
  const lines = insideLines(inside).map((s) => s.map(([x, y]) => [x * fit.k + fit.x, y * fit.k + fit.y])),
    pairOfEars = findEars(on, box(P), lines);
  if (pairOfEars && pairOfEars.slit !== null) {
    const { x, slit, tips } = pairOfEars,
      y1 = Math.max(tips[0][1], tips[1][1]) + 0.1;
    for (let k = 0; k < N * N; k++) {
      const y = at((k / N) | 0),
        d = Math.hypot(at(k % N) - x, Math.min(0, y - slit)) - lerp(0.03, 0.06, clamp((y - slit) / (y1 - slit)));
      if (d < D[k]) D[k] = d;
      if (D[k] <= 0) on[k] = 0;
    }
  }
  const cells = [];
  let cx = 0,
    cy = 0;
  b = { x0: 9, x1: -9, y0: 9, y1: -9 };
  for (let k = 0; k < N * N; k++)
    if (on[k]) {
      const x = at(k % N),
        y = at((k / N) | 0);
      cells.push(k);
      cx += x;
      cy += y;
      b.x0 = Math.min(b.x0, x);
      b.x1 = Math.max(b.x1, x);
      b.y0 = Math.min(b.y0, y);
      b.y1 = Math.max(b.y1, y);
    }
  cx /= cells.length;
  cy /= cells.length;
  b.w = b.x1 - b.x0;
  b.h = b.y1 - b.y0;
  let long = 0;
  for (let i = 0; i < P.length; i++) {
    const q = P[(i + 1) % P.length];
    long += Math.hypot(q[0] - P[i][0], q[1] - P[i][1]);
  }
  const thick = area / Math.max(long / 2, 0.1),
    face = drawnFace(lines, b);
  const plan = {
    facing,
    points: pts,
    D,
    on,
    fit,
    box: b,
    c: [cx, cy],
    half,
    area,
    texture,
    face,
    lines,
    legs: [],
    limbs: [],
    eyes: [],
    own: face.eyes.length > 0,
    ears: pairOfEars,
    hipY: null,
    view: 'front',
    gait: 'waddle',
    dir: 1,
  };

  // ---- a snake: the same width all along, and the two sides run beside each other
  plan.why = [+(long / 2 / thick).toFixed(1), +((2 * half) / thick).toFixed(2)];
  if (wanted !== 'side' && wanted !== 'front' && long / 2 / thick > 5.5 && 2 * half < 1.75 * thick) {
    const m = middleLine(resample(pts, 400), thick);
    plan.why.push(+(m.mean / thick).toFixed(2), +(m.most / thick).toFixed(2));
    if (m.line.length > 9 && m.mean < 1.35 * thick && m.most < 2.3 * Math.max(thick, 0.12)) return snakePlan(plan, m, thick);
  }
  // ---- legs, symmetry, which way it looks
  const low = findLegs(on),
    span = low.legs.length > 1 ? low.legs[low.legs.length - 1].x - low.legs[0].x : 0;
  let legs = span > 0.26 ? low.legs.slice(0, 8) : [];
  let same = 0;
  const mx = (b.x0 + b.x1) / 2;
  for (const k of cells) {
    const i = idx(2 * mx - at(k % N));
    if (on[((k / N) | 0) * N + i]) same++;
  }
  const even = same / cells.length,
    pair = face.eyes.length === 2,
    ratio = b.w / b.h;
  // height of the body at every x, to find a fish tail or the waist of a butterfly
  const col = new Float32Array(N);
  for (const k of cells) col[k % N] += CELL;
  const i0 = idx(b.x0),
    i1 = idx(b.x1),
    fattest = Math.max(...col),
    colAt = (u) => col[clamp(Math.round(lerp(i0, i1, u)), 0, N - 1)];
  const waist = (a, z) => {
    let m = 9,
      w = a;
    for (let u = a; u <= z; u += 0.02)
      if (colAt(u) < m) {
        m = colAt(u);
        w = u;
      }
    let l = 0,
      r = 0;
    for (let u = 0.02; u < w; u += 0.02) l = Math.max(l, colAt(u));
    for (let u = w; u < 0.99; u += 0.02) r = Math.max(r, colAt(u));
    return { m, w, l, r };
  };
  let gait = null,
    view = null,
    dir = wanted === 'side' ? facing : 0; // a picked friend looks where its dots look
  const wm = waist(0.38, 0.62);
  if (legs.length < 5 && even > 0.84 && ratio > 0.85 && wm.m < 0.6 * Math.min(wm.l, wm.r) && !(pair && legs.length)) {
    gait = 'flutter';
    view = 'front';
    legs = [];
  }
  if (!legs.length && !gait) {
    const wl = waist(0.1, 0.36),
      wr = waist(0.64, 0.9);
    if (even > 0.8 && ratio > 0.85 && wm.m < 0.62 * Math.min(wm.l, wm.r)) {
      gait = 'flutter';
      view = 'front';
    } else if (ratio > 1.15 && wl.m < 0.5 * fattest && wl.l > wl.m * 1.3 && wl.r === fattest) {
      gait = 'swim';
      view = 'side';
      dir = 1;
    } else if (ratio > 1.15 && wr.m < 0.5 * fattest && wr.r > wr.m * 1.3 && wr.l === fattest) {
      gait = 'swim';
      view = 'side';
      dir = -1;
    }
  }
  if (!view) {
    if (legs.length > 2) view = 'side';
    else if (legs.length === 2) view = pair && even > 0.66 ? 'front' : even < 0.8 || ratio > 1.12 ? 'side' : 'front';
    else view = pair && even > 0.7 ? 'front' : ratio > 1.3 || even < 0.8 ? 'side' : 'front';
  }
  if (wanted === 'side' || wanted === 'front') {
    if (view !== wanted) gait = null;
    view = wanted;
  }
  if (view === 'side' && !dir) {
    // the head is where the eye is, else the higher, fuller end; a tail is thin and low
    const mark = (s) => {
      // a head is what rises above the back and is thick; a tail that stands up is thin
      let top = -9,
        r = 0,
        over = 0;
      for (const k of cells) {
        const x = at(k % N),
          y = at((k / N) | 0),
          u = s > 0 ? (b.x1 - x) / b.w : (x - b.x0) / b.w;
        if (u > 0.36 || (legs.length && y < low.hip)) continue;
        top = Math.max(top, y);
        r = Math.max(r, D[k]);
        if (y > cy) over += (Math.min(D[k], 0.16) / 0.08) * CELL * CELL;
      }
      return ((top - b.y0) / b.h) * 0.8 + (0.5 * r) / half + (5 * over) / (b.w * b.h);
    };
    const e = pairOfEars && !face.eyes.length && Math.abs(pairOfEars.x - mx) > 0.08 * b.w ? pairOfEars.x - mx : 0;
    dir = e ? Math.sign(e) : face.eyes.length ? (face.eyes.reduce((s, q) => s + q.x, 0) / face.eyes.length >= cx ? 1 : -1) : mark(1) >= mark(-1) ? 1 : -1;
  }
  plan.view = view;
  plan.dir = view === 'side' ? dir : 1;
  plan.even = even;

  // ---- everything thin that sticks out: tail, neck, ears, arms
  const hipY = legs.length ? low.hip : b.y0 - 1,
    core = new Uint8Array(N * N),
    rho = clamp(half * 0.56, 0.07, 0.3);
  for (const k of cells) if (D[k] > rho) core[k] = 1;
  const fromCore = spread(core),
    thin = new Uint8Array(N * N);
  // a tail that hangs lower than the hips is no leg and must not be cut off there
  const loose = new Uint8Array(N * N);
  if (legs.length)
    for (const k of cells) {
      const l = low.label[k];
      if (at((k / N) | 0) <= hipY && l >= 0 && !legs.some((g) => g.r === low.root(l))) loose[k] = 1;
    }
  plan.loose = loose;
  for (const k of cells) if (fromCore[k] > rho * 1.12 && (loose[k] || at((k / N) | 0) > hipY)) thin[k] = 1;
  const inCore = new Uint8Array(N * N);
  for (const k of cells) if (!thin[k]) inCore[k] = 1;
  const out = spread(inCore),
    found = pieces(thin),
    limbs = [];
  found.list.forEach((q, id) => {
    let far = 0,
      tip = q[0];
    for (const k of q)
      if (out[k] > far) {
        far = out[k];
        tip = k;
      }
    if (far < 0.13 || q.length * CELL * CELL < 0.008) return;
    const mean = (a, z) => {
      let x = 0,
        y = 0,
        n = 0;
      for (const k of q)
        if (out[k] >= a * far && out[k] <= z * far) {
          x += at(k % N);
          y += at((k / N) | 0);
          n++;
        }
      return n ? [x / n, y / n] : [at(tip % N), at((tip / N) | 0)];
    };
    const base = mean(0, 0.16),
      mid = mean(0.42, 0.6),
      end = [at(tip % N), at((tip / N) | 0)],
      a = Math.atan2(end[1] - base[1], end[0] - base[0]);
    let fatEnd = 0;
    for (const k of q) if (out[k] > far * 0.45) fatEnd = Math.max(fatEnd, D[k]);
    limbs.push({ id, base, mid, end, far, a, size: q.length * CELL * CELL, fatEnd });
  });
  limbs.sort((p, q) => q.size - p.size);
  limbs.length = Math.min(limbs.length, 8);
  for (const l of limbs) {
    const up = Math.sin(l.a),
      f = Math.cos(l.a) * plan.dir,
      bx = ((l.base[0] - cx) * plan.dir) / b.w,
      by = (l.base[1] - b.y0) / b.h;
    if (view === 'side')
      l.kind =
        bx < -0.08 && up > -0.75 && (up < 0.8 || by < 0.62)
          ? 'tail'
          : bx > 0.02 && up > -0.3 && by > 0.35 && (f > 0.2 || l.size > 0.1) && (l.far > 0.3 || l.size > 0.07) && !(up > 0.82 && l.far < 0.3)
            ? 'neck'
            : up > 0.3
              ? 'ear'
              : 'arm';
    else l.kind = up > 0.55 && by > 0.55 ? 'ear' : 'arm';
    if (view === 'side' && l.kind === 'arm' && up < -0.2 && by < 0.5) l.kind = 'arm';
  }
  if (pairOfEars)
    for (const l of limbs) if (l.end[1] > pairOfEars.y && l.base[1] > pairOfEars.y - 0.24 && Math.abs(l.base[0] - pairOfEars.x) < 0.45) l.kind = 'ear';
  if (view === 'side') {
    const n = limbs.filter((l) => l.kind === 'neck').sort((p, q) => q.size - p.size);
    n.slice(1).forEach((l) => {
      l.kind = 'ear';
    });
    const t = limbs.filter((l) => l.kind === 'tail').sort((p, q) => q.far - p.far);
    t.slice(1).forEach((l) => {
      l.kind = Math.sin(l.a) > 0.4 ? 'ear' : 'tail';
    });
  }
  // three or more points in a row on the back of something with legs are a crest: no ears, and no legs of a spider
  const crest = view === 'side' ? limbs.filter((l) => l.kind === 'ear' && Math.sin(l.a) > 0.5 && l.end[1] > cy) : [];
  plan.crest = legs.length > 1 && legs.length < 5 && crest.length > 2 ? crest.length : 0;
  plan.limbs = limbs;
  if (gait === 'flutter' && limbs.length > 4) gait = null; // eight legs are not wings
  plan.limbId = found.id;
  plan.out = out;
  plan.hipY = legs.length ? hipY : null;

  // ---- legs: near and far side, or a pair
  if (legs.length) {
    const near = new Int16Array(N * N).fill(-1),
      q = []; // every cell below the hip belongs to the nearest leg
    for (let k = 0; k < N * N; k++) {
      const l = low.label[k];
      if (l < 0 || at((k / N) | 0) > hipY) continue;
      const n = legs.findIndex((g) => g.r === low.root(l));
      if (n >= 0) {
        near[k] = n;
        q.push(k);
      }
    }
    for (let h = 0; h < q.length; h++)
      for (const o of [q[h] - 1, q[h] + 1, q[h] - N, q[h] + N])
        if (o >= 0 && o < N * N && near[o] < 0) {
          near[o] = near[q[h]];
          q.push(o);
        }
    plan.near = near;
    legs = legs.map((l, i) => {
      const w = clamp((l.b - l.a) / 2, 0.06, 0.5);
      return { i, x: l.x, tip: l.tip, hx: (l.a + l.b) / 2, w };
    });
    if (view === 'side') {
      if (legs.length === 2 && span > 0.4 * b.w) {
        plan.legs = legs.flatMap((l) => [
          { ...l, side: 1 },
          { ...l, side: -1 },
        ]);
        gait = 'walk';
      } else {
        plan.legs = legs.map((l, i) => ({ ...l, side: i % 2 ? 1 : -1 }));
        gait = legs.length === 2 ? 'biped' : 'walk';
      }
    } else {
      plan.legs = legs.map((l) => ({ ...l, side: 0 }));
      gait = 'biped';
    }
  }
  if (!gait) {
    const ears = limbs.filter((l) => l.kind === 'ear' && l.far > 0.34).length;
    let f0 = 9,
      f1 = -9;
    for (const k of cells)
      if (at((k / N) | 0) < b.y0 + b.h * 0.16) {
        f0 = Math.min(f0, at(k % N));
        f1 = Math.max(f1, at(k % N));
      }
    plan.foot = [f0, f1];
    gait = view === 'side' ? (f1 - f0 < 0.5 * b.w && b.h > 0.62 * b.w ? 'biped' : 'walk') : (ears > 1 && ears < 4) || b.h > b.w * 1.4 ? 'hop' : 'waddle';
  }
  plan.gait = gait;
  placeFace(plan);
  return plan;
}

function snakePlan(plan, m, thick) {
  const n = m.line.length - 1,
    q = resample(m.line, 60),
    L = m.line.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - m.line[i - 1][0], p[1] - m.line[i - 1][1]) : 0), 0);
  q.push(m.line[n].slice());
  for (let t = 0; t < 3; t++) for (let i = 1; i < q.length - 1; i++) q[i] = [0, 1].map((d) => (q[i - 1][d] + 2 * q[i][d] + q[i + 1][d]) / 4);
  const E = plan.face.eyes[0],
    ends = [q[0], q[q.length - 1]],
    wideAt = (e) => sample(plan.D, e[0], e[1]);
  const d = E
    ? Math.hypot(E.x - ends[1][0], E.y - ends[1][1]) - Math.hypot(E.x - ends[0][0], E.y - ends[0][1])
    : ends[0][1] - ends[1][1] + (wideAt(ends[0]) - wideAt(ends[1])) * 4 + (ends[0][0] - ends[1][0]) * 0.15;
  if (d < 0) q.reverse(); // the head comes first
  plan.view = 'snake';
  plan.gait = 'slither';
  plan.spine = q;
  plan.length = L;
  plan.thick = Math.max(thick / 2, plan.half * 0.8);
  plan.dir = q[0][0] >= q[4][0] ? 1 : -1;
  placeFace(plan);
  return plan;
}

/** Where eyes and mouth go: big, high up, clear of the edge; the child's own eyes win. */
function placeFace(plan) {
  const { D, on, box: b, dir, view, face, limbs } = plan,
    neck = limbs.find((l) => l.kind === 'neck'),
    front = (x) => (dir > 0 ? b.x1 - x : x - b.x0) / b.w,
    raised = view === 'side' && plan.legs.length > 1 && plan.D.some((d, k) => d > 0.07 && front(at(k % N)) < 0.25 && at((k / N) | 0) > b.y0 + 0.72 * b.h),
    // two points in the middle of the back with a head in front of them are no ears
    ears = plan.crest || (raised && plan.ears && front(plan.ears.x) > 0.4) ? null : plan.ears,
    others = limbs.length - (plan.crest || 0),
    many = others > 4 || others + plan.legs.length > 7, // a spider: the face belongs to its middle
    skull = ears ? ears.y : b.y1,
    notHere = many ? limbs.map((l) => l.id) : limbs.filter((l) => l.kind === 'ear').map((l) => l.id);
  const small = clamp(plan.half * 0.5, 0.07, 0.13);
  // soft points on the back and a head that rises in front of them: the head is there, not at the thick breast
  const rises = plan.crest || (raised && !many && !ears && (plan.ears || limbs.some((l) => l.kind === 'ear' && front(l.base[0]) > 0.3 && Math.sin(l.a) > 0.5)));
  if (view === 'snake') {
    const h = plan.spine[2],
      r = clamp(plan.thick * 0.62, 0.07, 0.13),
      own = face.eyes[0];
    plan.eyes = [{ x: own ? own.x : h[0], y: own ? own.y : h[1], r: own ? clamp(own.r, 0.06, 0.16) : r }];
    plan.mouth = null;
    return;
  }
  if (face.eyes.length) plan.eyes = face.eyes.map((e) => ({ x: e.x, y: e.y, r: clamp(e.r, 0.06, 0.2), own: true }));
  else if (view === 'side') {
    let best = null,
      bs = -1e9;
    for (let k = 0; k < N * N; k++) {
      if (!on[k] || D[k] < 0.05) continue;
      const x = at(k % N),
        y = at((k / N) | 0),
        inNeck = neck && !many && plan.limbId[k] === neck.id;
      if ((ears && y > skull - 0.07) || notHere.includes(plan.limbId[k]) || (many && plan.hipY !== null && y < plan.hipY)) continue;
      if (neck && !many && !rises && !(inNeck && plan.out[k] > neck.far * 0.4)) continue;
      const f = dir > 0 ? (b.x1 - x) / b.w : (x - b.x0) / b.w,
        u = (y - b.y0) / b.h;
      if ((!neck || rises) && f > (many ? 0.7 : rises ? 0.3 : 0.42)) continue;
      const s = rises
        ? Math.min(D[k], 0.14) * 3.2 - Math.abs(f - 0.13) * 1.6 + u * 0.7 // the head is in front of the crest
        : many
        ? D[k] * 4 - f * 0.4 + u * 0.3
        : ears && !neck
          ? Math.min(D[k], 0.16) * 3.2 - Math.abs(x - ears.x - dir * 0.1) * 1.5 - Math.abs(y - (skull - 0.17)) * 1.3
          : Math.min(D[k], 0.2) * 3.2 +
            (neck ? (0.25 * plan.out[k]) / neck.far : 0) -
            Math.abs(f - (neck ? 0.16 : 0.2)) * 1.1 -
            Math.abs(u - (neck ? 0.95 : 0.72)) * 0.55;
      if (s > bs) {
        bs = s;
        best = { x, y, d: D[k] };
      }
    }
    if (!best) {
      let m = 0;
      for (let k = 0; k < N * N; k++)
        if (on[k] && D[k] > m) {
          m = D[k];
          best = { x: at(k % N), y: at((k / N) | 0), d: m };
        }
    }
    plan.eyes = [{ x: best.x, y: best.y, r: clamp(best.d * 0.68, 0.06, Math.max(0.1, small * 1.15)) }];
  } else {
    let best = null,
      bs = -1e9;
    for (const R of [0.16, 0.14, 0.12, 0.1, 0.08, 0.06]) {
      for (let j = 0; j < 30; j++)
        for (let i = -10; i <= 10; i++) {
          const y = b.y0 + (b.h * j) / 30,
            x = (b.x0 + b.x1) / 2 + (i / 10) * b.w * 0.4,
            d = R * 1.22,
            r = Math.min(sample(D, x - d, y), sample(D, x + d, y));
          if (r < R * 0.92 || sample(D, x, y) < R * 0.5 || (ears && y + R * 0.6 > skull)) continue;
          const s =
            R * 5 +
            Math.min(r, 0.4) * 0.5 -
            Math.abs((y - b.y0) / (skull - b.y0) - (ears ? 0.8 : plan.legs.length ? 0.74 : 0.62)) * 1.2 -
            Math.abs(x - plan.c[0]) * 0.7 -
            Math.abs(x - (b.x0 + b.x1) / 2) * 0.3;
          if (s > bs) {
            bs = s;
            best = { x, y, R, d };
          }
        }
    }
    if (!best) best = { x: plan.c[0], y: plan.c[1], R: 0.07, d: 0.085 };
    // between two wings there is little body: a small pinched face looks cross
    if (plan.gait === 'flutter' && best.R < 0.11) best = { x: plan.c[0], y: plan.c[1] + 0.06, R: 0.11, d: 0.13 };
    plan.eyes = [
      { x: best.x - best.d, y: best.y, r: best.R },
      { x: best.x + best.d, y: best.y, r: best.R },
    ];
  }
  // the mouth: under the eyes in a front view, towards the nose in a side view
  const e = plan.eyes,
    ex = e.reduce((s, q) => s + q.x, 0) / e.length,
    ey = e.reduce((s, q) => s + q.y, 0) / e.length,
    r = Math.max(...e.map((q) => q.r));
  if (face.mouth) {
    plan.mouth = { x: face.mouth.x, y: face.mouth.y, w: clamp(face.mouth.w / 2, 0.06, 0.2), own: true };
    return;
  }
  let best = { x: ex, y: ey - r * 1.9 },
    bs = -9;
  for (let a = 0; a < 40; a++)
    for (const f of [1.6, 2, 2.4, 2.8]) {
      const t = (a / 40) * TAU,
        x = ex + Math.cos(t) * r * f,
        y = ey + Math.sin(t) * r * f,
        d = sample(D, x, y);
      if (d < 0.045) continue;
      const want = view === 'side' ? [dir * 0.78, -0.62] : [0, -1],
        s = Math.cos(t) * want[0] + Math.sin(t) * want[1] - Math.abs(f - 2) * 0.22 + Math.min(d, 0.12) * 1.5;
      if (s > bs) {
        bs = s;
        best = { x, y };
      }
    }
  plan.mouth = { ...best, w: clamp(r * 0.85, 0.05, 0.13) };
}

// ===================================================================== puffing: a round cross-section everywhere
/**
 * f(x, y) > 0 inside. Solves laplace(h) = -2 with h = 0 on the edge; z = sqrt(h) is then a circle across every arm, leg and tail and a soft dome on a belly.
 * Returns flat lists: one skin for the front, one for the back, joined at the edge.
 */
function puff(f, x0, y0, x1, y1, cell, deep = 1) {
  const nx = Math.ceil((x1 - x0) / cell) + 1,
    ny = Math.ceil((y1 - y0) / cell) + 1,
    F = new Float32Array(nx * ny),
    h = new Float32Array(nx * ny),
    X = (i) => x0 + i * cell,
    Y = (j) => y0 + j * cell;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[j * nx + i] = i && j && i < nx - 1 && j < ny - 1 ? f(X(i), Y(j)) : -cell;
  const list = [],
    W = []; // for each inside node the weight of its four neighbours, less where the edge comes first, nothing where it is outside
  for (let j = 1; j < ny - 1; j++)
    for (let i = 1; i < nx - 1; i++) {
      const k = j * nx + i;
      if (F[k] <= 0) continue;
      const w = (o) => (F[o] > 0 ? 1 : clamp(F[k] / (F[k] - F[o]), 0.12, 1)),
        l = w(k - 1),
        r = w(k + 1),
        u = w(k - nx),
        v = w(k + nx),
        a = 2 / (l + r),
        b = 2 / (u + v),
        all = a / l + a / r + b / u + b / v;
      list.push(k);
      W.push(F[k - 1] > 0 ? a / l / all : 0, F[k + 1] > 0 ? a / r / all : 0, F[k - nx] > 0 ? b / u / all : 0, F[k + nx] > 0 ? b / v / all : 0, (2 * cell * cell) / all);
      h[k] = F[k] * 0.5;
    }
  const om = 2 / (1 + Math.sin(PI / Math.max(12, Math.min(nx, ny) * 0.62))),
    inner = Int32Array.from(list),
    w9 = Float64Array.from(W);
  for (let t = 0; t < 70; t++)
    for (let q = 0, o = 0; q < inner.length; q++, o += 5) {
      const k = inner[q],
        v = h[k - 1] * w9[o] + h[k + 1] * w9[o + 1] + h[k - nx] * w9[o + 2] + h[k + nx] * w9[o + 3] + w9[o + 4],
        n = h[k] + om * (v - h[k]);
      h[k] = n > 0 ? n : 0;
    }
  const pos = [],
    nor = [],
    tri = [],
    node = new Int32Array(nx * ny).fill(-1),
    rim = new Map(),
    back = [];
  const put = (x, y, z, a, b, c) => {
    const l = Math.hypot(a, b, c) || 1;
    pos.push(x, y, z);
    nor.push(a / l, b / l, c / l);
    return pos.length / 3 - 1;
  };
  const K = deep * deep,
    slope = (k, d) => {
      const p = F[k + d] > 0 ? h[k + d] : -h[k] * 0.6,
        m = F[k - d] > 0 ? h[k - d] : -h[k] * 0.6;
      return (p - m) / (2 * cell);
    };
  list.forEach((k) => {
    const z = deep * Math.sqrt(h[k]),
      i = k % nx,
      j = (k / nx) | 0,
      a = -K * slope(k, 1),
      b = -K * slope(k, nx);
    node[k] = put(X(i), Y(j), z, a, b, 2 * z + 1e-4);
    back[node[k]] = put(X(i), Y(j), -z, a, b, -2 * z - 1e-4);
  });
  const grad = (x, y) => {
    const e = cell * 0.6;
    return [f(x - e, y) - f(x + e, y), f(x, y - e) - f(x, y + e)];
  };
  const cut = (p, q) => {
    const key = p < q ? p * nx * ny + q : q * nx * ny + p;
    if (rim.has(key)) return rim.get(key);
    const t = F[p] / (F[p] - F[q]),
      x = lerp(X(p % nx), X(q % nx), t),
      y = lerp(Y((p / nx) | 0), Y((q / nx) | 0), t),
      g = grad(x, y),
      v = put(x, y, 0, g[0], g[1], 0);
    back[v] = v;
    rim.set(key, v);
    return v;
  };
  for (let j = 0; j < ny - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const c = [j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i],
        ins = c.map((k) => F[k] > 0),
        n = ins[0] + ins[1] + ins[2] + ins[3];
      if (!n) continue;
      const poly = [];
      for (let a = 0; a < 4; a++) {
        const b = (a + 1) % 4;
        if (ins[a]) poly.push(node[c[a]]);
        if (ins[a] !== ins[b]) poly.push(ins[a] ? cut(c[a], c[b]) : cut(c[b], c[a]));
      }
      const s = n === 4 && (i + j) % 2 ? 1 : 0;
      for (let a = 1; a < poly.length - 1; a++) {
        const p = poly[s],
          q = poly[(a + s) % poly.length],
          r = poly[(a + 1 + s) % poly.length];
        tri.push(p, q, r);
        if (!(back[p] === p && back[q] === q && back[r] === r)) tri.push(back[p], back[r], back[q]);
      }
    }
  const height = (x, y) => {
    const u = clamp((x - x0) / cell, 0, nx - 1.001),
      v = clamp((y - y0) / cell, 0, ny - 1.001),
      i = u | 0,
      j = v | 0,
      a = u - i,
      b = v - j,
      k = j * nx + i;
    return deep * Math.sqrt(Math.max(0, (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + nx] * (1 - a) + h[k + nx + 1] * a) * b));
  };
  return { pos, nor, tri, height };
}
/** The same puffing for a small thing drawn by the child (horn, spike, wing, bone, cloud). Returns a geometry with uv like the body. */
export function puffShape(points, { deep = 1, cell = 0.034, fat = 0 } = {}) {
  let p = points.map((q) => [q[0], q[1]]);
  if (p.length < 2) p = circle(0.12).map(([x, y]) => [x + (points[0] ? points[0][0] : 0), y + (points[0] ? points[0][1] : 0)]);
  const n = p.length,
    b = box(p);
  let A = 0;
  for (let i = 0; i < n; i++) {
    const q = p[(i + 1) % n];
    A += p[i][0] * q[1] - q[0] * p[i][1];
  }
  A = Math.abs(A) / 2;
  const L = Math.max(b.w, b.h, 0.05);
  if (!fat && A < L * L * 0.06) fat = Math.max(0.035, L * 0.07); // an open line becomes a soft cord
  const seg = p.length > 90 ? resample([...p, p[0]], 90) : p,
    open = fat > 0;
  const E = along(seg, !open),
    f = (x, y) => {
      const d = Math.sqrt(E.near(x, y).d2);
      return open ? fat - d : E.inside(x, y) ? d : -d;
    };
  const c = Math.max(cell * 0.5, Math.min(cell, L / 9)),
    g = puff(f, b.x0 - fat - c * 1.5, b.y0 - fat - c * 1.5, b.x1 + fat + c * 1.5, b.y1 + fat + c * 1.5, c, deep),
    geo = new THREE.BufferGeometry(),
    uv = [];
  for (let i = 0; i < g.pos.length; i += 3) uv.push(g.pos[i] / UV + 0.5, g.pos[i + 1] / UV + 0.5);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.pos.length).fill(1), 3));
  geo.setIndex(g.tri);
  geo.userData.height = g.height;
  geo.userData.box = b;
  return geo;
}

// ===================================================================== materials: one program for all bodies, one for all small parts
const FUR = {
  '#include <common>': `#include <common>
varying vec3 vFur, vWay; uniform vec4 uFur, uLook; uniform vec3 uMark;
float fh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float fn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float furK, own, gloss; vec2 bumpK;
// where a point lies on the skin as on a flat cloth: seen from the side, at breast and back from the front, on the back from above
vec2 onSkin(vec3 p){ return abs(vWay.y)>.8?vec2(p.x,p.z+7.):abs(vWay.x)>.72?vec2(p.z+3.,p.y):p.xy; }
float marks(vec3 p){
  if(uLook.y<.5)return 0.;
  vec2 q=onSkin(p); float seam=smoothstep(.02,.16,min(abs(abs(vWay.x)-.72),abs(abs(vWay.y)-.8)));
  if(uLook.y<1.5||uLook.y>4.5){ bool star=uLook.y>4.5; vec2 g=q*(star?3.6:4.4), c=floor(g), f=fract(g)-.5; float a=fh(vec3(c,3.)), b=fh(vec3(c,9.));
    f-=(vec2(a,b)-.5)*.36; float r=((star?.24:.17)+.15*b)*mix(.35,1.,seam), d=length(f);
    if(star){ float t=atan(f.x,f.y)+a*2., w=abs(fract(t*.79577+.5)-.5)*2.; r*=mix(.46,1.25,w*w); }
    return a<.14?0.:smoothstep(r+.03,r-.03,d); }
  if(uLook.y<2.5) return smoothstep(.1,.32,sin((p.x+abs(p.z)*.7)*19.+fn(p*vec3(5.,3.5,5.))*2.+p.y*1.2)-.75+1.15*smoothstep(uLook.z*.28,uLook.z*.8,p.y));
  if(uLook.y<3.5) return smoothstep(.55,.585,fn(p*vec3(2.9,2.9,2.2)+vec3(4.2,1.,uLook.w)));
  return smoothstep(uLook.z*.2+.02,uLook.z*.2-.02,p.y+.02*sin(p.x*60.));
}`,
  '#include <color_fragment>': `own=0.; gloss=0.; bumpK=vec2(0.);
#ifdef USE_COLOR_ALPHA
  own=1.-step(.75,vColor.a); gloss=1.-step(.25,vColor.a);
  diffuseColor.rgb=mix(mix(diffuseColor.rgb,uMark,marks(vFur))*vColor.rgb,vColor.rgb,own);
#else
  #include <color_fragment>
#endif
  float coat=uLook.x; vec3 q9=vFur*vec3(74.,17.,74.); q9.x+=sin(vFur.y*9.)*2.;
  float far=clamp(1.6-length(fwidth(q9))*.9,0.,1.), hair9=uFur.x*(1.-gloss); furK=.5;
  if(hair9>.01){ furK=mix(.5,fn(q9)*.65+fn(q9*vec3(2.1,1.3,2.1)+7.)*.35,far); diffuseColor.rgb*=1.+hair9*((furK-.5)*.75+(fn(vFur*9.)-.5)*.22); }
  if(coat>1.5&&own<.5){
    if(coat<2.5||(coat>3.5&&coat<4.5)){ // scales, feathers: rows that lie over each other
      vec2 g=onSkin(vFur)*(coat<2.5?vec2(12.,14.):vec2(8.,8.5)); float w=length(fwidth(g)), row=floor(g.y); g.x+=.5*mod(row,2.);
      vec2 f=vec2(fract(g.x)-.5,1.-fract(g.y)); float d=length(f*vec2(1.15,.86)), k=(1.-smoothstep(.35,.9,w));
      float edge=smoothstep(.44,.6,d); if(coat>3.5)k*=.6; diffuseColor.rgb*=1.+k*(-.3*edge+.13*(1.-d*1.6)+.07*(fh(vec3(floor(g),5.))-.5)); bumpK=k*f*(1.-edge)*(coat<2.5?1.15:.6);
      if(coat>3.5) diffuseColor.rgb*=1.-k*.12*smoothstep(.07,.0,abs(f.x))*(1.-edge); }
    else if(coat<3.5){ float b=fn(vFur*17.); diffuseColor.rgb*=.8+.42*b; bumpK=vec2(b-.5,fn(vFur*17.+5.)-.5)*1.6; }
    else { vec3 c=floor(vFur*62.); float k=fh(c), s=step(.9,k)*clamp(1.5-length(fwidth(vFur*62.)),0.,1.); diffuseColor.rgb+=s*(.35+.65*sin(k*900.+vViewPosition.x*9.+vViewPosition.y*7.))*vec3(1.,.9,.7)*.9; }
  }`,
  '#include <roughnessmap_fragment>': `#include <roughnessmap_fragment>
  roughnessFactor=mix(roughnessFactor,.22,gloss);`,
  '#include <normal_fragment_maps>': `#include <normal_fragment_maps>
  if(hair9>.01) normal=normalize(normal+hair9*.55*vec3(furK-.5,(fn(vFur*vec3(61.,21.,61.)+3.)-.5)*.6,0.));
  normal=normalize(normal+vec3(bumpK,0.));`,
  '#include <opaque_fragment>': `if(gloss<.5){ float fz=1.-saturate(dot(normalize(vViewPosition),normal)), rim=pow(fz,2.4);
    vec3 amb=reflectedLight.indirectDiffuse/max(diffuseColor.rgb,vec3(.04))+reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.04))*.4;
    outgoingLight+=rim*uFur.y*(diffuseColor.rgb*.8+.08)*amb;
    outgoingLight+=uFur.z*rim*(.5+.5*cos(6.2832*(fz*1.1+vFur.y*.45+vec3(0.,.33,.67))))*amb*.55;
    outgoingLight+=diffuseColor.rgb*uFur.w; }
#include <opaque_fragment>`,
};
/** Look of the skin: [fur strands, soft bright edge, mother-of-pearl, own light]. */
export const SKINS = { pet: [1, 0.75, 0, 0.06], dino: [0.42, 0.5, 0, 0.06], unicorn: [0.55, 0.7, 0.55, 0.08], plain: [0.7, 0.6, 0, 0.06] };
function skinMaterial(map, skin) {
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.92, metalness: 0 }),
    U = { uFur: { value: new THREE.Vector4(...skin) }, uLook: { value: new THREE.Vector4(0, 0, 1, 0) }, uMark: { value: new THREE.Color(1, 1, 1) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFur, vWay; uniform vec4 uLook;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vFur=position; vWay=normal;
#ifdef USE_COLOR_ALPHA
if(uLook.x>2.5&&uLook.x<3.5&&color.a>.95) transformed+=normal*(.03*sin(position.x*34.)*sin(position.y*34.+1.)*sin(position.z*34.+2.)+.016);
#endif`,
      );
    for (const k in FUR) s.fragmentShader = s.fragmentShader.replace(k, FUR[k]);
  };
  m.customProgramCacheKey = () => 'creature-skin';
  m.userData.fur = U.uFur.value;
  m.userData.look = U.uLook.value;
  m.userData.mark = U.uMark.value;
  return m;
}
let white = null;
const whiteMap = () => {
  if (!white) {
    white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    white.colorSpace = THREE.SRGBColorSpace;
    white.needsUpdate = true;
  }
  return white;
};
let shared = null;
/** Call when a world stops: gives back what all bodies share. It is made again when needed. */
export function freeCreatures() {
  if (shared)
    for (const k in shared) {
      const q = shared[k];
      if (q.map) q.map.dispose();
      q.dispose();
    }
  shared = null;
  if (white) white.dispose();
  white = null;
}
/** One of every material that bodies use, for building the shaders beforehand (samples() of a world). */
export function creatureSamples() {
  const pts = circle(),
    c = makeCreature(readCreature(pts), {
      texture: null,
      parts: [
        {
          type: 'horn',
          points: [
            [0, 0.6],
            [0.1, 1],
            [0.2, 0.6],
          ],
        },
      ],
    });
  c.place(0, 0);
  c.update(0.02);
  c.object.traverse((q) => {
    q.visible = true;
  });
  return [c.object];
}
function commons() {
  if (shared) return shared;
  const under = soft(
    64,
    64,
    (g) => {
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(30,20,50,.62)');
      r.addColorStop(0.45, 'rgba(30,20,50,.36)');
      r.addColorStop(1, 'rgba(30,20,50,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
    },
    [30, 20, 50],
  );
  under.colorSpace = THREE.NoColorSpace;
  const shade = new THREE.MeshBasicMaterial({
    map: under,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    toneMapped: false,
  });
  const flat = new THREE.PlaneGeometry(2, 2);
  flat.rotateX(-PI / 2);
  return (shared = { shade, flat });
}
// ===================================================================== the body
const M4 = () => new THREE.Matrix4();
const [K1, K2, K3, K4, K5, K6, K7, R1, R2] = Array.from({ length: 9 }, () => new THREE.Vector3());
const T1 = M4(),
  T2 = M4(),
  T3 = M4(),
  Q1 = new THREE.Quaternion(),
  Q2 = new THREE.Quaternion(),
  V1 = new THREE.Vector3(),
  V2 = new THREE.Vector3(),
  V3 = new THREE.Vector3(),
  V4 = new THREE.Vector3(),
  ONE = new THREE.Vector3(1, 1, 1),
  UP = new THREE.Vector3(0, 1, 0),
  DOWN = new THREE.Vector3(0, -1, 0),
  Zed = new THREE.Vector3(0, 0, 1),
  E9 = new THREE.Euler();
const kinds = {
  pet: { deep: 1.12, pace: 1, weight: 1 },
  dino: { deep: 1.18, pace: 0.78, weight: 1.5 },
  unicorn: { deep: 1.05, pace: 1.35, weight: 0.8 },
  plain: { deep: 1.1, pace: 1, weight: 1 },
};

function buildBody(plan, K) {
  if (plan.animal) return animalBody(plan, K, { puff, UV });
  const { D, box: b, view, dir, limbs, half } = plan,
    side = view === 'side',
    snake = view === 'snake',
    stub = !plan.legs.length && ['walk', 'waddle', 'hop', 'biped'].includes(plan.gait),
    two = side && plan.gait === 'biped';
  const paw = stub ? clamp((side ? 0.3 : 0.34) * half + 0.03, 0.1, 0.19) : 0,
    clear = stub ? paw * 0.95 : 0;
  const ox = plan.legs.length
      ? (Math.min(...plan.legs.map((l) => l.x)) + Math.max(...plan.legs.map((l) => l.x))) / 2
      : two
        ? (plan.foot[0] + plan.foot[1]) / 2
        : plan.c[0],
    oy = b.y0 - clear;
  const pos = [],
    nor = [],
    uv = [],
    col = [],
    si = [],
    sw = [],
    tri = [],
    bones = ['body', 'chest', 'head'];
  const hip = plan.hipY,
    cell = 0.037;
  const l0 = Math.min(...plan.legs.map((l) => l.hx - l.w)) - 0.05,
    l1 = Math.max(...plan.legs.map((l) => l.hx + l.w)) + 0.05,
    hangs = hip !== null && plan.loose.includes(1),
    loose = (x, y) => plan.loose[idx(y) * N + idx(x)];
  const f =
    hip === null
      ? (x, y) => sample(D, x, y)
      : (x, y) => {
          const a = sample(D, x, y),
            c = y - hip,
            k = 0.07;
          if (hangs && (x < l0 || x > l1) && (c > 0 || a <= 0 || loose(x, y))) return a;
          if (c > 0.2) return a;
          const h = Math.max(k - Math.abs(a - c), 0) / k;
          return Math.min(a, c) - h * h * k * 0.25;
        };
  const main = puff(f, b.x0 - 0.05, (hip === null || hangs ? b.y0 : hip) - 0.05, b.x1 + 0.05, b.y1 + 0.05, cell, K.deep * (snake ? 1 : 1));
  // ---- who carries which part of the skin
  const neck = limbs.find((l) => l.kind === 'neck'),
    mx = (b.x0 + b.x1) / 2,
    joints = [];
  limbs.forEach((l) => {
    l.bone = bones.length;
    bones.push('limb', 'limb');
  });
  let special = 0;
  if (plan.gait === 'flutter' || plan.gait === 'swim') {
    special = bones.length;
    bones.push('s1', 's2');
  }
  const SNAKE = snake ? clamp(Math.round(plan.length / 0.2), 12, 34) : 0,
    chain = snake ? bones.length : 0;
  if (snake) for (let i = 0; i < SNAKE; i++) bones.push('spine');
  const limbAt = (x, y) => {
    const i = idx(x),
      j = idx(y);
    for (let r = 0; r < 4; r++)
      for (let v = -r; v <= r; v++)
        for (let u = -r; u <= r; u++) {
          const X = i + u,
            Y = j + v;
          if (X < 0 || Y < 0 || X >= N || Y >= N) continue;
          const k = Y * N + X;
          if (!plan.on[k]) continue;
          const id = plan.limbId[k];
          return id < 0 ? null : { l: limbs.find((q) => q.id === id), t: plan.out[k] };
        }
    return null;
  };
  const weights = (x, y) => {
    if (snake) {
      let m = 9,
        w = 0;
      const S = plan.spine;
      for (let i = 0; i < S.length; i++) {
        const e = (S[i][0] - x) ** 2 + (S[i][1] - y) ** 2;
        if (e < m) {
          m = e;
          w = i;
        }
      }
      const t = (w / (S.length - 1)) * (SNAKE - 1),
        i = Math.min(SNAKE - 2, Math.floor(t)),
        a = smooth(t - i);
      return [
        [chain + i, 1 - a],
        [chain + i + 1, a],
      ];
    }
    const u = side ? ((x - mx) * dir) / b.w : (y - b.y0) / b.h - 0.5;
    let base;
    if (plan.gait === 'flutter') {
      const s = x - mx,
        w = step(0.05, 0.22, Math.abs(s));
      base = [
        [0, 1 - w],
        [s < 0 ? special : special + 1, w],
      ];
    } else if (plan.gait === 'swim') {
      const c = step(-0.02, 0.3, u),
        a = step(0.0, 0.26, -u),
        e = step(0.18, 0.42, -u);
      base = [
        [0, (1 - c) * (1 - a)],
        [1, c],
        [special, a * (1 - e)],
        [special + 1, a * e],
      ];
    } else {
      const c = side ? step(-0.16, 0.2, u) : step(-0.28, 0.06, u),
        h = neck ? 0 : side ? step(0.12, 0.36, u) : step(-0.02, 0.3, u);
      base = [
        [0, 1 - c],
        [1, c * (1 - h)],
        [2, c * h],
      ];
    }
    const L = limbs.length ? limbAt(x, y) : null;
    if (!L || !L.l) return base;
    const t = L.t / L.l.far,
      a = step(0, 0.42, t),
      e = step(0.38, 0.85, t);
    return [...base.map(([i, w]) => [i, w * (1 - a)]), [L.l.bone, a * (1 - e)], [L.l.bone + 1, a * e]];
  };
  // ears drawn side by side in a side view sit left and right on the head, so that there are two from the front as well
  const E = side && plan.ears,
    apart = E ? clamp(main.height(E.x, E.y - 0.12) * 0.62, 0.06, 0.2) : 0,
    earZ = (x, y) => (E && Math.abs(x - E.x) < 0.5 && y > E.y - 0.02 ? apart * clamp((E.x - x) / 0.07, -1, 1) * step(E.y - 0.02, E.y + 0.13, y) : 0);
  const push = (g, w9, tone, dz = 0) => {
    const o = pos.length / 3;
    for (let i = 0; i < g.pos.length; i += 3) {
      const x = g.pos[i],
        y = g.pos[i + 1],
        z = g.pos[i + 2] + dz + (g === main ? earZ(x, y) : 0);
      pos.push(x - ox, y - oy, z);
      nor.push(g.nor[i], g.nor[i + 1], g.nor[i + 2]);
      uv.push(x / UV + 0.5, y / UV + 0.5);
      const c = tone(x, y, z);
      col.push(c, c, c, 1);
      const w = w9(x, y)
          .filter((q) => q[1] > 0.004)
          .sort((p, q) => q[1] - p[1])
          .slice(0, 4),
        s = w.reduce((p, q) => p + q[1], 0) || 1;
      for (let k = 0; k < 4; k++) {
        si.push(w[k] ? w[k][0] : 0);
        sw.push(w[k] ? w[k][1] / s : 0);
      }
    }
    for (const t of g.tri) tri.push(o + t);
  };
  const low = hip === null ? b.y0 : hip;
  push(main, weights, (x, y) => lerp(0.74, 1, step(low - 0.02, low + 0.34, y)));
  // ---- legs: the child's own, sewn to the near and the far side
  const legs = [];
  const addLeg = (o) => {
    o.h = bones.length;
    bones.push('hip');
    o.f = bones.length;
    bones.push('foot');
    legs.push(o);
    return o;
  };
  for (const l of plan.legs) {
    const reach = clamp(half * 0.75, 0.1, 0.32),
      inner = main.height(l.hx, hip + reach * 0.8),
      z = side ? Math.max(inner * 0.72, l.w * 0.55) * l.side : 0;
    const g = puff(
      (x, y) => {
        const a = sample(D, x, y);
        if (y <= hip) {
          const n = plan.near[idx(y) * N + idx(x)];
          return n === l.i && !(hangs && loose(x, y)) ? a : -Math.abs(a) - 0.004;
        }
        return (1 - Math.hypot((x - l.hx) / (l.w * 1.02), (y - hip) / reach)) * l.w;
      },
      l.hx - l.w - 0.45,
      b.y0 - 0.06,
      l.hx + l.w + 0.45,
      hip + reach + 0.06,
      0.03,
      side ? 1 : 1.1,
    );
    const L = addLeg({ hip: [l.hx - ox, hip + reach * 0.35 - oy, z], rest: [l.x - ox, z], tip: l.tip - oy, side: Math.sign(z), w: l.w });
    if (side && hip - l.tip > l.w * 1.5) {
      const P = g.pos;
      for (let i = 0; i < P.length; i += 3) {
        const t = (P[i + 1] - l.tip) / (hip - l.tip);
        if (t > 0.85) continue;
        const slim = 1 - 0.24 * step(0, 0.3, t) * (1 - step(0.4, 0.85, t)),
          toe = 1 - step(0.1, 0.3, t),
          x = P[i] - l.x;
        P[i] = l.x + x * slim + dir * l.w * toe * (x * dir > 0 ? 0.42 : 0.08);
        P[i + 2] *= slim * (1 + 0.1 * toe);
      }
    }
    const top = hip + reach * 0.3,
      foot = l.tip + Math.min(0.12, (hip - l.tip) * 0.4);
    push(
      g,
      (x, y) => {
        const e = 1 - step(l.tip + (foot - l.tip) * 0.4, foot + (top - foot) * 0.45, y);
        return [
          [L.h, 1 - e],
          [L.f, e],
        ];
      },
      (x, y) => (l.side < 0 ? 0.9 : 1) * lerp(0.8, 1, step(l.tip, l.tip + 0.1, y)),
      z,
    );
  }
  if (stub) {
    // little paws for whatever has no legs
    const under = (x) => {
      for (let j = 0; j < N; j++) if (plan.on[j * N + idx(x)]) return at(j);
      return 9;
    };
    let d = (side ? 0.3 : plan.gait === 'hop' ? 0.22 : 0.27) * b.w;
    const cx = two ? (plan.foot[0] + plan.foot[1]) / 2 : plan.c[0];
    while (d > paw * 0.8 && Math.max(under(cx - d), under(cx + d)) > b.y0 + 0.22 * b.h) d -= 0.02;
    d = two ? 0 : Math.max(d, paw * 0.85);
    for (const s of two ? [1] : [-1, 1])
      for (const zs of side ? [1, -1] : [0]) {
        const u = under(cx + s * d),
          y0 = u < 5 ? u : b.y0,
          th = main.height(cx + s * d, y0 + Math.min(0.2, b.h * 0.3)),
          z = side ? Math.max(th * 0.55, paw * 0.9) * zs : 0.05;
        const L = addLeg({ hip: [cx + s * d - ox, y0 + 0.05 - oy, z], rest: [cx + s * d - ox, z], tip: 0, side: side ? zs : s, w: paw, stub: true }),
          o = pos.length / 3,
          nu = 16,
          nv = 10,
          cu = cx + s * d,
          cv = y0 + Math.min(0.12, b.h * 0.2);
        for (let j = 0; j <= nv; j++)
          for (let i = 0; i <= nu; i++) {
            const t = (j / nv) * PI,
              a = (i / nu) * TAU,
              X = Math.sin(t) * Math.cos(a),
              Y = Math.cos(t),
              Z = Math.sin(t) * Math.sin(a),
              tall = Y > 0 ? 1.45 : 0.62,
              fx = side ? dir : 0,
              fz = side ? 0 : 1,
              l = paw * 1.12,
              w = paw * 0.95,
              F = Y < 0.3 ? 0.3 : 0.3 * (1 - Y);
            const toe = 1 + (Y < 0.4 ? 0.05 * Math.cos(Math.atan2(side ? Z : X, side ? X * dir : Z) * 7) * step(0.2, 0.8, side ? X * dir : Z) : 0);
            pos.push(L.rest[0] + X * (side ? l : w) * toe + fx * F * paw, paw * 0.62 + Y * paw * tall, L.rest[1] + Z * (side ? w : l) * toe + fz * F * paw);
            V1.set(X / l, Y / (paw * tall), Z / w).normalize();
            nor.push(V1.x, V1.y, V1.z);
            uv.push(cu / UV + 0.5, cv / UV + 0.5);
            const c = lerp(0.62, 0.88, clamp(Y * 0.5 + 0.6));
            col.push(c, c, c, 1);
            si.push(L.f, 0, 0, 0);
            sw.push(1, 0, 0, 0);
          }
        for (let j = 0; j < nv; j++)
          for (let i = 0; i < nu; i++) {
            const p = o + j * (nu + 1) + i,
              q = p + nu + 1;
            tri.push(p, p + 1, q, p + 1, q + 1, q);
          }
      }
  }
  // two groups of feet take turns; a diagonal pair on four legs
  if (side) {
    const by = legs.slice().sort((p, q) => p.rest[0] - q.rest[0]);
    by.forEach((l, i) => {
      l.group = legs.length > 2 ? (Math.floor(i / 2) + (l.side > 0 ? 1 : 0)) % 2 : i % 2;
      l.front = l.rest[0] * dir > 0;
    });
  } else
    legs
      .sort((p, q) => p.rest[0] - q.rest[0])
      .forEach((l, i) => {
        l.group = i % 2;
      });
  return {
    base: { pos, nor, uv, col, si, sw, tri },
    bones,
    legs,
    ox,
    oy,
    paw,
    clear,
    weights,
    height: main.height,
    special,
    chain,
    SNAKE,
    stub,
    neck,
    hipH: hip === null ? clear + b.h * 0.3 : hip - oy,
    top: b.y1 - oy,
    mx: mx - ox,
  };
}
const builds = new WeakMap(); // the same plan is only ever built once
const paintColour = (tex, x, y, r = 6) => {
  // average paint round a point of the drawing; null when the picture may not be read
  const im = tex && tex.image;
  if (!im || !im.width) return null;
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    const g = c.getContext('2d', { willReadFrequently: true }),
      u = clamp(x / UV + 0.5) * im.width,
      v = clamp(tex.flipY === false ? y / UV + 0.5 : 0.5 - y / UV) * im.height,
      s = (r / 256) * im.width;
    g.imageSmoothingEnabled = true;
    g.drawImage(im, u - s, v - s, 2 * s, 2 * s, 0, 0, 1, 1);
    const d = g.getImageData(0, 0, 1, 1).data;
    return d[3] < 40 ? null : new THREE.Color().setRGB(d[0] / 255, d[1] / 255, d[2] / 255, THREE.SRGBColorSpace);
  } catch {
    return null;
  }
};
/** The colour most of the body has: of nine places the one that is most like the others, so that a scribble on the belly does not count. */
function mostPaint(tex, plan) {
  const im = tex && tex.image;
  if (!im || !im.width) return null;
  const b = plan.box,
    free = plan.free || plan,
    seat = free.seat || (free.seat = seats(free.D)),
    P = [];
  for (const u of [0.2, 0.5, 0.8]) for (const v of [0.3, 0.55, 0.8]) P.push(seat(lerp(b.x0, b.x1, u), lerp(b.y0, b.y1, v)));
  try {
    const c = document.createElement('canvas');
    c.width = 9;
    c.height = 1;
    const g = c.getContext('2d', { willReadFrequently: true }),
      s = (5 / 256) * im.width;
    P.forEach(([x, y], i) => {
      const u = clamp(x / UV + 0.5) * im.width,
        v = clamp(tex.flipY === false ? y / UV + 0.5 : 0.5 - y / UV) * im.height;
      g.drawImage(im, u - s, v - s, 2 * s, 2 * s, i, 0, 1, 1);
    });
    const d = g.getImageData(0, 0, 9, 1).data;
    let best = null;
    for (let i = 0; i < 9; i++) {
      let q = 0;
      if (d[i * 4 + 3] < 40) continue;
      for (let j = 0; j < 9; j++) q += Math.min(90, Math.abs(d[i * 4] - d[j * 4]) + Math.abs(d[i * 4 + 1] - d[j * 4 + 1]) + Math.abs(d[i * 4 + 2] - d[j * 4 + 2]));
      if (!best || q < best[0]) best = [q, i];
    }
    return best && new THREE.Color().setRGB(d[best[1] * 4] / 255, d[best[1] * 4 + 1] / 255, d[best[1] * 4 + 2] / 255, THREE.SRGBColorSpace);
  } catch {
    return null;
  }
}
const asTexture = (t) => {
  if (!t) return null;
  if (t.isTexture) return t;
  const x = new THREE.CanvasTexture(t);
  x.colorSpace = THREE.SRGBColorSpace;
  x.anisotropy = 4;
  x.userData.mine = true;
  return x;
};

const WHITE9 = new THREE.Color(1, 1, 1),
  lists9 = (g, I) => {
    const cut9 = ([a, n]) => Array.from(I.subarray(a, a + n)),
      l = { full: cut9(g.userData.range.full), shadow: cut9(g.userData.range.shadow) };
    Object.defineProperty(g.userData, 'lists', { value: l, writable: true });
    return l;
  };
// ===================================================================== the living thing
let count = 0;
// while it does one of these it does not walk
const STANDING = new Set(['jump', 'roar', 'eat', 'giggle', 'stretch', 'greet', 'drop', 'rear', 'pounce', 'bow', 'shake', 'chasetail', 'stand', 'flap', 'tailwag', 'ball', 'reach', 'swing', 'stomp', 'puff']);
const none = () => {},
  noBone = new THREE.Bone(),
  sameMatrix = new THREE.Matrix4();
const quietWorld = { night: 0, finger: null, others: [], avoid: [], bounds: { x0: -2.4, x1: 2.4, z0: -1.2, z1: 1.6 } };

/**
 * plan: from readCreature. o.kind: 'pet' | 'dino' | 'unicorn' | 'plain'; o.size: scene units per drawing unit (the drawing is 2 wide);
 * o.calm: Reduced Motion; o.parts: [{ type: 'horn'|'spikes'|'wings'|'tail'|'mane'|'thing', points, color, texture }] in the units of the drawing;
 * o.face: { eye: [x, y], mouth: [x, y] } moved by the child; o.shadow: false without a soft spot on the floor.
 */
export function makeCreature(plan, o = {}) {
  if (o.want) plan = animalOf(plan, o.want);
  const K = kinds[o.kind] || kinds.pet,
    size0 = o.size || 0.5,
    id = ++count,
    S = commons();
  const B = builds.get(plan)?.[o.kind || 'pet'] || buildBody(plan, K);
  builds.set(plan, { ...builds.get(plan), [o.kind || 'pet']: B });
  const SNAKE = B.SNAKE,
    { view, dir, gait, box: bx } = plan,
    side = view === 'side',
    snake = view === 'snake',
    floats = gait === 'swim' || gait === 'flutter' || gait === 'fly';
  const object = new THREE.Group(),
    root = new THREE.Group();
  object.name = 'creature';
  object.add(root);
  let map = asTexture(o.texture === undefined ? plan.texture : o.texture);
  const skin = skinMaterial(map || whiteMap(), SKINS[o.kind] || SKINS.pet);
  if (!map) skin.color.set(o.color || 0xffc27a);
  const an = B.animal || null,
    weight = an ? an.weight || 1 : K.weight,
    J = B.bones.length, // joints of the face and of what is put on come after those of the body: 4 eyes, 2 mouths, 2 ears, a tail, the ends of a mane
    JM = J + 8,
    JE = JM + 4,
    JT = JE + 4,
    JW = JT + 2,
    COUNT = JW + 2,
    M = Array.from({ length: COUNT }, () => new THREE.Matrix4());
  const mesh = new THREE.SkinnedMesh(new THREE.BufferGeometry(), skin);
  mesh.castShadow = o.castShadow !== false;
  mesh.receiveShadow = true;
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, B.top / 2, 0), 2.2);
  mesh.boundingBox = new THREE.Box3(new THREE.Vector3(bx.x0 - B.ox, 0, -plan.half), new THREE.Vector3(bx.x1 - B.ox, B.top, plan.half));
  if (o.anchor) object.matrixAutoUpdate = false; // the anchor is moved by somebody else; the body stays in scene units
  root.add(mesh);
  // the joints are no objects of the scene: their matrices are written straight into the list the shader reads
  const skeleton = new THREE.Skeleton(Array(COUNT).fill(noBone), Array(COUNT).fill(sameMatrix));
  skeleton.update = none;
  mesh.bindMode = THREE.DetachedBindMode;
  mesh.bind(skeleton, sameMatrix);
  const hosts = new Map(),
    hostOf = (i) => {
      if (!hosts.has(i)) {
        const h = new THREE.Group();
        h.matrixAutoUpdate = false;
        h.matrix.copy(M[i]);
        root.add(h);
        hosts.set(i, h);
      }
      return hosts.get(i);
    };
  const P0 = (x, y) => [x - B.ox, y - B.oy];
  let blob = null;
  if (o.shadow !== false) {
    blob = new THREE.Mesh(S.flat, S.shade);
    blob.renderOrder = 1;
    blob.raycast = none;
    blob.userData.noShadow = blob.userData.noPick = blob.userData.crowd = 1;
    object.add(blob);
  }

  // ---------- frames of reference
  const yaw0 = side ? (dir > 0 ? 0 : PI) : snake ? 0 : PI / 2; // turn of the root = yaw0 - heading
  const F = side ? [dir, 0] : [0, 1],
    axPitch = side ? new THREE.Vector3(0, 0, dir) : new THREE.Vector3(-1, 0, 0),
    axRoll = new THREE.Vector3(F[0], 0, F[1]);
  const rest = (h) => (side ? (Math.cos(h) >= 0 ? 0.34 : PI - 0.34) : snake ? h : PI / 2 + clamp(wrap(h - PI / 2), -0.42, 0.42));
  const topW = (x, y) =>
    B.weights(x, y)
      .slice()
      .sort((p, q) => q[1] - p[1])[0][0];
  const coreW = (x, y) => {
    const w = B.weights(x, y)
      .filter((q) => q[0] < 3)
      .sort((p, q) => q[1] - p[1])[0];
    return w ? w[0] : 0;
  };

  const C = {
    id,
    plan,
    object,
    kind: o.kind || 'pet',
    x: 0,
    z: 0,
    y: 0,
    heading: rest(0),
    size: size0,
    speed: 0,
    air: 0,
    mode: 'awake',
    calm: !!o.calm,
    hold: false,
    held: null,
    data: {},
    radius: 0,
    parts: [],
    mood: 0,
    grow: 1,
    legs: B.legs,
    ox: B.ox,
    act: null,
    go: null,
    view,
    gait,
  };
  const grown = { x: 1, v: 0 };
  let dt9 = 0.016,
    clock = rand(0, 20),
    turnV = 0,
    still = 0,
    idleIn = rand(0.6, 2),
    blinkIn = rand(0.5, 3),
    blink = 0,
    lookAt = null,
    lookFor = 0,
    strokeT = 0,
    strokeK = 0,
    dropped = false,
    visitIn = rand(6, 14),
    sinceTouch = 99,
    first = true;
  const legLen = B.stub ? B.paw * 1.5 : B.legs.length ? Math.max(0.12, B.hipH) : 0.3;
  const say = (name, extra) => {
    if (C.world && C.world.say) C.world.say(name, C, extra);
    if (o.say) o.say(name, C, extra);
  };
  const ground = (x, z) => (C.world && C.world.ground ? C.world.ground(x, z) : 0);
  const setRadius = () => {
    C.radius = Math.min(0.62 * C.size, (side ? bx.w * 0.4 : Math.max(bx.w * 0.4, 0.3)) * C.size);
  };
  setRadius();

  // ---------- springs of the pose; acts only name targets, so nothing ever jumps
  const NAMES = ['sq', 'lift', 'pitch', 'roll', 'yaw', 'cp', 'cy', 'hp', 'hy', 'hr', 'shut', 'joy', 'mouth', 'down', 'sit', 'ears', 'wing', 'shake', 'rear', 'tail'];
  const RATE = {
    sq: [0.32, 0.42],
    lift: [0.3, 0.8],
    pitch: [0.42, 0.6],
    roll: [0.36, 0.55],
    yaw: [0.45, 0.7],
    cp: [0.45, 0.65],
    cy: [0.5, 0.75],
    hp: [0.4, 0.7],
    hy: [0.42, 0.75],
    hr: [0.45, 0.6],
    shut: [0.12, 1],
    joy: [0.2, 1],
    mouth: [0.18, 0.8],
    down: [0.6, 0.9],
    sit: [0.55, 0.8],
    ears: [0.3, 0.3],
    wing: [0.3, 0.6],
    shake: [0.12, 0.9],
    rear: [0.42, 0.75],
    tail: [0.4, 0.5],
  };
  const A = {},
    T = {};
  for (const n of NAMES) {
    A[n] = { x: 0, v: 0 };
    T[n] = 0;
  }
  const spring = (s, to, r, d, dt) => {
    const w = TAU / r,
      n = Math.max(1, Math.ceil(dt / 0.005)),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      s.v += (w * w * (to - s.x) - 2 * d * w * s.v) * h;
      s.x += s.v * h;
    }
    if (!Number.isFinite(s.x)) {
      s.x = to;
      s.v = 0;
    }
    return s.x;
  };
  const makeLimb = (l, parent) => ({
    ...l,
    base3: [...P0(...l.base), l.z || 0],
    mid3: [...P0(...l.mid), l.z || 0],
    parent,
    a1: { x: 0, v: 0 },
    a2: { x: 0, v: 0 },
    b1: { x: 0, v: 0 },
    b2: { x: 0, v: 0 },
    seed: rand(0, 9),
    sign: Math.sign(l.base[0] - plan.c[0]) || 1,
  });
  const limb = plan.limbs.map((l) => makeLimb(l, an ? (l.kind === 'ear' ? 2 : 0) : coreW(...l.base)));
  const hipBone = B.legs.map((l) => (side && l.front ? 1 : 0));
  const pivot = {
    body: new THREE.Vector3(0, B.hipH, 0),
    chest: new THREE.Vector3(side ? B.mx : B.mx, side ? B.hipH + (B.top - B.hipH) * 0.3 : B.top * 0.3, 0),
    head: new THREE.Vector3(side ? B.mx + dir * bx.w * 0.22 : B.mx, side ? lerp(B.hipH, B.top, 0.45) : lerp(B.clear, B.top, 0.55), 0),
  };
  if (an) {
    pivot.chest.set(lerp(B.mx, B.joints.chest.x, 0.5), B.joints.chest.y, 0);
    for (const k of ['n1', 'n2', 'head']) pivot[k] = new THREE.Vector3(B.joints[k].x, B.joints[k].y, 0);
  }
  if (an) for (const l of B.legs) l.full = Math.hypot(...l.hip.map((v, i) => v - l.knee[i])) + Math.hypot(...l.knee.map((v, i) => v - l.ankle[i]));
  const feet = B.legs.map((l) => ({ l, x: 0, y: 0, z: 0, yaw: 0, t: 1, fx: 0, fz: 0, fy: 0, up: 0 }));

  // ---------- the face
  const face = { eyes: [], mouths: [], e: plan.eyes.map((e) => ({ ...e })), m: plan.mouth ? { ...plan.mouth } : null, bone: 2 };
  const normalAt = (x, y, out) => {
    const e = 0.03,
      hx = (B.height(x + e, y) - B.height(x - e, y)) / (2 * e),
      hy = (B.height(x, y + e) - B.height(x, y - e)) / (2 * e);
    return out.set(-clamp(hx, -2.2, 2.2), -clamp(hy, -2.2, 2.2), 1).normalize();
  };
  /** Sockets of eyes and mouths: where they sit on the skin and which joint carries them. The points themselves are put into the one mesh by wear(). */
  function makeFace() {
    face.eyes.length = face.mouths.length = 0;
    const sides = side || snake ? [1, -1] : [1],
      socket = (V, p, z, k) => {
        // it looks along its normal and stays upright
        V2.crossVectors(UP, V).normalize();
        V3.crossVectors(V, V2);
        T1.makeBasis(V2, V3, V);
        const S9 = T1.clone().scale(V4.set(...k));
        S9.setPosition(p[0], p[1], z);
        return { S: S9, inv: S9.clone().invert() };
      };
    for (const e of face.e.slice(0, side || snake ? 2 : 4))
      for (const s of sides) {
        const z = B.height(e.x, e.y),
          p = P0(e.x, e.y);
        normalAt(e.x, e.y, V1);
        if (snake) V1.set(V1.x * 0.3, V1.y * 0.3 + 0.35, 1);
        else if (side) V1.set(V1.x * 0.8 + dir * 0.62, V1.y * 0.6 + 0.1, V1.z);
        else V1.set(V1.x * 0.45, V1.y * 0.3 + 0.04, 1);
        V1.z *= s;
        V1.normalize();
        face.eyes.push({ ...socket(V1, p, (z - e.r * 0.22) * s, [e.r, e.r, e.r * 0.82]), host: topW(e.x, e.y), s, r: e.r, e });
      }
    if (face.m && !(an && an.noMouth))
      for (const s of sides) {
        const m = face.m,
          z = B.height(m.x, m.y),
          p = P0(m.x, m.y);
        normalAt(m.x, m.y, V1);
        if (side) V1.x += dir * 0.3;
        V1.z *= s;
        V1.normalize();
        const lift = V1.clone().multiplyScalar(0.006);
        face.mouths.push({ ...socket(V1, [p[0] + lift.x, p[1] + lift.y], z * s + lift.z, [m.w, m.w, m.w]), host: topW(m.x, m.y), own: !!m.own, s, w: m.w });
      }
    face.bone = topW(face.e[0].x, face.e[0].y);
  }

  // ---------- what it wears: the look, chosen by the child, else what is natural for it
  let look = { ...(o.look || {}) };
  const natural = an ? an.look : {},
    kindOfMane = an && { plates: 'spikes', spikes: 'spikes', none: null }[LOOKS.mane[an.look.mane]],
    manePart = kindOfMane === undefined ? 'mane' : kindOfMane;
  let own = { ...(o.own || {}) }; // { horn, spikes, wings, mane, tail }: kinds the child has its own of; the body leaves them out
  const nature = (k) => (k === 'tail' && own.tail && an ? LOOKS.tail.indexOf('none') : k === 'mane' && own[manePart] ? 0 : natural[k]),
    has9 = (k) => Number.isInteger(look[k]) && look[k] >= 0 && look[k] < LOOKS[k].length,
    worn = (k) => (has9(k) ? look[k] : nature(k)),
    wornName = (k) => (worn(k) === undefined ? null : LOOKS[k][worn(k)]),
    mean = [0.5, 0.5, 0.5];
  const seat = plan.free ? plan.free.seat : (x, y) => [x, y],
    paintAt = (X, Y) => {
      const p = seat(X + B.ox, Y + B.oy);
      return [p[0] / UV + 0.5, p[1] / UV + 0.5];
    };
  let drawnLimbs = limb.length,
    anchors = null;
  function skinLook() {
    // coat and pattern are numbers of the shader: nothing is built for them
    const base = SKINS[o.kind] || SKINS.pet,
      c = has9('coat') || an ? worn('coat') : -1,
      f = skin.userData.fur,
      L9 = skin.userData.look;
    f.fromArray(base);
    if (c >= 0) {
      f.x = [0.14, 1.15, 0.1, 0.35, 0.3, 0.1][c];
      f.y = [0.5, 0.85, 0.45, 0.8, 0.6, 0.7][c];
      if (c === 5) f.z = Math.max(f.z, 0.6);
    }
    skin.roughness = c === 5 ? 0.5 : c === 2 ? 0.7 : 0.92;
    L9.set(Math.max(0, c), worn('mark') || 0, B.top, (id % 7) * 1.7);
    const l = mean[0] * 0.3 + mean[1] * 0.59 + mean[2] * 0.11,
      m = skin.userData.mark;
    m.setRGB(...mean);
    const name = wornName('mark');
    if (name === 'socks') l > 0.6 ? m.multiplyScalar(0.3) : m.setRGB(0.94, 0.92, 0.88);
    else if (name === 'stars') l > 0.5 ? m.setRGB(1, 0.5, 0.05) : m.setRGB(1, 0.86, 0.3);
    else if (l > 0.12) m.multiplyScalar(0.34);
    else m.lerp(WHITE9, 0.72);
  }
  /** Where ears, tail and mane belong on a free drawing. */
  function places() {
    if (B.anchors) return B.anchors;
    const D = plan.D,
      top = (x, from) => {
        let y = bx.y1 + 0.02;
        while (y > from && sample(D, x, y) <= 0.012) y -= 0.02;
        return y;
      },
      E = face.e,
      ex = E.reduce((a, e) => a + e.x, 0) / E.length,
      ey = Math.max(...E.map((e) => e.y)),
      er = Math.max(...E.map((e) => e.r)),
      s = clamp(plan.half * 2.3, 0.45, 1),
      es = 0.27 * s,
      ears = [],
      bone0 = topW(ex, ey);
    if (snake) return { s, ears: [], earSize: es, tail: null, mane: null };
    for (const z of [1, -1]) {
      let x = side ? ex - dir * er * 0.9 : ex + z * Math.max(er * 1.5, 0.13 * s);
      for (let t = 0; t < 8 && sample(D, x, ey) < 0.03; t++) x = lerp(x, ex, 0.25);
      const y = top(x, ey);
      ears.push({
        at: [x - B.ox, y - B.oy - 0.03, side ? z * clamp(B.height(x, y - 0.1) * 0.62, 0.04, 0.16) : 0],
        out: side ? [-dir * 0.15, 1, z * 0.36] : [z * 0.42, 1, 0],
        look: side ? [dir * 0.72, 0.05, z * 0.7] : [0, 0.05, 1],
        host: topW(x, y - 0.08),
        sign: z,
      });
    }
    const low = B.hipH + B.oy,
      ty = lerp(low, bx.y1, plan.neck || B.neck ? 0.25 : 0.38);
    let tx = side ? (dir > 0 ? bx.x0 : bx.x1) : plan.c[0];
    let tailY = ty;
    if (side) for (let t = 0; t < 60 && sample(D, tx, ty) < 0.05; t++) tx += dir * 0.03;
    // a drawn tail goes away for the new one, so the new one grows where that one grew
    const own9 = limb.find((l) => l.kind === 'tail' && l.base);
    if (own9) [tx, tailY] = [own9.base[0] + dir * 0.05, own9.base[1]];
    const line = [];
    for (let i = 0; i < 6; i++) {
      const t = i / 5,
        x = side ? lerp(ex - dir * er * 0.2, lerp(plan.c[0], tx, 0.35), t) : lerp(ex - 0.32 * s, ex + 0.32 * s, t),
        y = top(x, side ? low : ey - 0.1);
      line.push([x - B.ox, y - B.oy - 0.015, Math.max(0.05, B.height(x, y - 0.12) * 0.75), side ? 0 : (t - 0.5) * 0.9, 1]);
    }
    return (anchors = {
      s,
      ears,
      earSize: es,
      tail: { at: [tx - B.ox, tailY - B.oy, side ? 0 : -B.height(tx, tailY) * 0.8], back: side ? [-dir, 0] : [0.4, -0.92], s: 0.36 * s, host: side ? 0 : topW(tx, tailY) },
      mane: {
        line,
        s: s * 0.85,
        size: 1,
        head: [ex - B.ox, ey - B.oy, clamp(Math.min(sample(D, ex, ey) + 0.12, plan.half), 0.16, 0.42)],
        bone: (t) => {
          const p = line[Math.round(clamp(t) * 5)];
          return [[topW(p[0] + B.ox, p[1] + B.oy - 0.05), 1]];
        },
        swap: !side,
        host: bone0,
      },
    });
  }
  let most9 = null;
  const most = () => {
    if (!most9 || most9.map !== map || most9.v !== (map && map.version)) most9 = { map, v: map && map.version, c: (map && mostPaint(map, plan)) || skin.color };
    return most9.c;
  };
  /** All points of this body as it is now: skin, face, ears, tail, mane. One mesh, about 2 ms. */
  function wear() {
    const bag = makeBag(),
      q = places(),
      eye = worn('eye') || 0,
      mo = worn('mouth'),
      e0 = face.e[0],
      paint = most();
    mean[0] = paint.r;
    mean[1] = paint.g;
    mean[2] = paint.b;
    skinLook();
    const spot9 = paintAt(e0.x - B.ox, e0.y + e0.r * 1.7 - B.oy),
      hair = hairOf(mean, (an && an.hair && worn('mane') === natural.mane && an.hair) || null);
    const shade = (k) => (own.shades && own.shades[k]) || hair;
    face.lidded = droop(eye);
    face.eyes.forEach((e, i) => {
      bag.add(ballOf(eye), e.S, J + i * 2, 0);
      bag.add(lidOf(eye), e.S, J + i * 2 + 1, 0.9, spot9, [0.93, 0.93, 0.93]);
    });
    face.mouths.forEach((m, i) => {
      const g = mouthOf(mo || 0);
      const from = bag.n;
      if (!m.own || mo !== undefined) bag.add(g.shut, m.S, JM + i * 2, 0.5);
      bag.add(g.open, m.S, JM + i * 2 + 1, 0.5);
      // a mouth is flat and a cheek is round: every point goes out to the skin
      if (side)
        for (let k = from; k < bag.n; k++) {
          const p = bag.pos,
            l9 = V1.set(p[k * 3], p[k * 3 + 1], p[k * 3 + 2]).applyMatrix4(m.inv).z,
            H9 = B.height(p[k * 3] + B.ox, p[k * 3 + 1] + B.oy);
          // on a free drawing never deeper than it lay in older versions; the narrow snout of a picked animal takes it closer
          if (H9 > 0.012) p[k * 3 + 2] = m.s * Math.max(H9 + (an ? 0.011 : 0.016) + l9 * m.w * 0.8, m.s * p[k * 3 + 2] - (an ? 0.012 : 0));
        }
    });
    // ears and tail the child drew stay until others are chosen
    limb.length = drawnLimbs;
    for (const l of limb) l.hide = !an && ((l.kind === 'ear' && has9('ear')) || (l.kind === 'tail' && has9('tail')));
    const earName = wornName('ear'),
      tailName = wornName('tail');
    if (earName)
      q.ears.forEach((e, i) => {
        const b = e.bone ?? JE + i * 2;
        if (e.bone === undefined) {
          const s = q.earSize;
          limb.push({ ...makeLimb({ kind: 'ear', base: [e.at[0] + B.ox, e.at[1] + B.oy], mid: [e.at[0] + B.ox + e.out[0] * s, e.at[1] + B.oy + s * 0.6], z: e.at[2], bone: b }, e.host), sign: e.sign });
        }
        putEar(bag, earName, { ...e, s: q.earSize, paint: paintAt, bone: (t) => [[b, 1 - step(0.25, 0.7, t)], [b + 1, step(0.25, 0.7, t)]] });
      });
    if (tailName && q.tail) {
      const t9 = q.tail;
      if (!t9.bone) limb.push(makeLimb({ kind: 'tail', base: [t9.at[0] + B.ox, t9.at[1] + B.oy], mid: [t9.at[0] + B.ox + t9.back[0] * 0.8 * t9.s, t9.at[1] + B.oy], z: t9.at[2], bone: JT }, t9.host));
      putTail(bag, tailName, { ...t9, paint: paintAt, hair: shade('tail'), bone: t9.bone || ((t) => [[JT, 1 - step(0.36, 0.7, t)], [JT + 1, step(0.36, 0.7, t)]]) });
    }
    const maneName = wornName('mane');
    if (maneName && q.mane) {
      const m9 = q.mane;
      putMane(bag, maneName, {
        line: maneName === 'plates' || maneName === 'spikes' ? m9.line : m9.neck || m9.line,
        s: m9.s * (maneName === 'plates' ? m9.size : 1),
        hair: shade(maneName === 'plates' || maneName === 'spikes' ? 'spikes' : 'mane'),
        paint: paintAt,
        head: m9.head,
        swap: m9.swap,
        front: dir,
        bone(t, tip = 0) {
          const w = m9.bone(t);
          if (!an || !tip) return w;
          const k = 0.75 * tip * tip;
          return [...w.map(([b, v]) => [b, v * (1 - k)]), [t < 0.3 ? JW : JW + 1, k]].sort((a, b) => b[1] - a[1]);
        },
      });
    }
    if (an) B.more(bag, hair, tailName, own);
    const old = mesh.geometry,
      g = bag.geometry(B.base),
      I = g.index.array;
    // for whoever wants fewer triangles far away (garden-slim.js)
    Object.defineProperty(g.userData, 'lists', { get: () => lists9(g, I), set: none, configurable: true });
    mesh.geometry = g;
    old.dispose();
    const range = g.userData.range;
    mesh.onBeforeShadow = () => mesh.geometry === g && g.setDrawRange(...range.shadow);
    mesh.onAfterShadow = () => mesh.geometry === g && g.setDrawRange(...range.full);
  }
  makeFace();
  wear();

  // ---------- parts the child added: puffed where they were drawn, carried by the piece of body under them
  /** A part drawn beside the body slides onto it and sinks in a little; a row of spikes or a mane also follows the back. Returns point -> where it was drawn. */
  function snug(pts, type) {
    const D = plan.D,
      inward = (x, y) => {
        const e = 0.05,
          gx = sample(D, x + e, y) - sample(D, x - e, y),
          gy = sample(D, x, y + e) - sample(D, x, y - e),
          l = Math.hypot(gx, gy);
        if (l > 0.02) return [gx / l, gy / l];
        const m = Math.hypot(plan.c[0] - x, plan.c[1] - y) || 1;
        return [(plan.c[0] - x) / m, (plan.c[1] - y) / m];
      };
    let mx = 0,
      my = 0;
    for (let t = 0; t < 30; t++) {
      let d = -9,
        q = pts[0];
      for (const o of pts) {
        const v = sample(D, o[0], o[1]);
        if (v > d) {
          d = v;
          q = o;
        }
      }
      if (d >= 0.045) break;
      const g = inward(...q),
        l = clamp(0.05 - d, 0.012, 0.3);
      for (const o of pts) {
        o[0] += g[0] * l;
        o[1] += g[1] * l;
      }
      mx += g[0] * l;
      my += g[1] * l;
    }
    if (type !== 'spikes' && type !== 'mane') return mx || my ? (x, y) => [x - mx, y - my] : null;
    const b = box(pts),
      n = inward((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2),
      U = (x, y) => x * -n[1] + y * n[0],
      us = pts.map((q) => U(...q)),
      u0 = Math.min(...us),
      w = Math.max(...us) - u0 || 1,
      K9 = 9;
    let far = Array.from({ length: K9 }, (_, k) => {
      let q = null,
        m = -99;
      pts.forEach((o, i) => {
        const v = o[0] * n[0] + o[1] * n[1];
        if (Math.abs((us[i] - u0) / w - k / (K9 - 1)) < 0.17 && v > m) {
          m = v;
          q = o;
        }
      });
      if (q) for (let t = 0; t < 0.6; t += 0.02) if (sample(D, q[0] + n[0] * t, q[1] + n[1] * t) > 0.035) return t;
      return null;
    });
    const known = far.map((v, k) => [k, v]).filter((q) => q[1] !== null);
    if (!known.length) return mx || my ? (x, y) => [x - mx, y - my] : null;
    far = far.map((v, k) => (v !== null ? v : known.reduce((a, q) => (Math.abs(q[0] - k) < Math.abs(a[0] - k) ? q : a))[1]));
    for (let t = 0; t < 2; t++) far = far.map((v, k) => (far[Math.max(0, k - 1)] + 2 * v + far[Math.min(K9 - 1, k + 1)]) / 4);
    const by = (x, y) => {
      const u = clamp((U(x, y) - u0) / w) * (K9 - 1),
        i = Math.min(K9 - 2, u | 0);
      return lerp(far[i], far[i + 1], u - i);
    };
    for (const o of pts) {
      const l = by(...o);
      o[0] += n[0] * l;
      o[1] += n[1] * l;
    }
    return (x, y) => {
      const l = by(x, y);
      return [x - n[0] * l - mx, y - n[1] * l - my];
    };
  }
  /**
   * A part was drawn onto the drawing, and the animal is a little different: neck, brow and rump are elsewhere. So the part slides to the place where the animal has it by nature,
   * as far as it lies away from it, and what is far too big for this body becomes smaller towards its root. The painting goes with it.
   */
  let moved9 = null;
  function seatPart(pts, type, root, b) {
    const q = B.anchors,
      s = B.s,
      size = Math.max(b.w, b.h),
      most = { horn: 0.5, spikes: 1.5, wings: 1.15, mane: 0.85, tail: 1 }[type] * s || 9,
      k = clamp(most / size, 0.45, 1),
      from = root.slice(),
      at = (p) => [p[0] + B.ox, p[1] + B.oy];
    let to = null,
      free = 0.07 * s;
    if (type === 'tail') to = [q.tail.at[0] + B.ox + dir * 0.06 * s, q.tail.at[1] + B.oy];
    else if (type === 'mane') {
      // its middle on the nape
      const n = q.mane.neck,
        m = n[Math.min(n.length - 1, Math.max(1, n.length >> 1))];
      from[0] = (b.x0 + b.x1) / 2 + dir * 0.22 * b.w;
      from[1] = (b.y0 + b.y1) / 2;
      to = at(m);
    } else if (type === 'horn') {
      const n = q.mane.line[0];
      to = at(n);
      free = 0.3 * s; // three horns stand side by side
    } else if (type === 'wings') {
      const w = B.wings[0];
      to = w ? at(w.base) : null;
      free = 0.12 * s;
    }
    let dx = 0,
      dy = 0;
    if (to) {
      dx = to[0] - from[0];
      dy = to[1] - from[1];
      const l = Math.hypot(dx, dy) || 1,
        f = Math.max(0, l - free) / l;
      dx *= f;
      dy *= f;
    }
    const f9 = root.slice();
    for (const o of pts) {
      o[0] = f9[0] + (o[0] - f9[0]) * k + dx;
      o[1] = f9[1] + (o[1] - f9[1]) * k + dy;
    }
    root[0] = f9[0] + dx;
    root[1] = f9[1] + dy;
    b.w *= k;
    b.h *= k;
    moved9 = (x, y) => [f9[0] + (x - dx - f9[0]) / k, f9[1] + (y - dy - f9[1]) / k];
  }
  function addPart(p) {
    moved9 = null;
    const fr = p.frame || { x: 0, y: 0, s: 1 },
      type = p.type || 'thing',
      pts = p.points.map((q) => [fr.x + q[0] * fr.s, fr.y + q[1] * fr.s]),
      was = snug(pts, type),
      b = box(pts),
      cxy = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
    let root9 = cxy,
      bd = 9;
    for (const q of pts) {
      const d = -Math.min(0, sample(plan.D, q[0], q[1]) - 0.06) + Math.hypot(q[0] - cxy[0], q[1] - cxy[1]) * 0.001;
      if (d < bd) {
        bd = d;
        root9 = q;
      }
    } // the end that touches the body
    {
      let x = 0,
        y = 0,
        n = 0;
      for (const q of pts)
        if (sample(plan.D, q[0], q[1]) > -0.03 - bd) {
          x += q[0];
          y += q[1];
          n++;
        }
      if (n > 2 && n < pts.length * 0.8) root9 = [x / n, y / n];
    }
    if (an) seatPart(pts, type, root9, b);
    const wings = type === 'wings',
      two = wings && (side || snake),
      deep = { horn: 1.05, spikes: 0.8, wings: 0.42, tail: 1, mane: 1.1 }[type] || 1;
    const g = puffShape(pts, { deep }),
      a = g.attributes.position,
      uv = g.attributes.uv;
    if (p.frame || was || moved9)
      for (let i = 0; i < a.count; i++) {
        const o9 = moved9 ? moved9(a.getX(i), a.getY(i)) : [a.getX(i), a.getY(i)],
          [x, y] = was ? was(...o9) : o9;
        uv.setXY(i, (x - fr.x) / fr.s / UV + 0.5, (y - fr.y) / fr.s / UV + 0.5);
      }
    for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) - B.ox, a.getY(i) - B.oy, a.getZ(i));
    const tex = asTexture(p.texture),
      m = skinMaterial(
        tex || whiteMap(),
        type === 'horn' ? [0, 0.7, 0.8, 0.12] : type === 'mane' || type === 'tail' ? [1.5, 0.7, 0.25, 0.08] : [0.35, 0.6, 0.2, 0.08],
      );
    if (!tex) m.color.set(p.color || '#ffd24a');
    if (type === 'horn') m.roughness = 0.35;
    if (type === 'horn') {
      const c = g.attributes.color,
        A0 = Math.atan2(pts.reduce((n, q) => n + q[1], 0) / pts.length - root9[1], pts.reduce((n, q) => n + q[0], 0) / pts.length - root9[0]);
      for (let i = 0; i < a.count; i++) {
        const t = (a.getX(i) + B.ox - root9[0]) * Math.cos(A0) + (a.getY(i) + B.oy - root9[1]) * Math.sin(A0),
          k = 0.86 + 0.14 * Math.sin(t * 46 + a.getZ(i) * 14);
        c.setXYZ(i, k, k, k);
      }
    }
    const host = topW(...root9),
      out = { type, spec: p, geometry: g, material: m, texture: tex, meshes: [], spin: { x: 0, v: 0 }, up: { x: 0, v: 0 }, seed: rand(0, 9) };
    const r3 = P0(...root9),
      depth = B.height(...root9),
      reach = Math.max(b.w, b.h);
    for (const s of two ? [1, -1] : [0]) {
      const h = new THREE.Group(),
        k = new THREE.Mesh(g, m);
      k.castShadow = type !== 'spikes';
      k.receiveShadow = false;
      h.position.set(r3[0], r3[1], s * depth * 0.72);
      k.position.set(-r3[0], -r3[1], 0);
      h.add(k);
      hostOf(host).add(h);
      out.meshes.push({ h, s });
    }
    if (type === 'mane')
      for (const s of [1, -1]) {
        const h = new THREE.Group(),
          k = new THREE.Mesh(g, m);
        h.position.set(r3[0], r3[1], s * Math.max(0.05, depth * 0.35));
        k.position.set(-r3[0] - dir * 0.03, -r3[1] - 0.03, 0);
        h.add(k);
        hostOf(host).add(h);
        out.meshes.push({ h, s });
      }
    out.reach = reach;
    out.box = box(pts);
    C.parts.push(out);
    return out;
  }
  function removePart(q) {
    const i = C.parts.indexOf(q);
    if (i < 0) return;
    C.parts.splice(i, 1);
    for (const m of q.meshes) m.h.removeFromParent();
    q.geometry.dispose();
    q.material.dispose();
    if (q.texture && q.texture.userData.mine) q.texture.dispose();
  }
  const winged = () => !!(an && B.wings.length && !own.wings) || C.parts.some((p) => p.type === 'wings');
  for (const p of o.parts || []) addPart(p);

  // ---------- acts
  const quick = () => (C.calm ? 0.6 : 1);
  function jump({ h = 0.5, spins = 0, to = null, crouch = 0.13, sound = 'hop', heading = null, after = null } = {}) {
    if (C.calm) {
      h *= 0.35;
      spins = 0;
    }
    const H = h * C.size,
      G = (7.4 * C.size) / 0.5,
      D9 = Math.sqrt((8 * H) / G);
    let t = 0,
      up = false,
      from;
    return {
      name: 'jump',
      spins,
      step(dt) {
        t += dt;
        if (t < crouch) {
          T.sq = -0.24;
          return false;
        }
        if (!up) {
          up = true;
          from = { x: C.x, z: C.z, h: C.heading };
          A.sq.v += 3;
          say(sound, { v: h });
          for (const f of feet) {
            f.t = 1;
            f.up = 1;
          }
        }
        const f = clamp((t - crouch) / D9);
        C.air = Math.max(1e-4, 4 * H * f * (1 - f));
        T.sq = f < 0.75 ? 0.12 : 0;
        T.ears = f < 0.5 ? -0.4 : 0.6;
        T.wing = 1;
        T.pitch = side ? 0.22 * Math.cos(PI * f) : 0;
        if (to) {
          C.x = lerp(from.x, to.x, f);
          C.z = lerp(from.z, to.z, f);
        }
        if (spins || heading !== null) C.heading = from.h + spins * TAU * smooth(f) + (heading === null ? 0 : wrap(heading - from.h) * smooth(f));
        if (f < 1) return false;
        C.air = 0;
        C.heading = wrap(C.heading);
        land(clamp(0.5 + h, 0.5, 1.3));
        if (after) after();
        return true;
      },
    };
  }
  const land = (k) => {
    A.sq.v -= 4.6 * k * weight ** 0.5;
    A.ears.v += 5 * k;
    for (const l of limb) l.b1.v += 3 * k;
    for (const f of feet) {
      f.up = 0;
      f.t = 1;
      f.plant = true;
    }
    say('land', { v: k });
  };
  const wait = (d, f, name = 'wait') => {
    let t = 0;
    return {
      name,
      step(dt) {
        t += dt;
        f(clamp(t / d), t);
        return t >= d;
      },
    };
  };
  const roar = () => {
    let said = false;
    return wait(
      1.7,
      (f) => {
        const k = step(0.16, 0.3, f) * (1 - step(0.78, 1, f)),
          a = bell(f / 0.22);
        T.sq = -0.16 * a + 0.1 * k;
        T.hp = 0.42 * k - 0.2 * a;
        T.cp = 0.16 * k;
        T.pitch = side ? 0.1 * k : 0;
        T.mouth = k * (1 + 0.12 * Math.sin(f * 90));
        T.shake = C.calm ? 0 : 0.02 * k * Math.sin(f * 130);
        T.ears = -0.4 * k;
        T.wing = k;
        if (f > 0.2 && !said) {
          said = true;
          say('roar');
        }
      },
      'roar',
    );
  };
  const giggle = () => {
    say('giggle');
    return wait(
      0.85,
      (f, t) => {
        T.joy = 1;
        T.shut = 1;
        T.roll = C.calm ? 0 : 0.1 * Math.sin(t * 34) * (1 - f);
        T.mouth = 0.4 * bell(f);
        T.ears = 0.3 * Math.sin(t * 30);
      },
      'giggle',
    );
  };
  const stretch = () =>
    wait(
      1.6,
      (f) => {
        const k = bell(f);
        T.pitch = side ? -0.16 * k : 0;
        T.sq = side ? -0.08 * k : 0.16 * k;
        T.hp = 0.3 * k;
        T.shut = k;
        T.mouth = 0.5 * step(0.2, 0.5, f) * (1 - step(0.6, 0.8, f));
        T.ears = -0.3 * k;
      },
      'stretch',
    );
  const bite = (food) => {
    let n = 0;
    return wait(
      1.5,
      (f) => {
        const k = (f * 3) % 1;
        T.hp = dip(food);
        T.mouth = f < 0.95 ? 0.5 + 0.5 * Math.sin(k * TAU) : 0;
        T.joy = f > 0.5 ? 1 : 0;
        if (Math.floor(f * 3) > n) {
          n++;
          say('bite', { food, n });
          if (food.bite) food.bite(n, C);
        }
      },
      'eat',
    );
  };
  const dip = (g) => {
    const m = spot('mouth', V4),
      dy = ((g.y ?? ground(g.x, g.z)) + 0.05 * C.size - m.y) / C.size;
    return clamp(A.hp.x + clamp(dy * 1.4, -0.25, 0.25), -0.95, 0.5);
  };
  const spin = () => jump({ h: 0.55, spins: Math.random() < 0.5 ? -1 : 1 });
  const twirl = () =>
    wait(
      2.6,
      (f, t) => {
        const b = t * 2.2 * PI;
        T.roll = 0.13 * Math.sin(b);
        T.sq = -0.07 * Math.cos(b * 2);
        T.hr = -0.18 * Math.sin(b);
        T.joy = 1;
        T.ears = 0.3 * Math.sin(b * 2);
        T.wing = 0.5;
        C.sway = C.calm ? 0 : 0.05 * Math.sin(b);
      },
      'dance',
    );

  // ---------- what only some animals do: short, friendly, and always a thing to look at
  const TRICKS = {
    rear: () =>
      wait(1.5, (f) => {
        const k = step(0.05, 0.28, f) * (1 - step(0.72, 0.96, f));
        T.rear = k;
        T.pitch = 0.62 * k;
        T.lift = 0.16 * k * B.hipH;
        T.hp = -0.2 * k;
        T.ears = -0.3 * k;
        T.wing = k;
        T.mouth = 0.5 * bell(f);
      }, 'rear'),
    pounce: () => {
      // down in front, a wiggle behind, and off
      let off = false;
      const side9 = Math.cos(C.heading) >= 0 ? 1 : -1;
      return wait(1.0, (f) => {
        T.cp = -0.12;
        T.sq = -0.2;
        T.yaw = C.calm ? 0 : 0.1 * Math.sin(f * 40);
        T.tail = 0.3;
        T.ears = -0.4;
        if (f >= 1 && !off) {
          off = true;
          queue.unshift(() => jump({ h: 0.5, to: C.stay || C.hold ? null : keepIn(C.x + side9 * 0.9 * C.size, C.z), crouch: 0.05 }));
        }
      }, 'pounce');
    },
    bow: () =>
      wait(1.4, (f, t) => {
        const k = step(0, 0.2, f) * (1 - step(0.8, 1, f));
        T.pitch = -0.26 * k;
        T.hp = 0.35 * k;
        T.lift = -0.1 * k * B.hipH;
        T.tail = 0.3 * k;
        T.yaw = C.calm ? 0 : 0.07 * Math.sin(t * 17) * k;
        T.joy = 1;
      }, 'bow'),
    shake: () =>
      wait(0.9, (f, t) => {
        const k = bell(f);
        T.shake = C.calm ? 0 : 0.14 * k * Math.sin(t * 46);
        T.hr = 0.3 * k * Math.sin(t * 46 + 1);
        T.ears = 0.6 * Math.sin(t * 40) * k;
        T.shut = k;
        T.wing = k;
      }, 'shake'),
    chasetail: () => {
      const h0 = C.heading;
      return wait(1.9, (f) => {
        C.heading = wrap(h0 + TAU * 2 * smooth(f));
        T.cy = -0.3 * bell(f);
        T.hy = -0.4 * bell(f);
        T.joy = 1;
        T.roll = 0.08 * bell(f);
      }, 'chasetail');
    },
    binky: () => {
      const j = jump({ h: 0.7, crouch: 0.12 }),
        go = j.step;
      j.step = (dt) => {
        const e = go(dt);
        T.yaw = C.calm ? 0 : 0.9 * Math.sin(clamp(C.air / (0.7 * C.size)) * PI);
        T.roll = 0.25 * clamp(C.air / (0.7 * C.size));
        return e;
      };
      return j;
    },
    stand: () =>
      wait(1.8, (f) => {
        const k = step(0.05, 0.25, f) * (1 - step(0.75, 0.95, f));
        T.rear = k;
        T.pitch = 0.75 * k;
        T.lift = 0.1 * k;
        T.hp = -0.45 * k;
        T.ears = -0.4 * k;
        T.hy = 0.35 * k * Math.sin(f * 14);
      }, 'stand'),
    flap: () =>
      wait(1.3, (f) => {
        T.wing = bell(f) > 0.25 ? 1 : 0;
        T.sq = 0.1 * bell(f);
        T.lift = 0.05 * bell(f);
        T.hp = 0.25 * bell(f);
        T.mouth = 0.6 * bell(f);
      }, 'flap'),
    tailwag: () =>
      wait(1.1, (f, t) => {
        T.yaw = C.calm ? 0 : 0.16 * Math.sin(t * 26) * bell(f);
        T.tail = 0.35 * bell(f);
      }, 'tailwag'),
    ball: () =>
      wait(2, (f) => {
        const k = step(0, 0.2, f) * (1 - step(0.72, 0.95, f));
        T.hp = -0.95 * k;
        T.cp = -0.5 * k;
        T.sq = 0.14 * k;
        T.down = 0.9 * k;
        T.shut = k;
        T.roll = C.calm ? 0 : 0.2 * k * Math.sin(f * 16);
      }, 'ball'),
    reach: () =>
      wait(2.2, (f) => {
        const k = step(0, 0.3, f) * (1 - step(0.7, 1, f));
        T.hp = 0.6 * k;
        T.cp = 0.1 * k;
        T.mouth = 0.5 * k;
        T.hy = 0.3 * Math.sin(f * 9) * k;
      }, 'reach'),
    swing: () =>
      wait(1.6, (f) => {
        T.yaw = 0.16 * Math.sin(f * TAU * 2) * bell(f);
        T.tail = 0.2 * bell(f);
        T.cy = -0.2 * Math.sin(f * TAU * 2) * bell(f);
        T.joy = 1;
      }, 'swing'),
    stomp: () => {
      let n = 0;
      return wait(1.6, (f) => {
        const q = f * 3;
        T.rear = f < 0.98 ? 0.75 * bell(q % 1) : 0;
        T.pitch = 0.13 * bell(q % 1);
        if (Math.floor(q) > n) {
          n = Math.floor(q);
          A.sq.v -= 2;
          say('land', { v: 0.5 });
        }
      }, 'stomp');
    },
    charge: () => {
      const s9 = Math.cos(C.heading) >= 0 ? 1 : -1;
      return wait(1, (f) => {
        T.hp = -0.45 * step(0, 0.3, f);
        T.rear = 0.5 * bell((f * 2) % 1);
        if (f >= 1 && !C.stay && !C.hold) goTo(C.x + s9 * 1.6 * C.size, C.z, { quick: true, run: true, soft: true });
      }, 'charge');
    },
    gallop: () =>
      wait(0.3, (f) => {
        T.sq = -0.1;
        if (f >= 1 && !C.stay && !C.hold) {
          const s9 = C.x > 0 ? -1 : 1;
          goTo(C.x + s9 * 3 * C.size, C.z + rand(-0.3, 0.3), { quick: true, run: true, soft: true });
        }
      }, 'gallop9'),
    flight: () => {
      say('fly');
      return wait(3.2, (f) => {
        C.flight = f < 0.8 ? 0.3 : 0;
        T.wing = 1;
        T.pitch = 0.12 * Math.sin(f * 9);
        T.joy = 1;
      }, 'flight');
    },
    loop: () => jump({ h: 0.9, spins: 1, sound: 'fly' }),
    puff: () => {
      let said = false;
      return wait(1.3, (f) => {
        T.hp = 0.4 * bell(clamp(f * 2)) - 0.15 * bell(clamp(f * 2 - 0.9));
        T.sq = 0.14 * bell(clamp(f * 2));
        T.mouth = f > 0.45 && f < 0.9 ? 1 : 0;
        if (f > 0.45 && !said) {
          said = true;
          say('puff');
        }
      }, 'puff');
    },
    sparkle: () => {
      say('sparkle');
      return jump({ h: 0.4 });
    },
    roar: () => roar(),
  };
  let tricked = -1;
  /** Something of its own kind; a free drawing stretches, hops or giggles. */
  const trick = () => {
    const l = an ? an.acts : null;
    if (!l) return [stretch, () => jump({ h: 0.3 }), giggle][Math.floor(Math.random() * 3)]();
    tricked = (tricked + 1) % l.length;
    return TRICKS[l[tricked]]();
  };

  // ---------- riding: on the swing, down the slide, in the boat
  /**
   * wish('ride', { at: () => ({ x, y, z, tilt }), done }): hops on and stays there. at() is asked in every picture: y is the seat, tilt turns to the left (radians, seen by the viewer),
   * heading (optional) where it looks. The ride ends when at() returns nothing, on wish('stop'), or when the child takes it; other wishes that would move it are not heard: then it hops down and done(C) is called once.
   */
  function rideOn(g) {
    if (C.riding) rideOff();
    C.go = null;
    C.ball = null;
    C.act = null;
    queue.length = 0;
    C.air = 0;
    C.riding = { g, t: 0, from: { x: C.x, y: C.y + (C.alt || 0), z: C.z, h: C.heading }, tilt: 0 };
    A.sq.v += 3;
    say('hop', { v: 0.4 });
  }
  function rideOff() {
    const q = C.riding;
    if (!q) return;
    C.riding = null;
    C.speed = 0;
    const y = ground(C.x, C.z);
    // from where it sits down to the ground, in a small bow
    if (!C.held) {
      let t = 0;
      const h = Math.max(0, C.y - y);
      C.y = y;
      C.air = h;
      C.act = {
        name: 'drop',
        step(d) {
          t += d;
          C.air = Math.max(0, h + 1.6 * C.size * t - 7 * t * t);
          T.ears = -0.4;
          if (C.air > 0) return false;
          land(0.7);
          return true;
        },
      };
    }
    if (q.g.done) q.g.done(C);
  }
  function rideStep(dt) {
    const q = C.riding,
      p = q.g.at && q.g.at();
    if (!p || C.held) {
      rideOff();
      return;
    }
    q.t += dt;
    const f = smooth(clamp(q.t / 0.45)),
      h = p.heading ?? rest(q.from.h);
    C.speed = 0;
    if (q.t < 0.45) {
      C.x = lerp(q.from.x, p.x, f);
      C.z = lerp(q.from.z, p.z, f);
      C.y = lerp(q.from.y, p.y, f) + 0.45 * C.size * 4 * f * (1 - f);
      T.ears = -0.4;
    } else {
      if (!q.on) {
        q.on = true;
        A.sq.v -= 2.6;
        say('land', { v: 0.4 });
      }
      // it leans against the ride, the way one does on a swing
      const v = (p.tilt || 0) - q.was || 0;
      A.ears.v += clamp(v * 6, -0.4, 0.4);
      T.hp += clamp(-v * 5 * dir, -0.25, 0.25);
      C.x = p.x;
      C.y = p.y;
      C.z = p.z;
      T.joy = 1;
      T.tail = 0.2;
      T.wing = 0.6;
    }
    q.was = p.tilt || 0;
    C.heading = wrap(C.heading + wrap(h - C.heading) * Math.min(1, dt * 9));
    q.tilt = (p.tilt || 0) * f;
    T.sit = 0.8 * f;
  }

  // ---------- wishes from outside
  const queue = [];
  const then = (...f) => queue.push(...f);
  const wakeUp = () => {
    sinceTouch = 0;
    if (C.mode === 'sleep') {
      say('wake');
      C.mode = 'awake';
      then(stretch);
    } else if (C.mode === 'sit') C.mode = 'awake';
  };
  function goTo(x, z, more = {}) {
    const p = keepIn(x, z);
    C.go = { x: p.x, z: p.z, t: 0, ...more };
  }
  function keepIn(x, z) {
    const b = (C.world || quietWorld).bounds;
    if (b) {
      const m = Math.min(C.radius * 0.9, (b.x1 - b.x0) / 2);
      z = clamp(z, b.z0, b.z1);
      const f = (b.flare || 0) * (b.z1 - z); // far away the glass shows more of the land
      x = clamp(x, b.x0 - f + m, b.x1 + f - m);
    }
    for (const a of (C.world || quietWorld).avoid || []) {
      const d = Math.hypot(x - a.x, z - a.z),
        r = a.r + C.radius * 0.8;
      if (d < r) {
        const h = d > 0.01 ? Math.atan2(z - a.z, x - a.x) : PI / 2;
        x = a.x + Math.cos(h) * r;
        z = a.z + Math.sin(h) * r;
      }
    }
    return { x, z };
  }
  const reachOf = () => {
    if (an) return (Math.abs(B.joints.n1.x) + clamp(B.neckLong * 0.75, 0.12, 0.8) + 0.12 * B.s) * C.size;
    const m = spot('mouth', V4);
    return clamp(Math.hypot(m.x - C.x, m.z - C.z), 0.15 * C.size, 1.3 * C.size);
  };
  /** wish: come, go, look, stroke, play, eat, sit, sleep, wake, jump, spin, roar, sparkle, giggle, dance, stretch, run, fly, trick (of its kind), ride, tag (run after another), stop. Answers at once, even in the middle of something. */
  function wish(what, g = null) {
    if (what === 'ride') {
      wakeUp();
      rideOn(g);
      return C;
    }
    if (C.riding) {
      // who swings goes on swinging: only `stop` ends it from here; whatever would lead it away is not heard
      if (what === 'stop') rideOff();
      else if (!['look', 'stroke', 'giggle', 'wake'].includes(what)) return C;
    }
    if (what !== 'sleep' && what !== 'look') wakeUp();
    if (what === 'look') {
      lookAt = g;
      lookFor = 2.2;
    } else if (what === 'come' || what === 'go') {
      lookAt = { ...g, y: 0.3 };
      lookFor = 1.2;
      T.ears = -0.5;
      A.sq.v += 1.6;
      goTo(g.x, g.z, {
        quick: what === 'come',
        done: () => {
          if (what === 'come') then(() => jump({ h: 0.22 }));
          if (g.done) g.done(C);
        },
      });
    } else if (what === 'run') goTo(g.x, g.z, { quick: true, run: true, done: g.done && (() => g.done(C)) });
    else if (what === 'stroke') {
      strokeT = 0.5;
      if (g) lookAt = g;
    } else if (what === 'tag') {
      tag(g);
    } else if (what === 'play') {
      C.ball = g;
    } else if (what === 'eat') {
      lookAt = g;
      lookFor = 3;
      const h = Math.atan2(g.z - C.z, g.x - C.x),
        r = reachOf();
      goTo(g.x - Math.cos(h) * r, g.z - Math.sin(h) * r, {
        quick: true,
        face: h,
        near: 0.03,
        eat: true,
        done: () => {
          C.go = null;
          then(
            () => bite(g),
            () => {
              say('yum', { food: g });
              if (g.done) g.done(C);
              return jump({ h: 0.3 });
            },
            () => giggle(),
          );
        },
      });
    } else if (what === 'sit') {
      C.mode = 'sit';
      C.go = null;
    } else if (what === 'sleep') {
      C.napping = 9;
      C.mode = 'sleep';
      C.go = null;
      C.act = null;
      queue.length = 0;
      say('sleep');
    } else if (what === 'stop') {
      C.go = null;
      C.ball = null;
      queue.length = 0;
    } else if (what === 'fly') {
      C.flight = winged() || floats ? 5 : 0;
      if (!C.flight) then(() => jump({ h: 0.7 }));
      else say('fly');
    } else if (what === 'sparkle') {
      say('sparkle');
      then(() => jump({ h: 0.5, spins: 1 }));
    } else {
      const f = { jump: () => jump({ h: g && g.h ? g.h : 0.55, to: g && g.to ? keepIn(g.to.x, g.to.z) : null }), spin, roar, giggle, dance: twirl, stretch, trick }[
        what
      ];
      if (f) {
        if (C.act && !C.air) C.act = null;
        if (queue.length < 3) then(f);
      }
    }
    return C;
  }

  // ---------- thinking
  function wander() {
    const w = C.world,
      b = w.bounds || quietWorld.bounds,
      H = C.home;
    if (H) {
      // a herd: everybody has a place of its own and strolls about it
      const far = Math.hypot(H.x - C.x, H.z - C.z) > H.r * 1.5,
        s = far ? 0 : (C.x > H.x ? -1 : 1) * rand(0.3, 1);
      goTo(H.x + s * H.r, H.z + (far ? 0 : rand(-0.3, 0.3) * H.r), { soft: true });
      return;
    }
    for (let i = 0; i < 12; i++) {
      // mostly sideways, so that the drawing is seen from its painted side
      const a = (Math.random() < 0.5 ? 0 : PI) + rand(-0.6, 0.6),
        l = rand(0.7, 2.2) * C.size * 2.4,
        x = C.x + Math.cos(a) * l,
        z = C.z + Math.sin(a) * l,
        p = keepIn(x, z);
      if (Math.hypot(p.x - C.x, p.z - C.z) < 0.4 * C.size || (w.others || []).some((q) => q !== C && Math.hypot(q.x - p.x, q.z - p.z) < q.radius + C.radius))
        continue;
      goTo(p.x, p.z, { soft: true });
      return;
    }
    goTo((b.x0 + b.x1) / 2 + rand(-0.4, 0.4), (b.z0 + b.z1) / 2 + rand(-0.3, 0.3), { soft: true });
  }
  /** still(true): the child has chosen it. It stays where it is, so that a finger hits it and its handle; it breathes, looks and answers as always. */
  C.still = (on) => {
    if (on && !C.stay) C.go = null;
    C.stay = on;
  };
  /** watch(f): as long as f() says so it stays, comes a bit nearer (bigger) and turns its face to the child, for a row of buttons that changes it. */
  let watched = null;
  C.watch = (f) => {
    watched = f;
    asideIn = 0;
  };
  let asideIn = 0;
  /** What the child has chosen is seen whole: who stands before it on the glass goes to the side or behind it, whatever it was doing. */
  function aside(dt) {
    if ((asideIn -= dt) > 0) return;
    asideIn = 0.25;
    const w = C.world || quietWorld,
      b = w.bounds || quietWorld.bounds,
      eye = w.viewer || { x: 0, z: b.z1 + 7 },
      half = (q) => {
        const e = q.extent(); // with wings, beak and tail
        return Math.max(0.42, 0.52 * e.w + Math.abs(e.x)) * q.size * (q === C ? C.grow : 1);
      },
      ray = (x, z) => (x - eye.x) / Math.max(0.5, eye.z - z), // where it is on the glass, from left to right
      over = (q, x, z) => (half(q) + 0.2) / Math.max(0.5, eye.z - z) + half(C) / Math.max(0.5, eye.z - C.z) - Math.abs(ray(x, z) - ray(C.x, C.z)),
      O = (w.others || []).filter((q) => q !== C && q.wish && q.plan);
    for (const q of O) {
      if (q.held || q.riding || q.z < C.z - 0.25 || over(q, q.x, q.z) <= 0) continue;
      if (q.go && q.go.aside && q.aside9 > clock) continue; // on its way; sent elsewhere meanwhile, it is asked again
      let best = null;
      for (const dz of [-0.6, -1, -1.5, -2.1, 0.1])
        for (let k = 0; k <= 12; k++) {
          const z = C.z + dz,
            f = (b.flare || 0) * (b.z1 - z),
            x = lerp(b.x0 - f, b.x1 + f, k / 12),
            o = over(q, x, z);
          if (z < b.z0 || z > b.z1 || (dz > 0 && o > 0)) continue;
          const crowd = O.reduce((n, p) => (p === q ? n : n + Math.max(0, 1 - Math.hypot(p.x - x, (p.z - z) * 1.4) / (p.radius + q.radius + 0.1))), 0),
            v = Math.hypot(x - q.x, z - q.z) + Math.max(0, o) * 6 + crowd * 1.5;
          if (!best || v < best.v) best = { v, x, z };
        }
      if (!best) best = { x: C.x + (q.x < C.x ? -1 : 1) * (half(q) + half(C)), z: Math.max(b.z0, C.z - 0.6) };
      q.wish('stop');
      q.wish('run', { x: best.x, z: best.z });
      if (q.go) q.go.aside = 1;
      q.aside9 = clock + 2.5;
    }
  }
  function idle(dt) {
    if ((idleIn -= dt) > 0 || C.hold || C.stay) return;
    const r = Math.random(),
      w = C.world,
      O = (w.others || []).filter((q) => q !== C && q.mode === 'awake' && !q.hold);
    idleIn = rand(1.4, 3.8);
    if (O.some((q) => q.star9)) {
      // somebody is being changed: nobody runs about before it
      lookAt = O.find((q) => q.star9);
      lookFor = 2;
      return;
    }
    if (r < 0.42 || (C.home && Math.hypot(C.home.x - C.x, C.home.z - C.z) > C.home.r * 1.8)) wander();
    else if (r < 0.56) {
      lookAt = w.viewer || { x: C.x * 0.4, y: 1.2, z: C.z + 4 };
      lookFor = rand(1.2, 2.4);
    } else if (r < 0.66 && O.length) {
      const q = O[Math.floor(Math.random() * O.length)];
      lookAt = q;
      lookFor = 2;
    } else if (r < 0.7) then(stretch);
    else if (r < 0.84) then(an ? trick : () => jump({ h: 0.16 }));
    else if (r < 0.87) then(giggle);
    else if (r < 0.93) {
      C.mode = 'sit';
      idleIn = rand(3, 6);
    }
    if (O.length && !C.calm && !C.home && Math.random() < 0.07) {
      const q = O[Math.floor(Math.random() * O.length)];
      if (!q.go && !q.act && !q.stay && !q.riding && !q.home) {
        tag(q);
        return;
      }
    }
    if (O.length && !C.calm && (visitIn -= 3) < 0) {
      visitIn = rand(18, 40);
      const q = O[Math.floor(Math.random() * O.length)],
        s = C.x < q.x ? -1 : 1;
      if (C.home) {
        // in a herd they greet each other from where they stand
        lookAt = q;
        lookFor = 2;
        then(() => jump({ h: 0.2 }));
        q.meet && q.meet(C);
        return;
      }
      goTo(q.x + s * (q.radius + C.radius + 0.12), q.z + 0.02, {
        soft: true,
        face: s < 0 ? 0.2 : PI - 0.2,
        done: () => {
          lookAt = q;
          lookFor = 2;
          q.wish('look', C);
          then(
            () =>
              wait(
                0.7,
                (f) => {
                  T.hp = -0.3 * bell(f);
                },
                'greet',
              ),
            () => jump({ h: 0.2 }),
          );
          q.meet && q.meet(C);
        },
      });
    }
  }
  /** Tag: the other one runs, this one after it; when it has got it, both are glad. */
  function tag(q) {
    if (!q || q === C || !q.wish) return;
    const s = q.x > C.x ? 1 : -1,
      B9 = (C.world || quietWorld).bounds,
      x = q.x + s * 1.6 > B9.x1 || q.x + s * 1.6 < B9.x0 ? q.x - s * 1.8 : q.x + s * 1.5,
      z = clamp(q.z + rand(-0.5, 0.5), B9.z0, B9.z1);
    lookAt = q;
    lookFor = 2;
    then(() => jump({ h: 0.2 }));
    q.wish('run', { x, z, done: () => q.wish('look', C) });
    goTo(x - s * (q.radius + C.radius + 0.1), z, {
      quick: true,
      run: true,
      done: () => {
        then(() => jump({ h: 0.3 }), giggle);
        if (q.meet) q.meet(C);
      },
    });
  }
  C.meet = (q) => {
    if (C.act || (C.go && !C.go.soft)) return;
    C.go = null;
    lookAt = q;
    lookFor = 2.4;
    then(
      () =>
        wait(
          0.9,
          (f) => {
            T.hp = -0.3 * bell(clamp(f * 1.6 - 0.5));
          },
          'greet',
        ),
      () => jump({ h: 0.22 }),
      giggle,
    );
  };
  function chase() {
    // the ball: run up to it, nudge it on
    const b = C.ball;
    if (!b || b.gone) {
      C.ball = null;
      return;
    }
    lookAt = b;
    lookFor = 0.4;
    const d = Math.hypot(b.x - C.x, b.z - C.z),
      h = Math.atan2(b.z - C.z, b.x - C.x),
      r = C.radius + (b.r || 0.12);
    if (d < r + 0.1 * C.size) {
      if (!C.act) {
        C.act = wait(
          0.4,
          (f) => {
            T.hp = -0.35 * bell(f);
            T.cp = -0.1 * bell(f);
          },
          'kick',
        );
        say('kick', { ball: b });
        if (b.kick) b.kick(Math.cos(h + rand(-0.35, 0.35)), Math.sin(h + rand(-0.35, 0.35)), C);
      }
    } else if (!C.go || C.go.ball) goTo(b.x - Math.cos(h) * r * 0.8, b.z - Math.sin(h) * r * 0.8, { quick: true, ball: true, soft: true });
  }

  // ---------- moving over the ground
  const top = () => (an ? an.pace : K.pace) * C.size * clamp(legLen * 3.6, 0.75, 1.7) * quick();
  function steer(dt) {
    const g = C.go;
    if (!g) {
      C.speed = near(C.speed, 0, 9, dt);
      return;
    }
    g.t += dt;
    const dx = g.x - C.x,
      dz = g.z - C.z,
      d = Math.hypot(dx, dz),
      close = g.near || 0.05;
    if (d < close || g.t > 14) {
      C.speed = near(C.speed, 0, 12, dt);
      const h = g.face ?? rest(C.heading),
        e = wrap(h - C.heading);
      turn(h, dt, 1);
      if (Math.abs(e) < 0.12 || g.t > 15) {
        C.go = null;
        idleIn = rand(0.8, 2.5);
        if (g.done) g.done();
      }
      return;
    }
    let ax = dx / d,
      az = dz / d;
    const w = C.world; // round trees and round each other
    for (const a of w.avoid || []) push9(a.x, a.z, a.r + C.radius, 1.1);
    if (!g.eat && !squeezes(C)) for (const q of w.others || []) if (q !== C && (!g.aside || q.star9)) push9(q.x, q.z, q.radius + C.radius, 0.8);
    function push9(x, z, r, k) {
      const px = C.x - x,
        pz = C.z - z,
        e = Math.hypot(px, pz) || 0.01;
      if (e > r * 1.6 || Math.hypot(g.x - x, g.z - z) < r * 0.9) return;
      const f = k * clamp(1.6 - e / r, 0, 1.4),
        s = Math.sign(ax * pz - az * px) || 1;
      ax += (px / e) * f * 0.7 - az * s * f;
      az += (pz / e) * f * 0.7 + ax * s * f;
    }
    const want = Math.atan2(az, ax),
      e = turn(want, dt, g.quick ? 1.5 : 1),
      v = top() * (g.quick ? 1.7 : 1) * (g.run ? 1.5 : 1);
    if (gait === 'hop' && !C.flight) {
      if (!C.act && Math.abs(e) < 0.7) {
        const l = Math.min(d, C.size * (g.quick ? 1.15 : 0.75));
        C.act = jump({ h: g.quick ? 0.32 : 0.22, to: keepIn(C.x + ax * l, C.z + az * l), crouch: 0.1 });
      }
      return;
    }
    C.speed = Math.min(C.speed + 2.6 * C.size * 2 * dt, v * clamp(Math.cos(e), 0.06, 1), Math.sqrt(2 * 2.2 * C.size * d) + 0.02);
    const s = Math.min(d, C.speed * dt),
      h = d < 0.25 * C.size ? Math.atan2(dz, dx) : C.heading;
    C.x += Math.cos(h) * s;
    C.z += Math.sin(h) * s;
  }
  function turn(want, dt, k) {
    let e = wrap(want - C.heading);
    if (Math.abs(e) > 2.5 && Math.sin(C.heading + e / 2) < 0) e -= Math.sign(e) * TAU;
    /* turn past the viewer, so the face is seen */ const w = clamp(e * 5, -4.2, 4.2) * k;
    turnV = near(turnV, w, 12, dt);
    C.heading = wrap(C.heading + turnV * dt);
    return wrap(want - C.heading);
  }
  // on the way to its place in a herd for a while and still not there: somebody stands in the way, so it slips past
  const squeezes = (c) => !!(c.home && c.go && c.go.t > 3.5);
  function apart(dt) {
    for (const q of C.world.others || []) {
      if (q === C || C.held || q.held || squeezes(C) || squeezes(q)) continue;
      if (((C.go && C.go.aside) || (q.go && q.go.aside)) && !C.star9 && !q.star9) continue; // it makes room for the chosen one
      const dx = C.x - q.x,
        dz = C.z - q.z,
        d = Math.hypot(dx, dz) || 0.01,
        r = (C.radius + q.radius) * 0.92;
      if (d < r) {
        const k = Math.min(r - d, 0.5 * dt);
        C.x += (dx / d) * k;
        C.z += (dz / d) * k;
      }
    }
    if (!C.held && !C.hold && !C.stay) {
      const p = keepIn(C.x, C.z);
      C.x = near(C.x, p.x, 4, dt);
      C.z = near(C.z, p.z, 4, dt);
    }
  }

  // ---------- one pose per frame
  const MB = M[0],
    MC = M[1],
    MH = M[2],
    qPitch = new THREE.Quaternion(),
    qYaw = new THREE.Quaternion(),
    qRoll = new THREE.Quaternion();
  const joint = (out, parent, p, pitch, yaw, roll, sx = 1, sy = 1, dy = 0) => {
    // turn about a point of the rest pose
    Q1.setFromAxisAngle(UP, yaw).multiply(qPitch.setFromAxisAngle(axPitch, pitch)).multiply(qRoll.setFromAxisAngle(axRoll, roll));
    V1.set(p.x ?? p[0], (p.y ?? p[1]) + dy, p.z ?? p[2] ?? 0);
    V2.set(sx, sy, sx);
    T1.compose(V1, Q1, V2);
    T2.makeTranslation(-(p.x ?? p[0]), -(p.y ?? p[1]), -(p.z ?? p[2] ?? 0));
    return out.multiplyMatrices(parent, T1).multiply(T2);
  };
  const I4 = M4(),
    toLocal = (x, y, z, out) => {
      const psi = root.rotation.y,
        c = Math.cos(psi),
        n = Math.sin(psi),
        dx = (x - C.x) / root.scale.x,
        dz = (z - C.z) / root.scale.x;
      return out.set(dx * c - dz * n, (y - root.position.y) / root.scale.y, dx * n + dz * c);
    };
  const toWorld = (lx, lz, out) => {
    const psi = root.rotation.y,
      c = Math.cos(psi),
      n = Math.sin(psi),
      k = root.scale.x;
    out.x = C.x + (lx * c + lz * n) * k;
    out.z = C.z + (-lx * n + lz * c) * k;
    return out;
  };
  const W0 = { x: 0, z: 0 };

  function stepFeet(dt) {
    const k = root.scale.x,
      v = C.speed,
      flying = C.air > 0 || C.held || C.riding || C.alt > 0.02,
      reach = Math.max(0.05, legLen * 0.62) * k,
      lag = v > 0.02 ? reach : 0.035 * k;
    let busy = [0, 0],
      worst = [0, 0];
    const vx = Math.cos(C.heading) * v,
      vz = Math.sin(C.heading) * v;
    for (const f of feet) {
      toWorld(f.l.rest[0], f.l.rest[1], W0);
      f.rx = W0.x;
      f.rz = W0.z;
      if (first || f.plant || flying) {
        f.x = f.rx;
        f.z = f.rz;
        f.yaw = C.show;
        f.plant = false;
        f.t = 1;
        f.up = flying ? 1 : 0;
        f.y = ground(f.x, f.z);
      }
      f.err = Math.hypot(f.rx - f.x, f.rz - f.z) + Math.abs(wrap(f.yaw - C.show)) * 0.16 * k;
      if (f.t < 1) busy[f.l.group] = 1;
      else worst[f.l.group] = Math.max(worst[f.l.group], f.err);
    }
    if (flying) return { sway: 0, bob: 0, rock: 0 };
    const fast = an && an.run && v > top() * 1.15; // fore legs together, hind legs together: a gallop
    if (an && an.run && !!C.fast !== fast) {
      C.fast = fast;
      for (const f of feet) f.l.group = fast ? (f.l.front ? 1 : 0) : ((f.l.front ? 1 : 0) + (f.l.side > 0 ? 1 : 0)) % 2;
    }
    const swing = clamp(v > 0.02 ? (0.92 * reach) / v : 0.22, 0.1, weight > 1.4 ? 0.36 : 0.26),
      g = worst[0] >= worst[1] ? 0 : 1;
    for (const q of [g, 1 - g])
      if (worst[q] > lag && !busy[q] && (!busy[1 - q] || worst[q] > lag * 1.9)) {
        for (const f of feet)
          if (f.l.group === q) {
            f.t = 0;
            f.fx = f.x;
            f.fz = f.z;
            f.fy = f.y;
            f.fyaw = f.yaw;
          }
        busy[q] = 1;
      }
    let sway = 0,
      bob = 0,
      fore = 0,
      hind = 0;
    for (const f of feet) {
      if (f.t >= 1) {
        f.up = 0;
        continue;
      }
      const had = f.t;
      f.t = Math.min(1, f.t + dt / swing);
      const s = smooth(f.t),
        ahead = Math.min(reach / Math.max(v, 0.01), 0.5) * 0.9 + (1 - f.t) * swing,
        tx = f.rx + vx * (v > 0.02 ? ahead : 0),
        tz = f.rz + vz * (v > 0.02 ? ahead : 0);
      f.x = lerp(f.fx, tx, s);
      f.z = lerp(f.fz, tz, s);
      f.y = lerp(f.fy, ground(tx, tz), s);
      f.yaw = f.fyaw + wrap(C.show - f.fyaw) * s;
      f.up = Math.sin(PI * f.t);
      sway += f.up * (side ? f.l.side : Math.sign(f.l.rest[0]));
      bob = Math.max(bob, f.up);
      if (f.l.front) fore = Math.max(fore, f.up);
      else hind = Math.max(hind, f.up);
      if (f.t >= 1 && had < 1) {
        say('step', { x: f.x, z: f.z, heading: f.yaw, w: f.l.w * k, side: f.l.side, v });
        if (weight > 1.2 && v > 0.05) A.sq.v -= 0.5;
      }
    }
    return { sway: C.fast ? 0 : sway / Math.max(1, feet.length / 2), bob, rock: C.fast ? fore - hind : 0 };
  }

  C.update = (dt, world = quietWorld) => {
    dt = Number.isFinite(dt) ? clamp(dt, 0, 0.1) : 0;
    dt9 = dt;
    if (watched) {
      C.star9 = C.stay = !!watched();
      if (C.stay) {
        C.go = null;
        aside(dt);
        // bigger, in the free middle and all of it on the glass: beside it are buttons
        const b9 = (world || quietWorld).bounds || quietWorld.bounds,
          f9 = (b9.flare || 0) * (b9.z1 - C.z),
          mid9 = (b9.x0 + b9.x1) / 2,
          wide = b9.x1 - b9.x0 + 2 * f9 + C.radius,
          long9 = plan.box.w * C.size;
        C.grow = clamp((0.85 * wide) / long9, 1, 1.4);
        const free = Math.max(0, 0.3 * wide - 0.5 * long9 * C.grow);
        if (!C.held) {
          C.x = near(C.x, clamp(C.x, mid9 - free, mid9 + free), 3, dt);
          C.z = near(C.z, Math.max(C.z, Math.min(b9.z1, b9.z0 + 0.9)), 3, dt); // behind it there is room for the others
        }
        if (side && !C.act && !C.held) turn(Math.cos(C.heading) >= 0 ? 0.62 : PI - 0.62, dt, 0.7);
      } else {
        watched = null;
        C.grow = 1;
      }
    }
    C.world = world;
    clock += dt;
    sinceTouch += dt;
    for (const n of NAMES) T[n] = 0;
    C.sway = near(C.sway || 0, 0, 6, dt);
    if (first) {
      for (const f of feet) f.plant = true;
    }
    const slow = C.calm ? 0.5 : 1,
      night = world.night || 0;
    // ---- what it wants
    if (strokeT > 0) {
      strokeT -= dt;
      strokeK = near(strokeK, 1, 8, dt);
      if (C.mode === 'sleep') C.mode = 'awake';
      if (!C.wasStroked) {
        C.wasStroked = true;
        say('happy');
      }
      C.speed = near(C.speed, 0, 10, dt);
    } else {
      strokeK = near(strokeK, 0, 4, dt);
      if (strokeK < 0.1) C.wasStroked = false;
    }
    if (C.riding) rideStep(dt);
    if (C.riding) {
      if (C.act) {
        if (C.act.step(dt)) C.act = null;
      } else if (queue.length) {
        const f = queue.shift()();
        if (f.name !== 'jump') C.act = f;
      }
    } else if (C.held) {
      C.go = null;
      C.act = null;
      queue.length = 0;
      C.speed = 0;
      C.x = near(C.x, C.held.x, 26, dt);
      C.z = near(C.z, C.held.z, 26, dt);
      C.air = near(C.air, C.held.y ?? 0.3, 12, dt);
      T.ears = -0.4;
      T.shake = C.calm ? 0 : 0.05 * Math.sin(clock * 9);
      T.joy = 1;
      dropped = true;
    } else {
      if (dropped) {
        dropped = false;
        let v = 0;
        C.act = {
          name: 'drop',
          step(d) {
            v += 7 * d;
            C.air -= v * d;
            T.sq = 0.08;
            if (C.air > 0) return false;
            C.air = 0;
            land(0.9);
            then(giggle);
            return true;
          },
        };
      }
      if (C.act) {
        if (C.act.step(dt)) C.act = null;
      }
      if (!C.act && queue.length && strokeT <= 0 && !(C.go && !C.go.soft && queue.length < 2 && gait !== 'hop' && false)) {
        C.act = queue.shift()();
        C.act.step(0);
      }
      if (strokeT <= 0 && (!C.act || !STANDING.has(C.act.name))) steer(dt);
      else if (!C.act || C.act.name !== 'jump') C.speed = near(C.speed, 0, 10, dt);
      if (C.ball && C.mode === 'awake') chase();
      if (
        night > 0.62 &&
        C.mode !== 'sleep' &&
        !C.go &&
        !C.act &&
        sinceTouch > 7 &&
        !C.hold &&
        !C.stay &&
        !C.ball &&
        (C.tired = (C.tired || 0) + dt) > 1 + (id % 5) * 0.7
      ) {
        C.tired = 0;
        // in a herd everybody goes to its own place first, so nobody sleeps on top of another
        if (C.home && !C.walked && Math.hypot(C.home.x - C.x, C.home.z - C.z) > C.home.r + 0.1) {
          C.walked = 1;
          goTo(C.home.x, C.home.z, { soft: true });
        } else {
          C.walked = 0;
          C.mode = 'sleep';
          say('sleep');
        }
      }
      if (night < 0.45 && C.mode === 'sleep' && sinceTouch > 1.5 && (C.rested = (C.rested || 0) + dt) > 0.4 + (id % 5) * 0.5 && !C.napping) {
        C.rested = 0;
        wakeUp();
      }
      if (C.mode === 'sit' && !C.hold && (idleIn -= dt) < 0) C.mode = 'awake';
      if (C.mode === 'awake' && !C.go && !C.act && !queue.length && !C.ball && strokeT <= 0) {
        idle(dt);
        if (!C.go) {
          const h = rest(C.heading);
          if (Math.abs(wrap(h - C.heading)) > 0.1 && !(C.look && lookFor > 0)) turn(h, dt, 0.6);
          else turnV = near(turnV, 0, 9, dt);
        }
      }
      apart(dt);
    }
    // ---- where it looks
    if (C.napping) C.napping = Math.max(0, C.napping - dt);
    const fin = world.finger,
      asleep = C.mode === 'sleep';
    lookFor -= dt;
    const g = fin && !asleep ? fin : lookFor > 0 ? lookAt : null;
    let gy = 0,
      gp = 0;
    if (g && !asleep) {
      const h = Math.atan2(g.z - C.z, g.x - C.x),
        e = wrap(h - (C.show ?? C.heading)),
        d = Math.hypot(g.x - C.x, g.z - C.z);
      const wide = side ? 1.15 : 0.8;
      gy = clamp(e, -wide, wide) * step(PI, 2.2, Math.abs(e));
      gp = clamp(Math.atan2((g.y ?? 0.2) - C.air - B.top * C.size * 0.7, d), -0.5, 0.5);
    } else if (C.speed < 0.05 && !asleep) {
      gy = 0.16 * Math.sin(clock * 0.43 + id);
      gp = 0.06 * Math.sin(clock * 0.31 + id * 2);
    }
    T.cy -= gy * 0.28;
    T.hy -= gy * 0.42;
    T.hp += gp * 0.6;
    // ---- modes
    if (asleep) {
      const b = Math.sin(clock * 1.35);
      T.down = 1;
      T.shut = 1;
      T.joy = 0;
      T.hp = -0.3 + 0.02 * b;
      T.sq = 0.03 * b;
      T.hr = side ? 0 : 0.16;
      T.roll = side || snake ? 0 : 0.1;
      T.ears = 0.15;
    } else if (C.mode === 'sit') {
      T.sit = 1;
    }
    if (strokeK > 0.02) {
      T.shut = Math.max(T.shut, strokeK);
      T.joy = 1;
      T.hr += 0.16 * strokeK * Math.sin(clock * 3);
      T.sq -= 0.06 * strokeK;
      T.hp += 0.12 * strokeK;
      T.ears += 0.25 * strokeK;
    }
    if ((blinkIn -= dt) < 0) {
      blinkIn = rand(1.8, 4.6);
      blink = 0.17;
    }
    blink = Math.max(0, blink - dt);
    // ---- the way it goes
    const flightTo = C.held || C.riding
      ? 0
      : C.near9
        ? (floats || C.flight > 0 ? 0.1 * C.size : 0) // close to the glass it flies low: all of it stays to be seen
      : floats
        ? ((asleep ? (an ? 0 : 0.1) : gait === 'swim' ? 0.34 : 0.62) * C.size) / 0.5 + 0.05 * Math.sin(clock * 1.7 + id)
        : (C.flight = Math.max(0, (C.flight || 0) - dt)) > 0
          ? (0.85 * C.size) / 0.5
          : 0;
    C.alt = near(C.alt || 0, flightTo, flightTo > (C.alt || 0) ? 2 : 3, dt);
    if (!floats && C.alt < 0.015) C.alt = 0;
    const s = C.size * clamp(spring(grown, C.grow, 0.5, 0.55, dt), 0.001, 2),
      gy0 = ground(C.x, C.z);
    if (!C.riding) C.y = first ? gy0 : near(C.y, gy0, 14, dt);
    root.position.set(C.x, C.y + C.air + C.alt, C.z);
    C.show = side || snake ? C.heading : PI / 2 + wrap(C.heading - PI / 2) * (C.act && C.act.name === 'jump' && C.act.spins ? 1 : 0.42);
    root.rotation.set(0, yaw0 - C.show, 0);
    if (C.riding) root.quaternion.premultiply(Q1.setFromAxisAngle(Zed, C.riding.tilt));
    root.scale.setScalar(s);
    if (snake) {
      slither(dt);
      finish(dt, s, gy, gp);
      first = false;
      return;
    }
    const w = stepFeet(dt),
      run = clamp(C.speed / (top() * 1.6)),
      fast = clamp((run - 0.55) * 2.2);
    let slope = 0;
    if (world.ground && !C.air) {
      const e = 0.25 * C.size,
        c = Math.cos(C.heading) * e,
        n = Math.sin(C.heading) * e;
      slope = Math.atan2(ground(C.x + c, C.z + n) - ground(C.x - c, C.z - n), 2 * e);
    }
    const small = C.speed > 0.03 ? 1 : 0,
      waddle = gait === 'waddle' ? (an ? 0.2 : 0.15) : gait === 'biped' ? 0.1 : 0.045;
    T.roll += -w.sway * waddle * small * slow * (side ? dir : -1) * (weight > 1.2 ? 1.5 : 1);
    T.lift += (w.bob * 0.035 - 0.012) * small * (1 + fast);
    if (an) {
      T.pitch += 0.15 * w.rock * slow;
      T.lift += Math.abs(w.rock) * 0.05 * slow;
      T.tail += 0.35 * fast * small + (weight > 1.4 ? 0 : 0.05 * small);
      T.hp += weight > 1.4 ? 0.05 * w.bob * small : 0;
      T.ears += 0.25 * fast;
    }
    if (C.riding) slope = 0;
    T.pitch += slope * (side ? 0.8 : 0.5) + (gait === 'walk' && small ? 0.05 * fast * Math.sin(clock * 11) : 0) - C.speed * 0.03;
    T.hp += small * 0.05 * Math.sin(clock * 9) * slow;
    if ((C.air > 0 || (C.alt > 0.1 && !floats)) && !C.riding) {
      T.ears -= 0.2;
      T.wing = 1;
    }
    if (gait === 'flutter') T.wing = 1;
    for (const n of NAMES) spring(A[n], T[n], ...RATE[n], dt);
    A.sq.x = clamp(A.sq.x, -0.4, 0.34);
    A.hp.x = clamp(A.hp.x, -1, 0.7);
    A.down.x = clamp(A.down.x);
    A.sit.x = clamp(A.sit.x);
    const breath = 0.012 * Math.sin(clock * 2.3 + id),
      sy = 1 + A.sq.x + breath,
      sx = 1 / Math.sqrt(sy),
      low = A.down.x,
      sit = A.sit.x * (1 - low);
    // lying down: the belly comes to the floor; sitting: the back comes down, or the whole of a two-legged one
    const belly = Math.max(0, B.hipH - (B.stub ? B.hipH - B.clear : 0) - 0.03),
      drop = -(low * belly * 0.92 + sit * belly * (side && feet.length > 2 ? 0.34 : 0.75)),
      pit = A.pitch.x + (side && feet.length > 2 ? sit * 0.34 : 0);
    joint(MB, I4, pivot.body, pit, A.yaw.x + A.shake.x, A.roll.x, sx, sy, drop + A.lift.x + pivot.body.y * (sy - 1) * 0.9 + (C.sway ? 0 : 0));
    if (C.sway) {
      MB.elements[12] += C.sway * axPitch.z * dir;
    }
    const wig = floats && gait === 'swim' ? Math.sin(clock * (5 + 6 * run)) * (0.12 + 0.16 * run) * slow : 0;
    joint(MC, MB, pivot.chest, A.cp.x, A.cy.x - turnV * 0.04 + wig * 0.5, 0);
    if (an) {
      // up a little, down to the ground: a long neck bends in three places
      const b = an.bend,
        p = A.hp.x > 0 ? A.hp.x / (b[0] + b[1] + b[2]) : A.hp.x,
        y = A.hy.x - turnV * 0.05;
      joint(M[3], MC, pivot.n1, p * b[0], y * 0.3, A.hr.x * 0.25);
      joint(M[4], M[3], pivot.n2, p * b[1], y * 0.3, A.hr.x * 0.25);
      joint(MH, M[4], pivot.head, p * b[2], y * 0.45, A.hr.x * 0.7);
      const w = spring(sway9, -turnV * 0.1 - C.speed * 0.25 + 0.05 * Math.sin(clock * 2.3), 0.5, 0.28, dt);
      joint(M[JW], MH, pivot.head, w * 0.9, 0, 0.05 * Math.sin(clock * 3.1));
      joint(M[JW + 1], M[3], pivot.n2, w, 0, 0.05 * Math.sin(clock * 2.7));
      wingPose(dt);
    } else joint(MH, MC, pivot.head, A.hp.x, A.hy.x - turnV * 0.05, A.hr.x);
    // ---- tail, neck, ears, arms swing behind the body
    for (const l of limb) {
      const parent = M[l.parent],
        i = l.bone;
      if (l.hide) {
        joint(M[i], parent, l.base3, 0, 0, 0, 0.02, 0.02);
        M[i + 1].copy(M[i]);
        continue;
      }
      let y = 0,
        p = 0,
        y2 = 0,
        p2 = 0;
      if (l.kind === 'neck') {
        p = A.hp.x * 0.62;
        y = A.hy.x * 0.7;
        p2 = A.hp.x * 0.5;
        y2 = A.hy.x * 0.5;
        joint(M[i], parent, l.base3, p, y, A.hr.x * 0.5);
        joint(M[i + 1], M[i], l.mid3, p2, y2, A.hr.x * 0.5);
        continue;
      }
      const happy = Math.max(strokeK, A.joy.x * 0.8, C.go && C.go.quick ? 0.5 : 0),
        t = clock * lerp(2.1, 11, happy) * slow + l.seed;
      if (l.kind === 'tail') {
        y = (asleep ? 0.02 : 0.2 + 0.22 * happy) * Math.sin(t) * slow - turnV * 0.12;
        p = -0.25 * A.sq.x + 0.05 * Math.sin(clock * 1.3) - low * 0.15 + A.tail.x;
      } else if (l.kind === 'ear') {
        p = side ? A.ears.x * -0.5 * dir : 0;
        y = 0;
      }
      const ear = l.kind === 'ear' || l.kind === 'arm',
        a = spring(l.a1, y, 0.4, 0.35, dt),
        b = spring(l.b1, p + (ear ? A.ears.x * 0.45 : 0) - A.sq.v * 0.02, 0.34, 0.28, dt),
        c = spring(l.a2, a * 1.25, 0.5, 0.3, dt),
        e = spring(l.b2, l.b1.x * 1.2, 0.46, 0.26, dt);
      const roll =
          !side && ear
            ? -b * l.sign * 0.7 +
              (l.kind === 'arm'
                ? 0.14 * Math.sin(clock * (small ? 9 : 1.9) + (l.sign > 0 ? 0 : PI)) * (small ? 1 : 0.5) + (A.wing.x + A.joy.x * 0.4) * 0.5 * l.sign
                : 0.03 * Math.sin(clock * 2 + l.seed))
            : 0,
        pp = ear ? (side ? b * -0.6 : b * 0.35) : b;
      joint(M[i], parent, l.base3, clamp(pp, -0.7, 0.7), clamp(a, -0.8, 0.8), clamp(roll, -0.7, 0.7));
      joint(M[i + 1], M[i], l.mid3, clamp(ear ? pp * 0.8 : e, -0.7, 0.7), clamp(c, -0.8, 0.8), clamp(roll * 0.7, -0.6, 0.6));
    }
    if (B.special) {
      const q = B.special,
        m0 = [B.mx, B.hipH, 0];
      if (gait === 'flutter') {
        const f = asleep ? 0.9 + 0.05 * Math.sin(clock * 1.3) : 0.25 + 0.62 * Math.sin(clock * (C.calm ? 3 : 8 + 5 * run));
        joint(M[q], MB, m0, 0, f, 0);
        joint(M[q + 1], MB, m0, 0, -f, 0);
      } else {
        const v = clock * (5 + 6 * run) - 1.1,
          a = (0.16 + 0.22 * run) * slow;
        joint(M[q], MB, [B.mx, B.hipH, 0], 0, Math.sin(v) * a - turnV * 0.06, 0);
        joint(M[q + 1], M[q], [B.mx - dir * bx.w * 0.3, B.hipH, 0], 0, Math.sin(v - 1) * a * 1.9 - turnV * 0.08, 0);
      }
    }
    legsPose(low, sit);
    finish(dt, s, gy, gp);
    first = false;
  };
  const sway9 = { x: 0, v: 0 };
  let beat = 0;
  /** Wings of an animal: folded up at the back, half open when it is glad, beating in the air. */
  function wingPose(dt) {
    if (!B.wings.length) return;
    const up = C.air > 0 || C.alt > 0.05 || C.mode === 'flying' ? 1 : 0,
      small = gait === 'waddle',
      asleep = C.mode === 'sleep';
    beat += dt * (up ? (C.calm ? 4 : small ? 26 : gait === 'fly' ? 6.5 + 4 * clamp(C.speed) : 9) : 1.8);
    const w = clamp(A.wing.x),
      b = Math.sin(beat);
    for (const q of B.wings) {
      let a, c;
      if (small) {
        a = 0.05 + w * (0.9 + 0.5 * Math.sin(clock * 24));
        c = 0;
      } else if (up && !asleep) {
        a = 0.28 + 0.62 * b;
        c = 0.34 * Math.sin(beat - 0.9);
      } else {
        a = (asleep ? 1.2 : 1.02 - w * 0.45) + 0.035 * b + w * 0.3 * Math.sin(clock * 10);
        c = 0.22;
      }
      // the wing lies flat in its rest pose; a lifts it, side for side
      if (small) joint(M[q.b], MB, q.base, -0.5 * w, a * q.z * WINGWAY, 0);
      else joint(M[q.b], MB, q.base, 0, 0, -a * q.z * WINGWAY);
      joint(M[q.b + 1], M[q.b], q.mid, 0, 0, -c * q.z * WINGWAY);
    }
  }
  const WINGWAY = dir;
  /** Two bones and a knee: where the knee is follows from hip and foot. */
  function legBones(l, hip, ankle) {
    const a = V1.set(l.knee[0] - l.hip[0], l.knee[1] - l.hip[1], l.knee[2] - l.hip[2]).length(),
      b = V2.set(l.ankle[0] - l.knee[0], l.ankle[1] - l.knee[1], l.ankle[2] - l.knee[2]).length(),
      u = V3.subVectors(ankle, hip);
    let d = u.length();
    const st = Math.max(1, d / ((a + b) * 0.998)),
      A9 = a * st,
      B9 = b * st;
    d = Math.max(d, Math.abs(A9 - B9) + 0.01);
    u.divideScalar(u.length() || 1);
    const x = (A9 * A9 - B9 * B9 + d * d) / (2 * d),
      h = Math.sqrt(Math.max(0, A9 * A9 - x * x));
    // the way the knee points: forward or back, square to the leg
    const n = K1.set(F[0] * l.bend, 0, F[1] * l.bend);
    n.addScaledVector(u, -n.dot(u)).normalize();
    const knee = K2.copy(hip).addScaledVector(u, x).addScaledVector(n, h);
    const bone = (out, r0, r1, p0, p1, k) => {
      K3.subVectors(r1, r0).normalize();
      K4.subVectors(p1, p0).normalize();
      Q1.setFromUnitVectors(K3, K4);
      T1.compose(p0, Q1, K5.set(1, k, 1));
      T2.makeTranslation(-r0.x, -r0.y, -r0.z);
      out.multiplyMatrices(T1, T2);
    };
    bone(M[l.h], R1.fromArray(l.hip), R2.fromArray(l.knee), hip, knee, st);
    bone(M[l.k], R1.fromArray(l.knee), R2.fromArray(l.ankle), knee, ankle, st);
  }
  function legsAnimal(low, sit) {
    const air = C.air > 0 || C.held || C.alt > 0.02 || C.riding;
    feet.forEach((f, i) => {
      const l = f.l,
        host = M[l.front || an.legs.two ? (l.front ? 1 : 0) : 0],
        hip = K6.fromArray(l.hip).applyMatrix4(host),
        rear = l.front ? clamp(A.rear.x) : 0;
      let lean = 0;
      V4.set(l.rest[0], 0, l.rest[1]);
      if (air || rear > 0.02) {
        // in the air the legs hang from the body: stretched when it leaps, folded when it sits or is carried
        const sw = Math.sin(clock * (C.riding ? 4 : 9) + i * 2.1) * (C.calm ? 0.3 : 1),
          fold = C.riding ? 0.5 : C.held ? 0.12 : gait === 'fly' ? 0.3 : 0.22,
          K9 = B.hipH,
          reach = air && !C.held && !C.riding && gait !== 'fly' ? (l.front ? 0.34 : -0.42) : 0;
        K7.set(l.rest[0] + F[0] * K9 * (reach + (C.riding ? 0.5 : 0) + (gait === 'fly' ? -0.55 : 0) + 0.07 * sw), K9 * fold, l.rest[1]);
        if (rear > 0.02 && !air) K7.set(l.rest[0] + dir * K9 * (0.24 + 0.1 * sw), K9 * 0.36, l.rest[1]);
        K7.applyMatrix4(host);
        lean = air ? -0.5 * (l.front ? -0.4 : 1) : -0.7 * rear;
      }
      if (!air) {
        toLocal(f.x, f.y, f.z, V4);
        V4.y += f.up * Math.max(0.05, legLen * 0.3) * (C.speed > top() * 1.1 ? 1.4 : 1);
        const out = low * 0.2 + (sit && !l.front ? sit * 0.2 : 0);
        V4.x += l.front ? dir * out * 1.1 : dir * out * (sit ? 1 : -0.4);
        V4.z += Math.sign(l.rest[1]) * out * 0.35;
        if (rear > 0.02) V4.lerp(K7, rear);
        lean -= 0.55 * f.up * (l.front ? 1 : 0.7);
        const k = first || C.speed > 0.02 || f.t < 1 || rear > 0.02 ? 1 : 0.55;
        f.px = lerp(f.px ?? V4.x, V4.x, k);
        f.py = lerp(f.py ?? V4.y, V4.y, k);
        f.pz = lerp(f.pz ?? V4.z, V4.z, k);
        V4.set(f.px, f.py, f.pz);
      } else {
        f.px = near(f.px ?? K7.x, K7.x, 16, dt9);
        f.py = near(f.py ?? K7.y, K7.y, 16, dt9);
        f.pz = near(f.pz ?? K7.z, K7.z, 16, dt9);
        V4.set(f.px, f.py, f.pz);
      }
      Q2.setFromAxisAngle(UP, air ? 0 : -wrap(f.yaw - C.show)).multiply(Q1.setFromAxisAngle(axPitch, lean));
      T1.compose(V4, Q2, ONE);
      T2.makeTranslation(-l.rest[0], 0, -l.rest[1]);
      M[l.f].multiplyMatrices(T1, T2);
      K7.fromArray(l.ankle).applyMatrix4(M[l.f]);
      // a leg is no rubber band: a foot that is too far away comes along
      const far = K7.distanceTo(hip),
        most = l.full * 1.07;
      if (far > most) {
        K7.sub(hip).multiplyScalar(1 - most / far);
        V4.sub(K7);
        T1.setPosition(V4);
        M[l.f].multiplyMatrices(T1, T2);
        K7.fromArray(l.ankle).applyMatrix4(M[l.f]);
      }
      legBones(l, hip, K7);
    });
  }
  function legsPose(low, sit) {
    if (an) {
      legsAnimal(low, sit);
      return;
    }
    feet.forEach((f, i) => {
      const l = f.l,
        H9 = M[hipBone[i]],
        air = C.air > 0 || C.held || C.alt > 0.02;
      V3.set(l.hip[0], l.hip[1], l.hip[2]).applyMatrix4(H9);
      if (air) {
        const sw = (C.held ? 0.22 : 0.1) * Math.sin(clock * 8 + i * 2.1) * (C.calm ? 0.4 : 1),
          tuck = C.held ? 1.06 : 0.82;
        V4.set(l.rest[0], l.stub ? 0 : l.tip, l.rest[1]).applyMatrix4(H9);
        V4.sub(V3)
          .multiplyScalar(l.stub ? 1 : tuck)
          .add(V3);
        V4.x += F[0] * sw * legLen;
        V4.z += F[1] * sw * legLen;
        f.px = V4.x;
        f.py = V4.y;
        f.pz = V4.z;
      } else {
        toLocal(f.x, f.y, f.z, V4);
        V4.y += f.up * Math.max(0.05, legLen * 0.3);
        const out = low * (l.stub ? 0.1 : 0.16) + (sit && !(side && l.front) ? sit * 0.16 : 0);
        if (side) {
          V4.x += l.front ? dir * out * 1.1 : sit ? dir * out : -dir * out * 0.5;
          V4.z += Math.sign(l.rest[1]) * out * 0.5;
        } else {
          V4.z += out * 1.6;
          V4.x += Math.sign(l.rest[0]) * out * 0.3;
        }
        const k = first ? 1 : 0.55;
        f.px = lerp(f.px ?? V4.x, V4.x, C.speed > 0.02 || f.t < 1 ? 1 : k);
        f.py = lerp(f.py ?? V4.y, V4.y, k);
        f.pz = lerp(f.pz ?? V4.z, V4.z, C.speed > 0.02 || f.t < 1 ? 1 : k);
        V4.set(f.px, f.py, f.pz);
      }
      const R = M[l.f];
      Q2.setFromAxisAngle(UP, air ? 0 : -wrap(f.yaw - C.show)).multiply(Q1.setFromAxisAngle(axPitch, air ? -0.35 : -0.3 * f.up));
      T1.compose(V4, Q2, ONE);
      T2.makeTranslation(-l.rest[0], -(l.stub ? 0 : l.tip), -l.rest[1]);
      R.multiplyMatrices(T1, T2);
      if (l.stub) {
        M[l.h].copy(R);
        return;
      }
      V1.set(l.rest[0] - l.hip[0], l.tip - l.hip[1], l.rest[1] - l.hip[2]);
      V2.subVectors(V4, V3);
      const a = V1.length(),
        b = Math.max(0.02, V2.length()),
        st = clamp(b / a, 0.2, 1.8),
        wx = clamp(1 / Math.sqrt(st), 0.85, 1.3);
      Q1.setFromUnitVectors(V1.divideScalar(a), V2.divideScalar(b));
      T1.compose(V3, Q1, V2.set(wx, st, wx));
      T2.makeTranslation(-l.hip[0], -l.hip[1], -l.hip[2]);
      M[l.h].multiplyMatrices(T1, T2);
    });
  }
  function finish(dt, s, gy, gp) {
    if (o.anchor) {
      o.anchor.updateMatrix();
      object.matrix.copy(o.anchor.matrix).invert();
      object.matrixWorldNeedsUpdate = true;
    }
    // ---- eyes: lids, looks, joy
    const shut = clamp(Math.max(A.shut.x, blink > 0 ? 1 - Math.abs(blink / 0.085 - 1) : 0)),
      joy = A.joy.x > 0.5 && C.mode !== 'sleep';
    for (const e of face.eyes) {
      const k = J + face.eyes.indexOf(e) * 2,
        half = Math.max(smooth(shut), face.lidded);
      E9.set(lerp(-0.95, 1.52, half), 0, joy && shut > 0.3 ? PI : 0);
      T1.makeRotationFromEuler(E9);
      M[k + 1].multiplyMatrices(M[e.host], e.S).multiply(T1).multiply(e.inv);
      const gx = clamp(-gy * 0.5, -0.42, 0.42),
        sgn = side || snake ? e.s : 1;
      E9.set(clamp(-gp * 0.5, -0.3, 0.3), side || snake ? clamp(gx * 0.8 + 0 * sgn, -0.4, 0.4) : gx, 0);
      T1.makeRotationFromEuler(E9);
      M[k].multiplyMatrices(M[e.host], e.S).multiply(T1).multiply(e.inv);
    }
    const mo = clamp(A.mouth.x);
    face.mouths.forEach((m, i) => {
      const k = JM + i * 2,
        open = mo > 0.07;
      T1.makeScale(open ? 0 : 1, open ? 0 : 1, open ? 0 : 1);
      M[k].multiplyMatrices(M[m.host], m.S).multiply(T1).multiply(m.inv);
      if (open) T1.makeScale(lerp(0.7, 1.15, mo), lerp(0.15, 1.25, mo), 1);
      else T1.makeScale(0, 0, 0);
      M[k + 1].multiplyMatrices(M[m.host], m.S).multiply(T1).multiply(m.inv);
    });
    const list = skeleton.boneMatrices;
    for (let i = 0; i < COUNT; i++) M[i].toArray(list, i * 16);
    if (skeleton.boneTexture) skeleton.boneTexture.needsUpdate = true;
    for (const [i, h] of hosts) {
      h.matrix.copy(M[i]);
      h.matrixWorldNeedsUpdate = true;
    }
    // ---- parts
    for (const p of C.parts) {
      const flap =
          p.type === 'wings' ? (C.calm ? 0.35 : 0.22) + A.wing.x * (0.5 + 0.55 * Math.sin(clock * (C.calm ? 4 : 15))) + 0.06 * Math.sin(clock * 1.9) : 0,
        soft = p.type === 'mane' || p.type === 'tail',
        sw = soft
          ? spring(
              p.spin,
              -turnV * 0.16 +
                (0.05 + 0.1 * Math.min(1, C.speed * 2) + 0.16 * strokeK) * Math.sin(clock * (2.2 + 5 * strokeK + C.speed * 6) + p.seed) * (C.calm ? 0.5 : 1),
              0.5,
              0.35,
              dt,
            )
          : 0,
        up = soft ? spring(p.up, -A.sq.x * 0.6 - C.air * 0.4 + C.speed * 0.12, 0.5, 0.3, dt) : 0;
      for (const m of p.meshes) {
        if (p.type === 'wings') {
          if (side || snake) m.h.rotation.set(-m.s * -clamp(flap + 0.28, -0.2, 1.5) * 1, 0, 0);
          else m.h.rotation.set(0, clamp(flap, -0.2, 1.2) * 0.6, 0);
        } else if (soft) m.h.rotation.set(m.s * -0.12, sw, side ? up * -dir * 0.6 : 0);
      }
    }
    if (blob) {
      const h = C.air + C.alt,
        k = 1 / (1 + h * 1.6),
        wx = (side || snake ? bx.w * 0.5 : bx.w * 0.46) * s,
        wz = (side ? Math.max(0.24, plan.half * 0.95) : Math.max(0.3, plan.half * 0.85)) * s;
      blob.visible = !snake && s > 0.02;
      blob.position.set(C.x, C.y + 0.012, C.z);
      blob.rotation.y = yaw0 - C.show;
      blob.scale.set(wx * (1.12 - 0.2 * (1 - k)) * k + 0.02, 1, wz * 1.2 * k + 0.02);
    }
  }

  // ---------- the snake: the body follows exactly the way of the head
  const trail = [];
  let lay = 0,
    wave = 0;
  const node0 = [],
    tan0 = [];
  let sigma = 1,
    seg = 0;
  if (snake) {
    for (let i = 0; i < SNAKE; i++) {
      const q = (i / (SNAKE - 1)) * (plan.spine.length - 1),
        a = Math.floor(q),
        b = Math.min(plan.spine.length - 1, a + 1),
        f = q - a;
      node0.push([lerp(plan.spine[a][0], plan.spine[b][0], f), lerp(plan.spine[a][1], plan.spine[b][1], f)]);
    }
    for (let i = 0; i < SNAKE; i++) {
      const a = node0[Math.max(0, i - 1)],
        b = node0[Math.min(SNAKE - 1, i + 1)],
        l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
      tan0.push([(a[0] - b[0]) / l, (a[1] - b[1]) / l]);
    }
    sigma = tan0[1][0] >= 0 ? 1 : -1;
    seg = plan.length / (SNAKE - 1);
  }
  const Pn = snake ? node0.map(() => new THREE.Vector3()) : [],
    Pt = new THREE.Vector3(),
    Bn = new THREE.Vector3(),
    Nn = new THREE.Vector3(),
    Hd = { x: 0, z: 0 };
  function slither(dt) {
    const s = root.scale.x,
      moving = C.speed > 0.03 || C.air > 0;
    if (first) {
      C.view9 = dir;
      trail.length = 0;
      const h = C.heading;
      for (let i = 0; i < 90; i++) trail.push([C.x - Math.cos(h) * i * 0.06 * s, C.z - Math.sin(h) * i * 0.06 * s]);
      Hd.x = C.x;
      Hd.z = C.z;
    }
    wave += ((C.speed * dt) / s) * 4.2;
    const side9 = Math.sin(wave) * 0.13 * s * clamp(C.speed * 6),
      hx = C.x - Math.sin(C.heading) * side9,
      hz = C.z + Math.cos(C.heading) * side9;
    if (Math.hypot(hx - trail[0][0], hz - trail[0][1]) > 0.035 * s) {
      trail.unshift([hx, hz]);
      if (trail.length > 400) trail.length = 400;
    }
    lay = near(lay, C.mode === 'sleep' ? 1 : moving ? 1 : 0.0, moving ? 7 : 2.2, dt);
    for (const n of NAMES) spring(A[n], T[n], ...RATE[n], dt);
    const cs = Math.cos(root.rotation.y),
      sn = Math.sin(root.rotation.y),
      r = plan.thick * 0.9,
      L0 = smooth(lay),
      sleepy = A.down.x;
    let k = 0,
      run9 = 0,
      px = hx,
      pz = hz;
    // standing, the drawing is upright as it was drawn, seen from the front, its head near the place it came to
    const hr = C.heading,
      stand = Math.cos(hr) >= 0 ? 1 : -1,
      flip = stand * sigma;
    for (let i = 0; i < SNAKE; i++) {
      const want = i * seg * s * 0.96;
      while (k < trail.length - 1 && run9 < want) {
        const d = Math.hypot(trail[k][0] - px, trail[k][1] - pz);
        if (run9 + d >= want) {
          const f = (want - run9) / d;
          px += (trail[k][0] - px) * f;
          pz += (trail[k][1] - pz) * f;
          run9 = want;
          break;
        }
        run9 += d;
        px = trail[k][0];
        pz = trail[k][1];
        k++;
      }
      const e = 1 - i / (SNAKE - 1),
        rear = Math.exp(-i * 0.75) * (0.42 * (1 - sleepy) + (A.hp.x + 0.1) * 0.5),
        gx = (px - C.x) / s,
        gz = (pz - C.z) / s,
        breathe = 1 + 0.02 * Math.sin(clock * 2 + i * 0.4);
      const ux = (node0[i][0] - node0[0][0]) * flip + 0.06 * Math.sin(clock * 1.7 + i * 0.5) * (1 - e * 0.5),
        uy = node0[i][1] - bx.y0 + A.sq.x * 0.8 * (node0[i][1] - bx.y0) * breathe,
        uz = 0.1 * Math.sin(clock * 1.2 + i * 0.55) - i * 0.012;
      const wx = lerp(ux, gx, L0),
        wy = lerp(uy, r + rear, L0) + 0,
        wz = lerp(uz, gz, L0);
      Pn[i].set(wx * cs - wz * sn, wy, wx * sn + wz * cs); // floor frame -> root frame
    }
    for (let i = 0; i < SNAKE; i++) {
      Pt.subVectors(Pn[Math.max(0, i - 1)], Pn[Math.min(SNAKE - 1, i + 1)]).normalize();
      const headish = Math.exp(-i * 0.55);
      // the painted side: to the viewer when it stands, up when it lies; the head always keeps its eyes left and right
      const zx = 0 * cs - flip * sn,
        zz = 0 * sn + flip * cs;
      Bn.set(zx, 0, zz);
      V1.set(0, 1, 0);
      V2.crossVectors(Pt, UP).normalize().multiplyScalar(sigma);
      Bn.lerp(V1.lerp(V2, headish).normalize(), L0).normalize();
      Bn.addScaledVector(Pt, -Bn.dot(Pt)).normalize();
      Nn.crossVectors(Bn, Pt);
      const t = tan0[i];
      T1.makeBasis(Pt, Nn, Bn);
      T1.setPosition(Pn[i]);
      T2.set(t[0], t[1], 0, 0, -t[1], t[0], 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
      T3.makeTranslation(-(node0[i][0] - B.ox), -(node0[i][1] - B.oy), 0);
      M[B.chain + i].multiplyMatrices(T1, T2).multiply(T3);
    }
    M[0].identity();
    M[1].identity();
    M[2].identity();
    C.headAt = { x: hx, z: hz };
  }

  // ---------- for the world around it
  function spot(name, out = new THREE.Vector3()) {
    // a point of the body in the scene: 'mouth', 'head', 'back', 'eye'
    const m = face.m || face.e[0];
    let p, b;
    if (name === 'mouth') {
      p = P0(m.x, m.y);
      b = topW(m.x, m.y);
    } else if (name === 'eye') {
      p = P0(face.e[0].x, face.e[0].y);
      b = face.bone;
    } else if (name === 'head') {
      p = P0(face.e[0].x, face.e[0].y + 0.3);
      b = face.bone;
    } else {
      p = [B.mx, B.hipH + (B.top - B.hipH) * 0.8];
      b = 0;
    }
    out.set(p[0], p[1], 0).applyMatrix4(M[b]);
    return out.applyMatrix4(root.matrix.compose(root.position, root.quaternion, root.scale));
  }
  /** Where it is on the screen, for "the nearest made thing wins": { x, y, r } in the given width and height. */
  const screen = (cam, W, H) => {
    V1.set(C.x, C.y + C.air + (C.alt || 0) + B.top * 0.5 * C.size, C.z).project(cam);
    V2.set(C.x, C.y + C.air + (C.alt || 0) + B.top * C.size, C.z).project(cam);
    V3.set(1, 0, 0)
      .applyQuaternion(cam.quaternion)
      .multiplyScalar(bx.w * 0.5 * C.size)
      .add(V4.set(C.x, C.y + B.top * 0.5 * C.size, C.z))
      .project(cam);
    const x = ((V1.x + 1) / 2) * W,
      y = ((1 - V1.y) / 2) * H;
    return { x, y, r: Math.max((Math.abs(V2.y - V1.y) / 2) * H, (Math.abs(V3.x - V1.x) / 2) * W) };
  };
  const inv = M4(),
    ray9 = new THREE.Ray();
  /** Where a ray meets the drawing itself, whatever lies in front of it: [x, y] in drawing units, or null (snakes have no flat side). */
  function flat(rc) {
    if (snake) return null;
    object.updateWorldMatrix(true, true);
    inv.multiplyMatrices(root.matrixWorld, M[0]).invert();
    ray9.copy(rc.ray).applyMatrix4(inv);
    if (Math.abs(ray9.direction.z) < 0.1) return null;
    const t = -ray9.origin.z / ray9.direction.z;
    return [ray9.origin.x + ray9.direction.x * t + B.ox, ray9.origin.y + ray9.direction.y * t + B.oy];
  }
  /** hit(raycaster, slack): null or { what: 'eye'|'mouth'|'part'|'body', part, x, y (drawing units), point, distance }. */
  function hit(rc, slack = 0.08) {
    object.updateWorldMatrix(true, true);
    let best = null;
    const take = (d, r) => {
      if (!best || d < best.distance) best = { ...r, distance: d };
    };
    for (const p of C.parts)
      for (const m of p.meshes) {
        const q = m.h.children[0].visible && rc.intersectObject(m.h.children[0], false)[0];
        if (q) take(q.distance, { what: 'part', part: p, point: q.point });
      }
    inv.multiplyMatrices(root.matrixWorld, M[snake ? B.chain + (SNAKE >> 1) : 0]).invert();
    ray9.copy(rc.ray).applyMatrix4(inv);
    if (!snake && Math.abs(ray9.direction.z) > 0.25) {
      const t = -ray9.origin.z / ray9.direction.z,
        x = ray9.origin.x + ray9.direction.x * t + B.ox,
        y = ray9.origin.y + ray9.direction.y * t + B.oy;
      if (t > 0 && sample(plan.D, x, y) > -slack) {
        const pt = rc.ray.origin.clone().addScaledVector(rc.ray.direction, t * root.scale.x);
        let what = 'body';
        for (const e of face.e) if (Math.hypot(e.x - x, e.y - y) < Math.max(0.13, e.r * 1.4)) what = 'eye';
        if (what === 'body' && face.m && Math.hypot(face.m.x - x, face.m.y - y) < 0.14) what = 'mouth';
        take(pt.distanceTo(rc.ray.origin), { what, x, y, point: pt });
      }
    }
    if (!best || snake) {
      V1.set(C.x, C.y + C.air + (C.alt || 0) + B.top * 0.45 * C.size, C.z);
      if (snake) {
        for (const p of Pn) {
          V2.copy(p).applyMatrix4(root.matrixWorld);
          const d = rc.ray.distanceToPoint(V2);
          if (d < (plan.thick + slack) * C.size) take(V2.distanceTo(rc.ray.origin), { what: 'body', point: V2.clone() });
        }
      } else {
        const d = rc.ray.distanceToPoint(V1);
        if (d < Math.max(plan.half * 0.9, 0.3) * C.size) take(V1.distanceTo(rc.ray.origin), { what: 'body', point: V1.clone(), x: plan.c[0], y: plan.c[1] });
      }
    }
    return best;
  }
  function setFace(q) {
    if (q.eye) {
      const d = [q.eye[0] - face.e.reduce((s, e) => s + e.x, 0) / face.e.length, q.eye[1] - face.e[0].y];
      for (const e of face.e) {
        e.x += d[0];
        e.y += d[1];
      }
    }
    if (q.mouth) face.m = { ...(face.m || { w: 0.1 }), x: q.mouth[0], y: q.mouth[1], own: false };
    for (const e of [...face.e, ...(face.m ? [face.m] : [])])
      for (let t = 0; t < 40 && sample(plan.D, e.x, e.y) < 0.04; t++) {
        e.x += (plan.c[0] - e.x) * 0.06;
        e.y += (plan.c[1] - e.y) * 0.06;
      }
    makeFace();
    if (anchors) anchors = null;
    wear();
  }
  if (o.face) setFace(o.face);
  mesh.raycast = (rc, list) => {
    const h = hit(rc, 0.05);
    if (h && h.what !== 'part') list.push({ distance: h.distance, point: h.point, object: mesh });
  };

  Object.assign(C, {
    wish,
    hit,
    flat,
    spot,
    screen,
    addPart,
    removePart,
    setFace,
    /** The look the child chose: { eye, mouth, ear, tail, coat, mark, mane }, numbers of LOOKS; what is missing is as nature or the drawing made it. Seen in the next picture. */
    setLook(l) {
      const was = look;
      look = { ...(l || {}) };
      if (['eye', 'mouth', 'ear', 'tail', 'mane'].some((k) => was[k] !== look[k])) wear();
      else skinLook();
      A.sq.v += 1.6;
      A.ears.v += 2;
      return C;
    },
    look: () => ({ ...look }),
    /** setOwn({ horn, spikes, wings, mane, tail }): kinds that come with addPart(); the body leaves out what it has of them by nature. A look the child chose stays. */
    setOwn(l, tint = null) {
      const n = l || {},
        was = own;
      own = { ...n, shades: was.shades };
      if (tint && !own.shades) {
        own.shades = {};
        for (const k in tint) if (tint[k][0] === '#') own.shades[k] = shadesOf(tint[k]);
        was.tail = !own.tail; // seen for the first time
      }
      if (['horn', 'spikes', 'wings', 'mane', 'tail'].some((k) => !was[k] !== !own[k])) wear();
      return C;
    },
    /** What it wears now, with everything that was not chosen: for the pictures of the buttons. */
    wears: () => Object.fromEntries(Object.keys(LOOKS).map((k) => [k, worn(k) ?? null])),
    bodyMaterial: skin,
    mesh,
    root,
    face: () => ({ eye: [face.e.reduce((s, e) => s + e.x, 0) / face.e.length, face.e[0].y], mouth: face.m ? [face.m.x, face.m.y] : null }),
    place(x, z, heading) {
      C.x = x;
      C.z = z;
      if (heading !== undefined) C.heading = heading;
      first = true;
      return C;
    },
    clearParts() {
      for (const p of C.parts.slice()) removePart(p);
    },
    setTexture(t) {
      const n = asTexture(t);
      if (map && map !== n && map.userData.mine) map.dispose();
      map = n;
      skin.map = map || whiteMap();
      skin.color.set(map ? 0xffffff : o.color || 0xffc27a);
      wear();
    },
    resize(k) {
      C.size = k;
      setRadius();
      A.sq.v += 2.4;
    },
    /** How much room all of it takes, with wings, horns and tail: { x, y } the middle from where it stands, w, h; in drawing units. */
    extent() {
      const e = { ...plan.box },
        add = (x0, y0, x1, y1) => ((e.x0 = Math.min(e.x0, x0)), (e.x1 = Math.max(e.x1, x1)), (e.y0 = Math.min(e.y0, y0)), (e.y1 = Math.max(e.y1, y1)));
      for (const p of C.parts) add(p.box.x0, p.box.y0, p.box.x1, p.box.y1 + (p.type === 'wings' ? 0.12 : 0));
      if (an && plan.animal.id === 'flyer') add(e.x0, e.y0, Math.max(e.x1, dir > 0 ? plan.animal.head[0][0] + 0.76 * B.s : e.x1), e.y1), dir < 0 && add(plan.animal.head[0][0] - 0.76 * B.s, e.y0, e.x1, e.y1);
      if (an && !own.wings)
        for (const w of B.wings) {
          const x = w.base[0] + B.ox,
            y = w.base[1] + B.oy;
          add(Math.min(x, x - dir * 0.8 * w.size), y, Math.max(x, x - dir * 0.8 * w.size), y + 0.85 * w.size);
        }
      if (an && ['plates', 'spikes'].includes(wornName('mane'))) add(e.x0, e.y0, e.x1, Math.max(e.y1, plan.c[1] + plan.half + 0.34 * B.s));
      return { x: (e.x0 + e.x1) / 2 - B.ox, y: (e.y0 + e.y1) / 2 - e.y0, w: e.x1 - e.x0, h: e.y1 - e.y0 };
    },
    /** near(true): it stands big in front of everybody. */
    near(on) {
      C.near9 = !!on;
    },
    /** pose('photo' | 'draw' | null): stands still, shown from its painted side; 'draw' is exactly side-on for drawing parts on it. */
    pose(name) {
      C.hold = !!name;
      C.go = null;
      C.act = null;
      C.ball = null;
      queue.length = 0;
      if (name) {
        wakeUp();
        C.mode = 'awake';
        C.speed = 0;
        C.heading = name === 'draw' ? (side ? (dir > 0 ? 0 : PI) : PI / 2) : rest(C.heading);
        C.fixed = C.heading;
        for (const f of feet) f.plant = true;
        if (name === 'photo') then(giggle);
      }
    },
    dispose() {
      object.removeFromParent();
      C.clearParts();
      skin.dispose();
      mesh.geometry.dispose();
      mesh.skeleton.dispose();
      if (map && map.userData.mine) map.dispose();
    },
  });
  return C;
}

// ===================================================================== stamps for the painting table
/** A small picture of the child's strokes: [{ points: [[x, y] in any unit, y down], color, width }]. Cut to the drawn part. */
export function stampPicture(strokes, size = 96) {
  const all = strokes.flatMap((s) => s.points),
    b = box(all.length ? all : [[0, 0]]),
    w = Math.max(...strokes.map((s) => s.width || 6), 1),
    k = size / (Math.max(b.w, b.h, 1) + w * 1.3),
    c = document.createElement('canvas');
  c.width = Math.max(4, Math.ceil((b.w + w * 1.3) * k));
  c.height = Math.max(4, Math.ceil((b.h + w * 1.3) * k));
  const g = c.getContext('2d');
  g.lineCap = g.lineJoin = 'round';
  for (const s of strokes) {
    g.strokeStyle = s.color || '#333';
    g.lineWidth = (s.width || 6) * k;
    g.beginPath();
    s.points.forEach(([x, y]) => g.lineTo((x - b.x0 + w * 0.65) * k, (y - b.y0 + w * 0.65) * k));
    const e = s.points[s.points.length - 1];
    g.lineTo((e[0] - b.x0 + w * 0.65) * k + 0.1, (e[1] - b.y0 + w * 0.65) * k);
    g.stroke();
  }
  return c;
}
/** Ready marks to start from; the child's own stamp takes their place. */
export function markPicture(kind, color = '#333', size = 96) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.scale(size / 100, size / 100);
  g.fillStyle = g.strokeStyle = color;
  g.lineCap = 'round';
  g.beginPath();
  if (kind === 'spot') {
    g.ellipse(50, 50, 34, 27, 0.4, 0, TAU);
    g.fill();
  } else if (kind === 'stripe') {
    g.moveTo(40, 2);
    g.quadraticCurveTo(72, 48, 46, 98);
    g.quadraticCurveTo(38, 50, 40, 2);
    g.fill();
  } else if (kind === 'scale') {
    g.lineWidth = 11;
    g.arc(50, 30, 38, 0.1, PI - 0.1);
    g.stroke();
  } else {
    g.lineWidth = 7;
    for (const x of [28, 50, 72]) {
      g.moveTo(x, 22);
      g.quadraticCurveTo(x + 9, 55, x - 5, 82);
    }
    g.stroke();
  }
  return c;
}
/**
 * Repeat a stamp over the body on the painting canvas (which covers -1.15..1.15 of the drawing).
 * by: 'grid' (scales, in rows) or 'loose' (spots, tufts); size and gap in units of the drawing; at: [x, y] a place that must carry one (the child's tap).
 */
export function stampOver(ctx, plan, stamp, { size = 0.2, gap = 1.15, by = 'loose', at: seat = plan.c, seed = 7, alpha = 1 } = {}) {
  const W = ctx.canvas.width,
    k = W / UV,
    X = (x) => (x + UV / 2) * k,
    Y = (y) => (UV / 2 - y) * k,
    stepX = size * gap,
    stepY = size * gap * (by === 'grid' ? 0.72 : 0.9),
    big = Math.max(stamp.width, stamp.height);
  let r = seed,
    n = 0;
  const rnd = () => (r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296;
  ctx.save();
  ctx.globalAlpha = alpha;
  const R = Math.ceil(2.6 / stepY),
    Cn = Math.ceil(2.6 / stepX);
  for (let j = R; j >= -R; j--)
    for (let i = -Cn; i <= Cn; i++) {
      const loose = by === 'loose' && (i || j),
        x = seat[0] + (i + (j & 1 ? 0.5 : 0)) * stepX + (loose ? (rnd() - 0.5) * stepX * 0.45 : 0),
        y = seat[1] + j * stepY + (loose ? (rnd() - 0.5) * stepY * 0.45 : 0),
        d = sample(plan.D, x, y),
        a = loose ? (rnd() - 0.5) * 0.7 : 0,
        s = (size * (loose ? 0.8 + rnd() * 0.4 : 1) * k) / big;
      if (d < -size * 0.3 || plan.eyes.some((e) => Math.hypot(e.x - x, e.y - y) < e.r * 1.35 + size * 0.4)) continue;
      ctx.save();
      ctx.translate(X(x), Y(y));
      ctx.rotate(a);
      ctx.drawImage(stamp, (-stamp.width * s) / 2, (-stamp.height * s) / 2, stamp.width * s, stamp.height * s);
      ctx.restore();
      n++;
    }
  ctx.restore();
  return n;
}
