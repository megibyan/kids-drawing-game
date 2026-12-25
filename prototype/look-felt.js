// The craft table: a soft, out-of-focus craft room behind, felt and wool things at the edges.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { C, rng, clamp, c3, n3, canvas, bakeBit, decal } from './look-kit.js';

const TAU = Math.PI * 2;
// Blur without canvas filters (iPad has none): paint small, then let the texture smoothing do it.
function* blurred(w, h, small, paint) {
  const a = document.createElement('canvas'); a.width = w; a.height = h; yield* paint(a.getContext('2d'), w, h); yield;
  let src = a; for (let k = w / 2; k >= small; k /= 2) { const b = document.createElement('canvas'); b.width = k; b.height = Math.round(k * h / w); const x = b.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, b.width, b.height); src = b; }
  return canvas(w, h, (x) => { x.imageSmoothingQuality = 'high'; for (const [dx, dy] of [[0, 0], [-5, -3], [5, 3], [-3, 5], [3, -5]]) { x.globalAlpha = dx || dy ? .4 : 1; x.drawImage(src, dx, dy, w, h); } x.globalAlpha = 1; });
}
function* backdrop() {
  return yield* blurred(1024, 512, 128, function* (x, W, H) {
    const R = rng(23), g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#c9dcd6'); g.addColorStop(.7, '#f2e2cc'); g.addColorStop(1, '#e8c9a4'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const cols = ['#e8615a', '#f4b73f', '#3f9fcf', '#ef8fb4', '#7f6bd0', '#4fae7c', '#fff3de', '#f08a4b'];
    const shelf = (x0, x1, y) => { x.fillStyle = '#a8713f'; x.fillRect(x0, y, x1 - x0, 13); x.fillStyle = 'rgba(80,45,25,.28)'; x.fillRect(x0, y + 13, x1 - x0, 10); let a = x0 + 12; while (a < x1 - 36) { const c = cols[R() * 8 | 0], k = R(), r = 17 + R() * 12; x.fillStyle = c; if (k < .5) { x.beginPath(); x.arc(a + r, y - r, r, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 3; x.beginPath(); x.arc(a + r, y - r, r * .6, .3, 2.4); x.stroke(); a += r * 2 + 7; } else if (k < .78) { const h = 44 + R() * 18; x.fillRect(a, y - h, 30, h); x.fillStyle = '#d8a86e'; x.fillRect(a - 2, y - h - 7, 34, 9); a += 40; } else { const h = 52 + R() * 16; for (let i = 0; i < 4; i++) { x.fillStyle = cols[R() * 8 | 0]; x.fillRect(a, y - h + i * 3, 11, h - i * 3); a += 12; } a += 8; } } };
    shelf(20, 330, 150); shelf(20, 330, 262); shelf(20, 330, 374); yield; shelf(706, 1010, 150); shelf(706, 1010, 262); shelf(706, 1010, 374);
    yield;
    // the window in the middle gives the tree a bright calm place to stand in front of
    x.fillStyle = '#fff6e6'; x.fillRect(372, 40, 280, 360); const s = x.createLinearGradient(0, 50, 0, 390); s.addColorStop(0, '#a9d8f2'); s.addColorStop(.75, '#e6f5fb'); s.addColorStop(1, '#ffffff'); x.fillStyle = s; x.fillRect(388, 56, 248, 330);
    x.fillStyle = '#9cc6c4'; for (let i = 0; i < 7; i++) { const a = 400 + i * 38, h = 50 + R() * 60; x.beginPath(); x.moveTo(a - 24, 386); x.lineTo(a, 386 - h); x.lineTo(a + 24, 386); x.fill(); }
    x.fillStyle = '#fff6e6'; x.fillRect(505, 40, 14, 360); x.fillRect(372, 200, 280, 12);
    x.fillStyle = '#f0a49a'; for (const [a, d] of [[350, 1], [674, -1]]) { x.beginPath(); x.moveTo(a - d * 26, 26); x.lineTo(a + d * 62, 26); x.quadraticCurveTo(a + d * 50, 230, a - d * 4, 300); x.lineTo(a + d * 12, 420); x.lineTo(a - d * 26, 420); x.fill(); }
  });
}
// The same tube three.js makes, without the picture coordinates nobody uses here, and in pieces
function* tubeBit(path, n, r, k) {
  const Fr = { t: [], N: [], B: [] }, v = new THREE.Vector3(), M = new THREE.Matrix4(); path.getLengths();
  for (let i = 0; i <= n; i++) { Fr.t.push(path.getTangentAt(i / n, new THREE.Vector3())); if (i % 200 === 199) yield; }
  { const t = Fr.t[0], N = new THREE.Vector3(), x = Math.abs(t.x), y = Math.abs(t.y), z = Math.abs(t.z); let m = Number.MAX_VALUE; if (x <= m) { m = x; N.set(1, 0, 0); } if (y <= m) { m = y; N.set(0, 1, 0); } if (z <= m) N.set(0, 0, 1); v.crossVectors(t, N).normalize(); Fr.N.push(new THREE.Vector3().crossVectors(t, v)); Fr.B.push(new THREE.Vector3().crossVectors(t, Fr.N[0])); }
  for (let i = 1; i <= n; i++) {
    const N = Fr.N[i - 1].clone(); v.crossVectors(Fr.t[i - 1], Fr.t[i]);
    if (v.length() > Number.EPSILON) { v.normalize(); N.applyMatrix4(M.makeRotationAxis(v, Math.acos(clamp(Fr.t[i - 1].dot(Fr.t[i]), -1, 1)))); }
    Fr.N.push(N); Fr.B.push(new THREE.Vector3().crossVectors(Fr.t[i], N)); if (i % 400 === 0) yield;
  }
  const pos = new Float32Array((n + 1) * (k + 1) * 3), nor = new Float32Array(pos.length), idx = new Uint16Array(n * k * 6), co = [], si = []; let q = 0; for (let j = 0; j <= k; j++) { const a = j / k * Math.PI * 2; si.push(Math.sin(a)); co.push(-Math.cos(a)); }
  for (let i = 0; i <= n; i++) {
    path.getPointAt(i / n, v); const N = Fr.N[i], B = Fr.B[i];
    for (let j = 0; j <= k; j++, q += 3) { let x = co[j] * N.x + si[j] * B.x, y = co[j] * N.y + si[j] * B.y, z = co[j] * N.z + si[j] * B.z; const l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); x *= l; y *= l; z *= l; nor[q] = x; nor[q + 1] = y; nor[q + 2] = z; pos[q] = v.x + r * x; pos[q + 1] = v.y + r * y; pos[q + 2] = v.z + r * z; }
    if (i % 400 === 399) yield;
  }
  q = 0; for (let j = 1; j <= n; j++) for (let i = 1; i <= k; i++) { const a = (k + 1) * (j - 1) + i - 1, b = (k + 1) * j + i - 1, c = b + 1, d = a + 1; idx[q++] = a; idx[q++] = b; idx[q++] = d; idx[q++] = b; idx[q++] = c; idx[q++] = d; }
  const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return g;
}
function* yarn(R, r, col) { // a ball wound from one thread
  const pts = [], n = 720; let ax = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) { if (i % 90 === 0) ax = new THREE.Vector3(R() - .5, R() - .5, R() - .5).normalize(); const u = new THREE.Vector3(1, .3, .2).cross(ax).normalize(), v = ax.clone().cross(u), a = i / 90 * TAU * 5, h = ((i % 90) / 90 - .5) * 1.1, k = Math.sqrt(1 - h * h); pts.push(new THREE.Vector3().addScaledVector(u, Math.cos(a) * k).addScaledVector(v, Math.sin(a) * k).addScaledVector(ax, h).multiplyScalar(r)); }
  yield; return [yield* tubeBit(new THREE.CatmullRomCurve3(pts), 1100, r * .085, 4), new THREE.SphereGeometry(r * .97, 24, 16), col];
}

