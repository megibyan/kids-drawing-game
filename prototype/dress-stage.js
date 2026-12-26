// The theatre of the dress-up world: one floor, one pair of curtains, four sets behind them (castle hall, roofs of a city, ship at sea,
// the child's own painted wall) and the lamps. Every set is a few merged meshes with the same four materials, so changing it costs no new shader.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { C, c3, n3, rng, clamp, lerp, smooth, makeSky, blobTexture } from './look-kit.js';
import { standingMirror } from './dress-glass.js';

const TAU = Math.PI * 2,
  PI = Math.PI;
export const SETS = ['castle', 'city', 'sea', 'own'];

/** Collects simple solids and gives them back as one geometry with a colour in every corner. */
class Pile {
  constructor() {
    this.list = [];
    this.R = rng(7);
  }
  add(g, col, o = {}) {
    if (g.index) {
      const n = g.toNonIndexed();
      g.dispose();
      g = n;
    }
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (o.r) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...o.r)));
    if (o.at) g.translate(...o.at);
    const p = g.attributes.position,
      n = p.count,
      a = new Float32Array(n * 3),
      c = C(col),
      q = C(0),
      vary = 1 + (this.R() - 0.5) * (o.vary || 0);
    g.computeBoundingBox();
    const { min, max } = g.boundingBox,
      h = max.y - min.y || 1;
    for (let i = 0; i < n; i++) {
      const f = o.top ? smooth((p.getY(i) - min.y) / h) : 0;
      q.copy(c);
      if (o.top) q.lerp(C(o.top), f);
      const low = o.shade ? lerp(1 - o.shade, 1, clamp(((p.getY(i) - min.y) / h) * 1.6)) : 1;
      a[i * 3] = q.r * vary * low;
      a[i * 3 + 1] = q.g * vary * low;
      a[i * 3 + 2] = q.b * vary * low;
    }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.list.push(g);
    return this;
  }
  box(w, h, d, x, y, z, col, o = {}) {
    return this.add(new THREE.BoxGeometry(w, h, d), col, { ...o, at: [x, y, z] });
  }
  /** A box with soft edges. */
  soft(w, h, d, x, y, z, col, o = {}) {
    const e = Math.min(o.e || 0.04, w * 0.45, h * 0.45, d * 0.45),
      g = new THREE.BoxGeometry(w, h, d, 3, 3, 3),
      p = g.attributes.position,
      n = g.attributes.normal,
      v = new THREE.Vector3(),
      c = new THREE.Vector3();
    const snap = (t, s) => {
      const k = Math.round((t / s + 0.5) * 3);
      return [-s / 2, -s / 2 + e, s / 2 - e, s / 2][k];
    };
    for (let i = 0; i < p.count; i++) {
      v.set(snap(p.getX(i), w), snap(p.getY(i), h), snap(p.getZ(i), d));
      c.set(clamp(v.x, -w / 2 + e, w / 2 - e), clamp(v.y, -h / 2 + e, h / 2 - e), clamp(v.z, -d / 2 + e, d / 2 - e));
      v.sub(c);
      if (v.lengthSq() > 1e-9) {
        v.normalize();
        n.setXYZ(i, v.x, v.y, v.z);
        c.addScaledVector(v, e);
      }
      p.setXYZ(i, c.x, c.y, c.z);
    }
    return this.add(g, col, { ...o, at: [x, y, z] });
  }
  rod(r0, r1, h, x, y, z, col, o = {}) {
    return this.add(new THREE.CylinderGeometry(r1, r0, h, o.n || 18, 1), col, { ...o, at: [x, y, z] });
  }
  ball(r, x, y, z, col, o = {}) {
    const g = new THREE.SphereGeometry(r, o.n || 16, 10);
    if (o.s) g.scale(...o.s);
    return this.add(g, col, { ...o, at: [x, y, z] });
  }
  ring(R, r, x, y, z, col, o = {}) {
    return this.add(new THREE.TorusGeometry(R, r, 8, o.n || 32, o.arc || TAU), col, { ...o, at: [x, y, z] });
  }
  /** A profile turned round the upright axis: [[radius, height], ...]. */
  turned(P, x, y, z, col, o = {}) {
    return this.add(
      new THREE.LatheGeometry(
        P.map((q) => new THREE.Vector2(...q)),
        o.n || 22,
      ),
      col,
      { ...o, at: [x, y, z] },
    );
  }
  /** A flat outline with a thickness. */
  board(P, d, x, y, z, col, o = {}) {
    const s = new THREE.Shape(P.map((q) => new THREE.Vector2(...q)));
    for (const h of o.holes || []) s.holes.push(new THREE.Path(h.map((q) => new THREE.Vector2(...q))));
    return this.add(
      new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: !!o.bevel, bevelSize: o.bevel || 0, bevelThickness: o.bevel || 0, bevelSegments: 2, curveSegments: 10 }),
      col,
      { ...o, at: [x, y, z] },
    );
  }
  /** A round stick from a to b. */
  tube(a, b, r, col, n = 8, r1 = r) {
    const A = new THREE.Vector3(...a),
      v = new THREE.Vector3(...b).sub(A),
      g = new THREE.CylinderGeometry(r1, r, v.length(), n, 1);
    g.translate(0, v.length() / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()));
    return this.add(g, col, { at: a });
  }
  mesh(mat, shadow = true) {
    if (!this.list.length) return null;
    const m = new THREE.Mesh(mergeGeometries(this.list), mat);
    this.list.forEach((g) => g.dispose());
    this.list = [];
    m.castShadow = shadow;
    m.receiveShadow = shadow;
    m.frustumCulled = false;
    return m;
  }
}
const arc = (n, a, b, r, x = 0, y = 0, ry = r) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = lerp(a, b, i / n);
    return [x + Math.cos(t) * r, y + Math.sin(t) * ry];
  });
const arch = (w, h, x = 0, y = 0) => [[x - w / 2, y], [x + w / 2, y], ...arc(12, 0, PI, w / 2, x, y + h - w / 2)];
const star = (r, x = 0, y = 0, k = 0.48, n = 5) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = PI / 2 + (i / n) * PI,
      q = i % 2 ? r * k : r;
    return [x + Math.cos(a) * q, y + Math.sin(a) * q];
  });

