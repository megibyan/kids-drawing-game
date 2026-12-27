// A friend of the wild land: first an egg the child painted, then the creature the child drew, with every part drawn onto it.
import { THREE, PIC, pic, at, crayon, badge } from './worldkit.js';
import { readCreature, makeCreature, puffShape } from './creatures.js';
import { EGG, eggModel, makeEgg, shy } from './wild-egg.js';
import { cutPath } from './relief.js';
import { lookTray, lookPic } from './creature-look.js';
import { LOOKS } from './creature-parts.js';
import { clamp, lerp } from './look-kit.js';
import { BLANK, closeTools, closeRow, comeClose, firstStamp, isClose, makeCoat } from './wild-close.js';
import { tidyShape } from './lab.js';
import { perRow } from './wants.js';
import { FRIENDS, ORDER, STYLES, RAINBOW6, box, seats, whole, pull, pieces, extras, drawnParts, face, guide, friendPic, shapePic } from './wild-want.js';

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
  const g = shy(new THREE.Group()),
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
// ---- picked shapes: what lies dotted on the paper, and what it becomes
const wantOf = (job, kit) => {
  const t = job && job.id && kit.find(job.id);
  return (t && t.data.want) || null;
};
const NOTE = new WeakMap(); // plan of a drawing, read once
const planOf = (t) => {
  const a = t.art;
  if (!NOTE.has(a.points)) NOTE.set(a.points, readCreature(a.points, a.relief || null, a.tex, t.data.want ? { view: 'side', dir: face(a.lines, t.data.want) ? 1 : 0 } : {}));
  return NOTE.get(a.points);
};
/** The dotted lines of a job, in paper units; null for the free pencil. */
export function dots(job, kit) {
  if (!job || job.kind !== 'friend') return null;
  if (job.part === 'body') return (FRIENDS[wantOf(job, kit)] || {}).lines || null;
  const st = (STYLES[job.part] || {})[job.data && job.data.want],
    t = st && kit.find(job.id);
  if (!t || !t.art) return null;
  if (!job.dots9 || job.dots9.of !== t.art.points || job.dots9.st !== st)
    Object.defineProperty(job, 'dots9', { value: { of: t.art.points, st, L: st.at(seats(planOf(t))).map((l) => l.map(([x, y]) => [x * SMALL, y * SMALL])) }, configurable: true });
  return job.dots9.L;
}
const helped = {
  mend: (s, job, kit) => whole(s, dots(job, kit)),
  neat(p, t, f, job, kit) {
    // finished friends stay as they are when a grown-up changes the help
    const own = !kit.job && job.id && kit.find(job.id);
    if (own && own.parts[job.part]) return own.parts[job.part].points;
    return (dots(job, kit) && pull(p, f)) || tidyShape(p, Math.min(t, 0.5));
  },
  focus: (job, kit) => (dots(job, kit) ? [0, 0, 1] : null),
};
const print9 = (x, P, job, kit) => {
  const L = dots(job, kit);
  if (!L) return;
  const F = job.part === 'body' && FRIENDS[wantOf(job, kit)],
    st = !F && STYLES[job.part][job.data.want];
  guide(x, P, L, kit.calm ? 0 : performance.now() / 1000, F ? [F.c, ...F.more.map((m) => F.tint[m[0]])] : L.map(() => (st.c === '#ffffff' ? '#cfe0ff' : st.c)));
};
/** Six soft colours side by side, along a mane or a tail. */
function stripes(art) {
  const g = art.tex.getContext('2d'),
    k = 512 / 2.3,
    B = box(art.points),
    w = B.w / 6;
  RAINBOW6.forEach((c, i) => {
    g.fillStyle = c;
    g.beginPath();
    const x = 256 + (B.x0 + i * w) * k,
      a = i ? 0 : 60;
    for (const [u, v] of [
      [x - a + 26, 0],
      [x + w * k + 26 + (i > 4 ? 90 : 1), 0],
      [x + w * k - 26 + (i > 4 ? 90 : 1), 512],
      [x - a - 26, 512],
    ])
      g.lineTo(u, v);
    g.fill();
  });
}
/** Drawn along the dots of the picked friend (or a save that has only the name): it gets the body of that friend. */
const TRACED = new WeakMap(); // lines of a drawing -> what is known of them, read once
function traced9(t) {
  const L = t.art.lines,
    want = t.data.want;
  if (!TRACED.has(L) || TRACED.get(L).want !== want) TRACED.set(L, { want, yes: !!face(L, want), drawn: drawnParts(L, want) });
  return TRACED.get(L);
}
const isFriend = (t) => !!(t.data.want && FRIENDS[t.data.want] && t.art && (!t.art.lines || traced9(t).yes));
const ROWS9 = { mane: 'mane', spikes: 'mane', tail: 'tail' }; // parts that the look row can choose as well
/** Does the look the child chose stand in the place of this part? The last choice counts: a new drawing takes it out of the look again. */
function chosenFor(t, k) {
  const l = t.data.look || {},
    i = l[ROWS9[k]];
  if (!Number.isInteger(i)) return false;
  if (k === 'tail') return true;
  const name = LOOKS.mane[i],
    back = name === 'spikes' || name === 'plates';
  return k === 'spikes' ? back || (name === 'none' && t.data.want === 'plateback') : !back;
}
/**
 * Everything is seen exactly once. mine: the parts as the child drew or painted them; own: these kinds the body leaves out, because the child has its own or took them off.
 * What only the help filled in comes from the body itself.
 */
