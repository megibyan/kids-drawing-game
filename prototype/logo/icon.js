// The app icon, drawn with the game's own creatures (creatures.js) in the light of a studio. node logo/icon.mjs renders it; the address says what:
//   ?v=dino|face|paper|uni|star|wake  the idea     &m=light|dark|tint  the version     &n=1024  the size     &r=2  finer drawing, made smaller again
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { readCreature, makeCreature } from '../creatures.js';
import { tidyShape } from '../lab.js';

const q = new URLSearchParams(location.search), V = q.get('v') || 'dino', M = q.get('m') || 'light', N = +(q.get('n') || 1024), R = +(q.get('r') || 2);
Math.random = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(+(q.get('s') || 4)); // the same picture every time
const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
r.setPixelRatio(1); r.setSize(N * R, N * R, false); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 0.95; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.localClippingEnabled = true;
const sc = new T.Scene(), cam = new T.PerspectiveCamera(20, 1, 0.1, 100);
sc.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; sc.environmentIntensity = 0.55;
const key = new T.DirectionalLight(0xfff2dc, 2.7); key.position.set(-3, 5, 6); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.radius = 16; key.shadow.normalBias = 0.02; key.shadow.bias = -0.0004;
Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 20 }); sc.add(key);
const rim = new T.DirectionalLight(0xbfd4ff, 2.2); rim.position.set(4, 3, -3); sc.add(rim, new T.HemisphereLight(0xffffff, 0xffc9a0, 0.5));

// ---------------------------------------------------------------- helpers
const rnd = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(11);
const smooth = (p, n = 90, shut = true) => new T.CatmullRomCurve3(p.map(([x, y]) => new T.Vector3(x, y, 0)), shut, 'centripetal').getSpacedPoints(n).map((v) => [v.x, v.y]);
function paint(base, draw) { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 1024, 1024); g.translate(512, 512); g.scale(1024 / 2.3, -1024 / 2.3); if (draw) draw(g); return c; } // in the units of the drawing
const spot = (g, x, y, a, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, a * 0.9, 0.3, 0, 7); g.fill(); };
/** A living creature from a child's outline. mine: the units of the drawing -> the scene. */
function living(outline, o) {
  const pts = tidyShape(outline, 0.05), plan = readCreature(pts, null, o.map, { view: o.view || null });
  const c = makeCreature(plan, { kind: o.kind, size: o.size || 1, texture: o.map, calm: true, shadow: false, face: o.face, parts: o.parts });
  c.object.updateMatrixWorld(true); c.place(0, 0, o.turn ?? 0); if (o.pose) c.pose(o.pose);
  for (let i = 0; i < 40; i++) c.update(1 / 30, { bounds: { x0: -0.01, x1: 0.01, z0: -0.01, z1: 0.01 }, night: 0, viewer: { x: 0, y: 1, z: 9 }, finger: o.look || null });
  sc.add(c.object); return { c, plan, pts };
}
// a fat wax crayon line: round, a little uneven, with the grain of paper
const grain = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = 150 + rnd() * 105; d.data.set([v, v, v, 255], i); } g.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(24, 2); return t; })();
function crayon(points, w, col, { shut = false, n = 500, z = null, glow = 0 } = {}) {
  const P = points.map((p) => new T.Vector3(p[0], p[1], p[2] || 0)), line = new T.CatmullRomCurve3(P, shut, 'centripetal'), g = new T.TubeGeometry(line, n, w, 20, shut), a = g.attributes.position;
  for (let i = 0; i <= n; i++) { const c = line.getPointAt((i % (n + (shut ? 0 : 1))) / n), k = 1 + 0.07 * Math.sin(i * 0.11) + 0.05 * Math.sin(i * 0.047 + 2); for (let j = 0; j <= 20; j++) { const m = i * 21 + j; a.setXYZ(m, c.x + (a.getX(m) - c.x) * k, c.y + (a.getY(m) - c.y) * k, c.z + (a.getZ(m) - c.z) * k); } }
  g.computeVertexNormals();
  const m = new T.MeshStandardMaterial({ color: col, roughness: 0.62, bumpMap: grain, bumpScale: 5, emissive: col, emissiveIntensity: glow }), o = new T.Group(), add = (q) => { const e = new T.Mesh(q, m); e.castShadow = e.receiveShadow = true; o.add(e); return e; };
  add(g); if (!shut) for (const t of [0, 1]) add(new T.SphereGeometry(w * 1.02, 24, 18)).position.copy(line.getPoint(t));
  if (z !== null) o.position.z = z; sc.add(o); return { o, m, line };
}
/** The ground of the picture: a soft light behind the hero. Dark and tinted versions have none, the system puts its own behind. */
function ground(a, b, c, y = 0.45) {
  if (M !== 'light') return; const e = document.createElement('canvas'); e.width = e.height = 1024; const g = e.getContext('2d'), k = g.createRadialGradient(512, 1024 * y, 20, 512, 512, 800); k.addColorStop(0, a); k.addColorStop(0.5, b); k.addColorStop(1, c); g.fillStyle = k; g.fillRect(0, 0, 1024, 1024);
  const t = new T.CanvasTexture(e); t.colorSpace = T.SRGBColorSpace; sc.background = t;
}
const wall = (z, k = 0.22, col = 0x000000) => { if (M !== 'light') return; const f = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ opacity: k, color: col })); f.position.z = z; f.receiveShadow = true; sc.add(f); };
const look = (x, y, d, fromX = 0, fromY = 0) => { cam.position.set(x + fromX, y + fromY, d); cam.lookAt(x, y, 0); };
const each = (o, f) => o.traverse((e) => { if (e.isMesh) f(e); });

