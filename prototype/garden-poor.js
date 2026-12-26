// One line, a dot or a zigzag for a house, a ball or a boat: what can be used is built round it, before anything else looks at the drawing.
//   enough(kind, strokes, mended, { tidy, fine, plain }, pull)  lines for the kit: `mended` if that is a thing already, else a small house, ball or boat that keeps the slope of what was drawn
// Only the lines of a new drawing come through here. What is saved is the finished outline, so nothing old changes its form.
import { bodyFromStrokes, tidyShape, keepCorners } from './lab.js';
import { ballForm, planHouse, planBoat, cut, clamp, lerp } from './garden-things.js';

const boxOf = (P) => {
  const o = { x0: 9, x1: -9, y0: 9, y1: -9 };
  for (const [x, y] of P) {
    o.x0 = Math.min(o.x0, x);
    o.x1 = Math.max(o.x1, x);
    o.y0 = Math.min(o.y0, y);
    o.y1 = Math.max(o.y1, y);
  }
  return { ...o, w: o.x1 - o.x0, h: o.y1 - o.y0, x: (o.x0 + o.x1) / 2, y: (o.y0 + o.y1) / 2 };
};
const round = (x, y, r) => Array.from({ length: 41 }, (_, i) => [x + Math.sin((i / 40) * Math.PI * 2) * r, y + Math.cos((i / 40) * Math.PI * 2) * r]);
const across = (P, y) => {
  const c = cut(P, y);
  return c.length ? c.at(-1)[1] - c[0][0] : 0;
};
/** The upper edge of the lines from left to right: n + 1 heights. */
function skyline(S, B, n = 24) {
  const top = new Array(n + 1).fill(-9),
    at = (x) => clamp(((x - B.x0) / (B.w || 1)) * n, 0, n);
  for (const s of S)
    for (let i = 0; i < s.length; i++) {
      const a = s[Math.max(0, i - 1)],
        b = s[i],
        [l, r] = at(a[0]) < at(b[0]) ? [a, b] : [b, a],
        [u, v] = [at(l[0]), at(r[0])];
      for (const p of [l, r]) top[Math.round(at(p[0]))] = Math.max(top[Math.round(at(p[0]))], p[1]);
      for (let k = Math.ceil(u); k <= v; k++) top[k] = Math.max(top[k], v - u < 1e-6 ? Math.max(l[1], r[1]) : lerp(l[1], r[1], (k - u) / (v - u)));
    }
  // between two loose lines: straight from one to the other
  for (let k = 1, had = 0; k <= n; k++)
    if (top[k] > -9) {
      for (let i = had + 1; i < k; i++) top[i] = lerp(top[had], top[k], (i - had) / (k - had));
      had = k;
    }
  return top;
}

// ---------------------------------------------------------------- is it one already?
const USED = {
  house(P) {
    const B = boxOf(P);
    return B.h > 0.45 * B.w && B.w > 0.42 * B.h && across(P, B.y0 + 0.05 * B.h) > 0.6 * across(P, B.y0 + 0.3 * B.h) && across(P, B.y0 + 0.05 * B.h) > 0.45 * B.w && !!planHouse({ points: P }).door;
  },
  ball: (P) => !!ballForm({ points: P }, true).geo,
  boat(P) {
    const Q = planBoat({ points: P });
    return Q.W >= 1.3 && Q.b - Q.a > 0.7 * Q.W;
  },
};

