// The building box of creatures.js: eyes, mouths, ears, tails, manes, legs, horns, plates and wings as points of ONE skinned mesh.
// So an animal costs two draw calls (skin and soft shadow), whatever it wears, and a new ear is a new list of points: no new material, no new shader.
// Colour of a point: r g b a.  a = 1: the child's paint, multiplied by r g b.  a = .5: an own colour, matt.  a = 0: an own colour that shines (eyes, hooves, beaks).
import * as THREE from 'three';

const TAU = Math.PI * 2,
  PI = Math.PI,
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lerp = (a, b, t) => a + (b - a) * t,
  smooth = (t) => ((t = clamp(t)), t * t * (3 - 2 * t));

/** How many there are of each; 0 is always something, `none` has a number of its own where it makes sense. The order is saved: only ever add at the end. */
export const LOOKS = {
  eye: ['round', 'big', 'dots', 'sleepy', 'lashes', 'cat', 'star', 'heart'],
  mouth: ['smile', 'laugh', 'teeth', 'tongue', 'oh', 'cat', 'fangs'],
  ear: ['point', 'flop', 'long', 'round', 'big', 'small', 'tuft', 'none'],
  tail: ['cat', 'bushy', 'puff', 'curl', 'horse', 'spade', 'feather', 'none', 'dino'],
  coat: ['smooth', 'fur', 'scales', 'wool', 'feathers', 'glitter'],
  mark: ['none', 'spots', 'stripes', 'patches', 'socks', 'stars'],
  mane: ['none', 'horse', 'lion', 'spikes', 'plates', 'tuft', 'rainbow'],
};

const V = () => new THREE.Vector3(),
  a1 = V(),
  a2 = V(),
  a3 = V(),
  a4 = V(),
  a5 = V(),
  M1 = new THREE.Matrix4(),
  N1 = new THREE.Matrix3();

