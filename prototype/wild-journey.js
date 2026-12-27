// The journey: the child's own friends walk through the land. Three times the way ends, and the child draws what helps, straight into the scene.
// Any line works. At the end lies a nest with a new egg. The land for it is built when the journey starts and freed after it (wild-way.js).
//
//   journeyButton(kit, X)  the button that starts it        journeyRow(kit)   the buttons on the way, or null
//   journeyTouch(type, id, p, kit)  every finger, see `hands` in worldkit.js        journeyStep(dt, now, kit)  true while friends are away
//   Stage `journey`. kit.state.journey = { at: how many places are behind them, draw: [lines of place 0, 1, 2] }: enough to go on after closing the app.
//   The friends keep their places at home: `held9` tells the kit to leave their bodies alone, so nothing of the journey gets into their saved places.
import * as THREE from 'three';
import { PIC, pic, at, crayon } from './worldkit.js';
import { EGGPIC, newEgg } from './wild-life.js';
import { RAINBOW } from './wild-place.js';
import { bandsOf } from './wild-gifts.js';
import { wayBit, wayAt, WAYS, TALL, FEAST, OFFERS, planWay, makeCraft, HI, ROCK, RIVER, CAVE, NEST, LAMPZ } from './wild-way.js';
import { clamp, lerp, smooth, decal } from './look-kit.js';

const PAUSE = 1.3, // so long nothing is drawn: then the friends try it
  LINES = 24,
  DOTS = 170;
// where everybody stands behind the first one: [back, to the side]
const FORM = [
  [0, 0.1],
  [1, -0.75],
  [1.05, 0.85],
  [2, -0.1],
  [2.05, -1.35],
  [2.1, 1.3],
  [3, -0.8],
  [3.1, 0.6],
];
// upright there is more room below than beside: they wait in one row down the meadow, five and more in two
const TALLFORM = [
  [0, 0.1],
  [0.05, 2.1],
  [0.3, -1.25],
  [-0.2, 3.7],
  [0.85, 1.1],
  [0.85, -0.55],
  [0.85, 2.9],
  [0.85, 4.4],
];
// before the cave the meadow is free
const CAVEFORM = [
  [0, 0.1],
  [0.05, 2.1],
  [-1.3, 2.9],
  [-2.7, 2.9],
  [0, 3.8],
  [-1.4, 4.4],
  [-2.9, 4.4],
  [-3.9, 3.4],
];
let J = null,
  X = null,
  wish9 = 0, // the child asked for a journey while there was nobody to go
  v = new THREE.Vector3(),
  M = new THREE.Matrix4(),
  ZERO = new THREE.Matrix4().makeScale(0.0001, 0.0001, 0.0001);
export const journeyMeet = (kit, x) => {
  X = x;
  if (J) forget();
};
const r2 = (q) => Math.round(q * 100) / 100,
  out = (kit) => kit.things.filter((t) => t.kind === 'friend' && t.data.out && kit.body(t) && kit.body(t).friend);

// ---- buttons
const DINO = '<path d="M0 0c3-5 8-6 12-4 1-5 2-9 6-9 3 0 5 2 5 4 0 1.500-1 2-3 2-1 0-1 3-2 5v7h-3v-4h-5v4H7V1C4 1 2 1 0 0z" ';
const bloom = (x, y, c) =>
  [0, 1, 2, 3, 4].map((k) => `<circle cx="${(x + 4.6 * Math.sin(k * 1.257)).toFixed(1)}" cy="${(y - 4.6 * Math.cos(k * 1.257)).toFixed(1)}" r="3.6" fill="${c}" stroke="#1b2a63" stroke-width="1.2"/>`).join('') +
  `<circle cx="${x}" cy="${y}" r="3" fill="#fff3a8" stroke="#1b2a63" stroke-width="1.2"/>`;
const GO = pic(
  '<path d="M2 40c8-4 10-4 14-4M32 36c6-2 9-2 14-2v10H2z" fill="#8fd66a" stroke="#1b2a63" stroke-width="2"/><path d="M16 45c-1-4-1-6 0-9h16c1 3 1 6 0 9z" fill="#57c4e8"/>' +
    '<path d="M13 36c5-8 17-8 22 0" stroke="#1b2a63" stroke-width="7.400"/><path d="M13 36c5-8 17-8 22 0" stroke="#d9984f" stroke-width="4.200"/>' +
    at(DINO + 'fill="#ff9fb8" stroke="#1b2a63" stroke-width="1.900"/>', 9, 22, 1) +
    '<path d="M35 9h9m-4-4.500L44.500 9 40 13.500" stroke="#ff8a1f" stroke-width="3.400"/>',
);
const HOME = pic(
  '<path d="M4 40c10-5 30-5 40 0v5H4z" fill="#8fd66a"/><path d="M10 24v16h28V24L24 11z" fill="#fff0d0" stroke="#1b2a63" stroke-width="2.600"/><path d="M5 26L24 8l19 18" stroke="#ff7a5c" stroke-width="5"/>' +
    '<path d="M20 40V30a4 4 0 0 1 8 0v10z" fill="#b97a45" stroke="#1b2a63" stroke-width="2.200"/>',
);
export function journeyButton(kit, x) {
  X = x;
  return { id: 'journey', name: 'Go on a journey', bg: '#d6f3ff', pic: GO, tap: () => start(kit) };
}
export function journeyRow(kit) {
  if (kit.stage !== 'journey') return null;
  const d = J && !J.leaving && J.at < 3 ? J.lines : [],
    row = [{ id: 'journey-home', name: 'Go home', pic: HOME, tap: () => leave(kit) }];
  if (J && J.at === 3 && J.phase === 'nest')
    row.push({
      id: 'journey-egg',
      name: kit.full ? 'A surprise' : 'Paint the new egg',
      bg: '#ffe9a8',
      // no room for one more at home: this egg is full of flowers
      pic: kit.full ? pic(at(EGGPIC, 0, 4, 0.9) + bloom(13, 13, '#ff8fc8') + bloom(36, 11, '#6cc4ff') + bloom(39, 34, '#ffb52e')) : pic(EGGPIC + '<circle cx="18" cy="20" r="3.400" fill="#ff8f6b"/><circle cx="29" cy="25" r="3.800" fill="#58b98a"/>' + crayon(30, 44, '#e8408a')),
      tap: () => takeEgg(kit),
    });
  else if (d.length && !J.ways[J.at])
    row.push(
      { id: 'journey-undo', name: 'Take the last line back', pic: PIC.undo, tap: () => undo(kit) },
      { id: 'journey-ready', name: 'Ready', bg: '#1f9d57', gap: 1, pic: PIC.check, tap: () => settle(kit) },
    );
  return row;
}

