// Throwaway look-and-feel prototype for the design brainstorm. Not shipping code.
import * as THREE from 'three';
import { along, pieces } from './nearest.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { Glow, Finish } from './glow.js';
import { finishToy, setHero, finishDay, prewarm, setCalm, bulbs, bulbMaterial, bulbMatrix, BULBS } from './finish.js';
import { dining } from './room.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { reliefGeometry } from './relief.js';
import { whole, heroKit, reflections, gradePass, blobTexture, decal, soft } from './look-kit.js';
import { forest, cabin, groundH } from './look-outdoor.js';
import { iceLand } from './look-ice.js';
import { craftTable } from './look-felt.js';
import { speciesKit } from './trees.js';

const TAU = Math.PI * 2, GA = 2.399963;
const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const back = (t) => { t = clamp(t); const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
const C = (h) => new THREE.Color(h);

// ---------- the child's drawing -> a trunk line and a width at every height ----------
export function treeFromStroke(pts, base = 0.42, tidy = null) {
  const N = 64;
  let y0 = Infinity, y1 = -Infinity;
  for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  let h = y1 - y0;
  const cx = pts.reduce((a, p) => a + p[0], 0) / Math.max(1, pts.length);
  let r = [], c = [];
  if (pts.length < 4 || h < 0.5) { // a dot or a dash still becomes a little tree
    h = 2.0; for (let i = 0; i <= N; i++) { r.push(0.8 * (1 - i / N) + 0.03); c.push(cx); }
  } else {
    const L = Array(N + 1).fill(Infinity), R = Array(N + 1).fill(-Infinity);
    for (let i = 1; i < pts.length; i++) for (let k = 0; k <= 12; k++) {
      const x = lerp(pts[i - 1][0], pts[i][0], k / 12), y = lerp(pts[i - 1][1], pts[i][1], k / 12);
      const b = Math.round((y - y0) / h * N); L[b] = Math.min(L[b], x); R[b] = Math.max(R[b], x);
    }
    let lastL = cx, lastR = cx;
    for (let i = 0; i <= N; i++) { if (L[i] === Infinity) { L[i] = lastL; R[i] = lastR; } lastL = L[i]; lastR = R[i]; }
    for (let i = 0; i <= N; i++) { r.push((R[i] - L[i]) / 2); c.push((R[i] + L[i]) / 2); }
    const mean = r.reduce((a, b) => a + b) / r.length;
    if (mean < 0.12 * h) for (let i = 0; i <= N; i++) r[i] = Math.max(r[i], (tidy === null ? .3 : lerp(.09, .32, clamp(tidy * 1.6))) * h * (1 - i / N) + 0.03); // a single line is a trunk
    const soft = (A, n) => { for (let p = 0; p < n; p++) { const q = A.slice(); for (let i = 1; i < N; i++) A[i] = (q[i - 1] + 2 * q[i] + q[i + 1]) / 4; } }; soft(r, tidy === null ? 2 : 1 + Math.round(tidy * 16)); soft(c, 14); { const m = c.slice(0, 7).reduce((p, v) => p + v, 0) / 7; for (let i = 0; i < 7; i++) c[i] = lerp(m, c[i], i / 7); } // the edge stays the child's, the trunk stays calm
    for (let i = 0; i <= N; i++) r[i] = Math.max(r[i], .17 * Math.min(1, (1 - i / N) * 5)); // never a bare pole
    if (tidy) { // slide from the child's outline towards a well-grown fir of the same size
      const wide = clamp(r.slice().sort((a, b) => b - a)[2], .24 * h, .44 * h), k = smooth(tidy), foot = c.slice(0, 6).reduce((a, b) => a + b) / 6; for (let i = 0; i <= N; i++) { const u = i / N; r[i] = lerp(r[i], wide * (1 - u) ** .9 * (.9 + .16 * (1 - (u * 5) % 1)) + .03, k * k); c[i] = lerp(c[i], foot, k); } }
    if (h < 1.6) { const k = 1.6 / h; h = 1.6; r = r.map((v) => v * k); }
  }
  h = Math.min(h, 4.6);
  r = r.map((v) => clamp(v, 0.05, 2.2));
  const at = (a, u) => { const f = clamp(u) * N, i = Math.min(N - 1, Math.floor(f)); return lerp(a[i], a[i + 1], f - i); };
  return { h, base, r: (u) => at(r, u), c: (u) => at(c, u) - c[0], x: c[0], ra: r, ca: c };
}
export function treeFromForm(f, base = .42) { const r = f.r.slice(), c = f.c.slice(), N = r.length - 1, at = (a, u) => { const q = clamp(u) * N, i = Math.min(N - 1, Math.floor(q)); return lerp(a[i], a[i + 1], q - i); }; return { h: f.h, base, r: (u) => at(r, u), c: (u) => at(c, u) - c[0], x: f.x, ra: r, ca: c }; }
export const demoStroke = (() => { // wobbly, child-like outline
  const side = [[0, 4.25], [0.33, 3.5], [0.2, 3.42], [0.72, 2.62], [0.45, 2.55], [1.08, 1.62], [0.72, 1.55], [1.45, 0.42]];
  const R = rng(9), p = [];
  const push = (a, b) => { for (let k = 0; k < 9; k++) p.push([lerp(a[0], b[0], k / 9) + (R() - .5) * .035, lerp(a[1], b[1], k / 9) + (R() - .5) * .035]); };
  const l = side.map(([x, y]) => [-x * 1.04 - .02, y - .05 * x]).reverse(), all = [...l, ...side.slice(1).map(([x, y]) => [x * .97 + .04, y]), [0, .36], l[0]];
  for (let i = 1; i < all.length; i++) push(all[i - 1], all[i]);
  return p;
})();

// ---------- bough geometry per look ----------
function blade(out, p, d, len, w, col, R) {
  const up = Math.abs(d.y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const s = new THREE.Vector3().crossVectors(d, up).normalize().multiplyScalar(w), t = new THREE.Vector3().crossVectors(s, d).normalize().multiplyScalar(w);
  const tip = p.clone().addScaledVector(d, len), a = p.clone().add(s), b = p.clone().sub(s).add(t), c = p.clone().sub(s).sub(t);
  const frost = clamp(d.y * .9 + R() * .35 - .12), c0 = col.clone().multiplyScalar(.34 + R() * .2), c1 = col.clone().multiplyScalar(.95 + R() * .5).lerp(C(0xdcecff), frost * .3);
  const n = d.clone().multiplyScalar(.5).add(new THREE.Vector3(0, .75, 0)).normalize();
  for (const [u, v] of [[a, b], [b, c], [c, a]]) for (const [q, k] of [[u, c0], [v, c0], [tip, c1]]) { out.p.push(q.x, q.y, q.z); out.n.push(n.x, n.y, n.z); out.c.push(k.r, k.g, k.b); }
}
function firBough(seed, dense) {
  const R = rng(seed), o = { p: [], n: [], c: [] }, green = C(0x3fc474);
  const spine = (x) => new THREE.Vector3(x, -.2 * x * x + .1 * x ** 5, 0);
  const twig = (from, dir, len, m) => { for (let i = 0; i < m; i++) { const f = i / m, p = from.clone().addScaledVector(dir, f * len); p.y -= .12 * f * f * len; const a = i * GA + R(); const side = new THREE.Vector3(0, Math.cos(a), Math.sin(a)); const d = dir.clone().multiplyScalar(.85).addScaledVector(side, .8).normalize(); blade(o, p, d, .085 * (1 - .35 * f) + R() * .02, .0062, green, R); } };
  for (let i = 0; i < 46 * dense; i++) { const x = .08 + .92 * i / (46 * dense), a = i * GA; blade(o, spine(x), new THREE.Vector3(.8, Math.cos(a) * .75, Math.sin(a) * .75).normalize(), .1, .0065, green, R); }
  const T = Math.round(15 * dense);
  for (let i = 0; i < T; i++) for (const s of [-1, 1]) { const x = .1 + .84 * (i + (s > 0 ? .5 : 0)) / T; const dir = new THREE.Vector3(.72, .02 + R() * .12, s * .72).normalize(); twig(spine(x), dir, .4 * (1 - x) + .1, Math.round((11 * (1 - x) + 6) * dense)); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3));
  return g;
}
function lump(seed, detail, amt) { const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * 3.1 + seed) * Math.sin(y * 2.7 + seed * 2) * Math.sin(z * 3.3 + seed * 3); const k = 1 + amt * n; p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; }
function noiseTex(size, fn, rep = 1) { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); fn(x, size); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; return t; }

