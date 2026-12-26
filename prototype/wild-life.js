// A friend of the wild land: first an egg the child painted, then the creature the child drew, with every part drawn onto it.
import { THREE, PIC, pic, at, crayon, badge } from './worldkit.js';
import { readCreature, makeCreature, puffShape } from './creatures.js';
import { EGG, eggModel, makeEgg } from './wild-egg.js';
import { cutPath } from './relief.js';
import { lookTray, lookPic } from './creature-look.js';
import { BLANK, closeTools, closeRow, comeClose, firstStamp, isClose, makeCoat } from './wild-close.js';

const TAU = Math.PI * 2,
  UNIT = 0.64, // scene units per unit of the drawing
  SMALL = 0.62; // the friend on the paper while a part is drawn: room all around it
const EGGS = [
  ['#ffd9a8', ['#ff8f6b', '#58b98a', '#ffc24a']],
  ['#ffe0f2', ['#b79cff', '#7fd0ff', '#ff9ecb']],
];
/** An egg to begin with: pale, with a few dots that ask for more. */
export function newEgg(mood = 0) {
  const c = document.createElement('canvas'),
    g = c.getContext('2d'),
    [base, dots] = EGGS[mood ? 1 : 0];
  c.width = c.height = 512;
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 11; i++) {
    g.fillStyle = dots[i % 3];
    g.globalAlpha = 0.75;
    g.beginPath();
    g.arc(110 + ((i * 97) % 300), 70 + ((i * 61) % 380), 13 + ((i * 7) % 12), 0, TAU);
    g.fill();
  }
  return { points: EGG, relief: null, lines: [EGG.concat([EGG[0]])], frame: { x: 0, y: 0, s: 1 }, tex: c, finish: 'glass' };
}

/** One painted drawing on the paper, in a middle [x, y] with s logical px per unit. */
function printArt(ctx, a, x, y, s, alpha = 1) {
  const p = (q) => [x + q[0] * s, y - q[1] * s];
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  a.points.forEach((q, i) => (i ? ctx.lineTo(...p(q)) : ctx.moveTo(...p(q))));
  ctx.closePath();
  cutPath(ctx, a.relief, p);
  ctx.save();
  ctx.clip('evenodd');
  ctx.drawImage(a.tex, x - 1.15 * s, y - 1.15 * s, 2.3 * s, 2.3 * s);
  ctx.restore();
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(74,58,110,.55)';
  ctx.stroke();
  ctx.restore();
}
const partFrame = (f) => ({ x: f.x / SMALL, y: f.y / SMALL, s: f.s / SMALL });
/** A horn is often drawn as an open roof, and spikes as a zigzag: the open side is closed, so that a part is filled and not a bent wire. */
function fillPart(name, art, kit) {
  const L = art.lines;
  if (art.filled || name === 'tail' || L.length !== 1 || L[0].length < 3) return art;
  const l = L[0],
    a = l[0],
    b = l[l.length - 1],
    xs = l.map((p) => p[0]),
    ys = l.map((p) => p[1]),
    size = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)),
    area = Math.abs(l.reduce((n, p, i) => n + p[0] * l[(i + 1) % l.length][1] - l[(i + 1) % l.length][0] * p[1], 0)) / 2,
    gap = Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (gap < 0.03 || area < 0.15 * size || size < 0.004) return art;
  const back = Array.from({ length: 13 }, (_, i) => [b[0] + ((a[0] - b[0]) * i) / 12, b[1] + ((a[1] - b[1]) * i) / 12]),
    { points, frame, relief } = kit.artFrom([[...l, ...back]], { tidy: 0.08 });
  art.points = points;
  art.frame = frame;
  art.relief = relief;
  art.thumb = art.url = null;
  Object.defineProperty(art, 'filled', { value: 1 });
  return art;
}
// on the table everything is already the soft toy it will be
function softModel(art, kit) {
  const g = new THREE.Group(),
    m = new THREE.Mesh(
      puffShape(art.points, { deep: 1.15 }),
      kit.hero(new THREE.MeshStandardMaterial({ map: kit.skin(art), roughness: 0.9, side: THREE.DoubleSide })),
    );
  g.add(m);
  g.userData.body = m;
  g.userData.dispose = () => {
    m.geometry.dispose();
    m.material.map.dispose();
    m.material.dispose();
  };
  return g;
}
export const PARTS = ['horn', 'spikes', 'wings', 'mane', 'tail'];
const has = (t) => PARTS.filter((k) => t.parts[k]);

