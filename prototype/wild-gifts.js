// What the child draws for the friends: something tasty, a flower, a cloud, a hill to climb and a rainbow.
import { THREE, clamp } from './worldkit.js';
import { disposeToy } from './finish.js';
import { C, smooth, lerp } from './look-kit.js';
import { RAINBOW } from './wild-place.js';
import { tidyShape } from './lab.js';
import { giftHelp } from './wild-want.js';

const TAU = Math.PI * 2;
const low = (a) => Math.min(...a.points.map((p) => p[1]));
const spring = (o, to, dt, k = 120, d = 9) => {
  o.v += ((to - o.x) * k - o.v * d) * dt;
  o.x += o.v * dt;
  return o.x;
};
const paintAt = (art, x, y) => {
  const g = art.tex.getContext('2d'),
    d = g.getImageData(clamp((x / 2.3 + 0.5) * 512, 0, 511) | 0, clamp((0.5 - y / 2.3) * 512, 0, 511) | 0, 1, 1).data;
  return '#' + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('');
};

function aside(t, kit) {
  const o = kit.things.filter((q) => q !== t && q.kind !== 'cloud' === (t.kind !== 'cloud') && (q.kind !== 'friend' || !q.data.out)).map((q) => kit.where(q)),
    B = kit.bounds(),
    room = (x, z) => Math.min(1.5, ...o.map((q) => Math.hypot(q[0] - x, (q[1] - z) * 0.8)));
  if (room(t.x, t.z) > 1) return;
  let best = [-9];
  for (let i = 0; i <= 8; i++)
    for (let j = 0; j <= 6; j++) {
      const z = lerp(Math.max(B.z0, -3.4), Math.min(B.z1, 1.2), j / 6),
        f = (B.flare || 0) * (B.z1 - z),
        x = lerp(B.x0 - f, B.x1 + f, i / 8),
        v = room(x, z) - 0.05 * Math.hypot(x - t.x, z - t.z);
      if (v > best[0]) best = [v, x, z];
    }
  const b = kit.body(t);
  t.x = +best[1].toFixed(3);
  t.z = +best[2].toFixed(3);
  if (b) b.root.position.set(t.x, kit.ground(t.x, t.z), t.z);
}
// Whatever was drawn large still has room to grow. Then it is shown what it does.
const greet = (t, job, kit) => {
  // the dots always lie in the middle: what was drawn along them makes room for what stands there already
  if (!job.id && job.data && job.data.want) aside(t, kit);
  const most = { flower: 1.5, cloud: 1.4, hill: 1.25 }[t.kind];
  if (!job.id && most && t.s > most) kit.resize(t, most);
  const b = kit.body(t);
  if (b && b.tap) b.tap();
};

// ---- something tasty: friends come and nibble, and it is whole again afterwards
// Object.assign would read a getter once and for ever: the PART keeps its own `base`
const helpedBy = (kind, X, base, more) => Object.defineProperties(giftHelp(kind, X, base, tidyShape), Object.getOwnPropertyDescriptors(more));
export const treat = (X) => ({
  min: 0.5,
  max: 2,
  parts: {
    body: helpedBy('treat', X, '#fff3dc', { finish: 'candy', paper: '#fffaf0' }),
  },
  make(t, kit) {
    const S = 0.46,
      b = kit.standing(t.art, S),
      hop = { x: 0, v: 0 },
      sq = { x: 0, v: 0 },
      col = paintAt(t.art, 0, 0),
      y0 = b.body.position.y;
    let call = 0;
    const food = {
      t,
      bite() {
        sq.v = 5;
        kit.burst(b.root.position.x, b.root.position.y + 0.35, b.root.position.z + 0.2, 7, 0.8, col);
      },
      done() {
        hop.v = 2.6;
        kit.play('puff');
      },
    };
    const invite = () => {
      const p = b.root.position;
      Object.assign(food, { x: p.x, z: p.z, y: p.y + 0.3 * t.s });
      X.near(p.x, p.z, 3).forEach((c) => c.wish('eat', food));
    };
    return {
      ...b,
      step(dt, now) {
        const p = b.root.position;
        p.y = kit.ground(p.x, p.z);
        spring(hop, 0, dt, 60, 5);
        spring(sq, 0, dt);
        b.body.position.y = y0 + Math.max(0, hop.x);
        b.body.scale.set(S * (1 + sq.x * 0.16), S * (1 - sq.x * 0.16), S);
        b.body.rotation.y = kit.calm ? 0 : 0.3 * Math.sin(now * 0.8 + p.x);
        if (call && (call -= dt) <= 0) {
          call = 0;
          invite();
        }
      },
      invite: () => (call = 0.35),
      food() {
        const p = b.root.position;
        return Object.assign(food, { x: p.x, z: p.z, y: p.y + 0.3 * t.s });
      },
      held: (on) => (call = on ? 0 : 0.3),
      tap() {
        hop.v = 2.2;
        invite();
        kit.play('squeak');
      },
      change: null,
    };
  },
  made: (t, job, kit) => {
    const b = kit.body(t);
    if (b && b.invite) b.invite();
  },
});