// ---------- a drawn outline -> a puffed-up 3D toy ----------
export const SHAPES = {
  star: Array.from({ length: 11 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .47 : 1; return [Math.cos(a) * r, -Math.sin(a) * r]; }),
  heart: Array.from({ length: 41 }, (_, i) => { const t = i / 40 * TAU; return [16 * Math.sin(t) ** 3 / 17, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17]; }),
  fish: [[-.95, .05], [-.7, .42], [-.2, .62], [.3, .45], [.55, .16], [.98, .55], [.88, 0], [1, -.52], [.55, -.14], [.25, -.48], [-.25, -.6], [-.72, -.36], [-.95, .05]],
  cat: [[-.78, .95], [-.72, .2], [-.8, -.25], [-.5, -.75], [0, -.9], [.5, -.75], [.82, -.2], [.72, .25], [.8, .98], [.34, .6], [-.3, .6], [-.78, .95]],
  rocket: [[0, 1.05], [.34, .5], [.36, -.2], [.72, -.72], [.3, -.6], [.16, -.95], [-.16, -.95], [-.3, -.6], [-.72, -.72], [-.36, -.2], [-.34, .5], [0, 1.05]],
  blob: Array.from({ length: 25 }, (_, i) => { const t = i / 24 * TAU, r = .8 + .16 * Math.sin(3 * t); return [Math.cos(t) * r, Math.sin(t) * r]; }),
};
const fitShape = (pts) => { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (const [x, y] of pts) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } const s = 2 / Math.max(b - a, d - c, 1e-3); return [pts.map(([x, y]) => [(x - (a + b) / 2) * s, (y - (c + d) / 2) * s]), Math.max(b - a, d - c)]; };
export function normaliseShape(pts) {
  const [q, size] = fitShape(pts); if (pts.length < 3 || size < 26) return SHAPES.blob; // a dot is a ball
  let hit = 0; for (let j = 0; j < 24; j++) for (let i = 0; i < 24; i++) { const x = (i + .5) / 12 - 1, y = (j + .5) / 12 - 1; let w = 0; for (let k = 0; k < q.length; k++) { const [x1, y1] = q[k], [x2, y2] = q[(k + 1) % q.length]; if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) w += y2 > y1 ? 1 : -1; } if (w) hit++; }
  if (hit / 144 > .55) { q.push(q[0].slice()); return q; }
  // a line with nothing inside becomes a chunky ribbon that follows it
  let L = 0; const acc = [0]; for (let i = 1; i < q.length; i++) { L += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); acc.push(L); }
  const n = clamp(Math.round(L / .16), 6, 40), P = []; for (let i = 0, k = 1; i <= n; i++) { const t = i / n * L; while (k < q.length - 1 && acc[k] < t) k++; const f = clamp((t - acc[k - 1]) / (acc[k] - acc[k - 1] || 1)); P.push([lerp(q[k - 1][0], q[k][0], f), lerp(q[k - 1][1], q[k][1], f)]); }
  const w = .3, dir = (i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }, o = [];
  for (let i = 0; i <= n; i++) o.push([P[i][0] - Math.sin(dir(i)) * w, P[i][1] + Math.cos(dir(i)) * w]);
  for (let k = 1; k < 6; k++) { const a = dir(n) + Math.PI / 2 - k * Math.PI / 6; o.push([P[n][0] + Math.cos(a) * w, P[n][1] + Math.sin(a) * w]); }
  for (let i = n; i >= 0; i--) o.push([P[i][0] + Math.sin(dir(i)) * w, P[i][1] - Math.cos(dir(i)) * w]);
  for (let k = 1; k < 6; k++) { const a = dir(0) - Math.PI / 2 - k * Math.PI / 6; o.push([P[0][0] + Math.cos(a) * w, P[0][1] + Math.sin(a) * w]); }
  const [r] = fitShape(o); r.push(r[0].slice()); return r;
}
const even = (p, n) => { const a = [0]; for (let i = 1; i < p.length; i++) a.push(a[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const L = a[a.length - 1], o = []; for (let i = 0, k = 1; i < n; i++) { const t = i / n * L; while (k < p.length - 1 && a[k] < t) k++; const f = clamp((t - a[k - 1]) / (a[k] - a[k - 1] || 1)); o.push([lerp(p[k - 1][0], p[k][0], f), lerp(p[k - 1][1], p[k][1], f)]); } return o; };
export function tidyShape(closed, t) { // 0 keeps every spike the child drew; only a high setting tidies into a known shape
  const n = 200; let p = even(closed, n);
  for (let k = 0; k < Math.round(t * t * 36); k++) p = p.map((_, i) => [0, 1].map((d) => (p[(i + n - 1) % n][d] + 2 * p[i][d] + p[(i + 1) % n][d]) / 4));
  const know = ['star', 'heart', 'round', 'fish']; let best = null, bd = .27; if (t > .55) for (const s of know) { const q = even(s === 'round' ? Array.from({ length: 49 }, (_, i) => [Math.cos(i / 48 * TAU), Math.sin(i / 48 * TAU)]) : SHAPES[s], n); for (const dir of [1, -1]) for (let sh = 0; sh < n; sh += 2) { let e = 0; for (let i = 0; i < n; i += 5) { const b = q[((dir * i + sh) % n + n) % n]; e += Math.hypot(p[i][0] - b[0], p[i][1] - b[1]); } e /= n / 5; if (e < bd) { bd = e; best = p.map((_, i) => q[((dir * i + sh) % n + n) % n]); } } }
  if (best) { const k = clamp((t - .55) / .35); p = p.map((a, i) => [lerp(a[0], best[i][0], k), lerp(a[1], best[i][1], k)]); }
  const [r] = fitShape(p); r.push(r[0].slice()); return r;
}
/** 1 where a closed line (without its first point again) turns a clear corner, seen over w points to both sides; only the sharpest point of each. */
function cornerAt(P, w) {
  const n = P.length, a = P.map((p, i) => { const b = P[(i + n - w) % n], c = P[(i + w) % n], u = Math.atan2(p[1] - b[1], p[0] - b[0]), v = Math.atan2(c[1] - p[1], c[0] - p[0]); return Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u))); });
  return a.map((v, i) => { if (v < .8) return 0; for (let k = 1; k <= w; k++) if (a[(i + k) % n] > v || a[(i + n - k) % n] >= v) return 0; return 1; });
}
/** The tidied outline gets back the clear corners of the drawn one: the nearest point goes there. Both closed, in the same units. */
export function keepCorners(tidied, drawn) {
  const D = drawn.slice(0, -1), o = tidied.slice(0, -1).map((p) => p.slice()); if (D.length < 30) return tidied;
  cornerAt(D, 5).forEach((c, i) => { if (!c) return; let b = -1, d = .075; o.forEach((p, k) => { const e = Math.hypot(p[0] - D[i][0], p[1] - D[i][1]); if (e < d) { d = e; b = k; } }); if (b >= 0) o[b] = D[i].slice(); });
  o.push(o[0].slice()); return o;
}
// Any drawing becomes one solid body with exactly the outline that was drawn. A loop is filled, an open line stays a line, loose parts get joined.
export function bodyFromStrokes(S, fine = 0) { // fine: 0 = the soft line of a thick pen, 1 = corners as they were drawn // S: arrays of [x,y], y up. Returns { points (closed), inside: lines to draw on the toy, same units }
  let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (const s of S) for (const [x, y] of s) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); }
  const N = 300, k = 246 / Math.max(b - a, d - c, 50), X = (x) => (x - (a + b) / 2) * k + N / 2, Y = (y) => N / 2 - (y - (c + d) / 2) * k, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d', { willReadFrequently: true }); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#000';
  S = S.map((s) => { let L = 0, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; s.forEach(([x, y], i) => { if (i) L += Math.hypot(x - s[i - 1][0], y - s[i - 1][1]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }); const z = Math.max(x1 - x0, y1 - y0, 1), e = s[s.length - 1]; return L > 2.1 * z && Math.hypot(e[0] - s[0][0], e[1] - s[0][1]) < .3 * z ? [...s, s[0]] : s; }); // a nearly closed line is closed
  S = S.map((s) => s.flatMap((p, i) => { const o = s[i - 1], n = o ? Math.ceil(Math.hypot(p[0] - o[0], p[1] - o[1]) * k / 8) : 1; return Array.from({ length: Math.max(1, n) }, (_, j) => j === Math.max(1, n) - 1 ? p : [lerp(o[0], p[0], (j + 1) / n), lerp(o[1], p[1], (j + 1) / n)]); })); // a quick finger leaves only the two ends of a line, and those lie on the neighbours: without points between them the line counted as inside and was lost
  let W = 24, bridged = false; const pen = (s) => { g.lineWidth = W; g.beginPath(); s.forEach(([x, y]) => g.lineTo(X(x), Y(y))); g.lineTo(X(s[s.length - 1][0]) + .1, Y(s[s.length - 1][1])); g.stroke(); };
  const solid = () => { const D = g.getImageData(0, 0, N, N).data, m = new Uint8Array(N * N).fill(1), q = [0]; m[0] = 0; for (let h = 0; h < q.length; h++) { const p = q[h], x = p % N; for (const o of [x ? p - 1 : -1, x < N - 1 ? p + 1 : -1, p - N, p + N]) if (o >= 0 && o < N * N && m[o] && D[o * 4 + 3] < 110) { m[o] = 0; q.push(o); } } return m; }; // everything the lines enclose
  const at = (m, [x, y]) => m[Math.round(Y(y)) * N + Math.round(X(x))] || 0, draw = (L) => { g.clearRect(0, 0, N, N); L.forEach(pen); };
  let inside = []; if (S.length > 1) { const wide = (s) => { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (const [x, y] of s) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } return (b - a) * (d - c); }, big = S.reduce((p, s) => wide(s) > wide(p) ? s : p); draw([big]); const m0 = solid(); /* inside the biggest line alone is inside anyway: many dots cost nothing */ inside = S.filter((s) => { if (s !== big && s.filter((p) => at(m0, p)).length / s.length > .93) return true; draw(S.filter((q) => q !== s)); const m = solid(); return s.filter((p) => at(m, p)).length / s.length > .93; }); } let main = S.filter((s) => !inside.includes(s)); if (!main.length) main = [inside.shift()];
  draw(main); let m = solid(); if (m.reduce((p, v) => p + v, 0) < 9500) { W = 36; draw(main); m = solid(); } // a thin line gets a bit more body to paint on
  for (let t = 0; t < 40; t++) { // join loose parts with the shortest bridge
    const id = new Int32Array(N * N), parts = []; for (let i = 0; i < N * N; i++) if (m[i] && !id[i]) { const q = [i], e = []; id[i] = parts.length + 1; for (let h = 0; h < q.length; h++) { const p = q[h]; let edge = false; for (const o of [p - 1, p + 1, p - N, p + N]) { if (!m[o]) edge = true; else if (!id[o]) { id[o] = parts.length + 1; q.push(o); } } if (edge) e.push([p % N, p / N | 0]); } parts.push(e); }
    if (parts.length < 2) break; bridged = true; let best = [1e9]; const step = Math.max(2, Math.round(parts[0].length / 260)); for (let j = 1; j < parts.length; j++) for (let p = 0; p < parts[0].length; p += step) for (let q = 0; q < parts[j].length; q += 3) { const A = parts[0][p], B = parts[j][q], e = (A[0] - B[0]) ** 2 + (A[1] - B[1]) ** 2; if (e < best[0]) best = [e, A, B]; } g.lineWidth = W; g.beginPath(); g.moveTo(...best[1]); g.lineTo(...best[2]); g.stroke(); m = solid();
  }
  // the same with a thin pen: spikes stay pointed and the gaps between them open. Lines that enclose nothing keep the thick pen, and a shape that only the thick pen closes stays as it is.
  function crisp() {
    const w = W, thin = lerp(w, 7, fine), r = (w - thin) / 2, ring = (q, R) => Array.from({ length: q }, (_, i) => [Math.round(Math.cos(i * TAU / q) * R), Math.round(Math.sin(i * TAU / q) * R)]);
    const less = (a, R) => { const o = new Uint8Array(N * N), D = ring(16, R); for (let y = 14; y < N - 14; y++) for (let x = 14; x < N - 14; x++) { const k = y * N + x; o[k] = a[k] && D.every(([u, v]) => a[k + u + v * N]) ? 1 : 0; } return o; };
    const more = (a, R) => { const o = a.slice(); for (let y = 14; y < N - 14; y++) for (let x = 14; x < N - 14; x++) if (a[y * N + x]) for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) if (u * u + v * v <= R * R) o[(y + v) * N + x + u] = 1; return o; };
    W = thin; g.lineJoin = 'miter'; g.miterLimit = 4; draw(main); W = w; g.lineJoin = 'round'; const a = solid(), sum = (l) => l.reduce((p, v) => p + v, 0);
    if (sum(a) < .82 * sum(less(m, r))) return null;
    const fat = more(less(a, 6), 7), seen = new Uint8Array(N * N); let o = a;
    for (let i = 0; i < N * N; i++) if (a[i] && !fat[i] && !seen[i]) { const q = [i]; seen[i] = 1; let x0 = N, x1 = 0, y0 = N, y1 = 0; for (let h = 0; h < q.length; h++) { const p = q[h], x = p % N, y = p / N | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (const e of [p - 1, p + 1, p - N, p + N]) if (a[e] && !fat[e] && !seen[e]) { seen[e] = 1; q.push(e); } }
      if (Math.max(x1 - x0, y1 - y0) > 34) { const l = new Uint8Array(N * N); for (const p of q) l[p] = 1; const f = more(l, Math.round(r)); if (o === a) o = a.slice(); for (let k = 0; k < N * N; k++) if (f[k]) o[k] = 1; } }
    const s = o.indexOf(1), q = [s], id = new Uint8Array(N * N); id[s] = 1; for (let h = 0; h < q.length; h++) for (const e of [q[h] - 1, q[h] + 1, q[h] - N, q[h] + N]) if (o[e] && !id[e]) { id[e] = 1; q.push(e); }
    return q.length > .97 * sum(o) ? id : null;
  }
  // where a single line runs across the inside of its own shape, keep it as a drawn line
  const deep = (x, y) => { for (let i = 0; i < 8; i++) if (!m[Math.round(y + Math.sin(i * TAU / 8) * W * .85) * N + Math.round(x + Math.cos(i * TAU / 8) * W * .85)]) return false; return true; };
  const own = inside.length; for (const s of main) { let run = []; const end = () => { if (run.length > 7 && run.length > s.length * .2) inside.push(run); run = []; }; for (const p of s) if (deep(X(p[0]), Y(p[1]))) run.push(p); else end(); end(); }
  if (fine > 0 && !bridged) m = crisp() || m;
  const on = (x, y) => x >= 0 && y >= 0 && x < N && y < N && m[y * N + x], s0 = m.indexOf(1), out = [], R8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], sx = s0 % N, sy = s0 / N | 0; let x = sx, y = sy, dir = 6; // walk round the outer edge
  for (let n = 0; n < 9000; n++) { out.push([x, y]); let f = false; for (let i = 0; i < 8; i++) { const e = (dir + 6 + i) % 8, nx = x + R8[e][0], ny = y + R8[e][1]; if (on(nx, ny)) { x = nx; y = ny; dir = e; f = true; break; } } if (!f || (x === sx && y === sy && n > 8)) break; }
  let P = out.filter((_, i) => i % 2 === 0).map(([x, y]) => [x, -y]); const turns = fine > 0 ? cornerAt(P, 5) : null; for (let t = 0; t < 4; t++) P = P.map((p, i) => turns && turns[i] && t > 1 - fine ? p : [0, 1].map((q) => (P[(i + P.length - 1) % P.length][q] + 2 * p[q] + P[(i + 1) % P.length][q]) / 4));
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const [x, y] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const f = 2 / Math.max(x1 - x0, y1 - y0), fit = ([x, y]) => [(x - (x0 + x1) / 2) * f, (y - (y0 + y1) / 2) * f];
  const points = P.map(fit); points.push(points[0].slice()); return { points, own, fit: { k: k * f, x: (N / 2 - (a + b) / 2 * k - (x0 + x1) / 2) * f, y: (-N / 2 - (c + d) / 2 * k - (y0 + y1) / 2) * f }, inside: inside.map((s) => s.map(([x, y]) => fit([X(x), -Y(y)]))) };
}
const topOf = (o) => { let t = -9; for (let i = 0; i < o.length; i++) { const [a, b] = o[(i || o.length) - 1], [c, d] = o[i]; if ((a > 1e-4) !== (c > 1e-4)) t = Math.max(t, b + (d - b) * (0 - a) / (c - a)); } return t < -1 ? .8 : t - .06; };
const soften = (p) => { for (let k = 0; k < 2; k++) { const q = []; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]]; q.push([lerp(a[0], b[0], .16), lerp(a[1], b[1], .16)], [lerp(a[0], b[0], .84), lerp(a[1], b[1], .84)]); } q.push(q[0].slice()); p = q; } return p; };
const puffs = new WeakMap();
export function puffGeometry(raw, thick = .42, n = 76) { // the same drawing is only ever puffed up once
  const had = puffs.get(raw), key = thick + '/' + n; if (had && had[key]) return had[key]; const g = puffOnce(raw, thick, n); puffs.set(raw, { ...had, [key]: g }); return g;
}
function puffOnce(raw, thick, n) {
  let pts = raw; if (pts.length > 240) { const k = Math.ceil(pts.length / 220); pts = pts.filter((_, i) => i % k === 0); pts.push(pts[0].slice()); } else if (pts.length < 30) pts = soften(pts);
  const S = 1.12, { inside } = along(pts);
  let segs = []; for (let i = 1; i < pts.length; i++) { const [x1, y1] = pts[i - 1], [x2, y2] = pts[i], l = Math.hypot(x2 - x1, y2 - y1), m = Math.max(1, Math.ceil(l / .12)); if (l < 1e-5) continue; const nx = -(y2 - y1) / l * .03, ny = (x2 - x1) / l * .03; for (let k = 0; k < m; k++) { const a = [lerp(x1, x2, k / m), lerp(y1, y2, k / m)], b = [lerp(x1, x2, (k + 1) / m), lerp(y1, y2, (k + 1) / m)], cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2; if (inside(cx + nx, cy + ny) && inside(cx - nx, cy - ny)) continue; segs.push([a, b]); } }
  const E9 = segs.length ? pieces(segs.flatMap((q) => q[0]), segs.flatMap((q) => q[1])) : null, edge = (x, y) => { if (!E9) return [9, x, y]; const e = E9.near(x, y), l = Math.sqrt(e.d2); return l < 9 ? [l, e.x, e.y] : [9, x, y]; };
  const V = [], H = new Float32Array((n + 1) ** 2), I = new Uint8Array((n + 1) ** 2), D = new Float32Array((n + 1) ** 2);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = (i / n * 2 - 1) * S, y = (j / n * 2 - 1) * S, k = j * (n + 1) + i, [d, bx, by] = edge(x, y), ins = inside(x, y); I[k] = ins ? 1 : 0; V.push(ins ? [x, y] : [bx, by]); H[k] = ins ? thick * Math.sqrt(1 - (1 - clamp(d / .42)) ** 2) : 0; D[k] = ins ? d : 0; }
  for (let s = 0; s < 3; s++) { const q = H.slice(); for (let j = 1; j < n; j++) for (let i = 1; i < n; i++) { const k = j * (n + 1) + i; if (D[k] > .07 && I[k - 1] && I[k + 1] && I[k - n - 1] && I[k + n + 1]) H[k] = (q[k] * 2 + q[k - 1] + q[k + 1] + q[k - n - 1] + q[k + n + 1]) / 6; } }
  const pos = [], uv = [], idx = [], m = (n + 1) ** 2;
  for (const s of [1, -1]) for (let k = 0; k < m; k++) { pos.push(V[k][0], V[k][1], H[k] * s); uv.push(V[k][0] / 2.3 + .5, V[k][1] / 2.3 + .5); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; if (I[a] + I[b] + I[c] + I[d] === 0) continue; const all = I[a] && I[b] && I[c] && I[d]; for (const [p, q, r] of [[a, b, d], [a, d, c]]) { if (!all) { const x = (V[p][0] + V[q][0] + V[r][0]) / 3, y = (V[p][1] + V[q][1] + V[r][1]) / 3; if (!inside(x, y) && edge(x, y)[0] > .005) continue; } idx.push(p, q, r, p + m, r + m, q + m); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  { const q = g.attributes.normal; for (let k = 0; k < q.count; k++) { const l = Math.hypot(q.getX(k), q.getY(k), q.getZ(k)); if (!(l > .01)) q.setXYZ(k, 0, 0, k < m ? 1 : -1); } }
  const N = g.attributes.normal; for (let k = 0; k < m; k++) if (H[k] === 0) { const z = 0, x = N.getX(k) + N.getX(k + m), y = N.getY(k) + N.getY(k + m), l = Math.hypot(x, y); if (l < .01) continue; N.setXYZ(k, x / l, y / l, z); N.setXYZ(k + m, x / l, y / l, z); }
  return g;
}
const canvasTex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
export function paintTexture(base, pattern, accents = ['#fff3c9', '#ffffff']) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), R = rng(pattern.length * 77 + 5);
  x.fillStyle = base; x.fillRect(0, 0, 512, 512); x.lineCap = x.lineJoin = 'round';
  const wob = (y, amp, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); for (let i = -10; i <= 530; i += 14) x.lineTo(i, y + Math.sin(i / 34) * amp + (R() - .5) * 5); x.stroke(); };
  const eye = (a, b, r = 20) => { x.fillStyle = '#fff'; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); x.fillStyle = '#24203a'; x.beginPath(); x.arc(a + 3, b + 2, r * .58, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(a + 7, b - 5, r * .2, 0, TAU); x.fill(); };
  if (pattern === 'zig') { wob(190, 20, 24, accents[0]); wob(258, 20, 16, accents[1]); wob(330, 20, 24, accents[0]); }
  if (pattern === 'dots') for (let i = 0; i < 46; i++) { x.fillStyle = accents[i % 2]; x.beginPath(); x.arc(50 + (i % 8) * 60 + (i >> 3) % 2 * 30, 70 + (i >> 3) * 66, 13 + R() * 6, 0, TAU); x.fill(); }
  if (pattern === 'fish') { for (let i = 0; i < 4; i++) { x.strokeStyle = accents[0]; x.lineWidth = 15; x.beginPath(); x.arc(215 + i * 55, 256, 66, -1, 1); x.stroke(); } eye(125, 226, 23); }
  if (pattern === 'cat') { eye(180, 236, 27); eye(330, 238, 27); x.fillStyle = '#ff8fb0'; x.beginPath(); x.ellipse(255, 288, 17, 12, 0, 0, TAU); x.fill(); x.strokeStyle = '#24203a'; x.lineWidth = 8; for (const s of [-1, 1]) { x.beginPath(); x.arc(255 + s * 19, 304, 19, .2, 2.9); x.stroke(); for (const k of [-10, 14]) { x.beginPath(); x.moveTo(255 + s * 78, 296 + k); x.lineTo(255 + s * 142, 288 + k * 2); x.stroke(); } } x.strokeStyle = accents[0]; x.lineWidth = 16; for (const k of [-34, 0, 34]) { x.beginPath(); x.moveTo(255 + k, 118); x.lineTo(255 + k, 168); x.stroke(); } }
  if (pattern === 'rocket') { x.fillStyle = accents[0]; x.beginPath(); x.arc(256, 205, 42, 0, TAU); x.fill(); x.fillStyle = '#63c7ff'; x.beginPath(); x.arc(256, 205, 28, 0, TAU); x.fill(); wob(320, 6, 20, accents[0]); wob(355, 6, 12, accents[1]); }
  if (pattern === 'glitter' || pattern === 'heart') for (let i = 0; i < 420; i++) { x.fillStyle = i % 3 ? 'rgba(255,255,255,.75)' : accents[0]; x.beginPath(); x.arc(R() * 512, R() * 512, 1 + R() * 3.2, 0, TAU); x.fill(); }
  if (pattern === 'heart') { x.strokeStyle = accents[1]; x.lineWidth = 15; x.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40 * TAU; x.lineTo(256 + 16 * Math.sin(t) ** 3 * 7, 262 - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 7); } x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// shade: colour lifted into the dark parts; vig: colour the corners are multiplied with
