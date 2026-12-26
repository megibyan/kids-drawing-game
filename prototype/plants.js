// The child's outline becomes a living plant. The drawing is first turned into a grid of filled cells, so that any set of strokes works: a circle and
// a line, five fingers, a scribble. Branches then grow from the foot towards every part of that shape (space colonisation, Runions 2007), and leaves
// cover its volume up to the drawn edge, so the silhouette stays the child's. Flowers and mushrooms read the same grid.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { puffGeometry } from './lab.js';
import { patch, depthOf, plantUniforms } from './garden-shade.js';
import { coarser, levels, only } from './garden-slim.js';

const TAU = Math.PI * 2,
  GA = 2.399963;
export const rng = (s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lerp = (a, b, t) => a + (b - a) * t,
  smooth = (t) => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  };
export const lin = (h) => {
    const c = new THREE.Color(h);
    return [c.r, c.g, c.b];
  },
  mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)),
  mul = (a, k) => a.map((v) => v * k);
export const KINDS = ['tree', 'flower', 'shroom'];

// ---------------------------------------------------------------- reading the drawing
const N = 104;
/** strokes: [[x, y], ...][] in world units, y up. Returns the filled shape with everything the plant needs to know about it. filled: every stroke is an outline. */
export function readShape(strokes, filled = false) {
  let S = strokes
    .map((s) => (s || []).filter((p) => Number.isFinite(p[0] + p[1])).map(([x, y]) => [x, y]))
    .filter((s) => s.length)
    .map((s) => (s.length > 1 ? s : [s[0], s[0].slice()])); // a lone dot counts as well
  let x0 = 1e9,
    x1 = -1e9,
    y0 = 1e9,
    y1 = -1e9;
  const box = () => {
    x0 = y0 = 1e9;
    x1 = y1 = -1e9;
    for (const s of S)
      for (const [x, y] of s) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  };
  box();
  let line = 0.09;
  if (!S.length || Math.max(x1 - x0, y1 - y0) < 0.5) {
    // a dot still becomes a little plant
    const cx = S.length ? (x0 + x1) / 2 : 0;
    S = [
      Array.from({ length: 25 }, (_, i) => [cx + Math.cos((i / 24) * TAU) * 0.55, 1.35 + Math.sin((i / 24) * TAU) * 0.55]),
      [
        [cx, 0],
        [cx, 1],
      ],
    ];
    box();
  } else if (y1 - y0 < 0.22 * (x1 - x0)) {
    const m = y0,
      up = clamp((x1 - x0) * 0.3, 0.6, 1.2),
      l = S.flat();
    l.sort((a, b) => a[0] - b[0]);
    S = [[...l.map(([x, y]) => [x, m + up + (y - m)]), [x1, m], [x0, m]]];
    box();
  } // a flat line becomes a hedge
  const h = Math.max(1, y1 - y0),
    w = x1 - x0,
    cell = Math.max(h, w) / (N - 10),
    ox = (x0 + x1) / 2 - (N / 2) * cell,
    oy = y0 - 4 * cell,
    M = new Uint8Array(N * N);
  const X = (i) => ox + (i + 0.5) * cell,
    Y = (j) => oy + (j + 0.5) * cell;
  const stamp = (x, y, r) => {
    const q = Math.ceil(r / cell),
      ci = Math.floor((x - ox) / cell),
      cj = Math.floor((y - oy) / cell);
    for (let j = cj - q; j <= cj + q; j++)
      for (let i = ci - q; i <= ci + q; i++) if (i >= 0 && j >= 0 && i < N && j < N && Math.hypot(X(i) - x, Y(j) - y) <= r) M[j * N + i] = 1;
  };
  for (const s of S) {
    let len = 0,
      area = 0,
      turn = 0;
    for (let i = 1; i < s.length; i++) {
      if (i > 1) {
        const u = Math.atan2(s[i][1] - s[i - 1][1], s[i][0] - s[i - 1][0]) - Math.atan2(s[i - 1][1] - s[i - 2][1], s[i - 1][0] - s[i - 2][0]);
        turn += Math.atan2(Math.sin(u), Math.cos(u));
      }
      len += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
      area += s[i - 1][0] * s[i][1] - s[i][0] * s[i - 1][1];
    }
    const a = s[0],
      b = s[s.length - 1],
      gap = Math.hypot(a[0] - b[0], a[1] - b[1]);
    area = Math.abs(area + b[0] * a[1] - a[0] * b[1]) / 2;
    const closes = filled || Math.abs(turn) < 11 && s.length > 5 && gap < 0.42 * len && area > 0.012 * len * len;
    if (closes)
      for (let j = 0; j < N; j++) {
        const y = Y(j),
          hit = [];
        for (let i = 0, k = s.length - 1; i < s.length; k = i++) {
          const p = s[k],
            q = s[i];
          if (p[1] > y !== q[1] > y) hit.push([p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0]), q[1] > p[1] ? 1 : -1]);
        }
        hit.sort((p, q) => p[0] - q[0]);
        let wind = 0;
        for (let k = 0; k < hit.length - 1; k++) {
          wind += hit[k][1];
          if (wind) for (let i = Math.max(0, Math.ceil((hit[k][0] - ox) / cell - 0.5)); i < N && X(i) <= hit[k + 1][0]; i++) M[j * N + i] = 1;
        }
      }
    const r = closes ? cell * 0.7 : Math.max(cell * 1.3, line * clamp(h / 4, 0.5, 1));
    for (let i = 1; i < s.length; i++) {
      const m = Math.max(1, Math.ceil(Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]) / cell));
      for (let k = 0; k <= m; k++) stamp(lerp(s[i - 1][0], s[i][0], k / m), lerp(s[i - 1][1], s[i][1], k / m), r);
    }
  }
  // how far every cell is from the edge
  const D = new Float32Array(N * N);
  for (let k = 0; k < N * N; k++) D[k] = M[k] ? 1e3 : 0;
  const near = (k, o, c) => {
    const v = D[o] + c;
    if (v < D[k]) D[k] = v;
  };
  for (let j = 1; j < N - 1; j++)
    for (let i = 1; i < N - 1; i++) {
      const k = j * N + i;
      if (M[k]) {
        near(k, k - 1, 1);
        near(k, k - N, 1);
        near(k, k - N - 1, 1.414);
        near(k, k - N + 1, 1.414);
      }
    }
  for (let j = N - 2; j > 0; j--)
    for (let i = N - 2; i > 0; i--) {
      const k = j * N + i;
      if (M[k]) {
        near(k, k + 1, 1);
        near(k, k + N, 1);
        near(k, k + N + 1, 1.414);
        near(k, k + N - 1, 1.414);
      }
    }
  for (let k = 0; k < N * N; k++) D[k] *= cell;
  // rows: left, right, how much is filled
  const rows = [];
  let j0 = N,
    j1 = 0;
  for (let j = 0; j < N; j++) {
    let l = N,
      r = -1,
      n = 0;
    for (let i = 0; i < N; i++)
      if (M[j * N + i]) {
        l = Math.min(l, i);
        r = i;
        n++;
      }
    rows.push(n ? { l: X(l), r: X(r), w: n * cell, c: 0 } : null);
    if (n) {
      j0 = Math.min(j0, j);
      j1 = j;
    }
  }
  for (const r of rows) if (r) r.c = (r.l + r.r) / 2;
  for (let j = j0; j <= j1; j++) if (!rows[j]) rows[j] = { l: rows[j - 1].c, r: rows[j - 1].c, w: 0, c: rows[j - 1].c };
  const R = rows.slice(j0, j1 + 1),
    widest = Math.max(...R.map((r) => r.w)),
    low = R.slice(0, Math.max(2, (R.length * 0.1) | 0)),
    stemW = low.map((r) => r.w).sort((a, b) => a - b)[low.length >> 1];
  let s = 0;
  if (stemW < 0.45 * widest) while (s < R.length && R[s].w < stemW + 0.28 * (widest - stemW)) s++;
  if (s > R.length * 0.92) s = Math.round(R.length * 0.3);
  const foot = low.reduce((a, r) => a + r.c, 0) / low.length,
    ground = Y(j0),
    H = (j1 - j0) * cell,
    stem = s ? s * cell : 0,
    wide = R.findIndex((r) => r.w >= widest * 0.98) * cell;
  const at = (x, y) => {
    const i = Math.floor((x + foot - ox) / cell),
      j = Math.floor((y + ground - oy) / cell);
    return i < 0 || j < 0 || i >= N || j >= N ? 0 : D[j * N + i];
  };
  const cells = [];
  for (let k = 0; k < N * N; k++) if (M[k]) cells.push([X(k % N) - foot, Y((k / N) | 0) - ground, D[k]]);
  const row = (y) => {
    const r = R[clamp(Math.round(y / cell), 0, R.length - 1)];
    return { l: r.l - foot, r: r.r - foot, c: r.c - foot, w: r.w };
  };
  let kind = 'tree';
  const cap = H - stem;
  if (stem > 0.4 * H && stemW < 0.24 * widest && widest < 0.95 * H) kind = 'flower';
  else if (stem > 0.22 * H && stem < 0.8 * H && stemW > 0.16 * widest && wide < stem + 0.4 * cap && cap < 0.72 * widest) kind = 'shroom';
  return {
    M,
    D,
    N,
    cell,
    cells,
    h: H,
    w: widest,
    foot,
    ground,
    stem,
    stemW,
    row,
    at,
    kind,
    x0: x0 - foot,
    x1: x1 - foot,
    edge: () => outlineOf(M, X, Y, foot, ground),
  };
}
/** The outer edge of the biggest filled piece, walked round once (Moore), then smoothed. */
function outlineOf(M, X, Y, foot, ground) {
  let best = [];
  const seen = new Uint8Array(N * N),
    d8 = [
      [1, 0],
      [1, 1],
      [0, 1],
      [-1, 1],
      [-1, 0],
      [-1, -1],
      [0, -1],
      [1, -1],
    ],
    on = (i, j) => i >= 0 && j >= 0 && i < N && j < N && M[j * N + i];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      if (!on(i, j) || on(i - 1, j) || seen[j * N + i]) continue;
      const p = [];
      let a = i,
        b = j,
        d = 6,
        n = 0;
      do {
        p.push([a, b]);
        seen[b * N + a] = 1;
        let k = 0;
        for (; k < 8; k++) {
          const q = (d + 6 + k) % 8;
          if (on(a + d8[q][0], b + d8[q][1])) {
            d = q;
            a += d8[q][0];
            b += d8[q][1];
            break;
          }
        }
        if (k === 8) break;
      } while ((a !== i || b !== j) && ++n < 4000);
      if (p.length > best.length) best = p;
    }
  let P = best.map(([i, j]) => [X(i) - foot, Y(j) - ground]);
  if (P.length < 8) return P;
  for (let t = 0; t < 3; t++)
    P = P.map((q, i) => {
      const a = P[(i + P.length - 1) % P.length],
        b = P[(i + 1) % P.length];
      return [(a[0] + 2 * q[0] + b[0]) / 4, (a[1] + 2 * q[1] + b[1]) / 4];
    });
  return P;
}

