// "Dinosaurs and unicorns": one land with two moods. The child paints an egg, draws who is in it, and it hatches out of that very egg.
import { softCover } from './cover.js';
import { makeWorld, THREE, pic, at, crayon } from './worldkit.js';
import { creatureSamples, freeCreatures } from './creatures.js';
import { placeBit, landAt, WILDLIGHT, RAINBOW } from './wild-place.js';
import { friendKind, partRow, dressNext, newEgg, EGGPIC, waiting, whoButton, dots } from './wild-life.js';
import { makeFx } from './wild-fx.js';
import { wildTouch } from './wild-touch.js';
import { closeHands } from './wild-close.js';
import { homes } from './wild-herd.js';
import { journeyButton, journeyRow, journeyTouch, journeyStep } from './wild-journey.js';
import { freeEggs, eggModel, raysSample } from './wild-egg.js';
import { GIFTS9 } from './wild-want.js';
import { useGifts, treat, flower, cloud, hill, rainbow, newRainbow, bandsOf } from './wild-gifts.js';

// what lives beside the kit; the page shows one world at a time
const X = {
  kit: null,
  fx: null,
  place: null,
  hills: new Set(),
  shells: [],
  w: {},
  bare: landAt,
  rowKey: '',
  rowTop: 0,
  stood: null, // where the friend stood that has come close
  layEgg: () => layEgg(X.kit), // the journey ends at a nest with a new egg
  /** New things are put down in front, not at the far end of the land. */
  spot(t, kit) {
    X.front = 1;
    const p = kit.spot(t);
    X.front = 0;
    return p;
  },
  pins: new Map(),
  pin: (t, p) => X.pins.set(t.id, [p.x, p.z]),
  /** Where a friend stands that has come close, and how much of the world the glass shows there. */
  stage9() {
    const z = Math.min(X.kit.port ? 2.1 : X.kit.H < 720 ? 0.9 : 1.9, X.aboveRow()), // the buttons must not hide its feet
      c = X.kit.cam,
      h = 2 * Math.tan((X.kit.fov * Math.PI) / 360) * c.position.distanceTo(X.eye.set(0, 0.8, z));
    return { z, h, w: h * c.aspect };
  },
  /** How far in front something may stand so that its feet are seen above the row of buttons, however many lines that has now. */
  aboveRow() {
    const k = X.kit,
      key = `${k.stage} ${k.hasTray} ${k.W}x${k.H} ${Math.floor(k.now * 2)}`; // the buttons are measured twice a second, not in every picture
    if (X.rowKey !== key) {
      const e = k.root.querySelector('.row'),
        o = k.root.getBoundingClientRect();
      X.rowKey = key;
      X.rowTop = e && o.height ? ((e.getBoundingClientRect().top - o.top) / o.height) * k.H - 22 : k.H;
    }
    let z = 2.1;
    while (z > -3 && k.px(X.eye.set(0, k.ground(0, z), z))[1] > X.rowTop) z -= 0.05;
    // another line of buttons: it steps back softly
    const w = X.stood,
      dt = w ? k.now - w.t : 9;
    if (w && w.stage === k.stage && dt < 0.5 && !k.calm) z = w.z + (z - w.z) * (1 - Math.exp(-dt * 6));
    X.stood = { z, t: k.now, stage: k.stage };
    return z;
  },
  eye: new THREE.Vector3(),
  get mood() {
    return X.kit && X.kit.state.mood ? 1 : 0;
  },
  friends: () =>
    X.kit
      ? X.kit.things
          .map((t) => X.kit.body(t))
          .filter((b) => b && b.friend)
          .map((b) => b.friend)
      : [],
  near: (x, z, n) =>
    X.friends()
      .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))
      .slice(0, n),
  colours(t) {
    // the last rainbow the child painted gives its colours to the sky and to the unicorns
    const a = t || X.kit.things.filter((q) => q.kind === 'rainbow').at(-1),
      l = a && a.art ? bandsOf(a.art) : RAINBOW,
      key = l.join();
    if (key === X.key) return;
    X.key = key;
    if (X.fx) X.fx.colours(l);
    if (X.place) X.place.rainbow(l);
  },
};

const VOLCANO =
  '<circle cx="24" cy="24" r="21" fill="#ffd9a0"/><path d="M6 36L18 15h12l12 21a21 21 0 0 1-36 0z" fill="#c9705f"/><path d="M18 15h12l2 4c-2 4-4-1-6 3s-4-3-7 1l-3-4z" fill="#ff9a3a"/>' +
  '<circle cx="24" cy="9" r="4" fill="#fff"/><circle cx="29" cy="6" r="3" fill="#fff"/><circle cx="24" cy="24" r="21" stroke="#1b2a63" stroke-width="2.400"/>';