const GRADE = {
  room: { shade: [0x3a3f9c, 0x7a4a9c, 0xa58a70], sk: [.05, .045, .02], vig: [0x6a72c0, 0xb088a8, 0xd8c0b0], vk: [.75, .6, .4], sat: [1.06, 1.06, 1.06] },
  night: { shade: [0x2a48c0, 0x4a62c8, 0x5a8ac0], sk: [.05, .05, .02], vig: [0x6a86e0, 0x98a4dc, 0xa8c4e8], vk: [.75, .55, .45], sat: [1.08, 1.1, 1.1] },
  ice: { shade: [0x2a58d0, 0x3a7ad0, 0x3a8ac8], sk: [.05, .05, .02], vig: [0x6a8ce8, 0x8caee0, 0x9cc8ec], vk: [.75, .55, .45], sat: [1.08, 1.1, 1.1] },
  felt: { shade: [0x4040a8, 0x8a4a80, 0xa58a60], sk: [.05, .04, .02], vig: [0x7078c8, 0xc09098, 0xdcc4a4], vk: [.75, .6, .45], sat: [1.06, 1.08, 1.06] },
};
// ================================================================= the lab
let mute9 = false; // this chip does not report finished shaders; known for all places once it has been seen
export const createLab = (canvas, opt) => whole(labBit(canvas, opt));
export function* labBit(canvas, opt = {}) {
  const look = opt.look || 'night', dense = opt.dense || 1; let W0 = opt.width, H0 = opt.height;
  const room = look === 'room', night = look === 'night' || room, felt = look === 'felt', ice = look === 'ice';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !!opt.still, preserveDrawingBuffer: !!opt.still, powerPreference: 'high-performance' });
  renderer.setPixelRatio(opt.dpr || 1); renderer.setSize(W0, H0, false);
  if (!opt.still) renderer.debug.checkShaderErrors = false; // asking for errors makes the game stand still until the shader is built: 16 s on a phone
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; // this three.js turns the soft type into this one, but only after the first shaders are built
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = night ? 1.12 : felt ? .72 : .74;
  // Runs a piece of drawing without drawing. Returns the shaders it needs as a list of small steps: each asks for one and says which material it was.
  function ask(draw) {
    const seen = new Set(), list = [], was = [renderer.render, renderer.renderBufferDirect], one = (o, c, sc, m) => { const k = m || o.material; if (Array.isArray(k) || !k || seen.has(k.uuid + (o.isInstancedMesh ? 1 : o.isSkinnedMesh ? 2 : 0))) return; seen.add(k.uuid + (o.isInstancedMesh ? 1 : o.isSkinnedMesh ? 2 : 0)); const rt = renderer.getRenderTarget(); list.push(() => {
      const had = o.material, kids = o.children, fog = scene.fog, e = scene.environment, at = renderer.getRenderTarget(); o.material = k; o.children = []; if (m) scene.fog = scene.environment = null; renderer.setRenderTarget(rt);
      try { renderer.compile(o, c, sc); } finally { renderer.setRenderTarget(at); o.material = had; o.children = kids; scene.fog = fog; scene.environment = e; } return k; }); };
    renderer.render = (o, c) => o.traverse((q) => { if (q.material) one(q, c, o); }); renderer.renderBufferDirect = (c, sc, geo, m, o) => one(o, c || cam, scene, m);
    try { draw(); } finally { [renderer.render, renderer.renderBufferDirect] = was; } return list;
  }
  // Some graphics chips never report a finished shader. When nothing has got ready for a while, the state of the link is asked for instead: that
  // question waits for the answer, but it always gets one. After the first such case the patience is short, for the others will be the same.
  const sure = new WeakMap(); let okAt = 0, pushed = 0;
  const ready1 = (p) => { const a = sure.get(p); if (a === true) return true; const t = performance.now(); if (p.isReady()) { sure.set(p, true); okAt = t; return true; } if (a === undefined) { sure.set(p, t); return false; }
    if (t - Math.max(a, okAt) < (mute9 ? 30 : 4000)) return false; const gl = renderer.getContext(); gl.getProgramParameter(p.program, gl.LINK_STATUS); pushed++; mute9 = true; sure.set(p, true); okAt = performance.now(); return true; };
  const built = (m) => { const P = renderer.properties.get(m).programs; if (P) for (const p of P.values()) if (!ready1(p)) return false; return true; };
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, W0 / H0, .1, 120);

  // --- reflections and the light that keeps the child's colours true
  const env = reflections(renderer, scene, look, ask), askEnv = () => env.ask(TODAY); let envOK = !!opt.still;
  const HK = heroKit(), hero = HK.hero, ticks = []; setHero(hero);

  // --- lights
  // --- light is data: [night, dusk, day] for every place
  const tods = [], lamps = [], c3 = (a, t) => t < .5 ? C(a[0]).lerp(C(a[1]), t * 2) : C(a[1]).lerp(C(a[2]), t * 2 - 1), n3 = (a, t) => t < .5 ? lerp(a[0], a[1], t * 2) : lerp(a[1], a[2], t * 2 - 1);
  // key: sun or moon with shadow; fill: soft light from the camera side; rim: the edge light on the tree and toys
  const D3 = room ? { key: [0x86a4ff, 0xffb27c, 0xfff0d6], ki: [1.8, 4.2, 4.4], kp: [[6.5, 7, -9.5], [-3.6, 5.6, -9.5], [-6, 7.5, -9.5]], hs: [0x7a7cd0, 0xe4d8ee, 0xffffff], hg: [0x5a3a3c, 0xa88a7c, 0xd9c0a8], hi: [.95, 1.45, 1.7], fill: [0xa9a4e8, 0xffeadb, 0xffffff], fi: [.5, .75, 1.05], env: [.3, .42, .5], ex: [1.08, .98, .9], fog: [0x2b3f7d, 0xc79ab4, 0xcfe4f4], rim: [0xffb27a, 0xffc890, 0xfff4e0], rk: [.75, .8, .5], rd: [-.75, .45, -.45], lo: [.46, .5, .56], hh: [1.22, 1.24, 1.2], tint: [.18, .16, .12] }
    : night ? { key: [0x9dbcff, 0xffb886, 0xfff2da], ki: [2.0, 3.8, 2.2], kp: [[5.5, 8, -5], [-7.5, 4.4, -2.6], [-6, 8.5, 3.2]], hs: [0x4d6ed0, 0x9db8f2, 0xbfdcff], hg: [0x24367c, 0xa89cc0, 0xb8cbea], hi: [1.15, 1.2, 1.0], fill: [0x8fb0ff, 0xe8e4ff, 0xffffff], fi: [.5, .4, .4], env: [.4, .45, .45], ex: [1.1, .96, .86], fog: [0x3554a8, 0xdcb6b8, 0xcfe5f6], rim: [0xa9ccff, 0xffc08a, 0xffffff], rk: [1.25, 1.35, .6], rd: [-.6, .5, -.62], lo: [.56, .52, .58], hh: [1.2, 1.26, 1.26], tint: [.15, .16, .12] }
    : felt ? { key: [0x9fb0ff, 0xffc79a, 0xfff2de], ki: [1.0, 2.5, 2.6], kp: [[4, 8, 3.5], [-5, 6.5, 3.6], [-4.5, 8, 5]], hs: [0x7078d0, 0xe6d4ee, 0xffffff], hg: [0x4a3340, 0xb58c78, 0xd9bf9c], hi: [.75, 1.0, 1.1], fill: [0xa0a8f0, 0xffeee0, 0xffffff], fi: [.3, .4, .35], env: [.25, .35, .42], ex: [1.05, .92, .84], fog: [0, 0, 0], rim: [0xb9c4ff, 0xffd2a0, 0xffffff], rk: [.8, .7, .45], rd: [.6, .5, -.6], lo: [.44, .48, .52], hh: [1.2, 1.24, 1.24], tint: [.22, .18, .1] }
    : { key: [0x9fc0ff, 0xffc0b0, 0xfff6e6], ki: [2.0, 3.4, 2.1], kp: [[5, 8, -5], [7, 4.8, -3], [-5, 8.5, 2.5]], hs: [0x5a78e0, 0xa8c4f8, 0xd4ebff], hg: [0x2a4c9c, 0x86b4dc, 0xa8dcf4], hi: [1.15, 1.1, .95], fill: [0x9db8ff, 0xe2dcff, 0xffffff], fi: [.55, .55, .5], env: [.5, .55, .5], ex: [1.06, .92, .84], fog: [0x3f62bc, 0xdcc4e0, 0xcfeaf8], rim: [0x9fe0ff, 0xffc4b0, 0xffffff], rk: [1.3, 1.3, .7], rd: [.62, .5, -.6], lo: [.56, .52, .58], hh: [1.2, 1.24, 1.24], tint: [.15, .16, .12] };
  const key = new THREE.DirectionalLight(); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); const sw = room ? 8 : 6; Object.assign(key.shadow.camera, { left: -sw, right: sw, top: sw + 1, bottom: -sw, near: 1, far: 34 }); key.shadow.bias = -.0006; key.shadow.normalBias = .03; key.shadow.radius = 6; scene.add(key);
  const hemi = new THREE.HemisphereLight(); scene.add(hemi); const fill = new THREE.DirectionalLight(); fill.position.set(-1.5, 4.5, 9); scene.add(fill);
  tods.push((t) => {
    if (envOK) env(t); key.color.copy(c3(D3.key, t)); key.intensity = n3(D3.ki, t); key.position.set(...[0, 1, 2].map((i) => n3(D3.kp.map((p) => p[i]), t)));
    hemi.color.copy(c3(D3.hs, t)); hemi.groundColor.copy(c3(D3.hg, t)); hemi.intensity = n3(D3.hi, t); fill.color.copy(c3(D3.fill, t)); fill.intensity = n3(D3.fi, t);
    scene.environmentIntensity = n3(D3.env, t); renderer.toneMappingExposure = n3(D3.ex, t); if (scene.fog) scene.fog.color.copy(c3(D3.fog, t));
    const u = HK.U; u.hLo.value = n3(D3.lo, t) / n3(D3.ex, t); u.hHi.value = n3(D3.hh, t) / n3(D3.ex, t); u.hTint.value = n3(D3.tint, t); u.hRim.value.copy(c3(D3.rim, t)).multiplyScalar(n3(D3.rk, t)); HK.setDir(...D3.rd);
  });

  const world = new THREE.Group(), stage = new THREE.Group(); scene.add(world, stage);
  const R0 = rng(4);
  const glowTex = soft(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.12, 'rgba(255,255,255,.62)'); g.addColorStop(.3, 'rgba(255,255,255,.22)'); g.addColorStop(.6, 'rgba(255,255,255,.05)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const sprite = (col, s, x, y, z, op = 1, parent = world) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.position.set(x, y, z); m.scale.setScalar(s); parent.add(m); return m; };
  const blob = blobTexture(), G0 = { turns: [], tall: H0 > W0, world, scene, room, tods, ticks, lamps, sprite, blob, noiseTex };
  const feltTex = noiseTex(256, (x, s) => { const d = x.createImageData(s, s), R = rng(5); for (let i = 0; i < s * s; i++) { const v = 105 + R() * 120; d.data.set([v, v, v, 255], i * 4); } x.putImageData(d, 0, 0); x.globalAlpha = .4; for (let i = 0; i < 500; i++) { x.strokeStyle = R() > .5 ? '#fff' : '#444'; x.beginPath(); const a = R() * s, b = R() * s; x.moveTo(a, b); x.lineTo(a + (R() - .5) * 26, b + (R() - .5) * 26); x.stroke(); } }, 2);
  if (night) { scene.fog = new THREE.FogExp2(0x2b3f7d, room ? .02 : .026); yield* forest(G0); yield; if (room) yield* dining({ ...G0, rng, C }); else yield* cabin(G0); yield; }
  if (ice) { scene.fog = new THREE.Fog(0xf6bfd2, 13, 62); yield* iceLand(G0); }
  if (felt) yield* craftTable({ ...G0, feltTex });
  yield;
  // a breath of light behind the tree, so its outline reads at every hour
  const aura = room || felt ? null : sprite(0xffffff, 9.5, 0, 2.5, -2.4, 0); if (aura) { aura.renderOrder = -3; tods.push((t) => { aura.material.color.copy(c3(ice ? [0x5fa8ff, 0xffc2d0, 0xffffff] : [0x5f86ff, 0xffc69a, 0xffffff], t)); aura.material.opacity = n3([.2, .3, .12], t); }); }

  // falling snow
  let flakes = null;
  if (!felt) { const n = night ? 520 : 170, p = new Float32Array(n * 3), R = rng(21); for (let i = 0; i < n; i++) { p[i * 3] = (R() - .5) * 16; p[i * 3 + 1] = R() * 9; p[i * 3 + 2] = (room ? -20 : -7) + R() * (room ? 15 : 14); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); flakes = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex, size: .085, color: 0xffffff, transparent: true, opacity: .85, depthWrite: false, fog: false })); scene.add(flakes); }

  // ================= tree
  let T = null, tree = null, stale = true; const toys = [];
  const mats = { fir: new (window.OLDFIR ? THREE.MeshStandardMaterial : THREE.MeshLambertMaterial)({ vertexColors: true, color: C(0xffffff).multiplyScalar(2.3), side: window.OLDFIR ? 2 : 1 }), bark: new THREE.MeshStandardMaterial({ color: night ? 0x7a4e36 : felt ? 0xa06a40 : 0xb7d9f2, roughness: ice ? .15 : .95, flatShading: ice }), snow: new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: .8 }) };
  const boughGeo = night ? [firBough(1, dense), firBough(2, dense)] : felt ? [(() => { const g = new THREE.SphereGeometry(1, 26, 18); g.scale(.5, .15, .25); g.translate(.5, 0, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) - .3 * x * x); p.setZ(i, p.getZ(i) * (.55 + 1.0 * Math.sin(clamp(x) * Math.PI * .8))); } g.computeVertexNormals(); return g; })()] : [(() => { const mk = (l, w, a, z) => { const g = new THREE.OctahedronGeometry(1); g.scale(l / 2, w, w * .72); g.translate(l / 2, 0, 0); g.rotateY(a); g.translate(z, 0, 0); return g; }; return mergeGeometries([mk(1, .1, 0, 0), mk(.5, .06, .75, .25), mk(.5, .06, -.75, .25), mk(.32, .045, .8, .55), mk(.32, .045, -.8, .55)]).toNonIndexed(); })()];
  mats.fir.userData.fir = 1; mats.fir.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', `vColor = vec4(1.0); vColor.rgb *= color;
