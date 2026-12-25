// Natural kinds of trees. Each kind is a way to set the branches (tiers, droop, gaps, tip) and a branch shape of its own, in three
// makes: needles for the room and the forest, crystals for the ice garden, sewn felt for the toy table. Botany behind the numbers:
//   nord    Nordmann fir: level whorls, flat fans of broad glossy needles that part on top, light new shoots
//   spruce  Norway spruce: branches sweep down and lift their ends, twigs hang from them like a comb, long brown hanging cones
//   pine    Scots pine: few rising branches, bare inside, long needles in tufts at the ends, orange bark, small round cones
//   blue    Blue spruce: stout, stiff whorls, twigs never hang, needles stand all round the twig, waxy silver blue, palest on new shoots
//   snowy   a fir under fresh snow: branches bow under white pads, green shows below
//   larch   European larch in autumn: open crown, thin hanging twigs with golden rosettes, small upright cones
// Nothing here makes a new shader: every branch is drawn with the branch material of the place.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const SPECIES = ['nord', 'spruce', 'pine', 'blue', 'snowy', 'larch'];
export const SPNAME = { nord: 'Nordmann fir', spruce: 'Spruce with cones', pine: 'Pine with long needles', blue: 'Blue spruce', snowy: 'Snowy fir', larch: 'Golden larch' };
const TAU = Math.PI * 2, GA = 2.399963;
const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// dip(f): how far the branch lies below its straight line at the share f of its length. tilt: [at the foot, added towards the tip]
// gap: height between two whorls; n: branches in a whorl; fill: short branches between the whorls [share of n, reach]
const KIND = {
  nord: { dip: (f) => .24 * f * f - .15 * f ** 3, tilt: [-.05, .75], gap: .33, n: 9, fill: [.7, .74], lead: [.3, 3], bark: 0x7d6a5c },
  spruce: { dip: (f) => .62 * f - .5 * f * f, tilt: [.0, .8], gap: .4, n: 9, fill: [.55, .7], lead: [.34, 3], bark: 0x8a4f34 },
  pine: { dip: (f) => .12 * f - .34 * f * f, tilt: [.16, .7], gap: .46, n: 7, fill: [.6, .66], lead: [.26, 3], bark: 0xc8713a },
  blue: { dip: (f) => .05 * f * f, tilt: [.1, .8], gap: .3, n: 9, fill: [.8, .78], lead: [.3, 4], bark: 0x77655c },
  snowy: { dip: (f) => .34 * f * f, tilt: [.06, .7], gap: .34, n: 9, fill: [.6, .76], lead: [.26, 3], bark: 0x5d4334 },
  larch: { dip: (f) => .56 * f - .5 * f * f, tilt: [.04, .85], gap: .46, n: 7, fill: [.35, .6], lead: [.36, 2], bark: 0x8d6f5e },
};

