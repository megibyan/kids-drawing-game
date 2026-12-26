// Storybook children for the dress-up stage: the solids (body suit, skin, shoes, hair) as one skinned mesh and the drawn face as another.
// Every child has the same doll body, so any costume fits everybody. Feet stand on y = 0, the crown of the head is at about 1.2.
import * as THREE from 'three';
import { readFace, tellFace, own, headScale, headOf, hairOver, glassesPart, paintFace, beardColour } from './dress-face.js';

export const TAU = Math.PI * 2,
  PI = Math.PI;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const rand = (s) => () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const rgb = (hex) => {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
};
export const V = {
  add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit: (a) => {
    const l = Math.hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  mix: (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)],
};

// ------------------------------------------------------------------ the doll in numbers (rest pose = arms held out, as while drawing)
export const DOLL = {
  hip: 0.46,
  chest: 0.6,
  neck: 0.775,
  head: [0, 0.975, 0],
  headR: [0.214, 0.207, 0.2],
  shoulder: [0.098, 0.712],
  armDir: [0.914, -0.406],
  upper: 0.125,
  fore: 0.125,
  hand: 0.052,
  armR: 0.044,
  legX: 0.062,
  knee: 0.262,
  ankle: 0.075,
  legR: 0.062,
  top: 1.2,
};
const D = DOLL;
export const armPoint = (s, t) => [s * (D.shoulder[0] + D.armDir[0] * t), D.shoulder[1] + D.armDir[1] * t, 0];
const WRIST = D.upper + D.fore,
  HANDC = WRIST + D.hand * 0.75;

export const BONES = ['hips', 'chest', 'head', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR', 'hairL', 'hairR', 'hairB'];
export const B = Object.fromEntries(BONES.map((n, i) => [n, i]));
const PARENT = {
  hips: null,
  chest: 'hips',
  head: 'chest',
  armL: 'chest',
  foreL: 'armL',
  armR: 'chest',
  foreR: 'armR',
  legL: 'hips',
  shinL: 'legL',
  footL: 'shinL',
  legR: 'hips',
  shinR: 'legR',
  footR: 'shinR',
  hairL: 'head',
  hairR: 'head',
  hairB: 'head',
};
const REST = {
  hips: [0, D.hip, 0],
  chest: [0, D.chest, 0],
  head: [0, D.neck, 0],
  armL: armPoint(1, 0),
  foreL: armPoint(1, D.upper),
  armR: armPoint(-1, 0),
  foreR: armPoint(-1, D.upper),
  legL: [D.legX, D.hip - 0.02, 0],
  shinL: [D.legX + 0.003, D.knee, 0],
  footL: [D.legX + 0.006, D.ankle, 0],
  legR: [-D.legX, D.hip - 0.02, 0],
  shinR: [-D.legX - 0.003, D.knee, 0],
  footR: [-D.legX - 0.006, D.ankle, 0],
};

// ------------------------------------------------------------------ soft solids: distance functions and a skin over them
export const ell = (x, y, z, rx, ry, rz, k = 0.04) => [0, x, y, z, rx, ry, rz, k];
export const cone = (a, b, ra, rb, k = 0.04) => [1, ...a, ...b, ra, rb, k];
const ring = (y, z, R, r, k = 0.01, tilt = 0) => [2, y, z, R, r, k, tilt];
const far3 = (a, b, c) => Math.sqrt(a * a + b * b + c * c); // asked a million times for one body: Math.hypot is ten times as slow
function dist(e, x, y, z) {
  if (e[0] === 0) {
    const a = (x - e[1]) / e[4],
      b = (y - e[2]) / e[5],
      c = (z - e[3]) / e[6],
      q = far3(a, b, c);
    return q < 1e-5 ? -Math.min(e[4], e[5], e[6]) : (q * (q - 1)) / far3(a / e[4], b / e[5], c / e[6]);
  }
  if (e[0] === 1) {
    const bx = e[4] - e[1],
      by = e[5] - e[2],
      bz = e[6] - e[3],
      px = x - e[1],
      py = y - e[2],
      pz = z - e[3];
    const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
    return far3(px - bx * t, py - by * t, pz - bz * t) - lerp(e[7], e[8], t);
  }
  const yy = y - e[1] - (z - e[2]) * e[6],
    q = far3(x, z - e[2], 0) - e[3];
  return far3(q, yy, 0) - e[4];
}
export function solid(prims) {
  const L = prims.map((e) => Float64Array.from(e)),
    K = prims.map((e) => e[e.length === 8 && e[0] === 0 ? 7 : e[0] === 1 ? 9 : 5]);
  return (x, y, z) => {
    let d = 1e3;
    for (let i = 0; i < L.length; i++) {
      const f = dist(L[i], x, y, z),
        k = K[i],
        h = Math.max(k - Math.abs(d - f), 0) / k;
      d = Math.min(d, f) - h * h * k * 0.25;
    }
    return d;
  };
}
export function gradient(f, p, e = 0.003) {
  return V.unit([
    f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]),
    f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]),
    f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e),
  ]);
}
/** Surface nets: one smooth skin over any solid. */
export function nets(f, lo, hi, step) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / step) + 1),
    [nx, ny, nz] = n,
    F = new Float32Array(nx * ny * nz),
    id = new Int32Array(nx * ny * nz).fill(-1),
    P = [],
    I = [];
  const at = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[at(i, j, k)] = f(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let c = 0,
          x = 0,
          y = 0,
          z = 0;
        const g = (a, b, e) => F[at(i + a, j + b, k + e)];
        const edge = (a, b) => {
          const u = g(...a),
            v = g(...b);
          if (u < 0 === v < 0) return;
          const t = u / (u - v);
          x += lerp(a[0], b[0], t);
          y += lerp(a[1], b[1], t);
          z += lerp(a[2], b[2], t);
          c++;
        };
        let neg = 0;
        for (let q = 0; q < 8; q++) if (g(q & 1, (q >> 1) & 1, q >> 2) < 0) neg++;
        if (neg === 0 || neg === 8) continue;
        for (const [a, b] of EDGES) edge(a, b);
        let p = [lo[0] + (i + x / c) * step, lo[1] + (j + y / c) * step, lo[2] + (k + z / c) * step];
        for (let r = 0; r < 2; r++) p = V.add(p, gradient(f, p), -clamp(f(...p), -step, step) * 0.9);
        id[at(i, j, k)] = P.length;
        P.push(p);
      }
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const s = F[at(i, j, k)] < 0;
        if (s !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
        if (s !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
        if (s !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
      }
  return { P, I };
}
const EDGES = (() => {
  const o = [];
  for (let a = 0; a < 8; a++)
    for (const d of [1, 2, 4])
      if (!(a & d))
        o.push([
          [a & 1, (a >> 1) & 1, a >> 2],
          [(a | d) & 1, ((a | d) >> 1) & 1, (a | d) >> 2],
        ]);
  return o;
})();

const both = (fn) => [fn(1), fn(-1)];
export const HEAD = [
  ell(0, 1.0, -0.012, 0.2, 0.2, 0.196, 0.05),
  ...both((s) => ell(s * 0.066, 0.905, 0.056, 0.112, 0.094, 0.112, 0.1)),
  ell(0, 0.862, 0.066, 0.07, 0.055, 0.08, 0.1),
  ell(0, 0.906, 0.186, 0.0185, 0.0155, 0.021, 0.022),
  ...both((s) => ell(s * 0.197, 0.945, -0.012, 0.024, 0.04, 0.026, 0.02)),
];
const NECK = cone([0, 0.7, -0.006], [0, 0.85, -0.006], 0.05, 0.052, 0.03);
const SUIT = [
  ell(0, 0.655, 0, 0.096, 0.105, 0.074, 0.05),
  ell(0, 0.55, 0.012, 0.108, 0.12, 0.09, 0.07),
  ell(0, 0.475, 0, 0.106, 0.085, 0.088, 0.07),
  ...both((s) => cone(armPoint(s, -0.02), armPoint(s, WRIST), 0.047, 0.037, 0.05)),
  ...both((s) => cone(armPoint(s, WRIST - 0.012), armPoint(s, WRIST + 0.004), 0.0415, 0.0405, 0.008)),
  ...both((s) => cone([s * 0.056, 0.43, 0], [s * (D.legX + 0.006), 0.085, -0.004], 0.065, 0.052, 0.055)),
];
export const bodySolid = solid(SUIT); // what cloth has to stay outside of
const headSolid = solid([...HEAD]);
const skinSolid = solid([...HEAD, NECK]);

/** Which bones move a point of the body, the most important four, as [bone, weight, ...]. */
export function bodyWeights(x, y, z = 0, wide = 1) {
  const s = x >= 0 ? 1 : -1,
    w = new Float32Array(BONES.length),
    ax = Math.abs(x);
  const t = (ax - D.shoulder[0]) * D.armDir[0] + (y - D.shoulder[1]) * D.armDir[1],
    tc = clamp(t, 0, WRIST + 0.1);
  const dA = Math.hypot(ax - D.shoulder[0] - D.armDir[0] * tc, y - D.shoulder[1] - D.armDir[1] * tc, z) - 0.045,
    dT = Math.hypot(Math.max(ax - 0.02, 0), Math.max(y - 0.7, Math.min(y - 0.45, 0)), z) - 0.088;
  const arm = smooth((dT - dA) / (0.075 * wide) + 0.42) * smooth((t + 0.045) / 0.1) * (y > 0.3 ? 1 : 0),
    fore = smooth((t - D.upper) / 0.07 + 0.5);
  w[s > 0 ? B.armL : B.armR] += arm * (1 - fore);
  w[s > 0 ? B.foreL : B.foreR] += arm * fore;
  const rest = 1 - arm,
    leg = smooth((D.hip + 0.015 - y) / 0.1),
    chest = smooth((y - 0.53) / 0.1),
    headK = smooth((y - 0.765) / 0.05);
  const body = rest * (1 - leg);
  w[B.hips] += body * (1 - chest);
  w[B.chest] += body * chest * (1 - headK);
  w[B.head] += body * chest * headK;
  const left = smooth(x / 0.05 + 0.5),
    shin = smooth((D.knee - y) / 0.09 + 0.5),
    foot = smooth((D.ankle + 0.01 - y) / 0.035 + 0.5);
  for (const [k, L] of [
    [left, ['legL', 'shinL', 'footL']],
    [1 - left, ['legR', 'shinR', 'footR']],
  ]) {
    const q = rest * leg * k;
    w[B[L[0]]] += q * (1 - shin);
    w[B[L[1]]] += q * shin * (1 - foot);
    w[B[L[2]]] += q * shin * foot;
  }
  return four(w);
}
export function four(w) {
  const o = [...w]
      .map((v, i) => [i, v])
      .filter((q) => q[1] > 0.004)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4),
    sum = o.reduce((a, q) => a + q[1], 0) || 1,
    r = [];
  for (let i = 0; i < 4; i++) r.push(o[i] ? o[i][0] : 0, o[i] ? o[i][1] / sum : 0);
  return r;
}

// ------------------------------------------------------------------ one mesh out of many parts. kind: 0 skin, 1 suit, 2 hair, 3 shoes and trims
// A corner keeps only its tone and whose colour it takes (slot), so another colour needs no new shape.
const SLOT = { skin: 0, suit: 1, shoe: 2, trim: 3, sole: 4, hair: 5, tie: 6, frame: 7, beard: 8 },
  ONE = [1, 1, 1];
