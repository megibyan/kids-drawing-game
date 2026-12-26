// "Who is in the egg?" and "what grows on it?": the shapes that lie dotted on the paper of the wild land, and the help that turns a few shaky, open lines
// into the picked being. wants.js knows one outline at a time; here one picture is a body and what belongs to it (a unicorn: body, horn, mane, tail).
// Paper units as in worldkit.js: -1..1, y up; everybody looks to the right. No three.js here: tests load it in node.
import { mend, clamp, gap } from './wants.js';
import { getHelp } from './help.js';

const lerp = (a, b, t) => a + (b - a) * t,
  r3 = (l) => l.map(([x, y]) => [+x.toFixed(3), +y.toFixed(3)]);
export const box = (p) => {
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
/** A soft closed line through a few points; a point with a third number stays a corner. */
export function round(P, n = 4) {
  const o = [],
    N = P.length;
  for (let i = 0; i < N; i++) {
    const a = P[(i + N - 1) % N],
      b = P[i],
      c = P[(i + 1) % N],
      d = P[(i + 2) % N],
      m = b[2] ? 0 : 0.16,
      q = c[2] ? 0 : 0.16;
    for (let k = 0; k < n; k++) {
      const t = k / n,
        u = 1 - t,
        f = (j) =>
          u * u * u * b[j] + 3 * u * u * t * (b[j] + (c[j] - a[j]) * m) + 3 * u * t * t * (c[j] - (d[j] - b[j]) * q) + t * t * t * c[j];
      o.push([f(0), f(1)]);
    }
  }
  return r3(o);
}

// ---------------------------------------------------------------- friends
const HORSE = round([[-0.6, 0.2], [-0.3, 0.17], [0.04, 0.18], [0.2, 0.36], [0.29, 0.62], [0.36, 0.76], [0.4, 0.93, 1], [0.49, 0.76], [0.64, 0.6], [0.81, 0.44], [0.78, 0.31], [0.64, 0.31], [0.51, 0.36], [0.47, 0.16], [0.44, -0.06], [0.42, -0.3], [0.42, -0.8], [0.22, -0.8], [0.19, -0.28], [-0.26, -0.24], [-0.36, -0.42], [-0.38, -0.8], [-0.58, -0.8], [-0.58, -0.4], [-0.68, -0.02]]);
const MANE = round([[0.33, 0.84], [0.19, 0.76], [0.13, 0.56], [0.02, 0.4], [0.03, 0.2], [0.17, 0.26], [0.27, 0.46], [0.36, 0.66]]),
  TAIL = round([[-0.58, 0.18], [-0.78, 0.24], [-0.95, 0.04], [-0.93, -0.28], [-0.98, -0.52, 1], [-0.78, -0.42], [-0.74, -0.12], [-0.64, 0]]);
/**
 * body: the outline. more: [part, line] what belongs to it; it is there also when the child has not drawn it. c: colour of the little picture and of the first paint,
 * tint: colours of the parts, eye: where the little picture has its eye.
 */
export const FRIENDS = {
  longneck: {
    c: '#7ed08a',
    eye: [0.6, 0.76],
    mouth: [0.74, 0.7],
    body: round([[-0.97, -0.02, 1], [-0.6, 0.06], [-0.3, 0.22], [0, 0.18], [0.2, 0.3], [0.32, 0.6], [0.42, 0.85], [0.6, 0.93], [0.83, 0.8], [0.84, 0.66], [0.62, 0.62], [0.53, 0.4], [0.48, 0.1], [0.45, -0.2], [0.44, -0.74], [0.2, -0.74], [0.16, -0.36], [-0.2, -0.36], [-0.24, -0.74], [-0.48, -0.74], [-0.5, -0.3], [-0.7, -0.14]]),
    more: [],
  },
  threehorn: {
    c: '#f2a65a',
    eye: [0.56, 0.14],
    mouth: [0.74, -0.03],
    body: round([[-0.95, -0.2, 1], [-0.7, 0.06], [-0.34, 0.3], [0.02, 0.26], [0.1, 0.52], [0.24, 0.74], [0.4, 0.66], [0.5, 0.4], [0.68, 0.28], [0.92, 0.02], [0.84, -0.12], [0.62, -0.14], [0.46, -0.2], [0.44, -0.74], [0.18, -0.74], [0.14, -0.4], [-0.26, -0.4], [-0.3, -0.74], [-0.56, -0.74], [-0.57, -0.34], [-0.74, -0.2]]),
    more: [
      ['horn', round([[0.33, 0.52], [0.56, 1.02, 1], [0.52, 0.38]])],
      ['horn', round([[0.53, 0.38], [0.86, 0.82, 1], [0.7, 0.24]])],
      ['horn', round([[0.73, 0.2], [0.99, 0.46, 1], [0.9, 0.04]])],
    ],
    tint: { horn: '#fff3d0' },
    style: { horn: 'three' },
  },
  bigjaw: {
    c: '#9bcf52',
    eye: [0.46, 0.76],
    mouth: [0.66, 0.68],
    body: round([[-0.97, 0.04, 1], [-0.58, 0.06], [-0.22, 0.2], [0.04, 0.36], [0.16, 0.66], [0.32, 0.9], [0.58, 0.93], [0.88, 0.8], [0.92, 0.64], [0.78, 0.6], [0.56, 0.54, 1], [0.8, 0.44], [0.76, 0.3], [0.5, 0.28], [0.42, 0.14], [0.6, 0.08], [0.58, -0.04], [0.38, -0.04], [0.34, -0.32], [0.42, -0.78], [0.14, -0.78], [0.08, -0.44], [-0.1, -0.44], [-0.12, -0.78], [-0.42, -0.78], [-0.36, -0.32], [-0.5, -0.16], [-0.74, -0.08]]),
    more: [],
  },
  plateback: {
    c: '#6fb7e8',
    eye: [0.7, -0.08],
    mouth: [0.84, -0.17],
    body: round([[-0.97, -0.02, 1], [-0.66, 0.02], [-0.38, 0.24], [-0.06, 0.32], [0.24, 0.2], [0.48, 0.02], [0.72, 0.04], [0.93, -0.12], [0.86, -0.26], [0.64, -0.27], [0.46, -0.32], [0.43, -0.74], [0.19, -0.74], [0.15, -0.4], [-0.26, -0.38], [-0.3, -0.74], [-0.54, -0.74], [-0.55, -0.28], [-0.76, -0.14]]),
    more: [['spikes', plates([[-0.7, 0], [-0.48, 0.17], [-0.2, 0.3], [0.08, 0.27], [0.32, 0.13], [0.5, 0.02]], [0.27, 0.42, 0.5, 0.42, 0.25])]],
    tint: { spikes: '#ff9a3d' },
    style: { spikes: 'plates' },
  },
  flyer: {
    c: '#ff9d7a',
    eye: [0.42, 0.42],
    mouth: [0.62, 0.36],
    body: round([[-0.02, 0.74, 1], [0.26, 0.62], [0.48, 0.56], [0.97, 0.28, 1], [0.64, 0.24], [0.44, 0.18], [0.36, -0.04], [0.3, -0.28], [0.22, -0.44], [0.22, -0.76], [0.05, -0.76], [0.02, -0.5], [-0.13, -0.5], [-0.17, -0.76], [-0.34, -0.76], [-0.32, -0.44], [-0.68, -0.52, 1], [-0.42, -0.18], [-0.14, 0], [0.1, 0.16], [0.2, 0.36]]),
    more: [['wings', round([[0.14, 0.02], [0, 0.4], [-0.3, 0.8], [-0.97, 0.9, 1], [-0.76, 0.6], [-0.74, 0.36, 1], [-0.54, 0.3], [-0.46, 0.04, 1], [-0.2, -0.1]])]],
    tint: { wings: '#ffd257' },
    style: { wings: 'bat' },
  },
  unicorn: {
    c: '#ffd9ec',
    eye: [0.52, 0.56],
    mouth: [0.7, 0.38],
    body: HORSE,
    more: [['horn', round([[0.46, 0.76], [0.74, 1.04, 1], [0.6, 0.63]])], ['mane', MANE], ['tail', TAIL]],
    tint: { horn: '#ffc93d', mane: 'rainbow', tail: 'rainbow' },
    style: { horn: 'long', mane: 'waves', tail: 'horse' },
  },
  pegasus: {
    c: '#cfe6ff',
    eye: [0.52, 0.56],
    mouth: [0.7, 0.38],
    body: HORSE,
    more: [['wings', round([[0.16, 0.02], [0.1, 0.42], [-0.1, 0.74], [-0.5, 1.02, 1], [-0.52, 0.78], [-0.72, 0.72, 1], [-0.6, 0.5], [-0.7, 0.4, 1], [-0.42, 0.18], [-0.16, -0.02]])], ['mane', MANE], ['tail', TAIL]],
    tint: { wings: '#ffffff', mane: '#a97bff', tail: '#a97bff' },
    style: { wings: 'feathers', mane: 'waves', tail: 'horse' },
  },
  dragon: {
    c: '#b48cf2',
    eye: [0.5, 0.5],
    mouth: [0.72, 0.38],
    body: round([[-0.6, -0.06], [-0.74, -0.06], [-0.76, 0.12, 1], [-1.06, -0.14, 1], [-0.76, -0.36, 1], [-0.74, -0.2], [-0.62, -0.26], [-0.5, -0.36], [-0.48, -0.74], [-0.24, -0.74], [-0.2, -0.42], [0.14, -0.42], [0.18, -0.74], [0.42, -0.74], [0.45, -0.2], [0.48, 0.1], [0.56, 0.24], [0.8, 0.26], [0.88, 0.42], [0.72, 0.56], [0.52, 0.68], [0.36, 0.72], [0.16, 0.98, 1], [0.18, 0.62], [0.12, 0.36], [-0.04, 0.16], [-0.34, 0.06]]).reverse(),
    more: [['wings', round([[0.08, 0], [0, 0.42], [-0.34, 0.92, 1], [-0.46, 0.62], [-0.8, 0.62, 1], [-0.62, 0.36], [-0.6, 0.18, 1], [-0.3, 0.06]])]],
    tint: { wings: '#ffc24a' },
    style: { wings: 'bat' },
  },
};
export const ORDER = [
  ['longneck', 'threehorn', 'bigjaw', 'plateback', 'dragon', 'flyer', 'unicorn', 'pegasus'],
  ['unicorn', 'pegasus', 'dragon', 'longneck', 'threehorn', 'bigjaw', 'plateback', 'flyer'],
];
for (const k in FRIENDS) {
  const f = FRIENDS[k],
    B = box([f.body, ...f.more.map((m) => m[1])].flat()),
    q = 1.84 / Math.max(B.w, B.h), // all of it lies on the paper, with room for a shaky hand
    to = ([x, y]) => [+((x - (B.x0 + B.x1) / 2) * q).toFixed(3), +((y - (B.y0 + B.y1) / 2) * q).toFixed(3)];
  f.eye = to(f.eye);
  f.mouth = to(f.mouth);
  f.body = f.body.map(to);
  f.more = f.more.map(([p, l]) => [p, l.map(to)]);
  f.lines = [f.body, ...f.more.map((m) => m[1])];
}
/** Leaves side by side along a line; under it a strip that sits in the body. */
function plates(base, tall) {
  const o = [];
  for (let i = 1; i < base.length; i++) {
    const a = base[i - 1],
      b = base[i],
      l = gap(a, b) || 1,
      n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l],
      s = n[1] < 0 ? -1 : 1,
      h = tall[(i - 1) % tall.length],
      at = (u, v) => [lerp(a[0], b[0], u) + n[0] * s * v * h * 0.55, lerp(a[1], b[1], u) + (n[1] * s * 0.55 + 0.45) * v * h];
    o.push([...a, 1], at(-0.02, 0.5), [...at(0.5, 1), 1], at(1.02, 0.5));
  }
  o.push([...base[base.length - 1], 1]);
  for (let i = base.length - 2; i > 0; i--) o.push([base[i][0], base[i][1] - 0.1]);
  return round(o, 3);
}

