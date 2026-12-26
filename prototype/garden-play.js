// The playground of the garden: the child draws a house, a ball, a swing, a slide or a boat, and the animals use it by themselves.
//   playKinds()                    kinds for makeWorld, one for each thing         playButton(kit)  the button "Something for the animals" with its tray
//   playStep(dt, now, kit, g)      once in every picture, after the animals        playFeet(kit)    [[x, z, r], ...] where no grass grows
//   playWalls(kit)                 [{ x, z, w }] what an animal could be hidden by  playPics         the pictures of the tray
// What the forms look like is in garden-things.js. How an animal is carried along is one function in garden-life.js (`rideOn`).
// A thing never owns an animal: who plays where is a list of visits, so any thing or animal may go away at any moment.
import * as THREE from 'three';
import { pic, at, crayon } from './worldkit-ui.js';
import { tidyShape } from './lab.js';
import { makeWants } from './wants.js';
import { readPath, makePath } from './garden-life.js';
import { enough } from './garden-poor.js';
import { placeNew, hangsHidden } from './garden-spot.js';
import {
  clamp, lerp, smooth, cut, paintedMat, firstPaint, paintHouse, buildHouse, paintBall, ballForm, toyForm, buildSeat, buildFrame, buildRopes, HANG, buildSlide, paintBoat, buildBoat,
} from './garden-things.js'; // prettier-ignore

const PI = Math.PI,
  rand = (a, b) => a + Math.random() * (b - a),
  near = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)),
  ring = (x, y, r) => Array.from({ length: 25 }, (_, i) => [x + Math.sin((i / 24) * PI * 2) * r, y + Math.cos((i / 24) * PI * 2) * r]);
export const PLAY = ['house', 'ball', 'swing', 'slide', 'boat'];
const isPlay = (t) => !!t && PLAY.includes(t.kind),
  SEATS = { house: 2, ball: 2, swing: 1, slide: 2, boat: 2 },
  BASE = { house: '#fffdf6', ball: '#ffd23d', swing: '#ff7eb6', slide: '#4a9dff', boat: '#fffdf6' };

// ---------------------------------------------------------------- what lies dotted on the paper
const WANTS = {
  house: { c: '#e8604c', focus: [0, 0, 1], lines: [[[-0.6, -0.72], [-0.6, 0.12], [-0.8, 0.12], [0, 0.8], [0.8, 0.12], [0.6, 0.12], [0.6, -0.72]]] },
  ball: { c: '#ffd23d', lines: [ring(0, 0, 0.66)] },
  swing: { c: '#ff7eb6', focus: [0, 0, 1], lines: [[[-0.72, -0.28], [0.72, -0.28], [0.56, -0.66], [-0.56, -0.66]]] },
  slide: { c: '#4a9dff', focus: [0, 0, 1], lines: [[[-0.82, -0.62], [-0.82, 0.62], [-0.42, 0.62], [-0.1, 0.14], [0.26, -0.24], [0.86, -0.42], [0.86, -0.62]]] },
  boat: { c: '#e8604c', focus: [0, 0, 1], lines: [[[-0.86, -0.12], [-0.08, -0.12], [-0.08, 0.02], [-0.46, 0.04], [0.02, 0.84], [0.44, 0.04], [0.08, 0.02], [0.08, -0.12], [0.86, -0.12], [0.56, -0.62], [-0.56, -0.62]]] },
}; // prettier-ignore
const wants = makeWants(WANTS);

// ---------------------------------------------------------------- pictures: what will happen
const PETLET =
    '<path d="M6 22v-8c-1-3-1-5 0-8l4 3h5l4-3c1 3 1 5 0 8l7 1c3 0 4 2 4 5v6h-4v-4H12v4H8z" fill="#ffb45e" stroke="#1b2a63" stroke-width="2"/><path d="M10 14v.1M15 14v.1" stroke="#1b2a63" stroke-width="2.600"/>',
  GRASS = '<path d="M3 43h42" stroke="#6cc04a" stroke-width="5"/>';
export const playPics = {
  house: pic(
    GRASS +
      '<path d="M9 42V22h30v20z" fill="#fff0cf" stroke="#1b2a63" stroke-width="2"/><path d="M4 23L24 5l20 18z" fill="#e8604c" stroke="#1b2a63" stroke-width="2"/><path d="M13 42V31h8v11z" fill="#4a93d8" stroke="#1b2a63" stroke-width="1.600"/><rect x="24.500" y="26" width="12" height="11" rx="2" fill="#7a5040" stroke="#1b2a63" stroke-width="1.600"/><g>' +
      '<path d="M26.500 37v-5l-.5-4 3 2h3l3-2-.5 4v5z" fill="#ffb45e"/><path d="M29 33v.1M32.500 33v.1" stroke="#1b2a63" stroke-width="2"/></g>',
  ),
  ball: pic(
    GRASS + at(PETLET, 0, 16, 1) + '<circle cx="38" cy="20" r="8" fill="#ffd23d" stroke="#1b2a63" stroke-width="2"/><path d="M31 17c5 2 9 6 10 10" stroke="#e8505a" stroke-width="3"/><path d="M29 33c1-3 2-5 4-6" stroke="#ff8a1f" stroke-width="2.600" stroke-dasharray=".1 4"/>',
  ),
  swing: pic(GRASS + '<path d="M9 42L22 5M39 42L26 5M19 5h10" stroke="#b87a48" stroke-width="3.400"/><path d="M24 6l8 25M24 6l-2 27" stroke="#1b2a63" stroke-width="1.600"/>' + `<g transform="rotate(-14 26 30)">${at(PETLET, 14, 14, 0.76)}<path d="M15 33h24" stroke="#ff7eb6" stroke-width="5"/></g>`),
  slide: pic(
    GRASS + '<path d="M8 42V14M15 42V14M8 21h7M8 28h7M8 35h7" stroke="#b87a48" stroke-width="2.600"/><path d="M14 42V15h6c4 14 12 21 25 23v4z" fill="#4a9dff" stroke="#1b2a63" stroke-width="2"/>' + `<g transform="rotate(38 30 20)">${at(PETLET, 17, 10, 0.72)}</g>`,
  ),
  boat: pic(
    '<path d="M3 39c4-3 7-3 11 0s7 3 11 0 7-3 11 0 6 3 9 0v6H3z" fill="#63c7ff"/><path d="M27 6v24" stroke="#b87a48" stroke-width="2.600"/><path d="M29 7c8 5 11 12 12 19H29z" fill="#fff6e2" stroke="#1b2a63" stroke-width="2"/>' +
      at(PETLET, 4, 10, 0.78) +
      '<path d="M5 29h38c-1 6-4 10-8 11H14c-5-1-8-5-9-11z" fill="#e8604c" stroke="#1b2a63" stroke-width="2"/>',
  ),
  free: pic('<path d="M9 34c-6-9 2-22 12-18 3-10 18-9 18 1 7 2 7 14-1 16-6 6-22 9-29 1z" fill="#ff9ed2" stroke="#1b2a63" stroke-width="2.200"/><path d="M8 44c8-3 14 3 22 0" stroke="#ff8a1f" stroke-width="2.600" stroke-dasharray=".1 4.500"/>' + crayon(33, 41, '#2b78f0', 0.85)),
};
const NAMES = { house: 'A house for the animals', ball: 'A ball for the animals', swing: 'A swing for the animals', slide: 'A slide for the animals', boat: 'A boat for the animals' },
  THINGS = pic(at('<path d="M9 42V22h30v20z" fill="#fff0cf" stroke="#1b2a63" stroke-width="2"/><path d="M4 23L24 5l20 18z" fill="#e8604c" stroke="#1b2a63" stroke-width="2"/><path d="M19 42V30h10v12z" fill="#4a93d8"/>', 0, 0, 0.66) + at(PETLET, 14, 21, 0.95) + '<circle cx="38" cy="13" r="6" fill="#ffd23d" stroke="#1b2a63" stroke-width="1.800"/>' + crayon(42, 46, '#e8408a', 0.7)); // prettier-ignore
export function playTray(kit) {
  const go = (kind, want) => () => kit.begin({ kind, data: want ? { want } : {} });
  // eslint-disable-next-line no-unused-expressions
  kit.tray([
    { id: 'want-free', name: 'Draw whatever you like', pic: playPics.free, bg: '#fff1c4', tap: go('ball', null) }, // romping about works with everything
    ...PLAY.map((k) => ({ id: 'want-' + k, name: NAMES[k], pic: playPics[k], tap: go(k, k) })),
  ]);
}
export const playButton = (kit) => ({ id: 'make-play', name: 'Something for the animals', pic: THINGS, tap: () => playTray(kit) });

