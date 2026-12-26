// The child's outline becomes something to wear. The outline is never corrected: it is the silhouette seen from the front, and this file only
// works out how deep the cloth is at every point, where it stays open (neck, sleeves, hem) and which bones carry it.
// All points are in the units of the doll in dress-body.js: x right, y up, feet at 0.
import * as THREE from 'three';
import { along, pieces } from './nearest.js';
import { DOLL as D, B, BONES, bodySolid, bodyWeights, armPoint, clamp, lerp, smooth } from './dress-body.js';

const TAU = Math.PI * 2,
  PI = Math.PI,
  NCOL = 8,
  CC = 3,
  CR = 5;
/** The four strongest bones as [bone, weight, ...], without making lists: this runs for every point of every garment. */
function four(w) {
  const r = [0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < w.length; i++) {
    const v = w[i];
    if (!(v > 0.004) || v <= r[7]) continue;
    let k = 6;
    while (k > 0 && r[k - 1] < v) {
      r[k] = r[k - 2];
      r[k + 1] = r[k - 1];
      k -= 2;
    }
    r[k] = i;
    r[k + 1] = v;
  }
  const s = r[1] + r[3] + r[5] + r[7] || 1;
  for (let k = 1; k < 8; k += 2) r[k] /= s;
  return r;
}
/** Extra bones every child gets, so that any cloth fits. */
export const CLOTH_BONES = (() => {
  const o = [{ name: 'skirt', parent: 'hips', at: [0, 0.48, 0] }];
  for (let j = 0; j < NCOL; j++) {
    const a = (j / NCOL) * TAU,
      x = Math.sin(a),
      z = Math.cos(a);
    o.push({ name: 'sa' + j, parent: 'skirt', at: [x * 0.08, 0.48, z * 0.07] });
  }
  for (let j = 0; j < NCOL; j++) {
    const a = (j / NCOL) * TAU,
      x = Math.sin(a),
      z = Math.cos(a);
    o.push({ name: 'sb' + j, parent: 'sa' + j, at: [x * 0.1, 0.27, z * 0.09] });
  }
  for (let c = 0; c < CC; c++) for (let r = 0; r < CR - 1; r++) o.push({ name: 'c' + c + r, parent: null, at: [0, 0.72 - r * 0.15, -0.12] });
  for (const s of ['L', 'R']) {
    const x = s === 'L' ? 1 : -1;
    o.push(
      { name: 'w' + s, parent: 'chest', at: [x * 0.035, 0.665, -0.085] },
      { name: 'v' + s, parent: 'w' + s, at: [x * 0.24, 0.69, -0.1] },
      { name: 'h' + s, parent: s === 'L' ? 'foreL' : 'foreR', at: [...armPoint(x, D.upper + D.fore + D.hand * 0.8).slice(0, 2), 0.012] },
    );
  }
  return o;
})();
export const AT = Object.fromEntries([...BONES, ...CLOTH_BONES.map((b) => b.name)].map((n, i) => [n, i]));
export const HANDS = { R: armPoint(-1, D.upper + D.fore + D.hand * 0.8), L: armPoint(1, D.upper + D.fore + D.hand * 0.8) };
const HAIR = [0, 1.0, -0.012, 0.245, 0.25, 0.245]; // what a hat has to go over

// ------------------------------------------------------------------ outlines
export const boxOf = (p) => {
  let a = 1e9,
    b = -1e9,
    c = 1e9,
    d = -1e9;
  for (const [x, y] of p) {
    a = Math.min(a, x);
    b = Math.max(b, x);
    c = Math.min(c, y);
    d = Math.max(d, y);
  }
  return { x0: a, x1: b, y0: c, y1: d, w: b - a, h: d - c, cx: (a + b) / 2, cy: (c + d) / 2 };
};
export function insideOf(pts) {
  return (x, y) => {
    let w = 0;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [x1, y1] = pts[j],
        [x2, y2] = pts[i];
      if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) w += y2 > y1 ? 1 : -1;
    }
    return w !== 0;
  };
}
function evenly(p, n) {
  const q = [...p];
  if (Math.hypot(q[0][0] - q[q.length - 1][0], q[0][1] - q[q.length - 1][1]) > 1e-6) q.push(q[0]);
  const a = [0];
  for (let i = 1; i < q.length; i++) a.push(a[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  const L = a[a.length - 1],
    o = [];
  for (let i = 0, k = 1; i < n; i++) {
    const t = (i / n) * L;
    while (k < q.length - 1 && a[k] < t) k++;
    const f = clamp((t - a[k - 1]) / (a[k] - a[k - 1] || 1));
    o.push([lerp(q[k - 1][0], q[k][0], f), lerp(q[k - 1][1], q[k][1], f)]);
  }
  o.length_ = L;
  return o;
}
export const roundPts = (p) => p.map(([x, y]) => [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000]);
/** Widest reach of the outline in rows from bottom to top: [left, right] or null. */
function rows(pts, box, n) {
  const L = Array(n + 1).fill(1e9),
    R = Array(n + 1).fill(-1e9),
    q = evenly(pts, 700);
  for (const [x, y] of q) {
    const k = Math.round(((y - box.y0) / (box.h || 1)) * n);
    L[k] = Math.min(L[k], x);
    R[k] = Math.max(R[k], x);
  }
  for (let i = 0; i <= n; i++)
    if (L[i] > 1e8) {
      L[i] = i ? L[i - 1] : box.x0;
      R[i] = i ? R[i - 1] : box.x1;
    }
  return { L, R, n };
}

export const SLOTS = ['body', 'back', 'wings', 'head', 'face', 'hand'];
/** What is it? Only the place decides; `view` is the side of the child that was drawn on. The child can always move it. */
export function readPlace(pts, view = 'front') {
  const b = boxOf(pts),
    ins = insideOf(pts);
  let cov = 0;
  const spots = [
    [0, 0.68],
    [0, 0.6],
    [0, 0.5],
    [0.06, 0.4],
    [-0.06, 0.4],
    [0.065, 0.2],
    [-0.065, 0.2],
  ];
  for (const s of spots) if (ins(...s)) cov++;
  let n = 0,
    mx = 0,
    my = 0,
    side = 0;
  for (let j = 0; j < 20; j++)
    for (let i = 0; i < 20; i++) {
      const x = b.x0 + ((i + 0.5) / 20) * b.w,
        y = b.y0 + ((j + 0.5) / 20) * b.h;
      if (ins(x, y)) {
        n++;
        mx += x;
        my += y;
        if (Math.abs(x) > 0.2) side++;
      }
    }
  mx = n ? mx / n : b.cx;
  my = n ? my / n : b.cy;
  side = n ? side / n : 0;
  if (view === 'back') {
    if (my > 1.02) return 'head';
    return (b.w > b.h * 1.15 && side > 0.45) || (Math.abs(mx) > 0.13 && cov < 3) ? 'wings' : 'back';
  }
  if (my > 1.06 || (b.y0 > 0.97 && my > 1.0)) return 'head';
  if (my > 0.85 && b.y0 > 0.74 && b.w < 0.62 && Math.abs(mx) < 0.12) return peaks(pts) >= 3 && b.y1 > 1.04 ? 'head' : 'face'; // a crown drawn too low is a crown
  if (Math.abs(mx) > 0.2 && cov < 2) {
    const h = HANDS[mx > 0 ? 'L' : 'R'],
      near = Math.hypot(mx - h[0], clamp(h[1], b.y0, b.y1) - h[1]);
    return near < 0.3 || my > 0.4 ? 'hand' : 'body';
  }
  if (cov < 2 && side > 0.6 && b.w > 0.5 && my > 0.5) return 'wings';
  return 'body';
}
/** The word for buttons and for the choice of what the child does on the stage. */
export function kindOf(slot, pts, whole = false) {
  const b = boxOf(pts);
  if (!whole && isSign(slot, pts)) return 'sign';
  if (slot === 'back') return 'cape';
  if (slot === 'wings') return 'wings';
  if (slot === 'face') return 'mask';
  if (slot === 'head') return headKind(pts);
  if (slot === 'hand') return b.w > b.h * 0.62 && Math.max(b.w, b.h) > 0.2 ? 'shield' : 'wand';
  if (b.y1 < 0.2) return 'shoes';
  if (legsOf(pts)) return 'trousers';
  if (b.y0 > 0.37) return 'top';
  return b.y1 < 0.62 ? 'skirt' : 'dress';
}
/** A star, a letter, a patch: it goes round nothing, so it is not cut like clothes but lies flat on what is worn there. */
export function isSign(slot, pts) {
  const b = boxOf(pts),
    big = Math.max(b.w, b.h);
  if (slot === 'back') return big < 0.32;
  if (slot !== 'body' || b.w > 0.5 || (b.y1 < 0.2 && b.y0 < 0.1) || legsOf(pts)) return false;
  if (big <= 0.2) return true;
  const { L, R } = rows(pts, b, 24);
  let round = 0;
  for (let i = 0; i <= 24; i++) if (L[i] < -0.115 && R[i] > 0.115) round++;
  round /= 25;
  if (round < 0.3) return true;
  const belt = b.w > b.h * 1.6,
    skirt = b.y1 < 0.64 && b.y0 < 0.42;
  return big < 0.36 && !belt && !skirt && b.y1 < 0.73;
}
/** hat or crown go round the head; anything small without an even rim is a bow or a star that sits in the hair. */
function headKind(pts) {
  const b = boxOf(pts),
    ins = insideOf(pts),
    y = b.y0 + b.h * 0.12;
  let rim = 0;
  for (let i = 1; i < 20; i++) if (ins(b.x0 + (b.w * i) / 20, y)) rim++;
  if (b.w < 0.36 && (Math.abs(b.cx) > 0.1 || rim < 13 || b.w < 0.12)) return 'clip';
  return peaks(pts) >= 3 ? 'crown' : 'hat';
}
function peaks(pts) {
  // points of a crown: high places of the top edge with a real dip between them
  const b = boxOf(pts),
    n = 60,
    T = Array(n + 1).fill(-1e9);
  for (const [x, y] of evenly(pts, 900)) {
    const k = Math.round(((x - b.x0) / (b.w || 1)) * n);
    T[k] = Math.max(T[k], y);
  }
  let c = 0,
    up = -1e9,
    down = 1e9,
    rising = true;
  const d = Math.max(b.h * 0.16, 0.018);
  for (const y of T) {
    if (y < -1e8) continue;
    if (rising) {
      if (y > up) up = y;
      else if (y < up - d) {
        c++;
        rising = false;
        down = y;
      }
    } else if (y < down) down = y;
    else if (y > down + d) {
      rising = true;
      up = y;
    }
  }
  if (rising && up > b.y0 + b.h * 0.5) c++;
  return c;
}
/**
 * Ink has a width, and a narrow gap between two trouser legs fills up with it. The child's own strokes still show the gap:
 * a line that climbs from the hem near the middle is cut into the outline again.
 */
export function cutLegs(pts, strokes) {
  const b = boxOf(pts);
  const had = legsOf(pts);
  if (b.y0 > 0.4 || b.y1 < 0.3 || b.y1 > 0.95) return pts;
  const step = 0.02,
    seen = new Set();
  for (const l of strokes)
    for (let i = 1; i < l.length; i++) {
      const [ax, ay] = l[i - 1],
        [bx, by] = l[i],
        n = Math.max(1, Math.ceil(Math.abs(by - ay) / (step / 2)));
      for (let k = 0; k <= n; k++) if (Math.abs(lerp(ax, bx, k / n)) < 0.06) seen.add(Math.floor((lerp(ay, by, k / n) - b.y0) / step));
    }
  let k = 2,
    miss = 0,
    top = 0;
  for (; miss < 2 && b.y0 + k * step < 0.52; k++) seen.has(k) ? ([top, miss] = [k, 0]) : miss++;
  const y = b.y0 + top * step;
  if (y - b.y0 < shortest(b) + 0.02 || y > b.y1 - 0.04 || (had && had > y - 0.05)) return pts;
  let at = -1,
    low = 9;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i],
      q = pts[(i + 1) % pts.length];
    if (p[0] > 0 === q[0] > 0) continue;
    const h = Math.min(p[1], q[1]);
    if (h < low) [low, at] = [h, i];
  }
  if (at < 0 || low > y - 0.04) return pts;
  const from9 = Math.max(b.y0 + 0.004, low);
  const way = pts[at][0] > 0 ? 1 : -1,
    G = 0.016,
    keep = pts.filter((p) => Math.abs(p[0]) > G || p[1] > y),
    from = keep.indexOf(pts.slice(0, at + 1).findLast((p) => keep.includes(p)));
  const notch = [
    [G * way, from9],
    [G * 0.8 * way, y - 0.03],
    [0, y],
    [-G * 0.8 * way, y - 0.03],
    [-G * way, from9],
  ];
  return [...keep.slice(0, from + 1), ...notch, ...keep.slice(from + 1)];
}
/** What only reaches the waist may have short legs; the hem of a dress is not cut by every small notch. */
const shortest = (b) => (b.y1 < 0.64 ? 0.055 : 0.13);
function legsOf(pts) {
  // a deep cut between the legs, with cloth on both sides of it
  const b = boxOf(pts),
    ins = insideOf(pts);
  if (b.y0 > 0.4 || b.y1 < 0.3) return null;
  let top = null;
  for (let y = b.y0 + 0.02; y < Math.min(b.y1, 0.52); y += 0.01) {
    let gap = false;
    for (let x = -0.05; x <= 0.051; x += 0.01)
      if (!ins(x, y)) {
        gap = true;
        break;
      }
    const l = ins(0.075, y) || ins(0.1, y),
      r = ins(-0.075, y) || ins(-0.1, y);
    if (gap && l && r) top = y;
    else if (!gap && top !== null) break;
  }
  return top !== null && top - b.y0 > shortest(b) ? top : null;
}

