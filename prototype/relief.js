// What the child draws INSIDE a toy becomes part of the toy. One rule each, always the same:
//   a closed loop            -> a hole through the toy (a loop inside a hole is solid again and hangs on a little rod)
//   a loop with marks in it  -> raised, because the marks need something to sit on (an eye with a pupil)
//   an open line             -> a raised, icing-like line        a dot -> a bead
//   scribbling               -> stays drawn, on a soft cushion
// Units are those of spec.points: the toy fills -1..1, y up. Numbers are kept as whole 1/250 to stay small in the save.
import * as THREE from 'three';

const Q = 250, TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const pack = (p) => { const o = []; for (const [x, y] of p) o.push(Math.round(x * Q), Math.round(y * Q)); return o; };
const unpack = (a) => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] / Q, a[i + 1] / Q]); return o; };
const opened = new WeakMap(); // packed list -> points, unpacked once
const lines = (A) => { if (!A) return []; if (!opened.has(A)) opened.set(A, A.map(unpack)); return opened.get(A); };

// ---------------------------------------------------------------- small geometry helpers
const lengthOf = (p) => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; };
const boxOf = (p) => { let a = 9, b = -9, c = 9, d = -9; for (const [x, y] of p) { if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > d) d = y; } return [a, b, c, d]; };
function evenly(p, step) { // points at even distances, first and last kept
  const L = lengthOf(p), n = Math.max(1, Math.round(L / step)), o = [p[0].slice()]; let k = 1, a = 0;
  for (let i = 1; i < n; i++) { const t = i / n * L; for (;;) { const l = Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]); if (a + l >= t || k === p.length - 1) { const f = clamp((t - a) / (l || 1)); o.push([lerp(p[k - 1][0], p[k][0], f), lerp(p[k - 1][1], p[k][1], f)]); break; } a += l; k++; } }
  o.push(p[p.length - 1].slice()); return o;
}
function simple(p, eps) { // the same line with fewer points
  if (p.length < 3) return p; const keep = new Uint8Array(p.length), st = [[0, p.length - 1]]; keep[0] = keep[p.length - 1] = 1;
  while (st.length) { const [a, b] = st.pop(), [x, y] = p[a], dx = p[b][0] - x, dy = p[b][1] - y, l = dx * dx + dy * dy; let m = eps * eps, w = -1; for (let i = a + 1; i < b; i++) { const t = l ? clamp(((p[i][0] - x) * dx + (p[i][1] - y) * dy) / l) : 0, e = (p[i][0] - x - t * dx) ** 2 + (p[i][1] - y - t * dy) ** 2; if (e > m) { m = e; w = i; } } if (w > 0) { keep[w] = 1; st.push([a, w], [w, b]); } }
  return p.filter((_, i) => keep[i]);
}
// fill a closed line (every part it goes round) into an n x n grid over [-s, s]; fn(cell) for each cell inside
function fill(p, n, s, fn, x0 = -s, y0 = -s, c = 2 * s / n) {
  const m = p.length, rows = Array.from({ length: n }, () => null);
  for (let k = 0; k < m; k++) { const [x1, y1] = p[k], [x2, y2] = p[(k + 1) % m]; if (y1 === y2) continue; const up = y2 > y1 ? 1 : -1, a = Math.max(0, Math.ceil((Math.min(y1, y2) - y0) / c - .5)), b = Math.min(n - 1, Math.ceil((Math.max(y1, y2) - y0) / c - .5) - 1); for (let j = a; j <= b; j++) { const y = y0 + (j + .5) * c; (rows[j] || (rows[j] = [])).push([x1 + (x2 - x1) * (y - y1) / (y2 - y1), up]); } }
  for (let j = 0; j < n; j++) { const X = rows[j]; if (!X) continue; X.sort((a, b) => a[0] - b[0]); for (let k = 0, w = 0; k < X.length - 1; k++) { w += X[k][1]; if (!w) continue; const a = Math.max(0, Math.ceil((X[k][0] - x0) / c - .5)), b = Math.min(n - 1, Math.floor((X[k + 1][0] - x0) / c - .5)); for (let i = a; i <= b; i++) fn(j * n + i); } }
}
const inPoly = (p, x, y) => { let w = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [x1, y1] = p[j], [x2, y2] = p[i]; if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) w += y2 > y1 ? 1 : -1; } return w !== 0; };
const FAR = 1e9; let F1 = null;
function edt(on, n) { // for every cell the distance (in cells) to the nearest cell where on is 0; outside the grid counts as 0
  const D = new Float32Array(n * n), f = F1 && F1.n >= n ? F1 : (F1 = { n, f: new Float64Array(n + 2), v: new Int32Array(n + 3), z: new Float64Array(n + 4) });
  for (let i = 0; i < n; i++) { let d = 1; for (let j = 0; j < n; j++, d++) { if (!on[j * n + i]) d = 0; D[j * n + i] = d; } d = 1; for (let j = n - 1; j >= 0; j--, d++) { if (!on[j * n + i]) d = 0; if (d < D[j * n + i]) D[j * n + i] = d; } }
  const g = f.f, v = f.v, z = f.z, m = n + 2;
  for (let j = 0; j < n; j++) { g[0] = g[m - 1] = 0; for (let i = 0; i < n; i++) g[i + 1] = D[j * n + i] ** 2; let k = 0; v[0] = 0; z[0] = -FAR; z[1] = FAR; for (let q = 1; q < m; q++) { let s; for (;;) { const p = v[k]; s = (g[q] + q * q - g[p] - p * p) / (2 * q - 2 * p); if (s <= z[k] && k > 0) k--; else break; } k++; v[k] = q; z[k] = s; z[k + 1] = FAR; } k = 0; for (let q = 1; q <= n; q++) { while (z[k + 1] < q) k++; D[j * n + q - 1] = Math.sqrt((q - v[k]) ** 2 + g[v[k]]); } }
  return D;
}
function parts(on, n) { // pieces of touching cells
  const id = new Int16Array(n * n), out = [], st = new Int32Array(n * n); for (let i = 0; i < n * n; i++) { if (!on[i] || id[i]) continue; const k = out.length + 1; let h = 0, t = 0; st[t++] = i; id[i] = k; while (h < t) { const p = st[h++], x = p % n; if (x && on[p - 1] && !id[p - 1]) { id[p - 1] = k; st[t++] = p - 1; } if (x < n - 1 && on[p + 1] && !id[p + 1]) { id[p + 1] = k; st[t++] = p + 1; } if (p >= n && on[p - n] && !id[p - n]) { id[p - n] = k; st[t++] = p - n; } if (p < n * n - n && on[p + n] && !id[p + n]) { id[p + n] = k; st[t++] = p + n; } } out.push(st.slice(0, t)); }
  return { id, list: out };
}
function contours(on, n, s) { // the borders of a mask as smooth closed lines
  let f = Float32Array.from(on), q = new Float32Array(n * n); for (let t = 0; t < 2; t++) { for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; q[k] = (f[k] * 4 + (f[k - 1] + f[k + 1] + f[k - n] + f[k + n]) * 2 + f[k - n - 1] + f[k - n + 1] + f[k + n - 1] + f[k + n + 1]) / 16; } [f, q] = [q, f]; }
  const c = 2 * s / n, P = new Map(), next = new Map(), at = (i, d) => { const k = i * 2 + d; if (!P.has(k)) { const o = d ? i + n : i + 1, t = (.5 - f[i]) / (f[o] - f[i]), x = i % n, y = i / n | 0; P.set(k, [-s + (x + .5 + (d ? 0 : t)) * c, -s + (y + .5 + (d ? t : 0)) * c]); } return k; };
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, v = (f[a] > .5 ? 1 : 0) | (f[a + 1] > .5 ? 2 : 0) | (f[a + n + 1] > .5 ? 4 : 0) | (f[a + n] > .5 ? 8 : 0); if (!v || v === 15) continue; const B = () => at(a, 0), R = () => at(a + 1, 1), T = () => at(a + n, 0), L = () => at(a, 1), go = (p, q) => next.set(p, q); // the mask is kept on the left
    if (v === 1) go(B(), L()); else if (v === 2) go(R(), B()); else if (v === 3) go(R(), L()); else if (v === 4) go(T(), R()); else if (v === 5) { go(B(), L()); go(T(), R()); } else if (v === 6) go(T(), B()); else if (v === 7) go(T(), L()); else if (v === 8) go(L(), T()); else if (v === 9) go(B(), T()); else if (v === 10) { go(R(), B()); go(L(), T()); } else if (v === 11) go(R(), T()); else if (v === 12) go(L(), R()); else if (v === 13) go(B(), R()); else go(L(), B()); }
  const out = []; while (next.size) { const [s0] = next.keys(), o = []; let k = s0; while (next.has(k)) { o.push(P.get(k)); const m = next.get(k); next.delete(k); k = m; } if (o.length > 8) { const h = o.length >> 1; out.push([...simple(o.slice(0, h + 1), .0035).slice(0, -1), ...simple([...o.slice(h), o[0]], .0035).slice(0, -1)]); } }
  return out;
}