// ---------- needles: one thin triangle each, plain numbers only, so a kind is built in a few milliseconds
const NOM = [.42, .85, 1.45], sizeOf = (len) => len < .6 ? 0 : len < 1.12 ? 1 : 2; // three branch sizes, so needles stay the same size on a thin and on a wide tree
const pot = () => ({ p: [], n: [], c: [] });
function needle(o, x, y, z, dx, dy, dz, len, w, a, b, R) {
  const l = 1 / Math.hypot(dx, dy, dz); dx *= l; dy *= l; dz *= l; let ex = R() - .5, ey = R() - .5, ez = R() - .5, sx = dy * ez - dz * ey, sy = dz * ex - dx * ez, sz = dx * ey - dy * ex; const m = w / (Math.hypot(sx, sy, sz) || 1); sx *= m; sy *= m; sz *= m;
  let nx = dx * .55, ny = dy * .55 + .75, nz = dz * .55; const q = 1 / Math.hypot(nx, ny, nz); nx *= q; ny *= q; nz *= q;
  o.p.push(x - sx, y - sy, z - sz, x + sx, y + sy, z + sz, x + dx * len, y + dy * len, z + dz * len); o.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz); o.c.push(a[0], a[1], a[2], a[0], a[1], a[2], b[0], b[1], b[2]);
}
function stick(o, a, b, w, col) { // a thin three-sided bit of wood
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, h = Math.hypot(dx, dz) || 1e-3, s = [-dz / h, 0, dx / h], t = [-dx * dy / l / h, h / l, -dz * dy / l / h], P = [0, 1, 2].map((i) => { const g = Math.PI / 2 + i * TAU / 3; return [0, 1, 2].map((k) => s[k] * Math.cos(g) + t[k] * Math.sin(g)); });
  for (let i = 0; i < 3; i++) { const q = P[i], r = P[(i + 1) % 3]; for (const [e, d, f] of [[a, q, 1], [a, r, 1], [b, r, .6], [a, q, 1], [b, r, .6], [b, q, .6]]) { o.p.push(e[0] + d[0] * w * f, e[1] + d[1] * w * f, e[2] + d[2] * w * f); o.n.push(d[0], d[1], d[2]); o.c.push(...col); } }
}
// a twig: n needles round a line. lie: 1 = combed flat, 0 = all round. fresh: how light the new end is
function twig(o, x, y, z, dx, dy, dz, len, n, q, R) {
  const h = Math.hypot(dx, dz) || 1e-3, sx = -dz / h, sz = dx / h, ux = -dx * dy / h, uy = h, uz = -dz * dy / h;
  for (let i = 0; i < n; i++) {
    const f = (i + R() * .6) / n, a = i * GA + R() * .8, c = Math.cos(a) * q.out, s = Math.sin(a) * q.out * (1 - q.lie * .55) + q.lie * .22, k = q.nl * (1 - .35 * f) * (.85 + R() * .3), y1 = y + dy * f * len - (q.sag || 0) * f * f * len;
    const t = mix(q.old, q.tip, clamp(f * 1.3 - .3) ** 1.5 * q.fresh), g = .95 + R() * .5, b = .32 + R() * .2;
    needle(o, x + dx * f * len, y1, z + dz * f * len, dx * q.fwd + sx * c + ux * s, dy * q.fwd + uy * s, dz * q.fwd + sz * c + uz * s, k, q.nw, [q.old[0] * b, q.old[1] * b, q.old[2] * b], [t[0] * g, t[1] * g, t[2] * g], R);
  }
}
function pad(o, a, b, w, hgt, col, R) { // snow lying on a branch from a to b: a soft low cushion, open below
  const N = 6, K = 4, V = [], dx = b[0] - a[0], dz = b[2] - a[2], h = Math.hypot(dx, dz) || 1e-3, s = [-dz / h, dx / h];
  for (let i = 0; i <= N; i++) { const f = i / N, e = Math.sqrt(Math.max(0, 1 - Math.abs(2 * f - 1) ** 2.4)) * (.72 + R() * .5); for (let j = 0; j <= K; j++) { const g = j / K * Math.PI, c = Math.cos(g), t = Math.sin(g); V.push([lerp(a[0], b[0], f) + s[0] * c * w * e, lerp(a[1], b[1], f) + t * hgt * e - (1 - t) * hgt * .5, lerp(a[2], b[2], f) + s[1] * c * w * e, s[0] * c, .35 + t, s[1] * c, .62 + .38 * t]); } }
  const put = (v) => { o.p.push(v[0], v[1], v[2]); const l = 1 / Math.hypot(v[3], v[4], v[5]); o.n.push(v[3] * l, v[4] * l, v[5] * l); o.c.push(col[0] * v[6], col[1] * v[6], col[2] * (v[6] * .85 + .15)); };
  for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const q = i * (K + 1) + j, A = V[q], B = V[q + 1], C = V[q + K + 1], D = V[q + K + 2]; for (const v of [A, C, B, B, C, D]) put(v); }
}
function done(o, L) { const g = new THREE.BufferGeometry(), k = 1 / L; for (let i = 0; i < o.p.length; i++) o.p[i] *= k; g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); return g; }