// ---------------------------------------------------------------- small shapes: leaf, petal, blossom, fruit
const LEAF = [
  [0, -1],
  [0.34, -0.55],
  [0.42, 0],
  [0.26, 0.55],
  [0, 1],
  [-0.26, 0.55],
  [-0.42, 0],
  [-0.34, -0.55],
];
export const PETAL = [
  [0, -1],
  [0.22, -0.6],
  [0.5, 0.1],
  [0.46, 0.66],
  [0.2, 0.96],
  [0, 0.9],
  [-0.2, 0.96],
  [-0.46, 0.66],
  [-0.5, 0.1],
  [-0.22, -0.6],
];
export const APPLE = Array.from({ length: 41 }, (_, i) => {
  const a = (i / 40) * TAU + Math.PI / 2,
    r = 0.86 - 0.16 * Math.exp(-9 * Math.min(a - Math.PI / 2, 2.5 * Math.PI - a) ** 2);
  return [Math.cos(a) * r, Math.sin(a) * r * 0.94];
});
export const BLOSSOM = Array.from({ length: 61 }, (_, i) => {
  const a = (i / 60) * TAU,
    r = 0.62 + 0.34 * Math.abs(Math.cos(a * 2.5));
  return [Math.cos(a + Math.PI / 2) * r, Math.sin(a + Math.PI / 2) * r];
});
/** A drawn outline, thinned to n corners and stood on its lowest point: x across, y from 0 (where it is fixed) to 1 (tip). */
function blade(pts, n) {
  let P = pts.slice();
  if (P.length > 2 && Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 1e-3) P.pop();
  if (P.length > n) {
    // n corners at equal steps along the line
    const c = P.length,
      L = [0];
    for (let i = 1; i <= c; i++) L.push(L[i - 1] + Math.hypot(P[i % c][0] - P[i - 1][0], P[i % c][1] - P[i - 1][1]));
    let k = 0;
    P = Array.from({ length: n }, (_, i) => {
      const t = (i / n) * L[c];
      while (L[k + 1] < t) k++;
      const f = (t - L[k]) / (L[k + 1] - L[k] || 1),
        a = P[k],
        b = P[(k + 1) % c];
      return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
    });
  }
  let y0 = 1e9,
    y1 = -1e9,
    bx = 0;
  for (const [x, y] of P) {
    if (y < y0) {
      y0 = y;
      bx = x;
    }
    y1 = Math.max(y1, y);
  }
  const h = Math.max(0.05, y1 - y0);
  P = P.map(([x, y]) => [(x - bx) / h, (y - y0) / h]);
  let wide = 0;
  for (const [x] of P) wide = Math.max(wide, Math.abs(x));
  const k = wide > 0.75 ? 0.75 / wide : 1;
  return P.map(([x, y]) => [x * k, y]);
}
function flat(P) {
  // triangles of a drawn shape
  const c = P.map((p) => new THREE.Vector2(...p));
  if (THREE.ShapeUtils.area(c) < 0) {
    c.reverse();
    P = P.slice().reverse();
  }
  let f = [];
  try {
    f = THREE.ShapeUtils.triangulateShape(c, []);
  } catch (_) {
    /* fan below */
  }
  if (!f.length) f = Array.from({ length: P.length - 2 }, (_, i) => [0, i + 1, i + 2]);
  return [P, f];
}
function leafCluster(pts, n) {
  const [P, F] = flat(blade(pts || LEAF, pts ? 12 : 8)),
    pos = [],
    nor = [],
    idx = [],
    few = [],
    one = [],
    low = P.reduce((a, p, i) => (p[1] < P[a][1] ? i : a), 0),
    tip9 = P.reduce((a, p, i) => (p[1] > P[a][1] ? i : a), 0),
    side9 = [-1, 1].map((s) => P.reduce((a, p, i) => (p[0] * s > P[a][0] * s ? i : a), 0)),
    R = rng(5),
    m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + R() * 0.9,
      tip = 0.25 + R() * 1.25,
      l = 0.7 + R() * 0.5;
    q.setFromEuler(new THREE.Euler(tip, 0, 0));
    const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a);
    m.makeRotationFromQuaternion(turn.multiply(q));
    const from = pos.length / 3,
      ox = (R() - 0.5) * 1.1,
      oy = (R() - 0.5) * 1.1,
      oz = (R() - 0.5) * 0.9;
    for (const [x, y] of P) {
      v.set(x * l, y * l, -0.32 * y * y * l + Math.abs(x) * 0.35 * l).applyMatrix4(m);
      pos.push(v.x + ox, v.y + oy, v.z + oz);
      v.set(-x * 0.8, 0.25, 1)
        .normalize()
        .applyMatrix4(m);
      nor.push(v.x, v.y, v.z);
    }
    for (const t of F) idx.push(...t.map((k) => k + from));
    // from far away a leaf is two triangles over its foot, its tip and its widest places; its shadow one
    few.push(from + low, from + side9[1], from + tip9, from + low, from + tip9, from + side9[0]);
    if (i < 4)
      one.push(
        from + low,
        from + side9[1],
        from + (side9[0] === low ? tip9 : side9[0]),
        ...(i ? [] : [from + side9[1], from + tip9, from + side9[0]]),
      );
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  g.userData.lists = { full: idx, coarse: few, shadow: one };
  return g;
}