#ifdef USE_INSTANCING_COLOR
if (instanceColor.r < 0.0) vColor.rgb *= -instanceColor.rgb; else vColor.rgb = instanceColor.rgb * (.2 + 2.3 * dot(vColor.rgb, vec3(.3, .6, .1)));
#endif`); };
  const boughMat = night ? mats.fir : felt ? new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 1, sheen: 1, sheenRoughness: .55, sheenColor: C(0xd8ffe6), bumpMap: feltTex, bumpScale: 1.6 }) : new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .24, flatShading: true, iridescence: .35, iridescenceIOR: 1.4, transparent: true, opacity: .95, emissive: 0x2fb4e0, emissiveIntensity: .05 });
  // The needles of our own fir are closed cones, so one side is enough: half as much to draw. The needles of the other kinds (trees.js) are single triangles.
  const twigMat = night && !window.OLDFIR ? Object.assign(mats.fir.clone(), { side: 2, onBeforeCompile: mats.fir.onBeforeCompile }) : boughMat;
  hero(boughMat, 'bough', night ? .6 : ice ? .92 : .85); if (twigMat !== boughMat) hero(twigMat, 'bough', .6); hero(mats.bark); hero(mats.snow);
  const snowGeo = lump(2, 2, .3); snowGeo.scale(1.15, 1.25, 1.15);
  const kinds = speciesKit({ mat: twigMat, make: night ? 'needles' : ice ? 'ice' : 'felt', shade: !ice, wood: (c) => hero(new THREE.MeshStandardMaterial({ color: c, roughness: ice ? .15 : .95, flatShading: ice })) }), dipOf = (f) => { const s = tree.userData.sp; return s ? s.dip(f) : .2 * f * f; };

  const leafMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: ice ? .12 : felt ? 1 : .55, clearcoat: ice ? .8 : 0, sheen: felt ? 1 : .3, sheenRoughness: .5, sheenColor: C(0xd8ffe6), iridescence: ice ? .8 : 0 }), coreMat = new THREE.MeshStandardMaterial({ color: ice ? 0x2c7fae : 0x0f4a30, roughness: 1 });
  hero(leafMat);
  // a glazed pot with a rim, and the soft dark patch under every tree
  const potGeo = (() => { const g = new THREE.LatheGeometry([[0, .02], [.3, .02], [.34, .05], [.42, .34], [.43, .35], [.47, .36], [.48, .4], [.48, .47], [.45, .49], [.41, .47], [.4, .4], [0, .4]].map(([a, b]) => new THREE.Vector2(a, b)), 48), c = g.attributes.position, k = []; for (let i = 0; i < c.count; i++) { const y = c.getY(i), rr = Math.hypot(c.getX(i), c.getZ(i)), q = C(y > .355 && rr > .4 ? 0xfff1dc : rr < .405 && y > .39 ? 0x4a2c1c : 0xe5604f); k.push(q.r, q.g, q.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(k, 3)); return g; })(), potMat = hero(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3 }));
  const moundGeo = (() => { return new THREE.LatheGeometry(Array.from({ length: 14 }, (_, i) => { const r = i / 13 * 1.9; return new THREE.Vector2(r, .16 * Math.exp(-r * r * 2.2) - .012 * i / 13); }), 48); })(), moundMat = new THREE.MeshStandardMaterial({ color: 0xeef4ff, roughness: .85, side: 2 });
  const underTree = new THREE.MeshBasicMaterial({ map: blob, color: night && !room ? 0x1c2c6a : ice ? 0x1b3f8f : 0x2a120c, transparent: true, opacity: .62, depthWrite: false, fog: false });
  const drape = (k, lift) => { const sg = new THREE.CylinderGeometry(1, 1, 1, 28, 26, true), sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) { const u = sp.getY(i) + .5, q = Math.max(.02, T.r(u) * k + lift); sp.setXYZ(i, T.c(u) + sp.getX(i) * q, T.base + u * T.h, sp.getZ(i) * q); } sg.computeVertexNormals(); sg.computeBoundingSphere(); return sg; };
  function shell() { // the parts that follow the outline: trunk, touch skin, and the dark inside behind drawn leaves
    stale = true;
    const D = tree.userData; for (const k of ['trunk', 'skin', 'core', 'under']) if (D[k]) { tree.remove(D[k]); D[k].geometry.dispose(); D[k] = null; }
    const pts = Array.from({ length: 16 }, (_, i) => new THREE.Vector3(T.c(i / 15 * .97), i === 0 ? -.1 : T.base + (i / 15 * .97) * T.h, 0)); pts.splice(1, 0, new THREE.Vector3(0, .2, 0));
    const cur = new THREE.CatmullRomCurve3(pts), tg = new THREE.TubeGeometry(cur, 60, 1, ice ? 6 : 12), tp = tg.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < tp.count; i++) { const f = Math.floor(i / ((ice ? 6 : 12) + 1)) / 60; cur.getPointAt(f, v); const rad = lerp(.15, .012, f) * (T.h / 4); tp.setXYZ(i, v.x + (tp.getX(i) - v.x) * rad, v.y + (tp.getY(i) - v.y) * rad, v.z + (tp.getZ(i) - v.z) * rad); } tg.computeVertexNormals();
    const tr = new THREE.Mesh(tg, D.sp ? D.sp.bark : mats.bark); tr.castShadow = true; tree.add(tr); D.trunk = tr; D.seg = tg.index.count;
    { const w = clamp(Math.max(T.r(.02), T.r(.08), T.r(.16)), .45, 2.2) * 2.7, g = new THREE.PlaneGeometry(w, w * .86); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, underTree); m.position.set(T.c(.05) * .5, .052, .06); m.renderOrder = 2; tree.add(m); D.under = m; }
    const skin = new THREE.Mesh(drape(1, .06), new THREE.MeshBasicMaterial({ side: 2 })); skin.visible = false; tree.add(skin); D.skin = skin;
    if (D.leaf) { D.core = new THREE.Mesh(drape(.8, -.02), coreMat); D.core.castShadow = true; tree.add(D.core); }
  }
  function reflow() { // after a pull: everything on the tree follows its new outline
    const D = tree.userData; D.list.forEach((b) => { b.len = reach(b, D.leaf); }); shell();
    const old = D.strings; D.strings = []; for (const S of old) { tree.remove(S.g); S.im.dispose(); if (S.wire) S.wire.geometry.dispose(); const n = addString(S.pal); n.by = S.by; S.pts.forEach(([u, a]) => n.add(u, a, false)); n.weave(); } grow(99);
  }
  const reach = (b, leaf) => Math.max(b.min || .13, T.r(b.u) * b.f / (leaf ? 1 : Math.cos(b.tilt) + .04)), root = (b) => clamp(b.u * T.h - b.len * (Math.sin(b.tilt) - (tree.userData.sp ? tree.userData.sp.dip(1) : .1)), -.12, T.h * .97); // b.u is the height of the tip
  function build(shape, keep, cover) {
    if (tree && !keep) { stage.remove(tree); tree.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); tree.children.forEach((o) => { if (o.isMesh) o.geometry.dispose(); }); } toys.length = 0;
    HK.U.hBack.value = window.OLDFIR || (cover && cover.d === 0) ? 2 : .4; T = shape; tree = new THREE.Group(); tree.position.x = clamp(T.x, -2.3, 2.3); stage.add(tree);
    const leaf = cover && cover.leaf, sp = leaf ? null : kinds.kindOf(cover && cover.sp), dens = [.42, 1, 1.55][cover ? cover.d : 1], R = rng(31), n = Math.round((leaf ? 250 : night ? 460 : felt ? 210 : 250) * dens * clamp(T.h / 3.8, .5, 1.15)), list = sp ? sp.plant(T, cover.d, reach) : [];
    // more boughs where the drawing is wide
    const cum = []; let s = 0; for (let i = 0; i < 100; i++) { s += (leaf ? .1 : .34) + T.r(i / 100); cum.push(s); }
    for (let i = 0; i < n && !sp; i++) { const w = (i + .5) / n * s; let u = cum.findIndex((v) => v >= w) / 100 + R() * .01; u = clamp(u, 0, .985); const inner = i % 4 === 0 ? .62 : 1, saw = .96 + .07 * (1 - ((u * T.h / .42) % 1)); const b = { u, f: leaf ? 1 : inner * saw, a: i * GA + R() * .4, len: 0, tilt: lerp(-.16, .95, u ** 4) + (R() - .5) * .16, k: R() }; b.len = reach(b, leaf); list.push(b); }
    tree.userData = { list, meshes: [], shape: T, leaf, sp, dens: cover ? cover.d : 1 }; const geos = sp ? [] : leaf ? [puffGeometry(leaf, .2, 30)] : boughGeo; if (sp) for (const e of sp.meshes(list)) { tree.add(e[0]); tree.userData.meshes.push(e); }
    geos.forEach((g, gi) => { const L = list.filter((_, i) => i % geos.length === gi), m = new THREE.InstancedMesh(g, leaf ? leafMat : boughMat, L.length); m.castShadow = true; m.receiveShadow = !ice; m.frustumCulled = false;
      const pal = felt || (leaf && !ice) ? [0x1f8a57, 0x2c9f68, 0x43b37a, 0x1c7350] : null; L.forEach((b, i) => m.setColorAt(i, pal ? C(pal[(b.k * 4) | 0]) : ice ? C(0x36bfe6).lerp(C(0xff7dbf), clamp(b.u * 1.05 + b.k * .2 - .1)) : C(0xffffff).multiplyScalar(-.75 - b.k * .5))); tree.add(m); m.userData.plain = m.instanceColor.array.slice(); tree.userData.meshes.push([m, L, 'b']); });
    { const base = night && !room, L = list.filter((b, i) => i % (sp && !base ? 4 : base ? 3 : 2) === 0 && b.u < .95); L.forEach((b, i) => { b.snow = base && i % 2 === 0 && !(sp && sp.snowy) ? 1 : 0; }); const m = new THREE.InstancedMesh(snowGeo, mats.snow, L.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; tree.add(m); tree.userData.meshes.push([m, L, 's']); }
    shell();
    if (night && !room) { const md = new THREE.Mesh(moundGeo, moundMat); md.receiveShadow = true; tree.add(md); }
    if (felt || room) { const pot = new THREE.Mesh(potGeo, potMat); pot.castShadow = pot.receiveShadow = true; tree.add(pot); }
    // fairy lights
    if (opt.still) { const lg = new THREE.Group(), turns = T.h * 1.9, N = Math.round(62 * T.h / 3.9), lights = [], wire = [], cols = night ? [0xffc46b, 0xff6a4d, 0x6fe0a0, 0x6fb7ff, 0xffd98a] : felt ? [0xffd257, 0xff7a68, 0x64c4f2, 0xffffff] : [0xffffff, 0xffe39a, 0xffb0dc, 0x9ff0ff];
    const place = (f) => { const u = .03 + f * .93, a = f * turns * TAU, r = T.r(u) * 1.0 + .03; return new THREE.Vector3(T.c(u) + Math.cos(a) * r, T.base + u * T.h - .05 - .1 * T.r(u) + Math.sin(f * 190) * .03, Math.sin(a) * r); };
    for (let i = 0; i <= 420; i++) wire.push(place(i / 420)); lg.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wire), 900, .006, 4), new THREE.MeshStandardMaterial({ color: night ? 0x143021 : 0xe8e2d4, roughness: 1 })));
    const bg = new THREE.SphereGeometry(.042, 12, 10); for (let i = 0; i < N; i++) { const f = 1 - Math.sqrt(1 - (i + .5) / N), col = C(cols[i % cols.length]), m = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: col.clone() })); m.position.copy(place(f)); lg.add(m); const h = sprite(col, night ? .52 : .34, m.position.x, m.position.y, m.position.z, 0, lg); lights.push({ m, h, col, f }); }
    const pls = []; if (night && opt.still) for (const [u, sd] of [[.12, 1], [.3, -1], [.5, 1], [.72, -1]]) { const p = new THREE.PointLight(0xffdca8, 0, 3.4, 1.7); p.position.set(T.c(u) + sd * T.r(u) * .55, T.base + u * T.h, T.r(u) * .95); lg.add(p); pls.push(p); }
    tree.add(lg); tree.userData.lights = { lg, lights, pls }; lg.visible = false; } else tree.userData.lights = { lg: new THREE.Group(), lights: [], pls: [] };
    tree.userData.strings = [];
    grow(99);
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), V = new THREE.Vector3();
  // time in seconds since the finger lifted: trunk shoots up, boughs unfurl behind it, everything settles
  const GROW = 4.2;
  function grow(t, sway = 0) {
    const D = tree.userData, top = clamp(1 - (1 - clamp(t / 2.7)) ** 2.2);
    D.trunk.geometry.setDrawRange(0, Math.floor(D.seg * clamp(top * 1.02) / 3) * 3);
    if (D.core) D.core.scale.setScalar(Math.max(.001, top));
    for (const [m, L, kind] of D.meshes) { L.forEach((b, i) => {
      const born = 2.7 * (1 - (1 - b.u * .97) ** (1 / 2.2)) + .1 + b.k * .16, k = Math.max(0, back((t - born) / 1.05)), y = T.base + (D.leaf ? b.u * T.h : root(b)), unf = (1 - clamp((t - born) / 1.05)) ** 2 * 1.1;
      const til = b.tilt + unf + sway * .012 * Math.sin(b.a * 3 + b.u * 6);
      if (kind === 'b' && D.leaf) { const z = lerp(.2, .36, clamp(T.r(b.u) * 1.1)) * [1.15, 1, .95][D.dens] * (.85 + b.k * .3) * k; E.set(-.3, Math.PI / 2 - b.a, (b.k - .5) * .7, 'YXZ'); Q.setFromEuler(E); S.set(z, z, z); const q = b.len * .93; P.set(T.c(b.u) + Math.cos(b.a) * q, y, Math.sin(b.a) * q); }
      else if (kind !== 's' && D.sp) D.sp.pose(T, b, k, til, y, kind, E, Q, S, P);
      else if (kind === 'b') { const th = night ? lerp(.62, 1, clamp(b.len / 1.2)) * Math.max(b.len, .34) : b.len < .5 ? Math.max(b.len, .3) : b.len; E.set(0, -b.a, til, 'YXZ'); Q.setFromEuler(E); S.set(b.len * k, th * k, th * k); if (felt) { const tip = 1 - smooth((b.u - .55) / .43); S.set(b.len * k, Math.max(lerp(.3, .55, tip), b.len) * k, Math.max(lerp(.2, .6, tip), b.len * .95) * k); }; P.set(T.c(b.u), y, 0); }
      else { const sn = smooth((t - 3.2 - b.k * .7) / .5), f = D.leaf ? .96 : .45 + b.k * .4, x = b.len * f; Q.identity(); const rr = (.07 + b.k * .1) * Math.min(1.1, .55 + b.len * .5) * sn * b.snow; S.set(rr * 1.25, rr * .5, rr * 1.1); P.set(T.c(b.u) + Math.cos(b.a) * x, D.leaf ? y + .1 : y + Math.sin(b.tilt) * x - dipOf(f) * b.len + .055, Math.sin(b.a) * x); }
      m.setMatrixAt(i, M.compose(P, Q, S)); }); m.instanceMatrix.needsUpdate = true; }
  }
  // on = seconds since the switch; the glow runs up the tree from the bottom
  function lights(on, time = 0) { const D = tree.userData.lights; D.lg.visible = on > -1; for (const l of D.lights) { const k = smooth((on - l.f * 1.6) / .25) * (.82 + .18 * Math.sin(time * 2.2 + l.f * 60)); l.m.material.color.copy(l.col).multiplyScalar(lerp(.35, night ? 2.6 : 1.7, k)); l.h.material.opacity = k * (night ? .4 : .16); } D.pls.forEach((p, i) => { p.intensity = 1.7 * smooth((on - i * .4) / .5); }); }
  // ================= light strings the child hangs
  const PALS = [[0xffc46b, 0xff5a4d, 0x5fe08f, 0x5aa8ff, 0xffe08a, 0xd884ff], [0xffc46b], [0xff4a4a], [0x4f9bff], [0x4fe08a]], bulbGeo = new THREE.SphereGeometry(.05, 12, 10), wireMat = new THREE.MeshStandardMaterial({ color: night ? 0x143021 : 0xe8e2d4, roughness: 1 }), CAP = 260;
  const spots = [.18, .48, .78].map((u) => { const p = new THREE.PointLight(0xffffff, 0, 3.6, 1.7); p.userData.u = u; scene.add(p); return p; });
  const onSkin = (u, a, d = .05) => { u = Math.max(u, .11); const r = T.r(u) - .2 * Math.max(0, T.r(u) - .75) + d; // long branches hang, so the lights lie a little further in
     return new THREE.Vector3(T.c(u) + Math.cos(a) * r, T.base + u * T.h - .1 * T.r(u), Math.sin(a) * r); };
  const KINDS = ['round', 'candle', 'heart', 'icicle', 'star'];
  function addString(pal) {
    const g = new THREE.Group(), im = new THREE.InstancedMesh(bulbs[KINDS[pal] || 'round'], bulbMaterial(), CAP), hp = new Float32Array(CAP * 3).fill(-90), hc = new Float32Array(CAP * 3), hg = new THREE.BufferGeometry(); im.count = 0; im.frustumCulled = false; for (let i = 0; i < CAP; i++) im.setColorAt(i, C(0));
    hg.setAttribute('position', new THREE.BufferAttribute(hp, 3)); hg.setAttribute('color', new THREE.BufferAttribute(hc, 3)); const halo = new THREE.Points(hg, new THREE.PointsMaterial({ map: glowTex, size: night ? .62 : .44, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); halo.frustumCulled = false; g.add(im, halo); tree.add(g);
    const S = { pal, pts: [], bulbs: [], path: [], len: 0, next: 0, g, im, halo, wire: null }; tree.userData.strings.push(S);
    const bulb = (p, u) => { if (S.bulbs.length >= CAP) return; const i = S.bulbs.length, c = C(PALS[pal][i % PALS[pal].length]); S.bulbs.push({ c, u, k: (i * .618) % 1 }); im.setMatrixAt(i, bulbMatrix(KINDS[pal] || 'round', p, Math.atan2(p.z, p.x - T.c(u)), i)); im.count = i + 1; im.instanceMatrix.needsUpdate = true; hp.set([p.x, p.y, p.z], i * 3); hg.attributes.position.needsUpdate = true; };
    S.add = (u, a, draw = true) => { const l = S.pts[S.pts.length - 1]; if (!l) { S.pts.push([u, a]); const p = onSkin(u, a); S.path.push(p); bulb(p, u); S.next = .21; relight(); return; } let da = Math.atan2(Math.sin(a - l[1]), Math.cos(a - l[1])); const far = onSkin(u, l[1] + da).distanceTo(S.path[S.path.length - 1]); if (far < .045 || S.pts.length > 900) return; const n = Math.max(1, Math.ceil(Math.abs(da) / .14)); for (let k = 1; k <= n; k++) { const uu = lerp(l[0], u, k / n), p = onSkin(uu, l[1] + da * k / n), q = S.path[S.path.length - 1]; S.len += p.distanceTo(q); S.path.push(p); if (S.len >= S.next) { bulb(p, uu); S.next = S.len + .21; } } S.pts.push([u, l[1] + da]); if (draw) S.weave(); };
    S.weave = () => { if (S.path.length < 2) return; if (S.wire) { g.remove(S.wire); S.wire.geometry.dispose(); } S.wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(S.path), Math.min(700, S.path.length * 2), .009, 4), wireMat); g.add(S.wire); relight(); };
    return S;
  }
  const near = (b, u, a, d) => { const r = Math.max(.12, T.r(b.u)); return Math.hypot((b.u - u) * T.h, Math.atan2(Math.sin(b.a - a), Math.cos(b.a - a)) * r) < d; };
  function paintAt(u, a, c, d = .34) { let n = 0; const col = new THREE.Color(c || 0); for (const [m, L, kind] of tree.userData.meshes) if (kind === 'b') { L.forEach((b, i) => { if (near(b, u, a, d)) { if (c) m.setColorAt(i, col); else m.instanceColor.array.set(m.userData.plain.subarray(i * 3, i * 3 + 3), i * 3); n++; } }); m.instanceColor.needsUpdate = true; } return n; }
  function snowAt(u, a, d = .42, v = .5) { for (const [, L, kind] of tree.userData.meshes) if (kind === 's') for (const b of L) if (near(b, u, a, d)) b.snow = clamp(b.snow + v, 0, 1.35); if (v > 0) tree.userData.snowy = true; }
  // the child's own snowflakes, coloured fireworks and fireflies
  const mine = [], MF = 40, BIG = 7; function addFlake(cv) { const t = canvasTex(cv), g = new THREE.BufferGeometry(), p = new Float32Array(MF * 3); for (let i = 0; i < MF; i++) p.set([(Math.random() - .5) * 11, Math.random() * 6.5, -2 + Math.random() * 7], i * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ map: t, size: .8, transparent: true, depthWrite: false, fog: false, color: C(0xffffff).multiplyScalar(1.15) })); { const bp = new Float32Array(BIG * 3); for (let i = 0; i < BIG; i++) bp.set([(i / (BIG - 1) - .5) * 6 + (Math.random() - .5), Math.random() * 6, 2.6 + Math.random() * 2], i * 3); const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3)); const bo = new THREE.Points(bg, o.material.clone()); bo.material.map = t; bo.material.size = 1.25; bo.frustumCulled = false; o.add(bo); o.userData.big = bo; } o.frustumCulled = false; scene.add(o); mine.push(o); }
  const FN = 1100, fp = new Float32Array(FN * 3).fill(-50), fc = new Float32Array(FN * 3), fv = Array.from({ length: FN }, () => null), fg = new THREE.BufferGeometry(); let fi = 0; fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('color', new THREE.BufferAttribute(fc, 3));
  const fxp = new THREE.Points(fg, new THREE.PointsMaterial({ map: glowTex, size: .42, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); fxp.frustumCulled = false; scene.add(fxp);
  function spray(x, y, z, c, n, sp, life = 1.3, grav = 1.2) { const col = new THREE.Color(c); for (let i = 0; i < n; i++) { fi = (fi + 1) % FN; fp.set([x, y, z], fi * 3); const a = Math.random() * TAU, e = Math.acos(2 * Math.random() - 1), v = sp * (.75 + Math.random() * .25); fv[fi] = [Math.sin(e) * Math.cos(a) * v, Math.cos(e) * v, Math.sin(e) * Math.sin(a) * v * .6, life * (.6 + Math.random() * .4), life, col.r * 3 + .12, col.g * 3 + .12, col.b * 3 + .12, grav]; } }
  const FF = 70, ff = [], gg = new THREE.BufferGeometry(), gp = new Float32Array(FF * 3).fill(-50); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); const flies = new THREE.Points(gg, new THREE.PointsMaterial({ map: glowTex, size: .3, color: C(0xe8ff8a).multiplyScalar(1.9), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); flies.frustumCulled = false; scene.add(flies); let ffi = 0;
  function clearFlies() { ff.length = 0; ffi = 0; gp.fill(-50); }
  function wipeFlakes() { for (const o of mine) { scene.remove(o); o.geometry.dispose(); o.material.map.dispose(); o.material.dispose(); } mine.length = 0; }
  function dropString(S) { const A = tree.userData.strings, i = A.indexOf(S); if (i < 0) return; A.splice(i, 1); tree.remove(S.g); S.im.dispose(); S.halo.geometry.dispose(); if (S.wire) S.wire.geometry.dispose(); relight(); }
  function rubString(u, a, d, first) { // rub out the part of every light string near this point; first(S) is told before a string is cut
    const c = onSkin(u, a); let n = 0; for (const S of tree.userData.strings.slice()) {
      const runs = [[]]; let cut = false; const see = (q) => { if (onSkin(q[0], q[1]).distanceTo(c) < d) { cut = true; if (runs[runs.length - 1].length) runs.push([]); } else runs[runs.length - 1].push(q); };
      S.pts.forEach((q, i) => { if (i) { const o = S.pts[i - 1], k = Math.max(1, Math.ceil(Math.max(Math.abs(q[1] - o[1]) / .12, Math.abs(q[0] - o[0]) / .03))); for (let j = 1; j < k; j++) see([lerp(o[0], q[0], j / k), lerp(o[1], q[1], j / k)]); } see(q); });
      if (!cut) continue; n++; const by = first(S); dropString(S); const long = (q) => { let s = 0; for (let i = 1; i < q.length; i++) s += onSkin(...q[i]).distanceTo(onSkin(...q[i - 1])); return s; }; for (const run of runs) if (run.length > 2 && long(run) > .9) { const s = addString(S.pal); s.by = by; run.forEach((q) => s.add(q[0], q[1], false)); s.weave(); } } return n; }
  function stringAt(u, a, d) { const c = onSkin(u, a); return tree.userData.strings.find((S) => S.path.some((p) => p.distanceTo(c) < d)); }
  const flyAt = (i) => new THREE.Vector3(gp[i * 3], gp[i * 3 + 1], gp[i * 3 + 2]); function dropFly(i) { const [f] = ff.splice(i, 1); ffi = ff.length; gp.fill(-50); return f; } function addFly(f) { ff[ffi % FF] = f; ffi++; }
  function firefly(x, y, z) { ff[ffi % FF] = { x, y, z, a: Math.atan2(z, x - tree.position.x), r: .3 + Math.hypot(x - tree.position.x, z), k: Math.random() * 9 }; ffi++; }
  function stepFx(dt, t) {
    for (let i = 0; i < FN; i++) { const v = fv[i]; if (!v) continue; v[3] -= dt; if (v[3] <= 0) { fv[i] = null; fp[i * 3 + 1] = -50; continue; } const dr = Math.exp(-1.5 * dt); v[0] *= dr; v[2] *= dr; v[1] = v[1] * dr - v[8] * dt; for (let k = 0; k < 3; k++) { fp[i * 3 + k] += v[k] * dt; fc[i * 3 + k] = v[5 + k] * clamp(v[3] / v[4] * 1.6); } } fg.attributes.position.needsUpdate = fg.attributes.color.needsUpdate = true;
    ff.forEach((f, i) => { f.a += dt * (.22 + (i % 5) * .05); const r = Math.max(.6, T.r(clamp((f.y - T.base) / T.h)) + .35) + .25 * Math.sin(t * .6 + f.k); f.r = lerp(f.r, r, dt * .6); gp.set([tree.position.x + Math.cos(f.a) * f.r, f.y + .25 * Math.sin(t * .9 + f.k), Math.sin(f.a) * f.r], i * 3); }); gg.attributes.position.needsUpdate = true;
    for (const o of mine) { const p = o.geometry.attributes.position; for (let i = 0; i < MF; i++) { let y = p.getY(i) - dt * (.34 + (i % 5) * .07); if (y < 0) y = 6.5; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t * .8 + i) * dt * .22); } p.needsUpdate = true; }
  }
  function relight() { for (const p of spots) { const c = C(0); let n = 0; for (const S of tree.userData.strings) for (const b of S.bulbs) if (Math.abs(b.u - p.userData.u) < .17) { c.add(b.c); n++; } if (n) p.color.copy(c.multiplyScalar(1 / n)).lerp(C(0xffe2b8), .35); p.userData.k = Math.min(1, n / 16); } }
  function undoString() { const S = tree.userData.strings.pop(); if (S) { tree.remove(S.g); relight(); } return !!S; }
  function glow(on, time, day = 0) { for (const S of tree.userData.strings) { const col = S.halo.geometry.attributes.color; S.bulbs.forEach((b, i) => { const k = smooth((on - b.u * 1.5) / .25) * (.8 + .2 * Math.sin(time * 2.3 + b.k * 40)), g = k * lerp(night ? 2.6 : 1.8, 1.5, day), h = k * lerp(night ? .42 : .22, .16, day); S.im.setColorAt(i, new THREE.Color(b.c.r * (.3 + g), b.c.g * (.3 + g), b.c.b * (.3 + g))); col.setXYZ(i, b.c.r * h, b.c.g * h, b.c.b * h); }); if (S.im.instanceColor) S.im.instanceColor.needsUpdate = true; col.needsUpdate = true; } for (const p of spots) { const u = p.userData.u; p.position.set(tree.position.x + T.c(u) + .25, T.base + u * T.h, T.r(u) * .95 + .35); p.intensity = tree.visible ? (p.userData.k || 0) * 2.4 * lerp(1, .45, day) * smooth((on - u) / .5) : 0; } }
  let TODAY = opt.time ?? .42; function tod(t, lamp) { TODAY = t; finishDay(t); for (const f of tods) f(t); for (const f of lamps) f(lamp); }
  // ================= the helper: a small robin who shows, never tells
  const birds = [], birdShade = () => { for (const [g, m] of birds) { const h = g.position.y - .36 * g.scale.x / .92; m.visible = g.visible && h < 1.1; m.position.x = g.position.x; m.position.z = g.position.z; m.material.opacity = .55 * clamp(1 - h / 1.1); m.scale.setScalar(g.scale.x * (1 + h * .5)); } };
  function makeBird() {
    const g = new THREE.Group(), m = (c, r = .9) => hero(new THREE.MeshStandardMaterial({ color: c, roughness: r })), brown = m(0x8a5a3c), red = m(0xf2583e), cream = m(0xfff0dc), dark = m(0x1f1a2e, .2), add = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, p = g) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; p.add(o); return o; }, sp = new THREE.SphereGeometry(1, 26, 20);
    add(sp, brown, 0, 0, 0, .3, .29, .28); add(sp, red, 0, .03, .07, .255, .23, .235); add(sp, cream, 0, -.13, .05, .2, .15, .2); const beak = add(new THREE.ConeGeometry(.05, .13, 12), m(0xffb52e, .4), 0, .06, .34); beak.rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) { add(sp, dark, s * .11, .12, .25, .042, .05, .03); add(sp, new THREE.MeshBasicMaterial({ color: 0xffffff }), s * .11 + .014, .14, .277, .013, .013, .01); add(new THREE.CylinderGeometry(.012, .012, .14, 6), beak.material, s * .09, -.32, .04); }
    const tail = add(sp, brown, 0, .02, -.32, .1, .03, .17); tail.rotation.x = .5; const wings = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * .25, .06, -.02); g.add(p); add(sp, m(0x6f452c), s * .06, -.05, -.02, .07, .17, .2, p); return p; });
    const hat = new THREE.Group(); hat.position.set(0, .24, -.01); hat.rotation.set(-.15, 0, -.2); g.add(hat); add(new THREE.ConeGeometry(.17, .3, 20), m(0xd3273e), 0, .15, 0, 1, 1, 1, hat); add(new THREE.TorusGeometry(.165, .045, 10, 24), m(0xffffff), 0, .01, 0, 1, 1, 1, hat).rotation.x = Math.PI / 2; add(sp, m(0xffffff), 0, .32, 0, .06, .06, .06, hat);
    g.userData.wings = wings; g.scale.setScalar(.92); scene.add(g); const sh = decal(blob, underTree.color, 1.0, .72, 0, .045, 0, .5); sh.renderOrder = 2; scene.add(sh); birds.push([g, sh]); return g;
  }
  // ================= toys
  const texs = new WeakMap(), texOf = (c) => { if (!texs.has(c)) texs.set(c, canvasTex(c)); return texs.get(c); }; // one picture in graphics memory per drawing, however many toys show it
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xffc85a, metalness: 1, roughness: .2, emissive: 0x7a4300, emissiveIntensity: .35, envMapIntensity: 1 });
  // glass with a clear coat; in the felt place soft wool with a pile
  const shiny = (m) => { m.userData.shiny = 1; m.envMap = scene.environment; return m; }, toyMat = (o) => hero(shiny(new THREE.MeshPhysicalMaterial({ roughness: felt ? .95 : .34, clearcoat: felt ? 0 : 1, clearcoatRoughness: .035, metalness: 0, envMapIntensity: felt ? .3 : 1.1, sheen: felt ? 1 : 0, sheenRoughness: .5, sheenColor: C(felt ? 0x555555 : 0), bumpMap: felt ? feltTex : null, bumpScale: 1.4, ...o })), 'toy');
  shiny(gold);
  function makeToy(spec, size = .24) {
    const g = new THREE.Group(); let top = 1;
    if (spec.ball) { const m = new THREE.Mesh(new THREE.SphereGeometry(.86, 40, 28), toyMat({ map: spec.pattern ? paintTexture(spec.color, spec.pattern, spec.accents) : null, color: spec.pattern ? 0xffffff : spec.color })); g.add(m); top = .86; }
    else { const o = spec.points || SHAPES[spec.shape], m = new THREE.Mesh(spec.relief ? reliefGeometry(o, .4, size > .6 ? 92 : 54, spec.relief) : puffGeometry(o, .4, size > .6 ? spec.fine || 60 : Math.min(spec.fine || 60, 52)), toyMat({ map: spec.tex ? texOf(spec.tex) : paintTexture(spec.color, spec.pattern || 'plain', spec.accents), side: 2, emissive: spec.glow ? spec.color : 0x000000, emissiveIntensity: spec.glow || 0 })); g.add(m); g.userData.body = m; top = topOf(o); }
    if (!spec.topper) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(.14, .16, .2, 18), gold), ring = new THREE.Mesh(new THREE.TorusGeometry(.13, .03, 8, 22), gold); cap.position.y = top + .04; ring.position.y = top + .24; g.add(cap, ring); }
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.scale.setScalar(size); g.userData.size = size; g.userData.top = top + .3; return finishToy(g, spec.finish || 'glass', { points: spec.ball ? null : spec.points || SHAPES[spec.shape], topper: spec.topper });
  }
  // every toy hangs from a real branch: the points where a hook can sit, and the one nearest to a wished place
  function twigs() { const D = tree.userData, out = []; for (const b of D.list) { if (b.u > .97 || b.len < .1) continue; for (const f of D.leaf ? [.96] : [.62, .8, .93]) { const x = b.len * f, y = T.base + (D.leaf ? b.u * T.h - .02 : root(b) + Math.sin(b.tilt) * x - dipOf(f) * b.len + .03); out.push({ u: b.u, a: b.a, f, x: T.c(b.u) + Math.cos(b.a) * x, y, z: Math.sin(b.a) * x }); } } return out; }
  function twig(u, a) { const q = T.r(u), X = T.c(u) + Math.cos(a) * q, Y = T.base + u * T.h + .16, Z = Math.sin(a) * q; let best = null, bd = 1e9; for (const t of twigs()) { const d = Math.hypot(t.x - X, (t.y - Y) * 1.2, t.z - Z) - t.f * .05; if (d < bd) { bd = d; best = t; } } return best || { x: X, y: Y, z: Z, a }; }
  function place(t, spec, u, a, size) {
    if (spec.topper) t.position.set(T.c(1), T.base + T.h + size * .62, 0);
    else { const w = twig(u, a), top = (t.userData.top || 1.2) + .1, hook = Math.hypot(w.x - T.c(u), w.z);
      // the branches below reach further out: the toy leans out far enough to hang in front of them, never inside
      let skin = 0; for (const k of [.4, .9, 1.4, top + .7]) { const v = (w.y - k * size - T.base) / T.h; if (v > .02) skin = Math.max(skin, T.r(v) * .97 + (T.c(v) - T.c(u)) * Math.cos(a)); }
      const out = clamp(skin - hook + size * .3, .05 + size * .22, .3 + size * .9); t.position.set(w.x + Math.cos(a) * out, w.y - top * size, w.z + Math.sin(a) * out); }
    t.userData.y = t.position.y;
  }
  function hang(spec, u, a, size = .24, born = -99) { const t = makeToy(spec, size); place(t, spec, u, a, size); if (!spec.topper) { const y = Math.PI / 2 - a, k = opt.still ? .3 : 0, w = Math.atan2(Math.sin(y + k), Math.cos(y + k)); t.rotation.y = (Math.abs(w) < 2 ? clamp(w, -.7, .7) : w) - k; } t.userData.born = born; tree.add(t); toys.push(t); return t; }
  const ray = new THREE.Raycaster();
  function pick(nx, ny) { const s = tree.userData.skin; ray.setFromCamera(new THREE.Vector2(nx, ny), cam); s.visible = true; s.updateWorldMatrix(true, false); const h = ray.intersectObject(s)[0]; s.visible = false; if (!h) return null; const p = tree.worldToLocal(h.point.clone()), u = clamp((p.y - T.base) / T.h, .02, .97); return { u, a: Math.atan2(p.z, p.x - T.c(u)), top: u > .93 }; }
  function toPlane(nx, ny, z = 0) { ray.setFromCamera(new THREE.Vector2(nx, ny), cam); const t = (z - ray.ray.origin.z) / ray.ray.direction.z; ray.ray.at(t, V); return [V.x, V.y]; }
  // sparks
  const SN = 240, sp = new Float32Array(SN * 3).fill(-50), sv = [], sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); for (let i = 0; i < SN; i++) sv.push([0, 0, 0, 0]); let si = 0;
  const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ map: glowTex, size: .16, color: C(0xffdf9a).multiplyScalar(2.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sparks.frustumCulled = false; scene.add(sparks);
  function burst(x, y, z, n = 14, sp0 = 1.3) { for (let i = 0; i < n; i++) { si = (si + 1) % SN; sp.set([x, y, z], si * 3); const a = Math.random() * TAU, e = Math.random() * 2 - .6; sv[si] = [Math.cos(a) * sp0 * Math.random(), e * sp0 * .8, Math.sin(a) * sp0 * Math.random(), .5 + Math.random() * .7]; } }
  function stepSparks(dt) { for (let i = 0; i < SN; i++) { const v = sv[i]; if (v[3] <= 0) { sp[i * 3 + 1] = -50; continue; } v[3] -= dt; v[1] -= 1.6 * dt; for (let k = 0; k < 3; k++) sp[i * 3 + k] += v[k] * dt; } sg.attributes.position.needsUpdate = true; }

  yield;
  // ================= output
  const comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W0, H0, { type: THREE.HalfFloatType, samples: 4, resolveDepthBuffer: false })); comp.renderTarget1.samples = 0; comp.setPixelRatio(opt.dpr || 1); comp.setSize(W0, H0);
  comp.addPass(new RenderPass(scene, cam)); const bloom = new Glow(new THREE.Vector2(W0, H0), night ? .22 : felt ? .06 : .12, .5, night ? 1.12 : 1.2); comp.addPass(bloom); const out = new Finish(bloom); comp.addPass(out);
  tods.push((t) => { bloom.strength = n3(night ? [.24, .18, .06] : felt ? [.1, .06, .04] : [.2, .13, .05], t); bloom.threshold = n3([1.1, 1.2, 1.6], t); });
  tods.push(gradePass(out, GRADE[look] || GRADE.night));
  function view(x, y, z, tx, ty, tz, fov = 32) { cam.fov = fov; cam.position.set(x, y, z); cam.lookAt(tx, ty, tz); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
  function snow(dt, t) { for (const f of ticks) f(t); if (!flakes) return; const p = flakes.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - dt * (.32 + (i % 7) * .05); if (y < 0) y += 9; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t + i) * dt * .12); } p.needsUpdate = true; }
  // One of everything that can appear later (tree, toys, bulbs, own leaves, snow). The shaders are built in the
  // background from the first frame on; when they are ready each is drawn once, far too small to see, one per frame.
  // So nothing has to be built at the moment the child grows the tree or hangs the first toy.
  function warmUp() {
    const g = new THREE.Group(), geo = new THREE.SphereGeometry(1, 6, 4), cv = document.createElement('canvas'); cv.width = cv.height = 4; geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3));
    const many = (m, tinted = true) => { const im = new THREE.InstancedMesh(geo, m, 1); im.setMatrixAt(0, new THREE.Matrix4()); if (tinted) im.setColorAt(0, C(0xffffff)); return im; }, one = (m) => new THREE.Mesh(geo, m);
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTex, size: .001, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    g.add(many(boughMat), many(mats.snow, false), one(mats.bark), one(toyMat({ map: canvasTex(cv), side: 2 })), one(gold), one(wireMat), many(new THREE.MeshBasicMaterial()), pts, many(leafMat), one(coreMat)); if (felt || room) g.add(one(potMat));
    g.traverse((o) => { o.frustumCulled = false; o.castShadow = o.receiveShadow = !!o.isMesh; }); g.scale.setScalar(1e-6); g.position.set(0, 2, 0); return g;
  }
  // Building one full shader takes a phone up to half a second, and its first drawing another tenth or two: after an update that made
  // the child wait 20 s. So nobody waits: until its own shader is ready, a thing is drawn with a tiny stand-in (its colour, its picture and
  // the light of the room, nothing more). The full ones are asked for in the background, a few at a time so that something new is never
  // far back in the queue, and they come in one after another in quiet moments, never under a finger.
  const mats1 = (o) => o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
  const kind = (o) => o.isInstancedMesh ? (o.instanceColor ? 3 : 1) : o.isSkinnedMesh ? 2 : 0, sets = () => [0, 1, 2, 3].map(() => new WeakSet());
  const fine = sets(), asked = sets(), used = new WeakSet(), lows = new WeakMap(), jobs = [];
  let first = !!opt.still, whole = first, phase = 0, wait9 = [], shade = first, going = [], wants = [], share = 1, room9 = 0, at9 = 0, cool = 0, primed = false, lane = 1, askedAt = 0, intro = null, todo = [], polls = 0, quiet = true, made = 0, most = 99; // most: how many shaders at once; 1 while nobody sees the place, because each can stop the place on the screen for a moment
  const LU = { sunD: { value: new THREE.Vector3(0, 1, 0) }, sun: { value: C(0) }, sky: { value: C(0) }, low: { value: C(0) }, lp: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, lc: { value: Array.from({ length: 6 }, () => C(0)) }, fogC: { value: C(0) }, fogK: { value: new THREE.Vector3() } }, white1 = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white1.needsUpdate = true;
  const fits = (m) => m.isMeshStandardMaterial || m.isMeshBasicMaterial || m.isMeshLambertMaterial;
  function low(m) {
    let q = lows.get(m); if (q) return q; if (m.map && m.map.matrixAutoUpdate) m.map.updateMatrix();
    q = new THREE.ShaderMaterial({ side: m.side === THREE.BackSide ? THREE.BackSide : THREE.DoubleSide, transparent: m.transparent, depthWrite: m.depthWrite, depthTest: m.depthTest, blending: m.blending, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits,
      uniforms: { ...LU, tint: { value: m.color }, pic: { value: white1 }, uvT: { value: new THREE.Matrix3() }, glowC: { value: C(0) }, own: { value: new THREE.Vector2(m.userData.fir || 0, m.userData.face || 0) }, k: { value: new THREE.Vector4(1, 0, 1, 1) } },
      vertexShader: `#include <common>
#include <skinning_pars_vertex>
attribute vec3 color, aInfo; uniform vec2 own; uniform vec4 k; uniform mat3 uvT; uniform vec3 sunD, sun, sky, low, lc[6]; uniform vec4 lp[6]; varying vec3 vC, vL, vB; varying vec2 vU; varying float vF, vK;
void main() { vec3 transformed = position, objectNormal = normal; 
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
vec4 p = vec4(transformed, 1.); vec3 n = objectNormal; vC = mix(vec3(1.), color, k.z);
#ifdef USE_INSTANCING
p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
#endif
#ifdef USE_INSTANCING_COLOR
if (instanceColor.r < 0.) vC *= -instanceColor; else if (own.x > .5) vC = instanceColor * (.2 + 2.3 * dot(vC, vec3(.3, .6, .1))); else vC *= instanceColor;
#endif
vK = aInfo.z;
p = modelMatrix * p; n = normalize(mat3(modelMatrix) * n + vec3(0., 1e-5, 0.)); vec3 a = mix(low, sky, .5 + .5 * n.y), b = mix(low, sky, .5 - .5 * n.y); float d = dot(n, sunD); a += sun * max(d, 0.); b += sun * max(-d, 0.);
for (int i = 0; i < 6; i++) { vec3 v = lp[i].xyz - p.xyz; float r = length(v) + .001, w = clamp(1. - pow(r / lp[i].w, 4.), 0., 1.); float c = dot(n, v) / r; w *= w / pow(max(r, .3), 1.7); a += lc[i] * w * max(c, 0.); b += lc[i] * w * max(-c, 0.); }
vL = mix(vec3(1.), a, k.w); vB = mix(vec3(1.), b, k.w); vU = own.y > .5 ? uv : (uvT * vec3(uv, 1.)).xy; vec4 e = viewMatrix * p; vF = -e.z; gl_Position = projectionMatrix * e; }`,
      fragmentShader: `uniform vec3 tint, glowC, fogC, fogK; uniform sampler2D pic; uniform vec2 own; uniform vec4 k; varying vec3 vC, vL, vB; varying vec2 vU; varying float vF, vK;
void main() { vec4 t = texture2D(pic, vU); if (own.y > .5) { t = vec4(1.); if (vK < .5) { if (length(vU / vec2(.85, .92)) > 1.) discard; gl_FragColor = vec4(length(vU - vec2(-.27, .36)) < .27 ? vec3(1.5) : vec3(.012, .008, .014), 1.); return; } if (vK < 1.5) discard; } if (t.a * k.x < k.y) discard; vec3 c = t.rgb * tint * vC * (gl_FrontFacing ? vL : vB) + vec3(abs(glowC.r), glowC.gb); float f = fogK.z > 0. ? clamp((vF - fogK.x) / fogK.z, 0., 1.) : 1. - exp(-fogK.y * fogK.y * vF * vF); gl_FragColor = vec4(mix(c, fogC, f * step(0., glowC.r)), t.a * k.x); }` });
    q.shadowSide = m.shadowSide ?? { 0: THREE.BackSide, 1: THREE.FrontSide, 2: THREE.DoubleSide }[m.side]; q.toneMapped = m.toneMapped; lows.set(m, q); m.addEventListener('dispose', () => q.dispose()); return q;
  }
  function follow(m, q) { const u = q.uniforms; u.pic.value = m.map || white1; if (m.map) u.uvT.value = m.map.matrix; u.k.value.set(m.opacity, m.alphaTest, m.vertexColors ? 1 : 0, m.isMeshBasicMaterial ? 0 : 1); q.opacity = m.opacity; if (m.emissive) u.glowC.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity * (m.emissiveMap ? .35 : 1)); if (!m.fog) u.glowC.value.r = Math.min(-1e-6, -u.glowC.value.r); }
  let lampsAt = null; const v9 = new THREE.Vector3();
  function lowLight() { // the light of the room, small enough for the stand-ins
    if (!lampsAt || polls % 60 === 0) { lampsAt = []; scene.traverse((o) => { if (o.isPointLight) lampsAt.push(o); }); }
    const E = scene.environmentIntensity * .9 / Math.PI * 1.6, P = Math.PI; LU.sunD.value.copy(key.position).normalize(); LU.sun.value.copy(key.color).multiplyScalar(key.intensity / P * .55);
    LU.sky.value.copy(hemi.color).multiplyScalar(hemi.intensity / P + E).add(c9.copy(fill.color).multiplyScalar(fill.intensity / P * .4)); LU.low.value.copy(hemi.groundColor).multiplyScalar(hemi.intensity / P + E * .7).add(c9.copy(fill.color).multiplyScalar(fill.intensity / P * .4));
    lampsAt.sort((a, b) => b.intensity - a.intensity); for (let i = 0; i < 6; i++) { const l = lampsAt[i]; if (l) { l.getWorldPosition(v9); LU.lp.value[i].set(v9.x, v9.y, v9.z, l.distance || 99); LU.lc.value[i].copy(l.color).multiplyScalar(l.intensity / P); } else LU.lc.value[i].setRGB(0, 0, 0); }
    const f = scene.fog; if (f) { LU.fogC.value.copy(f.color); LU.fogK.value.set(f.near || 0, f.density || 0, f.isFog ? f.far - f.near : 0); }
  }
  const c9 = C(0), linked = built;
  function ask1(o, mat) { made++; // ask for the shader of this one thing, not of its children
    const kids = o.children, had = o.material, was = renderer.getRenderTarget(); o.children = []; if (mat) o.material = mat; renderer.setRenderTarget(comp.readBuffer);
    try { renderer.compile(o, cam, scene); } finally { renderer.setRenderTarget(was); o.children = kids; o.material = had; }
  }
  const prep = (g) => g.traverse((o) => { if (o.material) { ask1(o); const k = kind(o); for (const m of mats1(o)) asked[k].add(m); } });
  function good(o) { // its own shader is there and has been drawn, or may be drawn now for the first time
    const k = kind(o), M = mats1(o); let need = false; for (const m of M) if (!fine[k].has(m)) need = true; if (!need) return true;
    for (const m of M) { if (fine[k].has(m)) continue; if (!asked[k].has(m)) { wants.push(o); return false; } if (!linked(m)) return false; }
    let fresh = false; for (const m of M) for (const p of renderer.properties.get(m).programs.values()) if (!used.has(p)) fresh = true;
    if (fresh) { if (!M[0].isShaderMaterial) { if (room9 <= 0) return false; room9--; made++; primed = true; } for (const m of M) for (const p of renderer.properties.get(m).programs.values()) used.add(p); }
    for (const m of M) fine[k].add(m); return true;
  }
  const sigs = new Map(), sig = (o) => { const m = o.material, q = low(m); return [kind(o), q.side, q.transparent, q.blending, q.toneMapped].join(); };
  function lowGood(o) { const M = mats1(o); if (!M.every(fits)) return false; if (Array.isArray(o.material)) return M.every((m) => sigs.has([kind(o), low(m).side, low(m).transparent, low(m).blending, low(m).toneMapped].join())); const k = sig(o); let e = sigs.get(k); if (!e) { ask1(o, low(o.material)); sigs.set(k, e = { m: low(o.material), o, ok: false }); } return e.ok || (e.ok = linked(e.m)); }
  const can = () => first, later = (o, show) => { jobs.push({ o, show }); };
  function stepWarm() {
    if (opt.still) return true; polls++;
    const t = performance.now(), gap = t - at9; at9 = t; if (primed) { if (gap < 34) share = Math.min(most, 16, share * 2); else { share = 1; cool = t + Math.min(400, gap * 1.5); } } primed = false;
    room9 = phase < 3 || t < cool || quiet === null || (going.length && lane < 2) ? 0 : // a first drawing waits for every shader still in the making, so there must be none
       quiet ? share : t > cool + 2500 ? 1 : 0;
    if (!phase) { phase = 1; lowLight(); wait9 = []; const got = new Set(); todo = ask(() => { const P = comp.passes; P[0].enabled = false; comp.render(); P[0].enabled = true; });
      scene.traverseVisible((o) => { if (!o.material) return; if (mats1(o).every(fits)) { const k = mats1(o).length > 1 ? '' : sig(o); if (k && !got.has(k)) { got.add(k); todo.push(() => { lowGood(o); return low(o.material); }); } } else if (o.material.isShaderMaterial) todo.push(() => { ask1(o); asked[kind(o)].add(o.material); return o.material; }); }); }
    if (phase < 3) {
      if (todo.length) { // asking also has its price, and it shows only at the next question: so each is followed by one, and that sets the pace
        if (opt.hurry && !first && most > 1) { while (todo.length) { made++; wait9.push(todo.shift()()); } return first; } // a cover hides the place and nobody draws on it: all at once is 1.4 times as fast
        if (share < 2 && polls % (quiet === null ? 4 : 2)) return first; let m; for (const f of todo.splice(0, share)) { made++; wait9.push(m = f()); } const q = performance.now(); linked(m); share = performance.now() - q < 6 ? Math.min(most, 8, share * 2) : 1; return first; }
      if (polls % 2 && wait9.length) return first; while (wait9.length && linked(wait9[0])) wait9.shift(); if (wait9.length) return first;
      if (!first) { // every kind of thing is drawn once by itself before the whole picture: many first drawings in one picture would be a freeze
        if (!intro) { intro = [null, ...[...sigs.values()].map((e) => e.o)]; scene.traverseVisible((o) => { if (o.material && mats1(o).some((m) => m.isShaderMaterial)) intro.push(o); }); }
        else if (gap < 34) share = Math.min(most, 16, share * 2); else share = 1;
        if (intro.length) { made++; const now = intro.splice(0, share), was = []; scene.traverse((o) => { if (o.material) { was.push([o, o.layers.mask]); if (!now.includes(o)) o.layers.mask = 0; } }); dressUp(); comp.render(); undress(); was.forEach(([o, m]) => { o.layers.mask = m; }); return false; }
        first = true; share = 1; todo = askEnv(); return true; } // from here on there is a picture
      if (quiet !== true) return true;
      if (phase === 1) { phase = 2; envOK = true; env(TODAY); gold.envMap = scene.environment; todo = ask(() => { renderer.shadowMap.needsUpdate = true; renderer.shadowMap.render([key], scene, cam); }); renderer.shadowMap.needsUpdate = false; return true; }
      phase = 3; share = 1; shade = stale = true; jobs.unshift({ o: warmUp(), show: true }); later(prewarm(renderer), true); later(scene); return true; }
    if (polls % 2 || lane > 1) while (going.length && going[0].every(linked)) { going.shift(); lane = t - askedAt < 70 ? Math.min(most, 12, lane * 2) : 1; }
    const till = t + (quiet ? 6 : 2); let seen9 = null; const take = (o) => { const k = kind(o), M = mats1(o); if (M.every((m) => asked[k].has(m))) return; ask1(o); M.forEach((m) => asked[k].add(m)); if (!M.every(linked)) { going.push(M); askedAt = t; } };
    while (going.length < lane && wants.length && performance.now() < till) take(wants.shift());
    if (!wants.length && whole && jobs.length && going.length < lane) { const j = jobs[0]; if (!j.list) { j.list = []; j.o.traverse((o) => { if (o.material) j.list.push(o); }); if (j.show) scene.add(j.o); }
      if (!j.show) { while (going.length < lane && j.list.length && performance.now() < till) take(j.list.shift()); if (!j.list.length) jobs.shift(); }
      else if (j.list.every((o) => mats1(o).every((m) => fine[kind(o)].has(m)))) { scene.remove(j.o); (stepWarm.kept = stepWarm.kept || []).push(j.o); jobs.shift(); } }
    wants = []; return true;
  }
  const wait1 = [], swap1 = [];
  function dressUp() { let all = true, lit9 = false; const job = jobs[0] && jobs[0].show ? jobs[0].o : null;
    scene.traverseVisible((o) => { if (!o.material || good(o)) return; let own = false; for (let p = o; p; p = p.parent) if (p === job) own = true; if (!own) all = false; swap1.push(o); });
    for (const o of swap1) { if (!lit9) { lit9 = true; lowLight(); } if (lowGood(o)) { const had = o.material; o.userData.had9 = had; if (Array.isArray(had)) { o.material = had.map(low); had.forEach((m, i) => follow(m, o.material[i])); } else { o.material = low(had); follow(had, o.material); } } else { wait1.push(o); o.visible = false; } }
    whole = all && phase > 2; }
  function undress() { for (const o of swap1) if (o.userData.had9) { o.material = o.userData.had9; delete o.userData.had9; } swap1.length = 0; while (wait1.length) wait1.pop().visible = true; }
  // The needles make shadows the dearest part of a frame, so the shadow is drawn every second frame, and at once after a change of the tree.
  renderer.shadowMap.autoUpdate = false; let sinceShade = 0, shadeGap = 1; // a slow phone (setDpr) redraws the shadows every fourth picture, others every second
  function render() { if (!stepWarm()) return false; if (!opt.still) dressUp(); if (shade && (stale || opt.still || ++sinceShade > shadeGap)) { renderer.shadowMap.needsUpdate = true; stale = false; sinceShade = 0; } HK.aim(cam); birdShade(); if (aura && tree) aura.position.x = tree.position.x; comp.render(); if (!opt.still) undress(); return true; }
  const fit = () => { const asp = W0 / H0; asp > 1 ? view(0, 2.5, 10.4, 0, 2.38, 0, 32) : view(0, 2.6, 12.5, 0, 2.45, 0, 38); };
  yield; fit(); build(treeFromStroke(demoStroke)); yield;
  if (opt.calm) setCalm(true); if (opt.still) { const g = prewarm(renderer); scene.add(g); prep(g); scene.remove(g); }
  const desk = new THREE.PointLight(0xffe6c4, 0, 9); desk.position.set(-2, 4, 6.4); scene.add(desk); // the number of lamps never changes while a place is open: every shader would have to be built again
  tod(opt.time ?? (night && !room ? 0 : room ? .42 : felt ? 1 : .5), opt.lamp ?? 1);
  return { desk, can, prep, later, get ready() { return first; }, get pushed() { return pushed; }, get made() { return made; }, get whole() { return whole; }, set quiet(v) { quiet = v; }, set patient(v) { most = v ? 1 : 99; if (v) share = lane = 1; }, info: renderer.info,
    // Nobody looks: the big pictures it is drawn on are given back (120 MB on a phone); its things, their pictures and all shaders stay. resize() brings it back.
    rest: () => { renderer.setDrawingBufferSize(8, 8, 1); comp._pixelRatio = 1; comp.setSize(64, 64); if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; } }, stale: () => { stale = true; },
    use: () => { setHero(hero); if (opt.calm) setCalm(true); finishDay(TODAY); }, get lost() { return renderer.getContext().isContextLost(); }, get waiting() { return jobs.length + (whole ? 0 : 1); }, mine, ff, flyAt, dropFly, addFly, wipeFlakes, dropString, rubString, stringAt, reflow, place, twigs, clearFlies, paintAt, snowAt, addFlake, spray, firefly, stepFx, setDpr: (d) => { shadeGap = d < comp._pixelRatio ? 3 : 1; renderer.setPixelRatio(d); renderer.setSize(W0, H0, false); comp.setPixelRatio(d); comp.setSize(W0, H0); }, resize: (w, h, d = renderer.getPixelRatio()) => { W0 = w; H0 = h; renderer.setDrawingBufferSize(w, h, d); comp._pixelRatio = d; comp.setSize(w, h); G0.turns.forEach((f) => f(h > w)); cam.aspect = w / h; cam.updateProjectionMatrix(); }, addString, undoString, glow, relight, tod, makeBird, onSkin, room, THREE, scene, cam, stage, world, renderer, get tree() { return tree; }, get T() { return T; }, toys, build, grow, GROW, lights, makeToy, hang, pick, toPlane, burst, stepSparks, view, fit, snow, sprite, gold, glowTex, flakes, bloom, key, hero, ground: night && !room ? groundH : null, render, dispose: () => { renderer.dispose(); renderer.forceContextLoss(); } };
}