// where the ghost finger shows a part, from the shape of the body itself
function hint(part, kit) {
  const t = kit && kit.job && kit.find(kit.job.id);
  if (!t || !t.art) return null;
  const b = kit.body(t),
    P = t.art.points,
    y1 = Math.max(...P.map((p) => p[1])),
    f = b && b.friend ? b.friend.plan : null,
    eye = f && f.eyes && f.eyes[0] ? f.eyes[0] : { x: 0.3, y: 0.3 },
    dir = (f && f.dir) || 1,
    top = (x) => Math.max(...P.filter((p) => Math.abs(p[0] - x) < 0.16).map((p) => p[1]), -0.5);
  let L;
  if (part === 'horn') {
    const x = eye.x,
      y = top(x);
    L = [
      [x - 0.12, y - 0.04],
      [x + 0.12 * dir, y + 0.55],
      [x + 0.14, y - 0.06],
    ];
  } else if (part === 'spikes') {
    L = [];
    for (let i = 0; i <= 8; i++) {
      const x = -dir * (0.75 - i * 0.13);
      L.push([x, top(x) + (i % 2 ? 0.3 : -0.02)]);
    }
  } else if (part === 'wings')
    L = [
      [0, 0.1],
      [-0.75 * dir, 0.75],
      [-0.3 * dir, y1 + 0.35],
      [0.1 * dir, 0.75],
      [0.05, 0.1],
    ];
  else if (part === 'mane') {
    const x = eye.x - dir * 0.3,
      y = top(x);
    L = [
      [x + dir * 0.15, y],
      [x - dir * 0.3, y - 0.1],
      [x - dir * 0.38, y - 0.55],
      [x - dir * 0.08, y - 0.5],
      [x + dir * 0.12, y],
    ];
  } else
    L = [
      [-0.8 * dir, 0],
      [-1.15 * dir, 0.35],
      [-1.25 * dir, 0.05],
      [-1.0 * dir, -0.2],
      [-0.8 * dir, -0.05],
    ];
  return L.map((p) => [p[0] * SMALL, p[1] * SMALL]);
}

