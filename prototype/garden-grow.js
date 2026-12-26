// How a picked plant is built: a fir has needles, a palm fronds, a willow hanging twigs, a tulip a cup. The size, the widths and the tips come from the child's outline,
// so a crooked fir stays crooked. plants.js calls grow(S, spec, R, solid) and does the rest: growing, wind, seasons, fruit, pulling, paint.
//   S      the drawing read as filled cells (readShape in plants.js), standing on y = 0 with its foot at x = 0
//   solid  takes everything with a skin: trunk, stems, petals
//   returns { L: leaves, face: where fruit can hang [x, y, z][], size, geo: another shape of leaf, ever: 1 the leaves stay in autumn and winter }
//   a leaf { x, y, z, n: direction of light, s | (q: Quaternion, sx, sy, sz), born, r: chance, shade: 0 inside .. 1 outside, tone: colour of its own }
import * as THREE from 'three';
import { clamp, lerp, smooth, lin, mix, mul, readShape, widths, growFlower } from './plants.js';

const TAU = Math.PI * 2,
  GA = 2.399963,
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- the outline gets a foot to stand on
/**
 * A child who picks a tree and draws a ball means a tree: a crown without a trunk gets one. points: outline in plant units (closed).
 * Returns the strokes to read, and how far the drawing was lifted.
 */
export function footed(points, kind, want, lines = []) {
  if (want === 'bush') return { strokes: [points], lift: 0 };
  const S = readShape([points], true),
    flower = kind === 'flower',
    has = S.stem / S.h,
    least = want === 'willow' ? 0.02 : flower ? 0.3 : 0.12;
  if (want === 'bell') {
    // bells without a stem hang in the air: does any line reach well below them?
    const Y = (l) => l.map((p) => p[1]),
      big = lines.filter((l) => l.length > 5).sort((a, b) => Math.max(...Y(b)) - Math.min(...Y(b)) - Math.max(...Y(a)) + Math.min(...Y(a)));
    if (!big.length || Math.min(...big.map((l) => Math.min(...Y(l)))) - Math.min(...points.map((p) => p[1])) > 0.25 * S.h) return { strokes: [points], lift: 0 };
  } else if (has >= least || (flower && S.h > 1.7 * S.w)) return { strokes: [points], lift: 0 };
  if (want === 'willow' && S.stemW < 0.4 * S.w) return { strokes: [points], lift: 0 };
  const y0 = Math.min(...points.map((p) => p[1])),
    lift = S.h * (flower ? 1.05 : want === 'palm' ? 0.9 : 0.34),
    w = (flower ? 0.035 : 0.075) * S.h,
    // the middle of the crown, not of its lowest point
    x = S.foot + S.row(S.h * 0.4).c;
  return {
    strokes: [points.map(([a, b]) => [a, b + lift]), [[x - w, y0], [x - w * 0.8, y0 + lift + S.h * 0.25], [x + w * 0.8, y0 + lift + S.h * 0.25], [x + w, y0], [x - w, y0]]],
    lift,
  };
}

// ---------------------------------------------------------------- twigs and blades: small shapes that are drawn hundreds of times
/** tris: [a, b, c][] of [x, y, z]; the lists are for near, far and the shadow */
function twig(tris, few, one) {
  const pos = [],
    nor = [],
    all = tris.map((_, i) => i * 3);
  const a = V(),
    b = V(),
    n = V();
  for (const [p, q, r] of tris) {
    n.crossVectors(a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]), b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2])).normalize();
    if (n.z < 0) n.negate();
    for (const v of [p, q, r]) {
      pos.push(...v);
      nor.push(n.x, n.y, n.z);
    }
  }
  const g = new THREE.BufferGeometry(),
    list = (f) => all.filter((_, i) => f(i)).flatMap((i) => [i, i + 1, i + 2]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.userData.lists = { full: list(() => true), coarse: list(few), shadow: list(one) };
  g.setIndex(g.userData.lists.full);
  return g;
}
// a twig of a fir: it runs along +y, needles stand off on both sides and a few on top
const needles = () => {
  const T = [[[-0.05, 0, 0], [0.05, 0, 0], [0, 1, 0]]],
    n = 11;
  for (let i = 0; i < n; i++) {
    const t = i / n,
      l = 0.34 * (1 - 0.62 * t),
      y = 0.02 + 0.86 * t;
    for (const s of [-1, 1]) T.push([[0, y, 0.01], [0, y + 0.085, 0.01], [s * l, y + 0.26 - 0.06 * t, -0.07 + 0.04 * (i % 2)]]);
    if (i % 2) T.push([[-0.03, y, 0], [0.03, y, 0], [0, y + 0.2, 0.17]]);
  }
  return twig(T, (i) => i === 0 || i % 5 < 2, (i) => i < 1 || i % 5 === 1);
};
// one narrow leaflet along +y with a fold in the middle
const leaflet = () => {
  const L = [[0, 0, 0], [0, 0.55, 0.05], [0, 1, -0.12]],
    a = [0.115, 0.42, -0.05];
  return twig(
    [-1, 1].flatMap((s) => [
      [L[0], [s * a[0], a[1], a[2]], L[1]],
      [L[1], [s * a[0], a[1], a[2]], L[2]],
    ]),
    () => true,
    (i) => i % 2 === 0,
  );
};
// a piece of a hanging willow twig, along +y (which points down in the tree), with narrow leaves on both sides
const hanging = () => {
  const T = [];
  for (let i = 0; i < 7; i++)
    for (const s of [-1, 1]) {
      const y = (i + (s > 0 ? 0.5 : 0)) / 7,
        x = s * 0.17,
        z = 0.05 * (i % 2 ? 1 : -1);
      T.push([[0, y - 0.03, 0], [x * 0.75, y + 0.09, z], [x, y + 0.31, z * 2]], [[0, y - 0.03, 0], [x, y + 0.31, z * 2], [x * 0.3, y + 0.14, z]]);
    }
  T.push([[-0.012, -0.02, 0], [0.012, -0.02, 0], [0, 1.05, 0]]);
  return twig(T, (i) => i % 2 === 0, (i) => i % 4 === 0);
};
const m9 = new THREE.Matrix4(),
  X9 = V(),
  Z9 = V();
/** Turns a twig so that its +y runs along d and its broad side looks towards n. */
const along = (d, n) => {
  X9.crossVectors(d, n);
  if (X9.lengthSq() < 1e-4) X9.set(1, 0, 0);
  X9.normalize();
  Z9.crossVectors(X9, d).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(m9.makeBasis(X9, d, Z9));
};
const barkOf = (o, dark, light) => (o.bark ? [o.bark[0], o.bark[1]] : [dark, light]).map(lin);
/** The way of the drawn stem from the ground to the height y1: [x, y][] */
const wayUp = (S, y1, n = 12) => {
  const P = Array.from({ length: n + 1 }, (_, i) => {
    const y = (i / n) * y1;
    return [y < S.stem ? S.row(y).c : null, y];
  });
  let last = 0;
  const cr = S.row(Math.min(S.h, y1 + S.h * 0.08)).c;
  P.forEach((p, i) => {
    if (p[0] === null) p[0] = lerp(last, cr, 0.35);
    last = p[0];
    if (!i) p[0] = S.row(0).c;
  });
  for (let k = 0; k < 4; k++) for (let i = 1; i < n; i++) P[i][0] = (P[i - 1][0] + 2 * P[i][0] + P[i + 1][0]) / 4;
  return P;
};
/** The upper end of the drawn stem, or a good guess when the drawing has none. */
const crownAt = (S, or, lo = 0, hi = 0.7) => (S.stem > lo * S.h && S.stem < hi * S.h ? S.stem : or * S.h);