// ------------------------------------------------------------------ the four sets. s = solid, g = gold, w = windows, l = lamps
const BUILD = {
  *castle({ s, g, w, l }) {
    const R = rng(5),
      Z = -4.6,
      tones = [0xb8a4a8, 0xa895a4, 0xc4b0ac, 0xb09cae, 0x9f8fa4],
      WIN = [
        [-3.5, 1.1, 1.05, 3.1],
        [3.5, 1.1, 1.05, 3.1],
        [-6.6, 1.1, 1.05, 3.1],
        [6.6, 1.1, 1.05, 3.1],
      ],
      rose = [0, 4.05, 1.12];
    const free = (x, y) => {
      if (Math.hypot(x - rose[0], y - rose[1]) < rose[2] + 0.12) return false;
      for (const [a, b, c, d] of WIN) if (Math.abs(x - a) < c / 2 + 0.16 && y > b - 0.1 && y < b + d + 0.1) return false;
      return true;
    };
    for (let j = 0; j < 19; j++)
      for (let x = -9 + (j % 2) * 0.4; x < 9; x += 0.82) {
        const y = 0.2 + j * 0.4;
        if (free(x, y)) s.box(0.79, 0.37, 0.3 + R() * 0.06, x, y, Z, tones[(R() * 5) | 0], { vary: 0.1 });
      }
    for (const [x, y, a, h] of WIN) {
      const out = arch(a + 0.36, h + 0.18, x, y - 0.1),
        cut = arch(a, h, x, y);
      s.board(out, 0.42, 0, 0, Z - 0.12, 0xd8c6b8, { holes: [cut.reverse()] });
      const cols = [0xff6f8f, 0xffc648, 0x57c4f0, 0x7fdc8a, 0xb58cff, 0xff9a52];
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < 7; k++) {
          const cx = x + ((i - 1) * a) / 3,
            cy = y + ((k + 0.5) * h) / 7;
          if (cy > y + h - a / 2 && Math.hypot(cx - x, cy - (y + h - a / 2)) > a * 0.5) continue;
          w.box(a / 3 - 0.035, h / 7 - 0.035, 0.03, cx, cy, Z, cols[(i * 2 + k * 5 + (k >> 1)) % 6]);
        }
    }
    s.ring(rose[2] + 0.1, 0.15, rose[0], rose[1], Z + 0.1, 0xd8c6b8);
    g.ring(rose[2] * 0.36, 0.035, rose[0], rose[1], Z + 0.02, 0xffd878);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU,
        b = a + TAU / 12 - 0.05,
        P = [...arc(4, a + 0.03, b, rose[2] * 0.97, 0, 0), ...arc(3, b - 0.03, a + 0.07, rose[2] * 0.42, 0, 0)];
      w.board(P, 0.03, rose[0], rose[1], Z, [0xff6f8f, 0x57c4f0, 0xffc648, 0xb58cff][i % 4]);
    }
    w.board(star(rose[2] * 0.34, 0, 0, 0.55, 8), 0.03, rose[0], rose[1], Z, 0xfff0b0);
    yield;
    for (const x of [-1.95, 1.95, -5.05, 5.05]) {
      s.turned(
        [
          [0.0, 0],
          [0.42, 0],
          [0.42, 0.16],
          [0.34, 0.22],
          [0.36, 0.3],
          [0.27, 0.4],
          [0.25, 0.6],
          [0.235, 4.2],
          [0.27, 4.3],
          [0.36, 4.42],
          [0.4, 4.5],
          [0.4, 4.7],
          [0, 4.7],
        ],
        x,
        0,
        Z + 0.8,
        0xd9c8c0,
        { shade: 0.25, n: 20 },
      );
      g.ring(0.262, 0.035, x, 0.62, Z + 0.8, 0xffd878, { r: [PI / 2, 0, 0] });
      g.ring(0.27, 0.035, x, 4.22, Z + 0.8, 0xffd878, { r: [PI / 2, 0, 0] });
      const k = Math.abs(x) < 3,
        red = k ? 0xc8324f : 0x3f62c4,
        P = [
          [-0.36, 0],
          [0.36, 0],
          [0.36, -1.75],
          [0, -2.1],
          [-0.36, -1.75],
        ];
      s.board(P, 0.03, x, 3.7, Z + 1.1, red, { top: k ? 0xe04a62 : 0x5a80e0 });
      g.board(star(0.2), 0.03, x, 2.75, Z + 1.12, 0xffd878);
      g.rod(0.03, 0.03, 0.95, x, 3.72, Z + 1.12, 0xffd878, { r: [0, 0, PI / 2] });
      g.ball(0.055, x - 0.48, 3.72, Z + 1.12, 0xffd878);
      g.ball(0.055, x + 0.48, 3.72, Z + 1.12, 0xffd878);
    }
    yield;
    // steps and throne
    s.soft(3.1, 0.16, 1.5, 0, 0.08, Z + 1.0, 0xc7b2b4, { e: 0.05 });
    s.soft(2.3, 0.16, 1.15, 0, 0.24, Z + 0.92, 0xd8c6c2, { e: 0.05 });
    s.soft(1.0, 0.02, 1.6, 0, 0.33, Z + 1.0, 0xb52a48);
    const T = Z + 0.8;
    s.soft(0.74, 0.14, 0.68, 0, 0.58, T, 0xf1d3a0, { e: 0.065 });
    s.board(arch(0.86, 1.35), 0.1, 0, 0.72, T - 0.34, 0xb82a48, { bevel: 0.02 });
    g.board([...arch(1.12, 1.62), [-0.56, 0]], 0.1, 0, 0.6, T - 0.42, 0xffcf62, { bevel: 0.025 });
    for (const q of [-1, 1]) {
      g.soft(0.13, 0.13, 0.72, q * 0.53, 0.92, T + 0.02, 0xffcf62, { e: 0.05 });
      g.ball(0.1, q * 0.53, 0.95, T + 0.4, 0xffdc80);
      g.rod(0.05, 0.06, 0.6, q * 0.5, 0.6, T + 0.3, 0xffcf62);
      g.rod(0.05, 0.06, 0.3, q * 0.5, 0.45, T - 0.28, 0xffcf62);
      g.ball(0.09, q * 0.56, 1.72, T - 0.36, 0xffdc80);
    }
    g.board(star(0.2), 0.06, 0, 2.38, T - 0.4, 0xffe08a, { bevel: 0.02 });
    s.board(star(0.15), 0.02, 0, 1.55, T - 0.22, 0xffcf62);
    // candle stands and the great lamp
    for (const x of [-1.32, 1.32]) {
      g.turned(
        [
          [0, 0],
          [0.17, 0],
          [0.15, 0.05],
          [0.035, 0.1],
          [0.03, 0.7],
          [0.06, 0.74],
          [0.028, 0.8],
          [0.028, 1.3],
          [0.12, 1.36],
          [0, 1.36],
        ],
        x,
        0,
        Z + 1.75,
        0xffcf62,
        { n: 14 },
      );
      for (const q of [-0.1, 0, 0.1]) {
        s.rod(0.032, 0.032, 0.2, x + q, 1.46 + (q ? 0 : 0.06), Z + 1.75, 0xfff4dc, { n: 10 });
        l.ball(0.035, x + q, 1.62 + (q ? 0 : 0.06), Z + 1.75, 0xffc860, { s: [1, 1.7, 1], n: 8 });
      }
    }
    for (const [x, y, z] of [
      [-2.7, 3.7, -1.9],
      [2.7, 3.7, -1.9],
    ]) {
      g.ring(0.62, 0.045, x, y, z, 0xffcf62, { r: [PI / 2, 0, 0] });
      g.rod(0.015, 0.015, 3, x, y + 1.6, z, 0xc89a40, { n: 6 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU,
          X = x + Math.cos(a) * 0.62,
          Q = z + Math.sin(a) * 0.62;
        s.rod(0.035, 0.035, 0.17, X, y + 0.12, Q, 0xfff4dc, { n: 8 });
        l.ball(0.036, X, y + 0.26, Q, 0xffc860, { s: [1, 1.7, 1], n: 8 });
        g.tube([X, y + 0.02, Q], [x, y + 0.62, z], 0.011, 0xc89a40, 5);
      }
    }
    s.soft(1.35, 0.012, 11.4, 0, 0.008, 2.3, 0xb52a48, { e: 0.005 });
    for (const q of [-0.6, 0.6]) g.soft(0.05, 0.014, 11.4, q, 0.01, 2.3, 0xffcf62, { e: 0.005 });
  },
  *city({ s, g, w, l }) {
    const R = rng(12),
      row = (z, n, wide, h0, h1, cols, win) => {
        for (let i = 0; i < n; i++) {
          const bw = wide * (0.75 + R() * 0.35),
            x = (i - (n - 1) / 2) * wide + (R() - 0.5) * 0.3,
            h = lerp(h0, h1, R()),
            c = cols[(R() * cols.length) | 0],
            y0 = -3;
          s.box(bw, h - y0, 1.4, x, (h + y0) / 2, z, c, { top: c, vary: 0.1 });
          s.box(bw + 0.14, 0.14, 1.5, x, h, z, 0xf0d8d0, { vary: 0.1 });
          const kind = (R() * 4) | 0;
          if (kind === 0) {
            s.rod(0.36, 0.36, 0.6, x, h + 0.6, z, 0xa8623e, { n: 14 });
            s.add(new THREE.ConeGeometry(0.42, 0.3, 14), 0x7a4a5a, { at: [x, h + 1.04, z] });
            for (const q of [-0.22, 0.22]) s.rod(0.03, 0.03, 0.32, x + q, h + 0.16, z + 0.2, 0x5a4458, { n: 6 });
          } else if (kind === 1) {
            s.box(bw * 0.5, 0.5, 0.8, x, h + 0.25, z, c);
            s.rod(0.02, 0.012, 1.3, x, h + 1.1, z, 0x5a5a80, { n: 5 });
            l.ball(0.05, x, h + 1.78, z, 0xff5a6a, { n: 8 });
          } else if (kind === 2) s.add(new THREE.SphereGeometry(bw * 0.34, 16, 8, 0, TAU, 0, PI / 2), 0x5fa8a0, { at: [x, h + 0.05, z] });
          const nx = Math.max(2, Math.round(bw / win)),
            ny = Math.floor((h + 0.6) / (win * 1.3));
          for (let a = 0; a < nx; a++)
            for (let b = 0; b < ny; b++)
              if (R() > 0.2)
                w.box(
                  win * 0.5,
                  win * 0.72,
                  0.03,
                  x + ((a - (nx - 1) / 2) * bw) / (nx + 0.4),
                  h - 0.42 - b * win * 1.3,
                  z + 0.71,
                  [0xffffff, 0xfff0d0, 0xffe0b0, 0x9aa8d0][(R() * 4) | 0],
                );
        }
      };
    row(-13, 15, 1.9, 2.0, 5.2, [0x8c98d0, 0x9aa4d8, 0x8090c8], 0.42);
    yield;
    row(-9.2, 11, 2.0, 0.9, 3.4, [0xc87a86, 0xd89a72, 0x9a7ab8, 0x6a90c0], 0.44);
    yield;
    row(-6.2, 8, 2.3, -0.6, 1.15, [0xd86a5a, 0xe0a058, 0x5a9aa8, 0xb86a98], 0.46);
    yield;
    // the roof the children stand on: a low wall, chimney, glass roof, water tank and a lamp that throws a star at the sky
    const Z = -3.0;
    for (let x = -7.6; x < 7.7; x += 0.5)
      for (let j = 0; j < 2; j++) s.soft(0.47, 0.19, 0.24, x + (j % 2) * 0.24, 0.1 + j * 0.2, Z, [0xc4685a, 0xb85c54, 0xd07a64][(R() * 3) | 0], { e: 0.03 });
    s.soft(16, 0.1, 0.36, 0, 0.45, Z, 0xf0dccb, { e: 0.04 });
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 3; i++)
        s.soft(0.3, 0.17, 0.56, -3.1 + (i - 1) * 0.32 + (j % 2) * 0.07, 0.1 + j * 0.19, Z + 0.75, [0xc4685a, 0xa85450, 0xd07a64][(R() * 3) | 0], { e: 0.025 });
    s.soft(1.2, 0.1, 0.72, -3.06, 1.44, Z + 0.75, 0xf0dccb, { e: 0.03 });
    for (const q of [-0.26, 0.26])
      s.turned(
        [
          [0, 0],
          [0.13, 0],
          [0.11, 0.3],
          [0.15, 0.34],
          [0.15, 0.4],
          [0.1, 0.4],
          [0.1, 0.3],
        ],
        -3.06 + q,
        1.48,
        Z + 0.75,
        0xe08a5a,
        { n: 14 },
      );
    const X = 3.15;
    s.soft(1.7, 0.4, 1.1, X, 0.2, Z + 0.85, 0x5f7fb8, { e: 0.04 });
    for (const q of [1, -1]) for (let i = 0; i < 4; i++) w.box(0.36, 0.03, 0.62, X - 0.6 + i * 0.4, 0.62, Z + 0.85 + q * 0.27, 0xfff0c8, { r: [q * 0.62, 0, 0] });
    s.box(1.7, 0.05, 0.05, X, 0.83, Z + 0.85, 0x3f5f98);
    {
      const o = [-1.78, 0.62, Z + 0.75],
        u = [0.32, 0.62, -0.42],
        to = (k) => o.map((v, i) => v + u[i] * k);
      s.turned(
        [
          [0, 0],
          [0.24, 0],
          [0.22, 0.06],
          [0.07, 0.12],
          [0.06, 0.4],
          [0, 0.4],
        ],
        o[0],
        0,
        o[2],
        0x3f4f88,
        { n: 18 },
      );
      s.tube(to(-0.28), to(0.3), 0.22, 0x5f74c0, 22, 0.3);
      g.tube(to(0.26), to(0.34), 0.32, 0xffcf62, 24);
      l.tube(to(0.33), to(0.36), 0.28, 0xfff2b8, 24);
      s.ball(0.22, ...to(-0.28), 0x5f74c0);
    }
    for (const [a, b] of [
      [4.6, -5.4],
      [5.4, -5.4],
      [4.6, -4.9],
      [5.4, -4.9],
    ])
      s.rod(0.05, 0.05, 1.6, a, 0.8, b + 1.2, 0x7a5a58, { n: 8 });
    s.rod(0.68, 0.68, 1.2, 5, 2.2, -3.95, 0xb0704a, { n: 22, shade: 0.2 });
    g.ring(0.69, 0.03, 5, 1.9, -3.95, 0xd8d0c8, { r: [PI / 2, 0, 0] });
    g.ring(0.69, 0.03, 5, 2.5, -3.95, 0xd8d0c8, { r: [PI / 2, 0, 0] });
    s.add(new THREE.ConeGeometry(0.8, 0.5, 22), 0x7a4a5a, { at: [5, 3.05, -3.95] });
  },
  *sea({ s, g, w, l }) {
    const R = rng(4),
      wood = [0xb5774a, 0xa86a42, 0xc48654],
      Z = -2.9; // rail of the ship
    for (let x = -7.5; x < 7.6; x += 0.52)
      s.turned(
        [
          [0, 0],
          [0.06, 0],
          [0.06, 0.08],
          [0.035, 0.12],
          [0.065, 0.3],
          [0.035, 0.46],
          [0.06, 0.5],
          [0, 0.5],
        ],
        x,
        0.1,
        Z,
        0xe8c08a,
        { n: 10 },
      );
    s.soft(16, 0.1, 0.2, 0, 0.66, Z, 0x9a4a3c, { e: 0.04 });
    s.soft(16, 0.12, 0.26, 0, 0.06, Z, 0x9a4a3c, { e: 0.04 });
    yield;
    // mast, yard and a striped sail that is full of wind
    const M = -2.15;
    s.rod(0.13, 0.09, 7.6, M, 3.8, Z + 0.55, 0xb5774a, { n: 14 });
    for (const y of [0.5, 1.1, 2.1]) g.ring(0.13 - y * 0.004, 0.022, M, y, Z + 0.55, 0xffcf62, { r: [PI / 2, 0, 0] });
    s.rod(0.06, 0.06, 3.9, M, 4.5, Z + 0.7, 0xb5774a, { r: [0, 0, PI / 2], n: 10 });
    for (let i = 0; i < 7; i++) {
      const geo = new THREE.PlaneGeometry(3.5 / 7, 2.4, 3, 12),
        p = geo.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const x = p.getX(k) + (i - 3) * 0.5,
          y = p.getY(k),
          u = x / 1.75,
          v2 = y / 1.2,
          a = 1 - 0.08 * (1 - v2 * v2) * 0 - 0.1 * (v2 < 0 ? v2 * v2 : 0);
        p.setXYZ(k, x * a, y + (v2 < -0.5 ? 0.22 * (1 - u * u) * (-v2 - 0.5) : 0), 0.62 * (1 - u * u * 0.7) * (1 - v2 * v2));
      }
      geo.computeVertexNormals();
      const back = geo.clone();
      s.add(geo, i % 2 ? 0xfff2e0 : 0xe8505a, { at: [M, 3.22, Z + 0.72] });
      back.dispose();
    }
    s.rod(0.36, 0.42, 0.42, M, 5.6, Z + 0.55, 0x9a4a3c, { n: 16 });
    for (const q of [-1.1, -0.55, 0.55, 1.1]) s.tube([M + q, 0.66, Z], [M + q * 0.12, 4.5, Z + 0.5], 0.014, 0xf0dcb0, 5);
    for (const y of [1.3, 1.95, 2.6, 3.25]) {
      const w = 1.1 * (1 - ((y - 0.66) / 3.84) * 0.88);
      s.tube([M - w, y, Z + 0.08 + y * 0.11], [M + w, y, Z + 0.08 + y * 0.11], 0.012, 0xf0dcb0, 5);
    }
    yield;
    // wheel
    const X = 1.75,
      y = 1.0,
      H = Z + 0.75;
    s.soft(0.24, 0.8, 0.3, X, 0.4, H - 0.1, 0x9a5a3a, { e: 0.05 });
    s.ring(0.36, 0.045, X, y, H + 0.14, 0xb5774a);
    s.ring(0.13, 0.04, X, y, H + 0.14, 0xb5774a);
    g.ball(0.075, X, y, H + 0.17, 0xffcf62);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      s.rod(0.022, 0.028, 0.98 / 2, X + Math.cos(a) * 0.27, y + Math.sin(a) * 0.27, H + 0.14, 0xc48654, { r: [0, 0, a - PI / 2], n: 8 });
    }
    // barrels, chest with treasure, lantern
    for (const [x, z, k] of [
      [3.05, Z + 0.6, 1],
      [3.7, Z + 0.85, 0.85],
      [-3.7, Z + 0.8, 1],
    ]) {
      s.turned(
        [
          [0, 0],
          [0.26, 0],
          [0.32, 0.2],
          [0.34, 0.38],
          [0.32, 0.56],
          [0.26, 0.76],
          [0, 0.76],
        ].map((q) => q.map((v) => v * k)),
        x,
        0,
        z,
        wood[(R() * 3) | 0],
        { n: 18, shade: 0.2 },
      );
      for (const e of [0.14, 0.62]) g.ring(0.305 * k, 0.022, x, e * k, z, 0xd8c8b0, { r: [PI / 2, 0, 0], n: 22 });
    }
    const c = [-0.45, Z + 0.62];
    s.soft(0.86, 0.38, 0.5, c[0], 0.2, c[1], 0xa85a34, { e: 0.04 });
    s.add(new THREE.CylinderGeometry(0.26, 0.26, 0.86, 16, 1, false, 0, PI), 0xb8683e, { r: [0, 0, PI / 2], at: [0, 0, 0] });
    {
      const lid = s.list.pop();
      lid.applyMatrix4(new THREE.Matrix4().makeRotationX(-1.0));
      lid.translate(c[0], 0.52, c[1] - 0.24);
      s.list.push(lid);
    }
    for (const q of [-0.32, 0.32]) g.soft(0.07, 0.4, 0.53, c[0] + q, 0.2, c[1], 0xffcf62, { e: 0.02 });
    for (let i = 0; i < 34; i++) {
      const a = R() * TAU,
        r = R() * 0.3;
      g.rod(0.055, 0.055, 0.016, c[0] + Math.cos(a) * r * 1.2, 0.39 + R() * 0.1 * (1 - r * 2), c[1] + Math.sin(a) * r * 0.6, 0xffd45a, {
        n: 12,
        r: [R() - 0.5, 0, R() - 0.5],
      });
    }
    for (const [x, q] of [
      [-0.2, 0xff5a7a],
      [0.14, 0x4ac8f0],
      [0.0, 0x7fe08a],
    ])
      l.add(new THREE.OctahedronGeometry(0.055), q, { at: [c[0] + x, 0.5, c[1] + 0.06] });
    {
      const z = Z + 0.75;
      g.tube([M + 0.1, 2.35, Z + 0.55], [M + 0.62, 2.35, z], 0.02, 0xc89a40);
      const k = M + 0.6;
      g.tube([k, 2.35, z], [k, 2.14, z], 0.01, 0xc89a40, 6);
      g.add(new THREE.ConeGeometry(0.12, 0.12, 14), 0xc89a40, { at: [k, 2.1, z] });
      l.ball(0.08, k, 1.93, z, 0xffc860, { s: [1, 1.35, 1], n: 12 });
      g.rod(0.1, 0.11, 0.04, k, 1.8, z, 0xc89a40, { n: 14 });
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2 + 0.4;
        g.tube([k + Math.cos(a) * 0.095, 1.8, z + Math.sin(a) * 0.095], [k + Math.cos(a) * 0.095, 2.06, z + Math.sin(a) * 0.095], 0.008, 0xc89a40, 5);
      }
    }
    yield;
    // far away: an island with palms
    s.ball(3.2, 6.2, -1.1, -21, 0xf2d28a, { s: [1.3, 0.48, 0.6], n: 24 });
    s.ball(2.0, 7.0, -0.3, -22, 0x5fb06a, { s: [1.2, 0.8, 0.6], n: 20 });
    for (const [x, h, k] of [
      [4.6, 2.5, 0.25],
      [5.7, 3.2, -0.2],
    ]) {
      for (let i = 0; i < 7; i++) s.rod(0.13, 0.11, h / 6, x + k * (i / 6) ** 2 * 2, 0.2 + (i * h) / 7, -20, 0xb5855a, { n: 8 });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU;
        const f = new THREE.PlaneGeometry(1.5, 0.5, 6, 1),
          p = f.attributes.position;
        for (let v = 0; v < p.count; v++) {
          const u = p.getX(v) / 1.5 + 0.5;
          p.setXYZ(v, u * 1.5, p.getY(v) * Math.sin(PI * clamp(u * 0.9 + 0.1)) + 0.35 * u - 0.95 * u * u, p.getY(v) * 0.3);
        }
        f.computeVertexNormals();
        s.add(f, 0x4aa85a, { r: [0, a, 0], at: [x + k * 2, h + 0.25, -20] });
      }
    }
  },
  *own({ s, g, w, l }) {
    const R = rng(9),
      Z = -2.95;
    for (let x = -8; x < 8; x += 0.52) s.box(0.5, 6.4, 0.1, x, 3.2, Z - 0.35, [0xbfe0dc, 0xc8e6e0, 0xb6dad8][(R() * 3) | 0], { vary: 0.03 });
    s.soft(16, 0.3, 0.16, 0, 0.15, Z - 0.26, 0xfff6e8, { e: 0.04 });
    yield;
    // giant pencils, paint pots and a string of flags
    const pencil = (x, z, h, c, t) => {
      const n = 6;
      s.rod(0.15, 0.15, h, x, h / 2, z, c, { n, r: [0, 0, 0] });
      s.rod(0.15, 0.05, 0.3, x, h + 0.15, z, 0xffdfb0, { n });
      s.rod(0.05, 0.005, 0.1, x, h + 0.35, z, t, { n });
      g.rod(0.155, 0.155, 0.12, x, 0.32, z, 0xe8e0d8, { n: 12 });
      s.rod(0.15, 0.15, 0.24, x, 0.13, z, 0xff8fb0, { n: 12 });
    };
    for (const [x, z, h, c] of [
      [-3.3, Z + 0.1, 2.5, 0xffb42e],
      [-3.68, Z + 0.2, 1.95, 0x3f9ae8],
      [3.32, Z + 0.1, 2.2, 0xe8505a],
      [3.72, Z + 0.2, 2.7, 0x46b86a],
      [-4.1, Z + 0.1, 2.8, 0xb06ae0],
      [4.15, Z + 0.15, 2.0, 0xff8a3a],
    ])
      pencil(x, z, h, c, c);
    for (const [x, z, c] of [
      [-2.55, Z + 0.75, 0xe8505a],
      [-2.98, Z + 1.0, 0xffc83a],
      [2.6, Z + 0.8, 0x3f9ae8],
    ]) {
      g.turned(
        [
          [0, 0],
          [0.17, 0],
          [0.18, 0.3],
          [0.16, 0.3],
          [0.155, 0.26],
          [0, 0.26],
        ],
        x,
        0,
        z,
        0xe0e4ec,
        { n: 20 },
      );
      s.rod(0.152, 0.152, 0.02, x, 0.275, z, c, { n: 20 });
      s.ball(0.05, x + 0.17, 0.2, z + 0.06, c, { s: [0.5, 1.8, 0.5], n: 8 });
    }
    for (let i = 0; i < 15; i++) {
      const u = (i / 14) * 2 - 1,
        x = u * 4.4,
        y = 4.05 + u * u * 0.7;
      s.board(
        [
          [-0.17, 0],
          [0.17, 0],
          [0, -0.42],
        ],
        0.02,
        x,
        y,
        Z + 0.55,
        [0xff6f8f, 0xffc648, 0x57c4f0, 0x7fdc8a, 0xb58cff][i % 5],
      );
      l.ball(0.05, x + 0.3, y - 0.02 + u * 0.04, Z + 0.58, 0xffe08a, { n: 8 });
    }
    for (const x of [-1, 1]) s.soft(0.13, 3.5, 0.12, x * 2.32, 1.95, Z - 0.02, 0xd89a5a, { e: 0.03 });
    for (const y of [0.36, 3.52]) s.soft(4.76, 0.13, 0.12, 0, y, Z, 0xd89a5a, { e: 0.03 });
    for (const x of [-1.7, 1.7]) s.soft(0.12, 0.4, 0.3, x, 0.2, Z + 0.05, 0xb87a48, { e: 0.03 });
  },
};
/** Middle and size of the child's painted wall in the set 'own'. */
export const WALL = { x: 0, y: 1.94, z: -2.94, w: 4.52, h: 3.04 };