// ---------------------------------------------------------------- the state of one garden
const stateOf = (g) => (g.play ||= { visits: [], rest: new Map(), used: new Map(), mob: new Set(), dueIn: 1, look: '', move: 0, at: 0, called: null });
const things = (kit) => kit.things.filter((t) => isPlay(t) && kit.body(t) && kit.body(t).play);
const sizes = (b) => {
  const p = b.c.plan.box,
    s = b.full();
  return { s, w: (p.x1 - p.x0) * s, h: (p.y1 - p.y0) * s, half: b.c.plan.half * s, box: p, eye: b.c.face().eye };
};
/** How far the glass reaches to the side at the depth z. */
const reach = (kit, z) => Math.tan((kit.cam.fov * PI) / 360) * (kit.W / kit.H) * (kit.cam.position.z - z);
const ponds = (kit) => kit.things.filter((q) => q.kind === 'path' && q.data.pond && q.data.pts && kit.body(q));
const pondSize = (q) => {
  const l = q.data.pts[0];
  return [q.s * Math.max(...l.map((p) => Math.abs(p[0]))), q.s * Math.max(...l.map((p) => Math.abs(p[1])))];
};

// ---------------------------------------------------------------- bodies
/** What all things share. size: garden units for one unit of the drawing; yaw: turned a little, so that one sees it is not flat. */
function common(t, kit, size, yaw = 0) {
  const root = new THREE.Group(),
    turn = new THREE.Group(),
    own = [],
    cy = Math.cos(yaw),
    sy = Math.sin(yaw);
  turn.rotation.y = yaw;
  turn.scale.setScalar(size);
  root.add(turn);
  const map = kit.skin(t.art),
    mat = paintedMat(map);
  own.push(map, mat);
  const me = {
    play: true,
    root,
    turn,
    own,
    mat,
    size,
    yaw,
    solid: true,
    /** A place of the thing in the garden. */
    L(x, y, z) {
      const k = size * root.scale.x,
        P = root.position;
      return [P.x + (x * cy + z * sy) * k, P.y + y * k, P.z + (z * cy - x * sy) * k];
    },
    k: () => size * root.scale.x,
    K: () => size * t.s, // without the swelling of a thing that has just been made
    gone: false,
    held(on) {
      me.moved = 1;
      if (!on) t.data.put = 1; // the child put it there: it stays
    },
    dispose() {
      me.gone = true;
      own.forEach((o) => o.dispose());
    },
  };
  return me;
}
const shape = (me, geo, mat) => {
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true;
  me.own.push(geo);
  return m;
};
const pose = (p, more) => ({ x: p[0], y: p[1], z: p[2], tilt: 0, fit: 1, ...more });

function makeHouse(t, kit) {
  const G = kit.garden,
    me = common(t, kit, 1, 0.24);
  firstPaint(t.art, BASE.house, paintHouse(t.art));
  me.mat.map.needsUpdate = true;
  const h = buildHouse(t.art, G.place, me.mat),
    { Q, f } = h,
    { door, wins } = Q;
  me.turn.add(h.root);
  me.own.push(h.lamp, ...h.own);
  h.root.traverse((o) => {
    if (o.isMesh) o.receiveShadow = true;
  });
  const holes = wins.slice(); // where somebody looks out; with one window only, also at the open door
  if (door && wins.length < 2) holes.push({ x: door.x, y: door.y + door.h * 0.62, w: door.w, h: door.w, inDoor: 1 });
  let open = 0,
    lit = 0,
    knock = 0,
    puff = 2;
  me.foot = () => [Q.W * 0.5 * me.K() + 0.08, (f + 0.1) * me.K()];
  me.front = () => (door ? me.L(door.x, 0, f + 0.75) : me.L(Q.W * 0.62, 0, 0.3));
  me.knock = () => {
    knock = 2.4;
    kit.ding(9, 0, 0.08);
    kit.ding(6, 0.22, 0.08);
  };
  me.hop = 0.12;
  me.door = door;
  /** The largest an animal can be so that its head fills the window and nothing of it comes through a wall. */
  const fitIn = (b, w) => {
    const z = sizes(b),
      k = me.k(),
      all = cut(Q.P, Math.max(0.1, w.y - 0.15)).find(([a, c]) => w.x > a && w.x < c) || [-Q.W / 2, Q.W / 2],
      L = Math.max(0.12, w.x - all[0] - 0.08) * k,
      R = Math.max(0.12, all[1] - w.x - 0.08) * k,
      l = (z.eye[0] - z.box.x0) * z.s,
      r = (z.box.x1 - z.eye[0]) * z.s,
      dir = b.c.view === 'side' && b.c.plan.dir < 0 ? -1 : 1,
      a = Math.min(L / l, R / r), // seen as it was drawn
      c = b.c.view === 'side' ? Math.min(L / r, R / l) : 0, // turned the other way
      one = a >= c,
      // its feet are not to be seen in a window below
      under = wins.filter((q) => q !== w && Math.abs(q.x - w.x) < (q.w + w.w) / 2 && q.y < w.y).reduce((m, q) => Math.max(m, q.y + q.h / 2), -9),
      room = under > 0 ? ((w.y - under + 0.02) * k) / Math.max(0.05, (z.eye[1] - z.box.y0) * z.s) : 9,
      big = Math.min(room, (w.h * 1.15 * k) / Math.min(z.h * 0.62, z.w * 0.62));
    return { fit: clamp(Math.min(one ? a : c, big), 0.2, 1), h: b.c.view === 'side' ? ((dir > 0) === one ? 0.2 : PI - 0.2) : PI / 2 };
  };
  me.begin = (v) => {
    v.win = holes.findIndex((_, i) => !stateOf(G).visits.some((q) => q !== v && q.t === t.id && q.win === i));
    if (v.win < 0) v.win = 0;
    v.off = [0, 0.3];
    v.p ||= v.from;
    v.turnAt = rand(5, 7);
    v.long = rand(14, 24);
  };
  me.pose = (v, dt) => {
    const b = kit.body(kit.find(v.pet)),
      w = holes[v.win] || null,
      a = v.a;
    if (!w) {
      // no room for a door: it hides behind and looks over the top
      const z = sizes(b),
        fit = clamp((Q.H * 0.9 * me.k()) / z.h, 0.3, 0.8),
        up = v.out ? 0 : smooth((a - 0.8) * 2) * (0.55 + 0.45 * Math.sin(a * 1.6)),
        side = 1 - smooth((v.out ? 1 - v.out : a) * 1.6),
        p = me.L(side * Q.W * 0.62, 0, -f - 0.25);
      if (a > v.long && !v.out) v.out = 0.001;
      if (v.out && (v.out += dt) > 1) v.done = 1;
      return pose([p[0], p[1] + up * Math.max(0, Q.H * me.k() - z.h * fit * 0.45), p[2]], { fit, h: PI / 2 });
    }
    const F = fitIn(b, w),
      z = sizes(b),
      thin = door ? Math.min(1, ((door.w * 0.92) / Math.max(0.05, z.half * 2)) * me.k(), ((door.h * 0.95) / z.h) * me.k()) : F.fit,
      night = G.night > 0.5;
    // the face, and not the feet, belongs in the window
    const E = b.c.spot('eye');
    if (a > 0.9) {
      v.off[0] = near(v.off[0], E.x - b.c.x, 9, dt);
      v.off[1] = near(v.off[1], E.y - v.p.y, 9, dt);
    }
    const way = door ? door.x : w.x, // a house with windows only: in below the window
      inside = me.L(way, 0.05, 0),
      W = me.L(w.x, w.y - w.h * 0.06, f - 0.12),
      deep = (z.half + 0.1 * z.w) * F.fit,
      seat = [W[0] - v.off[0], W[1] - v.off[1], W[2] - deep],
      floor = [seat[0], Math.min(seat[1], inside[1] - 0.25 * z.h * F.fit), seat[2] - 0.05];
    if (v.out) {
      v.out += dt;
      const o = v.out,
        k = smooth((o - 0.35) / 0.45),
        e = smooth((o - 0.9) / 0.5),
        p = [0, 1, 2].map((i) => lerp(lerp(lerp(v.last[i], floor[i], i === 1 ? smooth(o / 0.35) : 0), inside[i], k), me.L(way, 0.08, f + 0.42)[i], e));
      if (o > 1.45) v.done = 1;
      v.door = o > 0.55;
      return pose(p, { fit: lerp(F.fit, thin, k), h: k > 0.1 ? PI / 2 : F.h });
    }
    const go = smooth(a / 0.5),
      over = smooth((a - 0.5) / 0.45);
    v.door = a < 0.75 || w.inDoor;
    // looks out, hides, and looks out of the next window
    if (!night && a > v.turnAt + 0.9) {
      v.turnAt = a + rand(3.5, 6);
      const free = holes.findIndex((_, i) => i !== v.win && !stateOf(G).visits.some((q) => q !== v && q.t === t.id && q.win === i));
      if (free >= 0) v.win = free;
      b.c.wish('look', { x: 0, y: 1.6, z: 9 });
      kit.ding(8 + ((Math.random() * 3) | 0), 0, 0.03);
    }
    const up = smooth((a - 0.95) / 0.4) * (night ? 1 : 1 - smooth((a - v.turnAt) / 0.35) * (1 - smooth((a - v.turnAt - 0.55) / 0.3)));
    const s = [0, 1, 2].map((i) => lerp(lerp(lerp(me.L(way, 0.08, f + 0.42)[i], inside[i], go), floor[i], over), seat[i], up)),
      bob = night || kit.calm ? 0 : 0.012 * Math.sin(a * 5) * up;
    if (night && a > 1.6 && b.c.mode !== 'sleep' && v.t9 !== 1) {
      v.t9 = 1;
      b.c.wish('sleep');
    }
    if (!night && v.t9 === 1) {
      v.t9 = 0;
      v.long = a + rand(2, 5);
      b.c.wish('wake');
    }
    if (!night && a > v.long && v.t9 !== 1) {
      v.out = 0.001;
      v.last = s;
    }
    if (a > 1.4) b.c.show = F.h;
    return pose([s[0], s[1] + bob, s[2]], { fit: lerp(thin, F.fit, over), h: a < 0.62 ? -PI / 2 : F.h });
  };
  me.leave = (v) => {
    if (!v.out) {
      v.out = 0.001;
      v.last = v.p ? [v.p.x, v.p.y, v.p.z] : me.L(0, 0, 0);
    }
  };
  me.step = (dt, now) => {
    const V = stateOf(G).visits.filter((v) => v.t === t.id && v.phase === 'on'),
      want = V.some((v) => v.door) || stateOf(G).visits.some((v) => v.t === t.id && v.phase === 'up') || knock > 0.5 ? 1 : 0;
    if (h.leaf && Math.abs(want - open) > 0.002) {
      if (want && open < 0.03) kit.play('squeak');
      open = near(open, want, kit.calm ? 4 : 8, dt);
      h.leaf.rotation.y = -1.95 * open;
    }
    knock = Math.max(0, knock - dt);
    const glow = G.night * (V.length ? 1 : 0.3) + (knock > 0 ? 0.45 : 0);
    lit = near(lit, glow, 5, dt);
    h.lamp.color.set(0x5d463c).lerp(LAMP, clamp(lit));
    h.lamp.emissive.set(0xffb648);
    h.lamp.emissiveIntensity = 0.05 + 1.5 * clamp(lit);
    if (h.root.userData.smoke && V.length && !kit.calm && (puff -= dt) < 0) {
      puff = rand(0.5, 0.9);
      const p = me.L(...h.root.userData.smoke);
      kit.burst(p[0], p[1], p[2], 2, 0.35, '#c9d2e4');
    }
    void now;
  };
  me.alone = () => {
    me.knock();
    if (h.root.userData.smoke) kit.burst(...me.L(...h.root.userData.smoke), 12, 0.9, '#ffffff');
  };
  me.greet = me.knock;
  return me;
}
const LAMP = new THREE.Color(0xffd58a);