// ---------------------------------------------------------------- one mesh with colours in its corners: wood, stems, petals, caps
class Solid {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.C = [];
    this.D = [];
    this.B = [];
    this.i = [];
  }
  add(p, n, c, C, B, D = [0, 0, 0, 0]) {
    this.p.push(...p);
    this.n.push(...n);
    this.c.push(...c);
    this.C.push(...C);
    this.B.push(...B);
    this.D.push(...D);
    return this.p.length / 3 - 1;
  }
  // P: [x, y, z, radius, born][]; col(share, up) -> colour
  tube(P, seg, col, sea = 2, lobes = 0) {
    if (P.length < 2) return;
    const u = new THREE.Vector3(0, 0, 1),
      t = new THREE.Vector3(),
      s = new THREE.Vector3(),
      f = new THREE.Vector3();
    let last = -1;
    P.forEach((q, k) => {
      const a = P[Math.max(0, k - 1)],
        b = P[Math.min(P.length - 1, k + 1)];
      t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      s.crossVectors(t, u);
      if (s.lengthSq() < 0.01) s.set(1, 0, 0);
      s.normalize();
      f.crossVectors(s, t).normalize();
      u.copy(f);
      const from = this.p.length / 3;
      for (let i = 0; i <= seg; i++) {
        const w = (i / seg) * TAU,
          r = q[3] * (1 + lobes * Math.exp(-q[1] * 7) * (0.5 + 0.5 * Math.cos(w * 5)) + (lobes ? 0.05 * Math.sin(w * 3 + q[1] * 5) : 0)),
          c = Math.cos(w),
          d = Math.sin(w),
          nx = s.x * c + f.x * d,
          ny = s.y * c + f.y * d,
          nz = s.z * c + f.z * d;
        this.add([q[0] + nx * r, q[1] + ny * r, q[2] + nz * r], [nx, ny, nz], col(k / (P.length - 1), i), [q[0], q[1], q[2]], [q[4], sea, 0, 0.05]);
      }
      if (last >= 0) for (let i = 0; i < seg; i++) this.i.push(last + i, last + i + 1, from + i, last + i + 1, from + i + 1, from + i);
      last = from;
    });
  }
  ball(x, y, z, r, col, born, sea = 0, sq = 1, seg = 7, dir = null, C = null) {
    const g = new THREE.SphereGeometry(r, seg, Math.max(4, seg - 2));
    g.scale(1, 1, sq);
    if (dir) g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir));
    const a = g.attributes,
      from = this.p.length / 3;
    for (let i = 0; i < a.position.count; i++)
      this.add(
        [a.position.getX(i) + x, a.position.getY(i) + y, a.position.getZ(i) + z],
        [a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)],
        col,
        C || [x, y, z],
        [born, sea, 0, 0.1],
      );
    for (const i of g.index.array) this.i.push(from + i);
    g.dispose();
  }
  // a petal or a blade: grid along its length, w(t) half width, reaches len in direction a, from the point C
  petal(C, a, len, pts, cup, lift, col, born, fold, sea = 0, thin = 0.8, chance = 0.5, tilt = 0) {
    // tilt: one side lies over the next petal, so they never cut each other
    const ny = 9,
      nx = 4,
      dx = Math.cos(a),
      dy = Math.sin(a),
      from = this.p.length / 3,
      W = pts;
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const t = 1 - (1 - j / ny) ** 1.5,
          s = (i / nx) * 2 - 1,
          [wl, wr] = W(t),
          x = s < 0 ? wl * s : wr * s,
          z =
            lift +
            cup * len * (t * t * 0.55 - 0.25 * t) +
            ((x * x) / (len || 1)) * 0.9 * (1 - t * 0.3) +
            0.03 * len * Math.cos(s * 3.14) * (1 - t) +
            tilt * x,
          l = t * len,
          nz = 1,
          sl = -(cup * (1.1 * t - 0.25)),
          sx = (-x / (len || 1)) * 1.8 - tilt;
        const k = 1 / Math.hypot(sl, sx, nz);
        this.add(
          [C[0] + dx * l - dy * x, C[1] + dy * l + dx * x, C[2] + z],
          [(dx * sl - dy * sx) * k, (dy * sl + dx * sx) * k, nz * k],
          col(t, Math.abs(s)),
          C,
          [born, sea, chance, thin],
          [dx, dy, len, fold],
        );
        if (i && j) {
          const q = this.p.length / 3 - 1;
          this.i.push(q - nx - 2, q - nx - 1, q - 1, q - nx - 1, q, q - 1);
        }
      }
    void from;
  }
  done() {
    const g = new THREE.BufferGeometry(),
      F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    F('position', this.p, 3);
    F('normal', this.n, 3);
    F('color', this.c, 3);
    F('aC', this.C, 3);
    F('aD', this.D, 4);
    F('aB', this.B, 4);
    F('aPaint', new Float32Array((this.p.length / 3) * 4), 4);
    g.setIndex(this.i);
    return g;
  }
}
export const widths = (pts) => {
  // a drawn petal as left and right half width at every height
  const P = blade(pts, 40),
    at = (t) => {
      let l = 0,
        r = 0;
      for (let i = 0, k = P.length - 1; i < P.length; k = i++) {
        const a = P[k],
          b = P[i];
        if (a[1] > t !== b[1] > t) {
          const x = a[0] + ((t - a[1]) / (b[1] - a[1])) * (b[0] - a[0]);
          l = Math.max(l, -x);
          r = Math.max(r, x);
        }
      }
      return [l, r];
    };
  const T = Array.from({ length: 33 }, (_, i) => at(clamp(i / 32, 0.015, 0.985)));
  return (t) => {
    const e = t > 0.93 ? Math.sqrt(Math.max(0, 1 - ((t - 0.93) / 0.07) ** 2)) * 0.75 + 0.02 : 1;
    return T[Math.round(clamp(t) * 32)].map((v) => v * e);
  };
};