// ---- start and end
function start(kit) {
  if (kit.stage !== 'play' || J) return;
  if (!out(kit).length) {
    // nobody is there yet: an egg comes first, and the journey begins when its friend has hatched
    wish9 = 1;
    const t = kit.things.find((q) => q.kind === 'friend');
    if (t && t.art) kit.ding(4);
    else if (t) kit.begin({ kind: 'friend', id: t.id, part: 'body' });
    else if (kit.full) (kit.things.forEach(kit.jump), kit.ding(1));
    else kit.recolour(kit.add('friend', { parts: { egg: newEgg(X.mood) } }), 'egg');
    return;
  }
  wish9 = 0;
  kit.state.journey = { at: 0, draw: [[], [], []] };
  kit.mode('journey');
  kit.play('whoosh');
  [2, 4, 6, 9].forEach((n, i) => kit.ding(n, i * 0.09, 0.08));
  setup(kit, false);
}
function veilOf(kit) {
  const root = kit.root,
    e = document.createElement('div');
  e.className = 'way9';
  e.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0';
  root.insertBefore(e, root.querySelector('canvas[aria-label]'));
  return e;
}
/** again: the app was closed on the way, so the friends are out there at once. */
function setup(kit, again) {
  const s = kit.state.journey,
    list = (q) => (Array.isArray(q) ? q.filter((l) => Array.isArray(l) && l.length && l.every((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))) : []),
    a = s.at | 0;
  s.at = clamp(a, 0, 3);
  s.draw = [0, 1, 2].map((i) => list(s.draw && s.draw[i]));
  J = {
    kit,
    place: X.place,
    veil: veilOf(kit),
    dark: again ? 1 : 0, // the soft curtain between home and the way
    leaving: '',
    phase: 'out', // out: still at home; go, wait, test, cross, nest
    at: s.at,
    get lines() {
      return s.draw[J.at] || [];
    },
    ways: [null, null, null],
    crafts: [null, null, null],
    party: [],
    all: [],
    t: 0,
    idle: 0,
    fingers: new Map(),
    cam: null,
    x: 0,
    vx: 0,
    bob: { x: 0, v: 0 },
    glow: 0,
    pop: new Set(),
    gen: null,
    land: null,
    said: 0,
  };
  X.journey = J;
  if (J.dark) paintVeil(kit);
  const f = [...X.kit.things].filter((t) => t.kind === 'rainbow' && t.art).at(-1);
  J.bands = f ? bandsOf(f.art) : RAINBOW;
  J.gen = wayBit(kit, X.place.stock, X.mood, J.bands);
}
/** The graphics are gone or the world is closed: only the memory of it is left. */
function forget() {
  if (!J) return;
  J.veil.remove();
  for (const c of J.crafts) if (c) c.dispose();
  if (J.land) J.land.dispose();
  if (J.halo) (J.halo.geometry.dispose(), J.halo.material.dispose());
  J = X.journey = null;
}
export function journeyStop() {
  forget();
  wish9 = 0;
}
/** Everybody is at home again, and what the journey was built of is freed. */
function end(kit) {
  const j = J;
  if (!j) return;
  if (j.there) {
    const V = kit.view;
    for (const f of j.party) back(kit, f);
    for (const t of kit.things) {
      const b = kit.body(t);
      if (b) b.root.visible = true;
    }
    X.place.away(false);
    X.place.turn(kit.port);
    X.fx.on(null);
    X.fx.free();
    V.cam.position.copy(j.cam.p);
    V.cam.quaternion.copy(j.cam.q);
    V.cam.fov = j.cam.f;
    V.cam.updateProjectionMatrix();
    V.cam.updateMatrixWorld(true);
    sun(kit, 0);
    if (j.desk) {
      V.cam.add(V.desk);
      V.desk.position.copy(j.desk);
      if (kit.stage !== 'paint') V.desk.intensity = 0;
    }
    V.stale();
  } else for (const f of j.party) back(kit, f);
  delete kit.state.journey;
  forget();
  X.herd = null;
  kit.save(100);
}
function back(kit, f) {
  const b = kit.body(f.t),
    c = f.c;
  if (!b || b.friend !== c) return;
  c.wish('stop');
  c.still(false);
  c.flight = 0;
  c.resize(f.size);
  c.home = f.home;
  c.place(f.t.x, f.t.z, 0.3);
  b.held9 = false;
  b.root.position.set(f.t.x, kit.ground(f.t.x, f.t.z), f.t.z);
  b.at = [f.t.x, f.t.z];
  c.update(0.001, X.w);
  if (kit.stage === 'play') c.wish('jump', { h: 0.4 });
}
function leave(kit, then) {
  if (!J || J.leaving) return;
  J.leaving = 'home';
  J.then = then;
  J.fingers.clear();
  kit.ding(6);
  kit.ding(3, 0.12);
  kit.play('whoosh');
  J.party.forEach((f) => f.c.wish('spin'));
  kit.say();
}
function takeEgg(kit) {
  if (!J || J.leaving || J.phase !== 'nest') return;
  if (kit.full) {
    // no room at home for one more: the egg opens here, a meadow of flowers flies out, all dance, then home
    J.phase = 'feast';
    J.t = 0;
    J.land.egg.nudge(1);
    kit.play('squeak');
    kit.say();
    return;
  }
  kit.play('surprise');
  const t = kit.add('friend', { parts: { egg: newEgg(X.mood) } });
  kit.body(t).root.visible = false;
  kit.recolour(t, 'egg'); // the picture behind the table is still the nest
  end(kit);
}