// ---------------------------------------------------------------- what grows on it
/** Where things sit on this very body, in the units of its drawing. plan: from readCreature. */
export function seats(plan) {
  const P = plan.points,
    b = plan.box,
    side = plan.view !== 'front',
    dir = (side && plan.dir) || 1,
    e = plan.eyes || [],
    eye = e.length ? [e.reduce((s, q) => s + q.x, 0) / e.length, e.reduce((s, q) => s + q.y, 0) / e.length] : [b.x0 + b.w * (dir > 0 ? 0.8 : 0.2), b.y1 - 0.2 * b.h],
    top = (x) => {
      let y = -9;
      for (let i = 0; i < P.length; i++) {
        const a = P[i],
          c = P[(i + 1) % P.length];
        if ((a[0] <= x && c[0] >= x) || (c[0] <= x && a[0] >= x)) y = Math.max(y, Math.abs(a[0] - c[0]) < 1e-5 ? Math.max(a[1], c[1]) : lerp(a[1], c[1], (x - a[0]) / (c[0] - a[0])));
      }
      return y < -8 ? b.y1 : y;
    },
    // the back ends where the neck or the head begins to rise
    far = side ? (dir > 0 ? b.x0 : b.x1) + dir * 0.14 * b.w : b.x0 + 0.2 * b.w,
    near = side ? eye[0] - dir * 0.2 : b.x1 - 0.2 * b.w,
    rump = P.filter((p) => p[1] > b.y0 + 0.36 * b.h && p[1] < b.y0 + 0.8 * b.h).reduce((a, p) => (!a || p[0] * dir < a[0] * dir ? p : a), null) || [dir > 0 ? b.x0 : b.x1, plan.c[1]];
  return { b, side, dir, eye, top, far, near, rump, c: plan.c, head: [eye[0], top(eye[0])] };
}
const put = (L, [x, y], k, dir) => L.map((p) => [x + p[0] * k * dir, y + p[1] * k]),
  mirror = (L, x) => L.map((p) => [2 * x - p[0], p[1]]);