export function* craftTable({ world, scene, tods, ticks, lamps, sprite, blob, feltTex, noiseTex }) {
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o }), g = new THREE.Group(), R = rng(31);
  const put = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, p = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  // far room
  const bd = new THREE.Mesh(new THREE.PlaneGeometry(34, 17), new THREE.MeshBasicMaterial({ map: yield* backdrop(), fog: false })); bd.position.set(0, 4.2, -13); bd.renderOrder = 10; world.add(bd);
  tods.push((t) => bd.material.color.copy(c3([0x6a6aa4, 0xf2c6b2, 0xf4f1ea], t)));
  scene.background = C(0xd8d0c0); tods.push((t) => scene.background.copy(c3([0x2a2f60, 0xb58f8c, 0xdccdb6], t)));
  const halo = sprite(0xffffff, 11, 0, 3.2, -9, .3); tods.push((t) => { halo.material.color.copy(c3([0x8fa4ff, 0xffd6a4, 0xffffff], t)); halo.material.opacity = n3([.3, .42, .22], t); });
  yield;
  // big soft lights, like a string of bulbs far out of focus
  const disc = canvas(64, 64, (x) => { x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.arc(32, 32, 27, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 2.5; x.stroke(); }, false);
  const n = 30, bp = [], bc = [], cols = [0xffc067, 0xff8a6a, 0xffdf9a, 0x8fc4ff, 0xffa9c4]; for (let i = 0; i < n; i++) { const u = i / (n - 1), x = (u - .5) * 25; bp.push(x, 7.0 - 1.5 * Math.abs(Math.sin(u * Math.PI * 3)) + (R() - .5) * .4, -11 + R()); const c = C(cols[i % 5]); bc.push(c.r, c.g, c.b); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3));
  const bokeh = new THREE.Points(bg, new THREE.PointsMaterial({ map: disc, size: 1.6, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); bokeh.renderOrder = -4; world.add(bokeh);
  let day = .5, lampOn = 1; const lampK = () => { bokeh.material.opacity = n3([1, .7, .35], day) * (.25 + .75 * lampOn); }; tods.push((t) => { day = t; lampK(); });
  const d = new THREE.PointLight(0xffcb8f, 1, 14, 1.6); d.position.set(-3.4, 4.6, 3.6); world.add(d); lamps.push((on) => { d.intensity = 14 * on * n3([1.35, .9, .4], day); lampOn = on; lampK(); });

  // the table
  yield;
  let wx; const wood = noiseTex(1024, (x) => { wx = x; }, 3); { const x = wx, s = 1024, Q = rng(8); for (let b = 0; b < 5; b++) { yield; const y = b * s / 5; x.fillStyle = ['#d9ab78', '#cf9d68', '#ddb180', '#d5a470', '#cb9862'][b]; x.fillRect(0, y, s, s / 5); for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(122,72,36,${.04 + Q() * .1})`; x.lineWidth = .6 + Q() * 2.4; const yy = y + Q() * s / 5; x.beginPath(); for (let k = 0; k <= s; k += 32) x.lineTo(k, yy + Math.sin(k / 150 + i) * 5); x.stroke(); } x.fillStyle = 'rgba(80,44,20,.4)'; x.fillRect(0, y, s, 2.5); x.fillStyle = 'rgba(255,240,210,.3)'; x.fillRect(0, y + 3, s, 2); } } wood.colorSpace = THREE.SRGBColorSpace;
  yield; const tg = new THREE.CircleGeometry(12, 72); { const uv = tg.attributes.uv, p = tg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 15 + .5, p.getY(i) / 15 + .5); }
  const table = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: wood, roughness: .48 })); table.rotation.x = -Math.PI / 2; table.receiveShadow = true; world.add(table);
  world.add(decal(blob, 0xffe3b8, 9, 8, 0, .006, .6, .22, true));
  yield;
  // the felt mat the tree stands on, scalloped and stitched
  const mt = canvas(512, 512, (x, s) => { x.fillStyle = '#fbf1de'; x.fillRect(0, 0, s, s); const ring = (r, w, c, dash) => { x.strokeStyle = c; x.lineWidth = w; x.setLineDash(dash || []); x.beginPath(); x.arc(s / 2, s / 2, r, 0, TAU); x.stroke(); }; ring(226, 5, '#e2574f', [16, 11]); ring(196, 20, '#e2574f'); ring(178, 4, '#fbf1de', [13, 10]); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; x.setLineDash([]); x.save(); x.translate(s / 2 + Math.cos(a) * 150, s / 2 + Math.sin(a) * 150); x.rotate(a + Math.PI / 2); x.fillStyle = i % 2 ? '#3f9f74' : '#f0b540'; x.beginPath(); if (i % 2) { x.moveTo(0, -17); x.lineTo(13, 13); x.lineTo(-13, 13); } else x.arc(0, 0, 10, 0, TAU); x.fill(); x.restore(); } });
  yield; const sh = new THREE.Shape(); for (let i = 0; i <= 240; i++) { const a = i / 240 * TAU, r = 2.15 + .085 * Math.abs(Math.sin(a * 14)); i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(r, 0); }
  const mg = new THREE.ExtrudeGeometry(sh, { depth: .025, bevelEnabled: true, bevelSize: .02, bevelThickness: .015, bevelSegments: 2 }); yield; { const uv = mg.attributes.uv, p = mg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 4.5 + .5, p.getY(i) / 4.5 + .5); }
  yield; const mat = new THREE.Mesh(mg, new THREE.MeshStandardMaterial({ map: mt, roughness: 1, bumpMap: feltTex, bumpScale: 1.2 })); mat.rotation.x = -Math.PI / 2; mat.rotation.z = .15; mat.receiveShadow = true; mat.castShadow = true; world.add(mat);
  world.add(decal(blob, 0x4a2412, 5.6, 5.6, 0, .004, .05, .5));

  // wool, spools, crayons and blocks, all at the back and the sides
  const balls = [[.62, 0xe8615a, -4.7, -2.1], [.48, 0xf6c04c, -3.75, -2.9], [.55, 0x4aa9d8, 4.75, -2.4], [.4, 0xf39ab9, 5.5, -1.3], [.36, 0x8f7ae0, -5.6, -1.2]];
  for (const [r, c, x, z] of balls) { const [t, s, col] = yield* yarn(R, r, c), m = std(col, { roughness: 1 }), m2 = std(C(col).multiplyScalar(.55), { roughness: 1 }); put(t, m, x, r, z, R(), R() * 3); put(s, m2, x, r, z).scale.setScalar(.99); world.add(decal(blob, 0x4a2412, r * 3.2, r * 2.8, x, .008, z, .5)); }
  const spool = (x, z, c, h = .62, r = .24) => { for (const y of [.04, h]) put(new THREE.CylinderGeometry(r, r, .07, 28), std(0xe9c491), x, y, z); const pr = [[r * .55, .07]]; for (let i = 0; i <= 22; i++) pr.push([r * (.8 + .035 * (i % 2)), .08 + i / 22 * (h - .13)]); pr.push([r * .55, h - .04]); put(new THREE.LatheGeometry(pr.map(([a, b]) => new THREE.Vector2(a, b)), 26), std(c, { roughness: .7 }), x, 0, z); world.add(decal(blob, 0x4a2412, r * 3.4, r * 3, x, .009, z, .5)); };
  yield; spool(3.75, -3.1, 0x4fae7c); yield; spool(4.2, -3.7, 0xf08a4b, .8, .28); yield; spool(-4.35, -3.9, 0xef8fb4, .72, .26); yield; spool(3.35, -3.8, 0x7f6bd0, .5, .22);
  // a felt cup with crayons
  yield;
  const cup = new THREE.LatheGeometry([[0, .02], [.4, .02], [.42, .1], [.46, .95], [.5, 1], [.44, 1], [.4, .9], [.38, .12]].map(([a, b]) => new THREE.Vector2(a, b)), 32); put(cup, std(0x5fc0b0), -5.6, 0, -3.3); put(new THREE.CylinderGeometry(.475, .465, .12, 32, 1, true), std(0xfff1da), -5.6, .72, -3.3);
  yield; const stick = new THREE.CylinderGeometry(.085, .085, 1.15, 14), tip = new THREE.ConeGeometry(.085, .22, 14), ring1 = new THREE.CylinderGeometry(.088, .088, .1, 14, 1, true);
  [0xe8615a, 0xf6c04c, 0x4aa9d8, 0x8f7ae0, 0x4fae7c, 0xf08a4b].forEach((c, i) => { const a = i / 6 * TAU, t = new THREE.Group(); put(stick, std(c, { roughness: .45 }), 0, .6, 0, 0, 0, 0, t); put(tip, std(c, { roughness: .45 }), 0, 1.28, 0, 0, 0, 0, t); put(ring1, std(0xfff1da), 0, 1.02, 0, 0, 0, 0, t); t.position.set(-5.6 + Math.cos(a) * .2, .35, -3.3 + Math.sin(a) * .2); t.rotation.set(Math.sin(a) * .22, 0, -Math.cos(a) * .22); g.add(t); });
  yield; const block = new RoundedBoxGeometry(.78, .78, .78, 4, .09); yield;
  [[0xf6c04c, 5.7, -3.5, .3, 0], [0xe8615a, 6.6, -3.3, -.25, 0], [0x4aa9d8, 6.1, -3.4, .1, 1]].forEach(([c, x, z, r, up]) => put(block, std(c, { roughness: .6 }), x, .39 + up * .78, z, 0, r));
  yield;
  // buttons and small felt stars lying flat
  const btn = (x, z, r, c) => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, TAU); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const h = new THREE.Path(); h.absarc(a * r * .25, b * r * .25, r * .11, 0, TAU, true); s.holes.push(h); } put(new THREE.ExtrudeGeometry(s, { depth: .02, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 14 }), std(c, { roughness: .35 }), x, .03, z, -Math.PI / 2, 0, R()); };
  for (const b of [[-4.35, 1.1, .15, 0x4aa9d8], [-4.75, .55, .11, 0xf6c04c], [4.3, .8, .16, 0xe8615a], [4.75, .3, .12, 0x4fae7c], [4.0, -1.2, .1, 0xf39ab9], [-3.3, -1.9, .11, 0x8f7ae0]]) { btn(...b); yield; }
  yield* bakeBit(g); world.add(g); yield;

  // bunting of felt flags in front of the soft room
  const wire = new THREE.CatmullRomCurve3([[-8.4, 6.9], [-5.6, 6.0], [-2.9, 6.55], [0, 6.3], [2.9, 6.55], [5.6, 6.0], [8.4, 6.9]].map(([x, y]) => new THREE.Vector3(x, y, -5.6))), b = new THREE.Group();
  const flag = new THREE.Shape(); flag.moveTo(-.33, 0); flag.lineTo(.33, 0); flag.quadraticCurveTo(.2, -.3, 0, -.72); flag.quadraticCurveTo(-.2, -.3, -.33, 0); const fg = new THREE.ExtrudeGeometry(flag, { depth: .03, bevelSize: .015, bevelThickness: .012, bevelSegments: 1 });
  for (let i = 0; i < 19; i++) { const p = wire.getPointAt((i + .5) / 19), T = wire.getTangentAt((i + .5) / 19); put(fg, std([0xe8615a, 0xfff1da, 0x4fae7c, 0xf6c04c, 0x4aa9d8][i % 5], { roughness: 1 }), p.x, p.y, p.z, 0, 0, Math.atan2(T.y, T.x), b); }
  yield; put(new THREE.TubeGeometry(wire, 90, .025, 6), std(0xfff1da), 0, 0, 0, 0, 0, 0, b); yield; yield* bakeBit(b); world.add(b);
}