export class Parts {
  constructor() {
    this.a = { position: [], normal: [], color: [], aInfo: [], skinIndex: [], skinWeight: [] };
    this.idx = [];
    this.n = 0;
    this.slot = 0;
    this.slots = [];
    this.tips = []; // how much of the second hair colour
    this.ends = (p, v) => smooth((v - 0.5) / 0.4);
  }
  /** Everything made inside takes this colour. */
  as(slot, f) {
    const was = this.slot;
    this.slot = SLOT[slot];
    f();
    this.slot = was;
  }
  put(p, n, c, kind, u, v, w) {
    const A = this.a;
    A.position.push(...p);
    A.normal.push(...n);
    A.color.push(...c);
    A.aInfo.push(kind, u, v);
    this.slots.push(this.slot);
    this.tips.push(this.slot === SLOT.hair ? this.ends(p, v) : 0);
    A.skinIndex.push(w[0], w[2] || 0, w[4] || 0, w[6] || 0);
    A.skinWeight.push(w[1], w[3] || 0, w[5] || 0, w[7] || 0);
    return this.n++;
  }
  net(m, f, look, kind, weights) {
    const s = this.n;
    for (const p of m.P) {
      const n = gradient(f, p);
      this.put(p, n, look(p, n), kind, 0, 0, weights(p));
    }
    for (const i of m.I) this.idx.push(i + s);
  }
  /** at(u, v) -> point; u runs round, v along. Normals from differences. */
  grid(nu, nv, at, look, kind, weights, uv = (u, v) => [u, v]) {
    const s = this.n,
      e = 0.004;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          v = j / nv,
          w = clamp(v, 0.01, 0.99),
          n = V.unit(V.cross(V.sub(at(u + e, w), at(u - e, w)), V.sub(at(u, w + e), at(u, w - e)))),
          p = at(u, v),
          q = uv(u, v);
        this.put(p, n, look(p, u, v), kind, q[0], q[1], weights(p, u, v));
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const q = s + j * (nu + 1) + i,
          r = q + nu + 1;
        this.idx.push(q, q + 1, r, q + 1, r + 1, r);
      }
  }
  ball(c, r, look, kind, w, nu = 10, nv = 7, squash = [1, 1, 1]) {
    const s = this.n;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const a = (i / nu) * TAU,
          t = (j / nv) * PI,
          d = [Math.sin(t) * Math.sin(a), Math.cos(t), Math.sin(t) * Math.cos(a)],
          p = [c[0] + d[0] * r * squash[0], c[1] + d[1] * r * squash[1], c[2] + d[2] * r * squash[2]];
        this.put(p, V.unit([d[0] / squash[0], d[1] / squash[1], d[2] / squash[2]]), look(p, d), kind, i / nu, j / nv, w);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const q = s + j * (nu + 1) + i,
          r2 = q + nu + 1;
        this.idx.push(q, r2, q + 1, q + 1, r2, r2 + 1);
      }
  }
  torus(c, axis, R, r, col, kind, w) {
    const q = V.unit(axis),
      e1 = V.unit(V.cross(q, Math.abs(q[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])),
      e2 = V.cross(q, e1);
    this.grid(
      20,
      6,
      (u, v) => {
        const a = u * TAU,
          b = v * TAU,
          k = R + Math.cos(b) * r;
        return V.add(V.add(V.add(c, e1, Math.cos(a) * k), e2, Math.sin(a) * k), q, Math.sin(b) * r);
      },
      () => col,
      kind,
      typeof w === 'function' ? w : () => w,
    );
  }
  /** The finished shape in plain arrays: it can be joined with others and coloured as often as one likes. */
  done() {
    const o = { n: this.n, slots: Uint8Array.from(this.slots), tips: Float32Array.from(this.tips), idx: Uint32Array.from(this.idx) };
    for (const [k, v] of Object.entries(this.a)) o[k] = k === 'skinIndex' ? Uint16Array.from(v) : Float32Array.from(v);
    return o;
  }
}
const WIDTH = { position: 3, normal: 3, color: 3, aInfo: 3, skinIndex: 4, skinWeight: 4 };
/** Several shapes as one geometry. `color` still holds the tones; tint() makes colours of them. */
function join(list) {
  const g = new THREE.BufferGeometry(),
    n = list.reduce((a, t) => a + t.n, 0),
    idx = new (n > 65535 ? Uint32Array : Uint16Array)(list.reduce((a, t) => a + t.idx.length, 0));
  for (const [k, w] of Object.entries(WIDTH)) {
    const a = new (k === 'skinIndex' ? Uint16Array : Float32Array)(n * w);
    let at = 0;
    for (const t of list) {
      a.set(t[k], at);
      at += t[k].length;
    }
    g.setAttribute(k, new THREE.BufferAttribute(a, w));
  }
  let at = 0,
    from = 0;
  for (const t of list) {
    for (let i = 0; i < t.idx.length; i++) idx[at++] = t.idx[i] + from;
    from += t.n;
  }
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
/** Colours for every corner. `pal` = a colour for each slot, `end` = the second hair colour. */
function tint(g, list, pal, end) {
  const a = g.attributes.color,
    o = a.array;
  let i = 0;
  for (const t of list)
    for (let k = 0; k < t.n; k++, i += 3) {
      const c = pal[t.slots[k]],
        q = t.tips[k];
      for (let j = 0; j < 3; j++) o[i + j] = t.color[k * 3 + j] * (q ? c[j] + (end[j] - c[j]) * q : c[j]);
    }
  a.needsUpdate = true;
}
const track = (P) => (t) => {
  // Catmull-Rom through points
  const n = P.length - 1,
    q = clamp(t) * n,
    i = Math.min(n - 1, Math.floor(q)),
    f = q - i,
    a = P[Math.max(0, i - 1)],
    b = P[i],
    c = P[i + 1],
    d = P[Math.min(n, i + 2)];
  return [0, 1, 2].map(
    (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f),
  );
};
/** A lock of hair: a flat, pointed tube along a path. `away` is where its flat side looks. */
export function lock(path, width, depth, away) {
  const c = track(path),
    known = new Map(); // a ring of corners shares one place on the path
  return (u, v) => {
    let k = known.get(v);
    if (!k) {
      const p = c(v),
        t = V.unit(V.sub(c(Math.min(1, v + 0.02)), c(Math.max(0, v - 0.02)))),
        o = V.unit(V.add(away(p), t, -V.dot(away(p), t)));
      known.set(v, (k = [p, V.cross(o, t), width(v), o, depth(v)]));
    }
    const a = u * TAU;
    return V.add(V.add(k[0], k[1], Math.cos(a) * k[2]), k[3], Math.sin(a) * k[4]);
  };
}

// ------------------------------------------------------------------ hair
const HC = [0, 0.995, -0.012],
  HR = [0.216, 0.214, 0.212]; // the hair stands clear of the head
const onHead = (d, k = 1) => [HC[0] + d[0] * HR[0] * k, HC[1] + d[1] * HR[1] * k, HC[2] + d[2] * HR[2] * k];
const outOf = (p) => V.unit([(p[0] - HC[0]) / HR[0], (p[1] - HC[1]) / HR[1], (p[2] - HC[2]) / HR[2]]);
export const HEADW = [B.head, 1];
/** How far down hair may reach, as height on the unit head, by the direction round the head (0 = face, PI = nape). */
const line = (front, side, nape) => (a) => {
  if (LIE) front = lieLine(front, a);
  a = Math.abs(a);
  return a < 1.1 ? lerp(front, side, smooth((a - 0.5) / 0.6)) : lerp(side, nape, smooth((a - 1.7) / 0.8));
};
/* How the hair lies over the forehead (look.top), for every style: 1 fringe, 2 parted on the left side of the doll, 3 on its right, 4 swept back, 5 high forehead.
   It is set only while a style is being built; 0 = as the style itself. */
let LIE = 0;
const lieLine = (front, a) =>
  LIE === 1 ? Math.min(front, 0.25) : LIE === 4 ? 0.56 : LIE === 5 ? 0.68 + 0.12 * Math.exp(-(((Math.abs(a) - 0.55) / 0.2) ** 2)) : 0.43 + 0.13 * Math.exp(-(((a - lieSide() * 0.36) / 0.2) ** 2));
const lieSide = () => (LIE === 2 ? 1 : -1);

function cap(P, col, edge, k = 1.03, up = 0.13) {
  P.grid(
    32,
    8,
    (u, v) => {
      const a = -u * TAU,
        q = Math.atan2(Math.sin(a), Math.cos(a)),
        y = lerp(1, edge(q) + up * smooth((2.1 - Math.abs(q)) / 0.9), v),
        r = Math.sqrt(Math.max(0, 1 - y * y));
      return onHead([Math.sin(a) * r, y, Math.cos(a) * r], k - 0.035 * smooth((v - 0.75) / 0.25));
    },
    (p, u, v) => col.map((c) => c * 0.7),
    2,
    () => HEADW,
    (u, v) => [u * 9, v],
  );
}
/** Loose hair turns to where it is parted; hair that is tied together keeps its place. */
const lies = (o) => {
  if (LIE > 1 && !o.tied) {
    if (LIE === 4) return [0.08, 0.8, 0.6];
  }
  return o.pole || [0, 1, -0.35];
};
/** The parting: a line of skin from the forehead to the crown. t 0 front to 1 back. */
const partAt = (t) => V.unit([lieSide() * lerp(0.36, 0.24, t), lerp(0.55, 1, smooth(t * 1.3)), lerp(0.76, -0.32, t)]);
function partLine(P) {
  const was = P.slot;
  P.slot = SLOT.skin;
  P.grid(
    4,
    12,
    lock(
      [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map((t) => onHead(partAt(t), 1.03)),
      (v) => 0.0085 * Math.sqrt(Math.max(0, 1 - v ** 3)) + 0.0005,
      () => 0.004,
      outOf,
    ),
    () => ONE.map((c) => c * 0.93),
    2.05, // lies under a hat like hair
    () => HEADW,
  );
  P.slot = was;
  // hair below the line on top of the head: nothing behind the child shines through the gap between the two sides
  P.grid(
    6,
    12,
    lock(
      [0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 0.96].map((t) => onHead(partAt(t), 1.045)),
      (v) => 0.034 * Math.sin(Math.PI * clamp(0.06 + v * 0.88)) ** 0.5,
      () => 0.012,
      outOf,
    ),
    () => ONE.map((c) => c * 0.72),
    2.05,
    () => HEADW,
  );
}
/** One lock beside the parting: where it leaves the line and where it goes. q 0..1 runs once round: over the forehead, along one side to the back, and home. */
function partLock(q, edge) {
  const s = lieSide(),
    far = q < 0.58, // the longer way over the forehead takes more hair
    t = far ? q / 0.58 : (1 - q) / 0.42,
    from = partAt(t * 0.97),
    az = far ? lerp(s * 0.02, -s * 3.1, t ** 0.85) : lerp(s * 0.75, s * 3.1, t),
    y = edge(az),
    r = Math.sqrt(Math.max(0, 1 - y * y)),
    to = [Math.sin(az) * r, y, Math.cos(az) * r];
  return [from, V.unit(V.add(to, from, -V.dot(to, from)))];
}
/** Locks that run from a whorl over the head down to the hair line. */
function combed(P, col, o) {
  const R = rand(o.seed || 3),
    pole = V.unit(lies(o)),
    e1 = V.unit(V.cross([0, 0, 1], pole)),
    e2 = V.cross(pole, e1),
    parted = !o.tied && (LIE === 2 || LIE === 3),
    back = !o.tied && LIE === 4 ? 0.1 : 0; // swept back it stands higher
  if (parted) partLine(P);
  for (let layer = 0; layer < (o.layers || 2); layer++)
    for (let i = 0; i < o.n; i++) {
      const a = ((i + layer * 0.5 + (R() - 0.5) * 0.5) / o.n) * TAU,
        [from, dir] = parted ? partLock((i + 0.5 + layer * 0.5 + (R() - 0.5) * 0.4) / o.n, o.edge) : [pole, V.add(V.add([0, 0, 0], e1, Math.cos(a)), e2, Math.sin(a))],
        at = (b) => V.unit(V.add(V.add([0, 0, 0], from, Math.cos(b)), dir, Math.sin(b)));
      let end = 0.3;
      while (end < 2.6) {
        const d = at(end);
        if (d[1] < o.edge(Math.atan2(d[0], d[2])) + (R() - 0.5) * 0.02 || (o.stop && o.stop(d))) break;
        end += 0.03;
      }
      end *= 1 + (R() - 0.5) * (o.uneven || 0.08) - layer * (o.step || 0.12);
      const lift = 1.02 + layer * 0.05,
        path = [],
        tip = at(end),
        face = Math.atan2(tip[0], tip[2]);
      for (let k = 0; k <= 5; k++) {
        const f = k / 5,
          b = lerp(parted ? 0.035 : 0.06, end, f),
          sw = (o.sweep || 0) * f * f * (R() * 0.3 + 0.85),
          d = at(b),
          c = Math.cos(sw),
          s = Math.sin(sw),
          q = V.unit([d[0] * c + d[2] * s, d[1], -d[0] * s + d[2] * c]);
        path.push(onHead(q, lift + ((o.puff || 0.05) + back * Math.max(0, -dir[2])) * Math.sin(PI * Math.min(1, f * 0.9)) + (o.flip || 0) * f ** 4 * (1 + R() * 0.8)));
      }
      if (o.fall) {
        const down = o.fall(face, R);
        if (down > 0.028) {
          // shorter ones would only make a kink
          const q = path[5],
            mid = 1 + (o.belly || 0);
          if (o.hang) path.push(...drape(q, face, down, { wave: o.wave, phase: R() * 0.9, wide: o.wide, n: o.wave ? 9 : 5 }));
          else
            path.push([q[0] * 1.02 * mid, q[1] - down * 0.5, q[2] * 1.0 * mid], [q[0] * (1 + (o.curlIn || 0)), q[1] - down, q[2] * (0.95 + (o.curlIn || 0))]);
        }
      }
      const w = (o.width || 0.055) * (0.8 + R() * 0.45),
        tone = 0.86 + R() * 0.26,
        long = path.length > 6,
        weigh = (v) => {
          if (!long) return HEADW;
          const k = smooth((v - (o.hang ? 0.32 : 0.45)) / 0.5) * 0.85,
            side = Math.abs(face) > 2 ? B.hairB : face > 0 ? B.hairL : B.hairR;
          return [B.head, 1 - k, side, k];
        };
      P.grid(
        o.round ? 6 : 7,
        long ? Math.max(10, path.length + (o.wave ? 9 : 2)) : 7,
        lock(
          path,
          (v) =>
            w *
              (o.even ? 1 : Math.min(1, 0.35 + v * 2.4)) *
              Math.sqrt(Math.max(0, 1 - Math.max(0, (v - (o.blunt || 0.45)) / (1 - (o.blunt || 0.45))) ** (o.sharp || 2))) +
            0.001,
          (v) => w * (o.round || 0.5) * Math.sqrt(Math.max(0, 1 - v ** (o.round ? 14 : 6))) + 0.001,
          outOf,
        ),
        (p, u, v) => col.map((c) => c * tone * lerp(0.8, 1.1, smooth(v * 1.6))),
        2,
        (p, u, v) => weigh(v),
        (u, v) => [u * (o.twist ? 2 : 5) + v * (o.twist || 0), v],
      );
      if (o.tip) o.tip(path[path.length - 1], i, weigh(1));
    }
}
/** A cloud of curls on a round shape. */
function curls(P, col, c, r, n, size, seed, w, keep = null, spots = null) {
  const R = rand(seed);
  if (!keep)
    P.ball(
      c,
      1,
      () => col.map((q) => q * 0.6),
      2,
      w,
      16,
      12,
      r.map((q) => q * 0.96),
    );
  if (spots) n = spots.length;
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 2,
      q = Math.sqrt(1 - y * y),
      a = i * 2.399963 + R() * 0.5,
      d = spots ? spots[i][1] : [Math.cos(a) * q, y, Math.sin(a) * q];
    if (keep && !keep(d)) continue;
    const o = spots ? spots[i][0] : [c[0] + d[0] * r[0], c[1] + d[1] * r[1], c[2] + d[2] * r[2]],
      t1 = V.unit(V.cross(d, [R() - 0.5, R() - 0.5, R() - 0.5])),
      t2 = V.cross(d, t1),
      s = size * (0.8 + R() * 0.5),
      tone = 0.82 + R() * 0.34,
      spin = R() > 0.5 ? 1 : -1;
    // one curl = a little snail: a tube that winds inwards and rises
    const pts = Array.from({ length: 9 }, (_, k) => {
      const f = k / 8,
        b = f * TAU * 1.35 * spin,
        rr = s * lerp(0.8, 0.12, f);
      return V.add(V.add(V.add(o, t1, Math.cos(b) * rr), t2, Math.sin(b) * rr), d, s * lerp(-0.25, 0.5, f));
    });
    P.grid(
      5,
      7,
      lock(
        pts,
        (v) => s * 0.46 * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.7) / 0.3) ** 2)) + 0.0005,
        (v) => s * 0.46 * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.7) / 0.3) ** 2)) + 0.0005,
        () => d,
      ),
      (p, u, v) => col.map((q) => q * tone * lerp(0.75, 1.15, v)),
      2,
      () => w,
      (u, v) => [u * 3, v],
    );
  }
}
/** n = how many times it is plaited; `fore` brings a long one before the shoulder. */
function braid(P, col, s, n, fore = 0) {
  const from = [s * 0.185, 0.885, -0.05],
    step = (i) => from[2] + 0.03 + fore * smooth(i / 4.5);
  for (let i = 0; i < n; i++)
    for (const k of [-1, 1]) {
      const f = i / Math.max(6, n - 1),
        y = from[1] - 0.012 - i * 0.036,
        x = from[0] + s * (0.025 + 0.02 * Math.sin(f * 2.4)),
        r = lerp(0.038, 0.025, f),
        w = smooth(f * 1.3);
      P.ball(
        [x + k * 0.015, y - (k > 0 ? 0.018 : 0), step(i) + k * s * 0.004],
        r,
        (p, d) => col.map((c) => c * (0.82 + 0.3 * d[1] + (i % 2) * 0.05)),
        2,
        [B.head, 1 - w, s > 0 ? B.hairL : B.hairR, w],
        10,
        7,
        [1, 0.82, 0.85],
      );
    }
  const y = from[1] - 0.012 - n * 0.036,
    x = from[0] + s * (0.02449 + 0.02 * Math.sin(2.4 * Math.min(1, n / 7))),
    z = step(n),
    w = [s > 0 ? B.hairL : B.hairR, 1];
  P.as('tie', () => P.ball([x, y + 0.004, z], 0.023, () => ONE, 3, w, 10, 7, [1, 0.75, 1]));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU,
      q = [x + Math.cos(a) * 0.022, y - 0.075 - (i % 2) * 0.01, z + Math.sin(a) * 0.022];
    P.grid(
      6,
      5,
      lock(
        [[x, y, z], V.mix([x, y, z], V.add(q, [Math.cos(a) * 0.012, 0, Math.sin(a) * 0.012]), 0.55), q],
        (v) => 0.017 * Math.sqrt(Math.max(0, 1 - v ** 3)) + 0.0005,
        (v) => 0.013 * Math.sqrt(Math.max(0, 1 - v ** 3)) + 0.0005,
        () => [Math.cos(a), 0.1, Math.sin(a)],
      ),
      () => col,
      2,
      () => w,
      (u, v) => [u * 3, v],
    );
  }
}
/** One strand along a path: `w` = width along it, `flat` = depth to width, `k(v)` = how much it swings with the bone. */
function strand(P, path, w, { flat = 0.6, away = outOf, tone = 1, bone = null, k = (v) => smooth(v * 1.4), nu = 7, nv = 10, dark = 0.8 } = {}) {
  P.grid(
    nu,
    nv,
    lock(
      path,
      (v) => w(v) + 0.0008,
      (v) => w(v) * flat + 0.0008,
      away,
    ),
    (p, u, v) => ONE.map((c) => c * tone * lerp(dark, 1.1, smooth(v * 1.6))),
    2,
    (p, u, v) => {
      if (bone === null) return HEADW;
      const q = k(v);
      return [B.head, 1 - q, bone, q];
    },
    (u, v) => [u * 5, v],
  );
}
const pointed =
  (w, from = 0.45, start = 0.35) =>
  (v) =>
    w * Math.min(1, start + v * 3) * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - from) / (1 - from)) ** 2));