// ------------------------------------------------------------------ a sheet: the outline as a grid of points with the distance to its edge
function sheet(pts, n, isOpen) {
  const N = 380,
    P = evenly(pts, N),
    b = boxOf(P),
    ins = along(P, true).inside,
    step = Math.max(b.w, b.h, 0.02) / n,
    nx = Math.ceil(b.w / step) + 3,
    ny = Math.ceil(b.h / step) + 3,
    ox = b.cx - ((nx - 1) * step) / 2,
    oy = b.cy - ((ny - 1) * step) / 2;
  let area = 0;
  for (let i = 0; i < N; i++) {
    const [a, c] = P[i],
      [d, e] = P[(i + 1) % N];
    area += a * e - d * c;
  }
  const sg = area > 0 ? 1 : -1;
  const nor = P.map((_, i) => {
    let x = 0,
      y = 0;
    for (let k = -7; k <= 7; k++) {
      const a = P[(i + k + N) % N],
        c = P[(i + k + 1 + N) % N];
      x += (c[1] - a[1]) * sg;
      y -= (c[0] - a[0]) * sg;
    }
    const l = Math.hypot(x, y) || 1;
    return [x / l, y / l];
  });
  const open = P.map((p, i) => !!isOpen(p, nor[i]));
  // an opening is one piece: short closed bits in it open, single open bits close
  for (const [from, most] of [
    [false, 11],
    [true, 6],
  ]) {
    const st = open.indexOf(!from);
    if (st < 0) break;
    for (let i = 0, run = 0; i <= N; i++) {
      const k = (st + i) % N;
      if (open[k] === from && i < N) run++;
      else {
        if (run && run <= most) for (let q = 1; q <= run; q++) open[(k - q + N) % N] = !from;
        run = 0;
      }
    }
  }
  const W = nx * ny,
    V = new Float32Array(W * 2),
    I = new Uint8Array(W),
    F = new Uint8Array(W), // really inside the outline
    O = new Uint8Array(W),
    dist = new Float32Array(W),
    hem = new Float32Array(W).fill(9),
    arc = new Float32Array(W),
    nr = new Float32Array(W * 2),
    arcL = P.length_ || 1,
    all = along(P, true),
    gaps = P.map((p, i) => i).filter((i) => open[i]),
    free = gaps.length ? pieces(gaps.flatMap((i) => P[i]), gaps.flatMap((i) => P[(i + 1) % N])) : null;
  for (let j = 0; j < ny; j++)
    for (let i = 0, far = 0; i < nx; i++) {
      const x = ox + i * step,
        y = oy + j * step,
        k = j * nx + i;
      if (far > 1) {
        far--; // the last one was so far out that this one cannot matter
        continue;
      }
      const e = all.near(x, y),
        m = e.d2,
        bx = e.x,
        by = e.y,
        at = e.k + e.t;
      const within = ins(x, y),
        off = Math.sqrt(m) / step,
        f = within && m > (step * 0.42) ** 2, // a point just inside goes onto the edge: cells of one size there, no saw
        q = Math.floor(at) % N;
      F[k] = within ? 1 : 0;
      far = within ? 0 : Math.floor(off - 1.6);
      if (far > 0) continue;
      I[k] = f ? 1 : 0;
      O[k] = open[q] ? 1 : 0;
      V[k * 2] = f ? x : bx;
      V[k * 2 + 1] = f ? y : by;
      dist[k] = f ? Math.sqrt(m) : 0;
      hem[k] = f
        ? Math.sqrt(free ? free.near(x, y).d2 : 1e9)
        : open[q]
          ? 0
          : Math.sqrt(P.reduce((a, c, i) => (open[i] ? Math.min(a, (c[0] - bx) ** 2 + (c[1] - by) ** 2) : a), 1));
      arc[k] = (at / N) * arcL;
      nr[k * 2] = nor[q][0];
      nr[k * 2 + 1] = nor[q][1];
    }
  const tri = [];
  const good = (p, q, r) => ins((V[p * 2] + V[q * 2] + V[r * 2]) / 3, (V[p * 2 + 1] + V[q * 2 + 1] + V[r * 2 + 1]) / 3);
  for (let j = 0; j < ny - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i,
        c = a + 1,
        d = a + nx,
        e = d + 1,
        s = I[a] + I[c] + I[d] + I[e];
      if (!(F[a] + F[c] + F[d] + F[e])) continue;
      for (const [p, q, r] of [
        [a, c, e],
        [a, e, d],
      ]) {
        if (s < 4) {
          if (!(I[p] + I[q] + I[r]) && !good(p, q, r)) continue;
          const ar = (V[q * 2] - V[p * 2]) * (V[r * 2 + 1] - V[p * 2 + 1]) - (V[r * 2] - V[p * 2]) * (V[q * 2 + 1] - V[p * 2 + 1]);
          if (ar < step * step * 1e-4) continue;
        }
        tri.push(p, q, r);
      }
    }
  /** The height of a soap skin that is held at the seams and free at the openings: a tube of any width comes out round. */
  const puff = () => {
    const h = new Float32Array(W),
      w2 = 2 / (1 + 4.6 / Math.max(nx, ny)); // the finer the grid, the longer the stride
    // two halves like the fields of a chess board; what lies outside keeps the height 0
    const half = [[], []],
      share = new Float32Array(W);
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const k = j * nx + i;
        if (!I[k]) continue;
        let c = 0;
        for (const q of [k + 1, k - 1, k + nx, k - nx])
          if (I[q]) c++;
          else if (!O[q]) c += step / clamp(dist[k], step * 0.2, step);
        share[k] = w2 / (c || 1);
        half[(i + j + 1) % 2].push(k);
      }
    const lots = half.map((l) => Int32Array.from(l)),
      lift = step * step;
    for (let it = 0; it < 90 + Math.max(nx, ny) * 1.7; it++) {
      const L = lots[it % 2];
      for (let n = 0; n < L.length; n++) {
        const k = L[n],
          v = h[k] + share[k] * (h[k + 1] + h[k - 1] + h[k + nx] + h[k - nx] + lift) - w2 * h[k];
        h[k] = v > 0 ? v : 0;
      }
    }
    const z = new Float32Array(W);
    for (let k = 0; k < W; k++) z[k] = I[k] ? Math.sqrt(2 * h[k]) : 0;
    spread(z);
    return z;
  };
  const spread = (z) => {
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const k = j * nx + i;
        if (I[k] || !O[k]) continue;
        let s = 0,
          c = 0;
        for (const o of [1, -1, nx, -nx, nx + 1, nx - 1, -nx + 1, -nx - 1])
          if (I[k + o]) {
            s += z[k + o];
            c++;
          }
        z[k] = c ? s / c : -1;
      }
    // a corner of the edge with nothing inside beside it goes with the edge: left at 0 it would hang in the middle of the skirt
    for (let t = 0; t < 3; t++)
      for (let j = 1; j < ny - 1; j++)
        for (let i = 1; i < nx - 1; i++) {
          const k = j * nx + i;
          if (z[k] !== -1) continue;
          let s = 0,
            c = 0;
          for (const o of [1, -1, nx, -nx, nx + 1, nx - 1, -nx + 1, -nx - 1])
            if (z[k + o] > 0 && O[k + o]) {
              s += z[k + o];
              c++;
            }
          if (c) z[k] = s / c;
        }
    for (let k = 0; k < W; k++) if (z[k] === -1) z[k] = 0;
  };
  const soften = (z, times) => {
    for (let t = 0; t < times; t++) {
      const q = z.slice();
      for (let j = 1; j < ny - 1; j++)
        for (let i = 1; i < nx - 1; i++) {
          const k = j * nx + i;
          if (!I[k]) continue;
          let s = q[k] * 2,
            c = 2;
          for (const o of [1, -1, nx, -nx])
            if (I[k + o]) {
              s += q[k + o];
              c++;
            }
          z[k] = s / c;
        }
    }
    spread(z);
  };
  return { V, I, O, dist, hem, arc, nr, tri, W, nx, ny, step, box: b, ins, puff, soften, spread, P };
}