// ---------------------------------------------------------------- trees
/**
 * The leafy tree: a trunk, a few boughs, and a crown of round cushions of leaves with light tops and shaded undersides. The edge carries small leaves,
 * so the outline stays the child's; big dark ones inside keep the sky and the boughs from looking through.
 */
function growLeafy(S, o, R, solid) {
  const h = S.h,
    stem = S.stem > 0.05 * h && S.stem < 0.85 * h ? S.stem : 0,
    bark = barkOf(o, 0x66472f, 0xa87d54),
    C = S.cells.filter((c) => c[1] > (stem ? stem * 0.97 : 0.01 * h)),
    deep = Math.min(0.32 * h, Math.max(0.03 * h, ...C.map((c) => c[2]))),
    depth = (d) => Math.sqrt(1 - (1 - clamp(d / deep)) ** 2) * deep * 1.05,
    size = clamp(0.047 * h, 0.1, 0.24) * (o.leaf ? 1.2 : 1),
    order = C.slice();
  for (let i = order.length - 1; i > 0; i--) {
    const j = (R() * (i + 1)) | 0;
    [order[i], order[j]] = [order[j], order[i]];
  }
  // cushions: the thick places first, none too near another
  const puffs = [];
  for (const [least, room] of [[0.62, 0.17], [0.34, 0.15], [0.12, 0.13], [0, 0.11]])
    for (const c of order) {
      if (c[2] < least * deep || puffs.length > 30) continue;
      if (puffs.every((p) => Math.hypot(p.x - c[0], p.y - c[1]) > room * h)) {
        const r = clamp(c[2] * 0.95 + 0.02 * h, 0.045 * h, 0.15 * h);
        puffs.push({ x: c[0], y: c[1], z: Math.max(0, depth(c[2]) - r * 0.75) * (0.8 + 0.35 * R()), r });
      }
    }
  // trunk and boughs; a bough only grows where the child has drawn something
  const F = V(0, 0, 0);
  if (stem) {
    const top = stem + 0.3 * Math.min(h - stem, 3 * deep),
      foot = clamp(S.stemW * 0.42, 0.03 * h, 0.075 * h),
      way = wayUp(S, top);
    solid.tube(
      way.map(([x, y], i) => [x, y - (i ? 0 : 0.2), 0, foot * (1 - (0.42 * i) / 12) * (1 + 0.45 * Math.exp((-y / h) * 20)), 0.02 + (0.22 * i) / 12]),
      11,
      (f, i) => mul(mix(bark[0], bark[1], 0.5 + 0.5 * Math.sin(i * 2.4 + f * 9)), 0.86 + 0.24 * f),
      2,
      0.45,
    );
    F.set(way[9][0], way[9][1], 0);
    for (const p of puffs) {
      const T = V(lerp(F.x, p.x, 0.92), lerp(F.y, p.y, 0.92), p.z * 0.35),
        l = Math.hypot(T.x - F.x, T.y - F.y);
      if (l < 0.1 * h || T.y < F.y - 0.02 * h) continue;
      let clear = true;
      for (let k = 1; k < 8; k++) if (!S.at(lerp(F.x, T.x, k / 8), lerp(F.y, T.y, k / 8))) clear = false;
      if (!clear) continue;
      solid.tube(
        Array.from({ length: 6 }, (_, i) => {
          const t = i / 5;
          return [lerp(F.x, T.x, t), lerp(F.y, T.y, t) + Math.sin(t * Math.PI) * 0.02 * h, T.z * t, foot * lerp(0.4, 0.1, t), 0.2 + (0.25 * t * l) / h];
        }),
        5,
        (f, i) => mul(mix(bark[0], bark[1], 0.4 + 0.4 * Math.sin(i * 2 + f * 7)), 0.8),
        2,
      );
    }
  }
  const L = [],
    grow = (x, y) => clamp(0.1 + 0.42 * (Math.hypot(x - F.x, y - F.y) / h) + 0.06 * R(), 0, 0.62), // together with its bough: never a bare tree
    lift = (y) => 0.86 + 0.2 * clamp((y - stem) / Math.max(0.2, h - stem));
  const put = (x, y, z, n, s, shade) => L.push({ x, y, z, n: n.toArray(), s, born: grow(x, y), r: R(), shade: clamp(shade * lift(y)) });
  // inside: dark and big
  const area = C.length * S.cell ** 2,
    many = Math.min(260, (area / (size * 1.5) ** 2) * 0.9);
  for (let i = 0; i < many && order.length; i++) {
    const c = order[(i * 7) % order.length];
    if (c[2] < size * 0.9) continue;
    put(c[0], c[1], (R() - 0.7) * depth(c[2]) * 0.5, V(0, 0.4, 0.9).normalize(), size * 1.55, 0.2 + 0.16 * R());
  }
  // the edge
  const edge = C.filter((c) => c[2] > size * 0.3 && c[2] < size * 0.3 + S.cell * 1.3),
    wantE = Math.min(420, ((edge.length * S.cell) / size) * 2.3),
    e = 0.05 * h;
  for (let i = 0; i < wantE && edge.length; i++) {
    const c = edge[(((i + R()) / wantE) * edge.length) | 0];
    if (!c) continue;
    const n = V(S.at(c[0] - e, c[1]) - S.at(c[0] + e, c[1]), S.at(c[0], c[1] - e) - S.at(c[0], c[1] + e) + 0.01 * h, 0.03 * h).normalize();
    put(c[0], c[1], (R() - 0.5) * size * 1.4, n, size * (0.7 + 0.28 * R()), 0.66 + 0.2 * n.y + 0.14 * R());
  }
  if (!edge.length) for (const c of C) if (R() < 0.5) put(c[0], c[1], 0, V(0, 0.5, 0.8), size * 0.8, 0.9);
  // the cushions
  const face = [],
    all = puffs.reduce((a, p) => a + p.r * p.r, 0),
    most = Math.min(1150, (all / size ** 2) * 9);
  for (const p of puffs) {
    const N = Math.round((most * p.r * p.r) / all);
    for (let i = 0; i < N; i++) {
      const u = 1 - (1.35 * (i + 0.5)) / N, // from the point nearest to the child round to just behind the rim
        a = i * GA,
        q = Math.sqrt(Math.max(0, 1 - u * u)),
        d = V(Math.cos(a) * q, Math.sin(a) * q, u);
      let r = p.r * (0.92 + 0.2 * R()),
        x = p.x + d.x * r,
        y = p.y + d.y * r;
      for (let k = 0; k < 4 && S.at(x, y) < size * 0.3; k++) (r *= 0.72), (x = p.x + d.x * r), (y = p.y + d.y * r);
      if (S.at(x, y) < size * 0.12) continue;
      put(x, y, p.z + d.z * r, V(d.x, d.y + 0.25, d.z * 0.9 + 0.1).normalize(), size * (0.84 + 0.34 * R()), 0.6 + 0.34 * d.y + 0.16 * d.z + 0.1 * R());
    }
    if (p.r > 0.06 * h) for (const [k, j] of [[0, -0.1], [-0.6, 0.35], [0.6, -0.4]]) if (S.at(p.x + k * p.r, p.y + j * p.r) > 0.05 * h) face.push([p.x + k * p.r, p.y + j * p.r, p.z + p.r * Math.sqrt(1 - k * k - j * j) + 0.05 * h]);
  }
  // fruit hangs before the outermost leaves, also where the next cushion bulges further
  for (const f of face)
    for (const p of puffs) {
      const d = p.r * p.r * 1.2 - (p.x - f[0]) ** 2 - (p.y - f[1] + 0.05 * h) ** 2;
      if (d > 0) f[2] = Math.max(f[2], p.z + Math.sqrt(d) + 0.045 * h);
    }
  return { L, face: face.length ? face : C.map((c) => [c[0], c[1], 0.12]), size };
}

