// The garden: what the child draws grows out of the ground, bears the child's own fruit, and the child's animals live between the plants.
// The place is garden-place.js, plants are plants.js, everything that moves is garden-life.js. Screens, saving and painting come from worldkit.js.
import { softCover } from './cover.js';
import { makeWorld, THREE, PIC, pic, at, crayon, badge } from './worldkit.js';
import { tidyShape } from './lab.js';
import { createShade } from './garden-shade.js';
import { placeBit, GARDENLIGHT, groundAt } from './garden-place.js';
import { createPlant, readShape, plainPicture, finishPicture, APPLE, BLOSSOM } from './plants.js';
import { freeCreatures, creatureSamples } from './creatures.js';
import { createBag, createRain, readPath, makePath, pathPicture, pathRoom, makeButterfly, makeAnimal } from './garden-life.js';
import { pace } from './garden-slim.js';
import { TREES, FLOWERS, ANIMALS, FRUIT, WINGS, NAMES, picture, firstPaint } from './garden-want.js';
import { GROW, footed } from './garden-grow.js';
import { makeWants } from './wants.js';
import { neat } from './help.js';
import { placeNew } from './garden-spot.js';
import * as PLAY from './garden-play.js';
import { lookTray, lookPic } from './creature-look.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lerp = (a, b, t) => a + (b - a) * t,
  r3 = (v) => +(+v).toFixed(3);
const LEAFY = '#58a83e',
  ROSY = '#ff6fa8',
  PLANTS = ['tree', 'flower'],
  isPlant = (t) => !!t && PLANTS.includes(t.kind),
  MAXPLANTS = 7,
  MAXPETS = 8;

// ---------------------------------------------------------------- pictures on the buttons: each shows what will happen
const INK = '#1b2a63',
  dash = (p) => `<path d="${p}" stroke="${INK}" stroke-width="2.400" stroke-dasharray=".1 4.500"/>`;
const TREE =
  '<path d="M21 44c1-6 1-10 0-15h7c-1 5-1 9 0 15z" fill="#8a5a34"/><path d="M24 4c-6 0-9 4-9 8-6 0-9 5-8 10 1 6 7 8 11 7 4 3 9 3 12 0 5 1 10-1 11-7 1-5-3-10-8-10 ' +
  '0-4-3-8-9-8z" fill="#5fb544"/><path d="M15 15c2-4 5-6 9-6" stroke="#a5e27a" stroke-width="3"/>';
const BLOOM =
    [0, 1, 2, 3, 4, 5].map((i) => `<ellipse cx="24" cy="9.500" rx="5" ry="7" fill="#ff7eb6" transform="rotate(${i * 60} 24 17)"/>`).join('') +
    '<circle cx="24" cy="17" r="5" fill="#ffcf3a"/>',
  FLOWER =
    '<path d="M24 24c-1 8 1 13 0 21" stroke="#3f9a45" stroke-width="3.600"/><path d="M24 38c-7 0-9-4-10-7 6 0 9 2 10 7z" fill="#5fb544"/>' + BLOOM;
const PET =
  '<path d="M8 40V22c-1-3-2-7-1-11l6 5h8l6-5c1 4 0 8-1 11l12 1c4 1 5 5 5 9v8h-6v-6H20v6h-6v-6z" fill="#ffb45e" stroke="#1b2a63" stroke-width="2"/><path d="M13 22v.1M21 ' +
  '22v.1" stroke="#1b2a63" stroke-width="3.400"/><path d="M15.500 26.500c1 1 2.500 1 3.500 0" stroke="#1b2a63" stroke-width="1.700"/>';
const APPLEPIC =
  '<path d="M24 14c-8-5-17 0-16 11 1 10 8 18 12 17 3-1 5-1 8 0 4 1 11-7 12-17 1-11-8-16-16-11z" fill="#f0443a"/><path d="M24 14c0-5 2-8 5-10" stroke="#7a4a28" ' +
  'stroke-width="3"/><path d="M14 20c1-2 3-3 5-3" stroke="#ffc0b0" stroke-width="3"/>';
const LEAFPIC =
    '<path d="M8 40C6 20 18 7 41 7c1 22-11 35-31 32z" fill="#6cc04a"/><path d="M8 42c6-12 14-20 24-26" stroke="#2f7d34" stroke-width="2.600"/>',
  PETALPIC =
    '<path d="M24 44C8 32 8 12 17 6c3-2 5 1 7 3 2-2 4-5 7-3 9 6 9 26-7 38z" fill="#ff7eb6"/><path d="M24 40V18" stroke="#ffb9d8" stroke-width="3"/>';
const FLYPIC =
  '<path d="M24 22C16 6 4 8 5 18c1 7 9 9 19 6zM24 22C32 6 44 8 43 18c-1 7-9 9-19 6z" fill="#8a6bff"/><path d="M24 25c-9-1-14 4-12 10 3 6 11 2 12-8zM24 25c9-1 14 4 12 10-3 ' +
  '6-11 2-12-8z" fill="#ff9ed2"/><path d="M24 16v18M24 16l-4-7M24 16l4-7" stroke="#1b2a63" stroke-width="3"/>';
const RAINPIC =
  '<path d="M12 25a8 8 0 0 1 1-16 11 11 0 0 1 21-1 8.500 8.500 0 0 1 1 17z" fill="#fff" stroke="#1b2a63" stroke-width="2.400"/><path d="M14 31l-2 6M24 31l-2 6M34 31l-2 ' +
  '6M19 38l-2 6M29 38l-2 6" stroke="#2b8cf0" stroke-width="3.400"/>';
const PATHPIC =
    '<ellipse cx="12" cy="38" rx="8" ry="5" fill="#b9a88e"/><ellipse cx="25" cy="29" rx="7" ry="4.300" fill="#cbbca2"/><ellipse cx="17" cy="20" rx="5.500" ry="3.500" ' +
    'fill="#b9a88e"/><ellipse cx="28" cy="13" rx="4.500" ry="2.800" fill="#cbbca2"/>' +
    crayon(37, 32, '#2b78f0', 0.8),
  PULLPIC =
    '<path d="M20 44c1-5 1-9 0-13h6c-1 4-1 8 0 13z" fill="#8a5a34"/><path d="M22 9c-9 0-15 6-14 13 1 6 7 9 14 9 8 0 13-1 13-7 0-5 8-8 7-12-2-3-9 0-12-1-2-1-4-2-8-2z" ' +
    'fill="#5fb544"/><path d="M34 12L44 5M44 5l-6 .5M44 5l-1.500 6" stroke="#ff8a1f" stroke-width="3.600"/>';
const FRONTPIC =
  '<ellipse cx="24" cy="40" rx="18" ry="5" fill="#9fdc7a"/>' +
  at(TREE, 10, 6, 0.62) +
  '<path d="M6 12c-3 8 0 16 7 20M13 32l-1-7M13 32l-7-1" stroke="#ff8a1f" stroke-width="3.600"/>';
const drawIt = (p) => pic(at(p, 0, 0, 0.9) + crayon(36, 45, '#e8408a', 0.8));
const seasonPic = (i) => {
  // the garden as it will be, in a ring of the four seasons with the coming one lit
  const L = [
      ['#cdeeff', '#9fe07a', '#ffa9d0'],
      ['#8fd6ff', '#6cc04a', '#4fa83a'],
      ['#ffdca8', '#d99a3a', '#f0762a'],
      ['#c3d8f4', '#ffffff', '#f3f8ff'],
    ][i],
    C = ['#ff9ec8', '#5fb544', '#f0862a', '#a9ccf2'],
    arc = C.map((c, k) => {
      const a = ((k - 0.5) * Math.PI) / 2 - Math.PI / 2 + 0.1,
        b = a + Math.PI / 2 - 0.2,
        q = (w) => `${(24 + Math.cos(w) * 21.5).toFixed(1)} ${(24 + Math.sin(w) * 21.5).toFixed(1)}`;
      return `<path d="M${q(a)}A21.500 21.500 0 0 1 ${q(b)}" stroke="${c}" stroke-width="${k === i ? 5 : 3}" opacity="${k === i ? 1 : 0.55}"/>`;
    }).join('');
  const bits =
    i === 3
      ? '<path d="M15 16v.1M33 14v.1M31 25v.1M14 26v.1" stroke="#fff" stroke-width="3"/>'
      : i === 2
        ? '<path d="M13 28l3-2M33 30l-3-1M34 20l-2 2" stroke="#f0762a" stroke-width="3"/>'
        : '';
  return pic(
    `<circle cx="24" cy="24" r="17.500" fill="${L[0]}"/><path d="M7.500 30c10-4 22-4 33 0a17.500 17.500 0 0 1-33 0z" fill="${
      L[1]
    }"/><path d="M22.500 34v-8h3v8z" fill="#8a5a34"/><circle cx="24" cy="20" r="7.500" fill="${L[2]}"/>${bits}${arc}`,
  );
};

// ---------------------------------------------------------------- one garden while it is alive
const paintOf = (art, base, noInk) => {
  // reads the painting table: colour where the child painted, null where the first colour still is
  const n = 128,
    c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(art.tex, 0, 0, n, n);
  const D = g.getImageData(0, 0, n, n).data,
    b = new THREE.Color(base),
    col = new THREE.Color(),
    B = [parseInt(base.slice(1, 3), 16), parseInt(base.slice(3, 5), 16), parseInt(base.slice(5, 7), 16)];
  let any = false;
  void b;
  for (let i = 0; i < D.length && !any; i += 4) any = Math.abs(D[i] - B[0]) + Math.abs(D[i + 1] - B[1]) + Math.abs(D[i + 2] - B[2]) > 40;
  if (!any) return () => null;
  return (x, y) => {
    const i = (clamp(Math.floor((0.5 - y / 2.3) * n), 0, n - 1) * n + clamp(Math.floor((x / 2.3 + 0.5) * n), 0, n - 1)) * 4;
    if (Math.abs(D[i] - B[0]) + Math.abs(D[i + 1] - B[1]) + Math.abs(D[i + 2] - B[2]) < 40) return null;
    if (noInk && D[i] < 70 && D[i + 1] < 80 && Math.abs(D[i + 2] - 99) < 40) return null; // the child's own line, not paint
    col.setRGB(D[i] / 255, D[i + 1] / 255, D[i + 2] / 255, THREE.SRGBColorSpace);
    return [col.r, col.g, col.b];
  };
};
const pictureOf = (art) => {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  c.getContext('2d').drawImage(art.tex, 0, 0, 256, 256);
  return finishPicture(c);
};