// ---- a flower: the drawing blooms on a stem
export const flower = (X) => ({
  min: 0.45,
  max: 2.2,
  size: 0.42,
  parts: { body: helpedBy('flower', X, '#ff8fc4', { on: 'scene', finish: 'wool' }) },
  make(t, kit) {
    const root = new THREE.Group(),
      S = 0.36,
      h = 0.95,
      bloom = kit.puffed(t.art, { size: S }),
      green = kit.hero(new THREE.MeshStandardMaterial({ color: 0x3fae5c, roughness: 0.8, side: THREE.DoubleSide })),
      curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.1, h * 0.5, 0), new THREE.Vector3(0, h, 0)),
      stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.032, 7), green),
      leafG = new THREE.SphereGeometry(0.2, 12, 8);
    leafG.scale(1, 0.16, 0.42);
    leafG.translate(0.2, 0, 0);
    const top = new THREE.Group();
    top.position.y = h;
    bloom.position.y = -low(t.art) * S * 0.72;
    top.add(bloom);
    root.add(stem, top, kit.shadow(0.34));
    for (const [y, a] of [
      [0.24, 0.5],
      [0.4, Math.PI - 0.4],
    ]) {
      const l = new THREE.Mesh(leafG, green);
      l.position.set(0.05, y, 0);
      l.rotation.set(0, a, 0.5);
      root.add(l);
    }
    const sway = { x: 0, v: 0 },
      col = paintAt(t.art, 0, 0.1);
    return {
      root,
      step(dt, now) {
        const p = root.position;
        p.y = kit.ground(p.x, p.z);
        spring(sway, 0, dt, 45, 2.6);
        top.rotation.z = sway.x + (kit.calm ? 0 : 0.07 * Math.sin(now * 1.1 + p.x * 2));
        top.position.x = -top.rotation.z * 0.25;
        for (const c of X.friends()) if (Math.hypot(c.x - p.x, c.z - p.z) < 0.5 && c.speed > 0.1) sway.v += dt * 5;
      },
      sniffed() {
        sway.v = 2.4;
        kit.burst(root.position.x, root.position.y + 1.1 * t.s, root.position.z + 0.2, 8, 0.8, col);
        kit.ding(8, 0, 0.05);
      },
      tap() {
        sway.v = 4;
        kit.burst(root.position.x, root.position.y + 1.2 * t.s, root.position.z + 0.2, 20, 1.2, col);
        [4, 6, 9].forEach((n, i) => kit.ding(n, i * 0.08));
        X.near(root.position.x, root.position.z, 2).forEach((c, i) => c.wish('come', { x: root.position.x + (i ? 0.6 : -0.6), z: root.position.z + 0.15 }));
      },
      dispose() {
        disposeToy(bloom);
        stem.geometry.dispose();
        leafG.dispose();
        green.dispose();
      },
    };
  },
  made: greet,
});

