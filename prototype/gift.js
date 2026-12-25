// Presents: a 3D parcel wrapped in the child's own drawing (createGift), and the table where the paper is drawn (openWrapper).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { shell, button, penRow, sounds, svg, crayon, dab, bow, toyPic, drawLine, drawFill, PENS, ICON } from './card.js';

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const span = (t, a, b) => clamp((t - a) / (b - a));
const bump = (t, a, b) => { const u = span(t, a, b); return Math.sin(u * Math.PI); };
const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const canvasOf = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ================================================================ the 3D present
// Sizes are shares of `size`. `face` is how wide one sheet of paper lies on a side, so the drawing is never stretched.
const FORMS = { box: { w: 1, h: .94, face: 1 }, tall: { w: .74, h: 1.1, face: .74 }, round: { w: 1, h: .8, face: Math.PI / 3 } };
const PX = 1024, WALL = .014, SKIRT = .2, OVER = .022, RIB = .115;
const OPEN = 2.4, REVEAL = 1.3, SHUT = 1.5, CALM = 1.2, CALM_REVEAL = .6;

// One texture holds every paper part: a side, the lid, the inside and the tag.
const AT = { top: [512, 0, 512, 512], inner: [512, 512, 512, 256], tag: [4, 800, 250, 166], string: [300, 860, 8, 8] };
function paintAtlas(c, paper, form, ribbon) {
  { const [a, b, d] = [1, 3, 5].map((i) => parseInt(ribbon.slice(i, i + 2), 16)); if (a * .3 + b * .59 + d * .11 > 205) ribbon = '#e8304a'; } // pale ink would not show on the tag
  const g = c.getContext('2d'), fh = Math.round(512 * form.h / form.face), R = rng(4); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, PX, PX);
  const lay = (x, y, w, h, cy) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = '#fff'; g.fillRect(x, y, w, h); for (let j = -1; j < 2; j++) g.drawImage(paper, x, y + cy + j * 512, 512, 512); g.restore(); };
  lay(0, 0, 512, fh + 6, (fh - 512) / 2); lay(512, 0, 512, 512, 0);
  // folds: light on the ridge, shade beside it
  const crease = (x0, y0, x1, y1, a) => { for (const [o, col] of [[-2.500, `rgba(255,255,255,${a})`], [1.500, `rgba(30,15,50,${a * .75})`]]) { g.strokeStyle = col; g.lineWidth = 2.200; g.beginPath(); g.moveTo(x0, y0 + o); g.lineTo(x1, y1 + o); g.stroke(); } };
  const shade = (x, y, w, h, x0, y0, x1, y1, a) => { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, `rgba(35,15,50,${a})`); q.addColorStop(1, 'rgba(35,15,50,0)'); g.fillStyle = q; g.fillRect(x, y, w, h); };
  const rim = fh * SKIRT / form.h; shade(0, rim, 512, 34, 0, rim, 0, rim + 34, .42); shade(0, fh - 60, 512, 66, 0, fh, 0, fh - 60, .2);
  if (form !== FORMS.round) { // the paper is folded into a point at the bottom of each side
    const py = fh - 150; g.save(); g.beginPath(); g.moveTo(0, fh); g.lineTo(256, py); g.lineTo(512, fh); g.closePath(); g.clip(); const q = g.createLinearGradient(0, py, 0, fh); q.addColorStop(0, 'rgba(255,255,255,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, py, 512, 160); g.restore(); crease(0, fh, 256, py, .34); crease(256, py, 512, fh, .34);
    for (const x of [0, 512]) { g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x ? 509 : 0, 0, 3, fh); shade(x ? 484 : 3, 0, 25, fh, x ? 509 : 3, 0, x ? 484 : 28, 0, .13); }
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 5; g.strokeRect(514, 2, 508, 508);
  } else shade(0, 0, 14, fh, 0, 0, 14, 0, .16);
  const [ix, iy, iw, ih] = AT.inner; g.fillStyle = '#fff3d9'; g.fillRect(ix, iy, iw, ih); for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(190,140,80,${R() * .12})`; g.fillRect(ix + R() * iw, iy + R() * ih, 3 + R() * 9, 1.500); }
  g.fillStyle = ribbon; g.globalAlpha = .3; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(ix + (i + (j % 2 ? .75 : .25)) * iw / 9, iy + (j + .5) * ih / 9, 9 / form.w, 4.500 / form.h, 0, 0, TAU); g.fill(); } g.globalAlpha = 1;
  g.fillStyle = '#c9a15e'; g.fillRect(290, 850, 30, 30);
  const [tx, ty, tw, th] = AT.tag; g.fillStyle = '#fffaf0'; g.fillRect(tx - 4, ty - 4, tw + 8, th + 8); g.strokeStyle = ribbon; g.lineWidth = 7; g.beginPath(); g.roundRect(tx + 12, ty + 12, tw - 24, th - 24, 14); g.stroke(); g.fillStyle = ribbon; g.beginPath(); const hx = tx + tw * .56, hy = ty + th * .4; g.moveTo(hx, hy + 46); g.bezierCurveTo(hx - 74, hy - 2, hx - 36, hy - 46, hx, hy - 12); g.bezierCurveTo(hx + 36, hy - 46, hx + 74, hy - 2, hx, hy + 46); g.fill(); g.fillStyle = '#8a6a3a'; g.beginPath(); g.arc(tx + 34, ty + th / 2, 9, 0, TAU); g.fill();
}
const inRect = ([x, y, w, h], u, v) => [(x + 2 + u * (w - 4)) / PX, 1 - (y + 2 + (1 - v) * (h - 4)) / PX];

// A small bag of triangles; `spot` places the next vertices.
function soup() {
  const P = [], N = [], U = [], I = [];
  return { quad(p, n, u) { const k = P.length / 3; for (let i = 0; i < 4; i++) { P.push(...p[i]); N.push(...(Array.isArray(n[0]) ? n[i] : n)); U.push(...u[i]); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); },
    add(geo, m) { const k = P.length / 3, q = geo.attributes, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m); for (let i = 0; i < q.position.count; i++) { v.fromBufferAttribute(q.position, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(q.normal, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); U.push(q.uv.getX(i), q.uv.getY(i)); } if (geo.index) for (const i of geo.index.array) I.push(i + k); else for (let i = 0; i < q.position.count; i++) I.push(i + k); },
    done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; } };
}
// One wall, standing on its hinge: x along the wall, y up, z out. A round present has six curved walls, two to a sheet of paper.
function wallGeo(form, fh, part = 0) {
  const s = soup(), { w, h } = form, F = [0, 0, 512, fh], round = form === FORMS.round, n = round ? 10 : 1, R = w / 2, half = TAU / 12;
  const at = (u, y, d) => { if (!round) return [(u - .5) * (w - d * 2), y, -d]; const a = (u - .5) * half * 2; return [Math.sin(a) * (R - d), y, Math.cos(a) * (R - d) - R]; }, out = (u, k) => { if (!round) return [0, 0, k]; const a = (u - .5) * half * 2; return [Math.sin(a) * k, 0, Math.cos(a) * k]; };
  for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, ua = a, ub = b, H = h - .004;
    const U = (u, v) => inRect(F, round ? (u + part) / 2 : u, v), J = (u, v) => inRect(AT.inner, u, v);
    s.quad([at(a, 0, 0), at(b, 0, 0), at(b, H, 0), at(a, H, 0)], [out(a, 1), out(b, 1), out(b, 1), out(a, 1)], [U(ua, 0), U(ub, 0), U(ub, 1), U(ua, 1)]);
    s.quad([at(b, 0, WALL), at(a, 0, WALL), at(a, H, WALL), at(b, H, WALL)], [out(b, -1), out(a, -1), out(a, -1), out(b, -1)], [J(ub, 0), J(ua, 0), J(ua, 1), J(ub, 1)]);
    s.quad([at(a, H, 0), at(b, H, 0), at(b, H, WALL), at(a, H, WALL)], [0, 1, 0], [J(ua, .9), J(ub, .9), J(ub, 1), J(ua, 1)]); }
  for (const e of [0, 1]) { const k = e ? 1 : -1, p = [at(e, 0, WALL), at(e, 0, 0), at(e, h - .004, 0), at(e, h - .004, WALL)]; s.quad(e ? [p[1], p[0], p[3], p[2]] : p, [k, 0, 0], [inRect(AT.inner, 0, 0), inRect(AT.inner, .1, 0), inRect(AT.inner, .1, 1), inRect(AT.inner, 0, 1)]); }
  return s.done();
}
function lidGeo(form, fh, off) { // around its own middle; the skirt goes on with the pattern of the side below it
  const s = soup(), { w, h } = form, W = w + OVER * 2, top = h + WALL, tall = SKIRT + WALL, y0 = h - SKIRT, mid = y0 + tall / 2, F = [0, 0, 512, fh], side = (u, y) => inRect(F, clamp(u), clamp(y / h)), over = (x, z) => inRect(AT.top, clamp(x / W + .5), clamp(.5 - z / W));
  if (form !== FORMS.round) {
    const g = new RoundedBoxGeometry(W, tall, W, 3, .02), p = g.attributes.position, uv = g.attributes.uv, per = p.count / 6, keep = [];
    for (let f = 0; f < 6; f++) for (let i = f * per; i < (f + 1) * per; i++) { const x = p.getX(i), y = p.getY(i) + mid, z = p.getZ(i); uv.setXY(i, ...(f === 2 ? over(x, z) : f === 0 ? side(.5 - z / W, y) : f === 1 ? side(.5 + z / W, y) : f === 4 ? side(.5 + x / W, y) : side(.5 - x / W, y))); if (f !== 3) keep.push(i); }
    g.setIndex(keep); s.add(g, new THREE.Matrix4()); g.dispose(); const a = W / 2 - .02, b = -tall / 2, t = tall / 2 - .02, J = [inRect(AT.inner, 0, 0), inRect(AT.inner, 1, 0), inRect(AT.inner, 1, 1), inRect(AT.inner, 0, 1)];
    s.quad([[-a, t, -a], [a, t, -a], [a, t, a], [-a, t, a]], [0, -1, 0], J); for (let k = 0; k < 4; k++) { const c = Math.cos(k * Math.PI / 2), d = Math.sin(k * Math.PI / 2), r = (x, y, z) => [x * c + z * d, y, z * c - x * d]; s.quad([r(a, b, a), r(-a, b, a), r(-a, t, a), r(a, t, a)], [-d, 0, -c], J); }
  } else {
    const n = 48, R = W / 2, r = .022, prof = [[0, tall / 2, 0], [R - r, tall / 2, 0], [R - r * .3, tall / 2 - r * .3, .8], [R, tall / 2 - r, Math.PI / 2], [R, -tall / 2, Math.PI / 2]];
    for (let i = 0; i < n; i++) { const A = i / n * TAU, B = (i + 1) / n * TAU, pt = ([q, y], a) => [Math.sin(a) * q, y, Math.cos(a) * q], nn = ([, , t], a) => [Math.sin(a) * Math.sin(t), Math.cos(t), Math.cos(a) * Math.sin(t)];
      for (let k = 0; k < 4; k++) { const c = prof[k], d = prof[k + 1], uvOf = (q, a) => { if (k < 3) { const [x, , z] = pt(q, a); return over(x, z); } const u = i / n * 3 + .5, v = (i + (a === B ? 1 : 0)) / n * 3 + .5; return side(v - Math.floor(u + 1e-6), q[1] + mid); };
        s.quad([pt(d, A), pt(d, B), pt(c, B), pt(c, A)], [nn(d, A), nn(d, B), nn(c, B), nn(c, A)], [uvOf(d, A), uvOf(d, B), uvOf(c, B), uvOf(c, A)]); }
      const J = (u, v) => inRect(AT.inner, u, v), q = R - .014, t = tall / 2 - .016; s.quad([pt([q, -tall / 2], B), pt([q, -tall / 2], A), pt([q, t], A), pt([q, t], B)], [[-Math.sin(B), 0, -Math.cos(B)], [-Math.sin(A), 0, -Math.cos(A)], [-Math.sin(A), 0, -Math.cos(A)], [-Math.sin(B), 0, -Math.cos(B)]], [J(.2, 0), J(.3, 0), J(.3, 1), J(.2, 1)]); s.quad([pt([q, t], A), [0, t, 0], [0, t, 0], pt([q, t], B)], [0, -1, 0], [J(.5, .5), J(.6, .5), J(.6, .6), J(.5, .6)]); }
  }
  // the tag hangs from the bow over the front edge
  const tag = new THREE.BoxGeometry(.235, .155, .01), tuv = tag.attributes.uv; for (let i = 0; i < tuv.count; i++) tuv.setXY(i, ...(i >= 16 && i < 20 ? inRect(AT.tag, tuv.getX(i), tuv.getY(i)) : inRect(AT.tag, .01, .01)));
  const tx = form === FORMS.round ? .16 : off ? off + .15 : w * .27, rim = (x) => (form === FORMS.round ? Math.sqrt((W / 2) ** 2 - x * x) : W / 2), yaw = form === FORMS.round ? Math.asin(tx / (W / 2)) : .1, m = new THREE.Matrix4().compose(new THREE.Vector3(tx, tall / 2 - .13, rim(tx) + .024), new THREE.Quaternion().setFromEuler(new THREE.Euler(-.12, yaw, -.3)), new THREE.Vector3(1, 1, 1)); s.add(tag, m); tag.dispose();
  const hole = new THREE.Vector3(-.09, 0, .008).applyMatrix4(m), ex = tx * .6 + off * .4, ST = [0, 1, 2, 3].map(() => inRect(AT.string, .5, .5)), cord = (a, b) => { const d = .006; s.quad([[a[0] - d, a[1], a[2] + .002], [a[0] + d, a[1], a[2] + .002], [b[0] + d, b[1], b[2] + .002], [b[0] - d, b[1], b[2] + .002]], [0, .7, .7], ST); }; cord([hole.x, hole.y, hole.z], [ex, tall / 2 + .004, rim(ex) + .004]); cord([ex, tall / 2 + .004, rim(ex) + .004], [off + .02, tall / 2 + .05, .04 - off]);
  const g = s.done(); g.userData.mid = mid; return g;
}

let satin = null, glowMap = null, rayMap = null; // shared by all presents, made once
function sharedMaps() {
  if (satin) return; const c = canvasOf(64, 16), g = c.getContext('2d'); g.fillStyle = '#f7f7f7'; g.fillRect(0, 0, 64, 16); g.fillStyle = '#fff'; g.fillRect(4, 0, 4, 16); g.fillRect(56, 0, 4, 16); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, 3, 16); g.fillRect(61, 0, 3, 16); g.fillRect(9, 0, 1.500, 16); g.fillRect(53.500, 0, 1.500, 16);
  satin = new THREE.CanvasTexture(c); satin.colorSpace = THREE.SRGBColorSpace; satin.wrapT = THREE.RepeatWrapping; satin.anisotropy = 4;
  const d = canvasOf(128), x = d.getContext('2d'), q = x.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(255,255,255,.55)'); q.addColorStop(.6, 'rgba(255,255,255,.13)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); glowMap = new THREE.CanvasTexture(d);
  const e = new Uint8Array(256 * 4); for (let i = 0; i < 256; i++) e.set([i, i, i, 255], i * 4); rayMap = new THREE.DataTexture(e, 256, 1); rayMap.minFilter = rayMap.magFilter = THREE.LinearFilter; rayMap.needsUpdate = true;
}

// What a sheet of paper looks like, read once: is it one big picture or a pattern that repeats (a picture gets its ribbon to one
// side, so that the ribbon does not cross a face), and its strongest colours, for the confetti.
const looks = new WeakMap();
function lookOf(paper) {
  const had = looks.get(paper); if (had) return had;
  const c = canvasOf(56, 32), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(paper, 0, 0, 32, 32); g.imageSmoothingEnabled = false; g.drawImage(paper, 32, 0, 24, 24); const d = g.getImageData(0, 0, 56, 32).data; let sum = 0; for (let y = 0; y < 32; y++) for (let x = 0; x < 16; x++) for (let k = 0; k < 3; k++) sum += Math.abs(d[(y * 56 + x) * 4 + k] - d[(y * 56 + x + 16) * 4 + k]);
  const bins = new Map(); for (let y = 0; y < 24; y++) for (let x = 32; x < 56; x++) { const i = (y * 56 + x) * 4, hi = Math.max(d[i], d[i + 1], d[i + 2]), lo = Math.min(d[i], d[i + 1], d[i + 2]), k = (d[i] >> 6) * 16 + (d[i + 1] >> 6) * 4 + (d[i + 2] >> 6), e = bins.get(k) || [0, 0, 0, 0, 0]; e[0] += d[i]; e[1] += d[i + 1]; e[2] += d[i + 2]; e[3]++; e[4] += .15 + (hi - lo) / 255; bins.set(k, e); }
  const cols = [...bins.values()].sort((a, b) => b[4] - a[4]).slice(0, 6).filter((e) => e[3] > 2).map((e) => new THREE.Color().setRGB(e[0] / e[3] / 255, e[1] / e[3] / 255, e[2] / e[3] / 255, THREE.SRGBColorSpace)), out = { picture: sum / (32 * 16 * 3) > 5, cols }; looks.set(paper, out); return out;
}
function coloursOf(paper, ribbon) { const out = [...lookOf(paper).cols, new THREE.Color(ribbon)]; if (out.length < 3) out.push(new THREE.Color('#ffd257'), new THREE.Color('#ffffff')); return out; }

// The paper shapes are the same for every present of one form: cut once, used by all
const cuts = new Map(); let standing = 0; // presents that use them now
function letGo() { for (const c of cuts.values()) for (const g of [...c.walls, c.shut, c.lid, c.floor]) g.dispose(); for (const t of [satin, glowMap, rayMap]) if (t) t.dispose(); } // the copies on the graphics chip; the shapes themselves stay
function cutOf(shape, form, off) {
  const key = `${shape}/${off}`; if (cuts.has(key)) return cuts.get(key);
  const { w, h } = form, round = form === FORMS.round, fh = Math.round(512 * h / form.face), count = round ? 6 : 4, turn = (i) => i * TAU / count + (round ? TAU / 12 : 0), s = soup(), M = new THREE.Matrix4(), walls = round ? [wallGeo(form, fh, 1), wallGeo(form, fh, 0)] : [wallGeo(form, fh)];
  for (let i = 0; i < count; i++) s.add(walls[i % walls.length], M.makeRotationY(turn(i)).multiply(new THREE.Matrix4().makeTranslation(0, 0, w / 2)));
  const floor = round ? new THREE.CircleGeometry(w / 2 - WALL, 40) : new THREE.PlaneGeometry(w - WALL, w - WALL); { const uv = floor.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, ...inRect(AT.inner, uv.getX(i), uv.getY(i))); }
  const out = { count, turn, walls, shut: s.done(), lid: lidGeo(form, fh, off), floor }; cuts.set(key, out); return out;
}

/** Two specks with the surfaces of a present (paper, ribbon and confetti; light), so that their shaders are built before the first one stands. colours(material) gives them the game's colours. */
export function giftSample(colours = () => {}) {
  sharedMaps(); const g = new THREE.Group(), geo = new THREE.PlaneGeometry(1, 1), paper = new THREE.MeshStandardMaterial({ map: satin, side: THREE.DoubleSide, shadowSide: THREE.BackSide }), light = new THREE.MeshBasicMaterial({ map: rayMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); colours(paper);
  for (const m of [paper, light]) { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.castShadow = o.receiveShadow = m === paper; g.add(o); } g.scale.setScalar(1e-6); g.position.set(0, 2, 0); return g;
}

export function createGift({ paper, ribbon = '#f0303f', shape = 'box', size = .6, calm = isCalm() } = {}) {
  standing++; let gone = false; sharedMaps(); const form = FORMS[shape] || FORMS.box, { w, h } = form, round = form === FORMS.round, fh = Math.round(512 * h / form.face), root = new THREE.Group(), body = new THREE.Group(), R0 = rng(11); root.add(body); body.scale.setScalar(size);
  // --- paper parts
  const atlas = canvasOf(PX), tex = new THREE.CanvasTexture(atlas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  // paper, ribbon and confetti are one kind of material on purpose: every other kind costs a phone up to a second the first time
  const paperMat = new THREE.MeshStandardMaterial({ map: tex, roughness: .46, side: THREE.DoubleSide, shadowSide: THREE.BackSide }), ribMat = new THREE.MeshStandardMaterial({ color: ribbon, map: satin, roughness: .34, metalness: .08, side: THREE.DoubleSide });
  const mesh = (g, m, parent = body) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const off = !round && lookOf(paper).picture ? .25 * w : 0, cut1 = cutOf(FORMS[shape] ? shape : 'box', form, off), hinges = [], half = w / 2;
  for (let i = 0; i < cut1.count; i++) { const q = new THREE.Group(); q.rotation.y = cut1.turn(i); const o = mesh(cut1.walls[i % cut1.walls.length], paperMat, q); o.position.z = half; q.visible = false; body.add(q); hinges.push(o); }
  const plate = mesh(cut1.floor, paperMat); plate.rotation.x = -Math.PI / 2; plate.position.y = .012; plate.castShadow = false;
  const shut = mesh(cut1.shut, paperMat), lid = mesh(cut1.lid, paperMat), lidY = lid.geometry.userData.mid;
  // --- ribbon: every piece is a soft strip whose shape is a function of the opening time
  const ACROSS = 5, strips = [], top = h + WALL + .006, tw = round ? Math.PI / 4 : 0; let verts = 0;
  const strip = (n, wide, pose, notch = 0) => { strips.push({ n, wide, pose, notch, at: verts }); verts += (n + 1) * ACROSS; };
  const P = { x: 0, y: 0, z: 0, wx: 0, wy: 0, wz: 0, arch: 0 };
  const dirX = (a) => Math.sin(a), dirZ = (a) => Math.cos(a);
  const spread = (r, y, a, side, wide) => { P.x = dirX(a) * r + dirZ(a) * side; P.z = dirZ(a) * r - dirX(a) * side; P.y = y; P.wx = dirZ(a) * wide; P.wy = 0; P.wz = -dirX(a) * wide; };
  const cut = [0, .3, .6, .86, .95, 1, 1.02, 1.08]; // along the lid, then densely round its edge
  for (let k = 0; k < 4; k++) strip(26, RIB, (u, T, lift) => {
    const i = u * 26, a = k * Math.PI / 2 + tw, ox = off, oz = -off, along = ox * dirX(a) + oz * dirZ(a), edge = half + OVER - along, L = edge + h, l = i < 7 ? lerp(cut[Math.floor(i)], cut[Math.floor(i) + 1], i % 1) * edge : lerp(cut[7] * edge, L, (i - 7) / 19), down = Math.max(0, l - edge), e = smooth(span(T, .7 + k * .035 + u * .08, 1.16 + k * .035 + u * .08));
    let r = Math.min(l, edge + .006), y = top - down + (l < edge ? 0 : -.004); const hem = SKIRT + WALL + .012; if (down > hem) r -= OVER * smooth((down - hem) / .035) - .003; if (down < hem) y += lift; y = Math.max(.004, y);
    const far = .8 * w + u * 1.05, wave = Math.sin(u * 8 + k * 1.7) * .075, b = a + .76 * e, still = 1 - e; r = lerp(r, far, e ** .65) + Math.sin(e * Math.PI) * .26; y = lerp(y, .005, e ** 2.300) + Math.sin(e * Math.PI) * .1 * (1 - u); spread(r, y, b, wave * e, RIB / 2); P.x += ox * still; P.z += oz * still; P.arch = .004 * e;
  });
  const slip = (T) => smooth(span(T, .36, .82)), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
  const loop = (a, up, len, open, lean, wide) => strip(24, wide, (u, T, lift) => { // a teardrop of ribbon, leaning so that its broad side shows
    const q = 1 - slip(T), o = Math.sin(u * Math.PI), out = len * o ** .8 * q + .012, gape = open * Math.sin(u * TAU) * o ** .35 * q; v1.set(dirX(a) * Math.cos(up), Math.sin(up), dirZ(a) * Math.cos(up)); v2.set(-dirX(a) * Math.sin(up), Math.cos(up), -dirZ(a) * Math.sin(up)); v3.set(dirZ(a), 0, -dirX(a)); const c = Math.cos(lean), d = Math.sin(lean), nx = v2.x * c + v3.x * d, ny = v2.y * c + v3.y * d, nz = v2.z * c + v3.z * d, bx = v3.x * c - v2.x * d, by = v3.y * c - v2.y * d, bz = v3.z * c - v2.z * d;
    P.x = off + v1.x * out + nx * gape; P.y = top + lift + .055 + v1.y * out + ny * gape - .05 * o * o * q; P.z = v1.z * out + nz * gape - off; const wd = wide / 2 * (.34 + .66 * o ** .7) * (.25 + .75 * q); P.wx = bx * wd; P.wy = by * wd; P.wz = bz * wd; P.arch = .022 * o * q; });
  const S1 = Math.PI / 2, B = round || shape === 'box' ? 1 : .86; loop(S1 - .12, .42, .37 * B, .15 * B, .85, .2 * B); loop(-S1 + .12, .42, .37 * B, .15 * B, -.85, .2 * B); loop(.5, .62, .27 * B, .12 * B, .3, .17 * B); loop(Math.PI - .5, .62, .27 * B, .12 * B, -.3, .17 * B); loop(Math.PI + .5, .62, .27 * B, .12 * B, .3, .17 * B); loop(-.5, .62, .27 * B, .12 * B, -.3, .17 * B);
  for (const m of [-1, 1]) strip(16, .13, (u, T, lift) => { // the two loose ends
    const q = slip(T), e = smooth(span(T, .8 + u * .06, 1.22 + u * .06)), a = m * .62, len = .5 * w * (1 + 1.1 * q), r = u * len, sag = Math.max(0, r - half - off) * 1.3; let y = top + lift + .05 * Math.cos(Math.min(1, u * 1.6) * Math.PI / 2) + .04 * Math.abs(Math.sin(u * 5.5)) * u + .012 - sag + .2 * q * Math.sin(u * 2.600) * (1 - e);
    const far = .72 * w + u * .8; y = lerp(y, .007, e ** 2.200) + Math.sin(e * Math.PI) * .12; spread(lerp(r, far, e ** .65) + Math.sin(e * Math.PI) * .22, y, a * lerp(1, 1.3, e), Math.sin(u * 6) * .05 * m, .065); P.x += off * (1 - e); P.z -= off * (1 - e); P.wy = .02 * m * (1 - e); P.arch = .008; }, 1);
  strip(14, .13, (u, T, lift) => { const q = 1 - smooth(span(T, .62, .84)), a = u * TAU, r = .062 * q; P.x = off; P.y = top + lift + .062 + Math.cos(a) * r * .9; P.z = Math.sin(a) * r - off; P.wx = .066 * q; P.wy = P.wz = 0; P.arch = .012 * q; });
  const rp = new Float32Array(verts * 3), ruv = new Float32Array(verts * 2), rib = new THREE.BufferGeometry(), idx = []; for (const st of strips) for (let i = 0; i <= st.n; i++) for (let j = 0; j < ACROSS; j++) { const k = st.at + i * ACROSS + j; ruv[k * 2] = j / (ACROSS - 1); ruv[k * 2 + 1] = i * .5; if (i < st.n && j < ACROSS - 1) idx.push(k, k + 1, k + ACROSS, k + 1, k + ACROSS + 1, k + ACROSS); }
  rib.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rib.setAttribute('uv', new THREE.BufferAttribute(ruv, 2)); rib.setIndex(idx); const ribs = mesh(rib, ribMat); ribs.frustumCulled = false;
  function tie(T, lift) {
    for (const st of strips) { let ox = 0, oy = 0, oz = 0; for (let i = 0; i <= st.n; i++) { st.pose(i / st.n, T, lift); let nx = P.wy * (P.z - oz) - P.wz * (P.y - oy), ny = P.wz * (P.x - ox) - P.wx * (P.z - oz), nz = P.wx * (P.y - oy) - P.wy * (P.x - ox); const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const bx = (P.x - ox) * .9, by = (P.y - oy) * .9, bz = (P.z - oz) * .9;
      for (let j = 0; j < ACROSS; j++) { const f = j / (ACROSS - 1) * 2 - 1, k = (st.at + i * ACROSS + j) * 3, a = P.arch * (1 - f * f) * (i ? 1 : 0), c = st.notch && i === st.n ? st.notch * (1 - Math.abs(f)) * 1.4 : 0; rp[k] = P.x + P.wx * f - nx * a - bx * c; rp[k + 1] = P.y + P.wy * f - ny * a - by * c; rp[k + 2] = P.z + P.wz * f - nz * a - bz * c; } ox = P.x; oy = P.y; oz = P.z; } }
    rib.attributes.position.needsUpdate = true; rib.computeVertexNormals();
  }
  // --- light and confetti: nothing of this is drawn while the present is closed
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color: new THREE.Color('#ffd98a').multiplyScalar(1.5), transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false })); glow.visible = false; glow.renderOrder = 3; body.add(glow);
  const RAYS = 12, rayP = [], rayU = [], rayI = []; for (let i = 0; i < RAYS; i++) { const a = i / RAYS * TAU + R0() * .3, wd = .07 + R0() * .08, len = 1.1 + R0() * .7, tilt = .42 + R0() * .3; for (const [d, r, y, c] of [[-wd * .4, .1, 0, .5], [wd * .4, .1, 0, .5], [wd, tilt * len, len, 0], [-wd * .4, .1, 0, .5], [wd, tilt * len, len, 0], [-wd, tilt * len, len, 0]]) { rayP.push(Math.sin(a + d) * r, y, Math.cos(a + d) * r); rayU.push((.5 + c * 510) / 256, .5); } const n = i * 6; rayI.push(n, n + 1, n + 2, n + 3, n + 4, n + 5, n, n + 2, n + 1, n + 3, n + 5, n + 4); }
  const rayGeo = new THREE.BufferGeometry(); rayGeo.setAttribute('position', new THREE.Float32BufferAttribute(rayP, 3)); rayGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rayU, 2)); rayGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(rayP.length), 3)); /* unused, but without it the shader would be another one */ rayGeo.setIndex(rayI); const rays = new THREE.Mesh(rayGeo, new THREE.MeshBasicMaterial({ map: rayMap, color: new THREE.Color(.5, .4, .21), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); /* the shader of the soft patches on the floor; seen from both sides because every triangle lies there twice */ rays.visible = false; body.add(rays);
  const CN = calm ? 0 : 130, cs = new Float32Array(Math.max(1, CN) * 10), cp = new Float32Array(CN * 12), cn = new Float32Array(CN * 12), cu = new Float32Array(CN * 8), ci = [], bitGeo = new THREE.BufferGeometry(); for (let i = 0; i < CN; i++) ci.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  for (const [k, a, n] of [['position', cp, 3], ['normal', cn, 3], ['uv', cu, 2]]) bitGeo.setAttribute(k, new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage)); bitGeo.setIndex(ci);
  const conf = mesh(bitGeo, new THREE.MeshStandardMaterial({ map: tex, roughness: .6, side: THREE.DoubleSide })); conf.frustumCulled = false; conf.visible = false; conf.castShadow = false;
  function paintBits() { // each colour is a small square on the big sheet, each piece of confetti shows one of them
    const cols = coloursOf(paper, ribbon), g = atlas.getContext('2d'); cols.forEach((c, i) => { g.fillStyle = `#${c.getHexString()}`; g.fillRect(400 + i * 24, 900, 24, 24); });
    for (let i = 0; i < CN; i++) for (let j = 0; j < 4; j++) { cu[(i * 4 + j) * 2] = (412 + (i % cols.length) * 24) / PX; cu[(i * 4 + j) * 2 + 1] = 1 - 912 / PX; } bitGeo.attributes.uv.needsUpdate = true;
  }
  function burst() { for (let i = 0; i < CN; i++) { const a = R0() * TAU, v = .35 + R0() * 1.7, k = i * 10; cs[k] = Math.sin(a) * .2 * w; cs[k + 1] = h * .8; cs[k + 2] = Math.cos(a) * .2 * w; cs[k + 3] = Math.sin(a) * v; cs[k + 4] = 3.4 + R0() * 3.4; cs[k + 5] = Math.cos(a) * v; cs[k + 6] = R0() * TAU; cs[k + 7] = 4 + R0() * 9; cs[k + 8] = R0() * TAU; cs[k + 9] = .8 + R0() * .7; } conf.visible = CN > 0; }
  function bits(dt) { const fade = shutting ? clamp(1 - (OPEN - T) / .7) : 1 - span(age, 4.5, 6.2); if (fade <= 0) { conf.visible = false; return; } const drag = Math.exp(-1.9 * dt); for (let i = 0; i < CN; i++) { const k = i * 10; if (cs[k + 1] > .014) { cs[k + 3] *= drag; cs[k + 5] *= drag; cs[k + 4] = cs[k + 4] * drag - 4.2 * dt; cs[k] += (cs[k + 3] + Math.sin(age * 3 + i) * .16) * dt; cs[k + 1] = Math.max(.013 + (i % 9) * .0012, cs[k + 1] + cs[k + 4] * dt); cs[k + 2] += (cs[k + 5] + Math.cos(age * 2.600 + i) * .16) * dt; cs[k + 6] += cs[k + 7] * dt; lay(i, cs[k + 6], cs[k + 8], cs[k + 6] * .7, fade); } else lay(i, -Math.PI / 2, 0, cs[k + 8], fade); } bitGeo.attributes.position.needsUpdate = bitGeo.attributes.normal.needsUpdate = true; }
  function lay(i, rx, ry, rz, fade) { // the four corners of one piece
    const k = i * 10, q = i * 12, a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz), s = cs[k + 9] * fade, u = .025 * s, v = .016 * s, X = c * e * u, Y = (a * f + b * e * d) * u, Z = (b * f - a * e * d) * u, x = -c * f * v, y = (a * e - b * f * d) * v, z = (b * e + a * f * d) * v;
    for (let j = 0; j < 4; j++) { const m = j === 0 || j === 3 ? -1 : 1, n = j < 2 ? -1 : 1, o = q + j * 3; cp[o] = cs[k] + X * m + x * n; cp[o + 1] = cs[k + 1] + Y * m + y * n; cp[o + 2] = cs[k + 2] + Z * m + z * n; cn[o] = d; cn[o + 1] = -b * c; cn[o + 2] = a * c; }
  }

  // --- one owner of the whole pose
  let T = 0, going = 0, shutting = false, age = 0, told = true, reveal = null, afterShut = null, jump = 9, dirty = true, isOpen = false, clock = 0;
  const knock = (t, out) => { const a = bump(t, .06, .3), b = bump(t, .4, .6), c = bump(t, .68, .82); out.hop = .075 * a + .05 * b + .02 * c; out.tilt = .11 * a - .085 * b + .035 * c; out.lid = .06 * bump(t, .1, .24) + .04 * bump(t, .44, .56); out.squash = -.06 * (bump(t, 0, .1) + bump(t, .29, .42) + .7 * bump(t, .59, .7)); };
  const K = { hop: 0, tilt: 0, lid: 0, squash: 0 };
  function pose(t) { // t = opening time in the full story (0 closed, OPEN = lying open)
    knock(t > 0 ? t * 1.7 : jump, K); const wait = bump(t, .98, 1.22), kick = bump(t, 1.2, 1.42), sy = 1 + K.squash - .13 * wait + .07 * kick; body.scale.set(size * (1 + (1 - sy) * .5), size * sy, size * (1 + (1 - sy) * .5)); body.position.y = K.hop * size; body.rotation.z = K.tilt;
    const split = t > 1.3; shut.visible = !split; hinges.forEach((o, i) => { o.parent.visible = split; const u = span(t, 1.32 + i * .05, 1.94 + i * .05), f = u < .62 ? (u / .62) ** 2 : 1 - .075 * Math.sin((u - .62) / .38 * Math.PI); o.rotation.x = f * Math.PI / 2; o.position.y = f * .014; });
    const u = span(t, 1.2, 1.98), far = 1.27 * Math.max(w, .85), y1 = (SKIRT + WALL) / 2; lid.position.set(far * u, lerp(lidY + K.lid - .03 * wait, y1, u) + 4 * 1.05 * u * (1 - u) + .06 * bump(t, 1.98, 2.18), -far * u); lid.rotation.set(-TAU * smooth(u), .7 * u, K.tilt * -.6 + .13 * bump(t, 1.98, 2.18));
    tie(t, K.lid - .03 * wait);
  }
  function lights() { // calm: the light alone tells the story
    const on = shutting ? 0 : calm ? bump(T, 0, CALM) + (T >= CALM_REVEAL ? .3 * (1 - span(age, .5, 3)) : 0) : span(T, 1.18, 1.3) * (1 - .72 * span(age, .25, 1.1)) * (1 - span(age, 2.5, 4.5)); glow.visible = on > .004; rays.visible = glow.visible && !calm; glow.material.opacity = clamp(on) * (calm ? .95 : .7); const z = calm ? 2.6 : 1.3 + 1.5 * on; glow.scale.set(z, z, 1); glow.position.y = calm ? h * .55 : h * .75; rays.material.opacity = on * .8; rays.position.y = h * .35; rays.rotation.y = clock * .35; rays.scale.setScalar(.7 + .4 * on);
  }
  function setPaper(c, colour) { if (c) paper = c; if (colour) { ribbon = colour; ribMat.color.set(ribbon); } paintAtlas(atlas, paper, form, ribbon); paintBits(); tex.needsUpdate = true; }
  setPaper(paper); pose(0);
  const api = {
    root, size, height: (h + WALL) * size, radius: 1.9 * size, // radius: floor space the opened parcel needs
    get opened() { return isOpen; }, get busy() { return !!going || jump < .9; },
    wiggle() { if (!going && T === 0) { jump = 0; dirty = true; } },
    open(onReveal) { if (isOpen) return; isOpen = true; reveal = onReveal || null; told = false; going = 1; shutting = false; age = 0; jump = 9; },
    close(onClosed) { if (!isOpen) { if (onClosed) onClosed(); return; } isOpen = false; afterShut = onClosed || null; told = true; going = -1; shutting = true; },
    setPaper(c) { setPaper(c); }, setRibbon(c) { setPaper(null, c); },
    step(dt) {
      dt = Number.isFinite(dt) ? clamp(dt, 0, .1) : 0; clock += dt; if (!going && jump >= .9 && !dirty && !conf.visible && !glow.visible) return;
      const end = calm ? CALM : OPEN, tell = calm ? CALM_REVEAL : REVEAL; if (jump < .9) { jump = calm ? .9 : jump + dt; dirty = true; }
      if (going) { T = clamp(T + dt * (going > 0 ? 1 : -end / (calm ? .5 : SHUT)), 0, end); dirty = true; if (going > 0 && !told && T >= tell) { told = true; age = 0; burst(); if (reveal) reveal(); } if (T === end && going > 0) going = 0; if (T === 0 && going < 0) { going = 0; shutting = false; conf.visible = false; const f = afterShut; afterShut = null; pose(0); if (f) f(); } }
      if (told && T >= tell) age += dt; if (dirty) { pose(calm ? (T >= CALM_REVEAL ? OPEN : 0) : T); dirty = false; } if (conf.visible) bits(dt); lights();
    },
    dispose() { if (gone) return; gone = true; root.removeFromParent(); for (const g of [rib, rayGeo, bitGeo]) g.dispose(); tex.dispose(); if (--standing === 0) letGo(); for (const m of [paperMat, ribMat, glow.material, rays.material, conf.material]) m.dispose(); },
  };
  return api;
}