// ---------------------------------------------------------------- "what shall it be?"
// free pencil first, then pictures that lie dotted on the meadow; how a picked thing is built stands in garden-grow.js
const FREEPIC = pic('<path d="M7 36c4-14 9-14 9-5s7 7 8-3 7-8 8-1" stroke="#e8408a" stroke-width="4"/>' + crayon(33, 30, '#2b78f0', 1.15)),
  MOREPIC = pic('<path d="M16 9l17 15-17 15" stroke="#2b78f0" stroke-width="7"/>'),
  ask = (table, names = NAMES) => {
    const w = makeWants(table, { names, free: FREEPIC, more: MOREPIC, pic }),
      full = Object.fromEntries(Object.keys(table).map((k) => ['want-' + k, picture(pic, table[k])]));
    return {
      ...w,
      // the same tray with pictures in all their colours
      tray: (kit, start) => w.tray(Object.create(kit, { tray: { value: (l) => kit.tray(l.map((b) => (full[b.id] ? { ...b, pic: full[b.id] } : b))) } }), 'front', start),
    };
  },
  WANTS = {
    tree: ask(TREES),
    flower: ask(FLOWERS),
    animal: ask(ANIMALS),
    fly: ask(WINGS, { ...NAMES, heart: 'A butterfly with hearts' }),
    fruit: ask(FRUIT),
  },
  // which question a drawing belongs to; a fruit is a part of its tree, and what the tree is says nothing about it
  askOf = (job) => (job && job.part === 'fruit' ? 'fruit' : job && job.kind),
  jobOf = (job, kit) => {
    const t = job && job.id && kit.find(job.id);
    if (askOf(job) !== 'fruit') return { data: { want: (job && job.data && job.data.want) || (t && t.data.want) } };
    return { data: { want: kit.stage === 'draw' && job.data && 'want' in job.data ? job.data.want : t && t.data.fruitWant } };
  },
  wantOf = (job, kit) => WANTS[askOf(job)] && WANTS[askOf(job)].table[jobOf(job, kit).data.want],
  // made before there was anything to pick: such a thing stays exactly as it is
  oldOne = (job, kit) => kit.stage !== 'draw' && !(job.data && job.data.v);
/** Help with drawing for one part; `more` is drawn on the paper before the dots, `sky`: the meadow itself is the paper. */
const helped = (sky, more) => ({
  tidy: 0.06,
  twin: true,
  mend: (s, job, kit) => (oldOne(job, kit) ? s : WANTS[askOf(job)].mend(s, jobOf(job, kit), kit)),
  neat(p, t, f, job, kit) {
    if (kit && oldOne(job, kit)) {
      const a = (kit.find(job.id) || { parts: {} }).parts[job.part || 'body'];
      if (a) return a.points;
    }
    if (!kit) return kit9tidy(p, t);
    const w = wantOf(job, kit),
      q = w ? WANTS[askOf(job)].pull(p, t, f, jobOf(job, kit), kit) : p;
    return w && !w.one ? neat(q, t, -f.x / f.s) : kit9tidy(q, t);
  },
  under(x, P, job, kit) {
    if (sky) {
      // no white sheet: the child draws where the thing will grow, in a soft light
      x.clearRect(0, 0, kit.W, kit.H);
      const l = x.createRadialGradient(P.x, P.y, P.r * 0.35, P.x, P.y, P.r * 1.3);
      l.addColorStop(0, 'rgba(255,252,236,.5)');
      l.addColorStop(0.65, 'rgba(255,252,236,.3)');
      l.addColorStop(1, 'rgba(255,252,236,0)');
      x.fillStyle = l;
      x.fillRect(0, 0, kit.W, kit.H);
    }
    if (more) more(x, P);
    if (WANTS[askOf(job)]) WANTS[askOf(job)].guide(x, P, jobOf(job, kit), kit);
  },
});
const kit9tidy = (p, t) => tidyShape(p, Math.min(t, 0.5)); // more help would make a stock shape of it
/** A part whose first colour and whose ghost finger follow what was picked. */
const picked = (P) => {
  const now = () => g && g.kit.job && wantOf(g.kit.job, g.kit);
  return Object.defineProperties(
    { ...P },
    {
      base: { enumerable: true, get: () => (now() ? now().c : P.base) },
      demo: { enumerable: true, get: () => (now() ? now().lines[0].slice(0, now().one ? undefined : Math.ceil(now().lines[0].length / 2)) : P.demo) },
    },
  );
};
const LEAFC = { round: LEAFY, fir: '#3a8a4a', palm: '#4a9a3c', willow: '#93bd3e', heart: '#f0527c', bush: '#4c9c3c' },
  firstColour = (t) => (WANTS[t.kind].table[t.data.want] || {}).c || (t.kind === 'flower' ? ROSY : LEAFY);

// ---------------------------------------------------------------- make it your own: every tap is the next style, 0 is how it grew. Kept in t.data.style
const heartLine = Array.from({ length: 25 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return [(16 * Math.sin(a) ** 3) / 17, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17];
  }),
  starLine = (n, r) => Array.from({ length: n * 2 + 1 }, (_, i) => [Math.sin((i * Math.PI) / n) * (i % 2 ? r : 1), Math.cos((i * Math.PI) / n) * (i % 2 ? r : 1)]),
  ringLine = (rx, ry) => Array.from({ length: 13 }, (_, i) => [Math.sin((i / 12) * Math.PI * 2) * rx, Math.cos((i / 12) * Math.PI * 2) * ry]),
  LEAVES = [
    null,
    { c: '#a6d63c', p: ringLine(0.62, 1) },
    { c: '#ffb81f', p: [[0, -1], [0.5, -0.3], [0.42, 0.3], [0, 1], [-0.42, 0.3], [-0.5, -0.3], [0, -1]] },
    { c: '#ee4b2b', p: [[0, -1], [0.18, -0.5], [0.8, -0.45], [0.42, 0], [0.62, 0.5], [0.2, 0.35], [0, 1], [-0.2, 0.35], [-0.62, 0.5], [-0.42, 0], [-0.8, -0.45], [-0.18, -0.5], [0, -1]] },
    { c: '#ff8cc0', p: heartLine },
    { c: '#8a7bff', p: ringLine(0.8, 1) },
    { c: '#2fa58c', p: ringLine(0.34, 1) },
  ],
  BLOOMS = [null, { c: '#ffffff', p: BLOSSOM }, { c: '#ff7eb6', p: BLOSSOM }, { c: '#ffd83a', p: starLine(5, 0.5) }, { c: '#7fb4ff', p: starLine(6, 0.62) }, { c: '#ff5a5a', p: heartLine.map(([a, b]) => [a, -b]) }],
  HEADS = [null, { c: '#ff5a5a' }, { c: '#ffc81f' }, { c: '#efe6da' }, { c: '#a06bff' }, { c: '#ff8a2a' }, { c: '#4a9cff' }, { c: '#ff7eb6' }],
  BARKS = [null, ['#77706a', '#f6f1e6'], ['#7c2f1a', '#d9774a'], ['#5a4a86', '#b49cf0'], ['#2f7d78', '#8fe0d0'], ['#a8701a', '#ffd76a']],
  STEMS = [null, '#93cf3a', '#8a3f5a', '#2f8f7a', '#c98a3a'],
  STYLE = { leaf: () => LEAVES, bloom: (t) => (t.kind === 'flower' ? HEADS : BLOOMS), bark: (t) => (t.kind === 'flower' ? STEMS : BARKS) },
  styleOf = (t, k) => STYLE[k](t)[(t.data.style || {})[k] || 0] || null;

const newGarden = (kit) => {
  const g = {
    kit,
    touched: 0,
    signIn: 0,
    showFruit: 0,
    fruitAt: (p) => fruitAt(kit, p),
    G: createShade(),
    place: null,
    rain: null,
    bags: new Map(),
    goals: new Map(),
    grab: null,
    clearAt: 0,
    seatIn: 0,
    spare: null,
    wet: 0,
    dry: 0,
    rainbowTo: 0,
    told: 0,
    others: [],
    avoid: [],
    night: 0,
    bounds: { x0: -3, x1: 3, z0: -2, z1: 2 },
    viewer: { x: 0, y: 2.4, z: 9 },
  };
  g.pace = pace(() => {
    if (g.place) g.place.thin(true);
    g.lod = 1;
    g.clearAt = Math.max(g.clearAt, 0.05);
  });
  g.ground = (x, z) => kit.ground(x, z);
  g.body = (t) => kit.body(t);
  g.plants = () => kit.things.filter((t) => isPlant(t) && (!kit.body(t) || kit.body(t).p));
  g.pets = () => kit.things.filter((t) => t.kind === 'animal' && kit.body(t) && kit.body(t).c);
  g.say = (n) => {
    if (n === 'step') kit.play('step', { vol: 0.3 });
    else if (n === 'giggle' || n === 'happy') kit.play('giggle');
    else if (n === 'bite') kit.ding(2, 0, 0.05);
  };
  g.sel = () => kit.find(kit.state.sel);
  return g;
};
let g = null; // the living garden; one world is alive at a time