function makeBall(t, kit) {
  const G = kit.garden,
    form = ballForm(t.art, t.data.want === 'ball'),
    size = form.geo ? 0.32 : 0.46,
    me = common(t, kit, size, 0);
  if (form.geo && t.data.want === 'ball') {
    firstPaint(t.art, BASE.ball, paintBall());
    me.mat.map.needsUpdate = true;
  }
  const geo = form.geo || toyForm(t.art),
    spin = new THREE.Group(),
    m = shape(me, geo, me.mat),
    low = form.geo ? form.r : -Math.min(...t.art.points.map((p) => p[1])),
    Q = new THREE.Quaternion(),
    A = new THREE.Vector3();
  me.solid = false;
  me.round = !!form.geo;
  spin.add(m);
  spin.position.y = low;
  me.turn.add(spin);
  let vx = 0,
    vz = 0,
    y = 0,
    vy = 0,
    a = 0,
    last = null,
    quiet = 0;
  const R = () => form.r * me.k();
  me.r = R;
  me.foot = () => [R(), R()];
  me.front = () => me.L(0, 0, 0);
  me.speed = () => Math.hypot(vx, vz) + Math.abs(vy) * 0.3;
  me.push = (dx, dz, v, up = 1.4) => {
    vx = dx * v;
    vz = dz * v;
    vy = kit.calm ? 0 : up;
    quiet = 0;
  };
  me.bounce = (v = 3.4) => {
    vy = kit.calm ? 1.4 : v;
    kit.play('squeak');
  };
  // The way of the hand in the last moment, by the clock and not by pictures: a flick is shorter than a few pictures.
  const mark = () => {
    const P = me.root.position,
      q = performance.now();
    if (last.length && q - last.at(-1)[2] < 8) last.pop();
    last.push([P.x, P.z, q]);
    while (last.length > 2 && q - last[1][2] > 90) last.shift();
  };
  me.held = (on) => {
    if (on) {
      last = [];
      mark();
      vx = vz = 0;
    } else if (last) {
      // let go in the middle of a movement: it flies on
      mark();
      const [a, b] = [last[0], last.at(-1)],
        s9 = Math.max(0.03, (b[2] - a[2]) / 1000),
        X = (b[0] - a[0]) / s9,
        Z = (b[1] - a[1]) / s9,
        s = Math.hypot(X, Z),
        k = s > 0.7 ? Math.min(1, 4.5 / s) : 0;
      vx = X * k;
      vz = Z * k;
      y = 0.28;
      vy = k ? 1.2 : 0;
      if (k) kit.play('whoosh');
      last = null;
    }
  };
  me.carried = () => last && mark();
  me.step = (dt) => {
    const P = me.root.position,
      B = kit.bounds(),
      r = R();
    if (y > 0 || vy > 0) {
      vy -= 11 * dt;
      y += vy * dt;
      if (y <= 0) {
        y = 0;
        if (vy < -1.1) {
          kit.play('step', { vol: 0.4 });
          vy *= -0.45;
        } else vy = 0;
      }
    } else {
      const k = Math.exp(-dt * 0.85);
      vx *= k;
      vz *= k;
      if (Math.hypot(vx, vz) < 0.05) vx = vz = 0;
    }
    if (vx || vz) {
      P.x += vx * dt;
      P.z += vz * dt;
      const e = Math.min(reach(kit, P.z) - r * 1.1, Math.abs(B.x1) + 0.5);
      if (Math.abs(P.x) > e) {
        P.x = Math.sign(P.x) * e;
        vx *= -0.7;
        kit.ding(3, 0, 0.03);
      }
      const free = kit.fromUnder(t, P.x, P.z);
      if (Math.abs(free - P.x) > 0.004) {
        // the buttons at the edge are a soft wall
        if (vx * (free - P.x) < 0) vx *= -0.7;
        P.x = near(P.x, free, 12, dt);
      }
      if (P.z > 1.7 || P.z < -2.7) {
        P.z = clamp(P.z, -2.7, 1.7);
        vz *= -0.7;
      }
      for (const q of G.avoid) {
        const dx = P.x - q.x,
          dz = P.z - q.z,
          d = Math.hypot(dx, dz) || 0.01,
          w = q.r + r * 0.8;
        if (d < w && !q.ball) {
          const n = (vx * dx + vz * dz) / d;
          P.x = q.x + (dx / d) * w;
          P.z = q.z + (dz / d) * w;
          if (n < 0) {
            vx -= (1.7 * n * dx) / d;
            vz -= (1.7 * n * dz) / d;
            if (n < -0.5) kit.play('step', { vol: 0.4 });
          }
        }
      }
      if (form.geo) {
        // rolls the way it goes
        const s = Math.hypot(vx, vz);
        A.set(vz / s, 0, -vx / s);
        spin.quaternion.premultiply(Q.setFromAxisAngle(A, (s * dt) / Math.max(0.05, r)));
      } else a -= (vx * dt) / Math.max(0.05, r);
      kit.view.stale();
    } else if (!form.geo) a = near(a, Math.round(a / (PI * 2)) * PI * 2, 5, dt); // other things stand up again, so that the drawing is seen
    if (!form.geo) spin.rotation.z = a;
    P.y = kit.ground(P.x, P.z);
    const sq = y > 0 ? 1 : 1 - clamp(-vy * 0.05, 0, 0.2);
    spin.position.y = low * sq + y / Math.max(0.1, me.k());
    quiet += dt;
  };
  me.alone = () => me.bounce();
  me.greet = () => me.bounce(2.6);
  return me;
}