/** Hair that hangs: from where a lock leaves the head, behind the shoulders or, near the face, before them. Heights are measured from there. */
function drape(q, face, down, { wave = 0, phase = 0, wide = 1, n = 6 } = {}) {
  const front = Math.abs(face) < 1.42,
    s = Math.sign(face) || 1,
    to = front ? [s * 0.15 * wide, 0, 0.085] : [q[0] * (0.8 + 0.1 * wide), 0, Math.min(q[2] * 1.02, -0.13)],
    o = [];
  for (let i = 1; i <= n; i++) {
    const f = i / n,
      k = smooth(f * down * 3.2), // the way round the shoulder takes about a third of a unit
      y = q[1] - down * f,
      a = wave * Math.min(1, f * 2.5) * Math.sin(y * 46 + phase);
    o.push([lerp(q[0] * 1.02, to[0], k) + a * Math.cos(face), y, lerp(q[2], to[2], k) - a * Math.sin(face) + Math.abs(a) * 0.3 * Math.sign(q[2])]);
  }
  return o;
}
/** A bundle that comes out of a hair tie: ponytail, pigtail. `turn` = first direction, `to` = where its end hangs, seen from the tie. */
function tail(P, at, turn, to, { n = 13, fat = 0.05, bone, seed = 2, curl = 0, rise: high = 0.07 }) {
  const R = rand(seed),
    t = V.unit(turn),
    e1 = V.unit(V.cross([0, 0, 1], t)),
    e2 = V.cross(t, e1);
  for (let i = 0; i < n; i++) {
    const a = i * 2.399963,
      r = i ? fat * Math.sqrt(i / n) : 0,
      off = V.add([e1[0] * Math.cos(a) * r, e1[1] * Math.cos(a) * r, e1[2] * Math.cos(a) * r], e2, Math.sin(a) * r),
      end = 1 - R() * 0.16,
      path = Array.from({ length: 8 }, (_, k) => {
        const f = (k / 7) * end,
          open = lerp(0.35, 1, smooth(f * 3)) * lerp(1, 0.55, smooth((f - 0.5) * 2)),
          rise = Math.sin(Math.min(1, f * 1.5) * PI) * high;
        return [0, 1, 2].map(
          (j) =>
            at[j] +
            t[j] * (rise + 0.035 * smooth(f * 5)) +
            to[j] * f ** (j === 1 ? 1.5 : 0.8) +
            off[j] * open +
            (j === 0 ? curl * Math.sin(f * 7 + 0.4) * f : 0),
        );
      });
    strand(P, path, pointed(fat * 0.62 * (0.85 + R() * 0.3), 0.55, 0.5), {
      bone,
      tone: 0.88 + R() * 0.24,
      away: (p) => V.unit(V.sub(p, V.add(at, to, 0.4))),
      nv: 12,
    });
  }
}
/** A smooth bun: one thick strand wound up to a snail on a dark ball. */
function knot(P, c, axis, r, w) {
  const t = V.unit(axis),
    e1 = V.unit(V.cross([0, 0, 1], t)),
    e2 = V.cross(t, e1);
  P.ball(c, r * 0.86, () => ONE.map((q) => q * 0.62), 2, w, 14, 9);
  const turns = 2.6,
    path = Array.from({ length: 34 }, (_, i) => {
      const f = i / 33,
        a = f * TAU * turns,
        b = lerp(2.05, 0.12, f),
        k = r * 0.8;
      return V.add(V.add(V.add(c, e1, Math.cos(a) * Math.sin(b) * k), e2, Math.sin(a) * Math.sin(b) * k), t, Math.cos(b) * k);
    });
  P.grid(
    9,
    54,
    lock(
      path,
      (v) => r * 0.36 * Math.min(1, 0.3 + v * 9, 0.25 + (1 - v) * 7) + 0.0008,
      (v) => r * 0.33 * Math.min(1, 0.3 + v * 9, 0.25 + (1 - v) * 7) + 0.0008,
      (p) => V.unit(V.sub(p, c)),
    ),
    (p, u, v) => ONE.map((q) => q * lerp(0.86, 1.12, v)),
    2,
    () => w,
    (u, v) => [u * 5, v],
  );
}
/** Curls all over a cloud that leaves the face free. */
function cloud(P, c, r, n, size, seed) {
  const f = (x, y, z) => {
      const a = dist(ell(...c, ...r), x, y, z),
        b = -dist(ell(0, 0.88, 0.25, 0.205, 0.2, 0.27), x, y, z), // room for the face
        h = Math.max(0.05 - Math.abs(a - b), 0) / 0.05;
      return Math.max(a, b) + h * h * 0.05 * 0.25;
    },
    g = (x, y, z) => f(x, y, z) + size * 0.3,
    m = nets(
      g,
      c.map((v, i) => v - r[i] - 0.03),
      c.map((v, i) => v + r[i] + 0.03),
      0.034,
    );
  P.net(
    m,
    g,
    () => ONE.map((q) => q * 0.58),
    2,
    () => HEADW,
  );
  const spots = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 2,
      q = Math.sqrt(1 - y * y),
      a = i * 2.399963,
      d = [Math.cos(a) * q, y, Math.sin(a) * q];
    for (let t = 1.05; t > 0.4; t -= 0.03) {
      const p = [0, 1, 2].map((j) => c[j] + d[j] * r[j] * t);
      if (f(...p) > 0) continue;
      if (headSolid(...p) > 0.012) spots.push([p, gradient(f, p)]);
      break;
    }
  }
  curls(P, ONE, c, r, 0, size, seed, HEADW, () => true, spots);
}

