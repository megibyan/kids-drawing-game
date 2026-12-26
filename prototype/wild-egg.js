// The egg: a real egg that wears the child's painting, breaks along a zigzag line and leaves two halves behind.
import * as THREE from 'three';
import { C, clamp, lerp, smooth, rng } from './look-kit.js';

const TAU = Math.PI * 2,
  UV = 2.3,
  N = 56;
export const EGG = Array.from({ length: 48 }, (_, i) => {
  const a = (i / 48) * TAU,
    y = Math.sin(a);
  return [+(0.74 * Math.cos(a) * (1 - 0.17 * y)).toFixed(3), +(0.96 * y).toFixed(3)];
});
const wide = (y) => 0.74 * Math.sqrt(Math.max(0, 1 - (y / 0.96) ** 2)) * (1 - (0.17 * y) / 0.96);
// height of the crack around the egg; whole teeth, so that it closes at the back
const crack = (a) => 0.16 + 0.13 * (Math.abs((((((a / TAU) * 9) % 1) + 1) % 1) - 0.5) * 4 - 1) + 0.035 * Math.sin(a * 4);

/** part: 'top', 'low', or undefined for the whole egg. The painting is on the front and, mirrored, on the back. */
export function eggGeometry(part) {
  const pos = [],
    uv = [],
    idx = [],
    rows = part ? 16 : 34;
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * TAU,
        from = part === 'top' ? Math.asin(clamp(crack(a) / 0.96)) : -Math.PI / 2,
        to = part === 'low' ? Math.asin(clamp(crack(a) / 0.96)) : Math.PI / 2,
        y = 0.96 * Math.sin(lerp(from, to, j / rows)),
        r = wide(y);
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
      uv.push((Math.cos(a) * r) / UV + 0.5, y / UV + 0.5);
      if (i && j) {
        const q = j * (N + 1) + i;
        idx.push(q - 1, q - N - 1, q - N - 2, q - 1, q, q - N - 1);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const n = new Float32Array(pos.length),
    v = new THREE.Vector3();
  for (let i = 0; i < pos.length; i += 3) {
    v.set(pos[i] / 0.55, pos[i + 1] / 0.92 + 0.1, pos[i + 2] / 0.55).normalize();
    n.set([v.x, v.y, v.z], i);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  return g;
}
function lineGeometry() {
  const L = [];
  for (let i = 0; i <= 126; i++) {
    const a = Math.PI / 2 + (i / 126) * TAU,
      y = crack(a),
      r = wide(y) + 0.004;
    L.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L), 252, 0.016, 5, false);
}
export function nestGeometry() {
  const pos = [],
    col = [],
    idx = [],
    R = rng(9),
    c = [0xd8b068, 0xc49450, 0xe8cc88, 0xb8864c].map(C);
  for (let i = 0; i < 90; i++) {
    const a = R() * TAU,
      r = 0.62 + R() * 0.24,
      y = 0.03 + R() * 0.24 * (1 - Math.abs(r - 0.74) * 3),
      turn = a + 1.57 + (R() - 0.5) * 0.7,
      l = 0.2 + R() * 0.2,
      w = 0.022,
      q = c[(R() * 4) | 0],
      o = pos.length / 3,
      dx = Math.cos(turn) * l,
      dz = Math.sin(turn) * l,
      up = (R() - 0.5) * 0.12;
    for (const [s, h, k] of [
      [-1, 0, 0.62],
      [0, 1, 1.05],
      [1, 0, 0.72],
    ])
      for (const e of [-1, 1]) {
        pos.push(Math.cos(a) * (r + s * w) + dx * e, y + h * w * 1.6 + up * e, Math.sin(a) * (r + s * w) + dz * e);
        col.push(q.r * k, q.g * k, q.b * k);
      }
    idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4, o + 3, o + 5, o + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

let shared = null;
const shapes = () =>
  (shared = shared || { whole: eggGeometry(), top: eggGeometry('top'), low: eggGeometry('low'), line: lineGeometry(), nest: nestGeometry() });
export const freeEggs = () => {
  if (shared) for (const k in shared) shared[k].dispose();
  shared = null;
};

// light that comes out of a hatching egg; one plane for all
const raysTexture = () => {
  const c = document.createElement('canvas'),
    x = c.getContext('2d');
  c.width = c.height = 256;
  x.translate(128, 128);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU,
      w = i % 2 ? 0.1 : 0.17,
      g = x.createRadialGradient(0, 0, 14, 0, 0, 126);
    g.addColorStop(0, 'rgba(255,246,190,.95)');
    g.addColorStop(1, 'rgba(255,240,170,0)');
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(0, 0);
    x.arc(0, 0, 126, a - w, a + w);
    x.fill();
  }
  const g = x.createRadialGradient(0, 0, 0, 0, 0, 90);
  g.addColorStop(0, 'rgba(255,250,215,.95)');
  g.addColorStop(1, 'rgba(255,250,215,0)');
  x.fillStyle = g;
  x.fillRect(-128, -128, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const raysMesh = (map) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: 0 }));
  m.userData.noShadow = m.userData.noPick = 1;
  m.raycast = () => {};
  return m;
};
/** For the quiet building of materials beforehand. */
export const raysSample = () => raysMesh(raysTexture());

const shell = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.42, side: THREE.DoubleSide });
/** The kit takes the blurred picture of the land the moment a model is put on the table: it must not be in it. */
export const shy = (g) => {
  g.visible = false;
  queueMicrotask(() => (g.visible = true));
  return g;
};
/** For the painting table. */
export function eggModel(art, kit) {
  const g = shy(new THREE.Group()),
    m = new THREE.Mesh(eggGeometry(), kit.hero(shell(kit.skin(art))));
  g.add(m);
  g.userData.body = m;
  g.userData.dispose = () => {
    m.geometry.dispose();
    m.material.map.dispose();
    m.material.dispose();
  };
  return g;
}