/** Points of one skin, collected part by part. */
export function makeBag() {
  const pos = [],
    nor = [],
    uv = [],
    col = [],
    si = [],
    sw = [],
    tri = [],
    dark = []; // triangles that cast no shadow and never get coarser: faces
  const bag = {
    pos,
    nor,
    uv,
    col,
    si,
    sw,
    tri,
    dark,
    get n() {
      return pos.length / 3;
    },
    /** One point; w: [[bone, weight], ...] with at most four. */
    put(x, y, z, a, b, c, u, v, q, w) {
      pos.push(x, y, z);
      nor.push(a, b, c);
      uv.push(u, v);
      col.push(q[0], q[1], q[2], q[3] ?? 1);
      let s = 0;
      for (let k = 0; k < 4; k++) s += w[k] ? w[k][1] : 0;
      for (let k = 0; k < 4; k++) {
        si.push(w[k] ? w[k][0] : 0);
        sw.push(w[k] ? w[k][1] / (s || 1) : 0);
      }
      return pos.length / 3 - 1;
    },
    /**
     * A soft tube along points [x, y, z, r]: legs, ears, tails, horns, leaves, paws. All of them are this one shape.
     * flat(t) -> how thick it is across `up`, 1 round; up: which way the flat side looks; n round, m along; col(t, a) and bone(t) and paint(p) as the names say.
     */
    tube(path, { n = 8, m = 8, flat = 1, up = [0, 0, 1], col: tone = () => [1, 1, 1, 1], bone, paint = () => [0.5, 0.5], round: ends = 1, bump = null } = {}) {
      const P = path.length - 1,
        at = (t, k) => {
          // a smooth line through the points
          const q = clamp(t) * P,
            i = Math.min(P - 1, q | 0),
            f = q - i,
            A = path[Math.max(0, i - 1)][k],
            B = path[i][k],
            C = path[i + 1][k],
            D = path[Math.min(P, i + 2)][k];
          if (k === 3) return lerp(B, C, f);
          return 0.5 * (2 * B + (C - A) * f + (2 * A - 5 * B + 4 * C - D) * f * f + (3 * B - A - 3 * C + D) * f * f * f);
        },
        first = pos.length / 3,
        U = a5.set(...up).normalize();
      let len = 0;
      for (let i = 0; i < P; i++) len += Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1], path[i + 1][2] - path[i][2]);
      const r0 = Math.min(0.45, (path[0][3] * ends) / (len || 1)),
        r1 = Math.min(0.45, (path[P][3] * ends) / (len || 1));
      for (let j = 0; j <= m; j++) {
        // rings lie closer where the ends are round
        const s = j / m,
          t = ends ? 0.5 - 0.5 * Math.cos(PI * s) * (1 - 0.35 * Math.sin(PI * s)) : s;
        let r = at(t, 3);
        if (ends) {
          if (t < r0) r *= Math.sqrt(Math.max(0.0004, 1 - (1 - t / r0) ** 2));
          if (t > 1 - r1) r *= Math.sqrt(Math.max(0.0004, 1 - (1 - (1 - t) / r1) ** 2));
        }
        const e = 0.02;
        a1.set(at(t + e, 0) - at(t - e, 0), at(t + e, 1) - at(t - e, 1), at(t + e, 2) - at(t - e, 2)).normalize();
        a2.crossVectors(U, a1);
        if (a2.lengthSq() < 1e-6) a2.set(a1.y, -a1.x, 0.001);
        a2.normalize(); // across
        a3.crossVectors(a1, a2).normalize(); // towards `up`
        const X = at(t, 0),
          Y = at(t, 1),
          Z = at(t, 2),
          f = typeof flat === 'function' ? flat(t) : flat,
          w = bone(t);
        for (let i = 0; i <= n; i++) {
          const a = (i / n) * TAU,
            c = Math.cos(a),
            s9 = Math.sin(a),
            k = bump ? bump(t, a) : 1,
            x = X + (a2.x * c + a3.x * s9 * f) * r * k,
            y = Y + (a2.y * c + a3.y * s9 * f) * r * k,
            z = Z + (a2.z * c + a3.z * s9 * f) * r * k,
            q = tone(t, a);
          const p = paint(x, y, z);
          bag.put(x, y, z, 0, 0, 0, p[0], p[1], q, w);
        }
      }
      const from = tri.length;
      for (let j = 0; j < m; j++)
        for (let i = 0; i < n; i++) {
          const p = first + j * (n + 1) + i,
            q = p + n + 1;
          tri.push(p, p + 1, q, p + 1, q + 1, q);
        }
      bag.even(first, from);
      // the seam and the two ends share one normal
      for (let j = 0; j <= m; j++) {
        const p = (first + j * (n + 1)) * 3,
          q = p + n * 3;
        const x = nor[p] + nor[q],
          y = nor[p + 1] + nor[q + 1],
          z = nor[p + 2] + nor[q + 2],
          l = Math.hypot(x, y, z) || 1;
        nor[p] = nor[q] = x / l;
        nor[p + 1] = nor[q + 1] = y / l;
        nor[p + 2] = nor[q + 2] = z / l;
      }
      return bag;
    },
    /** Normals of the points since `first` out of the triangles since `from`. */
    even(first, from) {
      for (let k = from; k < tri.length; k += 3) {
        const [a, b, c] = [tri[k] * 3, tri[k + 1] * 3, tri[k + 2] * 3];
        const x1 = pos[b] - pos[a],
          y1 = pos[b + 1] - pos[a + 1],
          z1 = pos[b + 2] - pos[a + 2],
          x2 = pos[c] - pos[a],
          y2 = pos[c + 1] - pos[a + 1],
          z2 = pos[c + 2] - pos[a + 2],
          x = y1 * z2 - z1 * y2,
          y = z1 * x2 - x1 * z2,
          z = x1 * y2 - y1 * x2;
        for (const q of [a, b, c]) {
          nor[q] += x;
          nor[q + 1] += y;
          nor[q + 2] += z;
        }
      }
      for (let q = first * 3; q < nor.length; q += 3) {
        const l = Math.hypot(nor[q], nor[q + 1], nor[q + 2]) || 1;
        nor[q] /= l;
        nor[q + 1] /= l;
        nor[q + 2] /= l;
      }
    },
    /** A ready geometry with colours, put in place by a matrix and carried by one bone. */
    add(g, matrix, bone, alpha = 0, spot = [0.5, 0.5], tint = null) {
      const o = pos.length / 3,
        A = g.attributes,
        w = [[bone, 1]],
        from = tri.length;
      N1.getNormalMatrix(matrix);
      const turned = matrix.determinant() < 0;
      for (let i = 0; i < A.position.count; i++) {
        a1.fromBufferAttribute(A.position, i).applyMatrix4(matrix);
        a2.fromBufferAttribute(A.normal, i).applyMatrix3(N1).normalize();
        const c = tint ? [tint[0] * A.color.getX(i), tint[1] * A.color.getY(i), tint[2] * A.color.getZ(i), alpha] : [A.color.getX(i), A.color.getY(i), A.color.getZ(i), alpha];
        bag.put(a1.x, a1.y, a1.z, a2.x, a2.y, a2.z, spot[0], spot[1], c, w);
      }
      const I = g.index.array;
      for (let i = 0; i < I.length; i += 3) turned ? tri.push(o + I[i], o + I[i + 2], o + I[i + 1]) : tri.push(o + I[i], o + I[i + 1], o + I[i + 2]);
      dark.push([from, tri.length]);
      return bag;
    },
    /** Lists as buffers; what was already there (`base`) is put in front. */
    geometry(base = null, into = null) {
      const g = into || new THREE.BufferGeometry(),
        nb = base ? base.pos.length / 3 : 0,
        join = (T, k) => {
          const a = new T((base ? base[k].length : 0) + bag[k].length);
          if (base) a.set(base[k]);
          a.set(bag[k], base ? base[k].length : 0);
          return a;
        };
      g.setAttribute('position', new THREE.BufferAttribute(join(Float32Array, 'pos'), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(join(Float32Array, 'nor'), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(join(Float32Array, 'uv'), 2));
      g.setAttribute('color', new THREE.BufferAttribute(join(Float32Array, 'col'), 4));
      g.setAttribute('skinIndex', new THREE.BufferAttribute(join(Uint16Array, 'si'), 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(join(Float32Array, 'sw'), 4));
      const t0 = base ? base.tri : [],
        c0 = (base && base.coarse) || t0,
        face = [],
        rest = [];
      let k = 0;
      for (const [a, b] of [...dark, [tri.length, tri.length]]) {
        for (; k < a; k++) rest.push(tri[k] + nb);
        for (; k < b; k++) face.push(tri[k] + nb);
      }
      // one index, two ranges: everything (skin, parts, face), and what casts the shadow (coarse skin, parts). Nothing is uploaded to change between them.
      const full = t0.length + rest.length + face.length,
        all = new (nb + bag.n > 65535 ? Uint32Array : Uint16Array)(full + c0.length + rest.length);
      all.set(face, 0);
      all.set(rest, face.length);
      all.set(t0, face.length + rest.length);
      all.set(rest, full);
      all.set(c0, full + rest.length);
      g.setIndex(new THREE.BufferAttribute(all, 1));
      g.userData.range = { full: [0, full], shadow: [full, c0.length + rest.length] };
      g.setDrawRange(0, full);
      return g;
    },
  };
  return bag;
}

// ===================================================================== eyes
function painted(pos, col, tri) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(tri);
  g.computeVertexNormals();
  return g;
}
const IRIS = {
  round: { ring: [0.66, 0.84, 0.93], c: [0.33, 0.15, 0.045] },
  big: { ring: [0.72, 0.98, 1.06], c: [0.05, 0.3, 0.62], spark: 1.25 },
  dots: { ring: [1.3, 1.34, 1.36], c: [0.02, 0.012, 0.02] },
  sleepy: { ring: [0.6, 0.8, 0.9], c: [0.2, 0.32, 0.1], lid: 0.42 },
  lashes: { ring: [0.62, 0.86, 0.95], c: [0.24, 0.1, 0.42], lash: 1 },
  cat: { ring: [0.72, 1.12, 1.2], c: [0.42, 0.62, 0.06], slit: 0.3 },
  star: { ring: [0.62, 1.02, 1.1], c: [0.1, 0.36, 0.7], sign: 'star' },
  heart: { ring: [0.62, 1.02, 1.1], c: [0.62, 0.08, 0.28], sign: 'heart' },
};
function ball(name) {
  // rings at the borders of the colours keep them crisp; front is +z
  const D = IRIS[name] || IRIS.round,
    pos = [],
    col = [],
    tri = [],
    n = 22,
    P = [0.012, 0.009, 0.02],
    I0 = D.c.map((v) => v * 0.28),
    W = [0.98, 0.97, 0.95],
    E = [0.2, 0.14, 0.16],
    [p, i1, i2] = D.ring,
    core = D.sign ? D.c : P;
  const ring = (t, c, slit) => {
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU,
        s = Math.sin(t);
      let x = Math.cos(a) * s,
        y = Math.sin(a) * s;
      if (slit) x *= slit;
      pos.push(x, y, slit ? Math.sqrt(Math.max(0, 1 - x * x - y * y)) : Math.cos(t));
      col.push(...c);
    }
    return pos.length / 3 - n - 1;
  };
  let a;
  [
    [0, core],
    [p * 0.6, core, D.slit],
    [p, core, D.slit],
    [p, D.slit ? D.c : I0, D.slit],
    [i1, D.c],
    [i2, I0],
    [i2, W],
    [Math.max(1.2, i2 + 0.02), W],
    [1.4, D.ring[0] > 1.2 ? P : W],
    [1.42, E],
    [1.72, E],
  ].forEach(([t, c, s], i) => {
    const b = ring(t, c, s);
    if (i) for (let k = 0; k < n; k++) tri.push(a + k, b + k, b + k + 1, a + k, b + k + 1, a + k + 1);
    a = b;
  });
  const flat = (list, k, z0) => {
    const o = pos.length / 3;
    const on = (x, y) => Math.sqrt(Math.max(0, 1 - x * x - y * y)) * z0;
    const [mx, my] = list.reduce((s, q) => [s[0] + q[0] / list.length, s[1] + q[1] / list.length], [0, 0]);
    pos.push(mx, my, on(mx, my) + 0.01);
    col.push(...k);
    // rings, so that it lies on the round ball and does not sink into it
    const L9 = list.length;
    for (const f of [0.35, 0.7, 1])
      for (const [x, y] of list) {
        const X = lerp(mx, x, f),
          Y = lerp(my, y, f);
        pos.push(X, Y, on(X, Y) + 0.01);
        col.push(...k);
      }
    for (let i = 0; i < L9; i++) {
      const j = (i + 1) % L9;
      tri.push(o, o + 1 + i, o + 1 + j);
      for (const r of [0, L9]) tri.push(o + 1 + r + i, o + 1 + r + L9 + i, o + 1 + r + L9 + j, o + 1 + r + i, o + 1 + r + L9 + j, o + 1 + r + j);
    }
  };
  if (D.sign === 'star')
    flat(
      Array.from({ length: 10 }, (_, i) => {
        const t = PI / 2 + (i * PI) / 5,
          r = i % 2 ? 0.26 : 0.6;
        return [Math.cos(t) * r, Math.sin(t) * r];
      }),
      [1, 0.86, 0.2],
      1.02,
    );
  else if (D.sign === 'heart')
    flat(
      Array.from({ length: 22 }, (_, i) => {
        const t = (i / 22) * TAU;
        return [-0.036 * 16 * Math.sin(t) ** 3, 0.036 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) + 0.05];
      }),
      [1, 0.36, 0.5],
      1.02,
    );
  const k = D.spark || 1;
  for (const [x, y, s] of [
    [-0.27, 0.36, 0.2 * k],
    [0.26, -0.2, 0.085 * k * k],
  ])
    flat(
      Array.from({ length: 12 }, (_, i) => [x + Math.cos((i / 12) * TAU) * s, y + Math.sin((i / 12) * TAU) * s]),
      [1, 1, 1],
      1.03,
    );
  return painted(pos, col, tri);
}
function lid(name) {
  // half a shell over the eye with a dark lash along its front edge
  const D = IRIS[name] || IRIS.round,
    pos = [],
    col = [],
    tri = [],
    n = 18,
    m = 5,
    R = 1.09;
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const t = ((j / m) * PI) / 2,
        a = (i / n) * TAU;
      pos.push(Math.sin(t) * Math.cos(a) * R, Math.cos(t) * R, Math.sin(t) * Math.sin(a) * R);
      col.push(1, 1, 1);
    }
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const p = j * (n + 1) + i,
        q = p + n + 1;
      tri.push(p, p + 1, q, p + 1, q + 1, q);
    }
  const o = pos.length / 3,
    L = [0.035, 0.02, 0.03];
  for (let i = 0; i <= 16; i++)
    for (let k = 0; k < 5; k++) {
      const a = PI * (i / 16),
        b = (k / 5) * TAU,
        w = (D.lash ? 0.12 : 0.085) * Math.sin(PI * (0.12 + (0.76 * i) / 16)),
        r = R + Math.cos(b) * w;
      pos.push(Math.cos(a) * r, Math.sin(b) * w, Math.sin(a) * r);
      col.push(...L);
    }
  for (let i = 0; i < 16; i++)
    for (let k = 0; k < 5; k++) {
      const p = o + i * 5 + k,
        q = o + i * 5 + ((k + 1) % 5);
      tri.push(p, p + 5, q, q, p + 5, q + 5);
    }
  if (D.lash)
    for (const a of [0.42, 0.8, 1.2, PI - 1.2, PI - 0.8, PI - 0.42]) {
      // long lashes that curl up
      const c = pos.length / 3,
        x = Math.cos(a),
        z = Math.sin(a),
        w = 0.1;
      pos.push((x - z * w) * R, 0, (z + x * w) * R, (x + z * w) * R, 0, (z - x * w) * R, x * 1.55, 0.42, z * 1.42, x * R, 0.16, z * R);
      for (let i = 0; i < 4; i++) col.push(...L);
      tri.push(c, c + 1, c + 2, c + 1, c, c + 2, c, c + 3, c + 2, c + 3, c + 1, c + 2);
    }
  return painted(pos, col, tri);
}