// ================================================================ the wrapping table
// Drawing happens on one tile of 1024 units. `single` lays it once on the paper, `repeat` lays it 2 x 2, `mirror` also
// mirrors every stroke eight ways round the middle of the tile. The drawing itself stays the same, so a child can switch freely.
const TILE = 1024, SHAPES3 = ['box', 'round', 'tall'], RIBBONS = PENS.filter((p) => p.c[0] === '#' && !['Brown', 'Black'].includes(p.name)), SYM = [[1, 0, 0, 1], [-1, 0, 0, 1], [1, 0, 0, -1], [-1, 0, 0, -1], [0, 1, 1, 0], [0, -1, 1, 0], [0, 1, -1, 0], [0, -1, -1, 0]];
const NAMES = { single: 'One big picture', repeat: 'The same picture again and again', mirror: 'Mirror pattern', box: 'Square box', round: 'Round box', tall: 'Tall box' };

function copies(g, mode, x0, y0, x1, y1, draw) { // every place where something with these bounds shows on the tile
  const m = TILE / 2, base = g.getTransform();
  for (const [a, b, c, d] of mode === 'mirror' ? SYM : SYM.slice(0, 1)) {
    const e = m - a * m - c * m, f = m - b * m - d * m, xs = [a * x0 + c * y0 + e, a * x1 + c * y1 + e], ys = [b * x0 + d * y0 + f, b * x1 + d * y1 + f], lx = Math.min(...xs), hx = Math.max(...xs), ly = Math.min(...ys), hy = Math.max(...ys);
    const one = mode === 'single', i0 = one ? 0 : Math.floor(-hx / TILE) + 1, i1 = one ? 0 : Math.ceil((TILE - lx) / TILE) - 1, j0 = one ? 0 : Math.floor(-hy / TILE) + 1, j1 = one ? 0 : Math.ceil((TILE - ly) / TILE) - 1;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { g.setTransform(base); g.transform(a, b, c, d, e + i * TILE, f + j * TILE); draw(); }
  }
  g.setTransform(base);
}
function bounds(it, from = 0) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = Math.max(0, from - 2) * 2; i < it.p.length; i += 2) { x0 = Math.min(x0, it.p[i]); x1 = Math.max(x1, it.p[i]); y0 = Math.min(y0, it.p[i + 1]); y1 = Math.max(y1, it.p[i + 1]); } const w = it.w * .75; return [x0 - w, y0 - w, x1 + w, y1 + w]; }
function paintItem(g, mode, it, pics, from = 0) {
  if (it.k === 'p') copies(g, mode, ...bounds(it, from), () => drawLine(g, it, from));
  else if (it.k === 'f') { if (it.c === 'rainbow') for (let i = 0; i < 24; i++) { g.fillStyle = `hsl(${(i % 12) * 30}, 90%, 64%)`; g.beginPath(); const s = i * TILE / 12, d = TILE / 12 + 1; g.moveTo(s, 0); g.lineTo(s + d, 0); g.lineTo(s + d - 2 * TILE, 2 * TILE); g.lineTo(s - 2 * TILE, 2 * TILE); g.fill(); } else { if (it.c === 'glitter') { g.fillStyle = '#fff4d2'; g.fillRect(0, 0, TILE, TILE); } drawFill(g, it, TILE, TILE); } }
  else { const c = it.k === 'b' ? pics.base || toyPic(it.src) : toyPic(pics[it.id]); if (!c) return; if (it.k === 'b') g.drawImage(c, 0, 0, TILE, TILE); else copies(g, mode, it.x - it.z / 2, it.y - it.z / 2, it.x + it.z / 2, it.y + it.z / 2, () => g.drawImage(c, it.x - it.z / 2, it.y - it.z / 2, it.z, it.z)); }
}

