// Toys the child drew wake up on the floor and walk about. The outline decides the gait.
// One owner per body: step() works out the whole pose of a walker; everything else only expresses wishes.
import { eyeHoles, inHole } from './relief.js';
import * as THREE from 'three';

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const rand = (a, b) => a + Math.random() * (b - a);
const MAX = 6, LEGS = 6, OUT = 96; // walkers, legs per walker, outline points used for floor contact

// ===================================================================== reading a shape
const GN = 80, GS = 1.06; // raster of the silhouette: GN x GN cells over -GS..GS
const cellOf = (v) => clamp(Math.floor((v / GS + 1) * GN / 2), 0, GN - 1);
const midOf = (i) => ((i + .5) / GN * 2 - 1) * GS;

function resample(p, n) {
  const a = [0];
  for (let i = 1; i < p.length; i++) a.push(a[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const L = a[a.length - 1] || 1, o = [];
  for (let i = 0, k = 1; i < n; i++) {
    const t = i / n * L;
    while (k < p.length - 1 && a[k] < t) k++;
    const f = clamp((t - a[k - 1]) / (a[k] - a[k - 1] || 1));
    o.push([lerp(p[k - 1][0], p[k][0], f), lerp(p[k - 1][1], p[k][1], f)]);
  }
  return o;
}
function hullOf(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (q) => {
    const h = [];
    for (const v of q) {
      while (h.length > 1) {
        const a = h[h.length - 2], b = h[h.length - 1];
        if ((b[0] - a[0]) * (v[1] - a[1]) - (b[1] - a[1]) * (v[0] - a[0]) > 1e-9) break;
        h.pop();
      }
      h.push(v);
    }
    h.pop(); return h;
  };
  return [...half(p), ...half(p.reverse())]; // counter-clockwise
}
const areaOf = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return Math.abs(a) / 2; };
const lengthOf = (p) => { let l = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; l += Math.hypot(q[0] - p[i][0], q[1] - p[i][1]); } return l; };

function raster(poly) { // same non-zero rule as the puffed mesh
  const g = new Uint8Array(GN * GN);
  for (let j = 0; j < GN; j++) {
    const y = midOf(j), X = [];
    for (let k = 0; k < poly.length; k++) {
      const [x1, y1] = poly[k], [x2, y2] = poly[(k + 1) % poly.length];
      if ((y1 > y) !== (y2 > y)) X.push([x1 + (x2 - x1) * (y - y1) / (y2 - y1), y2 > y1 ? 1 : -1]);
    }
    X.sort((a, b) => a[0] - b[0]);
    for (let k = 0, w = 0; k < X.length - 1; k++) {
      w += X[k][1];
      if (w) for (let i = 0; i < GN; i++) { const x = midOf(i); if (x >= X[k][0] && x <= X[k + 1][0]) g[j * GN + i] = 1; }
    }
  }
  return g;
}

// Fill the silhouette with water from below: parts that stay separate for a good while before they meet are legs.
function lowParts(grid, flip, prom, near) {
  const at = (i, j) => grid[(flip ? GN - 1 - j : j) * GN + i];
  const label = new Int16Array(GN * GN).fill(-1), parts = [];
  const root = (k) => { while (parts[k].into >= 0) k = parts[k].into; return k; };
  let bottom = -1, top = 0;
  for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) if (at(i, j)) { if (bottom < 0) bottom = j; top = j; }
  const H = top - bottom + 1, tall = Math.max(prom * H, .19 * GN / 2 / GS);
  // long enough, starts near the floor, and is not just a wide belly
  const isLeg = (P, j, k) => P.tip - bottom <= near * H && j - P.tip >= tall * k && P.cells < 2 * (j - P.tip) ** 2;
  for (let j = bottom; j <= top; j++) {
    for (let i = 0; i < GN;) {
      if (!at(i, j)) { i++; continue; }
      let e = i; while (e < GN && at(e, j)) e++;
      const below = [];
      if (j > bottom) for (let x = Math.max(0, i - 1); x <= Math.min(GN - 1, e); x++) { const l = label[(j - 1) * GN + x]; if (l >= 0) { const r = root(l); if (!below.includes(r)) below.push(r); } }
      let me;
      if (!below.length) { me = parts.length; parts.push({ tip: j, into: -1, sx: 0, n: 0, cells: 0 }); }
      else {
        const real = below.filter((r) => isLeg(parts[r], j, 1));
        if (real.length > 1) {
          const alive = parts.map((p, r) => r).filter((r) => parts[r].into < 0 && isLeg(parts[r], j, .8));
          return { legs: alive.map((r) => ({ r, x: parts[r].sx / parts[r].n, tip: parts[r].tip })), hip: j, H, label, root, bottom, top };
        }
        me = below.reduce((a, b) => parts[b].tip < parts[a].tip ? b : a);
        for (const r of below) if (r !== me) parts[r].into = me;
      }
      const P = parts[me]; P.cells += e - i;
      for (let x = i; x < e; x++) { label[j * GN + x] = me; if (j - P.tip < 3) { P.sx += midOf(x); P.n++; } }
      i = e;
    }
  }
  return { legs: [], hip: 0, H, label, root, bottom, top };
}

function spokesOf(pts, grid, c) { // how many arms point away from the middle, how evenly, and do they taper
  const B = 72, r = new Float32Array(B);
  for (const [x, y] of pts) { const b = Math.floor(((Math.atan2(y - c[1], x - c[0]) / TAU + 1) % 1) * B) % B; r[b] = Math.max(r[b], Math.hypot(x - c[0], y - c[1])); }
  for (let i = 0; i < B; i++) if (!r[i]) r[i] = Math.min(r[(i + B - 1) % B] || 9, r[(i + 1) % B] || 9) % 9;
  const R = Math.max(...r), need = .2 * R, peaks = [];
  // walk round once, alternating between looking for the next high and the next low
  let s = 0; for (let i = 0; i < B; i++) if (r[i] < r[s]) s = i;
  let hi = r[s], hiAt = s, lo = r[s], up = true, last = r[s];
  for (let k = 1; k <= B; k++) {
    const i = (s + k) % B, v = r[i];
    if (up) { if (v > hi) { hi = v; hiAt = i; } if (hi - v > need && hi - last > need) { peaks.push({ i: hiAt, r: hi, lo: last }); up = false; lo = v; } }
    else { if (v < lo) lo = v; if (v - lo > need) { up = true; last = lo; hi = v; hiAt = i; } }
  }
  if (up && hi - last > need && hi - r[s] > need) peaks.push({ i: hiAt, r: hi, lo: last });
  const n = peaks.length; if (n < 3) return { n, gap: TAU, taper: 1 };
  let gap = 0, taper = 0;
  const inside = (x, y) => Math.abs(x) < GS && Math.abs(y) < GS && grid[cellOf(y) * GN + cellOf(x)];
  peaks.forEach((p, k) => {
    const q = peaks[(k + 1) % n]; gap = Math.max(gap, ((q.i - p.i + B - 1) % B + 1) / B * TAU);
    const a = (p.i + .5) / B * TAU, low = Math.max(p.lo, q.lo), wide = (f) => { const d = lerp(low, p.r, f), x = c[0] + Math.cos(a) * d, y = c[1] + Math.sin(a) * d; let w = 0; for (const s of [-1, 1]) for (let t = 0; t < 1; t += .02) { if (!inside(x - Math.sin(a) * t * s, y + Math.cos(a) * t * s)) break; w += .02; } return w; };
    taper += clamp(wide(.8) / Math.max(wide(.25), .02), 0, 1.5) / n;
  });
  return { n, gap, taper };
}

const reads = new WeakMap();
function read(points) {
  const had = reads.get(points); if (had) return had;
  const pts = resample(points, 400), grid = raster(resample(points, 200)), hull = hullOf(pts);
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  let n = 0, cx = 0, cy = 0; for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) if (grid[j * GN + i]) { n++; cx += midOf(i); cy += midOf(j); }
  const c = n ? [cx / n, cy / n] : [0, 0], W = x1 - x0, H = y1 - y0, A = Math.max(n * (2 * GS / GN) ** 2, .02), Ah = Math.max(areaOf(hull), .02), solid = Math.min(1, A / Ah);
  const long = lengthOf(pts) / 2, thick = A / Math.max(long, .1), ribbon = long / thick;
  let fat = 0; for (let j = 0; j < GN; j += 2) for (let i = 0; i < GN; i += 2) if (grid[j * GN + i]) { let m = 9; for (let q = 0; q < pts.length; q += 3) m = Math.min(m, (pts[q][0] - midOf(i)) ** 2 + (pts[q][1] - midOf(j)) ** 2); fat = Math.max(fat, m); }
  const even = 2 * Math.sqrt(fat) < 1.45 * thick; // the same thickness everywhere, like a line
  // distance from the middle to the hull, all round
  let near = 9, far = 0; for (let k = 0; k < 48; k++) { const a = k / 48 * TAU, u = [Math.cos(a), Math.sin(a)]; let s = -9; for (const p of hull) s = Math.max(s, (p[0] - c[0]) * u[0] + (p[1] - c[1]) * u[1]); near = Math.min(near, s); far = Math.max(far, s); }
  const low = lowParts(grid, false, .15, .24), high = lowParts(grid, true, .15, .5), sp = spokesOf(pts, grid, c);
  const xs = low.legs.map((l) => l.x), legs = xs.length > 1 && Math.max(...xs) - Math.min(...xs) > .3;
  let kind;
  const spiky = solid < .86 && ((sp.n >= 6 && sp.gap < 1.9) || (sp.n >= 4 && sp.gap < 2.2 && sp.taper < .68) || (sp.n >= 4 && sp.gap < 2 && !legs));
  const zigzag = even && ribbon > 9 && W > H * 1.3 && low.hip - low.bottom > low.H * .5 && (low.legs.length > 2 || (low.legs.length > 1 && high.legs.length > 1));
  if (spiky) kind = 'spiky';
  else if (zigzag) kind = 'wiggly';
  else if (legs) kind = 'legs';
  else if (W > H * 2.7 || (even && ribbon > 5.5 && (W > H * 1.7 || (H > W * 1.15 && long > H * 1.5)))) kind = 'wiggly';
  else if (near / far > .75 && solid > .84) kind = 'round';
  else kind = H > W * 1.3 ? 'tall' : 'wide';
  const out = { kind, pts, grid, hull, c, W, H, x0, x1, y0, y1, low, solid, ribbon, spokes: sp, squareness: near / far };
  reads.set(points, out); return out;
}
/** 'round' | 'tall' | 'wide' | 'spiky' | 'legs' | 'wiggly' for a closed outline [[x, y], ...], y up. Pure. */
export function kind(points) { return read(points).kind; }