const FEATHERS = round([[0.16, -0.12], [0.12, 0.24], [-0.08, 0.6], [-0.5, 0.9, 1], [-0.52, 0.64], [-0.74, 0.58, 1], [-0.62, 0.36], [-0.72, 0.24, 1], [-0.44, 0.02], [-0.16, -0.14]]),
  BAT = round([[0.12, -0.1], [0.04, 0.36], [-0.32, 0.86, 1], [-0.44, 0.54], [-0.8, 0.52, 1], [-0.62, 0.26], [-0.62, 0.06, 1], [-0.3, -0.06]]),
  FLY = round([[0.08, -0.08], [0.18, 0.4], [-0.04, 0.8], [-0.4, 0.84], [-0.58, 0.56], [-0.42, 0.28, 1], [-0.62, 0.1], [-0.56, -0.16], [-0.2, -0.2]]);
const wings = (L) => (s) => {
  const k = clamp(0.72 * s.b.w, 0.5, 1.15);
  if (s.side) {
    const x = s.c[0] + s.dir * 0.02,
      y = Math.min(s.top(x), s.c[1] + 0.3) - 0.12;
    return [put(L, [x, y], k, s.dir)];
  }
  const y = lerp(s.b.y0, s.b.y1, 0.48),
    l = put(L, [s.c[0] - 0.3 * s.b.w, y], k * 0.9, 1);
  return [l, mirror(l, s.c[0])];
};
const along = (n, tall, how) => (s) => {
  const a = s.far,
    z = s.near,
    L = [];
  for (let i = 0; i <= n; i++) {
    const x = lerp(a, z, i / n);
    L.push([x, s.top(x) - 0.05]);
  }
  // it follows the back, but climbs no cliff
  for (let t = 0; t < 2; t++) for (let i = 1; i < n; i++) L[i][1] = Math.min(s.top(L[i][0]) - 0.03, (L[i - 1][1] + 2 * L[i][1] + L[i + 1][1]) / 4 + 0.02);
  const l = (s.dir > 0 || !s.side ? L : L.reverse()).map((p) => p.slice()),
    h = Array.from({ length: n }, (_, i) => tall * (0.6 + 0.4 * Math.sin(((i + 0.5) / n) * Math.PI)));
  return [how(l, h)];
};
const teeth = (l, h) => {
  const o = [];
  l.forEach((p, i) => (o.push([...p, 1]), i < l.length - 1 && o.push([lerp(p[0], l[i + 1][0], 0.4), lerp(p[1], l[i + 1][1], 0.5) + h[i], 1])));
  for (let i = l.length - 2; i > 0; i--) o.push([l[i][0], l[i][1] - 0.1]);
  return round(o, 3);
};
const humps = (l, h) => {
  const o = [];
  l.forEach((p, i) => {
    const q = l[i + 1];
    o.push([...p, 1]);
    if (q) for (const [u, v] of [[0.08, 0.6], [0.3, 0.95], [0.7, 0.95], [0.92, 0.6]]) o.push([lerp(p[0], q[0], u), lerp(p[1], q[1], u) + h[i] * v]);
  });
  for (let i = l.length - 2; i > 0; i--) o.push([l[i][0], l[i][1] - 0.1]);
  return round(o, 2);
};
const crown = (L, k = 1) => (s) => [put(L, [s.head[0] - s.dir * (s.side ? 0.04 : 0), s.head[1] - 0.06], k, s.dir)];
const behind = (L, k = 1) => (s) => [put(L, s.side ? [s.rump[0] + s.dir * 0.06, s.rump[1]] : [s.b.x0 + 0.24 * s.b.w, s.b.y0 + 0.3 * s.b.h], k, s.dir)];
const neck = (L) => (s) => [put(L, [s.head[0] - s.dir * 0.12, s.head[1]], clamp(0.5 * s.b.h, 0.55, 0.95), s.dir)];
/** STYLES[part][style] = { at(seats) -> lines in the units of the body, c: colour, pic: line of the little picture } */
export const STYLES = {
  horn: {
    long: { c: '#ffc93d', at: crown(round([[-0.1, 0], [0.18, 0.62, 1], [0.12, -0.02]])) },
    three: {
      c: '#fff3d0',
      at: (s) => {
        const [x, y] = s.head,
          n = round([[-0.07, 0], [0.16, 0.42, 1], [0.09, -0.03]]);
        if (!s.side) return [-0.26, 0, 0.26].map((d) => put(n, [x + d, s.top(x + d) - 0.05], d ? 1 : 0.8, d < 0 ? -1 : 1));
        const nose = s.dir > 0 ? s.b.x1 : s.b.x0,
          x3 = lerp(x, nose, 0.62);
        return [put(n, [x - s.dir * 0.12, s.top(x - s.dir * 0.12) - 0.05], 1.15, s.dir), put(n, [x + s.dir * 0.08, s.top(x + s.dir * 0.08) - 0.05], 1.15, s.dir), put(n, [x3, s.top(x3) - 0.05], 0.75, s.dir)];
      },
    },
    curly: { c: '#ff9ed2', at: crown(round([[-0.12, 0], [-0.1, 0.3], [0.08, 0.5], [0.3, 0.46], [0.36, 0.26, 1], [0.24, 0.34], [0.12, 0.28], [0.1, -0.02]])) },
  },
  spikes: {
    plates: { c: '#ff9a3d', at: along(5, 0.4, plates) },
    teeth: { c: '#ff6b7d', at: along(6, 0.3, teeth) },
    humps: { c: '#ffd23d', at: along(4, 0.32, humps) },
  },
  wings: { feathers: { c: '#ffffff', at: wings(FEATHERS) }, bat: { c: '#ffc24a', at: wings(BAT) }, butterfly: { c: '#ff9fd8', at: wings(FLY) } },
  mane: {
    waves: { c: 'rainbow', at: neck(round([[0.12, 0.02], [-0.08, 0.1], [-0.24, -0.1], [-0.26, -0.36], [-0.4, -0.54], [-0.38, -0.78], [-0.18, -0.72], [-0.06, -0.48], [0.02, -0.22]])) },
    curls: { c: '#a97bff', at: neck(round([[0.16, 0.02], [0.04, 0.2], [-0.16, 0.12], [-0.34, 0.04], [-0.3, -0.18], [-0.46, -0.32], [-0.34, -0.5], [-0.42, -0.72], [-0.18, -0.74], [-0.06, -0.48], [0.02, -0.2]])) },
    brush: { c: '#ff8a3d', at: neck(round([[0.16, 0], [0.12, 0.26, 1], [-0.02, 0.1], [-0.14, 0.28, 1], [-0.2, 0.02], [-0.42, 0.08, 1], [-0.32, -0.18], [-0.56, -0.24, 1], [-0.34, -0.42], [-0.5, -0.6, 1], [-0.2, -0.66], [-0.06, -0.4]])) },
  },
  tail: {
    horse: { c: 'rainbow', at: behind(round([[0.06, 0.08], [-0.16, 0.14], [-0.34, -0.06], [-0.32, -0.38], [-0.38, -0.64, 1], [-0.16, -0.52], [-0.12, -0.22], [0.04, -0.1]])) },
    long: { c: '#58c98f', at: behind(round([[0.1, 0.14], [-0.22, 0.08], [-0.5, 0.2], [-0.74, 0.44, 1], [-0.62, 0.02], [-0.34, -0.14], [0.08, -0.16]])) },
    arrow: { c: '#ff6b7d', at: behind(round([[0.08, 0.1], [-0.2, 0.04], [-0.42, 0.18], [-0.44, 0.34, 1], [-0.78, 0.4, 1], [-0.66, 0.06, 1], [-0.54, 0.08], [-0.28, -0.12], [0.06, -0.1]])) },
  },
};