// ---------------------------------------------------------------- reading the drawing
const N = 176, S = 1.1, CELL = 2 * S / N, WALL = .1, GAP = .075, SMALL = .088; // wall to the outline, wall between holes, smallest half-width of a hole
/** If a line comes back to its start (a gap or a little overshoot is fine), the loop without its tails; else null. */
function loopOf(raw) {
  const p = evenly(raw, .02), n = p.length; if (n < 6) return null; const b0 = boxOf(p), z = Math.max(b0[1] - b0[0], b0[3] - b0[2]), a = Math.floor(n * .34); let best = Math.min(.22 * z + .01, .2), I = -1, J = 0;
  for (let i = 0; i < a; i++) for (let j = n - 1; j > n - 1 - a; j--) { const e = Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]) + (i + n - 1 - j) * .02 * .04; if (e < best) { best = e; I = i; J = j; } }
  if (I < 0) return null; const q = p.slice(I, J + 1), [x0, x1, y0, y1] = boxOf(q), w = Math.max(x1 - x0, y1 - y0); if (q.length < 6 || lengthOf(q) < 1.9 * w) return null;
  for (const t of [p.slice(0, I), p.slice(J + 1)]) for (const [x, y] of t) { let m = 9; for (let i = 0; i < q.length; i += 2) m = Math.min(m, Math.hypot(q[i][0] - x, q[i][1] - y)); if (m > .07 + .1 * w) return null; } // a tail that leaves the loop: a line with a curl in it, not a loop
  // is paper to be seen inside? (a circle drawn round three times is a loop, a filled blob is not)
  const G = 48, c = w * 1.3 / G, ox = (x0 + x1) / 2 - G * c / 2, oy = (y0 + y1) / 2 - G * c / 2, m = new Uint8Array(G * G); let area = 0; fill(q, G, 0, (k) => { if (!m[k]) { m[k] = 1; area++; } }, ox, oy, c); if (area < G * G * .06) return null;
  const pen = Math.max(.6, .024 / c), r = Math.ceil(pen); let free = area; for (const [x, y] of evenly(q, c * .7)) { const u = (x - ox) / c - .5, v = (y - oy) / c - .5; for (let j = Math.floor(v - r); j <= v + r; j++) for (let i = Math.floor(u - r); i <= u + r; i++) if (i >= 0 && j >= 0 && i < G && j < G && m[j * G + i] === 1 && (i - u) ** 2 + (j - v) ** 2 <= pen * pen) { m[j * G + i] = 2; free--; } }
  const A = area * c * c, re = Math.sqrt(A / Math.PI); if (re < .05 || free / area < (re < .1 ? .16 : .34)) return null; return { p: q, area: A, re, box: [x0, x1, y0, y1] };
}
/**
 * strokes: lines drawn inside the toy; from `own` on they are pieces of the outline's own line, which never cut a hole.
 * points: the closed outline. Returns null when there is nothing to make, else plain data for the save (see the top of the file).
 */
