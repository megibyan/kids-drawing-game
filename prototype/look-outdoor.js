// The snowy forest: seen from the clearing ('night') and through the windows ('room'). Cabin for the clearing.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { C, rng, clamp, lerp, smooth, c3, n3, makeSky, ridge, mist, snowFir, plantFirs, whole, bakeBit, sprigsBit, decal } from './look-kit.js';

// flat round the tree, soft drifts further out
export const groundH = (x, z) => {
  const d = Math.hypot(x, z), k = smooth((d - 2.2) / 6);
  return k * (.34 * Math.sin(x * .42 + 1) * Math.cos(z * .37 + .4) + .13 * Math.sin(x * 1.05 + z * .8) + .05 * Math.sin(x * 2.3 - z * 1.7)) + .0016 * Math.max(0, d - 4) ** 2;
};
export const SKY = {
  top: [0x050b2c, 0x4462b8, 0x2f86e0], mid: [0x14296a, 0xe3a0b4, 0x84c4f4], low: [0x3c56a4, 0xffc684, 0xe4f3fc], cloud: [0x2a3d7c, 0xffc4a4, 0xffffff],
};
const MIST = [0x4a68b8, 0xf6c4b0, 0xe6f2fb];

export const snowGround = (...a) => whole(snowGroundBit(...a));
export function* snowGroundBit(sp, tick) {
  // rings that grow with distance: fine where the child looks, coarse far away
  const rings = 60, seg = 96, pos = new Float32Array((rings + 1) * (seg + 1) * 3), idx = new Uint16Array(rings * seg * 6), cos = [], sin = []; let n = 0;
  for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; cos.push(Math.cos(a)); sin.push(Math.sin(a)); }
  for (let j = 0; j <= rings; j++) { const r = 46 * (j / rings) ** 2.1; for (let i = 0; i <= seg; i++) { const x = cos[i] * r, z = sin[i] * r; pos[n++] = x; pos[n++] = groundH(x, z); pos[n++] = z; } if (j % 20 === 19) yield; }
  n = 0; for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx[n++] = a; idx[n++] = a + 1; idx[n++] = b; idx[n++] = b; idx[n++] = a + 1; idx[n++] = b + 1; }
  yield;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals(); yield;
  const U = { gT: { value: 0 }, gK: { value: 1 } }, m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xeef4ff, roughness: .85 }));
  m.material.onBeforeCompile = (sh) => { // tiny crystals that wink as time passes
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;uniform float gT,gK;float gh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {vec2 q=vG.xz*17.,i=floor(q),f=fract(q)-.5;float r=gh(i),t=step(.93,r)*smoothstep(.2,.02,length(f-vec2(gh(i+3.),gh(i+7.))*.6+.3));
       totalEmissiveRadiance+=vec3(.85,.93,1.)*t*gK*pow(.5+.5*sin(gT*(.8+r)+r*400.),6.)*(1.-smoothstep(9.,20.,length(vG.xz)));}`);
  };
  tick.push((t) => { U.gT.value = t; });
  m.receiveShadow = true; m.userData.gK = U.gK; return m;
}

export function* forest({ tall, world, room, tods, ticks, turns = [] }) {
  const MOON = (tall) => tall ? [.055, .215, -1] : [.17, .195, -1], SUN = (tall) => tall ? [[-.1, .12], [-.08, .2]] : [[-.2, .1], [-.27, .2]];
  const sky = makeSky({ ...SKY, moon: room ? [.255, .135, -1] : MOON(tall), sun: room ? [[-.27, .07], [-.24, .19]] : SUN(tall) }); if (!room) turns.push((t) => sky.aim(MOON(t), SUN(t)));
  world.add(sky.mesh); tods.push(sky.tod); ticks.push(sky.tick);
  for (const o of [
    { z: -46, y: -1, h: 9, f: .05, seed: 3, order: -9, snow: .55, top: [0x27418f, 0x8f93c8, 0x9cc6e8], mist: MIST },
    { z: -38, y: -1.4, h: 6.4, f: .09, seed: 5, trees: 1.0, th: 2.2, order: -8, snow: .35, top: [0x1b3478, 0x6679a8, 0x74a8c4], mist: MIST },
    { z: -30, y: -1.2, h: 3.4, f: .12, seed: 8, trees: 1.25, th: 2.7, order: -7, snow: .2, top: [0x142a62, 0x47698c, 0x4f8c9c], mist: MIST },
  ]) { const r = ridge(o); world.add(r.mesh); tods.push(r.tod); }
  yield;
  for (const [z, y, w, h, op] of [[-27, 1.0, 64, 7, [.55, .6, .6]], [-15.5, .5, 46, 3.6, [.35, .42, .38]]]) { const q = mist(world, z, y, w, h, MIST, op, -5); world.add(q.mesh); tods.push(q.tod); ticks.push(q.tick); }

  const ticksG = [], ground = yield* snowGroundBit(0, ticksG); ticks.push(...ticksG); world.add(ground); if (room) ground.position.y = -.75;
  tods.push((t) => { ground.userData.gK.value = n3([1.5, 1.1, .9], t); });
  yield;

  // firs: tall at the sides, a low open valley behind the tree
  const R = rng(4), near = [[], []], far = [], dy = room ? -.75 : 0;
  const ok = (x, z) => ![...near[0], ...near[1]].some((p) => Math.hypot(p[0] - x, p[2] - z) < 1.7);
  for (let i = 0; i < 400 && near[0].length + near[1].length < 26; i++) {
    const side = R() > .5 ? 1 : -1, z = -8.4 - R() * 6.5, x = side * ((room ? 6.8 : 5.6) + R() * 6 - (z + 8) * .1); if (!ok(x, z)) continue;
    const s = .95 + R() * .62; near[i % 2].push([x, dy + groundH(x, z) - .15, z, s, 1.05 + R() * .35]);
  }
  for (let i = 0; i < 74; i++) { const x = (R() - .5) * 44, z = -15.5 - R() * 10, s = (.75 + R() * .5) * lerp(.72, 1.15, smooth(Math.abs(x) / 11)); far.push([x, dy + groundH(x, z) - .75, z, s, 1.05 + R() * .4]); }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: 2 });
  for (const [geo, spots] of [[() => snowFir(2), near[0]], [() => snowFir(9), near[1]], [() => snowFir(5, 5, 10, 3, .6), far]]) { yield; const g = geo(); yield; world.add(plantFirs(g, spots, mat)); }
}

export function* cabin({ world, tods, ticks, lamps, sprite, blob }) {
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .9, ...o }), g = new THREE.Group(), R = rng(11);
  const put = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, p = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; p.add(m); return m; };
  const logs = [0x8a5636, 0x7c4b2f, 0x96603c].map((c) => std(c)), dark = std(0x5b3524), trim = std(0xc98d58), snow = std(0xf2f6ff), stone = [0x8d8a96, 0x77747f, 0xa19da6].map((c) => std(c));
  const W = 2.5, D = 2.0, wall = 1.2, peak = 2.55, log = .2, half = W / 2;
  put(new THREE.BoxGeometry(W - .1, wall, D - .1), dark, 0, wall / 2, 0);
  const n = Math.floor(peak / log);
  const side = new THREE.CylinderGeometry(log * .54, log * .54, D + .2, 8), end = new THREE.CircleGeometry(log * .36, 12);
  for (let i = 0; i < n; i++) { // the gable wall narrows as it rises
    if (i % 2) yield;
    const y = .1 + i * log, l = y < wall ? W + .24 : Math.max(.3, W * (1 - (y - wall) / (peak - wall)) + .05);
    put(new THREE.CylinderGeometry(log * .54, log * .54, l, 10), logs[i % 3], 0, y, D / 2 - .02, 0, 0, Math.PI / 2);
    if (y < wall) for (const s of [-1, 1]) { put(side, logs[(i + 1) % 3], s * half, y + .08, 0, Math.PI / 2); put(end, trim, s * half, y + .08, D / 2 + .105); }
  }
  // thick soft roof
  const run = half + .42, rise = peak - wall + .2, len = Math.hypot(run, rise), ang = Math.atan2(rise, run);
  for (const s of [-1, 1]) {
    yield; put(new THREE.BoxGeometry(len, .1, D + .7), dark, s * run / 2, wall + rise / 2 - .02, .06, 0, 0, -s * ang);
    yield; const rg = new RoundedBoxGeometry(len + .22, .34, D + .95, 5, .16), p = rg.attributes.position; yield;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), lip = p.getY(i) < 0 ? 1 : 0; p.setY(i, p.getY(i) + .05 * Math.sin(x * 4 + z * 2 + s) + .04 * Math.sin(z * 6 + s * 2) - lip * .05 * Math.max(0, Math.sin(x * 9 + s))); }
    yield; rg.computeVertexNormals(); put(rg, snow, s * run / 2, wall + rise / 2 + .17, .06, 0, 0, -s * ang);
    for (let i = 0; i < 8; i++) { const f = .12 + i * .115, h = .1 + R() * .2; put(new THREE.ConeGeometry(.026, h, 6), std(0xd6ebff, { roughness: .2 }), s * run * f, wall + rise * (1 - f) - .06 - h / 2, D / 2 + .5, Math.PI); }
  }
  // chimney
  yield; const brick = new RoundedBoxGeometry(.24, .19, .44, 2, .04);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 2; i++) put(brick, stone[(j + i * 2) % 3], .62 + i * .22, 2.05 + j * .19, -.35);
  yield; put(new RoundedBoxGeometry(.6, .2, .58, 4, .09), snow, .73, 3.02, -.35);
  yield;
  // door, wreath, windows
  const lit = new THREE.MeshBasicMaterial({ color: 0xffffff }), z = D / 2 + .1;
  yield; put(new RoundedBoxGeometry(.66, 1.02, .08, 3, .04), trim, 0, .53, z); put(new RoundedBoxGeometry(.52, .9, .1, 3, .04), std(0xb8343c, { roughness: .6 }), 0, .5, z + .02); put(new THREE.SphereGeometry(.03, 10, 8), std(0xf0c050, { metalness: .8, roughness: .3 }), .18, .48, z + .09);
  yield; put(yield* sprigsBit(new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => new THREE.Vector3(Math.cos(i / 12 * 6.283) * .13, Math.sin(i / 12 * 6.283) * .13, 0)), true), 90, .05, 3, .1), std(0xffffff, { vertexColors: true }), 0, .72, z + .1);
  put(new THREE.SphereGeometry(.035, 8, 6), std(0xf2424a), 0, .6, z + .16);
  const glass = (x, y, w, h) => {
    const m = put(new THREE.PlaneGeometry(w, h), lit, x, y, z + .035); m.castShadow = false;
    for (const s of [-1, 1]) { put(new THREE.BoxGeometry(.06, h + .12, .08), trim, x + s * w / 2, y, z + .05); put(new THREE.BoxGeometry(w + .12, .06, .08), trim, x, y + s * h / 2, z + .05); }
    put(new THREE.BoxGeometry(.03, h, .05), trim, x, y, z + .05); put(new THREE.BoxGeometry(w, .03, .05), trim, x, y, z + .05);
    put(new THREE.CapsuleGeometry(.055, w, 4, 10), snow, x, y - h / 2 + .06, z + .1, 0, 0, Math.PI / 2);
  };
  yield; glass(-.8, .74, .4, .46); yield; glass(.8, .74, .4, .46);
  const eye = put(new THREE.CircleGeometry(.17, 24), lit, 0, 1.72, z + .035); eye.castShadow = false; put(new THREE.TorusGeometry(.18, .035, 8, 24), trim, 0, 1.72, z + .04); put(new THREE.BoxGeometry(.025, .34, .03), trim, 0, 1.72, z + .05); put(new THREE.BoxGeometry(.34, .025, .03), trim, 0, 1.72, z + .05);
  // step, drifts and a little fence
  yield;
  put(new RoundedBoxGeometry(.95, .14, .5, 3, .05), snow, 0, .04, z + .25);
  for (const [x, zz, a, b] of [[-1.5, .5, .75, .34], [1.6, .3, .8, .4], [-1.0, 1.3, .6, .2], [1.1, 1.25, .5, .18]]) { const m = put(new THREE.SphereGeometry(1, 20, 12), snow, x, -.02, zz); m.scale.set(a, b, a * .8); }
  yield;
  for (let i = 0; i < 7; i++) { const x = 1.9 + i * .42, y = .06 * Math.sin(i); put(new THREE.CylinderGeometry(.05, .06, .7, 8), logs[i % 3], x, .28 + y, .95 - i * .06); const c = put(new THREE.SphereGeometry(.085, 12, 8), snow, x, .65 + y, .95 - i * .06); c.scale.y = .7; if (i < 6) for (const q of [.26, .46]) put(new THREE.BoxGeometry(.42, .05, .035), logs[(i + 1) % 3], x + .21, q + y, .95 - i * .06); }
  g.position.set(-4.55, .02, -5.3); g.rotation.y = .42; g.scale.setScalar(1.1); yield; yield* bakeBit(g); world.add(g); yield;
  // coloured bulbs along the roof edge
  const cols = [0xffc46b, 0xff5a4d, 0x5fe08f, 0x5aa8ff], bulbs = [], bm = new THREE.MeshBasicMaterial({ vertexColors: true });
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const f = .04 + i * .115, b = new THREE.SphereGeometry(.048, 10, 8), c = C(cols[(i + (s > 0 ? 1 : 0)) % 4]), k = new Float32Array(b.attributes.position.count * 3); for (let j = 0; j < k.length; j += 3) k.set([c.r, c.g, c.b], j); b.setAttribute('color', new THREE.BufferAttribute(k, 3)); b.translate(s * run * f, wall + rise * (1 - f) - .09, D / 2 + .55); bulbs.push(b); }
  g.add(new THREE.Mesh(mergeGeometries(bulbs), bm));
  const pl = new THREE.PointLight(0xffa85a, 6, 7); pl.position.set(-3.7, 1.0, -3.3); world.add(pl);
  const glow = sprite(0xff9a3c, 4.2, -4.0, 1, -3.9, .3), path = decal(blob, 0xffa04a, 3.4, 3, -3.6, groundH(-3.6, -3) + .06, -3.0, .4, true); world.add(path);
  lamps.push((on) => { pl.intensity = 6 * on; glow.material.opacity = .28 * on; path.material.opacity = .3 * on; lit.color.copy(C(0xffbe62)).multiplyScalar(.3 + 1.35 * on); bm.color.setScalar(.45 + 1.7 * on); });
  // smoke
  const puffs = Array.from({ length: 5 }, (_, i) => { const m = sprite(0xffffff, .5, 0, 0, 0, 0); m.material.blending = THREE.NormalBlending; m.userData.k = i / 5; return m; });
  const at = new THREE.Vector3(.73, 3.1, -.35).applyEuler(g.rotation).multiplyScalar(1.1).add(g.position);
  const smoke = (t) => puffs.forEach((m) => { const k = (t * .075 + m.userData.k) % 1; m.position.set(at.x + .5 * k + .12 * Math.sin(t * .5 + k * 5), at.y + k * 1.9, at.z); m.scale.setScalar(.45 + k * 1.3); m.material.opacity = .42 * Math.sin(Math.PI * Math.min(1, k * 1.15)) ** 1.2; });
  smoke(3); ticks.push(smoke); tods.push((t) => puffs.forEach((m) => m.material.color.copy(c3([0x7f92cc, 0xe6c0cc, 0xffffff], t))));
}