// ---------------------------------------------------------------- gifts for them
const petals = (n, a, b) => Array.from({ length: 60 }, (_, i) => [Math.sin((i / 60) * 6.2832) * (a + b * Math.abs(Math.cos((i / 60) * 3.14159 * n))), Math.cos((i / 60) * 6.2832) * (a + b * Math.abs(Math.cos((i / 60) * 3.14159 * n)))]);
/** Every gift lies there dotted; the next time it is another one. */
export const GIFTS9 = {
  treat: {
    apple: { c: '#ff6257', line: round([[-0.06, 0.42], [-0.05, 0.64], [0.08, 0.82], [0.22, 0.76], [0.09, 0.62], [0.08, 0.44], [0.42, 0.5], [0.66, 0.18], [0.54, -0.34], [0.24, -0.64], [0, -0.57], [-0.24, -0.64], [-0.54, -0.34], [-0.66, 0.18], [-0.42, 0.5]]) },
    carrot: { c: '#ff9a3d', line: round([[0, -0.88, 1], [-0.3, -0.16], [-0.34, 0.2], [-0.15, 0.36], [-0.38, 0.74, 1], [-0.11, 0.6], [0, 0.92, 1], [0.11, 0.6], [0.38, 0.74, 1], [0.15, 0.36], [0.34, 0.2], [0.3, -0.16]]) },
    ice: { c: '#ffb0d8', line: round([[0, -0.9, 1], [-0.3, 0], [-0.48, 0.1], [-0.42, 0.36], [-0.27, 0.42], [-0.24, 0.72], [0, 0.88], [0.24, 0.72], [0.27, 0.42], [0.42, 0.36], [0.48, 0.1], [0.3, 0]]) },
    bone: { c: '#fff3dc', line: round([[-0.42, 0.14], [-0.5, 0.42], [-0.76, 0.42], [-0.72, 0.12], [-0.72, -0.12], [-0.76, -0.42], [-0.5, -0.42], [-0.42, -0.14], [0.42, -0.14], [0.5, -0.42], [0.76, -0.42], [0.72, -0.12], [0.72, 0.12], [0.76, 0.42], [0.5, 0.42], [0.42, 0.14]]) },
  },
  flower: {
    daisy: { c: '#ff8fc4', line: r3(petals(6, 0.24, 0.32)) },
    tulip: { c: '#ff6b5e', line: round([[0, -0.52], [-0.36, -0.34], [-0.44, 0.1], [-0.42, 0.52, 1], [-0.2, 0.26], [0, 0.6, 1], [0.2, 0.26], [0.42, 0.52, 1], [0.44, 0.1], [0.36, -0.34]]) },
    heart: { c: '#b98cff', line: round([[0, -0.52, 1], [-0.5, 0], [-0.52, 0.32], [-0.26, 0.5], [0, 0.26, 1], [0.26, 0.5], [0.52, 0.32], [0.5, 0]]) },
  },
  cloud: {
    cloud: { c: '#ffffff', line: round([[-0.55, 0.1], [-0.78, 0.2], [-0.76, 0.48], [-0.5, 0.56], [-0.4, 0.82], [-0.06, 0.92], [0.22, 0.74], [0.5, 0.78], [0.66, 0.56], [0.82, 0.4], [0.76, 0.14], [0.5, 0.08], [0, 0.06]]) },
  },
  hill: {
    hill: { c: '#8fd66a', line: round([[-0.86, -0.62, 1], [-0.62, -0.5], [-0.4, -0.12], [-0.14, 0.12], [0.16, 0.12], [0.4, -0.12], [0.62, -0.5], [0.86, -0.62, 1]]) },
    twin: { c: '#8fd66a', line: round([[-0.88, -0.62, 1], [-0.66, -0.4], [-0.44, 0], [-0.26, 0], [-0.04, -0.28], [0.2, 0.14], [0.42, 0.14], [0.64, -0.36], [0.88, -0.62, 1]]) },
  },
};
/** What a PART of a gift needs. X.kit: the kit. */
export function giftHelp(kind, X, base, tidyShape) {
  const of = (job) => GIFTS9[kind][job && job.data && job.data.want];
  return {
    get base() {
      const w = X.kit && X.kit.job && of(X.kit.job);
      return w ? w.c : base;
    },
    mend: (s, job) => whole(s, of(job) && [of(job).line]),
    neat(p, t, f, job, kit) {
      const own = !kit.job && job.id && kit.find(job.id); // what is finished stays when a grown-up changes the help
      if (own) return own.art.points;
      return (of(job) && pull(p, f)) || tidyShape(p, Math.min(t, 0.5));
    },
    focus: (job) => (of(job) ? [0, 0, 1] : null),
    under(x, P, job, kit) {
      if (of(job)) guide(x, P, [of(job).line], kit.calm ? 0 : performance.now() / 1000, [of(job).c], kind !== 'treat');
    },
  };
}