/** Hair beside the face grows longer little by little, so no lock ends in the middle of a cheek. */
const curtain = (a, from = 0.76) => (Math.abs(a) < from ? 0 : 0.12 + 0.88 * smooth((Math.abs(a) - from) / 0.3));
/* Every style in three lengths: 0 short, 1 as the children of CAST wear it, 2 long. What a style tells about itself:
   L, R, back = where its loose parts turn; shade = round shapes for its shadow; big = a hat has to press it down, stiff = a crown does not. */
export const STYLES = ['fuzz', 'tousle', 'bowl', 'bob', 'long', 'wavy', 'curly', 'afro', 'puffs', 'locs', 'braids', 'pony', 'buns', 'bun'];
const HAIR = {
  fuzz(P, n) {
    // nothing at all, shaved, and tiny curls
    if (!n) return;
    const e = line(0.4, 0.1, -0.52);
    P.ends = (p) => smooth((p[1] - 1.1) / 0.08);
    P.grid(
      36,
      10,
      (u, v) => {
        const a = -u * TAU,
          q = Math.atan2(Math.sin(a), Math.cos(a)),
          y = lerp(1, e(q), v),
          r = Math.sqrt(Math.max(0, 1 - y * y));
        return onHead([Math.sin(a) * r, y, Math.cos(a) * r], lerp(0.985, 0.9, smooth((v - 0.84) / 0.16)));
      },
      () => ONE.map((c) => c * 0.8),
      2,
      () => HEADW,
      (u, v) => [u * 11, v],
    );
    if (n === 2)
      curls(
        P,
        ONE,
        HC,
        HR.map((r) => r * 0.965),
        290,
        0.027,
        31,
        HEADW,
        (d) => d[1] > e(Math.atan2(d[0], d[2])) + 0.03,
      );
  },
  puffs(P, n) {
    // two big clouds of curls, combed towards them
    const e = line(0.52, 0.1, -0.45),
      r = [0.72, 1, 1.24][n],
      up = [-0.028, 0, 0.012][n],
      out = [-0.02, 0, 0.026][n];
    P.ends = (p) => smooth((Math.hypot(Math.abs(p[0]) - 0.15, p[1] - 1.11, p[2] + 0.035) - 0.09 * r) / 0.07);
    cap(P, ONE, e, 1.0, 0.0);
    curls(
      P,
      ONE,
      HC,
      HR.map((q) => q * 0.985),
      130,
      0.033,
      5,
      HEADW,
      (d) => d[1] > e(Math.atan2(d[0], d[2])) - 0.02,
    );
    const shade = [];
    for (const s of [1, -1]) {
      const w = [s > 0 ? B.hairL : B.hairR, 1],
        o = [s * (0.212 + out), 1.175 + up, -0.05];
      curls(
        P,
        ONE,
        o,
        [0.122, 0.117, 0.115].map((q) => q * r),
        [40, 56, 74][n],
        0.05 * [0.86, 1, 1.06][n],
        11 + s,
        w,
      );
      P.as('tie', () => P.torus([s * 0.15, 1.112, -0.035], [s * 0.72, 0.6, -0.1], 0.056, 0.018, ONE, 3, HEADW));
      shade.push([o, 0.125 * r, w]);
    }
    return { L: [0.145, 1.09, -0.035], stiff: true, shade };
  },
  tousle(P, n) {
    const e = [line(0.42, 0.12, -0.52), line(0.3, -0.05, -0.72), line(0.27, 0.02, -0.72)][n];
    cap(P, ONE, e);
    combed(P, ONE, {
      seed: 8,
      n: [20, 17, 19][n],
      layers: 3,
      edge: e,
      pole: [0.2, 1, -0.25],
      width: [0.056, 0.078, 0.07][n],
      flip: [0.05, 0.16, 0.13][n],
      puff: [0.07, 0.13, 0.13][n],
      sweep: [0.5, 0.45, 0.4][n],
      uneven: [0.16, 0.26, 0.2][n],
      step: [0.16, 0.18, 0.16][n],
      blunt: 0.3,
      sharp: 1.5,
      fall: n === 2 ? (a, R) => (Math.abs(a) > 1.45 ? 0.1 + R() * 0.07 : 0) : null,
      curlIn: 0.14,
    });
  },
  long(P, n) {
    const e = line(0.24, -0.1, -0.45);
    P.ends = (p) => smooth(([0.93, 0.87, 0.74][n] - p[1]) / [0.09, 0.12, 0.2][n]);
    cap(P, ONE, e);
    combed(P, ONE, {
      seed: 4,
      n: 30,
      layers: 2,
      edge: e,
      pole: [0, 1, -0.18],
      width: 0.05,
      puff: 0.06,
      uneven: 0.02,
      step: 0.02,
      blunt: 0.8,
      sharp: 3,
      fall: n ? (a) => (Math.abs(a) > 1.02 ? [0, 0.2, 0.43][n] + 0.03 * Math.cos(a * 2) : 0) : (a) => 0.09 * curtain(a),
      curlIn: -0.03,
      hang: n === 2,
    });
    if (n === 2) return { shade: [[[0, 0.72, -0.15], 0.1, [B.hairB, 1]]] };
  },
  bob(P, n) {
    // parted on one side, no fringe, the ends turned in
    const e = line(0.46, -0.05, -0.45);
    P.ends = (p) => smooth(([0.97, 0.93, 0.87][n] - p[1]) / 0.1);
    cap(P, ONE, e, 1.02);
    combed(P, ONE, {
      seed: 9,
      n: 34,
      layers: 2,
      edge: e,
      pole: [0.36, 0.93, 0.12],
      width: 0.056,
      puff: 0.1,
      uneven: 0.02,
      step: 0.03,
      blunt: 0.82,
      sharp: 3,
      fall: (a) => ([0.05, 0.14, 0.21][n] + 0.012 * Math.cos(a * 2)) * curtain(a),
      belly: [0.03, 0.06, 0.07][n],
      curlIn: [-0.04, -0.07, 0.1][n],
    });
  },
  wavy(P, n) {
    const e = line(0.45, -0.08, -0.45);
    P.ends = (p) => smooth(([0.9, 0.82, 0.7][n] - p[1]) / [0.1, 0.14, 0.2][n]);
    cap(P, ONE, e);
    combed(P, ONE, {
      seed: 12,
      n: 25,
      layers: 2,
      edge: e,
      pole: [-0.3, 0.92, 0.3],
      width: 0.062,
      puff: 0.1,
      uneven: 0.03,
      step: 0.03,
      blunt: 0.62,
      sharp: 2.2,
      fall: (a, R) => (Math.abs(a) > 0.98 ? [0.14, 0.27, 0.47][n] + R() * 0.04 : 0),
      hang: true,
      wave: 0.02,
      wide: 1.25,
    });
    if (n) return { shade: [[[0, [0, 0.8, 0.72][n], -0.15], 0.11, [B.hairB, 1]]] };
  },
  curly(P, n) {
    const e = [line(0.46, 0.14, -0.55), line(0.42, 0.05, -0.66), line(0.42, 0.0, -0.66)][n];
    P.ends = n === 2 ? (p) => smooth((0.9 - p[1]) / 0.14) : (p) => smooth((Math.hypot(...V.sub(p, HC)) - [0.215, 0.24][n]) / 0.03);
    cap(P, ONE, e, 1.0, 0.06);
    for (const k of n ? [1.02, 1.12] : [1.0])
      curls(
        P,
        ONE,
        [HC[0], HC[1] + 0.012, HC[2] - 0.008],
        HR.map((r) => r * k),
        [190, 108, 100][n],
        [0.038, 0.048, 0.048][n],
        20 + k * 10,
        HEADW,
        (d) => d[1] > e(Math.atan2(d[0], d[2])) + (k > 1.1 ? 0.1 : 0.0),
      );
    if (n < 2) return;
    // long: ringlets all round, the front ones before the shoulders
    const R = rand(17);
    for (let i = 0; i < 21; i++) {
      const face = lerp(1.22, TAU - 1.22, i / 20) + (R() - 0.5) * 0.08,
        a = Math.atan2(Math.sin(face), Math.cos(face)),
        top = onHead(V.unit([Math.sin(a), 0.02 - 0.2 * smooth((Math.abs(a) - 1.2) / 1.2), Math.cos(a)]), 1.03 + (i % 2) * 0.09),
        down = 0.25 + R() * 0.06,
        way = track([top, ...drape(top, a, down, { wide: 1.4, n: 4 })]),
        turns = 3.4,
        spin = i % 2 ? 1 : -1,
        r = 0.017 + R() * 0.004,
        t = [Math.cos(a), 0, -Math.sin(a)],
        o = [Math.sin(a), 0, Math.cos(a)],
        path = Array.from({ length: 22 }, (_, k) => {
          const f = k / 21,
            b = f * TAU * turns * spin + i;
          return V.add(V.add(way(f), t, Math.cos(b) * r), o, Math.sin(b) * r);
        });
      strand(P, path, (v) => 0.019 * Math.min(1, 0.6 + v * 3) * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.82) / 0.18) ** 2)), {
        flat: 0.9,
        away: () => o,
        nu: 6,
        nv: 30,
        tone: 0.84 + R() * 0.28,
        bone: Math.abs(a) > 2 ? B.hairB : a > 0 ? B.hairL : B.hairR,
        k: (v) => smooth(v * 1.3) * 0.85,
      });
    }
    return { shade: [[[0, 0.83, -0.12], 0.12, [B.hairB, 1]]] };
  },
  afro(P, n) {
    const k = [1.12, 1.34, 1.58][n],
      c = [0, [1.015, 1.045, 1.08][n], [-0.03, -0.05, -0.075][n]],
      r = [HR[0] * k, HR[1] * k, HR[2] * k * 0.97];
    P.ends = (p) => smooth((Math.hypot((p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]) - 0.93) / 0.12);
    cloud(P, c, r, [190, 215, 250][n], [0.042, 0.05, 0.056][n], 41 + n);
    return { big: true, shade: [[c, r[0] * 0.96, HEADW]] };
  },
  locs(P, n) {
    const e = line(0.42, -0.02, -0.45),
      R = rand(23);
    P.ends = (p) => smooth(([0.98, 0.88, 0.76][n] - p[1]) / [0.08, 0.12, 0.2][n]);
    cap(P, ONE, e);
    combed(P, ONE, {
      seed: 23,
      n: 25,
      layers: 2,
      edge: e,
      pole: [0.12, 1, 0.12],
      width: 0.0275,
      twist: 9,
      round: 0.95,
      even: true,
      puff: 0.05,
      uneven: 0.06,
      step: 0.06,
      blunt: 0.95,
      sharp: 2,
      fall: (a, R2) => (Math.abs(a) > 0.98 ? [0.05, 0.17, 0.38][n] + R2() * 0.05 : 0),
      hang: n > 0,
      tip: (p, i, w) => {
        if (i % 5 !== 2 || p[1] > 0.98) return;
        P.as('tie', () => P.ball(p, 0.0235, () => ONE, 3, w, 9, 6, [1, 0.8, 1]));
      },
      R,
    });
    if (n === 2) return { shade: [[[0, 0.74, -0.15], 0.1, [B.hairB, 1]]] };
  },
  braids(P, n) {
    const e = line(0.42, 0.02, -0.5);
    P.ends = (p) => smooth(([0.82, 0.77, 0.7][n] - p[1]) / [0.05, 0.1, 0.2][n]);
    cap(P, ONE, e);
    combed(P, ONE, { seed: 6, n: 24, layers: 2, edge: e, pole: [0.1, 0.9, 0.3], tied: 1, width: 0.052, puff: 0.045, uneven: 0.05, step: 0.1, sweep: 0.0, blunt: 0.5 });
    for (const s of [1, -1]) braid(P, ONE, s, [3, 7, 11][n], n === 2 ? 0.075 : 0);
  },
  bowl(P, n) {
    const e = [line(0.38, 0.16, -0.42), line(0.27, 0.0, -0.62), line(0.26, -0.04, -0.7)][n];
    cap(P, ONE, e);
    combed(P, ONE, {
      seed: 14,
      n: 28,
      layers: 2,
      edge: e,
      pole: [-0.12, 1, -0.12],
      width: 0.054,
      puff: [0.07, 0.08, 0.11][n],
      uneven: 0.04,
      step: 0.05,
      sweep: 0.22,
      blunt: 0.72,
      sharp: 2.6,
      fall: n === 2 ? (a) => 0.09 * curtain(a, 1) : null,
      curlIn: -0.05,
    });
  },
  pony(P, n) {
    const e = line(0.44, 0.0, -0.5),
      pole = V.unit([0.2, 0.88, -0.45]),
      at = onHead(pole, 1.1),
      L = [0.17, 0.33, 0.52][n];
    P.ends = () => 0; // only the tail has other ends
    cap(P, ONE, e);
    combed(P, ONE, { seed: 3, n: 30, layers: 2, edge: e, pole, tied: 1, width: 0.05, puff: 0.03, uneven: 0.03, step: 0.05, blunt: 0.6 });
    // it swings to one side, so that it can be seen from the front
    P.ends = (p) => smooth((Math.hypot(...V.sub(p, at)) - L * 0.4) / (L * 0.45));
    tail(P, at, [0.42, 0.95, -0.2], [[0.2, 0.25, 0.27][n], -L * 0.9, [-0.1, -0.07, -0.03][n]], {
      n: [14, 18, 21][n],
      fat: [0.058, 0.066, 0.07][n],
      bone: B.hairB,
      rise: [0.1, 0.11, 0.12][n],
    });
    P.as('tie', () => P.torus(V.add(at, pole, -0.004), [0.3, 0.9, -0.35], 0.036, 0.018, ONE, 3, HEADW));
    return { back: at, big: true, shade: [[V.add(at, [0.07, -L * 0.4, -0.08]), 0.075, [B.hairB, 1]]] };
  },
  buns(P, n) {
    // parted in the middle and wound up on both sides; long: with tails that hang out of them
    const e = line(0.42, 0.02, -0.5),
      r = [0.066, 0.088, 0.088][n],
      shade = [];
    P.ends =
      n === 2
        ? (p) => smooth((1.02 - p[1]) / 0.16) * (Math.abs(p[0]) > 0.17 ? 1 : 0)
        : (p) => smooth((Math.hypot(Math.abs(p[0]) - 0.135, p[1] - 1.14, p[2] + 0.03) - r * 0.55) / 0.04);
    cap(P, ONE, e);
    for (const s of [1, -1]) {
      const pole = V.unit([s * 0.62, 0.78, -0.12]),
        c = V.add(onHead(pole, 1.02), pole, r * 0.72),
        w = [s > 0 ? B.hairL : B.hairR, 1];
      combed(P, ONE, {
        seed: 5 + s,
        n: 22,
        layers: 2,
        edge: e,
        pole,
        tied: 1,
        width: 0.05,
        puff: 0.035,
        uneven: 0.03,
        step: 0.05,
        blunt: 0.6,
        stop: (d) => d[0] * s < 0.012,
      });
      if (n === 2)
        tail(P, V.add(c, [s * 0.02, -0.03, 0.01]), [s, 0.1, 0.1], [s * 0.045, -0.33, 0.07], {
          n: 12,
          fat: 0.05,
          bone: w[0],
          seed: 6 + s,
          curl: s * 0.012,
          rise: 0.02,
        });
      knot(P, c, pole, r, w);
      P.as('tie', () => P.torus(V.add(c, pole, -r * 0.8), pole, r * 0.66, 0.014, ONE, 3, HEADW));
      shade.push([c, r, w]);
    }
    return { L: [0.13, 1.13, -0.03], stiff: true, shade };
  },
  bun(P, n) {
    const e = line(0.44, 0.02, -0.5),
      pole = V.unit([0, 0.95, -0.3]),
      r = [0.062, 0.088, 0.112][n],
      c = V.add(onHead(pole, 1.02), pole, r * 0.74);
    P.ends = (p) => smooth((Math.hypot(...V.sub(p, c)) - r * 0.7) / -0.03 + 1);
    cap(P, ONE, e);
    combed(P, ONE, { seed: 7, n: 30, layers: 2, edge: e, pole, tied: 1, width: 0.05, puff: 0.04, uneven: 0.03, step: 0.05, blunt: 0.6 });
    knot(P, c, pole, r, [B.hairB, 1]);
    P.as('tie', () => P.torus(V.add(c, pole, -r * 0.82), pole, r * 0.64, 0.015, ONE, 3, HEADW));
    if (n)
      // a loose lock beside each cheek
      for (const s of [1, -1])
        for (const j of n === 2 ? [0, 1] : [0]) {
          const q = onHead(V.unit([s * 0.93, 0.12, 0.36 - j * 0.12]), 1.04),
            d = [0, 0.15, 0.24][n] - j * 0.03;
          strand(
            P,
            [q, [q[0] + s * 0.018, q[1] - d * 0.4, q[2] + 0.004], [q[0] + s * 0.004, q[1] - d * 0.75, q[2] + 0.012], [q[0] + s * 0.016, q[1] - d, q[2] + 0.02]],
            pointed(0.017, 0.4, 0.4),
            { bone: s > 0 ? B.hairL : B.hairR, k: (v) => smooth(v) * 0.7 },
          );
        }
    return { back: V.add(c, pole, -r), big: true, shade: [[c, r, [B.hairB, 1]]] };
  },
};