// ---------------------------------------------------------------- branches
function branches(S, R) {
  const h = S.h,
    step = h * 0.042,
    crown = S.stem ? S.stem * 0.92 : h * 0.1,
    deep = Math.min(1.25, Math.max(...S.cells.map((c) => c[2]))),
    depth = (d) => Math.sqrt(1 - (1 - clamp(d / deep)) ** 2) * deep * 1.05;
  const field = S.cells.filter((c) => c[1] > crown),
    pts = [];
  for (let i = 0; i < 520 && field.length; i++) {
    const c = field[(R() * field.length) | 0];
    if (c[2] < 0.03 * h && R() < 0.5) continue;
    pts.push([c[0], c[1], (R() * 2 - 1) * depth(c[2]) * 0.85, 0, 1e9]);
  }
  const nodes = [],
    add = (x, y, z, up) => {
      nodes.push({ x, y, z, up, kids: 0, r: 0, d: up < 0 ? 0 : nodes[up].d + Math.hypot(x - nodes[up].x, y - nodes[up].y, z - nodes[up].z) });
      const k = nodes.length - 1;
      for (const p of pts) {
        const d = (p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2;
        if (d < p[4]) {
          p[4] = d;
          p[3] = k;
        }
      }
      return k;
    };
  // the trunk follows the drawn stem, then the middle of the crown for a little while
  const top = S.stem ? S.stem + (h - S.stem) * 0.22 : h * 0.24,
    mid = (y) => {
      let a = 0,
        n = 0;
      for (let k = -2; k <= 2; k++) {
        a += S.row(y + k * S.cell * 2).c;
        n++;
      }
      return a / n;
    };
  let k = add(S.row(0).c, -0.08, 0, -1),
    x = S.row(0).c;
  for (let y = step * 0.6; y < top; y += step) {
    const w = mid(y);
    x = lerp(x, y < S.stem ? w : lerp(x, w, 0.25), 0.7);
    k = add(x + Math.sin(((y * 3) / h) * 4) * 0.012 * h, y, Math.sin((y * 5) / h) * 0.012 * h, k);
  }
  const trunk = nodes.length;
  for (let round = 0; round < 90 && pts.length && nodes.length < 620; round++) {
    const pull = new Map();
    for (const p of pts) {
      const n = nodes[p[3]],
        d = Math.sqrt(p[4]) || 1,
        a = pull.get(p[3]) || [0, 0, 0];
      a[0] += (p[0] - n.x) / d;
      a[1] += (p[1] - n.y) / d;
      a[2] += (p[2] - n.z) / d;
      pull.set(p[3], a);
    }
    let grown = 0;
    for (const [i, a] of pull) {
      const n = nodes[i],
        l = Math.hypot(...a);
      if (l < 0.05) {
        a[0] += R() - 0.5;
        a[1] += 0.4;
      }
      const b = n.up >= 0 ? nodes[n.up] : null;
      let dx = a[0] / (l || 1),
        dy = a[1] / (l || 1) + 0.12,
        dz = a[2] / (l || 1);
      if (b) {
        dx += ((n.x - b.x) / step) * 0.35;
        dy += ((n.y - b.y) / step) * 0.35;
        dz += ((n.z - b.z) / step) * 0.35;
      }
      const m = Math.hypot(dx, dy, dz) || 1;
      if (n.kids > 3) continue;
      n.kids++;
      add(n.x + (dx / m) * step, n.y + (dy / m) * step, n.z + (dz / m) * step, i);
      grown++;
    }
    for (let i = pts.length - 1; i >= 0; i--) if (pts[i][4] < (step * 1.7) ** 2) pts.splice(i, 1);
    if (!grown) break;
  }
  // thickness: a branch carries what grows on it
  const E = 2.3,
    sum = new Float64Array(nodes.length),
    far = new Float64Array(nodes.length);
  for (let i = nodes.length - 1; i >= 0; i--) {
    if (!sum[i]) sum[i] = 1;
    far[i] = Math.max(far[i], nodes[i].d);
    if (nodes[i].up >= 0) {
      sum[nodes[i].up] += sum[i];
      far[nodes[i].up] = Math.max(far[nodes[i].up], far[i]);
    }
  }
  const foot = clamp(S.stem ? S.stemW * 0.46 : 0.05 * h, 0.032 * h, 0.11 * h),
    k0 = foot / sum[0] ** (1 / E),
    long = Math.max(...far);
  nodes.forEach((n, i) => {
    n.r = Math.max(0.0045 * h, k0 * sum[i] ** (1 / E));
    if (i < trunk) n.r *= 1 + 0.55 * Math.exp((-n.y / h) * 16);
    n.b = 0.03 + (0.62 * n.d) / long;
  });
  const kids = nodes.map(() => []);
  nodes.forEach((n, i) => {
    if (n.up >= 0) kids[n.up].push(i);
  });
  const chains = [],
    tips = [];
  const walk = (from, first) => {
    const c = from >= 0 ? [nodes[from]] : [];
    let i = first;
    for (;;) {
      c.push(nodes[i]);
      const K = kids[i].sort((a, b) => sum[b] - sum[a]);
      if (!K.length) {
        tips.push(nodes[i]);
        break;
      }
      for (const o of K.slice(1)) walk(i, o);
      i = K[0];
    }
    chains.push(c);
  };
  walk(-1, 0);
  return { nodes, chains, tips, depth, deep, long };
}

// ---------------------------------------------------------------- a plant
const BARK = [
    [0x5a4030, 0x927050],
    [0x66503e, 0xa5886a],
    [0x54423a, 0x8a7060],
  ],
  q9 = new THREE.Quaternion(),
  m9 = new THREE.Matrix4(),
  v9 = new THREE.Vector3(),
  s9 = new THREE.Vector3(),
  Z9 = new THREE.Vector3(0, 0, 1);

function growTree(S, o, R, solid) {
  const B = branches(S, R),
    h = S.h,
    bark = (o.bark || BARK[(o.seed || 1) % 3]).map(lin);
  for (const c of B.chains) {
    const big = c[c.length > 1 ? 1 : 0].r;
    if (big < 0.006 * h) continue;
    const P = c.map((n, i) => [n.x, n.y, n.z, i === 0 && n.y > 0 ? Math.min(n.r, c[1].r * 1.15) : i === c.length - 1 ? n.r * 0.3 : n.r, n.b]);
    solid.tube(
      P,
      big > 0.035 * h ? 10 : big > 0.015 * h ? 6 : 4,
      (f, i) => mul(mix(bark[0], bark[1], 0.5 + 0.5 * Math.sin(i * 2.4 + f * 9)), 0.8 + 0.3 * f),
      2,
      big > 0.04 * h ? 0.5 : 0,
    );
  }
  // leaves: along the edge first (they carry the silhouette), then over the round front and back, a few inside
  const L = [],
    size = clamp(0.05 * h, 0.11, 0.21) * (o.leaf ? 1.25 : 1),
    crown = S.stem ? S.stem * 0.9 : h * 0.02,
    C = S.cells.filter((c) => c[1] > crown),
    tip = B.tips.concat(B.nodes.filter((_, i) => i % 3 === 0 && i > 8));
  const put = (x, y, z, s, shade) => {
    let b = null,
      bd = 1e9;
    for (const t of tip) {
      const d = (t.x - x) ** 2 + (t.y - y) ** 2 + (t.z - z) ** 2;
      if (d < bd) {
        bd = d;
        b = t;
      }
    }
    b = b || { x: 0, y: h / 2, z: 0, b: 0.5 };
    const clump = shade > 0.4 ? 0.16 : 0.3;
    const e = 0.05 * h,
      gx = S.at(x - e, y) - S.at(x + e, y),
      gy = S.at(x, y - e) - S.at(x, y + e),
      gz = (z / (B.deep || 1)) * 1.6 * e;
    v9.set(gx, gy + 0.02 * h, gz + 0.02 * h).normalize();
    s9.set(x - b.x, y - b.y, z - b.z).normalize();
    v9.multiplyScalar(0.62).addScaledVector(s9, 0.5).normalize();
    L.push({
      x: lerp(x, b.x, clump * 0.5),
      y: lerp(y, b.y, clump * 0.5),
      z: lerp(z, b.z, clump),
      n: v9.toArray(),
      s,
      born: clamp(0.09 + 0.85 * (b.b || 0.5) + R() * 0.1, 0, 0.8),
      r: R(),
      shade,
    });
  };
  const area = C.length * S.cell ** 2,
    edge = C.filter((c) => c[2] > size * 0.28 && c[2] < size * 0.28 + S.cell * 1.3),
    wantE = Math.min(560, ((edge.length * S.cell) / size) * 2.8),
    wantF = Math.min(1500, (area / size ** 2) * 3.4);
  if (!edge.length) for (const c of C) if (R() < 0.6) put(c[0], c[1], 0, size * 0.8, 0.9);
  for (let i = 0; i < wantE && edge.length; i++) {
    const c = edge[(((i + R()) / wantE) * edge.length) | 0];
    if (c) put(c[0], c[1], (R() - 0.5) * size * 1.6, size * (0.72 + R() * 0.3), 0.85 + 0.15 * R());
  }
  for (let i = 0; i < wantF && C.length; i++) {
    const c = C[(R() * C.length) | 0];
    if (c[2] < size * 0.3) continue;
    const back = i % 3 === 0,
      z = B.depth(c[2]) * (back ? -1 : 1) * (0.72 + 0.3 * R());
    put(c[0], c[1], z, size * (0.85 + R() * 0.45), 0.62 + 0.38 * R());
  }
  for (let i = 0; i < wantF * 0.3 && C.length; i++) {
    const c = C[(R() * C.length) | 0];
    if (c[2] < size) continue;
    put(c[0], c[1], (R() - 0.5) * B.depth(c[2]), size * 1.2, 0.05 + 0.2 * R());
  }
  const top = S.h;
  for (const l of L) l.shade = clamp(l.shade * (0.62 + (0.5 * (l.y - crown)) / Math.max(0.2, top - crown)));
  const spots = [];
  const face = C.filter((c) => c[2] > 0.045 * h).map((c) => [c[0], c[1], B.depth(c[2]) * 1.03 + 0.01 * h]);
  return { L, face: face.length ? face : C.map((c) => [c[0], c[1], 0.12]), spots, size };
}
export function growFlower(S, o, R, solid) {
  const h = S.h,
    green = lin(o.stemC || 0x4b9a3c),
    dark = mul(green, 0.55),
    pet = lin(o.color || 0xff6fa5),
    base = S.stem || h * 0.15;
  // every thick round place of the drawing is a flower head
  const up = S.cells.filter((c) => c[1] > base * 0.8).sort((a, b) => b[2] - a[2]),
    heads = [];
  for (const c of up) {
    if (c[2] < 0.55 * up[0][2] || heads.length > 6) break;
    if (heads.every((q) => Math.hypot(q[0] - c[0], q[1] - c[1]) > 1.25 * (q[2] + c[2]))) heads.push(c.slice());
  }
  if (!heads.length) heads.push([0, h * 0.8, 0.3]);
  const thick = clamp(S.stem ? S.stemW * 0.34 : 0.03 * h, 0.018 * h, 0.04 * h);
  const main = heads[0],
    P0 = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14,
      y = t * main[1],
      c = y < base ? S.row(y).c : lerp(S.row(base * 0.98).c, main[0], smooth((y - base) / Math.max(0.01, main[1] - base)));
    P0.push([c, y - (i ? 0 : 0.06), -0.13 * h * smooth((y - main[1] + main[2] * 1.5) / (main[2] * 1.1)), thick * (1.25 - 0.5 * t), 0.02 + 0.4 * t]);
  }
  for (let t = 0; t < 2; t++) for (let i = 1; i < 14; i++) P0[i][0] = (P0[i - 1][0] + 2 * P0[i][0] + P0[i + 1][0]) / 4;
  solid.tube(P0, 8, (f, i) => mix(dark, green, 0.45 + 0.4 * f + 0.15 * Math.sin(i * 2)), 2);
  heads.slice(1).forEach((q, k) => {
    const j = 5 + (k % 4),
      a = P0[j],
      P = Array.from({ length: 9 }, (_, i) => {
        const t = i / 8;
        return [lerp(a[0], q[0], t), lerp(Math.min(a[1], q[1]), q[1], t ** 1.5), lerp(a[2], -0.03 * h, t), thick * (0.8 - 0.25 * t), a[4] + 0.25 * t];
      });
    solid.tube(P, 6, (f) => mix(dark, green, 0.5 + 0.4 * f), 2);
  });
  // green leaves on the stem: where the child drew something beside it, otherwise a few of its own
  const lw = widths(o.leaf || LEAF),
    side = [];
  for (let y = 0.06 * h; y < base; y += S.cell) {
    const r = S.row(y),
      c = S.row(base * 0.5).c;
    for (const s of [-1, 1]) {
      const e = s < 0 ? c - r.l : r.r - c;
      if (e > thick * 4.5) side.push([s, y, e]);
    }
  }
  const got = [];
  for (const q of side.sort((a, b) => b[2] - a[2]))
    if (got.length < 6 && got.every((g) => g[0] !== q[0] || Math.abs(g[1] - q[1]) > 0.12 * h)) got.push(q);
  if (!got.length) for (let i = 0; i < 3; i++) got.push([i % 2 ? 1 : -1, base * (0.18 + 0.2 * i), h * (0.2 - 0.03 * i)]);
  got.forEach(([s, y, e], i) => {
    const y0 = Math.max(0.03 * h, y - e * 0.5),
      j = P0.reduce((b, p, k) => (Math.abs(p[1] - y0) < Math.abs(P0[b][1] - y0) ? k : b), 0),
      a = P0[j],
      len = Math.hypot(e, y - y0) * 1.05;
    solid.petal(
      [a[0], a[1], a[2] + thick * 0.5],
      Math.atan2(y - y0, s * e),
      len,
      (t) => lw(t).map((v) => v * len * 0.8),
      0.5,
      0,
      (t, sd) => mul(mix(green, [green[0] * 1.35, green[1] * 1.2, green[2]], sd), 0.7 + 0.4 * t),
      0.18 + (0.2 * j) / 14,
      1.2,
      1,
      0.75,
      R(),
    );
    void i;
  });
  const pw = widths(o.petal || PETAL),
    full = Math.max(...Array.from({ length: 21 }, (_, i) => Math.max(...pw(i / 20)))),
    faces = [];
  heads.forEach((q, qi) => {
    const others = heads.filter((x) => x !== q),
      reach = (a) => {
        let l = q[2] * 0.7;
        for (; l < h; l += S.cell * 0.8) {
          const x = q[0] + Math.cos(a) * l,
            y = q[1] + Math.sin(a) * l;
          if (!S.at(x, y) || (y < base && q[1] - y > q[2]) || others.some((e) => Math.hypot(e[0] - x, e[1] - y) < (l * e[2]) / q[2])) break;
        }
        return Math.max(l, q[2] * 0.8);
      };
    const K = 72,
      far = Array.from({ length: K }, (_, i) => reach((i / K) * TAU)),
      mean = far.reduce((a, b) => a + b) / K;
    let peaks = [];
    for (let i = 0; i < K; i++) {
      let top = true;
      for (let d = -4; d <= 4; d++) if (far[(i + d + K) % K] > far[i] + (d < 0 ? 0 : 1e-6)) top = false;
      if (top && far[i] > mean * 1.06) peaks.push((i / K) * TAU);
    }
    if (peaks.length < 4 || peaks.length > 16) {
      const n = o.petal ? 8 : 11;
      peaks = Array.from({ length: n }, (_, i) => Math.PI / 2 + (i / n) * TAU);
    }
    while (peaks.length < 8)
      peaks = peaks.flatMap((a, i) => {
        const b = i < peaks.length - 1 ? peaks[i + 1] : peaks[0] + TAU;
        return [a, (a + b) / 2];
      });
    const n = peaks.length,
      at = (a) => {
        const f = ((((a / TAU) * K) % K) + K) % K,
          i = f | 0;
        return lerp(far[i], far[(i + 1) % K], f - i);
      },
      C = [q[0], q[1], 0.02 * h],
      born = 0.52 + 0.05 * qi;
    const layer = (as, k, z, cup, shade, b) =>
      as.forEach((a, i) => {
        const len = at(a) * k,
          wide = clamp(((0.72 * Math.tan(Math.min(TAU / as.length, 1.2) / 2)) / full) * 1.12, 0.55, 1.5),
          W = (t) => pw(t).map((v) => v * len * wide);
        solid.petal(
          C,
          a,
          len,
          W,
          cup,
          z,
          (t, s) => {
            const deep = [pet[0] * 0.72, pet[1] * 0.45, pet[2] * 0.62],
              pale = mix(pet, [1, 1, 1], 0.32);
            return mul(mix(mix(deep, pet, smooth(t * 2.2)), pale, smooth((t - 0.55) * 2) * 0.7 + s * 0.08), shade);
          },
          b + i * 0.006,
          1.45,
          0,
          0.85,
          R(),
          0.3,
        );
      });
    // a rippled sheet behind the petals reaches the drawn line everywhere: heart, star or cloud stays what it is
    if (!o.petal) {
      const from = solid.p.length / 3,
        nr = 6,
        na = 96;
      for (let i = 0; i < na; i++) {
        const a = (i / na) * TAU,
          dx = Math.cos(a),
          dy = Math.sin(a),
          len = at(a);
        for (let j = 0; j <= nr; j++) {
          const t = j / nr,
            rip = Math.sin(a * 16) * 0.022 * len * t,
            z = -0.05 * h + len * (0.17 * t * t - 0.14 * t) + rip,
            sl = -(0.34 * t - 0.14);
          solid.add(
            [C[0] + dx * len * t, C[1] + dy * len * t, C[2] + z],
            new THREE.Vector3(dx * sl - dy * -Math.cos(a * 16) * 0.45 * t, dy * sl + dx * -Math.cos(a * 16) * 0.45 * t, 1).normalize().toArray(),
            mul(mix([pet[0] * 0.6, pet[1] * 0.34, pet[2] * 0.55], pet, smooth(t * 1.15)), 0.95),
            C,
            [born - 0.03, 0, 0.5, 0.85],
            [dx, dy, len, 1.45],
          );
          if (j) {
            const q = from + i * (nr + 1) + j,
              k = from + ((i + 1) % na) * (nr + 1) + j;
            solid.i.push(q - 1, q, k, q - 1, k, k - 1);
          }
        }
      }
    } else
      layer(
        peaks.map((a, i) => (a + (peaks[(i + 1) % n] + (i === n - 1 ? TAU : 0))) / 2),
        0.93,
        -0.035 * h,
        0.28,
        0.8,
        born,
      );
    layer(peaks, o.petal ? 1 : 0.86, 0, 0.4, 0.97, born + 0.04);
    layer(
      peaks.map((a, i) => (a + (peaks[(i + 1) % n] + (i === n - 1 ? TAU : 0))) / 2 + 0.1),
      0.58,
      0.03 * h,
      0.75,
      1.12,
      born + 0.1,
    );
    const cr = Math.min(q[2] * 0.42, mean * 0.3),
      gold = lin(o.heart || 0xffb91e),
      brown = lin(0x9a5410);
    solid.ball(q[0], q[1], 0.055 * h, cr, brown, born + 0.06, 0, 0.55, 12);
    for (let i = 0; i < 46; i++) {
      const f = Math.sqrt((i + 0.5) / 46),
        a = i * GA,
        x = Math.cos(a) * f * cr * 0.95,
        y = Math.sin(a) * f * cr * 0.95,
        z = Math.sqrt(1 - f * f * 0.85) * cr * 0.55;
      solid.ball(q[0] + x, q[1] + y, 0.055 * h + z, cr * 0.115, mix(gold, brown, f < 0.45 ? 0.35 : 0), born + 0.1 + 0.06 * f, 0, 1.1, 5);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      faces.push([q[0] + Math.cos(a) * at(a) * 0.62, q[1] + Math.sin(a) * at(a) * 0.62, 0.06 * h]);
    }
  });
  return { L: [], face: faces, spots: [], size: 0.1 * h, heads };
}
function growShroom(S, o, R, solid) {
  const h = S.h,
    P = S.edge(),
    cx = (S.x0 + S.x1) / 2,
    k = Math.max(h, S.x1 - S.x0) / 2,
    raw = P.map(([x, y]) => [(x - cx) / k, (y - h / 2) / k]);
  raw.push(raw[0].slice());
  const g = puffGeometry(raw, 0.5, 64),
    p = g.attributes.position,
    n = g.attributes.normal,
    cap = lin(o.color || 0xe8402c),
    cream = lin(0xfff0d8),
    dim = lin(0xd9b48a),
    base = S.stem || h * 0.3,
    used = new Int32Array(p.count).fill(-1),
    faces = [],
    z9 = S.kind === 'shroom' || S.stem ? 1.25 : 1;
  const see = (i) => {
    if (used[i] < 0) {
      const x = p.getX(i) * k + cx,
        y = p.getY(i) * k + h / 2,
        z = p.getZ(i) * k,
        up = smooth((y - base) / (0.06 * h) + 0.5),
        zz = z * lerp(1, z9, up),
        under = smooth((0.16 * h - (y - base)) / (0.16 * h));
      const c = mix(mix(dim, cream, clamp(y / base)), mix(cap, mul(cap, 0.62), under * 0.8), S.stem ? up : smooth((y / h) * 3));
      used[i] = solid.add([x, y, zz], [n.getX(i), n.getY(i), n.getZ(i)], c, [S.row(y).c, y, 0], [0.05 + (0.5 * y) / h, 2, 0, 0.12]);
      if (z > 0.1 * h && y > base + 0.08 * h && R() < 0.2) faces.push([x, y, zz * 0.98]);
    }
    return used[i];
  };
  for (const i of g.index.array) solid.i.push(see(i));
  const spots = [];
  for (const f of faces.sort(() => R() - 0.5))
    if (spots.length < 15 && spots.every((s) => Math.hypot(s[0] - f[0], s[1] - f[1]) > 0.15 * h)) spots.push(f);
  for (const [x, y, z] of spots) {
    const e = 0.02 * h,
      d = new THREE.Vector3(S.at(x - e, y) - S.at(x + e, y), S.at(x, y - e) - S.at(x, y + e), e * 1.3).normalize();
    solid.ball(x, y, z, h * (0.032 + 0.035 * R()), lin(0xfffaf0), 0.62 + 0.1 * R(), 0, 0.32, 10, d);
  }
  return { L: [], face: faces.length ? faces : S.cells.filter((c) => c[2] > 0.06 * h).map((c) => [c[0], c[1], 0.2]), spots: [], size: 0.1 * h };
}