function makePlant(t, kit) {
  const f = t.art.frame,
    L = t.art.lines.length ? t.art.lines : [t.art.points],
    fresh = !!t.data.v, // since there is something to pick, the helped outline is what grows; before, it was the bare lines
    want9 = fresh ? t.data.want : null,
    base = fresh ? firstColour(t) : t.kind === 'flower' ? ROSY : LEAFY,
    unit = L.map((l) => l.map(([x, y]) => [((x - f.x) / (f.s || 1)) * 2, ((y - f.y) / (f.s || 1)) * 2])),
    leaf9 = styleOf(t, 'leaf'),
    head9 = styleOf(t, 'bloom'),
    bark9 = styleOf(t, 'bark'),
    spec = {
      strokes: unit,
      seed: 3 + (parseInt(t.id.slice(-3), 36) % 997),
      leafC: leaf9 ? leaf9.c : (fresh && t.parts.leaf && leafColour(t.parts.leaf)) || (fresh && t.kind === 'tree' && LEAFC[want9]) || LEAFY,
      color: t.kind === 'flower' && head9 ? head9.c : base,
      leaf: leaf9 ? leaf9.p : t.parts.leaf && t.parts.leaf.points,
      petal: t.parts.petal && t.parts.petal.points,
      log: t.data.log || [],
      fruit: !!t.parts.fruit,
      ...(bark9 ? (t.kind === 'flower' ? { stemC: bark9 } : { bark: bark9 }) : {}),
    };
  let p,
    lift = 0;
  if (fresh) {
    const F = footed(t.art.points.map(([x, y]) => [x * 2, y * 2]), t.kind, want9, unit);
    lift = F.lift;
    Object.assign(spec, { strokes: F.strokes, filled: true, lines: unit.map((l) => l.map(([x, y]) => [x, y + lift])), grow: GROW[want9] || (t.kind === 'tree' ? GROW.leafy : GROW.any) });
    // a mushroom drawn with the free pencil among the flowers is a mushroom
    const shroom = t.kind === 'flower' && !want9 && !lift && readShape(spec.strokes, true).kind === 'shroom';
    p = createPlant({ ...spec, kind: shroom ? 'shroom' : t.kind, ...(shroom ? { grow: null } : {}) }, g.G);
  } else {
    p = createPlant({ ...spec, kind: undefined }, g.G);
    const want = t.kind === 'flower' ? (p.kind === 'shroom' ? 'shroom' : 'flower') : p.kind === 'shroom' ? 'shroom' : 'tree';
    if (want !== p.kind) {
      p.dispose();
      p = createPlant({ ...spec, kind: want }, g.G);
    }
  }
  p.size = 0.5;
  p.U.uH.value = p.S.h;
  const root = new THREE.Group(),
    side = p.S.foot * 0.5;
  p.group.position.x = side;
  root.add(p.group);
  p.tick(0);
  const me = {
    root,
    p,
    grows: true,
    side,
    foot: () => [root.position.x + side * root.scale.x, root.position.z],
    half: () => Math.max(0.3, (p.box.x1 - p.box.x0) * 0.25) * root.scale.x,
    begun: !!t.data.grown,
  };
  const tint = () => {
    const c = paintOf(t.art, base, fresh);
    p.tint((x, y) => c((x + p.S.foot) / 2, (y + p.S.ground - lift) / 2));
  }; // ground: the lowest row of the drawing
  if (t.parts.leaf && p.leaves && !leaf9) p.U.uLeafC.value.set(leafColour(t.parts.leaf));
  tint();
  const bear = (k, anew) => {
    const a = t.parts[k],
      own = k === 'blossom' && t.kind === 'tree' && head9;
    if (g.bags.has(t.id) && k === 'fruit') {
      g.bags.get(t.id).dispose();
      g.bags.delete(t.id);
    }
    if (own) p.bear(k, own.p, plainPicture(own.c, 'blossom'), null, 0);
    else if (a) {
      const had = anew ? null : t.data[k];
      t.data[k] = p.bear(k, a.points, pictureOf(a), had && had.length ? had : null, 0);
      t.data[k].forEach((s) => {
        s[4] = 0;
      });
      p.hang();
    } else if (k === 'fruit') {
      // apples of its own: small rings the child has drawn into the crown, or those of a picked apple tree. The child's own fruit takes their place
      const at = want9 !== 'bush' && fresh && t.kind === 'tree' ? ripe(p, spec.lines) : [];
      if (at.length || want9 === 'round') p.bear(k, APPLE, plainPicture('#f03a2e'), at.length ? at : null, 0);
    } else if (k === 'blossom' && p.kind === 'tree' && want9 !== 'fir' && want9 !== 'palm') p.bear(k, BLOSSOM, plainPicture('#ffb0d2', 'blossom'), null, want9 === 'bush' ? 0 : 1);
  };
  bear('fruit');
  bear('blossom');
  me.step = (dt, now) => {
    if (!me.begun) {
      me.begun = true;
      p.start(kit.calm ? 1.2 : 2.6);
      kit.play('grow');
      me.notes = 0;
    }
    if (p.growing) {
      p.tick(dt);
      const n = Math.floor(p.grown * 9);
      if (n > me.notes) {
        me.notes = n;
        kit.ding(n, 0, 0.06);
        const [x, z] = me.foot();
        if (n < 3) kit.burst(x, g.ground(x, z) + 0.1, z + 0.2, 5, 0.7, '#b98a5a');
        else
          kit.burst(
            x + (Math.random() - 0.5) * me.half() * 2,
            g.ground(x, z) + p.box.h * 0.5 * root.scale.x * Math.min(1, p.grown + 0.1),
            z + 0.4,
            6,
            0.8,
          );
      }
      if (!p.growing) {
        t.data.grown = 1;
        kit.save();
        kit.play('surprise');
      }
    } else p.tick(dt);
    void now;
    const F = p.things.fruit;
    if (F && t.data.lying && !g.bags.has(t.id)) {
      const G = bagOf(t, g.kit);
      if (G) for (const [x, z, s, a] of t.data.lying) G.add({ x, z, s, a, y: g.ground(x, z) + s * 0.36, rest: true });
    }
    if (F) {
      let back = false;
      for (const s of F.at)
        if (s[4] > 1) {
          s[4] -= dt;
          if (s[4] <= 1) {
            s[4] = 0;
            back = true;
            s[5] = 0.02;
          }
        } else if (s[5] < 1) {
          s[5] = Math.min(1, s[5] + dt * 0.8);
          back = true;
        }
      if (back) {
        const keep = F.at.map((s) => s[3]);
        F.at.forEach((s) => {
          if (s[5] < 1) s[3] *= s[5];
        });
        p.hang();
        F.at.forEach((s, i) => {
          s[3] = keep[i];
        });
      }
    }
  };
  me.tap = () => {
    p.perk(0.8);
    kit.play('squeak');
    const [x, z] = me.foot();
    kit.burst(x, g.ground(x, z) + p.box.h * 0.35 * root.scale.x, z + 0.8, 10, 1.4, t.kind === 'flower' ? '#ffb0d6' : '#c8f08a');
  };
  me.change = (part, art) => {
    if (part === 'fruit' || part === 'blossom') {
      if (part === 'fruit') {
        delete t.data.lying;
        g.showFruit = 1.2;
      }
      bear(part, true);
      p.perk(0.7);
      return true;
    }
    if (part !== 'body') return false;
    if (JSON.stringify(art.lines) === me.lines) {
      tint();
      p.perk(1);
      return true;
    }
    t.data = { ...t.data, log: [], grown: 0, fruit: null, blossom: null, lying: undefined, v: 2 };
    return false;
  };
  me.held = (on) => {
    if (!on) t.data.put = 1;
  };
  me.lines = JSON.stringify(t.art.lines);
  me.dispose = () => {
    p.dispose();
    const b = g && g.bags.get(t.id);
    if (b) {
      b.dispose();
      g.bags.delete(t.id);
    }
  };
  if (g) {
    g.clearAt = 1;
    g.lod = 1;
  }
  return me;
}
/** Small closed rings inside the crown are apples: where each hangs. */
function ripe(p, lines) {
  const S = p.S,
    o = [];
  for (const l of lines) {
    if (l.length < 6 || o.length > 8) continue;
    const X = l.map((q) => q[0] - S.foot),
      Y = l.map((q) => q[1] - S.ground),
      [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)],
      w = x1 - x0,
      h = y1 - y0,
      x = (x0 + x1) / 2,
      y = (y0 + y1) / 2;
    if (Math.max(w, h) > 0.3 * S.w || Math.max(w, h) < 0.03 * S.w || Math.min(w, h) < 0.4 * Math.max(w, h) || !S.at(x, y) || y < S.stem) continue;
    const near = p.face.reduce((a, b) => (Math.hypot(b[0] - x, b[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? b : a), [x, y, 0.2]),
      s = clamp(Math.max(w, h) * 1.1, 0.2, 0.5);
    o.push([r3(x), r3(y + s * 0.6), r3(near[2] + 0.06), r3(s), 0]);
  }
  return o;
}
function leafColour(art) {
  const c = document.createElement('canvas');
  c.width = c.height = 1;
  const x = c.getContext('2d'),
    s = art.tex.width;
  x.drawImage(art.tex, s * 0.3, s * 0.3, s * 0.4, s * 0.4, 0, 0, 1, 1);
  const d = x.getImageData(0, 0, 1, 1).data;
  return `rgb(${d[0]},${d[1]},${d[2]})`;
}

// ---------------------------------------------------------------- places: nobody stands in anybody
const slots = (port) =>
  port
    ? [
        [1.15, -2.3],
        [-1.2, -2.6],
        [0, -3.7],
        [1.6, -4.4],
        [-1.6, -4.4],
        [-1.35, -0.4],
        [1.35, -0.3],
      ]
    : [
        [3.1, -1.5],
        [-3.1, -1.4],
        [1.7, -3.2],
        [-1.8, -3.3],
        [3.8, -3.8],
        [-3.8, -3.8],
        [0, -4.2],
      ];
function freeSlot(kit, busy) {
  // on the glass side by side counts more than one behind the other
  let best = null,
    far = -1;
  for (const s of slots(kit.port)) {
    const d = Math.min(3, ...busy.map((b) => Math.hypot((b[0] - s[0]) * 1.5, (b[1] - s[1]) * 0.55)));
    if (d > far + 0.12) {
      far = d;
      best = s;
    }
  }
  return best;
}
function makeRoom(kit, keep = null) {
  // whoever stands in the front middle walks to a free place, so there is room to draw
  for (const t of g.plants()) {
    if (t === keep || t.data.put) continue;
    const [x, z] = kit.where(t);
    if (Math.abs(x) > (kit.port ? 1 : 1.9) || z < -1.3) continue;
    const others = g.plants().filter((q) => q !== t);
    g.goals.set(t.id, freeSlot(kit, [...others.map((q) => g.goals.get(q.id) || kit.where(q)), [0, 0.4]]));
  }
}
function spread(kit) {
  // the glass was turned: the plant in front stays, whoever is now hidden behind another one finds a new place
  const near = (t) => Math.hypot(kit.where(t)[0], kit.where(t)[1] - 0.8),
    done = [];
  for (const t of g.plants().sort((a, b) => near(a) - near(b))) {
    const p = kit.where(t);
    const to = done.every((q) => Math.abs(q[0] - p[0]) > (kit.port ? 0.7 : 1.4)) ? p : freeSlot(kit, done);
    if (to !== p) g.goals.set(t.id, to);
    done.push(to);
  }
  for (const t of g.pets()) {
    const b = kit.body(t);
    b.c.place(t.x, t.z);
    b.c.home = null;
    b.put = 0;
  }
  g.seatIn = 0.2;
}
const small = (kit, n) => (kit.port ? clamp(1.24 - 0.07 * n, 0.68, 1) : clamp(1.35 - 0.06 * n, 0.85, 1)); // many animals on a narrow screen: all a little smaller
/**
 * A crowd gets seats: every animal strolls about a place of its own, chosen so that on the glass it is beside the others and not behind a trunk.
 * Where the child puts an animal, there its seat is. One or two animals walk where they like.
 */
function seats(kit) {
  const eye = kit.port ? 12.6 : 11.4,
    pets = g.pets().map((t) => ({ t, b: kit.body(t) })),
    few = pets.length < 3,
    B = g.bounds,
    // 1 is one animal's length on the glass; a row further back shows little more than ears, so it counts for less
    far = (x, z, q) => Math.hypot(((x / (eye - z) - q.x / (eye - q.z)) * 11) / small(kit, pets.length), (z - q.z) / 2.8),
    trunks = g
      .plants()
      .filter((t) => kit.body(t))
      .map((t) => {
        const b = kit.body(t),
          [x, z] = b.foot(),
          bush = b.p.S.stem * b.root.scale.x * 0.5 < 0.5; // no trunk to see an animal under: it hides whoever is behind all of it
        return { x, z, w: bush ? b.half() : 0.12 };
      })
      .concat(PLAY.playWalls(kit)),
    free = (x, z, had) => {
      let k = 3;
      for (const q of had) k = Math.min(k, far(x, z, q));
      for (const q of trunks) {
        const side = Math.abs(x / (eye - z) - q.x / (eye - q.z)) * 11;
        if (z < q.z) k = Math.min(k, 0.35 + Math.max(0, side - q.w));
        k = Math.min(k, Math.hypot(x - q.x, z - q.z) * 1.4);
      }
      return k;
    },
    had = [];
  const shown = pets.some(({ b }) => b.fresh > 0);
  for (const { b } of pets) if ((few && !shown) || b.held9) b.c.home = null;
  if (few && !shown) return;
  const first = (b) => (b.fresh > 0 ? 1e12 : b.put || 0);
  pets.sort((a, b) => first(b.b) - first(a.b));
  for (const { b } of pets) {
    const c = b.c;
    let at = c.home || c;
    const near = shown && b.fresh <= 0 && at.z > 0.6; // nobody stands beside a new one so close that it is covered
    if (b.fresh <= 0 && (!b.put || near) && (!c.home || free(at.x, at.z, had) < (near ? 0.8 : 0.45))) {
      let best = -1;
      for (let z = B.z1 - (shown ? 0.7 : 0.1); z >= B.z0; z -= 0.4)
        for (let i = 0; i <= 14; i++) {
          const x = lerp(-b.side(z), b.side(z), i / 14),
            k = Math.min(1.3, free(x, z, had)) - 0.03 * Math.hypot(x - c.x, z - c.z) - 0.05 * (B.z1 - z);
          if (k > best) {
            best = k;
            at = { x, z };
          }
        }
    }
    c.home = { x: at.x, z: at.z, r: pets.length > 5 ? 0.22 : 0.4 };
    had.push(c.home);
    if (pets.some((q) => q.b.c.star9)) {
      b.away = 0; // one is being changed: the others stay out of its way and come back afterwards
      continue;
    }
    if (shown && b.fresh <= 0 && !c.stay && !c.go && !b.held9 && b.busy <= 0 && Math.hypot(c.x - at.x, c.z - at.z) > 0.3) c.wish('go', { x: at.x, z: at.z });
    // back from a visit
    const away = Math.hypot(c.x - at.x, c.z - at.z) > 0.6 && !c.go && !c.hold && !c.stay && c.mode === 'awake' && b.busy <= 0;
    b.away = away ? (b.away || 0) + 1 : 0;
    if (b.away > 1) c.wish('go', { x: at.x, z: at.z });
  }
}
function settle(kit, dt) {
  const P = g.plants().filter((t) => kit.body(t)),
    B = kit.bounds(),
    k = 1 - Math.exp(-dt * 3.2);
  let moved = false;
  for (const t of P) {
    const to = g.goals.get(t.id),
      b = kit.body(t);
    if (!to) continue;
    if (b.held9 || Math.hypot(to[0] - b.root.position.x, to[1] - b.root.position.z) < 0.05) {
      g.goals.delete(t.id);
      kit.save();
      continue;
    }
    b.root.position.x = lerp(b.root.position.x, to[0], k);
    b.root.position.z = lerp(b.root.position.z, to[1], k);
    moved = true;
  }
  for (let i = 0; i < P.length; i++)
    for (let j = i + 1; j < P.length; j++) {
      const a = kit.body(P[i]),
        b = kit.body(P[j]),
        p = a.root.position,
        q = b.root.position,
        r = clamp((a.half() + b.half()) * 0.62, 0.75, kit.port ? 1.25 : 2),
        dx = q.x - p.x || 0.01 * (i - j),
        dz = (q.z - p.z) * 1.35,
        d = Math.hypot(dx, dz) || 0.01;
      if (d >= r || a.held9 || b.held9) continue;
      const u = Math.min(r - d, dt * 2.4) / d,
        firm = (t) => (t.data.put ? 0 : t === kit.chosen ? 0.15 : 0.5), // what the child put somewhere stays there
        wa = firm(P[i]),
        wb = firm(P[j]);
      if (!wa && !wb) continue;
      p.x = clamp(p.x - dx * u * wa, B.x0, B.x1);
      q.x = clamp(q.x + dx * u * wb, B.x0, B.x1);
      const s = (Math.abs(dz) < 0.05 ? (i % 2 ? 1 : -1) * 0.3 : dz) * u * 0.75;
      p.z = clamp(p.z - s * wa, B.z0, B.z1);
      q.z = clamp(q.z + s * wb, B.z0, B.z1);
      moved = true;
    }
  if (moved) {
    g.clearAt = Math.max(g.clearAt, 0.35);
    for (const t of P) {
      const b = kit.body(t);
      if (!b.held9 && !b.jump) b.root.position.y = kit.ground(b.root.position.x, b.root.position.z);
    }
    kit.view.stale();
  }
}
// one number for each thing that throws a shadow; it changes when the thing walks, grows, is pulled, carried or resized
const casters = (kit) =>
  kit.things.map((t) => {
    const b = kit.body(t);
    if (!b) return 0;
    const P = b.root.position,
      p = b.p;
    return (
      P.x * 3.1 +
      P.y +
      P.z * 1.7 +
      b.root.scale.x * b.root.scale.y * 5 +
      (p ? (p.growing ? kit.now : 0) + (p.pulled ? 1 : 0) + p.U.uPerk.value * 0.1 : 0)
    );
  });
const aim = (kit) => g.place.aim(kit.W / kit.H, kit.fov);
function clearGrass(kit) {
  const P = g
      .plants()
      .filter((t) => kit.body(t))
      .map((t) => [...kit.body(t).foot(), 0.3 + 0.1 * t.s])
      .concat(PLAY.playFeet(kit)),
    Q = kit.things.filter((t) => t.kind === 'path');
  g.place.clear((x, z) => {
    let k = 1;
    for (const [a, b, r] of P) k = Math.min(k, clamp((Math.hypot(x - a, (z - b) * 1.2) - r) * 2));
    for (const t of Q) if (k > 0 && Math.hypot(x - t.x, z - t.z) < 8) k = Math.min(k, pathRoom(t, x, z));
    return k;
  });
}

// ---------------------------------------------------------------- fingers on plants and fruit; the kit only knows whole things
const local = (kit, b, p) => {
  const [x, y] = kit.plane(p, b.root.position.z),
    k = b.root.scale.x * 0.5;
  return [(x - b.root.position.x) / k - b.p.S.foot, (y - b.root.position.y) / k];
};
const inGarden = (b, x, y, z) => {
  const k = b.root.scale.x * 0.5;
  return [b.root.position.x + (x + b.p.S.foot) * k, b.root.position.y + y * k, b.root.position.z + z * k];
};
function bagOf(t, kit) {
  let b = g.bags.get(t.id);
  const me = kit.body(t);
  if (!b && me && me.p.things.fruit) {
    b = createBag(kit.world, me.p);
    g.bags.set(t.id, b);
  }
  return b;
}
// what lies in the grass is kept with its tree
function keepLying(kit, t, G) {
  if (!t) return;
  const now = G.items.filter((f) => f.rest && !f.held && f.eaten === undefined).map((f) => [r3(f.x), r3(f.z), r3(f.s), r3(f.a)]);
  if (JSON.stringify(now) === JSON.stringify(t.data.lying || [])) return;
  if (now.length) t.data.lying = now;
  else delete t.data.lying;
  kit.save();
}
function fruitAt(kit, p) {
  // the fruit under the finger, on a tree or in the grass
  let best = null,
    bd = 1;
  const v = new THREE.Vector3(),
    see = (x, y, z, s, o) => {
      const q = kit.px(v.set(x, y, z)),
        e = kit.px(v.set(x + s * 0.5, y, z)),
        d = Math.hypot(q[0] - p[0], q[1] - p[1]) / Math.max(24, Math.abs(e[0] - q[0]) + 5);
      if (d < bd) {
        bd = d;
        best = o;
      }
    };
  for (const t of g.plants()) {
    const b = kit.body(t);
    if (!b || b.p.growing) continue;
    const F = b.p.things.fruit;
    if (F)
      F.at.forEach((s, i) => {
        if (s[4]) return;
        const [x, y, z] = b.p.fruitAt('fruit', i);
        see(...inGarden(b, x, y, z), s[3] * b.root.scale.x * 0.5, { t, i });
      });
    const G = g.bags.get(t.id);
    if (G)
      G.items.forEach((f) => {
        if (f.eaten === undefined) see(f.x, f.y, f.z, f.s, { t, f });
      });
  }
  return best;
}
function fingerDown(kit, p) {
  const st = kit.stage;
  if (st === 'pull') {
    const t = g.sel(),
      b = kit.body(t);
    if (!b || !b.p) return null;
    const [x, y] = local(kit, b, p);
    if (b.p.away(x, y) > 0.45) return null;
    kit.ding(4, 0, 0.06);
    return { pull: b, t, x, y, e: null };
  }
  if (st === 'rain') {
    cloudTo(kit, p);
    g.rain.last(0); // as long as the finger is there
    kit.play('snow');
    return { rain: 1 };
  }
  if (st !== 'play' && st !== 'chosen') return null;
  const f = fruitAt(kit, p);
  if (!f) return null;
  kit.ding(6, 0, 0.05);
  return { fruit: f, p0: p, t: f.t };
}
function cloudTo(kit, p) {
  const [x, y] = kit.plane([p[0], Math.max(70, p[1] - 60)], 0.2),
    top = kit.plane([p[0], 90], 0.2)[1];
  g.rain.move(x, clamp(y, 2.2, Math.max(2.3, top)), 0.2);
}
function fingerMove(kit, h, p) {
  if (h.pull) {
    const [x, y] = local(kit, h.pull, p),
      dx = x - h.x,
      dy = y - h.y,
      d = Math.hypot(dx, dy);
    if (d < 0.06) return;
    const H = h.pull.p.S.h;
    h.e = h.pull.p.preview([h.x, h.y, dx, dy, Math.max(0.27 * H, d * 1.25)]);
    if (kit.now - (h.at || 0) > 0.09) {
      h.at = kit.now;
      kit.ding(clamp(Math.round(d * 4), 0, 11), 0, 0.04);
    }
    kit.view.stale();
    return;
  }
  if (h.rain) {
    cloudTo(kit, p);
    return;
  }
  if (!h.item) {
    if (Math.hypot(p[0] - h.p0[0], p[1] - h.p0[1]) < 12) return;
    h.item = pick(kit, h.fruit);
    if (!h.item) return;
    if (kit.stage === 'chosen') kit.choose(null);
    kit.play('hang');
  }
  const f = h.item,
    w = kit.plane(p, f.held[2]);
  f.held = [w[0], Math.max(groundAt(w[0], f.held[2]) + 0.2, w[1] - f.s * 0.1), Math.min(2.2, f.held[2] + 0.02)];
}
function pick(kit, h) {
  // off the tree or up from the grass
  const G = bagOf(h.t, kit),
    b = kit.body(h.t);
  if (!G || !b) return null;
  if (h.f) {
    h.f.rest = false;
    h.f.vx = h.f.vy = h.f.vz = 0;
    h.f.held = [h.f.x, h.f.y, h.f.z];
    return h.f;
  }
  const s = b.p.things.fruit.at[h.i],
    w = inGarden(b, ...b.p.fruitAt('fruit', h.i));
  s[4] = 26;
  b.p.hang();
  b.p.perk(0.35);
  return G.add({ x: w[0], y: w[1], z: w[2] + 0.25, s: s[3] * b.root.scale.x * 0.5, from: h.i, held: [w[0], w[1], w[2] + 0.25] });
}
function fingerUp(kit, h, p, off) {
  if (h.pull) {
    if (h.e) {
      h.pull.p.pulled();
      (h.t.data.log = h.t.data.log || []).push(h.e);
      if (h.t.data.log.length > 60) h.t.data.log.shift();
      kit.ding(7, 0, 0.07);
      h.pull.p.perk(0.5);
      kit.save();
      kit.say();
    }
    return;
  }
  if (h.rain) {
    g.rain.last(2.6);
    return;
  }
  if (!h.item) {
    // a tap: a fruit falls off the tree, one in the grass hops; the tree itself is chosen by its leaves
    const f = !off && pick(kit, h.fruit);
    if (!f) return;
    f.held = null;
    f.vy = h.fruit.f ? 3 : 1.2;
    f.vx = (Math.random() - 0.5) * 0.9;
    f.vz = h.fruit.f ? 0 : 0.5;
    f.lie = 0;
    kit.play('squeak');
    kit.ding(8, 0, 0.07);
    return;
  }
  const f = h.item;
  f.held = null;
  let eater = null,
    bd = 1;
  for (const t of g.pets()) {
    const q = kit.frameOf(t),
      d = q ? Math.hypot((p[0] - q.x) / (q.w + 40), (p[1] - q.y) / (q.h + 40)) : 9;
    if (d < bd) {
      bd = d;
      eater = t;
    }
  }
  if (eater && !off) {
    feed(kit, eater, f, true);
    return;
  }
  const b = kit.body(h.t),
    [x, y] = local(kit, b, p);
  if (off || (b.p.away(x, y) < 0.2 && y > Math.max(0.22 * b.p.S.h, (b.p.S.stem || 0) * 0.95))) {
    // back on the tree, where the child wants it
    const F = b.p.things.fruit,
      s = F.at[f.from ?? F.at.findIndex((q) => q[4])];
    if (s) {
      if (!off) {
        const near = F.at
          .filter((q) => q !== s)
          .map((q) => [Math.hypot(q[0] - x, q[1] - y), q[2]])
          .sort((a, c) => a[0] - c[0])[0];
        const [u, v] = b.p.place(x, y + s[3] * 0.5);
        s[0] = r3(2 * x - u);
        s[1] = r3(2 * (y + s[3] * 0.5) - v);
        if (near) s[2] = r3(near[1]);
      }
      s[4] = 0;
      s[5] = 1;
      f.eaten = 0;
      f.k = 0.01;
      b.p.hang();
      b.p.perk(0.3);
      kit.ding(7, 0, 0.08);
      kit.save();
      return;
    }
  }
  f.vx = clamp(f.held9 || 0, -2, 2);
  kit.play('whoosh');
}
function showFruit(kit) {
  // once: a finger takes a fruit down
  for (const t of g.plants()) {
    const b = kit.body(t),
      F = b && b.p.things.fruit;
    if (!F) continue;
    const i = F.at.reduce((a, s, k) => (s[2] > F.at[a][2] ? k : a), 0),
      p = kit.px(new THREE.Vector3(...inGarden(b, ...b.p.fruitAt('fruit', i)))),
      [x, z] = b.foot(),
      q = kit.px(new THREE.Vector3(x + 0.5, kit.ground(x, z), z + 0.6));
    kit.ghost(
      'fruit',
      Array.from({ length: 24 }, (_, k) => [lerp(p[0], q[0], k / 23), lerp(p[1], q[1], k / 23)]),
    );
    return;
  }
}
/**
 * Nobody has touched the glass for a while: now and then something small happens that shows what lives here or could. A wild butterfly sits down
 * where a plant would fit, or an animal goes and looks at a fruit. Nothing calls, nothing waits for an answer.
 */
function signs(kit, dt, now) {
  const v = g.visitor;
  if (v) {
    v.age += dt;
    if (v.age > 13 && !v.leaving) {
      v.leaving = true;
      v.b.to = [-v.side * 6, 3.6, 0];
      v.b.wait = 99;
    }
    v.b.step(dt, now);
    if (v.age > 24 || Math.abs(v.b.root.position.x) > 5.5) {
      v.b.root.removeFromParent();
      v.b.dispose();
      g.visitor = null;
    }
  }
  if (kit.stage !== 'play' || kit.t < 0.3 || now - g.touched < 20) return;
  if ((g.signIn += dt) < (g.signs ? 40 : 1)) return;
  g.signIn = 0;
  g.signs = (g.signs || 0) + 1;
  const pet = g.pets().find((t) => kit.body(t).busy <= 0 && kit.body(t).c.mode === 'awake'),
    tree = g.plants().find((t) => t.parts.fruit && kit.body(t)?.p.things.fruit);
  if (pet && tree && g.signs % 2) {
    const b = kit.body(tree),
      c = kit.body(pet).c,
      w = inGarden(b, ...b.p.fruitAt('fruit', 0)),
      [x, z] = b.foot();
    c.wish('go', { x: x + (c.x < x ? -0.8 : 0.8), z: z + 0.7, done: () => c.wish('look', { x: w[0], y: w[1], z: w[2] }) });
    return;
  }
  if (!v) visit(kit);
}
function visit(kit) {
  const side = g.signs % 2 ? 1 : -1,
    s = freeSlot(kit, [...g.plants().map((t) => kit.where(t)), [9, 9]]),
    x = g.plants().length ? clamp(s[0], -1, 1) : 0,
    z = g.plants().length ? Math.max(s[1], -1.5) : 0.6,
    t = {
      id: 'visitor' + g.signs,
      art: kit.artFrom(VISITOR, { base: g.signs % 2 ? '#ffb23d' : '#8fc7ff' }),
      x: 0,
      z: 0,
      s: 1,
      parts: {},
      data: {},
    },
    b = makeButterfly(t, kit, () => [x, kit.ground(x, z) + 0.45, z]);
  b.root.position.set(side * 3.4, 0, 0.4);
  b.root.scale.setScalar(1);
  kit.world.add(b.root);
  g.visitor = { b, age: 0, side };
}
function feed(kit, t, f, now) {
  const b = kit.body(t);
  if (!b || b.busy > 0) return;
  b.busy = 14;
  f.meal = 1;
  const c = b.c,
    a = Math.cos(c.heading) >= 0 ? 1 : -1;
  if (now) {
    f.x = c.x + a * 0.55;
    f.z = c.z + 0.12;
    f.y = kit.ground(f.x, f.z) + 0.5;
    f.rest = false;
    f.vx = f.vz = 0;
  }
  const food = {
    x: f.x,
    z: f.z,
    y: 0.15,
    bite: (n) => {
      f.eaten = 1 - n * 0.3;
    },
    done: () => {
      f.eaten = 0;
      b.busy = 0;
      kit.burst(c.x, kit.ground(c.x, c.z) + 0.8, c.z + 0.4, 24, 1.6);
      [4, 6, 9].forEach((n, i) => kit.ding(n, i * 0.08));
    },
  };
  c.wish('eat', food);
}

const WINGLINE = [
    [0, 0.3],
    [0.4, 0.75],
    [0.8, 0.5],
    [0.6, 0.05],
    [0.7, -0.5],
    [0.3, -0.6],
    [0, -0.2],
    [-0.3, -0.6],
    [-0.7, -0.5],
    [-0.6, 0.05],
    [-0.8, 0.5],
    [-0.4, 0.75],
    [0, 0.3],
  ],
  VISITOR = [WINGLINE.flatMap((q, i) => (i ? [0.25, 0.5, 0.75, 1].map((k) => q.map((v, j) => lerp(WINGLINE[i - 1][j], v, k))) : [q]))];
const listeners = [];
function listen(kit) {
  // before the kit: only what lands on a fruit, on the plant that is being pulled, or in the rain is kept from it
  if (listeners.length) return;
  const root = kit.renderer.domElement.closest('.xt'),
    pos = (e) => {
      const b = root.getBoundingClientRect();
      return [((e.clientX - b.left) / b.width) * kit.W, ((e.clientY - b.top) / b.height) * kit.H];
    };
  const down = (e) => {
    if (g) {
      g.touched = kit.now;
      g.signIn = 0;
    }
    if (!g || !g.place || !kit.ready || g.grab || e.target.tagName !== 'CANVAS' || !root.contains(e.target)) return;
    const h = fingerDown(kit, pos(e));
    if (!h) return;
    g.grab = { ...h, id: e.pointerId };
    kit.wake && kit.wake();
    e.preventDefault();
    e.stopPropagation();
  };
  const move = (e) => {
      if (g && g.grab && g.grab.id === e.pointerId) {
        fingerMove(kit, g.grab, pos(e));
        e.stopPropagation();
      }
    },
    up = (e) => {
      if (g && g.grab && g.grab.id === e.pointerId) {
        const h = g.grab;
        g.grab = null;
        fingerUp(kit, h, pos(e), e.type === 'pointercancel');
        e.stopPropagation();
      }
    };
  for (const [k, f] of [
    ['pointerdown', down],
    ['pointermove', move],
    ['pointerup', up],
    ['pointercancel', up],
  ]) {
    window.addEventListener(k, f, { capture: true, passive: false });
    listeners.push([k, f]);
  }
}

// ---------------------------------------------------------------- buttons
const B = (id, name, p, tap, more) => ({ id, name, pic: p, tap, ...more });
const start = (kit, kind) => () => {
  if (g.plants().length >= MAXPLANTS && PLANTS.includes(kind)) {
    g.plants().forEach((t) => kit.body(t)?.p.perk(0.7));
    kit.ding(1);
    return;
  }
  if (kind === 'animal' && g.pets().length >= MAXPETS) {
    g.pets().forEach((t) => kit.body(t).c.wish('jump'));
    kit.ding(1);
    return;
  }
  const go = (want) => {
    kit.tray(null);
    const w = want && WANTS[kind].table[want];
    kit.begin({ kind, twin: !!w && !w.one, data: { ...(WANTS[kind] ? { v: 2 } : {}), ...(want ? { want } : {}) } });
  };
  if (WANTS[kind]) {
    kit.ding(3);
    WANTS[kind].tray(kit, go);
  } else go(null);
};
const part = (kit, t, p) => () => {
  const go = (want) => {
    kit.tray(null);
    kit.mode('play');
    const w = want && FRUIT[want];
    kit.begin({ kind: t.kind, id: t.id, part: p, twin: !!w && !w.one, ...(p === 'fruit' ? { redraw: !want && !t.data.fruitWant ? undefined : false, data: { want } } : {}) });
  };
  if (p === 'fruit') {
    kit.ding(3);
    WANTS.fruit.tray(kit, go);
  } else go(null);
};
/** One tap: the next style, seen at once. */
const restyle = (kit, t, S) => {
  t.data.style = { ...t.data.style, ...S };
  kit.remake(t);
  const b = kit.body(t);
  if (b && b.p) b.p.perk(0.8);
  g.clearAt = Math.max(g.clearAt, 0.05);
  kit.save();
  kit.say();
};
const leafShape = (p, c, s = 17) => `<path d="M${p.map(([a, b]) => `${(24 + a * s).toFixed(1)} ${(24 - b * s).toFixed(1)}`).join('L')}z" fill="${c}" stroke="${INK}" stroke-width="2.200"/>`,
  NEXTPIC = {
    leaf: (l) => at(l ? leafShape(l.p, l.c) + `<path d="M24 38V20" stroke="${INK}" stroke-opacity=".45" stroke-width="2"/>` : LEAFPIC, 0, 0),
    bloom: (l, t) =>
      t.kind === 'flower'
        ? at([0, 1, 2, 3, 4, 5].map((i) => `<ellipse cx="24" cy="9.500" rx="5" ry="7" fill="${l ? l.c : firstColour(t)}" stroke="${INK}" stroke-width="1.200" transform="rotate(${i * 60} 24 17)"/>`).join('') + '<circle cx="24" cy="17" r="5" fill="#ffcf3a"/>', -10, -2, 1.42)
        : l
          ? leafShape(l.p, l.c) + '<circle cx="24" cy="24" r="4.500" fill="#ffcf3a"/>'
          : TREE,
    bark: (l, t) =>
      t.kind === 'flower'
        ? `<path d="M24 5c-3 12 3 24 0 38" stroke="${INK}" stroke-width="11"/><path d="M24 5c-3 12 3 24 0 38" stroke="${l || '#4b9a3c'}" stroke-width="7"/>`
        : `<path d="M15 44c4-8 4-24 1-39h16c-3 15-3 31 1 39z" fill="${l ? l[1] : '#a87d54'}" stroke="${INK}" stroke-width="2.200"/><path d="M19 12h7M22 20h7M19 28h6M23 36h7" stroke="${l ? l[0] : '#66472f'}" stroke-width="2.800"/>`,
  },
  DICE = '<rect x="7" y="7" width="34" height="34" rx="8" fill="#fff" stroke="#1b2a63" stroke-width="2.600"/><path d="M16 16v.1M24 24v.1M32 32v.1M32 16v.1M16 32v.1" stroke="#e8408a" stroke-width="6.500"/>',
  alike = (a, b) => [1, 3, 5].reduce((s, i) => s + Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)), 0) < 110,
  styleButtons = (kit, t) => {
    const one = (k, name) => {
      const L = STYLE[k](t);
      let n = (((t.data.style || {})[k] || 0) + 1) % L.length;
      if (k === 'bloom' && t.kind === 'flower' && n && alike(L[n].c, firstColour(t))) n = (n + 1) % L.length; // a tap that shows nothing is no answer
      return B('style-' + k, name, pic(NEXTPIC[k](STYLE[k](t)[n], t)), () => {
        restyle(kit, t, { [k]: n });
        kit.ding(2 + n);
      });
    };
    const b = kit.body(t),
      shroom = b && b.p && b.p.kind === 'shroom',
      bush = t.data.want === 'bush',
      palm = t.data.want === 'palm'; // only what can be seen on this one
    return [
      ...(shroom ? [] : [one('leaf', 'Other leaves')]),
      ...(palm ? [] : [one('bloom', 'Other blossoms')]),
      ...(shroom || bush ? [] : [one('bark', t.kind === 'flower' ? 'Another stem' : 'Another trunk')]),
      B('style-dice', 'A surprise', pic(DICE), () => {
        const S = {};
        for (const k in STYLE) {
          const L = STYLE[k](t),
            now = (t.data.style || {})[k] || 0,
            free = L.map((_, i) => i).filter((i) => i !== now && !(k === 'bloom' && t.kind === 'flower' && i && alike(L[i].c, firstColour(t))));
          S[k] = k === 'bloom' && palm ? 0 : free[(Math.random() * free.length) | 0];
        }
        restyle(kit, t, S);
        [3, 6, 9].forEach((n, i) => kit.ding(n, i * 0.07));
      }),
    ];
  };