// ===================================================================== mouths: closed and open; half width 1
const INK = [0.045, 0.02, 0.035],
  WHITE = [1, 0.98, 0.94],
  RED = [0.86, 0.2, 0.24];
function cord(line, w, c = INK, pos = [], col = [], tri = []) {
  const n = line.length - 1,
    o = pos.length / 3;
  line.forEach(([x, y], i) => {
    const p = line[Math.max(0, i - 1)],
      q = line[Math.min(n, i + 1)],
      a = Math.atan2(q[1] - p[1], q[0] - p[0]),
      t = (i / n) * 2 - 1,
      r = w * Math.sqrt(Math.max(0.02, 1 - (Math.abs(t) * 0.98) ** 6));
    for (let k = 0; k < 6; k++) {
      const b = (k / 6) * TAU,
        u = Math.cos(b) * r;
      pos.push(x - Math.sin(a) * u, y + Math.cos(a) * u, Math.sin(b) * r);
      col.push(...c);
    }
  });
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 6; k++) {
      const p = o + i * 6 + k,
        q = o + i * 6 + ((k + 1) % 6);
      tri.push(p, p + 6, q, q, p + 6, q + 6);
    }
  return [pos, col, tri];
}
const curve = (n, f) => Array.from({ length: n + 1 }, (_, i) => f((i / n) * 2 - 1)),
  SMILE = curve(14, (t) => [Math.sin(t * 1.25) / Math.sin(1.25), (1 - Math.cos(t * 1.25)) * 0.95 - 0.3]);