export function readInside(strokes, own, points, topper = false) {
  const loops = [], marks = [], rest = [], beads = [];
  strokes.forEach((s, i) => { if (!s.length) return; if (i >= own && s.length > 3) { const n = s.length, far = (a, b) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [a[0] + (a[0] - b[0]) / l * .1, a[1] + (a[1] - b[1]) / l * .1]; }; s = [far(s[0], s[2]), ...s, far(s[n - 1], s[n - 3])]; } /* on to the edge it crosses */ const l = i < own ? loopOf(s) : null; if (l) loops.push(l); else (i < own ? rest : marks).push(s); });
  { // a square or a triangle drawn with several lines: ends that meet are joined
    const ends = (s) => [s[0], s[s.length - 1]], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), big = rest.filter((s) => lengthOf(s) > .1), used = new Set();
    for (const s of big) { if (used.has(s)) continue; let way = s.slice(), mine = [s]; for (let t = 0; t < 8; t++) { const e = way[way.length - 1]; if (mine.length > 1 && far(e, way[0]) < .1) break; let b = .1, w = null; for (const o of big) { if (used.has(o) || mine.includes(o)) continue; const [p, q] = ends(o); if (far(e, p) < b) { b = far(e, p); w = [o, o]; } if (far(e, q) < b) { b = far(e, q); w = [o, o.slice().reverse()]; } } if (!w) break; mine.push(w[0]); way = way.concat(w[1]); } if (mine.length > 1 && far(way[way.length - 1], way[0]) < .12) { const l = loopOf(way); if (l) { loops.push(l); mine.forEach((o) => used.add(o)); } } }
    for (const s of rest) if (!used.has(s)) marks.push(s);
  }
  if (!loops.length && !marks.length) return null;
  const body = new Uint8Array(N * N); let size = 0; fill(points, N, S, (k) => { if (!body[k]) { body[k] = 1; size += CELL * CELL; } }); const out = edt(body, N), cellOf = (x, y) => clamp(Math.floor((y + S) / CELL), 0, N - 1) * N + clamp(Math.floor((x + S) / CELL), 0, N - 1);
  // ---- which loop lies in which
  loops.sort((a, b) => b.area - a.area); const within = (p, l) => { let n = 0; for (const [x, y] of p) if (x >= l.box[0] && x <= l.box[1] && y >= l.box[2] && y <= l.box[3] && inPoly(l.p, x, y)) n++; return n / p.length; }, few = (p) => p.filter((_, i) => i % Math.ceil(p.length / 24) === 0);
  loops.forEach((l, i) => { l.up = null; l.kids = []; l.marks = 0; const p = few(l.p); for (let j = i - 1; j >= 0; j--) if (loops[j].area > l.area * 1.05 && within(p, loops[j]) > .9) { l.up = loops[j]; l.up.kids.push(l); break; } });
  const solid = []; // [line] that are drawn on the surface
  for (const s of marks) {
    const [a, b, c, d] = boxOf(s), w = b - a, h = d - c, z = Math.max(w, h), L = lengthOf(s); { const p = few(s); for (let j = loops.length - 1; j >= 0; j--) if (within(p, loops[j]) > .6) { loops[j].marks++; break; } }
    if (z < .09 || (z < .27 && Math.min(w, h) > z * .45 && L * .05 > w * h * .75)) beads.push([(a + b) / 2, (c + d) / 2, clamp((w + h) / 4 + .02, .056, .13)]); else solid.push(s);
  }
  for (const l of loops) { // from the outside in
    const floor = !l.up || l.up.solid; if (!floor) { l.kind = 'island'; l.solid = true; continue; }
    let ok = !l.marks && l.area < size * .72; if (ok && l.kids.length) { const m = new Uint8Array(N * N); fill(l.p, N, S, (k) => { m[k] = 1; }); for (const o of l.kids) { fill(o.p, N, S, (k) => { m[k] = 0; }); if (o.re < .12) ok = false; } if (ok) { const D = edt(m, N); let r = 0; for (let k = 0; k < N * N; k++) if (D[k] > r) r = D[k]; if (r * CELL < .04) ok = false; } }
    l.kind = ok ? 'hole' : 'raised'; l.solid = !ok;
  }
  // ---- the holes as a picture: kept away from the outline, from each other and from the hook
  const hole = new Uint8Array(N * N), keep = new Uint8Array(N * N); let any = false, rods = [], H = [];
  if (loops.some((l) => l.kind === 'hole')) {
    let top = -9; for (let j = 0; j < N; j++) for (let i = N / 2 - 6; i < N / 2 + 6; i++) if (body[j * N + i]) top = Math.max(top, -S + (j + .5) * CELL); let foot = 9; for (let j = N - 1; j >= 0; j--) for (let i = N / 2 - 6; i < N / 2 + 6; i++) if (body[j * N + i]) foot = -S + (j + .5) * CELL;
    const free = (k) => { if (out[k] * CELL < WALL) return false; const x = -S + (k % N + .5) * CELL, y = -S + ((k / N | 0) + .5) * CELL; return Math.hypot(x, topper ? Math.max(0, y - foot) : Math.max(0, top - y)) > .2; };
    for (const l of loops) { if (l.kind === 'hole') fill(l.p, N, S, (k) => { if (free(k)) hole[k] = 1; }); else if (l.kind === 'island' || (l.up && l.up.solid && l.up.kind === 'island')) fill(l.p, N, S, (k) => { hole[k] = 0; keep[k] = 1; }); }
    { const P = parts(hole, N), R = Math.ceil(GAP / CELL); // two holes that nearly touch both give way a little
      if (P.list.length > 1) for (const c of P.list) for (const k of c) { const x = k % N, y = k / N | 0; if (hole[k - 1] && hole[k + 1] && hole[k - N] && hole[k + N] && hole[k - 2] && hole[k + 2]) { /* deep cells are checked too, but every other one is enough */ if ((x + y) & 1) continue; } for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= N || Y >= N || i * i + j * j > R * R) continue; const o = P.id[Y * N + X]; if (o && o !== P.id[k]) { hole[k] = 0; i = j = 99; } } } }
    { const P = parts(hole, N), D = edt(hole, N); for (const c of P.list) { let r = 0; for (const k of c) if (D[k] > r) r = D[k]; const add = SMALL / CELL - r; if (add < .5) continue; // too narrow to look through: wider, in the same form
      const R = Math.ceil(add), id = P.id[c[0]]; for (const k of c) { if (D[k] > 1.5) continue; const x = k % N, y = k / N | 0; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { if (i * i + j * j > add * add) continue; const X = x + i, Y = y + j, o = Y * N + X; if (X < 1 || Y < 1 || X >= N - 1 || Y >= N - 1 || hole[o] || keep[o] || !free(o)) continue; let near = false; for (const [u, v] of [[5, 0], [-5, 0], [0, 5], [0, -5], [4, 4], [-4, 4], [4, -4], [-4, -4]]) { const w = P.id[clamp(Y + v, 0, N - 1) * N + clamp(X + u, 0, N - 1)]; if (w && w !== id) near = true; } if (!near) hole[o] = 1; } } } }
    for (const l of loops) if (l.kind === 'hole') { let n = 0, m = 0; fill(l.p, N, S, (k) => { if (hole[k]) n++; if (!keep[k]) m++; }); if (n < m * .4 || n * CELL * CELL < .012) { l.kind = 'raised'; l.solid = true; fill(l.p, N, S, (k) => { hole[k] = 0; }); for (const o of l.kids) o.kind = 'raised'; } }
    { // nothing may fall out: a piece without a hold gets a rod upwards
      const rest = new Uint8Array(N * N); for (let k = 0; k < N * N; k++) rest[k] = body[k] && !hole[k] ? 1 : 0; const P = parts(rest, N), main = P.list.reduce((a, b) => b.length > a.length ? b : a, []);
      for (const c of P.list) { if (c === main) continue; if (c.length * CELL * CELL < .012) { for (const k of c) if (out[k] * CELL > WALL * .8) hole[k] = 1; continue; } const id = P.id[c[0]], up = new Map(); let cx = 0; for (const k of c) { const x = k % N, y = k / N | 0; cx += x / c.length; if (!up.has(x) || up.get(x) < y) up.set(x, y); } let best = null, bc = FAR; for (const [x, y] of up) { let t = y + 1; while (t < N && !rest[t * N + x]) t++; if (t >= N) continue; const e = t - y + Math.abs(x - cx) * .8; if (e < bc) { bc = e; best = [x, y, t]; } } if (best) { const X = -S + (best[0] + .5) * CELL; rods.push([X, -S + best[1] * CELL - .05, X, -S + (best[2] + 1) * CELL + .05]); } } }
    H = contours(hole, N, S); any = H.length > 0;
  }
  // ---- open lines: raised where there is room between them, only drawn where it is a scribble
  const G = 23, W = 2.2 / G, den = new Float32Array(G * G), cell = (x, y) => [clamp(Math.floor((x + 1.1) / W), 0, G - 1), clamp(Math.floor((y + 1.1) / W), 0, G - 1)]; const E = solid.map((s) => evenly(s, .025)); for (const e of E) for (const [x, y] of e) { const [i, j] = cell(x, y); den[j * G + i] += .025; }
  const thick = (x, y) => { const [i, j] = cell(x, y); let l = 0, n = 0; for (let v = j - 1; v <= j + 1; v++) for (let u = i - 1; u <= i + 1; u++) if (u >= 0 && v >= 0 && u < G && v < G) { l += den[v * G + u]; n++; } return l / (n * W * W); };
  const l = [], s = []; solid.forEach((p, i) => { let n = 0; for (const [x, y] of E[i]) if (thick(x, y) > 11.5) n++; (n > E[i].length * .5 ? s : l).push(simple(p, .006)); });
  const list = (k) => loops.filter((q) => q.kind === k).map((q) => pack([...simple(q.p, .006), q.p[0]])), R = {}, cut = [...list('hole'), ...list('island')], t = list('raised');
  if (any) { R.h = H.map(pack); R.c = cut; if (rods.length) R.k = rods.map((q) => q.map((v) => Math.round(v * Q))); } else t.push(...cut);
  if (t.length) R.t = t; if (l.length) R.l = l.map(pack); if (s.length) R.s = s.map(pack); if (beads.length) R.d = beads.map((q) => q.map((v) => Math.round(v * Q)));
  return R;
}
/** The other reading of the same drawing: holes <-> raised lines. */
export const flip = (r) => { const o = { ...r }; if (o.up) delete o.up; else o.up = 1; return o; };
export const hasHoles = (r) => !!(r && r.h && r.h.length);
/** Borders of the holes that are really open now (a border inside a border is solid again). */
export const holesOf = (r) => hasHoles(r) && !r.up ? lines(r.h) : [];
/** true where there is material (inside the outline is for the caller to check). */
export const inHole = (H, x, y) => { let c = false; for (const p of H) if (inPoly(p, x, y)) c = !c; return c; };