/** Gathers front, back and the strips between them into one geometry. */
class Maker {
  constructor(fit, mirror) {
    this.fit = fit;
    this.flip = mirror ? -1 : 1;
    this.p = [];
    this.uv = [];
    this.c = [];
    this.si = [];
    this.sw = [];
    this.i = [];
    this.n = 0;
    this.weld = [];
    this.rims = [];
    this.near = null;
  }
  v(x, y, z, u, w, edge, arc, side) {
    this.p.push(x, y, z);
    const [a, b] = this.fit(...u);
    this.uv.push((this.flip * a) / 2.3 + 0.5, b / 2.3 + 0.5);
    this.c.push(edge, arc, side);
    this.si.push(w[0], w[2], w[4], w[6]);
    this.sw.push(w[1], w[3], w[5], w[7]);
    return this.n++;
  }
  /** zf, zb: depth of front and back; place(x, y, z) -> point; weights(x, y, z) */
  shell(S, zf, zb, weights, { wall = true, push = null, place = null, edge = S.dist, soft = false } = {}) {
    const f = new Int32Array(S.W).fill(-1),
      b = new Int32Array(S.W).fill(-1),
      used = new Set(S.tri),
      U = (k) => (S.U ? [S.U[k * 2], S.U[k * 2 + 1]] : [S.V[k * 2], S.V[k * 2 + 1]]),
      at = (k, z, side) => {
        const x = S.V[k * 2],
          y = S.V[k * 2 + 1],
          q = place ? place(x, y, z) : [x, y, z];
        return this.v(...q, U(k), weights(x, y, z, k), edge[k], S.arc[k], side);
      };
    for (const k of used) {
      f[k] = at(k, zf[k], 1);
      b[k] = at(k, zb[k], -1);
      if (soft && S.dist[k] < S.step * 4) (this.near ||= new Set()).add(f[k]).add(b[k]);
    }
    const cnt = new Map();
    for (let t = 0; t < S.tri.length; t += 3) {
      const [p, q, r] = S.tri.slice(t, t + 3);
      this.i.push(f[p], f[q], f[r], b[p], b[r], b[q]);
      for (const [a, c] of [
        [p, q],
        [q, r],
        [r, p],
      ]) {
        const key = a < c ? a * S.W + c : c * S.W + a;
        cnt.set(key, cnt.has(key) ? null : [a, c]);
      }
    }
    for (const e of cnt.values()) {
      if (!e) continue;
      const [a, c] = e;
      if (S.O[a] && S.O[c]) {
        this.rims.push([f[a], f[c]], [b[c], b[a]]);
        continue;
      }
      for (const k of e) if (Math.abs(zf[k] - zb[k]) < 0.004) this.weld.push([f[k], b[k], S.nr[k * 2], S.nr[k * 2 + 1]]);
      if (!wall || Math.max(zf[a] - zb[a], zf[c] - zb[c]) < 0.006) continue;
      const n = 4,
        col = (k) => {
          const id = `${k}`;
          this.walls = this.walls || new Map();
          const m = this.walls;
          if (m.has(id)) return m.get(id);
          const out = [f[k]],
            way = (z) => Math.min(zf[k] - z, z - zb[k], 0.3) * 0.8;
          for (let i = 1; i < n; i++) {
            const z = lerp(zf[k], zb[k], i / n);
            let x = S.V[k * 2],
              y = S.V[k * 2 + 1];
            if (push) [x, y] = push(x, y, z, S.nr[k * 2], S.nr[k * 2 + 1]);
            out.push(
              this.v(
                ...(place ? place(x, y, z) : [x, y, z]),
                [U(k)[0] - S.nr[k * 2] * way(z), U(k)[1] - S.nr[k * 2 + 1] * way(z)],
                weights(x, y, z, k),
                edge === S.dist ? 0 : edge[k],
                S.arc[k],
                0,
              ),
            );
          }
          out.push(b[k]);
          m.set(id, out);
          return out;
        };
      const A = col(a),
        C2 = col(c);
      for (let i = 0; i < n; i++) this.i.push(A[i], A[i + 1], C2[i], C2[i], A[i + 1], C2[i + 1]);
    }
    this.walls = null;
  }
  /** A rolled hem along every open edge: cloth has a thickness, and its end is a line, not a cut. */
  roll(weights, r = 0.0065) {
    const next = new Map(),
      at = (k) => [this.p[k * 3], this.p[k * 3 + 1], this.p[k * 3 + 2]];
    for (const [a, c] of this.rims) next.set(a, c);
    const start = new Set(next.values()),
      heads = [...next.keys()].filter((k) => !start.has(k)),
      done = new Set(),
      M = 6;
    for (const h of [...heads, ...next.keys()]) {
      if (done.has(h)) continue;
      const L = [h];
      done.add(h);
      let k = next.get(h);
      while (k !== undefined && !done.has(k)) {
        L.push(k);
        done.add(k);
        k = next.get(k);
      }
      const ring = k === h && L.length > 3;
      if (L.length < 3) continue;
      let P = L.map(at);
      const n = L.length,
        pick = (i) => (ring ? (i + n) % n : clamp(i, 0, n - 1));
      // the cloth itself ends on a calm line too: depth more than outline, for the outline is the child's
      for (let t = 0; t < 14; t++)
        P = P.map((q, i) => (!ring && (!i || i === n - 1) ? q : q.map((v, d) => (d < 2 && t > 2 ? v : v * 0.5 + (P[pick(i - 1)][d] + P[pick(i + 1)][d]) * 0.25))));
      L.forEach((k, i) => {
        P[i].forEach((v, d) => (this.p[k * 3 + d] = v));
        const w = weights(...P[i]); // it has moved: other bones may carry it now
        for (let d = 0; d < 4; d++) {
          this.si[k * 4 + d] = w[d * 2];
          this.sw[k * 4 + d] = w[d * 2 + 1];
        }
      });
      const s = this.n,
        T = new THREE.Vector3(),
        N = new THREE.Vector3(),
        Bn = new THREE.Vector3();
      for (let i = 0; i < n; i++) {
        const a = P[pick(i - 1)],
          c = P[pick(i + 1)],
          v = L[i];
        T.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]).normalize();
        N.set(0.13, 0.31, 0.94).addScaledVector(T, -(0.13 * T.x + 0.31 * T.y + 0.94 * T.z)).normalize();
        Bn.crossVectors(T, N);
        const thin = ring ? 1 : Math.min(1, 0.35 + Math.min(i, n - 1 - i) * 0.3);
        for (let j = 0; j < M; j++) {
          const w = (j / M) * TAU,
            x = Math.cos(w) * r * thin,
            y = Math.sin(w) * r * thin;
          for (let d = 0; d < 3; d++) this.p.push(P[i][d] + N.getComponent(d) * x + Bn.getComponent(d) * y);
          this.uv.push(this.uv[v * 2], this.uv[v * 2 + 1]);
          this.c.push(0.004, this.c[v * 3 + 1], 2);
          for (let d = 0; d < 4; d++) {
            this.si.push(this.si[v * 4 + d]);
            this.sw.push(this.sw[v * 4 + d]);
          }
          this.n++;
        }
      }
      for (let i = 0; i < (ring ? n : n - 1); i++)
        for (let j = 0; j < M; j++) {
          const a = s + i * M + j,
            b = s + i * M + ((j + 1) % M),
            c = s + ((i + 1) % n) * M + j,
            d = s + ((i + 1) % n) * M + ((j + 1) % M);
          this.i.push(a, b, c, c, b, d);
        }
    }
    this.rims = [];
  }
  torus(R, r, y, z, w, u, tilt = 0.16) {
    const s = this.n;
    for (let j = 0; j <= 28; j++)
      for (let i = 0; i <= 8; i++) {
        const a = (j / 28) * TAU,
          b = (i / 8) * TAU,
          k = R + Math.cos(b) * r,
          x = Math.sin(a) * k,
          zz = Math.cos(a) * k;
        this.v(x, y + Math.sin(b) * r + zz * tilt, zz + z, u, w, 0.004, j * 0.02, 1);
      }
    for (let j = 0; j < 28; j++)
      for (let i = 0; i < 8; i++) {
        const q = s + j * 9 + i;
        this.i.push(q, q + 9, q + 1, q + 1, q + 9, q + 10);
      }
  }
  geometry() {
    const g = new THREE.BufferGeometry(),
      F = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', F(this.p, 3));
    g.setAttribute('uv', F(this.uv, 2));
    g.setAttribute('aCloth', F(this.c, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', F(this.sw, 4));
    g.setIndex(this.i);
    g.computeVertexNormals();
    const N = g.attributes.normal;
    for (const [a, b, x, y] of this.weld) {
      N.setXYZ(a, x, y, 0.05);
      N.setXYZ(b, x, y, -0.05);
    }
    if (this.near && this.near.size) {
      // round the seams the light runs on softly, however the cells lie there
      const nb = new Map([...this.near].map((k) => [k, new Set()])),
        A = N.array;
      for (let t = 0; t < this.i.length; t += 3)
        for (let e = 0; e < 3; e++) {
          const a = this.i[t + e],
            s = nb.get(a);
          if (s) s.add(this.i[t + ((e + 1) % 3)]).add(this.i[t + ((e + 2) % 3)]);
        }
      for (let t = 0; t < 5; t++) {
        const was = A.slice();
        for (const [k, s] of nb) {
          let x = was[k * 3],
            y = was[k * 3 + 1],
            z = was[k * 3 + 2];
          for (const q of s) {
            x += was[q * 3];
            y += was[q * 3 + 1];
            z += was[q * 3 + 2];
          }
          const l = Math.hypot(x, y, z) || 1;
          A[k * 3] = x / l;
          A[k * 3 + 1] = y / l;
          A[k * 3 + 2] = z / l;
        }
      }
    }
    for (let i = 0; i < N.count; i++) {
      const l = Math.hypot(N.getX(i), N.getY(i), N.getZ(i));
      if (!(l > 0.01)) N.setXYZ(i, 0, 0, this.c[i * 3 + 2] || 1);
    }
    return g;
  }
}
/** Outline to the square of the painting table (-1..1), the same way everywhere. */
export function fitOf(pts) {
  const b = boxOf(pts),
    k = 2 / Math.max(b.w, b.h, 0.02);
  return { k, cx: b.cx, cy: b.cy, to: (x, y) => [(x - b.cx) * k, (y - b.cy) * k], from: (x, y) => [x / k + b.cx, y / k + b.cy] };
}

const MARGIN = 0.011,
  CUFF = D.upper + D.fore + 0.008;
// Asked for thousands of points of every garment, and always the same body: measured once on a fine grid, then read between the points.
const DEPTHS = new Map();
function bodyDepth(x, y, sign) {
  const g = 0.006,
    a = Math.abs(x) / g,
    b = (y + 0.1) / g,
    i = Math.floor(a),
    j = Math.floor(b),
    u = a - i,
    v = b - j,
    at = (p, q) => {
      const k = (p * 512 + q) * 2 + (sign > 0 ? 1 : 0);
      let d = DEPTHS.get(k);
      if (d === undefined) DEPTHS.set(k, (d = depthAt(p * g, q * g - 0.1, sign)));
      return d;
    };
  if (j < 0) return 0;
  return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v);
}
function depthAt(x, y, sign) {
  // how far the body reaches to the front (or back) here, 0 beside it
  let z = 0.15;
  for (let i = 0; i < 14; i++) {
    const d = footed(x, y, sign * z);
    if (d < 0.0008) return z;
    z -= Math.max(d * 0.85, 0.002);
    if (z < 0) return 0;
  }
  return Math.max(z, 0);
}
const FEET = (x, y, z) => {
  const a = Math.abs(x) - D.legX - 0.008,
    q = Math.hypot(a / 0.055, (y - 0.044) / 0.05, (z - 0.034) / 0.082);
  return (q - 1) * 0.05;
};
const footed = (x, y, z) => (y < 0.13 ? Math.min(bodySolid(x, y, z), FEET(x, y, z)) : bodySolid(x, y, z));

const armDist = (x, y) => {
  const ax = Math.abs(x) - D.shoulder[0],
    ay = y - D.shoulder[1],
    t = ax * D.armDir[0] + ay * D.armDir[1];
  return [Math.abs(-ax * D.armDir[1] + ay * D.armDir[0]), t];
};

// ------------------------------------------------------------------ worn round the body: dress, skirt, top, trousers, shoes
function bodyCloth(pts, M, info, layer = 0) {
  const MARGIN = 0.011 + layer * 0.008; // what is worn on top lies further out
  const b = boxOf(pts),
    cut = legsOf(pts),
    ins = insideOf(pts),
    shoes = b.y1 < 0.2,
    split = cut !== null || shoes || b.y1 < 0.34;
  // how far a sleeve reaches above and below the arm; cloth that hangs on from the arm to the hem is no sleeve but a wide coat
  const REACH = 0.21,
    tubes = [-1, 1].map((s) =>
      Array.from({ length: 19 }, (_, i) => {
        const [px, py] = armPoint(s, i * 0.025),
          far = (k) => {
            let u = 0,
              last = 0;
            for (; u < REACH + 0.01; u += 0.01)
              if (ins(px - s * D.armDir[1] * u * k, py + D.armDir[0] * u * k)) last = u;
              else if (u - last > 0.03) break;
            return last;
          };
        return Math.max(far(1), far(-1));
      }),
    ),
    tube = (x, t) => tubes[x > 0 ? 1 : 0][Math.round(clamp(t / 0.45) * 18)],
    sleeved = (x, t) => {
      let m = 0;
      for (let k = -2; k <= 2; k++) m += tube(x, t + k * 0.025) < REACH - 0.015 ? 0.2 : 0;
      return smooth((t - 0.05) / 0.07) * m;
    };
  // the side of a skirt passes close below the arm too; only cloth that reaches from the arm to here without a gap is a sleeve
  const fromArm = (x, y, t, n) => {
    const [ax, ay] = armPoint(Math.sign(x), t);
    let air = 0;
    for (let i = 1; i < 8; i++) if (!ins(lerp(ax, x, i / 8) - n[0] * 0.014, lerp(ay, y, i / 8) - n[1] * 0.014)) air++;
    return air < 2;
  };
  const open = (p, n) => {
    const [x, y] = p,
      [da, t] = armDist(x, y),
      ax = Math.abs(x);
    if (
      y > 0.3 &&
      t > 0.035 &&
      da < (t > 0.12 ? Math.max(0.056, sleeved(x, t) * 0.115) : 0.056) &&
      n[0] * Math.sign(x) * D.armDir[0] + n[1] * D.armDir[1] > 0.55 &&
      fromArm(x, y, t, n)
    )
      return true; // sleeve or arm hole
    if (y > 0.72 && ax < 0.085 && n[1] > -0.2) return true; // neck
    if (split)
      return (
        (y < (cut ?? b.y1) + 0.02 && n[1] < -0.55 && Math.abs(ax - 0.07) < 0.13 && (shoes ? y > 0.1 : y < b.y0 + Math.max(0.12, ((cut ?? b.y1) - b.y0) * 0.5))) ||
        (shoes && n[1] > 0.4) ||
        (n[1] > 0.45 && y < 0.7 && y > (cut ?? 0) && ax < 0.17)
      );
    if (n[1] < -0.42 && y < b.y0 + Math.max(0.07, b.h * 0.3)) return true; // hem
    return n[1] > 0.45 && y < 0.7 && ax < 0.13; // waist
  };
  const S = sheet(pts, 76, open),
    z0 = S.puff(),
    zf = new Float32Array(S.W),
    zb = new Float32Array(S.W),
    hem = b.y0;
  let wide = 0;
  if (cut !== null) {
    // trousers: a narrow gap between the legs closes, so that each leg is wrapped all round
    const gap = Array.from({ length: 41 }, (_, i) => {
      const y = lerp(b.y0, cut, i / 40);
      let g = 0;
      while (g < 0.09 && !ins(g, y) && !ins(-g, y)) g += 0.002;
      return g;
    });
    S.U = S.V.slice();
    for (let k = 0; k < S.W; k++) {
      const x = S.V[k * 2],
        y = S.V[k * 2 + 1],
        ax = Math.abs(x),
        g = gap[Math.round(clamp((y - b.y0) / (cut - b.y0)) * 40)];
      if (y < cut + 0.01 && g < 0.055 && ax < 0.1) S.V[k * 2] = Math.sign(x) * (Math.max(0, ax - g) * (0.1 / (0.1 - g)) + 0.001);
    }
  }
  // a sleeve drawn over the hand ends at the wrist: a child waves, points and holds things with its hands
  for (const s of [-1, 1]) {
    let end = 0;
    for (const [x, y] of S.P) {
      const [da, t] = armDist(x, y);
      if (x * s > 0 && da < 0.17 && t > end && sleeved(x, t) > 0.5) end = t;
    }
    if (end < CUFF + 0.01) continue;
    S.U = S.U || S.V.slice();
    for (let k = 0; k < S.W; k++) {
      const x = S.V[k * 2],
        y = S.V[k * 2 + 1],
        [da, t] = armDist(x, y);
      if (x * s <= 0 || t < 0.16 || da > 0.24) continue;
      const by = ((CUFF - 0.16) / (end - 0.16) - 1) * (t - 0.16) * sleeved(x, t);
      S.V[k * 2] += s * D.armDir[0] * by;
      S.V[k * 2 + 1] += D.armDir[1] * by;
    }
  }
  // the lower part of a skirt goes round evenly, however jagged its sides are
  const loose = split ? 0 : clamp((0.5 - hem) / 0.3);
  const R = rows(pts, b, 40),
    W2 = R.L.map((l, i) => {
      let m = 0,
        c = 0;
      for (let k = -3; k <= 3; k++) {
        const q = clamp(i + k, 0, 40);
        m += (R.R[q] - R.L[q]) / 2;
        c++;
      }
      return m / c;
    }),
    hw = (y) => {
      const f = clamp((y - b.y0) / (b.h || 1)) * 40,
        i = Math.min(39, Math.floor(f));
      return lerp(W2[i], W2[i + 1], f - i);
    };
  for (const k of new Set(S.tri)) {
    const x = S.V[k * 2],
      y = S.V[k * 2 + 1],
      sk = loose * smooth((0.5 - y) / 0.16),
      e = smooth(S.dist[k] / 0.03),
      z = Math.min(z0[k] * lerp(0.86, 0.92, sk), 0.42),
      fold = sk * 0.026 * Math.min(1, z / 0.06) * (0.25 + 0.75 * smooth((0.5 - y) / 0.35)),
      turn = Math.atan2(x, z0[k] + 0.02),
      wave = (a) => 0.72 * Math.cos(turn * 9 + a) + 0.28 * Math.cos(turn * 15 + a * 2.3 + 1);
    const bf = bodyDepth(x, y, 1),
      bb = bodyDepth(x, y, -1),
      m = MARGIN * lerp(0.45, 1, S.O[k] || S.I[k] ? 1 : e) + 0.012 * sk;
    zf[k] = Math.max(z + fold * wave(0), bf ? bf + m : 0);
    zb[k] = -Math.max(z * 0.96 + fold * wave(1.6), bb ? bb + m : 0);
    wide = Math.max(wide, sk > 0.3 ? z : 0);
  }
  const back = zb.map((v) => -v);
  S.soften(zf, 2);
  S.soften(back, 2);
  for (let k = 0; k < S.W; k++) {
    const groove = cut === null ? 1 : lerp(1, lerp(0.34, 1, smooth(Math.abs(S.V[k * 2]) / 0.032)), smooth((cut - S.V[k * 2 + 1]) / 0.06)); // two legs, not a skirt
    zf[k] *= groove;
    zb[k] = -back[k] * groove;
  }
  const push = (x, y, z, nx, ny) => {
    const x0 = x;
    for (let i = 0; i < 9; i++) {
      const d = footed(x, y, z);
      if (d > MARGIN) break;
      const [da, t] = armDist(x, y);
      if (t > 0.05 && da < 0.05) break;
      x += nx * (MARGIN - d + 0.002);
      y += Math.max(0, ny) * (MARGIN - d + 0.002) * 0.7;
    }
    if (split && x * x0 <= 0) x = Math.sign(x0) * 0.0008;
    return [x, y];
  };
  const mid = (0.48 + hem) / 2;
  const weights = (x, y, z) => {
    const w = new Float32Array(AT.hR + 1),
      base = bodyWeights(cut === null ? x : x + Math.sign(x) * 0.045 * smooth((cut + 0.01 - y) / 0.05), y, 0, 1.25),
      [da, t] = armDist(x, y),
      keep = Math.max(smooth((0.115 - da) / 0.07), sleeved(x, t)); // a wide cuff goes with the hand, however far it stands off
    let lost = 0;
    for (let i = 0; i < 8; i += 2) {
      let v = base[i + 1];
      const n = base[i];
      if (n >= B.armL && n <= B.foreR) {
        lost += v * (1 - keep);
        v *= keep;
      }
      w[n] += v;
    }
    w[y > 0.55 ? B.chest : B.hips] += lost;
    if (!split && y < 0.53) {
      // from the hips down the skirt is carried by its own ring of bones
      const s = smooth((0.53 - y) / 0.13);
      let arm = 0;
      for (let i = B.armL; i <= B.foreR; i++) arm += w[i];
      const free = (1 - arm) * s;
      for (let i = 0; i < BONES.length; i++) if (i < B.armL || i > B.foreR) w[i] *= 1 - s;
      for (let i = B.legL; i <= B.footR; i++) {
        w[B.hips] += w[i];
        w[i] = 0;
      }
      const a = ((Math.atan2(x, z || 1e-4) / TAU + 1) % 1) * NCOL,
        j = Math.floor(a) % NCOL,
        f = smooth(a - Math.floor(a)),
        low = smooth((mid + 0.07 - y) / 0.14);
      for (const [c, q] of [
        [j, 1 - f],
        [(j + 1) % NCOL, f],
      ]) {
        w[AT['sa' + c]] += free * q * (1 - low);
        w[AT['sb' + c]] += free * q * low;
      }
    }
    return four(w);
  };
  M.shell(S, zf, zb, weights, { push, soft: true, edge: S.hem, place: (x, y, z) => [x, y > 0.765 ? 0.765 + (y - 0.765) * 0.25 : y, z] });
  M.roll(weights);
  if (!split) {
    info.skirt = { hem, mid, hw, wide: Math.max(wide, 0.12) };
    let reach = 0;
    for (let y = Math.max(hem, 0.36); y < 0.62; y += 0.03) reach = Math.max(reach, hw(y));
    info.reach = reach;
  }
  let sleeve = 0;
  for (const s of [1, -1])
    for (const t of [0.1, 0.16, 0.22]) {
      const p = armPoint(s, t);
      if (ins(p[0], p[1])) sleeve++;
    }
  info.sleeves = sleeve;
  let under = 0;
  for (const s of [1, -1]) if (ins(s * 0.3, 0.48)) under++;
  info.tent = under;
  info.legs = shoes ? 0.34 : cut;
  info.bones = weights;
}