// ---- the party
/** Everybody of a like size, so that nobody hides the others. */
function sizeOf(kit, f) {
  const b = f.c.plan.box,
    big = Math.max(b.w * 0.8, b.h, 0.5) * 0.64,
    n = J.all.length;
  return clamp(0.64 * clamp(f.t.s, 0.6, 1.25), 0, (0.64 * 1.45) / big) * (kit.port ? (n > 4 ? 0.9 : 1.12) : n > 5 ? 0.74 : n > 3 ? 0.84 : 1);
}
/** Upright or lying: the cave, the sizes and the way through the cave belong to the screen. */
function fit(kit) {
  if (J.port === kit.port) return;
  const was = J.port;
  J.port = kit.port;
  J.land.slim(kit.port);
  if (was === undefined) return;
  for (const f of J.party) f.c.resize((f.go = sizeOf(kit, f)));
  const P = J.ways[2];
  if (!P) return;
  build(kit, 2, true);
  for (const f of J.party) if (f.ride && f.done === 2) f.u *= J.ways[2].all / P.all;
}
function join(kit, t, there) {
  const b = kit.body(t),
    c = b.friend,
    f = { t, c, done: J.at, u: 0, ride: null, size: c.size0 || c.size, home: c.home, wait: 0, ways: 0, y: 0, k: 0, joy: 0 };
  f.go = sizeOf(kit, f);
  f.world = {
    bounds: { x0: -60, x1: 90, z0: -2.4, z1: 5 },
    night: 0,
    finger: null,
    others: [],
    avoid: [],
    viewer: kit.cam.position,
    ground: (x, z) => {
      if (f.ride) return f.y + (x - c.x) * f.k;
      // at an edge no leg reaches down into the deep
      const y = wayAt(c.x, c.z);
      return clamp(wayAt(x, z), y - 0.15, y + 0.15);
    },
  };
  b.held9 = true;
  c.home = null;
  c.still(true);
  if (c.held) c.held = null;
  c.pose(null);
  c.wish('stop');
  if (there) c.resize(f.go);
  J.party.push(f);
  return f;
}
const way = (k) => (J.kit.port ? TALL : WAYS)[k],
  stopX = (k) => way(k).stop;
function arrive(kit) {
  // the curtain is closed: the friends come out on the way
  const V = kit.view;
  J.there = true;
  X.fx.free();
  kit.plainView();
  J.cam = { p: V.cam.position.clone(), q: V.cam.quaternion.clone(), f: V.cam.fov };
  X.place.away(true);
  kit.world.add(J.land.group);
  X.fx.on(wayAt);
  J.all = out(kit);
  J.party.length = 0;
  J.all.forEach((t) => join(kit, t, true));
  for (const t of kit.things) if (!J.party.some((f) => f.t === t) && kit.body(t)) kit.body(t).root.visible = false;
  const x = J.at ? (J.at === 3 ? CAVE + 4.2 : stopX(J.at) - 0.6) : 2.4;
  J.party.forEach((f, i) => {
    const [a, z] = slot(i);
    f.c.place(x - a, z, 0.1);
  });
  fit(kit);
  J.x = Math.min(x + 0.9, way(J.at).view);
  J.halo = decal(X.place.stock.blob, 0xffc878, 1, 1, CAVE, HI + 1.8, LAMPZ - 0.2, 0, true);
  J.halo.rotation.x = 0;
  J.halo.renderOrder = 5;
  J.halo.visible = false;
  J.land.group.add(J.halo);
  for (let k = 0; k < 3; k++) {
    J.crafts[k] = makeCraft(X.place.stock, k, X.mood, J.bands);
    J.land.group.add(J.crafts[k].group);
    if (k < J.at) build(kit, k, true);
  }
  if (J.at < 3) for (const l of J.lines) redraw(J.crafts[J.at], l);
  if (J.at < 3) J.crafts[J.at].show();
  J.phase = 'go';
  J.idle = 0;
  offer();
  kit.say();
}
const slot = (i) => {
  if (J.kit.port) {
    const w = way(J.at),
      [a, z0] = (J.at === 2 ? CAVEFORM : TALLFORM)[i % 8],
      z = z0 * Math.min(1, (J.far || 14) / 13.5), // near the camera a row takes more of the picture
      left = w.stop - a - w.view;
    // who stands nearer looks further out: a step to the middle, so that the row is straight for the eye
    return [w.stop - w.view - left * (1 - z / (J.far || 14)) + (i > 7 ? 0.8 : 0), z];
  }
  const s = J.party.length > 5 ? 0.82 : J.party.length > 3 ? 0.9 : 1,
    p = FORM[i % 8] || FORM[0];
  return [p[0] * s * 0.95 + (i > 7 ? 1.2 : 0), p[1]];
};

