// The stand of all animals, for t_look.mjs only: shaky drawings as a child of four makes them, each in a small window of one picture.
import * as THREE from 'three';
import { artFrom } from './worldkit.js';
import { mend } from './wants.js';
import { readCreature, makeCreature, LOOKS, ANIMALS, freeCreatures } from './creatures.js';

// drawn by hand from memory, not traced from the animals: other proportions, some look to the left, legs as sticks or stumps, some open, some several strokes
export const DRAWN = {
  cat: [[[-0.82, 0.62], [-0.9, 0.3], [-0.72, 0.05], [-0.5, 0.12], [0.1, 0.1], [0.12, 0.45], [0.2, 0.78], [0.36, 0.55], [0.56, 0.55], [0.74, 0.8], [0.78, 0.4], [0.72, 0.12], [0.5, 0], [0.44, -0.3], [0.46, -0.72], [0.3, -0.74], [0.24, -0.36], [-0.3, -0.36], [-0.34, -0.74], [-0.52, -0.72], [-0.52, -0.3], [-0.62, -0.1], [-0.76, 0.15], [-0.74, 0.55]]],
  dog: [[[0.85, 0.4], [0.62, 0.12], [-0.2, 0.14], [-0.3, 0.5], [-0.24, 0.72], [-0.5, 0.78], [-0.72, 0.5], [-0.95, 0.42], [-0.92, 0.22], [-0.6, 0.16], [-0.46, -0.1], [-0.48, -0.66], [-0.3, -0.7], [-0.24, -0.26], [0.36, -0.24], [0.4, -0.7], [0.6, -0.66], [0.62, -0.1], [0.72, 0.05], [0.95, 0.36]]],
  rabbit: [[[-0.62, -0.2], [-0.5, 0.2], [-0.1, 0.24], [0.08, 0.3], [0.02, 0.9], [0.14, 0.94], [0.2, 0.42], [0.28, 0.42], [0.34, 0.92], [0.46, 0.88], [0.42, 0.36], [0.6, 0.2], [0.56, 0], [0.36, -0.08], [0.34, -0.52], [0.16, -0.54], [0.1, -0.34], [-0.2, -0.36], [-0.22, -0.56], [-0.56, -0.56], [-0.6, -0.36], [-0.74, -0.3], [-0.74, -0.16], [-0.62, -0.2]]],
  duck: [[[-0.85, 0.25], [-0.5, 0.05], [0.05, 0.06], [0.14, 0.36], [0.12, 0.6], [0.3, 0.8], [0.52, 0.72], [0.58, 0.55], [0.9, 0.5], [0.88, 0.4], [0.56, 0.38], [0.46, 0.2], [0.52, -0.1], [0.3, -0.36], [-0.2, -0.42], [-0.6, -0.22], [-0.85, 0.25]], [[-0.1, -0.4], [-0.1, -0.75], [0.05, -0.76]], [[0.16, -0.38], [0.17, -0.74], [0.32, -0.75]]],
  hedgehog: [[[-0.8, -0.35], [-0.78, 0.1], [-0.6, 0.02], [-0.55, 0.36], [-0.34, 0.2], [-0.2, 0.5], [0, 0.26], [0.16, 0.42], [0.26, 0.14], [0.5, 0.06], [0.84, -0.2], [0.8, -0.32], [0.5, -0.36], [0.44, -0.52], [0.3, -0.52], [0.26, -0.38], [-0.4, -0.38], [-0.44, -0.54], [-0.6, -0.52], [-0.62, -0.36], [-0.8, -0.35]]],
  horse: [[[0.86, 0.1], [0.72, 0.28], [0.1, 0.24], [-0.26, 0.34], [-0.42, 0.78], [-0.5, 0.95], [-0.58, 0.8], [-0.92, 0.56], [-0.88, 0.4], [-0.6, 0.48], [-0.52, 0.1], [-0.44, -0.12], [-0.48, -0.86], [-0.34, -0.86], [-0.26, -0.18], [0.4, -0.16], [0.44, -0.84], [0.6, -0.84], [0.62, 0], [0.76, -0.4], [0.94, -0.36], [0.86, 0.1]]],
  longneck: [[[-0.98, -0.3], [-0.6, 0.02], [-0.2, 0.16], [0.16, 0.06], [0.32, 0.36], [0.36, 0.8], [0.56, 0.92], [0.84, 0.8], [0.82, 0.68], [0.56, 0.68], [0.54, 0.3], [0.42, -0.1], [0.38, -0.66], [0.18, -0.66], [0.14, -0.28], [-0.26, -0.28], [-0.3, -0.64], [-0.5, -0.64], [-0.52, -0.2], [-0.98, -0.3]]],
  threehorn: [[[-0.95, -0.1], [-0.5, 0.26], [0.1, 0.3], [0.2, 0.62], [0.42, 0.4], [0.6, 0.72], [0.62, 0.34], [0.84, 0.36], [0.76, 0.1], [0.86, -0.06], [0.56, -0.16], [0.36, -0.16], [0.36, -0.6], [0.12, -0.6], [0.08, -0.26], [-0.34, -0.26], [-0.36, -0.6], [-0.6, -0.6], [-0.6, -0.16], [-0.95, -0.1]]],
  plateback: [[[0.95, -0.2], [0.7, 0.06], [0.6, 0.32], [0.46, 0.18], [0.3, 0.52], [0.16, 0.28], [-0.04, 0.6], [-0.18, 0.26], [-0.36, 0.42], [-0.42, 0.1], [-0.62, 0], [-0.88, -0.06], [-0.86, -0.22], [-0.56, -0.22], [-0.42, -0.24], [-0.42, -0.56], [-0.22, -0.58], [-0.18, -0.26], [0.24, -0.26], [0.28, -0.58], [0.48, -0.56], [0.48, -0.2], [0.95, -0.2]]],
  bigjaw: [[[-0.95, -0.22], [-0.5, 0], [-0.2, 0.3], [-0.04, 0.72], [0.2, 0.92], [0.66, 0.84], [0.7, 0.62], [0.4, 0.58], [0.62, 0.46], [0.3, 0.4], [0.28, 0.16], [0.5, 0.1], [0.26, 0.02], [0.2, -0.3], [0.26, -0.84], [-0.06, -0.86], [-0.06, -0.4], [-0.16, -0.38], [-0.2, -0.82], [-0.4, -0.82], [-0.36, -0.24], [-0.95, -0.22]]],
  flyer: [[[-0.9, 0.62], [-0.3, 0.72], [0.02, 0.2], [0.24, 0.3], [0.2, 0.52], [0.4, 0.44], [0.92, 0.3], [0.5, 0.18], [0.3, -0.04], [0, -0.2], [-0.1, -0.46], [-0.2, -0.2], [-0.5, -0.26], [-0.36, 0], [-0.7, 0.1], [-0.6, 0.34], [-0.9, 0.62]]],
  unicorn: [[[-0.9, 0.2], [-0.62, 0.24], [0, 0.2], [0.24, 0.3], [0.36, 0.62], [0.46, 0.72], [0.62, 1.04], [0.6, 0.66], [0.88, 0.42], [0.8, 0.28], [0.56, 0.36], [0.5, 0.1], [0.42, -0.8], [0.26, -0.8], [0.22, -0.2], [-0.36, -0.2], [-0.4, -0.8], [-0.56, -0.8], [-0.6, 0], [-0.72, 0.1], [-0.86, -0.36], [-0.98, -0.3], [-0.9, 0.2]]],
  pegasus: [[[0.9, 0.2], [0.6, 0.18], [0.36, 0.2], [0.6, 0.82], [0.2, 0.7], [-0.1, 0.22], [-0.26, 0.3], [-0.38, 0.66], [-0.46, 0.8], [-0.56, 0.66], [-0.84, 0.42], [-0.76, 0.28], [-0.54, 0.36], [-0.46, 0], [-0.44, -0.8], [-0.28, -0.8], [-0.22, -0.22], [0.36, -0.2], [0.42, -0.8], [0.56, -0.78], [0.6, 0], [0.8, -0.3], [0.92, -0.24], [0.9, 0.2]]],
  dragon: [[[-0.98, 0.1], [-0.7, -0.06], [-0.4, 0.08], [-0.5, 0.64], [-0.2, 0.5], [0, 0.6], [0.06, 0.2], [0.24, 0.3], [0.26, 0.62], [0.42, 0.74], [0.82, 0.6], [0.8, 0.42], [0.56, 0.36], [0.46, 0], [0.4, -0.6], [0.2, -0.6], [0.14, -0.3], [-0.26, -0.3], [-0.3, -0.6], [-0.5, -0.6], [-0.52, -0.22], [-0.8, -0.24], [-0.98, 0.1]]],
};
// what also happens: a potato, a line, a front view, a tall column, a tiny scribble, a star
const LOST = {
  potato: [[[-0.7, 0], [-0.4, 0.4], [0.2, 0.45], [0.7, 0.2], [0.6, -0.3], [0, -0.45], [-0.5, -0.35], [-0.7, 0]]],
  line: [[[-0.8, 0.1], [-0.3, 0.3], [0.2, 0.05], [0.8, 0.3]]],
  front: [[[-0.4, 0.1], [-0.5, 0.8], [-0.2, 0.62], [0.2, 0.62], [0.5, 0.82], [0.4, 0.1], [0.5, -0.5], [0.3, -0.8], [0.1, -0.5], [-0.1, -0.5], [-0.3, -0.8], [-0.5, -0.5], [-0.4, 0.1]]],
  column: [[[-0.15, -0.9], [-0.2, 0.9], [0.18, 0.92], [0.2, -0.9], [-0.15, -0.9]]],
  tiny: [[[0, -0.7], [0.12, -0.6], [0.05, -0.5], [-0.1, -0.55], [0.02, -0.68]]],
  sticks: [[[-0.6, 0.1], [0.5, 0.12]], [[-0.5, 0.1], [-0.55, -0.6]], [[-0.3, 0.1], [-0.28, -0.6]], [[0.25, 0.1], [0.24, -0.6]], [[0.45, 0.1], [0.5, -0.62]], [[0.5, 0.12], [0.62, 0.5], [0.9, 0.44], [0.7, 0.24], [0.5, 0.12]]],
};
const INK = { cat: ['#f39a3c', '#fff0d8'], dog: ['#c98a52', '#fff3e0'], rabbit: ['#e9dccb', '#ff9ec2'], duck: ['#ffd62e', '#ffffff'], hedgehog: ['#c08a5a', '#7a4a2a'], horse: ['#a8683a', '#f0d0a0'], longneck: ['#58b86a', '#ffe066'], threehorn: ['#5aa6e0', '#ff9a4a'], plateback: ['#f2a03c', '#2ea26a'], bigjaw: ['#e0584a', '#ffd23d'], flyer: ['#9a78e8', '#ffd23d'], unicorn: ['#ffffff', '#ffc4e4'], pegasus: ['#bfe4ff', '#ffffff'], dragon: ['#36b28a', '#ffd23d'] };
let seed = 5;
const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0), seed / 4294967296);
/** The hand of a four-year-old: corners cut, the line trembles, the ends do not meet. */
function shaky(strokes, amount = 0.028) {
  return strokes.map((s) => {
    const o = [];
    for (let i = 0; i < s.length - 1; i++)
      for (let k = 0; k < 7; k++) {
        const t = k / 7,
          q = (j) => s[Math.max(0, Math.min(s.length - 1, i + j))],
          c = (d) => 0.5 * (2 * q(0)[d] + (q(1)[d] - q(-1)[d]) * t + (2 * q(-1)[d] - 5 * q(0)[d] + 4 * q(1)[d] - q(2)[d]) * t * t + (3 * q(0)[d] - q(-1)[d] - 3 * q(1)[d] + q(2)[d]) * t * t * t);
        o.push([c(0), c(1)]);
      }
    let a = 0,
      b = 0;
    return o.slice(0, -4).map(([x, y]) => ((a = a * 0.8 + (rnd() - 0.5) * amount), (b = b * 0.8 + (rnd() - 0.5) * amount), [x * 0.86 + a, y * 0.86 + b - 0.05]));
  });
}
function artOf(k, plain) {
  seed = 5 + k.length * 77 + k.charCodeAt(1);
  const c = INK[k] || ['#9ad06a', '#ff8fb0'],
    a = artFrom(shaky(DRAWN[k] || LOST[k]), { mend: (s) => mend(s), base: c[0] });
  if (!plain) {
    // crayon scribble of a second colour
    const g = a.tex.getContext('2d');
    g.strokeStyle = c[1];
    g.lineWidth = 15;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    for (let i = 0; i < 9; i++) g.lineTo(190 + (i % 2) * 90 + rnd() * 26, 236 + i * 13 + rnd() * 9);
    g.stroke();
  }
  return a;
}
const W = 340,
  H = 300,
  canvas = document.createElement('canvas');