// ---- things on the face that are not hair
const EXTRA = { freckles: 1, rosy: 2, round: 4, square: 8, large: 16 },
  GLASS = 28;
function glasses(P, square) {
  P.as('frame', () => {
    const X = 0.084,
      Y = 0.932,
      Z = 0.206,
      r = 0.0085,
      rx = square ? 0.066 : 0.064,
      ry = square ? 0.056 : 0.064,
      p = square ? 0.5 : 1, // a super-ellipse
      one = (v) => Math.sign(v) * Math.abs(v) ** p,
      look = () => ONE,
      bend = (x) => Z - Math.max(0, Math.abs(x) - 0.03) * 0.24;
    for (const s of [1, -1]) {
      P.grid(
        30,
        7,
        (u, v) => {
          const a = u * TAU,
            b = v * TAU,
            k = 1 + (Math.cos(b) * r) / rx,
            x = s * X + one(Math.cos(a)) * rx * k;
          return [x, Y + one(Math.sin(a)) * ry * k, bend(x) + Math.sin(b) * r];
        },
        look,
        3,
        () => HEADW,
      );
      const side = [s * (X + rx), Y + 0.018, bend(X + rx)];
      P.grid(
        6,
        7,
        lock(
          [side, [s * 0.183, Y + 0.022, 0.12], [s * 0.212, Y + 0.022, 0.03], [s * 0.214, Y + 0.012, -0.03]],
          () => r * 0.8,
          () => r * 0.8,
          () => [s, 0, 0.2],
        ),
        look,
        3,
        () => HEADW,
      );
    }
    P.grid(
      6,
      6,
      lock(
        [
          [-X + rx, Y + 0.012, bend(X - rx)],
          [0, Y + 0.022, Z + 0.004],
          [X - rx, Y + 0.012, bend(X - rx)],
        ],
        () => r * 0.8,
        () => r * 0.8,
        () => [0, 0, 1],
      ),
      look,
      3,
      () => HEADW,
    );
  });
}

// ---- what a child can choose. A look is saved as places in these lists: add at the end, never change the order.
/** Hair: the colour, and for two-coloured hair the colour of its ends. */
export const HAIRS = [
  [0x1d1a24],
  [0x3a2016],
  [0x74431f],
  [0xc2521b],
  [0xe8b04a],
  [0xf2dfb4],
  [0xff6fae],
  [0x3d86ee],
  [0x4fd3ac],
  [0x9258e2],
  [0x2a1712, 0xff4f9e],
  [0xe8b04a, 0xff7ab8],
  [0x1f1d2e, 0x2fa8f5],
  [0xb06ff0, 0x5fe0c8],
];
export const IRISES = [0x4a2c1a, 0x8a4a1c, 0xb9791f, 0x2f8f6a, 0x3b78c8, 0x4fb6dc, 0x77869a, 0x8a5fd0];
/** Skin and the blush that suits it. */
export const SKINS = [
  [0xffdcc6, 0xf79c92],
  [0xfac3a0, 0xf59a86],
  [0xf2b48c, 0xf08a70],
  [0xe8b47e, 0xe88a68],
  [0xd99e6a, 0xdc7452],
  [0xbf8050, 0xd0664a],
  [0xa3653c, 0xc85a40],
  [0x8a5230, 0xc4553e],
  [0x6b3c24, 0xb4483a],
  [0x50301f, 0xa03e36],
  [0x3b2219, 0x8c3732],
  [0x2b1913, 0x76302e],
];
/* Eyes. size, wide and tall against the round one; almond: pointed corners; tilt: the outer corner higher; sleep: how far the lid hangs;
   lash: how long the lashes are; star: highlights like stars; white: how much white beside the iris. */
export const EYES = {
  round: { size: 1, x: 1, y: 1, almond: 0, tilt: 0, sleep: 0, lash: 0, star: 0 },
  big: { size: 1.17, x: 1, y: 1.03, almond: 0, tilt: 0, sleep: 0, lash: 0, star: 1 },
  almond: { size: 1.08, x: 1.2, y: 0.8, almond: 1, tilt: 0.2, sleep: 0, lash: 0, star: 0 },
  sleepy: { size: 1.06, x: 1.06, y: 0.96, almond: 0, tilt: -0.05, sleep: 0.4, lash: 0, star: 0 },
  lashes: { size: 1.04, x: 1, y: 1, almond: 0, tilt: 0.05, sleep: 0, lash: 1, star: 0 },
  dots: { size: 0.62, x: 0.96, y: 1.02, almond: 0, tilt: 0, sleep: 0, lash: 0, star: 0 },
};
export const X = EXTRA;
const FRAMES = { 4: 0xe8404f, 8: 0x2f7fe0, 16: 0x4a2f28 };
/** The one pair of glasses in `extra`; two at once cannot be. */
const glassOf = (x) => (x & 8 ? 8 : x & 4 ? 4 : x & 16);
const near = (list, c) => {
  // the place in the list whose colour is most like it
  const a = new THREE.Color(c);
  let best = 0,
    bd = 9;
  list.forEach((q, i) => {
    const b = new THREE.Color(q),
      d = Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
    if (d < bd) [bd, best] = [d, i];
  });
  return best;
};
/** A look from the magic mirror lies between the places: a skin as 3.4, hair and eyes as '#rrggbb'. Older versions do not know that and keep their own. */
const between = (v, n) => typeof v === 'number' && v > 0 && v < n - 1 && !Number.isInteger(v),
  free = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const whole = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
/** A child of CAST with a look on top. What is missing or not known here stays as it is in CAST, so an old save looks the same. */
export function withLook(K, look) {
  const o = { len: 1, eye: 'round', extra: K.freckles ? EXTRA.freckles : 0, ...K },
    l = look && typeof look === 'object' ? look : {};
  if (STYLES.includes(l.hair)) o.hair = l.hair;
  if (whole(l.len, 3)) o.len = l.len;
  if (whole(l.hairC, HAIRS.length)) {
    [o.hairC, o.endC] = HAIRS[l.hairC];
  } else if (free(l.hairC)) [o.hairC, o.endC] = [parseInt(l.hairC.slice(1), 16), undefined];
  if (whole(l.hairC, HAIRS.length) || free(l.hairC)) o.brow = new THREE.Color(o.hairC).multiplyScalar(0.55).lerp(new THREE.Color(0x3a2016), 0.35).getHex();
  if (Object.keys(EYES).includes(l.eye)) o.eye = l.eye;
  if (whole(l.iris, IRISES.length)) o.iris = IRISES[l.iris];
  else if (free(l.iris)) o.iris = parseInt(l.iris.slice(1), 16);
  if (whole(l.skin, SKINS.length)) [o.skin, o.blush] = SKINS[l.skin];
  else if (between(l.skin, SKINS.length)) {
    const i = Math.floor(l.skin);
    [o.skin, o.blush] = [0, 1].map((k) => new THREE.Color(SKINS[i][k]).lerp(new THREE.Color(SKINS[i + 1][k]), l.skin - i).getHex());
  }
  if (whole(l.extra, 32)) o.extra = l.extra;
  readFace(o, l);
  return o;
}
/** The same child as a complete look: what is chosen in every row of the editor. */
export function lookOf(K) {
  const own = HAIRS.findIndex((h) => h[0] === K.hairC && h[1] === K.endC),
    first = (l) => l.map((q) => q[0]);
  return {
    hair: K.hair,
    len: K.len,
    hairC: own >= 0 ? own : near(first(HAIRS.filter((h) => h.length === 1)), K.hairC),
    eye: K.eye,
    iris: near(IRISES, K.iris),
    skin: near(first(SKINS), K.skin),
    extra: K.extra,
    ...tellFace(K),
  };
}

