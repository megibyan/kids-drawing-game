// Storybook children for the dress-up stage: the solids (body suit, skin, shoes, hair) as one skinned mesh and the drawn face as another.
// Every child has the same doll body, so any costume fits everybody. Feet stand on y = 0, the crown of the head is at about 1.2.
import * as THREE from 'three';

const TAU = Math.PI * 2,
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
const V = {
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
const ell = (x, y, z, rx, ry, rz, k = 0.04) => [0, x, y, z, rx, ry, rz, k];
const cone = (a, b, ra, rb, k = 0.04) => [1, ...a, ...b, ra, rb, k];
const ring = (y, z, R, r, k = 0.01, tilt = 0) => [2, y, z, R, r, k, tilt];
function dist(e, x, y, z) {
  if (e[0] === 0) {
    const a = (x - e[1]) / e[4],
      b = (y - e[2]) / e[5],
      c = (z - e[3]) / e[6],
      q = Math.hypot(a, b, c);
    return q < 1e-5 ? -Math.min(e[4], e[5], e[6]) : (q * (q - 1)) / Math.hypot(a / e[4], b / e[5], c / e[6]);
  }
  if (e[0] === 1) {
    const bx = e[4] - e[1],
      by = e[5] - e[2],
      bz = e[6] - e[3],
      px = x - e[1],
      py = y - e[2],
      pz = z - e[3];
    const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
    return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - lerp(e[7], e[8], t);
  }
  const yy = y - e[1] - (z - e[2]) * e[6],
    q = Math.hypot(x, z - e[2]) - e[3];
  return Math.hypot(q, yy) - e[4];
}
export function solid(prims) {
  return (x, y, z) => {
    let d = 1e3;
    for (const e of prims) {
      const f = dist(e, x, y, z),
        k = e[e.length === 8 && e[0] === 0 ? 7 : e[0] === 1 ? 9 : 5],
        h = Math.max(k - Math.abs(d - f), 0) / k;
      d = Math.min(d, f) - h * h * k * 0.25;
    }
    return d;
  };
}
function gradient(f, p, e = 0.003) {
  return V.unit([
    f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]),
    f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]),
    f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e),
  ]);
}
/** Surface nets: one smooth skin over any solid. */
function nets(f, lo, hi, step) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / step) + 1),
    [nx, ny, nz] = n,
    F = new Float32Array(nx * ny * nz),
    id = new Int32Array(nx * ny * nz).fill(-1),
    P = [],
    I = [];
  const at = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[at(i, j, k)] = f(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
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
const HEAD = [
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
class Parts {
  constructor() {
    this.a = { position: [], normal: [], color: [], aInfo: [], skinIndex: [], skinWeight: [] };
    this.idx = [];
    this.n = 0;
  }
  put(p, n, c, kind, u, v, w) {
    const A = this.a;
    A.position.push(...p);
    A.normal.push(...n);
    A.color.push(...c);
    A.aInfo.push(kind, u, v);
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
  geometry() {
    const g = new THREE.BufferGeometry();
    for (const [k, v] of Object.entries(this.a)) {
      const n = v.length / this.n;
      g.setAttribute(k, k === 'skinIndex' ? new THREE.Uint16BufferAttribute(v, n) : new THREE.Float32BufferAttribute(v, n));
    }
    g.setIndex(this.idx);
    return g;
  }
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
  return [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f));
};
/** A lock of hair: a flat, pointed tube along a path. `away` is where its flat side looks. */
function lock(path, width, depth, away) {
  const c = track(path);
  return (u, v) => {
    const p = c(v),
      t = V.unit(V.sub(c(Math.min(1, v + 0.02)), c(Math.max(0, v - 0.02)))),
      o = V.unit(V.add(away(p), t, -V.dot(away(p), t))),
      s = V.cross(o, t),
      a = u * TAU;
    return V.add(V.add(p, s, Math.cos(a) * width(v)), o, Math.sin(a) * depth(v));
  };
}

// ------------------------------------------------------------------ hair
const HC = [0, 0.995, -0.012],
  HR = [0.216, 0.214, 0.212]; // the hair stands clear of the head
const onHead = (d, k = 1) => [HC[0] + d[0] * HR[0] * k, HC[1] + d[1] * HR[1] * k, HC[2] + d[2] * HR[2] * k];
const outOf = (p) => V.unit([(p[0] - HC[0]) / HR[0], (p[1] - HC[1]) / HR[1], (p[2] - HC[2]) / HR[2]]);
const HEADW = [B.head, 1];
/** How far down hair may reach, as height on the unit head, by the direction round the head (0 = face, PI = nape). */
const line = (front, side, nape) => (a) => {
  a = Math.abs(a);
  return a < 1.1 ? lerp(front, side, smooth((a - 0.5) / 0.6)) : lerp(side, nape, smooth((a - 1.7) / 0.8));
};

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
/** Locks that run from a whorl over the head down to the hair line. */
function combed(P, col, o) {
  const R = rand(o.seed || 3),
    pole = V.unit(o.pole || [0, 1, -0.35]),
    e1 = V.unit(V.cross([0, 0, 1], pole)),
    e2 = V.cross(pole, e1);
  for (let layer = 0; layer < (o.layers || 2); layer++)
    for (let i = 0; i < o.n; i++) {
      const a = ((i + layer * 0.5 + (R() - 0.5) * 0.5) / o.n) * TAU,
        dir = V.add(V.add([0, 0, 0], e1, Math.cos(a)), e2, Math.sin(a)),
        at = (b) => V.unit(V.add(V.add([0, 0, 0], pole, Math.cos(b)), dir, Math.sin(b)));
      let end = 0.3;
      while (end < 2.6) {
        const d = at(end);
        if (d[1] < o.edge(Math.atan2(d[0], d[2])) + (R() - 0.5) * 0.02) break;
        end += 0.03;
      }
      end *= 1 + (R() - 0.5) * (o.uneven || 0.08) - layer * (o.step || 0.12);
      const lift = 1.02 + layer * 0.05,
        path = [],
        tip = at(end),
        face = Math.atan2(tip[0], tip[2]);
      for (let k = 0; k <= 5; k++) {
        const f = k / 5,
          b = lerp(0.06, end, f),
          sw = (o.sweep || 0) * f * f * (R() * 0.3 + 0.85),
          d = at(b),
          c = Math.cos(sw),
          s = Math.sin(sw),
          q = V.unit([d[0] * c + d[2] * s, d[1], -d[0] * s + d[2] * c]);
        path.push(onHead(q, lift + (o.puff || 0.05) * Math.sin(PI * Math.min(1, f * 0.9)) + (o.flip || 0) * f ** 4 * (1 + R() * 0.8)));
      }
      if (o.fall) {
        const down = o.fall(face, R);
        if (down) {
          const q = path[5];
          path.push(
            [q[0] * 1.02, q[1] - down * 0.5, q[2] * 1.0 + (o.fallZ || 0)],
            [q[0] * (1 + (o.curlIn || 0)), q[1] - down, q[2] * (0.95 + (o.curlIn || 0)) + (o.fallZ || 0)],
          );
        }
      }
      const w = (o.width || 0.055) * (0.8 + R() * 0.45),
        tone = 0.86 + R() * 0.26,
        long = path.length > 6;
      P.grid(
        7,
        long ? 10 : 7,
        lock(
          path,
          (v) => w * Math.min(1, 0.35 + v * 2.4) * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - (o.blunt || 0.45)) / (1 - (o.blunt || 0.45))) ** (o.sharp || 2))) + 0.001,
          (v) => w * 0.5 * Math.sqrt(Math.max(0, 1 - v ** 6)) + 0.001,
          outOf,
        ),
        (p, u, v) => col.map((c) => c * tone * lerp(0.8, 1.1, smooth(v * 1.6))),
        2,
        (p, u, v) => {
          if (!long) return HEADW;
          const k = smooth((v - 0.45) / 0.5) * 0.85,
            side = Math.abs(face) > 2 ? B.hairB : face > 0 ? B.hairL : B.hairR;
          return [B.head, 1 - k, side, k];
        },
        (u, v) => [u * 5, v],
      );
    }
}
/** A cloud of curls on a round shape. */
function curls(P, col, c, r, n, size, seed, w, keep = null) {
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
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 2,
      q = Math.sqrt(1 - y * y),
      a = i * 2.399963 + R() * 0.5,
      d = [Math.cos(a) * q, y, Math.sin(a) * q];
    if (keep && !keep(d)) continue;
    const o = [c[0] + d[0] * r[0], c[1] + d[1] * r[1], c[2] + d[2] * r[2]],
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
function braid(P, col, s, tie) {
  const from = [s * 0.185, 0.885, -0.05],
    n = 7;
  for (let i = 0; i < n; i++)
    for (const k of [-1, 1]) {
      const f = i / (n - 1),
        y = from[1] - 0.012 - i * 0.036,
        x = from[0] + s * (0.025 + 0.02 * Math.sin(f * 2.4)),
        r = lerp(0.038, 0.025, f),
        w = smooth(f * 1.3);
      P.ball(
        [x + k * 0.015, y - (k > 0 ? 0.018 : 0), from[2] + 0.03 + k * s * 0.004],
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
    x = from[0] + s * 0.038,
    w = [s > 0 ? B.hairL : B.hairR, 1];
  P.ball([x, y + 0.004, from[2] + 0.03], 0.023, () => tie, 3, w, 10, 7, [1, 0.75, 1]);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU,
      q = [x + Math.cos(a) * 0.022, y - 0.075 - (i % 2) * 0.01, from[2] + 0.03 + Math.sin(a) * 0.022];
    P.grid(
      6,
      5,
      lock(
        [[x, y, from[2] + 0.03], V.mix([x, y, from[2] + 0.03], V.add(q, [Math.cos(a) * 0.012, 0, Math.sin(a) * 0.012]), 0.55), q],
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
const HAIR = {
  puffs(P, c, K) {
    // two big clouds of curls, combed towards them
    const e = line(0.52, 0.1, -0.45);
    cap(P, c, e, 1.0, 0.0);
    curls(
      P,
      c,
      HC,
      HR.map((r) => r * 0.985),
      130,
      0.033,
      5,
      HEADW,
      (d) => d[1] > e(Math.atan2(d[0], d[2])) - 0.02,
    );
    for (const s of [1, -1]) {
      const w = [s > 0 ? B.hairL : B.hairR, 1],
        o = [s * 0.212, 1.175, -0.05];
      curls(P, c, o, [0.122, 0.117, 0.115], 56, 0.05, 11 + s, w);
      P.torus([s * 0.15, 1.112, -0.035], [s * 0.72, 0.6, -0.1], 0.056, 0.018, rgb(K.tie), 3, HEADW);
    }
  },
  tousle(P, c) {
    const e = line(0.3, -0.05, -0.72);
    cap(P, c, e);
    combed(P, c, {
      seed: 8,
      n: 17,
      layers: 3,
      edge: e,
      pole: [0.2, 1, -0.25],
      width: 0.078,
      flip: 0.16,
      puff: 0.13,
      sweep: 0.45,
      uneven: 0.26,
      step: 0.18,
      blunt: 0.3,
      sharp: 1.5,
    });
  },
  long(P, c) {
    const e = line(0.24, -0.1, -0.45);
    cap(P, c, e);
    combed(P, c, {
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
      fall: (a) => (Math.abs(a) > 1.02 ? 0.2 + 0.03 * Math.cos(a * 2) : 0),
      curlIn: -0.03,
    });
  },
  curly(P, c) {
    const e = line(0.42, 0.05, -0.66);
    cap(P, c, e, 1.0, 0.06);
    for (const k of [1.02, 1.12])
      curls(
        P,
        c,
        [HC[0], HC[1] + 0.012, HC[2] - 0.008],
        HR.map((r) => r * k),
        108,
        0.048,
        20 + k * 10,
        HEADW,
        (d) => d[1] > e(Math.atan2(d[0], d[2])) + (k > 1.1 ? 0.1 : 0.0),
      );
  },
  braids(P, c, K) {
    const e = line(0.42, 0.02, -0.5);
    cap(P, c, e);
    combed(P, c, { seed: 6, n: 24, layers: 2, edge: e, pole: [0.1, 0.9, 0.3], width: 0.052, puff: 0.045, uneven: 0.05, step: 0.1, sweep: 0.0, blunt: 0.5 });
    for (const s of [1, -1]) braid(P, c, s, rgb(K.tie));
  },
  bowl(P, c) {
    const e = line(0.27, 0.0, -0.62);
    cap(P, c, e);
    combed(P, c, {
      seed: 14,
      n: 28,
      layers: 2,
      edge: e,
      pole: [-0.12, 1, -0.12],
      width: 0.054,
      puff: 0.08,
      uneven: 0.04,
      step: 0.05,
      sweep: 0.22,
      blunt: 0.72,
      sharp: 2.6,
    });
  },
};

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
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    for (const [k, v] of Object.entries(vert)) s.vertexShader = s.vertexShader.replace(k, v);
    for (const [k, v] of Object.entries(frag)) s.fragmentShader = s.fragmentShader.replace(k, v);
  };
  return mat;
}
function dollMaterial(K) {
  const U = { uBlush: { value: new THREE.Color(K.blush) }, uFreckle: { value: K.freckles || 0 }, uHat: { value: 9 } };
  const m = patch(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
    'doll',
    {
      '#include <common>': '#include <common>\nattribute vec3 aInfo;varying vec3 vInfo,vRest;uniform float uHat;',
      '#include <begin_vertex>': `#include <begin_vertex>
      vInfo=aInfo;vRest=position; if(aInfo.x>1.5&&position.y>uHat){vec3 o=vec3(0.,.995,-.012),d=position-o;float l=length(d);transformed=mix(position,o+d*min(1.,(.2+.004*fract(l*90.))/l),smoothstep(uHat,uHat+.035,position.y));}`,
    },
    {
      '#include <common>': `#include <common>
      varying vec3 vInfo,vRest;uniform vec3 uBlush;uniform float uFreckle;float dollH;
      float hash2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}`,
      '#include <color_fragment>': `#include <color_fragment>
      dollH=0.;
      if(vInfo.x<.5){
        vec2 c=vec2(abs(vRest.x)-.118,vRest.y-.876); float b=exp(-dot(c*vec2(1.,1.25),c*vec2(1.,1.25))/.0011)*smoothstep(.04,.12,vRest.z);
        float tip=exp(-dot(vRest.xy-vec2(0.,.905),vRest.xy-vec2(0.,.905))/.0005)*smoothstep(.17,.2,vRest.z); float ear=smoothstep(.2,.222,abs(vRest.x))*step(.85,vRest.y)*step(vRest.y,1.);
        diffuseColor.rgb=mix(diffuseColor.rgb,uBlush,b*.62+tip*.22+ear*.3);
        if(uFreckle>.5&&vRest.z>.08){vec2 q=vRest.xy*95.;vec2 i=floor(q);float h=hash2(i+7.);vec2 o=fract(q)-.5-(vec2(h,hash2(i+3.))-.5)*.5;vec2 e=vec2(abs(vRest.x)-.075,vRest.y-.898);
          diffuseColor.rgb*=1.-.3*smoothstep(.24,.12,length(o))*step(.45,h)*smoothstep(1.,.6,length(e/vec2(.055,.026)));}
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
  return m;
}
// Face: aInfo.x 0 = eye and brow, 1 = mouth; aInfo.y = side. aFace runs over -1..1 and a little beyond.
function faceMaterial(K) {
  const U = {
    uEye: { value: new THREE.Vector4() },
    uLook: { value: new THREE.Vector2() },
    uMouth: { value: new THREE.Vector4(0, 1, 0, 0) },
    uIris: { value: new THREE.Color(K.iris) },
    uBrow: { value: new THREE.Color(K.brow) },
    uLip: { value: new THREE.Color(K.skin).lerp(new THREE.Color(0x8a2a28), 0.62) },
  };
  const m = patch(
    new THREE.MeshStandardMaterial({ roughness: 0.3, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }),
    'dollface',
    {
      '#include <common>': '#include <common>\nattribute vec3 aInfo;attribute vec2 aFace;varying vec3 vInfo;varying vec2 vF;',
      '#include <begin_vertex>': '#include <begin_vertex>\nvInfo=aInfo;vF=aFace;',
    },
    {
      '#include <common>': `#include <common>
      varying vec3 vInfo;varying vec2 vF;uniform vec4 uEye,uMouth;uniform vec2 uLook;uniform vec3 uIris,uBrow,uLip;vec3 faceGlow;
      float cut(float d){float w=max(fwidth(d),.004);return smoothstep(w,-w,d);}`,
      '#include <color_fragment>': `faceGlow=vec3(0.);
      if(vInfo.x<.5){
        float side=vInfo.y, lid=(side>0.?uEye.x:uEye.y)*(1.-uEye.z), joy=uEye.z, wide=uEye.w; vec2 q=vF; q.x*=side; // q.x points away from the nose
        vec2 e=q/vec2(.8+wide*.12,.93+wide*.14); e.y+=.06*q.x; float ink=length(e)-1.;
        float up=mix(1.25,-.5,lid)+mix(-.35,.42,smoothstep(.55,1.,lid))*q.x*q.x*lid, jl=mix(-1.3,.14,joy)-.62*q.x*q.x*joy;
        float d=max(ink,q.y-up); d=max(d,up-mix(3.,.2,smoothstep(.75,1.,lid))-q.y); d=max(d,jl-q.y); d=max(d,q.y-jl-mix(2.6,.3,smoothstep(.1,.95,joy)));
        if(lid>.5)d=min(d,max(abs(q.y-up)-.13*smoothstep(.55,1.,lid)*(1.15-abs(q.x)),abs(q.x)-.9));
        float open=(1.-smoothstep(.45,.9,joy))*(1.-smoothstep(.55,.95,lid));
        vec2 g=q-uLook*vec2(side,1.)*vec2(.17,.15); float ir=length((g-vec2(-.03,-.02))/vec2(.74,.88));
        vec3 dark=vec3(.014,.009,.014), iris=uIris*(.3+1.25*smoothstep(.4,-.7,g.y));
        float whiteE=open*smoothstep(.98,1.08,ir)*smoothstep(.02,-.1,ink)*smoothstep(.15,.5,q.x)*smoothstep(.75,.2,abs(q.y+.1))*.85; // a slim edge of white shows where the child looks from
        vec3 col=mix(dark,iris,open*smoothstep(1.,.88,ir)*smoothstep(.42-wide*.05,.58-wide*.05,ir)*.96);
        col=mix(col,uIris*.7,open*smoothstep(.5,-.7,g.y)*smoothstep(.62,.2,ir)*.35); col=mix(col,vec3(.93,.95,1.),whiteE);
        vec2 hq=vec2(vF.x,q.y)-uLook*.07; float c1=cut(length((hq-vec2(-.24,.36))/vec2(1.,1.12))-.235-wide*.03), c2=cut(length(hq-vec2(.28,-.34))-.11), c3=cut(length(hq-vec2(.3,.3))-.05);
        float hl=min((c1+c2*.75+c3*.6)*open,1.); diffuseColor.rgb=mix(col,vec3(1.),hl); faceGlow=vec3(hl)*.55+iris*open*.06*smoothstep(1.,.8,ir);
        // the upper lid: one soft line that is a little thicker outside, and two short lashes
        float lash=max(abs(ink-.02)-.1*smoothstep(-.1,.7,q.y)-.05*smoothstep(-.2,.8,q.x),-q.y+.05-.1*q.x); float l2=1e3;
        for(int i=0;i<2;i++){float a=.62+float(i)*.34;vec2 o=vec2(cos(a)*.8,sin(a)*.93),t=normalize(vec2(1.,.55+float(i)*.3));vec2 r=q-o;float s=clamp(dot(r,t),0.,.24);l2=min(l2,length(r-t*s)-.05*(1.-s*3.2));}
        lash=min(lash,l2); float la=cut(lash)*open; float a=max(cut(d),la); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.015,.015),la); faceGlow*=1.-la;
        float by=1.43+wide*.12+uMouth.w*.2-.3*(q.x-.05)*(q.x-.05)+q.x*.02, bt=.09*(1.-.35*smoothstep(-.4,.7,q.x)); float bw=cut(max(abs(q.y-by)-bt*sqrt(max(0.,1.-pow(abs(q.x-.04)/.72,4.))),abs(q.x-.04)-.72));
        if(q.y>1.2){diffuseColor.rgb=uBrow;faceGlow=vec3(0.);a=bw*.92;}
        diffuseColor.a=a;
      } else {
        vec2 q=vF; float x=abs(q.x), sm=uMouth.y, op=uMouth.x, ro=uMouth.z;
        float y0=(.52*x*x/.6-.12)*sm, wd=mix(.7,.0,ro); float line=max(abs(q.y-y0)-.055*(1.-.45*smoothstep(.3,.7,x)),x-wd);
        float dim=length((q-vec2(sign(q.x)*wd,y0+.02))/vec2(.055,.13))-1.; line=min(line,ro<.5?dim*.06:9.);
        float hw=mix(.58,.32,ro), dep=op*mix(.8,.7,ro)*sqrt(max(0.,1.-(x*x)/(hw*hw))); float hole=max(max(y0-dep-q.y,q.y-y0-.02),x-hw);
        hole=mix(hole,(length((q-vec2(0.,-.3))/vec2(.3,.42*max(op,.05)))-1.)*.35,ro); float inside=op>.02?cut(hole):0.;
        vec3 mo=mix(vec3(.2,.03,.04),vec3(.86,.3,.3),cut(length((q-vec2(0.,y0-op*.88))/vec2(.4,.42))-1.)*(1.-ro*.6)); mo=mix(mo,vec3(1.,.98,.95),cut(max(y0-.02-op*.2-q.y,x-hw*.82))*(1.-ro));
        float rim=op>.02?cut(abs(hole)-.045):0.; diffuseColor.rgb=mix(uLip*.62,mo,inside*(1.-rim)); diffuseColor.a=max(cut(line),max(inside,rim)); faceGlow=mo*inside*.05;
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
      g0 = solid([ell(x, 0.044, 0.034, 0.052, 0.043, 0.076, 0.02), ell(x, 0.062, -0.012, 0.05, 0.05, 0.05, 0.04), ell(x, 0.085, -0.006, 0.046, 0.03, 0.046, 0.02)]),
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
function shadeGeometry(K) {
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
    if (K.hair === 'puffs') P.ball([s * 0.212, 1.175, -0.05], 0.125, no, 0, [s > 0 ? B.hairL : B.hairR, 1], 12, 8);
  }
  return P.geometry();
}
export function makeBody(K, extra = []) {
  const S = solids(),
    P = new Parts(),
    skin = rgb(K.skin),
    suit = rgb(K.suit),
    shoe = rgb(K.shoe),
    hair = rgb(K.hairC);
  const shade = (c, k) => [c[0] * k, c[1] * k * lerp(1, 0.96, 1 - k), c[2] * k * lerp(1, 0.94, 1 - k)];
  P.net(
    S.suit.m,
    S.suit.f,
    (p) =>
      shade(
        suit,
        lerp(0.72, 1, smooth(Math.min((p[1] - 0.06) / 0.12 + 0.3, Math.hypot(p[0], p[2]) / 0.05 + (p[1] > 0.42 ? 1 : 0.25)))) *
          (p[1] > 0.73 && Math.abs(p[0]) < 0.09 ? lerp(0.8, 1, smooth((Math.hypot(p[0], p[2]) - 0.03) / 0.05)) : 1),
      ),
    1,
    (p) => bodyWeights(...p),
  );
  P.net(
    S.head.m,
    S.head.f,
    (p, n) => shade(skin, lerp(0.62, 1, smooth((p[1] - 0.765) / 0.07)) * (n[1] < -0.3 && p[1] < 0.86 ? 0.88 : 1)),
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
      () => skin,
      0,
      () => [i ? B.foreR : B.foreL, 1],
    ),
  );
  S.shoes.forEach((h, i) =>
    P.net(
      h.m,
      h.f,
      (p) => (p[1] < 0.019 ? [0.95, 0.9, 0.82] : shoe),
      3,
      () => [i ? B.footR : B.footL, 1],
    ),
  );
  const trim = suit.map((c) => Math.min(1, c * 1.12 + 0.04));
  P.torus([0, 0.768, -0.004], [0, 1, 0.16], 0.053, 0.0165, trim, 1, [B.chest, 1]);
  for (const s of [1, -1]) {
    P.torus(armPoint(s, WRIST), [s * D.armDir[0], D.armDir[1], 0], 0.031, 0.013, trim, 1, [s > 0 ? B.foreL : B.foreR, 1]);
    P.torus([s * (D.legX + 0.006), 0.104, -0.004], [0, 1, 0], 0.046, 0.0135, trim, 1, [s > 0 ? B.shinL : B.shinR, 1]);
  }
  HAIR[K.hair](P, hair, K);

  const names = [...BONES, ...extra.map((e) => e.name)],
    par = { ...PARENT },
    rest = { ...REST, hairL: [0.17, 1.0, -0.04], hairR: [-0.17, 1.0, -0.04], hairB: [0, 0.9, -0.17] };
  if (K.hair === 'puffs') {
    rest.hairL = [0.145, 1.09, -0.035];
    rest.hairR = [-0.145, 1.09, -0.035];
  }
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
    faceMat = faceMaterial(K);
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
  const mesh = skinned(P.geometry(), dollMaterial(K));
  faceGeo = faceGeo || facePatches();
  const face = skinned(faceGeo, faceMat, false);
  face.renderOrder = 2;
  mesh.castShadow = false;
  mesh.userData.noShadow = face.userData.noShadow = true;
  const dark = skinned(shadeGeometry(K), SHADE);
  dark.receiveShadow = false;
  return {
    K,
    root,
    bones,
    at,
    rest,
    skeleton,
    mesh,
    faceMesh: face,
    face: faceMat.userData.U,
    skinned,
    triangles: mesh.geometry.index.count / 3,
    dispose() {
      mesh.geometry.dispose();
      dark.geometry.dispose();
      mesh.material.dispose();
      faceMat.dispose();
      skeleton.dispose();
    },
  };
}