// ===================================================================== the bend, once for the GPU and once for the CPU
const GLSL_PARS = `
attribute float aLeg;
uniform vec4 uR, uH, uW, uV, uB, uS, wT9; uniform vec4 uLeg[${LEGS}];
vec3 bendy(vec3 p){
  vec3 q=vec3(uR.x*p.x-uR.y*p.y+uR.z, uR.y*p.x+uR.x*p.y+uR.w, p.z);
  if(aLeg>-.5){ vec4 L=uLeg[int(aLeg+.5)]; float w=clamp((uH.y-q.y)/max(uH.y-L.w,.02),0.,1.); w=mix(w,w*w*(3.-2.*w),.6); q+=L.xyz*w; }
  if(uV.x>0.){ float ph=uW.z-uW.y*(q.x*uV.z+uH.z), a=clamp(ph,0.,uV.w), f=clamp(fract(a)*2.,0.,1.); float i=floor(a);
    float s=f*f*(3.-2.*f), h=sin(3.14159265*f); q.x+=uV.x*(uW.x*uV.z*(i+s)-uV.y); q.y+=uV.x*uW.w*h*h; }
  float u=q.y/uH.x; q.x+=uB.x*u*abs(u)*uH.x;
  float rx=q.x, ry=q.y-wT9.z; q.x=rx*wT9.x+ry*wT9.y; q.y=-rx*wT9.y+ry*wT9.x+wT9.w;
  float tw=uB.y*smoothstep(0.,1.,q.y/uH.x), ct=cos(tw), st=sin(tw); q=vec3(q.x*ct+q.z*st,q.y,-q.x*st+q.z*ct);
  q=vec3(uB.w+(q.x-uB.w)*uS.x,q.y*uS.y,q.z*uS.z);
  float cl=cos(uB.z), sl=sin(uB.z), lx=q.x-uB.w; q.x=uB.w+lx*cl-q.y*sl; q.y=lx*sl+q.y*cl+uS.w;
  return q; }
`;
const GLSL_NORMAL = `
vec3 bP=bendy(position), bX=(bendy(position+vec3(.01,0.,0.))-bP)*100., bY=(bendy(position+vec3(0.,.01,0.))-bP)*100., bZ=(bendy(position+vec3(0.,0.,.01))-bP)*100.;
vec3 objectNormal=normalize(normal.x*cross(bY,bZ)+normal.y*cross(bZ,bX)+normal.z*cross(bX,bY)+vec3(0.,0.,1e-6));
`;
const newUniforms = () => ({
  uR: { value: new THREE.Vector4(1, 0, 0, 0) }, // rest turn (cos, sin) and shift
  uH: { value: new THREE.Vector4(2, 1, 1, 0) }, // height, hip height, half width
  uW: { value: new THREE.Vector4(0, .6, 0, 0) }, // ripple: step length, waves per unit, phase, lift
  uV: { value: new THREE.Vector4(0, 0, 1, 1) }, // ripple: amount, mean shift, direction, number of steps
  uB: { value: new THREE.Vector4(0, 0, 0, 0) }, // bend, twist, lean, pivot x
  uS: { value: new THREE.Vector4(1, 1, 1, 0) }, // squash x y z, lift
  wT9: { value: new THREE.Vector4(1, 0, 0, 0) }, // roll (cos, sin), middle before and after
  uLeg: { value: Array.from({ length: LEGS }, () => new THREE.Vector4()) },
});
function patch(m, U, depth, base) { // base: the toy's own finish (glass, wool ...), kept under the bending
  const inner = base && base.onBeforeCompile, key = base ? base.customProgramCacheKey() : '';
  m.onBeforeCompile = (s, r) => {
    if (inner) inner.call(base, s, r);
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL_PARS);
    if (depth) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=bendy(position);');
    else s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', GLSL_NORMAL).replace('#include <begin_vertex>', 'vec3 transformed=bP;');
  };
  m.customProgramCacheKey = () => depth ? 'walker-depth' : 'walker-' + key;
  return m;
}
const D = { x: 0, y: 0, z: 0 }; // result of bendAt, reused
function bendAt(U, px, py, pz, leg) {
  const R = U.uR.value, H = U.uH.value, W = U.uW.value, V = U.uV.value, B = U.uB.value, S = U.uS.value, T = U.wT9.value;
  let x = R.x * px - R.y * py + R.z, y = R.y * px + R.x * py + R.w, z = pz;
  if (leg >= 0) { const L = U.uLeg.value[leg]; let w = clamp((H.y - y) / Math.max(H.y - L.w, .02)); w = lerp(w, w * w * (3 - 2 * w), .6); x += L.x * w; y += L.y * w; z += L.z * w; }
  if (V.x > 0) {
    const a = clamp(W.z - W.y * (x * V.z + H.z), 0, V.w), i = Math.floor(a), f = clamp((a - i) * 2), s = f * f * (3 - 2 * f), h = Math.sin(Math.PI * f);
    x += V.x * (W.x * V.z * (i + s) - V.y); y += V.x * W.w * h * h;
  }
  const u = y / H.x; x += B.x * u * Math.abs(u) * H.x;
  const rx = x, ry = y - T.z; x = rx * T.x + ry * T.y; y = -rx * T.y + ry * T.x + T.w;
  const tw = B.y * smooth(y / H.x), ct = Math.cos(tw), st = Math.sin(tw), tx = x; x = tx * ct + z * st; z = -tx * st + z * ct;
  x = B.w + (x - B.w) * S.x; y *= S.y; z *= S.z;
  const cl = Math.cos(B.z), sl = Math.sin(B.z), lx = x - B.w; x = B.w + lx * cl - y * sl; y = lx * sl + y * cl + S.w;
  D.x = x; D.y = y; D.z = z;
}

// ===================================================================== a rig from the outline
const rigs = new WeakMap(); // the same drawing walks the same way in every place
function rigOf(points, mesh) {
  const had = rigs.get(points); if (had && had.geometry === mesh.geometry) return had.rig;
  const rig = makeRig(points, mesh); rigs.set(points, { geometry: mesh.geometry, rig }); return rig;
}
function makeRig(points, mesh) {
  const S = read(points), k = S.kind, lie = k === 'wiggly' && S.H > S.W * 1.15, feet = k === 'wide' || k === 'tall';
  const cb = lie ? 0 : 1, sb = lie ? -1 : 0; // a squiggle drawn upright lies down first
  const rest = S.pts.map(([x, y]) => [cb * x - sb * y, sb * x + cb * y]);
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const [x, y] of rest) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const r = { kind: k, lie, cb, sb, H: y1 - y0, W: x1 - x0, hip: 0, feet: [], stub: feet, foot: 0, clear: 0, roll: k === 'round' || k === 'spiky' };
  const legIndex = (x, y) => { // which leg a point of the drawing belongs to
    const i = cellOf(x), j = cellOf(y);
    for (let d = 0; d < 4; d++) for (let b = -d; b <= d; b++) for (let a = -d; a <= d; a++) {
      const X = i + a, Y = j + b; if (X < 0 || Y < 0 || X >= GN || Y >= GN) continue;
      const l = S.low.label[Y * GN + X]; if (l < 0) continue;
      return S.low.legs.findIndex((q) => q.r === S.low.root(l));
    }
    return -1;
  };
  let mx = (x0 + x1) / 2;
  if (k === 'legs') {
    const L = S.low.legs.slice().sort((a, b) => a.x - b.x); if (L.length > LEGS) L.length = LEGS; S.low.legs = L;
    mx = (L[0].x + L[L.length - 1].x) / 2; r.hip = midOf(S.low.hip) - y0 - .02;
    for (const l of L) { const tip = midOf(l.tip) - GS / GN - y0; r.feet.push({ x: l.x - mx, y: tip, top: tip + Math.min(.1, (r.hip - tip) * .3), hx: l.x - mx, hy: r.hip }); }
  } else if (r.roll) {
    mx = S.c[0];
  } else if (feet) {
    const under = (x) => { let m = 9; for (let i = 0; i < rest.length; i++) { const a = rest[i], b = rest[(i + 1) % rest.length]; if ((a[0] <= x) !== (b[0] <= x)) m = Math.min(m, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); } return m - y0; };
    mx = S.c[0]; let d = (k === 'tall' ? .24 : .32) * r.W;
    while (d > .09 && Math.max(under(mx - d), under(mx + d)) > .2 * r.H) d -= .02;
    r.foot = clamp(.1 + .22 * d, .12, .2); d = Math.max(d, r.foot * .8); r.clear = r.foot * 1.25;
    for (const s of [-1, 1]) { const u = under(mx + s * d), hy = (u < 5 ? u : 0) + .1; r.feet.push({ x: s * d * 1.04, y: 0, top: 0, hx: s * d * .92, hy }); }
  }
  r.mx = mx; r.y0 = y0; r.cy = r.roll ? S.c[1] - y0 : 0;
  r.half = Math.max(x1 - mx, mx - x0);
  r.out = []; const step = Math.max(1, S.pts.length / OUT); // floor contact: the outline plus every hull corner
  const add = (p) => r.out.push(p[0], p[1], k === 'legs' ? legIndex(p[0], p[1]) : -1);
  for (let i = 0; i < S.pts.length; i += step) add(S.pts[Math.floor(i)]);
  for (const p of S.hull) add(p);
  if (r.roll) { // height of the middle, and distance covered, for every roll angle: rolling on the hull without slipping
    const N = 512; r.h = new Float32Array(N + 1); r.dist = new Float64Array(N + 1); r.touch = new Int16Array(N + 1); r.hmax = 0;
    const hull = S.hull.map((p) => [p[0] - S.c[0], p[1] - S.c[1]]);
    const high = (a) => { const c = Math.cos(a), s = Math.sin(a); let m = 9, w = 0; for (let i = 0; i < hull.length; i++) { const y = -hull[i][0] * s + hull[i][1] * c; if (y < m) { m = y; w = i; } } return [-m, w]; };
    for (let i = 0; i <= N; i++) { const a = i / N * TAU, [h, w] = high(a); r.h[i] = h; r.touch[i] = w; r.hmax = Math.max(r.hmax, h); if (i) r.dist[i] = r.dist[i - 1] + TAU / N * (r.h[i - 1] + 4 * high(a - TAU / N / 2)[0] + h) / 6; }
    r.turn = r.dist[N];
  }
  r.eyes = eyesOf(S, r, mesh);
  return r;
}
const tableAt = (T, a) => { const N = T.length - 1, q = ((a / TAU) % 1 + 1) % 1 * N, i = Math.min(N - 1, Math.floor(q)); return lerp(T[i], T[i + 1], q - i); };
const rolled = (r, a) => Math.floor(a / TAU) * r.turn + tableAt(r.dist, a);