/** The children. Names are ids only and never shown. */
export const CAST = [
  { id: 'a', skin: 0x7a4527, blush: 0xc0503c, hair: 'puffs', hairC: 0x2a1712, iris: 0x8a4a1c, suit: 0xf2b84f, shoe: 0xe85a4f, tie: 0xffc93c, brow: 0x1c100d },
  {
    id: 'b',
    skin: 0xf2b48c,
    blush: 0xf08a70,
    hair: 'tousle',
    hairC: 0xc2521b,
    iris: 0x2f8f6a,
    suit: 0x7cc7b6,
    shoe: 0x2f7fb8,
    tie: 0xffffff,
    brow: 0x96401a,
    freckles: 1,
  },
  { id: 'c', skin: 0xe2a878, blush: 0xe07a5c, hair: 'long', hairC: 0x1d1a24, iris: 0x5a3420, suit: 0xef93ae, shoe: 0x8a5fc0, tie: 0xff7dbb, brow: 0x1d1a24 },
  { id: 'd', skin: 0xa3653c, blush: 0xc85a40, hair: 'curly', hairC: 0x3a2016, iris: 0x6b3b18, suit: 0x8fb0ee, shoe: 0x37a06a, tie: 0xffffff, brow: 0x2a1710 },
  { id: 'e', skin: 0xfac3a0, blush: 0xf59a86, hair: 'braids', hairC: 0xe8b04a, iris: 0x3b78c8, suit: 0xb79ae6, shoe: 0xd8587a, tie: 0x3fb8b0, brow: 0xb07c2c },
  { id: 'f', skin: 0xe8b47e, blush: 0xe88a68, hair: 'bowl', hairC: 0x33221c, iris: 0x4a2c1a, suit: 0x9ccf62, shoe: 0x3d6cc0, tie: 0xffffff, brow: 0x2a1c18 },
];

// ------------------------------------------------------------------ materials: one for all solids, one for the face
const RIM = (k, pw) => `{float rim=pow(1.-saturate(dot(normalize(vViewPosition),normal)),${pw});
  outgoingLight+=rim*(${k})*(diffuseColor.rgb*.75+.05)*(reflectedLight.indirectDiffuse+reflectedLight.directDiffuse*.35)/max(diffuseColor.rgb,vec3(.03));outgoingLight+=diffuseColor.rgb*.09;}`;
function patch(mat, key, vert, frag, uniforms = {}) {
  mat.userData.paints = 1; // its stand-in works the colour out too (worldkit-view.js)
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    for (const [k, v] of Object.entries(vert)) s.vertexShader = s.vertexShader.replace(k, v);
    for (const [k, v] of Object.entries(frag)) s.fragmentShader = s.fragmentShader.replace(k, v);
  };
  return mat;
}
function dollMaterial() {
  const U = {
    uBlush: { value: new THREE.Color() },
    uFreckle: { value: 0 },
    uRosy: { value: 0 },
    uHat: { value: 9 },
    uPress: { value: new THREE.Vector3(9, 0.06, 0) },
    uMouth: { value: null }, // the same as in the face: beards move with it
    uCheek: { value: new THREE.Vector4() }, // middle of the red cheek; where the ear begins; height of the tip of the nose
    uTip: { value: 0.0005 },
    uStub: { value: new THREE.Color() },
    uStubble: { value: 0 },
    uFlat: { value: 9 }, // under a mask the nose lies flat
  };
  const m = patch(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
    'doll',
    {
      '#include <common>': '#include <common>\nattribute vec3 aInfo;varying vec3 vInfo,vRest;uniform float uHat;uniform vec3 uPress;uniform vec4 uMouth;uniform float uFlat;',
      '#include <begin_vertex>': `#include <begin_vertex>
      vInfo=aInfo;vRest=position; if(aInfo.x>1.5&&position.y>uHat){vec3 o=vec3(0.,.995,-.012),d=position-o;float l=length(d);transformed=mix(position,o+d*min(1.,(.2+.004*fract(l*90.))/l),smoothstep(uHat,uHat+.035,position.y));}
      if(aInfo.x>1.5&&position.y>uPress.x){ // hair under a crown lies close; a small hat (z=1) makes a dent for itself
        vec3 o=vec3(0.,.995,-.012),d=position-o;float l=length(d/vec3(.233,.238,.233));
        transformed=mix(transformed,o+d*min(1.,(1.+.02*fract(l*90.))/l),smoothstep(uPress.x,uPress.x+uPress.y,position.y)*(1.-uPress.z*smoothstep(.12,.24,length(d.xz))));}
      if(aInfo.x<.5&&position.z>uFlat)transformed.z=uFlat+(position.z-uFlat)*.15;
      if(aInfo.x>2.1&&aInfo.x<2.6){ // a beard makes room for an open mouth, a moustache lifts its ends with a smile
        float ax=abs(position.x);
        if(aInfo.x<2.3)transformed+=vec3(0.,-.046,-.004)*uMouth.x*(1.-.35*uMouth.z)*exp(-ax*ax/.0052)*smoothstep(.875,.845,position.y);
        else{transformed.y+=clamp((uMouth.y-1.)*.016,-.008,.008)*smoothstep(.01,.055,ax)+.005*uMouth.x; transformed.x*=1.-.22*uMouth.z*(1.-uMouth.x);}
      }`,
    },
    {
      '#include <common>': `#include <common>
      varying vec3 vInfo,vRest;uniform vec3 uBlush;uniform vec4 uCheek;uniform vec3 uStub;uniform float uFreckle,uRosy,uTip,uStubble;float dollH;
      float hash2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}`,
      '#include <color_fragment>': `#include <color_fragment>
      dollH=0.;
      if(vInfo.x<.5){
        vec2 c=vec2(abs(vRest.x)-uCheek.x,vRest.y-uCheek.y); float b=exp(-dot(c*vec2(1.,1.25),c*vec2(1.,1.25))/(.0011+uRosy*.0007))*smoothstep(.04,.12,vRest.z);
        float tip=exp(-dot(vRest.xy-vec2(0.,uCheek.w),vRest.xy-vec2(0.,uCheek.w))/uTip)*smoothstep(.17,.2,vRest.z); float ear=smoothstep(uCheek.z,uCheek.z+.022,abs(vRest.x))*step(.85,vRest.y)*step(vRest.y,1.);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(uBlush,vec3(.95,.13,.2),uRosy*.45*b),b*(.62+uRosy*.24)+tip*.22+ear*.3);
        if(uFreckle>.5&&vRest.z>.08){vec2 q=vRest.xy*95.;vec2 i=floor(q);float h=hash2(i+7.);vec2 o=fract(q)-.5-(vec2(h,hash2(i+3.))-.5)*.5;vec2 e=vec2(abs(vRest.x)-.075,vRest.y-.898);
          diffuseColor.rgb*=1.-.3*smoothstep(.24,.12,length(o))*step(.45,h)*smoothstep(1.,.6,length(e/vec2(.055,.026)));}
        if(uStubble>0.&&vRest.y>.77){ // a beard of a few days: a soft shadow and fine dots
          float a=abs(atan(vRest.x,vRest.z+.012)), up=mix(.838,.955,smoothstep(.3,1.55,a));
          float k=smoothstep(.012,-.02,vRest.y-up)*smoothstep(1.78,1.42,a)*smoothstep(.77,.8,vRest.y);
          k=max(k,smoothstep(.0,.012,.026-abs(vRest.y-.879)*2.)*smoothstep(.066,.045,abs(vRest.x))*step(0.,vRest.z)); // over the lip
          k=max(k,smoothstep(.022,.0,abs(length(vec2(vRest.x,(vRest.y-.86)*1.25))-.066))*step(vRest.y,.885)*step(0.,vRest.z)*.9);
          k*=uStubble*smoothstep(.72,1.,length(vec2(vRest.x/.05,(vRest.y-.856)/.016)));
          vec2 q=vec2(a*.2,vRest.y)*330.;vec2 i=floor(q);float h=hash2(i);float dt=smoothstep(.34,.12,length(fract(q)-.5-(vec2(h,hash2(i+3.))-.5)*.5))*smoothstep(1.2,.4,length(fwidth(q)));
          diffuseColor.rgb=mix(diffuseColor.rgb,uStub*.8,k*(.34+.34*dt));
        }
      } else if(vInfo.x<1.5){ // fine jersey
        vec2 q=vec2(vRest.x*cos(.4)+vRest.z,vRest.y)*170.; float f=smoothstep(.5,.15,length(fwidth(q)));
        dollH=sin(q.x)*sin(q.y+sin(q.x)*.6)*f; diffuseColor.rgb*=1.+dollH*.045;
      } else if(vInfo.x<2.5){ // hair: grooves along every lock
        float g=vInfo.y*6.2832; float f=smoothstep(1.4,.3,fwidth(g)*3.);
        dollH=(sin(g*3.+sin(vInfo.z*4.)*.8)*.6+sin(g*7.+1.)*.4)*f; diffuseColor.rgb*=1.+dollH*.13;
      }`,
      '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=vInfo.x<.5?.62:vInfo.x<1.5?.95:vInfo.x<2.5?.46:.4;',
      '#include <normal_fragment_maps>': `{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);
      vec2 dh=vec2(dFdx(dollH),dFdy(dollH))*(vInfo.x>1.5?.0016:.0006);vec3 gr=sign(det)*(dh.x*r1+dh.y*r2);normal=normalize(abs(det)*normal-gr);}`,
      '#include <opaque_fragment>': `if(vInfo.x<.5){ // light that wanders a little under the skin keeps shadows warm
        float w=saturate(dot(normal,normalize(vec3(.3,.7,.6)))*.5+.5); outgoingLight+=diffuseColor.rgb*vec3(.13,.045,.03)*(1.-w*.6);}
      ${RIM('vInfo.x<.5?.42:vInfo.x<1.5?.6:.3', '2.8')}
      #include <opaque_fragment>`,
    },
    U,
  );
  m.userData.hat = U.uHat;
  m.userData.U = U;
  return m;
}
// Face: aInfo.x 0 = eye and brow, 1 = mouth; aInfo.y = side. aFace runs over -1..1 and a little beyond.
function faceMaterial() {
  const U = {
    uEye: { value: new THREE.Vector4() },
    uLook: { value: new THREE.Vector2() },
    uMouth: { value: new THREE.Vector4(0, 1, 0, 0) },
    uIris: { value: new THREE.Color() },
    uBrow: { value: new THREE.Color() },
    uLip: { value: new THREE.Color() },
    uForm: { value: new THREE.Vector4(1, 1, 1, 0) }, // size, wide, tall, almond: see EYES
    uMore: { value: new THREE.Vector4() }, // tilt, sleep, lash, star
    uBrows: { value: new THREE.Vector4(0, 0, 1, 0) }, // higher, more arch, thickness, slope
    uLips: { value: new THREE.Color() },
    uFull: { value: 0 }, // -1 thin line to 1 full lips
  };
  const m = patch(
    new THREE.MeshStandardMaterial({
      roughness: 0.3,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    }),
    'dollface',
    {
      '#include <common>': '#include <common>\nattribute vec3 aInfo;attribute vec2 aFace;varying vec3 vInfo;varying vec2 vF;',
      '#include <begin_vertex>': '#include <begin_vertex>\nvInfo=aInfo;vF=aFace;',
    },
    {
      '#include <common>': `#include <common>
      varying vec3 vInfo;varying vec2 vF;uniform vec4 uEye,uMouth,uForm,uMore,uBrows;uniform vec3 uLips;uniform float uFull;uniform vec2 uLook;uniform vec3 uIris,uBrow,uLip;vec3 faceGlow;
      float cut(float d){float w=max(fwidth(d),.004);return smoothstep(w,-w,d);}`,
      '#include <color_fragment>': `faceGlow=vec3(0.);
      if(vInfo.x<.5){
        float side=vInfo.y, lid=mix(uMore.y,1.,side>0.?uEye.x:uEye.y)*(1.-uEye.z), joy=uEye.z, wide=uEye.w*(1.-.75*smoothstep(1.05,1.17,uForm.x))*(1.-.6*uForm.w), big=mix(uForm.x,max(uForm.x,.86),joy), alm=uForm.w*(1.-joy);
        vec2 q=vF/big; q.x*=side; // q.x points away from the nose
        vec2 half9=vec2(.8+wide*.12,.93+wide*.14)*uForm.yz, e=q/half9; e.y+=(.06-uMore.x)*q.x; float ink=mix(length(e)-1.,(abs(e.y)+e.x*e.x-1.)*.75,alm);
        float up=mix(1.25,-.5,lid)+mix(-.35,.42,smoothstep(.55,1.,lid))*q.x*q.x*lid, jl=mix(-1.3,.14,joy)-.62*q.x*q.x*joy;
        float d=max(ink,q.y-up); d=max(d,up-mix(3.,.2,smoothstep(.75,1.,lid))-q.y); d=max(d,jl-q.y); d=max(d,q.y-jl-mix(2.6,.3,smoothstep(.1,.95,joy)));
        if(lid>.5)d=min(d,max(abs(q.y-up)-.13*smoothstep(.55,1.,lid)*(1.15-abs(q.x)),abs(q.x)-.9));
        float open=(1.-smoothstep(.45,.9,joy))*(1.-smoothstep(.55,.95,lid));
        vec2 g=q-uLook*vec2(side,1.)*vec2(.17,.15); float ir=length((g-vec2(-.03,-.02))/(vec2(.74,.88)*(1.-.14*alm)));
        vec3 dark=vec3(.014,.009,.014), iris=uIris*(.3+1.25*smoothstep(.4,-.7,g.y));
        float whiteE=open*smoothstep(.98,1.08,ir)*smoothstep(.02,-.1,ink)*smoothstep(.15,.5,q.x)*smoothstep(.75,.2,abs(q.y+.1))*.85; // a slim edge of white shows where the child looks from
        vec3 col=mix(dark,iris,open*smoothstep(1.,.88,ir)*smoothstep(.42-wide*.05,.58-wide*.05,ir)*.96);
        col=mix(col,uIris*.7,open*smoothstep(.5,-.7,g.y)*smoothstep(.62,.2,ir)*.35); whiteE=max(whiteE,alm*open*smoothstep(.96,1.04,ir)*smoothstep(.0,-.08,ink)*.84); col=mix(col,vec3(.93,.95,1.),whiteE);
        vec2 hq=vec2(vF.x/big,q.y+uMore.y*.42)-uLook*.07; float c1=cut(length((hq-vec2(-.24,.36))/vec2(1.,1.12))-.235-wide*.03), c2=mix(cut(length(hq-vec2(.28,-.34))-.11),1.33*cut((sqrt(abs(hq.x-.3)/.34)+sqrt(abs(hq.y+.36)/.4)-1.)*.25),uMore.w), c3=cut(length(hq-vec2(.3,.3))-.05);
        float hl=min((c1+c2*.75+c3*.6)*open,1.); diffuseColor.rgb=mix(col,vec3(1.),hl); faceGlow=vec3(hl)*.55+iris*open*.06*smoothstep(1.,.8,ir);
        // the upper lid: one soft line that is a little thicker outside, and two short lashes
        float lash=max(abs(ink-.02)-.1*smoothstep(-.1,.7,q.y)-.05*smoothstep(-.2,.8,q.x)-alm*(.035+.07*smoothstep(-.15,.2,e.y)),-q.y+.05-.1*q.x-alm*2.); float l2=1e3;
        for(int i=0;i<4;i++){float a=i<2?.62+float(i)*.34:i==2?.24:1.3,sa=sin(a),L=mix(.24,i==3?.27:i==1?.44:.5,uMore.z),on=i<2?0.:1.-uMore.z;
          vec2 o=vec2(cos(a)*.8*uForm.y,mix(sa,sa*sa,alm)*.93*uForm.z),t=normalize(vec2(1.,.55+(a-.62)*.882));o.y+=uMore.x*o.x*.9;vec2 r=q-o;float s=clamp(dot(r,t),0.,L);l2=min(l2,length(r-t*s)-mix(.05,.09,uMore.z)*(1.-s*.768/L)+on*9.);}
        lash=min(lash,l2); if(uMore.y>.01)lash=min(max(lash,q.y-up-.06),max(abs(q.y-up)-.075,ink-.05));
         float la=cut(lash)*open; float a=max(cut(d),la); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.015,.015),la); faceGlow*=1.-la;
        float top=half9.y*big; q=vec2(vF.x*side,vF.y); // the brow keeps its size and makes room for big eyes
        float by=1.43+max(0.,top-1.05)*.8+wide*.12+uMouth.w*.2+uBrows.x-(.3+uBrows.y)*(q.x-.05)*(q.x-.05)+uBrows.y*.12+q.x*(.02+uBrows.w), bt=.09*uBrows.z*(1.-.35*smoothstep(-.4,.7,q.x)); float bw=cut(max(abs(q.y-by)-bt*sqrt(max(0.,1.-pow(abs(q.x-.04)/.72,4.))),abs(q.x-.04)-.72));
        if(q.y>max(1.2+min(uBrows.x,0.),top+.03+.1*smoothstep(1.19,1.25,uForm.x))){diffuseColor.rgb=uBrow;faceGlow=vec3(0.);a=bw*.92;}
        diffuseColor.a=a;
      } else {
        vec2 q=vF; float x=abs(q.x), sm=uMouth.y, ro=uMouth.z, op=max(uMouth.x,.34*smoothstep(.55,.95,ro));
        float y0=(.52*x*x/.6-.12)*sm, wd=mix(.7,.0,ro); float line=max(abs(q.y-y0)-.055*(1.+.4*min(uFull,0.))*(1.-.45*smoothstep(.3,.7,x)),x-wd);
        float dim=length((q-vec2(sign(q.x)*wd,y0+.02))/vec2(.055,.13))-1.; line=min(line,ro<.5?dim*.06:9.);
        float hw=mix(.58,.32,ro), dep=op*mix(.8,.7,ro)*sqrt(max(0.,1.-(x*x)/(hw*hw))); float hole=max(max(y0-dep-q.y,q.y-y0-.02),x-hw);
        hole=mix(hole,(length((q-vec2(0.,-.3))/vec2(.3,.42*max(op,.05)))-1.)*.35,ro); float inside=op>.02?cut(hole):0.;
        vec3 mo=mix(vec3(.2,.03,.04),vec3(.86,.3,.3),cut(length((q-vec2(0.,y0-op*.88))/vec2(.4,.42))-1.)*(1.-ro*.6)); mo=mix(mo,vec3(1.,.98,.95),cut(max(y0-.02-op*.2-q.y,x-hw*.82))*(1.-ro));
        float rim=op>.02?cut(abs(hole)-.045):0.; diffuseColor.rgb=mix(uLip*.62,mo,inside*(1.-rim)); diffuseColor.a=max(cut(line),max(inside,rim)); faceGlow=mo*inside*.05;
        if(uFull>0.){ // full lips: a little darker and rosier than the skin, under the line
          float lw=mix(wd*.92,hw*.95,op), k=max(0.,1.-(x*x)/(lw*lw)), b=mix(y0,y0-dep,step(.02,op));
          float lipU=q.y-y0-uFull*(.03+.17*k*(1.-.28*exp(-x*x/.012))), lipL=b-uFull*(.03+.23*sqrt(k))-q.y;
          float l=max(max(lipU,lipL),x-lw); if(ro>.02)l=mix(l,(length((q-vec2(0.,-.3))/vec2(.3,.42*max(op,.05)))-1.)*.35-.13*uFull,ro*step(.02,op));
          float s=cut(l)*(1.-diffuseColor.a); diffuseColor.rgb=mix(diffuseColor.rgb,uLips*(q.y>y0?.94:1.06),s/max(s+diffuseColor.a,1e-3)); diffuseColor.a+=s;
        }
      }`,
      '#include <roughnessmap_fragment>':
        '#include <roughnessmap_fragment>\nif(vInfo.x>.5||vF.y>1.2)roughnessFactor=1.;else roughnessFactor=mix(.28,1.,max(uEye.z,vInfo.y>0.?uEye.x:uEye.y));',
      '#include <emissivemap_fragment>': 'totalEmissiveRadiance+=faceGlow;',
    },
    U,
  );
  m.userData.U = U;
  return m;
}