// ---- what is drawn
function redraw(c, l) {
  const s = c.begin(...l[0]);
  for (const p of l.slice(1)) c.to(s, ...p);
  c.end(s);
}
/** The lines settle down where they carry. */
function build(kit, k, quiet) {
  const c = J.crafts[k],
    lines = kit.state.journey.draw[k],
    L = lines.length ? lines : [OFFERS[k]],
    P = planWay(k, L, kit.port);
  c.clear();
  P.lines.forEach((l) => (P.bodies.includes(l) ? c.lantern(l) : redraw(c, l)));
  if (k === 1 && c.slabs > 1) c.fill(easy(P.path));
  P.side = k === 1 && c.slabs < 2 ? 0.72 : 0; // a ladder is climbed on the child's side of it
  P.more.forEach((l) => redraw(c, l));
  if (k === 2) {
    c.hang(P.top[0], P.top[1], P.roof + 0.1);
    J.lamp = P.lamp;
    J.glow = quiet ? 6 : Math.max(J.glow, 0.6);
  }
  c.show();
  // length along the way, for walking on it
  let l = 0;
  P.len = P.path.map((p, i) => (l += i ? Math.hypot(p[0] - P.path[i - 1][0], p[1] - P.path[i - 1][1]) : 0));
  P.all = l;
  J.ways[k] = P;
  c.from = quiet ? 0 : 1;
  if (P.flip) c.mid = (Math.min(...P.lines.flat().map((p) => p[0])) + Math.max(...P.lines.flat().map((p) => p[0]))) / 2;
}
// steep parts are ladders and stand free, so no stones are laid under them
function easy(path) {
  const i = path.findIndex((p, n) => n && Math.abs(p[1] - path[n - 1][1]) > 0.62);
  return i < 0 ? path : path.slice(0, Math.max(2, i));
}
function settle(kit) {
  const k = J && J.at;
  if (!J || k > 2 || J.ways[k] || !J.lines.length || J.fingers.size) return;
  build(kit, k);
  J.phase = 'test';
  J.t = 0;
  J.pop.clear();
  offer();
  kit.play(k === 2 ? 'surprise' : 'hang');
  (k === 2 ? [4, 7, 9, 11] : [2, 5, 7]).forEach((n, i) => kit.ding(n, 0.05 + i * 0.08, 0.1));
  const P = J.ways[k],
    m = P.path[P.path.length >> 1];
  if (k === 2) kit.burst(J.lamp[0], J.lamp[1], 0.1, 34, 1.8);
  else for (const q of [0.15, 0.5, 0.85]) kit.burst(lerp(P.path[0][0], P.path.at(-1)[0], q), m[1] + 0.3, 0.5, 12, 1.2);
  for (const f of J.party) f.c.wish('look', { x: m[0], y: m[1], z: 0 });
  kit.save();
  kit.say();
}
function undo(kit) {
  if (!J || !J.lines.length || J.ways[J.at]) return;
  J.lines.pop();
  const c = J.crafts[J.at];
  c.clear();
  J.lines.forEach((l) => redraw(c, l));
  c.show();
  J.idle = 0;
  J.pop.clear();
  offer();
  kit.ding(1);
  kit.save();
  kit.say();
}
/** The pearls of the dotted line that nobody has touched yet. */
function offer() {
  const l = J.land && J.land.pearls;
  if (!l) return;
  const on = J.at < 3 && !J.ways[J.at] && !J.lines.length && !J.leaving;
  l.visible = on;
  J.offer = on;
}
function pearls(now) {
  if (!J.offer) return;
  const l = J.land.pearls,
    O = OFFERS[J.at];
  for (let i = 0; i < l.count; i++) {
    if (i >= O.length || J.pop.has(i)) l.setMatrixAt(i, ZERO);
    else {
      // a wave of light runs along the way the finger should go
      const w = J.kit.calm ? 0 : Math.max(0, Math.sin(now * 2.6 - i * 0.32)) ** 6,
        s = 0.055 + 0.035 * w;
      v.set(O[i][0], O[i][1], J.at === 2 ? LAMPZ : 0.55);
      // before the dark of the cave, at the same place for the eye
      if (J.at === 2) v.lerp(J.kit.cam.position, (1.1 - LAMPZ) / (J.kit.cam.position.z - LAMPZ));
      l.setMatrixAt(i, M.makeScale(s, s, s).setPosition(v));
    }
  }
  l.instanceMatrix.needsUpdate = true;
}

// ---- fingers
const depth = () => (J.at === 2 ? LAMPZ : 0);
function who(kit, p) {
  let best = null;
  for (const f of J.party) {
    const h = f.c.hit(kit.ray(p), 0.12);
    if (h && (!best || h.distance < best.d)) best = { f, d: h.distance };
  }
  return best && best.f;
}
const canDraw = () => J && J.there && J.at < 3 && !J.ways[J.at] && !J.leaving;
export function journeyTouch(type, id, p, kit) {
  if (kit.stage !== 'journey') return false;
  if (!J || !J.there || J.leaving) {
    if (type === 'down') (kit.sparkle(p), kit.ding(5, 0, 0.06));
    return true;
  }
  if (type === 'down') {
    kit.sparkle(p, 4);
    kit.ding(4, 0, 0.05);
    const q = kit.plane(p, depth());
    // near the end of the way a finger draws; before it, it leads
    J.fingers.set(id, { from: p, p, t: kit.now, s: null, draw: canDraw() && q[0] > stopX(J.at) - (J.phase === 'wait' ? 9 : 0.4), f: who(kit, p), l: [[q[0], q[1]]] });
    J.idle = 0;
    return true;
  }
  const F = J.fingers.get(id);
  if (!F) return true;
  F.p = p;
  if (type === 'move') {
    if (!F.s && Math.hypot(p[0] - F.from[0], p[1] - F.from[1]) < 11) return true;
    if (!F.draw) {
      // it glides over a friend: it is stroked
      const f = who(kit, p);
      if (f && !f.ride) f.c.wish('stroke', { x: f.c.x, y: f.c.y + 0.6, z: 1.5 });
      F.lead = 1;
      return true;
    }
    if (!canDraw()) return true;
    draw(kit, F, p);
    return true;
  }
  J.fingers.delete(id);
  J.idle = 0;
  const c = J.crafts[J.at];
  if (F.s && canDraw()) {
    c.end(F.s);
    c.show();
    keep(kit, F.l);
    return true;
  }
  if (type === 'cancel' || F.lead) return true;
  // a tap
  if (J.phase === 'nest' && near(kit, p, [NEST, HI + 0.8, -0.3], 1.25)) {
    J.land.egg.nudge(1);
    takeEgg(kit);
    return true;
  }
  if (F.f) hop(kit, F.f, 1);
  else if (F.draw && canDraw() && gap(F.l[0])) {
    c.dot(...F.l[0]);
    c.show();
    keep(kit, F.l);
  } else J.party.forEach((f, i) => (f.late = 0.07 * i + 0.001));
  return true;
}
const near = (kit, p, q, r) => {
    const a = kit.px(v.set(...q)),
      b = kit.px(v.set(q[0] + r, q[1], q[2]));
    return Math.hypot(p[0] - a[0], p[1] - a[1]) < Math.max(70, Math.abs(b[0] - a[0]));
  },
  gap = ([x, y]) =>
    J.at === 0 ? x > RIVER - 1.5 && x < RIVER + 1.7 && y > -1.4 && y < 1.6 : J.at === 1 ? x > ROCK - 2.2 && x < ROCK + 0.6 && y > -0.4 && y < HI + 0.9 : Math.hypot(x - CAVE, y - HI - 1.4) < 2.6;