const mode = (kit, t, m) => () => {
  kit.state.sel = t.id;
  kit.mode(m);
  kit.ding(5);
  if (m === 'pull')
    kit.ghost('pull', () => {
      if (g.grab) return [];
      const f = kit.frameOf(t);
      if (!f) return [];
      return Array.from({ length: 30 }, (_, i) => [f.x + f.w * 0.6 + i * 3.4, f.y - f.h * 0.3 - i * 1.6]);
    });
};
const seasonButton = (kit) => {
  const next = ((kit.state.season ?? 1) + 1) % 4;
  return B('season', ['Spring comes', 'Summer comes', 'Autumn comes', 'Winter comes'][next], seasonPic(next), () => {
    kit.state.season = next;
    if (g.place) g.place.setSeason(next);
    kit.play(next === 3 ? 'snow' : 'whoosh');
    [
      [2, 5, 9],
      [4, 7, 11],
      [7, 4, 2],
      [9, 7, 5],
    ][next].forEach((n, i) => kit.ding(n, i * 0.16, 0.08));
    kit.save();
    kit.say();
  });
};
// a phone lying down has no room for the season under the camera: there it stands in the row
const flatGlass = (kit) => kit.W > kit.H && kit.H < 720;
function buttons(kit) {
  const st = kit.stage,
    t = g && g.sel();
  if (st === 'pull')
    return [
      B(
        'unpull',
        'Undo',
        PIC.undo,
        () => {
          const q = g.sel(),
            b = kit.body(q);
          if (!b || !(q.data.log || []).length) {
            kit.ding(0, 0, 0.05);
            return;
          }
          q.data.log.pop();
          b.p.replay(q.data.log);
          kit.ding(1);
          kit.save();
          kit.say();
        },
        { off: !(t && (t.data.log || []).length) },
      ),
      B(
        'stop',
        'Done',
        PIC.check,
        () => {
          kit.mode('play');
          kit.ding(7);
        },
        { bg: '#1f9d57', gap: 1 },
      ),
    ];
  if (st === 'rain')
    return [
      B(
        'stop',
        'Done',
        PIC.check,
        () => {
          g.rain && g.rain.stop();
          kit.mode('play');
          kit.ding(7);
        },
        { bg: '#1f9d57' },
      ),
    ];
  if (st === 'grows' && t)
    return [
      ...styleButtons(kit, t),
      B('fruit', 'Draw its fruit', badge(t.parts.fruit ? kit.thumb(t.parts.fruit) : svgUrl(APPLEPIC), crayonMark), part(kit, t, 'fruit')),
      B(
        'blossom',
        'Draw its blossom',
        badge(t.parts.blossom ? kit.thumb(t.parts.blossom) : svgUrl(at(BLOOM, -12, -10, 1.5)), crayonMark),
        part(kit, t, 'blossom'),
      ),
      t.kind === 'flower'
        ? B('petal', 'Draw its petal', badge(t.parts.petal ? kit.thumb(t.parts.petal) : svgUrl(PETALPIC), crayonMark), part(kit, t, 'petal'))
        : B('leaf', 'Draw its leaf', badge(t.parts.leaf ? kit.thumb(t.parts.leaf) : svgUrl(LEAFPIC), crayonMark), part(kit, t, 'leaf')),
      B(
        'stop',
        'Done',
        PIC.check,
        () => {
          kit.mode('play');
          kit.ding(7);
        },
        { bg: '#1f9d57', gap: 1 },
      ),
    ];
  const some = g && g.plants().length,
    bare =
      some &&
      g
        .plants()
        .filter((q) => q.kind === 'tree')
        .reverse()
        .find((q) => !q.parts.fruit),
    list = [
      B('make-tree', 'Draw a tree', drawIt(TREE), start(kit, 'tree')),
      B('make-flower', 'Draw a flower', drawIt(FLOWER), start(kit, 'flower')),
      B('make-animal', 'Draw an animal', drawIt(PET), start(kit, 'animal')),
    ];
  if (some || (g && g.pets().length)) list.push(PLAY.playButton(kit));
  if (bare) list.push(B('make-fruit', 'Draw fruit for the tree', drawIt(APPLEPIC), part(kit, bare, 'fruit')));
  if (some)
    list.push(
      B('make-path', 'Draw a path or a pond', pic(PATHPIC), start(kit, 'path')),
      B('make-fly', 'Draw a butterfly', drawIt(FLYPIC), start(kit, 'fly')),
    );
  return [
    ...list,
    B('rain', 'Let it rain', pic(RAINPIC), () => {
      kit.mode('rain');
      kit.ding(3);
      cloudTo(kit, [kit.W * 0.5, kit.H * 0.3]);
      g.rain.last(3.4);
      kit.play('snow');
      kit.ghost('rain', () =>
        g.grab ? [] : Array.from({ length: 40 }, (_, i) => [kit.W * (0.3 + (0.4 * i) / 39), kit.H * (0.3 + 0.03 * Math.sin(i * 0.5))]),
      );
    }),
    ...(flatGlass(kit) ? [seasonButton(kit)] : []),
  ];
}
const svgUrl = (p) =>
    'data:image/svg+xml,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`,
    ),
  crayonMark = pic(crayon(24, 46, '#e8408a', 1.3), 46);