// A present drawn flat, seen from a corner. u = how far the lid is lifted (0..1); `inside` draws what is seen behind the front.
export function drawPresent(g, x, y, S, { paper, ribbon, shape }, u = 0, inside = null) {
  const form = FORMS[shape] || FORMS.box, k = S * (shape === 'tall' ? .92 : 1), A = [.66 * form.w * k, .22 * form.w * k], B = [.55 * form.w * k, -.24 * form.w * k], H = form.h * .92 * k, sk = SKIRT * k * .92, cx = x - (A[0] + B[0]) / 2, up = u * S * .4, aside = u * S * .4; // the lid goes up and to the right, out of the way of the toy
  const face = (o, U, V, a, b, w0, w1, h0, h1, tint) => { // paper from w0..w1, h0..h1 of a face spanned by U (across) and V (down)
    g.save(); g.transform(U[0], U[1], V[0], V[1], o[0], o[1]); g.beginPath(); g.rect(w0, h0, w1 - w0, h1 - h0); g.clip(); for (let j = Math.floor(h0 / b); j < h1 / b; j++) for (let i = Math.floor(w0 / a); i < w1 / a; i++) g.drawImage(paper, i * a, j * b, a * 1.003, b * 1.003); if (tint) { g.fillStyle = tint; g.fillRect(w0, h0, w1 - w0, h1 - h0); } g.restore(); };
  const quad = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach((q) => g.lineTo(q[0], q[1])); g.closePath(); g.fill(); }, add = (p, q, s = 1) => [p[0] + q[0] * s, p[1] + q[1] * s], low = [cx, y - A[1]], RW = .13, shine = 'rgba(255,255,255,.22)', dim = 'rgba(30,10,60,.2)';
  const stack = (walls, cap) => { if (u > .5) { g.save(); cap(); g.restore(); if (inside) inside(); walls(); } else { if (inside) inside(); walls(); cap(); } }; // a lid held high is behind the falling toy
  g.save(); g.save(); g.translate(x + S * .05, y - S * .13 * form.w); g.scale(1, .34); { const q = g.createRadialGradient(0, 0, S * .3 * form.w, 0, 0, S * .8 * form.w); q.addColorStop(0, 'rgba(50,20,30,.55)'); q.addColorStop(1, 'rgba(50,20,30,0)'); g.fillStyle = q; } g.beginPath(); g.arc(0, 0, S * .8 * form.w, 0, TAU); g.fill(); g.restore();
  if (shape === 'round') {
    const R = .54 * k, ry = R * .34, cy = y - ry, n = 40, unit = R * Math.PI * 2 / 3, tube = (r, y0, y1, v0, shadeTop) => { const wall = () => { g.beginPath(); g.moveTo(x - r, y0); g.ellipse(x, y0, r, r * .34, 0, Math.PI, 0, true); g.lineTo(x + r, y1); g.ellipse(x, y1, r, r * .34, 0, 0, Math.PI); g.closePath(); }; g.save(); wall(); g.clip(); for (let i = 0; i < n; i++) { const a0 = -Math.PI / 2 + i / n * Math.PI, a1 = a0 + Math.PI / n, x0 = Math.sin(a0) * r, x1 = Math.sin(a1) * r, am = (a0 + a1) / 2, dy = Math.cos(am) * r * .34, pu = ((am / TAU * 3 + .5 + 3) % 1) * paper.width, pw = paper.width * 3 / n / 2; for (let v = v0, yy = y0; yy < y1 - .5;) { const take = Math.min(1 - v, (y1 - yy) / unit); g.drawImage(paper, clamp(pu - pw / 2, 0, paper.width - pw), v * paper.height, pw, Math.max(1, take * paper.height), x + x0 - .3, yy + dy, x1 - x0 + .9, take * unit + 2); yy += take * unit; v = 0; } } wall(); const q = g.createLinearGradient(x - r, 0, x + r, 0); q.addColorStop(0, 'rgba(30,10,60,.28)'); q.addColorStop(.3, 'rgba(255,255,255,.2)'); q.addColorStop(.55, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(30,10,60,.36)'); g.fillStyle = q; g.fill(); if (shadeTop) { const t = g.createLinearGradient(0, y0 + r * .3, 0, y0 + r * .3 + S * .1); t.addColorStop(0, 'rgba(30,10,60,.4)'); t.addColorStop(1, 'rgba(30,10,60,0)'); g.fillStyle = t; g.fill(); } g.restore(); };
    const band = (r, y0, y1) => { for (const a of [-.62, .95]) { const w = RW * .5; g.fillStyle = ribbon; g.beginPath(); g.moveTo(x + Math.sin(a - w) * r, y0 + Math.cos(a - w) * r * .34); g.lineTo(x + Math.sin(a + w) * r, y0 + Math.cos(a + w) * r * .34); g.lineTo(x + Math.sin(a + w) * r, y1 + Math.cos(a + w) * r * .34); g.lineTo(x + Math.sin(a - w) * r, y1 + Math.cos(a - w) * r * .34); g.fill(); g.fillStyle = a > 0 ? dim : shine; g.fill(); } };
    if (u > 0) { g.fillStyle = '#e9cfa4'; g.beginPath(); g.ellipse(x, cy - H, R, ry, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(120,70,40,.35)'; g.beginPath(); g.ellipse(x, cy - H + S * .03, R * .93, ry * .85, 0, 0, TAU); g.fill(); }
    stack(() => { tube(R, cy - H, cy, .1, true); band(R, cy - H, cy); }, () => { g.translate(aside, 0); const r = R * 1.05, ty = cy - H - S * .03 - up; tube(r, ty, ty + sk, .6, false); band(r, ty, ty + sk);
    g.save(); g.beginPath(); g.ellipse(x, ty, r, r * .34, 0, 0, TAU); g.clip(); g.drawImage(paper, x - r, ty - r * .34, r * 2, r * .68); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x - r, ty - r, r * 2, r * 2); for (const a of [-.62, .95]) { const c = Math.cos(a), s = Math.sin(a), w = RW * .5 * r; quad(ribbon, [x + s * r * 1.1 - c * w, ty + (c * r * 1.1 + s * w) * .34], [x + s * r * 1.1 + c * w, ty + (c * r * 1.1 - s * w) * .34], [x - s * r * 1.1 + c * w, ty + (-c * r * 1.1 - s * w) * .34], [x - s * r * 1.1 - c * w, ty + (-c * r * 1.1 + s * w) * .34]); } g.restore();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = S * .008; g.beginPath(); g.ellipse(x, ty, r, r * .34, 0, 0, Math.PI); g.stroke(); bow(g, x, ty - S * .06, S * .27, ribbon); }); g.restore(); return;
  }
  const topL = [low[0], low[1] - H], front = add(topL, A), right = add(front, B), rear = add(topL, B), V = [0, H], b = form.w / (form.h * .92);
  if (u > 0) { quad('#e9cfa4', topL, front, right, rear); quad('rgba(120,70,40,.3)', add(topL, [S * .02, S * .015]), add(front, [0, -S * .01]), add(right, [-S * .02, S * .015]), add(rear, [0, S * .03])); }
  const pair = (o, over, h0, h1) => { const s = 1 + over * 2, UA = [A[0] * s, A[1] * s], UB = [B[0] * s, B[1] * s], p = add(add(o, A, -over), B, -over), f = add(p, UA); const R0 = .5 - RW / 2; for (const [q, U, t] of [[p, UA, 'rgba(255,255,255,.06)'], [f, UB, dim]]) { face(q, U, V, 1, b, 0, 1, h0, h1, t); g.save(); g.transform(U[0], U[1], 0, H, q[0], q[1]); g.fillStyle = ribbon; g.fillRect(R0, h0, RW, h1 - h0); g.fillStyle = q === p ? shine : dim; g.fillRect(R0, h0, RW, h1 - h0); if (!over) { const z = g.createLinearGradient(0, sk / H, 0, sk / H + .12); z.addColorStop(0, 'rgba(30,10,60,.42)'); z.addColorStop(1, 'rgba(30,10,60,0)'); g.fillStyle = z; g.fillRect(0, u > 0 ? 0 : sk / H, 1, .13); } g.restore(); } return [p, UA, UB]; };
  stack(() => pair(topL, 0, 0, 1), () => { const o = [topL[0] + aside, topL[1] - S * .03 - up], [p, UA, UB] = pair(o, .035, 0, sk / H); face(p, UA, UB, 1, 1, 0, 1, 0, 1, 'rgba(255,255,255,.18)');
  g.save(); g.transform(UA[0], UA[1], UB[0], UB[1], p[0], p[1]); g.fillStyle = ribbon; g.fillRect(.5 - RW / 2, 0, RW, 1); g.fillRect(0, .5 - RW / 2, 1, RW); g.fillStyle = shine; g.fillRect(0, .5 - RW / 2, 1, RW); g.restore();
  g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = S * .008; g.lineJoin = 'round'; g.beginPath(); g.moveTo(...p); g.lineTo(...add(p, UA)); g.lineTo(...add(add(p, UA), UB)); g.stroke(); g.beginPath(); g.moveTo(...add(p, UA)); g.lineTo(add(p, UA)[0], add(p, UA)[1] + sk); g.stroke();
  const m = add(add(p, UA, .5), UB, .5); bow(g, m[0], m[1] - S * .05, S * .29, ribbon); }); g.restore();
}

const STARP = 'M24 6l5.200 11 12 1.600-8.800 8.300 2.200 12L24 33l-10.600 5.900 2.200-12-8.800-8.300 12-1.600z', put = (p, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${p}</g>`, SHEET = '<rect x="3" y="3" width="42" height="42" rx="5" fill="#eaf4ff" stroke="#7fa3d8" stroke-width="2"/>', STARY = `<path d="${STARP}" fill="#ffc42e" stroke="#c8962a" stroke-width="2"/>`;
const MODES = { repeat: svg(SHEET + [[4, 4], [24, 4], [4, 24], [24, 24]].map(([a, b]) => put(STARY, a, b, .42)).join(''), .86), mirror: svg(SHEET + Array.from({ length: 8 }, (_, i) => `<path transform="rotate(${i * 45} 24 24)" d="M24 22c-5-5-4-12 0-16 4 4 5 11 0 16z" fill="${i % 2 ? '#ff7dbb' : '#8a4be6'}"/>`).join('') + '<circle cx="24" cy="24" r="4" fill="#ffc42e"/>', .86), single: svg(SHEET + put(STARY, 3.500, 3, .86), .86) };
const FILL = (pen) => `<span class="dab"><i style="left:6%;width:80%;height:72%;bottom:6%;border-radius:18%;background:${pen.css}"></i>${svg('<g transform="translate(29 12) rotate(28)"><path d="M-9-7h18l-2.500 17h-13z" fill="#8fa0bd" stroke="#1b2a63" stroke-width="2"/><path d="M-9-7c0-9 18-9 18 0" stroke="#1b2a63" stroke-width="2"/></g>')}</span>`;

export function openWrapper(host, { toys = [], start = {}, onDone, onBack, sound } = {}) {
  start = start || {}; const snd = sounds(sound), calm = isCalm(), art = start.art && start.art.v === 1 ? JSON.parse(JSON.stringify(start.art)) : null, pics = art ? art.pics || {} : {};
  let mode = art ? art.mode : start.paper ? 'single' : 'repeat', items = art ? art.items : start.paper ? [{ k: 'b' }] : [], past = [], page = 'draw', pen = 0, tool = 'thick', stamp = toys[0] || null, strip = false, seed = items.length + 1;
  let ribbon = start.ribbon || '#f0303f', shape = FORMS[start.shape] ? start.shape : 'box', toyId = toys.some((t) => t.id === start.toyId) ? start.toyId : toys.length ? toys[0].id : null;
  if (start.paper && !art) { pics.base = canvasOf(512); pics.base.getContext('2d').drawImage(start.paper, 0, 0, 512, 512); }
  let box = null, sheet = null, dpr = 1, dirty = true, raf = 0, last = 0, idle = 0, ghost = -1, anim = null, lastDing = 0, paper = canvasOf(512);
  const tile = canvasOf(TILE), tg = tile.getContext('2d'), onWrap = () => page === 'wrap';
  const sh = shell(host, { label: 'Wrapping paper', tint: 0, on: { act, begin, extend, finish, cancel, lay, dragOut }, counts: () => (onWrap() ? [4, 1, RIBBONS.length] : [4, 5 + (toys.length ? 1 : 0), PENS.length]) });
  sh.area.m.innerHTML = '<canvas data-draw style="position:absolute;left:0;top:0;width:100%;height:100%"></canvas>'; const cv = sh.area.m.firstChild, cg = cv.getContext('2d');
  toys.forEach((t) => toyPic(t.thumb, 'entry').ready.then(() => { if (!sh.closed) retile(); })); Object.entries(pics).forEach(([k, u]) => { if (k !== 'base') toyPic(u, 'entry').ready.then(() => { if (!sh.closed) retile(); }); }); for (const it of items) if (it.k === 'b' && it.src) toyPic(it.src, 'entry').ready.then(() => { if (!sh.closed) retile(); });

  // --- the paper
  function retile() { tg.setTransform(1, 0, 0, 1, 0, 0); tg.fillStyle = '#fff'; tg.fillRect(0, 0, TILE, TILE); for (const it of items) paintItem(tg, mode, it, pics); dirty = true; if (onWrap()) { makePaper(); buttons(); } }
  function makePaper() { paper = canvasOf(512); const g = paper.getContext('2d'), n = mode === 'single' ? 1 : 2; g.imageSmoothingQuality = 'high'; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) g.drawImage(tile, i * 512 / n, j * 512 / n, 512 / n, 512 / n); return paper; }
  function lay() { // the buttons first: they decide how much room is left
    buttons(); const m = sh.mid(); box = m; dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(m.w * dpr); cv.height = Math.round(m.h * dpr); measure(); dirty = true; if (!raf) raf = requestAnimationFrame(frame);
  }
  function measure() { // in device pixels, whole numbers, so that tiles meet without a seam
    const W = cv.width, H = cv.height, pad = Math.round((sh.info.small ? 6 : 14) * dpr), roll = Math.round((sh.info.small ? 16 : 26) * dpr); let w = W - pad * 2, h = H - pad - roll - pad; if (mode === 'single') w = h = Math.min(w, h); const x = Math.round((W - w) / 2), y = Math.round((H - h - roll) / 2) + roll, T = mode === 'single' ? w : Math.round(Math.min(w, h) / 2 * (sh.info.small ? 1.1 : 1)); sheet = { x, y, w, h, roll, T, ox: x + Math.round(w / 2 - T / 2), oy: y + Math.round(h / 2 - T / 2) };
  }
  function drawSheet(g) {
    const { x, y, w, h, roll, T, ox, oy } = sheet, d = dpr; g.save(); g.shadowColor = 'rgba(60,25,15,.5)'; g.shadowBlur = 22 * d; g.shadowOffsetY = 9 * d; g.fillStyle = '#fff'; g.fillRect(x, y, w, h); g.restore();
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let j = Math.floor((y - oy) / T); oy + j * T < y + h; j++) for (let i = Math.floor((x - ox) / T); ox + i * T < x + w; i++) g.drawImage(tile, ox + i * T, oy + j * T, T, T);
    if (ghost >= 0) hint(g); let q = g.createLinearGradient(0, y, 0, y + 18 * d); q.addColorStop(0, 'rgba(40,20,60,.35)'); q.addColorStop(1, 'rgba(40,20,60,0)'); g.fillStyle = q; g.fillRect(x, y, w, 18 * d); g.restore();
    const e = 7 * d; g.save(); g.shadowColor = 'rgba(60,25,15,.45)'; g.shadowBlur = 8 * d; g.shadowOffsetY = 4 * d; g.fillStyle = '#b98a57'; g.beginPath(); g.roundRect(x - e * 1.6, y - roll + roll * .16, w + e * 3.2, roll * .72, roll * .3); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x - e * .5, y - roll, w + e, roll * 1.06, roll * .2); g.fill(); g.restore(); g.save(); g.beginPath(); g.roundRect(x - e * .5, y - roll, w + e, roll * 1.06, roll * .2); g.clip(); for (let i = Math.floor((x - e - ox) / T); ox + i * T < x + w + e; i++) g.drawImage(tile, 0, TILE * .72, TILE, TILE * .28, ox + i * T, y - roll, T, roll * 1.08);
    q = g.createLinearGradient(0, y - roll, 0, y + 2); q.addColorStop(0, 'rgba(40,20,60,.26)'); q.addColorStop(.3, 'rgba(255,255,255,.62)'); q.addColorStop(.6, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(40,20,60,.42)'); g.fillStyle = q; g.fillRect(x - e, y - roll, w + e * 2, roll * 1.1); g.restore();
  }
  function hint(g) { // nobody has drawn yet: a crayon shows, without a word, that one line becomes many
    const { T, ox, oy, x, y, w, h } = sheet, u = clamp(ghost / 1.7), n = 34, a = .8 * (1 - span(ghost, 2.2, 2.8)), at = (i) => { const t = i / n; return [ox + T * (.24 + .52 * t), oy + T * (.5 + .16 * Math.sin(t * 9))]; }; g.fillStyle = `rgba(120,150,215,${a})`;
    const draw = (sx, sy, dx, dy) => { for (let i = 0; i <= n * u; i++) { const [px, py] = at(i), rx = px - ox - T / 2, ry = py - oy - T / 2; g.beginPath(); g.arc(ox + T / 2 + rx * sx + dx * T, oy + T / 2 + ry * sy + dy * T, T * .012, 0, TAU); g.fill(); } }; for (let j = Math.floor((y - oy) / T); oy + j * T < y + h; j++) for (let i = Math.floor((x - ox) / T); ox + i * T < x + w; i++) { draw(1, 1, i, j); if (mode === 'mirror') { draw(-1, 1, i, j); draw(1, -1, i, j); draw(-1, -1, i, j); } if (mode === 'single') break; }
    const [px, py] = at(n * u), k = T * .009; g.save(); g.globalAlpha = a; g.translate(px, py); g.rotate(.66); g.scale(k, k); g.fillStyle = '#ffe0b0'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-4, -8); g.lineTo(4, -8); g.fill(); g.fillStyle = PENS[pen].c[0] === '#' ? PENS[pen].c : '#ff8a1f'; g.fillRect(-4, -25, 8, 17); g.beginPath(); g.moveTo(0, 0); g.lineTo(-1.700, -3.400); g.lineTo(1.700, -3.400); g.fill(); g.restore();
  }
  // --- the wrapped present
  function drawWrap(g, t) {
    const W = cv.width, H = cv.height - (toys.length ? sh.info.b * 1.5 * dpr : 0), S = Math.min(H * .52, W * .5), x = W / 2, y = H * .95; let lift = 0, hop = 0, tilt = 0, k = 1, toy = null, drop = 0; const a = anim ? (t - anim.t) / 1000 : 9;
    if (anim && anim.k === 'in') { const u = clamp(a / .5); k = calm ? 1 : 1 + 2.200 * (u - 1) ** 3 + 1.200 * (u - 1) ** 2; if (a > .5) anim = toyId ? { k: 'toy', t } : null; }
    if (anim && anim.k === 'toy') { lift = calm ? 0 : smooth(span(a, 0, .22)) * (1 - smooth(span(a, .72, .92))); drop = span(a, .18, .72); toy = toys.find((q) => q.id === toyId); hop = -.05 * bump(a, .92, 1.1); if (!anim.said && a > .9) { anim.said = 1; snd.play('pop'); snd.ding(7); } if (a > 1.1) anim = null; }
    if (anim && anim.k === 'wig') { const o = { hop: 0, tilt: 0 }; if (!calm) { o.hop = .09 * bump(a, 0, .22) + .05 * bump(a, .3, .48); o.tilt = .07 * bump(a, 0, .22) - .05 * bump(a, .3, .48); } hop = o.hop; tilt = o.tilt; lift = calm ? 0 : .1 * bump(a, .05, .2) + .07 * bump(a, .33, .46); if (a > .55) anim = null; }
    g.save(); g.translate(x, y); g.rotate(tilt); g.scale(k, k * (1 + Math.min(0, hop))); g.translate(-x, -y - Math.max(0, hop) * S); const img = toy && toyPic(toy.thumb), z = S * .5, form = FORMS[shape], mouth = y - (shape === 'round' ? .54 * .34 * S : .2 * form.w * S) - form.h * .92 * S * (shape === 'tall' ? .92 : 1);
    const drawToy = () => { if (!img || calm) return; const ty = lerp(mouth - S * .62, mouth + S * .3, drop * drop); g.save(); g.beginPath(); if (shape === 'round') { g.rect(x - S, mouth - S * 3, S * 2, S * 3); g.ellipse(x, mouth, .5 * S, .17 * S, 0, 0, Math.PI); } else g.rect(x - S, mouth - S * 3, S * 2, S * 3 + S * .12); g.clip(); g.drawImage(img, x - z / 2, ty - z / 2, z, z); g.restore(); };
    drawPresent(g, x, y, S, { paper, ribbon, shape }, lift, toy ? drawToy : null); g.restore();
  }
  function frame(t) {
    if (sh.closed) return; raf = requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
    if (!onWrap()) { if (!items.length && !sh.live.size && !calm) { idle += dt; const g = idle > 2.500 ? (idle - 2.500) % 6 : -1, was = ghost; ghost = g >= 0 && g < 2.800 ? g : -1; if (ghost >= 0 || was >= 0) dirty = true; } else if (ghost >= 0) { ghost = -1; dirty = true; } } else if (anim) dirty = true;
    if (!dirty || !cv.width) return; dirty = false; cg.setTransform(1, 0, 0, 1, 0, 0); cg.clearRect(0, 0, cv.width, cv.height); if (onWrap()) drawWrap(cg, t); else drawSheet(cg);
  }
  // --- buttons
  function buttons() {
    const P = PENS[pen]; if (onWrap()) {
      sh.put('l', button('paper', 'Draw on the paper again', '<canvas width="140" height="140" data-pic="sheet"></canvas>', '', 'data-up') + SHAPES3.map((s) => button(`shape:${s}`, NAMES[s], `<canvas width="170" height="170" data-pic="${s}"></canvas>`, s === shape ? 'on' : '')).join(''));
      sh.put('r', button('done', 'Done', ICON.check, 'go', 'data-up')); sh.put('c', RIBBONS.map((r, i) => button(`rib:${i}`, `${r.name} ribbon`, `<canvas width="140" height="140" data-rib="${r.c}"></canvas>`, r.c === ribbon ? 'on' : '')).join(''));
      sh.area.c.querySelectorAll('canvas').forEach((c) => { const g = c.getContext('2d'); if (c.dataset.ok) return; c.dataset.ok = 1; if (c.dataset.rib === '#ffffff') { g.shadowColor = 'rgba(30,30,90,.55)'; g.shadowBlur = 5; } bow(g, 70, 58, 62, c.dataset.rib); });
      sh.area.l.querySelectorAll('canvas').forEach((c) => { const g = c.getContext('2d'), s = c.dataset.pic; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 200, 200); if (s === 'sheet') { g.save(); g.translate(16, 20); g.shadowColor = 'rgba(30,20,60,.4)'; g.shadowBlur = 6; g.fillStyle = '#fff'; g.fillRect(0, 0, 100, 104); g.shadowColor = 'transparent'; g.drawImage(paper, 0, 0, 100, 104); g.strokeStyle = '#1b2a63'; g.lineWidth = 3; g.strokeRect(0, 0, 100, 104); g.restore(); g.save(); g.translate(76, 112); g.rotate(.66); g.scale(2.700, 2.700); g.fillStyle = '#fff'; g.fillRect(-5.500, -27, 11, 21); g.fillStyle = '#ffe0b0'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-4, -8); g.lineTo(4, -8); g.fill(); g.fillStyle = '#e8408a'; g.fillRect(-4, -25, 8, 17); g.restore(); } else drawPresent(g, 85, 160, 132 * (s === 'tall' ? .92 : 1), { paper, ribbon, shape: s }); });
    } else {
      sh.put('l', button('back', 'Back to the tree', ICON.back, '', 'data-up') + ['repeat', 'mirror', 'single'].map((k) => button(`mode:${k}`, NAMES[k], MODES[k], k === mode ? 'on' : '')).join(''));
      sh.put('r', button('tool:thin', 'Thin pen', dab(false, P), tool === 'thin' ? 'on' : '') + button('tool:thick', 'Thick pen', dab(true, P), tool === 'thick' ? 'on' : '') + button('tool:fill', 'Colour the whole paper', FILL(P), tool === 'fill' ? 'on' : '') + (stamp ? button('tool:toy', 'Stamp your toy', `<span class="dab" style="display:flex;align-items:center;justify-content:center">${svg('<rect x="7" y="38" width="34" height="6" rx="3" fill="#8a5a34"/><rect x="19" y="1" width="10" height="9" rx="4" fill="#8a5a34"/>')}<img alt="" draggable="false" src="${stamp.thumb}" style="position:relative;max-width:78%;max-height:78%"></span>`, tool === 'toy' ? 'on' : '') : '') + button('undo', 'Undo', ICON.undo, items.length || past.length ? '' : 'dim') + button('wrap', 'Wrap the present', ICON.check, 'go', 'data-up'));
      sh.put('c', penRow(pen));
    }
    const want = onWrap() ? 'inside' : strip ? 'stamps' : ''; let p = sh.area.m.querySelector('.pop'); if (p && p.dataset.kind !== want) { p.remove(); p = null; } if (want && toys.length && !p) { p = document.createElement('div'); p.className = 'pop'; p.dataset.kind = want; p.innerHTML = toys.map((t) => button(`${want === 'inside' ? 'toy' : 'stamp'}:${t.id}`, t.name || 'Toy', `<img alt="" draggable="false" src="${t.thumb}">`)).join(''); sh.area.m.append(p); }
    if (p && want === 'inside') p.querySelectorAll('.q').forEach((b) => { const on = b.dataset.k === `toy:${toyId}`; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); dirty = true;
  }
  // --- hands
  const remember = () => { past.push(items); if (past.length > 60) past.shift(); };
  function unit(p, cell) { const x = (p.x - box.x) * dpr, y = (p.y - box.y) * dpr, u = (x - sheet.ox) / sheet.T, v = (y - sheet.oy) / sheet.T; if (!cell.c) cell.c = mode === 'single' ? [0, 0] : [Math.floor(u), Math.floor(v)]; return [Math.round((u - cell.c[0]) * TILE), Math.round((v - cell.c[1]) * TILE)]; }
  const width = () => (tool === 'thin' ? (sh.info.small ? 8 : 12) : sh.info.small ? 25 : 40) * dpr / sheet.T * TILE, tick = (v) => { const t = performance.now(); if (t - lastDing > 110) { lastDing = t; snd.ding(Math.floor(clamp(1 - v / cv.height * dpr) * 9), 0, .035, .4); } };
  function begin(p) {
    idle = 0; if (onWrap()) { if (!anim) { anim = { k: 'wig', t: performance.now() }; snd.play('knock'); snd.ding(3); } return; }
    if (strip) { strip = false; buttons(); } p.keep = past.length; remember(); const [x, y] = unit(p, p);
    if (tool === 'fill') { items = [{ k: 'f', c: PENS[pen].c, s: ++seed }, ...items.filter((i) => i.k !== 'f')]; retile(); snd.play('splash'); snd.ding(7); return; }
    if (tool === 'toy' && stamp) { print(p, x, y); return; }
    p.it = { k: 'p', c: PENS[pen].c, w: Math.round(width()), s: ++seed, p: [x, y] }; items = [...items, p.it]; paintItem(tg, mode, p.it, pics); dirty = true; tick(p.y);
  }
  function print(p, x, y) { const z = Math.round((mode === 'single' ? .24 : .46) * TILE); pics[stamp.id] = stamp.thumb; const it = { k: 's', id: stamp.id, x, y, z }; p.st = it; items = [...items, it]; paintItem(tg, mode, it, pics); dirty = true; snd.play('stamp'); snd.ding(5 + (items.length % 4)); }
  function extend(p) {
    if (onWrap() || tool === 'fill' && !p.it) return; const [x, y] = unit(p, p); if (p.st) { if (Math.hypot(x - p.st.x, y - p.st.y) > p.st.z * .95) print(p, x, y); return; } if (!p.it) return;
    const l = p.it.p, n = l.length; if (Math.hypot(x - l[n - 2], y - l[n - 1]) < 9) return; l.push(x, y); paintItem(tg, mode, p.it, pics, n / 2); dirty = true; tick(p.y);
  }
  function finish(p) { if (p.keep !== undefined) buttons(); }
  function cancel(p) { if (p.keep === undefined) return; items = past.pop() || []; retile(); }
  function dragOut(key, p) { const [a, id] = key.split(':'); if (a === 'toy') { act(key); return; } stamp = toys.find((t) => t.id === id); tool = 'toy'; strip = false; buttons(); begin(p); }
  function turnTo(next) { if (next === 'wrap') makePaper(); page = next; strip = false; anim = next === 'wrap' ? { k: 'in', t: performance.now() } : null; sh.lay(); }
  const result = () => { const used = new Set(items.filter((i) => i.k === 's').map((i) => i.id)), keep = {}; for (const id of used) keep[id] = pics[id]; const list = items.map((i) => (i.k === 'b' && !i.src ? { k: 'b', src: pics.base.toDataURL('image/jpeg', .9) } : i)); return { paper: makePaper(), ribbon, shape, toyId, art: JSON.parse(JSON.stringify({ v: 1, mode, items: list, pics: keep })) }; };
  function leave(f) { sh.settle(); const r = result(); cancelAnimationFrame(raf); sh.close(); if (f) f(r); }
  function act(key) {
    const i = key.indexOf(':'), a = i < 0 ? key : key.slice(0, i), v = key.slice(i + 1); idle = 0; if (a === 'away') { if (strip) { strip = false; buttons(); } return; } sh.settle();
    if (a === 'back') { snd.ding(2); leave(onBack); return; } if (a === 'done') { snd.play('done'); snd.ding(9); leave(onDone); return; }
    if (a === 'wrap') { snd.play('wrap'); [3, 5, 7].forEach((n, k) => snd.ding(n, k * .08)); turnTo('wrap'); return; } if (a === 'paper') { snd.ding(3); turnTo('draw'); return; }
    if (a === 'pen') { pen = +v; if (tool === 'toy') tool = 'thick'; strip = false; snd.ding(+v); }
    if (a === 'tool') { strip = v === 'toy' && toys.length > 1 ? !strip : false; tool = v; snd.ding({ thin: 6, thick: 3, fill: 4, toy: 7 }[v]); }
    if (a === 'stamp') { stamp = toys.find((t) => t.id === v); tool = 'toy'; strip = false; snd.ding(7); }
    if (a === 'mode' && v !== mode) { mode = v; measure(); retile(); snd.play('flip'); snd.ding({ repeat: 4, mirror: 6, single: 2 }[v]); }
    if (a === 'undo') { if (past.length) items = past.pop(); else if (items.length) items = items.slice(0, -1); retile(); snd.ding(1); }
    if (a === 'shape') { shape = v; anim = { k: 'wig', t: performance.now() }; snd.play('pop'); snd.ding({ box: 2, round: 4, tall: 6 }[v]); }
    if (a === 'rib') { ribbon = RIBBONS[+v].c; if (!anim) anim = { k: 'wig', t: performance.now() }; snd.play('ribbon'); snd.ding(+v); }
    if (a === 'toy') { toyId = v; anim = { k: 'toy', t: performance.now() }; snd.ding(5); }
    buttons();
  }
  retile(); sh.show(); return { close: () => leave(null), get state() { return result(); } };
}