function eyesOf(S, r, mesh) { // the friendliest spot: room for two eyes, high up, near the middle
  const H = mesh.geometry.userData.holes || [], own = eyeHoles(H); if (own) return own.map((e) => ({ x: e.x, y: e.y, z: .2, R: Math.max(.08, e.r * .95), leg: -1 })); // holes the child drew as eyes
  const back = (x, y) => { const a = x + r.mx, b = y + r.y0; return [r.cb * a + r.sb * b, -r.sb * a + r.cb * b]; }; // rest frame -> drawing
  const gap = (x, y) => { const [a, b] = back(x, y); if (Math.abs(a) >= GS || Math.abs(b) >= GS || !S.grid[cellOf(b) * GN + cellOf(a)] || (H.length && inHole(H, a, b))) return 0; let m = 9; for (const p of H) for (const q of p) m = Math.min(m, (q[0] - a) ** 2 + (q[1] - b) ** 2); for (let i = 0; i < S.pts.length; i += 2) m = Math.min(m, (S.pts[i][0] - a) ** 2 + (S.pts[i][1] - b) ** 2); return Math.sqrt(m); };
  const aim = r.kind === 'legs' || r.kind === 'tall' ? .78 : r.kind === 'wiggly' ? .6 : .6, headX = r.kind === 'wiggly' ? r.W / 2 - .24 : 0;
  let best = null;
  for (const R of [.17, .145, .12, .1, .08, .06, .045]) {
    let bs = -1e9;
    for (let j = 1; j < 26; j++) for (let i = -14; i <= 14; i++) {
      const x = i / 14 * r.W / 2 + (r.kind === 'wiggly' ? 0 : (S.c[0] - r.mx) * r.cb), y = j / 26 * r.H, d = R * 1.12, g = Math.min(gap(x - d, y), gap(x + d, y));
      if (g < R * (r.kind === 'wiggly' ? .7 : 1.15) || (r.kind === 'wiggly' && Math.abs(x - headX) > .3)) continue;
      const s = Math.min(g, .4) * .8 - Math.abs(y / r.H - aim) * 1.1 - Math.abs(x - headX) * (r.kind === 'wiggly' ? .9 : .45);
      if (s > bs) { bs = s; best = { x, y, R }; }
    }
    if (best) break;
  }
  if (!best) return null;
  best.R = Math.max(best.R, .1); // on a thin line the eyes may be a little bigger than the line
  const P = mesh.geometry.attributes.position, out = [];
  for (const s of [-1, 1]) {
    const [a, b] = back(best.x + s * best.R * 1.12, best.y); let m = 9, z = 0;
    for (let i = 0; i < P.count; i++) { if (P.getZ(i) < 0) continue; const d = (P.getX(i) - a) ** 2 + (P.getY(i) - b) ** 2; if (d < m) { m = d; z = P.getZ(i); } }
    out.push({ x: a, y: b, z, R: best.R, leg: -1 });
  }
  return out;
}