function growFir(S, o, R, solid) {
  const h = S.h,
    from = crownAt(S, 0.14, 0.02, 0.5),
    bark = barkOf(o, 0x4f3626, 0x8a6242),
    base = lin(o.leafC),
    deep = mul(base, 0.34),
    foot = clamp(S.stemW * 0.42, 0.03 * h, 0.075 * h),
    P = wayUp(S, h * 0.9);
  solid.tube(
    P.map(([x, y], i) => [x, y - (i ? 0 : 0.06), 0, foot * (1 - (0.8 * i) / P.length) * (1 + 0.5 * Math.exp((-y / h) * 18)), 0.02 + 0.3 * (y / h)]),
    9,
    (f, i) => mul(mix(bark[0], bark[1], 0.5 + 0.5 * Math.sin(i * 2.4 + f * 14)), 0.9),
    2,
    0.4,
  );
  // the drawn half widths, a little softer than the pen
  const n = 40,
    side = Array.from({ length: n + 1 }, (_, i) => {
      const y = lerp(from, h, i / n),
        r = S.row(y),
        c = r.c * 0.5 + S.row(h * 0.96).c * 0.5;
      return [Math.max(0.012 * h, c - r.l), Math.max(0.012 * h, r.r - c), c];
    }),
    at = (y) => {
      const f = clamp((y - from) / (h - from)) * n,
        i = Math.min(n - 1, f | 0);
      return side[i].map((v, k) => lerp(v, side[i + 1][k], f - i));
    };
  // a dark heart, so that nobody looks through the tree
  solid.tube(
    Array.from({ length: 15 }, (_, i) => {
      const y = lerp(from + 0.015 * h, h * 0.97, i / 14),
        [a, b, c] = at(y);
      return [c + (b - a) * 0.3, y, 0, ((a + b) / 2) * 0.6 * Math.min(1, (14 - i) / 4), 0.12 + 0.5 * (y / h)];
    }),
    12,
    (f, i) => mul(deep, 0.8 + 0.3 * Math.sin(i * 5.3 + f * 31)),
    2,
  );
  const L = [],
    rows = 19,
    face = [];
  for (let k = 0; k < rows; k++) {
    const u = k / rows,
      y0 = lerp(from, h * 0.965, u ** 0.94);
    const [a, b, c] = at(y0),
      wide = (a + b) / 2,
      len = clamp(0.24 * h * (1 - 0.55 * u), 0.05 * h, wide * 0.95 + 0.05 * h),
      N = Math.max(5, Math.round((TAU * wide) / (0.105 * h) + 4));
    for (const ring of [0, 1])
      for (let i = 0; i < N; i++) {
        if (ring && wide < 0.1 * h) continue;
        const t = ((i + (k % 2) * 0.5 + (R() - 0.5) * 0.35 + ring * 0.25) / N) * TAU,
          sx = Math.cos(t),
          sz = Math.sin(t);
        if (sz < -0.45) continue; // nobody ever stands behind it
        const reach = (sx < 0 ? a : b) * (0.93 + 0.12 * R()) * (ring ? 0.7 : 1),
          l = len * (0.85 + 0.3 * R()) * (ring ? 0.85 : 1),
          droop = 0.34 + 0.2 * (1 - u) - ring * 0.12,
          d = V(sx, -droop, sz * 0.94).normalize(),
          tipY = y0 - droop * l * 0.3;
        const x = c + sx * reach - d.x * l,
          z = sz * reach * 0.92 - d.z * l,
          y = tipY - d.y * l,
          up = V(0, 1, 0).addScaledVector(d, -d.y * -1).normalize();
        L.push({
          x,
          y,
          z,
          q: along(d, up.lerp(V(0, 0.2, 1), 0.45).normalize()),
          sx: l * 0.95,
          sy: l,
          sz: l,
          s: l * 0.5,
          n: V(sx * 0.7, 0.55, sz * 0.7 + 0.25).normalize().toArray(),
          born: clamp(0.08 + 0.55 * (y / h) + 0.08 * R(), 0, 0.72),
          r: R() * 0.68,
          shade: ring ? 0.42 + 0.2 * R() : 0.72 + 0.28 * R(),
          tone: mix(mul(base, 0.8), [base[0] * 1.35 + 0.02, base[1] * 1.22 + 0.02, base[2] * 0.95], R() * 0.75 + 0.25 * u),
        });
        if (!ring && sz > 0.25 && u < 0.85) face.push([c + sx * reach * 0.86, y - len * 0.25, sz * reach * 0.9 + 0.05 * h]);
      }
  }
  // the point on top
  const [, , cx] = at(h * 0.97);
  for (const [a, l] of [[0, 0.1], [0.5, 0.075], [-0.5, 0.075]])
    L.push({ x: cx, y: h * 0.93, z: 0.01 * h, q: along(V(Math.sin(a), Math.cos(a), 0), V(0, 0, 1)), sx: l * h * 0.8, sy: l * h, sz: l * h, s: 0.05 * h, n: [0, 0.6, 0.8], born: 0.7, r: 0.3, shade: 1, tone: mul(base, 1.15) });
  return { L, face, size: 0.1 * h, geo: needles(), ever: 1 };
}

