// Fireworks that burst into the child's own drawings.
import * as THREE from 'three';
import { holesOf, inHole, sparksOf } from './relief.js';

const SHOTS = 9, PER = 340, ALL = SHOTS * PER;

// points of light for one toy: its outline plus the colours painted inside
const samples = new WeakMap();
export function lightsOf(spec) {
  const had = samples.get(spec);
  if (had && had.tex === spec.tex) return had.list;
  const P = spec.points, n = P.length, list = [], S = 64, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (spec.tex) g.drawImage(spec.tex, 0, 0, S, S);
  const px = g.getImageData(0, 0, S, S).data, col = new THREE.Color(), hsl = {};
  const colour = (x, y) => {
    const u = Math.round((.5 + x * .435) * S), v = Math.round((.5 - y * .435) * S), i = (Math.min(S - 1, Math.max(0, v)) * S + Math.min(S - 1, Math.max(0, u))) * 4;
    col.setRGB(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255, THREE.SRGBColorSpace).getHSL(hsl);
    if (hsl.s < .25 && hsl.l > .75) return null; // unpainted paper
    return col.setHSL(hsl.h, Math.min(1, hsl.s * 1.15), Math.min(.62, Math.max(.42, hsl.l))).clone();
  };
  let len = 0; const L = [0];
  for (let i = 1; i < n; i++) L.push(len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const more = sparksOf(spec.relief), H = holesOf(spec.relief), edge = more.length ? 110 : 150, gold = new THREE.Color(1, .82, .42);
  for (let k = 0, i = 1; k < edge; k++) {
    const d = k / edge * len; while (i < n - 1 && L[i] < d) i++;
    const f = (d - L[i - 1]) / (L[i] - L[i - 1] || 1), x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, y = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f;
    list.push([x, y, colour(x * .86, y * .86) || gold]);
  }
  { const len9 = (p) => p.reduce((a, q, i) => i ? a + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0), all = more.reduce((a, p) => a + len9(p), 0), gap = Math.max(.05, all / 110); let left = gap; for (const p of more) for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); let t = left; for (; t < l; t += gap) { const x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t / l, y = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t / l; list.push([x, y, gold]); } left = t - l; } }
  const inside = (x, y) => { if (H.length && inHole(H, x, y)) return false; let r = false; for (let i = 0, j = n - 1; i < n; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; };
  const grid = []; for (let y = -.95; y < 1; y += .115) for (let x = -.95; x < 1; x += .115) if (inside(x, y)) { const q = colour(x, y); if (q) grid.push([x + (Math.random() - .5) * .09, y + (Math.random() - .5) * .09, q]); }
  while (grid.length > PER - list.length) grid.splice(Math.random() * grid.length | 0, 1);
  list.push(...grid); samples.set(spec, { tex: spec.tex, list }); return list;
}

export function createSky(scene, cam, glowTex) {
  const pos = new Float32Array(ALL * 3).fill(-90), col = new Float32Array(ALL * 3), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.PointsMaterial({ map: glowTex, size: .3, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const mesh = new THREE.Points(geo, mat); mesh.frustumCulled = false; scene.add(mesh);
  const shots = Array.from({ length: SHOTS }, () => null), R = new THREE.Vector3(), U = new THREE.Vector3(), F = new THREE.Vector3(); let next = 0;
  const jitter = Float32Array.from({ length: PER * 3 }, () => Math.random() - .5);
  return {
    // burst into a picture: size is half its width in world units
    burst(spec, x, y, z, size = 1.1, bright = 1, tint = null) {
      const list = lightsOf(spec), k = next++ % SHOTS; cam.updateMatrixWorld(); cam.matrixWorld.extractBasis(R, U, F);
      shots[k] = { list, x, y, z, size, bright, tint: tint && new THREE.Color(tint), t: 0, r: R.clone(), u: U.clone() };
    },
    step(dt) {
      let live = false;
      for (let s = 0; s < SHOTS; s++) {
        const q = shots[s]; if (!q) continue; live = true; q.t += dt; const o = s * PER, t = q.t;
        if (t > 3.1) { shots[s] = null; for (let i = 0; i < PER; i++) pos[(o + i) * 3 + 1] = -90; continue; }
        const e = 1 - (1 - Math.min(1, t / .55)) ** 4, fall = Math.max(0, t - 1.5), fade = Math.min(1, t / .08) * (t < 1.7 ? 1 : Math.max(0, 1 - (t - 1.7) / 1.4));
        for (let i = 0; i < PER; i++) {
          const j = (o + i) * 3, p = q.list[i]; if (!p) { pos[j + 1] = -90; continue; }
          const a = p[0] * q.size * e + jitter[i * 3] * fall * .5, b = p[1] * q.size * e, w = .72 + .28 * Math.sin(t * 13 + i * 2.4), m = q.bright * fade * w * (t < .5 ? 4.5 : 3.1) * (i < 150 ? 1.25 : .6), c = q.tint || p[2];
          pos[j] = q.x + q.r.x * a + q.u.x * b; pos[j + 1] = q.y + q.r.y * a + q.u.y * b - fall * fall * (.35 + jitter[i * 3 + 1] * .3); pos[j + 2] = q.z + q.r.z * a + q.u.z * b + jitter[i * 3 + 2] * .1;
          col[j] = c.r * m + .14 * m; col[j + 1] = c.g * m + .14 * m; col[j + 2] = c.b * m + .14 * m;
        }
      }
      mesh.visible = live; if (live) geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
    },
    clear() { shots.fill(null); pos.fill(-90); mesh.visible = false; geo.attributes.position.needsUpdate = true; },
    get live() { return shots.some(Boolean); },
  };
}

// every drawing has its own little song: how far the outline is from the middle, all the way round
export function tuneOf(points) {
  const n = points.length - 1, notes = [];
  for (let k = 0; k < 8; k++) { const [x, y] = points[Math.round(k / 8 * n)]; notes.push(Math.min(9, Math.max(0, Math.round((Math.hypot(x, y) - .25) * 10)))); }
  return notes;
}