function fan(list, z, c, pos, col, tri) {
  const o = pos.length / 3,
    mx = list.reduce((s, q) => s + q[0], 0) / list.length,
    my = list.reduce((s, q) => s + q[1], 0) / list.length;
  let A = 0;
  list.forEach((p, i) => {
    const q = list[(i + 1) % list.length];
    A += p[0] * q[1] - q[0] * p[1];
  });
  pos.push(mx, my, z + 0.05);
  col.push(...c);
  for (const [x, y] of list) {
    pos.push(x, y, z);
    col.push(...c);
  }
  for (let i = 1; i <= list.length; i++) A > 0 ? tri.push(o, o + i, o + (i % list.length) + 1) : tri.push(o, o + (i % list.length) + 1, o + i);
}
const lip = (s, d) =>
  Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * TAU;
    return [Math.cos(a) * s, (Math.sin(a) > 0 ? Math.sin(a) * 0.18 : Math.sin(a) * 1.15) * s - d];
  });
const tooth = (x, w, h, y = -0.05) => [
  [x - w, y],
  [x - w * 0.92, y - h],
  [x + w * 0.92, y - h],
  [x + w, y],
];
const fang = (x, w, h, y = -0.02) => [
  [x - w, y],
  [x, y - h],
  [x + w, y],
];
function hole(P, extra) {
  fan(lip(1, 0.1), 0, [0.13, 0.012, 0.03], ...P);
  fan(
    lip(0.62, 0.1).map(([x, y]) => [x, y * 0.62 - 0.52]),
    0.03,
    RED,
    ...P,
  );
  if (extra === 'teeth') for (const s of [-1, 1]) fan(tooth(s * 0.23, 0.22, 0.42, -0.02), 0.05, WHITE, ...P);
  if (extra === 'fangs') for (const s of [-1, 1]) fan(fang(s * 0.6, 0.16, 0.4, -0.03), 0.05, WHITE, ...P);
}
function mouth(name) {
  const shut = [[], [], []],
    open = [[], [], []];
  hole(open, name);
  if (name === 'laugh') {
    hole(shut);
    for (let i = 1; i < shut[0].length; i += 3) shut[0][i] = shut[0][i] * 0.8 + 0.12;
  } else if (name === 'teeth') {
    cord(SMILE, 0.14, INK, ...shut);
    for (const s of [-1, 1]) fan(tooth(s * 0.24, 0.22, 0.5, -0.26), 0.06, WHITE, ...shut);
  } else if (name === 'tongue') {
    cord(SMILE, 0.14, INK, ...shut);
    fan(
      Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * TAU;
        return [0.3 + Math.cos(a) * 0.32, -0.52 + Math.sin(a) * 0.42];
      }),
      0.07,
      RED,
      ...shut,
    );
  } else if (name === 'oh') {
    cord(
      curve(16, (t) => [Math.sin(t * PI) * 0.42, -Math.cos(t * PI) * 0.46 - 0.1]),
      0.13,
      INK,
      ...shut,
    );
    fan(
      Array.from({ length: 16 }, (_, i) => [Math.cos((i / 16) * TAU) * 0.38, Math.sin((i / 16) * TAU) * 0.42 - 0.1]),
      0.02,
      [0.3, 0.02, 0.06],
      ...shut,
    );
  } else if (name === 'cat') {
    cord(
      curve(20, (t) => [t, -Math.abs(Math.sin(t * PI)) * 0.42]),
      0.13,
      INK,
      ...shut,
    );
    fan(
      [
        [-0.3, 0.42],
        [0, 0.08],
        [0.3, 0.42],
      ],
      0.1,
      [0.86, 0.36, 0.42],
      ...shut,
    );
  } else {
    cord(SMILE, 0.15, INK, ...shut);
    if (name === 'fangs') for (const s of [-1, 1]) fan(fang(s * 0.52, 0.15, 0.42, -0.12), 0.06, WHITE, ...shut);
  }
  return { shut: painted(...shut), open: painted(...open) };
}
const made = new Map();
const once = (key, f) => {
  if (!made.has(key)) made.set(key, f());
  return made.get(key);
};
export const ballOf = (i) => once('ball' + i, () => ball(LOOKS.eye[i])),
  lidOf = (i) => once('lid' + i, () => lid(LOOKS.eye[i])),
  mouthOf = (i) => once('mouth' + i, () => mouth(LOOKS.mouth[i])),
  /** How far the lid hangs down when the eye is open: sleepy ones half. */
  droop = (i) => (IRIS[LOOKS.eye[i]] || {}).lid || 0;

// ===================================================================== colours of the parts: linear r g b
export const TONES = {
  pink: [0.86, 0.36, 0.38, 0.5],
  cream: [0.93, 0.82, 0.62, 0.5],
  horn: [0.93, 0.85, 0.66, 0],
  gold: [1, 0.66, 0.16, 0],
  hoof: [0.1, 0.065, 0.05, 0],
  bill: [1, 0.42, 0.03, 0],
  nose: [0.05, 0.03, 0.04, 0],
  white: [0.95, 0.93, 0.9, 0.5],
  ink: [0.05, 0.03, 0.04, 0.5],
};
const PAINT = [1, 1, 1, 1],
  RAINBOW = [
    [0.95, 0.16, 0.3],
    [1, 0.45, 0.06],
    [1, 0.78, 0.1],
    [0.2, 0.68, 0.24],
    [0.12, 0.48, 0.95],
    [0.48, 0.22, 0.88],
  ],
  PASTEL = [
    [1, 0.42, 0.66],
    [0.74, 0.42, 0.98],
    [0.36, 0.62, 1],
    [0.36, 0.86, 0.8],
    [1, 0.78, 0.36],
  ];

// ===================================================================== ears, tails, manes
/**
 * One ear. at: [x, y, z] where it grows, out: [x, y, z] direction it stands in, look: [x, y, z] where its hollow looks; s: size; paint(x, y) -> uv; bone(t).
 */