function growPalm(S, o, R, solid) {
  const h = S.h,
    top = crownAt(S, 0.6, 0.25, 0.85) + 0.04 * h,
    bark = barkOf(o, 0x7a5a3c, 0xc09a68),
    base = lin(o.leafC),
    foot = clamp(S.stemW * 0.5, 0.035 * h, 0.075 * h),
    way = wayUp(S, top, 26),
    bow = (t) => Math.sin(t * Math.PI * 0.9) * 0.035 * h; // no palm is quite straight
  solid.tube(
    way.map(([x, y], i) => {
      const t = i / 26;
      return [x + bow(t), y - (i ? 0 : 0.06), 0, foot * (1 - 0.42 * t) * (1 + 0.5 * Math.exp(-t * 14)) * (i % 2 ? 1.1 : 0.94), 0.02 + 0.32 * t];
    }),
    10,
    (f, i) => mul(mix(bark[0], bark[1], Math.round(f * 26) % 2 ? 0.95 : 0.25), 0.9 + 0.14 * Math.sin(i * 3.1)),
    2,
  );
  const C = V(way[26][0] + bow(1), top, 0),
    reach = (a) => {
      let l = 0.06 * h;
      for (; l < h * 1.2; l += S.cell) if (!S.at(C.x + Math.cos(a) * l, C.y + Math.sin(a) * l)) break;
      return l;
    },
    K = 60,
    far = Array.from({ length: K }, (_, i) => reach((i / K) * TAU)),
    tips = [];
  // the drawn tips are where fronds end; a drawing without tips gets a good crown as wide as it was drawn
  for (let i = 0; i < K; i++) {
    const a = (i / K) * TAU;
    if (Math.sin(a) < -0.82) continue;
    let peak = far[i] > 0.24 * h;
    for (let d = -3; d <= 3; d++) if (far[(i + d + K) % K] > far[i] + (d < 0 ? 0 : 1e-6)) peak = false;
    if (peak) tips.push([Math.cos(a) * far[i], Math.sin(a) * far[i], 0]);
  }
  const wide = clamp(Math.max(...far), 0.34 * h, 0.62 * h);
  for (const [a, k, z] of [[0.02, 0.95, 0.2], [0.5, 1, -0.1], [1.05, 0.92, 0.12], [1.57, 0.8, -0.2], [2.1, 0.92, 0.1], [2.65, 1, -0.12], [3.12, 0.95, 0.22], [-0.42, 0.9, 0.35], [3.56, 0.9, 0.35], [-1.0, 0.62, 0.85], [4.1, 0.62, 0.9], [1.4, 0.45, 1]]) {
    const x = Math.cos(a) * wide * k,
      y = Math.sin(a) * wide * k * (Math.sin(a) > 0 ? 0.72 : 0.9);
    if (z > 0.3 || tips.every((t) => t[2] || Math.hypot(t[0] - x, t[1] - y) > 0.42 * wide)) tips.push([x, y, z * wide]);
  }
  const L = [],
    face = [];
  tips.forEach(([tx, ty, tz], fi) => {
    const T = V(C.x + tx, C.y + ty, tz),
      len = T.distanceTo(C),
      M = V().addVectors(C, T).multiplyScalar(0.5);
    M.y += len * (0.3 + 0.12 * clamp(1 - ty / len));
    M.x += tx * 0.1;
    const A = V(),
      p = (t) => V().copy(C).multiplyScalar((1 - t) ** 2).addScaledVector(M, 2 * t * (1 - t)).addScaledVector(T, t * t),
      go = (t) => A.copy(M).sub(C).multiplyScalar(2 * (1 - t)).addScaledVector(V().copy(T).sub(M), 2 * t).normalize().clone(),
      born = 0.34 + 0.02 * fi;
    solid.tube(
      Array.from({ length: 9 }, (_, i) => {
        const q = p(i / 8);
        return [q.x, q.y, q.z, 0.0125 * h * (1.15 - i / 8), born + 0.02 * i];
      }),
      5,
      () => mix(base, [0.75, 0.7, 0.2], 0.4),
      2,
    );
    const n = 20;
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        q = p(t),
        g = go(t),
        l = len * 0.42 * Math.sin(Math.PI * clamp(0.16 + 0.8 * t)) ** 0.7 + 0.03 * h;
      for (const s of [-1, 1]) {
        // both rows hang a little; the one behind stands higher, so a frond looks like a feather from every side
        const flat = Math.sign(g.x || 1),
          across = s > 0 ? V(0, -1, 0.42) : V(-flat * 0.12, 0.42, -0.5),
          d = V().copy(g).multiplyScalar(0.62 + 0.75 * t).addScaledVector(across, 1).normalize();
        d.y -= 0.18;
        d.normalize();
        const w = 0.8 + 0.25 * R();
        L.push({
          x: q.x,
          y: q.y,
          z: q.z + s * 0.004 * h,
          q: along(d, V(0, 0.35, 1).normalize()),
          sx: len * 0.3,
          sy: l * w,
          sz: l,
          s: l * 0.35,
          n: V(d.x * 0.3, 0.62 + (s < 0 ? 0.2 : 0), 0.65).normalize().toArray(),
          born: clamp(born + 0.16 * t, 0, 0.76),
          r: R() * 0.68,
          shade: (s < 0 ? 0.92 : 0.74) + 0.08 * R() - (tz < 0 ? 0.16 : 0),
          tone: mix(mul(base, i % 2 ? 0.62 : 0.82), [base[0] * 1.5 + 0.03, base[1] * 1.08, base[2] * 0.8], 0.45 * R() + (s < 0 ? 0.35 : 0)),
        });
      }
    }
  });
  if (!o.fruit)
    for (const [x, y, z] of [[-0.055, -0.045, 0.06], [0.05, -0.05, 0.065], [0, -0.095, 0.075]])
      solid.ball(C.x + x * h, C.y + y * h, z * h, 0.044 * h, lin(0x6b4326), 0.6, 2, 1, 12);
  for (let i = 0; i < 9; i++) face.push([C.x + (((i * 0.37) % 1) - 0.5) * 0.3 * h, C.y - (0.02 + 0.13 * ((i * 0.61) % 1)) * h, (0.09 + 0.05 * ((i * 0.23) % 1)) * h]);
  return { L, face, size: 0.1 * h, geo: leaflet(), ever: 1, all: 1 };
}