function makeSwing(t, kit) {
  const G = kit.garden,
    me = common(t, kit, 0.9, 0.62),
    s = buildSeat(t.art, G.place, me.mat),
    frame = shape(me, buildFrame(G.place), G.place.solidMat),
    hang = new THREE.Group(),
    ropes = shape(me, buildRopes(G.place, s.rope), G.place.solidMat),
    seat = shape(me, s.geo, me.mat),
    low = 0.34;
  hang.add(ropes, seat);
  me.turn.add(frame, hang);
  let amp = 0.05,
    ph = rand(0, 6),
    high = HANG,
    push = 0,
    tree = null,
    th = 0,
    was = 0;
  const lay = () => {
    const len = Math.max(0.3, high - low - s.top * 0.6);
    hang.position.y = high;
    ropes.scale.y = len;
    seat.position.y = -len - s.top;
    frame.visible = !tree;
    frame.layers.mask = tree ? 0 : 1; // a ray also finds what is invisible: the finger got the swing instead of the boat behind it
    return len;
  };
  lay();
  /** Hangs on a tree if there is one with a bough at the right height, else it stands in its own frame. */
  me.seek = (to = null) => {
    const P = me.root.position,
      had = t.data.on;
    let best = null;
    for (const q of G.plants()) {
      if (q.kind !== 'tree') continue;
      const b = kit.body(q);
      if (!b || !b.p || b.p.growing || !b.p.away || (to !== 'any' && q.id !== had && Math.hypot(b.foot()[0] - P.x, b.foot()[1] - P.z) > 1.1)) continue;
      if (kit.things.some((o) => o !== t && o.kind === 'swing' && o.data.on === q.id)) continue;
      const [fx, fz] = b.foot(),
        k = b.root.scale.x * 0.5,
        local = (x, y) => b.p.away((x - b.root.position.x) / k - b.p.S.foot, (y - b.root.position.y) / k);
      for (const d of [0.62, -0.62, 0.8, -0.8, 1, -1]) {
        const x = fx + d * t.s;
        let y = 0;
        for (let i = 0; i < 26 && !y; i++) if (local(x, b.root.position.y + 0.5 + i * 0.1) < 0.06) y = 0.5 + i * 0.1;
        if (y < 1.15 * me.K() || y > 2.7 || local(x, b.root.position.y + y + 0.25) > 0.12) continue; // prettier-ignore
        // a swing behind the house is seen by nobody
        const hid = (to === 'any' || q.id !== had) && hangsHidden(kit, t, x, fz + 0.14) > 0.12;
        const e = Math.abs(d) + (hid ? 9 : 0) + (q.id === had ? -5 : 0) + (q.id === had && d === t.data.at ? -5 : 0) + Math.abs(x) * 0.2 + (Math.abs(x) > reach(kit, fz) - 0.7 ? 9 : 0) - (P.x - x) * d * 0.001;
        if (!best || e < best.e) best = { e, q, d, y, foot: [fx, fz] };
      }
    }
    tree = best && best.e < 4 ? { id: best.q.id, d: best.d, y: best.y + 0.3, s: best.q.s } : null;
    if (tree) [t.data.on, t.data.at] = [tree.id, tree.d]; // it stays at the place it has on the bough
    else (delete t.data.on, delete t.data.at);
    high = tree ? tree.y / me.K() : HANG;
    len = lay();
    me.solid = !tree;
  };
  let len = lay();
  me.foot = () => (tree ? [0.45 * me.K(), 0.3 * me.K()] : [0.72 * me.K(), 0.62 * me.K()]);
  me.front = () => me.L(tree ? 0.1 : 0.2, 0, 0.95);
  me.hop = 0.42;
  me.begin = (v) => {
    v.long = rand(9, 15);
    push = 0.6;
  };
  const spot = (y) => me.L(Math.sin(th) * (len - y), high - Math.cos(th) * (len - y), 0);
  me.pose = (v) => {
    const b = kit.body(kit.find(v.pet)),
      z = sizes(b),
      fit = clamp((1.02 * me.k()) / z.w, 0.3, 1);
    if (v.a > v.long && Math.abs(th) > 0.2 && Math.cos(ph) * Math.sin(ph) < 0) v.done = 1;
    if (b.c.mode !== 'sit') b.c.wish('sit');
    const p = spot(0);
    p[1] -= 0.05 * z.h * fit;
    return pose(p, { tilt: th * 0.9, fit, h: v.h ??= b.c.view === 'side' && Math.cos(b.c.heading) < 0 ? PI - 0.3 : 0.3 });
  };
  me.step = (dt) => {
    const V = stateOf(G).visits.find((v) => v.t === t.id && v.phase === 'on'),
      rider = V && kit.find(V.pet),
      still = kit.chosen === t || (rider && kit.chosen === rider),
      top = kit.calm ? 0.22 : 0.62;
    push = Math.max(0, push - dt * 0.12);
    amp = near(amp, still ? 0.02 : V ? clamp(0.42 + push * 0.5, 0, top) : clamp(0.045 + push, 0, top), still ? 2.6 : V ? 0.7 : 0.5, dt);
    ph += dt * Math.sqrt(7.5 / Math.max(0.4, len));
    th = amp * Math.sin(ph);
    hang.rotation.z = th;
    if (V && Math.sign(Math.cos(ph)) !== was) {
      was = Math.sign(Math.cos(ph));
      if (amp > 0.25) kit.ding(was > 0 ? 4 : 7, 0, 0.025);
    }
    if (tree) {
      const q = kit.find(tree.id),
        b = q && kit.body(q);
      if (!b || !b.p || q.s !== tree.s) return void (stateOf(G).look = ''); // cut down or resized: look again
      const [fx, fz] = b.foot(),
        P = me.root.position;
      if (!kit.body(t).held9) P.set(near(P.x, fx + tree.d * me.root.scale.x, 7, dt), kit.ground(P.x, P.z), near(P.z, fz + 0.14, 7, dt));
    }
  };
  me.nudge = () => {
    push = Math.min(0.9, push + 0.5);
  };
  me.alone = () => {
    me.nudge();
    kit.play('squeak');
  };
  me.greet = me.nudge;
  return me;
}