export function ear(bag, name, { at, out, look, s, paint, bone }) {
  if (name === 'none') return;
  const o = a4.set(...out).normalize().clone(),
    q = (k, w = 0, d = 0) => [at[0] + o.x * s * k + look[0] * d * s, at[1] + o.y * s * k - w * s + look[1] * d * s, at[2] + o.z * s * k + look[2] * d * s],
    R = (l) => l.map(([k, r, w, d]) => [...q(k, w || 0, d || 0), r * s]);
  const hollow = (t, a) => (Math.sin(a) > 0.45 && t > 0.14 && t < 0.86 ? TONES.pink : PAINT),
    P = { up: look, paint, bone, n: 12, m: 10, col: hollow, flat: 0.34, round: 0.4 };
  if (name === 'point') bag.tube(R([[-0.25, 0.42], [0.2, 0.44], [0.62, 0.27], [1.05, 0.03]]), P);
  else if (name === 'long') bag.tube(R([[-0.25, 0.2], [0.3, 0.27], [1.1, 0.34, 0, -0.05], [1.75, 0.24, 0, -0.12], [2.15, 0.09, 0, -0.16]]), { ...P, m: 12 });
  else if (name === 'round') bag.tube(R([[-0.3, 0.4], [0.15, 0.48], [0.5, 0.46], [0.82, 0.3]]), { ...P, flat: 0.4, round: 1 });
  else if (name === 'big') bag.tube(R([[-0.3, 0.34], [0.2, 0.72], [0.75, 0.86], [1.25, 0.62], [1.5, 0.3]]), { ...P, flat: 0.17, round: 1, n: 14 });
  else if (name === 'small') bag.tube(R([[-0.3, 0.24], [0.2, 0.27], [0.6, 0.19], [0.95, 0.03]]), { ...P, flat: 0.5 });
  else if (name === 'tuft') {
    bag.tube(R([[-0.25, 0.4], [0.2, 0.42], [0.62, 0.26], [1.05, 0.05]]), P);
    for (const w of [-0.16, 0, 0.16])
      bag.tube(R([[0.86, 0.08], [1.2, 0.07, w * 0.6], [1.6, 0.01, w * 1.8]]), { paint, bone: () => bone(1), n: 5, m: 4, col: () => TONES.ink, flat: 0.7, up: look });
  } else if (name === 'flop') {
    // up a little, then it hangs down at the side
    const side = [o.x * 0.5 + look[0] * 0.1, 0, o.z || look[2] * 0.4],
      l = Math.hypot(side[0], side[2]) || 1,
      d = [side[0] / l, side[2] / l],
      p = (u, y, r) => [at[0] + d[0] * u * s, at[1] + y * s, at[2] + d[1] * u * s, r * s];
    bag.tube([p(-0.3, 0.02, 0.2), p(0.12, 0.12, 0.28), p(0.42, -0.2, 0.34), p(0.5, -0.66, 0.36), p(0.44, -1.0, 0.22)], {
      ...P,
      up: [d[0], 0.25, d[1]],
      flat: 0.3,
      round: 0.8,
      col: () => [0.74, 0.7, 0.72, 1],
    });
  }
}
/**
 * One tail. at: [x, y, z], back: direction in the floor plane it leaves the body in [x, z], s: size, bone(t), paint. Returns the tip, for the bones.
 */
export function tail(bag, name, { at, back, s, paint, bone, hair, tip = null }) {
  const p = (u, y, r, w = 0) => [at[0] + back[0] * u * s - back[1] * w * s, at[1] + y * s, at[2] + back[1] * u * s + back[0] * w * s, r * s],
    flat = [back[1] ? 1 : 0, 0, back[1] ? 0 : 1],
    P = { up: flat, paint, bone, n: 9, m: 12 },
    end = (t) => (t > 0.76 && tip ? tip : PAINT);
  if (name === 'none') return;
  if (name === 'cat') bag.tube([p(-0.2, -0.05, 0.12), p(0.3, 0.05, 0.12), p(0.72, 0.4, 0.11), p(0.86, 0.95, 0.105), p(1.12, 1.4, 0.09)], { ...P, m: 16, round: 1, col: end });
  else if (name === 'bushy')
    bag.tube([p(-0.15, -0.05, 0.11), p(0.3, 0.04, 0.2), p(0.78, 0.3, 0.36), p(1.12, 0.78, 0.36), p(1.22, 1.3, 0.05)], {
      ...P,
      n: 12,
      m: 16,
      col: (t) => (t > 0.72 ? TONES.white : PAINT),
      bump: (t, a) => 1 + 0.07 * Math.sin(a * 6 + t * 14),
    });
  else if (name === 'puff') bag.tube([p(-0.1, 0, 0.3), p(0.18, 0.05, 0.38), p(0.42, 0.1, 0.3)], { ...P, n: 12, col: () => TONES.white, bump: (t, a) => 1 + 0.08 * Math.sin(a * 5 + t * 19) });
  else if (name === 'curl') {
    const l = [p(-0.15, 0, 0.1)];
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * TAU * 1.35;
      l.push(p(0.14 + (i / 14) * 0.5, 0.02 + Math.sin(a) * 0.24, 0.085 - i * 0.003, (1 - Math.cos(a)) * 0.2));
    }
    bag.tube(l, { ...P, n: 7, m: 26 });
  } else if (name === 'horse')
    for (const [w, y, k] of [
      [0, 0, 1],
      [0.09, -0.03, 0.9],
      [-0.09, -0.03, 0.94],
      [0.04, 0.06, 0.8],
    ])
      bag.tube([p(-0.12, 0.02 + y, 0.09, w), p(0.24, 0.14 + y, 0.13, w), p(0.56, -0.2 + y, 0.16, w * 1.3), p(0.64, -0.8 * k, 0.15, w * 1.5), p(0.5 + w, -1.35 * k, 0.02, w)], {
        ...P,
        n: 7,
        m: 11,
        col: () => hair(w * 3 + 0.3),
        round: 0.5,
      });
  else if (name === 'spade') {
    bag.tube([p(-0.25, -0.04, 0.24), p(0.35, -0.1, 0.17), p(0.9, -0.05, 0.11), p(1.35, 0.25, 0.075), p(1.6, 0.6, 0.05)], { ...P, m: 14, round: 0.5 });
    bag.tube([p(1.5, 0.48, 0.03), p(1.62, 0.66, 0.24), p(1.74, 0.86, 0.17), p(1.88, 1.1, 0.005)], { paint, bone: () => bone(1), up: flat, flat: 0.3, n: 9, m: 7, round: 0, col: () => hair(0.2) });
  } else if (name === 'feather')
    for (let i = 0; i < 5; i++) {
      const a = lerp(-0.12, 1.05, i / 4),
        w = ((i % 2) - 0.5) * 0.12;
      bag.tube([p(-0.15, 0, 0.1, w), p(Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0.16, w), p(Math.cos(a) * 0.75, Math.sin(a) * 0.75, 0.19, w * 1.5), p(Math.cos(a) * 1.05, Math.sin(a) * 1.05 + 0.05, 0.03, w)], {
        ...P,
        flat: 0.35,
        n: 8,
        m: 8,
        col: () => (i % 2 ? [0.8, 0.8, 0.82, 1] : PAINT),
      });
    }
  else if (name === 'dino') bag.tube([p(-0.45, 0.02, 0.4), p(0.2, -0.02, 0.3), p(0.85, -0.16, 0.17), p(1.45, -0.18, 0.08), p(1.95, 0.02, 0.03)], { ...P, n: 12, m: 16, round: 0.5 });
}
/**
 * A mane. line: [[x, y, r], ...] from the brow over the neck to the back, r = half the thickness of the body there; ox: outward direction [x, y] at each point;
 * side view: tufts fall to both sides. hair(k) -> colour; bone(i, tip).
 */