// ------------------------------------------------------------------ what is worn underneath is tucked in
/** The room inside a garment in the rest pose. is(x, y, z, gap, outwards x, y): is this point inside, and not nearer to the cloth than gap? */
function roomIn(geo) {
  const g = 0.006,
    P = geo.attributes.position.array,
    I = geo.index.array;
  let x0 = 9,
    y0 = 9,
    x1 = -9,
    y1 = -9;
  for (let i = 0; i < P.length; i += 3) {
    x0 = Math.min(x0, P[i]);
    x1 = Math.max(x1, P[i]);
    y0 = Math.min(y0, P[i + 1]);
    y1 = Math.max(y1, P[i + 1]);
  }
  const nx = Math.ceil((x1 - x0) / g) + 2,
    ny = Math.ceil((y1 - y0) / g) + 2,
    F = new Float32Array(nx * ny).fill(-9),
    K = new Float32Array(nx * ny).fill(9),
    near = new Uint32Array(nx * ny * 2); // the point of the cloth that is nearest there, in front and behind
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3,
      b = I[t + 1] * 3,
      c = I[t + 2] * 3,
      ax = (P[a] - x0) / g,
      ay = (P[a + 1] - y0) / g,
      bx = (P[b] - x0) / g,
      by = (P[b + 1] - y0) / g,
      cx = (P[c] - x0) / g,
      cy = (P[c + 1] - y0) / g,
      det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(det) < 1e-9) continue;
    for (let j = Math.ceil(Math.min(ay, by, cy)); j <= Math.max(ay, by, cy); j++)
      for (let i = Math.ceil(Math.min(ax, bx, cx)); i <= Math.max(ax, bx, cx); i++) {
        const u = ((by - cy) * (i - cx) + (cx - bx) * (j - cy)) / det,
          v = ((cy - ay) * (i - cx) + (ax - cx) * (j - cy)) / det,
          w = 1 - u - v;
        if (u < -1e-3 || v < -1e-3 || w < -1e-3) continue;
        const z = u * P[a + 2] + v * P[b + 2] + w * P[c + 2],
          k = j * nx + i;
        if (z > F[k]) {
          F[k] = z;
          near[k * 2] = I[t + (u > v && u > w ? 0 : v > w ? 1 : 2)];
        }
        if (z < K[k]) {
          K[k] = z;
          near[k * 2 + 1] = I[t + (u > v && u > w ? 0 : v > w ? 1 : 2)];
        }
      }
  }
  const at = (x, y) => {
    const i = Math.round((x - x0) / g),
      j = Math.round((y - y0) / g);
    return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i;
  };
  const si = geo.attributes.skinIndex.array,
    sw = geo.attributes.skinWeight.array;
  return {
    is(x, y, z, gap, ox, oy) {
      const k = at(x, y);
      if (k < 0 || F[k] - gap < z || K[k] + gap > z) return false;
      const q = at(x + ox * gap, y + oy * gap);
      return q >= 0 && F[q] > -9;
    },
    front(x, y) {
      const k = at(x, y);
      return k < 0 ? -9 : F[k];
    },
    /** The bones of the cloth right over this point, or null where a skirt swings of its own. */
    bones(x, y, z) {
      const k = at(x, y);
      if (k < 0 || F[k] < -8) return null;
      const n = near[k * 2 + (F[k] - z < z - K[k] ? 0 : 1)] * 4,
        w = [];
      for (let d = 0; d < 4; d++) {
        if (sw[n + d] > 0 && si[n + d] >= BONES.length) return null;
        w.push(si[n + d], sw[n + d]);
      }
      return w;
    },
  };
}
/** Clothes of the body from the innermost to the outermost (a cape last), as wearCloth made them. Where an outer one goes round the same part of the child, the inner one is
    drawn in until it lies inside; everywhere else it stays as it was drawn. Always worked out from the drawn form, so the way here does not matter. */
export function tuckIn(list) {
  const rooms = [];
  for (let n = list.length - 1; n >= 0; n--) {
    const { mesh, info } = list[n],
      geo = mesh.geometry,
      A = geo.attributes,
      P = A.position.array,
      N = A.normal.array,
      si = A.skinIndex.array,
      sw = A.skinWeight.array,
      raw = geo.userData.drawn;
    if (raw) {
      P.set(raw.P);
      N.set(raw.N);
      si.set(raw.si);
      sw.set(raw.sw);
    }
    const kept = raw || { P: P.slice(), N: N.slice(), si: si.slice(), sw: sw.slice() },
      moved = new Uint8Array(P.length / 3),
      by = [],
      sleeves = info.box.y1 > 0.68; // wide trousers touch the hands, but they are not worn on the arms
    let some = false;
    for (const o of rooms)
      for (let i = 0; i < moved.length; i++) {
        const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
        let arm = 0;
        if (sleeves) for (let d = 0; d < 4; d++) if (kept.si[i * 4 + d] >= B.armL && kept.si[i * 4 + d] <= B.foreR) arm += kept.sw[i * 4 + d];
        const q = drawnIn(p, o, arm > 0.5, info);
        if (!q) continue;
        P.set(q, i * 3);
        moved[i] = 1;
        by[i] = o;
        some = true;
      }
    if (some) {
      geo.userData.drawn = kept;
      for (let i = 0; i < moved.length; i++) {
        if (!moved[i]) continue;
        const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]],
          w = by[i].bones(...p) || info.bones(...p); // it has moved: it goes with what lies over it now
        for (let d = 0; d < 4; d++) {
          si[i * 4 + d] = w[d * 2];
          sw[i * 4 + d] = w[d * 2 + 1];
        }
      }
      geo.computeVertexNormals();
      for (let i = 0; i < moved.length; i++) if (!moved[i]) for (let d = 0; d < 3; d++) N[i * 3 + d] = kept.N[i * 3 + d];
    }
    if (some || raw) for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) A[k].needsUpdate = true;
    if (!some) delete geo.userData.drawn;
    if (n) rooms.push({ ...roomIn(geo), info });
  }
}
/** Where a point has to go to lie inside the garment o, or null: it does already, or nothing covers it there. */
function drawnIn([x, y, z], o, arm, info) {
  if (o.info.cape) {
    // a cape covers the back only: what stands out behind is pressed flat under it. For a skirt the cape makes room by itself.
    if (arm || o.front(x, y) < -8 || (info.skirt && y < 0.53)) return null;
    const q = Math.min(o.info.cape.depth(x, y) + 0.018, -bodyDepth(x, y, -1) - 0.009);
    return z < q ? [x, y, q] : null;
  }
  const ways = [];
  if (arm) {
    const s = Math.sign(x) || 1,
      t = Math.max(0, armDist(x, y)[1]);
    ways.push([armPoint(s, t), D.armDir[0] * s, D.armDir[1]]);
  } else {
    if (y < 0.36 && (info.legs !== null || o.info.legs !== null)) ways.push([[(Math.sign(x) || 1) * D.legX, y, 0], 0, 1]);
    ways.push([[0, y, 0], 0, 1]);
  }
  // Deep inside it may even sink into the doll. Near an edge of what is worn on top, and where legs show when a skirt flies up, it stays outside of the skin.
  const deep = !arm && y > 0.42 && o.is(0, y + 0.05, 0, 0, 0, 0) && o.is(0, y - 0.05, 0, 0, 0, 0),
    // a skirt swings: further down there is more air between it and what is worn below
    gap = (deep ? 0.02 : 0.008) + (o.info.skirt && !arm ? clamp((0.5 - y) * 0.12, 0, 0.045) : 0);
  for (const [c, ax, ay] of ways) {
    const dx = x - c[0],
      dy = y - c[1],
      r = Math.hypot(dx, dy, z),
      f = Math.hypot(dx, dy) || 1,
      ox = dx / f,
      oy = dy / f;
    // the hem of what is worn on top is a line, the points are not: what lies just beyond it is drawn in with the rest
    for (const by of [0, 0.012, -0.012]) {
      for (let d = 0; d < r; d += 0.003) {
        const k = 1 - d / r,
          px = c[0] + dx * k,
          py = c[1] + dy * k,
          pz = z * k,
          qx = px + ax * by,
          qy = py + ay * by;
        if (o.is(qx, qy, pz, gap, ox, oy)) return d ? [px, py, pz] : null;
        if (deep) continue;
        const off = footed(px, py, pz);
        if ((off < 0.017 && y < 0.28 && o.is(qx, qy, pz, 0.026, ox, oy)) || (off < (y < 0.42 ? 0.005 : 0.011) && o.is(qx, qy, pz, 0.005, ox, oy))) return d ? [px, py, pz] : null;
        if (off < 0.003 && y < 0.3) break; // the skin comes first: here nothing goes round it
      }
    }
  }
  return null;
}