const paints = new WeakMap(); // reading a picture back from the graphics chip is slow: once per picture
function toyColour(mesh) { // average paint of the toy, for its felt feet
  const m = mesh.material, c = new THREE.Color(0xffc9a0), had = m.map && m.map.image && paints.get(m.map); if (had && had.v === m.map.version) return had.c.clone();
  try {
    if (m.map && m.map.image) {
      const k = document.createElement('canvas'); k.width = k.height = 8; const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(m.map.image, 0, 0, 8, 8);
      const d = x.getImageData(2, 2, 4, 4).data; let r = 0, g = 0, b = 0; for (let i = 0; i < 64; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
      c.setRGB(r / 4080, g / 4080, b / 4080, THREE.SRGBColorSpace);
    } else c.copy(m.color);
  } catch { /* a picture that may not be read keeps the soft default */ }
  const h = {}; c.getHSL(h); c.setHSL(h.h, Math.min(1, h.s * 1.05), h.l > .3 ? h.l * .62 : h.l + .16); if (m.map) paints.set(m.map, { v: m.map.version, c: c.clone() }); return c;
}

// ===================================================================== small helpers for the caller
/** Height of the lab's ground: snow is hilly in 'night', the rug in 'room' is a little higher than the floor. */
export function groundFor(look) {
  if (look === 'night') return (x, z) => .16 * Math.sin(x * .5 + 1) * Math.cos(z * .42) + .06 * Math.sin(x * 1.7 + z * 1.1) - .16 * Math.sin(1) + .0024 * (x * x + z * z);
  if (look === 'room') return (x, z) => .03 * smooth((2.4 - Math.hypot(x, z - .1)) / .08);
  return () => 0;
}
/** Floor rectangle that is really on screen for this camera. tray = part of the height covered by buttons at the bottom. */
export function floorBounds(cam, { tray = .1, z0 = -1.2, zMax = 2.4, edge = .2 } = {}) {
  cam.updateMatrixWorld(); const hit = (nx, ny) => { const v = new THREE.Vector3(nx, ny, .5).unproject(cam).sub(cam.position); return v.multiplyScalar(-cam.position.y / v.y).add(cam.position); };
  const z1 = Math.min(zMax, hit(0, tray * 2 - 1).z), p = new THREE.Vector3(0, 0, z1).project(cam), x = Math.abs(hit(1, p.y).x) - edge;
  return { x0: -x, x1: x, z0, z1 };
}

const spring = (s, to, response, damping, dt) => { const w = TAU / response, n = Math.max(1, Math.ceil(dt / .004)), h = dt / n; for (let i = 0; i < n; i++) { s.v += (w * w * (to - s.x) - 2 * damping * w * s.v) * h; s.x += s.v * h; } return s.x; };
const near = (s, to, rate, dt) => s + (to - s) * (1 - Math.exp(-rate * dt));

// ===================================================================== the walkers
/** A speck with the walking version of this toy's surface, so that its shader is built before the toy is set on the floor. */
export function walkSample(body) {
  const g = new THREE.Group(), geo = new THREE.PlaneGeometry(1, 1), U = newUniforms(); geo.setAttribute('aLeg', new THREE.BufferAttribute(new Float32Array(4).fill(-1), 1));
  const o = new THREE.Mesh(geo, patch(body.material.clone(), U, false, body.material)); o.customDepthMaterial = patch(new THREE.MeshDepthMaterial(), U, true); o.frustumCulled = false; o.castShadow = true; o.receiveShadow = body.receiveShadow; g.add(o); g.scale.setScalar(1e-6); g.position.set(0, 2, 0); return g;
}

export function createWalkers({ scene, bounds, avoid = [], calm = false, sound = null, ground = null, size = clamp((bounds.x1 - bounds.x0) * .075, .34, .42), face = false, prints = false }) {
  const list = [], root = new THREE.Group(); root.name = 'walkers'; scene.add(root);
  const floor = ground || (() => 0), quiet = () => typeof calm === 'function' ? !!calm() : !!calm;
  const say = (name, w, extra) => { if (sound) sound(name, { id: w.id, kind: w.rig.kind, x: w.x, z: w.z, ...extra }); };
  let nShoe = 0, nEye = 0, nLid = 0, nBlob = 0, ids = 0, clock = 0, meetIn = 9; const beat = { on: false, bpm: 100, at: 0, phase: 0 };

  // ---------- shared small parts: six draw calls for all walkers together
  // All small parts share one shader (the one of the background firs): vertex colours, a colour per piece, both sides. Building another one takes a phone up to a second
  const felt = (c, r = .95) => new THREE.MeshStandardMaterial({ color: c, roughness: r, vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.BackSide });
  const many = (geo, mat, n, shadow) => { const m = new THREE.InstancedMesh(geo, mat, n); if (mat.vertexColors) { if (!geo.attributes.color) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3)); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); } m.frustumCulled = false; m.castShadow = shadow; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(m); return m; };
  const shoeGeo = new THREE.SphereGeometry(1, 18, 12); { const p = shoeGeo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) * .55); shoeGeo.translate(0, .55, .25); shoeGeo.computeVertexNormals(); }
  const legGeo = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true); legGeo.translate(0, .5, 0);
  const shoes = many(shoeGeo, felt(0xffffff), MAX * 2, true), shins = many(legGeo, felt(0xffffff), MAX * 2, true);
  const whites = many(new THREE.SphereGeometry(1, 20, 14), felt(0xffffff, .25), MAX * 2, false);
  const pupGeo = (() => { // dark pupil with a spark of light in one piece
    const a = new THREE.SphereGeometry(1, 16, 12), b = new THREE.SphereGeometry(.3, 8, 6); b.translate(-.32, .38, .82);
    const g = new THREE.BufferGeometry(), na = a.attributes.position.count, nb = b.attributes.position.count, join = (k) => new THREE.Float32BufferAttribute([...a.attributes[k].array, ...b.attributes[k].array], 3);
    g.setAttribute('position', join('position')); g.setAttribute('normal', join('normal'));
    const c = new Float32Array((na + nb) * 3); for (let i = 0; i < na + nb; i++) c.set(i < na ? [.018, .013, .03] : [1, 1, 1], i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.setIndex([...a.index.array, ...Array.from(b.index.array, (i) => i + na)]); a.dispose(); b.dispose(); return g;
  })();
  const pupils = many(pupGeo, felt(0xffffff, .2), MAX * 2, false);
  const lids = many(new THREE.TorusGeometry(1, .2, 8, 14, Math.PI), felt(0x241a2c, .5), MAX * 2, false); // closed eyes: a smile or a sleepy curve
  const multiply = (print) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uP: { value: print } }, // 0 a soft shadow, 1 a footprint
    vertexShader: 'attribute float aK;varying float k;varying vec2 v;void main(){k=aK;v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uP;varying float k;varying vec2 v;void main(){float a=uP>.5?k:k*pow(max(0.,1.-dot(v,v)),1.6);gl_FragColor=vec4(mix(vec3(1.),uP>.5?vec3(.56,.64,.86):vec3(.2,.17,.3),a),1.);}' });
  const darken = (m, n) => { m.geometry.setAttribute('aK', new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); m.renderOrder = 1; return m.geometry.attributes.aK; };
  const flat = new THREE.PlaneGeometry(2, 2); flat.rotateX(-Math.PI / 2);
  const blobs = many(flat, multiply(0), MAX * 3, false), blobK = darken(blobs, MAX * 3);
  const printMat = prints ? multiply(1) : null;

  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), SC = new THREE.Vector3(), ankle = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

  // ---------- room to move
  const radius = (w) => Math.min(w.rig.W, 2) * .5 * w.size0 * .92;
  const inset = (w) => w.rig.half * w.size0;
  const inside = (w, x, z) => x >= bounds.x0 + inset(w) && x <= bounds.x1 - inset(w) && z >= bounds.z0 && z <= bounds.z1;
  const keepIn = (w, p) => { const i = Math.min(inset(w), (bounds.x1 - bounds.x0) / 2); p.x = clamp(p.x, bounds.x0 + i, bounds.x1 - i); p.z = clamp(p.z, bounds.z0, bounds.z1); return p; };
  const clearR = (w, a) => { const R = a.r + radius(w) * .75, room = bounds.z1 - a.z; return room > .45 * R ? Math.min(R, room - .01) : R; }; // squeeze past the tree in front if the floor ends there
  const segDist = (ax, az, bx, bz, px, pz) => { const dx = bx - ax, dz = bz - az, t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1e-9)); return Math.hypot(ax + dx * t - px, az + dz * t - pz); };
  const segSeg = (a, b, c, d) => Math.min(segDist(a.x, a.z, b.x, b.z, c.x, c.z), segDist(a.x, a.z, b.x, b.z, d.x, d.z), segDist(c.x, c.z, d.x, d.z, a.x, a.z), segDist(c.x, c.z, d.x, d.z, b.x, b.z), cross(a, b, c, d) ? 0 : 9);
  const cross = (a, b, c, d) => { const s = (p, q, r) => (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; };
  const treeHit = (w, a, b) => { for (const o of avoid) { const R = clearR(w, o) - .02; if (segDist(a.x, a.z, b.x, b.z, o.x, o.z) < R && !(Math.hypot(a.x - o.x, a.z - o.z) < R && Math.hypot(b.x - o.x, b.z - o.z) > Math.hypot(a.x - o.x, a.z - o.z))) return o; } return null; };
  const toyHit = (w, a, b) => { for (const o of list) { if (o === w) continue; const R = radius(w) + radius(o) + .04, now = Math.hypot(w.x - o.x, w.z - o.z); if (segSeg(a, b, o, o.res) < Math.min(R, now - .01)) return o; } return null; };
  const behind = (x, z) => avoid.some((o) => z < o.z - .1 && Math.abs(x - o.x) < o.r * .9);
  const freeAt = (w, x, z) => inside(w, x, z) && !behind(x, z) && avoid.every((o) => Math.hypot(x - o.x, z - o.z) >= clearR(w, o) - .02) && list.every((o) => o === w || Math.hypot(x - o.res.x, z - o.res.z) > radius(w) + radius(o) + .04);
  function nearestFree(w, x, z) { const p = keepIn(w, { x, z }); if (freeAt(w, p.x, p.z)) return p; for (let r = .15; r < 5; r += .15) for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, q = keepIn(w, { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r }); if (freeAt(w, q.x, q.z)) return q; } return p; }
  function waypoint(w, g) { // go round the tree, in front if there is room
    const o = treeHit(w, w, g); if (!o) return g;
    const R = clearR(w, o) + .06, dx = w.x - o.x, dz = w.z - o.z, d = Math.hypot(dx, dz) || 1;
    if (d < R - .1) return keepIn(w, { x: o.x + dx / d * (R + .05), z: o.z + dz / d * (R + .05) });
    const a0 = Math.atan2(dz, dx), side = Math.atan2(Math.sin(Math.PI / 2 - a0), Math.cos(Math.PI / 2 - a0)), a = a0 + clamp(side, -.85, .85) || a0;
    const p = keepIn(w, { x: o.x + Math.cos(a) * R, z: o.z + Math.sin(a) * R });
    return Math.hypot(p.x - w.x, p.z - w.z) < .08 ? keepIn(w, { x: o.x + Math.cos(a0 + Math.sign(g.x - w.x || 1) * -.6) * R, z: o.z + R }) : p;
  }

  // ---------- acts: each owns the root of the walker until it returns true
  const land = (w, hard = 1) => { w.sq.v -= 5.2 * hard; w.shock = 1; say('land', w, { v: hard }); stamp(w); };
  function hop(w, to, { h = .24, yaw = w.yaw, spins = 0, after = null, crouch = .15, tilt = 1 } = {}) {
    if (quiet()) { h *= .4; spins = 0; }
    h *= w.size0 / .42; const T = Math.sqrt(8 * h / 8.4); let t = 0, from = null, th0, th1, up = false, mix0; w.res = { x: to.x, z: to.z };
    return { name: 'hop', get airborne() { return up; }, step(dt) {
      t += dt;
      if (t < crouch) { w.sqTo = -.26; return false; }
      if (!up) { settleRipple(w); up = true; from = { x: w.x, z: w.z, yaw: w.yaw }; th0 = w.th; th1 = Math.round(w.th / TAU) * TAU; mix0 = w.mix; w.vx = w.vz = 0; w.sq.v += w.rig.kind === 'tall' ? 2 : 3.2; say('hop', w, { v: h }); }
      const f = clamp((t - crouch) / T), dir = to.x - from.x;
      w.air = Math.max(1e-4, 4 * h * f * (1 - f)); w.x = lerp(from.x, to.x, f); w.z = lerp(from.z, to.z, f);
      w.yaw = lerp(from.yaw, yaw, smooth(f)) + spins * TAU * smooth(f); w.th = lerp(th0, th1, smooth(f)); w.mix = mix0 * (1 - smooth(f * 1.2));
      w.sqTo = f < .8 ? (w.rig.kind === 'tall' ? .08 : .13) : 0; w.bendTo = clamp(-dir * .5, -.22, .22) * (f < .5 ? 1 : -.6); w.leanTo = clamp(-dir * .5, -.2, .2) * Math.sin(Math.PI * f) * tilt;
      if (f < 1) return false;
      w.air = 0; w.yaw = yaw; w.mix = 0; w.th = 0; w.x = to.x; w.z = to.z; w.bend.v += clamp(dir * 5, -2.4, 2.4); land(w, clamp(.55 + h, .6, 1.25)); if (after) after(); return true;
    } };
  }
  const wait = (w, d, f) => { let t = 0; return { name: 'wait', soft: true, step(dt) { t += dt; if (f) f(t, clamp(t / d)); return t >= d; } }; };
  const move = (w, s) => { const d = w.size * (rolled(w.rig, w.th) - rolled(w.rig, w.rollBase.th)); w.x = w.rollBase.x + d * Math.cos(w.yaw); w.z = w.rollBase.z - d * Math.sin(w.yaw); };
  function roll(w, turns, quick) { // cartwheels are the same thing over a pointed hull
    const goal = turns * TAU, dir = Math.sign(turns), r = w.rig; let om = 0, t = 0, back = true, end = false; w.rollBase = { x: w.x, z: w.z, th: 0 }; w.th = 0;
    const d = w.size * r.turn * turns; w.res = { x: w.x + d * Math.cos(w.yaw), z: w.z - d * Math.sin(w.yaw) }; let touch = r.touch[0]; const swing = { x: 0, v: 0 };
    return { name: 'roll', step(dt) {
      t += dt; const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n;
      for (let i = 0; i < n; i++) {
        if (back) { w.th = -dir * .2 * Math.sin(Math.min(1, t / .42) * Math.PI) * smooth(t / .2); if (t >= .42) { back = false; w.th = 0; } if (back) break; }
        const left = Math.abs(goal - w.th);
        if (!end) {
          const fall = Math.sqrt(1 + 5 * Math.max(0, r.hmax - tableAt(r.h, w.th)) / r.hmax), top = (r.kind === 'spiky' ? 3.1 : 4) * (quick ? 1.35 : 1) * (quiet() ? .6 : 1);
          om = Math.min(om + 7 * h, top, Math.sqrt(2 * 5 * left) + .35); w.th += dir * om * fall * h;
          if (left < .3) { end = true; swing.x = w.th - goal; swing.v = dir * om * fall * .8; }
        } else { spring(swing, 0, .62, .32, h); w.th = goal + swing.x; }
      }
      const c = r.touch[Math.round((((w.th / TAU) % 1 + 1) % 1) * (r.touch.length - 1))];
      if (c !== touch) { touch = c; if (r.kind === 'spiky' && om > 1 && !end) { w.sq.v -= .9; say('step', w, { v: .7 }); stampEvery(w); } else if (Math.random() < .12) say('roll', w, { v: om }); }
      move(w); if (r.kind === 'round') stampEvery(w);
      if (end && Math.abs(swing.x) < .004 && Math.abs(swing.v) < .03) { w.x = w.res.x; w.z = w.res.z; w.th = 0; return true; }
      return false;
    } };
  }
  function ripple(w, dir, steps, quick) { // a caterpillar: whatever touches the floor stays put, a hump carries the body forward
    const S = .36, K = .4; let ph = 0; w.ripple = { dir, steps, S, K, amp: .24 }; w.mix = 1; w.mean = w.ph = 0; const d = dir * steps * S * w.size, end = steps + K * 2 * w.rig.W / 2;
    w.res = { x: w.x + d * Math.cos(w.yaw), z: w.z - d * Math.sin(w.yaw) }; let puff = 0;
    return { name: 'slither', step(dt) {
      ph += dt * (quick ? 3 : 1.9) * (quiet() ? .6 : 1) * smooth(.35 + ph); w.ph = ph; w.gazeTo = dir * .8;
      if (ph > puff + 1) { puff++; say('step', w, { v: .4 }); stamp(w); }
      if (ph < end) return false;
      w.x = w.res.x; w.z = w.res.z; w.mix = 0; w.ph = 0; return true;
    } };
  }
  function settleRipple(w) { // caught in mid ripple: keep every part where it is, the rest eases out in the air
    if (w.mix <= 0) return; let m = 0; const r = w.ripple, n = 9;
    for (let i = 0; i < n; i++) { const a = clamp(w.ph - r.K * (((i + .5) / n) * w.rig.W), 0, r.steps), k = Math.floor(a), f = clamp((a - k) * 2); m += (k + f * f * (3 - 2 * f)) / n; }
    const d = m * r.S * r.dir; w.mean = d; w.x += d * w.size * Math.cos(w.yaw); w.z -= d * w.size * Math.sin(w.yaw);
  }
  function walk(w, to, { yaw = null, quick = false } = {}) {
    w.res = { x: to.x, z: to.z }; let still = 0, stuck = 0; const top = (w.rig.kind === 'legs' ? .78 : .5) * (quick ? 1.75 : 1) * (quiet() ? .75 : 1);
    return { name: 'walk', step(dt) {
      const dx = to.x - w.x, dz = to.z - w.z, d = Math.hypot(dx, dz), sp = Math.hypot(w.vx, w.vz);
      const v = Math.min(top, sp + 2 * dt, Math.sqrt(2 * 1.4 * d)); stuck += dt;
      if (d > .004 && stuck < 30) { w.vx = dx / d * v; w.vz = dz / d * v; const s = Math.min(1, v * dt / d); w.x += dx * s; w.z += dz * s; } else { w.vx = w.vz = 0; w.x = to.x; w.z = to.z; still += dt; }
      const go = clamp(dx * 2, -1, 1) * .5 * smooth(d * 3); w.yawTo = yaw !== null ? lerp(yaw, go, smooth(d * 2)) : go || w.yawTo; w.gazeTo = clamp(dx * 2, -1, 1) * .8;
      return still > .22;
    } };
  }
  function bow(w, dir) { return wait(w, 1.15, (t, f) => { const k = Math.sin(Math.PI * f) ** .8; w.bendTo = dir * .3 * k; w.sqTo = -.12 * k; w.leanTo = -dir * .12 * k; w.gazeTo = dir * .7; w.lookDown = k; }); }
  function giggle(w) { say('giggle', w); return wait(w, .75, (t, f) => { w.shake = .1 * Math.sin(t * 46) * (1 - f); w.happy = .3; }); }

  // ---------- choosing what to do
  const start = (w, a) => { w.act = a; }, then = (w, ...f) => w.queue.push(...f);
  const plane = (dx, dz) => { let a = Math.atan2(dz, Math.abs(dx)); return clamp(dx >= 0 ? -a : a, -1.5, 1.5); }; // yaw that puts the drawing's plane along the way
  function planStep(w) {
    const g = w.goal, d = Math.hypot(g.x - w.x, g.z - w.z), k = w.rig.kind, foot = w.rig.feet.length && k !== 'tall', yawEnd = g.yaw ?? null;
    if (d < .03) { if (yawEnd !== null && Math.abs(w.yaw - yawEnd) > .06) { start(w, foot ? walk(w, g, { yaw: yawEnd }) : hop(w, g, { yaw: yawEnd, h: .12 })); return; } w.goal = null; if (g.done) g.done(); return; }
    const p = waypoint(w, g), dx = p.x - w.x, dz = p.z - w.z, l = Math.hypot(dx, dz), last = p === g;
    const blocker = toyHit(w, w, p);
    if (blocker && !g.force) { g.waited = (g.waited || 0) + .3; w.gazeTo = Math.sign(blocker.x - w.x) * .7; if (g.waited > (g.quick ? .6 : 1.5)) { if (g.soft) { w.goal = null; return; } g.force = true; } start(w, wait(w, .3)); return; }
    if (foot && !(blocker && g.force)) { start(w, walk(w, p, { yaw: last ? yawEnd : null, quick: g.quick })); return; }
    const yaw = plane(dx, dz), flatWay = Math.abs(yaw) < .85, along = w.size0;
    if (flatWay && !blocker && w.rig.roll) {
      const one = w.rig.turn * along; let n = Math.round(l / one); if (last && n * one > l + .3) n--;
      if (n > 0) { const e = { x: w.x + dx / l * n * one, z: w.z + dz / l * n * one }; if (inside(w, e.x + Math.sign(dx) * .12, e.z) && !treeHit(w, w, e)) { if (Math.abs(yaw - w.yaw) > .08) start(w, hop(w, w, { yaw, h: .1 })); else { w.yaw = yaw; start(w, roll(w, n * Math.sign(dx || 1), g.quick)); } return; } }
    }
    if (flatWay && !blocker && k === 'wiggly' && !(g.quick && l > .5)) { const n = Math.floor(l / (.36 * along)); if (n > 0) { if (Math.abs(yaw - w.yaw) > .08) start(w, hop(w, w, { yaw, h: .1 })); else { w.yaw = yaw; start(w, ripple(w, Math.sign(dx || 1), Math.min(n, 6), g.quick)); } return; } }
    if (blocker && g.force) { // over the top, but only onto free floor
      for (let q = Math.min(l, 1.9); q > .2; q -= .12) { const e = { x: w.x + dx / l * q, z: w.z + dz / l * q }; if (freeAt(w, e.x, e.z)) { start(w, hop(w, e, { yaw: last && q === l ? yawEnd ?? 0 : clamp(dx, -.3, .3), h: .5 })); return; } }
      g.waited += .3; if (g.soft) { w.goal = null; return; } if (g.waited < 5) { const side = nearestFree(w, w.x + rand(-.6, .6), w.z + rand(-.5, .5)); start(w, Math.random() < .4 && !toyHit(w, w, side) ? hop(w, side, { yaw: 0 }) : wait(w, .3)); return; }
    }
    const L = blocker && g.force ? Math.min(l, 1.6) : Math.min(l, (k === 'tall' ? .36 : .45) * (g.quick ? 1.9 : 1)), to = l - L < .12 ? p : { x: w.x + dx / l * L, z: w.z + dz / l * L };
    const face = last && to === p ? yawEnd ?? clamp(dx, -.3, .3) : clamp(dx * 2, -.45, .45);
    start(w, hop(w, { x: to.x, z: to.z }, { yaw: face, h: (k === 'tall' ? .2 : .15) * (g.quick ? 1.35 : 1) + (blocker ? .35 : 0), crouch: k === 'tall' ? .11 : .15 }));
  }
  function wander(w) {
    for (let i = 0; i < (w.rig.roll ? 40 : 16); i++) {
      let x, z; const dir = Math.random() < .5 ? -1 : 1;
      if (w.rig.roll) { const a = rand(-.55, .55), l = w.rig.turn * w.size0 * (Math.random() < .25 ? 2 : 1); x = w.x + dir * Math.cos(a) * l; z = w.z + Math.sin(a) * l; }
      else { const l = w.rig.kind === 'wiggly' ? rand(.35, 1) : rand(.6, 2.4), a = rand(-.7, .7); x = w.x + dir * Math.cos(a) * l; z = w.z + Math.sin(a) * l; }
      if (!freeAt(w, x, z)) continue; const g = { x, z }; if (treeHit(w, w, g) && i < 9) continue; if (toyHit(w, w, g)) continue;
      w.goal = { x, z, soft: true, yaw: w.rig.roll || w.rig.kind === 'wiggly' ? null : rand(-.25, .25) }; return;
    }
    if (!w.rig.roll) for (let i = 0; i < 40; i++) { // squeezed in: any open direction will do
      const a = rand(0, TAU), l = rand(.35, 1.6), g = { x: w.x + Math.cos(a) * l, z: w.z + Math.sin(a) * l }; if (freeAt(w, g.x, g.z) && !toyHit(w, w, g)) { w.goal = { ...g, soft: true, yaw: rand(-.25, .25) }; return; }
    }
    if (w.rig.feet.length || quiet()) return;
    if (w.rig.roll && w.stuck++ % 3 === 0) { // no room to roll here: hop to the open floor in front, then roll along it
      const p = nearestFree(w, w.x < (bounds.x0 + bounds.x1) / 2 ? bounds.x0 : bounds.x1, lerp(bounds.z0, bounds.z1, rand(.72, .95))); w.goal = { x: p.x, z: p.z, soft: true, lane: true }; return;
    }
    const p = nearestFree(w, w.x + rand(-.5, .5), w.z + rand(-.3, .3)); if (!toyHit(w, w, p)) start(w, hop(w, p, { yaw: rand(-.3, .3), h: .16 }));
  }
  function idle(w) { // small signs of life between walks
    const r = Math.random(), dir = Math.random() < .5 ? -1 : 1;
    if (r < .4) then(w, () => wait(w, rand(1.2, 2.2), (t, f) => { const k = smooth(t * 3) * smooth((1 - f) * 4); w.twistTo = dir * .5 * k; w.gazeTo = dir * k; }));
    else if (r < .58) then(w, () => wait(w, 1.3, (t, f) => { w.sqTo = .16 * Math.sin(Math.PI * f); w.lookDown = -Math.sin(Math.PI * f); w.happy = f > .3 && f < .8 ? .1 : 0; })); // a long stretch
    else if (r < .7) then(w, () => hop(w, w, { h: .12, yaw: w.yaw }));
    else if (r < .8) then(w, () => giggle(w));
    else then(w, () => wait(w, rand(.6, 1.2)));
    then(w, () => { if (!w.hold && !beat.on) wander(w); return null; });
  }
  function meeting(dt) { // now and then two of them meet, bow and spin together
    if (beat.on || quiet() || (meetIn -= dt) > 0) return; meetIn = rand(9, 16);
    const F = list.filter((w) => w.awake && !w.hold && !w.friend && !(w.goal && !w.goal.soft)); if (F.length < 2) return;
    const a = F[Math.floor(Math.random() * F.length)], b = F.filter((w) => w !== a).sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[0], L = a.x < b.x ? a : b, R = L === a ? b : a;
    const gap = radius(a) + radius(b) + .26, mz = clamp((a.z + b.z) / 2, bounds.z0, bounds.z1);
    for (let i = 0; i < 10; i++) {
      const mx = (a.x + b.x) / 2 + (i ? rand(-1, 1) * i * .3 : 0), z = mz + (i ? rand(-.3, .3) : 0), p = { x: mx - gap / 2, z }, q = { x: mx + gap / 2, z };
      if (![[L, p], [R, q]].every(([w, t]) => inside(w, t.x, t.z) && !behind(t.x, t.z) && avoid.every((o) => Math.hypot(t.x - o.x, t.z - o.z) >= clearR(w, o)) && list.every((o) => o === L || o === R || Math.hypot(t.x - o.res.x, t.z - o.res.z) > radius(w) + radius(o)))) continue;
      const pair = { L, R, here: 0, until: clock + 11 }; for (const [w, t, y] of [[L, p, .4], [R, q, -.4]]) { w.queue.length = 0; w.friend = pair; w.goal = { x: t.x, z: t.z, yaw: y, done: () => { pair.here++; } }; } return;
    }
  }
  function greet(p) {
    for (const [w, s] of [[p.L, 1], [p.R, -1]]) {
      w.queue.length = 0;
      then(w, () => { say('bow', w); return bow(w, s); }, () => wait(w, s > 0 ? .1 : .1), () => { say('spin', w); return hop(w, w, { h: .4, spins: s, yaw: s * .4 }); }, () => hop(w, w, { h: .22, yaw: s * .25 }), () => giggle(w), () => { w.friend = null; idle(w); return null; });
    }
    p.done = true;
  }
  function brain(w, dt) {
    if (w.act) { if (w.act.step(dt)) w.act = null; else return; }
    w.res = { x: w.x, z: w.z };
    if (w.friend && !w.friend.done) { const p = w.friend; if (p.here > 1) greet(p); else if (clock > p.until || beat.on) { p.L.friend = p.R.friend = null; } }
    for (let i = 0; i < 4 && !w.act; i++) {
      if (w.queue.length && !(w.goal && !w.goal.soft)) { const a = w.queue.shift()(); if (a) { w.act = a; } }
      else if (w.goal) planStep(w); else if (w.friend) { w.gazeTo = w.friend.L === w ? .8 : -.8; return; }
      else if (beat.on || w.hold) return; else idle(w);
    }
  }

  // ---------- waking up
  function wake(w, drop) {
    let t = 0, v = 0, down = drop <= .01, t0 = 0; const calmNow = quiet(); w.air = drop;
    return { name: 'wake', step(dt) {
      t += dt;
      if (!down) { v += 8.4 * dt; w.air -= v * dt; w.sqTo = .06; if (w.air > 0) return false; w.air = 0; down = true; t0 = t; land(w, clamp(v * .32, .5, 1.3)); return false; }
      const s = t - t0;
      if (s > .3 && !w.grow) { w.grow = true; say('wake', w); }
      if (s > .45 && s < 1.15 && !calmNow) { const f = (s - .45) / .7; w.shake = .17 * Math.sin(s * 40) * Math.sin(Math.PI * f); }
      if (s > .7) w.eyesOpen = true;
      if (s > .8 && !w.shod) { w.shod = true; w.sq.v += 2.6; say('pop', w); }
      if (s > 1.1) { w.sqTo = .15 * Math.sin(Math.PI * clamp((s - 1.1) / .5)); w.lookDown = 0; }
      if (s < 1.65) return false;
      w.awake = true; const p = nearestFree(w, w.x, w.z); if (Math.hypot(p.x - w.x, p.z - w.z) > .02) w.goal = { x: p.x, z: p.z, yaw: 0 }; else then(w, () => hop(w, p, { h: .2, yaw: 0 }), () => wait(w, .5, () => { w.gazeTo = 0; }), () => { if (!w.hold) wander(w); return null; });
      return true;
    } };
  }

  // ---------- footprints in snow have the shape of the toy
  function stamp(w) {
    if (!w.prints) return; const P = w.prints, i = P.n = (P.n + 1) % P.max, y = floor(w.x, w.z), e = .25;
    const nx = (floor(w.x - e, w.z) - floor(w.x + e, w.z)) / (2 * e), nz = (floor(w.x, w.z - e) - floor(w.x, w.z + e)) / (2 * e);
    V.set(nx, 1, nz).normalize(); Q.setFromUnitVectors(UP, V); Q.multiply(M2.identity() && new THREE.Quaternion().setFromAxisAngle(UP, w.yaw)); M.compose(V.set(w.x, y + .012, w.z), Q, SC.setScalar(w.size * .5)); P.mesh.setMatrixAt(i, M); P.mesh.instanceMatrix.needsUpdate = true; P.age[i] = 0; w.lastPrint = w.x; w.lastZ = w.z;
  }
  const stampEvery = (w) => { if (w.prints && Math.hypot(w.x - w.lastPrint, w.z - w.lastZ) > 1.1 * w.size) stamp(w); };

  // ---------- one pose per frame
  function pose(w, dt) {
    const U = w.U, r = w.rig, s = w.size = w.grow ? spring(w.big, w.size0, .5, .55, dt) : w.big.x, b = beat.on && w.awake && !w.act && !w.goal ? 1 : 0;
    // on the beat
    w.dance = near(w.dance, b, b ? 6 : 9, dt); let dTh = 0, dLean = 0, dBend = 0, dSq = 0, dAir = 0, dTwist = 0, lift0 = 0, lift1 = 0, wave = 0; const k = w.dance * (quiet() ? .4 : 1), B = beat.phase + (clock - beat.at) * beat.bpm / 60, big = (Math.floor(B) + w.id * 2) % 8;
    if (k > .004) {
      const f = B - Math.floor(B), side = Math.sin(Math.PI * B), pump = Math.cos(TAU * f);
      dSq = -.1 * pump * k; dLean = .17 * side * k; dBend = -.12 * Math.sin(Math.PI * B - .5) * k; dTwist = .25 * Math.sin(Math.PI * B / 2) * k;
      if (r.roll) { dTh = (r.kind === 'spiky' ? .55 : .7) * side * k; dLean = dBend = 0; dSq *= .7; }
      if (r.kind === 'wiggly') { wave = k; dLean = 0; dSq *= .4; }
      if (r.feet.length) { if (side > 0) lift0 = side * k; else lift1 = -side * k; }
      if (r.kind === 'tall' && !quiet()) { dAir = .11 * s / .42 * 4 * f * (1 - f) * k; lift0 = lift1 = 0; }
      if (big === 7 && k > .97 && f < .12 && !quiet()) w.turnBeat = Math.floor(B);
      if (w.turnBeat === Math.floor(B)) { dAir = .34 * s / .42 * 4 * f * (1 - f); w.whirl = TAU * smooth(f) * (w.id % 2 ? 1 : -1); lift0 = lift1 = 0; dTh = 0; dLean = 0; } else w.whirl = 0;
      if (w.happy <= 0 && f < .06 && Math.floor(B) % 4 === w.id % 4) w.happy = .35;
      if (Math.floor(B) !== w.beat) { w.beat = Math.floor(B); if (dAir === 0 && r.stub) say('step', w, { v: .3, dance: true }); }
    } else w.whirl = 0;
    // springs carry every soft part, so nothing pops when an act is cut short
    const moving = r.feet.length && Math.hypot(w.vx, w.vz) > .02;
    spring(w.sq, w.sqTo, .3, .42, dt); w.sq.x = clamp(w.sq.x, -.42, .34); spring(w.bend, w.bendTo, .42, .3, dt); w.bend.x = clamp(w.bend.x, -.6, .6);
    spring(w.lean, w.leanTo, .34, .6, dt); spring(w.twist, w.twistTo, .6, .8, dt); w.gaze = near(w.gaze, w.gazeTo, 9, dt); w.down = near(w.down, w.lookDown, 9, dt);
    if (r.feet.length) w.yaw = w.air > 0 ? w.yaw : spring(w.yawS, w.yawTo, .8, .9, dt); if (w.air > 0) { w.yawS.x = w.yaw; w.yawS.v = 0; w.yawTo = w.yaw; }
    const breath = .013 * Math.sin(clock * 2.6 + w.id * 1.7), air = w.air + dAir, sq = w.sq.x + dSq;
    const G = w.group, gy = floor(w.x, w.z), yaw = w.yaw + w.whirl;
    if (Math.abs(dTh) > 1e-4) { const d = s * (rolled(r, dTh) - rolled(r, 0)); w.px = w.x + d * Math.cos(yaw); w.pz = w.z - d * Math.sin(yaw); } else { w.px = w.x; w.pz = w.z; }
    G.position.set(w.px, gy + air, w.pz); let slope = 0; if (!r.feet.length && ground) { const e = .3 * s / .42, c = Math.cos(yaw) * e, n = Math.sin(yaw) * e; slope = Math.atan2(floor(w.px + c, w.pz - n) - floor(w.px - c, w.pz + n), 2 * e); w.slope = near(w.slope, slope, 12, dt); }
    G.rotation.set(0, yaw, w.slope, 'YXZ'); G.scale.setScalar(s); G.updateMatrix(); G.matrixWorld.copy(G.matrix);
    // feet decide the sway of the body
    let sway = 0, bob = 0; if (r.feet.length) { stepFeet(w, dt, air, yaw, gy, lift0, lift1); for (const f of w.feet) if (f.t < 1 && moving) { sway = Math.sin(Math.PI * f.t) * (f.side ? 1 : -1); bob = Math.sin(Math.PI * f.t); } }
    const wad = r.kind === 'wide' ? .17 : r.kind === 'legs' ? .06 : .08, slow = clamp(Math.hypot(w.vx, w.vz) / .4);
    const th = w.th + dTh, spin = r.roll ? th : 0;
    U.wT9.value.set(Math.cos(spin), Math.sin(spin), r.cy, r.roll ? tableAt(r.h, spin) : 0);
    U.uB.value.set(w.bend.x + dBend, w.twist.x + dTwist, w.lean.x + dLean + w.shake + sway * wad * slow - w.vx * .1, 0);
    const wide = 1 / Math.sqrt(1 + sq); U.uS.value.set(wide, 1 + sq + breath, wide, 0);
    if (r.kind === 'wiggly') { const q = w.ripple; if (w.mix > 0) { U.uW.value.set(q.S, q.K, w.ph, q.amp); U.uV.value.set(w.mix, w.mean, q.dir, q.steps); } else { U.uW.value.set(0, .42, 40 + B * .5, .24); U.uV.value.set(wave, 0, 1, 1e4); } }
    // touch the floor exactly: lift by whatever the lowest point needs
    const off = r.clear * w.shoe.x; let low = 9; const O = r.out; if (r.kind !== 'legs') { for (let i = 0; i < O.length; i += 3) { bendAt(U, O[i], O[i + 1], 0, -1); if (D.y < low) low = D.y; } } else low = 0;
    if (r.stub) { const want = off + (bob * .05 - .02) * slow; U.uS.value.w = Math.max(want, .05 - low); } else if (r.kind === 'legs') U.uS.value.w = (bob * .06 - .03) * slow + Math.min(0, sq) * r.hip * .3; else U.uS.value.w = -(ground ? lowOnHills(w, low, yaw, gy) : low);
    if (r.kind === 'legs') {
      legPose(w, air, yaw, gy); let m = 0; for (let i = 0; i < O.length; i += 3) { bendAt(U, O[i], O[i + 1], 0, O[i + 2]); if (O[i + 2] < 0 && D.y < m) m = D.y; }
      if (m < 0 && air <= 0) { U.uS.value.w -= m; legPose(w, air, yaw, gy); } // a tail or belly that hangs low
    }
    dress(w, dt, gy, air);
  }
  function lowOnHills(w, low, yaw, gy) { // same, on uneven ground
    const O = w.rig.out, s = w.size, c = Math.cos(yaw) * s, n = Math.sin(yaw) * s, a = Math.cos(w.slope), b = Math.sin(w.slope); let m = 9;
    for (let i = 0; i < O.length; i += 3) { bendAt(w.U, O[i], O[i + 1], 0, -1); if (D.y > low + .3) continue; const y = D.x * b + D.y * a - (floor(w.px + D.x * c, w.pz - D.x * n) - gy) / s; if (y < m) m = y; }
    return m / a;
  }
  const toWorld = (w, yaw, x, z, o) => { const c = Math.cos(yaw), n = Math.sin(yaw), s = w.size; o.rx = w.px + (x * c + z * n) * s; o.rz = w.pz + (-x * n + z * c) * s; };
  function stepFeet(w, dt, air, yaw, gy, lift0, lift1) {
    const F = w.feet, v = Math.hypot(w.vx, w.vz), T = clamp(.36 - .12 * v, .2, .34), high = (w.rig.kind === 'legs' ? .13 : .1) * (1 + v * .4); let busy = false;
    for (const f of F) { toWorld(w, yaw, f.rest.x, f.rest.z, f); if (f.t < 1) busy = true; }
    if (air > 0) { for (const f of F) { f.t = 1; f.up = true; f.ox = near(f.ox, 0, 14, dt); f.oz = near(f.oz, 0, 14, dt); f.x = f.rx + f.ox; f.z = f.rz + f.oz; f.y = Math.max(0, air - .05 * Math.min(1, air * 12)); } return; }
    if (F[0].up) { for (const f of F) { f.up = false; f.ox = f.oz = 0; f.x = f.rx; f.z = f.rz; } }
    if (!busy) {
      const off = (g) => { let m = 0; for (const f of F) if (f.side === g) m = Math.max(m, Math.hypot(f.x - f.rx, f.z - f.rz)); return m; };
      let g = w.turnOf; if (v < .03) { if (off(g) < .018) g ^= 1; if (off(g) < .018) g = -1; }
      if (g >= 0) { for (const f of F) if (f.side === g) { f.t = 0; f.fx = f.x; f.fz = f.z; } w.turnOf = g ^ 1; }
    }
    for (const f of F) {
      if (f.t < 1) {
        f.t = Math.min(1, f.t + dt / T); const k = smooth(f.t), a = T * (1 - f.t) + T * .5; f.x = lerp(f.fx, f.rx + w.vx * a, k); f.z = lerp(f.fz, f.rz + w.vz * a, k); f.y = high * w.size * Math.sin(Math.PI * f.t);
        if (f.t >= 1) { f.y = 0; w.sq.v -= .35; if (f.first) { say('step', w, { v: clamp(v) }); stampEvery(w); } }
      } else f.y = near(f.y, (f.side ? lift1 : lift0) * .2 * w.size, 40, dt);
      if (f.t >= 1 && f.y < .0008) f.y = 0;
      f.ox = f.x - f.rx; f.oz = f.z - f.rz;
    }
  }
  function legPose(w, air, yaw, gy) { // put every sole on its own spot on the floor: undo squash, lean and lift for that point
    const U = w.U, S = U.uS.value, B = U.uB.value, cl = Math.cos(B.z), sl = Math.sin(B.z), c = Math.cos(yaw), n = Math.sin(yaw), s = w.size;
    w.feet.forEach((f, i) => {
      const R = w.rig.feet[i], dx = (f.x - w.px) / s, dz = (f.z - w.pz) / s, y = (floor(f.x, f.z) - gy + f.y - air) / s - S.w, x = dx * c - dz * n, z = dx * n + dz * c, L = R.hy - R.y;
      const qx = (x * cl + y * sl) / S.x, qy = (-x * sl + y * cl) / S.y; U.uLeg.value[i].set(clamp(qx - R.x, -L, L), clamp(qy - R.y, -L, L * .6), clamp(z / S.z, -L, L), R.top);
    });
  }
  const J = new THREE.Matrix4(); // where a small patch of the bent body is and how it is turned
  const upright = () => { // keep the turn, drop the stretch: metal caps and eyes stay in shape while the body bends
    const m = J.elements; let ax = m[0] + m[5], ay = m[1] - m[4]; const l = Math.hypot(ax, ay) || 1; ax /= l; ay /= l; const zx = m[8], zz = m[10], q = Math.hypot(zx, zz) || 1, c = zz / q, n = zx / q;
    m[0] = ax * c; m[1] = ay; m[2] = -ax * n; m[4] = -ay * c; m[5] = ax; m[6] = ay * n; m[8] = n; m[9] = 0; m[10] = c;
  };
  function patchAt(w, x, y, z) {
    const e = .02, m = J.elements; bendAt(w.U, x, y, z, -1); const a = D.x, b = D.y, c = D.z;
    bendAt(w.U, x + e, y, z, -1); m[0] = (D.x - a) / e; m[1] = (D.y - b) / e; m[2] = (D.z - c) / e; bendAt(w.U, x, y + e, z, -1); m[4] = (D.x - a) / e; m[5] = (D.y - b) / e; m[6] = (D.z - c) / e;
    bendAt(w.U, x, y, z + e, -1); m[8] = (D.x - a) / e; m[9] = (D.y - b) / e; m[10] = (D.z - c) / e; m[12] = a; m[13] = b; m[14] = c; return J;
  }
  function dress(w, dt, gy, air) {
    const r = w.rig, G = w.group, s = w.size;
    // the golden cap sits on the bent body like a hat; for toys that roll it tucks itself away
    w.capK = near(w.capK, (r.roll || r.lie) && w.grow ? 0 : 1, 10, dt); const cap = Math.max(.0001, w.capK); patchAt(w, w.capAt[0], w.capAt[1], 0); upright();
    for (const c of w.caps) { c.o.visible = w.capK > .02; c.o.matrix.copy(J).multiply(M.makeScale(cap, cap, cap)).multiply(M2.makeTranslation(-w.capAt[0], -w.capAt[1], 0)).multiply(c.local); c.o.matrixWorldNeedsUpdate = true; }
    spring(w.shoe, w.shod ? 1 : 0, .3, .5, dt); const fs = Math.max(0, w.shoe.x);
    if (r.stub) for (let i = 0; i < 2; i++) {
      const f = w.feet[i], R = r.feet[i], k = r.foot * s * fs, y = floor(f.x, f.z) + f.y; E.set(f.t < 1 ? Math.sin(Math.PI * f.t) * .35 : air > 0 ? .4 : 0, w.yaw + w.whirl + (i ? .28 : -.28), 0, 'YXZ'); Q.setFromEuler(E);
      M.compose(V.set(f.x, y, f.z), Q, SC.set(k * .92, k * .8, k * 1.12)); shoes.setMatrixAt(nShoe, M); shoes.setColorAt(nShoe, w.colour);
      const a = ankle.set(f.x, y + k * .5, f.z); bendAt(w.U, R.hx + r.mx, R.hy + r.y0, 0, -1); const h = V.set(D.x, D.y, D.z).applyMatrix4(G.matrix); h.sub(a); const L = h.length(); Q.setFromUnitVectors(UP, h.divideScalar(L || 1)); M.compose(a, Q, SC.set(k * .5, L, k * .5)); shins.setMatrixAt(nShoe, M); shins.setColorAt(nShoe, w.colour); nShoe++;
    }
    if (w.face && r.eyes) {
      w.blink -= dt; if (w.blink < -.13) w.blink = Math.random() < .2 ? .16 : rand(1.8, 4.6); w.happy = Math.max(0, w.happy - dt); const shut = !w.eyesOpen || w.blink < 0 || w.happy > 0, open = w.lid = near(w.lid, shut ? .1 : 1, 34, dt);
      for (const e of r.eyes) {
        patchAt(w, e.x, e.y, e.z); upright(); M.multiplyMatrices(G.matrix, J); if (r.lie) M.multiply(M2.makeRotationZ(Math.PI / 2)); const R = e.R;
        if (open < .4) { // closed: laughing eyes curve up, a blink or sleep curves down
          const k = R * .72, up = w.happy > 0 && w.eyesOpen; M2.makeScale(k, up ? k * .85 : -k * .6, k * .8); M2.setPosition(0, up ? -k * .35 : k * .1, R * .16); J.multiplyMatrices(M, M2); J.toArray(lids.instanceMatrix.array, nLid++ * 16); continue;
        }
        M2.makeScale(R, R * 1.12 * open, R * .5); const W = whites.instanceMatrix.array; J.multiplyMatrices(M, M2); J.toArray(W, nEye * 16);
        M2.makeScale(R * .6, R * .68 * Math.max(open, .24), R * .34); M2.setPosition(clamp(w.gaze, -1, 1) * R * .3, (-w.down * .3 + .02) * R * open, R * .3); J.multiplyMatrices(M, M2); J.toArray(pupils.instanceMatrix.array, nEye * 16); nEye++;
      }
    }
    const far = 1 - smooth(air / (.7 * s / .42)); if (r.feet.length) for (const f of w.feet) { const k = (r.stub ? r.foot * 1.7 : .2) * s; blob(f.x, f.z, k, k, far * .5 * (1 - smooth(f.y / .12)), 0); }
    bendAt(w.U, 0, 0, 0, -1); blob(w.px, w.pz, r.W * .52 * s, .4 * s, far * (r.feet.length ? .42 : .55), w.yaw + w.whirl);
    if (w.prints) { const P = w.prints, K = P.k.array; for (let i = 0; i < P.max; i++) { P.age[i] += dt; K[i] = .75 * (1 - smooth((P.age[i] - 5) / 4)); } P.k.needsUpdate = true; }
  }
    function blob(x, z, a, b, k, yaw) { if (nBlob >= MAX * 3 || k < .01) return; Q.setFromAxisAngle(UP, yaw); M.compose(V.set(x, floor(x, z) + .006, z), Q, SC.set(a, 1, b)); blobs.setMatrixAt(nBlob, M); blobK.array[nBlob++] = k; }

  // ---------- public
  function add(group, spec, position, opt = {}) {
    if (list.length >= MAX) return null; if (position && position.isVector3 === undefined && Array.isArray(position)) position = { x: position[0], y: position[1], z: position[2] };
    const body = group.userData.body || group.children.find((c) => c.isMesh); if (!body) return null;
    const pts = spec.points || (spec.ball ? (spec.ring ||= Array.from({ length: 65 }, (_, i) => [Math.cos(i / 64 * TAU) * .86, Math.sin(i / 64 * TAU) * .86])) : outlineOf(body));
    const kept = { parent: group.parent, pos: group.position.clone(), rot: group.rotation.clone(), scale: group.scale.clone(), auto: group.matrixAutoUpdate, geometry: body.geometry, material: body.material, depth: body.customDepthMaterial, cull: body.frustumCulled, kids: group.children.map((o) => ({ o, visible: o.visible, shadow: o.castShadow, auto: o.matrixAutoUpdate, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() })) };
    const rig = rigOf(pts, body), U = newUniforms(), S = read(pts);
    U.uR.value.set(rig.cb, rig.sb, -rig.mx, -rig.y0); U.uH.value.set(rig.H, rig.hip, rig.W / 2, 0);
    body.updateMatrix(); const local = new Map(); for (const o of group.children) { o.updateMatrix(); local.set(o, o.matrix.clone()); }
    const geo = body.geometry.clone(), P = geo.attributes.position, leg = new Float32Array(P.count).fill(-1);
    if (rig.kind === 'legs') { for (let i = 0; i < P.count; i++) { const y = P.getY(i) - rig.y0; if (y < rig.hip + .02) leg[i] = legOf(S, P.getX(i), P.getY(i)); } }
    geo.setAttribute('aLeg', new THREE.BufferAttribute(leg, 1)); body.geometry = geo; body.material = patch(kept.material.clone(), U, false, kept.material); body.customDepthMaterial = patch(new THREE.MeshDepthMaterial(), U, true); body.frustumCulled = false; body.castShadow = true;
    const at = position || group.getWorldPosition(new THREE.Vector3()), from = Math.max(group.scale.x, .05), top = (spec.topper ? 1 : (group.userData.top || 1.3) - .3);
    const w = { id: ++ids, group, spec, kept, body, rig, U, x: at.x, z: at.z, px: at.x, pz: at.z, yaw: 0, air: 0, th: 0, vx: 0, vz: 0, size: from, size0: opt.size || size, big: { x: from, v: 0 }, grow: false, res: { x: at.x, z: at.z },
      sq: { x: 0, v: 0 }, bend: { x: 0, v: 0 }, lean: { x: 0, v: 0 }, twist: { x: 0, v: 0 }, yawS: { x: 0, v: 0 }, shoe: { x: 0, v: 0 }, sqTo: 0, bendTo: 0, leanTo: 0, twistTo: 0, yawTo: 0, gaze: 0, gazeTo: 0, down: 0, lookDown: 0, shake: 0, slope: 0, whirl: 0,
      ripple: { dir: 1, steps: 1, S: .3, K: .62, amp: .3 }, mix: 0, mean: 0, ph: 0, rollBase: null, dance: 0, beat: -1, turnBeat: -1, feet: [], turnOf: 0, shod: false, awake: false, eyesOpen: false, lid: .1, blink: 2, happy: 0, stuck: 0, face: opt.face ?? face, capK: 1, capAt: [0, top], act: null, queue: [], goal: null, hold: false, friend: null, colour: toyColour(body), lastPrint: 99, lastZ: 99 };
    w.caps = group.children.filter((o) => o !== body).map((o) => { o.matrixAutoUpdate = false; o.castShadow = false; return { o, local: local.get(o) }; }); group.matrixAutoUpdate = false;
    const keep = keepIn(w, { x: at.x, z: at.z }); w.x = w.px = keep.x; w.z = w.pz = keep.z;
    w.feet = rig.feet.map((f, i) => ({ rest: { x: f.x, z: rig.stub ? .06 : 0 }, side: i % 2, first: i < 2, t: 1, x: w.x, y: 0, z: w.z, fx: 0, fz: 0, ox: 0, oz: 0, rx: 0, rz: 0, up: true }));
    if (prints) { const max = 16, g = soleOf(S, rig); const m = many(g, printMat, max, false); m.count = max; for (let i = 0; i < max; i++) m.setMatrixAt(i, M.makeScale(0, 0, 0)); w.prints = { mesh: m, k: darken(m, max), age: new Float32Array(max).fill(99), n: 0, max }; }
    root.add(group); list.push(w); w.act = wake(w, Math.max(0, (at.y || 0) - floor(w.x, w.z) - (S.y1 - S.y0) / 2 * from)); if (position && at.y === undefined) w.air = 0; pose(w, 0); return w.id;
  }
  function soleOf(S, rig) { // the flat print of a drawing, cut out once; every walker gets its own fading values on it
    if (!S.sole) { const q = S.sole = new THREE.ShapeGeometry(new THREE.Shape(S.pts.filter((_, i) => i % 4 === 0).map(([x, y]) => new THREE.Vector2(x - rig.mx * rig.cb, y - S.c[1])))); q.rotateX(-Math.PI / 2); }
    const g = new THREE.BufferGeometry(); g.setIndex(S.sole.index); for (const k of Object.keys(S.sole.attributes)) g.setAttribute(k, S.sole.attributes[k]); return g;
  }
  const legOf = (S, x, y) => { const i = cellOf(x), j = cellOf(y); let best = -1, bd = 99; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const X = i + a, Y = j + b, d = a * a + b * b; if (d >= bd || X < 0 || Y < 0 || X >= GN || Y >= GN) continue; const l = S.low.label[Y * GN + X]; if (l < 0) continue; bd = d; best = S.low.legs.findIndex((q) => q.r === S.low.root(l)); } return best; };
  function outlineOf(body) { const p = body.geometry.attributes.position, v = []; for (let i = 0; i < p.count; i += 3) v.push([p.getX(i), p.getY(i)]); const h = hullOf(v); h.push(h[0]); return h; }
  const find = (id) => list.find((w) => w.id === id || w.group === id);
  function remove(id) {
    const w = find(id); if (!w) return null; list.splice(list.indexOf(w), 1); if (w.friend) { w.friend.L.friend = w.friend.R.friend = null; }
    const { group, body, kept } = w; body.geometry.dispose(); body.material.dispose(); body.customDepthMaterial.dispose(); body.geometry = kept.geometry; body.material = kept.material; body.frustumCulled = kept.cull; if (kept.depth) body.customDepthMaterial = kept.depth; else delete body.customDepthMaterial;
    for (const k of kept.kids) { k.o.visible = k.visible; k.o.castShadow = k.shadow; k.o.matrixAutoUpdate = k.auto; k.o.position.copy(k.p); k.o.quaternion.copy(k.q); k.o.scale.copy(k.s); k.o.updateMatrix(); }
    group.matrixAutoUpdate = kept.auto; group.position.copy(kept.pos); group.rotation.copy(kept.rot); group.scale.copy(kept.scale); group.updateMatrix(); if (kept.parent) kept.parent.add(group); else root.remove(group);
    if (w.prints) { root.remove(w.prints.mesh); w.prints.mesh.geometry.dispose(); w.prints.mesh.dispose(); } return group;
  }
  function tapAt(id) {
    const w = find(id); if (!w) return false; w.sq.v -= 4; w.happy = .5; if (!w.awake) return true; for (const o of list) if (o !== w && !o.act) o.gazeTo = Math.sign(w.x - o.x) * .9;
    const jump = () => { say('spin', w); return hop(w, keepIn(w, { x: w.x, z: w.z }), { h: .5, spins: Math.random() < .5 ? 1 : -1, yaw: clamp(w.yaw, -.3, .3) }); }; const mine = w.act && w.act.tapped;
    if (w.act && w.act.name === 'hop' && (w.act.airborne || mine)) { if (w.taps < 2) { w.taps++; w.queue.unshift(jump); } return true; }
    w.vx = w.vz = 0; w.act = jump(); w.act.tapped = true; w.taps = 0; w.queue.unshift(() => giggle(w)); return true;
  }
  function headTo(id, x, z, o = {}) { const w = find(id); if (!w) return false; const p = nearestFree(w, x, z); if (w.friend) w.friend.L.friend = w.friend.R.friend = null; w.queue.length = 0; w.goal = { x: p.x, z: p.z, yaw: o.yaw ?? 0, quick: !!o.quick, done: o.done }; w.hold = !!o.stay; if (w.act && w.act.soft) w.act = null; return true; }
  function dance(on, bpm = beat.bpm, phase = 0) { Object.assign(beat, { on, bpm, phase, at: clock }); if (on) for (const w of list) { if (w.friend) w.friend = null; if (w.goal && w.goal.soft) w.goal = null; w.queue.length = 0; if (w.act && w.act.soft) w.act = null; } }
  function gather(x, z, o = {}) { // everybody comes and stands in a row, looking at the camera; gather(null) lets them roam again
    if (x === null || x === undefined) { for (const w of list) w.hold = false; return; }
    const L = list.slice().sort((a, b) => a.x - b.x), wide = (w) => w.rig.half * 2 * w.size0, room = bounds.x1 - bounds.x0; let gap = o.gap ?? .16, sum = L.reduce((n, w) => n + wide(w), 0), rows = sum + .05 * (L.length - 1) > room ? 2 : 1;
    if (rows === 1) gap = Math.min(gap, (room - sum) / Math.max(1, L.length - 1));
    for (let r = 0; r < rows; r++) {
      const R = rows === 1 ? L : L.filter((_, i) => i % 2 === r), tot = R.reduce((n, w) => n + wide(w), 0) + gap * (R.length - 1); let c = clamp(x, bounds.x0 + tot / 2, Math.max(bounds.x0 + tot / 2, bounds.x1 - tot / 2)) - tot / 2;
      for (const w of R) { if (w.friend) w.friend = null; w.queue.length = 0; w.hold = true; w.goal = { x: c + wide(w) / 2, z: rows === 1 ? clamp(z, bounds.z0, bounds.z1) : clamp(z + .35, bounds.z0 + .7, bounds.z1) - r * .7, yaw: 0, quick: true }; c += wide(w) + gap; if (w.act && w.act.soft) w.act = null; }
    }
  }
  function step(dt, t) {
    dt = Number.isFinite(dt) ? clamp(dt, 0, .1) : 0; clock += dt; nShoe = nEye = nLid = nBlob = 0; void t; meeting(dt);
    for (const w of list) {
      w.sqTo = 0; w.bendTo = 0; w.leanTo = 0; w.twistTo = 0; w.shake = 0; w.lookDown = 0; if (!w.act || w.act.name === 'hop') w.gazeTo *= .98;
      brain(w, dt); pose(w, dt);
    }
    for (const m of [shoes, shins]) { m.count = nShoe; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    for (const m of [whites, pupils]) { m.count = nEye; m.instanceMatrix.needsUpdate = true; } lids.count = nLid; lids.instanceMatrix.needsUpdate = true; blobs.count = nBlob; blobs.instanceMatrix.needsUpdate = true; blobK.needsUpdate = true;
  }
  /** id of the walker under a point in normalised device coordinates, with a generous margin for small fingers. */
  function at(nx, ny, cam, margin = .07) {
    let best = null, bd = 9; for (const w of list) { V.set(w.px, w.group.position.y + w.rig.H * w.size * .5, w.pz); const far = V.distanceTo(cam.position); V.project(cam); const k = 1 / (Math.tan(cam.fov * Math.PI / 360) * far), hx = w.rig.W / 2 * w.size * k / cam.aspect + margin / cam.aspect, hy = w.rig.H / 2 * w.size * k + margin, d = Math.max(Math.abs(nx - V.x) / hx, Math.abs(ny - V.y) / hy); if (d < 1 && d < bd) { bd = d; best = w.id; } } return best;
  }
  function dispose() { while (list.length) remove(list[0].id); scene.remove(root); for (const m of [shoes, shins, whites, pupils, lids, blobs]) { m.geometry.dispose(); m.material.dispose(); m.dispose(); } if (printMat) printMat.dispose(); }
  function probe(id) { // for tests: the real mesh and feet in world space
    const w = find(id), P = w.body.geometry.attributes.position, A = w.body.geometry.attributes.aLeg, o = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { bendAt(w.U, P.getX(i), P.getY(i), P.getZ(i), A.getX(i)); V.set(D.x, D.y, D.z).applyMatrix4(w.group.matrix); o[i * 3] = V.x; o[i * 3 + 1] = V.y - floor(V.x, V.z); o[i * 3 + 2] = V.z; }
    return { body: o, feet: w.rig.stub ? w.feet.map((f) => [f.x, f.y, f.z]) : [], act: w.act && w.act.name, x: w.px, z: w.pz, yaw: w.yaw + w.whirl, air: w.air };
  }
  return { add, remove, list, tapAt, headTo, dance, gather, step, kind, at, probe, dispose, bounds, avoid };
}