// ---- a cloud: hangs in the air and rains colours when it is touched
export const cloud = (X) => ({
  min: 0.5,
  max: 2,
  size: 0.6,
  parts: { body: helpedBy('cloud', X, '#ffffff', { on: 'scene', finish: 'wool' }) },
  make(t, kit) {
    const root = new THREE.Group(),
      S = 0.62,
      soft = kit.puffed(t.art, { size: S, thick: 0.62 }),
      sq = { x: 0, v: 0 };
    let rain = 0,
      drop = 0;
    const high = () => (kit.port ? 3.1 : 2.55) / t.s;
    root.add(soft, kit.shadow(0.7, 0.2));
    soft.position.y = high();
    return {
      root,
      centre: () => root.position.clone().add(new THREE.Vector3(0, high() * t.s, 0)),
      step(dt, now) {
        const p = root.position;
        p.y = kit.ground(p.x, p.z);
        spring(sq, 0, dt, 70, 5);
        soft.position.y = high() + (kit.calm ? 0 : (0.07 * Math.sin(now * 0.7 + p.x)) / t.s);
        soft.position.x = kit.calm ? 0 : 0.16 * Math.sin(now * 0.33 + p.z);
        soft.scale.set(S * (1 + 0.14 * sq.x), S * (1 - 0.14 * sq.x), S);
        if (rain <= 0) return;
        rain -= dt;
        drop -= dt;
        if (drop > 0) return;
        drop = 0.07;
        const a = p.x + (Math.random() - 0.5) * 1.2 * t.s,
          y = p.y + high() * t.s - 0.45 * t.s;
        kit.burst(a, y, p.z + 0.1, 3, 0.5, RAINBOW[(Math.random() * 7) | 0]);
        if (Math.random() < 0.3) kit.ding((Math.random() * 9) | 0, 0, 0.03);
      },
      rain() {
        rain = 2.6;
        sq.v = 3;
        kit.play('snow');
      },
      tap() {
        rain = 2.6;
        sq.v = 5;
        kit.play('snow');
        const p = root.position;
        X.near(p.x, p.z, 3).forEach((c, i) => {
          c.wish('come', { x: p.x + (i - 1) * 1.05, z: p.z + 0.2 + (i % 2) * 0.3 });
          c.wish('dance');
        });
        for (const f of kit.near(p.x, p.z, 1.3)) if (f.kind === 'flower') kit.jump(f);
      },
      dispose: () => disposeToy(soft),
    };
  },
  made: greet,
});

// ---- a hill: the drawing grows out of the ground, and friends walk over it
const COLS = 48,
  ROWS = 18,
  DEEP = 0.85;