/** In the land: root stands on the ground. crack(0..1) draws the line, open() throws the halves apart, step(dt) -> false when it is over. */
export function makeEgg(art, kit, size) {
  const S = shapes(),
    root = new THREE.Group(),
    egg = new THREE.Group(),
    mat = kit.hero(shell(kit.skin(art))),
    low = new THREE.Mesh(S.low, mat),
    top = new THREE.Mesh(S.top, mat),
    ink = new THREE.Mesh(S.line, kit.hero(new THREE.MeshStandardMaterial({ color: 0x4a3a5c, roughness: 0.9 }))),
    nest = new THREE.Mesh(S.nest, kit.hero(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })));
  egg.add(low, top, ink);
  const lid = new THREE.Group(), // two eyes in the dark of the gap
    dark = new THREE.MeshStandardMaterial({ color: 0x2a2140, roughness: 0.35 }),
    white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }),
    ball = new THREE.SphereGeometry(1, 16, 12);
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(ball, white),
      b = new THREE.Mesh(ball, dark),
      g = new THREE.Mesh(ball, white);
    w.position.set(s * 0.19, 0.3, 0.42);
    w.scale.set(0.16, 0.19, 0.12);
    b.position.set(s * 0.18, 0.31, 0.52);
    b.scale.set(0.085, 0.11, 0.05);
    g.position.set(s * 0.18 + 0.03, 0.36, 0.565);
    g.scale.setScalar(0.028);
    lid.add(w, b, g);
  }
  const hole = new THREE.Mesh(ball, dark);
  hole.position.y = 0.14;
  hole.scale.set(0.62, 0.42, 0.42);
  lid.add(hole);
  lid.visible = false;
  lid.traverse((o) => (o.userData.noShadow = 1));
  egg.add(lid);
  let rays = null,
    shine = 0;
  egg.position.y = 0.9 * size;
  egg.scale.setScalar(size);
  nest.scale.setScalar(size * 1.05);
  ink.visible = false;
  ink.userData.noShadow = 1;
  nest.receiveShadow = low.receiveShadow = true;
  root.add(nest, egg, kit.shadow(size));
  let rock = 0,
    rockV = 0,
    flying = 0,
    v = [0, 0],
    side = 1;
  return {
    root,
    egg,
    mat,
    nudge(k = 1) {
      rockV += (rock > 0 ? -1 : 1) * 3.4 * k;
    },
    crack(k) {
      ink.visible = k > 0.01 && !flying;
      const n = ink.geometry.index.count;
      ink.geometry.setDrawRange(0, Math.floor((n / 6) * clamp(k)) * 6);
    },
    /** The lid is lifted and somebody looks out. k: how far, t: the clock of the egg. */
    peek(k, t) {
      lid.visible = k > 0.02;
      top.position.y = 0.42 * k;
      top.rotation.z = kit.calm ? 0 : -0.16 * k;
      const blink = t > 2.6 && t < 2.72 ? 0.12 : 1;
      lid.scale.set(1, k * blink || 0.001, 1);
      lid.position.y = 0.3 * (1 - k * blink);
      if (k > 0.02 && !rays) {
        rays = raysMesh(raysTexture());
        rays.position.set(0, 0.95 * size, -0.55);
        root.add(rays);
      }
      if (rays && !flying) shine = Math.max(shine, k * 0.75);
    },
    open() {
      lid.visible = false;
      if (rays) shine = 1;
      flying = 0.001;
      ink.visible = false;
      v = [1.7, 3.6];
      side = Math.random() < 0.5 ? -1 : 1;
    },
    step(dt) {
      rockV += (-90 * rock - 5 * rockV) * dt;
      rock += rockV * dt;
      egg.rotation.z = kit.calm ? rock * 0.3 : rock;
      egg.position.x = -rock * 0.4 * size;
      if (rays) {
        if (flying > 1.6) shine = Math.max(0, shine - dt * 1.1);
        rays.material.opacity = shine;
        rays.rotation.z += kit.calm ? 0 : dt * 0.35;
        rays.scale.setScalar(size * (3.2 + 2.4 * smooth(flying * 2.5)));
      }
      if (!flying) return true;
      flying += dt;
      if (kit.calm) {
        root.scale.setScalar(clamp(1.6 - flying));
        return flying < 1.6;
      }
      if (flying < 0.7) root.position.z -= dt * 1.1; // room for who came out
      v[1] -= 9.5 * dt;
      top.position.x += side * v[0] * dt;
      top.position.y += v[1] * dt;
      top.rotation.z -= side * 3.2 * dt * (v[0] > 0.05 ? 1 : 0);
      if (top.position.y < -0.92 + 0.5) {
        top.position.y = -0.42;
        v = [v[0] * 0.55, Math.abs(v[1]) * 0.36];
      }
      const away = smooth((flying - 2.6) / 1);
      root.scale.setScalar(Math.max(0.001, 1 - away));
      return flying < 3.7;
    },
    dispose() {
      root.removeFromParent();
      mat.map.dispose();
      mat.dispose();
      ink.material.dispose();
      dark.dispose();
      white.dispose();
      ball.dispose();
      if (rays) {
        rays.geometry.dispose();
        rays.material.map.dispose();
        rays.material.dispose();
      }
      nest.material.dispose();
    },
  };
}