export const TOYSET = [
  { shape: 'star', color: '#ffc93c', pattern: 'zig', accents: ['#ff7a59', '#fff6d8'] },
  { shape: 'fish', color: '#2fb4e9', pattern: 'fish', accents: ['#ffd84d', '#fff'] },
  { shape: 'heart', color: '#f0355f', pattern: 'heart', accents: ['#ffd1dc', '#fff'] },
  { shape: 'cat', color: '#ff9b3d', pattern: 'cat', accents: ['#d9661a', '#fff'] },
  { shape: 'rocket', color: '#8a5cf0', pattern: 'rocket', accents: ['#ffe066', '#fff'] },
  { ball: 1, color: '#e2263f' }, { ball: 1, color: '#f0b429' }, { ball: 1, color: '#1f9d8b', pattern: 'dots', accents: ['#fff', '#ffe9a8'] }, { ball: 1, color: '#3e7bfa', pattern: 'zig', accents: ['#fff', '#bfe3ff'] },
];
export const TOPPER = { shape: 'star', color: '#ffd24a', pattern: 'glitter', accents: ['#fff', '#fff'], topper: 1, glow: .55 };
export function dress(lab, n = 34, size = .22, front = true) { const R = rng(17); for (let i = 0; i < n; i++) { const u = .05 + .85 * (1 - Math.sqrt(1 - (i + .5) / n * .97)), a = i * GA + R() * .3; lab.hang(TOYSET[(i * 4 + (i / 9 | 0)) % TOYSET.length], u, a, size * lerp(1.12, .72, u)); } lab.hang(TOPPER, 1, 0, .36); }