/** A picture for a fruit or blossom that has none: soft light and shade in one colour. */
export function plainPicture(color, look = 'fruit') {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = color;
  x.fillRect(0, 0, 128, 128);
  const g = look === 'fruit' ? x.createRadialGradient(46, 40, 4, 64, 64, 78) : x.createRadialGradient(64, 64, 4, 64, 64, 62);
  if (look === 'fruit') {
    g.addColorStop(0, 'rgba(255,240,190,.55)');
    g.addColorStop(0.4, 'rgba(255,220,120,.0)');
    g.addColorStop(1, 'rgba(70,0,40,.35)');
  } else {
    g.addColorStop(0, '#ffd23c');
    g.addColorStop(0.2, '#ffc030');
    g.addColorStop(0.24, 'rgba(255,60,130,.5)');
    g.addColorStop(0.6, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(255,255,255,.35)');
  }
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return finishPicture(c);
}
export function finishPicture(c) {
  const x = c.getContext('2d'),
    s = c.width;
  x.fillStyle = '#5b3a20';
  x.fillRect(0, s * 0.95, s * 0.05, s * 0.05);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 2;
  return t;
}
export function thingGeometry(pts, look) {
  // hangs from its stalk (fruit) or sits on its middle (blossom)
  const n = pts.length,
    P = n > 90 ? pts.filter((_, i) => i % Math.ceil(n / 80) === 0) : pts.slice(),
    a = P[0],
    b = P[P.length - 1];
  if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-4) P.push(a.slice());
  const g = puffGeometry(P, look === 'fruit' ? 0.62 : 0.16, look === 'fruit' ? 20 : 11).clone();
  g.scale(0.5, 0.5, 0.5);
  if (look !== 'fruit') {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.5 * (p.getX(i) ** 2 + p.getY(i) ** 2));
    g.computeVertexNormals();
    return compact(g);
  }
  let top = -9;
  for (const [x, y] of P) if (Math.abs(x) < 0.3) top = Math.max(top, y);
  if (top < -1) top = 1;
  const st = new THREE.CylinderGeometry(0.022, 0.034, 0.34, 5, 1, true);
  st.translate(0, top * 0.5 + 0.1, 0);
  const uv = st.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.02, 0.02);
  g.translate(0, -top * 0.5 - 0.24, 0);
  st.translate(0, -top * 0.5 - 0.24, 0);
  return compact(mergeGeometries([g, st]));
}
function compact(g) {
  const id = g.index.array,
    to = new Map(),
    at = g.attributes,
    o = { position: [], normal: [], uv: [] },
    idx = [];
  for (const i of id) {
    let k = to.get(i);
    if (k === undefined) {
      k = to.size;
      to.set(i, k);
      for (const n in o) {
        const a = at[n];
        for (let c = 0; c < a.itemSize; c++) o[n].push(a.array[i * a.itemSize + c]);
      }
    }
    idx.push(k);
  }
  const r = new THREE.BufferGeometry();
  for (const n in o) r.setAttribute(n, new THREE.Float32BufferAttribute(o[n], at[n].itemSize));
  r.setIndex(idx);
  g.dispose();
  return r;
}