function draw(kit, F, p) {
  const c = J.crafts[J.at],
    q = kit.plane(p, depth()),
    x = clamp(q[0], J.x - 9, J.x + 9),
    y = clamp(q[1], -1, HI + 4.5);
  if (!F.s) {
    if (J.lines.length + J.fingers.size > LINES) return;
    F.s = c.begin(...F.l[0]);
    J.offer && J.lines.length === 0 && (J.drawn = 1);
  }
  const l = F.l.at(-1);
  if (Math.hypot(x - l[0], y - l[1]) < 0.06 || F.l.length > DOTS) return;
  F.l.push([x, y]);
  const n = c.to(F.s, x, y);
  c.show();
  if (J.at === 2) J.glow = Math.min(2.4, Math.max(J.glow, 0.5) + 0.03);
  J.lamp = J.at === 2 ? [x, y] : J.lamp;
  OFFERS[J.at].forEach((o, i) => {
    if (!J.pop.has(i) && Math.hypot(o[0] - x, o[1] - y) < 0.3) {
      J.pop.add(i);
      kit.ding(3 + (J.pop.size % 9), 0, 0.05);
    }
  });
  if (n && kit.now - J.said > 0.07) {
    J.said = kit.now;
    kit.play('draw', { k: clamp(y / 3) });
    kit.sparkle(p, 2);
  }
  J.eye = { x, y, z: 0.4 };
}
function keep(kit, l) {
  if (J.lines.length < LINES) J.lines.push(l.map((p) => p.map(r2)));
  offer();
  kit.play('step');
  kit.ding(6, 0, 0.07);
  kit.save();
  kit.say();
}
function hop(kit, f, own) {
  const c = f.c,
    a = own ? ['jump', 'spin', 'giggle'][f.ways++ % 3] : 'jump';
  c.wish(a, a === 'jump' ? { h: own ? 0.6 : 0.42 } : null);
  if (own) {
    X.fx.say(c, 1);
    kit.ding(7);
    kit.play('squeak');
  }
}

// ---- walking
function walk(f, x, z, dt, hurry) {
  const c = f.c,
    d = Math.hypot(x - c.x, z - c.z);
  if (d < 0.14) {
    if (c.go) c.go = null;
    return true;
  }
  if (!c.go || !c.go.j9) {
    if (d < 0.32 && !hurry) return true;
    c.wish('go', { x, z });
    if (c.go) c.go.j9 = 1;
  }
  const g = c.go;
  if (g) {
    g.x = x;
    g.z = z;
    g.t = 0;
    g.quick = true;
    g.run = d > (hurry ? 0.6 : 1.1);
  }
  return false;
}
const styleOf = (f) => {
  const c = f.c,
    D = f.t.data;
  if ((f.t.parts && f.t.parts.wings) || c.gait === 'flutter' || D.want === 'flyer' || D.want === 'pegasus' || D.want === 'dragon') return 'fly';
  if (c.gait === 'hop') return 'hop';
  if (D.uni) return 'gallop';
  return c.plan.legs && c.plan.legs.length && c.gait !== 'slither' && c.gait !== 'swim' ? 'stomp' : 'glide';
};
const PACE = { fly: 2.3, hop: 2.5, gallop: 2.7, stomp: 1.65, glide: 1.75 },
  JOY = { fly: 'spin', hop: 'jump', gallop: 'sparkle', stomp: 'roar', glide: 'dance' };