// ================================================================= still shots
export function shot(canvas, name, w, h, dpr) {
  const [look, what] = name.split('-'), L = createLab(canvas, { look, width: w, height: h, dpr, still: true, dense: 1.25 }), port = h > w;
  const T3 = L.THREE;
  if (what === 'hero') { dress(L); L.lights(9, 1); L.tree.rotation.y = .25; if (!port) look === 'felt' ? L.view(0, 4.6, 10.6, 0, 2.25, 0, 32) : look === 'ice' ? L.view(0, 1.5, 10.4, 0, 1.95, 0, 33) : L.view(.2, 1.9, 9.9, 0, 2.35, 0, 32); }
  if (what === 'close') { dress(L, 40, .25); L.lights(9, 1); L.tree.rotation.y = .5; look === 'felt' ? L.view(.5, 2.9, 4.1, 0, 1.75, 0, 32) : L.view(.6, 1.9, 4.1, .05, 1.75, 0, 32); }
  if (what === 'empty') { L.tree.visible = false; }
  if (what.startsWith('grow')) { L.grow([0, .75, 1.5, 2.35, 9][+what[4]]); const t = +what[4]; if (t < 4) { const top = clamp(1 - (1 - clamp([0, .75, 1.5, 2.35][t] / 2.7)) ** 2.2), y = L.T.base + top * L.T.h; L.sprite(0xffe2a0, 1.5, 0, y, .2, .9, L.stage); L.sprite(0xffffff, .5, 0, y, .25, 1, L.stage); const R = rng(t + 40); for (let i = 0; i < 46; i++) { const a = R() * TAU, u = top * R(), r = L.T.r(u) + .15 + R() * .5; L.sprite(0xffd890, .05 + R() * .13, Math.cos(a) * r, L.T.base + u * L.T.h + R() * .5, Math.sin(a) * r, .9, L.stage); } } }
  if (what === 'hang') { const R = rng(17); for (let i = 0; i < 13; i++) L.hang(TOYSET[(i * 4) % 9], .06 + .8 * (1 - Math.sqrt(1 - (i + .5) / 13)), i * GA + .5, .22); L.tree.rotation.y = .25; L.view(0, 2.3, 8.4, .0, 2.0, 0, 32); }
  if (what === 'finale') { dress(L, 40, .23); L.lights(9, .4); L.tree.rotation.y = .9; const R = rng(77); for (let i = 0; i < 150; i++) { const f = i / 150, a = f * TAU * 2.6 + 1, r = 1.95 - f * 1.35 + R() * .16; L.sprite(i % 3 ? 0xffd98a : 0xffffff, .05 + R() * .2, Math.cos(a) * r, .4 + f * 4.6 + R() * .1, Math.sin(a) * r, .95, L.stage); } L.sprite(0xffd070, 3.4, L.T.c(1), L.T.base + L.T.h + .28, 0, .6, L.stage); L.view(-.4, 1.1, 9.4, 0, 2.55, 0, 34); }
  if (what.startsWith('toy')) { // the workshop: close on one toy in the air, the night soft behind it
    L.tree.visible = false; L.world.visible = true; const k = +what[3], spec = k < 2 ? { shape: 'cat', color: '#ff9b3d', pattern: 'plain' } : TOYSET[3];
    const R = rng(6); for (let i = 0; i < 34; i++) { const s = .5 + R() * 1.5, m = L.sprite([0xffb45e, 0xff7d55, 0x6fa8ff, 0xffd98a][i % 4], s, (R() - .5) * 13, .4 + R() * 6, -4 - R() * 3, .34, L.scene); }
    if (k > 0) { const t = L.makeToy({ ...spec, fine: 150 }, 1.0); t.position.set(0, 2.45, 2); t.rotation.set(-.04, k === 1 ? .55 : -.32, 0); if (k === 1) t.userData.body.scale.z = .55; L.scene.add(t); const p = new T3.PointLight(0xffd9a8, 16, 9); p.position.set(-2, 4, 5); L.scene.add(p); const q = new T3.PointLight(0x7fb0ff, 14, 9); q.position.set(2.6, 1.6, 4.2); L.scene.add(q); }
    if (k === 1) for (let i = 0; i < 50; i++) { const a = R() * TAU, r = 1.15 + R() * .5; L.sprite(0xffe2a0, .05 + R() * .14, Math.cos(a) * r, 2.45 + Math.sin(a) * r, 2.3, .95, L.scene); }
    L.view(0, 2.5, 8.2, 0, 2.38, 0, 32);
  }
  if (what === 'shelf') { L.tree.visible = false; const plans = [['demo', -2.9, -.4, .62], ['round', -.95, .5, .68], ['lean', 1.05, .3, .68], ['tall', 2.9, -.5, .66]]; const mk = { demo: demoStroke, round: Array.from({ length: 40 }, (_, i) => [Math.sin(i / 39 * TAU) * 1.35, 2.1 - Math.cos(i / 39 * TAU) * 1.6]), lean: [[-1.1, .4], [-.5, 1.4], [.1, 2.6], [1.0, 3.9], [1.05, 2.5], [1.15, 1.4], [1.2, .4]], tall: [[-.55, .4], [-.5, 1.6], [-.3, 3], [0, 4.7], [.3, 3], [.5, 1.6], [.55, .4]] };
    for (const [n, x, z, s] of plans) { const old = L.tree; L.build(treeFromStroke(mk[n].map(([a, b]) => [a, b]))); L.stage.add(old); if (n === 'demo') L.stage.remove(old); dress(L, n === 'tall' ? 20 : 26, .26); L.lights(9, x); L.tree.userData.lights.pls.forEach((p) => { p.intensity *= .5; }); L.tree.position.set(x, 0, z); L.tree.scale.setScalar(s); L.tree.rotation.y = x; } L.view(0, 2.2, 10.2, 0, 1.55, 0, 30); }
  if (what.startsWith('time')) { L.tod([.0, .5, 1][+what[4]], +what[4] === 2 ? 0 : 1); dress(L, 30, .25); L.lights(+what[4] === 2 ? -9 : 9, 1); L.tree.rotation.y = .25; L.view(0, 2.35, 11.7, 0, 2.02, 0, 32); }
  if (what.startsWith('tidy')) { L.tree.visible = false; const raw = [[-.1, 4.3], [.35, 3.5], [.05, 3.3], [.95, 2.75], [.35, 2.4], [.9, 1.7], [.55, 1.6], [1.75, .5], [.6, .62], [-.5, .35], [-1.15, .55], [-.55, 1.35], [-1.5, 1.6], [-.75, 2.2], [-.7, 2.9], [-.45, 3.2], [-.1, 4.3]]; const T = +what[4]; L.build(treeFromStroke(raw, .42, [0, .4, 1][T])); L.tree.position.x = 0; L.view(0, 2.35, 11.7, 0, 2.3, 0, 26); L.raw = raw; }
  if (what === 'odd' || what === 'oddtree') { L.tree.visible = false; const line = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1))), R = rng(5), set = [[[5, 5]], line(30, (t) => [t * 200, -t * 180]), line(30, (t) => [t * 200, 3 * t]), line(30, () => [0, 0]).map((_, i) => [2, i * 7]), line(60, (t) => [t * 220, 60 * Math.abs(((t * 6) % 2) - 1)]), line(90, (t) => [Math.cos(t * 16) * t * 100, Math.sin(t * 16) * t * 100]), line(80, (t) => [Math.sin(t * TAU) * 90, Math.sin(t * TAU * 2) * 60]), line(60, (t) => [90 * Math.sin(t * 4.6), 170 * t]), line(140, (() => { let x = 0, y = 0; return () => [x = clamp(x + (R() - .5) * 90, -110, 110), y = clamp(y + (R() - .5) * 90, -110, 110)]; })()), line(3, (t) => [t * 60, t * 60])];
    if (what === 'odd') set.forEach((p, i) => { const t = L.makeToy({ points: normaliseShape(p), color: ['#ff4d5e', '#ffc42e', '#2fb867', '#2f8df5', '#9a5cf0'][i % 5] }, .62); t.position.set(-3.3 + (i % 5) * 1.65, i < 5 ? 3.5 : 1.35, 2); L.scene.add(t); });
    else for (let i = 0; i < 6; i++) { const old = L.tree, p = [set[0], set[1], set[2], set[4], set[5], set[8]][i]; L.build(treeFromStroke(p.map(([x, y]) => [x / 75, 2 + y / 75]))); if (i) L.stage.add(old); L.tree.position.set(-3.6 + i * 1.45, 0, i % 2 ? 1 : -.6); L.tree.scale.setScalar(.6); }
    L.view(0, 2.5, 10.4, 0, 2.38, 0, 32); }
  L.render(); L.render(); return L;
}

