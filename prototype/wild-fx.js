// What friends leave behind: footprints, a rainbow in the child's colours, and picture bubbles. One mesh each, whatever the number of friends.
import * as THREE from 'three';
import { C, canvas, soft, clamp, smooth } from './look-kit.js';

const PRINTS = 70,
  TRAIL = 150,
  TAU = Math.PI * 2;

export function quads(n, mat, order) {
  const g = new THREE.BufferGeometry(),
    idx = [];
  for (let i = 0; i < n; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(Array.from({ length: n }, () => [0, 0, 1, 0, 1, 1, 0, 1]).flat()), 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 16), 4));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  m.renderOrder = order;
  m.userData.noPick = m.userData.noShadow = 1;
  m.raycast = () => {};
  return m;
}
const flat = (map, more) =>
  new THREE.MeshBasicMaterial({
    map,
    vertexColors: true,
    transparent: true,
    forceSinglePass: true, // flat: nothing lies behind itself
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    ...more,
  });

const pawTexture = () =>
  canvas(128, 128, (x) => {
    x.fillStyle = '#fff';
    x.filter = 'blur(2px)';
    x.beginPath();
    x.ellipse(50, 64, 28, 30, 0, 0, TAU);
    x.fill();
    for (const a of [-0.62, 0, 0.62]) {
      x.beginPath();
      x.ellipse(64 + Math.cos(a) * 34, 64 + Math.sin(a) * 38, 17, 11, a, 0, TAU);
      x.fill();
    }
  });
const bandTexture = () =>
  soft(8, 64, (x) => {
    const g = x.createLinearGradient(0, 0, 0, 64);
    for (const [k, a] of [
      [0, 0],
      [0.12, 1],
      [0.88, 1],
      [1, 0],
    ])
      g.addColorStop(k, `rgba(255,255,255,${a})`);
    x.fillStyle = g;
    x.fillRect(0, 0, 8, 64);
  });
// four pictures in one: roar, heart, star, note
const bubbleTexture = () =>
  canvas(512, 512, (x) => {
    const bubble = (a, b, f) => {
      x.save();
      x.translate(a, b);
      x.fillStyle = '#fff';
      x.strokeStyle = '#4a3a78';
      x.lineWidth = 9;
      x.lineJoin = x.lineCap = 'round';
      x.beginPath();
      x.ellipse(128, 112, 104, 84, 0, 0.72 * Math.PI, 2.6 * Math.PI);
      x.lineTo(92, 236);
      x.closePath();
      x.stroke();
      x.fill();
      f();
      x.restore();
    };
    bubble(0, 0, () => {
      x.strokeStyle = '#ff7a3c';
      x.lineWidth = 17;
      for (let i = 0; i < 3; i++) {
        x.beginPath();
        x.arc(62, 112, 32 + i * 34, -0.62, 0.62);
        x.stroke();
      }
    });
    bubble(256, 0, () => {
      x.fillStyle = '#ff5c8f';
      x.beginPath();
      for (let i = 0; i <= 40; i++) {
        const t = (i / 40) * TAU;
        x.lineTo(128 + 16 * Math.sin(t) ** 3 * 3.2, 110 - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 3.1);
      }
      x.fill();
    });
    bubble(0, 256, () => {
      x.fillStyle = '#ffc02e';
      x.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5,
          r = i % 2 ? 26 : 56;
        x.lineTo(128 + Math.cos(a) * r, 116 + Math.sin(a) * r);
      }
      x.fill();
    });
    bubble(256, 256, () => {
      x.fillStyle = x.strokeStyle = '#7a5cf0';
      x.lineWidth = 11;
      x.beginPath();
      x.ellipse(98, 142, 21, 16, -0.3, 0, TAU);
      x.ellipse(160, 130, 21, 16, -0.3, 0, TAU);
      x.fill();
      x.beginPath();
      x.moveTo(115, 138);
      x.lineTo(115, 76);
      x.lineTo(177, 64);
      x.lineTo(177, 126);
      x.stroke();
    });
  });