function makeSlide(t, kit) {
  const G = kit.garden,
    b9 = buildSlide(t.art, G.place),
    { way, dir } = b9,
    me = common(t, kit, 0.84, -0.38 * dir);
  me.turn.add(shape(me, b9.body, me.mat), shape(me, b9.solid, G.place.solidMat));
  me.foot = () => [b9.far * me.K() + 0.1, 0.42 * me.K()];
  me.front = () => me.L(b9.foot - dir * 0.3, 0, 0.12);
  me.hop = 0.1;
  me.begin = (v) => {
    v.s = 0;
    v.v = 0;
    v.rounds = (v.rounds || 0) + 1;
  };
  const CLIMB = 1.5,
    LOOK = 0.55,
    face = -me.yaw, // the way of the chute as the animal sees it
    h = dir > 0 ? face : PI + face;
  let length = 0;
  for (let i = 1; i < way.length; i++) length += Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]);
  const along = (s) => {
    let left = s;
    for (let i = 1; i < way.length; i++) {
      const [a, b] = [way[i - 1], way[i]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6;
      if (left <= l || i === way.length - 1) return { p: [lerp(a[0], b[0], clamp(left / l)), lerp(a[1], b[1], clamp(left / l))], t: Math.atan2(b[1] - a[1], (b[0] - a[0]) * dir) };
      left -= l;
    }
    return { p: way[0], t: 0 };
  };
  me.pose = (v, dt) => {
    const b = kit.body(kit.find(v.pet)),
      z = sizes(b),
      fit = clamp((0.92 * me.k()) / Math.max(z.w * 0.9, z.h), 0.3, 1);
    if (v.a < CLIMB) {
      const n = 5,
        q = (v.a / CLIMB) * n,
        k = (Math.floor(q) + smooth((q % 1) * 1.6)) / n, // rung by rung
        x = lerp(b9.foot - dir * 0.12, b9.head, k),
        y = k * b9.H + 0.09 * Math.sin(clamp((q % 1) * 1.6) * PI);
      if (Math.floor(q) !== v.rung) {
        v.rung = Math.floor(q);
        kit.ding(2 + v.rung, 0, 0.035);
      }
      return pose(me.L(x, y, 0), { fit, h, tilt: dir * 0.3 * (1 - smooth((k - 0.75) * 4)) });
    }
    if (v.a < CLIMB + LOOK) {
      const k = smooth((v.a - CLIMB) / LOOK),
        [x0, x1] = [b9.head, way[0][0]];
      if (b.c.mode !== 'sit') b.c.wish('sit');
      return pose(me.L(lerp(x0, x1, k), b9.H + 0.02, 0), { fit, h });
    }
    if (!v.s) kit.play('whoosh', { vol: 0.5 });
    const A = along(v.s);
    v.v = Math.min(kit.calm ? 1.4 : 3.4, v.v + dt * (0.8 + 5.2 * Math.max(0, -Math.sin(A.t))));
    v.s += v.v * dt + 0.0001;
    if (v.s >= length) {
      v.done = 1;
      v.fly = 0.5;
    }
    return pose(me.L(A.p[0], A.p[1] + 0.03, 0), { fit, h, tilt: A.t * dir * 0.85 });
  };
  me.exit = () => me.L(way.at(-1)[0] + dir * 0.55, 0, 0.1);
  me.after = (v, b) => {
    // down with a happy jump, and mostly once more
    const p = kit.body(kit.find(v.pet)).c;
    kit.burst(p.x, kit.ground(p.x, p.z) + 0.4, p.z + 0.3, 18, 1.5);
    [5, 7, 9].forEach((n, i) => kit.ding(n, i * 0.07, 0.05));
    void b;
    return v.rounds < 3 && Math.random() < 0.65;
  };
  let shine = -1;
  me.step = (dt) => {
    if (shine >= 0) {
      const A = along((shine += dt * 2.6)),
        p = me.L(A.p[0], A.p[1] + 0.1, 0.1);
      kit.burst(p[0], p[1], p[2], 2, 0.5);
      if (shine > length) shine = -1;
    }
  };
  me.alone = () => {
    shine = 0;
    [9, 8, 6, 4, 2].forEach((n, i) => kit.ding(n, i * 0.09, 0.06));
  };
  me.greet = () => {};
  return me;
}

function makeBoat(t, kit) {
  const G = kit.garden,
    me = common(t, kit, 0.86, 0.2);
  firstPaint(t.art, BASE.boat, paintBoat(t.art));
  me.mat.map.needsUpdate = true;
  const b9 = buildBoat(t.art, G.place, me.mat),
    hull = new THREE.Group(),
    q9 = me.root;
  hull.add(shape(me, b9.body, me.mat), shape(me, b9.solid, G.place.solidMat));
  me.turn.add(hull);
  // without a drawn pond it brings a little one of its own
  const rx = b9.half * me.size * 1.42,
    rz = Math.max(0.5, rx * 0.56),
    own = makePath({ ...readPath([Array.from({ length: 33 }, (_, i) => [Math.sin((i / 32) * PI * 2) * rx, Math.cos((i / 32) * PI * 2) * rz])]), pond: true }, G.place, { x: 0, z: 0 });
  q9.add(own.root);
  let pond = null,
    now9 = rand(0, 9),
    rock = 0,
    fit9 = 1,
    drift = rand(0, 6),
    slow = 1;
  const old = me.dispose;
  me.dispose = () => {
    old();
    own.dispose();
  };
  me.seek = (to = null) => {
    const P = me.root.position;
    let best = null;
    for (const q of ponds(kit)) {
      const [a, b] = pondSize(q);
      if (a < 0.32 || kit.things.some((o) => o !== t && o.kind === 'boat' && o.data.on === q.id)) continue;
      const d = Math.hypot((q.x - P.x) / (a + 0.4), (q.z - P.z) / (b + 0.5));
      if ((d < 1 || q.id === t.data.on || to === 'any') && (!best || d < best.d)) best = { d, q, a, b };
    }
    pond = best;
    if (best) t.data.on = best.q.id;
    else delete t.data.on;
    own.root.visible = !best;
    me.solid = !best;
    fit9 = best ? clamp((best.a * 0.86) / (b9.half * me.size * t.s), 0.4, 1) : 1;
  };
  me.foot = () => (pond ? [pond.a, pond.b] : [rx * 1.06 * t.s, rz * 1.06 * t.s]);
  // a boat is wide: who stands behind it gets on from there and does not have to find the way round
  me.front = (c = null) => {
    const [w, d] = me.foot(),
      P = me.root.position;
    return [P.x + w * 0.35, 0, c && c.z < P.z ? P.z - d - 0.3 : P.z + d + 0.3];
  };
  me.hop = 0.5;
  me.begin = (v) => {
    v.long = rand(12, 20);
    v.seat = stateOf(G).visits.some((q) => q !== v && q.t === t.id && q.seat === 0) ? 1 : 0;
    rock = 1;
    const p = me.L(0, 0.1, 0.3);
    kit.burst(p[0], p[1], p[2], 14, 1.2, '#9adfff');
    kit.play('snow');
  };
  const V = new THREE.Vector3();
  me.pose = (v) => {
    const b = kit.body(kit.find(v.pet)),
      z = sizes(b),
      two = stateOf(G).visits.filter((q) => q.t === t.id).length > 1,
      room = b9.half * (two ? 0.8 : 1.5) * me.k() * fit9,
      fit = clamp(Math.min(room / z.w, (1.05 * me.k()) / z.h), 0.24, 1),
      x = b9.x + (v.x9 = near(v.x9 ?? 0, two ? (v.seat ? 0.4 : -0.4) : 0, 6, 0.016)) * b9.half;
    if (b.c.mode !== 'sit') b.c.wish('sit');
    if (v.a > v.long) v.done = 1;
    hull.updateWorldMatrix(true, false);
    V.set(x, b9.seat, 0.06).applyMatrix4(hull.matrixWorld);
    v.f9 = near(v.f9 ?? fit, fit, 6, 0.016);
    return pose([V.x, V.y - 0.04 * z.h * fit, V.z], { fit: v.f9, tilt: hull.rotation.z, h: v.seat ? PI - 0.3 : 0.3 });
  };
  me.step = (dt) => {
    const L = stateOf(G).visits.filter((v) => v.t === t.id && v.phase === 'on'),
      still = kit.chosen === t || L.some((v) => kit.chosen && kit.chosen.id === v.pet);
    now9 += dt;
    rock = Math.max(0, rock - dt * 0.5);
    slow = near(slow, still ? 0 : L.length ? 1 : 0.35, 1.6, dt);
    drift += dt * 0.42 * slow * (kit.calm ? 0.5 : 1);
    const c = Math.cos(drift),
      n = Math.sin(drift),
      w = pond ? Math.max(0.03, pond.a - b9.half * me.k() * fit9) * 0.85 : rx * 0.2,
      d = pond ? pond.b * 0.28 : rz * 0.22;
    if (pond) {
      const q = kit.find(pond.q.id),
        b = q && kit.body(q);
      if (!b) return void (stateOf(G).look = '');
      const B = b.root.position,
        P = me.root.position;
      if (!kit.body(t).held9) P.set(near(P.x, B.x + c * w, 5, dt), kit.ground(B.x, B.z), near(P.z, B.z + n * d, 5, dt));
      hull.position.set(0, 0, 0);
    } else hull.position.set((c * w) / me.size, 0, (n * d) / me.size);
    hull.scale.setScalar(fit9);
    hull.position.y = 0.05 / me.size - b9.water * fit9 + 0.02 * Math.sin(now9 * 1.7) * (kit.calm ? 0.4 : 1);
    hull.rotation.z = (0.035 + 0.1 * rock) * Math.sin(now9 * 1.9) * (kit.calm ? 0.4 : 1);
    hull.rotation.y = -0.16 * n * slow;
  };
  me.alone = () => {
    rock = 1.6;
    kit.play('snow');
    const p = me.L(0, 0.1, 0.4);
    kit.burst(p[0], p[1], p[2], 22, 1.5, '#9adfff');
    kit.ding(3, 0, 0.08);
    kit.ding(6, 0.14, 0.08);
  };
  me.greet = () => {
    rock = 1;
  };
  me.seek();
  return me;
}