function growWillow(S, o, R, solid) {
  const h = S.h,
    bark = barkOf(o, 0x5a4634, 0x9a8062),
    base = lin(o.leafC),
    N = 48,
    x0 = S.x0,
    x1 = S.x1,
    // the drawn crown, column by column: its upper edge and how far its twigs hang
    col = Array.from({ length: N + 1 }, (_, i) => {
      const x = lerp(x0 + S.cell, x1 - S.cell, i / N);
      let a = -1,
        b = -1;
      for (let y = 0; y <= h; y += S.cell) if (S.at(x, y)) (a < 0 && (a = y), (b = y));
      return [a, b];
    }),
    got = col.filter((c) => c[1] > 0.3 * h).map((c) => c[0]).sort((a, b) => a - b),
    low = got[got.length >> 1] || 0.2 * h;
  for (const c of col) if (c[0] < 0.1 * h) c[0] = Math.max(0.1 * h, Math.min(low, 0.34 * h)); // where the trunk stands
  const colAt = (x) => {
      const f = clamp((x - x0) / (x1 - x0 || 1)) * N,
        i = Math.min(N - 1, f | 0);
      return [0, 1].map((k) => lerp(col[i][k], col[i + 1][k], f - i));
    },
    cx = (x0 + x1) / 2,
    wide = (x1 - x0) / 2,
    peak = Math.max(...col.map((c) => c[1])),
    deep = Math.min(wide * 0.8, 1.2),
    fork = clamp(0.44 * h, 0.2 * h, peak - 0.24 * h),
    foot = clamp(S.stem > 0.06 * h ? S.stemW * 0.5 : 0.055 * h, 0.05 * h, 0.075 * h),
    way = wayUp(S, fork);
  solid.tube(
    way.map(([x, y], i) => [x + Math.sin(i * 0.5) * 0.012 * h, y - (i ? 0 : 0.2), 0, foot * (1 - (0.3 * i) / 12) * (1 + 0.6 * Math.exp((-y / h) * 16)), 0.02 + (0.22 * i) / 12]),
    11,
    (f, i) => mul(mix(bark[0], bark[1], 0.5 + 0.5 * Math.sin(i * 2.4 + f * 9)), 0.85 + 0.2 * f),
    2,
    0.5,
  );
  const F = V(way[12][0] + Math.sin(6) * 0.012 * h, fork, 0);
  for (const [a, z, k] of [[-0.62, 0.25, 0.94], [-0.25, -0.3, 0.97], [0.12, 0.35, 0.95], [0.38, -0.2, 0.96], [0.68, 0.2, 0.93]]) {
    const T = V(cx + a * wide, colAt(cx + a * wide)[1] * k, z * deep);
    solid.tube(
      Array.from({ length: 9 }, (_, i) => {
        const t = i / 8;
        return [lerp(F.x, T.x, t ** 1.25), lerp(F.y - 0.03 * h, T.y, Math.sin((t * Math.PI) / 2)), lerp(0, T.z, t), foot * lerp(0.62, 0.14, t), 0.24 + 0.2 * t];
      }),
      7,
      (f, i) => mul(mix(bark[0], bark[1], 0.5 + 0.5 * Math.sin(i * 2.1 + f * 7)), 0.9),
      2,
    );
  }
  const L = [],
    step = 0.135 * h,
    face = [],
    rows = [[0.99, 25, 1], [0.8, 17, 0.9], [0.55, 12, 0.84], [0.28, 7, 0.8]];
  rows.forEach(([rho, n, drop], ri) => {
    for (let i = 0; i < n; i++) {
      const t = ((i + (ri % 2) * 0.5) / n) * TAU + (R() - 0.5) * 0.12;
      const sx = Math.cos(t),
        sz = Math.sin(t);
      if (sz < -0.62 && ri < 2) continue;
      const rr = rho * (0.96 + 0.06 * R()),
        x = cx + sx * wide * rr,
        z = sz * deep * rr,
        [bot, up] = colAt(x),
        roof = lerp(up, peak, 0.12) * (1 - 0.1 * Math.abs(sz) * rho),
        hang = lerp(roof, bot, drop) - (R() - 0.35) * 0.09 * h - (ri > 1 ? 0 : 0),
        mid = sz > 0.3 && Math.abs(x - F.x) < 0.2 * wide ? 0.16 * h : 0; // the trunk stays to be seen
      // first over the roof, then straight down
      const Q = [];
      for (let k = 0; k <= 5; k++) {
        const u = lerp(0.12, 1, k / 5) * rr,
          xx = cx + sx * wide * u;
        Q.push(V(xx, lerp(peak, Math.min(peak, colAt(xx)[1] * (1 - 0.1 * Math.abs(sz) * u)), Math.min(1, u * 1.4)), sz * deep * u));
      }
      const end = Q.at(-1);
      for (let y = end.y - step * 0.6; y > hang + mid; y -= step * 0.6) Q.push(V(x + sx * 0.012 * h, y, z));
      let had = 0;
      for (let k = ri ? 1 : 0; k < Q.length - 1; k++) {
        const over = k < 5;
        if (over && ri > 1 && k < 3) continue;
        const d = V().subVectors(Q[k + 1], Q[k]);
        if (d.lengthSq() < 1e-6) continue;
        had++;
        const l = Math.max(step, d.length() * 1.35) * (0.95 + 0.2 * R());
        d.x += (R() - 0.5) * 0.12 * l;
        d.z += (R() - 0.5) * 0.12 * l;
        d.normalize();
        const n = V(sx * 0.55, over ? 0.75 : 0.28, sz * 0.6 + 0.35).normalize(),
          y = Q[k].y;
        L.push({
          x: Q[k].x,
          y,
          z: Q[k].z,
          q: along(d, V(sx * 0.4 + (R() - 0.5) * 0.5, over ? 0.6 : 0.1, 1).normalize()),
          sx: l * 0.92,
          sy: l,
          sz: l,
          s: l * 0.4,
          n: n.toArray(),
          born: clamp(0.3 + 0.045 * k + 0.05 * R(), 0, 0.76),
          r: R(),
          shade: clamp((ri ? 0.5 : 0.8) + 0.16 * R() + 0.16 * ((y / h) * 2 - 1) - (sz < 0 ? 0.25 : 0)),
        });
      }
      if (sz > 0.2 && had > 6) face.push([x, lerp(roof, hang, 0.35 + 0.3 * R()), z + 0.06 * h]);
    }
  });
  void base;
  return { L, face, size: 0.1 * h, geo: hanging() };
}

// ---------------------------------------------------------------- flowers
/** A bent sheet: f(u, v) -> [x, y, z], u and v 0..1; it opens out of the point C. */
function sheet(solid, f, nu, nv, col, C, born, thin = 0.7) {
  const from = solid.p.length / 3,
    e = 0.004,
    a = V(),
    b = V(),
    n = V();
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const u = i / nu,
        v = j / nv,
        p = f(u, v),
        q = f(Math.min(1, u + e), v),
        q0 = f(Math.max(0, u - e), v),
        r = f(u, Math.min(1, v + e)),
        r0 = f(u, Math.max(0, v - e));
      n.crossVectors(a.set(q[0] - q0[0], q[1] - q0[1], q[2] - q0[2]), b.set(r[0] - r0[0], r[1] - r0[1], r[2] - r0[2]));
      if (n.lengthSq() < 1e-14) n.set(0, 0, 1);
      n.normalize();
      solid.add(p, [n.x, n.y, n.z], col(u, v), C, [born, 0, 0.5, thin]);
      if (i && j) {
        const k = solid.p.length / 3 - 1;
        solid.i.push(k - nu - 2, k - nu - 1, k - 1, k - nu - 1, k, k - 1);
      }
    }
}
/** The stem from the ground to the point E, with the drawn bends. Returns its points. */
function stem(S, o, solid, E, thick, to = 0.4) {
  const g = lin(o.stemC || 0x4b9a3c),
    n = 14,
    way = wayUp(S, Math.max(0.1, E.y), n),
    P = way.map(([x, y], i) => {
      const t = i / n,
        k = smooth((t - 0.55) / 0.45);
      return [lerp(x, E.x, k), y - (i ? 0 : 0.06), E.z * smooth((t - 0.3) / 0.7), thick * (1.25 - 0.45 * t), 0.02 + to * t];
    });
  solid.tube(P, 8, (f, i) => mix(mul(g, 0.55), g, 0.45 + 0.4 * f + 0.15 * Math.sin(i * 2)), 2);
  return P;
}
const BLADE = (l) => (t) => {
    const w = l * Math.sin(Math.PI * clamp(0.1 + 0.9 * t)) ** 0.8;
    return [w, w];
  },
  HEARTLEAF = (l) => (t) => {
    const w = l * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.14) ** 0.62) ** 0.75;
    return [w, w];
  };