const closed9 = (H) => { if (!rings9.has(H)) rings9.set(H, H.map((a) => [...a, a[0], a[1]])); return rings9.get(H); }, rings9 = new WeakMap();
/** Draw the child's inner lines with a pen on the 512 px paint canvas. */
export function inkRelief(g, r, col) {
  const K = 222.6, X = (x) => 256 + x * K, Y = (y) => 256 - y * K; g.strokeStyle = g.fillStyle = col; g.lineCap = g.lineJoin = 'round';
  const pen = (A, w) => { g.lineWidth = w; for (const p of lines(A)) { g.beginPath(); p.forEach(([a, b]) => g.lineTo(X(a), Y(b))); g.lineTo(X(p[p.length - 1][0]) + .1, Y(p[p.length - 1][1])); g.stroke(); } };
  if (r.up) pen(r.c, 15); else pen(r.h && closed9(r.h), 15); pen(r.t, 17); pen(r.l, 17); pen(r.s, 13);
  for (const [x, y, q] of r.d || []) { g.beginPath(); g.arc(X(x / Q), Y(y / Q), q / Q * K * 1.02, 0, TAU); g.fill(); }
}

/** Takes the drawn lines of r out of the paint again: the colour beside them closes over them (for a drawing that is changed). */
export function unink(tex, r) {
  const n = tex.width, c = document.createElement('canvas'); c.width = c.height = n; const m = c.getContext('2d', { willReadFrequently: true }); inkRelief(m, r, '#000');
  const g = tex.getContext('2d'), A = m.getImageData(0, 0, n, n).data, I = g.getImageData(0, 0, n, n), D = I.data, off = new Uint8Array(n * n), left = [];
  for (let y = 2; y < n - 2; y++) for (let x = 2; x < n - 2; x++) { const k = y * n + x; for (const o of [0, 2, -2, 2 * n, -2 * n]) if (A[(k + o) * 4 + 3] > 8) { off[k] = 1; left.push(k); break; } } // with its soft edge
  for (let q = left, t = 0; q.length && t < n; t++) { // from the edge inwards
    const next = [], now = []; for (const k of q) { let s = 0, R = 0, G = 0, B = 0; for (const o of [1, -1, n, -n, n + 1, n - 1, 1 - n, -n - 1]) { const j = k + o; if (off[j]) continue; s++; R += D[j * 4]; G += D[j * 4 + 1]; B += D[j * 4 + 2]; } if (s) { D[k * 4] = R / s; D[k * 4 + 1] = G / s; D[k * 4 + 2] = B / s; D[k * 4 + 3] = 255; now.push(k); } else next.push(k); }
    if (!now.length) break; for (const k of now) off[k] = 0; q = next;
  }
  g.putImageData(I, 0, 0);
}
/** All colours of the rainbow over the shape itself, along its longer way; turn: where it begins (0..1). points: closed outline in -1..1. */
export function rainbowOver(g, points, turn = 0) {
  const K = 222.6, n = points.length || 1; let x = 0, y = 0, a = 0, b = 0, c = 0; for (const p of points) { x += p[0] / n; y += p[1] / n; }
  for (const p of points) { const u = p[0] - x, v = p[1] - y; a += u * u; b += u * v; c += v * v; }
  const w = Math.hypot(a - c, 2 * b) > .25 * (a + c) ? .5 * Math.atan2(2 * b, a - c) : -Math.PI / 4, X = Math.cos(w), Y = Math.sin(w); let lo = 9, hi = -9; for (const p of points) { const t = p[0] * X + p[1] * Y; lo = Math.min(lo, t); hi = Math.max(hi, t); }
  if (!(hi - lo > .01)) { lo = -1; hi = 1; } const m = x * -Y + y * X, at = (t) => [256 + (t * X - m * Y) * K, 256 - (t * Y + m * X) * K], q = g.createLinearGradient(...at(lo), ...at(hi));
  for (let i = 0; i <= 12; i++) q.addColorStop(i / 12, `hsl(${Math.round(((i / 14 + turn) % 1) * 360)}, 90%, 58%)`); return q;
}