const WOOD = lin(0x6b4a34).map((v) => v * .5), NEEDLES = {
  nord(L, dip, R) {
    const o = pot(), q = { nl: .078, nw: .0095, out: .95, lie: .8, fwd: .55, old: lin(0x0f7048), tip: lin(0x9fe68a), fresh: .72 }, Y = (t) => -dip(t) * L, T = Math.round(3 + 8.5 * L);
    twig(o, 0, 0, 0, 1, 0, 0, .01, 0, q, R); for (let i = 0, n = Math.round(46 * L); i < n; i++) { const t = .15 + .85 * i / n; twig(o, t * L, Y(t), 0, 1, 0, 0, .02, 1, q, R); }
    for (let i = 0; i < T; i++) for (const s of [-1, 1]) { const t = .14 + .8 * (i + (s > 0 ? .5 : 0)) / T, len = (.46 * (1 - t) ** .8 * Math.min(1, t * 3.4) + .05) * L + .035; twig(o, t * L, Y(t), 0, .68, .1, s * .73, len, Math.round(4 + len / .0135), q, R); }
    twig(o, .9 * L, Y(.9), 0, .97, .2, 0, .1 * L + .04, 14, { ...q, fresh: 1 }, R); return done(o, L);
  },
  spruce(L, dip, R) {
    const o = pot(), q = { nl: .05, nw: .0062, out: .8, lie: .15, fwd: .8, old: lin(0x3f9640), tip: lin(0xc4e07a), fresh: .7 }, Y = (t) => -dip(t) * L, T = Math.round(5 + 17 * L);
    for (let i = 0; i < 5; i++) stick(o, [i / 5 * L, Y(i / 5), 0], [(i + 1) / 5 * L, Y((i + 1) / 5), 0], .011 * (1.2 - i / 6), WOOD);
    for (let i = 0, n = Math.round(52 * L); i < n; i++) { const t = .2 + .8 * i / n; twig(o, t * L, Y(t), 0, 1, 0, 0, .02, 1, q, R); }
    for (let i = 0; i < T; i++) { const t = .16 + .78 * i / T, s = i % 2 ? 1 : -1, len = (.07 + .1 * Math.sin(Math.min(1, t * 1.2) * Math.PI)) * (.6 + .5 * L) * (.7 + R() * .6), out = .14 + .2 * L; // out to the side first, then straight down: the comb
      const x = t * L, z = s * out * (1 - t * .7), y = Y(t) - .02; twig(o, x, Y(t), 0, .5, .02, s * .86, out * (1 - t * .7) / .86 + .04, Math.round(6 + out * 48 * (1 - t * .7)), q, R); twig(o, x + .05, y, z, .16, -.98, s * .1, len, Math.round(5 + len / .0115), q, R); twig(o, x + .02, Y(t) - .01, z * .45, .12, -.99, 0, len * .8, Math.round(3 + len / .018), q, R); }
    twig(o, .9 * L, Y(.9), 0, .95, .3, 0, .1 * L + .05, 16, { ...q, fresh: 1 }, R); return done(o, L);
  },
  pine(L, dip, R) {
    const o = pot(), old = lin(0x3f9a68), tip = lin(0xa9dd7c), Y = (t) => -dip(t) * L, tuft = (x, y, z, dx, dy, dz, n, k) => { const l = 1 / Math.hypot(dx, dy, dz); dx *= l; dy *= l; dz *= l;
      for (let i = 0; i < n; i++) { const c = 1 - 1.25 * (i + .5) / n, s = Math.sqrt(Math.max(0, 1 - c * c)), a = i * GA, h = Math.hypot(dx, dz) || 1e-3, ex = -dz / h, ez = dx / h, ux = -dx * dy / h, uy = h, uz = -dz * dy / h, C = Math.cos(a) * s, S = Math.sin(a) * s, g = .8 + R() * .55, t = mix(old, tip, .25 + .5 * R() * c), b = .34 + R() * .16, j = (R() - .5) * .07; needle(o, x + dx * j, y + dy * j, z + dz * j, dx * c + ex * C + ux * S, dy * c + uy * S + .12, dz * c + ez * C + uz * S, k * (.85 + R() * .3), .0068, old.map((v) => v * b), t.map((v) => v * g), R); }
      stick(o, [x, y, z], [x + dx * k * .55, y + dy * k * .55 + .02, z + dz * k * .55], .008, lin(0xe8c48a).map((v) => v * .45)); };
    for (let i = 0; i < 5; i++) stick(o, [i / 5 * L, Y(i / 5), 0], [(i + 1) / 5 * L, Y((i + 1) / 5), 0], .018 * (1.25 - i / 6), lin(0xa8683c).map((v) => v * .5));
    const k = .165 + .04 * L; tuft(L * .95, Y(.95), 0, 1, .45, 0, 70, k); const m = Math.round(1 + 2.6 * L);
    for (let i = 0; i < m; i++) for (const s of [-1, 1]) { const t = .34 + .56 * (i + (s > 0 ? .45 : 0)) / m, len = (.36 * (1 - t) + .1) * L + .03, x = t * L + len * .62, y = Y(t) + len * .2, z = s * len * .78; stick(o, [t * L, Y(t), 0], [x, y, z], .009, lin(0xa8683c).map((v) => v * .45)); tuft(x, y, z, .7, .55, s * .55, 58, k * .92); }
    return done(o, L);
  },
  blue(L, dip, R) {
    const o = pot(), q = { nl: .06, nw: .0082, out: 1.1, lie: 0, fwd: .5, old: lin(0x5d9fc0), tip: lin(0xe4f6ff), fresh: .8 }, Y = (t) => -dip(t) * L, T = Math.round(2 + 5.6 * L);
    for (let i = 0, n = Math.round(120 * L); i < n; i++) { const t = .18 + .82 * i / n; twig(o, t * L, Y(t), 0, 1, 0, 0, .02, 1, q, R); }
    for (let i = 0; i < T; i++) for (const s of [-1, 1]) { const t = .16 + .7 * (i + (s > 0 ? .5 : 0)) / T, len = (.4 * (1 - t) + .1) * L + .03; twig(o, t * L, Y(t), 0, .74, .1, s * .66, len, Math.round(5 + len / .0105), q, R); if (i % 2 === (s > 0 ? 0 : 1)) twig(o, t * L, Y(t), 0, .72, .62, s * .22, len * .72, Math.round(4 + len / .0125), q, R); }
    twig(o, .88 * L, Y(.88), 0, 1, .06, 0, .12 * L + .03, 30, { ...q, fresh: 1 }, R); return done(o, L);
  },
  snowy(L, dip, R) {
    const o = pot(), q = { nl: .07, nw: .0085, out: .9, lie: .2, fwd: .6, old: lin(0x2a8a5e), tip: lin(0xd2f0e4), fresh: .45, sag: .12 }, Y = (t) => -dip(t) * L, T = Math.round(2 + 5.5 * L), white = [.44, .46, .5];
    for (let i = 0; i < T; i++) for (const s of [-1, 1]) { const t = .16 + .74 * (i + (s > 0 ? .5 : 0)) / T, len = (.42 * (1 - t) + .07) * L + .03, x = t * L; twig(o, x, Y(t), 0, .7, -.05, s * .7, len, Math.round(6 + len / .0095), q, R); if (len > .06) pad(o, [x + len * .1, Y(t) + .014, s * len * .1], [x + len * .5, Y(t) - .03 * len, s * len * .5], .022 + .012 * L, .034 + .012 * L, white, R); }
    pad(o, [.12 * L, Y(.12) + .012, 0], [.9 * L, Y(.9) + .014, 0], .03 + .014 * L, .042 + .014 * L, white, R); twig(o, .85 * L, Y(.85), 0, 1, -.3, 0, .15 * L + .03, 22, q, R); return done(o, L);
  },
  larch(L, dip, R) {
    const o = pot(), old = lin(0xeeac28), tip = lin(0xffee8a), Y = (t) => -dip(t) * L, straw = lin(0x9a6a3c).map((v) => v * .5), tuft = (x, y, z) => { for (let i = 0; i < 9; i++) { const a = i * GA + R(), c = R() * 1.5 - .5, g = .85 + R() * .5, t = mix(old, tip, R()); needle(o, x, y, z, Math.cos(a), c, Math.sin(a), .042 + R() * .016, .0078, old.map((v) => v * .5), t.map((v) => v * g), R); } };
    for (let i = 0; i < 5; i++) stick(o, [i / 5 * L, Y(i / 5), 0], [(i + 1) / 5 * L, Y((i + 1) / 5), 0], .012 * (1.25 - i / 6), straw);
    for (let i = 0, n = Math.round(4 + 15 * L); i <= n; i++) { const t = .22 + .78 * i / n; tuft(t * L, Y(t), (R() - .5) * .02); }
    const T = Math.round(3 + 8 * L); for (let i = 0; i < T; i++) { const t = .2 + .74 * i / T, s = i % 2 ? 1 : -1, len = (.1 + .15 * Math.sin(t * Math.PI)) * (.55 + .5 * L) * (.7 + R() * .6), a = [t * L, Y(t), 0], b = [t * L + len * .4, Y(t) - len * .12, s * len * .7], c = [b[0] + len * .14, b[1] - len * .7, b[2] + s * len * .16]; stick(o, a, b, .006, straw); stick(o, b, c, .005, straw); for (let k = 1; k <= 4; k++) tuft(...mix(a, b, k / 4)); const m = Math.round(2 + len / .045); for (let k = 1; k <= m; k++) tuft(...mix(b, c, k / m)); }
    return done(o, L);
  },
};
// cones sit a little apart from the branch geometry: they keep their size and their colour when the needles are painted
function cone(r, len, up, cols) { // origin at the stalk; pushed out to x = 1, where the branch shader is at its brightest
  const o = pot(), A = 8, B = 7, c0 = lin(cols[0]).map((v) => v * .45), c1 = lin(cols[1]).map((v) => v * .45), P = (i, j, e) => { const f = j / B, w = r * Math.sin(Math.PI * Math.min(1, f * .94 + .06)) ** .7 * e, a = (i + (j % 2) * .5) / A * TAU; return [1 + Math.cos(a) * w, (up ? 1 : -1) * f * len, Math.sin(a) * w, Math.cos(a), .35, Math.sin(a)]; };
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = P(i, j, .78), b = P(i + 1, j, .78), c = P(i + (j % 2 ? 1 : 0) + (j % 2 ? 0 : 0), j + 1, 1.12); for (const [v, k] of [[a, c0], [c, c1], [b, c0]]) { o.p.push(v[0], v[1], v[2]); o.n.push(v[3], v[4], v[5]); o.c.push(...k); } const d = P(i + (j % 2 ? 1 : 0) - 1, j + 1, 1.12); for (const [v, k] of [[a, c0], [d, c1], [c, c1]]) { o.p.push(v[0], v[1], v[2]); o.n.push(v[3], v[4], v[5]); o.c.push(...k); } }
  return done(o, 1);
}