/** Leaves on a stem: [side, height 0..1 of the stem, length, angle, how wide, shape][] */
function leaves(P, o, R, solid, list, h) {
  const g = lin(o.leafC),
    own = o.leaf && widths(o.leaf);
  list.forEach(([s, at, l, a, w, form]) => {
    const p = P[Math.round(clamp(at) * (P.length - 1))],
      len = l * h,
      W = own ? (t) => own(t).map((v) => v * len * 0.8) : form(w * len);
    solid.petal([p[0], Math.max(0.01 * h, p[1]), p[2] + p[3] * 0.6], s > 0 ? a : Math.PI - a, len, W, 0.55, 0.01 * h, (t, e) => mul(mix(g, [g[0] * 1.5 + 0.02, g[1] * 1.25, g[2]], e * 0.6 + 0.25 * t), 0.62 + 0.45 * t), 0.16 + 0.25 * at, 1.2, 1, 0.8, R());
  });
}
const headOf = (S, or) => {
  // the head of the drawing: from the end of the stem to the top
  const y0 = crownAt(S, or, 0.12, 0.8),
    y1 = S.h,
    n = 24,
    R = Array.from({ length: n + 1 }, (_, i) => {
      const r = S.row(lerp(y0, y1 - S.cell, i / n));
      return [r.l, r.r];
    });
  const x0 = Math.min(...R.map((r) => r[0])),
    x1 = Math.max(...R.map((r) => r[1]));
  return { y0, y1, x0, x1, cx: (x0 + x1) / 2, wide: (x1 - x0) / 2, half: (t) => { const f = clamp(t) * n, i = Math.min(n - 1, f | 0); return lerp((R[i][1] - R[i][0]) / 2, (R[i + 1][1] - R[i + 1][0]) / 2, f - i); }, mid: (t) => { const r = R[Math.round(clamp(t) * n)]; return (r[0] + r[1]) / 2; } };
};
const shades = (c) => {
  const p = lin(c);
  return { p, deep: [p[0] * 0.62, p[1] * 0.34, p[2] * 0.5], pale: mix(p, [1, 1, 1], 0.42) };
};
const ringFace = (H, h, z, n = 9) => Array.from({ length: n }, (_, i) => [H.cx + Math.cos(i * GA) * H.wide * 0.6, lerp(H.y0, H.y1, 0.5) + Math.sin(i * GA) * (H.y1 - H.y0) * 0.3, z]);

function growTulip(S, o, R, solid) {
  const h = S.h,
    H = headOf(S, 0.52),
    tall = H.y1 - H.y0,
    c = shades(o.color),
    C = [H.mid(0.1), H.y0, 0],
    P = stem(S, o, solid, V(C[0], H.y0 + 0.03 * tall, 0), clamp(S.stemW * 0.36, 0.022 * h, 0.036 * h)),
    // the widest place of the drawn cup and a calm cup through it
    most = Math.max(H.half(0.2), H.half(0.35), H.half(0.5), 0.16 * tall),
    rim = clamp(H.half(0.8) / most, 0.72, 1.12),
    rad = (t) => most * Math.min(1, Math.sqrt(clamp(t / 0.34)) * (1.0 + 0)) * lerp(1, rim, smooth((t - 0.35) / 0.6));
  for (const [n0, turn, k, top, shade, late] of [[3, Math.PI / 3, 0.9, 0.97, 0.78, 0], [3, 0, 1, 1, 1, 0.05]])
    for (let i = 0; i < n0; i++) {
      const mid = turn + (i / n0) * TAU,
        front = Math.cos(mid) > 0.5;
      sheet(
        solid,
        (u, v) => {
          const s = u * 2 - 1,
            w = Math.sin(Math.PI * clamp(0.16 + 0.84 * v)) ** 0.62 * (v > 0.9 ? 0.4 + 6 * (1 - v) : 1),
            a = mid + s * 1.12 * w,
            r = rad(v) * k * (1 + 0.05 * s * s) + (v > 0.86 ? (v - 0.86) * 0.5 * most : 0),
            y = H.y0 + tall * top * (v - 0.05 * s * s * v) * (front ? 0.94 : 1);
          return [C[0] + (H.mid(v * 0.9) - C[0]) * v * 0.7 + Math.sin(a) * r, y, Math.cos(a) * r * 0.92];
        },
        8,
        10,
        (u, v) => {
          const s = Math.abs(u * 2 - 1);
          return mul(mix(mix(c.deep, c.p, smooth(v * 2.4)), c.pale, smooth((v - 0.5) * 1.6) * 0.5 + (s > 0.85 ? 0.28 : 0) + (s < 0.12 ? 0.12 : 0)), shade * (0.86 + 0.14 * v));
        },
        C,
        0.42 + late,
        0.6,
      );
    }
  leaves(P, o, R, solid, [[-1, 0.02, 0.5, 1.28, 0.13, BLADE], [1, 0.03, 0.46, 1.2, 0.14, BLADE], [-1, 0.08, 0.3, 0.92, 0.17, BLADE]], h);
  return { L: [], face: ringFace(H, h, most + 0.02 * h), size: 0.1 * h };
}

function growRose(S, o, R, solid) {
  const h = S.h,
    H = headOf(S, 0.5),
    tall = H.y1 - H.y0,
    c = shades(o.color),
    rx = H.wide,
    ry = tall / 2,
    mid = [H.cx, H.y0 + ry * 0.94, 0.06 * h],
    P = stem(S, o, solid, V(H.mid(0.05), H.y0 + 0.12 * tall, -0.02 * h), clamp(S.stemW * 0.34, 0.02 * h, 0.034 * h)),
    lean = 1.02, // the open flower looks towards the child
    cl = Math.cos(lean),
    sl = Math.sin(lean);
  // green tips below the petals
  for (let i = 0; i < 5; i++) solid.petal([mid[0], H.y0 + 0.1 * tall, 0.02 * h], -Math.PI / 2 + (i - 2) * 0.62, 0.3 * tall, BLADE(0.05 * tall), 0.2, -0.02 * h, () => lin(0x4b9a3c), 0.36, 0.8, 2, 0.7);
  const rings = [[6, 1, 0.62, 0.0, 0.86], [5, 0.84, 0.74, 0.5, 0.93], [5, 0.64, 0.86, 0.2, 1], [4, 0.45, 0.94, 0.7, 1.05], [3, 0.27, 1.0, 0.1, 1.08]];
  rings.forEach(([n, k, up, turn, light], ri) => {
    for (let i = 0; i < n; i++) {
      const a0 = turn + (i / n) * TAU,
        span = (TAU / n) * 0.84;
      sheet(
        solid,
        (u, v) => {
          const s = u * 2 - 1,
            round = 1 - 0.2 * s ** 4,
            a = a0 + s * span * (0.45 + 0.55 * Math.min(1, v * 2.2)),
            over = 1 + 0.05 * s, // one edge lies over the neighbour
            open = v < 0.78 ? Math.sqrt(v / 0.78) * 0.93 : 0.93 + (v - 0.78) * (ri < 3 ? 0.62 : 0.2),
            r = k * open * over,
            y = (v < 0.8 ? v / 0.8 : 1 - (v - 0.8) * (ri < 3 ? 0.9 : 0)) * up * round * 0.8 - 0.32,
            X = Math.sin(a) * r,
            Z = Math.cos(a) * r;
          // the cup is tilted towards the viewer and fitted into the drawn head
          return [mid[0] + X * rx * 0.93, mid[1] + (y * cl - Z * sl) * ry * 1.02, mid[2] + (y * sl + Z * cl) * ry * 0.95];
        },
        8,
        8,
        (u, v) => {
          const s = Math.abs(u * 2 - 1);
          return mul(mix(mix(mul(c.deep, 0.75), c.p, smooth(v * 1.5)), c.pale, smooth((v - 0.74) * 4) * 0.55 + (s > 0.9 ? 0.1 : 0)), light);
        },
        [mid[0], mid[1] - 0.2 * ry, mid[2]],
        0.42 + 0.045 * ri,
        0.45,
      );
    }
  });
  // the bud in the middle: a rolled leaf
  sheet(
    solid,
    (u, v) => {
      const a = u * TAU * 1.9,
        r = 0.045 + 0.105 * u,
        y = (0.35 + 0.65 * v) * 0.86 - 0.32,
        X = Math.sin(a) * r,
        Z = Math.cos(a) * r;
      return [mid[0] + X * rx, mid[1] + (y * cl - Z * sl) * ry, mid[2] + (y * sl + Z * cl) * ry + 0.01 * h];
    },
    28,
    3,
    (u, v) => mix(c.deep, c.p, 0.3 + 0.8 * v),
    [mid[0], mid[1], mid[2]],
    0.64,
    0.4,
  );
  const w = 0.3;
  leaves(P, o, R, solid, [[-1, 0.34, 0.2, 0.5, w, BLADE], [-1, 0.34, 0.15, 1.1, w, BLADE], [-1, 0.34, 0.15, -0.1, w, BLADE], [1, 0.56, 0.2, 0.5, w, BLADE], [1, 0.56, 0.15, 1.1, w, BLADE], [1, 0.56, 0.15, -0.1, w, BLADE], [1, 0.16, 0.16, 0.6, w, BLADE]], h);
  return { L: [], face: ringFace(H, h, 0.2 * h), size: 0.1 * h };
}