// ------------------------------------------------------------------ floors: one canvas that is painted again for every set
const FLOOR = {
  castle(g, n) {
    const k = n / 8;
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 8; i++) {
        g.fillStyle = (i + j) % 2 ? '#e9d9cf' : '#a98fa6';
        g.fillRect(i * k, j * k, k, k);
      }
    g.strokeStyle = 'rgba(80,50,80,.35)';
    g.lineWidth = n / 256;
    for (let i = 0; i < 8; i++) {
      g.strokeRect(i * k, 0, k, n);
      g.strokeRect(0, i * k, n, k);
    }
  },
  city(g, n) {
    const k = n / 4;
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++) {
        g.fillStyle = ['#8f9cc0', '#96a4c8', '#8894b8', '#9caad0'][(i * 3 + j * 5) % 4];
        g.fillRect(i * k, j * k, k, k);
      }
    g.strokeStyle = '#6c78a4';
    g.lineWidth = n / 90;
    for (let i = 0; i < 4; i++) {
      g.strokeRect(i * k, -9, k, n + 18);
      g.strokeRect(-9, i * k, n + 18, k);
    }
  },
  sea: (g, n) => planks(g, n, ['#c98d58', '#bf8250', '#d49a64', '#c48a5a']),
  own: (g, n) => planks(g, n, ['#e8b87a', '#dfac6e', '#efc488', '#e4b276']),
};
function planks(g, n, c) {
  const R = rng(3),
    k = n / 8;
  for (let i = 0; i < 8; i++) {
    g.fillStyle = c[i % 4];
    g.fillRect(i * k, 0, k, n);
    g.strokeStyle = 'rgba(90,45,20,.13)';
    g.lineWidth = n / 300;
    for (let q = 0; q < 7; q++) {
      const x = i * k + R() * k;
      g.beginPath();
      g.moveTo(x, 0);
      for (let y = 0; y <= n; y += n / 8) g.lineTo(clamp(x + Math.sin((y / n) * TAU + q) * k * 0.06, i * k, i * k + k), y);
      g.stroke();
    }
    g.fillStyle = 'rgba(70,35,20,.6)';
    g.fillRect(i * k, 0, n / 200, n);
    const y = R() * n;
    g.fillRect(i * k, y, k, n / 200);
  }
}

