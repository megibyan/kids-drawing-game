// How much the game helps with drawing: one setting for grown-ups, the same in every world.
// tidy: 0 = exactly as drawn, .12 = a little help (the start), 1 = picture-perfect. guide: the finger (in Christmas the robin) shows what to do.
const KEY = 'play-help',
  XMAS = 'grow-tree-v1';
export const LITTLE = 0.12;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lerp = (a, b, t) => a + (b - a) * t,
  read = (k) => {
    try {
      return JSON.parse(localStorage.getItem(k)) || null;
    } catch (e) {
      return null;
    }
  };
const good = (o) => !!o && typeof o === 'object' && Number.isFinite(o.tidy);

/** The setting, or null when nobody has ever touched it. */
export function savedHelp() {
  const o = read(KEY);
  return good(o) ? { tidy: clamp(o.tidy), guide: o.guide !== false } : null;
}
/** The setting. Whoever chose it in Christmas before it was shared keeps that choice. */
export function getHelp() {
  const o = savedHelp();
  if (o) return o;
  const x = read(XMAS);
  return good(x) ? { tidy: x.tidy === 0.4 ? LITTLE : clamp(x.tidy), guide: x.guide !== false } : { tidy: LITTLE, guide: true };
}
export function setHelp(o) {
  const n = { ...getHelp(), ...o };
  try {
    localStorage.setItem(KEY, JSON.stringify(n));
  } catch (e) {
    /* full: it holds until the game is closed */
  }
  return n;
}
/** Each kind of drawing has its own best amount for "a little help"; the slider goes from nothing through that to `most`. */
export const amount = (t, own = LITTLE, most = 0.5) => (t <= LITTLE ? (own * t) / LITTLE : lerp(own, Math.max(own, most), (t - LITTLE) / (1 - LITTLE)));

// ---------------------------------------------------------------- clothes
const N = 200;
function even(p, n) {
  const q = p.slice(),
    f = q[0],
    l = q[q.length - 1];
  if (Math.hypot(f[0] - l[0], f[1] - l[1]) > 1e-6) q.push(f);
  const a = [0];
  for (let i = 1; i < q.length; i++) a.push(a[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  const L = a[a.length - 1] || 1,
    o = [];
  for (let i = 0, k = 1; i < n; i++) {
    const t = (i / n) * L;
    while (k < q.length - 1 && a[k] < t) k++;
    const u = clamp((t - a[k - 1]) / (a[k] - a[k - 1] || 1));
    o.push([lerp(q[k - 1][0], q[k][0], u), lerp(q[k - 1][1], q[k][1], u)]);
  }
  return o;
}
const soft = (p, w, n) => {
  for (let k = 0; k < n; k++)
    p = p.map((a, i) => {
      const b = p[(i + p.length - 1) % p.length],
        c = p[(i + 1) % p.length],
        m = w ? w[i] : 1;
      return [lerp(a[0], (b[0] + 2 * a[0] + c[0]) / 4, m), lerp(a[1], (b[1] + 2 * a[1] + c[1]) / 4, m)];
    });
  return p;
};
/** How far each point may be smoothed: hardly at all where the outline turns a corner. */
const corners = (q) =>
  q.map((a, i) => {
    const n = q.length,
      b = q[(i + n - 7) % n],
      c = q[(i + 7) % n],
      u = Math.atan2(a[1] - b[1], a[0] - b[0]),
      v = Math.atan2(c[1] - a[1], c[0] - a[0]);
    return 1 - 0.94 * clamp((Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u))) - 0.75) / 0.5);
  });
/** The two halves of the outline, each from the top to the bottom, as pairs of points that belong together. */
function pairs(A, B) {
  const n = A.length,
    m = B.length,
    D = new Float64Array(n * m),
    c = (i, j) => Math.hypot(A[i][0] - B[j][0], A[i][1] - B[j][1]) + 0.004;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const b = i || j ? Math.min(i ? D[(i - 1) * m + j] : 1e9, j ? D[i * m + j - 1] : 1e9, i && j ? D[(i - 1) * m + j - 1] : 1e9) : 0;
      D[i * m + j] = b + c(i, j);
    }
  const o = [];
  for (let i = n - 1, j = m - 1; ; ) {
    o.push([i, j]);
    if (!i && !j) break;
    const d = i && j ? D[(i - 1) * m + j - 1] : 1e9,
      u = i ? D[(i - 1) * m + j] : 1e9,
      l = j ? D[i * m + j - 1] : 1e9;
    if (d <= u && d <= l) (i--, j--);
    else if (u <= l) i--;
    else j--;
  }
  return o.reverse();
}
/**
 * Tidies something to wear: shaky lines become calm, corners stay corners (a crown keeps its points), and with more help both sides become alike.
 * points: closed outline in -1..1; axis: x of the middle of the body in the same units. Never turns it into another shape.
 */
export function neat(points, t, axis = 0) {
  if (t <= 0 || points.length < 4) return points;
  let p = even(points, N);
  p = soft(p, corners(soft(p, null, 4)), Math.round(2 + 58 * t * t));
  const k = clamp((t - LITTLE) / (1 - LITTLE));
  if (k > 0) {
    // worn in the middle of the body it is mirrored about the body, otherwise (a shield, a wand) about itself
    const xs = p.map((q) => q[0]),
      mid = (Math.min(...xs) + Math.max(...xs)) / 2,
      a = Math.abs(axis) < 0.15 ? axis : mid;
    let top = -1,
      low = -1;
    for (let i = 0; i < N; i++) {
      const u = p[i],
        v = p[(i + 1) % N];
      if (u[0] < a === v[0] < a) continue;
      if (top < 0 || u[1] > p[top][1]) top = i;
      if (low < 0 || u[1] < p[low][1]) low = i;
    }
    if (top >= 0 && top !== low) {
      const run = (from, to, d) => {
          const o = [];
          for (let i = from; ; i = (i + d + N) % N) {
            o.push(p[i]);
            if (i === to) return o;
          }
        },
        A = run(top, low, 1),
        B = run(top, low, -1).map(([x, y]) => [2 * a - x, y]),
        P = pairs(A, B),
        off = P.reduce((s, [i, j]) => s + Math.hypot(A[i][0] - B[j][0], A[i][1] - B[j][1]), 0) / P.length;
      // a sword held aslant or a single sleeve is meant to be different on both sides
      if (off < 0.3) {
        const h = k * 0.5,
          one = P.map(([i, j]) => [lerp(A[i][0], B[j][0], h), lerp(A[i][1], B[j][1], h)]),
          two = P.map(([i, j]) => [2 * a - lerp(B[j][0], A[i][0], h), lerp(B[j][1], A[i][1], h)]);
        // pairing leaves small steps; they go without rounding the corners (the same on both sides, so it stays alike)
        p = even([...one, ...two.reverse()], N);
        p = soft(p, corners(soft(p, null, 4)), 10);
      }
    }
  }
  p.push(p[0].slice());
  return p;
}

// The slider of the grown-ups' menu: "a little help" (.12) stands in its middle, right above its word.
const BEND = Math.log(LITTLE) / Math.log(0.5);
export const toSlide = (t) => Math.round(Math.pow(t, 1 / BEND) * 20) / 20;
export const fromSlide = (p) => Math.round(Math.pow(+p, BEND) * 1000) / 1000;