/** Daisy and sunflower: a flat head that looks at the child, as many petals as belong to it, each as long as the drawing is there. */
const growDisc = (kind) => (S, o, R, solid) => {
  const h = S.h,
    sun = kind === 'sunflower',
    free = kind === 'free',
    H = headOf(S, 0.45),
    c = shades(o.color),
    // the middle of the head is its thickest place
    q = S.cells.filter((p) => p[1] > (free ? Math.max(H.y0, 0.42 * h) : H.y0)).reduce((a, b) => (b[2] > a[2] ? b : a), [H.cx, (H.y0 + H.y1) / 2, 0]),
    C = free ? [q[0], q[1], 0.05 * h] : [lerp(q[0], H.cx, 0.6), lerp(q[1], (H.y0 + H.y1) / 2 + 0.02 * h, 0.6), 0.05 * h],
    P = stem(S, o, solid, V(C[0], C[1] - 0.02 * h, -0.05 * h), clamp(S.stemW * 0.36, (sun ? 0.028 : 0.018) * h, (sun ? 0.042 : 0.03) * h)),
    reach = (a) => {
      let l = q[2] * 0.6;
      for (; l < h; l += S.cell * 0.8) if (C[1] + Math.sin(a) * l < H.y0 - 0.01 * h || (free && l > 2.6 * q[2]) || !S.at(C[0] + Math.cos(a) * l, C[1] + Math.sin(a) * l)) break;
      return l;
    },
    K = 72,
    raw = Array.from({ length: K }, (_, i) => reach((i / K) * TAU)),
    mean = raw.slice().sort((a, b) => a - b)[K >> 1],
    // petals reach over the notches of the drawing; where the stem comes in the head stays whole
    far = raw.map((_, i) => clamp(Math.max(...[-3, -2, -1, 0, 1, 2, 3].map((d) => raw[(i + d + K) % K])), 0.82 * mean, 1.6 * mean)),
    at = (a) => far[((Math.round((a / TAU) * K) % K) + K) % K],
    n = sun ? 21 : free ? 10 : 15,
    own = o.petal && widths(o.petal),
    form = sun ? (t) => Math.sin(Math.PI * clamp(0.14 + 0.86 * t) ** 0.95) ** 0.8 : (t) => (t < 0.8 ? 0.5 + 0.5 * Math.sin((t / 0.8) * Math.PI * 0.5) : Math.sqrt(Math.max(0, 1 - ((t - 0.8) / 0.2) ** 2))),
    core = mean * (sun ? 0.45 : 0.3);
  for (const [turn, k, z, cup, shade, b] of [[0.5, 1, -0.02 * h, 0.1, sun ? 0.74 : 0.66, 0], [0, sun ? 0.9 : 0.97, 0.012 * h, 0.2, 1, 0.05], ...(free ? [[0.3, 0.62, 0.04 * h, 0.5, 1.12, 0.1]] : [])])
    for (let i = 0; i < n; i++) {
      const a = ((i + turn) / n) * TAU + (R() - 0.5) * 0.06,
        len = at(a) * k * (0.95 + 0.07 * R()),
        w = Math.sin(Math.PI / n) * mean * (sun ? 0.98 : free ? 1.0 : 0.74) * (k < 0.7 ? 0.7 : 1);
      solid.petal(
        C,
        a,
        len,
        own ? (t) => own(t).map((v) => v * len * 0.55) : (t) => { const v = w * form(t); return [v, v]; },
        cup,
        z,
        (t, s) => mul(sun ? mix(mix([c.p[0] * 0.95, c.p[1] * 0.42, c.p[2] * 0.3], c.p, smooth(t * 1.7 - 0.35)), c.pale, 0.3 * s) : mix(mix(free ? c.deep : mul(c.p, 0.5), c.p, smooth(t * 1.9 - 0.2) * (1 - 0.5 * s * s)), c.pale, free ? smooth((t - 0.6) * 2) * 0.6 : 0), shade),
        0.42 + b + 0.004 * i,
        1.35,
        0,
        0.6,
        R(),
        0.22,
      );
    }
  const gold = lin(sun ? 0x6a3a18 : o.heart || 0xffb91e),
    dark = lin(sun ? 0x3a1e0c : 0xd97f12),
    rim = lin(sun ? 0xd98a1c : 0xffcf3a),
    seeds = sun ? 88 : 46;
  solid.ball(C[0], C[1], C[2] + 0.02 * h, core, dark, 0.5, 0, 0.32, 16);
  for (let i = 0; i < seeds; i++) {
    const f = Math.sqrt((i + 0.5) / seeds),
      a = i * GA;
    solid.ball(C[0] + Math.cos(a) * f * core * 0.97, C[1] + Math.sin(a) * f * core * 0.97, C[2] + 0.02 * h + Math.sqrt(1 - f * f * 0.9) * core * 0.32, core * (sun ? 0.075 : 0.11), f > 0.74 && sun ? rim : mix(gold, dark, sun ? (i % 3) * 0.3 : 0.3 * (1 - f)), 0.52 + 0.1 * f, 0, 1, 5);
  }
  leaves(P, o, R, solid, sun ? [[-1, 0.52, 0.27, 0.3, 0.36, HEARTLEAF], [1, 0.36, 0.3, 0.35, 0.36, HEARTLEAF], [-1, 0.2, 0.25, 0.4, 0.36, HEARTLEAF]] : [[-1, 0.03, 0.26, 0.75, 0.2, BLADE], [1, 0.04, 0.28, 0.7, 0.2, BLADE], [-1, 0.3, 0.17, 0.75, 0.2, BLADE], [1, 0.5, 0.14, 0.8, 0.2, BLADE]], h);
  return { L: [], face: Array.from({ length: 10 }, (_, i) => [C[0] + Math.cos(i * GA) * mean * 0.72, C[1] + Math.sin(i * GA) * mean * 0.72, 0.1 * h]), size: 0.1 * h };
};