/** A friend on the bridge, the stairs or in the cave. */
function ride(kit, f, dt, now, most) {
  const k = f.done,
    P = J.ways[k],
    c = f.c,
    s = f.style || (f.style = styleOf(f));
  let i = 1;
  while (i < P.len.length - 1 && P.len[i] < f.u) i++;
  const a = P.path[i - 1],
    b = P.path[i],
    l = P.len[i] - P.len[i - 1] || 1e-4,
    q = clamp((f.u - P.len[i - 1]) / l),
    steep = Math.abs(b[1] - a[1]) / l;
  let w = most ? 0.75 : PACE[s] * (1 - 0.5 * steep) * (J.lead ? 1.35 : 1);
  if (!most && s === 'hop' && steep <= 0.8) {
    if (!c.act) c.wish('jump', { h: 0.3 });
    if (!c.air) w *= 0.12;
  }
  // a ladder is climbed in small hops: planted feet would stay below
  const rung = steep > 0.8 && !(s === 'fly' && !most);
  if (rung) {
    if (!c.act) c.wish('jump', { h: 0.13 });
    w = c.air ? (most ? 0.9 : 1.7) : 0.02;
  }
  if (!most && s === 'fly' && !(c.flight > 0.4)) c.flight = 1.2;
  if (!most && s === 'stomp' && !kit.calm && now - (f.beat || 0) > 0.42 && k < 2) {
    f.beat = now;
    J.bob.v -= 0.5;
  }
  const go = most === undefined || f.u < most;
  if (go) f.u += w * dt;
  c.go = null;
  c.speed = go && !rung ? w : 0;
  c.x = lerp(a[0], b[0], q);
  c.z += ((P.all - f.u > 0.5 ? P.side : 0) - c.z) * Math.min(1, dt * 6);
  c.heading += (0.06 - c.heading) * Math.min(1, dt * 7);
  f.y = lerp(a[1], b[1], q) + (k < 2 ? 0.05 + J.bob.x : 0) * smooth(f.u * 3) * smooth((P.all - f.u) * 3);
  f.k = clamp((b[1] - a[1]) / Math.max(0.02, b[0] - a[0]), -0.42, 0.42);
  if (f.u < P.all) return;
  // over: joy, each in its own way
  f.ride = null;
  f.u = 0;
  f.done++;
  f.joy = 1.1;
  c.wish(JOY[s]);
  X.fx.say(c, s === 'glide' ? 3 : 1);
  kit.burst(c.x, c.y + 0.6, 0.4, 12, 1.3);
  kit.ding(5 + ((f.done * 2 + J.party.indexOf(f)) % 6));
}
function party(kit, dt, now) {
  const n = J.party.length,
    k = J.at,
    P = J.ways[k];
  // a finger that does not draw leads
  J.lead = null;
  for (const F of J.fingers.values()) if (!F.draw && (F.lead || now - F.t > 0.18)) J.lead = kit.plane(F.p, 0.3);
  const eye = J.fingers.size && [...J.fingers.values()].some((F) => F.s) ? J.eye : J.lead ? { x: J.lead[0], y: J.lead[1], z: 0.5 } : null;
  J.bob.v += (-150 * J.bob.x - 9 * J.bob.v) * dt;
  J.bob.x = clamp(J.bob.x + J.bob.v * dt, -0.09, 0.09);
  const first = J.party[k % n],
    order = (f) => (J.party.indexOf(f) - (k % n) + n) % n;
  let base = k < 4 ? stopX(Math.min(k, 3)) : 0;
  if (J.lead && J.phase === 'go') base = clamp(J.lead[0], k ? way(k - 1).x1 + 0.6 : 1.5, base);
  const free = J.party.filter((f) => !f.ride).map((f) => f.c);
  let all = true;
  for (const f of J.party) {
    const c = f.c,
      i = order(f),
      [a, z] = slot(i);
    f.world.finger = eye;
    f.world.others = f.ride ? [] : free;
    if (f.late && (f.late -= dt) <= 0) {
      f.late = 0;
      hop(kit, f);
    }
    // far behind, out of sight: it comes along
    if (!f.ride && c.x < J.x - J.half - 2.2 && f.done === k) c.place(J.x - J.half - 1.2, z, 0.1);
    if (f.ride) {
      ride(kit, f, dt, now, f.ride === 'test' ? 0.75 : undefined);
      all = all && f.done > k;
    } else if (f.done < 3 && J.ways[f.done]) {
      // the way is open
      all = false;
      const W = J.ways[f.done],
        x = W.path[0][0] - 0.05;
      if (f === first && J.phase === 'test') {
        if (walk(f, x, 0, dt, true) || Math.abs(c.x - x) < 0.2) {
          f.ride = 'test';
          f.u = 0.02;
          J.t = 0;
        }
      } else if (J.phase === 'cross' || f.done < k) {
        f.wait -= dt;
        if (f.wait <= 0 && (walk(f, x - 0.1, 0, dt, true) || Math.abs(c.x - x) < 0.35)) {
          f.ride = 'go';
          f.u = 0.02;
        }
      } else walk(f, base - a, z, dt);
    } else if (f.joy > 0 && !(k === 3 && f.joy > 9)) {
      f.joy -= dt;
      // room for the next one
      if (f.joy < 0.35) walk(f, base - a, z, dt);
    } else {
      let x = base - a,
        y = z;
      if (k === 3) {
        // round the nest
        const far = kit.port ? [0, 0.1, 0.35, -0.55][(i >> 1) % 4] : (i >> 1) * 0.85;
        x = NEST + (i % 2 ? 1 : -1) * ((kit.port ? 1.4 : 1.75) + far);
        y = (kit.port ? [0.2, 0.2, 1.7, 1.7, -1.1, -1.1, 2.7, 2.7] : [0.15, 0.15, -0.95, -0.95, 1, 1, 0, 0])[i % 8];
      }
      const there = walk(f, x, y, dt);
      if (k === 3 && c.x > NEST + 1 && !c.go) c.heading += (2.8 - c.heading) * Math.min(1, dt * 4);
      if (f === first && there && J.phase === 'go' && !J.lead) reach(kit);
    }
    if (f.ride || f.world.bounds.x1 !== 90) f.world.bounds.x1 = 90;
    if (!f.ride && f.done < 3 && !J.ways[f.done]) f.world.bounds.x1 = way(f.done).x0 + 0.05;
    c.update(dt, f.world);
    const b = kit.body(f.t);
    b.root.position.set(c.x, c.y, c.z);
    // in the dark cave only the light of the lamp
    const m = c.bodyMaterial;
    if (m && k >= 2) m.color.setScalar(lerp(lerp(0.62, 1, smooth(J.glow / 4)), 1, smooth((Math.abs(c.x - CAVE) - (kit.port ? 1.5 : 2.3)) / 0.8)));
    if (f.t.data.uni && c.speed > 0.6) X.fx.trail(c);
  }
  if (J.phase === 'test' && first.ride === 'test' && first.u >= 0.75) {
    // it stands on it: does it hold? A small hop, a bigger one, yes!
    const t = (J.t += dt),
      on = (s) => t >= s && t - dt < s;
    if (on(0.05)) first.c.wish('look', { x: P.path[P.path.length >> 1][0], y: k === 2 ? HI + 1.8 : -0.2, z: 0.4 });
    for (const [s, h] of [
      [0.25, 0.16],
      [0.75, 0.34],
    ])
      if (on(s)) {
        first.c.wish('jump', { h });
        kit.play('squeak');
      }
    if (on(0.55) || on(1.15)) J.bob.v -= 1.1;
    if (on(1.25)) {
      first.c.wish('giggle');
      X.fx.say(first.c, 2);
      kit.play('surprise');
      J.phase = 'cross';
      first.ride = 'go';
      J.party.forEach((f) => {
        f.wait = 0.15 + 0.38 * order(f);
        if (f !== first) f.late = 0.1 + 0.08 * order(f);
      });
      kit.say();
    }
  }
  if (all && J.phase === 'cross' && k < 3) {
    J.at = kit.state.journey.at = k + 1;
    J.phase = 'go';
    J.idle = 0;
    J.pop.clear();
    offer();
    kit.save();
    kit.say();
  }
}
/** The first one stands where the way ends. */
function reach(kit) {
  const k = J.at,
    f = J.party[k % J.party.length];
  J.phase = k === 3 ? 'nest' : 'wait';
  J.idle = 0;
  if (k === 3) {
    J.party.forEach((q, i) => (q.late = 0.15 * i + 0.1));
    kit.play('surprise');
    [2, 4, 7, 9, 11].forEach((n, i) => kit.ding(n, i * 0.1, 0.09));
    kit.burst(NEST, HI + 1.2, 0.2, 50, 2.2);
    kit.say();
    return;
  }
  f.c.wish('look', { x: way(k).view + 0.6, y: k ? HI : -0.3, z: 0.2 });
  f.c.wish('jump', { h: 0.18 });
  if (!J.lines.length)
    kit.ghost('journey-' + k, () => {
      if (!J || J.at !== k) return null;
      return OFFERS[k].map(([x, y]) => kit.px(v.set(x, y, depth())));
    });
}