// ---------------------------------------------------------------- kinds for the kit
const MAKE = { house: makeHouse, ball: makeBall, swing: makeSwing, slide: makeSlide, boat: makeBoat };
const RIGHT = { house: [-1.9, 1], ball: [1.1, 0], swing: [-1.2, 0.6], slide: [-1.3, 1], boat: [-0.4, 0.8] }; // the depth it likes and how much
/** Plants, ponds and other things as boxes on the ground. */
function walls(kit, but = null) {
  const o = [];
  for (const q of kit.things) {
    const b = q !== but && kit.body(q);
    if (!b) continue;
    if (b.p) {
      const [x, z] = b.foot();
      o.push({ x, z, hw: clamp(b.half() * 0.45, 0.18, 0.6), hz: clamp(b.half() * 0.45, 0.28, 0.6), see: b.half() * 0.8, q, b, plant: 1 });
    } else if (b.play && b.solid) {
      const [hw, hz] = b.foot();
      o.push({ x: b.root.position.x, z: b.root.position.z, hw, hz, see: hw, q, b });
    } else if (q.kind === 'path' && q.data.pond) {
      const [a, d] = pondSize(q);
      o.push({ x: b.root.position.x, z: b.root.position.z, hw: a, hz: d, see: a * 0.5, q, b, plant: 1 });
    }
  }
  return o;
}
const part = (kind) => ({
  base: BASE[kind],
  finish: false,
  tidy: 0.1,
  demo: WANTS[kind].lines[0].flatMap((p, i, l) => {
    const q = l[(i + 1) % l.length];
    return l.length > 12 ? [p] : [0, 0.25, 0.5, 0.75].map((k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)]);
  }),
  mend: (s, job, kit, help) => (kind === 'ball' && wants.of(job, kit) !== 'ball' ? wants.mend(s, job, kit) : enough(kind, s, wants.mend(s, job, kit), help, (p, a, f) => tidyShape(wants.pull(p, a, f, job, kit), a))), // the free pencil may make a stick
  neat: (p, a, f, job, kit) => tidyShape(wants.pull(p, a, f, job, kit), a),
  focus: wants.focus,
  under(x, P, job, kit) {
    if (kind === 'swing') {
      // the ropes hang there already: what is drawn becomes the seat
      x.lineCap = 'round';
      for (const [c, w] of [['#e2cfae', 0.035], ['#c98a55', 0.09]]) { // prettier-ignore
        x.strokeStyle = c;
        x.lineWidth = P.r * w;
        x.beginPath();
        if (w < 0.05)
          for (const s of [-1, 1]) {
            x.moveTo(P.x + s * P.r * 0.46, P.y - P.r * 0.8);
            x.lineTo(P.x + s * P.r * 0.46, P.y + P.r * 0.28);
          }
        else {
          x.moveTo(P.x - P.r * 0.8, P.y - P.r * 0.82);
          x.lineTo(P.x + P.r * 0.8, P.y - P.r * 0.82);
        }
        x.stroke();
      }
    } else if (kind === 'boat') {
      x.fillStyle = '#d6f0ff';
      x.beginPath();
      x.moveTo(P.x - P.r * 0.95, P.y + P.r * 0.95);
      for (let i = 0; i <= 40; i++) x.lineTo(P.x + P.r * (-0.95 + (1.9 * i) / 40), P.y + P.r * (0.46 + 0.03 * Math.sin(i * 0.9)));
      x.lineTo(P.x + P.r * 0.95, P.y + P.r * 0.95);
      x.fill();
    } else if (kind !== 'ball') {
      x.fillStyle = '#d9f2c4';
      x.fillRect(P.x - P.r * 0.95, P.y + P.r * 0.72, P.r * 1.9, P.r * 0.23);
    }
    wants.guide(x, P, job, kit);
  },
  model: (art, kit) => table(kind, art, kit),
});
/** On the painting table stands the real thing, so the child paints the roof and sees the roof. */
function table(kind, art, kit) {
  const G = kit.garden;
  const J = kit.job || {},
    D = (J.id && kit.find(J.id) ? kit.find(J.id).data : J.data) || {},
    ball = kind === 'ball' && ballForm(art, D.want === 'ball'),
    first = { house: paintHouse, boat: paintBoat, ball: D.want === 'ball' && ball.geo && paintBall }[kind];
  if (kind === 'house' && !(art.more && art.more.pre)) art.more = { ...art.more, way: 1 };
  if (first) firstPaint(art, BASE[kind], first(art));
  const map = kit.skin(art),
    mat = paintedMat(map, 0.34),
    g = new THREE.Group(),
    b = { house: buildHouse, boat: buildBoat, slide: buildSlide, swing: buildSeat, ball: () => ({ geo: ball.geo || toyForm(art) }) }[kind](art, G.place, mat),
    own = [map, mat];
  let body;
  if (kind === 'house') {
    g.add(b.root);
    body = b.body;
    b.lamp.color.set(0x8a6a58);
    own.push(b.lamp, ...b.own);
  } else if (b.geo) {
    g.add((body = new THREE.Mesh(b.geo, mat)));
    own.push(b.geo);
  } else {
    body = new THREE.Mesh(b.body, mat);
    const m = new THREE.Mesh(b.solid, G.place.solidMat);
    g.add(body, m);
    own.push(b.body, b.solid);
  }
  const out = new THREE.Group();
  body.geometry.computeBoundingBox();
  const B = body.geometry.boundingBox,
    k = 1.9 / Math.max(B.max.x - B.min.x, B.max.y - B.min.y);
  g.scale.setScalar(k);
  g.position.set((-(B.max.x + B.min.x) * k) / 2, (-(B.max.y + B.min.y) * k) / 2, 0);
  out.add(g);
  out.userData.body = body;
  // The kit takes the soft picture behind the table while this hangs right before the camera, still without its place: not to be in it.
  out.visible = false;
  queueMicrotask(() => (out.visible = true));
  out.userData.dispose = () => own.forEach((o) => o.dispose());
  return out;
}
const kindOf = (kind) => ({
  size: 1,
  min: 0.6,
  max: kind === 'ball' ? 2 : 1.5,
  parts: { body: part(kind) },
  make(t, kit) {
    if (!kit.garden || !kit.garden.place) return null;
    const me = MAKE[kind](t, kit);
    me.kind = kind;
    me.tap = () => {
      if (!call(kit, t)) me.alone();
      else me.greet();
    };
    stateOf(kit.garden).look = '';
    return me;
  },
  made(t, job, kit) {
    const me = kit.body(t),
      g = kit.garden;
    if (!me || !me.play) return;
    if (!job.id) {
      const n = things(kit).filter((q) => q !== t && kit.body(q).solid).length;
      if (kit.port && me.solid && n > 1) {
        // a narrow garden with much in it: what comes now is a little smaller, so that all of it is seen
        t.s = +Math.max(0.6, t.s * (n > 2 ? 0.78 : 0.86)).toFixed(3);
        me.root.scale.setScalar(t.s);
      }
      if (me.seek) me.seek('any');
      if (!t.data.on) {
        const [z9, far] = RIGHT[t.kind],
          s9 = t.s,
          seek = () => placeNew(kit, t, me, { like: [0, z9], far: 0.25 + 0.25 * far, z1: t.kind === 'ball' ? 1.5 : 0.8 });
        let best = { ...seek(), s: s9 };
        // no place where it is seen well: a smaller one finds one sooner
        for (const k of me.solid ? [0.85, 0.72, 0.6] : []) {
          if (best.bad < 0.25 || s9 * k < 0.55) break;
          t.s = +(s9 * k).toFixed(3);
          const q = seek();
          if (q.c + 8 * (1 - k) < best.c + 8 * (1 - best.s / s9)) best = { ...q, s: t.s };
        }
        t.s = best.s;
        me.root.scale.setScalar(t.s);
        const { x, z } = best;
        me.root.position.set(x, kit.ground(x, z), z);
        t.x = +x.toFixed(3);
        t.z = +z.toFixed(3);
      }
      call(kit, t);
    } else if (me.seek) me.seek();
    g.clearAt = 0.1;
    stateOf(g).look = '';
  },
});
export const playKinds = () => Object.fromEntries(PLAY.map((k) => [k, kindOf(k)]));