document.body.style.margin = 0;
document.body.append(canvas);
const R = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFShadowMap;
R.toneMapping = THREE.NeutralToneMapping;
R.setPixelRatio(1);
R.info.autoReset = false;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#cfe8f6');
scene.add(new THREE.HemisphereLight(0xcdeaff, 0xa8c890, 1.5));
const sun = new THREE.DirectionalLight(0xfff2da, 2.7);
sun.position.set(-2, 6, 5);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 14 });
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.bias = -0.002;
scene.add(sun);
const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8fcf6a', roughness: 1 }));
floor.receiveShadow = true;
scene.add(floor);
const cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 60);
let L = [];
const world = { bounds: { x0: -3, x1: 3, z0: -1.2, z1: 1.6 }, others: [], avoid: [], night: 0 };
window.STAND = {
  LOOKS,
  ids: Object.keys(DRAWN),
  lost: Object.keys(LOST),
  /** list: [{ id, want, look, free, plain, turn, near, wish }] */
  set(list) {
    for (const q of L) q.c.dispose();
    const t0 = performance.now();
    L = list.map((q) => {
      const art = q.points ? { points: q.points, relief: null, tex: null } : artOf(q.id, q.plain),
        a = performance.now(),
        want = q.free ? null : q.want || q.id,
        plan = readCreature(art.points, art.relief, art.tex, { want }),
        b = performance.now(),
        c = makeCreature(plan, { kind: q.kind || (/horn$|neck|plate|jaw|flyer/.test(q.id) ? 'dino' : 'pet'), size: q.size || 0.5, texture: art.tex, want, look: q.look, face: q.face });
      const e = performance.now();
      scene.add(c.object);
      c.place(0, 0);
      c.hold = true;
      return { c, q, art, plan, ms: [b - a, e - b].map((v) => +v.toFixed(1)), tri: c.mesh.geometry.userData.range.full[1] / 3 };
    });
    return L.map((l) => [l.q.id, l.plan.gait, l.plan.dir, l.plan.animal ? +l.plan.animal.score.toFixed(2) : '', l.ms, l.tri]);
  },
  step(s, n = 60) {
    for (let i = 0; i < s * n; i++) for (const { c } of L) c.update(1 / n, world);
  },
  each: (f) => L.map((l, i) => f(l.c, i, l)),
  draw(cols = 4, { turn = 0, drawing = false, high = 0, k = 1 } = {}) {
    const rows = Math.ceil(L.length / cols);
    R.setSize(cols * W, rows * H);
    R.setScissorTest(true);
    R.info.reset();
    const p = document.querySelectorAll('.d9');
    p.forEach((e) => e.remove());
    L.forEach((l, i) => {
      for (const o of L) o.c.object.visible = o === l;
      const x = (i % cols) * W,
        y = Math.floor(i / cols) * H,
        s = l.c.size,
        a = l.q.turn ?? turn,
        near = l.q.near || k,
        top = Math.max(1.5, l.plan.box.h) * s,
        d = (4.6 * Math.max(top / 0.82, (l.plan.box.w * s) / 0.96)) / near / 2.05,
        mid = ((l.plan.box.x0 + l.plan.box.x1) / 2 - l.c.ox) * s * (l.plan.view === 'side' ? l.plan.dir * Math.cos(l.c.heading) : 1),
        m = l.q.near ? l.c.spot('eye') : new THREE.Vector3(l.c.x + mid, l.c.y + l.c.air + (l.c.alt || 0) + top * 0.48, l.c.z);
      cam.position.set(m.x + Math.sin(a) * d, m.y + d * (0.13 + high), m.z + Math.cos(a) * d);
      cam.lookAt(m);
      R.setViewport(x, (rows - 1) * H - y, W, H);
      R.setScissor(x, (rows - 1) * H - y, W, H);
      R.render(scene, cam);
      if (drawing) {
        const e = document.createElement('canvas');
        e.className = 'd9';
        e.width = e.height = 92;
        e.style.cssText = `position:absolute;left:${x + 4}px;top:${y + 4}px;background:#fff;border-radius:8px`;
        const g = e.getContext('2d');
        g.beginPath();
        l.art.points.forEach(([u, v]) => g.lineTo(46 + u * 42, 46 - v * 42));
        g.closePath();
        g.fillStyle = (INK[l.q.id] || ['#ccc'])[0];
        g.fill();
        g.lineWidth = 2;
        g.stroke();
        document.body.append(e);
      }
    });
    return { calls: R.info.render.calls, triangles: R.info.render.triangles };
  },
  free: freeCreatures,
  ANIMALS,
};