// ---- the camera, the light, the curtain
function sun(kit, x) {
  // the shadows go along in steps, so that their edges do not tremble
  const K = kit.view.key,
    q = Math.round(x * 2) / 2,
    d = q - K.target.position.x;
  if (!d) return;
  K.target.position.x = q;
  K.position.x += d;
  K.target.updateMatrixWorld(true);
  kit.view.stale();
}
function look(kit, dt) {
  fit(kit);
  const cam = kit.cam,
    k = J.at,
    n = J.party.length,
    first = J.party[k % n].c,
    W = way(k),
    busy = J.phase === 'cross' || J.phase === 'test',
    asp = kit.W / kit.H;
  // where the kit has put its camera meanwhile (the screen was turned): that is the place to come home to
  if (J.last && J.last.distanceTo(cam.position) > 0.3) J.cam = { p: cam.position.clone(), q: cam.quaternion.clone(), f: cam.fov };
  let to = busy ? clamp(lerp(first.x, W.view, 0.5) + 0.3, W.view, W.view + (k === 2 && !kit.port ? 1.6 : 0.8)) : first.x > W.stop - 1.3 && !J.lead ? W.view : Math.min(first.x + 1.1, W.view);
  if (J.fingers.size && [...J.fingers.values()].some((F) => F.s)) to = J.x; // under a drawing finger nothing moves
  if (kit.calm) {
    // no sliding: the place changes behind the curtain
    to = W.view;
    if (Math.abs(to - J.x) > 0.3) {
      J.cut = 1;
      if (J.dark >= 1) {
        J.x = to;
        J.cut = 2;
        J.party.forEach((f, i) => f.done === k && !f.ride && f.c.place(stopX(k) - 1.4 - slot(i)[0], slot(i)[1], 0.1));
      }
    } else J.x = to;
  } else {
    // a soft spring without overshoot
    const w = 2.6;
    J.vx += (w * w * (to - J.x) - 2 * w * J.vx) * dt;
    J.vx = clamp(J.vx, -3.4, 3.4);
    J.x += J.vx * dt;
  }
  const port = kit.port,
    low = kit.H < 720 && !port,
    fov = port ? 40 : 34,
    tan = Math.tan((fov * Math.PI) / 360),
    cave = smooth((J.x - CAVE + 3.4) / 2.4) * smooth((CAVE + 4.6 - J.x) / 2.4), // the biggest thing on the way
    across = lerp(n > 4 ? 5.7 : 4.7, n > 4 ? 6.3 : 5.8, cave), // upright: so much of the land fits between left and right
    dist = port ? across / (2 * tan * asp) : low ? 9.6 : 10.8,
    wide = port ? 1 : 1 + 0.16 * cave,
    g = HI * smooth((J.x - ROCK + 3.2) / 3.6),
    // upright the place lies in the free middle between the buttons, and the camera looks down on the rows of friends
    aim = port ? 0.55 + 0.7 * cave + 0.1 * (across / asp) : low ? 0.45 : 1.05,
    lift = port ? aim + 0.24 * dist : 2.5;
  J.far = dist;
  J.half = dist * wide * tan * asp;
  if (cam.fov !== fov) {
    cam.fov = fov;
    cam.updateProjectionMatrix();
  }
  cam.position.set(J.x, g + lift, dist * wide);
  cam.lookAt(J.x, g + aim, 0);
  cam.updateMatrixWorld(true);
  X.place.follow(J.x);
  sun(kit, J.x);
}
function paintVeil(kit) {
  const c = kit.scene && kit.scene.fog ? kit.scene.fog.color.getStyle() : '#cfe8d8';
  J.veil.style.background = `radial-gradient(circle at 50% 45%,#fffbe8 0,${c} 70%)`;
  J.veil.style.opacity = J.dark;
}
function curtain(kit, dt, shut9) {
  const to = shut9 ? 1 : 0;
  if (J.dark === to) return;
  const was = J.dark;
  J.dark = to ? Math.min(1, J.dark + dt / 0.28) : Math.max(0, J.dark - dt / 0.42);
  if (!was) paintVeil(kit);
  J.veil.style.opacity = smooth(J.dark).toFixed(3);
}
function shine(kit, dt, now) {
  const k = J.at,
    lit = J.ways[2];
  if (lit) J.glow = Math.min(6, J.glow + dt * 3.2);
  else if (k === 2 && !J.lines.length && !J.fingers.size) J.glow = Math.max(0, J.glow - dt * 3);
  const L = J.lamp || [CAVE, HI + 1.8];
  J.land.light(J.glow, L[0], L[1]);
  const on = J.glow > 0.05,
    q = kit.calm ? 1 : 1 + 0.05 * Math.sin(now * 2.7),
    D = kit.view.desk;
  J.halo.visible = on;
  if (!on && !J.desk) return;
  if (!J.desk) {
    // the lamp of the painting table is lent to the cave: a new light would cost every shader anew
    J.desk = D.position.clone();
    J.land.group.add(D);
  }
  D.position.set(L[0], L[1], 0.7);
  D.intensity = 2.2 * Math.min(J.glow, 5);
  const s = Math.min(4.6, 1.6 + J.glow * 0.7) * q;
  J.halo.position.set(L[0], L[1], LAMPZ - 0.2);
  J.halo.scale.set(s, s, 1);
  J.halo.material.opacity = 0.42 * Math.min(1, J.glow);
}

/** The egg cracks, opens and gives flowers to everybody. */
function feast(kit, dt) {
  const was = J.t,
    t = (J.t += dt),
    on = (s) => was < s && t >= s,
    { egg, feast: F } = J.land;
  if (t < 0.9) egg.crack(t / 0.8);
  if (on(0.35)) (egg.nudge(0.8), kit.play('squeak'));
  if (on(0.9)) {
    egg.open();
    F.visible = true;
    kit.play('surprise');
    kit.burst(NEST, HI + 1, 0.2, 60, 2.4);
    [2, 4, 6, 7, 9, 11].forEach((n, i) => kit.ding(n, i * 0.09, 0.09));
    J.party.forEach((f, i) => {
      f.late = 0.1 * i + 0.05;
      X.fx.say(f.c, 2);
    });
  }
  for (const s of [2, 3.1, 4.2])
    if (on(s))
      J.party.forEach((f, i) => {
        f.c.wish(['spin', 'dance', 'giggle', 'jump'][(i + (s | 0)) % 4]);
        kit.ding(3 + ((i * 2 + (s | 0)) % 9), i * 0.05, 0.06);
      });
  if (!F.visible) return;
  for (let i = 0; i < FEAST; i++) {
    // from the egg in a high bow to a place of its own, and there it stands
    const a = i * 2.4,
      r = (kit.port ? 0.9 : 1.2) + 2.1 * ((i * 0.618) % 1),
      x = NEST + Math.cos(a) * r * (kit.port ? 0.8 : 1.25),
      z = 0.2 + Math.sin(a) * r * (kit.port ? 1.1 : 0.75),
      u = kit.calm ? 1 : clamp((t - 0.9 - (i % 8) * 0.05) / 1.1),
      s = Math.max(0.0001, (kit.calm ? clamp((t - 0.9) * 2) : smooth(u * 2)) * (0.75 + 0.35 * ((i * 0.37) % 1)));
    F.setMatrixAt(i, M.makeScale(s, s, s).setPosition(lerp(NEST, x, u), lerp(HI + 0.9, wayAt(x, z), u) + 4 * u * (1 - u) * (1.3 + (i % 3) * 0.3), lerp(-0.35, z, u)));
  }
  F.instanceMatrix.needsUpdate = true;
  if (t > 6.2) leave(kit);
}

