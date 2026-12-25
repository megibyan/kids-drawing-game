import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
const q = new URLSearchParams(location.search), V = q.get('v') || 'a', N = 1024;
const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: false }); r.setSize(N, N); r.setPixelRatio(1); document.body.append(r.domElement);
r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = .82; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
const sc = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .1, 100); cam.position.set(0, .1, 12.6); cam.lookAt(0, 0, 0);
const pm = new T.PMREMGenerator(r); sc.environment = pm.fromScene(new RoomEnvironment(), .04).texture; sc.environmentIntensity = .42;
const key = new T.DirectionalLight(0xfff0d8, 2.5); key.position.set(-3.5, 5, 7); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 9; key.shadow.blurSamples = 24; Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); key.shadow.bias = -.0004; key.shadow.normalBias = .03; sc.add(key);
const rim = new T.DirectionalLight(0x8fb4ff, 2); rim.position.set(5, 2, -2); sc.add(rim);
// background: a painted gradient
const BG = { a: ['#3d6cf0', '#1a2f9c', '#101a63'], b: ['#ff5a52', '#dc2440', '#98102f'], c: ['#fffaf0', '#ffeccd', '#ffd9a0'] }[V];
{ const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), k = g.createRadialGradient(N * .5, N * .42, 30, N * .5, N * .5, N * .78); k.addColorStop(0, BG[0]); k.addColorStop(.55, BG[1]); k.addColorStop(1, BG[2]); g.fillStyle = k; g.fillRect(0, 0, N, N);
  let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fillStyle = V === 'c' ? '#ffffff' : '#ffffff'; for (let i = 0; i < 34; i++) { const x = R() * N, y = R() * N, d = 5 + R() * 11; if (Math.abs(x - N / 2) < 90 + y * .36 && y > 90) continue; g.globalAlpha = .35 + R() * .5; g.beginPath(); g.arc(x, y, d, 0, 7); g.fill(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: t, toneMapped: false })); m.position.z = -3; const h = 2 * Math.tan(12 * Math.PI / 180) * 15.6 * 1.03; m.scale.set(h, h, 1); sc.add(m); }
const mat = (c, o = {}) => new T.MeshPhysicalMaterial({ color: c, roughness: .38, clearcoat: .7, clearcoatRoughness: .25, ...o });
const add = (g, m, x = 0, y = 0, z = 0, p = sc) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const round = (pts, k = .28) => { const s = new T.Shape(), n = pts.length; for (let i = 0; i < n; i++) { const p = new T.Vector2(...pts[i]), a = new T.Vector2(...pts[(i + n - 1) % n]), b = new T.Vector2(...pts[(i + 1) % n]), R = pts[i][2] ?? k, u = p.clone().add(a.sub(p).setLength(Math.min(R, a.length() / 2))), w = p.clone().add(b.sub(p).setLength(Math.min(R, b.length() / 2))); i ? s.lineTo(u.x, u.y) : s.moveTo(u.x, u.y); s.quadraticCurveTo(p.x, p.y, w.x, w.y); } s.closePath(); return s; };
const puff = (sh, d = .3, b = .26) => new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b * .72, bevelSegments: 18, curveSegments: 28 });
const tree = new T.Group(); sc.add(tree);
const greens = ['#078a45', '#0fa653', '#27c268'];
// three fat boughs, the upper ones lying on the lower ones
[[1.62, -1.62, .12], [1.26, -.62, .42], [.86, .34, .72]].forEach(([w, y, z], i) => add(puff(round([[0, 1.32, .3], [w, 0, .34], [w * .36, .12, .5], [0, -.06, .5], [-w * .36, .12, .5], [-w, 0, .34]])), mat(greens[i], { roughness: .5, clearcoat: .45 }), 0, y, z - .4, tree));
add(puff(round([[-.26, 0], [.26, 0], [.22, .7], [-.22, .7]], .1), .2, .12), mat('#8a4b2a'), 0, -2.24, -.35, tree);
// star
const st = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? .31 : .62; st.push([Math.cos(a) * R, Math.sin(a) * R, i % 2 ? .05 : .16]); }
const star = add(puff(round(st), .12, .17), mat('#ffcf1f', { emissive: '#ffb300', emissiveIntensity: .22, roughness: .25 }), 0, 1.93, .62, tree); star.scale.setScalar(.92); star.rotation.z = -.1;
// the crayon line: it winds round the tree from the top and ends at the crayon
const P = (y, s, k) => new T.Vector3(s, y, k), line = new T.CatmullRomCurve3([P(1.22, -.36, .72), P(1.0, .1, 1.12), P(1.12, .52, .8), P(.62, .74, .2), P(.2, .1, -.6), P(.2, -.86, .2), P(.02, -.72, .75), P(-.16, 0, 1.02), P(.06, .84, .78), P(-.4, 1.2, .1), P(-.8, .2, -.7), P(-.86, -1.28, .1), P(-1.06, -1.0, .55), P(-1.24, -.1, .84), P(-1.14, .7, .84), P(-1.02, 1.12, .95)], false, 'centripetal');
const lm = mat(V === 'c' ? '#ff4f6d' : '#ffffff', { roughness: .45, emissive: V === 'c' ? '#ff2a50' : '#fff0d0', emissiveIntensity: .32 });
add(new T.TubeGeometry(line, 420, .085, 18), lm, 0, 0, 0, tree); add(new T.SphereGeometry(.085, 20, 16), lm, ...line.getPoint(0).toArray(), tree);
// baubles
for (const [x, y, z, s, c] of [[-.2, .62, .94, .19, '#ff4358'], [.36, .52, .9, .15, '#ffc21a'], [-.62, -.42, .72, .23, '#3fa2ff'], [.42, -.42, .82, .24, '#ff4358'], [-.1, -.62, .84, .14, '#ffc21a'], [-.96, -1.5, .5, .24, '#ffc21a'], [-.26, -1.56, .6, .22, '#ff6fb5'], [.42, -1.6, .58, .19, '#3fa2ff']]) add(new T.SphereGeometry(s, 48, 32), mat(c, { roughness: .16, clearcoat: 1, clearcoatRoughness: .08 }), x, y, z, tree);
// crayon
const cr = new T.Group(), cc = V === 'b' ? '#ffc21a' : '#ff4358', cl = V === 'b' ? '#ffd98a' : '#ffb3bd';
add(new T.CylinderGeometry(.075, .3, .55, 40), mat('#fff3d6'), 0, -.27, 0, cr).rotation.x = Math.PI; add(new T.SphereGeometry(.09, 24, 18), lm, 0, -.53, 0, cr);
cr.children[0].rotation.x = 0; cr.children[0].scale.y = -1; cr.children[0].material.side = 2;
add(new T.CylinderGeometry(.3, .3, 1.5, 48), mat(cc), 0, .75, 0, cr); for (const y of [.16, 1.2]) add(new T.CylinderGeometry(.308, .308, .1, 48), mat(cl), 0, y, 0, cr); add(new T.SphereGeometry(.3, 40, 20, 0, 7, 0, Math.PI / 2), mat(cc), 0, 1.5, 0, cr).scale.y = .4;
cr.position.set(1.4, -.72, 1.25); cr.rotation.set(-.25, 0, -.62); cr.scale.setScalar(1.0); tree.add(cr);
tree.rotation.y = -.1; tree.scale.setScalar(.92); tree.position.set(-.12, -.02, 0);
r.render(sc, cam); document.title = 'done';