const SKY = {
  castle: { top: [0x101c58, 0x6a6ac0, 0x58a8f0], mid: [0x2c3f94, 0xf0a0a0, 0xa8dcfa], low: [0x4a5ab0, 0xffcf98, 0xe8f8ff] },
  city: { top: [0x121a5c, 0x6a5ac0, 0x4a9cf0], mid: [0x34409c, 0xf08aa0, 0xa8d8fc], low: [0x7a6ac0, 0xffc890, 0xfff0dc] },
  sea: { top: [0x0c1c5c, 0x5a78d0, 0x2f96ec], mid: [0x2a4a9c, 0xf2a890, 0x90d8fa], low: [0x4a78b8, 0xffd890, 0xe4faff] },
  own: { top: [0x101c58, 0x6a6ac0, 0x58a8f0], mid: [0x2c3f94, 0xf0a0a0, 0xa8dcfa], low: [0x4a5ab0, 0xffcf98, 0xe8f8ff] },
};
// how windows and candles look at night, dusk and day
const PANE = {
  castle: [
    [0.3, 0.32, 0.55],
    [1.1, 0.85, 0.75],
    [1.12, 1.1, 1.08],
  ],
  city: [
    [1.35, 1.0, 0.48],
    [1.25, 0.95, 0.6],
    [0.62, 0.8, 1.0],
  ],
  sea: [
    [1, 1, 1],
    [1, 1, 1],
    [1, 1, 1],
  ],
  own: [
    [1, 1, 1],
    [1, 1, 1],
    [1, 1, 1],
  ],
};

