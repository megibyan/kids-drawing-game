// Dining room at Christmas: arched windows with frost, garland, window seat, set table, warm lamp.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bakeBit, canvas, soft, sprigsBit, decal, c3, n3, lerp } from './look-kit.js';

const TAU = Math.PI * 2, Z = -3.6;
export function* dining({ world, noiseTex, rng, C, sprite, tods, lamps, ticks, blob }) {
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o }), still = new THREE.Group(); world.add(still);
  const G = (parent, geo, mat, x = 0, y = 0, z = 0, sh = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = sh; parent.add(m); return m; };
  const box = (p, mat, w, h, d, x, y, z, r = 0) => G(p, r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), mat, x, y, z);

  yield;
  // ---- wall with two arched windows; paper with small stars
  const wall = new THREE.Shape(); wall.moveTo(-15, -.1); wall.lineTo(15, -.1); wall.lineTo(15, 8); wall.lineTo(-15, 8); wall.closePath();
  const X = [-3.85, 3.85], w = 1.62, y0 = 1.25, y1 = 3.75;
  for (const x of X) { const h = new THREE.Path(); h.moveTo(x - w, y0); h.lineTo(x - w, y1); h.absarc(x, y1, w, Math.PI, 0, true); h.lineTo(x + w, y0); h.closePath(); wall.holes.push(h); }
  const paper = noiseTex(256, (x, s) => {
    x.fillStyle = '#dcc1b1'; x.fillRect(0, 0, s, s); x.fillStyle = 'rgba(255,248,236,.34)'; for (let i = 0; i < 2; i++) x.fillRect(i * s / 2 + 14, 0, s / 2 - 28, s);
    const star = (a, b, r) => { x.fillStyle = 'rgba(203,140,112,.5)'; x.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * .36 : r, t = i / 8 * TAU; x.lineTo(a + Math.cos(t) * q, b + Math.sin(t) * q); } x.fill(); };
    for (const [a, b] of [[64, 64], [192, 192]]) star(a, b, 12); for (const [a, b] of [[64, 192], [192, 64]]) star(a, b, 6);
  }, 1); paper.colorSpace = THREE.SRGBColorSpace; paper.repeat.set(.72, .72);
  G(world, new THREE.ExtrudeGeometry(wall, { depth: .35, bevelEnabled: false, curveSegments: 28 }), std(0xffffff, { map: paper, roughness: .95 }), 0, 0, Z - .35);
  const white = std(0xfff6ea, { roughness: .5 }), snow = std(0xf2f7ff), teal = std(0x4f9aad, { side: 2, roughness: .95 }), brass = std(0xd9a648, { metalness: .8, roughness: .3 });
  const frost = canvas(256, 384, (x, W, H) => { const R = rng(6); for (let i = 0; i < 900; i++) { const a = R() * TAU, e = .72 + .32 * Math.sqrt(R()), px = W / 2 + Math.cos(a) * W * .52 * e, py = H / 2 + Math.sin(a) * H * .54 * e, l = 5 + R() * 13, n = 6; x.strokeStyle = `rgba(255,255,255,${.1 + R() * .3})`; x.lineWidth = .8 + R(); x.beginPath(); for (let k = 0; k < n / 2; k++) { const q = a + k * TAU / n; x.moveTo(px - Math.cos(q) * l, py - Math.sin(q) * l); x.lineTo(px + Math.cos(q) * l, py + Math.sin(q) * l); } x.stroke(); } });
  const frostM = new THREE.MeshBasicMaterial({ map: frost, transparent: true, depthWrite: false, fog: false }); tods.push((t) => { frostM.color.copy(c3([0x9fb8f0, 0xffdccb, 0xffffff], t)); frostM.opacity = n3([.55, .7, .75], t); });
  for (const x of X) {
    box(still, white, .07, y1 + w - y0, .1, x, (y0 + y1 + w) / 2, Z - .2); for (const y of [y0 + .02, 2.5, y1]) box(still, white, w * 2, .07, .1, x, y, Z - .2);
    for (const s of [-1, 1]) box(still, white, .15, y1 - y0, .18, x + s * (w + .03), (y0 + y1) / 2, Z + .02, .04);
    G(still, new THREE.TorusGeometry(w + .03, .085, 10, 44, Math.PI), white, x, y1, Z + .03); box(still, white, w * 2 + .6, .13, .52, x, y0 - .06, Z + .16, .05);
    const s = G(still, new THREE.CapsuleGeometry(.12, w * 1.8, 6, 14), snow, x, y0 + .05, Z - .32); s.rotation.z = Math.PI / 2; s.scale.set(1.2, 1, 1.6);
    const fr = G(world, new THREE.PlaneGeometry(w * 2, y1 + w - y0), frostM, x, (y0 + y1 + w) / 2, Z - .27, false); fr.renderOrder = 1;
    yield; for (const sd of [-1, 1]) { // curtains: soft folds, gathered by a gold tie
      const g = new THREE.PlaneGeometry(1.05, 5.4, 60, 26), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 1.05 + .5, v = p.getY(i) / 5.4 + .5, tie = 1 - .56 * Math.exp(-(((v - .36) / .12) ** 2)); p.setX(i, sd * (u * 1.05 * tie + .03 * Math.sin(v * 5))); p.setZ(i, (Math.sin(u * 30 + v * 1.4) * .075 + Math.sin(u * 13) * .03) * tie); }
      g.computeVertexNormals(); G(still, g, teal, x + sd * (w - .02), 2.93, Z + .24); const tie = G(still, new THREE.TorusGeometry(.24, .035, 8, 22), brass, x + sd * (w + .2), 2.17, Z + .26); tie.rotation.x = Math.PI / 2; tie.scale.set(1, .55, 1);
    }
    const rod = G(still, new THREE.CylinderGeometry(.04, .04, w * 2 + 2.3, 10), brass, x, 5.62, Z + .26); rod.rotation.z = Math.PI / 2; for (const e of [-1, 1]) G(still, new THREE.SphereGeometry(.09, 14, 10), brass, x + e * (w + 1.15), 5.62, Z + .26);
    yield; // a wreath with a red bow in the middle of each window
    const wr = new THREE.CatmullRomCurve3(Array.from({ length: 14 }, (_, i) => new THREE.Vector3(Math.cos(i / 14 * TAU) * .34, Math.sin(i / 14 * TAU) * .34, 0)), true), red = std(0xd63a45, { roughness: .5 });
    G(still, yield* sprigsBit(wr, 330, .09, 5, .16), std(0xffffff, { vertexColors: true }), x, 3.72, Z - .05); const R = rng(9); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + R() * .3; G(still, new THREE.SphereGeometry(.034, 10, 8), i % 3 ? red : brass, x + Math.cos(a) * .34, 3.72 + Math.sin(a) * .34, Z + .06); }
    for (const e of [-1, 1]) { const l = G(still, new THREE.TorusGeometry(.085, .035, 8, 18), red, x + e * .09, 3.38, Z + .09); l.scale.set(1, .7, 1); l.rotation.z = e * .4; const tl = box(still, red, .055, .24, .02, x + e * .06, 3.24, Z + .09); tl.rotation.z = e * .3; }
  }
  box(still, white, 30, .24, .1, 0, .12, Z + .05); box(still, white, 30, .08, .09, 0, 1.0, Z + .04, .02); box(still, white, 30, .8, .03, 0, .56, Z + .01);
  for (let i = -8; i <= 8; i++) { const x = i * 1.35; for (const [a, b, c, d] of [[1.08, .03, 0, .27], [1.08, .03, 0, -.27], [.03, .54, .54, 0], [.03, .54, -.54, 0]]) box(still, white, a, b, .03, x + c, .58 + d, Z + .035); }

  yield;
  // ---- garland with warm bulbs over the whole wall
  const swag = new THREE.CatmullRomCurve3([[-8, 5.75], [-6.7, 5.98], [-3.85, 5.5], [-1.05, 6.0], [0, 5.72], [1.05, 6.0], [3.85, 5.5], [6.7, 5.98], [8, 5.75]].map(([x, y]) => new THREE.Vector3(x, y, Z + .42)));
  G(still, yield* sprigsBit(swag, 1250, .1, 2, .2), std(0xffffff, { vertexColors: true }));
  const bulbs = [], cols = [0xffc46b, 0xff6a55, 0xffd98a, 0x6fe0a0]; for (let i = 0; i < 44; i++) { const p = swag.getPointAt((i + .5) / 44), b = new THREE.SphereGeometry(.05, 10, 8), c = C(cols[i % 4]), k = new Float32Array(b.attributes.position.count * 3); for (let j = 0; j < k.length; j += 3) k.set([c.r, c.g, c.b], j); b.setAttribute('color', new THREE.BufferAttribute(k, 3)); b.translate(p.x, p.y - .07 + .05 * (i % 2), p.z + .12); bulbs.push(b); }
  const bulbM = new THREE.MeshBasicMaterial({ vertexColors: true }); G(world, mergeGeometries(bulbs), bulbM, 0, 0, 0, false);

  yield;
  // ---- floor and rug
  const fl = noiseTex(1024, (x, s) => { const n = 9, H = s / n; for (let j = 0; j < n; j++) { const o = (.13 + j * .618) % 1; for (let i = -1; i < 3; i++) { const R = rng(90 + j * 37 + (i + 2) % 2 * 911), a = (i + o) * s / 2; /* the board that leaves on the right is the one that comes in on the left */ x.fillStyle = `hsl(${23 + R() * 6},${36 + R() * 9}%,${47 + R() * 8}%)`; x.fillRect(a, j * H, s / 2 - 1.5, H - 1.5); for (let k = 0; k < 22; k++) { x.strokeStyle = `rgba(66,32,14,${R() * .16})`; x.lineWidth = .7 + R() * 1.6; const y = j * H + R() * H; x.beginPath(); x.moveTo(a, y); x.bezierCurveTo(a + s * .15, y + R() * 6 - 3, a + s * .3, y + R() * 6 - 3, a + s / 2 - 2, y); x.stroke(); } x.fillStyle = 'rgba(255,214,160,.16)'; x.fillRect(a, j * H, s / 2 - 1.5, 2); } } }, 1); fl.colorSpace = THREE.SRGBColorSpace; fl.repeat.set(6, 4.2);
  const f = G(world, new THREE.PlaneGeometry(30, 16), std(0xffffff, { map: fl, roughness: .42 }), 0, 0, Z + 8); f.rotation.x = -Math.PI / 2; f.castShadow = false;
  const rt = canvas(1024, 1024, (x, s) => {
    const c = s / 2, ring = (r, col) => { x.fillStyle = col; x.beginPath(); x.arc(c, c, r, 0, TAU); x.fill(); }, round = (n, r, fn) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; x.save(); x.translate(c + Math.cos(a) * r, c + Math.sin(a) * r); x.rotate(a + Math.PI / 2); fn(i); x.restore(); } };
    const cream = '#f6e8d4', red = '#b23a44', deep = '#8f2a38', teal = '#3d7f86';
    ring(512, cream); ring(486, red); ring(372, cream); ring(352, teal); ring(322, cream); ring(308, deep);
    x.fillStyle = cream; round(20, 428, () => { x.beginPath(); for (let k = 0; k < 16; k++) { const q = k % 2 ? 12 : 30, t = k / 16 * TAU; x.lineTo(Math.cos(t) * q, Math.sin(t) * q); } x.fill(); }); round(20, 428, () => { x.save(); x.rotate(0); x.fillRect(58, -7, 14, 14); x.restore(); });
    x.fillStyle = '#f0c465'; round(44, 337, () => { x.beginPath(); x.moveTo(0, -10); x.lineTo(9, 9); x.lineTo(-9, 9); x.fill(); });
    x.fillStyle = 'rgba(246,232,212,.85)'; round(18, 262, () => { x.beginPath(); x.moveTo(0, -20); x.lineTo(15, 14); x.lineTo(-15, 14); x.fill(); x.fillRect(-3, 14, 6, 8); });
    x.globalAlpha = .1; x.strokeStyle = '#3a1218'; x.lineWidth = 2; for (let r = 8; r < 512; r += 7) { x.beginPath(); x.arc(c, c, r, 0, TAU); x.stroke(); } x.globalAlpha = 1;
  });
  const rug = G(world, new THREE.CylinderGeometry(2.35, 2.37, .035, 80), std(0xffffff, { map: rt, roughness: 1 }), 0, .017, .1); rug.rotation.y = .2;
  world.add(decal(blob, 0x2a120c, 6.0, 6.0, 0, .004, .12, .55));
  // the pool of warm light the tree stands in, on the rug and on the wall behind
  const pool = decal(blob, 0xffffff, 5.2, 4.4, 0, .04, .3, .3, true); pool.renderOrder = 2; world.add(pool); const back = sprite(0xffffff, 8.5, 0, 2.9, Z + .12, .3);

  yield;
  // ---- table, chairs, plates, candles, gingerbread house
  const tb = new THREE.Group(), oak = std(0x9a6238, { roughness: .6 }), cloth = std(0xfaf3e6, { roughness: 1 }), china = std(0xffffff, { roughness: .2 }), red = std(0xc93a45), gold = brass;
  box(tb, cloth, 3.3, .07, 1.5, 0, 1.2, 0, .03); box(tb, cloth, 3.3, .34, .02, 0, 1.03, .75); box(tb, cloth, .02, .34, 1.5, -1.65, 1.03, 0); box(tb, red, .55, .012, 1.52, 0, 1.242, 0); box(tb, red, .55, .34, .012, 0, 1.03, .765);
  for (const [x, z] of [[-1.45, .6], [1.45, .6], [-1.45, -.6], [1.45, -.6]]) box(tb, oak, .12, 1.17, .12, x, .58, z, .03);
  for (const x of [-1.05, 1.05]) for (const z of [.38, -.38]) { G(tb, new THREE.CylinderGeometry(.27, .2, .035, 30), china, x, 1.26, z); G(tb, new THREE.CylinderGeometry(.18, .15, .03, 30), red, x, 1.285, z); G(tb, new THREE.CylinderGeometry(.065, .05, .2, 16), std(0xbfe6f2, { roughness: .1 }), x + .36, 1.34, z - .08); }
  const flames = []; for (const x of [-.42, .42]) { G(tb, new THREE.CylinderGeometry(.1, .13, .06, 20), gold, x, 1.27, .1); G(tb, new THREE.CylinderGeometry(.038, .038, .42, 14), std(0xfff0d6), x, 1.5, .1); const fm = G(tb, new THREE.SphereGeometry(.035, 12, 12), new THREE.MeshBasicMaterial({ color: C(0xffc36a).multiplyScalar(2.6) }), x, 1.77, .1, false); fm.scale.y = 1.9; flames.push(fm, sprite(0xffa040, .8, x, 1.78, .12, .6, tb)); }
  { const gb = std(0xb9713a), ice = std(0xffffff), cx = 0, cz = -.12; box(tb, gb, .5, .32, .4, cx, 1.4, cz, .02); const gable = new THREE.Shape(); gable.moveTo(-.25, 0); gable.lineTo(.25, 0); gable.lineTo(0, .27); G(tb, new THREE.ExtrudeGeometry(gable, { depth: .38, bevelEnabled: false }), gb, cx, 1.55, cz - .19);
    for (const s of [-1, 1]) { const r = box(tb, ice, .42, .06, .5, cx + s * .15, 1.7, cz, .025); r.rotation.z = -s * .82; for (let i = 0; i < 3; i++) G(tb, new THREE.SphereGeometry(.028, 8, 6), std([0xe8434f, 0xf5c044, 0x4fb37c][i]), cx + s * (.08 + i * .07), 1.8 - i * .075, cz + .2); }
    box(tb, ice, .12, .19, .02, cx, 1.34, cz + .205, .005); for (const s of [-1, 1]) box(tb, ice, .08, .08, .02, cx + s * .15, 1.44, cz + .205, .005); }
  const chair = (x, z, r) => { const c = new THREE.Group(); box(c, oak, .62, .08, .58, 0, .68, 0, .03); box(c, red, .56, .09, .52, 0, .75, 0, .04); for (const a of [-1, 1]) { box(c, oak, .07, .68, .07, a * .26, .34, .24, .02); box(c, oak, .07, 1.65, .07, a * .26, .82, -.26, .02); } for (const y of [1.05, 1.3, 1.55]) box(c, oak, .52, .12, .04, 0, y, -.26, .015); c.position.set(x, 0, z); c.rotation.y = r; tb.add(c); };
  yield; chair(1.0, .98, Math.PI - .15); tb.position.set(4.75, 0, -2.72); tb.rotation.y = -.04; yield* bakeBit(tb); world.add(tb); { const s = decal(blob, 0x2a120c, 5, 3.4, 4.75, .006, -2.5, .5); world.add(s); }

  yield;
  // ---- window seat with cushions, books and a sleeping blanket
  const seat = std(0xf6e7d6), pad = std(0x3d7f92); box(still, seat, 3.2, .66, .74, -3.9, .33, Z + .43, .03); for (const x of [-4.95, -3.9, -2.85]) { box(still, white, .92, .44, .03, x, .33, Z + .8, .01); G(still, new THREE.SphereGeometry(.035, 10, 8), brass, x, .33, Z + .84); } box(still, pad, 3.26, .16, .8, -3.9, .74, Z + .44, .07);
  [[-5, 0xd84652, .3, 1], [-4.42, 0xf2c155, -.22, .92], [-2.75, 0xf6e7d6, .15, 1]].forEach(([x, c, r, k]) => { const cg = new THREE.SphereGeometry(1, 30, 22), cp = cg.attributes.position; for (let i = 0; i < cp.count; i++) { const sq = (v) => Math.sign(v) * Math.abs(v) ** .55 * .34; cp.setXYZ(i, sq(cp.getX(i)), sq(cp.getY(i)), cp.getZ(i) * .15); } cg.computeVertexNormals(); const p = G(still, cg, std(c, { roughness: 1 }), x, 1.1, Z + .42); p.scale.setScalar(k); p.rotation.set(-.25, 0, r); });
  [[0x4f7fc8, .5], [0xe07a4a, .44], [0x4f9c74, .47]].forEach(([c, l], i) => { const b = box(still, std(c, { roughness: .6 }), l, .075, .34, -3.55, .86 + i * .08, Z + .45, .015); b.rotation.y = .2 - i * .22; });
  world.add(decal(blob, 0x2a120c, 4.6, 1.8, -3.9, .006, Z + .9, .45));

  // no ready-made presents: the child wraps their own
  yield* bakeBit(still);

  yield;
  // ---- hanging lamp
  const pr = [[.1, .46], [.16, .44], [.2, .34], [.3, .2], [.5, .06], [.58, 0]].map(([a, b]) => new THREE.Vector2(a, b));
  const sh = G(world, new THREE.LatheGeometry(pr, 40), std(0xd0404b, { side: 2, roughness: .35, emissive: 0xff7a3c, emissiveIntensity: 0 }), 4.1, 3.36, -1.1, false), bulb = G(world, new THREE.SphereGeometry(.13, 18, 14), new THREE.MeshBasicMaterial(), 4.1, 3.4, -1.1, false); G(world, new THREE.CylinderGeometry(.012, .012, 4, 6), brass, 4.1, 5.8, -1.1, false);
  const pl = new THREE.PointLight(0xffc489, 1, 13, 1.7); pl.position.set(4.0, 3.1, -.9); world.add(pl); const pl2 = new THREE.PointLight(0xffcfa0, 1, 12, 1.7); pl2.position.set(-3.2, 3.6, 2.2); world.add(pl2); const halo = sprite(0xffb668, 2.6, 4.1, 3.4, -1.0, .5);

  yield;
  // ---- light falling in through the windows, with a little dust in it
  const ray = soft(64, 256, (x, W, H) => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'destination-in'; const q = x.createLinearGradient(0, 0, W, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.22, 'rgba(0,0,0,1)'); q.addColorStop(.46, 'rgba(0,0,0,.8)'); q.addColorStop(.5, 'rgba(0,0,0,.35)'); q.addColorStop(.54, 'rgba(0,0,0,.8)'); q.addColorStop(.78, 'rgba(0,0,0,1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, W, H); });
  const rayM = new THREE.MeshBasicMaterial({ map: ray, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: 2, fog: false }), shafts = [];
  for (const x of X) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2)); g.setIndex([0, 2, 1, 1, 2, 3]); const m = new THREE.Mesh(g, rayM); m.frustumCulled = false; m.renderOrder = 3; world.add(m); shafts.push([m, x]); }
  let day = .5, on1 = 1; const pools = () => { const k = n3([.5, .34, .2], day) * (.35 + .65 * on1); pool.material.opacity = k * .55; back.material.opacity = k * .75; pool.material.color.copy(c3([0xffb878, 0xffcb98, 0xfff2dc], day)); back.material.color.copy(c3([0xff9a62, 0xffc08c, 0xfff4e2], day)); pl.intensity = 13 * on1 * n3([1, .8, .5], day); pl2.intensity = 9 * on1 * n3([1.1, .75, .4], day); };
  tods.push((t) => {
    day = t; pools(); rayM.color.copy(c3([0x6f8fff, 0xffb27a, 0xfff2d2], t)); rayM.opacity = n3([.1, .2, .13], t); const dx = lerp(-1.6, 2.2, Math.min(1, t * 1.6));
    for (const [m, x] of shafts) { m.geometry.attributes.position.array.set([x - w, 5.0, Z + .3, x + w, 5.0, Z + .3, x - w + dx - .3, 0, Z + 4.4, x + w + dx + .5, 0, Z + 4.4]); m.geometry.attributes.position.needsUpdate = true; }
  });
  lamps.push((on) => { on1 = on; pools(); halo.material.opacity = .4 * on; sh.material.emissiveIntensity = .22 * on; bulb.material.color.copy(C(0xffd59a)).multiplyScalar(.35 + 2.4 * on); bulbM.color.setScalar(.5 + 1.6 * on); flames.forEach((m) => { m.visible = on > .02; }); });
  ticks.push((t) => flames.forEach((m, i) => { if (i % 2) m.material.opacity = .5 + .12 * Math.sin(t * 7 + i * 2) + .06 * Math.sin(t * 13 + i); else m.scale.y = 1.9 + .2 * Math.sin(t * 9 + i); }));
}