// ---------------------------------------------------------------- who plays where
const seatsLeft = (kit, t, S) => SEATS[t.kind] - S.visits.filter((v) => v.t === t.id && v.phase !== 'down').length;
const free = (kit, t, S) => {
  const b = kit.body(t);
  return !!b && !!b.c && !b.held9 && !b.ride && b.busy <= 0 && t !== kit.chosen && !S.visits.some((v) => v.pet === t.id);
};
function start(kit, S, t, pet, how = 'go') {
  const b = kit.body(pet),
    v = { t: t.id, pet: pet.id, kind: t.kind, phase: how, a: 0, called: how !== 'go' };
  S.visits.push(v);
  S.used.set(t.id, kit.now);
  b.busy = 3;
  b.fresh = 0;
  b.c.hold = false;
  if (t.kind === 'ball') toBall(kit, v, t, b);
  else if (how !== 'up') walkTo(kit, v, t, b);
  else mount(kit, v, b);
  return v;
}
/** A tap on the thing: the nearest animal comes at once. False if there is nobody who could. */
function call(kit, t) {
  const g = kit.garden,
    S = stateOf(g),
    me = kit.body(t);
  if (!g.pets().length) return false;
  if (seatsLeft(kit, t, S) < 1) return true; // they are on it already
  const [x, , z] = me.front(),
    list = g.pets().filter((q) => free(kit, q, S));
  if (!list.length) return S.visits.some((v) => v.t === t.id);
  list.sort((a, b) => far(kit, a, x, z) - far(kit, b, x, z));
  start(kit, S, t, list[0], 'run');
  return true;
}
const far = (kit, q, x, z) => Math.hypot(kit.body(q).c.x - x, kit.body(q).c.z - z);
function walkTo(kit, v, t, b) {
  const [x, , z] = kit.body(t).front(b.c),
    c = b.c;
  v.arrived = false;
  v.goal = [x, z];
  b.wish9(v.phase === 'run' ? 'run' : 'go', { x, z, done: () => (v.arrived = true) });
  v.go = c.go;
}
function mount(kit, v, b) {
  const c = b.c;
  v.phase = 'up';
  v.a = 0;
  v.done = 0;
  v.p = v.from = { x: c.x, y: b.root.position.y + (c.air || 0), z: c.z, fit: b.fit, tilt: 0, h: c.heading };
  b.rideOn((dt) => ride(kit, v, dt));
}
/** Where the animal of this visit is in this picture. A thing that cannot be used as it was drawn sends its guest home; nobody else notices. */
function ride(kit, v, dt) {
  try {
    return riding(kit, v, dt);
  } catch (e) {
    console.warn('visit', v.kind, e);
    const me = kit.body(kit.find(v.t)),
      P = me ? me.root.position : { x: 0, z: 0 };
    v.p ||= { ...v.from };
    Object.assign(v, { phase: 'down', a: 0, from: { ...v.p }, to: [P.x + 0.5, P.z + 0.8] });
    return v.p;
  }
}
function riding(kit, v, dt) {
  const t = kit.find(v.t),
    me = t && kit.body(t);
  if (!me) return v.p;
  v.a += dt;
  if (v.phase === 'up') {
    if (!v.began) {
      v.began = 1;
      v.keep = v.a;
      v.a = 0;
      me.begin(v);
    }
    v.up = (v.up || 0) + dt;
    v.a = 0;
    const q = me.pose(v, 0),
      T = kit.calm ? 0.6 : 0.42,
      k = clamp(v.up / T);
    v.p = { x: lerp(v.from.x, q.x, k), y: lerp(v.from.y, q.y, k) + Math.sin(k * PI) * (me.hop ?? 0.3), z: lerp(v.from.z, q.z, k), fit: lerp(v.from.fit, q.fit, k), tilt: q.tilt * k, h: q.h };
    if (k >= 1) {
      v.phase = 'on';
      v.up = 0;
    }
  } else if (v.phase === 'on') {
    v.p = me.pose(v, dt);
    if (v.done) {
      v.phase = 'down';
      v.a = 0;
      v.from = { ...v.p };
      const e = me.exit ? me.exit(v) : me.front();
      v.to = [e[0], e[2]];
    }
  } else if (v.phase === 'down') {
    const T = kit.calm ? 0.6 : 0.5,
      k = clamp(v.a / T),
      y = kit.ground(...v.to);
    v.p = { x: lerp(v.from.x, v.to[0], k), y: lerp(v.from.y, y, k * k) + Math.sin(k * PI) * (v.fly || 0.34), z: lerp(v.from.z, v.to[1], k), fit: lerp(v.from.fit, 1, k), tilt: v.from.tilt * (1 - k), h: v.from.h };
    if (k >= 1) v.over = 1;
  }
  return v.p;
}
function toBall(kit, v, t, b) {
  v.phase = 'play';
  v.long = v.called ? 14 : rand(9, 15);
  v.kicks = 0;
  const S = stateOf(kit.garden),
    ball = {
      get x() {
        return kit.body(t) ? kit.body(t).root.position.x : 0;
      },
      get z() {
        return kit.body(t) ? kit.body(t).root.position.z : 0;
      },
      get r() {
        return kit.body(t) ? kit.body(t).r() * 0.9 : 0.2;
      },
      y: 0.2,
      gone: false,
      kick() {
        const me = kit.body(t);
        if (!me || me.held9) return;
        v.kicks++;
        kit.play('step', { vol: 0.5 });
        kit.ding(4 + (v.kicks % 5), 0, 0.04);
        if (kit.chosen === t) return me.bounce(2); // what is chosen stays where it is
        // to the other one, or else towards the middle of the garden
        const o = S.visits.find((q) => q.t === t.id && q.pet !== v.pet),
          m = o && kit.body(kit.find(o.pet)),
          to = m ? [m.c.x, m.c.z] : [-Math.sign(ball.x || 1) * rand(0.2, 0.75) * reach(kit, ball.z), rand(-1, 1.2)],
          dx = to[0] - ball.x,
          dz = to[1] - ball.z,
          d = Math.hypot(dx, dz) || 1,
          e = rand(-0.25, 0.25);
        me.push(dx / d - (dz / d) * e, dz / d + (dx / d) * e, clamp(d * 0.95, 1, 2.3) * (kit.calm ? 0.7 : 1), rand(0.6, 1.8));
      },
    };
  v.ball = ball;
  b.wish9('play', ball);
}
function end(kit, S, v, happy = true) {
  const i = S.visits.indexOf(v);
  if (i >= 0) S.visits.splice(i, 1);
  const q = kit.find(v.pet),
    b = q && kit.body(q);
  if (v.ball) v.ball.gone = true;
  S.rest.set(v.pet, kit.now + rand(3, 8));
  S.rest.set(v.t, kit.now + rand(1.5, 5));
  if (!b || !b.c) return;
  b.busy = 0;
  if (b.ride) b.rideOff();
  if (happy) b.c.wish(v.kind === 'ball' ? 'giggle' : 'jump');
  if (b.later) {
    const f = b.later;
    b.later = null;
    f();
  }
}
/** The child has put an animal somewhere. Is it on a thing? Then it plays there. */
export function playDropped(kit, q) {
  const g = kit.garden,
    S = stateOf(g),
    f = kit.frameOf(q);
  if (!f) return;
  let best = null;
  for (const t of things(kit)) {
    const e = kit.frameOf(t);
    if (!e) continue;
    const d = Math.max(Math.abs(e.x - f.x) / Math.max(40, e.w + f.w * 0.3), Math.abs(e.y - f.y) / Math.max(40, e.h + f.h * 0.3));
    if (d < 1 && (!best || d < best.d)) best = { d, t };
  }
  if (!best) return;
  if (seatsLeft(kit, best.t, S) < 1) {
    // full: whoever has been there longest makes room
    const v = S.visits.find((e) => e.t === best.t.id);
    if (v) end(kit, S, v);
  }
  start(kit, S, best.t, q, 'up');
  kit.ding(7, 0, 0.07);
  kit.ding(10, 0.09, 0.07);
}
/** The child takes the animal in its hand, or it goes away: it plays nowhere now. */
export function playLeave(kit, q) {
  const S = kit.garden && kit.garden.play,
    v = S && S.visits.find((e) => e.pet === q.id);
  if (v) end(kit, S, v, false);
}