// ---------------------------------------------------------------- help
const segsOf = (l) => l.map((p, i) => [p, l[(i + 1) % l.length]]);
function toLine(p, segs) {
  let d = 9;
  for (const [a, b] of segs) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      k = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1e-9));
    d = Math.min(d, Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy));
  }
  return d;
}
const dense = (s, step = 0.04) => {
  const o = [s[0]];
  for (let i = 1; i < s.length; i++) {
    const n = Math.max(1, Math.ceil(gap(s[i - 1], s[i]) / step));
    for (let k = 1; k <= n; k++) o.push([lerp(s[i - 1][0], s[i][0], k / n), lerp(s[i - 1][1], s[i][1], k / n)]);
  }
  return o;
};
const REACH = 0.13;
/** Which of the dotted lines a stroke belongs to, and how much of every line is covered. */
function sorted(S, lines, reach = REACH) {
  const segs = lines.map(segsOf),
    into = lines.map(() => []);
  S.forEach((s) => {
    const p = dense(s),
      far = segs.map((g) => p.reduce((n, q) => n + Math.min(0.5, toLine(q, g)), 0) / p.length),
      B = box(s);
    let best = 0;
    for (let i = 1; i < lines.length; i++) {
      const L = box(lines[i]); // an eye or a spot beside a horn is no horn
      if (far[i] < reach && far[i] < far[best] * 0.8 && Math.max(B.w, B.h) > 0.3 * Math.max(L.w, L.h)) best = i;
    }
    into[best].push(s);
  });
  // how much of the ink lies near any dots: a circle crosses many of them and is still a circle
  const ink9 = S.flatMap((s) => dense(s)),
    all9 = segs.flat(),
    on = ink9.filter((p) => toLine(p, all9) < reach * 0.8).length / ink9.length;
  const part = lines.map((l, i) => {
    const ring = dense([...l, l[0]]),
      ink = into[i].flatMap((s) => dense(s));
    const near = ring.map((q) => ink.some((p) => Math.abs(p[0] - q[0]) < reach && Math.abs(p[1] - q[1]) < reach && gap(p, q) < reach));
    return { ring, near, k: near.filter(Boolean).length / near.length };
  });
  return { into, part, on };
}
const within = (from, to) => {
  const k = Math.max(from.w, from.h) / Math.max(to.w, to.h, 0.01),
    kx = clamp(from.w / (to.w || 1), k * 0.62, k * 1.6),
    ky = clamp(from.h / (to.h || 1), k * 0.62, k * 1.6);
  const f = (l) => l.map(([x, y]) => [(from.x0 + from.x1) / 2 + (x - (to.x0 + to.x1) / 2) * kx, (from.y0 + from.y1) / 2 + (y - (to.y0 + to.y1) / 2) * ky]);
  f.k = k;
  return f;
};
/**
 * strokes on the paper, the dotted lines (the first one is the most important). Small, low or beside the dots: then the dots come to the drawing, not the drawing to the dots.
 * own: the child drew something else. Then nothing is completed. Returns { lines: dots where the drawing is, into: strokes of each line, own }.
 */