// ---------------------------------------------------------------- the solid toy
const made = new WeakMap();
export function reliefGeometry(points, thick, n, relief) { // the same drawing is only ever worked out once
  const had = made.get(relief) || {}; made.set(relief, had); const key = thick + '/' + n; return had[key] || (had[key] = build(points, thick, n, relief));
}
function nearest(segs, n, X) { // distance and foot point on the nearest piece of line, for all grid corners
  const m = n + 1, id = new Int32Array(m * m).fill(-1), D = new Float32Array(m * m).fill(9), h = X * 2 / n, to = (k, s) => { const x = -X + (k % m) * h, y = -X + (k / m | 0) * h, a = segs[s], b = segs[s + 1], dx = segs[s + 2] - a, dy = segs[s + 3] - b, t = clamp(((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1e-9)), e = Math.hypot(x - a - t * dx, y - b - t * dy); if (e < D[k]) { D[k] = e; id[k] = s; } };
  for (let s = 0; s < segs.length; s += 4) { const i0 = clamp(Math.floor((Math.min(segs[s], segs[s + 2]) + X) / h), 0, n), i1 = clamp(Math.ceil((Math.max(segs[s], segs[s + 2]) + X) / h), 0, n), j0 = clamp(Math.floor((Math.min(segs[s + 1], segs[s + 3]) + X) / h), 0, n), j1 = clamp(Math.ceil((Math.max(segs[s + 1], segs[s + 3]) + X) / h), 0, n); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) to(j * m + i, s); }
  const ask = (k, o) => { const s = id[o]; if (s >= 0 && s !== id[k]) to(k, s); };
  for (let t = 0; t < 2; t++) { for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const k = j * m + i; if (i) ask(k, k - 1); if (j) { ask(k, k - m); if (i) ask(k, k - m - 1); if (i < n) ask(k, k - m + 1); } } for (let j = n; j >= 0; j--) for (let i = n; i >= 0; i--) { const k = j * m + i; if (i < n) ask(k, k + 1); if (j < n) { ask(k, k + m); if (i) ask(k, k + m - 1); if (i < n) ask(k, k + m + 1); } } }
  return { D, id, foot: (k) => { const s = id[k], x = -X + (k % m) * h, y = -X + (k / m | 0) * h, a = segs[s], b = segs[s + 1], dx = segs[s + 2] - a, dy = segs[s + 3] - b, t = clamp(((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1e-9)); return [a + t * dx, b + t * dy]; } };
}
const RIM = .075, round = (t) => Math.sqrt(1 - (1 - clamp(t)) ** 2);
function build(points, thick, n, relief) {
  const X = 1.12, m = n + 1, M = m * m, h = 2 * X / n, up = !!relief.up, holes = up ? [] : lines(relief.h), reach = [], segsOf = (P) => { const o = []; for (const p of P) { let area = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) area += p[j][0] * p[i][1] - p[i][0] * p[j][1]; const wide = area < 0 ? .42 : .24; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) > 1e-6) { o.push(a[0], a[1], b[0], b[1]); reach.push(wide); } } } return new Float32Array(o); };
  // ---- the body: the outline as ever, thinner towards the outline and towards every hole
  const I = new Uint8Array(M), corner = -X - h / 2; fill(points, m, 0, (k) => { I[k] = 1; }, corner, corner, h); const hollow = new Uint8Array(M); for (const p of holes) { const c = new Uint8Array(M); fill(p, m, 0, (k) => { c[k] = 1; }, corner, corner, h); for (let k = 0; k < M; k++) hollow[k] ^= c[k]; } for (let k = 0; k < M; k++) if (hollow[k]) I[k] = 0;
  const A = nearest(segsOf([points]), n, X), B = holes.length ? (reach.length = 0, nearest(segsOf(holes), n, X)) : null, /* a piece inside a hole is rounder than the wall round it */ soft = (k) => { const w = reach[B.id[k] >> 2]; return B.D[k] < w ? round(B.D[k] / w) : 1; }, Hz = new Float32Array(M), D = new Float32Array(M), VX = new Float32Array(M), VY = new Float32Array(M);
  for (let k = 0; k < M; k++) { VX[k] = -X + (k % m) * h; VY[k] = -X + (k / m | 0) * h; const b = B ? B.D[k] : 9; if (I[k]) { const e = Math.min(A.D[k], b); if (e < 1.5 * h && e > 1e-4) { const f = A.D[k] < b ? A.foot(k) : B.foot(k), w = Math.round(e / h) * h / e; if (w < .01) I[k] = 2; VX[k] = f[0] + (VX[k] - f[0]) * w; VY[k] = f[1] + (VY[k] - f[1]) * w; if (A.D[k] < b) A.D[k] *= w; else B.D[k] *= w; } D[k] = Math.min(A.D[k], B ? B.D[k] : 9); Hz[k] = thick * round(A.D[k] / .42) * (B ? soft(k) : 1); } else if (A.D[k] < 2 * h || b < 2 * h) { const f = A.D[k] < b ? A.foot(k) : B.foot(k); VX[k] = f[0]; VY[k] = f[1]; } }
  for (let s = 0; s < 3; s++) { const q = Hz.slice(); for (let j = 1; j < n; j++) for (let i = 1; i < n; i++) { const k = j * m + i; if (D[k] > .07 && I[k - 1] && I[k + 1] && I[k - m] && I[k + m]) Hz[k] = (q[k] * 2 + q[k - 1] + q[k + 1] + q[k - m] + q[k + m]) / 6; } }
  if (relief.s) { // scribbled places swell a little, softly
    let c = new Float32Array(M); for (const p of lines(relief.s)) for (const [x, y] of evenly(p, h)) { const i = Math.round((x + X) / h), j = Math.round((y + X) / h), r = Math.ceil(.05 / h); for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const k = (j + v) * m + i + u; if (k >= 0 && k < M) c[k] = 1; } }
    for (let t = 0; t < Math.round(.09 / h) + 1; t++) { const q = c.slice(); for (let j = 1; j < n; j++) for (let i = 1; i < n; i++) { const k = j * m + i; c[k] = (q[k] * 2 + q[k - 1] + q[k + 1] + q[k - m] + q[k + m]) / 6; } } for (let k = 0; k < M; k++) if (I[k]) Hz[k] += .05 * c[k] * clamp(D[k] / .16); }
  const name = new Int32Array(M).fill(-1), used = [], tri = [], see = (k) => { if (name[k] < 0) { name[k] = used.length; used.push(k); } return name[k]; }, solidAt = (x, y) => inPoly(points, x, y) && !inHole(holes, x, y);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * m + i, b = a + 1, c = a + m, d = c + 1, w = (I[a] ? 1 : 0) + (I[b] ? 1 : 0) + (I[c] ? 1 : 0) + (I[d] ? 1 : 0); if (!w) continue; const tidy = w === 4 && I[a] + I[b] + I[c] + I[d] === 4; for (const [p, q, r] of (i + j) & 1 && w === 4 ? [[a, b, c], [b, d, c]] : [[a, b, d], [a, d, c]]) { if (!tidy) { if (I[p] !== 1 && I[q] !== 1 && I[r] !== 1) { const x = (VX[p] + VX[q] + VX[r]) / 3, y = (VY[p] + VY[q] + VY[r]) / 3; if (!solidAt(x, y)) continue; } if (Math.abs((VX[q] - VX[p]) * (VY[r] - VY[p]) - (VX[r] - VX[p]) * (VY[q] - VY[p])) < 1e-9) continue; } tri.push(see(p), see(q), see(r)); } }
  const u = used.length, pos = [], nor = [], idx = [], tex = []; for (const s of [1, -1]) for (const k of used) { pos.push(VX[k], VY[k], Hz[k] * s); tex.push(VX[k], VY[k]); } for (let i = 0; i < tri.length; i += 3) { const a = tri[i], b = tri[i + 1], c = tri[i + 2]; idx.push(a, b, c, a + u, c + u, b + u); }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const N1 = g.attributes.normal.array; used.forEach((k, i) => { const a = i * 3, b = (i + u) * 3; if (Hz[k] === 0) { const x = N1[a] + N1[b], y = N1[a + 1] + N1[b + 1], l = Math.hypot(x, y); if (l > .01) { N1[a] = N1[b] = x / l; N1[a + 1] = N1[b + 1] = y / l; N1[a + 2] = N1[b + 2] = 0; } } for (const [q, z] of [[a, 1], [b, -1]]) if (!(Math.hypot(N1[q], N1[q + 1], N1[q + 2]) > .01)) { N1[q] = N1[q + 1] = 0; N1[q + 2] = z; } }); for (let i = 0; i < N1.length; i++) nor.push(N1[i]); }
  // ---- on top of it: lines of icing and beads, on both sides
  const look = (F, x, y) => { const a = clamp((x + X) / h, 0, n - 1.001), b = clamp((y + X) / h, 0, n - 1.001), i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, k = j * m + i; return (F[k] * (1 - f) + F[k + 1] * f) * (1 - g) + (F[k + m] * (1 - f) + F[k + m + 1] * f) * g; };
  const stand = (x, y) => { const e = h * 1.2, a = (look(Hz, x - e, y) - look(Hz, x + e, y)) / (2 * e), b = (look(Hz, x, y - e) - look(Hz, x, y + e)) / (2 * e), l = Math.hypot(a, b, 1); return [look(Hz, x, y), a / l, b / l, 1 / l]; };
  let shoulder = null; const put = (x, y, z, a, b, c, u = x, v = y) => { pos.push(x, y, z); nor.push(a, b, c); tex.push(u, v); }, both = (from, f0) => { // the same again for the back
    const c = pos.length / 3 - from; for (let i = 0; i < c; i++) { const a = (from + i) * 3; pos.push(pos[a], pos[a + 1], -pos[a + 2]); nor.push(nor[a], nor[a + 1], -nor[a + 2]); tex.push(tex[(from + i) * 2], tex[(from + i) * 2 + 1]); } const e = idx.length; for (let i = f0; i < e; i += 3) idx.push(idx[i] + c, idx[i + 2] + c, idx[i + 1] + c); };
  const fine = n > 60, all = [...lines(relief.l), ...lines(relief.t), ...(up ? lines(relief.c) : [])], ownLines = (relief.l || []).length, total = [...all, ...holes].reduce((a, p) => a + lengthOf(p), 0), step = Math.max(fine ? .036 : .055, total / (fine ? 460 : 260)), K = fine ? 6 : 4, taken = new Map(), key = (x, y) => Math.floor((x + 2) / .04) * 200 + Math.floor((y + 2) / .04);
  // p: middle line; r: half width; ring: comes back to its start; from9: where each point takes its paint from
  const pipe = (p, r, ring = false, src = null) => {
    if (p.length < 2) return; const from = pos.length / 3, f0 = idx.length, c = p.length, rows = [];
    const add = (x, y, tx, ty, f, along, w9) => { const [z, a, b, q] = shoulder ? shoulder(x, y, tx, ty) : stand(x, y), l = Math.hypot(ty, tx) || 1; let sx = ty / l, sy = -tx / l, sz = 0; const d = sx * a + sy * b; sx -= a * d; sy -= b * d; sz -= q * d; const e = Math.hypot(sx, sy, sz) || 1; sx /= e; sy /= e; sz /= e; rows.push(pos.length / 3); for (let i = 0; i <= K; i++) { const w = (i / K - .5) * 3.7, s = Math.sin(w) * f, t = Math.cos(w) * f, o = r * .22, g = along * .8, nx = sx * s + a * t + tx / l * g, ny = sy * s + b * t + ty / l * g, nz = sz * s + q * t, v = Math.hypot(nx, ny, nz) || 1, X1 = x + (sx * s + a * t) * r + a * o, Y1 = y + (sy * s + b * t) * r + b * o; put(X1, Y1, z + (sz * s + q * t) * r + q * o, nx / v, ny / v, nz / v, w9 ? w9[0] : X1, w9 ? w9[1] : Y1); } };
    p.forEach(([x, y], i) => { const a = p[i ? i - 1 : ring ? c - 1 : 0], b = p[i < c - 1 ? i + 1 : ring ? 0 : c - 1], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1, ux = tx / l * r, uy = ty / l * r, w9 = src && src[i]; if (!i && !ring) { add(x - ux, y - uy, tx, ty, .12, -1, w9); add(x - ux * .7, y - uy * .7, tx, ty, .72, -.7, w9); } add(x, y, tx, ty, 1, 0, w9); if (i === c - 1 && !ring) { add(x + ux * .7, y + uy * .7, tx, ty, .72, .7, w9); add(x + ux, y + uy, tx, ty, .12, 1, w9); } });
    if (ring) rows.push(rows[0]); for (let i = 1; i < rows.length; i++) for (let k = 0; k < K; k++) { const a = rows[i - 1] + k, b = rows[i] + k; idx.push(a, b, a + 1, b, b + 1, a + 1); } both(from, f0); };
  const bead = (x, y, r) => { const from = pos.length / 3, f0 = idx.length, [z, a, b, q] = stand(x, y), seg = fine ? 14 : 9, ringN = fine ? 5 : 3; let sx = q, sy = 0, sz = -a; const l = Math.hypot(sx, sz) || 1; sx /= l; sz /= l; const tx = b * sz - q * sy, ty = q * sx - a * sz, tz = a * sy - b * sx, high = .8; put(x + a * r * high, y + b * r * high, z + q * r * high, a, b, q); for (let j = 1; j <= ringN; j++) { const w = j / ringN * 1.9, s = Math.sin(w), c = Math.cos(w); for (let i = 0; i < seg; i++) { const v = i / seg * TAU, e = Math.cos(v) * s, f = Math.sin(v) * s; put(x + (sx * e + tx * f + a * c * high) * r, y + (sy * e + ty * f + b * c * high) * r, z + (sz * e + tz * f + q * c * high) * r, sx * e + tx * f + a * c, sy * e + ty * f + b * c, sz * e + tz * f + q * c); } } for (let i = 0; i < seg; i++) idx.push(from, from + 1 + i, from + 1 + (i + 1) % seg); for (let j = 1; j < ringN; j++) for (let i = 0; i < seg; i++) { const o = from + 1 + (j - 1) * seg, a1 = o + i, b1 = o + (i + 1) % seg; idx.push(a1, a1 + seg, b1, b1, a1 + seg, b1 + seg); } both(from, f0); };
  const calm = (p, ring) => p.map((q, i) => { const c = p.length; if (!ring && (!i || i === c - 1)) return q; const a = p[(i + c - 1) % c], b = p[(i + 1) % c]; return [(a[0] + 2 * q[0] + b[0]) / 4, (a[1] + 2 * q[1] + b[1]) / 4]; });
  all.forEach((raw, id) => { // a line drawn twice is one line
    const [a, b, c, d] = boxOf(raw), r = clamp(.027 + Math.max(b - a, d - c) * .02, .03, .043), loop = id >= ownLines, p0 = evenly(raw, step), p = calm(loop ? p0.slice(0, -1) : p0, loop); let run = [], cut = false, first = null; const end = () => { if (!first) first = run; else if (run.length > 1) pipe(run, r); run = []; };
    p.forEach((q, i) => { const s = i * step, e = p[Math.min(p.length - 1, i + 1)], f = p[Math.max(0, i - 1)], l = Math.hypot(e[0] - f[0], e[1] - f[1]) || 1, tx = (e[0] - f[0]) / l, ty = (e[1] - f[1]) / l; let no = look(D, q[0], q[1]) < r * 1.25; const k0 = key(q[0], q[1]); if (!no && !(loop && p.length - i < 6)) for (const o of [0, 1, -1, 200, -200]) { const t = taken.get(k0 + o); if (t && (t[0] !== id || s - t[1] > .16) && Math.abs(t[2] * tx + t[3] * ty) > .8) no = true; } if (no) { cut = true; end(); return; } if (!taken.has(k0)) taken.set(k0, [id, s, tx, ty]); run.push(q); });
    if (loop && !cut) { pipe(run, r, true); return; } if (loop && first && first !== run && first.length && run.length && !(look(D, ...p[0]) < r * 1.25)) { pipe(run.concat(first), r); return; } end(); if (first.length > 1) pipe(first, r); });
  for (const raw of holes) { let area = 0; raw.forEach((a, i) => { const b = raw[(i + 1) % raw.length]; area += a[0] * b[1] - b[0] * a[1]; }); const wide = area < 0 ? .42 : .24; // the line round a hole lies on its shoulder, so that the hole reads from every side
    const L0 = lengthOf(raw), r = clamp(.024 + L0 * .008, .028, .04), p = calm(evenly([...raw, raw[0]], step).slice(0, -1), true), c = p.length, q = p.map(([x, y], i) => { const a = p[(i + c - 1) % c], b = p[(i + 1) % c], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; return [x + ty / l * r * 1.15, y - tx / l * r * 1.15]; }); shoulder = (x, y, tx, ty) => { const e = r * 1.15 / wide, k = round(e), H = thick * round(look(A.D, x, y) / .42), m = H * (1 - e) / k / wide, v = Math.hypot(m, 1), l = Math.hypot(tx, ty) || 1; return [H * k + r * .12, -ty / l * m / v, tx / l * m / v, 1 / v]; }; let run = [], src = [], whole = true; const runs = []; q.forEach((v, i) => { if (look(D, v[0], v[1]) < r * .35) { whole = false; if (run.length > 1) runs.push([run, src]); run = []; src = []; } else { run.push(v); src.push(p[i]); } }); if (whole) pipe(q, r, true, p); else { if (run.length > 1) runs.push([run, src]); for (const [a, b] of runs) pipe(a, r, false, b); } shoulder = null; }
  for (const [x, y, r] of relief.d || []) if (look(D, x / Q, y / Q) > .03) bead(x / Q, y / Q, r / Q);
  if (!up) for (const [x0, y0, x1, y1] of relief.k || []) { const from = pos.length / 3, seg = 10, r = .036; for (const [x, y] of [[x0 / Q, y0 / Q], [x1 / Q, y1 / Q]]) for (let i = 0; i < seg; i++) { const v = i / seg * TAU; put(x + Math.cos(v) * r, y, Math.sin(v) * r, Math.cos(v), 0, Math.sin(v), x, y1 / Q + .06); } for (let i = 0; i < seg; i++) { const a = from + i, b = from + (i + 1) % seg; idx.push(a, a + seg, b, b, a + seg, b + seg); } }
  const P = new Float32Array(pos), U = new Float32Array(P.length / 3 * 2); for (let i = 0; i < U.length; i++) U[i] = tex[i] / 2.3 + .5;
  if (B) for (let i = 0; i < u; i++) { // the wall of a hole wears the paint from beside it: seen from the front it has no width, so its own paint would be smeared
    const k = used[i], d = I[k] ? B.D[k] : Hz[k] === 0 && B.D[k] <= A.D[k] ? 0 : 9; if (d >= RIM) continue; let x = -nor[i * 3], y = -nor[i * 3 + 1]; const l = Math.hypot(x, y); if (l < .05) continue; x *= (RIM - d) / l; y *= (RIM - d) / l; for (const v of [i, i + u]) { U[v * 2] += x / 2.3; U[v * 2 + 1] += y / 2.3; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); g.userData.holes = holes; return g;
}
/** Two holes side by side are the toy's own eyes: [{ x, y, r }, { x, y, r }] from left to right, or null. */
export function eyeHoles(H) {
  if (!H || H.length < 2) return null; const c = H.map((p) => { const [a, b, d, e] = boxOf(p); return { x: (a + b) / 2, y: (d + e) / 2, r: Math.min(b - a, e - d) / 2, w: Math.max(b - a, e - d) / Math.max(.01, Math.min(b - a, e - d)) }; }); let best = null, bs = .3;
  for (const a of c) for (const b of c) { if (a.x >= b.x || a.w > 1.7 || b.w > 1.7 || a.r > .24 || b.r > .24 || a.y < -.35) continue; const gap = b.x - a.x; if (gap > 1.1 || gap < a.r + b.r) continue; const s = Math.abs(a.y - b.y) / gap + Math.abs(a.r - b.r) / Math.max(a.r, b.r) * .5 + Math.abs(a.x + b.x) * .15; if (s < bs) { bs = s; best = [a, b]; } }
  return best;
}
/** Small flat pictures: the line round every open hole, drawn after the clip is gone. */
export function rimLines(x, r, to, w) { x.save(); x.lineJoin = 'round'; x.lineWidth = w; x.strokeStyle = '#1b2a63'; x.beginPath(); cutPath(x, r, to); x.stroke(); x.restore(); }
/** Small flat pictures: cut the holes out of a path that is about to be clipped (use 'evenodd'), and shade the raised lines. */
export function cutPath(x, r, to) { for (const p of holesOf(r)) { p.forEach((a, i) => i ? x.lineTo(...to(a)) : x.moveTo(...to(a))); x.closePath(); } }
export function shadeLines(x, r, to, w) {
  if (!r) return; x.save(); x.lineCap = x.lineJoin = 'round'; const A = [...lines(r.l), ...lines(r.t), ...(r.up ? lines(r.c) : [])];
  for (const [c, d, k] of [['rgba(20,10,60,.28)', w * .28, 1], ['rgba(255,255,255,.5)', -w * .16, .3]]) { x.strokeStyle = x.fillStyle = c; x.lineWidth = w * k; for (const p of A) { x.beginPath(); p.forEach((a) => { const [u, v] = to(a); x.lineTo(u + d, v + d); }); x.stroke(); } for (const [a, b, q] of r.d || []) { const [u, v] = to([a / Q, b / Q]), e = Math.abs(to([q / Q, 0])[0] - to([0, 0])[0]); x.beginPath(); x.arc(u + d, v + d, e * (k === 1 ? 1 : .35), 0, TAU); x.fill(); } }
  x.restore();
}
/** Where a firework in this form gets its points: hole borders and lines, as [line, closed]. */
export const sparksOf = (r) => r ? [...holesOf(r), ...lines(r.l), ...lines(r.t), ...(r.up ? lines(r.c) : [])] : [];