export function makeFx(kit) {
  const paw = quads(PRINTS, flat(pawTexture()), 2),
    bow = quads(TRAIL, flat(bandTexture()), 5),
    talk = quads(8, flat(bubbleTexture(), { depthTest: false }), 30);
  kit.world.add(paw, bow, talk);
  const prints = [],
    trails = new Map(),
    bubbles = [];
  let pi = 0,
    colours = [],
    shake = 0,
    off = [0, 0];
  const quad = (m, i, p, c, a) => {
    m.geometry.attributes.position.array.set(p, i * 12);
    for (let k = 0; k < 4; k++) m.geometry.attributes.color.array.set([c.r, c.g, c.b, Array.isArray(a) ? a[k] : a], i * 16 + k * 4);
  };
  const dark = C(0x3c4a30),
    edge = new THREE.Vector3();
  let land = null; // the ground of a journey
  const floor = (x, z) => (land ? land(x, z) : kit.ground(x, z));
  return {
    /** Another land from now on: what was left behind in the old one is gone. */
    on(f) {
      land = f;
      prints.length = pi = 0;
      trails.clear();
      bubbles.length = 0;
    },
    /** The camera is put to its place by somebody else in every picture; the trembling goes on. */
    free() {
      kit.cam.position.x -= off[0];
      kit.cam.position.y -= off[1];
      off = [0, 0];
    },
    colours(l) {
      colours = l.map(C);
    },
    print(x, z, h, s) {
      const c = Math.cos(h) * s,
        d = Math.sin(h) * s,
        y = (a, b) => floor(a, b) + 0.015,
        P = [
          [-1, 1],
          [1, 1],
          [1, -1],
          [-1, -1],
        ].flatMap(([a, b]) => {
          const px = x + a * c - b * d,
            pz = z + a * d + b * c;
          return [px, y(px, pz), pz];
        });
      prints[pi] = { p: P, t: 0 };
      pi = (pi + 1) % PRINTS;
    },
    /** Every frame while c gallops. */
    trail(c) {
      let t = trails.get(c);
      if (!t) trails.set(c, (t = []));
      const y = (land ? c.y : kit.ground(c.x, c.z)) + (c.air || 0) + 0.34 * c.size,
        l = t[t.length - 1];
      if (!l || Math.hypot(l.x - c.x, l.z - c.z) > 0.13) t.push({ x: c.x, y, z: c.z, w: 0.36 * c.size, t: 0 });
      if (t.length > 36) t.shift();
    },
    say(c, i) {
      const old = bubbles.find((b) => b.c === c);
      if (old) Object.assign(old, { i, t: Math.min(old.t, 0.2) });
      else if (bubbles.length < 8) bubbles.push({ c, i, t: 0 });
    },
    shake(k) {
      if (!kit.calm) shake = Math.min(0.07, shake + k);
    },
    forget(c) {
      trails.delete(c);
      const i = bubbles.findIndex((b) => b.c === c);
      if (i >= 0) bubbles.splice(i, 1);
    },
    /** The camera was put to a new place. */
    rest() {
      off = [0, 0];
      shake = 0;
    },
    step(dt, now) {
      const cam = kit.cam;
      // ---- the ground trembles softly under a stomp
      if (shake > 0.0005 || off[0] || off[1]) {
        cam.position.x -= off[0];
        cam.position.y -= off[1];
        shake *= Math.exp(-dt * 7);
        off = shake > 0.0005 ? [Math.sin(now * 47) * shake * 0.4, Math.sin(now * 61) * shake] : [0, 0];
        cam.position.x += off[0];
        cam.position.y += off[1];
        cam.updateMatrixWorld(true);
      }
      let n = 0;
      for (const q of prints) {
        q.t += dt;
        const a = 0.34 * clamp(q.t * 12) * smooth((9 - q.t) / 5);
        if (a > 0) quad(paw, n++, q.p, dark, a);
      }
      finish(paw, n);
      // ---- rainbows
      n = 0;
      const B = colours.length;
      for (const [c, t] of trails) {
        for (const p of t) p.t += dt;
        while (t.length && t[0].t > 2.4) t.shift();
        if (!t.length) trails.delete(c);
        const step = B * t.length * trails.size > TRAIL ? Math.ceil((B * t.length * trails.size) / TRAIL) : 1;
        for (let i = step; i < t.length; i += step) {
          const p = t[i - step],
            q = t[i],
            fade = (o, k) => 0.85 * smooth((2.4 - o.t) / 1.6) * clamp((t.length - k) / 3) * clamp(k / 5),
            rise = (o) => 0.35 * smooth(o.t / 2.4);
          for (let b = 0; b < B && n < TRAIL; b++) {
            const u0 = 1.35 - (b / B) * 2.7,
              u1 = u0 - 3 / B,
              a = fade(p, i - step),
              e = fade(q, i);
            quad(
              bow,
              n++,
              [p.x, p.y + rise(p) + u1 * p.w, p.z, q.x, q.y + rise(q) + u1 * q.w, q.z, q.x, q.y + rise(q) + u0 * q.w, q.z, p.x, p.y + rise(p) + u0 * p.w, p.z],
              colours[b],
              [a, e, e, a],
            );
          }
        }
      }
      finish(bow, n);
      // ---- bubbles
      n = 0;
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.t += dt;
        if (b.t > 1.7) {
          bubbles.splice(i, 1);
          continue;
        }
        const k = Math.min(1, b.t / 0.16) * smooth((1.7 - b.t) / 0.25),
          h = b.c.spot('head'),
          s = 0.46 * k * (0.7 + 0.5 * b.c.size),
          side = (b.side = b.side || (kit.px(edge.set(h.x + 1.2 * b.c.size + 0.12, h.y, h.z))[0] > kit.W - 76 ? -1 : 1)), // never behind the buttons on the right
          x = h.x + side * (0.62 * s + 0.12),
          y = h.y + s * 0.95 + 0.1;
        const u = (b.i % 2) / 2,
          v = b.i < 2 ? 0.5 : 0;
        talk.geometry.attributes.uv.array.set(side > 0 ? [u, v, u + 0.5, v, u + 0.5, v + 0.5, u, v + 0.5] : [u + 0.5, v, u, v, u, v + 0.5, u + 0.5, v + 0.5], n * 8);
        quad(talk, n++, [x - s, y - s, h.z, x + s, y - s, h.z, x + s, y + s, h.z, x - s, y + s, h.z], C(0xffffff), 1);
      }
      if (n) talk.geometry.attributes.uv.needsUpdate = true;
      finish(talk, n);
    },
  };
}
function finish(m, n) {
  m.visible = n > 0;
  m.geometry.setDrawRange(0, n * 6);
  if (!n) return;
  m.geometry.attributes.position.needsUpdate = m.geometry.attributes.color.needsUpdate = true;
}