export function read(strokes, lines) {
  const S = strokes.filter((s) => s.length > 1),
    same = (l) => l;
  if (!S.length) return { lines, into: lines.map((_, i) => (i ? [] : strokes)), own: true, map: same };
  const B = box(S.flat()),
    all = box(lines.flat());
  let best = null;
  for (const [map, bonus] of [
    [same, 0.12],
    [within(B, all), 0],
    [within(B, box(lines[0])), 0],
  ]) {
    const L = lines.map(map),
      q = sorted(S, L, REACH * clamp(map.k || 1, 0.25, 1)),
      k = Math.min(q.part[0].k, q.on * 0.8);
    if (!best || k + bonus > best.v) best = { v: k + bonus, k, map, lines: L, reach: REACH * clamp(map.k || 1, 0.25, 1), ...q };
  }
  // most of a small scribble always lies near something: the size must fit as well
  best.own = best.k < 0.42 || best.on < 0.7;
  if (best.own) {
    const q = sorted(S, lines);
    return { lines: lines.map(within(B, all)), into: q.into[0].length ? q.into : lines.map((_, i) => (i ? [] : S)), own: true, map: within(B, all) };
  }
  return best;
}
/** How far the outline follows the shaky hand: 1 exactly as drawn, 0 exactly the dots. */
const follow = () => {
  const t = getHelp().tidy;
  return t < 0.12 ? lerp(1, 0.6, t / 0.12) : lerp(0.6, 0.08, (t - 0.12) / 0.88);
};
/** One dotted line as the child drew it: closed all round, moved to where the ink runs beside it, and dotted where there is none. */
function traced(g, strokes, reach) {
  const ink = strokes.flatMap((l) => dense(l, 0.02));
  let L = dense([...g, g[0]], 0.03).slice(0, -1);
  if (!ink.length) return r3(L);
  const f = follow();
  let D = L.map((p) => {
    let d = reach,
      b = p;
    for (const o of ink) if (Math.abs(o[0] - p[0]) < d && gap(o, p) < d) (d = gap(o, p)), (b = o);
    return [(b[0] - p[0]) * f, (b[1] - p[1]) * f];
  });
  // the way to the ink changes softly along the line: no steps where a stroke begins
  for (let t = 0; t < 3; t++) D = D.map((p, j) => [0, 1].map((c) => (D[(j + D.length - 1) % D.length][c] + 2 * p[c] + D[(j + 1) % D.length][c]) / 4));
  return r3(L.map((p, j) => [p[0] + D[j][0], p[1] + D[j][1]]));
}
const helping = () => getHelp().tidy > 0.02; // 'exactly as drawn': nothing is added
let last = null; // mend is asked first, then neat, for the same lines
/** For PART.mend: the body alone, closed all round; what the child drew in it or added beside it stays. */
export function whole(strokes, lines) {
  last = null;
  if (!lines) return mend(strokes, null);
  const q = read(strokes, lines),
    mine = q.into[0];
  if (q.own) return mend(mine, null);
  const ring = traced(q.lines[0], mine, q.reach),
    segs = segsOf(ring),
    extra = mine.filter((s) => {
      const p = dense(s);
      return p.filter((o) => toLine(o, segs) > q.reach * 0.9).length > 0.35 * p.length || Math.max(box(s).w, box(s).h) < 0.16;
    });
  last = extra.some((s) => box(s).w > 0.3) ? null : ring;
  return [[...ring, ring[0]], ...extra];
}
/** For PART.neat: the outline is the line itself, not the wider line of a pen. */
export const pull = (p, f) => (last ? [...last, last[0]].map(([x, y]) => [(x - f.x) / f.s, (y - f.y) / f.s]) : null);
/** Every line as one closed outline of its own; an own idea: every stroke that has some size. */
export function pieces(strokes, lines) {
  const q = read(strokes, lines);
  if (q.own)
    return mend(strokes, null)
      .filter((s) => s.length > 2 && Math.max(box(s).w, box(s).h) > 0.06)
      .map(r3);
  return lines.map((_, i) => {
    const s = q.into[i],
      g = q.lines[i];
    if (!s.length || !q.part[i] || q.part[i].k < 0.3) return r3(g);
    return traced(g, s, q.reach).filter((_, j) => j % 2 === 0);
  });
}
/** Where eye and mouth of a picked friend sit in this drawing, on the paper; null for an own idea. */
export function face(strokes, want) {
  const F = FRIENDS[want],
    q = F && read(strokes, F.lines);
  return !q || q.own ? null : { eye: q.map([F.eye])[0], mouth: q.map([F.mouth])[0] };
}
/** Which of the parts the child has drawn itself: { horn: 1 }; what is missing was only filled in. */
export function drawnParts(strokes, want) {
  const F = FRIENDS[want],
    o = {};
  if (!F || !F.more.length) return o;
  const q = read(strokes, F.lines);
  if (!q.own) F.more.forEach(([part], i) => q.into[i + 1].length && (o[part] = 1));
  return o;
}
/** What belongs to a friend, from the same drawing: { part: [closed line, ...] } on the paper. */
export function extras(strokes, want) {
  const F = FRIENDS[want],
    o = {};
  if (!F || !F.more.length) return o;
  const q = read(strokes, F.lines),
    L = pieces(strokes, F.lines),
    drawn = (i) => !q.own && q.into[i].length > 0;
  F.more.forEach(([part], i) => {
    if (q.own || drawn(i + 1) || helping()) (o[part] = o[part] || []).push(q.own ? r3(q.lines[i + 1]) : L[i + 1]);
  });
  return o;
}
/** Dots to draw along, and very softly the colours of what it will be. */
export function guide(x, P, lines, now, tints = [], air = false) {
  const path = (l) => {
    x.beginPath();
    l.forEach(([a, b]) => x.lineTo(P.x + a * P.r, P.y - b * P.r));
    x.closePath();
  };
  x.save();
  x.lineCap = x.lineJoin = 'round';
  for (let i = lines.length - 1; i >= 0; i--) {
    path(lines[i]);
    x.fillStyle = tints[i] === 'rainbow' ? '#b98cff' : tints[i] || '#8fa3dc';
    x.globalAlpha = air ? 0.55 : 0.3;
    x.fill();
  }
  x.globalAlpha = 1;
  x.setLineDash([0.1, 17]);
  x.lineDashOffset = -now * 9;
  // straight in the land the dots need a light rim
  for (const [c, w] of [...(air ? [['#fff', 14]] : []), ['#5b74cf', 8]]) {
    x.strokeStyle = c;
    x.lineWidth = w;
    for (const l of lines) {
      path(l);
      x.stroke();
    }
  }
  x.setLineDash([]);
  x.restore();
}