// ------------------------------------------------------------------ a sign: lies on whatever is outermost there and goes with it
/** The outer surface of clothes in the rest pose, as a small height map: (x, y) -> [height, weights of the cloth there] or null. */
function surfaceOf(under, b, sg) {
  const g = 0.006,
    x0 = b.x0 - 0.02,
    y0 = b.y0 - 0.02,
    nx = Math.ceil((b.w + 0.04) / g) + 1,
    ny = Math.ceil((b.h + 0.04) / g) + 1,
    Z = new Float32Array(nx * ny).fill(-9),
    hit = Array(nx * ny);
  for (const geo of under) {
    const P = geo.attributes.position.array,
      I = geo.index.array;
    for (let t = 0; t < I.length; t += 3) {
      const [a, c, e] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3],
        ax = P[a],
        ay = P[a + 1],
        bx = P[c],
        by = P[c + 1],
        cx = P[e],
        cy = P[e + 1];
      const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - x0) / g)),
        i1 = Math.min(nx - 1, Math.floor((Math.max(ax, bx, cx) - x0) / g)),
        j0 = Math.max(0, Math.ceil((Math.min(ay, by, cy) - y0) / g)),
        j1 = Math.min(ny - 1, Math.floor((Math.max(ay, by, cy) - y0) / g)),
        det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (i0 > i1 || j0 > j1 || Math.abs(det) < 1e-12) continue;
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const x = x0 + i * g,
            y = y0 + j * g,
            u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / det,
            v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / det,
            w = 1 - u - v;
          if (u < -1e-3 || v < -1e-3 || w < -1e-3) continue;
          const z = (u * P[a + 2] + v * P[c + 2] + w * P[e + 2]) * sg,
            k = j * nx + i;
          if (z > Z[k]) {
            Z[k] = z;
            hit[k] = [geo, a / 3, u, c / 3, v, e / 3, w];
          }
        }
    }
  }
  return (x, y) => {
    const k = Math.round((y - y0) / g) * nx + Math.round((x - x0) / g),
      h = hit[k];
    if (!h) return null;
    const w = new Float32Array(AT.hR + 1),
      si = h[0].attributes.skinIndex.array,
      sw = h[0].attributes.skinWeight.array;
    for (let q = 1; q < 7; q += 2) for (let n = 0; n < 4; n++) w[si[h[q] * 4 + n]] += sw[h[q] * 4 + n] * Math.max(0, h[q + 1]);
    return [Z[k], four(w)];
  };
}
function signCloth(pts, M, info, under, back) {
  const S = sheet(pts, 36, () => false),
    b = S.box,
    sg = back ? -1 : 1,
    worn = surfaceOf(under, b, sg),
    puff = S.puff(),
    used = [...new Set(S.tri)],
    is = new Uint8Array(S.W),
    low = new Float32Array(S.W).fill(-9),
    z = new Float32Array(S.W).fill(-9),
    W = Array(S.W),
    near = [1, -1, S.nx, -S.nx],
    leg = b.y1 < 0.45 && Math.abs(b.cx) > 0.025 ? Math.sign(b.cx) : 0; // on one leg it stays with that leg
  for (const k of used) {
    is[k] = 1;
    const x = S.V[k * 2],
      y = S.V[k * 2 + 1],
      skin = bodyDepth(x, y, sg),
      c = worn(x, y);
    if (skin > 0 && !(c && c[0] > skin - 0.004)) W[k] = bodyWeights(leg ? leg * Math.max(0.05, x * leg) : x, y, skin * sg, 1.25);
    else if (c) W[k] = c[1];
    else continue;
    z[k] = low[k] = Math.max(skin, c ? c[0] : 0);
  }
  if (!used.some((k) => W[k]))
    for (const k of used) {
      z[k] = low[k] = 0.06;
      W[k] = bodyWeights(S.V[k * 2], S.V[k * 2 + 1], 0, 1.25);
    }
  // beyond the edge of the body it goes on as the last bit of cloth does
  for (let more = true; more; ) {
    more = false;
    for (const k of used) {
      if (W[k]) continue;
      const n = near.map((o) => k + o).filter((q) => is[q] && W[q] && z[q] > -8);
      if (!n.length) continue;
      const q = n.reduce((a, c) => (z[a] > z[c] ? a : c));
      z[k] = z[q] - S.step * 0.25;
      W[k] = W[q];
      more = true;
    }
    if (!more)
      for (const k of used)
        if (!W[k]) {
          const q = used.find((c) => W[c]);
          z[k] = z[q];
          W[k] = W[q];
        }
  }
  // drawn tight over hollows, never below what it lies on
  for (let i = 0; i < 40; i++)
    for (const k of used) {
      let s = 0,
        c = 0;
      for (const o of near)
        if (is[k + o]) {
          s += z[k + o];
          c++;
        }
      if (c) z[k] = Math.max(low[k], s / c);
    }
  // from one cloth to the next it changes over softly, so that the outline keeps its shape
  for (let i = 0; i < 8; i++) {
    const was = W.slice();
    for (const k of used) {
      const w = new Float32Array(AT.hR + 1);
      for (const [q, much] of [[k, 2], ...near.map((o) => [k + o, 1])]) if (is[q]) for (let n = 0; n < 8; n += 2) w[was[q][n]] += was[q][n + 1] * much;
      W[k] = four(w);
    }
  }
  const out = new Float32Array(S.W),
    inn = new Float32Array(S.W);
  for (const k of used) {
    inn[k] = sg * (z[k] + 0.002);
    out[k] = sg * (z[k] + 0.011 + Math.min(puff[k] * 0.16, 0.006));
  }
  M.shell(S, back ? inn : out, back ? out : inn, (x, y, q, k) => W[k]);
  info.top = Math.max(...used.map((k) => z[k])) * sg;
}

// ------------------------------------------------------------------ a cape: hangs from the shoulders behind the back
function capeCloth(pts, M, info) {
  const b = boxOf(pts),
    up = b.y1 < 0.72 ? 0.755 - b.y1 : 0,
    S = sheet(pts, 58, () => true),
    z = new Float32Array(S.W),
    top = 0.73,
    hem = Math.max(b.y0 + up, 0.02),
    half = Math.max(b.w / 2, 0.06),
    cx = Math.abs(b.cx) < 0.1 ? b.cx : 0;
  const depth = (x, y) => {
    const d = clamp((top - y) / 0.7),
      u = x - cx,
      near = smooth((y - 0.56) / 0.16) * smooth((0.86 - y) / 0.06);
    return (
      -(0.104 + 0.05 * d) +
      near * clamp(u * u * 2.0, 0, 0.05) +
      d * 0.017 * Math.cos(u * 34) -
      0.11 * smooth((y - 0.78) / 0.07) +
      (1 - near) * clamp(u * u * 0.5, 0, 0.06)
    );
  };
  for (const k of new Set(S.tri)) z[k] = depth(S.V[k * 2], S.V[k * 2 + 1] + up);
  const zb = z.map((v) => v - 0.007),
    spanX = Math.min(half * 0.72, 0.26),
    rowY = (r) => lerp(top, hem, r / (CR - 1));
  const weights = (x, y) => {
    const w = new Float32Array(AT.hR + 1),
      yy = Math.min(y, 2),
      hang = smooth((top + 0.01 - yy) / 0.07);
    w[B.chest] = 1 - hang;
    const a = clamp((x - cx + spanX) / (2 * spanX)) * (CC - 1),
      c = Math.min(CC - 2, Math.floor(a)),
      f = a - c,
      r = clamp((top - yy) / (top - hem || 1)) * (CR - 1) - 0.5,
      r0 = clamp(Math.floor(r), 0, CR - 2),
      g = clamp(r - r0) * (r > 0 ? 1 : 0),
      r1 = Math.min(CR - 2, r0 + 1);
    for (const [q, m] of [
      [c, 1 - f],
      [c + 1, f],
    ])
      for (const [e, n] of [
        [r0, 1 - g],
        [r1, g],
      ])
        w[AT['c' + q + e]] += hang * m * n;
    return four(w);
  };
  M.shell(S, z, zb, weights, { wall: true, place: (x, y, q) => [x, y + up, q] }); // the thin edge is closed, so cloth has a thickness
  M.torus(0.064, 0.0125, 0.752, -0.002, [B.chest, 1, 0, 0, 0, 0, 0, 0], [cx, b.y1 - b.h * 0.1]);
  info.cape = { cols: Array.from({ length: CC }, (_, c) => cx + ((c / (CC - 1)) * 2 - 1) * spanX), rowY: Array.from({ length: CR }, (_, r) => rowY(r)), depth };
}
function wingCloth(pts, M, info) {
  let b = boxOf(pts);
  const one = b.x0 > -0.03 || b.x1 < 0.03 || Math.abs(b.cx) > b.w * 0.32,
    list = one ? [pts, pts.map(([x, y]) => [-x, y])] : [pts];
  info.wings = true;
  const lift = b.cy < 0.4 ? 0.6 - b.cy : b.cy > 1 ? 0.8 - b.cy : 0;
  list.forEach((p) => {
    const S = sheet(p, 32, () => false),
      z = S.puff(),
      zf = new Float32Array(S.W),
      zb = new Float32Array(S.W);
    for (let k = 0; k < S.W; k++) {
      const t = Math.min(z[k] * 0.32, 0.022),
        x = Math.abs(S.V[k * 2]),
        base = -0.112 - x * 0.06;
      zf[k] = base + t;
      zb[k] = base - t;
    }
    M.shell(
      S,
      zf,
      zb,
      (x) => {
        const s = (one ? S.box.cx : x) >= 0 ? 'L' : 'R',
          k = smooth((Math.abs(x) - 0.12) / 0.24),
          m = one ? 1 : smooth(Math.abs(x) / 0.035);
        return [AT['w' + s], m * (1 - k), AT['v' + s], m * k, B.chest, 1 - m, 0, 0];
      },
      { wall: false, place: (x, y, q) => [x, y + lift, q] },
    );
  });
}
const SKULL = [1.0, 0.212, 0.212]; // hair is pressed flat under a hat (see the vertex shader of the doll)
function hatCloth(pts, M, info) {
  const b = boxOf(pts),
    kind = headKind(pts),
    ring = kind === 'crown',
    over = b.w >= 0.36, // only what goes over the whole head presses the hair flat
    R = rows(pts, b, 40),
    HEADW = () => [B.head, 1, 0, 0, 0, 0, 0, 0];
  if (kind === 'clip') return clipCloth(pts, M);
  const calmed = (A, n) => {
    let q = A.slice();
    for (let t = 0; t < n; t++) q = q.map((v, i) => (q[Math.max(0, i - 1)] + 2 * v + q[Math.min(40, i + 1)]) / 4);
    return q;
  };
  const L = calmed(R.L, ring ? 1 : 5),
    Rr = calmed(R.R, ring ? 1 : 5),
    at = (A, y) => {
      const f = clamp((y - b.y0) / (b.h || 1)) * 40,
        i = Math.min(39, Math.floor(f));
      return lerp(A[i], A[i + 1], f - i);
    },
    half = (y) => (at(Rr, y) - at(L, y)) / 2;
  let mid = 0,
    rim = 0;
  for (let i = 0; i <= 40; i++) mid += (L[i] + Rr[i]) / 82;
  const dx = Math.abs(mid) < 0.09 ? -mid : 0;
  if (ring) {
    for (let i = 0; i < 8; i++) rim = Math.max(rim, (Rr[i] - L[i]) / 2);
    const S = sheet(pts, 40, (p, m) => (m[1] < -0.35 && p[1] < b.y0 + b.h * 0.4) || m[1] > 0.2),
      F = 1.12,
      r0 = clamp(rim, 0.1, 0.27),
      sit = r0 >= HAIR[3] ? 1.05 : HAIR[1] + HAIR[4] * Math.sqrt(1 - (r0 / HAIR[3]) ** 2) - 0.05,
      y0 = Math.max(sit, Math.min(b.y0, sit + 0.02));
    let low = b.y1;
    {
      const top = Array(41).fill(-9);
      for (const [x, y] of evenly(pts, 700)) {
        const k = Math.round(((x - b.x0) / b.w) * 40);
        top[k] = Math.max(top[k], y);
      }
      for (let k = 4; k < 37; k++) if (top[k] > -9) low = Math.min(low, top[k]);
    }
    const one = new Float32Array(S.W).fill(1),
      minus = one.map((v) => -v);
    for (const inner of [0, 0.011])
      M.shell(S, one, minus, HEADW, {
        edge: S.hem,
        place: (x, y, z) => {
          let hw = half(y),
            c = at(L, y) + hw;
          if (hw < b.w * 0.38) {
            hw = b.w / 2;
            c = b.cx;
          }
          const u = clamp((x - c) / hw, -1, 1),
            a = Math.abs(z) > 0.999 ? (z > 0 ? u * F : PI - u * F) : Math.sign(u) * lerp(F, PI - F, (1 - z) / 2),
            k = r0 + (y - b.y0) * 0.16 - inner;
          return [Math.sin(a) * k + dx + mid, (Math.abs(z) > 0.999 ? y : Math.min(y, low)) - b.y0 + y0, Math.cos(a) * k + HAIR[2]];
        },
      });
    info.hat = { ring, top: y0 + b.h, flat: 9 };
    return;
  }
  // it sits where its rim meets the head, and never sinks in so far that the head looks out at the top
  for (let i = 2; i < 12; i++) rim += (Rr[i] - L[i]) / 20;
  let y0 = Math.max(1.03, Math.min(b.y0, 1.07));
  const S = sheet(pts, 40, (p, m) => m[1] < -0.35 && p[1] < b.y0 + b.h * 0.4);
  for (let t = 0; t < 30; t++) {
    let hit = 0;
    for (let i = 1; i <= 40; i++) {
      const y = y0 + (i / 40) * b.h,
        q = 1 - ((y - SKULL[0]) / SKULL[2]) ** 2;
      if (q > 0) hit = Math.max(hit, SKULL[1] * Math.sqrt(q) - (Rr[i] - L[i]) / 2 + 0.004);
    }
    if (hit <= 0) break;
    y0 += 0.007;
  }
  y0 = over ? Math.min(y0, 1.195) : HAIR[1] + HAIR[4] * Math.sqrt(1 - Math.min(1, b.w / 2 / HAIR[3]) ** 2) - 0.035;
  const dy = y0 - b.y0,
    zf = new Float32Array(S.W),
    two = peaks(pts) === 2 ? S.puff() : null;
  for (const k of new Set(S.tri)) {
    const x = S.V[k * 2],
      y = S.V[k * 2 + 1],
      hw = half(y),
      u = clamp((x - at(L, y) - hw) / (hw || 1), -1, 1);
    zf[k] = Math.min(hw * 0.97 * Math.sqrt(1 - u * u), 0.3);
    if (two && y > b.y0 + b.h * 0.45) zf[k] = lerp(zf[k], two[k], smooth((y - b.y0 - b.h * 0.45) / (b.h * 0.15)));
  }
  S.soften(zf, 1);
  M.shell(
    S,
    zf,
    zf.map((v) => -v),
    HEADW,
    { edge: S.hem, place: (x, y, z) => [x + dx, y + dy, z + HAIR[2]] },
  );
  info.hat = { ring, top: y0 + b.h, flat: over ? y0 : 9 };
}
/** A bow or a star in the hair. Drawn beside the head it is moved in until it holds on. */
function clipCloth(pts, M) {
  const S = sheet(pts, 30, () => false),
    b = S.box,
    fat = S.puff(),
    rx = b.cx / HAIR[3],
    ry = (b.cy - HAIR[1]) / HAIR[4],
    far = Math.hypot(rx, ry) || 1,
    most = 0.92 + (Math.min(b.w, b.h) / HAIR[3]) * 0.22,
    k = Math.min(1, most / far),
    dx = b.cx * (k - 1),
    dy = (b.cy - HAIR[1]) * (k - 1),
    z0 = HAIR[2] + HAIR[5] * Math.sqrt(Math.max(0.06, 1 - Math.min(1, far * k) ** 2)) + 0.012,
    zf = fat.map((v) => Math.min(v * 0.7, 0.032));
  M.shell(
    S,
    zf,
    zf.map((v) => -v),
    () => [B.head, 1, 0, 0, 0, 0, 0, 0],
    { wall: false, place: (x, y, z) => [x + dx, y + dy, z + z0] },
  );
}
function maskCloth(pts, M) {
  const S = sheet(pts, 36, () => true),
    z = new Float32Array(S.W); // lies on the face, with room for the nose
  const face = (x, y) =>
    0.2 * Math.sqrt(Math.max(0.05, 1 - (x / 0.225) ** 2 - ((y - 0.95) / 0.3) ** 2)) + 0.022 + 0.018 * Math.exp(-((x / 0.035) ** 2) - ((y - 0.905) / 0.035) ** 2);
  for (const k of new Set(S.tri)) z[k] = face(S.V[k * 2], S.V[k * 2 + 1]);
  M.shell(
    S,
    z,
    z.map((v) => v - 0.012),
    () => [B.head, 1, 0, 0, 0, 0, 0, 0],
  );
}
function handCloth(pts, M, info, side) {
  const S = sheet(pts, 32, () => false),
    z = S.puff(),
    b = S.box,
    kind = kindOf('hand', pts),
    H = HANDS[side],
    bone = AT['h' + side],
    fat = kind === 'shield' ? 0.3 : 0.75,
    most = kind === 'shield' ? 0.032 : 0.03;
  info.hand = kind;
  info.side = side;
  let gx, gy;
  if (kind === 'shield') {
    gx = b.cx;
    gy = b.cy;
  } else {
    gy = b.y0 + Math.min(0.05, b.h * 0.2);
    let l = 1e9,
      r = -1e9;
    for (const [x, y] of S.P)
      if (Math.abs(y - gy) < 0.035) {
        l = Math.min(l, x);
        r = Math.max(r, x);
      }
    gx = l < r ? (l + r) / 2 : b.cx;
  }
  const zf = z.map((v) => Math.min(v * fat, most) + 0.0),
    dz = kind === 'shield' ? 0.062 : 0.016;
  M.shell(
    S,
    zf,
    zf.map((v) => -v),
    () => [bone, 1, 0, 0, 0, 0, 0, 0],
    {
      wall: false,
      place: (x, y, q) => [
        x - gx + H[0],
        y - gy + H[1],
        q + dz + (kind === 'shield' ? 0.05 * (1 - ((x - gx) ** 2 + (y - gy) ** 2) / (0.02 + (b.w ** 2 + b.h ** 2) / 4)) : 0),
      ],
    },
  );
}