// a friend nobody has painted yet: not two of the same colour side by side
const SKIN = [
  ['#8fdc8a', '#7cc8f5', '#ffd75e', '#ff9fb8', '#b9a2f2', '#6fd6c4', '#ffc9a8', '#b9dc6a'],
  ['#e7c4ff', '#ffd9ec', '#bfe6ff', '#fff0b8', '#c9f2d3', '#ffcfb0', '#ffb8d8', '#cfd4ff'],
];
const skinOf = (X) => {
  const k = X.kit;
  if (!k) return SKIN[0][0];
  const id = k.job && k.job.id,
    n = k.things.filter((t) => t.kind === 'friend' && t.art && t.id !== id).length;
  return SKIN[X.mood ? 1 : 0][n % 8];
};
const HEART = Array.from({ length: 33 }, (_, i) => {
  const a = (i / 32) * TAU;
  return [0.6 * Math.sin(a) ** 3, 0.5 * Math.cos(a) - 0.2 * Math.cos(2 * a) - 0.08 * Math.cos(3 * a) + 0.03];
});
const kitFree = (X) => X.kit.stage !== 'close' && (!X.mayCarry || X.mayCarry());
export function friendKind(X) {
  const bodyArt = (t) => t.art,
    under = (ctx, P, job, kit) => {
      const t = kit.find(job.id);
      if (!t || !bodyArt(t)) return;
      const s = P.r * SMALL;
      printArt(ctx, t.art, P.x, P.y, s);
      for (const k of has(t))
        if (k !== job.part) printArt(ctx, t.parts[k], P.x + t.parts[k].frame.x * P.r, P.y - t.parts[k].frame.y * P.r, t.parts[k].frame.s * P.r, 0.8);
    },
    part = (name, base, paper) => ({
      base,
      paper,
      under,
      model: (art, kit) => softModel(fillPart(name, art, kit), kit),
      finish: false,
      tidy: 0.08,
      get demo() {
        return hint(name, X.kit);
      },
    });
  return {
    min: 0.5,
    max: 1.7,
    // while it is not clear yet whether the finger rubs or carries, nothing is carried
    can: {
      get move() {
        return kitFree(X);
      },
    },
    spot: X.spot,
    parts: {
      body: {
        model: softModel,
        get base() {
          return skinOf(X);
        },
        paper: '#fffaf0',
        finish: false,
        under(ctx, P, job, kit) {
          // what comes out of the egg is drawn on that very egg
          const t = job.id && kit.find(job.id);
          if (t && t.parts.egg && !t.data.out) printArt(ctx, t.parts.egg, P.x, P.y, P.r * 0.98, 0.3);
        },
        demo: [
          [-0.7, 0.1],
          [-0.2, 0.25],
          [0.2, 0.3],
          [0.3, 0.65],
          [0.65, 0.65],
          [0.75, 0.35],
          [0.5, 0.15],
          [0.45, -0.55],
          [0.2, -0.55],
          [0.15, -0.2],
          [-0.3, -0.2],
          [-0.35, -0.55],
          [-0.6, -0.55],
          [-0.55, -0.1],
          [-0.7, 0.1],
        ],
      },
      egg: { model: eggModel, base: '#ffe9c8', paper: '#fffaf0', finish: false },
      horn: part('horn', '#ffd257', '#fff6ff'),
      spikes: part('spikes', '#ff9a3d', '#fffbe8'),
      wings: part('wings', '#ffc7ea', '#f2fbff'),
      mane: part('mane', '#b98cff', '#fff6ff'),
      tail: part('tail', '#58c98f', '#f6fff2'),
      stamp: { base: '#ff7eb6', paper: '#fff8fc', model: softModel, finish: false, tidy: 0.08, demo: HEART },
    },
    after: (t, job) => (job.part === 'egg' && !t.art ? { part: 'body' } : null),
    made(t, job, kit) {
      if (job.part === 'stamp') {
        firstStamp(kit, t);
        comeClose(kit, t, 'stamp');
        return;
      }
      if (job.part === 'horn') t.data.uni = 1;
      if (job.part === 'spikes') t.data.dino = 1;
      const b = kit.body(t);
      if (b && b.friend && t.data.out) b.friend.wish(job.part === 'wings' ? 'fly' : t.data.uni ? 'sparkle' : 'jump');
    },
    pic: (t, kit) => kit.thumb(t.art || t.parts.egg),
    tools: (t, kit) => tools(t, kit),
    make: (t, kit) => makeFriend(t, kit, X),
  };
}