/** Only the part right of a wavy border is there yet: colour that has just run into the line. */
const pour = (o, k) => each(o, (e) => { if (!e.isSkinnedMesh) return; const m = e.material, was = m.onBeforeCompile; m.side = T.DoubleSide; m.onBeforeCompile = (s, ...a) => { was.call(m, s, ...a); s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', `if (vFur.x + .35 * vFur.y + .035 * sin(vFur.y * 17.) < ${k.toFixed(3)} || vFur.y < .37 && vFur.x < .005) discard;\n#include <clipping_planes_fragment>`); }; m.customProgramCacheKey = () => 'icon-pour'; e.castShadow = true; });

// ---------------------------------------------------------------- outlines, as children draw them
const LONG = smooth([[-0.98, -0.02], [-0.72, 0.02], [-0.5, 0.2], [-0.2, 0.3], [0.08, 0.24], [0.22, 0.45], [0.26, 0.72], [0.36, 0.95], [0.62, 1.0], [0.86, 0.9], [0.95, 0.7], [0.82, 0.55], [0.62, 0.52], [0.56, 0.3], [0.52, 0], [0.44, -0.24], [0.42, -0.68], [0.18, -0.7], [0.12, -0.36], [-0.2, -0.36], [-0.26, -0.7], [-0.52, -0.68], [-0.54, -0.28], [-0.7, -0.14]], 130);
const BABY = smooth([[-0.98, 0.1], [-0.86, 0.24], [-0.68, 0.2], [-0.52, 0.14], [-0.3, 0.2], [-0.06, 0.18], [0.04, 0.34], [0.02, 0.62], [0.12, 0.9], [0.42, 1.04], [0.76, 0.98], [0.97, 0.74], [0.92, 0.48], [0.68, 0.34], [0.5, 0.28], [0.48, 0.04], [0.42, -0.24], [0.42, -0.66], [0.12, -0.68], [0.06, -0.38], [-0.16, -0.38], [-0.21, -0.5], [-0.27, -0.66], [-0.4, -0.7], [-0.53, -0.62], [-0.58, -0.3], [-0.74, -0.14], [-0.94, -0.06]], 170);
const STAR = smooth(Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? 0.52 : 0.95 + 0.05 * Math.sin(i * 3); return [Math.cos(a) * k, Math.sin(a) * k]; }), 120);
const BLOB = smooth([[-0.62, -0.75], [-0.85, -0.3], [-0.8, 0.2], [-0.82, 0.72], [-0.66, 0.95], [-0.45, 0.62], [0, 0.56], [0.45, 0.62], [0.68, 0.93], [0.82, 0.7], [0.8, 0.2], [0.86, -0.3], [0.62, -0.75], [0, -0.85]], 120);
const PONY = smooth([[-0.82, 0.16], [-0.6, 0.24], [-0.2, 0.2], [0.1, 0.24], [0.22, 0.52], [0.34, 0.86], [0.46, 0.98], [0.56, 0.84], [0.86, 0.62], [0.88, 0.44], [0.7, 0.38], [0.56, 0.36], [0.5, 0.06], [0.46, -0.28], [0.44, -0.8], [0.22, -0.8], [0.18, -0.34], [-0.34, -0.34], [-0.4, -0.8], [-0.62, -0.8], [-0.64, -0.2], [-0.8, -0.05]], 130);

// ---------------------------------------------------------------- the ideas
const IDEAS = {
  // the line that a child draws is a dinosaur by the time it reaches the head
  dino() {
    const [bg, line, base, dots, shade] = { a: [['#ffe36b', '#ffc527', '#ff9d1c'], '#2b46d8', '#22b893', '#a4f26a', 0x8a3a00], b: [['#5a7bff', '#3447dc', '#1f2399'], '#ffffff', '#ffb91f', '#ff7a2e', 0x02001e], c: [['#ff8f7d', '#ff5a66', '#d42c58'], '#ffffff', '#1fbfa5', '#ffe14a', 0x5a0018], d: [['#a98bff', '#7a4df0', '#4a24b8'], '#ffffff', '#3ccf7a', '#ffe14a', 0x18004a] }[q.get('c') || 'c'];
    ground(...bg); wall(-0.7, 0.16, shade);
    const map = paint(base, (g) => { for (const [x, y, a] of [[0.2, 0.06, 0.1], [0.22, 0.36, 0.075], [0.08, -0.2, 0.07], [0.14, 0.66, 0.075], [0.3, 0.88, 0.055], [0.28, -0.5, 0.065], [-0.12, 0.14, 0.085]]) spot(g, x, y, a, dots); });
    const { c, pts } = living(BABY, { kind: 'dino', map, pose: 'draw' }), y0 = Math.min(...pts.map((p) => p[1])), dx = off(c, pts), at = 0.05, mid = new T.Vector3();
    each(c.object, (e) => { if (!e.isSkinnedMesh && new T.Box3().setFromObject(e).getCenter(mid).z < 0) e.visible = false; }); // no corner of the far mouth beside the nose
    pour(c.object, at); const l = order(pts.filter((p) => p[0] + dx + 0.35 * (p[1] - y0) < 0.18)).map(([x, y]) => [x + dx, y - y0]), [e, f] = [l[0], l[l.length - 1]]; // the open side of the drawing
    const up = e[1] > f[1] ? [e, f] : [f, e], into = (p) => (p === up[0] ? [p[0] + 0.12, p[1] - 0.16] : [p[0] + 0.12, p[1] + 0.1]);
    crayon([into(e), ...l.filter((_, i) => i % 3 === 0 || i === l.length - 1), into(f)], 0.076, line, { glow: 0.2, z: 0.05 });
    look(0.0, 0.86, 6.2, 0.75, 0.25);
  },
  face() {
    ground('#ff9a86', '#ff5f6d', '#d92f5d'); wall(-0.8, 0.2, 0x700020);
    const map = paint('#ffd23d', (g) => { spot(g, -0.5, -0.25, 0.13, '#ff9d5c'); spot(g, 0.5, -0.25, 0.13, '#ff9d5c'); });
    living(BLOB, { kind: 'pet', map, view: 'front', turn: Math.PI / 2, look: { x: 0, y: 1.6, z: 3 } });
    crayon([[-0.42, 1.45], [-0.3, 1.85], [-0.06, 1.5], [0.1, 1.95], [0.3, 1.5], [0.46, 1.8], [0.5, 1.45]], 0.07, '#ffffff', { glow: 0.25, z: 0 });
    look(0, 1.08, 6.6, 0, 0.1);
  },
  // it steps out of the sheet and leaves its line behind
  paper() {
    ground('#a98bff', '#7a4df0', '#4a24b8'); wall(-1.2, 0.25, 0x18004a);
    const map = paint('#ff8a3d', (g) => { for (const x of [-0.55, -0.3, -0.05]) { g.fillStyle = '#c9501a'; g.fillRect(x, -0.1, 0.09, 0.6); } });
    const s = new T.Mesh(new T.BoxGeometry(2.3, 2.2, 0.05), new T.MeshStandardMaterial({ color: 0xfffdf4, roughness: 0.9 })); s.position.set(-0.45, 1.05, -0.5); s.rotation.set(-0.06, 0.12, 0.07); s.castShadow = s.receiveShadow = true; sc.add(s);
    const { c, pts } = living(LONG, { kind: 'dino', map, turn: 0.75, size: 0.85 }), y0 = Math.min(...pts.map((p) => p[1])); c.object.position.set(0.28, 0, 0.3);
    crayon(pts.map(([x, y]) => [x - 0.5, (y - y0) * 1 + 0.2]), 0.04, '#2b46d8', { shut: true, z: -0.44 });
    look(-0.02, 0.98, 7.2, 0.3, 0.2);
  },
  // the mane is what the crayons are drawing
  uni() {
    ground('#8fe3ff', '#3fb4ff', '#1f6fe0'); wall(-0.7, 0.18, 0x00306a);
    living(PONY, { kind: 'unicorn', map: paint('#fffdfa'), turn: 0.5, parts: [{ type: 'horn', points: [[0.44, 0.9], [0.62, 1.45], [0.66, 0.84]], color: '#ffc21a' }] });
    ['#ff4f7b', '#ff9a2e', '#ffd92e', '#39c46a', '#7a5cf0'].forEach((c, i) => crayon([[0.34 - i * 0.05, 1.78 - i * 0.16], [0.0 - i * 0.04, 1.86 - i * 0.16], [-0.45 - i * 0.02, 1.6 - i * 0.145], [-0.9, 1.68 - i * 0.145], [-1.7, 1.95 - i * 0.15]], 0.075, c, { z: 0.12 }));
    look(0.0, 1.12, 7.2, 0.3, 0.2);
  },
  star() {
    ground('#4f6bff', '#2b2fb8', '#171464'); wall(-0.6, 0.35, 0x02001e);
    living(STAR, { kind: 'pet', map: paint('#ffcf2b', (g) => { spot(g, -0.36, -0.12, 0.1, '#ff9a5a'); spot(g, 0.36, -0.12, 0.1, '#ff9a5a'); }), view: 'front', turn: Math.PI / 2 });
    crayon([[-0.1, 0.05, -0.2], [-0.8, -0.05, -0.1], [-1.15, 0.45, 0], [-0.75, 0.75, 0.05], [-0.65, 0.3, 0.1], [-1.5, 0.05, 0.1]], 0.06, '#ff7fbf', { glow: 0.3 });
    look(0, 0.95, 6.8, 0, 0.2);
  },
  // a scribble opens its eyes
  wake() {
    const [bg, line, lid, shade] = { c: [['#ff8f7d', '#ff5a66', '#d42c58'], '#ffffff', '#ffd9d2', 0x5a0018], t: [['#ff8f7d', '#ff5a66', '#d42c58'], '#1fbfa5', '#17a08a', 0x5a0018], y: [['#5a7bff', '#3447dc', '#1f2399'], '#ffd02e', '#f0a81c', 0x02001e] }[q.get('c') || 'c'];
    ground(...bg); wall(-0.9, 0.2, shade);
    const p = [[-1.3, -0.62, 0.1], [-1.12, -0.86, 0.1], [-0.8, -0.9, 0.1]], n = 78; // the tail of the line, then round and round as a child scribbles
    for (let i = 0; i < n; i++) { const t = i / n, a = -2.0 + i * 0.62, k = 0.94 - 0.5 * Math.abs(Math.sin(t * 9.5)) * (i % 2 ? 1 : 0.86); p.push([Math.cos(a) * k * 1.08 + 0.05 * Math.sin(i * 0.37), Math.sin(a) * k + 0.05 * Math.cos(i * 0.53), 0.16 * Math.sin(i * 1.1) + 0.3 * (0.94 - k)]); }
    p.push([0.5, 0.95, 0.1], [0.78, 1.22, 0.1], [1.0, 1.02, 0.1], [0.84, 0.88, 0.12]);
    const back = new T.Mesh(new T.SphereGeometry(0.86, 64, 48), new T.MeshStandardMaterial({ color: lid, roughness: 0.8 })); back.scale.set(1.08, 1, 0.16); back.position.z = -0.1; back.castShadow = back.receiveShadow = true; sc.add(back);
    crayon(p, 0.062, line, { n: 2600, glow: line === '#ffffff' ? 0.12 : 0.05 });
    const mat = (c, o = {}) => new T.MeshPhysicalMaterial({ color: c, roughness: 0.25, clearcoat: 0.8, ...o }), ball = (r0, m, x, y, z, to = sc, flat = 1) => { const e = new T.Mesh(new T.SphereGeometry(r0, 64, 48), m); e.position.set(x, y, z); e.scale.z = flat; e.castShadow = e.receiveShadow = true; to.add(e); return e; };
    for (const [s, open] of [[-1, 1.2], [1, 1.02]]) {
      const e = new T.Group(); e.position.set(s * 0.36, 0.1, 0.62); sc.add(e); ball(0.34, mat('#ffffff'), 0, 0, 0, e, 0.7);
      ball(0.215, mat('#a3611a'), -s * 0.03 + 0.03, 0.02, 0.125, e, 0.62); ball(0.165, mat('#120c1c'), -s * 0.03 + 0.03, 0.02, 0.17, e, 0.62); const b = new T.MeshBasicMaterial({ color: 0xffffff }); ball(0.055, b, -0.05, 0.1, 0.262, e, 0.5); ball(0.025, b, 0.09, -0.05, 0.268, e, 0.5);
      const cap = new T.Mesh(new T.SphereGeometry(0.365, 64, 32, 0, 7, 0, Math.PI * 0.5), new T.MeshStandardMaterial({ color: lid, roughness: 0.6, side: T.DoubleSide })); cap.scale.z = 0.86; cap.rotation.x = -open; cap.castShadow = true; e.add(cap);
    }
    crayon([[-0.3, -0.34, 0.66], [-0.16, -0.5, 0.72], [0.02, -0.55, 0.74], [0.2, -0.49, 0.72], [0.33, -0.32, 0.66]], 0.042, '#2a1020');
    look(0.0, 0.1, 7.6, 0.2, 0.1);
  },
};
/** Where the drawing's own middle lies in the scene. */
function off(c, pts) { let m = null; each(c.object, (e) => { if (e.isSkinnedMesh && !m) m = e; }); return m.boundingBox.min.x - Math.min(...pts.map((p) => p[0])); }
/** The points of an outline without a piece: begin after the gap. */
function order(l) { let k = 0, best = 0; for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d > best) { best = d; k = i + 1; } } return [...l.slice(k), ...l.slice(0, k)]; }
Object.assign(globalThis, { IDEAS });

IDEAS[V]();
r.render(sc, cam);
// smaller again: a clean edge at every size
const out = document.createElement('canvas'); out.width = out.height = N; const g = out.getContext('2d'); g.imageSmoothingQuality = 'high'; if (M === 'tint') { g.fillRect(0, 0, N, N); g.filter = 'grayscale(1) brightness(1.15) contrast(1.1)'; } g.drawImage(r.domElement, 0, 0, N, N);
document.body.style.cssText = 'margin:0;background:' + (M === 'light' ? '#fff' : 'transparent'); out.style.display = 'block'; document.body.replaceChildren(out); window.OUT = out; document.title = 'done';