// ------------------------------------------------------------------ fabrics: one shader, the kind is only a number
export const FABRICS = ['silk', 'wool', 'glitter', 'metal', 'glass', 'glow'];
const time = { value: 0 },
  day = { value: 1 };
export const clothTime = (t, d = 1) => {
  time.value = t % 3600;
  day.value = d;
};
const FRAG = () => CUT + /* glsl */ `
varying vec2 vPaint; varying vec3 vCloth, vO; uniform sampler2D uPaint, uForm; uniform float uFabric, uT, uDay, uWrap; float cH, cB, cEdge; vec2 cCut; vec3 cSeed; vec4 cFlake;
vec3 ch3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
vec3 cRain(float k){return .5+.5*cos(6.2832*(k+vec3(0.,.33,.67)));}
vec4 cFl(vec2 p){p.y*=1.15;float w=floor(p.y);p.x+=.5*mod(w,2.);vec2 i=floor(p),f=fract(p)-.5;return vec4(ch3(vec3(i,7.)),dot(f,f)*4.);} // rows of sequins
float cBox(vec2 p,vec2 c,vec2 s,float soft){vec2 q=abs(p-c)-s;return smoothstep(soft,-soft,max(q.x,q.y));}
`;
function clothMaterial(fabric, paint, form, wrap = 0, cut = 0, band = [0, 1, 4]) {
  const f = FABRICS.indexOf(fabric),
    glass = f === 4,
    m = new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide, transparent: glass, depthWrite: true });
  const U = { uPaint: { value: paint }, uForm: { value: form }, uFabric: { value: Math.max(0, f) }, uT: time, uDay: day, uWrap: { value: wrap }, uCut: { value: cut }, uBand: { value: new THREE.Vector3(...band) } };
  m.userData.U = U;
  m.userData.paints = 1; // its stand-in works the colour out too (worldkit-view.js)
  m.customProgramCacheKey = () => 'cloth';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader =
      'attribute vec3 aCloth,aBase;uniform float uCut;varying vec2 vPaint;varying vec3 vCloth,vO;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaint=uv;vCloth=aCloth;vO=uCut>.5?aBase:position;');
    s.fragmentShader =
      FRAG() +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          /* glsl */ `
      vec4 form=texture2D(uForm,vPaint); if(form.g<.5) discard; diffuseColor.rgb=texture2D(uPaint,vPaint).rgb; cH=0.; cB=.0009; cEdge=smoothstep(.0,.0025,vCloth.x-.012); vec2 q=vO.xy; if(uWrap>.5) q.x=atan(abs(vO.x),vO.z)*uWrap*.2; float px=length(fwidth(q));
      float hem=smoothstep(.0125,.0105,vCloth.x), seam=smoothstep(.0016,.0004,abs(vCloth.x-.0145)), white=smoothstep(.72,.9,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)));
      if(uFabric<.5){ diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*diffuseColor.rgb*.9+.02,.35); cH=hem*.8+sin(q.x*26.+sin(q.y*9.)*1.3)*.9*(1.-hem); cB=.0022; float st=seam*step(.4,fract(vCloth.y*70.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.97,.88),st*.8); }
      else if(uFabric<1.5){ vec2 k=q*46.; k.y*=1.1; float fx=fract(k.x)-.5, ax=abs(fx), yy=k.y-ax*1.25, fy=fract(yy)-.5; vec2 l=vec2((ax-.25)/.25,fy/.5); float v=clamp(1.-.62*l.x*l.x-.55*l.y*l.y,0.,1.); float side=smoothstep(.75,.25,abs(normalize(vNormal).z)); float lod=smoothstep(.35,.9,length(fwidth(k)));
        v=mix(v,.62,lod); if(hem>.5) v=mix(.5+.5*sin(vCloth.y*420.),.6,lod); cH=v; cB=.0045*(1.-lod); vec2 mid=vec2(floor(k.x)+.5+sign(fx)*.25,(floor(yy)+.8125)/1.1)/46.; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.93,.82),white*.6)*mix(.4,1.12,smoothstep(0.,.75,v)); }
      else if(uFabric<2.5){ float big=1.+step(.0036,px)+2.*step(.0072,px); cFlake=cFl(q*62./big); float disc=mix(smoothstep(1.35,.8,cFlake.w),1.,step(.0072,px)); diffuseColor.rgb=mix(diffuseColor.rgb*mix(.55,1.25,cFlake.x),mix(vec3(.7,.72,.84),.55+.5*cRain(cFlake.y),.6)*mix(.7,1.,cFlake.x),white)*mix(.35,1.,disc); }
      else if(uFabric<3.5){ float lod=smoothstep(.022,.008,px); vec2 k=q*64.; k+=.7*sin(k.yx*.53+vec2(1.,2.6)); float dent=.5+.5*sin(k.x)*sin(k.y); cH=dent*lod*(1.-hem)*.55+hem*1.3; cB=.0042; diffuseColor.rgb=mix(diffuseColor.rgb*.93+.05,vec3(.8,.81,.86),white);
        vec2 rv=vec2(fract(vCloth.y*22.)-.5,(vCloth.x-.0062)*22.); float rd=length(rv); cH+=smoothstep(.13,.10,rd)*2.*lod*lod; }
      else if(uFabric<4.5){ cH=sin(q.x*21.+q.y*7.)*.35+hem*1.; cB=.003; }
      else { float rib=sin(q.y*150.); float lod=smoothstep(.012,.004,px); cH=rib*lod*.5; cB=.0016; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.72,.3),white*.8); }
      cCut=vec2(0.,1.); if(uCut>.5){ float ax=abs(vO.x), way=uWrap<.5?ax*5.:mix(atan(ax,vO.z),ax*9.,smoothstep(.5,.6,vO.y)); cCut=cutAt(way,vO.y); diffuseColor.rgb*=cCut.y; } cH+=form.r*(uFabric>.5&&uFabric<1.5?1.2:2.4)*1.; if(uFabric<.5||uFabric>3.5) cB=max(cB,.0024); cSeed=diffuseColor.rgb; if(!gl_FrontFacing) diffuseColor.rgb*=.62;`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=uFabric<.5?.34:uFabric<1.5?1.:uFabric<2.5?.4:uFabric<3.5?.25:uFabric<4.5?.08:.8;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=uFabric>2.5&&uFabric<3.5?.85:0.;')
        .replace(
          '#include <normal_fragment_maps>',
          /* glsl */ `{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);vec2 dh=vec2(dFdx(cH),dFdy(cH))*cB+vec2(dFdx(cCut.x),dFdy(cCut.x))*(uCut>3.5?.55:1.15); float dl=length(dh),dm=(length(dx)+length(dy))*.8; if(uCut>.5&&dl>dm) dh*=dm/dl;vec3 gr=sign(det)*(dh.x*r1+dh.y*r2);vec3 nn=abs(det)*normal-gr;if(dot(nn,nn)>0.)normal=normalize(nn);
        if(uFabric>1.5&&uFabric<2.5) normal=normalize(normal+(cFlake.xyz-.5)*.7);}`,
        )
        .replace(
          '#include <opaque_fragment>',
          /* glsl */ `{ vec3 c=diffuseColor.rgb, V=normalize(vViewPosition); float nv=saturate(abs(dot(V,normal))), fz=1.-nv; vec3 R=reflect(-V,normal);
        if(uFabric<.5){ float sh=pow(saturate(1.-abs(R.y-.35-R.x*.25)*1.7),3.); outgoingLight+=sqrt(c+.01)*(sh*.42+pow(fz,2.)*.35)*mix(.55,1.,uDay)+c*.08; }
        else if(uFabric<1.5) outgoingLight=outgoingLight*1.05+c*(.1+fz*fz*.45);
        else if(uFabric<2.5){ vec3 h=cFlake.xyz; float ph=dot(h,vec3(3.,5.,7.))+dot(R,vec3(5.,4.,3.))*(1.+h.z)+uT*(.2+.4*h.y); float tw=pow(.5+.5*sin(ph*3.1416),26.); vec3 sp=mix(sqrt(c+.02)*1.5,mix(vec3(1.),cRain(h.x+h.z),.45)*1.6,.4); outgoingLight=min(outgoingLight,vec3(1.4))*.75+c*.16+sp*tw*1.1+sp*.12*step(.85,h.z); }
        else if(uFabric<3.5){ float y=R.y-R.x*.2, sky=smoothstep(-.03,.05,y)*mix(1.,.3,smoothstep(.05,.62,y))+smoothstep(.58,.76,y)*smoothstep(1.,.84,y)*.8, low=smoothstep(0.,-.6,y)*.5*smoothstep(-1.05,-.55,y)+.08; vec3 rich=pow(c,vec3(1.2)); outgoingLight=rich*(sky+low)*.95+rich*.1+min(outgoingLight,vec3(1.))*.25+pow(fz,3.)*.2*(c+.2); }
        else if(uFabric<4.5){ vec3 pearl=.55+.6*cRain(fz*.9+vO.y*1.4+vO.x*.6); vec2 p=normal.xy; float w=cBox(p,vec2(-.4,.5),vec2(.12,.16),.03); outgoingLight=c*.6+outgoingLight*.4+mix(c,pearl,.7)*pow(fz,1.6)*.8+vec3(w); diffuseColor.a=clamp(.42+pow(fz,1.5)*.5+w+smoothstep(.013,.009,vCloth.x)*.35+form.r*.4,0.,1.); if(!gl_FrontFacing)diffuseColor.a*=.7; }
        else { float pulse=1.+.06*sin(uT*2.1+vO.y*4.); outgoingLight=c*(.55+.95*nv*nv)*pulse*mix(1.25,1.,uDay)+vec3(1.)*c*form.r*.8+outgoingLight*.15; }
      }\n#include <opaque_fragment>`,
        );
  };
  return m;
}
/** Hidden from depth and shadow where there are holes. */
function depthMaterial(form) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }),
    U = { uForm: { value: form } };
  m.customProgramCacheKey = () => 'clothdepth';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'varying vec2 vPaint;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaint=uv;');
    s.fragmentShader = 'varying vec2 vPaint;uniform sampler2D uForm;\n' + s.fragmentShader.replace('#include <map_fragment>', 'if(texture2D(uForm,vPaint).g<.5)discard;');
  };
  return m;
}