// ---------------------------------------------------------------- else it is built
const BUILD = {
  /** What was drawn is the roof line; below it stand two walls on the ground. */
  house(S, B) {
    const R = Math.max(B.w, B.h);
    if (R < 0.1) return [[...round(B.x, B.y, 0.4).filter((p) => p[1] >= B.y - 1e-6).sort((a, b) => a[0] - b[0]), [B.x + 0.4, B.y - 0.36], [B.x - 0.4, B.y - 0.36], [B.x - 0.4, B.y]]]; // prettier-ignore
    const upright = B.w < 0.25 * R,
      w = Math.max(B.w, 0.66 * R),
      n = 24;
    let top = upright ? Array.from({ length: n + 1 }, (_, i) => B.y1 - Math.abs(i / n - 0.5) * 0.7 * w) : skyline(S, B, n);
    for (let k = 0; k < 2; k++) top = top.map((v, i) => (top[Math.max(0, i - 1)] + 2 * v + top[Math.min(n, i + 1)]) / 4);
    const low = Math.min(...top),
      floor = Math.min(upright ? B.y0 : Math.max(B.y0, low - 0.6 * w), low - 0.4 * w, Math.max(...top) - 0.72 * w),
      X = (i) => B.x + (i / n - 0.5) * w,
      roof = top.map((v, i) => [X(i), v]);
    return [[...roof, [X(n), floor], [B.x, floor], [X(0), floor], roof[0]], ...S.filter((s) => s.length > 5 && s.every(([x, y]) => x > X(0) + 0.05 * w && x < X(n) - 0.05 * w && y > floor + 0.05 * w && y < top[Math.round(((x - X(0)) / w) * n)] - 0.05 * w))];
  },
  /** A round ball, and what was drawn is the picture on it. */
  ball(S, B) {
    const r = Math.max(...S.flat().map((p) => Math.hypot(p[0] - B.x, p[1] - B.y)));
    return r < 0.06 ? [round(B.x, B.y, 0.35)] : [round(B.x, B.y, r * 1.14 + 0.03), ...S.filter((s) => s.length > 1)];
  },
  /** What was drawn is the sail; a hull comes below it. */
  boat(S, B) {
    const R = Math.max(B.w, B.h, 0.5),
      w = Math.max(1.15 * B.w, 1.32 * R),
      n = 24,
      top = B.w < 0.25 * R ? Array.from({ length: n + 1 }, (_, i) => B.y1 - (i / n) * 0.8 * Math.max(B.h, 0.4)) : skyline(S, B, n), // a mast has its sail on one side
      y = B.y0 - 0.02,
      k = 0.6 * w,
      X = (i) => B.x + (i / n - 0.5) * k,
      sail = top.map((v, i) => [X(i), Math.max(v, y) + 0.14 * R]);
    return [[[B.x - w / 2, y], [X(0), y], ...sail, [X(n), y], [B.x + w / 2, y], [B.x + 0.34 * w, y - 0.3 * w], [B.x - 0.34 * w, y - 0.3 * w], [B.x - w / 2, y]]]; // prettier-ignore
  },
};
const fine = (l) =>
  l.flatMap((p, i) => {
    if (!i) return [p];
    const a = l[i - 1],
      m = Math.max(1, Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / 0.06));
    return Array.from({ length: m }, (_, k) => [lerp(a[0], p[0], (k + 1) / m), lerp(a[1], p[1], (k + 1) / m)]);
  });

let last = null; // asked when the finger goes up and again at the tick
export function enough(kind, strokes, mended, { tidy = 0.12, fine: sharp = 0, plain = false } = {}, pull = tidyShape) {
  if (!BUILD[kind]) return mended;
  const S = strokes.filter((s) => s.length);
  if (!S.length) return mended;
  const f9 = plain ? 0 : sharp,
    key = [kind, tidy, f9, JSON.stringify(mended)].join();
  if (last && last.key === key) return last.out;
  let out = mended;
  try {
    // exactly the outline the kit will make of it with the help that is set: near the limit a little more or less decides
    const { points: P, fit: f } = bodyFromStrokes(mended.filter((s) => s.length).map((s) => s.map(([x, y]) => [x * 300, y * 300])), f9),
      at = { x: -f.x / (f.k * 300), y: -f.y / (f.k * 300), s: 1 / (f.k * 300) },
      q = pull(P, tidy, at),
      dot = Math.max(boxOf(S.flat()).w, boxOf(S.flat()).h) < 0.1; // of a dot only the thick pen makes a shape, and each time another one
    if (dot || !USED[kind](f9 > 0 ? keepCorners(q, P) : q)) out = BUILD[kind](S, boxOf(S.flat())).map((l, i) => (i ? l : fine(l)));
    if (out.flat(2).some((v) => !Number.isFinite(v))) out = mended;
  } catch {
    out = mended; // the kit makes something of everything
  }
  last = { key, out };
  return out;
}