const tools = (t, kit) => [
  B('grows', 'What grows on it', pic(at(APPLEPIC, 0, 14, 0.55) + at(LEAFPIC, 22, 2, 0.52) + at(BLOOM, 16, 20, 0.66)), mode(kit, t, 'grows')),
  B('pull', 'Pull it into shape', pic(PULLPIC), mode(kit, t, 'pull')),
  ...(Math.hypot(kit.where(t)[0], (kit.where(t)[1] - 0.2) * 0.6) > 0.7
    ? [
        B('front', 'Bring it to the front', pic(FRONTPIC), () => {
          g.goals.set(t.id, [0, 0.3]);
          makeRoom(kit, t);
          kit.body(t)?.p.perk(1);
          kit.jump(t);
          kit.play('whoosh');
          [3, 5, 8].forEach((n, i) => kit.ding(n, i * 0.1));
        }),
      ]
    : []),
];

const petal = [
    [0, -0.75],
    [0.3, -0.3],
    [0.45, 0.3],
    [0.2, 0.75],
    [0, 0.62],
    [-0.2, 0.75],
    [-0.45, 0.3],
    [-0.3, -0.3],
    [0, -0.75],
  ],
  loop = (n, f) => Array.from({ length: n + 1 }, (_, i) => f((i / n) * Math.PI * 2));