// ---------- crystals: the same branches cut from ice
function shard(o, x, y, z, dx, dy, dz, len, w) { const l = 1 / Math.hypot(dx, dy, dz); dx *= l; dy *= l; dz *= l; const h = Math.hypot(dx, dz), s = h < .05 ? [1, 0, 0] : [-dz / h, 0, dx / h], u = h < .05 ? [0, 0, 1] : [-dx * dy / h, h, -dz * dy / h], P = [0, 1, 2].map((i) => { const g = Math.PI / 2 + i * TAU / 3, c = Math.cos(g) * w, t = Math.sin(g) * w; return [x + dx * len * .38 + s[0] * c + u[0] * t, y + dy * len * .38 + s[1] * c + u[1] * t, z + dz * len * .38 + s[2] * c + u[2] * t]; }), A = [x, y, z], B = [x + dx * len, y + dy * len, z + dz * len];
  for (let i = 0; i < 3; i++) { const p = P[i], q = P[(i + 1) % 3]; o.push(...A, ...q, ...p, ...B, ...p, ...q); } }
const iced = (o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); g.computeVertexNormals(); return g; };
const ICE = {
  nord(dip) { const o = [], Y = (t) => -dip(t); shard(o, 0, 0, 0, 1, -dip(1), 0, 1, .07); for (const [t, l] of [[.14, .46], [.34, .42], [.54, .32], [.72, .22]]) for (const s of [-1, 1]) shard(o, t, Y(t), 0, .72, .04, s * .7, l, .06); return iced(o); },
  spruce(dip) { const o = [], Y = (t) => -dip(t); shard(o, 0, 0, 0, .6, -dip(.6), 0, .64, .06); shard(o, .5, Y(.5), 0, .5, Y(1) - Y(.5), 0, .5, .055); for (const [t, l, z] of [[.2, .22, .1], [.32, .3, -.12], [.45, .34, .12], [.57, .32, -.1], [.69, .27, .08], [.8, .22, -.06], [.9, .15, .03]]) shard(o, t, Y(t) + .02, z, .06, -1, z * .5, l, .036); return iced(o); },
  pine(dip) { const o = [], Y = (t) => -dip(t), gem = new THREE.IcosahedronGeometry(1).attributes.position.array; shard(o, 0, 0, 0, 1, Y(1), 0, .86, .03); shard(o, .2, Y(.2), 0, .3, .05, .2, .4, .022); shard(o, .18, Y(.18), 0, .26, .05, -.22, .38, .022); for (const [x, y, z, k] of [[.83, Y(.83) + .02, 0, .165], [.53, Y(.53) + .05, .23, .13], [.46, Y(.46) + .05, -.23, .13]]) for (let i = 0; i < gem.length; i += 3) o.push(x + gem[i] * k, y + gem[i + 1] * k, z + gem[i + 2] * k); return iced(o); }, // the tufts become cut stones: thin spikes looked like flat hands
  blue(dip) { const o = [], Y = (t) => -dip(t); shard(o, 0, 0, 0, 1, Y(1), 0, 1, .1); for (const [t, l] of [[.18, .5], [.45, .4]]) for (const s of [-1, 1]) shard(o, t, Y(t), 0, .74, .12, s * .64, l, .085); shard(o, .3, 0, 0, .75, .6, 0, .34, .07); shard(o, .6, 0, 0, .8, .55, 0, .26, .06); return iced(o); },
  snowy(dip) { const o = [], Y = (t) => -dip(t); shard(o, 0, 0, 0, .55, Y(.55), 0, .6, .09); shard(o, .45, Y(.45), 0, .55, Y(1) - Y(.45), 0, .6, .08); for (const [t, l] of [[.2, .44], [.45, .36], [.68, .24]]) for (const s of [-1, 1]) shard(o, t, Y(t), 0, .7, -.1, s * .7, l, .075); return iced(o); },
  larch(dip) { const o = [], Y = (t) => -dip(t); shard(o, 0, 0, 0, .6, Y(.6), 0, .64, .022); shard(o, .5, Y(.5), 0, .5, Y(1) - Y(.5), 0, .52, .02); for (const [x, z, d] of [[.3, .1, .1], [.42, -.13, .2], [.55, .14, .14], [.66, -.1, .24], [.78, .07, .1], [.88, -.04, .16], [.98, 0, .0]]) shard(o, x, Y(x) - d + .1, z, 0, -1, 0, .19, .062); return iced(o); },
};
const ICECOL = { nord: [0x12a08c, 0x7ff0d0], spruce: [0x2fb45c, 0xc9f590], pine: [0x4fc7b4, 0xf2ffd0], blue: [0x2f7cf0, 0xb7dcff], snowy: [0xbfe0ff, 0xffffff], larch: [0xffb32e, 0xfff0a0] };