// ------------------------------------------------------------------ putting a child together
let shared = null; // the solids every child has are worked out once
function solids() {
  if (shared) return shared;
  const suitF = solid(SUIT),
    hands = [],
    shoes = [];
  for (const s of [1, -1]) {
    const at = (t, up = 0, z = 0) => {
        const p = armPoint(s, t);
        return [p[0] - s * D.armDir[1] * up, p[1] + D.armDir[0] * up, z];
      },
      fingers = [];
    for (let i = 0; i < 4; i++) {
      const z = (i - 1.5) * 0.0195;
      fingers.push(cone(at(HANDC + 0.006, 0.002, z * 0.92), at(HANDC + 0.046 - Math.abs(i - 1.3) * 0.006, -0.008, z * 1.12), 0.0125, 0.0108, 0.009));
    }
    const f = solid([
        cone(at(WRIST - 0.02), at(HANDC - 0.012), 0.026, 0.031, 0.02),
        ell(...at(HANDC - 0.004), 0.032, 0.024, 0.036, 0.018),
        ...fingers,
        cone(at(HANDC - 0.02, 0.012, 0.026), at(HANDC + 0.016, 0.022, 0.05), 0.0135, 0.0115, 0.014),
      ]),
      c = at(HANDC);
    hands.push({ f, m: nets(f, [c[0] - 0.085, c[1] - 0.085, -0.06], [c[0] + 0.085, c[1] + 0.085, 0.08], 0.0092) });
    const x = s * (D.legX + 0.008),
      g0 = solid([
        ell(x, 0.044, 0.034, 0.052, 0.043, 0.076, 0.02),
        ell(x, 0.062, -0.012, 0.05, 0.05, 0.05, 0.04),
        ell(x, 0.085, -0.006, 0.046, 0.03, 0.046, 0.02),
      ]),
      g = (a, b, c) => Math.max(g0(a, b, c), 0.004 - b);
    shoes.push({ f: g, m: nets(g, [x - 0.075, -0.02, -0.085], [x + 0.075, 0.13, 0.13], 0.013) });
  }
  shared = {
    suit: { f: suitF, m: nets(suitF, [-0.42, 0.05, -0.13], [0.42, 0.82, 0.14], 0.0175) },
    head: { f: skinSolid, m: nets(skinSolid, [-0.27, 0.74, -0.23], [0.27, 1.22, 0.25], 0.0175) },
    hands,
    shoes,
  };
  return shared;
}

function facePatches() {
  const A = { position: [], normal: [], aInfo: [], aFace: [], skinIndex: [], skinWeight: [] },
    idx = [];
  let n = 0;
  const onto = (x, y) => {
    let lo = 0,
      hi = 0.35;
    for (let i = 0; i < 18; i++) {
      const m = (lo + hi) / 2;
      headSolid(x, y, m) < 0 ? (lo = m) : (hi = m);
    }
    return lo;
  };
  const put = (cx, cy, rx, ry, x0, x1, y0, y1, nu, nv, info, bulge) => {
    const s = n;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const a = lerp(x0, x1, i / nu),
          b = lerp(y0, y1, j / nv),
          x = cx + a * rx,
          y = cy + b * ry,
          z = onto(x, y),
          g = gradient(headSolid, [x, y, z], 0.012),
          dome = Math.sqrt(Math.max(0, 1 - a * a - b * b));
        const p = V.add([x, y, z], g, 0.0022 + bulge * dome),
          q = V.unit(V.add(V.add(g, [1, 0, 0], a * 0.5 * (bulge ? 1 : 0)), [0, 1, 0], b * 0.5 * (bulge ? 1 : 0)));
        A.position.push(...p);
        A.normal.push(...q);
        A.aInfo.push(...info);
        A.aFace.push(a, b);
        A.skinIndex.push(B.head, 0, 0, 0);
        A.skinWeight.push(1, 0, 0, 0);
        n++;
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const q = s + j * (nu + 1) + i,
          r = q + nu + 1;
        idx.push(q, q + 1, r, q + 1, r + 1, r);
      }
  };
  for (const s of [1, -1]) put(s * 0.084, 0.936, 0.04, 0.052, -1.3, 1.3, -1.12, 1.95, 16, 18, [0, s, 0], 0.006);
  put(0, 0.858, 0.056, 0.056, -1, 1, -1, 0.8, 18, 14, [1, 0, 0], 0);
  const g = new THREE.BufferGeometry();
  for (const [k, v] of Object.entries(A)) {
    const m = v.length / n;
    g.setAttribute(k, k === 'skinIndex' ? new THREE.Uint16BufferAttribute(v, m) : new THREE.Float32BufferAttribute(v, m));
  }
  g.setIndex(idx);
  return g;
}
let faceGeo = null;