/** Every picture. True: the friends are on their way, and the home land rests. */
export function journeyStep(dt, now, kit) {
  if (!X) return false;
  if (J && J.place !== X.place) forget(); // the graphics were lost and everything is new
  if (kit.stage !== 'journey') {
    if (J) end(kit);
    if (wish9 && kit.stage === 'play' && !kit.hasTray && !kit.covered && out(kit).length) {
      wish9 += dt;
      if (wish9 > 3.4) start(kit);
    }
    return false;
  }
  if (!J) {
    if (!out(kit).length || !kit.state.journey) {
      delete kit.state.journey;
      kit.mode('play');
      return false;
    }
    setup(kit, true);
  }
  if (J.gen) {
    // in slices, so that the friends run on smoothly meanwhile
    const until = performance.now() + (J.dark >= 1 ? 11 : 5);
    while (J.gen && performance.now() < until) {
      const q = J.gen.next();
      if (q.done) {
        J.land = q.value;
        J.gen = null;
      }
    }
  }
  J.t += J.phase === 'out' ? dt : 0;
  if (!J.there) {
    if (J.leaving) {
      end(kit);
      kit.mode('play');
      return false;
    }
    // still at home: off they go to the right
    if (!J.party.length && !J.dark) {
      J.all = out(kit);
      J.all.forEach((t) => join(kit, t));
      J.party.forEach((f, i) => {
        f.world = { ...X.w, bounds: { x0: -30, x1: 30, z0: -9, z1: 3 }, others: [], avoid: [], night: 0, finger: null };
        f.c.wish('jump', { h: 0.35 });
        f.late = 0.3 + i * 0.05;
      });
    }
    for (const f of J.party) {
      if (f.late && (f.late -= dt) <= 0) {
        f.late = 0;
        f.c.wish('run', { x: f.c.x + 9, z: f.c.z });
      }
      f.c.update(dt, f.world);
      kit.body(f.t).root.position.set(f.c.x, kit.ground(f.c.x, f.c.z), f.c.z);
    }
    curtain(kit, dt, J.t > 0.75);
    if (J.dark >= 1 && J.land) arrive(kit);
    else {
      X.fx.step(dt, now);
      return true;
    }
  }
  // somebody was brought back or taken over from another device: it comes along
  for (const t of kit.things) {
    const b = kit.body(t);
    if (!b || J.party.some((f) => f.t === t && f.c === b.friend)) continue;
    J.party = J.party.filter((f) => f.t !== t);
    if (t.kind === 'friend' && b.friend) {
      J.all.push(t);
      const f = join(kit, t, true);
      f.c.place(J.x - J.half - 0.4, slot(J.party.length - 1)[1], 0.1);
      b.root.visible = true;
    } else b.root.visible = false;
  }
  J.party = J.party.filter((f) => kit.find(f.t.id) === f.t);
  if (!J.party.length) {
    kit.mode('play');
    end(kit);
    return false;
  }
  X.fx.free();
  look(kit, dt);
  curtain(kit, dt, !!J.leaving || !!J.cut);
  if (J.cut === 2) J.cut = 0;
  party(kit, dt, now);
  const c = J.crafts;
  for (let k = 0; k < 2; k++) {
    // it drops into its place and gives a little under every step
    const P = J.ways[k];
    if (!P) continue;
    c[k].from = Math.max(0, c[k].from - dt / 0.42);
    const e = kit.calm ? 0 : c[k].from ** 2 * Math.cos((1 - c[k].from) * 7),
      g = c[k].group;
    g.position.set(-P.dx * e, -P.dy * e + (k === J.at ? J.bob.x : 0), 0);
    if (P.flip) {
      const s = kit.calm ? 1 : lerp(1, -1, smooth(c[k].from));
      g.scale.x = Math.abs(s) < 0.03 ? 0.03 : s;
      g.position.x += c[k].mid * (1 - g.scale.x);
    }
  }
  if (J.phase === 'wait' || (J.phase === 'go' && J.lines.length)) {
    J.idle = J.fingers.size ? 0 : J.idle + dt;
    if (J.lines.length && J.idle > PAUSE && J.phase === 'wait' && !kit.covered) settle(kit);
  }
  if (J.phase === 'nest') {
    J.idle += dt;
    if (J.idle > 2.2 && !J.leaving) {
      J.idle = 0;
      J.land.egg.nudge(0.55);
      kit.play('squeak');
      hop(kit, J.party[(Math.random() * J.party.length) | 0]);
    }
  }
  if (J.phase === 'feast' && !J.leaving) feast(kit, dt);
  if (!J.eggGone && !J.land.egg.step(dt)) {
    J.eggGone = 1;
    J.land.egg.root.visible = false;
  }
  pearls(now);
  if (!kit.calm && J.x < RIVER + 8) J.land.flow(now);
  shine(kit, dt, now);
  X.shells = X.shells.filter((e) => e.step(dt) || (e.dispose(), false));
  X.fx.step(dt, now);
  J.last = (J.last || new THREE.Vector3()).copy(kit.cam.position);
  if (J.leaving && J.dark >= 1) {
    kit.mode('play');
    const veil = J.veil.cloneNode();
    J.veil.after(veil);
    veil.style.opacity = 1;
    veil.style.transition = 'opacity .4s';
    end(kit);
    requestAnimationFrame(() => requestAnimationFrame(() => (veil.style.opacity = 0)));
    setTimeout(() => veil.remove(), 700);
    return false;
  }
  return true;
}