/**
 * spec: { strokes, kind, seed, leafC, color, leaf, petal, log: [['w', x, y, dx, dy, r] | ['p', x, y, r, color]], fruit: { pts, tex }, blossom: { pts, tex }, fr: [[x, y, z, scale]] }
 * filled: the strokes are outlines; grow: a way of building of its own (garden-grow.js); bark: [dark, light].
 * All of it can be saved as text; the plant is the same again when made from it.
 */
export function createPlant(spec, G) {
  const S = readShape(spec.strokes, spec.filled),
    P = plantUniforms(),
    group = new THREE.Group(),
    R = rng(spec.seed || 7),
    kind = KINDS.includes(spec.kind) ? spec.kind : S.kind,
    solid = new Solid(),
    own = [];
  P.uH.value = S.h;
  P.uLeafC.value.set(spec.leafC || '#55a83c');
  const mats = [];
  const M = (m, mode, U = P) => {
      patch(m, mode, G, U);
      mats.push(m);
      return m;
    },
    D = (mode) => {
      const m = depthOf(mode, G, P);
      mats.push(m);
      return m;
    };
  // the sprout that comes first and goes again when the stem is there
  const fx = S.row(0).c,
    wide = clamp(S.h * 0.1, 0.22, 0.5),
    sprig = (y, a, len, born) =>
      solid.petal(
        [fx, y, 0.06],
        a,
        len,
        (t) => {
          const v = 0.3 * len * Math.sin(Math.min(1, t * 1.02) * Math.PI) ** 0.7;
          return [v, v];
        },
        0.6,
        0,
        (t) => mix(lin(0x6fbf3a), lin(0xd2f088), t),
        born,
        1.3,
        3,
        1,
      );
  {
    const n0 = solid.D.length;
    for (const s of [-1, 1]) {
      sprig(0.46, s > 0 ? 0.55 : Math.PI - 0.55, 0.62, 0.02);
      sprig(0.74, s > 0 ? 1.1 : Math.PI - 1.1, 0.42, 0.08);
    }
    for (let i = n0; i < solid.D.length; i += 4) solid.D[i] = solid.D[i + 1] = 0;
  }
  solid.tube(
    [
      [fx, 0, 0.03, 0.06, 0],
      [fx, 0.4, 0.05, 0.045, 0.01],
      [fx, 0.78, 0.05, 0.03, 0.05],
    ],
    6,
    () => lin(0x8fce5a),
    3,
  );
  {
    const g = new THREE.SphereGeometry(1, 16, 6, 0, TAU, 0, Math.PI / 2),
      p = g.attributes.position,
      from = solid.p.length / 3;
    for (let i = 0; i < p.count; i++) {
      const k = 1 + 0.12 * Math.sin(p.getX(i) * 9) * Math.cos(p.getZ(i) * 7);
      solid.add(
        [fx + p.getX(i) * wide * 1.5 * k, p.getY(i) * 0.1 * k - 0.02, p.getZ(i) * wide * 1.15 * k],
        [p.getX(i), p.getY(i) + 0.5, p.getZ(i)],
        mul(lin(0x6d4a30), 0.85 + 0.3 * R()),
        [fx, 0, 0],
        [-0.12, 2, 0, 0],
      );
    }
    for (const i of g.index.array) solid.i.push(from + i);
    g.dispose();
  }
  const made = (spec.grow || (kind === 'flower' ? growFlower : kind === 'shroom' ? growShroom : growTree))(S, spec, R, solid),
    geo = solid.done();
  own.push(geo);
  const body = new THREE.Mesh(
    geo,
    M(new THREE.MeshLambertMaterial({ vertexColors: true, side: kind === 'flower' ? THREE.DoubleSide : THREE.FrontSide }), 'solid'),
  );
  body.customDepthMaterial = D('solid');
  body.castShadow = true;
  body.receiveShadow = kind !== 'flower';
  P.uGlow.value = kind === 'tree' ? 0.1 : 0.5;
  body.frustumCulled = false;
  group.add(body);
  {
    // the shadow of a tree needs the trunk and the boughs, not the twigs between the leaves; that of a flower a simpler petal
    const a = geo.attributes.position,
      c = geo.attributes.aC,
      full = [...geo.index.array],
      thick = (i) => Math.hypot(a.getX(i) - c.getX(i), a.getY(i) - c.getY(i), a.getZ(i) - c.getZ(i)) > 0.014 * S.h;
    levels(body, { full, shadow: kind === 'tree' ? only(geo, (i, j, k) => thick(i) && thick(j) && thick(k)) : coarser(geo, 900) });
  }
  const L = made.L;
  // leaves with a colour of their own (needles) keep it through the seasons until the child paints them
  const unpainted = () => L.forEach((l, i) => lp.array.set(l.tone ? [...l.tone, 1] : [0, 0, 0, 0], i * 4));
  let crowded = false,
    leaves = null,
    leafUse = () => {},
    lp = null;
  const base = { solid: geo.attributes.position.array.slice(), c: geo.attributes.aC.array.slice() };
  const setLeaf = (l, i) => {
    if (l.q) {
      leaves.setMatrixAt(i, m9.compose(v9.set(l.X, l.Y, l.z), l.q, s9.set(l.sx, l.sy, l.sz)));
      return;
    }
    q9.setFromUnitVectors(Z9, v9.set(...l.n));
    q9.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((((l.r * 17) % 1) - 0.5) * 1.7, (((l.r * 29) % 1) - 0.5) * 1.7, l.r * 40)));
    m9.compose(v9.set(l.X, l.Y, l.z), q9, s9.setScalar(l.s));
    leaves.setMatrixAt(i, m9);
  };
  if (L.length) {
    for (let i = L.length - 1; i > 0; i--) {
      const j = (R() * (i + 1)) | 0;
      [L[i], L[j]] = [L[j], L[i]];
    }
    const g = made.geo || leafCluster(spec.leaf, spec.leaf ? 4 : 5),
      inf = new Float32Array(L.length * 4),
      out = new Float32Array(L.length * 3);
    lp = new THREE.InstancedBufferAttribute(new Float32Array(L.length * 4), 4);
    L.forEach((l, i) => {
      inf.set([l.born, l.r, l.shade, 0], i * 4);
      out.set(l.n, i * 3);
      l.X = l.x;
      l.Y = l.y;
    });
    g.setAttribute('aInf', new THREE.InstancedBufferAttribute(inf, 4));
    g.setAttribute('aOut', new THREE.InstancedBufferAttribute(out, 3));
    g.setAttribute('aPaint', lp);
    unpainted();
    own.push(g);
    leaves = new THREE.InstancedMesh(g, M(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), 'leaf'), L.length);
    leaves.customDepthMaterial = D('leaf');
    L.forEach(setLeaf);
    leaves.castShadow = leaves.receiveShadow = true;
    leaves.frustumCulled = false;
    const all = L.length;
    leafUse = levels(leaves, g.userData.lists);
    const [before, after] = [leaves.onBeforeShadow, leaves.onAfterShadow];
    leaves.onBeforeShadow = () => {
      before();
      leaves.count = Math.ceil(all * 0.45);
    };
    leaves.onAfterShadow = () => {
      after();
      leaves.count = leaves.userData.n || all;
    };
    group.add(leaves);
  }
  // ---- pulling and painting: a list of steps, played again when the plant is made again
  const warp = (p, w) => {
      const [, x, y, dx, dy, r] = w,
        k = Math.exp(-((p[0] - x) ** 2 + (p[1] - y) ** 2) / (r * r)) * clamp(p[1] / (0.12 * S.h));
      p[0] += dx * k;
      p[1] = Math.max(0, p[1] + dy * k);
      return p;
    },
    warps = [];
  const place = (x, y) => {
    const p = [x, y];
    for (const w of warps) warp(p, w);
    return p;
  };
  const things = {};
  function follow(w, whole) {
    // move everything by one more pull
    const pa = geo.attributes.position,
      ca = geo.attributes.aC,
      q = [0, 0];
    for (let i = 0; i < pa.count; i++)
      for (const a of [pa.array, ca.array]) {
        q[0] = a[i * 3];
        q[1] = a[i * 3 + 1];
        if (q[1] <= 0) continue;
        warp(q, w);
        a[i * 3] = q[0];
        a[i * 3 + 1] = q[1];
      }
    pa.needsUpdate = ca.needsUpdate = true;
    if (leaves) {
      L.forEach((l, i) => {
        q[0] = l.X;
        q[1] = l.Y;
        warp(q, w);
        l.X = q[0];
        l.Y = q[1];
        setLeaf(l, i);
      });
      leaves.instanceMatrix.needsUpdate = true;
    }
    if (whole) {
      geo.computeVertexNormals();
      hang();
    }
  }
  function reset() {
    geo.attributes.position.array.set(base.solid);
    geo.attributes.aC.array.set(base.c);
    L.forEach((l) => {
      l.X = l.x;
      l.Y = l.y;
    });
    warps.length = 0;
  }
  function dab(x, y, r, color) {
    const c = new THREE.Color(color),
      wash = (a, i, k) => {
        const o = i * 4,
          was = a[o + 3],
          to = Math.max(was, k);
        for (let e = 0; e < 3; e++) a[o + e] = lerp(was > 0.02 ? a[o + e] : [c.r, c.g, c.b][e], [c.r, c.g, c.b][e], k);
        a[o + 3] = to;
      };
    let n = 0;
    L.forEach((l, i) => {
      const d = Math.hypot(l.X - x, l.Y - y);
      if (d < r) {
        wash(lp.array, i, smooth((r - d) / (0.45 * r)));
        n++;
      }
    });
    if (n) lp.needsUpdate = true;
    const pa = geo.attributes.position.array,
      a = geo.attributes.aPaint,
      sea = geo.attributes.aB.array;
    for (let i = 0; i < a.count; i++) {
      if (sea[i * 4 + 1] > 2.5) continue;
      const d = Math.hypot(pa[i * 3] - x, pa[i * 3 + 1] - y);
      if (d < r) {
        wash(a.array, i, smooth((r - d) / (0.45 * r)));
        n++;
      }
    }
    if (n) a.needsUpdate = true;
    return n;
  }
  // ---- fruit and blossoms
  const slots = (() => {
    let F = made.face.filter((c) => kind !== 'tree' || c[1] > (S.stem || 0) + 0.15 * S.h);
    if (F.length < 9) F = made.face.slice();
    const o = [],
      want = kind === 'tree' ? 30 : 10;
    for (let gap = 0.2 * S.h; o.length < want && gap > 0.04 * S.h; gap *= 0.82)
      for (let t = 0; t < 90 && o.length < want; t++) {
        const f = F[(R() * F.length) | 0];
        if (f && o.every((q) => Math.hypot(q[0] - f[0], q[1] - f[1]) > gap)) o.push(f);
      }
    return o;
  })();
  function hang() {
    for (const k in things) {
      const T = things[k];
      T.at.forEach((f, i) => {
        const [x, y] = place(f[0], f[1]),
          s = f[4] ? 0 : f[3];
        if (k === 'fruit') q9.identity();
        else q9.setFromUnitVectors(Z9, v9.set((f[0] % 0.37) * 0.9, (f[1] % 0.31) * 0.9 + 0.1, 1).normalize());
        T.mesh.setMatrixAt(i, m9.compose(v9.set(x, y, f[2] + (k === 'fruit' ? 0.08 : 0.1)), q9, s9.setScalar(Math.max(1e-4, s))));
      });
      T.mesh.instanceMatrix.needsUpdate = true;
    }
  }
  const Pg = { ...P, uGlow: { value: 1.1 } }; // blossoms shine at night, fruit does not
  function bear(name, pts, tex, at, spring = 0) {
    // name: fruit or blossom
    if (things[name]) {
      const T = things[name];
      group.remove(T.mesh);
      T.mesh.geometry.dispose();
      T.mesh.dispose();
      T.tex.dispose();
      mats.splice(mats.indexOf(T.mesh.material), 1);
      T.mesh.material.dispose();
      delete things[name];
    }
    if (!pts) return null;
    const big = clamp(
        (name === 'fruit' ? 0.115 : 0.078) * Math.min(S.h, 1.5 * (S.x1 - S.x0)) * (kind === 'flower' ? 0.6 : 1),
        0.16,
        name === 'fruit' ? 0.46 : 0.3,
      ),
      n = Math.min(name === 'fruit' ? 9 : 21, slots.length);
    at =
      at ||
      slots
        .slice(name === 'fruit' ? 0 : slots.length > 23 ? 9 : 0, (name === 'fruit' ? 0 : slots.length > 23 ? 9 : 0) + n)
        .map((s) => [+s[0].toFixed(3), +s[1].toFixed(3), +s[2].toFixed(3), +(big * (0.88 + 0.24 * R())).toFixed(3), 0]);
    const g = thingGeometry(pts, name),
      inf = new Float32Array(at.length * 4);
    at.forEach((f, i) =>
      inf.set(
        [name === 'fruit' ? 0.74 + 0.1 * (i / at.length) : 0.6 + 0.2 * (i / at.length), (i * 0.377) % 1, spring, name === 'fruit' ? 1 : 0.15],
        i * 4,
      ),
    );
    g.setAttribute('aInf', new THREE.InstancedBufferAttribute(inf, 4));
    const m = new THREE.InstancedMesh(
      g,
      M(
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: name === 'fruit' ? 0.32 : 0.7,
          side: name === 'fruit' ? THREE.FrontSide : THREE.DoubleSide,
        }),
        'thing',
        name === 'fruit' ? P : Pg,
      ),
      Math.max(1, at.length),
    );
    m.count = at.length;
    m.customDepthMaterial = D('thing');
    m.castShadow = name === 'fruit';
    if (name !== 'fruit') m.userData.noShadow = 1; // the kit lets everything else cast one
    m.frustumCulled = false;
    const use = levels(m, {
      full: [...g.index.array],
      coarse: coarser(g, name === 'fruit' ? 200 : 140),
      ...(name === 'fruit' ? { shadow: coarser(g, 50) } : {}),
    });
    use(crowded ? 'coarse' : 'full');
    things[name] = { mesh: m, at, tex, pts, big, spring, use };
    group.add(m);
    hang();
    return at;
  }
  for (const e of spec.log || [])
    if (e[0] === 'w') {
      warps.push(e);
      follow(e);
    } else dab(e[1], e[2], e[3], e[4]);
  if (warps.length) geo.computeVertexNormals();
  // ---- colours from the painting table: colour(x, y) in plant units gives [r, g, b] where the child has painted, else null
  function tint(colour) {
    if (lp) {
      unpainted();
      L.forEach((l, i) => {
        const c = colour(l.x, l.y);
        if (c) lp.array.set([...c, 1], i * 4);
      });
      lp.needsUpdate = true;
    }
    const a = geo.attributes.aPaint,
      sea = geo.attributes.aB.array;
    a.array.fill(0);
    for (let i = 0; i < a.count; i++)
      if (sea[i * 4 + 1] < 2.5 && sea[i * 4] >= 0) {
        const c = colour(base.solid[i * 3], base.solid[i * 3 + 1]);
        if (c) a.array.set([...c, 1], i * 4);
      }
    a.needsUpdate = true;
  }
  let pulling = null; // one pull while the finger is still moving: always worked out from how it was before
  function preview(w) {
    const pa = geo.attributes.position.array,
      ca = geo.attributes.aC.array;
    if (!pulling) pulling = { p: pa.slice(), c: ca.slice(), l: L.map((l) => [l.X, l.Y]) };
    else {
      pa.set(pulling.p);
      ca.set(pulling.c);
      L.forEach((l, i) => {
        [l.X, l.Y] = pulling.l[i];
      });
      warps.pop();
    }
    const e = ['w', ...w.map((v) => +v.toFixed(3))];
    warps.push(e);
    follow(e);
    hang();
    return e;
  }
  let grown = 1,
    speed = 0;
  const bounds = () => {
    let a = 1e9,
      b = -1e9,
      c = 0;
    const see = (x, y) => {
      a = Math.min(a, x);
      b = Math.max(b, x);
      c = Math.max(c, y);
    };
    if (L.length) L.forEach((l) => see(l.X, l.Y));
    const p = geo.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) see(p[i], p[i + 1]);
    return { x0: a, x1: b, h: c };
  };
  const plant = {
    group,
    spec,
    S,
    kind,
    U: P,
    things,
    face: made.face,
    shown: () => ({ geo, leaves: L }), // full-grown, in the units of `box`
    box: bounds(),
    slots,
    tris: () => {
      let n = 0;
      group.traverse((o) => {
        if (o.isMesh) n += (o.geometry.index.count / 3) * (o.isInstancedMesh ? o.count : 1);
      });
      return n;
    },
    start(sec = 5) {
      grown = 0;
      speed = 1 / sec;
      plant.tick(0);
    },
    get growing() {
      return grown < 1;
    },
    get grown() {
      return grown;
    },
    tick(dt) {
      for (const k in things) if (things[k].spring) things[k].mesh.visible = G.uW0.value.x + G.uW1.value.x > 0.01;
      if (grown < 1) {
        grown = Math.min(1, grown + dt * speed);
      }
      P.uGrow.value = grown * 1.02;
      const k = lerp(0.5, 1, smooth(grown * 1.25));
      group.scale.setScalar(k * (plant.size || 1));
      if (P.uPerk.value > 0.001) P.uPerk.value *= Math.exp(-dt * 1.6);
      else P.uPerk.value = 0;
    },
    perk(k = 1) {
      P.uPerk.value = Math.max(P.uPerk.value, k);
    },
    /** distance of a point (plant units) from the nearest part, 0 on it */
    away(x, y) {
      let d = 1e9;
      if (L.length) for (const l of L) d = Math.min(d, Math.hypot(l.X - x, l.Y - y) - l.s * 0.9);
      const p = geo.attributes.position.array;
      for (let i = 0; i < p.length; i += 9) d = Math.min(d, Math.hypot(p[i] - x, p[i + 1] - y) - 0.05);
      return Math.max(0, d);
    },
    pull(w, last) {
      const e = ['w', ...w.map((v) => +v.toFixed(3))];
      warps.push(e);
      follow(e, last);
      return e;
    },
    settle() {
      geo.computeVertexNormals();
      hang();
      plant.box = bounds();
    },
    replay(log) {
      reset();
      if (lp) unpainted();
      geo.attributes.aPaint.array.fill(0);
      if (lp) lp.needsUpdate = true;
      geo.attributes.aPaint.needsUpdate = true;
      for (const e of log)
        if (e[0] === 'w') {
          warps.push(e);
          follow(e);
        } else dab(e[1], e[2], e[3], e[4]);
      geo.attributes.position.needsUpdate = geo.attributes.aC.needsUpdate = true;
      L.forEach(setLeaf);
      if (leaves) leaves.instanceMatrix.needsUpdate = true;
      plant.settle();
    },
    dab,
    tint,
    preview,
    pulled() {
      pulling = null;
      plant.settle();
    },
    bear,
    hang,
    place,
    /** Fewer but bigger leaves when many plants stand in the garden. */
    lod(k, coarse = false, crowd = false) {
      crowded = crowd;
      for (const n in things) things[n].use(crowd ? 'coarse' : 'full');
      if (things.fruit) things.fruit.mesh.castShadow = !crowd; // lost in the shadow of the crown anyway
      if (leaves) {
        leafUse(coarse ? 'coarse' : 'full');
        leaves.userData.n = Math.ceil(L.length * k);
        leaves.count = leaves.userData.n;
        P.uBig.value = Math.min(1.45, 1 / Math.sqrt(k));
      }
    },
    get leaves() {
      return L.length;
    },
    fruitAt: (name, i) => {
      const f = things[name].at[i],
        [x, y] = place(f[0], f[1]);
      return [x, y - (name === 'fruit' ? f[3] * 0.55 : 0), f[2] + 0.1];
    },
    dispose() {
      group.removeFromParent();
      own.forEach((g) => g.dispose());
      if (leaves) leaves.dispose();
      for (const k in things) {
        things[k].mesh.geometry.dispose();
        things[k].mesh.dispose();
        things[k].tex.dispose();
      }
      mats.forEach((m) => m.dispose());
    },
  };
  return plant;
}