/** One child: { root, bones, skeleton, face, mesh, dispose() }. `extra` = names of further bones, with parent and place, that cloth hangs on. */
// The shadow of a doll comes from a few round shapes inside it: a full doll in the shadow picture would cost its triangles a second time.
const SHADE = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
function shadeParts(hair) {
  const P = new Parts(),
    no = () => [0, 0, 0],
    q = [1, 1, 1];
  P.ball([0, 0.985, -0.012], 0.205, no, 0, HEADW, 14, 10);
  for (const [y, r] of [
    [0.655, 0.09],
    [0.55, 0.1],
    [0.475, 0.095],
  ])
    P.ball([0, y, 0], r, no, 0, bodyWeights(0, y), 12, 8, q);
  const limb = (a, b, r) => {
    const c = lock(
      [a, V.mix(a, b, 0.5), b],
      () => r,
      () => r,
      () => [0, 0, 1],
    );
    P.grid(7, 6, c, no, 0, (p) => bodyWeights(...p));
  };
  for (const s of [1, -1]) {
    limb(armPoint(s, -0.02), armPoint(s, WRIST + 0.03), 0.034);
    limb([s * 0.056, 0.43, 0], [s * D.legX, 0.06, 0], 0.05);
    P.ball([s * D.legX, 0.035, 0.02], 0.05, no, 0, [s > 0 ? B.footL : B.footR, 1], 8, 5, [0.9, 0.7, 1.4]);
  }
  for (const [c, r, w] of hair) P.ball(c, r, no, 0, w, 12, 8);
  return P.done();
}
const kept = new Map(); // finished hair shapes, the last ones used
function hairShape(style, len, top = 0) {
  const key = style + len + (top || '');
  let h = kept.get(key);
  if (h) kept.delete(key);
  else {
    const P = new Parts();
    P.slot = SLOT.hair;
    LIE = top;
    const more = HAIR[style](P, len) || {};
    LIE = 0;
    h = { L: [0.17, 1.0, -0.04], back: [0, 0.9, -0.17], big: false, ...more, parts: P.done(), shade: shadeParts(more.shade || []) };
  }
  kept.set(key, h);
  if (kept.size > 8) kept.delete(kept.keys().next().value);
  return h;
}
const frames = {};
function frameShape(K) {
  const extra = K.extra,
    square = extra & EXTRA.square;
  if (own(K) || glassOf(extra) === EXTRA.large) return glassOf(extra) ? glassesPart(glassOf(extra), K) : null;
  if (!square && !(extra & EXTRA.round)) return null;
  if (!frames[square]) {
    const P = new Parts();
    glasses(P, !!square);
    frames[square] = P.done();
  }
  return frames[square];
}
let doll = null, // the body without hair is the same for everybody
  torso = null; // and the same without a head, for those who have a head of their own
function dollShape(headless) {
  if (headless ? torso : doll) return headless ? torso : doll;
  const S = solids(),
    P = new Parts(),
    shade = (c, k) => [c[0] * k, c[1] * k * lerp(1, 0.96, 1 - k), c[2] * k * lerp(1, 0.94, 1 - k)];
  P.slot = SLOT.suit;
  P.net(
    S.suit.m,
    S.suit.f,
    (p) =>
      shade(
        ONE,
        lerp(0.72, 1, smooth(Math.min((p[1] - 0.06) / 0.12 + 0.3, Math.hypot(p[0], p[2]) / 0.05 + (p[1] > 0.42 ? 1 : 0.25)))) *
          (p[1] > 0.73 && Math.abs(p[0]) < 0.09 ? lerp(0.8, 1, smooth((Math.hypot(p[0], p[2]) - 0.03) / 0.05)) : 1),
      ),
    1,
    (p) => bodyWeights(...p),
  );
  P.slot = SLOT.skin;
  if (!headless) P.net(
    S.head.m,
    S.head.f,
    (p, n) => shade(ONE, lerp(0.62, 1, smooth((p[1] - 0.765) / 0.07)) * (n[1] < -0.3 && p[1] < 0.86 ? 0.88 : 1)),
    0,
    (p) => {
      const k = smooth((p[1] - 0.765) / 0.045);
      return [B.head, k, B.chest, 1 - k];
    },
  );
  S.hands.forEach((h, i) =>
    P.net(
      h.m,
      h.f,
      () => ONE,
      0,
      () => [i ? B.foreR : B.foreL, 1],
    ),
  );
  P.slot = SLOT.shoe;
  S.shoes.forEach((h, i) =>
    P.net(
      h.m,
      h.f,
      (p) => ONE,
      3,
      () => [i ? B.footR : B.footL, 1],
    ),
  );
  P.slots.forEach((q, i) => q === SLOT.shoe && P.a.position[i * 3 + 1] < 0.019 && (P.slots[i] = SLOT.sole));
  P.slot = SLOT.trim;
  P.torus([0, 0.768, -0.004], [0, 1, 0.16], 0.053, 0.0165, ONE, 1, [B.chest, 1]);
  for (const s of [1, -1]) {
    P.torus(armPoint(s, WRIST), [s * D.armDir[0], D.armDir[1], 0], 0.031, 0.013, ONE, 1, [s > 0 ? B.foreL : B.foreR, 1]);
    P.torus([s * (D.legX + 0.006), 0.104, -0.004], [0, 1, 0], 0.046, 0.0135, ONE, 1, [s > 0 ? B.shinL : B.shinR, 1]);
  }
  if (!headless && !torso) {
    // the first head from the mirror must not make the child wait: its costly pieces are made in two quiet moments before
    setTimeout(() => dollShape(true), 400);
    setTimeout(() => headOf({ f: {}, extra: 0 }), 500);
  }
  return headless ? (torso = P.done()) : (doll = P.done());
}
export function makeBody(K0, extra = []) {
  let K = withLook(K0),
    hair = hairShape(K.hair, K.len, K.top),
    head = own(K) ? headOf(K) : null,
    hatted = '';
  const pieces = () => [dollShape(!!head), hairOver(hair.parts, K), frameShape(K), ...(head ? head.parts : [])].filter(Boolean);
  let list = pieces();
  const mirror = ([x, y, z]) => [-x, y, z],
    names = [...BONES, ...extra.map((e) => e.name)],
    par = { ...PARENT },
    rest = { ...REST, hairL: hair.L, hairR: mirror(hair.L), hairB: hair.back };
  for (const e of extra) {
    par[e.name] = e.parent;
    rest[e.name] = e.at;
  }
  const at = Object.fromEntries(names.map((n, i) => [n, i])),
    bones = names.map((n) => {
      const b = new THREE.Bone();
      b.name = n;
      return b;
    }),
    root = new THREE.Group();
  names.forEach((n, i) => {
    const q = par[n] ? rest[par[n]] : [0, 0, 0];
    bones[i].position.set(rest[n][0] - q[0], rest[n][1] - q[1], rest[n][2] - q[2]);
    bones[i].userData.rest = bones[i].position.clone();
    (par[n] ? bones[at[par[n]]] : root).add(bones[i]);
  });
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones),
    sphere = new THREE.Sphere(new THREE.Vector3(0, 0.65, 0), 1.4),
    faceMat = faceMaterial();
  const skinned = (g, m, shadow = true) => {
    const o = new THREE.SkinnedMesh(g, m);
    o.bind(skeleton, new THREE.Matrix4());
    o.boundingSphere = sphere;
    o.boundingBox = new THREE.Box3(new THREE.Vector3(-0.36, 0, -0.25), new THREE.Vector3(0.36, 1.26, 0.25));
    o.raycast = () => {}; // both are worked out corner by corner otherwise
    o.castShadow = o.receiveShadow = shadow;
    root.add(o);
    return o;
  };
  const mesh = skinned(join(list), dollMaterial());
  mesh.material.userData.U.uMouth = faceMat.userData.U.uMouth;
  faceGeo = faceGeo || facePatches();
  const face = skinned(head ? head.sheets : faceGeo, faceMat, false),
    stretch = () => bones[at.head].scale.set(...headScale(K));
  stretch();
  face.renderOrder = 2;
  mesh.castShadow = false;
  mesh.userData.noShadow = face.userData.noShadow = true;
  const dark = skinned(join([hair.shade]), SHADE);
  dark.receiveShadow = false;
  /** The colours, the eyes and the skin of K: nothing is built for it. */
  const paint = () => {
    const suit = rgb(K.suit),
      hairC = rgb(K.hairC),
      U = mesh.material.userData.U,
      F = faceMat.userData.U,
      e = EYES[K.eye];
    tint(
      mesh.geometry,
      list,
      [rgb(K.skin), suit, rgb(K.shoe), suit.map((c) => Math.min(1, c * 1.12 + 0.04)), [0.95, 0.9, 0.82], hairC, rgb(K.tie), rgb(FRAMES[glassOf(K.extra)] || 0), rgb(beardColour(K))],
      K.endC === undefined ? hairC : rgb(K.endC),
    );
    U.uBlush.value.set(K.blush);
    U.uFreckle.value = K.extra & EXTRA.freckles ? 1 : 0;
    U.uRosy.value = K.extra & EXTRA.rosy ? 1 : 0;
    F.uIris.value.set(K.iris);
    F.uBrow.value.set(K.brow);
    F.uLip.value.set(K.skin).lerp(LIP, 0.62);
    paintFace(K, e, F, U);
  };
  let masked = false;
  const flat = () => (mesh.material.userData.U.uFlat.value = masked && head ? 0.206 : 9);
  const press = () => {
    const u = mesh.material.userData.U.uPress.value;
    if (hatted && hair.big) u.set(hatted === 'small' ? 1.02 : 0.88, hatted === 'small' ? 0.06 : 0.2, hatted === 'small' ? 1 : 0);
    else u.set(hatted === 'crown' && !hair.stiff ? 1.02 : 9, 0.06, 0);
  };
  paint();
  const body = {
    get K() {
      return K;
    },
    root,
    bones,
    at,
    rest,
    skeleton,
    mesh,
    faceMesh: face,
    face: faceMat.userData.U,
    skinned,
    get triangles() {
      return mesh.geometry.index.count / 3;
    },
    /** Another look for the same child. Clothes, pose and materials stay; only what is different is built. */
    restyle(k) {
      const was = K;
      K = withLook(k);
      const shape = (q) => JSON.stringify([q.hair, q.len, q.extra & GLASS, q.top, q.vol, q.beard > 1 ? q.beard : !!q.beard, q.f]);
      if (shape(K) !== shape(was)) {
        const h = hairShape(K.hair, K.len, K.top),
          before = hair,
          old = mesh.geometry;
        hair = h;
        if (JSON.stringify([K.f, K.beard, K.hair, K.len]) !== JSON.stringify([was.f, was.beard, was.hair, was.len])) {
          if (head) head.sheets.dispose();
          head = own(K) ? headOf(K) : null;
          face.geometry = head ? head.sheets : faceGeo;
          stretch();
          flat();
        }
        list = pieces();
        mesh.geometry = join(list);
        old.dispose();
        if (h !== before) {
          dark.geometry.dispose();
          dark.geometry = join([h.shade]);
          for (const [n, p] of [
            ['hairL', h.L],
            ['hairR', mirror(h.L)],
            ['hairB', h.back],
          ]) {
            const b = bones[at[n]],
              q = rest.head;
            rest[n] = p;
            b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
            b.userData.rest.copy(b.position);
            skeleton.boneInverses[at[n]].makeTranslation(-p[0], -p[1], -p[2]);
          }
          press();
        }
      }
      paint();
    },
    /** The child of CAST with this look, at once: for tests and for the mirror. */
    like: (look) => body.restyle(withLook(CAST.find((c) => c.id === K0.id) || K0, look)),
    /** A mask lies on the face: `on` makes room for it. */
    mask(on) {
      masked = on;
      flat();
    },
    /** Hair is pressed down by what sits on it. list = info.hat of everything on the head. */
    hats(list) {
      hatted = !list.length ? '' : list.some((h) => h.flat < 9) ? 'over' : list.some((h) => h.ring) ? 'crown' : 'small';
      press();
    },
    dispose() {
      mesh.geometry.dispose();
      if (head) head.sheets.dispose();
      dark.geometry.dispose();
      mesh.material.dispose();
      faceMat.dispose();
      skeleton.dispose();
    },
  };
  return body;
}
const LIP = new THREE.Color(0x8a2a28);