function profile(art) {
  const P = art.points,
    x0 = Math.min(...P.map((p) => p[0])),
    x1 = Math.max(...P.map((p) => p[0])),
    base = low(art),
    w = Math.max(0.3, (x1 - x0) / 2);
  let h = Array.from({ length: COLS + 1 }, (_, i) => {
    const x = lerp(x0, x1, i / COLS);
    let top = base;
    for (let k = 0; k < P.length; k++) {
      const a = P[k],
        b = P[(k + 1) % P.length];
      if ((a[0] <= x && b[0] >= x) || (b[0] <= x && a[0] >= x))
        top = Math.max(top, Math.abs(b[0] - a[0]) < 1e-4 ? Math.max(a[1], b[1]) : lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])));
    }
    return (top - base) * smooth(Math.min(i, COLS - i) / 11);
  });
  for (let n = 0; n < 3; n++) h = h.map((v, i) => (i && i < COLS ? (h[i - 1] + 2 * v + h[i + 1]) / 4 : 0));
  const most = Math.max(...h, 0.1),
    k = Math.min(1, (0.95 * w) / most); // never too steep to walk on
  return { h: h.map((v) => v * k), k, x0, w, base, mid: (x0 + x1) / 2 };
}
const across = (v) => (Math.abs(v) >= 1 ? 0 : (1 - v * v) ** 1.6);
export const hill = (X) => ({
  min: 0.5,
  max: 1.8,
  size: 1,
  parts: {
    body: helpedBy('hill', X, '#8fd66a', { on: 'scene', finish: false }),
  },
  make(t, kit) {
    const F = profile(t.art),
      pos = [],
      uv = [],
      col = [],
      idx = [];
    const most = Math.max(...F.h, 0.05);
    for (let j = 0; j <= ROWS; j++)
      for (let i = 0; i <= COLS; i++) {
        const v = (j / ROWS) * 2 - 1,
          y = F.h[i] * across(v),
          x = lerp(-F.w, F.w, i / COLS);
        pos.push(x, y - 0.004, -v * DEEP * -1);
        uv.push((x + F.mid) / 2.3 + 0.5, (F.base + 0.03 + y / F.k) / 2.3 + 0.5);
        const k = lerp(0.62, 1.12, smooth(y / most)) + 0.05 * Math.sin(x * 9 + Math.sin(v * 7) * 1.5) * Math.sin(v * 11 + x * 3);
        col.push(k, k, k);
        if (i && j) {
          const q = j * (COLS + 1) + i;
          idx.push(q - COLS - 2, q - 1, q - COLS - 1, q - COLS - 1, q - 1, q);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(
        g,
        kit.hero(new THREE.MeshStandardMaterial({ map: kit.skin(t.art), vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })),
      ),
      root = new THREE.Group();
    m.receiveShadow = true;
    root.add(m);
    const me = {
      root,
      rise(x, z) {
        const s = root.scale.x || 1,
          u = ((x - root.position.x) / s / F.w + 1) / 2,
          v = (z - root.position.z) / s / DEEP;
        if (u <= 0 || u >= 1 || Math.abs(v) >= 1) return 0;
        const k = u * COLS,
          i = Math.floor(k);
        return s * lerp(F.h[i], F.h[i + 1], k - i) * across(v);
      },
      step() {
        root.position.y = X.bare(root.position.x, root.position.z);
      },
      tap() {
        const p = root.position;
        kit.play('squeak');
        X.near(p.x, p.z, 3).forEach((c, i) => c.wish('come', { x: p.x + (i - 1) * 0.72 * t.s, z: p.z + (i % 2) * 0.35 }));
      },
      change(part, art) {
        if (art.points !== t.art9) return false;
        m.material.map.dispose();
        m.material.map = kit.skin(art);
        return true;
      },
      dispose() {
        X.hills.delete(me);
        g.dispose();
        m.material.map.dispose();
        m.material.dispose();
      },
    };
    Object.defineProperty(t, 'art9', { value: t.art.points, configurable: true });
    X.hills.add(me);
    return me;
  },
  made: greet,
});

// ---- the rainbow gate: its colours are the colours unicorns leave behind, and those of the big rainbow in the sky
const R0 = 0.52,
  arch = (() => {
    const L = [];
    for (let i = 0; i <= 24; i++) L.push([Math.cos(Math.PI * (i / 24)) * 0.98, Math.sin(Math.PI * (i / 24)) * 0.98 - 0.45]);
    for (let i = 24; i >= 0; i--) L.push([Math.cos(Math.PI * (i / 24)) * R0, Math.sin(Math.PI * (i / 24)) * R0 - 0.45]);
    return L.map((p) => p.map((v) => +v.toFixed(3)));
  })();
export function newRainbow() {
  const c = document.createElement('canvas'),
    g = c.getContext('2d'),
    k = 512 / 2.3;
  c.width = c.height = 512;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 512, 512);
  RAINBOW.forEach((q, i) => {
    g.fillStyle = q;
    g.beginPath();
    g.arc(256, 256 + 0.45 * k, lerp(1.02, R0, i / 7) * k, 0, TAU);
    g.fill();
  });
  return { points: arch, relief: null, lines: [arch.concat([arch[0]])], frame: { x: 0, y: 0, s: 0.95 }, tex: c, finish: 'wool' };
}
/** Seven colours from the outside to the inside, read from the painting where the drawing is thickest above its middle. */
export function bandsOf(art) {
  const P = art.points,
    ys = [];
  for (let k = 0; k < P.length; k++) {
    const a = P[k],
      b = P[(k + 1) % P.length];
    if ((a[0] <= 0.02 && b[0] > 0.02) || (b[0] <= 0.02 && a[0] > 0.02)) ys.push(lerp(a[1], b[1], (0.02 - a[0]) / (b[0] - a[0])));
  }
  ys.sort((a, b) => b - a);
  const y1 = ys[0] ?? 0.5,
    y0 = ys[1] ?? y1 - 0.4;
  return Array.from({ length: 7 }, (_, i) => paintAt(art, 0.02, lerp(y1, y0, (i + 0.5) / 7)));
}
export const rainbow = (X) => ({
  min: 0.5,
  max: 1.7,
  // wide as it is, it stands at the back: in front it would hide an egg
  spot(t, kit) {
    const B = kit.bounds(),
      far = (x) => Math.min(9, ...kit.things.filter((o) => o !== t).map((o) => Math.abs(kit.where(o)[0] - x)));
    return [[0.25, 0.5, 0.75].map((k) => lerp(B.x0, B.x1, k)).sort((a, b) => far(b) - far(a))[0], kit.port ? -2.9 : B.z0 + 0.1];
  },
  parts: { body: { base: '#ffb0d8', finish: 'wool', paper: '#f6fbff', demo: arch.filter((_, i) => i % 3 === 0) } },
  make(t, kit) {
    const b = kit.standing(t.art, 1.15, { thick: 0.3 });
    let wave = 0;
    const colours = () => X.colours(t);
    return {
      ...b,
      step(dt) {
        const p = b.root.position;
        p.y = kit.ground(p.x, p.z);
        wave = Math.max(0, wave - dt);
        b.body.rotation.y = kit.calm ? 0 : 0.35 * Math.sin(wave * 9) * wave;
      },
      tap() {
        wave = 1;
        colours();
        const p = b.root.position;
        bandsOf(t.art).forEach((q, i) => {
          kit.burst(p.x + (i - 3) * 0.25, p.y + 1.1 * t.s, p.z + 0.2, 6, 1.2, q);
          kit.ding(11 - i, i * 0.06, 0.07);
        });
        X.near(p.x, p.z, 4).forEach((c, i) => c.wish('run', { x: p.x + (c.x < p.x ? 1.7 : -1.7), z: p.z + 0.25 * i }));
      },
    };
  },
  made: greet,
});

// ---- by themselves: now and then somebody goes to a gift and uses it. Two friends at most at the same time, and never one the child is busy with
const HOW = {
  hill(c, t, b, kit) {
    const p = b.root.position;
    c.wish('go', {
      x: p.x,
      z: p.z,
      done: () => {
        c.wish('jump', { h: 0.45 });
        c.wish('spin');
        kit.ding(9, 0.1, 0.05);
      },
    });
  },
  flower(c, t, b, kit, X) {
    const p = b.root.position,
      s = c.x < p.x ? -1 : 1;
    c.wish('go', {
      x: p.x + s * 0.5,
      z: p.z + 0.12,
      done: () => {
        c.wish('look', { x: p.x, y: 0.9 * t.s, z: p.z });
        if (b.sniffed) b.sniffed();
        X.fx.say(c, 1);
        c.wish('stretch');
      },
    });
  },
  cloud(c, t, b, kit) {
    const p = b.root.position;
    c.wish('go', {
      x: p.x,
      z: p.z + 0.15,
      done: () => {
        if (b.rain) b.rain();
        c.wish('dance');
        c.wish('dance');
      },
    });
  },
  treat: (c, t, b) => b.food && c.wish('eat', b.food()),
  rainbow(c, t, b, kit, X) {
    const p = b.root.position,
      s = c.x < p.x ? 1 : -1;
    // through the gate, and out of it in seven colours
    c.wish('go', {
      x: p.x,
      z: p.z + 0.1,
      done: () => {
        X.fx.say(c, 2);
        kit.burst(p.x, p.y + 0.8, p.z + 0.2, 24, 1.6);
        c.wish('run', { x: p.x + s * 1.3, z: p.z + 1.1 });
      },
    });
  },
};
export function useGifts(dt, kit, X) {
  if (kit.stage !== 'play' || X.star) return;
  X.useIn = (X.useIn ?? 4) - dt;
  if (X.useIn > 0) return;
  X.useIn = 5 + Math.random() * 5;
  if (X.w.night > 0.5) return;
  const gifts = kit.things.filter((t) => HOW[t.kind] && kit.body(t)),
    F = X.friends().filter((c) => c.mode === 'awake' && !c.held && !c.hold && !c.act && !(c.go && !c.go.soft));
  if (!gifts.length || !F.length) {
    X.useIn = 1; // everybody is busy: ask again soon
    return;
  }
  // the newest gift is visited most
  const t = gifts[Math.max(0, gifts.length - 1 - Math.floor(Math.random() ** 2 * gifts.length))],
    p = kit.body(t).root.position,
    c = F.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) + (a.used9 || 0) * 0.8 - Math.hypot(b.x - p.x, b.z - p.z) - (b.used9 || 0) * 0.8)[0];
  c.used9 = (c.used9 || 0) + 1; // so that everybody has a turn
  (X.used = X.used || []).push([t.kind, Math.round(kit.now * 10) / 10]);
  if (X.used.length > 20) X.used.shift();
  HOW[t.kind](c, t, kit.body(t), kit, X);
}
export { C };