export function playStep(dt, now, kit, g) {
  const S = stateOf(g),
    T = things(kit);
  if (!T.length && !S.visits.length) return;
  tidyUp(dt, kit, S, T);
  for (const t of T) {
    const b = kit.body(t);
    if (b.held9 && b.carried) b.carried(dt);
    // animals and balls go round it
    if (b.solid && !b.held9) {
      const [hw, hz] = b.foot();
      g.avoid.push({ x: b.root.position.x, z: b.root.position.z, r: Math.min(hw, 0.42 * (hw + hz)) });
      if (hw > hz * 1.5) for (const s of [-1, 1]) g.avoid.push({ x: b.root.position.x + s * (hw - hz * 0.7), z: b.root.position.z, r: hz * 0.7 });
    }
  }
  for (const v of S.visits.slice()) {
    const t = kit.find(v.t),
      q = kit.find(v.pet),
      me = t && kit.body(t),
      b = q && kit.body(q);
    if (!b || !b.c || !me || !me.play) {
      end(kit, S, v, !!(b && b.c));
      continue;
    }
    b.busy = 2;
    v.w = (v.w || 0) + dt;
    if (v.phase === 'go' || v.phase === 'run') {
      const c = b.c;
      if (me.held9 || kit.chosen === q || (g.night > 0.6 && !v.called && v.kind !== 'house')) end(kit, S, v, false);
      else if (v.arrived || v.w > 5.5) {
        if (v.w > 5.5 && !v.called && far(kit, q, ...v.goal) > 1.6) end(kit, S, v, false);
        else mount(kit, v, b);
      } else if (c.go !== v.go) {
        // it was called elsewhere (a tap on the grass), or it got stuck for a moment
        if (c.go && !c.go.soft) end(kit, S, v, false);
        else walkTo(kit, v, t, b);
      } else if (Math.hypot(me.front(c)[0] - v.goal[0], me.front(c)[2] - v.goal[1]) > 0.4) walkTo(kit, v, t, b);
    } else if (v.phase === 'play') {
      if (!b.c.ball) v.long = 0;
      if (v.w > v.long || g.night > 0.6 || kit.chosen === q) end(kit, S, v, kit.chosen !== q);
    } else if (v.over) {
      const more = me.after && !b.later && me.after(v, b) && seatsLeft(kit, t, S) > 0; // its place may be taken by now
      if (more && kit.chosen !== q && !g.night) {
        b.rideOff();
        Object.assign(v, { phase: 'go', a: 0, w: 0, over: 0, done: 0, began: 0, up: 0, s: 0, fly: 0, rung: -1 });
        walkTo(kit, v, t, b);
      } else end(kit, S, v, !me.after);
    } else if (v.phase === 'on' && g.night > 0.6 && !v.called && (v.kind === 'swing' || v.kind === 'boat')) {
      v.done = 1; // it gets dark: down, and off to the house or to sleep
    } else if (b.later && v.phase === 'on') {
      // the child calls it: it comes, by the door or with a jump
      if (me.leave) me.leave(v);
      else v.done = 1;
    }
  }
  // ---- somebody has an idea
  if ((S.dueIn -= dt) > 0 || g.pets().some((q) => kit.body(q).c.star9)) return; // one is being changed: nobody runs off before it
  S.dueIn = 0.6;
  const pets = g.pets(),
    night = g.night > 0.5,
    limit = night ? 99 : Math.max(1, Math.ceil(pets.length * 0.6));
  if (S.visits.length >= limit) return;
  const idle = pets.filter((q) => free(kit, q, S) && (S.rest.get(q.id) || 0) < kit.now && kit.body(q).fresh <= 0 && (kit.body(q).c.mode === 'awake' || kit.body(q).c.mode === 'sit') && !(kit.body(q).c.go && !kit.body(q).c.go.soft));
  if (!idle.length) return;
  const open = T.filter((t) => (night ? t.kind === 'house' : true) && t !== kit.chosen && !kit.body(t).held9 && (night || (S.rest.get(t.id) || 0) < kit.now) && seatsLeft(kit, t, S) > 0 && kit.now - (S.used.get(t.id) || -99) > 1.8);
  if (!open.length) return;
  open.sort((a, b) => (S.used.get(a.id) || -1) - (S.used.get(b.id) || -1));
  const t = open[0],
    p = kit.body(t).front();
  idle.sort((a, b) => far(kit, a, p[0], p[2]) - far(kit, b, p[0], p[2]));
  start(kit, S, t, idle[0]);
}

/** Things do not stand in each other: after every change they move apart for a moment, and then they stay. */
function tidyUp(dt, kit, S, T) {
  if ((S.at -= dt) < 0) {
    S.at = 0.25;
    const each = kit.things
      .filter((t) => t.kind !== 'animal' && t.kind !== 'fly' && t.kind !== 'ball')
      .map((t) => {
        const b = kit.body(t);
        return [t.id, b ? (b.held9 ? 'h' : '') + (t.data.on || b.root.position.x.toFixed(1) + b.root.position.z.toFixed(1)) + t.s + (b.p && b.p.growing ? 'g' : '') : ''];
      }),
      look = each.join();
    if (look !== S.look) {
      if (S.each) for (const [id, q] of each) if (S.each.get(id) !== q) S.mob.add(id); // new, or put somewhere, or another size: this one gives way
      if (S.seen !== kit.things.length || !S.look || S.move <= 0) S.move = 2.4;
      S.look = look;
      S.each = new Map(each);
      S.seen = kit.things.length;
      for (const t of T) if (kit.body(t).seek && !kit.body(t).held9) kit.body(t).seek();
    }
  }
  if (S.move <= 0) return void S.mob.clear();
  S.move -= dt;
  const W = walls(kit);
  let moved = false;
  for (const w of W) {
    if (w.plant || w.b.held9) continue;
    const firm = w.q.data.put && !S.mob.has(w.q.id); // where the child has put it, there it stays
    let px = 0,
      pz = 0;
    for (const q of W) {
      if (firm || q === w || q.b.held9) continue;
      const dx = w.x - q.x || 0.01,
        dz = w.z - q.z || -0.01,
        ox = w.hw + q.hw + 0.06 - Math.abs(dx),
        oz = w.hz + q.hz + 0.06 - Math.abs(dz);
      if (ox <= 0 || oz <= 0) continue;
      const k = q.plant ? 1 : w.q === kit.chosen ? 0.15 : 0.55;
      // sideways only if there is glass left on that side
      const left = Math.max(0, reach(kit, w.z) - w.hw - Math.sign(dx) * w.x);
      if (ox < oz * 1.3 && left > ox * 0.5) px += Math.sign(dx) * ox * k;
      else pz += Math.sign(dz) * oz * k;
    }
    const e = Math.max(0, reach(kit, w.z) - w.hw * 0.94),
      P = w.b.root.position,
      x = clamp(w.x + px, -e, e),
      z = clamp(w.z + pz, -2.9, 0.9);
    if (Math.hypot(x - w.x, z - w.z) < 0.01) continue;
    const k = 1 - Math.exp(-dt * 5);
    P.x = lerp(P.x, x, k);
    P.z = lerp(P.z, z, k);
    P.y = kit.ground(P.x, P.z);
    moved = true;
  }
  if (moved && S.move <= 0 && (S.more = (S.more || 0) + 1) < 4) S.move = 1; // not done yet; but it never goes on for ever
  if (!moved) S.more = 0;
  if (moved) {
    kit.garden.clearAt = Math.max(kit.garden.clearAt, 0.35);
    kit.view.stale();
    if (S.move <= dt * 2) kit.save();
  }
}
export const playFeet = (kit) =>
  things(kit)
    .filter((t) => t.kind !== 'ball' && !t.data.on)
    .flatMap((t) => {
      const b = kit.body(t),
        [w, d] = b.foot(),
        P = b.root.position,
        n = Math.max(1, Math.round(w / d));
      return Array.from({ length: n }, (_, i) => [P.x + (n > 1 ? lerp(-w + d, w - d, i / (n - 1)) : 0), P.z, d * 0.9]);
    });
export const playWalls = (kit) =>
  walls(kit)
    .filter((w) => !w.plant)
    .map((w) => ({ x: w.x, z: w.z + w.hz, w: w.hw }));