function growBell(S, o, R, solid) {
  const h = S.h,
    c = shades(o.color),
    // every big closed line of the child is a bell; without one the whole head is
    box = (l) => {
      const X = l.map((p) => p[0] - S.foot),
        Y = l.map((p) => p[1] - S.ground);
      return { x0: Math.min(...X), x1: Math.max(...X), y0: Math.min(...Y), y1: Math.max(...Y) };
    };
  let B = (o.lines || []).filter((l) => l.length > 5).map(box).filter((b) => b.x1 - b.x0 > 0.13 * h && b.y1 - b.y0 > 0.13 * h).sort((a, b) => (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0)).slice(0, 5);
  if (B.length > 1) B = B.filter((b) => (b.x1 - b.x0) * (b.y1 - b.y0) > 0.3 * (B[0].x1 - B[0].x0) * (B[0].y1 - B[0].y0));
  if (!B.length || (B.length === 1 && (B[0].y1 - B[0].y0) > 0.75 * h)) {
    const H = headOf(S, 0.45);
    B = [-1, 1].map((s) => ({ x0: H.cx + s * H.wide * 0.55 - H.wide * 0.42, x1: H.cx + s * H.wide * 0.55 + H.wide * 0.42, y0: H.y0, y1: H.y0 + (H.y1 - H.y0) * 0.7 }));
  }
  const high = Math.max(...B.map((b) => b.y1)),
    one = B.length === 1,
    mean = B.reduce((a, b) => a + (b.x0 + b.x1) / 2, 0) / B.length,
    top = V(one ? mean - (B[0].x1 - B[0].x0) * 0.8 : S.row(S.h * 0.98).c * 0.5 + mean * 0.5, high + 0.13 * h, -0.02 * h),
    thick = 0.017 * h,
    P = stem({ ...S, stem: Math.min(S.stem, high * 0.5) }, o, solid, top, thick * 1.2),
    green = lin(o.stemC || 0x4b9a3c),
    face = [];
  B.forEach((b, bi) => {
    const cx = (b.x0 + b.x1) / 2,
      wide = (b.x1 - b.x0) / 2,
      tall = b.y1 - b.y0,
      zz = 0.06 * h + 0.01 * h * bi,
      s = Math.sign(cx - top.x) || 1,
      A = P[Math.min(14, 12 + (bi >> 1 ? -2 : 2))],
      born = 0.4 + 0.03 * bi;
    solid.tube(
      Array.from({ length: 11 }, (_, i) => {
        const t = i / 10,
          x = lerp(A[0], cx, Math.sin((t * Math.PI) / 2) ** 0.9),
          y = lerp(A[1], b.y1 - 0.02 * tall, t ** 2.6) + Math.sin(t * Math.PI) * 0.05 * h;
        return [x, y, lerp(A[2], zz, t), thick * (0.95 - 0.25 * t), 0.36 + 0.06 * t];
      }),
      6,
      (f) => mix(mul(green, 0.6), green, 0.5 + 0.4 * f),
      2,
    );
    void s;
    const C = [cx, b.y1, zz],
      prof = (t) => (t < 0.25 ? 0.62 * Math.sqrt(t / 0.25) : t < 0.7 ? 0.62 + 0.1 * ((t - 0.25) / 0.45) : 0.72 + 0.28 * ((t - 0.7) / 0.3) ** 1.6);
    sheet(
      solid,
      (u, v) => {
        const a = u * TAU,
          lobe = 0.5 + 0.5 * Math.cos(a * 5),
          end = 0.82 + 0.18 * lobe ** 0.8,
          t = v * end,
          r = wide * prof(t) * (1 + 0.07 * lobe * smooth((v - 0.6) / 0.4)) * (1 - 0.035 * Math.cos(a * 5 + Math.PI) * v);
        return [cx + Math.sin(a) * r, b.y1 - tall * t, zz + Math.cos(a) * r * 0.95 + 0.1 * tall * t];
      },
      40,
      9,
      (u, v) => mix(mix(c.p, c.deep, 0.55 * (1 - v)), c.pale, 0.45 * smooth((v - 0.45) * 1.8) * (0.55 + 0.45 * Math.cos(u * TAU * 5))),
      C,
      born,
      0.8,
    );
    // green collar and the golden clapper
    for (let i = 0; i < 5; i++) solid.petal([cx, b.y1 + 0.01 * tall, zz + 0.06 * tall], -Math.PI / 2 + (i - 2) * 0.72, 0.34 * tall, BLADE(0.05 * tall), 0.25, wide * 0.32, () => green, born, 0.6, 2, 0.7);
    solid.ball(cx, b.y0 + 0.1 * tall, zz + 0.18 * tall, 0.075 * tall, lin(0xffd23c), born + 0.12, 0, 1, 9);
    face.push([cx, b.y0 + 0.4 * tall, zz + wide], [cx + 0.3 * wide, b.y0 + 0.5 * tall, zz + wide * 0.9]);
  });
  leaves(P, o, R, solid, [[-1, 0.04, 0.3, 0.95, 0.16, BLADE], [1, 0.05, 0.28, 0.9, 0.16, BLADE], [1, 0.3, 0.2, 0.7, 0.2, BLADE], [-1, 0.44, 0.17, 0.7, 0.2, BLADE]], h);
  return { L: [], face, size: 0.1 * h };
}

/** With the free pencil: one round head, or several when the child has drawn several side by side. */
function growAny(S, o, R, solid) {
  const up = S.cells.filter((c) => c[1] > 0.35 * S.h).sort((a, b) => b[2] - a[2]),
    heads = [];
  for (const c of up) {
    if (c[2] < 0.55 * up[0][2]) break;
    if (heads.every((q) => Math.hypot(q[0] - c[0], q[1] - c[1]) > 1.25 * (q[2] + c[2]))) heads.push(c);
  }
  const X = heads.map((q) => q[0]);
  return (heads.length > 1 && Math.max(...X) - Math.min(...X) > 0.35 * S.w && heads.length < 7 ? growFlower : growDisc('free'))(S, o, R, solid);
}
/** want -> how it grows; a tree drawn with the free pencil is `leafy` too. */
export const GROW = { leafy: growLeafy, any: growAny, round: growLeafy, heart: growLeafy, bush: growLeafy, fir: growFir, palm: growPalm, willow: growWillow, tulip: growTulip, rose: growRose, daisy: growDisc('daisy'), sunflower: growDisc('sunflower'), bell: growBell };