/** Colours of the stage light the child can choose: [name, css, light]. The first one is the ordinary light. */
export const MOODS = [
  ['Warm light', '#ffd98a', 0xffe2b0],
  ['Rose light', '#ff7ab8', 0xff6ab0],
  ['Blue light', '#4fa8ff', 0x4a90ff],
  ['Green light', '#56d88a', 0x4ce08c],
  ['Rainbow light', 'conic-gradient(#ff5a5a,#ffb52e,#ffe94a,#4fd07a,#3aa0ff,#a86bff,#ff5a5a)', 0xffffff],
];

export function* buildStage(kit, first = 'castle') {
  const world = kit.world,
    solid = kit.hero(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide }));
  const gold = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.82 }),
    pane = new THREE.MeshBasicMaterial({ vertexColors: true }),
    lamp = new THREE.MeshBasicMaterial({ vertexColors: true, color: C(0xffffff).multiplyScalar(1.5) });
  const SK = {
      ...SKY[first],
      cloud: [0x40508c, 0xffd8c8, 0xffffff],
      moon: [0.24, 0.3, -1],
      sun: [
        [-0.34, 0.1],
        [-0.3, 0.3],
      ],
      aurora: 0,
    },
    sky = makeSky(SK);
  world.add(sky.mesh);
  yield;
  // ---- floor
  const fc = document.createElement('canvas');
  fc.width = fc.height = 512;
  const ft = new THREE.CanvasTexture(fc);
  ft.colorSpace = THREE.SRGBColorSpace;
  ft.wrapS = ft.wrapT = THREE.RepeatWrapping;
  ft.anisotropy = 4;
  const floorMat = kit.hero(new THREE.MeshStandardMaterial({ map: ft, roughness: 0.55 })),
    ground = (z0, z1) => {
      const g = new THREE.PlaneGeometry(20, z1 - z0),
        p = g.attributes.position,
        uv = g.attributes.uv;
      g.rotateX(-PI / 2);
      g.translate(0, 0, (z0 + z1) / 2);
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 3.6, -p.getZ(i) / 3.6);
      const m = new THREE.Mesh(g, floorMat);
      m.receiveShadow = true;
      m.userData.noPick = 1;
      world.add(m);
      return m;
    };
  ground(-3.1, 10);
  const inner = ground(-5, -3.1);
  yield;
  // ---- curtains: folds that are only as wide as the picture allows
  const folds = (n, hem) => {
    const g = new THREE.PlaneGeometry(1, 1, n * 8, 10),
      p = g.attributes.position,
      col = new Float32Array(p.count * 3),
      a = C(0x8f1838),
      b = C(0xe23f5c),
      y9 = C(0xf2b84a);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + 0.5,
        y = p.getY(i) + 0.5,
        w = Math.sin(x * n * TAU + Math.sin(y * 3 + x * 9) * 0.25),
        k = clamp(w * 0.5 + 0.5),
        c = a.clone().lerp(b, k * k);
      p.setXYZ(i, x, hem ? y - (1 - y) * 0.16 * Math.abs(Math.sin(x * PI * 4)) : y, w * 0.09 + Math.sin(x * n * 1.7) * 0.03);
      if (y < (hem ? 0.1 : 0.045)) c.copy(y9).multiplyScalar(0.6 + 0.4 * k);
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, solid);
    m.frustumCulled = false;
    m.receiveShadow = false;
    m.userData.noPick = 1;
    world.add(m);
    return m;
  };
  const cL = folds(7),
    cR = folds(7),
    top = folds(24, true);
  yield;
  // ---- one real spot, two cones of light one can see, a pool on the floor
  const spot = new THREE.SpotLight(0xffe2b0, 0, 14, 0.34, 0.65, 1);
  spot.position.set(0, 5.4, 3.6);
  world.add(spot, spot.target);
  const beamM = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: { c: { value: C(0xffe2b0) }, k: { value: 0 } },
    vertexShader:
      'varying float h;varying vec3 n,e;void main(){h=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader:
      'varying float h;varying vec3 n,e;uniform vec3 c;uniform float k;void main(){float a=pow(abs(dot(n,e)),2.2)*smoothstep(0.,.55,h)*k*.3;gl_FragColor=vec4(c*a,1.);}',
  });
  const cone = new THREE.CylinderGeometry(0.06, 1, 1, 40, 1, true);
  cone.translate(0, -0.5, 0);
  const beams = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(cone, beamM);
    m.frustumCulled = false;
    m.renderOrder = 6;
    m.userData.noPick = m.userData.noShadow = 1;
    world.add(m);
    return m;
  });
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(1, 40),
    new THREE.MeshBasicMaterial({
      map: blobTexture(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      opacity: 0,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  pool.rotation.x = -PI / 2;
  pool.position.y = 0.02;
  world.add(pool);
  // ---- the audience: round heads with ears, seen from behind, only during a show
  const crowd = [];
  {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
    const EAR = [
      (p, c) => {
        for (const q of [-1, 1]) p.ball(0.11, q * 0.2, 0.23, 0, c, { n: 12 });
      },
      (p, c) => {
        for (const q of [-1, 1]) p.ball(0.075, q * 0.1, 0.44, 0, c, { s: [1, 3, 0.6], r: [0, 0, -q * 0.15], n: 12 });
      },
      (p, c) => {
        for (const q of [-1, 1]) p.add(new THREE.ConeGeometry(0.11, 0.2, 12), c, { r: [0, 0, -q * 0.4], at: [q * 0.17, 0.27, 0] });
      },
      (p, c) => {
        for (const q of [-1, 1]) p.ball(0.16, q * 0.28, 0.1, 0, c, { s: [1, 1, 0.4], n: 14 });
      },
    ];
    [0x8a5a4a, 0xc9b8c8, 0xb8683e, 0x7a88a8, 0x9a6a4a].forEach((c, i) => {
      const p = new Pile();
      p.ball(0.27, 0, 0, 0, c, { s: [1, 0.95, 0.95], n: 22 });
      p.ball(0.34, 0, -0.5, 0, c, { s: [1, 1, 0.8], n: 20 });
      EAR[i % 4](p, c);
      const m = p.mesh(mat, false);
      m.visible = false;
      m.userData.noPick = 1;
      world.add(m);
      crowd.push({ m, hop: 0, nod: 0 });
    });
  }
  yield;
  // ---- waves on rails, as on an old stage
  const waves = [];
  {
    for (let r = 0; r < 5; r++) {
      const P = [],
        n = 90,
        L = 26;
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          k = (u * 26) / 1.3;
        P.push([(u - 0.5) * L, 0.16 * Math.abs(Math.sin((k * PI) / 2)) ** 0.7 + 0.05 * Math.sin(k * 1.3)]);
      }
      P.push([L / 2, -2.5], [-L / 2, -2.5]);
      const p = new Pile(),
        c = [0x1f86c8, 0x2a9ad4, 0x46b2dc, 0x6cc8e4, 0x98dcea][r];
      p.board(P, 0.05, 0, 0, 0, c);
      const Q = P.slice(0, n + 1);
      p.board([...Q, ...Q.map(([x, y]) => [x, y - 0.05]).reverse()], 0.02, 0, 0, 0.045, 0xf4fdff);
      const m = p.mesh(solid, false);
      m.position.set(0, -0.42 + r * 0.17, -4.0 - r * 1.8);
      waves.push(m);
    }
  }
  const G = {},
    make = function* (id) {
      const q = new THREE.Group(),
        P = { s: new Pile(), g: new Pile(), w: new Pile(), l: new Pile() };
      G[id] = q;
      q.visible = false;
      world.add(q);
      yield* BUILD[id](P);
      yield;
      for (const [k, m, sh] of [
        ['s', solid, true],
        ['g', gold, false],
        ['w', pane, false],
        ['l', lamp, false],
      ]) {
        const o = P[k].mesh(m, sh);
        if (o) q.add(o);
        yield;
      }
      if (id === 'sea') waves.forEach((o) => q.add(o));
    };
  yield* make(first);
  let rest = null,
    now = null,
    want = first,
    day = 1,
    mood = 0,
    show = 0,
    goal = 0,
    open = 1,
    openGoal = 1,
    t = 0;
  const base = { key: C(0), ki: 1, hi: 1, si: 1, ex: 1 },
    aim = new THREE.Vector3(0, 0, 0.3),
    aimAt = new THREE.Vector3(0, 0, 0.3),
    tint = C(0xffe2b0),
    white = C(0xffffff),
    goalC = C(0xffe2b0),
    hemi = kit.scene.children.find((o) => o.isHemisphereLight);
  const put = (id) => {
    if (now === id) return;
    now = id;
    for (const k in G) G[k].visible = k === id;
    inner.visible = id === 'castle' || id === 'own';
    Object.assign(SK, SKY[id]);
    sky.tod(day);
    FLOOR[id](fc.getContext('2d'), 512);
    ft.needsUpdate = true;
    panes();
    kit.view.stale();
  };
  const panes = () => {
    const a = PANE[now || first],
      k = day < 0.5 ? [a[0], a[1], day * 2] : [a[1], a[2], day * 2 - 1];
    pane.color.setRGB(...[0, 1, 2].map((i) => lerp(k[0][i], k[1][i], k[2])));
  };
  const light = () => {
    const V = kit.view,
      k = show;
    V.key.color.copy(base.key).lerp(tint, k * 0.15);
    V.key.intensity = base.ki * (1 - k * 0.62);
    hemi.intensity = base.hi * (1 - k * 0.5);
    kit.scene.environmentIntensity = base.si * (1 - k * 0.35);
    spot.color.copy(tint).lerp(white, 0.62); // faces keep the colour of their skin, the light on the floor and in the air tells the mood
    spot.intensity = k * 26;
    beamM.uniforms.c.value.copy(tint);
    beamM.uniforms.k.value = k;
    pool.material.color.copy(tint);
    pool.material.opacity = k * 0.42;
  };
  put(first);
  const mirror = standingMirror(kit, gold);
  yield;
  return {
    /** The golden mirror that stands before everybody: dress-glass.js */
    mirror,
    ground: () => 0,
    crowd,
    WALL,
    sets: G,
    get now() {
      return now;
    },
    tod(v) {
      day = v;
      sky.tod(v);
      const V = kit.view;
      base.key.copy(V.key.color);
      base.ki = V.key.intensity;
      base.hi = hemi.intensity;
      base.si = kit.scene.environmentIntensity;
      panes();
      light();
    },
    /** Another set. It is built the first time it is wanted. */
    set(id) {
      if (!BUILD[id] || want === id) return;
      want = id;
      if (G[id] && !(rest && rest.id === id)) put(id);
      else if (!G[id]) rest = { id, it: make(id) };
    },
    mood(i) {
      mood = i;
      goalC.set(MOODS[i][2]);
    },
    show(on) {
      goal = on ? 1 : 0;
      crowd.forEach((c) => {
        c.m.visible = !!on;
      });
    },
    curtain(v) {
      openGoal = v;
    },
    get open() {
      return open;
    },
    aim(x, z) {
      aimAt.set(x, 0, z);
    },
    clap(k = 1) {
      crowd.forEach((c, i) => {
        c.hop = k * (1 + (i % 3) * 0.2);
      });
    },
    nod() {
      crowd.forEach((c, i) => {
        c.nod = 1.6 + i * 0.12;
      });
    },
    /** Curtains and audience belong to the edge of the picture: called for every picture with what the camera sees. */
    frame(cam, busy, foot = 0.8) {
      const d = cam.position.z - 1.35,
        h = Math.tan((cam.fov * PI) / 360) * d,
        w = h * cam.aspect,
        dir = new THREE.Vector3();
      cam.getWorldDirection(dir);
      const cy = cam.position.y + (dir.y / Math.max(0.2, -dir.z)) * d,
        x = cam.position.x,
        side = lerp(w * 1.03, w * (cam.aspect < 1 ? 0.13 : 0.16), clamp(open)) * (busy ? 0.0 : 1) + 0.001,
        up = cy + h * 1.05,
        H = up + 0.1;
      cL.visible = cR.visible = top.visible = !busy;
      cL.scale.set(side, H, 1);
      cL.position.set(x - w * 1.02, -0.05, 1.35);
      cR.scale.set(side, H, 1);
      cR.position.set(x + w * 1.02 - side, -0.05, 1.35);
      const th = h * (cam.aspect < 1 ? 0.16 : 0.2);
      top.scale.set(w * 2.1, th, 1);
      top.position.set(x - w * 1.05, up - th, 1.5);
      const d2 = cam.position.z - 2.9,
        h2 = Math.tan((cam.fov * PI) / 360) * d2,
        w2 = h2 * cam.aspect,
        low = cam.position.y + (dir.y / Math.max(0.2, -dir.z)) * d2 - h2;
      crowd.forEach((c, i) => {
        // upright they sit above the buttons; across there is room to the left and right of them
        const port = cam.aspect < 1,
          n = port ? 3 : 4,
          k = port ? ((i - 1) / 3) * 2 : [-0.98, -0.73, 0.73, 0.98][i],
          size = port ? clamp(h2 * 0.17, 0.2, 0.6) : clamp(h2 * 0.3, 0.3, 0.8);
        c.m.visible = show > 0.02 && i < n;
        c.m.scale.setScalar(size);
        c.m.position.set(x + k * w2 * 0.86, low + (port ? h2 * 2 * (1 - foot) + size * 0.12 : h2 * 0.2) + Math.abs(Math.sin(t * 9 + i)) * 0.1 * Math.min(1, c.hop), 2.9);
        c.m.rotation.set(
          c.nod > 0 ? Math.sin(Math.min(1, c.nod) * PI) * -0.0 + 0.5 * smooth(Math.min(1, c.nod, 1.7 - Math.min(1.7, c.nod))) : 0,
          0,
          Math.sin(t * 1.3 + i * 2) * 0.06 + (c.hop > 0 ? Math.sin(t * 9 + i) * 0.08 : 0),
        );
      });
    },
    step(dt, tm) {
      t = tm;
      sky.tick(tm);
      if (rest) {
        const end = performance.now() + 5;
        let done = false;
        while (!done && performance.now() < end) done = rest.it.next().done;
        if (done) {
          const id = rest.id;
          rest = null;
          if (want === id) put(id);
          else if (want && G[want]) put(want);
          else if (want) rest = { id: want, it: make(want) };
        }
      }
      if (now === 'sea')
        waves.forEach((m, r) => {
          m.position.x = kit.calm ? 0 : Math.sin(tm * (0.35 + r * 0.04) + r * 1.8) * 0.7;
          m.position.y = -0.42 + r * 0.17 + (kit.calm ? 0 : Math.sin(tm * 0.8 + r) * 0.04);
        });
      const k = 1 - Math.exp(-dt * 3.2),
        had = show;
      show = Math.abs(goal - show) < 0.004 ? goal : lerp(show, goal, k);
      open = kit.calm ? openGoal : open + clamp(openGoal - open, -dt * 1.5, dt * 0.9);
      if (mood === 4) goalC.setHSL((tm * 0.07) % 1, 0.85, 0.62);
      const moved = tint.distanceTo ? 0 : Math.abs(tint.r - goalC.r) + Math.abs(tint.g - goalC.g) + Math.abs(tint.b - goalC.b);
      tint.lerp(goalC, k);
      if (had !== show || (show && moved > 0.002)) light();
      aim.lerp(aimAt, 1 - Math.exp(-dt * 7));
      if (show > 0.01) {
        spot.target.position.copy(aim);
        pool.position.set(aim.x, 0.02, aim.z);
        pool.scale.set(1.15, 0.8, 1);
        beams.forEach((m, i) => {
          const from = [
              [-3.4, 5.2, 0.2],
              [3.4, 5.2, 0.2],
              [0, 5.8, 2.0],
            ][i],
            to = i === 2 ? aim : new THREE.Vector3(aim.x * 0.55 + (i ? 1.0 : -1.0) + (kit.calm ? 0 : Math.sin(tm * 0.5 + i * 2) * 0.5), 0, -0.9);
          m.visible = true;
          m.position.set(...from);
          const v = new THREE.Vector3(...from).sub(to),
            L = v.length();
          m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
          m.scale.set(0.85, L, 0.85);
        });
      } else
        beams.forEach((m) => {
          m.visible = false;
        });
      pool.visible = show > 0.01;
      crowd.forEach((c) => {
        c.hop = Math.max(0, c.hop - dt * 0.6);
        c.nod = Math.max(0, c.nod - dt * 0.8);
      });
    },
  };
}