const TREEDEMO = [
    [-0.1, -0.8],
    [-0.1, -0.2],
    [-0.55, -0.15],
    [-0.65, 0.25],
    [-0.35, 0.6],
    [0.05, 0.75],
    [0.4, 0.6],
    [0.68, 0.2],
    [0.5, -0.18],
    [0.1, -0.2],
    [0.12, -0.8],
  ],
  FLOWERDEMO = [
    ...loop(40, (a) => [Math.sin(a) * 0.34 * (1 + 0.25 * Math.cos(a * 5)), 0.4 - Math.cos(a) * 0.34 * (1 + 0.25 * Math.cos(a * 5))]),
    [0, -0.3],
    [0.02, -0.8],
  ],
  smoothLine = (P) => P.flatMap((p, i) => (i ? [0.25, 0.5, 0.75, 1].map((k) => [lerp(P[i - 1][0], p[0], k), lerp(P[i - 1][1], p[1], k)]) : [p]));
const PETDEMO = smoothLine([
  [-0.8, 0.15],
  [-0.75, 0.4],
  [-0.5, 0.5],
  [-0.42, 0.7],
  [-0.3, 0.5],
  [-0.25, 0.15],
  [0.45, 0.15],
  [0.75, 0.5],
  [0.8, 0.45],
  [0.6, 0],
  [0.58, -0.6],
  [0.42, -0.6],
  [0.4, -0.2],
  [0.3, -0.2],
  [0.28, -0.6],
  [0.12, -0.6],
  [0.1, -0.2],
  [-0.15, -0.2],
  [-0.18, -0.6],
  [-0.34, -0.6],
  [-0.36, -0.2],
  [-0.42, -0.6],
  [-0.56, -0.6],
  [-0.5, 0.05],
  [-0.8, 0.15],
]);
/** The painting table opens: a picked fruit or butterfly already has its first colours. */
const firstCoat = (table) => (art, kit) => {
  const j = kit.job;
  if (j && j.fresh && !j.had) firstPaint(art, table, jobOf(j, kit).data.want);
  return null; // then the kit puffs it up as always
};
/** A plant grows where it was drawn and as big as it was drawn, only never a dwarf. */
function whereDrawn(t, kit) {
  const P = g && g.paper,
    a = t.art;
  t.data.v = 2;
  if (!P || !a) return [0, 0.4];
  if (a.relief) {
    // what is drawn inside is no paint on a plant
    const x = a.tex.getContext('2d');
    x.fillStyle = firstColour(t);
    x.fillRect(0, 0, a.tex.width, a.tex.height);
    a.relief = null;
  }
  const f = a.frame,
    low = Math.min(...a.points.map((p) => p[1])),
    px = P.x + f.x * P.r,
    py = P.y - (f.y + low * f.s) * P.r,
    q = kit.inside(kit.floorAt([px, clamp(py, kit.H * 0.62, kit.H)]) || [0, 0.4]),
    d = kit.cam.position.distanceTo(new THREE.Vector3(q[0], 0, q[1])),
    unit = kit.H / (2 * Math.tan((kit.cam.fov * Math.PI) / 360) * d),
    flower = t.kind === 'flower';
  t.s = r3(clamp(((f.s * P.r) / unit) * (flower ? 0.72 : t.data.want === 'bush' ? 0.6 : kit.port ? 0.82 : 0.74), flower ? 0.7 : t.data.want === 'bush' ? 0.7 : 0.95, 1.7));
  return [r3(q[0]), r3(q[1])];
}
const plantKind = (base) => ({
  size: 1,
  spot: whereDrawn,
  min: 0.55,
  max: 2.4,
  make: makePlant,
  tools,
  parts: {
    body: picked({ ...helped(true), paint: false, base, finish: false, cloth: base === LEAFY ? 'rgba(110,200,80,.45)' : 'rgba(255,150,195,.45)', demo: smoothLine(base === LEAFY ? TREEDEMO : FLOWERDEMO) }),
    fruit: picked({ ...helped(), base: '#f2463c', demo: APPLE.filter((_, i) => i % 2 === 0).map(([a, b]) => [a * 0.7, b * 0.7]), finish: false, paper: '#fff8ec', model: firstCoat(FRUIT) }),
    blossom: { base: '#ffb0d2', demo: BLOSSOM.map(([a, b]) => [a * 0.8, b * 0.8]), finish: false, paper: '#fff6fb' },
    leaf: { base: '#6cc04a', demo: smoothLine(petal), finish: false, paper: '#f6fff0' },
    petal: { base: ROSY, demo: smoothLine(petal), finish: false, paper: '#fff6fb' },
  },
  made(t, job, kit) {
    const b9 = kit.body(t);
    if (job.part === 'body' && !job.id && b9 && b9.p) {
      // where it was drawn, or beside what stands there already
      const B = kit.bounds(),
        seek = () => placeNew(kit, t, b9, { like: [t.x, t.z], far: 0.4, side: 0.6, z0: -3.9, z1: B.z1, x1: B.x1 }),
        big = t.s;
      let best = { ...seek(), s: big };
      for (const k of [0.85, 0.72, 0.6]) {
        // no place where it is seen well: a little smaller than it was drawn it may find one
        if (best.bad < 0.25) break;
        t.s = r3(big * k);
        const q = seek();
        if (q.c + 8 * (1 - k) < best.c + 8 * (1 - best.s / big)) best = { ...q, s: t.s };
      }
      t.s = best.s;
      b9.root.scale.setScalar(t.s);
      const { x, z } = best;
      [t.x, t.z] = [x, z];
      b9.root.position.set(x, kit.ground(x, z), z);
    }
    if (job.part === 'fruit') t.data.fruitWant = (job.data && job.data.want) || undefined;
    // the child's own leaf or blossom takes the place of a chosen style
    const own = { leaf: 'leaf', blossom: 'bloom', petal: 'bloom' }[job.part];
    if (own && t.data.style && t.data.style[own]) {
      t.data.style = { ...t.data.style, [own]: 0 };
      kit.remake(t);
    }
    if (job.part === 'petal' || job.part === 'leaf') kit.body(t)?.p.perk(1);
    if (job.part !== 'body') {
      g.told = kit.now;
    }
    g.clearAt = 0.1;
  },
});