// ---------------------------------------------------------------- little pictures
const INK = '#1b2a63';
export const RAINBOW6 = ['#ff7d92', '#ffb14a', '#ffe15a', '#6fd68a', '#62bdf5', '#b48cf2'];
/** list: [[line, colour], ...] from behind to the front; eye: [x, y]. The same shapes that will lie on the paper. */
export function shapePic(pic, list, eye) {
  const B = box(list.flatMap((q) => q[0])),
    k = 42 / Math.max(B.w, B.h),
    X = (x) => (24 + (x - (B.x0 + B.x1) / 2) * k).toFixed(1),
    Y = (y) => (24 - (y - (B.y0 + B.y1) / 2) * k).toFixed(1);
  return pic(
    list.map(([l, c]) => `<path d="M${l.map(([x, y]) => X(x) + ' ' + Y(y)).join('L')}z" fill="${c === 'rainbow' ? '#b98cff' : c}" stroke="${INK}" stroke-width="1.900" stroke-linejoin="round"/>`).join('') +
      (eye ? `<circle cx="${X(eye[0])}" cy="${Y(eye[1])}" r="2.500" fill="#fff"/><circle cx="${X(eye[0])}" cy="${Y(eye[1])}" r="1.700" fill="${INK}"/>` : ''),
  );
}
export function friendPic(pic, id) {
  const F = FRIENDS[id],
    of = (front) => F.more.filter(([p]) => (p === 'mane' || p === 'wings') === front).map(([p, l]) => [l, F.tint[p]]);
  return shapePic(pic, [...of(false), [F.body, F.c], ...of(true)], F.eye);
}