const MEADOW =
  '<circle cx="24" cy="24" r="21" fill="#d9c8ff"/><g fill="none" stroke-width="3.400"><path d="M9 34a15 15 0 0 1 30 0" stroke="#ff6b7d"/>' +
  '<path d="M12.400 34a11.600 11.600 0 0 1 23.200 0" stroke="#ffd23d"/><path d="M15.800 34a8.200 8.200 0 0 1 16.400 0" stroke="#57b8ff"/></g>' +
  '<g fill="#fff"><circle cx="11" cy="35" r="5"/><circle cx="17" cy="37" r="4"/><circle cx="37" cy="35" r="5"/><circle cx="31" cy="37" r="4"/>' +
  '</g><circle cx="24" cy="24" r="21" stroke="#1b2a63" stroke-width="2.400"/>';
const ink = 'stroke="#1b2a63" stroke-width="2.400"';
const GIFTS = {
  treat: [
    'Draw something tasty',
    `<path d="M14 21C8 24 3 20 5 15c1-3 4-4 6-3-1-4 2-7 5-6 5 1 5 7 4 10l10 10c4-1 10 0 10 5 0 4-4 5-6 4 1 3-1 6-5 6-5 0-6-6-4-10z" fill="#fff3dc" ${ink}/>`,
  ],
  flower: [
    'Draw a flower',
    `<path d="M24 24v20M24 37c-6 0-9-3-10-7 6 0 9 2 10 7z" fill="#5cc96a" ${ink}/><g fill="#ff8fc4" ${ink}><circle cx="24" cy="9" r="6"/>` +
      `<circle cx="33" cy="15" r="6"/><circle cx="30" cy="25" r="6"/><circle cx="18" cy="25" r="6"/><circle cx="15" cy="15" r="6"/>` +
      `</g><circle cx="24" cy="18" r="5" fill="#ffd23d"/>`,
  ],
  cloud: [
    'Draw a cloud',
    `<path d="M12 28a8 8 0 0 1 2-15 11 11 0 0 1 21 1 8 8 0 0 1 1 14z" fill="#fff" ${ink}/><path d="M15 34l-2 6" stroke="#ff6b7d" stroke-width="3.400"/>` +
      `<path d="M24 34l-2 8" stroke="#ffc02e" stroke-width="3.400"/><path d="M33 34l-2 6" stroke="#57b8ff" stroke-width="3.400"/>`,
  ],
  hill: ['Draw a hill', `<path d="M3 40C10 38 13 17 24 17s14 21 21 23z" fill="#8fd66a" ${ink}/><path d="M20 15V5l9 4-9 4" fill="#ff7a5c" ${ink}/>`],
  rainbow: [
    'Paint a rainbow',
    '<g fill="none" stroke-width="5"><path d="M6 38a18 18 0 0 1 36 0" stroke="#ff6b7d"/><path d="M11 38a13 13 0 0 1 26 0" stroke="#ffd23d"/>' +
      '<path d="M16 38a8 8 0 0 1 16 0" stroke="#57b8ff"/></g>',
  ],
};

function layEgg(kit) {
  if (kit.full) {
    kit.things.forEach(kit.jump);
    kit.ding(1);
    return;
  }
  const t = kit.add('friend', { parts: { egg: newEgg(X.mood) } });
  kit.recolour(t, 'egg');
}
function gift(kit, k) {
  if (k !== 'rainbow') {
    // it lies there dotted, every time another one; whoever likes draws something else over it
    const l = Object.keys(GIFTS9[k]),
      n = kit.things.concat(kit.bin.map((e) => e.thing).filter(Boolean)).filter((t) => t.kind === k).length,
      want = l[n % l.length],
      L = GIFTS9[k][want].line;
    kit.begin({ kind: k, data: { want } });
    kit.ghost('gift-' + k, () => {
      const q = kit.paper();
      return [...L, L[0]].map(([x, y]) => [q.x + x * q.r, q.y - y * q.r]);
    });
    return;
  }
  if (kit.full) {
    kit.begin({ kind: k });
    return;
  }
  // a rainbow is there at once, ready to be painted
  kit.tray(null);
  kit.recolour(kit.add('rainbow', { parts: { body: newRainbow() } }));
}