function wearing(t) {
  const D = t.data,
    animal = isFriend(t),
    more = animal ? FRIENDS[D.want].more.map((m) => m[0]) : [],
    drawn = animal && t.art.lines ? traced9(t).drawn : {},
    mine = has(t).filter((k) => !chosenFor(t, k) && (!more.includes(k) || (D.own || {})[k] || drawn[k])),
    own = Object.fromEntries(mine.map((k) => [k, 1]));
  for (const k of more) if (!t.parts[k] && D.pieces && D.pieces[k]) own[k] = 1;
  return { mine, own };
}
const colourOf = (c) => (c === 'rainbow' ? '#b98cff' : c);
const keyOf = (a) => a.points.length + ':' + a.points[0].map((v) => v.toFixed(2)).join();
/** Shapes of a picked part that hangs together of several (three horns), in the paper units of the part. [] means: one piece, already whole. */
const known = (t, k, a) => ((t.data.pieces && t.data.pieces[k]) || []).find((q) => q.k === keyOf(a));
function remember(t, k, a, L) {
  const P = (t.data.pieces = t.data.pieces || {});
  P[k] = [{ k: keyOf(a), L: L.length > 1 ? L : [] }, ...(P[k] || []).filter((q) => q.k !== keyOf(a))].slice(0, 4);
}
/** The closed outlines a part is built of, in the units of its own drawing. */
function shapesOf(name, a, kit, L) {
  if (L && L.length > 1) return L.map((l) => l.map(([x, y]) => [(x - a.frame.x) / a.frame.s, (y - a.frame.y) / a.frame.s]));
  return [(L ? a : fillPart(name, a, kit)).points];
}
/** Horn, plates, mane, wings of a picked friend, taken from the lines of the same drawing. Once for every drawing. */
const EXTRA = new WeakMap();
function extrasOf(art, want, kit) {
  if (EXTRA.has(art)) return EXTRA.get(art);
  const o = {},
    F = art.frame,
    ex = extras(art.lines, want);
  if (!face(art.lines, want)) {
    // an own idea: horn and wings sit where they belong on this very body
    const at = seats(readCreature(art.points, art.relief || null, art.tex, { view: 'side' }));
    for (const k in ex) ex[k] = STYLES[k][FRIENDS[want].style[k]].at(at).map((l) => l.map(([x, y]) => [F.x + x * F.s, F.y + y * F.s]));
  }
  for (const k in ex) {
    const L = ex[k].map((l) => l.map(([x, y]) => [+(((x - F.x) / F.s) * SMALL).toFixed(3), +(((y - F.y) / F.s) * SMALL).toFixed(3)])),
      c = FRIENDS[want].tint[k],
      a = kit.artFrom(L.map((l) => [...l, l[0]]), { tidy: 0, base: colourOf(c) });
    if (L.length === 1) {
      // exactly the line, not the wider line of a pen
      const B = box(L[0]),
        s = Math.max(B.w, B.h) / 2,
        x = (B.x0 + B.x1) / 2,
        y = (B.y0 + B.y1) / 2;
      a.frame = { x, y, s };
      a.points = [...L[0], L[0][0]].map((p) => [+((p[0] - x) / s).toFixed(3), +((p[1] - y) / s).toFixed(3)]);
    }
    if (c === 'rainbow') stripes(a);
    o[k] = { art: a, L };
  }
  EXTRA.set(art, o);
  return o;
}
/** On the table the whole friend lies there; the finger paints its body. */
function wholeModel(art, kit) {
  const g = softModel(art, kit),
    t = kit.job && kit.find(kit.job.id),
    want = t && t.data.want,
    ex = want && (kit.job.fresh || !t.art) ? extrasOf(art, want, kit) : {},
    list = {},
    all = [art.points],
    trash = [];
  if (!t) return g;
  for (const k of PARTS) {
    if (ex[k] && !(t.art && (!t.parts[k] || (t.data.own || {})[k]))) list[k] = ex[k];
    else if (t.parts[k]) list[k] = { art: t.parts[k], L: (known(t, k, t.parts[k]) || {}).L };
  }
  const inner = new THREE.Group(),
    main = g.children[0];
  inner.add(main);
  g.add(inner);
  for (const k in list) {
    const { art: a, L } = list[k],
      f = partFrame(a.frame),
      m = kit.hero(new THREE.MeshStandardMaterial({ map: kit.skin(a), roughness: 0.9, side: THREE.DoubleSide }));
    trash.push(m, m.map);
    for (const p of shapesOf(k, a, kit, L)) {
      const q = new THREE.Mesh(puffShape(p, { deep: k === 'wings' ? 0.5 : 1 }), m);
      trash.push(q.geometry);
      q.scale.setScalar(f.s);
      q.position.set(f.x, f.y, k === 'wings' ? 0.24 : k === 'mane' ? 0.1 : k === 'tail' ? -0.05 : 0);
      inner.add(q);
      all.push(p.map(([x, y]) => [f.x + x * f.s, f.y + y * f.s]));
    }
  }
  const B = box(all.flat()),
    s = Math.min(1, 2.06 / Math.max(B.w, B.h));
  inner.scale.setScalar(s);
  if (all.length > 1) inner.position.set((-s * (B.x0 + B.x1)) / 2, (-s * (B.y0 + B.y1)) / 2, 0);
  const free = g.userData.dispose;
  g.userData.dispose = () => {
    free();
    trash.forEach((o) => o.dispose());
  };
  return g;
}
/** A part on the table: all its pieces, one mesh to paint on. */
function partModel(name, art, kit) {
  const j = kit.job,
    L = dots(j, kit),
    t = j && kit.find(j.id),
    st = L && STYLES[name][j.data.want];
  if (st && j.fresh && !j.data.done) {
    // a new shape: nothing of the old paint
    j.data.done = 1;
    const g = art.tex.getContext('2d');
    g.fillStyle = colourOf(st.c);
    g.fillRect(0, 0, 512, 512);
    if (st.c === 'rainbow') stripes(art);
  }
  const P = shapesOf(name, art, kit, L && j.fresh ? pieces(art.lines, L) : t && (known(t, name, art) || {}).L);
  if (P.length < 2) return softModel(art, kit);
  const g = softModel(art, kit),
    m = g.children[0],
    l = P.map((p) => puffShape(p, { deep: 1.15 })),
    G = new THREE.BufferGeometry();
  for (const k in l[0].attributes) {
    const n = l[0].attributes[k].itemSize,
      a = new Float32Array(l.reduce((s, q) => s + q.attributes[k].count * n, 0));
    let o = 0;
    for (const q of l) {
      a.set(q.attributes[k].array, o);
      o += q.attributes[k].count * n;
    }
    G.setAttribute(k, new THREE.BufferAttribute(a, n));
  }
  let o = 0;
  const I = [];
  for (const q of l) {
    const ix = q.index ? q.index.array : Array.from({ length: q.attributes.position.count }, (_, i) => i);
    for (const i of ix) I.push(i + o);
    o += q.attributes.position.count;
    q.dispose();
  }
  G.setIndex(I);
  m.geometry.dispose();
  m.geometry = G;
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
    w = FRIENDS[wantOf(k.job, k)];
  if (w && !k.things.some((t) => t.art && t.id !== id && t.data.want === k.find(id).data.want)) return w.c;
  const n = k.things.filter((t) => t.kind === 'friend' && t.art && t.id !== id).length;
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
      underAll(ctx, P, job, kit);
      print9(ctx, P, job, kit);
    },
    underAll = (ctx, P, job, kit) => {
      const t = kit.find(job.id);
      if (!t || !bodyArt(t)) return;
      const s = P.r * SMALL;
      printArt(ctx, t.art, P.x, P.y, s);
      for (const k of has(t))
        if (k !== job.part) printArt(ctx, t.parts[k], P.x + t.parts[k].frame.x * P.r, P.y - t.parts[k].frame.y * P.r, t.parts[k].frame.s * P.r, 0.8);
    },
    part = (name, base, paper) => ({
      get base() {
        const j = X.kit && X.kit.job,
          st = j && (STYLES[name] || {})[j.data && j.data.want];
        return st ? colourOf(st.c) : base;
      },
      paper,
      under,
      ...helped,
      model: (art, kit) => partModel(name, art, kit),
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
        model: wholeModel,
        ...helped,
        get base() {
          return skinOf(X);
        },
        paper: '#fffaf0',
        finish: false,
        under(ctx, P, job, kit) {
          // what comes out of the egg is drawn on that very egg
          const t = job.id && kit.find(job.id);
          if (t && t.parts.egg && !t.data.out && !dots(job, kit)) printArt(ctx, t.parts.egg, P.x, P.y, P.r * 0.98, 0.3);
          print9(ctx, P, job, kit);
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
    made(t, job, kit) {
      if (job.part === 'egg' && !t.art) {
        askWho(kit, t);
        return;
      }
      if (job.part === 'body' && job.fresh && t.data.want && t.art) {
        // what belongs to the picked friend comes with it; what the child made itself or took off stays that way
        const ex = extrasOf(t.art, t.data.want, kit),
          b = kit.body(t);
        for (const k in ex)
          if (!t.data.out || (t.parts[k] && !(t.data.own || {})[k])) {
            const { art, L } = ex[k];
            if (t.parts[k]) art.tex = t.parts[k].tex;
            t.parts[k] = art;
            remember(t, k, art, L);
          }
        if (b && b.dress) b.dress();
      }
      if (PARTS.includes(job.part)) {
        const L = dots(job, kit),
          b = kit.body(t);
        (t.data.own = t.data.own || {})[job.part] = 1;
        if (chosenFor(t, job.part)) {
          delete t.data.look[ROWS9[job.part]];
          if (!Object.keys(t.data.look).length) delete t.data.look;
          if (b && b.friend) b.friend.setLook(t.data.look);
        }
        if (b && b.dress) b.dress();
        if (L && job.fresh) {
          remember(t, job.part, t.parts[job.part], pieces(t.parts[job.part].lines, L));
          if (b && b.dress) b.dress();
        }
      }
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

const FREE = '<path d="M7 33c5-14 9 6 15-6s6 8 11-3" stroke="#e8408a" stroke-width="4.400" stroke-linecap="round"/>' + crayon(31, 27, '#e8408a', 0.9),
  MORE = '<g fill="#1b2a63"><circle cx="11" cy="24" r="4.600"/><circle cx="24" cy="24" r="4.600"/><circle cx="37" cy="24" r="4.600"/></g>',
  NAMES = {
    longneck: 'A long-neck',
    threehorn: 'A three-horn',
    bigjaw: 'A big-jaw',
    plateback: 'A plate-back',
    dragon: 'A little dragon',
    flyer: 'A flying dinosaur',
    unicorn: 'A unicorn',
    pegasus: 'A winged horse',
  },
  finger = (kit, l) => () => {
    const q = kit.paper();
    return [...l, l[0]].map(([x, y]) => [q.x + x * q.r, q.y - y * q.r]);
  };
/** The painted egg comes to the front: who knocks in there? */
export function askWho(kit, t, page = 0) {
  kit.state.dress = { id: t.id, page };
  if (kit.stage !== 'who') kit.mode('who');
  else kit.say();
}
function pickWho(kit, t, want) {
  const D = t.data;
  if (want) {
    D.want = want;
    delete D.uni;
    delete D.dino;
    D[want === 'unicorn' || want === 'pegasus' ? 'uni' : 'dino'] = 1;
  } else delete D.want;
  kit.mode('play');
  kit.begin({ kind: 'friend', id: t.id, part: 'body' });
  if (want) kit.ghost('who-' + want, finger(kit, FRIENDS[want].body));
}
function whoRow(kit, t, page) {
  const n = perRow(kit),
    cells = (kit.port ? n * 3 : n) - 1, // the way back takes one
    free = { id: 'want-free', name: 'Draw whoever you like', bg: '#fff1c4', pic: pic(FREE), tap: () => pickWho(kit, t, null) },
    all = ORDER[t.data.uni ? 1 : 0].map((k) => ({ id: 'want-' + k, name: NAMES[k], pic: friendPic(pic, k), tap: () => pickWho(kit, t, k) })),
    leave = { id: 'who-back', name: 'Back', pic: PIC.back, tap: () => kit.mode('play') };
  if (all.length + 1 <= cells) return [leave, free, ...all];
  const size = cells - 2,
    at9 = (page || 0) % Math.ceil(all.length / size);
  return [
    leave,
    free,
    ...all.slice(at9 * size, (at9 + 1) * size),
    { id: 'want-more', name: 'More friends', bg: '#fff1c4', pic: pic(MORE), tap: () => (kit.ding(4), askWho(kit, t, at9 + 1)) },
  ];
}
/** Which horn, which wings: the pictures are made from this very friend, so the child sees where it will sit. */
function styleRow(kit, t, k) {
  const go = (style) => {
      kit.begin({ kind: 'friend', id: t.id, part: k, redraw: !style, data: style ? { want: style } : {} });
      if (style) kit.ghost('style-' + k + '-' + style, finger(kit, dots(kit.job, kit)[0]));
    },
    s = seats(planOf(t)),
    P = t.art.points,
    c9 = '#ffffff';
  return [
    { id: 'parts-back', name: 'Back', pic: PIC.back, tap: () => open(kit, t, null) },
    { id: 'want-free', name: LOOK[k][0], bg: '#fff1c4', pic: pic(FREE), tap: () => go(null) },
    ...Object.keys(STYLES[k]).map((id) => {
      const st = STYLES[k][id],
        L = st.at(s).map((l) => [l, st.c === '#ffffff' ? '#ffd9f0' : st.c]);
      return { id: 'style-' + id, name: LOOK[k][0], pic: shapePic(pic, k === 'wings' || k === 'mane' ? [[P, c9], ...L] : [...L, [P, c9]], s.eye), tap: () => go(id) };
    }),
  ];
}
/** An egg that still waits for somebody, or nothing. */
export const waiting = (kit) => kit.things.find((t) => t.kind === 'friend' && !t.art);
export const whoButton = (kit, t) => ({
  id: 'inside',
  name: 'Draw who is in the egg',
  bg: '#ffe9a8',
  big: 1,
  pic: pic(EGGPIC + '<path d="M15 24a4 5 0 1 0 8 0 4 5 0 1 0-8 0M26 24a4 5 0 1 0 8 0 4 5 0 1 0-8 0" fill="#fff" stroke="#1b2a63" stroke-width="1.800"/><circle cx="20" cy="25" r="2" fill="#1b2a63"/><circle cx="29" cy="25" r="2" fill="#1b2a63"/><path d="M10 17l5 4 5-6 5 6 5-6 5 5 4-3" stroke="#1b2a63" stroke-width="2.200"/>' + crayon(32, 42, '#e8408a'), 100),
  tap: () => askWho(kit, t),
});

// the row with the parts is a mode of its own; part: the one that is being changed, or null
function open(kit, t, part) {
  kit.state.dress = { id: t.id, part };
  kit.mode('parts');
  kit.ding(4);
}
function pickStyle(kit, t, k) {
  open(kit, t, null);
  kit.state.dress.pick = k;
  kit.say();
}
const back = (kit, t, part) => ({ id: 'parts-back', name: 'Back', pic: PIC.back, tap: () => (part ? open(kit, t, null) : (kit.mode('play'), kit.choose(t))) });
export function partRow(kit) {
  if (kit.stage === 'close') return closeRow(kit);
  const d = kit.state.dress,
    t = d && kit.find(d.id);
  if (kit.stage === 'who') return t && !t.art ? whoRow(kit, t, d.page) : null;
  if (d && d.pick && t && t.art && t.data.out) return styleRow(kit, t, d.pick);
  return t && t.art && t.data.out ? tools(t, kit, d.part) : null;
}
export const dressNext = (kit, t) => t.art && t.data.out && open(kit, t, null);
function tools(t, kit, sub) {
  if (!t.art)
    return [
      whoButton(kit, t),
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
    if (!a) return { id: 'part-' + k, name: LOOK[k][0], pic: pic(LOOK[k][1]), tap: () => pickStyle(kit, t, k) };
    return { id: 'part-' + k, name: LOOK[k][0], on: 1, pic: small(kit.thumb(a), pic(LOOK[k][1], 38)), tap: () => open(kit, t, k) };
  };
  const change = (k) => [
    {
      id: 'part-paint',
      name: 'Colour it again',
      pic: small(kit.thumb(t.parts[k]), pic(crayon(16, 40, '#e8408a'), 40)),
      tap: () => (kit.mode('play'), kit.recolour(t, k)),
    },
    { id: 'part-draw', name: 'Draw the shape again', pic: PIC.redraw, tap: () => pickStyle(kit, t, k) },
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
function clearOf(kit, x, act = 'chosen') {
  const b = kit.root.querySelector(`[data-act="${act}"]`);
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
    from = null,
    maps = [],
    show = 0, // just hatched: how long it still stands in front for everybody to see
    lead = 0, // 0: the egg is at its place, 1: it is in front
    gone9 = 0, // it walks home from the front, without hurry
    hum = 3;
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
    if (!c) return;
    c.clearParts();
    maps.forEach((m) => m.dispose());
    maps = [];
    const w = wearing(t);
    c.setOwn(w.own, isFriend(t) ? FRIENDS[D.want].tint : null);
    for (const k of w.mine) {
      const a = t.parts[k],
        q = known(t, k, a),
        P = shapesOf(k, a, kit, q && q.L);
      let map = a.tex;
      if (P.length > 1) maps.push((map = kit.skin(a))); // several horns, one painting
      for (const points of P) c.addPart({ type: k, points, texture: map, frame: partFrame(a.frame) });
    }
  }
  if (t.art) {
    const a = t.art;
    // drawn along the dots: the body of the picked friend. An own idea beside them stays as it was drawn
    const at = isFriend(t),
      plan = readCreature(a.points, a.relief || null, a.tex, at ? { want: D.want, dir: 1 } : D.want ? { view: 'side' } : {});
    worn = coat(t, plan);
    c = makeCreature(plan, {
      kind: D.uni && !D.dino ? 'unicorn' : 'dino',
      size: UNIT,
      want: at ? D.want : null,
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
  let thin = false;
  /** It comes to the front, grows to fill the glass and stands still, side on. */
  function approach(dt) {
    if (c.grow < 1) c.grow = Math.min(1, c.grow + dt * 2.6);
    if (show && ((show -= dt) <= 0 || (kit.stage !== 'play' && kit.stage !== 'chosen'))) endShow();
    // while horns and wings are chosen it stands in front, too
    const on = isClose(kit, t) || show > 0 || (kit.stage === 'parts' && !!kit.state.dress && kit.state.dress.id === t.id);
    if (on && !from) {
      from = { x: c.x, z: c.z };
      c.pose('draw');
      c.near(true);
    } else if (!on && from && !near) {
      c.pose(null);
      c.near(false);
      from = null;
    }
    near = Math.max(0, Math.min(1, near + ((on ? 1 : -1) * dt) / (kit.calm ? 0.01 : gone9 ? 0.8 : 0.38)));
    if (!near) gone9 = 0;
    // on its way home it lets the finger through: what waits behind it can be tapped at once
    if (!!gone9 !== thin) {
      thin = !!gone9;
      c.object.traverse((o) => {
        const u = o.userData;
        if (thin ? o.isMesh && !u.noPick : u.thin9) u.noPick = u.thin9 = thin;
      });
    }
    if (!from) return 0;
    const k = near * near * (3 - 2 * near),
      z = X.stage9().z;
    c.x = lerp(from.x, -c.extent().x * size, k); // the middle of all of it, not of its feet
    c.z = from.z + (z + (show ? 0.3 : 0) - from.z) * k;
    return k;
  }
  /** Everybody has seen it: it goes to its own place in the land. */
  function endShow() {
    show = 0;
    gone9 = 1;
    if (X.star === t.id) X.star = null;
    c.pose(null);
    const w = c.wish(D.uni ? 'sparkle' : 'roar');
    for (const o of X.friends()) if (o !== w) o.wish('jump', { h: 0.35 });
  }
  function hatch() {
    const p = root.position,
      star = lead > 0.5,
      B = X.w.bounds;
    D.out = 1;
    // the place it will go to: beside its nest, where there is room
    const z = kit.port ? Math.max(1.2, Math.min(B.z1, t.z + 1.1)) : Math.min(B.z1, t.z + 1.1),
      room = (x) =>
        Math.min(3, ...kit.things.filter((o) => o !== t).map((o) => Math.hypot(kit.where(o)[0] - x, (kit.where(o)[1] - z) * 0.4))) -
        (x < B.x0 || x > B.x1 ? 9 : 0),
      x = [0.6, -0.6, 1.1, -1.1].map((d) => t.x + d).sort((a, b) => room(b) - room(a))[0];
    kit.world.attach(egg.root);
    X.shells.push(egg);
    egg.open();
    egg = null;
    c.object.visible = true;
    c.place(p.x, p.z);
    c.grow = star ? 0.3 : 1;
    const paint = t.parts.egg && t.parts.egg.tex.getContext('2d').getImageData(200, 180, 1, 1).data,
      own = paint ? '#' + [0, 1, 2].map((i) => paint[i].toString(16).padStart(2, '0')).join('') : null;
    for (const col of [own, null, '#fff3b0']) kit.burst(p.x, p.y + 0.9, p.z + 0.4, 45, star ? 3.4 : 2.6, col);
    kit.play('open');
    kit.play('surprise');
    [2, 4, 7, 9, 11].forEach((n, i) => kit.ding(n, 0.1 + i * 0.09));
    if (star) {
      // big, side on, in front of everything: that is what the child has drawn
      kit.play('applause');
      from = { x, z };
      near = 1;
      show = kit.calm ? 1.8 : 2.8;
      c.pose('draw');
      c.near(true);
    } else {
      c.heading = 0;
      c.wish('jump', { h: 0.9 });
      c.wish('go', { x, z, done: (f) => f.wish(D.uni ? 'sparkle' : 'roar') });
    }
    for (const o of X.friends()) if (o !== c) o.wish('look', { x: p.x, y: 0.5, z: p.z });
    kit.save();
    kit.say();
  }
  const KNOCKS = [
    [0.55, 0.3],
    [1.15, 0.65],
    [1.75, 1],
  ];
  /** The egg: it waits, comes to the front, knocks, cracks, somebody peeps out, and then. */
  function stepEgg(dt) {
    const asked = kit.stage === 'who' && kit.state.dress && kit.state.dress.id === t.id,
      free = kit.stage === 'play' || kit.stage === 'chosen';
    if (c && free && !X.star && T < 0.1) X.star = t.id;
    const on9 = asked || (c && X.star === t.id && free);
    lead = clamp(lead + ((on9 ? 1 : -1) * dt) / (kit.calm ? 0.01 : 0.45), 0, 1);
    if (lead > 0 || root.position.z !== t.z) {
      const k = lead * lead * (3 - 2 * lead),
        z = X.stage9().z,
        s = asked ? whoSize() : { z, s: 1.55 };
      if (on9) goal = s;
      root.position.set(t.x * (1 - k), 0, lerp(t.z, goal.z, k));
      root.position.y = kit.ground(root.position.x, root.position.z) + (kit.calm ? 0 : 0.5 * Math.sin(Math.PI * k));
      egg.root.scale.setScalar(lerp(1, goal.s, k));
    }
    const T0 = T,
      on = (a) => T0 < a && T >= a;
    T += dt;
    egg.step(dt);
    if (!c) {
      if (on(1.5)) egg.nudge(0.35);
      if (asked && on(2.6)) {
        egg.nudge(0.9);
        kit.play('squeak');
      }
      if (T > 4) T = 0;
      // somebody hums in there
      if (kit.stage === 'play' && (hum -= dt) < 0) {
        hum = 7;
        X.fx.say(voice, 3);
      }
      return;
    }
    for (const [a, k] of KNOCKS)
      if (on(a)) {
        egg.nudge(0.6 + k * 0.7);
        egg.crack(k);
        kit.play('squeak');
        kit.ding(3 + k * 5);
        if (X.star === t.id) X.fx.shake(0.012 * k);
      }
    if (on(2.15)) kit.play('open');
    egg.peek(clamp((T - 2.15) / 0.25) * (1 - clamp((T - 3) / 0.1)), T);
    if (T >= 3.1) hatch();
  }
  let goal = { z: t.z, s: 1 };
  const V9 = new THREE.Vector3(),
    voice = { size: 0.5, spot: () => V9.copy(root.position).setY(root.position.y + 1.25 * egg9()) },
    egg9 = () => (egg ? egg.root.scale.x : 1);
  /** While the child chooses, the egg stands above the buttons and as big as there is room. */
  function whoSize() {
    const z = clearOf(kit, 0, 'want-free') ?? X.stage9().z,
      top = kit.px(V9.set(0, 0, z))[1] - (kit.port ? 90 : 30),
      one = Math.abs(kit.px(V9.set(0, 1, z))[1] - kit.px(V9.set(0, 0, z))[1]);
    return { z, s: clamp(top / one / 1.45, 0.9, 2.1) };
  }
  const mid = new THREE.Vector3();
  return {
    root,
    get friend() {
      return c && D.out ? c : null;
    },
    dress,
    recoat,
    /** Is what is seen there drawn or painted by the child? Then no dice takes it away. */
    owns: (k) => wearing(t).mine.includes(k),
    get first() {
      return first;
    },
    centre: () => (c && D.out ? mid.set(c.x, c.spot('head').y * 0.5 + root.position.y * 0.5, c.z) : mid.copy(root.position).setY(root.position.y + 0.55 * t.s * egg9())),
    step(dt) {
      if (egg) {
        stepEgg(dt);
        return;
      }
      if (kit.stage === 'chosen' && kit.chosen === t) {
        // its own tools must not hide it: it hops back until its feet are above them
        c.still(true);
        if (!kit.moving && (!back9 || kit.now - back9 > 1.2)) {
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
        b = S && c.extent(),
        big = S ? Math.min(((kit.port ? 0.76 : 0.7) * S.w) / b.w, ((kit.port ? 0.36 : 0.5) * S.h) / b.h) : 0,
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
      if (show) show = 0.01; // whoever taps it has seen it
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
      if (X.star === t.id) X.star = null;
      maps.forEach((m) => m.dispose());
      if (egg) egg.dispose();
      if (c) {
        X.fx.forget(c);
        c.dispose();
      }
    },
  };
}