export function mane(bag, name, { line, s, hair, paint, bone, head, front, swap = false }) {
  if (name === 'none') return;
  const n = line.length,
    far = [0];
  for (let i = 1; i < n; i++) far.push(far[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const at = (t) => {
      // t: how far along the line, measured on it
      const q = clamp(t) * far[n - 1];
      let i = 0;
      while (i < n - 2 && far[i + 1] < q) i++;
      const f = clamp((q - far[i]) / (far[i + 1] - far[i] || 1)),
        A = line[i],
        B = line[i + 1];
      return [lerp(A[0], B[0], f), lerp(A[1], B[1], f), lerp(A[2], B[2], f), lerp(A[3], B[3], f), lerp(A[4], B[4], f)];
    };
  const len = far[n - 1];
  const count = (gap, most) => clamp(Math.round(len / gap), 3, most);
  if (name === 'horse' || name === 'rainbow') {
    const N = count(0.1 * s ** 0.5, 9);
    for (let i = 0; i < N; i++)
      for (const z of [1, -1]) {
        const t = ((i + (z > 0 ? 0 : 0.5)) / N) * 0.86,
          [x, y, r, nx, ny] = at(t),
          k = s * (0.85 + 0.25 * Math.sin(i * 2.4 + z)),
          c = name === 'rainbow' ? [...RAINBOW[i % 6], 0.5] : hair(i / N + (z > 0 ? 0 : 0.12));
        const fx = front * 0.05 * k;
        bag.tube(
          [
            [x - nx * 0.03, y - ny * 0.03, z * 0.01, 0.045 * k],
            [x + nx * 0.075 * k, y + ny * 0.075 * k, z * r * 0.55, 0.075 * k],
            [x + nx * 0.02 * k - fx, y + ny * 0.02 * k - 0.12 * k, z * (r * 1.08 + 0.015), 0.07 * k],
            [x - fx * 1.6, y - 0.36 * k, z * (r * 1.1 + 0.03), 0.012 * k],
          ],
          { n: 6, m: 7, flat: 0.6, up: [0, 0, 1], round: 0.6, col: () => c, bone: (q) => bone(t, q), paint },
        );
      }
    // the forelock between the ears
    const [x, y] = at(0),
      c = name === 'rainbow' ? [...RAINBOW[5], 0.5] : hair(0.5);
    for (const z of [-0.4, 0.4])
      bag.tube(
        [
          [x - front * 0.02, y, z * 0.03, 0.05 * s],
          [x + front * 0.09 * s, y + 0.05 * s, z * 0.06, 0.06 * s],
          [x + front * 0.2 * s, y - 0.1 * s, z * 0.12, 0.012 * s],
        ],
        { n: 6, m: 6, round: 0.6, col: () => c, bone: (q) => bone(0, q), paint },
      );
  } else if (name === 'lion') {
    // a wreath round the head, lying back; swap: the face looks to the viewer
    const [hx, hy, hr] = head,
      f = swap ? 1 : front,
      P = (u, y, z, r) => (swap ? [hx + z, y, u, r] : [hx + u, y, z, r]);
    for (let ring = 0; ring < 2; ring++)
      for (let i = 0; i < 13; i++) {
        const a = ((i + ring * 0.5) / 13) * TAU,
          R = hr * (1.02 + ring * 0.05),
          u = -f * hr * (0.28 + ring * 0.3),
          dz = Math.cos(a),
          dy = Math.sin(a),
          l = hr * (0.55 + 0.1 * Math.sin(i * 2.6));
        bag.tube(
          [
            P(u, hy + dy * R * 0.62, dz * R * 0.62, hr * 0.17),
            P(u - f * hr * 0.05, hy + dy * (R + l * 0.25), dz * (R + l * 0.25), hr * 0.25),
            P(u - f * hr * 0.32, hy + dy * (R + l * 0.8), dz * (R + l * 0.8), hr * 0.02),
          ],
          { n: 6, m: 5, round: 0.7, flat: 0.7, up: swap ? [0, 0, 1] : [front, 0, 0], col: () => hair(ring * 0.5 + (i % 2) * 0.25), bone: () => bone(0, 0), paint },
        );
      }
  } else if (name === 'spikes' || name === 'plates') {
    const wide = name === 'plates',
      N = wide ? count(0.12 * s, 11) : count(0.13 * s, 9);
    for (let i = 0; i < N; i++) {
      const t = (i + 0.4) / N,
        [x, y, , nx, ny] = at(t),
        k = s * (0.45 + 0.75 * Math.sin(PI * clamp(0.12 + 0.8 * t))),
        z = wide ? (i % 2 ? 0.045 : -0.045) * s : 0,
        h = (wide ? 0.34 : 0.24) * k,
        w = (wide ? 0.135 : 0.055) * k,
        lean = wide ? 0 : -front * 0.35 * h;
      bag.tube(
        [
          [x - nx * 0.05, y - ny * 0.05, z * 0.6, w * 0.8],
          [x + nx * h * 0.4, y + ny * h * 0.4, z * 1.2, w * 1.05],
          [x + nx * h * 0.72 + lean * 0.5, y + ny * h * 0.72, z * 1.5, w * 0.62],
          [x + nx * h + lean, y + ny * h, z * 1.7, w * 0.05],
        ],
        { n: 8, m: 6, flat: wide ? 0.28 : 0.9, round: 0.2, up: [0, 0, 1], col: (q) => hair(q * 0.6 + (i % 2) * 0.25), bone: () => bone(t, 0), paint },
      );
    }
  } else if (name === 'tuft') {
    const [x, y] = at(0.04);
    for (let i = 0; i < 6; i++) {
      const a = (i / 5 - 0.5) * 1.9,
        z = ((i % 2) - 0.5) * 0.1 * s;
      bag.tube(
        [
          [x, y - 0.03, z * 0.4, 0.05 * s],
          [x + Math.sin(a) * 0.12 * s, y + (0.13 + 0.05 * Math.cos(a)) * s, z, 0.05 * s],
          [x + Math.sin(a) * 0.3 * s, y + (0.2 + 0.12 * Math.cos(a)) * s, z * 1.4, 0.008 * s],
        ],
        { n: 6, m: 6, round: 0.6, col: () => hair(i / 5), bone: (q) => bone(0, q), paint },
      );
    }
  }
}
/** One colour in a few soft shades, for a mane or a wing whose colour is already known. */
export function shadesOf(css) {
  const c = new THREE.Color(css),
    out = [0.88, 1, 0.94, 0.82, 0.97].map((k) => [c.r * k, c.g * k, c.b * k, 0.5]);
  return (k) => out[Math.floor((((k % 1) + 1) % 1) * 5)];
}
/** Colours for hair, plates and spikes that go with the child's paint: darker and a little turned, or its own bright family when the paint is dark or grey. */
export function hairOf(paint, own = null) {
  if (own === 'pastel') return (k) => [...PASTEL[Math.floor((((k % 1) + 1) % 1) * PASTEL.length)], 0.5];
  const c = new THREE.Color(...paint),
    h = c.getHSL({}, THREE.SRGBColorSpace),
    out = [];
  for (let i = 0; i < 5; i++) {
    const q = new THREE.Color(),
      grey = h.s < 0.14;
    q.setHSL((grey ? 0.07 : h.h + 0.972 + i * 0.008) % 1, grey ? 0.42 : clamp(h.s * 1.05, 0.35, 0.9), h.l > 0.34 ? clamp(h.l * 0.6, 0.26, 0.5) + i * 0.022 : clamp(h.l + 0.34 + i * 0.03, 0.5, 0.78), THREE.SRGBColorSpace);
    out.push([q.r, q.g, q.b, 0.5]);
  }
  return (k) => out[Math.floor((((k % 1) + 1) % 1) * 5)];
}

// ===================================================================== feet and legs
/** Foot of a leg that stands at [x, 0, z] and looks to dir (side view) or to the viewer. h: height of the ankle. */
export function foot(bag, name, { x, z, r, h, dir, front = false, paint, bone, tone = 0.9 }) {
  const f = (u, y, w, q) => (front ? [x + w, y, z + u, q] : [x + dir * u, y, z + w * dir, q]),
    c = [tone, tone, tone, 1],
    B = { paint, bone, up: [0, 1, 0] };
  if (name === 'hoof') {
    bag.tube([f(0.004, 0.005, 0, r * 1.32), f(0, h * 0.5, 0, r * 1.18), f(-0.004, h, 0, r * 0.98)], { ...B, up: front ? [1, 0, 0] : [0, 0, 1], n: 10, m: 4, round: 0.12, col: () => TONES.hoof });
    return;
  }
  if (name === 'web') {
    // from the ankle down to the web, on the bone of the foot: else the foot floats below the leg
    bag.tube([f(0, h * 1.05, 0, r * 0.98), f(0, h * 0.5, 0, r * 0.95), f(r * 0.35, 0.02, 0, r * 1.1)], { ...B, up: front ? [1, 0, 0] : [0, 0, 1], n: 8, m: 5, col: () => TONES.bill });
    for (const [w, l] of [
      [-0.62, 0.92],
      [0, 1.1],
      [0.62, 0.92],
    ])
      bag.tube([f(-0.04, 0.02, 0, r * 0.9), f(r * 1.9 * l, 0.018, w * r * 1.2, r * 1.05), f(r * 3.7 * l, 0.014, w * r * 2.4, r * 0.7)], { ...B, n: 7, m: 6, flat: 0.32, col: () => TONES.bill });
    return;
  }
  if (name === 'stump') {
    bag.tube([f(0.008, 0.012, 0, r * 1.18), f(0.008, h * 0.55, 0, r * 1.2), f(0, h * 1.25, 0, r * 0.95)], { ...B, up: front ? [1, 0, 0] : [0, 0, 1], n: 12, m: 5, round: 0.35, col: () => c });
    for (const w of [-0.62, 0, 0.62])
      bag.tube([f(r * (1.0 - Math.abs(w) * 0.32), h * 0.12, w * r, r * 0.2), f(r * (1.27 - Math.abs(w) * 0.36), h * 0.2, w * r, r * 0.27), f(r * (1.2 - Math.abs(w) * 0.34), h * 0.5, w * r, r * 0.12)], {
        ...B,
        n: 6,
        m: 4,
        flat: 0.8,
        col: () => TONES.horn,
      });
    return;
  }
  if (name === 'claw') {
    bag.tube([f(-r * 0.7, r * 0.6, 0, r * 0.75), f(r * 0.6, r * 0.7, 0, r * 0.95), f(r * 1.4, r * 0.5, 0, r * 0.6)], { ...B, n: 9, m: 6, flat: 0.72, col: () => c });
    for (const w of [-0.8, 0, 0.8]) {
      bag.tube([f(r * 0.6, r * 0.45, w * r * 0.6, r * 0.42), f(r * 1.7, r * 0.42, w * r * 1.05, r * 0.42), f(r * 2.35, r * 0.34, w * r * 1.3, r * 0.3)], { ...B, n: 7, m: 6, col: () => c });
      bag.tube([f(r * 2.3, r * 0.36, w * r * 1.28, r * 0.2), f(r * 2.75, r * 0.3, w * r * 1.42, r * 0.15), f(r * 3.1, r * 0.08, w * r * 1.5, r * 0.02)], { ...B, n: 5, m: 4, col: () => TONES.horn });
    }
    return;
  }
  // a paw with toes
  bag.tube([f(-r * 0.75, r * 0.62, 0, r * 0.8), f(r * 0.2, r * 0.74, 0, r * 1.12), f(r * 1.25, r * 0.55, 0, r * 0.8)], {
    ...B,
    n: 12,
    m: 9,
    flat: 0.68,
    col: () => c,
    bump: (t, a) => 1 + (t > 0.62 ? 0.07 * Math.cos(a * 6) * smooth((t - 0.62) * 4) : 0),
  });
}

// ===================================================================== wings, horns, frill
/** Points of a wing in its own plane: u away from the body, v up along the back. put(u, v, d) -> [x, y, z]; bone(t) from shoulder to tip. */
export function featherWing(bag, { put, bone, paint, s, side, col }) {
  for (let row = 0; row < 2; row++) {
    const N = row ? 6 : 8;
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1),
        root = [lerp(0.02, 0.62, t) * s, lerp(0.0, 0.34, t) * s],
        a = lerp(-1.75, row ? -0.1 : 0.32, t), // the first feathers hang down at the back, the last ones point outward
        l = (row ? 0.42 : lerp(0.52, 0.92, Math.sin(t * 2.1))) * s,
        d = (row ? 0.035 : 0) * side,
        p = (k, r) => [...put(root[0] + Math.cos(a) * l * k, root[1] + Math.sin(a) * l * k, d + k * 0.02), r * s];
      bag.tube([p(-0.12, 0.06), p(0.25, row ? 0.12 : 0.115), p(0.74, row ? 0.125 : 0.13), p(1.02, 0.045)], {
        n: 7,
        m: 6,
        flat: 0.16,
        round: 0.5,
        up: put.up,
        paint,
        bone: () => bone(t * 0.9),
        col: () => col(row, t),
      });
    }
  }
  const arm = (u, v, r) => [...put(u * s, v * s, 0.02 * side), r * s];
  bag.tube([arm(-0.06, -0.02, 0.09), arm(0.25, 0.2, 0.085), arm(0.52, 0.36, 0.07), arm(0.74, 0.42, 0.035)], { n: 8, m: 8, up: put.up, paint, bone: (t) => bone(t * 0.85), col: () => col(2, 0) });
}
export function skinWing(bag, { put, bone, paint, s, col, long = 1, claw = true }) {
  // bones like the ribs of an umbrella, thin skin between them, scalloped at the back
  const tips = [
      [1.32 * long, 0.42],
      [1.12 * long, -0.12],
      [0.72 * long, -0.42],
      [0.1, -0.42],
    ],
    wrist = [0.52 * long, 0.46],
    root = [0, 0.02],
    n = 6,
    at = (u, v, k = 0) => put(u * s, v * s, k),
    grid = [];
  // rows from the arm (0) to the edge (1); columns through the fingers
  const cols = [];
  for (let f = 0; f < 3; f++)
    for (let i = 0; i < n; i++) {
      const t = i / n,
        A = tips[f],
        B = tips[f + 1],
        dip = Math.sin(PI * t) * 0.16;
      cols.push([lerp(A[0], B[0], t) * (1 - dip * 0.6), lerp(A[1], B[1], t) + dip * (0.4 + 0.5 * (f / 2)), f + t]);
    }
  cols.push([...tips[3], 3]);
  const o = bag.n,
    m = 5;
  for (const side of [1, -1])
    for (const [x, y, f] of cols) {
      const g = clamp((f - 1.6) / 1.4),
        sx = lerp(wrist[0], root[0], g),
        sy = lerp(wrist[1], root[1], g);
      for (let j = 0; j <= m; j++) {
        const t = j / m,
          u = lerp(sx, x, t),
          v = lerp(sy, y, t),
          rib = Math.abs(f - Math.round(f)) * 2,
          p = at(u, v, side * 0.004 - rib * Math.sin(PI * t) * 0.02),
          c = col(1, t);
        bag.put(...p, 0, 0, 0, ...paint(...p), [c[0], c[1], c[2], c[3]], bone(clamp(u / (1.25 * long))));
      }
    }
  const from = bag.tri.length,
    C = cols.length;
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < C - 1; i++)
      for (let j = 0; j < m; j++) {
        const p = o + k * C * (m + 1) + i * (m + 1) + j,
          q = p + m + 1;
        const w = k !== (put.flip ? 1 : 0);
        w ? bag.tri.push(p, p + 1, q, p + 1, q + 1, q) : bag.tri.push(p, q, p + 1, p + 1, q, q + 1);
      }
  bag.even(o, from);
  const rod = (a, b, r0, r1, c = col(2, 0)) => {
    const mid = [lerp(a[0], b[0], 0.5), lerp(a[1], b[1], 0.5) + 0.02];
    bag.tube([[...at(...a), r0 * s], [...at(...mid), ((r0 + r1) / 2) * s], [...at(...b), r1 * s]], {
      n: 6,
      m: 6,
      up: put.up,
      paint,
      col: () => c,
      bone: (t) => bone(clamp(lerp(a[0], b[0], t) / (1.25 * long))),
    });
  };
  rod([-0.05, -0.02], wrist, 0.08, 0.055);
  for (let f = 0; f < 3; f++) rod(wrist, tips[f], 0.045, 0.014);
  if (claw) rod([wrist[0] - 0.02, wrist[1]], [wrist[0] + 0.03, wrist[1] + 0.16], 0.04, 0.004, TONES.horn);
  return grid;
}
/** A horn from p towards d (unit), l long. twist: the golden spiral of a unicorn. */
export function horn(bag, { p, d, l, r, bend = 0, twist = false, bone, paint, col = TONES.horn }) {
  const q = (t, y = 0) => [p[0] + d[0] * l * t, p[1] + d[1] * l * t + bend * l * y, p[2] + d[2] * l * t];
  bag.tube([[...q(-0.12), r], [...q(0.3, 0.02), r * 0.78], [...q(0.66, 0.22), r * 0.45], [...q(1, 0.6), r * 0.06]], {
    n: twist ? 10 : 8,
    m: twist ? 18 : 7,
    round: 0.1,
    paint,
    bone,
    col: twist ? (t, a) => (Math.sin(t * 34 + a) > 0 ? TONES.gold : [1, 0.86, 0.5, 0]) : () => col,
    bump: twist ? (t, a) => 1 + 0.12 * Math.sin(t * 34 + a) : null,
  });
}