// ---------- felt: cut, stuffed and sewn
const ball = new Map(), blob = (a, b) => { const k = a + '/' + b; if (!ball.has(k)) ball.set(k, new THREE.SphereGeometry(1, a, b)); return ball.get(k).clone(); };
const lobe = (x, y, z, dx, dy, dz, len, hy, hz, a = 12, b = 5) => { const g = blob(a, b), m = new THREE.Matrix4(), v = new THREE.Vector3(dx, dy, dz).normalize(), s = Math.abs(v.y) > .95 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(-v.z, 0, v.x).normalize(), u = new THREE.Vector3().crossVectors(s, v); g.scale(len / 2, hy, hz); g.translate(len / 2, 0, 0); m.makeBasis(v, u, s); m.setPosition(x, y, z); g.applyMatrix4(m); return g; };
const FELT = {
  nord: (dip) => [['b', mergeGeometries([lobe(0, 0, 0, 1, -dip(1), 0, 1, .07, .12), ...[[.12, .5], [.36, .44], [.6, .3]].flatMap(([t, l]) => [-1, 1].map((s) => lobe(t, -dip(t), 0, .66, .06, s * .75, l, .055, .1)))])]],
  spruce: (dip) => [['b', mergeGeometries([lobe(0, .02, 0, .7, -dip(.7), 0, .75, .06, .12), lobe(.55, -dip(.55), 0, .45, dip(.55) - dip(1), 0, .47, .055, .09), ...[[.2, .26, .1], [.34, .32, -.12], [.48, .34, .11], [.62, .3, -.1], [.75, .25, .08], [.87, .18, -.03]].map(([t, l, z]) => lobe(t, -dip(t) + .04, z, .05, -1, 0, l, .055, .055, 9, 7))])]],
  pine: (dip) => [['b', mergeGeometries([[.84, 0, .19], [.56, .23, .15], [.5, -.23, .15]].map(([t, z, r]) => { const g = blob(15, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = r * (1 + .13 * Math.sin(p.getX(i) * 13) * Math.sin(p.getY(i) * 12 + 1) * Math.sin(p.getZ(i) * 13 + 2)); p.setXYZ(i, t + p.getX(i) * k, -dip(t) + .03 + p.getY(i) * k, z + p.getZ(i) * k); } g.computeVertexNormals(); return g; }))], ['x', mergeGeometries([lobe(0, 0, 0, .85, -dip(.85), 0, .85, .025, .025, 7, 6), lobe(.28, -dip(.28), 0, .28, .04, .23, .34, .018, .018, 6, 5), lobe(.24, -dip(.24), 0, .26, .04, -.23, .34, .018, .018, 6, 5)]), 0x9a5a30]],
  blue: (dip) => [['b', mergeGeometries([lobe(0, 0, 0, 1, -dip(1), 0, 1, .11, .12), ...[[.1, .56], [.42, .44]].flatMap(([t, l]) => [-1, 1].map((s) => lobe(t, 0, 0, .76, .08, s * .62, l, .09, .1))), lobe(.38, .03, 0, .8, .45, 0, .4, .075, .08)])]],
  snowy: (dip) => [['b', mergeGeometries([lobe(0, 0, 0, .6, -dip(.6), 0, .66, .08, .2, 10, 5), lobe(.45, -dip(.45), 0, .55, dip(.45) - dip(1), 0, .62, .07, .17, 10, 5), ...[-1, 1].flatMap((s) => [lobe(.2, -.02, 0, .66, -.12, s * .7, .5, .06, .11, 10, 5), lobe(.5, -dip(.5), 0, .66, -.2, s * .7, .36, .055, .1, 10, 5)])])], ['w', mergeGeometries([lobe(.05, .055, 0, .6, -dip(.62), 0, .62, .07, .17), lobe(.48, -dip(.48) + .055, 0, .5, dip(.48) - dip(.98), 0, .56, .06, .14), ...[-1, 1].map((s) => lobe(.24, .02, s * .04, .66, -.14, s * .7, .38, .05, .08, 8, 5))])]],
  larch: (dip) => [['b', mergeGeometries([[.3, .1, .06], [.4, -.14, .14], [.5, .02, -.02], [.55, .17, .13], [.66, -.12, .2], [.74, .02, -.02], [.8, .12, .1], [.9, -.05, .12], [1, 0, -.01]].map(([t, z, d]) => { const g = blob(8, 6); g.scale(.062, .062, .062); g.translate(t, -dip(t) - d, z); return g; }))], ['x', mergeGeometries([lobe(0, 0, 0, .6, -dip(.6), 0, .66, .02, .02, 6, 5), lobe(.55, -dip(.55), 0, .45, dip(.55) - dip(1), 0, .46, .017, .017, 6, 5)]), 0x9a6a3c]],
};
const FELTCOL = { nord: [0x176f49, 0x2c9a62, 0x1f8456], spruce: [0x4f9440, 0x6fae4c, 0x3f7f3a], pine: [0x4fa36c, 0x79bd6a, 0x3a8f62], blue: [0x6fa9cf, 0x9ccbe6, 0x588fbd], snowy: [0x2b8a5f, 0x38a071, 0x1f7650], larch: [0xf0a92a, 0xffc94a, 0xe08f1c] };

