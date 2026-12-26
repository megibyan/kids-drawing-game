// The child draws the tree, and sometimes a star or a dot next to it. The tree is one drawing; what stands clear of it is something of its own.
// besides(strokes): strokes are arrays of [x, y] on the glass (y down). Returns { tree: strokes, more: [{ strokes, above }] }.
const box = (S) => {
  let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
  for (const s of S) for (const [x, y] of s) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); }
  return { a, b, c, d, w: b - a, h: d - c };
};
const gap = (s, t) => {
  let g = Infinity;
  for (let i = 0; i < s.length; i++) {
    const [px, py] = s[i];
    for (let j = 0; j < t.length; j++) { // to the line between two points, not only to the points: a quick finger leaves few of them
      const [x0, y0] = t[Math.max(0, j - 1)], [x1, y1] = t[j], dx = x1 - x0, dy = y1 - y0, k = dx || dy ? Math.min(1, Math.max(0, ((px - x0) * dx + (py - y0) * dy) / (dx * dx + dy * dy))) : 0;
      g = Math.min(g, Math.hypot(px - x0 - dx * k, py - y0 - dy * k));
    }
  }
  return g;
};
export function besides(strokes) {
  const S = strokes.filter((s) => s.length), none = { tree: S, more: [] };
  if (S.length < 2) return none;
  const all = box(S), near = Math.max(10, Math.max(all.w, all.h) * 0.05), group = S.map((_, i) => i), top = (i) => (group[i] === i ? i : (group[i] = top(group[i])));
  for (let i = 0; i < S.length; i++) for (let j = 0; j < i; j++) if (top(i) !== top(j) && Math.min(gap(S[i], S[j]), gap(S[j], S[i])) < near) group[top(i)] = top(j);
  const parts = new Map();
  S.forEach((s, i) => parts.set(top(i), [...(parts.get(top(i)) || []), s]));
  if (parts.size < 2) return none;
  const P = [...parts.values()].map((s) => ({ s, q: box(s) })).sort((m, n) => n.q.h + n.q.w - m.q.h - m.q.w), T = P[0], more = [], tree = [...T.s];
  for (const { s, q } of P.slice(1)) {
    const small = Math.max(q.w, q.h) < Math.max(T.q.w, T.q.h) * 0.45, beside = q.b < T.q.a || q.a > T.q.b || clear(T.s, q), above = q.d < T.q.c;
    if (small && (beside || above) && more.length < 5) more.push({ strokes: s, above: above && q.b > T.q.a && q.a < T.q.b });
    else tree.push(...s); // a trunk below, a branch, something inside the tree: part of the tree
  }
  return tree.length ? { tree, more } : none;
}
// Left or right of everything the tree has at that height, though within its widest part.
function clear(T, q) {
  let a = Infinity, b = -Infinity;
  for (const s of T) for (let i = 1; i < s.length; i++) for (let k = 0; k <= 12; k++) {
    const y = s[i - 1][1] + ((s[i][1] - s[i - 1][1]) * k) / 12;
    if (y < q.c - 6 || y > q.d + 6) continue;
    const x = s[i - 1][0] + ((s[i][0] - s[i - 1][0]) * k) / 12;
    a = Math.min(a, x); b = Math.max(b, x);
  }
  return a < b && q.d < Math.max(...T.flat().map((p) => p[1])) && (q.b < a || q.a > b);
}