export const gardenWorld = makeWorld({
  id: 'garden',
  name: 'Garden',
  icon: (s = 86) =>
    pic(
      '<rect x="2" y="2" width="44" height="44" rx="12" fill="#9fdcff"/><circle cx="37" cy="11" r="5" fill="#ffd84a"/><path d="M2 34c14-7 30-7 44 0v0a12 12 0 0 1-12 ' +
        '12H14A12 12 0 0 1 2 34z" fill="#7cc852"/>' +
        at(TREE, 1, 1, 0.74) +
        at(PET, 25, 25, 0.42),
      s,
    ),
  colours: ['#7cc0ea', '#eef3dc', '#8abf4c'],
  cover: softCover('garden', ['#7cc0ea', '#eef3dc', '#8abf4c']),
  light: GARDENLIGHT,
  max: 30,
  music: 'calm',
  first: { kind: 'tree', twin: true, data: { v: 2, want: 'round' } },
  camera: (port, W, H) => {
    const a = W / H;
    return port
      ? { from: [0, 2.8, 12.6], at: [0, a < 0.5 ? 1.85 : a < 0.6 ? 1.3 : 1.38, 0], fov: a < 0.6 ? 38 : 34 }
      : { from: [0, 2.7, 11.4], at: [0, a > 1.8 ? 1.3 : 1.55, 0], fov: a > 1.8 ? 28 : 31 };
  },
  bounds: (port) => (port ? { x0: -1.6, x1: 1.6, z0: -4.8, z1: 1.2 } : { x0: -3.9, x1: 3.9, z0: -4.5, z1: 1.4 }),
  *place(kit) {
    if (!g) g = newGarden(kit);
    kit.garden = g;
    g.G = createShade();
    g.bags.clear();
    g.visitor = null;
    const P = yield* placeBit({ view: kit.view, G: g.G, calm: kit.calm, into: kit.world });
    g.place = P;
    yield;
    g.rain = createRain({ world: kit.world, place: P, calm: kit.calm });
    P.setSeason(kit.state.season ?? 1, false);
    aim(kit);
    g.clearAt = 0.01;
    P.thin(g.pace.slow > 0);
    listen(kit);
    return { ground: groundAt, step: (dt, now) => P.tick(now, dt), turn: () => aim(kit) };
  },
  start(kit) {
    if (!g) g = newGarden(kit);
    if (kit.stage === 'rain' || ((kit.stage === 'pull' || kit.stage === 'grows') && !g.sel())) kit.mode('play');
  },
  turned(port, kit) {
    if (g.place) aim(kit);
    g.goals.clear();
    spread(kit);
    g.clearAt = 0.1;
  },
  stop() {
    listeners.splice(0).forEach(([k, f]) => window.removeEventListener(k, f, { capture: true }));
    if (g && g.place) g.place.dispose();
    if (g && g.visitor) g.visitor.b.dispose();
    freeCreatures();
    g = null;
  },
  buttons,
  // upright the column on the right is the longer one
  left: (kit) => (kit.port ? [seasonButton(kit)] : []),
  right: (kit) => (kit.port || flatGlass(kit) ? [] : [seasonButton(kit)]),
  framed: ['play', 'chosen', 'pull', 'grows'],
  subject: () => g && g.sel(),
  samples(kit) {
    // one of everything, so that nothing has to wait for its shader later
    const p = createPlant(
      {
        strokes: [
          [
            [-1, 1],
            [0, 3],
            [1, 1],
            [-1, 1],
          ],
          [
            [0, 0],
            [0, 1.4],
          ],
        ],
        kind: 'tree',
      },
      g.G,
    );
    p.bear('fruit', APPLE, plainPicture('#f03a2e'));
    const f = createPlant(
        {
          strokes: [
            [
              [-1, 1],
              [0, 3],
              [1, 1],
              [-1, 1],
            ],
            [
              [0, 0],
              [0, 1.4],
            ],
          ],
          kind: 'flower',
        },
        g.G,
      ),
      art = kit.artFrom([
        [
          [-0.5, 0],
          [0, 0.5],
          [0.5, 0],
          [0, -0.5],
          [-0.5, 0],
        ],
      ]),
      t = { id: 'sample', art, x: 0, z: 0, s: 1, parts: { body: art }, data: {} };
    const water = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), g.place.waterMat),
      b = makeButterfly(t, kit, () => [0, 1, 0]),
      d = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 4, 3), new THREE.MeshBasicMaterial({ transparent: true, fog: false }), 1);
    return [p.group, f.group, water, b.root, d, ...creatureSamples()];
  },
  kinds: {
    tree: plantKind(LEAFY),
    flower: plantKind(ROSY),
    animal: {
      size: 0.62,
      min: 0.55,
      max: 1.9,
      parts: { body: picked({ ...helped(), base: '#ffc98a', demo: PETDEMO, twin: false, tidy: 0.08 }) },
      make: (t, kit) => makeAnimal(t, kit, g),
      tools: (t, kit) => [B('look', 'Make it your own', lookPic(pic, t), () => lookTray(kit, t, { creature: () => kit.body(t)?.c }))],
      made(t, job, kit) {
        const b = kit.body(t);
        if (b) {
          b.c.hold = true; // it shows itself in front before it walks off; the others make room
          b.fresh = 6;
          g.seatIn = 0;
          for (const q of g.pets()) if (q !== t && kit.body(q).c.go) kit.body(q).c.go = null;
          b.c.wish('stretch');
          b.c.wish('jump');
        }
      },
      spot: (t, kit) => {
        // the front row, where nobody can stand before it; there, where the fewest are behind it
        const eye = kit.port ? 12.6 : 11.4,
          z = kit.port ? 2.3 : 2.2,
          on = (x, y) => x / (eye - y),
          taken = [...g.pets().map((q) => [kit.where(q), 1]), ...g.plants().map((q) => [kit.where(q), 0.4])].filter(([q]) => q),
          b = kit.body(t),
          most = b && b.side ? b.side(z) : kit.port ? 1 : 2.6;
        let best = null;
        for (let i = -8; i <= 8; i++) {
          const x = (i / 8) * most;
          let d = -0.1 * Math.abs(x);
          for (const [q, w] of taken) d -= w * Math.max(0, 1 - Math.abs(on(x, z) - on(q[0], q[1])) * 9) * (q[1] > 0 ? 2 : 1);
          if (!best || d > best[1]) best = [x, d];
        }
        return [r3(best[0]), z];
      },
    },
    ...PLAY.playKinds(),
    path: {
      size: 1,
      min: 0.5,
      max: 2,
      can: { recolour: false },
      parts: {
        body: {
          on: 'scene',
          paint: false,
          demo: smoothLine([
            [-0.6, -0.75],
            [-0.1, -0.6],
            [0.25, -0.72],
            [0.6, -0.5],
          ]),
        },
      },
      pic: (t) => pathPicture(t.data),
      make: (t, kit) => {
        const d = t.data.pts
          ? t.data
          : {
              pts: [
                [
                  [0, 0],
                  [0.4, 0],
                ],
              ],
            };
        g.clearAt = 0.1;
        return kit.body && makePath(d, g.place, t);
      },
      made(t, job, kit) {
        const P = g.paper || kit.paper(),
          low = kit.H,
          back = kit.px(new THREE.Vector3(0, 0, -6.4))[1],
          pts = t.art.lines.map((l) =>
            l
              .map(([a, b]) => [P.x + a * P.r, P.y - b * P.r])
              .map((q) => kit.floorAt([q[0], clamp(q[1], back, low)]))
              .filter(Boolean),
          );
        const d = readPath(pts);
        t.data = { pts: d.pts, pond: d.pond };
        t.s = 1;
        const E = kit.inside(d.c);
        t.x = E[0];
        t.z = E[1];
        kit.remake(t);
        kit.play(d.pond ? 'rub' : 'step');
      },
    },
    fly: {
      spot: () => [r3((Math.random() - 0.5) * 1.2), 0.8],
      size: 0.5,
      min: 0.5,
      max: 2.2,
      parts: {
        body: picked({
          base: '#b9a4ff',
          demo: smoothLine(WINGLINE),
          model: firstCoat(WINGS),
          finish: false,
          ...helped(false, (x, P) => {
            x.strokeStyle = '#4a355055';
            x.lineWidth = P.r * 0.07;
            x.lineCap = 'round';
            x.beginPath();
            x.moveTo(P.x, P.y - P.r * 0.3);
            x.lineTo(P.x, P.y + P.r * 0.32);
            x.stroke();
            x.lineWidth = P.r * 0.02;
            x.beginPath();
            for (const s of [-1, 1]) {
              x.moveTo(P.x, P.y - P.r * 0.3);
              x.quadraticCurveTo(P.x + s * P.r * 0.06, P.y - P.r * 0.5, P.x + s * P.r * 0.16, P.y - P.r * 0.56);
            }
            x.stroke();
          }),
        }),
      },
      make: (t, kit) =>
        makeButterfly(t, kit, (R, night) => {
          const p = g.plants().filter((q) => kit.body(q) && !kit.body(q).p.growing);
          if (p.length && R() < 0.75) {
            const b = kit.body(p[(R() * p.length) | 0]),
              s = b.p.slots;
            if (s.length) {
              const q = s[(R() * s.length) | 0],
                [x, y] = b.p.place(q[0], q[1]),
                w = inGarden(b, x, y, q[2] + 0.25);
              const e = kit.port ? 0.8 : 3; // never under the buttons at the side
              return [clamp(w[0], -e, e), Math.min(w[1], 2.8), w[2] + 0.12];
            }
          }
          const x = (R() * 2 - 1) * (kit.port ? 0.8 : 3);
          return [x, night ? 0.5 : 0.9 + R() * 2.2, 0.2 + R()];
        }),
    },
  },
  step(dt, now, kit) {
    if (!g || !g.place) return;
    if (kit.stage === 'draw') g.paper = { ...kit.paper() };
    const S = g.place,
      winter = (kit.state.season ?? 1) === 3;
    g.night = clamp((0.3 - kit.t) * 4);
    g.pace.step(kit.view, kit.stage === 'draw', () => casters(kit));
    settle(kit, dt);
    if (g.clearAt > 0 && (g.clearAt -= dt) <= 0) {
      g.clearAt = 0;
      clearGrass(kit);
      if (g.lod) {
        g.lod = 0;
        const P = g
            .plants()
            .map((t) => kit.body(t))
            .filter(Boolean),
          sum = P.reduce((a, b) => a + b.p.leaves, 0);
        // a few thousand bundles of leaves are enough for the whole garden; behind the first tree and in a crowd they are simpler
        const cap = g.pace.slow > 1 ? 1500 : 3000,
          front = P.filter((b) => b.p.leaves).sort((a, b) => b.root.position.z - a.root.position.z)[0];
        P.forEach((b) =>
          b.p.lod(clamp(cap / Math.max(1, sum), 0.2, 1), g.pace.slow > 1 || (sum > 1600 && b !== front), P.length > 2 || g.pace.slow > 0),
        );
      }
    }
    const pets = g.pets(),
      B9 = kit.bounds();
    {
      const e = kit.port ? 0 : 0.45; // on a lying screen buttons stand at the side of the grass
      g.bounds.x0 = B9.x0 + e;
      g.bounds.x1 = B9.x1 - e;
      g.bounds.flare = kit.port ? 0.1 : 0.12;
    }
    g.bounds.z0 = -2.6;
    g.bounds.z1 = 1.9;
    {
      // what the glass shows at every depth, less the part of an animal that sticks out beyond its round body
      const w = Math.tan((kit.fov * Math.PI) / 360) * (kit.W / kit.H),
        eye = kit.cam.position.z;
      for (const t of pets) {
        const b = kit.body(t),
          o = b.half() - b.c.radius * 0.9,
          x = Math.max(b.half() * 0.6, Math.min(g.bounds.x1, w * (eye - g.bounds.z1) - o));
        // a new one stands a step before all the others and steps back into the row in its last second
        const z1 = g.bounds.z1 + (kit.port ? 0.45 : 0.35) * clamp(b.fresh);
        b.world.bounds = { ...g.bounds, z1, x0: -x, x1: x, flare: Math.min(g.bounds.flare, w) };
      }
    }
    if ((g.seatIn -= dt) < 0) {
      g.seatIn = 1.5;
      seats(kit);
    }
    for (const t of pets) kit.body(t).crowd(pets.length > 2 || g.pace.slow > 0, small(kit, pets.length), dt);
    g.others = pets.map((t) => kit.body(t).c);
    g.avoid = g
      .plants()
      .filter((t) => kit.body(t))
      .map((t) => {
        const [x, z] = kit.body(t).foot();
        return { x, z, r: 0.16 + 0.12 * t.s };
      });
    for (const t of kit.things)
      if (t.kind === 'path' && t.data.pond) g.avoid.push({ x: t.x, z: t.z, r: 0.8 * t.s * Math.max(...t.data.pts[0].map((p) => Math.hypot(...p))) });
    PLAY.playStep(dt, now, kit, g);
    for (const t of pets) {
      const b = kit.body(t);
      if (b.held9) b.carry(dt);
      if (b.busy > 0) b.busy -= dt;
    }
    if (g.showFruit > 0 && kit.stage === 'play' && (g.showFruit -= dt) <= 0) showFruit(kit);
    signs(kit, dt, now);
    let loose = null;
    for (const [id, G] of g.bags) {
      keepLying(kit, kit.find(id), G);
      G.step(dt, (n) => {
        if (n === 'bounce') kit.play('step');
      });
      for (const f of G.items)
        if (f.rest && !f.meal && f.eaten === undefined && (f.lie = (f.lie || 0) + dt) > 1.2) loose = f;
        else if (f.meal && f.eaten === undefined && f.rest && (f.lie = (f.lie || 0) + dt) > 16) {
          f.meal = 0;
          f.lie = 0;
        }
    }
    if (loose && g.night < 0.5) {
      const free = pets
        .filter((t) => {
          const b = kit.body(t);
          return b.busy <= 0 && !b.held9 && t !== kit.chosen;
        })
        .sort(
          (a, b) =>
            Math.hypot(kit.body(a).c.x - loose.x, kit.body(a).c.z - loose.z) - Math.hypot(kit.body(b).c.x - loose.x, kit.body(b).c.z - loose.z),
        )[0];
      if (free) feed(kit, free, loose, false);
    }
    if (g.rain) {
      // watering makes everything glad; afterwards, if the sun is up, there is a rainbow
      g.rain.step(dt, now, winter, (d) => {
        for (const t of g.plants()) {
          const b = kit.body(t);
          if (!b) continue;
          const [x] = b.foot();
          if (Math.abs(x - d.x) < b.half() + 0.2 && b.p.U.uPerk.value < 0.45) b.p.perk(0.5);
        }
        if (Math.random() < 0.12) kit.burst(d.x, groundAt(d.x, d.z) + 0.05, d.z, 2, 0.7, winter ? '#ffffff' : '#9adfff');
        if (Math.random() < 0.07) kit.ding(6 + ((Math.random() * 6) | 0), 0, 0.025);
      });
      const on = g.rain.raining;
      S.cover = on ? 1 : 0;
      if (on) {
        g.wet += dt;
        g.dry = 0;
      } else if (g.wet > 0 && (g.dry += dt) > 0.9) {
        if (g.wet > 1.6 && !winter && kit.t > 0.3) {
          g.rainbowTo = now + 15;
          [2, 4, 6, 8, 10].forEach((n, i) => kit.ding(n, i * 0.12, 0.07));
        }
        g.wet = 0;
      }
      S.rainbow = now < g.rainbowTo && kit.t > 0.3;
    }
  },
  touch(type, p, kit) {
    // the ground: animals come to where one taps
    if (kit.stage !== 'play' || type !== 'down') return false;
    const f = kit.floorAt(p),
      pets = g.pets();
    if (!f || !pets.length) return false;
    const q = kit.inside(f),
      t = pets
        .sort((a, b) => Math.hypot(kit.body(a).c.x - q[0], kit.body(a).c.z - q[1]) - Math.hypot(kit.body(b).c.x - q[0], kit.body(b).c.z - q[1]))
        .slice(0, 2);
    t.forEach((e, i) => kit.body(e).c.wish('come', { x: q[0] + (i ? 0.8 : 0), z: q[1] }));
    kit.burst(q[0], kit.ground(...q) + 0.1, q[1], 10, 1);
    kit.ding(5);
    return true;
  },
});