const small = (img, mark) => badge(img, mark);
const LOOK = {
  horn: ['Draw a horn', BLANK + '<path d="M28 10L36 0l1 12z" fill="#ffc83a" stroke="#1b2a63" stroke-width="2"/>'],
  spikes: ['Draw spikes', BLANK + '<path d="M8 26l0-9 6 4 1-9 7 5 2-9 5 5" fill="#ff8a3d" stroke="#1b2a63" stroke-width="2"/>'],
  wings: ['Draw wings', BLANK + '<path d="M20 26C8 26 2 16 5 6c6 0 9 3 11 6 1-4 3-6 7-7 3 8 2 15-3 21z" fill="#ff9fd8" stroke="#1b2a63" stroke-width="2"/>'],
  mane: ['Draw a mane', BLANK + '<path d="M29 9c-7-2-13 3-12 9-3 2-3 6 0 8 4 0 6-3 6-6 4-2 7-6 6-11z" fill="#a97bff" stroke="#1b2a63" stroke-width="2"/>'],
  tail: ['Draw a tail', BLANK + '<path d="M12 28C3 28 1 20 4 13c5 1 4 8 10 9z" fill="#3fbf86" stroke="#1b2a63" stroke-width="2"/>'],
};
export const EGGPIC = '<path d="M24 5C14 5 8 18 8 28a16 15 0 0 0 32 0C40 18 34 5 24 5z" fill="#fff0d0" stroke="#1b2a63" stroke-width="2.600"/>';

// the row with the parts is a mode of its own; part: the one that is being changed, or null
function open(kit, t, part) {
  kit.state.dress = { id: t.id, part };
  kit.mode('parts');
  kit.ding(4);
}
const back = (kit, t, part) => ({ id: 'parts-back', name: 'Back', pic: PIC.back, tap: () => (part ? open(kit, t, null) : (kit.mode('play'), kit.choose(t))) });
export function partRow(kit) {
  if (kit.stage === 'close') return closeRow(kit);
  const d = kit.state.dress,
    t = d && kit.find(d.id);
  return t && t.art && t.data.out ? tools(t, kit, d.part) : null;
}
export const dressNext = (kit, t) => t.art && t.data.out && open(kit, t, null);
function tools(t, kit, sub) {
  if (!t.art)
    return [
      {
        id: 'inside',
        name: 'Draw who is in the egg',
        bg: '#ffe9a8',
        pic: pic(EGGPIC + '<path d="M9 27l5-4 5 5 5-5 5 5 5-5 5 4" stroke="#1b2a63" stroke-width="2.200"/>' + crayon(29, 41, '#e8408a')),
        tap: () => kit.begin({ kind: 'friend', id: t.id, part: 'body' }),
      },
      {
        id: 'egg-paint',
        name: 'Paint the egg',
        pic: small(kit.thumb(t.parts.egg), `<svg width="40" height="40" viewBox="0 0 48 48">${crayon(16, 40, '#2b78f0')}</svg>`),
        tap: () => kit.recolour(t, 'egg'),
      },
    ];
  if (!t.data.out) return [];
  const one = (k) => {
    const a = t.parts[k];
    if (!a) return { id: 'part-' + k, name: LOOK[k][0], pic: pic(LOOK[k][1]), tap: () => kit.begin({ kind: 'friend', id: t.id, part: k }) };
    return { id: 'part-' + k, name: LOOK[k][0], on: 1, pic: small(kit.thumb(a), pic(LOOK[k][1], 38)), tap: () => open(kit, t, k) };
  };
  const change = (k) => [
    {
      id: 'part-paint',
      name: 'Colour it again',
      pic: small(kit.thumb(t.parts[k]), pic(crayon(16, 40, '#e8408a'), 40)),
      tap: () => (kit.mode('play'), kit.recolour(t, k)),
    },
    { id: 'part-draw', name: 'Draw the shape again', pic: PIC.redraw, tap: () => kit.begin({ kind: 'friend', id: t.id, part: k }) },
    {
      id: 'part-off',
      name: 'Take it off',
      bg: '#ffe3e3',
      pic: small(kit.thumb(t.parts[k]), PIC.bin.replace(/width="76" height="76"/, 'width="42" height="42"')),
      tap: () => {
        // kept in the bin like everything else
        kit.bin.push({ was: t.id, part: k, art: t.parts[k] });
        delete t.parts[k];
        const b = kit.body(t);
        if (b) b.dress();
        kit.play('puff');
        open(kit, t, null);
        kit.save();
      },
    },
  ];
  if (sub !== undefined) return [back(kit, t, sub), ...(sub && t.parts[sub] ? change(sub) : PARTS.map(one))];
  return [
    {
      id: 'parts',
      name: 'Draw something on it',
      pic: pic(LOOK.horn[1] + at('<path d="M0 0l5-9 3 7 5-7 1 9z" fill="#ff8a3d" stroke="#1b2a63" stroke-width="2"/>', 1, 27) + crayon(33, 45, '#2b78f0', 0.8)),
      tap: () => open(kit, t, null),
    },
    { id: 'look', name: 'Make it your own', pic: lookPic(pic, t), tap: () => lookTray(kit, t, { creature: () => kit.body(t)?.friend }) },
    ...closeTools(kit, t),
  ];
}