const finger = { on: 0, p: null, stroke: 0 };
export const wildWorld = makeWorld({
  id: 'wild',
  name: 'Dinosaurs and unicorns',
  icon: (s = 86) =>
    pic(
      '<rect x="2" y="2" width="44" height="44" rx="12" fill="#c9b4ff"/><path d="M2 34c10-6 34-6 44 0v2a10 10 0 0 1-10 10H12A10 10 0 0 1 2 36z" fill="#7fd08a"/>' +
        '<path d="M24 12c-8 0-13 10-13 18a13 12 0 0 0 26 0c0-8-5-18-13-18z" fill="#ffe7b8" stroke="#1b2a63" stroke-width="2.200"/>' +
        '<path d="M11 28l5-4 4 5 4-5 4 5 4-5 5 4" stroke="#1b2a63" stroke-width="2.200" fill="none"/>' +
        '<circle cx="19" cy="36" r="2.600" fill="#ff7eb6"/><circle cx="28" cy="35" r="2.600" fill="#4fc08a"/><path d="M22 12l3-9 2 9z" fill="#ffc83a" stroke="#1b2a63" stroke-width="1.600"/>',
      s,
    ),
  colours: ['#6fc4d0', '#ffe9c4', '#7fc86a'],
  cover: softCover('wild', ['#6fc4d0', '#ffe9c4', '#7fc86a']),
  light: WILDLIGHT,
  max: 16,
  *place(kit) {
    X.kit = kit;
    X.key = '';
    X.hills.clear();
    X.shells = [];
    const P = yield* placeBit(kit);
    X.place = P;
    X.fx = makeFx(kit);
    X.colours();
    return {
      ...P,
      tod: P.tod,
      turn: P.turn,
      step: P.step,
      ground(x, z) {
        let y = landAt(x, z);
        for (const h of X.hills) y += h.rise(x, z);
        return y;
      },
    };
  },
  camera: (port) => (port ? { from: [0, 4.5, 13.1], at: [0, 2.2, 0], fov: 40 } : { from: [0, 3, 10.6], at: [0, 1.45, 0], fov: 34 }),
  // upright there is little width, so the land goes deep there, and widens with the depth
  bounds: (port) =>
    port
      ? { x0: -1.6, x1: 1.6, z0: X.front ? (X.friends().length < 4 ? -0.4 : -2.2) : -7.4, z1: X.front ? 1.2 : 2.2, flare: 0.12 }
      : { x0: -3.5, x1: 3.5, z0: -2, z1: 2.1 },
  kinds: { friend: (X.friend9 = friendKind(X)), treat: treat(X), flower: flower(X), cloud: cloud(X), hill: hill(X), rainbow: rainbow(X) },
  start(kit) {
    X.kit = kit;
    if (X.off) X.off();
    X.close = closeHands(kit, X);
    X.off = wildTouch(kit, X);
    if (!kit.things.length && !kit.bin.length && kit.stage === 'play') layEgg(kit);
  },
  buttons: (kit) => {
    const row = (['parts', 'close', 'who'].includes(kit.stage) && partRow(kit)) || journeyRow(kit);
    if (row) return row;
    const wait = waiting(kit);
    return [
      // one egg after the other: while one still waits for somebody, that is the next thing to do
      wait ? whoButton(kit, wait) : {
        id: 'new-egg',
        name: 'A new egg',
        bg: '#ffe9a8',
        pic: pic(
          EGGPIC +
            '<circle cx="18" cy="20" r="3.400" fill="#ff8f6b"/><circle cx="29" cy="25" r="3.800" fill="#58b98a"/><circle cx="19" cy="33" r="3.600" fill="#b79cff"/>' +
            at('<path d="M0-8V8M-8 0H8" stroke="#fff" stroke-width="8"/><path d="M0-8V8M-8 0H8" stroke="#1f9d57" stroke-width="4.600"/>', 37, 38, 1),
        ),
        tap: () => layEgg(kit),
      },
      {
        id: 'gifts',
        name: 'Draw something for them',
        pic: pic(at(GIFTS.flower[1], -5, -2, 0.72) + at(GIFTS.treat[1], 14, 16, 0.66) + crayon(38, 22, '#2b78f0', 0.72)),
        tap: () => kit.tray(Object.entries(GIFTS).map(([k, [name, p]]) => ({ id: 'gift-' + k, name, pic: pic(p), tap: () => gift(kit, k) }))),
      },
      journeyButton(kit, X),
    ];
  },
  hands: journeyTouch,
  left: (kit) => kit.stage === 'journey' ? [] : [
    {
      id: 'mood',
      name: X.mood ? 'To the volcano' : 'To the rainbow',
      pic: pic(X.mood ? VOLCANO : MEADOW, 78),
      tap: () => {
        kit.state.mood = X.mood ? 0 : 1;
        if (X.place) X.place.setMood(X.mood);
        kit.play('whoosh');
        [3, 5, 7, 10].forEach((n, i) => kit.ding(X.mood ? n : 11 - n, i * 0.12, 0.07));
        X.friends().forEach((c) => c.wish('look', { x: 0, y: 2.5, z: -6 }));
        kit.save();
        kit.say();
      },
    },
  ],
  touch(type, p, kit, thing) {
    if (kit.stage === 'close') return true; // see wild-close.js
    if (kit.stage === 'who') {
      const w = waiting(kit),
        b = w && kit.body(w);
      if (type !== 'move' && type !== 'up' && b) b.tap(p);
      return true;
    }
    if (type === 'thing') {
      // while the parts are open, a tap on another friend opens its parts
      const b = kit.body(thing);
      if (b && b.tap) b.tap(p);
      if (thing.kind === 'friend') dressNext(kit, thing);
      return true;
    }
    const list = X.friends();
    if (!list.length) return false;
    const f = kit.floorAt(p);
    finger.on = type === 'up' ? 0 : 1;
    if (f) finger.p = { x: f[0], y: kit.ground(...f) + 0.15, z: f[1] };
    if (type === 'down') {
      kit.sparkle(p);
      kit.ding(5, 0, 0.06);
      finger.from = p;
      finger.t = kit.now;
      if (kit.stage === 'chosen' && f) call(kit, f);
      return kit.stage === 'play';
    }
    if (type === 'move') {
      // the finger glides over a friend: it is stroked
      const t = kit.at(p),
        b = t && kit.body(t);
      if (b && b.friend) b.friend.wish('stroke', finger.p);
      return true;
    }
    if (finger.from && Math.hypot(p[0] - finger.from[0], p[1] - finger.from[1]) < 24 && f) call(kit, f);
    return true;
  },
  step(dt, now, kit) {
    if (journeyStep(dt, now, kit)) return;
    const w = X.w;
    w.bounds = kit.bounds();
    // only a herd needs the far land: one or two friends stay near the child, unless the child carried them there
    if (kit.port && X.friends().length < 4) w.bounds.z0 = Math.min(-2.8, ...[...X.pins.values()].map((p) => p[1]));
    w.night = Math.max(0, 1 - kit.t * 1.9);
    w.finger = finger.on ? finger.p : null;
    w.others = X.friends();
    w.avoid = [];
    for (const t of kit.things) {
      if (t.kind === 'flower') w.avoid.push({ x: t.x, z: t.z, r: 0.2 });
      // nobody stands on a waiting egg, or in front of it where it could not be tapped
      else if (t.kind === 'friend' && !t.data.out) w.avoid.push({ x: t.x, z: t.z, r: 0.6 * t.s }, { x: t.x, z: t.z + 0.8, r: 0.35 });
    }
    if (kit.stage === 'close') w.avoid.push({ x: 0, z: X.stage9().z, r: 1.2 });
    homes(kit, X);
    useGifts(dt, kit, X);
    w.ground = kit.ground;
    w.viewer = kit.cam.position;
    for (const t of kit.things) {
      const b = kit.body(t);
      if (b && b.held9 && b.dangle) b.dangle(dt);
    }
    X.shells = X.shells.filter((e) => e.step(dt) || (e.dispose(), false));
    X.fx.step(dt, now);
  },
  turned() {
    X.herd = null;
    if (X.fx) X.fx.rest();
  },
  stop() {
    freeCreatures();
    freeEggs();
    if (X.off) X.off();
    X.off = null;
    X.pins.clear();
    X.hills.clear();
    X.shells = [];
    X.kit = X.fx = X.place = X.star = null;
  },
  samples: (kit) => [...creatureSamples(), eggModel(newEgg(0), kit), raysSample(), ...['wool', 'candy'].map((finish) => kit.puffed({ ...newEgg(0), finish }, { fine: 12 }))],
});
function call(kit, f) {
  const [x, z] = kit.inside(f),
    l = X.near(x, z, 4);
  l.forEach((c, i) => c.wish('come', { x: x + [0, 0.9, -0.9, 0.2][i], z: z + [0, -0.35, -0.3, -0.9][i] }));
  if (l.length) kit.ding(8, 0.05, 0.06);
}
if (typeof window !== 'undefined') window.WILD9 = { X, THREE, dots: (kit) => dots(kit.job, kit), dotsOf: dots, get friend() { return X.friend9; } };