const SIZE = 512,
  toC = (v, flip) => (flip ? 1 - (v / 2.3 + 0.5) : v / 2.3 + 0.5) * SIZE;
/** Holes and raised lines as a picture: green = cloth is there, red = how high a line stands. holes, lines: arrays of points in -1..1. */
export function formCanvas(relief, sewn) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.scale(256 / SIZE, 256 / SIZE);
  g.fillStyle = '#0f0';
  g.fillRect(0, 0, SIZE, SIZE);
  g.lineCap = g.lineJoin = 'round';
  const path = (p) => {
    g.beginPath();
    p.forEach(([x, y], i) => (i ? g.lineTo(toC(x), toC(y, 1)) : g.moveTo(toC(x), toC(y, 1))));
  };
  const R = relief || {};
  for (const [w, a] of [
    [17, 0.25],
    [12, 0.5],
    [8, 0.8],
    [4, 1],
  ]) {
    g.strokeStyle = `rgb(${Math.round(a * 255)},255,0)`;
    for (const p of R.lines || []) {
      path(p.length > 1 ? p : [p[0], [p[0][0] + 0.002, p[0][1]]]);
      g.lineWidth = w;
      g.stroke();
    }
  }
  if (sewn) {
    // embroidery stands up from the cloth
    const q = document.createElement('canvas'),
      x = q.getContext('2d'),
      K = SIZE / 2.3;
    q.width = q.height = 256;
    x.drawImage(sewn.tex, 0, 0, 256, 256);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = '#ff0';
    x.fillRect(0, 0, 256, 256);
    for (const [u, v, n, a] of sewn.at) {
      g.save();
      g.translate(SIZE / 2 + u * K, SIZE / 2 - v * K);
      g.rotate(a);
      g.scale(n, n);
      g.drawImage(q, -SIZE / 2, -SIZE / 2, SIZE, SIZE);
      g.restore();
    }
  }
  if (R.holes && R.holes.length) {
    g.beginPath();
    for (const p of R.holes) {
      p.forEach(([x, y], i) => (i ? g.lineTo(toC(x), toC(y, 1)) : g.moveTo(toC(x), toC(y, 1))));
      g.closePath();
    }
    g.lineWidth = 9;
    g.strokeStyle = '#b4ff00';
    g.stroke();
    g.fillStyle = '#000';
    g.fill('evenodd');
  }
  return c;
}
const texture = (c, srgb) => {
  const t = c.isTexture ? c : new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
export const plainPaint = (css) => {
  const c = document.createElement('canvas');
  c.width = c.height = 8;
  const g = c.getContext('2d');
  g.fillStyle = css;
  g.fillRect(0, 0, 8, 8);
  return c;
};

/** Which part of it is worked: a dress below the waist, everything else as a whole. */
function bandOf(info, slot) {
  const b = info.box,
    y0 = b.y0,
    y1 = slot === 'body' && info.kind === 'dress' ? Math.min(0.56, b.y1) : b.y1;
  return [y0, Math.max(y1, y0 + 0.05), clamp(Math.round((y1 - y0) / 0.115), 2, 6)];
}
/** Puts a drawn thing on a child. o: { points, slot, side, fabric, paint (canvas), relief, dx, dy, size, under (geometries a sign lies on) } -> { mesh, info, setPaint, setFabric, dispose } */
export function wearCloth(body, o) {
  const eyes = (P, f) =>
      P
        ? [1, -1].map((s) =>
            Array.from({ length: 20 }, (_, i) => {
              const a = (i / 20) * TAU;
              return f.to(s * 0.084 + Math.cos(a) * 0.05, 0.94 + Math.sin(a) * 0.058);
            }),
          )
        : [],
    c0 = boxOf(o.points),
    k = o.size || 1,
    pts = o.points.map(([x, y]) => [(x - c0.cx) * k + c0.cx + (o.dx || 0), (y - c0.cy) * k + c0.cy + (o.dy || 0)]),
    fit = fitOf(pts),
    M = new Maker(fit.to, o.mirror),
    info = { slot: o.slot, kind: !o.whole && isSign(o.slot, o.points) ? 'sign' : kindOf(o.slot, pts, o.whole), points: pts, box: boxOf(pts) }; // a sign made bigger stays a sign
  if (info.kind === 'sign') signCloth(pts, M, info, o.under || [], o.slot === 'back');
  else if (o.slot === 'back') capeCloth(pts, M, info);
  else if (o.slot === 'wings') wingCloth(pts, M, info);
  else if (o.slot === 'head') hatCloth(pts, M, info);
  else if (o.slot === 'face') maskCloth(pts, M);
  else if (o.slot === 'hand') handCloth(pts, M, info, o.side || (info.box.cx < 0 ? 'R' : 'L'));
  else bodyCloth(pts, M, info, o.layer || 0);
  // a mask lets both eyes look out; what lies over one eye only is a patch and stays whole
  const ins = insideOf(pts),
    mask = o.slot === 'face' && ins(0.084, 0.94) && ins(-0.084, 0.94);
  const shape = (R) => formCanvas(mask ? { ...R, holes: [...((R && R.holes) || []), ...eyes(1, fit)] } : R, o.sewn);
  let form = texture(shape(o.relief)),
    paint = texture(o.paint || plainPaint('#f0f0ff'), true),
    work = info.kind !== 'sign' && ['body', 'back', 'wings', 'head'].includes(o.slot) ? Math.max(0, CUTS.indexOf(o.cut)) : 0,
    band = bandOf(info, o.slot),
    wrap = o.slot === 'head' && info.kind !== 'clip' ? 1.15 : o.slot === 'body' && info.kind !== 'sign' ? 1 : 0,
    mat = clothMaterial(o.fabric || 'silk', paint, form, wrap, work, band),
    geo = M.geometry();
  workCloth(geo, work, band, wrap, o.slot === 'back' ? -1 : 0);
  const mesh = body.skinned(geo, mat);
  mesh.customDepthMaterial = depthMaterial(form);
  mesh.userData.cloth = info;
  if (o.fabric === 'glass') mesh.renderOrder = 3;
  return {
    mesh,
    info,
    triangles: mesh.geometry.index.count / 3,
    setPaint(c, relief) {
      const p = texture(c, true);
      mat.userData.U.uPaint.value = p;
      paint.dispose();
      paint = p;
      if (relief !== undefined) {
        const f = texture(shape(relief));
        mat.userData.U.uForm.value = f;
        form.dispose();
        form = f;
        mesh.customDepthMaterial.dispose();
        mesh.customDepthMaterial = depthMaterial(f);
      }
    },
    setFabric(f) {
      const m = clothMaterial(f, paint, form, wrap, work, band);
      mat.dispose();
      mat = mesh.material = m;
      mesh.renderOrder = f === 'glass' ? 3 : 0;
    },
    dispose() {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mat.dispose();
      mesh.customDepthMaterial.dispose();
      paint.dispose();
      form.dispose();
    },
  };
}

// ------------------------------------------------------------------ how the cloth is made: pleats, frills, quilted, petals
// One height for every point, twice: here for the form (coarse), in the shader for light and shade (fine). Both must say the same.
export const CUTS = ['plain', 'pleats', 'frills', 'quilt', 'petals'];
const fr = (x) => x - Math.floor(x),
  steps = (a, b, x) => smooth((x - a) / (b - a));
/** a: way round the body (0 front, PI back) or along flat cloth; y height; [y0, y1] the part that is worked, n rows of frills */
export function cutHeight(cut, a, y, y0, y1, n) {
  const on = steps(y1 + 0.005, y1 - 0.05, y);
  if (cut === 1) {
    const f = fr((a * 15) / PI);
    return on * 0.022 * lerp(0.35, 1, steps(y1, y0, y)) * (f < 0.72 ? smooth(f / 0.72) : smooth((1 - f) / 0.28));
  }
  if (cut === 2) {
    const t = ((y - y0) / (y1 - y0)) * n,
      f = fr(t);
    return y > y1 ? 0 : (1 - f) * (1 - f) * (0.026 + 0.011 * Math.sin(a * 21 + Math.floor(t) * 2.1));
  }
  if (cut === 3) {
    const u = a * 0.2,
      p = Math.abs(Math.sin((u + y) * 40)),
      q = Math.abs(Math.sin((u - y) * 40));
    return 0.017 * Math.sqrt(p * q);
  }
  if (cut === 4) {
    const v = (y - y0) / 0.05,
      u = (a * 0.2) / 0.062;
    for (const k of [1, 0]) {
      const j = Math.floor(v) + k,
        x = fr(u + (j & 1) * 0.5) - 0.5,
        d = v - j + 1.15 * Math.sqrt(Math.max(0, 0.25 - x * x)); // how far above the round lower end
      if (d > 0) return 0.004 + 0.013 * (1 - Math.min(1, d / 1.5));
    }
  }
  return 0;
}
const CUT = /* glsl */ `uniform float uCut; uniform vec3 uBand;
vec2 cutAt(float a,float y){ float y0=uBand.x,y1=uBand.y,on=smoothstep(y1+.005,y1-.05,y);
  if(uCut<1.5){ float f=fract(a*4.7746); float h=f<.72?smoothstep(0.,.72,f):smoothstep(1.,.72,f); return vec2(on*.022*mix(.35,1.,smoothstep(y1,y0,y))*h,1.-on*.5*smoothstep(.45,.0,h)); }
  if(uCut<2.5){ float t=(y-y0)/(y1-y0)*uBand.z,f=fract(t); if(y>y1) return vec2(0.,1.); float w=sin(a*21.+floor(t)*2.1); return vec2((1.-f)*(1.-f)*(.026+.011*w),(1.-.55*smoothstep(.66,1.,f)*step(t,uBand.z-1.))*(1.+.14*w*(1.-f))); }
  if(uCut<3.5){ float u=a*.2,p=abs(sin((u+y)*40.)),q=abs(sin((u-y)*40.)); return vec2(.017*sqrt(p*q),mix(.62,1.,smoothstep(0.,.3,min(p,q)))); }
  float v=(y-y0)/.05,u=a*.2/.062; for(int k=1;k>=0;k--){ float j=floor(v)+float(k),x=fract(u+mod(j,2.)*.5)-.5,d=v-j+1.15*sqrt(max(0.,.25-x*x)); if(d>0.) return vec2(.004+.013*(1.-min(1.,d/1.5)),mix(1.1,.62,smoothstep(.35,1.25,d))*mix(1.,.86,step(abs(x),.03))); }
  return vec2(0.,1.); }
`;
/** Raises the finished form. The normals stay those of the smooth cloth: the shader adds the light of every pleat itself. */
function workCloth(g, cut, band, wrap, outer) {
  if (!cut) return;
  const P = g.attributes.position,
    N = g.attributes.normal,
    C = g.attributes.aCloth,
    base = new Float32Array(P.array);
  for (let i = 0; i < P.count; i++) {
    const side = C.getZ(i);
    if (outer && side && Math.sign(side) !== outer) continue;
    const x = P.getX(i),
      y = P.getY(i),
      z = P.getZ(i),
      h = cutHeight(cut, wayRound(x, y, z, wrap), y, ...band) * (Math.abs(side) > 0.5 ? 1 : 0.5);
    P.setXYZ(i, x + N.getX(i) * h, y + N.getY(i) * h, z + N.getZ(i) * h);
  }
  g.setAttribute('aBase', new THREE.BufferAttribute(base, 3));
}
/** Above the waist the arms go off to the sides: there the cloth counts across, not round. */
const wayRound = (x, y, z, wrap) => {
  const ax = Math.abs(x);
  if (!wrap) return ax * 5;
  return lerp(Math.atan2(ax, z), ax * 9, steps(0.5, 0.6, y));
};

// ------------------------------------------------------------------ how it moves
const v = new THREE.Vector3(),
  v2 = new THREE.Vector3(),
  v3 = new THREE.Vector3(),
  Qa = new THREE.Quaternion(),
  Qb = new THREE.Quaternion(),
  Mx = new THREE.Matrix4(),
  Inv = new THREE.Matrix4(),
  E = new THREE.Euler();
export class ClothMover {
  constructor(body, mover, { calm = false } = {}) {
    this.body = body;
    this.mover = mover;
    this.calm = calm;
    this.a = new Float32Array(NCOL * 2);
    this.va = new Float32Array(NCOL * 2);
    this.lag = 0;
    this.vlag = 0;
    this.t = 0;
    this.skirt = this.cape = null;
    this.wing = 0;
    this.b = (n) => body.bones[AT[n]];
  }
  /** Tell it what is worn now. */
  dress(infos) {
    this.skirt = null;
    this.cape = null;
    this.wings = false;
    let reach = 0;
    this.body.mesh.material.userData.hat.value = Math.min(9, ...infos.map((i) => (i.hat ? i.hat.flat : 9)));
    const held = [null, null];
    for (const i of infos) {
      if (i.skirt && (!this.skirt || i.skirt.hem < this.skirt.hem)) this.skirt = i.skirt;
      if (i.cape) this.cape = i.cape;
      if (i.wings) this.wings = true;
      if (i.hand) held[i.side === 'R' ? 0 : 1] = i.hand;
      reach = Math.max(reach, i.reach || 0);
      if (i.tent) reach = Math.max(reach, 0.3);
    }
    this.mover.clear = clamp(0.3 + Math.max(0, reach - 0.13) * 2.9, 0.3, 1.12);
    this.mover.held = held;
    this.pts = null;
    if (this.cape) {
      const c = this.cape;
      for (let q = 0; q < CC; q++)
        for (let r = 0; r < CR - 1; r++) {
          const b = this.b('c' + q + r),
            at = [c.cols[q], c.rowY[r], c.depth(c.cols[q], c.rowY[r])];
          b.userData.rest.set(...at);
          b.position.set(...at);
          b.quaternion.identity();
          this.body.skeleton.boneInverses[AT['c' + q + r]].makeTranslation(-at[0], -at[1], -at[2]);
        }
    }
    if (!this.skirt)
      for (let j = 0; j < NCOL; j++) {
        this.b('sa' + j).quaternion.identity();
        this.b('sb' + j).quaternion.identity();
      }
  }
  step(dt) {
    dt = clamp(dt || 0, 0, 0.05);
    this.t += dt;
    const root = this.body.root;
    root.updateMatrixWorld(true);
    Inv.copy(root.matrixWorld).invert();
    if (this.skirt) this.stepSkirt(dt);
    if (this.cape) this.stepCape(dt, root);
    if (this.wings) this.stepWings(dt);
    this.stepHands();
  }
  stepSkirt(dt) {
    const m = this.mover,
      S = this.skirt,
      rate = m.yawRate,
      spin = Math.min(1, rate * rate * 0.016) * clamp(S.wide * 2.6, 0.25, 0.8),
      hips = this.b('hips'),
      still = m.mode === 'draw',
      h = dt / 3,
      s = this.body.root.scale.x;
    Mx.copy(hips.matrixWorld).invert();
    v3.copy(m.vel)
      .divideScalar(s)
      .transformDirection(Mx)
      .multiplyScalar(Math.min(m.vel.length() / s, 2));
    const legs = still
      ? []
      : ['shinL', 'footL', 'shinR', 'footR'].map((n) => {
          v.setFromMatrixPosition(this.b(n).matrixWorld).applyMatrix4(Mx);
          return [v.x, v.y + D.hip, v.z + (n[0] === 'f' ? 0.035 : 0), n[0] === 'f' ? 0.062 : 0.076];
        });
    for (let i = 0; i < 3; i++) {
      this.vlag += ((-rate * 0.05 - this.lag) * 60 - this.vlag * 7) * h;
      this.lag = clamp(this.lag + this.vlag * h, -0.5, 0.5);
    }
    this.b('skirt').rotation.y = this.lag;
    for (let j = 0; j < NCOL; j++) {
      const p = (j / NCOL) * TAU,
        sx = Math.sin(p),
        sz = Math.cos(p);
      let push = 0;
      for (const [x, y, z, r] of legs) {
        if (y > 0.46 || y < S.hem - 0.03) continue;
        const along = x * sx + z * sz,
          off = Math.abs(x * sz - z * sx);
        if (along < 0 || off > r + 0.05) continue;
        const w = S.hw(y),
          dep = Math.min(w * 0.9, 0.36),
          R = 1 / Math.hypot(sx / Math.max(w, 0.05), sz / Math.max(dep, 0.07)),
          need = (along + Math.sqrt(Math.max(0, (r + 0.02) ** 2 - Math.min(off, r) ** 2)) - R) / Math.max(0.1, 0.48 - y);
        if (need > push) push = need;
      }
      const breeze = still || this.calm ? 0 : 0.012 * Math.sin(this.t * 1.3 + p * 2),
        drag = -(v3.x * sx + v3.z * sz) * 0.28 - v3.y * 0.3 * clamp(S.wide * 3, 0, 1),
        goal = clamp(spin * 0.8 + drag + breeze, -0.12, 0.95);
      for (const [k, g, f, c] of [
        [j, goal, 90, 9],
        [j + NCOL, goal * 0.55, 46, 5.5],
      ]) {
        for (let i = 0; i < 3; i++) {
          this.va[k] += ((g - this.a[k]) * f - this.va[k] * c) * h;
          this.a[k] = clamp(this.a[k] + this.va[k] * h, -0.25, 1.05);
        }
      }
      const up = Math.max(this.a[j], Math.atan(push)),
        low = Math.max(this.a[j + NCOL], up > this.a[j] ? -0.2 : -1);
      v.set(-sz, 0, sx);
      this.b('sa' + j).quaternion.setFromAxisAngle(v, up);
      this.b('sb' + j).quaternion.setFromAxisAngle(v, low);
    }
  }
  stepCape(dt, root) {
    const c = this.cape,
      chest = this.b('chest'),
      s = root.scale.x,
      m = this.mover,
      n = CC * CR,
      rest = (q, r) => v.set(c.cols[q], c.rowY[r], c.depth(c.cols[q], c.rowY[r])),
      chestRest = chest.userData.world0 || (chest.userData.world0 = new THREE.Matrix4().makeTranslation(0, -D.chest, 0));
    const pin = (q, r, out) => out.copy(rest(q, r)).applyMatrix4(chestRest).applyMatrix4(chest.matrixWorld);
    if (!this.pts || m.mode === 'draw') {
      this.pts = [];
      for (let q = 0; q < CC; q++)
        for (let r = 0; r < CR; r++) {
          const p = pin(q, r, new THREE.Vector3());
          this.pts.push({ p, o: p.clone() });
        }
    } else {
      const whirl = clamp((Math.abs(m.yawRate) - 1.5) / 4),
        fly = m.shown[39],
        wind = this.calm ? 0 : 0.5,
        sub = 2,
        h = dt / sub;
      v2.set(0, 0, 1).transformDirection(root.matrixWorld);
      for (let it = 0; it < sub; it++) {
        if (h > 0)
          for (let q = 0; q < CC; q++)
            for (let r = 1; r < CR; r++) {
              const P = this.pts[q * CR + r],
                ax = wind * Math.sin(this.t * 1.7 + r * 0.8 + q) * 0.35,
                down = -7.5 * s * (1 - 0.72 * fly),
                flut = fly * 5 * Math.sin(this.t * 11 + r * 1.3 + q * 1.1) * s;
              v.copy(P.p)
                .sub(P.o)
                .multiplyScalar(Math.pow(lerp(0.05, 0.0006, whirl), h) * 0.995);
              P.o.copy(P.p);
              P.p.add(v);
              P.p.x += ax * h * h;
              P.p.z += ax * 0.6 * h * h;
              P.p.y += (down + flut) * h * h;
              if (fly > 0.1) P.p.addScaledVector(v3.set(0, -1, 0).transformDirection(root.matrixWorld), 11 * fly * s * h * h);
            }
        for (let k = 0; k < 5; k++) {
          for (let q = 0; q < CC; q++) {
            pin(q, 0, this.pts[q * CR].p);
            for (let r = 0; r < CR; r++) {
              const a = this.pts[q * CR + r];
              if (r < CR - 1) this.link(a, this.pts[q * CR + r + 1], (c.rowY[r] - c.rowY[r + 1]) * s * 1.01, r === 0);
              if (q < CC - 1) this.link(a, this.pts[(q + 1) * CR + r], (c.cols[q + 1] - c.cols[q]) * s, false, r === 0);
            }
          }
          for (let i = 0; i < n; i++) {
            if (i % CR === 0) continue;
            const P = this.pts[i].p,
              r = i % CR,
              q = (i / CR) | 0;
            v.copy(P).applyMatrix4(Inv);
            const legBack = r > 2 ? 0.1 : 0.112,
              ax9 = Math.abs(v.x),
              arms = smooth((v.y - 0.4) / 0.1);
            let wall = -legBack + clamp((ax9 - 0.12) * 0.8, 0, lerp(0.12, 0.035, arms)); // up at the arms it stays behind them
            if (this.skirt && v.y < 0.5) {
              const w = this.skirt.hw(v.y) * (1 + 0.5 * whirl);
              if (ax9 < w) wall = Math.min(wall, -Math.min(w * 0.9, 0.4) * Math.sqrt(1 - (ax9 / w) ** 2) - 0.015);
            }
            let hit = false;
            if (v.z > wall) {
              v.z = lerp(v.z, wall, 0.8);
              hit = true;
            }
            if (v.y > 0.64 && fly < 0.1) {
              v.y = 0.64; // it never climbs into the hair
              hit = true;
            }
            if (v.y < 0.015 && fly < 0.1) {
              v.y = 0.015;
              hit = true;
            }
            if (hit) P.copy(v).applyMatrix4(root.matrixWorld);
          }
        }
      }
    }
    // the bones follow the hanging points
    const L = this.pts.map((q) => q.p.clone().applyMatrix4(Inv)),
      basis = (P, q, r) => {
        const a = P(q, r),
          d = P(q, r + 1),
          l = P(Math.max(0, q - 1), r),
          e = P(Math.min(CC - 1, q + 1), r);
        v.copy(e).sub(l).normalize();
        v2.copy(a).sub(d).normalize();
        v.addScaledVector(v2, -v.dot(v2)).normalize();
        v3.crossVectors(v, v2);
        return new THREE.Quaternion().setFromRotationMatrix(Mx.makeBasis(v, v2, v3));
      },
      R0 = (q, r) => rest(q, r).clone();
    for (let q = 0; q < CC; q++)
      for (let r = 0; r < CR - 1; r++) {
        const b = this.b('c' + q + r),
          now = basis((a, d) => L[a * CR + d], q, r),
          was = (this.cape.q0 && this.cape.q0[q * CR + r]) || basis(R0, q, r);
        (this.cape.q0 = this.cape.q0 || {})[q * CR + r] = was;
        b.position.copy(L[q * CR + r]);
        b.quaternion.copy(now).multiply(Qa.copy(was).invert());
      }
  }
  link(a, b, len, pinned, both) {
    v.copy(b.p).sub(a.p);
    const d = v.length() || 1e-6,
      k = (d - len) / d;
    if (both) return;
    if (pinned) b.p.addScaledVector(v, -k);
    else {
      a.p.addScaledVector(v, k * 0.5);
      b.p.addScaledVector(v, -k * 0.5);
    }
  }
  stepWings(dt) {
    const m = this.mover,
      fast = m.act === 'flap' || m.act === 'fly' || m.act === 'joy',
      f = this.calm ? 1.2 : fast ? 15 : 2.2,
      amp = m.mode === 'draw' ? 0 : fast ? 0.62 : 0.2;
    this.wing += dt * f;
    this.amp = (this.amp || 0) + (amp - (this.amp || 0)) * (1 - Math.exp(-dt * 6));
    const a = (Math.sin(this.wing) * 0.9 + 0.25) * this.amp,
      b = Math.sin(this.wing - 0.9) * 0.55 * this.amp;
    this.b('wL').rotation.y = a;
    this.b('wR').rotation.y = -a;
    this.b('vL').rotation.y = b;
    this.b('vR').rotation.y = -b;
  }
  stepHands() {
    // what is held stays upright, whatever the arm does; a wand leans a little with the arm
    const m = this.mover;
    if (m.mode === 'draw') {
      this.b('hL').quaternion.identity();
      this.b('hR').quaternion.identity();
      return;
    }
    const root = this.body.root;
    root.getWorldQuaternion(Qa);
    for (const [k, n, s] of [
      [0, 'hR', -1],
      [1, 'hL', 1],
    ]) {
      if (!m.held[k]) continue;
      const b = this.b(n),
        par = b.parent;
      par.getWorldQuaternion(Qb);
      const free = m.act === 'wand' ? Math.sin(m.actT * 5) * 0.5 : 0;
      E.set(m.held[k] === 'shield' ? 0 : 0.12, m.held[k] === 'shield' ? s * 0.15 : 0, s * (m.held[k] === 'shield' ? 0 : -0.22) + free);
      b.quaternion.setFromEuler(E).premultiply(Qa).premultiply(Qb.invert());
    }
  }
}
/** One tiny thing for each shader that clothes need, so that they are ready before the first drawing. */
export function clothSamples() {
  const bone = new THREE.Bone(),
    skeleton = new THREE.Skeleton([bone]),
    form = texture(formCanvas(null));
  return ['silk', 'glass'].map((f) => {
    const g = new THREE.PlaneGeometry(1, 1),
      n = g.attributes.position.count,
      o = new THREE.Group();
    g.setAttribute('aCloth', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(n * 4), 4));
    g.setAttribute(
      'skinWeight',
      new THREE.BufferAttribute(
        new Float32Array(n * 4).map((_, i) => (i % 4 ? 0 : 1)),
        4,
      ),
    );
    const m = new THREE.SkinnedMesh(g, clothMaterial(f, texture(plainPaint('#fff'), true), form));
    m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9);
    m.bind(skeleton, new THREE.Matrix4());
    o.add(bone, m);
    return o;
  });
}