const spot9 = new THREE.Vector3();
/** How far back something has to stand so that the buttons of a chosen friend do not cover its feet; null while there are none. */
function clearOf(kit, x) {
  const b = document.querySelector('[data-act="chosen"]');
  if (!b || !b.parentElement) return null;
  const top = (Math.min(...[...b.parentElement.querySelectorAll('[data-act]')].map((q) => q.getBoundingClientRect().top)) * kit.W) / innerWidth - 16;
  let z = 2.2;
  while (z > -5 && kit.px(spot9.set(x, kit.ground(x, z), z))[1] > top) z -= 0.1;
  return z;
}
function makeFriend(t, kit, X) {
  const root = new THREE.Group();
  let egg = null,
    c = null,
    T = 0,
    size = UNIT,
    turns = 0,
    stepAt = 0,
    points = t.art && t.art.points,
    coat = makeCoat(),
    worn = null,
    first = null,
    back9 = 0,
    from9 = 1e9, // from where it hopped back the last time
    scale9 = 0,
    near = 0, // 0: at home, 1: close to the child
    from = null;
  const D = t.data;
  if (!D.dino && !D.uni) D[X.mood ? 'uni' : 'dino'] = 1;
  if (!t.parts.egg && !D.out) t.parts.egg = newEgg(X.mood);
  if (!D.out) {
    egg = makeEgg(t.parts.egg, kit, 0.7);
    root.add(egg.root);
  }
  const say = (name, f, e) => {
    const s = f.size / UNIT;
    if (name === 'step') {
      if (D.dino) X.fx.print(e.x, e.z, e.heading || 0, 0.13 * s);
      if (D.dino && s > 0.7) X.fx.shake(0.006 * s * s);
      if (kit.now - stepAt > 0.2 && kit.stage !== 'paint') {
        stepAt = kit.now;
        kit.play('step');
      }
    } else if (name === 'land') {
      if (D.dino) X.fx.shake(0.035 * s);
      if (D.uni) kit.burst(f.x, f.y + 0.1, f.z + 0.1, 8, 0.9);
    } else if (name === 'roar') {
      X.fx.say(f, 0);
      X.fx.shake(0.03);
      kit.play('grow');
      kit.ding(0, 0, 0.12);
      for (const o of X.friends()) if (o !== f && Math.hypot(o.x - f.x, o.z - f.z) < 2.6) o.wish('look', { x: f.x, y: 0.5, z: f.z });
    } else if (name === 'sparkle') {
      const h = f.spot('head');
      X.fx.say(f, 2);
      kit.burst(h.x, h.y + 0.1, h.z + 0.2, 30, 1.7);
      [5, 7, 9, 11].forEach((n, i) => kit.ding(n, i * 0.07, 0.08));
    } else if (name === 'happy' || name === 'yum') {
      X.fx.say(f, 1);
      kit.ding(8);
    } else if (name === 'giggle') kit.play('giggle', { who: turns % 3 });
    else if (name === 'bite') kit.play('rub');
  };
  function dress() {
    c.clearParts();
    for (const k of has(t)) {
      const a = fillPart(k, t.parts[k], kit);
      c.addPart({ type: k, points: a.points, texture: a.tex, frame: partFrame(a.frame) });
    }
  }
  if (t.art) {
    const a = t.art;
    const plan = readCreature(a.points, a.relief || null, a.tex, { want: D.want });
    worn = coat(t, plan);
    c = makeCreature(plan, {
      kind: D.uni && !D.dino ? 'unicorn' : 'dino',
      size: UNIT,
      want: D.want,
      look: D.look,
      texture: worn,
      calm: kit.calm,
      anchor: root,
      say,
    });
    first = c.face();
    if (D.looks) c.setFace(D.looks);
    dress();
    root.position.set(t.x, kit.ground(t.x, t.z), t.z);
    c.place(t.x, t.z);
    root.updateMatrixWorld(true);
    c.update(0.001, X.w);
    root.add(c.object);
    c.object.visible = !!D.out;
    size = UNIT;
    if (!D.out) c.grow = 0;
  }
  function recoat() {
    const n = coat(t, c.plan);
    if (n === worn && n !== t.art.tex) c.bodyMaterial.map.needsUpdate = true;
    else c.setTexture(n);
    worn = n;
  }
  /** It comes to the front, grows to fill the glass and stands still, side on. */
  function approach(dt) {
    const on = isClose(kit, t);
    if (on && !from) {
      from = { x: c.x, z: c.z };
      c.pose('draw');
    } else if (!on && from && !near) {
      c.pose(null);
      from = null;
    }
    near = Math.max(0, Math.min(1, near + ((on ? 1 : -1) * dt) / (kit.calm ? 0.01 : 0.38)));
    if (!from) return 0;
    const k = near * near * (3 - 2 * near),
      z = X.stage9().z;
    c.x = from.x * (1 - k);
    c.z = from.z + (z - from.z) * k;
    return k;
  }
  function hatch() {
    const p = root.position;
    D.out = 1;
    kit.world.attach(egg.root);
    X.shells.push(egg);
    egg.open();
    egg = null;
    c.object.visible = true;
    c.place(p.x, p.z);
    c.grow = 1;
    kit.burst(p.x, p.y + 0.9, p.z + 0.4, 60, 2.6);
    kit.play('open');
    kit.play('surprise');
    [2, 4, 7, 9].forEach((n, i) => kit.ding(n, 0.1 + i * 0.09));
    // out of the shell and in front of it, where it can be seen
    c.heading = 0;
    c.wish('jump', { h: 0.9 });
    const B = X.w.bounds,
      z = kit.port ? Math.max(1.7, Math.min(B.z1, p.z + 1.1)) : Math.min(B.z1, p.z + 1.1),
      room = (x) =>
        Math.min(3, ...kit.things.filter((o) => o !== t).map((o) => Math.hypot(kit.where(o)[0] - x, (kit.where(o)[1] - z) * 0.4))) -
        (x < B.x0 || x > B.x1 ? 9 : 0),
      x = [0.6, -0.6, 1.1, -1.1].map((d) => p.x + d).sort((a, b) => room(b) - room(a))[0];
    c.wish('go', { x, z, done: (f) => f.wish(D.uni ? 'sparkle' : 'roar') });
    for (const o of X.friends()) if (o !== c) o.wish('look', { x: p.x, y: 0.5, z: p.z });
    kit.save();
    kit.say();
  }
  const mid = new THREE.Vector3();
  return {
    root,
    get friend() {
      return c && D.out ? c : null;
    },
    dress,
    recoat,
    get first() {
      return first;
    },
    centre: () => (c && D.out ? mid.set(c.x, c.spot('head').y * 0.5 + root.position.y * 0.5, c.z) : mid.copy(root.position).setY(root.position.y + 0.55 * t.s)),
    step(dt) {
      if (egg) {
        const T0 = T;
        T += dt;
        egg.step(dt);
        const on = (a) => T0 < a && T >= a;
        if (!c) {
          if (on(1.5)) egg.nudge(0.35);
          if (T > 4) T = 0;
        } else {
          for (const [a, k] of [
            [0.5, 0.3],
            [1.2, 0.65],
            [1.9, 1],
          ])
            if (on(a)) {
              egg.nudge(0.6 + k * 0.5);
              egg.crack(k);
              kit.play('squeak');
              kit.ding(3 + k * 5);
            }
          if (T >= 2.5) hatch();
        }
        return;
      }
      if (kit.stage === 'chosen' && kit.chosen === t) {
        // its own tools must not hide it: it hops back until its feet are above them
        c.still(true);
        if (!back9 || kit.now - back9 > 1.2) {
          const z = clearOf(kit, c.x * 0.6);
          // a hop that did not bring it further back is the last one: the land ends there
          if (z !== null && c.z > z + 0.12 && c.z < from9 - 0.1) {
            from9 = c.z;
            c.wish('jump', { h: 0.5, to: { x: c.x * 0.6, z } });
          }
          back9 = kit.now;
        }
      } else {
        c.still(false);
        back9 = 0;
        from9 = 1e9;
      }
      // on an upright screen the first friends are big, a herd has less room
      const k = approach(dt),
        S = k ? X.stage9() : null,
        b = c.plan.box,
        big = S ? Math.min(((kit.port ? 0.72 : 0.8) * S.w) / b.w, ((kit.port ? 0.33 : 0.46) * S.h) / b.h) : 0,
        n = X.friends().length,
        fit = kit.port ? (n < 2 ? 1.15 : n < 4 ? 1 : n > 5 ? 0.77 : 0.84) : 1;
      scale9 = scale9 ? scale9 + (fit - scale9) * Math.min(1, dt * 3) : fit;
      const home = UNIT * t.s * scale9,
        want = home + (big - home) * k;
      c.size0 = home;
      if (Math.abs(size - want) > 0.001) {
        size = want;
        c.resize(want);
      }
      c.update(dt, X.w);
      root.position.set(c.x, kit.ground(c.x, c.z), c.z);
      if (D.uni && c.speed > 0.25) X.fx.trail(c);
    },
    /** Called by the world while the finger carries it; the kit moves root then. */
    dangle(dt) {
      if (!c || !D.out) return;
      c.held = { x: root.position.x, z: root.position.z, y: 0.35 };
      c.size = size * (root.scale.x / t.s);
      c.update(dt, X.w);
    },
    held(on) {
      if (!c || !D.out) return;
      if (on) c.wish('stop');
      else {
        c.held = null;
        c.size = size;
        X.pin(t, root.position);
      }
    },
    tap(p) {
      if (egg) {
        egg.nudge(1);
        kit.play('squeak');
        if (c) T += 0.35;
        return;
      }
      const h = c.hit(kit.ray(p), 0.08),
        list = D.uni ? (D.dino ? ['sparkle', 'roar', 'spin'] : ['sparkle', 'jump', 'spin']) : ['roar', 'jump', 'spin'],
        act = h && h.what === 'eye' ? 'giggle' : h && h.what === 'mouth' ? 'roar' : list[turns++ % 3];
      c.wish(act);
      if (act === 'jump' || act === 'spin') X.fx.say(c, act === 'jump' ? 3 : 1);
      kit.ding(5);
    },
    change(part, art) {
      if (!c || !D.out) return false;
      if (part === 'body') {
        if (art.points !== points) return false;
        recoat();
        c.wish('spin');
      } else if (part === 'stamp') recoat();
      else if (part !== 'egg') dress();
      return true;
    },
    dispose() {
      if (egg) egg.dispose();
      if (c) {
        X.fx.forget(c);
        c.dispose();
      }
    },
  };
}