// ================= one place's kinds. mat: the branch material of the place, wood(colour): a trunk material like the place's own
export function speciesKit({ mat, make, wood, shade }) {
  const had = new Map(), GEO = new Map(), geo = (key, f) => { if (!GEO.has(key)) GEO.set(key, f()); return GEO.get(key); };
  const M = new THREE.Matrix4(), v = new THREE.Vector3(), real = make === 'needles';
  function kindOf(name) {
    if (!Object.prototype.hasOwnProperty.call(KIND, name || '')) return null; if (had.has(name)) return had.get(name);
    const K = KIND[name], me = { name, dip: K.dip, bark: wood(make === 'ice' ? 0xb7d9f2 : K.bark), snowy: name === "snowy", plant, meshes, pose }; had.set(name, me); return me;

    // where the branches stand. u is the height of a branch's tip, so the tips draw the child's outline
    function plant(T, d, reach) {
      const R = rng(31 + name.length * 7), list = [], den = [real ? .62 : .38, 1, 1.4][d] || 1, gap = K.gap / Math.sqrt(den) * (make === 'felt' ? 1.12 : make === 'ice' ? 1.16 : 1), N = K.n * Math.sqrt(den) * (make === 'felt' ? .85 : make === 'ice' ? .88 : 1);
      const add = (u, a, f, min) => { u = clamp(u, 0, .985); const r = T.r(u), b = { u, f, a, len: 0, tilt: min ? (f > .1 ? 1.05 : 1.42) : K.tilt[0] + K.tilt[1] * u ** 3 * (1 - .75 * clamp(r / .9)) + (R() - .5) * .12, k: R(), min }; b.len = reach(b, null); b.v = real ? sizeOf(b.len) : 0; list.push(b); };
      let u = { spruce: .04, larch: .06 }[name] || .015, turn = 0; for (let t = 0; t < 90 && u < .965; t++) {
        const e = gap * .34 / T.h; let best = u; for (let k = -3; k <= 3; k++) { const q = clamp(u + k / 3 * e, 0, .97); if (T.r(q) > T.r(best) + .012) best = q; } // a whorl goes to the widest place near by: humps the child drew stay humps
        const r = T.r(best), slope = (T.r(Math.min(1, best + .02)) - T.r(Math.max(0, best - .02))) * 25 / T.h, step = gap * (.42 + .58 * clamp(r / .85)) / Math.sqrt(1 + Math.min(6, slope * slope * .8)), n = Math.max(4, Math.round(N * lerp(.62, 1, clamp(r / .7)) * (1 + .25 * clamp(r - 1.1))));
        turn += GA; for (let i = 0; i < n; i++) add(best + (R() - .5) * .1 * gap / T.h, turn + (i + (R() - .5) * .35) / n * TAU, .95 + R() * .09);
        const m = Math.round(n * K.fill[0]); for (let i = 0; i < m; i++) add(best + step * (.35 + R() * .35) / T.h, turn + 1 + (i + (R() - .5) * .5) / m * TAU, K.fill[1] * (.9 + R() * .2));
        u = Math.max(best, u - e) + step / T.h; if (list.length > 420) break;
      }
      const [len, n] = K.lead, s = clamp(T.h / 3.6, .6, 1.1) * lerp(1, .55, clamp(T.r(.88) / .8)); add(.985, 0, .05, len * s); for (let i = 1; i < n; i++) add(.97 - .012 * i, i * GA, .15, len * s * .6); // the leader, and the small shoots round it
      return list;
    }
    function meshes(list) { // [[mesh, its branches, 'b' = takes paint | 'x' = keeps its colour]]
      const out = [], R = rng(5), c = new THREE.Color(), one = (g, L, how, tint) => { if (!L.length) return; const m = new THREE.InstancedMesh(g, mat, L.length); m.castShadow = true; m.receiveShadow = shade; m.frustumCulled = false; L.forEach((b, i) => { tint(b, i); m.setColorAt(i, c); }); m.userData.plain = m.instanceColor.array.slice(); out.push([m, L, how]); };
      if (real) {
        const old = name === 'larch' ? [.95, .8, .7] : name === 'blue' ? [.62, .72, .8] : name === 'snowy' ? [.8, .85, .92] : [.72, .66, .55]; // needles deep inside are older and darker
        for (let z = 0; z < 3; z++) one(geo(name + z, () => NEEDLES[name](NOM[z], K.dip, rng(11 + z))), list.filter((b) => b.v === z), 'b', (b) => { const g = (name === 'nord' ? .68 : .78) + b.k * .42 + .12 * b.u, i = b.f < .9 && !b.min ? 1 : 0; c.setRGB(-g * (i ? old[0] : 1), -g * (i ? old[1] : 1), -g * (i ? old[2] : 1)); });
        const fruit = { spruce: () => cone(.04, .23, false, [0x7a4522, 0xd9995a]), pine: () => cone(.05, .1, false, [0x6b4326, 0xc79a68]), larch: () => cone(.026, .062, true, [0x6e3f22, 0xb5763f]), nord: () => cone(.036, .14, true, [0x7a6a4a, 0xc9b98a]) }[name];
        if (fruit) one(geo(name + 'cone', fruit), list.filter((b, i) => !b.min && b.f > .9 && b.len > .24 && b.u > { spruce: .22, pine: 0, larch: 0, nord: .74 }[name] && b.k < { spruce: .42, pine: .3, larch: .6, nord: .4 }[name]), 'x', (b) => { const g = .85 + b.k * .5; c.setRGB(-g, -g, -g); });
      } else if (make === 'ice') { const [a, z] = ICECOL[name]; one(geo(name, () => ICE[name](K.dip)), list, 'b', (b) => { c.set(a).lerp(v9.set(z), clamp(b.u * .7 + b.k * .5 - .1)); if (b.f < .9) c.multiplyScalar(.8); }); }
      else for (const [how, g, col] of geo(name, () => FELT[name](K.dip))) one(g, list, how === 'x' ? 'x' : 'b', (b) => { c.set(how === 'x' ? col : how === 'w' ? 0xf6f8ff : FELTCOL[name][(b.k * 3) | 0]); if (how === 'b' && b.f < .9) c.multiplyScalar(.82); });
      return out;
    }
    // where a branch is now: from the trunk (which may be crooked) to its tip on the outline. k: how far it has grown
    function pose(T, b, k, til, y, how, E, Q, S, P) {
      const h = Math.cos(til) * b.len, x0 = b.min ? T.c(b.u) : T.c(clamp((y - T.base) / T.h)), dx = T.c(b.u) + Math.cos(b.a) * h - x0, dz = Math.sin(b.a) * h, a = b.min ? b.a : Math.atan2(dz, dx), w = b.min ? 1 : clamp(Math.hypot(dx, dz) / Math.max(h, .05), .5, 1.8);
      if (real && how === 'x') { const f = name === 'larch' ? .3 + b.k * .8 : .8 + b.k * .2, q = h * w * f, s = k * (.85 + b.k * .5) * clamp(.55 + b.len * .5, .6, 1.15); E.set(0, -a, 0); Q.setFromEuler(E); S.set(s, s, s); P.set(x0 + Math.cos(a) * (q - s), y + Math.sin(til) * b.len * f - K.dip(f) * b.len + (name === 'larch' ? .005 : -.015), Math.sin(a) * (q - s)); return; }
      const nom = real ? NOM[b.v] : 1, th = real ? nom * Math.pow(b.len / nom, b.len < nom ? 1 : .8) : Math.max(b.len, .3) * (b.len < .5 ? 1 : lerp(1, .82, clamp(b.len - .9))); E.set(0, -a, til, 'YXZ'); Q.setFromEuler(E); S.set(b.len * w * k, th * k, th * k); P.set(x0, y, 0);
    }
  }
  const v9 = new THREE.Color();
  return { kindOf };
}
