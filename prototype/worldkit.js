/* WORLDKIT: everything a new world shares. A world only describes its place, its things and its buttons.

   export const gardenWorld = makeWorld({ id: 'garden', name: 'Garden', icon, ...WORLD });      // -> { id, name, icon, start(host, env) }

   WORLD (only `place` and `kinds` are needed)
     *place(kit)      builds ground and sky into kit.world; `yield` often (every ~5 ms of work). May run again after lost graphics or an error,
                      so keep nothing outside. Returns { tod(t) 0 night .5 dusk 1 day, turn(port) screen turned, step(dt, now), ground(x, z) -> y }, all optional.
     camera(port, W, H) -> { from: [x,y,z], at: [x,y,z], fov }         default: from [0, 3, 11] at [0, 1.6, 0]
     bounds(port)     -> { x0, x1, z0, z1 } where things may stand     default: x -3.4..3.4 (upright -1.6..1.6), z -1.6..2.4
     light            overrides of LIGHT in worldkit-view.js; never add or remove lamps later (every shader would be built again)
     cover(ctx, W, H, t)   soft picture of the place shown until the first complete frame       default: `colours: [sky, horizon, ground]`
     first            the job (see begin) an empty world opens with; no job: the world opens in 'play'
     buttons(kit)     -> list for the row; asked again after kit.say(). kit.stage is 'play' or your own mode.
     left(kit), right(kit) -> more buttons for the side columns (at most 1 each)
     kinds: { name: KIND }
     start(kit) things are loaded | ready(kit) the place is visible | step(dt, now, kit) every frame | time(t, kit) while the light changes
     stop(kit)        the world is left; its things are already disposed | turned(port, kit) after a turn of the screen | music: 'calm' | 'night'
     touch(type, p, kit)   'down' | 'move' | 'up' on empty ground (p = [x, y] logical px); return true if you used it
     rest(kit)         the place stands still from now on: the door or the photo card is before it
     hands(type, id, p, kit) 'down' | 'move' | 'up' | 'cancel' of every finger, several at once; true at 'down' keeps that finger from the kit
     framed           modes in which the kit moves the whole picture clear of its buttons, default ['play', 'chosen']; false: the world looks after it itself
     subject(kit)     -> thing that has to be seen whole in the world's own framed modes
     samples(kit)     -> [Object3D] with every material that appears later, built quietly beforehand
     drop(thing, p, kit)   a carried thing is let go; return true if you used it (e.g. fruit fed to an animal)
     voice: true      the grown-ups' panel gets the switch for recording voices (voice.js); default false. kit.askVoice(then) asks for it on a card
     face: true       and the one for the magic mirror (face.js); kit.askFace(then) asks a grown-up for it on a card
     bare(kit)         true: no time of day and no photo now (the magic mirror shows the child itself: that must never get on a card)
     demo: true       ghost finger draws the outline the first time (default true)
     max              most things at once, default 24        day    time of day on the first start, 0..1, default 1
   BUTTON  { id, name (English, needs a German word), pic (svg/html, about 86 px; PIC, pic, at, crayon, badge, brush help), tap(), bg, on, big, gap, off }

   KIND
     make(thing, kit) -> BODY     default: the puffed drawing, standing on the ground
     parts: { body: PART, horn: PART, ... }   default { body: {} }       after(thing, job, kit) -> next job, or nothing
     can: { recolour, redraw, size, move, bin }  default all true         tools(thing, kit) -> more buttons while it is chosen
     size: 1          world units from the middle to the edge of the drawing at thing.s = 1        min, max: limits of thing.s (.35, 2.6)
     made(thing, job, kit) after it was finished                                  spot(thing, kit) -> [x, z]
   PART (how one drawing is asked for)
     on: 'paper' | 'scene' (draw straight into the place; the thing grows where it was drawn)      paint: false skips the painting table
     paper: colour of the sheet, base: first colour of the thing, under(ctx, P, job, kit) draws a guide on the paper; P = { x, y, r } logical px
     demo: [[x, y], ...] path for the ghost finger in paper units (-1..1, y up)      tidy: 0..1 (default .12)      finish, photo, pattern: false hides that button
     model(art, kit) -> Group with userData.body = Mesh, its uv = x / 2.3 + .5, y / 2.3 + .5: what is painted on. Default kit.puffed(art)
   BODY    { root: Object3D (kit sets position on make/drop and scale always), step(dt, now), tap(p), held(true|false), resized(s), change(part) -> true if it took
             the new drawing itself, dispose(), centre() -> Vector3, grows: true if it animates its own birth }. A walking body just moves its root.
   THING   { id, kind, x, z, s, parts: { body: ART }, data: {} }   data is yours (plain JSON).  thing.art = thing.parts.body
   ART     { points: closed outline -1..1 y up, relief, lines: strokes in paper units, frame: { x, y, s } paper = frame + points * s, tex: 512 px canvas, finish }

   KIT
     data    things, state (your own JSON, saved), t (time of day now), calm, port, W, H, stage, now, ready, chosen, bin, THREE, three: world, stuff, cam, scene, renderer
     making  begin({ kind, part, id, data, redraw }): draw -> paint -> thing. id: change that thing. | recolour(thing, part) | add(kind, { art|parts, x, z, s, data })
     things  choose(thing|null), remove(thing), bringBack(), resize(thing, s), body(thing), remake(thing), at(p) -> thing, near(x, z, r) -> things, spot() -> [x, z]
     drawing artFrom(strokes, opt), puffed(art, { size, thick, fine, finish }), standing(art, size) -> { root, body }, skin(art) -> texture, thumb(art) -> url, hero(mat)
     places  px(Vector3) -> [x, y], ground(x, z), floorAt(p) -> [x, z] | null, plane(p, z) -> [x, y, z], ray(p) -> Raycaster
     show    say() redraw the buttons, mode(name) your own mode ('play' leaves it), tray(list|null) row with a way back, burst(x, y, z, n, power, colour)
             ghost(key, points | () => points): the finger shows it once, ever; points in logical px
     sound   soft(true|false) the music steps back while a voice is recorded or heard, ding(0..11, delay, volume), play(name): draw paint rub puff hang snow boom whoosh unwrap surprise shutter giggle squeak step open close applause grow
     keep    save(ms = 800), env, prewarm([Object3D])

   EXAMPLE: see stub-world.js, a complete small world.                                                                                                             */
import * as THREE from 'three';
import SOUNDS from './sound-helper.txt';
import { createSound } from './sound.js';
import { COLORS } from './ui.js';
import { t as tr, lang } from './words.js';
import { SHAPES, bodyFromStrokes, keepCorners, tidyShape, puffGeometry } from './lab.js';
import { readInside, reliefGeometry, inkRelief, unink, rainbowOver, hasHoles, flip, cutPath, shadeLines, rimLines } from './relief.js';
import { finishToy, disposeToy } from './finish.js';
import { blobTexture, decal, clamp, lerp } from './look-kit.js';
import { openCard, composeCard } from './card.js';
import { learnPart, learnWire } from './learn-ui.js';
import { privacyPart } from './privacy.js';
import { getHelp, setHelp, amount, LITTLE, toSlide, fromSlide } from './help.js';
import { faceCan, faceOn, faceSwitch } from './face.js';
import { voiceOn, voiceSwitch, voiceForget, voiceSome } from './voice.js';
import { createView } from './worldkit-view.js';
import { createScreen, PIC, PATTERNS, badge, brush as brushPic, sizer, hand, paintRow } from './worldkit-ui.js';
export { PIC, pic, at, crayon, badge, brush, sizer, shapeCss, hand } from './worldkit-ui.js';
export { LIGHT } from './worldkit-view.js';
export { COLORS, SHAPES, THREE, clamp, lerp };

const TAU = Math.PI * 2,
  RAIN = 11,
  GLIT = 12,
  K512 = 512 / 2.3;
const smooth = (t) => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  },
  back = (t) => {
    t = clamp(t);
    return 1 + 2.9 * (t - 1) ** 3 + 1.9 * (t - 1) ** 2;
  };
const el = (w, h = w) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  },
  hue = (k) => `hsl(${Math.round((k % 1) * 360)}, 90%, 58%)`;
const r3 = (v) => +(+v).toFixed(3),
  r3s = (l) => l.map((p) => p.map(r3)),
  limit = (p, ms, or) => Promise.race([p, new Promise((r) => setTimeout(() => r(or), ms))]);
const picture = (url, n) =>
  limit(
    new Promise((r) => {
      const i = new Image();
      i.onload = () => {
        const c = el(n);
        c.getContext('2d').drawImage(i, 0, 0, n, n);
        r(c);
      };
      i.onerror = () => r(null);
      i.src = url;
    }),
    5000,
    null,
  );
const blank = (col) => {
  const c = el(512),
    g = c.getContext('2d');
  g.fillStyle = col;
  g.fillRect(0, 0, 512, 512);
  return c;
};
const dark = (c) => {
  const v = parseInt(c.slice(1), 16) || 0;
  return (v >> 16) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11 < 70;
};

// What the lines become is worked out when the finger goes up (foresee) and asked for again when the tick is tapped: the last answer is kept.
let lastBody = null;
function bodyOf(S, fine = 0) {
  let k = S.length + fine * 0.37;
  for (const s of S) for (const p of s) k = (k * 1.000123 + p[0] * 7.13 + p[1] * 3.71) % 1e9;
  const n = S.reduce((a, s) => a + s.length, 0);
  if (!lastBody || lastBody.k !== k || lastBody.n !== n) lastBody = { k, n, B: bodyFromStrokes(S.map((s) => s.map(([x, y]) => [x * 300, y * 300])), fine) };
  const B = lastBody.B;
  return { ...B, points: B.points.map((p) => p.slice()), inside: B.inside.map((l) => l.slice()) };
}
/** strokes: [[[x, y], ...], ...] in paper units, y up. Whatever was drawn becomes one body with that outline. */
export function artFrom(strokes, { tidy = 0.12, fine = 0, neat = null, mend = null, plain = false, base = '#fffdf6', finish = 'glass', was = null } = {}) {
  strokes = strokes.filter((s) => s.length);
  const n = strokes.reduce((a, s) => a + s.length, 0),
    k = Math.max(1, Math.ceil(n / 1600)); // a very long scribble keeps its form with fewer points
  const S = strokes.map((s) => s.filter((_, i) => i % k === 0 || i === s.length - 1)),
    tex = blank(base),
    g = tex.getContext('2d');
  let points = SHAPES.blob,
    frame = { x: 0, y: 0, s: 0.7 },
    relief = null;
  try {
    if (S.length) {
      if (plain) fine = 0; // along the dots the line itself is the outline
      const B = bodyOf(mend ? mend(S) : S, fine),
        f = B.fit;
      if (plain) B.inside = B.inside.slice(0, B.own); // along a dotted shape a line beside the edge is no decoration
      const q = 1 / (f.k * 300),
        at = { x: r3(-f.x * q), y: r3(-f.y * q), s: r3(q) };
      points = neat ? neat(B.points, tidy, at) : tidyShape(B.points, tidy);
      points = r3s(fine > 0 && points.length > 5 ? keepCorners(points, B.points) : points);
      if (!(points.length > 5) || points.flat().some((v) => !Number.isFinite(v))) throw Error('outline');
      frame = at;
      if (B.inside.length) relief = readInside(B.inside, B.own, points, false) || null;
    }
  } catch (e) {
    points = SHAPES.blob;
    relief = null;
    if (S.length) frame = { x: r3(S[0][0][0]), y: r3(S[0][0][1]), s: 0.3 };
  } // still something alive
  if (was) {
    let old = was.tex;
    if (was.relief) {
      // what was drawn inside is drawn again below, or the child has taken it away
      old = el(512);
      old.getContext('2d').drawImage(was.tex, 0, 0);
      unink(old, was.relief);
    }
    // the old paint stays where it was on the paper
    const o = was.frame,
      m = o.s / frame.s;
    g.save();
    g.translate(256 + ((o.x - frame.x) / frame.s) * K512, 256 - ((o.y - frame.y) / frame.s) * K512);
    g.scale(m, m);
    g.beginPath();
    was.points.forEach(([a, b]) => g.lineTo(a * K512, -b * K512));
    g.closePath();
    g.clip();
    g.drawImage(old, -256, -256);
    g.restore();
    if (was.relief && was.relief.up && hasHoles(relief)) relief = flip(relief);
  }
  if (relief) inkRelief(g, relief, '#1b2a63');
  return { points, relief, lines: S.map(r3s), frame, tex, finish: was ? was.finish : finish };
}
/** For grown-ups: a shaky drawing (dotted) and what it becomes. shape = { lines: [stroke, ...], part, color } */
/** Only the outline, in paper units: what the lines on the paper would become now. */
export function outlineOf(strokes, { tidy = 0.12, fine = 0, neat = null, mend = null, plain = false } = {}) {
  if (plain) fine = 0;
  const S = strokes.filter((s) => s.length),
    B = bodyOf(mend ? mend(S) : S, fine),
    f = B.fit,
    q = 1 / (f.k * 300),
    at = { x: -f.x * q, y: -f.y * q, s: q };
  const o = neat ? neat(B.points, tidy, at) : tidyShape(B.points, tidy);
  return (fine > 0 && o.length > 5 ? keepCorners(o, B.points) : o).map(([x, y]) => [at.x + x * q, at.y + y * q]);
}
export function helpPicture(c, list, t) {
  const x = c.getContext('2d'),
    w = c.width,
    h = c.height,
    L = list || [
      { lines: [SHAPES.cat.concat([SHAPES.cat[0]])], color: '#f2a65a' },
      { lines: [SHAPES.blob], color: '#6cc04a' },
    ];
  x.clearRect(0, 0, w, h);
  x.lineJoin = x.lineCap = 'round';
  L.forEach((q, i) => {
    const P = q.part || {},
      a = artFrom(q.lines, { tidy: amount(t, P.tidy, P.neat ? 1 : 0.5), neat: P.neat }),
      R = h * 0.44,
      X = (v) => (w * (i + 0.5)) / L.length + v * R,
      Y = (v) => h / 2 - v * R,
      k = 1 / a.frame.s;
    x.fillStyle = q.color;
    x.beginPath();
    a.points.forEach(([p, r]) => x.lineTo(X(p), Y(r)));
    x.fill();
    x.strokeStyle = '#1b2a63';
    x.lineWidth = 4;
    x.setLineDash([3, 9]);
    for (const s of q.lines) {
      x.beginPath();
      s.forEach(([p, r]) => x.lineTo(X((p - a.frame.x) * k), Y((r - a.frame.y) * k)));
      x.stroke();
    }
    x.setLineDash([]);
  });
}
export function thumb(art, n = 160) {
  if (art.thumb && n === 160) return art.thumb;
  const c = el(n),
    x = c.getContext('2d'),
    p = (a) => [(a[0] / 2.3 + 0.5) * n, (0.5 - a[1] / 2.3) * n];
  x.lineJoin = 'round';
  x.beginPath();
  art.points.forEach((a, i) => (i ? x.lineTo(...p(a)) : x.moveTo(...p(a))));
  x.closePath();
  cutPath(x, art.relief, p);
  for (const [c, w] of [
    ['#8fa0cc', n / 9],
    ['#fff', n / 14],
  ]) {
    x.strokeStyle = c; // the outer line keeps white things visible on white buttons
    x.lineWidth = w;
    x.stroke();
  }
  x.save();
  x.clip('evenodd');
  x.drawImage(art.tex, 0, 0, n, n);
  shadeLines(x, art.relief, p, n / 30);
  const g = x.createRadialGradient(n * 0.35, n * 0.29, n * 0.04, n / 2, n * 0.52, n * 0.55);
  g.addColorStop(0, 'rgba(255,255,255,.35)');
  g.addColorStop(0.5, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(30,20,60,.22)');
  x.fillStyle = g;
  x.fillRect(0, 0, n, n);
  x.restore();
  rimLines(x, art.relief, p, n / 40);
  const u = c.toDataURL();
  if (n === 160) art.thumb = u;
  return u;
}
const num = Number.isFinite,
  isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o),
  dots = (l) => Array.isArray(l) && l.every((p) => Array.isArray(p) && num(p[0]) && num(p[1])),
  linesOf = (l) => (Array.isArray(l) ? l.filter((s) => dots(s) && s.length) : []);
const small = (a) => {
  const see = a.more && a.more.clear, // a see-through picture has to stay so
    n = see ? 384 : 320,
    c = el(n);
  c.getContext('2d').drawImage(a.tex, 0, 0, n, n);
  return [see, c];
};
const packing = new WeakMap();
/** Packs a picture for the save beside the game instead of in the middle of it. True: it is still being packed. */
function packSoon(a) {
  if (a.url || !a.tex || typeof a.tex.toBlob !== 'function') return false;
  if (packing.has(a)) return true;
  const [see, c] = small(a),
    me = {};
  packing.set(a, me);
  const end = (url) => {
    if (packing.get(a) !== me) return; // painted on since
    packing.delete(a);
    if (url && !a.url) a.url = url;
  };
  c.toBlob(
    (b) => {
      if (!b) return end();
      const f = new FileReader();
      f.onload = () => end(f.result);
      f.onerror = () => end();
      f.readAsDataURL(b);
    },
    see ? 'image/png' : 'image/jpeg',
    0.84,
  );
  return true;
}
const packArt = (a) => {
  if (!a.url) {
    const [see, c] = small(a);
    a.url = see ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.84);
  }
  return { p: a.points, r: a.relief || undefined, l: a.lines, f: a.frame, t: a.url, n: a.finish, ...a.more };
};
const okArt = (a) => isObj(a) && dots(a.p) && a.p.length > 2;
// `more`: what a later version wrote and this one does not know. A picture that cannot be read keeps its text, so nothing of it is thrown away.
const openArt = async ({ p, r, l, f, t, n, ...more }) => ({
  points: p,
  relief: r || null,
  lines: linesOf(l),
  frame: isObj(f) && num(f.x) && num(f.y) && f.s > 0 ? f : { x: 0, y: 0, s: 0.7 },
  tex: (typeof t === 'string' && t && (await picture(t, 512))) || (more.clear ? el(512) : blank('#ffd23d')),
  url: typeof t === 'string' ? t : null,
  finish: typeof n === 'string' ? n : 'glass',
  more,
});

export function makeWorld(def) {
  return { id: def.id, name: def.name, icon: def.icon, start: (host, env = {}) => run(def, host, env) };
}

function run(def, host, env) {
  const KINDS = def.kinds || {},
    KEY = `world-${def.id}-v1`,
    calm = env.calm ?? matchMedia('(prefers-reduced-motion: reduce)').matches,
    max = def.max || 24;
  let V = null,
    W = 1194,
    H = 834,
    K = 1,
    dpr = Math.min(2, window.devicePixelRatio || 1),
    dead = false,
    raf = 0,
    now = 0,
    last = 0,
    stage = 'play',
    place = null,
    making = null,
    tries = 0,
    lost = 0,
    loaded = false,
    shown = false;
  let things = [],
    bin = [],
    cards = [],
    state = {},
    seen = {},
    notes = {},
    tGoal = def.day ?? 1,
    tNow = tGoal,
    chosen = null,
    job = null,
    work = null,
    strokes = [],
    down = null,
    idle = 0,
    saveAt = 0,
    panel = null,
    tray = null,
    over = null;
  let pen = 0,
    tool = 'thick',
    open9 = null,
    ghost = null,
    help = getHelp(),
    helpWas = help.tidy,
    used = 0,
    port = false,
    wipe = 0,
    seq = 0,
    sparkAt = 0,
    muteTo = 0,
    lastRow = '';
  const bodies = new Map(),
    ills = [],
    ill = (e) => {
      const t = String((e && e.message) || e).slice(0, 90);
      if (ills.length < 8 && !ills.includes(t)) ills.push(t);
      if (env.health) env.health(def.id + ': ' + t);
    };
  const S = env.sound || { on: true, set() {} },
    snd = createSound({ helper: SOUNDS });
  let sound = S.on !== false;
  snd.setOn(sound);
  const ding = (i, when, vol, long) => snd.ding(i, when, vol, long),
    play = (n, o) => snd.play(n, o);
  const ui = createScreen(host, { photo, say: (tap) => (tap && ding(4), say()) }),
    { root, ink } = ui,
    x = ink.getContext('2d');
  let asleep = !!env.hidden, // nobody sees this world: it is being got ready, or it rests (worlds.js)
    met = !asleep, // the child has been here
    late = null;
  const kindOf = (t) => KINDS[t.kind] || {},
    partOf = (j) => ((KINDS[j.kind] || {}).parts || {})[j.part || 'body'] || {},
    canOf = (t) => ({ recolour: true, redraw: true, size: true, move: true, bin: true, ...kindOf(t).can }),
    find = (id) => things.find((t) => t.id === id);
  const world = new THREE.Group(),
    stuff = new THREE.Group(),
    table = new THREE.Group(),
    v9 = new THREE.Vector3(),
    v8 = new THREE.Vector3();
  world.name = 'world';
  stuff.name = 'stuff';

  // ---- places on the glass (logical px) and in the world
  const pos = (e) => {
      const b = root.getBoundingClientRect();
      return [((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * H];
    },
    ndc = ([a, b]) => new THREE.Vector2((a / W) * 2 - 1, 1 - (b / H) * 2);
  const px = (v) => {
      v9.copy(v).project(V.cam);
      return [((v9.x + 1) / 2) * W, ((1 - v9.y) / 2) * H];
    },
    caster = new THREE.Raycaster(),
    ray = (p) => {
      caster.setFromCamera(ndc(p), V.cam);
      return caster;
    };
  const ground = (a, b) => (place && place.ground ? place.ground(a, b) : 0) || 0;
  const plane = (p, z = 0) => {
    const r = ray(p).ray,
      t = (z - r.origin.z) / r.direction.z;
    return [r.origin.x + r.direction.x * t, r.origin.y + r.direction.y * t, z];
  };
  const floorAt = (p) => {
    const r = ray(p).ray;
    let y = 0,
      a = null;
    for (let i = 0; i < 4; i++) {
      const t = (y - r.origin.y) / r.direction.y;
      if (!(t > 0 && t < 90)) return null;
      a = [r.origin.x + r.direction.x * t, r.origin.z + r.direction.z * t];
      y = ground(...a);
    }
    return a;
  };
  const bounds = (up = port) => (def.bounds ? def.bounds(up) : up ? { x0: -1.6, x1: 1.6, z0: -1.4, z1: 1.8 } : { x0: -3.4, x1: 3.4, z0: -1.6, z1: 2.4 });
  const inside = ([a, b]) => {
    const B = bounds();
    return [clamp(a, B.x0, B.x1), clamp(b, B.z0, B.z1)];
  };
  function spot(me) {
    // the roomiest free place, rather in front and in the middle
    const B = bounds();
    let best = [0, 0],
      bs = -1e9;
    for (let i = 0; i < 40; i++) {
      const a = lerp(B.x0, B.x1, 0.08 + 0.84 * Math.random()),
        b = lerp(B.z0, B.z1, 0.1 + 0.8 * Math.random());
      let d = 2.4,
        hidden = 0;
      for (const t of things)
        if (t !== me) {
          const q = where(t),
            f = shown && frameOf(t);
          d = Math.min(d, Math.hypot(q[0] - a, (q[1] - b) * 1.3));
          if (f) hidden += clamp(1 - Math.abs(px(v8.set(a, 0.4, b))[0] - f.x) / (f.w + 50)); // beside the others on the glass, not behind them
        }
      const s = d - hidden * 2.5 - (Math.abs(a - (B.x0 + B.x1) / 2) / (B.x1 - B.x0)) * 0.7;
      if (s > bs) {
        bs = s;
        best = [a, b];
      }
    }
    return best.map(r3);
  }

  // ---- fit any screen: a roomy logical size, scaled to the glass (as in Christmas)
  function layout() {
    const w = Math.max(280, host.clientWidth),
      h = Math.max(280, host.clientHeight);
    K =
      w > h ? Math.max(Math.min(w / 1194, h / 700, 1.5), Math.min(0.72, w / 1040, h / 540)) : Math.max(Math.min(w / 600, h / 800, 1.4), Math.min(0.8, w / 520, h / 800));
    W = Math.round(w / K);
    H = Math.round(h / K);
    port = H > W;
    ui.size(W, H, K);
    ui.notch(env.notch ? env.notch() : [0, 0, 0, 0], K);
    const d = Math.min(2, (window.devicePixelRatio || 1) * K);
    ink.width = W * d;
    ink.height = H * d;
    x.setTransform(d, 0, 0, d, 0, 0);
    if (!shown) paintCover();
  }
  const paper = () => {
    const T = port ? 122 : 12,
      f = Math.max(T + 200, (stage === 'draw' && partOf(job).on === 'scene' ? H : ui.footTop()) - 20),
      r = Math.min((f - T) * 0.48, W * 0.46, 330);
    const P = { x: W / 2, y: T + (f - T) / 2, r },
      F = stage === 'draw' && partOf(job).focus && partOf(job).focus(job, kit); // [x, y, half height]: this part of the paper is looked at closely
    return F ? { x: P.x - (F[0] * r) / F[2], y: P.y + (F[1] * r) / F[2], r: r / F[2] } : P;
  };
  const toGlass = ([a, b], P = paper()) => [P.x + a * P.r, P.y - b * P.r],
    toPaper = ([a, b], P = paper()) => [(a - P.x) / P.r, (P.y - b) / P.r];
  function setCam() {
    const C = def.camera ? def.camera(port, W, H) : { from: [0, 3, port ? 13 : 11], at: [0, port ? 1.9 : 1.5, 0] };
    fov9 = C.fov || (port ? 38 : 32);
    V.cam.fov = fov9;
    V.cam.position.set(...C.from);
    V.cam.lookAt(...C.at);
    V.cam.updateProjectionMatrix();
    V.cam.updateMatrixWorld(true);
    if (FRAMED) showView();
  }

  // ---- the free part of the glass. The camera stays where the world has put it; the whole picture is only moved aside and made a little smaller,
  // so that what a child can touch lies between the buttons that are really there. Nothing is moved in the place itself.
  const FRAMED = def.framed === false ? null : def.framed || ['play', 'chosen'],
    view9 = { z: 1, x: 0, y: 0, vz: 0, vx: 0, vy: 0 }; // share of the size, and logical px to the right and down
  let fov9 = 32,
    goal9 = { z: 1, x: 0, y: 0 },
    key9 = '',
    lookAt9 = 0,
    long9 = 0;
  function showView() {
    const c = V.cam,
      v = view9;
    if (c.view && c.view.enabled && c.view.width !== W && c.view.width !== c.view.w9) return; // somebody else shows a part of the picture (store/page.js)
    c.fov = (Math.atan(Math.tan((fov9 * Math.PI) / 360) / v.z) * 360) / Math.PI;
    c.setViewOffset(W, H, -v.x, -v.y, W, H); // brings the projection up to date too
    c.view.w9 = W;
  }
  /** At once back to the picture as the world means it, for whoever takes the camera over. */
  function plainView() {
    Object.assign(view9, { z: 1, x: 0, y: 0, vz: 0, vx: 0, vy: 0 });
    goal9 = { z: 1, x: 0, y: 0 };
    key9 = '';
    if (V) showView();
  }
  const boxesNow = () =>
    [...ui.taps.keys(), 'time', 'full']
      .map((k) => ui.rect(k))
      .filter((r) => r && !r.off && r.w)
      .map((r) => [r.x - 4, r.y - 4, r.x + r.w + 4, r.y + r.h + 4]);
  /** How much of a box on the glass (middle, half sizes) lies under buttons or outside, 0..1. */
  function coverer(B) {
    const C = 12,
      n = Math.ceil(W / C),
      m = Math.ceil(H / C),
      S = new Float32Array((n + 1) * (m + 1));
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const a = (i + 0.5) * C,
          b = (j + 0.5) * C,
          on = B.some((r) => a > r[0] && a < r[2] && b > r[1] && b < r[3]) ? 1 : 0;
        S[(j + 1) * (n + 1) + i + 1] = on + S[j * (n + 1) + i + 1] + S[(j + 1) * (n + 1) + i] - S[j * (n + 1) + i];
      }
    return (X, Y, w, h) => {
      const x0 = clamp(Math.round((X - w) / C), 0, n),
        x1 = clamp(Math.round((X + w) / C), 0, n),
        y0 = clamp(Math.round((Y - h) / C), 0, m),
        y1 = clamp(Math.round((Y + h) / C), 0, m),
        all = Math.max(1, ((4 * w * h) / (C * C))),
        in9 = (x1 - x0) * (y1 - y0),
        q = S[y1 * (n + 1) + x1] - S[y0 * (n + 1) + x1] - S[y1 * (n + 1) + x0] + S[y0 * (n + 1) + x0];
      return clamp(1 - (in9 - q) / all);
    };
  }
  /** What a move of the picture costs: things that stay hidden, and the move itself. from: rather stay near this one. */
  const coster = (B, L, from) => {
    const hid = coverer(B);
    return (z, x, y) => {
      let c = (from ? 1.2 : 2.2) * (1 - z) + (from ? 0.0012 * Math.hypot(x - from.x, y - from.y) + 0.0006 * Math.hypot(x, y) : 0.0014 * Math.hypot(x, y));
      for (const q of L) {
        const a = hid(W / 2 + (q.x - W / 2) * z + x, H / 2 + (q.y - H / 2) * z + y, q.w * z, q.h * z);
        c += q.k * (a + 3 * Math.max(0, a - 0.12));
      }
      return c;
    };
  };
  function bestOf(cost) {
    const home = [cost(1, 0, 0), 1, 0, 0];
    let best = home;
    const D = Math.max(18, W / 24);
    for (const z of [1, 0.95, 0.9, 0.85, 0.8, 0.76])
      for (let i = -3; i <= 3; i++)
        for (let j = -9; j <= 9; j++) {
          const s = cost(z, i * D, j * D);
          if (s < best[0]) best = [s, z, i * D, j * D];
        }
    return home[0] - best[0] > 0.12 ? best : home; // for a trifle nothing moves
  }
  /** For a world with a camera of its own: L = boxes on the glass { x, y, w, h (half), k: weight }, more = other places that are taken.
      Answers how the picture had to be changed about the middle of the glass: { z: size, x, y: to the right and down }. */
  function clearView(L, more = []) {
    const [, z, x, y] = bestOf(coster([...boxesNow(), ...more], L, null));
    return { z, x, y };
  }
  const subject = () => (stage === 'play' ? null : (stage === 'chosen' && chosen) || (def.subject && guard(() => def.subject(kit))) || null);
  let was9 = null;
  /** What it is about is still on its way (a friend comes close): the picture waits for it, a second at most. */
  function strolls() {
    const t = subject(),
      f = t && frameOf(t),
      a = f && [(f.x - view9.x) / view9.z, (f.y - view9.y) / view9.z, t.id],
      o = was9;
    was9 = a && { a, n: o && o.a[2] === t.id ? o.n + 1 : 0 };
    if (!a || !o || o.a[2] !== t.id) return !!a;
    if (was9.n < 60 && Math.hypot(a[0] - o.a[0], a[1] - o.a[1]) > 1.5) return true;
    was9 = null;
    return false;
  }
  function lookFor() {
    const v = view9,
      me = subject(),
      B = boxesNow(),
      key = [stage, me && me.id, things.length, W, H, ...B.map((r) => r.map(Math.round))].join(),
      fresh = key !== key9;
    if (!B.length) return;
    const L = [];
    for (const t of things) {
      const f = frameOf(t);
      if (!f || !(f.w > 0) || !bodies.get(t.id).root.visible) continue;
      // as it lies in the picture that is not moved
      const q = { x: W / 2 + (f.x - v.x - W / 2) / v.z, y: H / 2 + (f.y - v.y - H / 2) / v.z, w: f.w / v.z, h: f.h / v.z, k: t.kind === 'path' ? 0.1 : 1 };
      if (me) q.k = t === me ? 9 : q.k * 0.12;
      if (t === me && canOf(t).size) L.push({ ...q, w: q.w + 40, h: q.h + 40, k: 2 }); // its handle
      L.push(q);
    }
    const cost = coster(B, L, me ? goal9 : null),
      [bs, ...best] = bestOf(cost);
    // Somebody who only walks past a button moves no picture: it follows when the buttons change, or when something stays hidden for a while.
    const now9 = cost(goal9.z, goal9.x, goal9.y);
    long9 = !fresh && now9 - bs > (me ? 0.7 : 0.4) ? long9 + 1 : 0;
    if (fresh ? now9 - bs > 0.04 || !me : long9 > 1) {
      goal9 = { z: best[0], x: best[1], y: best[2] };
      long9 = 0;
    }
    key9 = key;
  }
  function stepView(dt) {
    if (!FRAMED || !V || stage === 'draw' || stage === 'paint' || down) return; // under a finger, and under a drawing, nothing moves
    const v = view9;
    if (!FRAMED.includes(stage)) {
      goal9 = { z: 1, x: 0, y: 0 };
      key9 = '';
    } else if (now > lookAt9 && !strolls()) {
      lookAt9 = now + 1.2;
      lookFor();
    }
    if (calm) {
      if (v.z === goal9.z && v.x === goal9.x && v.y === goal9.y) return;
      Object.assign(v, goal9);
    } else {
      // a soft spring without overshoot
      const w = 6.5;
      let still = 1;
      for (const [k, e] of [['z', 0.0004], ['x', 0.2], ['y', 0.2]]) {
        const u = 'v' + k,
          d = goal9[k] - v[k];
        if (!d && !v[u]) continue;
        still = 0;
        v[u] += (w * w * d - 2 * w * v[u]) * dt;
        v[k] += v[u] * dt;
        if (Math.abs(goal9[k] - v[k]) < e && Math.abs(v[u]) < e * 10) {
          v[k] = goal9[k];
          v[u] = 0;
        }
      }
      if (still) return;
    }
    showView();
  }
  function paintCover() {
    const c = ui.cover,
      w = (c.width = Math.round(W / 2)),
      h = (c.height = Math.round(H / 2)),
      g = c.getContext('2d');
    try {
      if (def.cover) {
        g.save();
        g.scale(0.5, 0.5);
        def.cover(g, W, H, tNow);
        g.restore();
        return;
      }
    } catch (e) {
      ill(e);
    }
    const [a, b, d] = def.colours || ['#8fd0ff', '#e8f6ff', '#8fcf6a'],
      s = g.createLinearGradient(0, 0, 0, h * 0.7);
    s.addColorStop(0, a);
    s.addColorStop(1, b);
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    g.fillStyle = d;
    for (const [k, o] of [
      [0.56, 0.55],
      [0.64, 1],
    ]) {
      g.globalAlpha = o;
      g.beginPath();
      g.moveTo(0, h);
      for (let i = 0; i <= 20; i++) g.lineTo((i / 20) * w, h * k + Math.sin(i * 0.5 + k * 20) * h * 0.02);
      g.lineTo(w, h);
      g.fill();
    }
    g.globalAlpha = 1;
    if (tNow < 0.5) {
      g.fillStyle = `rgba(16,24,80,${0.6 - tNow})`;
      g.fillRect(0, 0, w, h);
    }
  }
  function hideCover() {
    shown = true;
    ui.cover.style.opacity = 0;
    say();
    if (def.ready) guard(() => def.ready(kit));
  }
  const guard = (f, or) => {
    try {
      return f();
    } catch (e) {
      ill(e);
      console.warn(def.id, e);
      return or;
    }
  };

  // ---- making the place. In slices between the pictures; what fails is made again, and if it fails for ever the game goes on without it.
  function* build() {
    if (window.BREAK9) {
      window.BREAK9--;
      throw Error('broken on purpose');
    }
    layout();
    const c = ui.fresh();
    c.addEventListener(
      'webglcontextlost',
      (e) => {
        e.preventDefault();
        if (V && V.renderer.domElement === c) {
          lost = performance.now();
          ill('graphics lost');
        }
      },
      { once: true },
    );
    V = createView(c, { width: W, height: H, dpr: dpr * K * (asleep ? 0.25 : 1), light: def.light, calm, patient: asleep });
    V.scene.add(world, stuff);
    V.cam.add(table);
    setCam();
    yield;
    if (def.place && tries < 3) {
      const p = yield* def.place(kit);
      place = p || {};
    } else place = {};
    yield;
    if (place.turn) place.turn(port);
    if (place.tod) V.tods.push((t) => place.tod(t));
    if (!sparks.mesh) sparks.make();
    V.scene.add(sparks.mesh);
    setCam();
    for (const t of things) {
      makeBody(t);
      yield;
    }
    V.tod(tNow);
    if (stage === 'paint') {
      seat();
    }
    yield;
    const more = [
      puffed(
        artFrom([
          [
            [0, 0],
            [0.5, 0.5],
            [0.5, -0.3],
            [0, 0],
          ],
        ]),
        { fine: 12 },
      ),
    ];
    if (def.samples) more.push(...(guard(() => def.samples(kit), []) || []));
    V.prewarm(more);
  }
  function wreck() {
    // everything that hangs on the graphics goes; what the child made stays
    if (def.rest) guard(() => def.rest(kit));
    sync();
    for (const t of things) dropBody(t);
    if (work) leaveTable();
    world.clear();
    stuff.clear();
    table.clear();
    place = null;
    if (V) {
      const o = V;
      V = null;
      try {
        o.dispose();
      } catch (e) {
        /* already gone */
      }
    }
  }
  function rebuild() {
    if (making) making = null;
    wreck();
    shown = false;
    lost = 0;
    paintCover();
    ui.cover.style.opacity = 1;
    making = build();
  }
  function slice(ms) {
    const end = performance.now() + ms;
    while (making && performance.now() < end) {
      try {
        if (making.next().done) {
          making = null;
        }
      } catch (e) {
        ill(e);
        console.warn(def.id, e);
        tries++;
        making = null;
        wreck();
        if (tries < 6) {
          retryAt = performance.now() + (tries < 3 ? 60 : 900);
        }
      }
    }
  }
  let retryAt = 0;

  // ---- things
  const where = (t) => {
    const b = bodies.get(t.id);
    return b ? [b.root.position.x, b.root.position.z] : [t.x, t.z];
  };
  function sync() {
    for (const t of things) {
      const b = bodies.get(t.id);
      if (b && b.at && !b.held9 && Math.hypot(b.root.position.x - b.at[0], b.root.position.z - b.at[1]) > 0.01) {
        t.x = r3(b.root.position.x);
        t.z = r3(b.root.position.z);
        b.at = [b.root.position.x, b.root.position.z];
      }
    }
  }
  function put(t, a = t.x, z = t.z) {
    const b = bodies.get(t.id);
    t.x = r3(a);
    t.z = r3(z);
    if (!b) return;
    b.root.position.set(t.x, ground(t.x, t.z), t.z);
    b.at = [t.x, t.z];
  }
  function makeBody(t, born = -9) {
    dropBody(t);
    if (!V || !place) return;
    const kind = kindOf(t);
    let b = guard(() => kind.make && kind.make(t, kit));
    if ((!b || !b.root) && t.art)
      b = guard(() => standing(t.art, kind.size || 1)) || guard(() => standing({ ...t.art, relief: null, points: SHAPES.blob }, kind.size || 1));
    if (!b || !b.root) b = { root: new THREE.Group() }; // one thing that cannot be shown never takes the others with it
    b.born = born;
    bodies.set(t.id, b);
    b.root.traverse((o) => {
      if (o.isMesh && !o.userData.noShadow) o.castShadow = true;
    });
    stuff.add(b.root);
    put(t);
    measure(t, b);
    fitScale(t, b);
    if (V) V.stale();
  }
  function measure(t, b) {
    b.root.scale.setScalar(1);
    b.root.updateWorldMatrix(true, true);
    const q = new THREE.Box3().setFromObject(b.root),
      c = q.getCenter(new THREE.Vector3()).sub(b.root.position),
      s = q.getSize(new THREE.Vector3());
    b.box = q.isEmpty() ? { c: new THREE.Vector3(0, 0.5, 0), w: 1, h: 1 } : { c, w: Math.max(s.x, s.z * 0.7), h: s.y };
  }
  function fitScale(t, b = bodies.get(t.id)) {
    if (!b) return;
    const a = now - b.born,
      pop = calm || b.grows || a > 0.7 ? 1 : Math.max(0.02, back(a / 0.7));
    b.root.scale.setScalar(t.s * pop * (b.lift9 || 1));
  }
  function dropBody(t) {
    const b = bodies.get(t.id);
    if (!b) return;
    bodies.delete(t.id);
    b.root.removeFromParent();
    guard(() => b.dispose && b.dispose());
  }
  function remake(t) {
    measureAll = 1;
    makeBody(t);
    if (chosen === t) say();
  }
  let measureAll = 0;
  function frameOf(t) {
    // where a thing is on the glass: middle and half sizes in logical px
    const b = bodies.get(t.id);
    if (!b || !V) return null;
    const s = b.root.scale.x,
      c = b.centre ? b.centre() : b.root.position.clone().addScaledVector(b.box.c, s),
      p = px(c),
      d = V.cam.position.distanceTo(c),
      u = H / (2 * Math.tan((V.cam.fov * Math.PI) / 360) * d);
    return { x: p[0], y: p[1], w: (b.box.w * s * u) / 2, h: (b.box.h * s * u) / 2, d };
  }
  function thingAt(p) {
    // first what is really under the finger, then the nearest thing around it
    if (!V || !shown) return null;
    const hits = ray(p).intersectObject(stuff, true);
    for (const h of hits) {
      let o = h.object;
      if (!o.isMesh || o.userData.noPick) continue;
      for (; o && o.parent !== stuff; o = o.parent);
      for (const [id, b] of bodies) if (b.root === o) return find(id);
    }
    let best = null,
      bd = 1;
    for (const t of things) {
      const f = frameOf(t);
      if (!f) continue;
      const d = Math.hypot((p[0] - f.x) / Math.max(52, f.w + 14), (p[1] - f.y) / Math.max(52, f.h + 14));
      if (d < bd) {
        bd = d;
        best = t;
      }
    }
    return best;
  }
  function own(o) {
    const t = { id: 't' + Date.now().toString(36) + (seq++).toString(36), x: 0, z: 0, s: 1, data: {}, parts: {}, ...o };
    Object.defineProperty(t, 'art', {
      get() {
        return t.parts.body;
      },
      set(a) {
        t.parts.body = a;
      },
      configurable: true,
    });
    return t;
  }
  function add(kind, o = {}) {
    const { art, parts, ...rest } = o,
      t = own({ kind, ...rest, parts: parts || (art ? { body: art } : {}) }),
      k = kindOf(t);
    if (o.x === undefined) {
      const a = (k.spot && guard(() => k.spot(t, kit))) || spot(t);
      t.x = a[0];
      t.z = a[1];
    }
    things.push(t);
    makeBody(t, now);
    save();
    say();
    return t;
  }
  const pack = (t) => ({
    ...t.more,
    id: t.id,
    kind: t.kind,
    x: t.x,
    z: t.z,
    s: r3(t.s),
    data: t.data,
    parts: Object.fromEntries(Object.entries(t.parts).map(([k, a]) => [k, packArt(a)])),
  });
  /** One saved thing. `known.lost` tells that a part was left out. Null: it cannot be shown here, but it is written back as it is. */
  async function openThing(raw, known) {
    if (!KINDS[raw.kind] || (raw.parts && 'body' in raw.parts && !okArt(raw.parts.body))) return null;
    const { id, kind, x, z, s, data, parts: was, ...more } = raw,
      parts = {};
    for (const [k, a] of Object.entries(isObj(was) ? was : {})) {
      if (okArt(a)) parts[k] = await openArt(a);
      else known.lost = true;
    }
    if ((was && !isObj(was)) || (data && !isObj(data))) known.lost = true;
    const t = own({ kind, x: num(x) ? x : 0, z: num(z) ? z : 0, s: s > 0 && num(s) ? s : 1, data: isObj(data) ? data : {}, parts });
    if (id !== undefined && id !== null && !known.ids.has(id)) t.id = id;
    known.ids.add(t.id);
    t.more = more;
    return t;
  }
  function toss(e) {
    bin.push(e);
    if (bin.length > 30) bin.shift();
  }
  function remove(t) {
    if (!t || !things.includes(t)) return;
    sync();
    const f = bodies.get(t.id);
    if (f) burst(f.root.position.x, f.root.position.y + 0.6, f.root.position.z + 0.3, 26, 1.6);
    const i = things.indexOf(t);
    things.splice(i, 1);
    dropBody(t);
    toss({ thing: t, i });
    if (chosen === t) {
      chosen = null;
      stage = 'play';
    }
    ding(3);
    ding(1, 0.1);
    save();
    say();
  }
  function bringBack() {
    const e = bin.pop();
    if (!e) return;
    if (e.card) cards.splice(Math.min(e.i, cards.length), 0, e.card);
    else if (e.was) {
      const t = find(e.was);
      if (t) {
        t.parts[e.part] = e.art;
        remake(t);
        jump(t);
      }
    } else {
      things.splice(Math.min(e.i, things.length), 0, e.thing);
      [e.thing.x, e.thing.z] = inside([e.thing.x, e.thing.z]);
      makeBody(e.thing, now);
    }
    ding(4);
    ding(7, 0.1);
    play('open');
    save();
    say();
  }
  const backPic = () => {
      const e = bin[bin.length - 1];
      return e.card ? e.card.pic : e.was ? thumb(e.art) : picOf(e.thing);
    },
    picOf = (t) => {
      const k = kindOf(t);
      return (k.pic && guard(() => k.pic(t, kit))) || (t.art ? thumb(t.art) : '');
    };
  const jump = (t) => {
      const b = bodies.get(t.id);
      if (b && !calm) b.jump = now;
    },
    resize = (t, s) => {
      const k = kindOf(t),
        b = bodies.get(t.id);
      t.s = clamp(s, k.min || 0.35, k.max || 2.6);
      if (b) {
        fitScale(t, b);
        if (b.resized) guard(() => b.resized(t.s));
      }
      if (V) V.stale();
      save();
    };
  function choose(t) {
    if (t === chosen && stage === 'chosen') return;
    chosen = t;
    stage = t ? 'chosen' : 'play';
    tray = null;
    if (t) ding(5);
    save();
    say();
  }

  // ---- bodies out of drawings
  function skin(art) {
    const t = new THREE.CanvasTexture(art.tex);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  function puffed(art, { size = 1, thick = 0.4, fine = things.length > 14 ? 26 : things.length > 7 ? 34 : 46, finish } = {}) {
    const g = new THREE.Group(),
      geo = art.relief ? reliefGeometry(art.points, thick, fine, art.relief) : puffGeometry(art.points, thick, fine),
      m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: skin(art), side: THREE.DoubleSide }));
    m.castShadow = true;
    g.add(m);
    g.userData.body = m;
    g.userData.top = 1;
    g.scale.setScalar(size);
    finishToy(g, finish || art.finish || 'glass', { points: art.points, topper: true });
    const M = g.userData.body.material;
    M.userData.shiny = 1;
    if (V) M.envMap = V.scene.environment;
    return g;
  }
  let blob = null;
  const shadow = (r, o = 0.4) => {
    blob = blob || blobTexture();
    const d = decal(blob, 0x1c2c4a, r * 2, r * 1.3, 0, 0.02, 0, o);
    d.userData.noPick = d.userData.noShadow = 1;
    return d;
  };
  /** The puffed drawing on its feet: root at the ground, soft shadow under it. */
  function standing(art, size = 1, o = {}) {
    const g = new THREE.Group(),
      b = puffed(art, { ...o, size }),
      low = Math.min(...art.points.map((p) => p[1]));
    b.position.y = -low * size;
    g.add(b, shadow(size * 0.8));
    return { root: g, body: b, dispose: () => disposeToy(b) };
  }
  const sparks = {
    mesh: null,
    list: [],
    n: 0,
    make() {
      const N = 260,
        g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3).fill(-99), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
      sparks.mesh = new THREE.Points(
        g,
        new THREE.PointsMaterial({
          size: 0.17,
          map: (blob = blob || blobTexture()),
          vertexColors: true,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          fog: false,
        }),
      );
      sparks.mesh.frustumCulled = false;
    },
    step(r) {
      if (!sparks.mesh || (!sparks.list.length && !sparks.n)) return;
      const p = sparks.mesh.geometry.attributes.position,
        c = sparks.mesh.geometry.attributes.color;
      sparks.list = sparks.list.filter((s) => (s.a += r) < s.l);
      sparks.list.forEach((s, i) => {
        s.v[1] -= r * 2.6;
        for (let k = 0; k < 3; k++) s.p[k] += s.v[k] * r;
        p.setXYZ(i, ...s.p);
        const f = 1 - s.a / s.l;
        c.setXYZ(i, s.c.r * f, s.c.g * f, s.c.b * f);
      });
      for (let i = sparks.list.length; i < sparks.n; i++) p.setXYZ(i, 0, -99, 0);
      sparks.n = sparks.list.length;
      sparks.mesh.geometry.setDrawRange(0, Math.max(1, sparks.n));
      p.needsUpdate = c.needsUpdate = true;
    },
  };
  function burst(a, b, c, n = 20, k = 1.5, col = null) {
    if (calm) n = Math.ceil(n / 4);
    for (let i = 0; i < n && sparks.list.length < 260; i++) {
      const w = Math.random() * TAU,
        e = Math.random() * k;
      sparks.list.push({
        p: [a, b, c],
        v: [Math.cos(w) * e, Math.random() * k * 1.3, Math.sin(w) * e * 0.6],
        a: 0,
        l: 0.5 + Math.random() * 0.7,
        c: new THREE.Color(col || ['#ffe27a', '#ff9ed2', '#9adfff', '#c5ff9a'][i % 4]),
      });
    }
  }

  // ---- drawing: a job goes through 'draw' and 'paint' and ends as a thing or as a part of one
  /** How this job's lines are helped: closed where they were left open, tidied as the grown-ups like it. */
  const helped = (P, j) => ({ tidy: helpFor(P), fine: help.tidy < 0.06 ? 1 : help.tidy < 0.5 ? 0.5 : 0, neat: P.neat && ((p, t, f) => P.neat(p, t, f, j, kit)), mend: P.mend && ((s) => P.mend(s, j, kit, { tidy: helpFor(P), fine: help.tidy < 0.06 ? 1 : help.tidy < 0.5 ? 0.5 : 0, plain: !!P.focus && !!P.focus(j, kit) })), plain: !!P.focus && !!P.focus(j, kit) });
  let seen9 = null; // what the lines would become, shown under them while the child draws
  function foresee() {
    seen9 = null;
    const P = stage === 'draw' && partOf(job);
    if (P && helpable(P) && strokes.length) seen9 = guard(() => outlineOf(strokes, helped(P, job)), null);
  }
  const helpable = (P) => P.on !== 'scene' && !P.sheet;
  /** How much the game helps, right beside the drawing: as drawn, a little, picture-perfect. What it does is seen at once in the cloth under the lines. */
  function helpButton() {
    const at9 = help.tidy < 0.06 ? 0 : help.tidy < 0.5 ? 1 : 2;
    return button('help', ['Exactly as drawn', 'A little help', 'Picture-perfect'][at9], PIC.help[at9], () => {
      const n = (at9 + 1) % 3;
      help = setHelp({ tidy: [0, LITTLE, 1][n] });
      helpWas = help.tidy; // what is finished already stays as it is
      foresee();
      glow9 = now;
      ding(3 + n * 2);
      save();
      say();
    });
  }
  let glow9 = -9;
  /** The other hand: with it every line on one side is drawn on the other side as well. */
  let twin = false;
  const twinOf = (s) => (twin && partOf(job).twin && s.length > 1 && (s.every((p) => p[0] < 0.045) || s.every((p) => p[0] > -0.045)) ? s.map(([a, b]) => [-a, b]) : null);
  function begin(j) {
    if (!KINDS[j.kind]) return;
    if (!j.id && things.length >= max) {
      ding(1);
      ui.pop('back');
      things.forEach(jump);
      return;
    }
    const t = j.id && find(j.id),
      had = t && t.parts[j.part || 'body'];
    if (j.id && !t) return;
    if (work) leaveTable();
    if (stage === 'play' || stage === 'chosen') edgeNow();
    chosen = null;
    tray = null;
    job = { part: 'body', data: {}, ...j };
    strokes = had && j.redraw !== false ? had.lines.map((s) => s.map((p) => p.slice())) : [];
    job.had = had || null;
    ding(3);
    if (partOf(job).sheet) {
      // nothing to outline: the sheet lies ready and is drawn on at once
      toTable(partOf(job).sheet(had));
      tool = 'thin';
      say();
      return;
    }
    stage = 'draw';
    twin = !!j.twin;
    foresee();
    save();
    say();
    const P = partOf(job);
    paperHint = null;
    if (def.demo !== false && P.demo !== false && !strokes.length)
      showGhost('draw-' + j.kind + '-' + job.part, () => (P.demo || SHAPES.heart.map(([a, b]) => [a * 0.7, b * 0.7])).map((p) => toGlass(p)));
  }
  function cancel() {
    const t = job && job.id && find(job.id);
    if (work && job.back) {
      const a = job.back;
      leaveTable();
      job.back = null;
      toTable(a);
      return;
    }
    if (work) leaveTable();
    job = null;
    strokes = [];
    stage = 'play';
    ding(2);
    if (t) choose(t);
    save();
    say();
  }
  // What can wait: first the picture that answers the finger, then one piece with each picture after it.
  const next9 = [];
  let pics9 = 0,
    inside9 = false;
  function soon(name, f) {
    if (!next9.some((e) => e[0] === name)) next9.push([name, f, pics9 + (inside9 ? 1 : 2)]);
  }
  function drawn() {
    if (!strokes.length || stage !== 'draw' || next9.some((e) => e[0] === 'made')) return;
    const P = partOf(job),
      art = artFrom(strokes, { ...helped(P, job), base: P.base, finish: P.finish || 'glass', was: job.back || job.had }),
      S = strokes.flat().map((p) => toGlass(p));
    job.fresh = true;
    if (P.on === 'scene' && !job.id && V) {
      const xs = S.map((q) => q[0]),
        ys = S.map((q) => q[1]),
        l = Math.min(...xs),
        r = Math.max(...xs),
        y0 = Math.min(...ys),
        y1 = Math.max(...ys),
        f = floorAt([(l + r) / 2, y1]) || floorAt([(l + r) / 2, H * 0.75]) || [0, 0],
        a = inside(f),
        d = V.cam.position.distanceTo(v9.set(a[0], 0, a[1]).clone()),
        u = H / (2 * Math.tan((V.cam.fov * Math.PI) / 360) * d),
        k = KINDS[job.kind];
      job.data9 = { x: r3(a[0]), z: r3(a[1]), s: clamp(Math.max(r - l, y1 - y0) / u / 2 / (k.size || 1), k.min || 0.35, k.max || 2.6) };
    }
    notes.drawn = (notes.drawn || 0) + 1;
    play('puff');
    [2, 4, 7].forEach((n, i) => ding(n, i * 0.08));
    const j = job;
    soon('made', () => {
      if (job !== j || stage !== 'draw') return; // left in between
      strokes = [];
      job.back = null;
      if (P.paint === false) made(art);
      else toTable(art);
    });
  }
  function toTable(art) {
    work = { art, undo: [], strokes: 0, born: now, m: null, last: null };
    stage = 'paint';
    open9 = null;
    tool = 'thick';
    seat(true);
    showGhost('paint', () => {
      const P = paper();
      return Array.from({ length: 50 }, (_, i) => [P.x + Math.sin((i / 49) * 14) * P.r * 0.4, P.y - P.r * 0.3 + (i / 49) * P.r * 0.6]);
    });
    save();
    soon('say', say);
  }
  function seat(fresh) {
    // the drawing lies big before the camera, the blurred place behind it
    if (!work || !job || !V || !place) return; // a picture put away with "back" has no job any more
    const P = paper(),
      D = 5,
      u = H / (2 * Math.tan((V.cam.fov * Math.PI) / 360) * D);
    if (!work.m) {
      const Q = partOf(job);
      work.m = (Q.model && guard(() => Q.model(work.art, kit))) || puffed(work.art, { fine: 84 });
      work.m.scale.setScalar(1);
      work.g = new THREE.Group();
      work.g.add(work.m);
      table.add(work.g);
      work.m.traverse((o) => {
        if (o.isMesh) {
          o.renderOrder = 901;
          o.castShadow = o.receiveShadow = false;
          o.frustumCulled = false;
        }
      });
      V.desk.intensity = 7;
      if (fresh) {
        work.back = backdrop();
      }
      if (!work.wall) {
        work.wall = new THREE.Mesh(
          new THREE.PlaneGeometry(1, 1),
          new THREE.MeshBasicMaterial({ map: work.back || backdrop(), fog: false, toneMapped: false, depthFunc: THREE.AlwaysDepth }),
        );
        work.wall.renderOrder = 900;
        work.wall.frustumCulled = false;
        table.add(work.wall);
      }
      world.visible = stuff.visible = false;
    }
    work.g.position.set((P.x - view9.x - W / 2) / u, (H / 2 - P.y + view9.y) / u, -D); // the picture may be moved aside, the table is not
    work.scale = (P.r * 0.9) / u;
    work.wall.position.set((-view9.x / u) * ((D + 3) / D), (view9.y / u) * ((D + 3) / D), -D - 3);
    work.wall.scale.set((W / u) * 1.7, (H / u) * 1.7, 1);
  }
  /** A small picture made soft by drawing it over itself: canvas `filter` does nothing in WebKit, so not on any iPhone. */
  function blurred(c) {
    const o = el(c.width, c.height),
      g = o.getContext('2d');
    g.drawImage(c, 0, 0);
    let n = 1;
    for (const r of [1, 2])
      for (const [x, y] of [
        [r, 0],
        [-r, 0],
        [0, r],
        [0, -r],
        [r, r],
        [-r, r],
        [r, -r],
        [-r, -r],
      ]) {
        g.globalAlpha = 1 / ++n;
        g.drawImage(c, x, y);
      }
    return o;
  }
  function backdrop() {
    const c = el(64, Math.max(8, Math.round((64 * H) / W))),
      g = c.getContext('2d');
    try {
      if (V && shown) {
        V.render();
        g.drawImage(V.renderer.domElement, 0, 0, c.width, c.height);
      } else g.drawImage(ui.cover, 0, 0, c.width, c.height);
    } catch (e) {
      g.fillStyle = '#9ec8e8';
      g.fillRect(0, 0, 64, 99);
    }
    const soft = blurred(c);
    g.drawImage(soft, 0, 0);
    const q = g.createRadialGradient(32, c.height * 0.45, 6, 32, c.height * 0.5, c.height * 0.8);
    q.addColorStop(0, 'rgba(255,255,255,.35)');
    q.addColorStop(1, 'rgba(40,50,120,.2)');
    g.fillStyle = q;
    g.fillRect(0, 0, c.width, c.height);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  function leaveTable() {
    if (!work) return;
    const w = work;
    if (w.m) {
      if (w.m.userData.dispose) guard(w.m.userData.dispose);
      else if (w.m.userData.finish) disposeToy(w.m);
    }
    if (w.wall) {
      w.wall.material.map.dispose();
      w.wall.material.dispose();
      w.wall.geometry.dispose();
    }
    table.clear();
    w.m = w.wall = w.g = null;
    world.visible = stuff.visible = true;
    if (V) V.desk.intensity = 0;
  }
  const fresh = () => {
    work.art.thumb = work.art.url = null;
    packing.delete(work.art);
    if (work.m) {
      const m = work.m.userData.body.material;
      if (m.map) m.map.needsUpdate = true;
    }
    save();
  };
  const mark = () => {
    const c = el(512);
    c.getContext('2d').drawImage(work.art.tex, 0, 0);
    work.undo.push(c);
    if (work.undo.length > 14) work.undo.shift();
    work.filled = null;
  };
  function uvAt(p) {
    if (work.m && V && V.ready) {
      const b = work.m.userData.body,
        h = ray(p).intersectObject(b, false)[0];
      return h && h.uv ? [h.uv.x * 512, (1 - h.uv.y) * 512] : null;
    }
    const P = paper(),
      q = [(p[0] - P.x) / P.r / 0.9, (P.y - p[1]) / P.r / 0.9];
    return Math.abs(q[0]) < 1.12 && Math.abs(q[1]) < 1.12 ? [(q[0] / 2.3 + 0.5) * 512, (0.5 - q[1] / 2.3) * 512] : null;
  }
  function glitter(g, u, v, n, d) {
    g.save();
    g.globalAlpha = 0.5;
    g.fillStyle = '#ffd25e';
    g.beginPath();
    g.arc(u, v, d, 0, TAU);
    g.fill();
    g.restore();
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU,
        e = Math.sqrt(Math.random()) * d;
      g.fillStyle = ['#ffffff', '#fff3b0', '#ffd84a', '#ffb7e0', '#a9e4ff'][i % 5];
      g.beginPath();
      g.arc(u + Math.cos(a) * e, v + Math.sin(a) * e, 1.5 + Math.random() * 4.5, 0, TAU);
      g.fill();
    }
  }
  const reink = (c) => {
    if (work.art.relief) inkRelief(work.art.tex.getContext('2d'), work.art.relief, c);
  };
  const filler = () => tool === 'fill',
    painted = (p) => uvAt(p) || (filler() && Math.hypot(p[0] - paper().x, p[1] - paper().y) < paper().r ? [256, 256] : null);
  /** The outline the paint is seen in; what is modelled freely (an egg) shows the whole sheet. */
  const onSheet = () => (partOf(job).sheet || (job && job.part === 'egg') ? SHAPES.blob : work.art.points);
  /** The colour for a pattern: that of the brush, or a lighter or darker one of the same where it would not be seen on what is below. */
  function seenOn(k, c) {
    const n = 96,
      a = el(n).getContext('2d', { willReadFrequently: true }),
      b = el(n).getContext('2d', { willReadFrequently: true }),
      G = onSheet();
    a.drawImage(work.art.tex, 0, 0, n, n);
    // only where the pattern lies on the shape
    b.beginPath();
    G.forEach(([x, y]) => b.lineTo((0.5 + x / 2.3) * n, (0.5 - y / 2.3) * n));
    b.clip();
    PATTERNS[k][1](b);
    const A = a.getImageData(0, 0, n, n).data,
      M = b.getImageData(0, 0, n, n).data,
      below = [],
      v = parseInt(c.slice(1), 16),
      own = [v >> 16, (v >> 8) & 255, v & 255],
      far = (p, q) => Math.hypot((p[0] - q[0]) * 0.8, (p[1] - q[1]) * 1.2, (p[2] - q[2]) * 0.6);
    for (let i = 0; i < n * n; i++) if (M[i * 4 + 3] > 120) below.push([A[i * 4], A[i * 4 + 1], A[i * 4 + 2]]);
    if (!below.length) return c;
    const hidden = (q) => below.filter((p) => far(p, q) < 60).length / below.length;
    if (hidden(own) < 0.3) return c;
    const mix = (to, t) => own.map((x) => Math.round(x + (to - x) * t)),
      best = [mix(255, 0.55), mix(0, 0.45), mix(255, 0.8), mix(0, 0.25)].map((q) => [hidden(q), q]).sort((p, q) => p[0] - q[0])[0][1];
    return '#' + best.map((x) => x.toString(16).padStart(2, '0')).join('');
  }
  /** The whole body in the colour of the brush. The same again changes nothing, so that one undo always shows. */
  function pour(p) {
    if (work.filled !== pen) {
      mark();
      const g = work.art.tex.getContext('2d'),
        c = pen < RAIN ? COLORS[pen][1] : '';
      if (pen === GLIT) glitter(g, 256, 256, 420, 360);
      else {
        if (c) g.fillStyle = c;
        else g.fillStyle = rainbowOver(g, onSheet());
        g.fillRect(0, 0, 512, 512);
      }
      reink(c && dark(c) ? '#ffffff' : '#1b2a63');
      work.strokes++;
      work.filled = pen;
      fresh();
    }
    ding(7);
    sparkle(p, 14);
  }
  /** The finger went from a to b. Everything between counts: a fast finger leaves big gaps, and a stripe may begin and end beside the body. */
  function brushTo(d, a, b) {
    const n = work.last && painted(b) ? 1 : clamp(Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7), 1, 60);
    for (let i = 1; i <= n; i++) {
      const q = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n];
      if (!d.paint) {
        if (!painted(q)) continue;
        d.paint = 1;
        if (filler()) pour(q);
        else mark();
      }
      if (filler()) return;
      dab(q);
    }
  }
  /** Is the body within a finger's reach of p? */
  function beside(p) {
    const R = Math.max(84, paper().r * 0.45);
    for (let i = 0; i < 16; i++)
      for (const k of [0.33, 0.66, 1]) if (uvAt([p[0] + Math.cos((i * TAU) / 16) * R * k, p[1] + Math.sin((i * TAU) / 16) * R * k])) return true;
    return false;
  }
  function dab(p) {
    const h = uvAt(p);
    if (!h) {
      work.last = null;
      return;
    }
    const g = work.art.tex.getContext('2d'),
      [u, v] = h,
      l = work.last || h,
      R = tool === 'thin' ? 13 : 44,
      c = pen === RAIN ? hue(now * 0.5) : COLORS[pen][1],
      turns = partOf(job).turns;
    work.strokes++;
    if (turns) {
      // the same line in every arm at once
      const from = turns(l);
      g.strokeStyle = c;
      g.lineWidth = tool === 'thin' ? 11 : 27;
      g.lineCap = 'round';
      turns([u + 0.1, v]).forEach((q, i) => {
        if (pen === GLIT) return void glitter(g, q[0], q[1], tool === 'thin' ? 1 : 3, tool === 'thin' ? 7 : 17);
        g.beginPath();
        g.moveTo(from[i][0], from[i][1]);
        g.lineTo(q[0], q[1]);
        g.stroke();
      });
    } else if (pen === GLIT) glitter(g, u, v, tool === 'thin' ? 4 : 12, R * 0.8);
    else {
      g.strokeStyle = c;
      g.lineWidth = R;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(l[0], l[1]);
      g.lineTo(u + 0.1, v);
      g.stroke();
    }
    work.last = h;
    fresh();
    if (now - muteTo > 0.11) {
      muteTo = now;
      play('paint', { k: 1 - v / 512 });
      ding((v / 52) | 0, 0, 0.022, 0.4);
    }
  }
  const tableAct = {
    brush: (i) => {
      pen = i;
      ding(i);
      say();
    },
    tool: (k) => {
      tool = k;
      if (k === 'fill') pour([paper().x, paper().y]);
      else ding(4);
      say();
    },
    open: (k) => {
      open9 = k;
      ding(4);
      say();
    },
    finish: (k) => {
      work.art.finish = k;
      if (work.m && work.m.userData.finish) {
        finishToy(work.m, k);
        const m = work.m.userData.body.material;
        m.userData.shiny = 1;
        if (V) m.envMap = V.scene.environment;
      }
      fresh();
      play('surprise');
      say();
    },
    pattern: (k) => {
      if (!work) return; // the table has just been left
      mark();
      const g = work.art.tex.getContext('2d');
      g.save();
      g.fillStyle = g.strokeStyle =
        pen === RAIN
          ? rainbowOver(g, onSheet(), 0.5) // on a rainbow each place gets the colour from the other side
          : pen === GLIT
            ? seenOn(k, '#ffd25e')
            : seenOn(k, COLORS[pen][1]);
      if (tool === 'fill') tool = 'thick'; // one touch would cover the pattern again
      PATTERNS[k][1](g);
      g.restore();
      reink('#1b2a63');
      work.strokes++;
      fresh();
      ding(6);
      ding(8, 0.08);
      say();
    },
    holes: () => {
      work.art.relief = flip(work.art.relief);
      remodel();
      ding(7);
      say();
    },
    photo: () => ui.file(),
    undo: () => {
      const c = work.undo.pop();
      work.filled = null;
      if (c) {
        const g = work.art.tex.getContext('2d');
        g.clearRect(0, 0, 512, 512);
        g.drawImage(c, 0, 0);
        fresh();
        ding(1);
      } else ding(0, 0, 0.05);
    },
    reshape: () => {
      const a = work.art;
      leaveTable();
      work = null;
      job.back = a;
      strokes = a.lines.map((s) => s.map((p) => p.slice()));
      stage = 'draw';
      foresee();
      ding(3);
      save();
      say();
    },
    done: () => {
      if (work && now - work.born > 0.5) {
        const a = work.art;
        made(a);
      }
    },
  };
  function remodel() {
    if (work.m) {
      table.remove(work.g);
      if (work.m.userData.finish) disposeToy(work.m);
      work.m = null;
      const w = work.wall;
      seat();
      work.wall = w;
    }
    fresh();
  }
  function photo(f) {
    if (stage !== 'paint' || !work) return;
    const u = URL.createObjectURL(f),
      i = new Image();
    i.onload = () => {
      URL.revokeObjectURL(u);
      if (!work) return;
      mark();
      const s = Math.max(512 / i.width, 512 / i.height),
        w = i.width * s,
        h = i.height * s;
      work.art.tex.getContext('2d').drawImage(i, (512 - w) / 2, (512 - h) / 2, w, h);
      work.strokes++;
      fresh();
      [4, 6, 8].forEach((n, k) => ding(n, k * 0.09));
    };
    i.onerror = () => {
      URL.revokeObjectURL(u);
      ding(0);
    };
    i.src = u;
  }
  function made(art) {
    const j = job;
    leaveTable();
    work = null;
    job = null;
    strokes = [];
    stage = 'play';
    art.thumb = art.url = null;
    let t = j.id && find(j.id);
    if (t) {
      const old = t.parts[j.part];
      t.parts[j.part] = art;
      if (old && j.fresh) toss({ was: t.id, part: j.part, art: old });
      const b = bodies.get(t.id);
      if (!(b && b.change && guard(() => b.change(j.part, art)))) makeBody(t);
      jump(t);
    } else {
      const d = j.data9 || {};
      t = add(j.kind, { data: j.data || {}, parts: { [j.part]: art }, ...d });
      notes.made = (notes.made || 0) + 1;
      play('surprise');
    }
    const k = kindOf(t);
    const p = where(t);
    burst(p[0], ground(...p) + 0.8, p[1] + 0.4, 50, 2.2);
    if (k.made) guard(() => k.made(t, j, kit));
    const next = k.after && guard(() => k.after(t, j, kit));
    if (next) begin({ kind: t.kind, id: t.id, ...next });
    save();
    soon('say', say);
  }

  // ---- buttons
  const button = (id, name, pic, tap, more) => ({ id, name, pic, tap, ...more });
  function rowList() {
    if (stage === 'draw') {
      const P = partOf(job),
        can = things.length > 0 || bin.length > 0 || job.id || job.back;
      return [
        ...(can ? [button('back', 'Back', PIC.back, cancel)] : []),
        button(
          'unline',
          'Take the last line back',
          PIC.undo,
          () => {
            if (strokes.pop().twin) strokes.pop();
            foresee();
            ding(1);
            save();
            say();
          },
          { off: !strokes.length },
        ),
        ...(P.twin
          ? [
              button(
                'twin',
                'Draw both sides at once',
                PIC.twin,
                () => {
                  twin = !twin;
                  ding(twin ? 5 : 2);
                  say();
                },
                { on: twin },
              ),
            ]
          : []),
        button('ready', 'Ready', PIC.check, drawn, { bg: '#1f9d57', gap: 1, off: !strokes.length }),
      ];
    }
    if (stage === 'paint') {
      const P = partOf(job);
      return paintRow(
        {
          brush: pen,
          tool,
          open: open9,
          finish: work.art.finish,
          points: work.art.points,
          look: thumb(work.art, 96),
          holes: hasHoles(work.art.relief) ? (work.art.relief.up ? 'up' : 'open') : null,
          can: { sheet: !!P.sheet, finish: P.finish !== false && !P.model, photo: P.photo !== false, pattern: P.pattern !== false },
        },
        tableAct,
      );
    }
    if (stage === 'chosen' && chosen) {
      const t = chosen,
        c = canOf(t),
        im = picOf(t),
        k = kindOf(t);
      return [
        ...(c.recolour && t.art ? [button('recolour', 'Colour it again', badge(im, brushPic('#e8408a')), () => recolour(t))] : []),
        ...(c.redraw && t.art ? [button('redraw', 'Draw the shape again', PIC.redraw, () => begin({ kind: t.kind, id: t.id }))] : []),
        ...((k.tools && guard(() => k.tools(t, kit))) || []),
        ...(c.size
          ? [
              button('smaller', 'Smaller', sizer(im, false), () => {
                resize(t, t.s / 1.3);
                jump(t);
                ding(2);
              }),
              button('bigger', 'Bigger', sizer(im, true), () => {
                resize(t, t.s * 1.3);
                jump(t);
                ding(7);
              }),
            ]
          : []),
        ...(c.bin ? [button('bin', 'Throw it away', PIC.bin, () => remove(t), { bg: '#ffe3e3' })] : []),
        button(
          'chosen',
          'Done',
          PIC.check,
          () => {
            ding(7);
            choose(null);
          },
          { bg: '#1f9d57', gap: 1 },
        ),
      ];
    }
    if (tray)
      return [
        button('close-tray', 'Back', PIC.back, () => {
          const up = tray && tray.up; // a row inside a row (creature-look.js) goes back one step
          tray = null;
          ding(2);
          if (up) guard(up);
          say();
        }),
        ...tray,
      ];
    return (def.buttons && guard(() => def.buttons(kit))) || [];
  }
  function recolour(t, part = 'body') {
    const a = t.parts[part];
    if (!a) {
      begin({ kind: t.kind, id: t.id, part });
      return;
    }
    const c = el(512);
    c.getContext('2d').drawImage(a.tex, 0, 0);
    chosen = null;
    job = { kind: t.kind, part, id: t.id, data: {} };
    toTable({ ...a, tex: c });
  }
  function say() {
    if (dead || !loaded) return;
    const busy = stage === 'draw' || stage === 'paint',
      firstTime = stage === 'draw' && !things.length && !bin.length && !job.id,
      early = firstTime || (stage === 'paint' && things.length < 2 && !bin.length && !notes.drawn); // the very first screen has the grown-ups' gear too
    ui.wide(busy);
    root.classList.toggle('first9', firstTime);
    const was = ui.footTop();
    if (down && down.carry)
      ui.row([button('drop-bin', 'Throw it away', PIC.bin.replace(/width="76" height="76"/, 'width="104" height="104"'), () => {}, { bg: '#ffe3e3', big: 1 })]);
    else ui.row(rowList(), tray || stage === 'draw' || (stage === 'paint' && open9) || (def.whole && guard(() => def.whole(kit))) ? null : stage + (chosen ? chosen.id : ''));
    const L = [];
    if ((!busy || firstTime) && env.door)
      L.push(
        button('door', 'Other places to play', env.doorPic || PIC.door, () => {
          ding(4);
          flush();
          env.door();
        }),
      );
    if (!busy && bin.length)
      L.push(
        button(
          'back',
          'Bring back what was taken away',
          `<img alt="" draggable="false" src="${backPic()}" style="width:62px;height:62px;border-radius:14px"><span style="position:absolute;right:-14px;bottom:-12px">${PIC.undo.replace(/width="70" height="70"/, 'width="42" height="42"')}</span>`,
          bringBack,
          { cls: 'back9' },
        ),
      );
    if (env.hint && stage !== 'draw' && !(def.bare && guard(() => def.bare(kit)))) L.push(button('hint9', 'What do the pictures do?', PIC.hint, env.hint, { cls: 'hint9' }));
    if (stage === 'draw' && helpable(partOf(job))) L.push(helpButton());
    if (!busy && def.left) L.push(...(guard(() => def.left(kit)) || []));
    if (full) L.push({ id: 'full', node: ui.sign });
    if (!busy || early)
      L.push(
        button(
          'grown',
          'For grown-ups: press and hold',
          PIC.gear,
          () => {
            ding(2, 0, 0.05);
            ui.tip();
          },
          { cls: early ? 'g beside' : 'g', hold: openPanel },
        ),
      );
    ui.left(L);
    const R = [
      button('sound', sound ? 'Sound is on' : 'Sound is off', sound ? PIC.sound : PIC.silent, () => {
        sound = !sound;
        S.asked = true;
        snd.setOn(sound);
        S.set(sound);
        if (sound) {
          snd.unlock();
          ding(4);
          ding(7, 0.1);
        }
        say();
      }),
    ];
    if (!busy && !(def.bare && guard(() => def.bare(kit)))) {
      R.push({ id: 'time', node: ui.time });
      R.push(button('camera', 'Take a picture', PIC.camera, camera));
      if (def.right) R.push(...(guard(() => def.right(kit)) || []));
    }
    ui.right(R);
    lookAt9 = 0; // other buttons, another free part of the glass
    showPanel();
    if (work && Math.abs(ui.footTop() - was) > 2) seat();
  }
  // ---- how much help with drawing: one setting for all worlds (help.js)
  const helpFor = (P) => amount(help.tidy, P.tidy, P.neat ? 1 : 0.5);
  /** What is already there follows the setting too: the child's own lines are kept, so nothing is lost on the way to picture-perfect and back. */
  function tidyAll() {
    let n = 0;
    for (const t of things) {
      let hit = false;
      for (const part in t.parts) {
        const P = partOf({ kind: t.kind, part }),
          a = t.parts[part];
        if (!P.neat || !a || !a.lines || !a.lines.length) continue;
        const b = guard(() => artFrom(a.lines, helped(P, { id: t.id, kind: t.kind, part, data: t.data })), null);
        if (!b) continue;
        // more or less help is read with a thinner or thicker pen: the new form goes into the frame of the old one, where the paint and the lines are
        const o = a.frame || b.frame,
          q = b.frame.s / o.s,
          form = r3s(b.points.map(([x, y]) => [(b.frame.x - o.x) / o.s + x * q, (b.frame.y - o.y) / o.s + y * q]));
        if (JSON.stringify(form) === JSON.stringify(a.points)) continue;
        a.points = form;
        a.thumb = null;
        hit = true;
      }
      if (hit) {
        n++;
        remake(t);
      }
    }
    if (n) {
      ding(4);
      ding(6, 0.1);
      save();
    }
  }
  function openPanel() {
    help = getHelp();
    helpWas = help.tidy;
    panel = 'grown';
    wipe = 0;
    noVoice = false;
    ding(3);
    say();
  }
  // recording voices: the switch, and when it is off the offer to delete what is there
  let noVoice = false;
  function voicePart() {
    const v = voiceOn();
    return `<label class="chk"><input type="checkbox" data-voice ${v ? 'checked' : ''}>${tr('Record voices for plays')}</label><p>${tr('Recordings stay on this device.')}</p>${noVoice && !v ? `<p>${tr('The microphone is not allowed. You can change that in the settings of this device.')}</p>` : ''}${!v && voiceSome() ? `<div class="end"><button class="ok x" data-act="voice-forget">${tr('Delete all recordings')}</button></div>` : ''}`;
  }
  /** The same switch as in Christmas: one iCloud for all worlds (worlds.js holds its state). */
  function cloudPart(c) {
    if (!c) return '';
    const how = !c.on
      ? 'For your devices with the same Apple account.'
      : { ok: 'Everything is saved in your iCloud.', none: 'This device is not signed in to iCloud.', later: 'iCloud cannot be reached now. The game will try again.' }[c.state] || 'Connecting to iCloud…';
    return `<label class="chk"><input type="checkbox" data-cloud ${c.on ? 'checked' : ''}>${tr('Go on playing on other devices (iCloud)')}</label><p>${tr(how)}</p>`;
  }
  /** The panel is written anew, but stays where the grown-up had moved it. */
  function voiceSay() {
    if (panel === 'voice' && !dead) {
      // the answer to the card, also when the question of the system was read for a long time
      noVoice = !voiceOn();
      if (noVoice) return say();
      const go = voiceThen;
      closePanel();
      if (go) guard(go);
      return;
    }
    if (dead || panel !== 'grown') return;
    const mid = () => root.querySelector('.card .mid'),
      y = mid() ? mid().scrollTop : 0;
    say();
    const t = root.querySelector('[data-voice]');
    if (t) t.checked = voiceOn(); // the finger may have moved it although the text stayed the same
    if (mid()) mid().scrollTop = y;
  }
  // the card that asks for the microphone where the child wants it
  let voiceThen = null;
  function askVoice(then) {
    voiceThen = then;
    noVoice = false;
    panel = 'voice';
    ding(3);
    say();
  }
  // the magic mirror: its switch, and the card that asks for it when a child wants to look into it
  let noFace = false,
    faceThen = null;
  const facePart = () =>
    `<label class="chk"><input type="checkbox" data-face ${faceOn() ? 'checked' : ''}>${tr('The magic mirror may use the camera')}</label><p>${tr('Only this device looks at the picture. No picture is kept or sent.')}</p>${noFace && !faceOn() ? `<p>${tr('The camera is not allowed. You can change that in the settings of this device.')}</p>` : ''}`;
  function askFace(then) {
    faceThen = then;
    noFace = false;
    panel = 'face';
    ding(3);
    say();
  }
  function setFace(v) {
    return faceSwitch(v).then((is) => {
      noFace = v && !is;
      if (panel === 'grown') {
        voiceSay();
        const t = root.querySelector('[data-face]');
        if (t) t.checked = faceOn();
      } else if (panel === 'face') {
        if (!is) return say();
        const go = faceThen;
        closePanel();
        if (go) guard(go);
      }
    });
  }
  function showPanel() {
    const veil = (h) => `<div class="veil" data-close>${h}</div>`,
      z = (h) => h.replace(/width="\d+" height="\d+"/, 'width="150" height="150"');
    if (panel === 'grown') {
      const c = env.cloud && env.cloud(),
        line = [def.id, stage, V ? (V.ready ? 'ready' : 'waiting') + ' ' + V.waiting + ' p' + V.pushed : 'no place', 'x' + dpr, ...ills]
          .join(' · ')
          .replace(/[<&]/g, ' ');
      const text = tr(`${Math.max(1, Math.round(used / 60))} min. Things drawn: ${notes.drawn || 0}. Things here: ${things.filter((t) => t.art && t.art.points).length}. Pictures: ${cards.length}.`),
        old = hasOld();
      ui.panel(
        `<div class="veil"><section class="card" role="dialog" aria-label="${tr('For grown-ups')}"><h2>${tr('For grown-ups')}</h2><div class="mid"><h3>${tr('How much we tidy the drawing')}</h3><canvas width="684" height="218" style="width:100%;background:#eef3fb;border-radius:20px"></canvas><input type="range" data-help min="0" max="1" step="0.05" value="${toSlide(help.tidy)}" aria-label="${tr('How much we tidy the drawing')}"><div class="lab"><span>${tr('Exactly as drawn')}</span><span>${tr('A little help')}</span><span>${tr('Picture-perfect')}</span></div><p>${tr(def.helpText || "Dotted: the child's line. Coloured: what it becomes. It counts for the next drawing.")}</p><label class="chk"><input type="checkbox" data-guide ${help.guide ? 'checked' : ''}>${tr('A finger shows what to do')}</label>${def.face && faceCan() ? facePart() : ''}${def.voice ? voicePart() : ''}${env.learn ? learnPart() : ''}${cloudPart(c)}<h3>${tr('What was played here')}</h3><p>${text}</p>${full ? `<p><b>${tr('The space for this game is full.')}</b></p>` : ''}<p>${tr(c && c.on ? 'Everything the child makes stays on this device and in your own iCloud. Nobody else can see it.' : 'Everything the child makes stays on this device. Nothing is sent anywhere.')}</p>${privacyPart(lang, line)}</div>
        <div class="end"><button class="ok x" data-act="wipe">${tr(wipe ? 'Tap again to clear this place' : 'Clear this place')}</button>${old ? `<button class="ok x" data-act="unwipe">${tr('Bring back what was cleared')}</button>` : ''}<button class="ok" data-act="close">${tr('Done')}</button></div></section></div>`,
        [
          button('wipe', '', '', () => {
            if (!wipe) {
              wipe = 1;
              say();
              return;
            }
            clearAll();
          }),
          button('unwipe', '', '', unwipe),
          button('voice-forget', '', '', () => voiceForget().then(voiceSay)),
          button('close', '', '', closePanel),
        ],
      );
      const card = document.querySelector('.xt.wk .card'),
        slide = card && card.querySelector('[data-help]'),
        tick = card && card.querySelector('[data-guide]'),
        voice = card && card.querySelector('[data-voice]'),
        cam = card && card.querySelector('[data-face]');
      if (cam) cam.onchange = () => setFace(cam.checked);
      learnWire(card);
      const sky = card && card.querySelector('[data-cloud]');
      if (sky)
        sky.onchange = () => {
          save();
          const q = env.cloud();
          q.on = sky.checked;
          q.state = 'wait';
          q.set(q.on);
          say();
        };
      if (voice)
        voice.onchange = () => {
          noVoice = false;
          const v = voice.checked;
          voiceSwitch(v).then((is) => {
            noVoice = v && !is;
            voiceSay();
          });
        };
      if (slide && !slide.oninput) {
        const paint = () => helpPicture(card.querySelector('canvas'), def.helpShape, help.tidy);
        paint();
        slide.oninput = () => {
          help = setHelp({ tidy: fromSlide(slide.value) });
          paint();
        };
        tick.onchange = () => {
          help = setHelp({ guide: tick.checked });
          if (help.guide) for (const k in seen) if (k.startsWith('draw-') || k === 'paint') delete seen[k]; // switched on it shows everything once more
          else ghost = paperHint = null;
          save();
        };
      }
      return;
    }
    if (panel === 'voice') {
      ui.panel(
        `<div class="veil" data-close><section class="card" role="dialog" aria-label="${tr('For grown-ups')}"><h2>${tr('For grown-ups')}</h2><div class="mid"><h3>${tr("The child's own voice in the play")}</h3><p>${tr('Your child speaks, and the doll says it back at once in the voice of your child. In a play the dolls speak with that voice, too.')}</p><p>${tr('The microphone listens only after a tap on the microphone or the red button and until the red square, 30 seconds at most. All that time a microphone is seen moving.')}</p><p>${tr('Recordings stay on this device. Behind the gear you can switch the microphone off again and delete them all.')}</p>${noVoice ? `<p><b>${tr('The microphone is not allowed. You can change that in the settings of this device.')}</b></p>` : ''}</div>
        <div class="end"><button class="ok x" data-act="voice-no">${tr('Not now')}</button><button class="ok" data-act="voice-yes">${tr('Press and hold to allow')}</button></div></section></div>`,
        [button('voice-no', '', '', closePanel), button('voice-yes', '', '', () => ding(2, 0, 0.05), { hold: () => voiceSwitch(true) })],
      );
      return;
    }
    if (panel === 'face') {
      ui.panel(
        `<div class="veil" data-close><section class="card" role="dialog" aria-label="${tr('For grown-ups')}"><h2>${tr('For grown-ups')}</h2><div class="mid"><h3>${tr('The magic mirror')}</h3><p>${tr('The child looks into the front camera and sees a cartoon doll that looks like them and copies their face.')}</p><p>${tr('Only this device looks at the picture. No picture is kept or sent.')}</p><p>${tr('What stays is the doll: its hair, its skin, its eyes, the shape of its face. You can switch the camera off again behind the gear.')}</p>${noFace ? `<p><b>${tr('The camera is not allowed. You can change that in the settings of this device.')}</b></p>` : ''}</div>
        <div class="end"><button class="ok x" data-act="face-no">${tr('Not now')}</button><button class="ok" data-act="face-yes">${tr('Press and hold to allow')}</button></div></section></div>`,
        [button('face-no', '', '', closePanel), button('face-yes', '', '', () => ding(2, 0, 0.05), { hold: () => setFace(true) })],
      );
      return;
    }
    if (panel === 'cards') {
      const list = [
          button(
            'snap',
            'Take a new picture',
            z(PIC.camera),
            () => {
              closePanel();
              snap(-1);
            },
            { cls: 'tr' },
          ),
          ...cards
            .map((c, i) =>
              button(
                'card-' + i,
                `Card ${i + 1}`,
                `<img alt="" src="${c.pic}" style="object-fit:contain">`,
                () => {
                  closePanel();
                  snap(i);
                },
                { cls: 'tr' },
              ),
            )
            .reverse(),
        ],
        bins = cards.map((_, i) =>
          button('bincard-' + i, '', '', () => {
            toss({ card: cards.splice(i, 1)[0], i });
            closePanel();
            ding(3);
            ding(1, 0.1);
            save();
          }),
        );
      ui.panel(
        veil(
          `<div class="toys">${list
            .map((b) => {
              const i = b.id.match(/^card-(\d+)/);
              return `<span style="position:relative">${ui.button(b)}${i ? `<button data-act="bincard-${i[1]}" aria-label="${tr(`Throw away card ${+i[1] + 1}`)}" style="position:absolute;right:-10px;top:-10px;width:64px;height:64px;border-radius:32px;background:#ffe3e3">${PIC.bin.replace(/width="76" height="76"/, 'width="44" height="44"')}</button>` : ''}</span>`;
            })
            .join('')}</div>`,
        ),
        [...list, ...bins],
      );
      return;
    }
    ui.panel('');
  }
  const closePanel = () => {
      if (panel === 'grown' && help.tidy !== helpWas) tidyAll();
      if (panel === 'voice' && !voiceOn()) voiceSwitch(false); // as for the mirror below
      if (panel === 'face' && !faceOn()) faceSwitch(false); // gone without a yes: an answer that comes later counts no more
      panel = null;
      wipe = 0;
      say();
    },
    hasOld = () => {
      try {
        return !!localStorage.getItem(KEY + '-old');
      } catch (e) {
        return false;
      }
    };
  // Copies: -old is the way back after clearing, -bad a text that could not be read in full.
  const mem = {
    get: (k) => {
      try {
        return localStorage.getItem(k);
      } catch (e) {
        return null;
      }
    },
    set: (k, v) => {
      try {
        if (v === null) localStorage.removeItem(k);
        else localStorage.setItem(k, v);
        return true;
      } catch (e) {
        return false;
      }
    },
  };
  /** Throws copies away, of every world, so that something new finds room: 'bad' or 'old'. */
  function free(what) {
    guard(() => {
      const l = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
      l.filter((k) => k && /^(world|grow)-.*-(old|bad)$/.test(k) && k.endsWith(what)).forEach((k) => localStorage.removeItem(k));
    });
  }
  /** Writes several texts, all or none. Each is written over the old one; only when they do not fit is room made first, so the app may be closed at any point. */
  function swap(list) {
    const was = list.map(([k]) => [k, mem.get(k)]),
      put = (l) => l.filter(([, v]) => v !== null).every(([k, v]) => mem.set(k, v)) && l.filter(([, v]) => v === null).every(([k]) => mem.set(k, null)),
      back = () => {
        list.forEach(([k]) => mem.set(k, null));
        was.forEach(([k, v]) => mem.set(k, v));
      };
    if (window.DISKFULL) return false; // the disk would take the deletions but not the texts
    if (put(list)) return true;
    back();
    list.forEach(([k]) => mem.set(k, null));
    if (put(list)) return true;
    back();
    return false;
  }
  const anything = () => things.length + bin.length + cards.length + strokes.length + aside.things.length + aside.bin.length > 0 || !!work;
  function noRoom() {
    full = true;
    wipe = 0;
    ding(1);
    say();
  }
  function clearAll() {
    flush();
    if (anything()) {
      // without a way back nothing is cleared. The copy takes the place of the save, so it needs no room of its own.
      const o = saveText(30, 6);
      if (
        window.DISKFULL ||
        !(
          mem.set(KEY + '-old', o) ||
          (free('bad'),
          swap([
            [KEY, null],
            [KEY + '-old', o],
          ]))
        )
      )
        return noRoom();
    }
    const looked = JSON.stringify(state);
    things.forEach(dropBody);
    aside = { things: [], bin: [], top: {} };
    things = [];
    bin = [];
    cards = [];
    for (const k in state) delete state[k];
    seen = {};
    notes = {};
    leaveTable();
    work = null;
    job = null;
    chosen = null;
    stage = 'play';
    panel = null;
    if (def.start) guard(() => def.start(kit));
    if (def.first) begin({ ...def.first });
    flush();
    say();
    if (JSON.stringify(state) !== looked && V) rebuild(); // the place itself follows the state: season, stage, wall
  }
  /** What was cleared comes back, and what was made since takes its place, so the same button leads back again. */
  function unwipe() {
    const o = mem.get(KEY + '-old');
    if (!isObj(guard(() => JSON.parse(o)))) return;
    flush();
    if (
      !swap([
        [KEY, o],
        [KEY + '-old', anything() ? saveText(30, 6) : null],
      ])
    )
      return noRoom();
    loaded = false; // nothing is written while the pictures are being read: half of them would be saved as all
    saveAt = 0;
    down = null;
    things.forEach(dropBody);
    leaveTable();
    strokes = [];
    work = job = chosen = panel = tray = null;
    read(o)
      .catch(ill)
      .then(() => {
        if (dead) return;
        loaded = true;
        begun(true);
        rebuild();
      });
  }

  // ---- a picture of the place becomes a card to draw on
  function camera() {
    if (stage === 'chosen') choose(null);
    if (!V || !shown) return;
    if (cards.length) {
      panel = 'cards';
      ding(3);
      say();
    } else snap(-1);
  }
  function snap(i) {
    if (over || !V) return;
    if (def.rest) guard(() => def.rest(kit)); // the place stands still behind the card
    const had = cards[i],
      sheet = (photo) => {
        over = openCard(host, {
          photo,
          start: had && had.state,
          sound: { ding, play: (n) => play({ camera: 'shutter', land: 'step', flip: 'whoosh', stick: 'hang' }[n] || n) },
          toys: things
            .filter((t) => t.art)
            .slice(-10)
            .map((t) => ({ id: t.id, thumb: thumb(t.art) })),
          save: async (b, n) => (env.picture ? env.picture(b, n) : 'unavailable'),
          onClose: async (st) => {
            over = null;
            idle = now;
            const land = photo.width >= photo.height,
              q = composeCard(st, photo, land ? 360 : 270, land ? 270 : 360);
            try {
              await limit(q.ready, 2000);
            } catch (e) {
              /* stickers are extra */
            }
            let url = had && had.photo;
            if (!url) {
              const k = 512 / Math.max(photo.width, photo.height),
                c = el(Math.round(photo.width * k), Math.round(photo.height * k));
              c.getContext('2d').drawImage(photo, 0, 0, c.width, c.height);
              url = c.toDataURL('image/jpeg', 0.86);
            }
            const n = { state: st, photo: url, pic: (q.canvas || q).toDataURL('image/jpeg', 0.8) };
            if (had) cards[cards.indexOf(had)] = n;
            else {
              cards.push(n);
              if (cards.length > 6) cards.shift();
            }
            if (dead) return;
            ding(7);
            ding(9, 0.1);
            save();
            say();
            ui.pop('camera');
          },
        });
      };
    if (had) {
      const m = new Image();
      m.onload = () => sheet(m);
      m.src = had.photo;
    } else {
      V.shot();
      const v = V.renderer.domElement,
        w = Math.min(1100, v.width),
        c = el(w, Math.round((w * v.height) / v.width));
      c.getContext('2d').drawImage(v, 0, 0, w, c.height);
      sheet(c);
    }
  }

  // ---- remember everything
  let full = false,
    aside = { things: [], bin: [], top: {} }; // what this version cannot show; it is written back as it was
  /** Starts packing one picture that the next save needs. True: wait for it. */
  function packAll() {
    const L = work ? [work.art] : [];
    for (const t of things) for (const k in t.parts) L.push(t.parts[k]);
    for (const e of bin) {
      if (e.art && e.was) L.push(e.art);
      if (e.thing) for (const k in e.thing.parts) L.push(e.thing.parts[k]);
    }
    return L.some((a) => a && packSoon(a));
  }
  const save = (ms = 800) => {
    const t = now + ms / 1000;
    saveAt = saveAt ? Math.min(saveAt, t) : t;
  };
  function saveText(b, c) {
    sync();
    const own9 = ['draw', 'paint', 'chosen'],
      J = job && { kind: job.kind, part: job.part, id: job.id, data: job.data, data9: job.data9, fresh: job.fresh, back: job.back ? packArt(job.back) : undefined };
    const at9 =
      stage === 'draw'
        ? { s: 'draw', job: J, strokes: strokes.map(r3s) }
        : stage === 'paint'
          ? { s: 'paint', job: J, art: packArt(work.art) }
          : stage === 'chosen' && chosen
            ? { s: 'chosen', id: chosen.id }
            : !own9.includes(stage)
              ? { s: stage }
              : null;
    return JSON.stringify({
      ...aside.top,
      v: 1,
      at: Date.now(),
      port,
      t: tGoal,
      seen,
      notes,
      used: Math.round(used),
      state,
      now: at9,
      things: [...things.map(pack), ...aside.things],
      bin: [...aside.bin, ...(b ? bin.slice(-b).map((e) => (e.thing ? { i: e.i, thing: pack(e.thing) } : e.was ? { ...e, art: packArt(e.art) } : e)) : [])],
      cards: c ? cards.slice(-c) : [],
    });
  }
  function flush() {
    if (!loaded || dead || !met || asleep) return; // a resting world has saved; the save may be somebody else's by now
    saveAt = 0;
    const put = (s) => guard(() => (env.save ? env.save(s) !== false : mem.set(KEY, s)), false),
      sizes = [
        [30, 6],
        [12, 6],
        [4, 4],
        [0, 2],
        [0, 0],
      ],
      was = full;
    while (sizes.length > 1 && saveText(...sizes[0]).length > 1.5e6) sizes.shift();
    const all = saveText(...sizes[0]);
    let tight = !put(all);
    for (const w of ['bad', 'old']) if (tight) tight = (free(w), !put(all)); // copies go before anything that is alive or in the bin
    if (tight) sizes.slice(1).some((q) => put(saveText(...q)));
    full = tight || !!window.DISKFULL; // DISKFULL: from the app, when the device itself is full
    if (full) save(15000);
    if (full !== was) say();
  }
  function keepRaw(s) {
    ill('part of the save is unreadable');
    if (mem.set(KEY + '-bad', s)) return;
    free('bad');
    if (mem.set(KEY + '-bad', s)) return;
    free('old');
    if (!mem.set(KEY + '-bad', s))
      swap([
        [KEY, null],
        [KEY + '-bad', s],
      ]); // the same length once more does not fit: it changes its place
  }
  async function read(s) {
    const d = guard(() => JSON.parse(s), null),
      known = { lost: false, ids: new Set() },
      list = (l) => {
        if (l !== undefined && l !== null && !Array.isArray(l)) known.lost = true;
        const all = Array.isArray(l) ? l : [],
          good = all.filter(isObj);
        if (good.length < all.length) known.lost = true;
        return good;
      },
      plain = (o) => (isObj(o) ? o : {});
    things = [];
    bin = [];
    cards = [];
    aside = { things: [], bin: [], top: {} };
    if (!isObj(d)) {
      keepRaw(s);
      return false;
    }
    const { v, at, port: port9, t: t9, seen: seen9, notes: notes9, used: used9, state: state9, now: now9, things: th, bin: bn, cards: cd, ...top } = d;
    aside.top = top;
    const [T, B] = [list(th), list(bn)],
      opened = await Promise.all(T.map((o) => openThing(o, known)));
    opened.forEach((t, i) => (t ? things : aside.things).push(t || T[i]));
    const tossed = await Promise.all(
      B.map(async (e) => {
        if (isObj(e.thing)) {
          const thing = await openThing(e.thing, known);
          return thing && { i: num(e.i) ? e.i : 0, thing };
        }
        return e.was && okArt(e.art) ? { ...e, art: await openArt(e.art) } : isObj(e.card) && e.card.pic ? e : null;
      }),
    );
    tossed.forEach((e, i) => (e ? bin : aside.bin).push(e || B[i]));
    cards = list(cd).filter((c) => typeof c.pic === 'string' || !(known.lost = true));
    if (known.lost) keepRaw(s);
    for (const k in state) delete state[k];
    Object.assign(state, plain(state9));
    seen = plain(seen9);
    notes = plain(notes9);
    used = num(used9) ? used9 : 0;
    tGoal = tNow = num(t9) ? clamp(t9) : tGoal;
    if (typeof port9 === 'boolean' && port9 !== port) carryOver(port9);
    try {
      await resume(now9);
    } catch (e) {
      ill(e); // only the moment is lost, not what was made
      job = work = chosen = null;
      strokes = [];
      stage = 'play';
    }
    return true;
  }
  /** Goes on in the middle of what the child was doing. */
  async function resume(a) {
    stage = 'play';
    if (!isObj(a) || typeof a.s !== 'string') return;
    const openJob = async () => {
      job = { ...a.job, had: null };
      if (a.job.back) job.back = await openArt(a.job.back);
      const t = job.id && find(job.id);
      if ((job.id && !t) || !KINDS[job.kind]) {
        job = null;
        return false;
      }
      if (t) job.had = t.parts[job.part] || null;
      return true;
    };
    if (a.s === 'draw') {
      if (await openJob()) {
        strokes = linesOf(a.strokes);
        stage = 'draw';
        foresee();
      }
    } else if (a.s === 'paint') {
      const art = await openArt(a.art);
      if (await openJob()) {
        work = { art, undo: [], strokes: 1, born: -9, m: null, last: null };
        stage = 'paint';
      }
    } else if (a.s === 'chosen') {
      chosen = find(a.id) || null;
      stage = chosen ? 'chosen' : 'play';
    } else stage = a.s;
  }
  function carryOver(from) {
    // the same places in the other format of the screen
    const a = bounds(from),
      b = bounds();
    for (const t of things) {
      t.x = r3(lerp(b.x0, b.x1, clamp((t.x - a.x0) / (a.x1 - a.x0))));
      t.z = r3(lerp(b.z0, b.z1, clamp((t.z - a.z0) / (a.z1 - a.z0))));
      const h = t.data && t.data.home; // where it stood before a show
      if (Array.isArray(h)) t.data.home = [r3(lerp(b.x0, b.x1, clamp((h[0] - a.x0) / (a.x1 - a.x0)))), r3(lerp(b.z0, b.z1, clamp((h[1] - a.z0) / (a.z1 - a.z0))))];
    }
  }

  // ---- the ghost finger: shows a tool once. Only an empty paper shows it again, when nobody has touched the glass for a while
  let paperHint = null;
  function showGhost(key, pts) {
    if (!help.guide) return;
    if (key.startsWith('draw-')) paperHint = { key, pts, t: seen[key] ? now - 8 : now };
    if (seen[key]) return;
    ghost = { key, pts, t: now + 0.7 };
  }
  function remind() {
    if (stage !== 'draw' || strokes.length || down || panel || over || paused || ghost || !paperHint) return;
    if (now - idle < 3 || now - paperHint.t < 8) return;
    ghost = { ...paperHint, t: now };
    paperHint.t = now;
  }
  function drawGhost() {
    if (!ghost) return;
    const e = now - ghost.t,
      D = 2.6;
    if (e < 0) return;
    if (e > D || panel || over) {
      ghost = null;
      return;
    }
    if (!seen[ghost.key]) {
      seen[ghost.key] = 1;
      save();
    }
    const P = guard(() => (typeof ghost.pts === 'function' ? ghost.pts() : ghost.pts));
    if (!P || !P.length) {
      ghost = null;
      return;
    }
    const k = calm ? 0.999 : smooth(clamp(e / (D - 0.5))),
      n = Math.max(1, Math.floor(k * (P.length - 1)) + 1),
      a = clamp((D - e) / 0.4) * clamp(e / 0.25),
      p = P[Math.min(n, P.length) - 1];
    x.save();
    x.globalAlpha = a * 0.75;
    x.strokeStyle = '#fff';
    x.lineWidth = 12;
    x.lineCap = x.lineJoin = 'round';
    if (P.length > 2 && stage !== 'play') {
      if (stage === 'draw' && partOf(job).on !== 'scene') x.strokeStyle = '#8fa3dc';
      x.setLineDash([1, 22]);
      x.beginPath();
      P.slice(0, n).forEach((q) => x.lineTo(...q));
      x.stroke();
      x.setLineDash([]);
    }
    x.globalAlpha = a;
    hand(x, p[0], p[1], 1, true);
    x.restore();
  }
  const flat = [];
  function sparkle(p, n = 8) {
    if (calm) n = 3;
    for (let i = 0; i < n && flat.length < 80; i++) {
      const a = Math.random() * TAU,
        v = 40 + Math.random() * 130;
      flat.push({ x: p[0], y: p[1], a, v, t: now, c: ['#fff3a8', '#ff9ed2', '#9adfff', '#c5ff9a'][i % 4] });
    }
  }

  // ---- touch. One finger plays; a second one only changes the size of a chosen thing.
  let press = null,
    hit = { up: -1e4, x: -1e4, y: -1e4, id: '', was: new Map() }; // no tap yet: nowhere, not the corner where the way out is
  const REST = 700,
    middle = (b) => {
      const r = b.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    },
    places = () => new Map([...root.querySelectorAll('[data-act]')].map((b) => [b.dataset.act, middle(b)]));
  /** A button that has just come up where the finger tapped rests: the second tap of a slow double tap was meant for the old one.
      What stood there all the time answers at once, and so does everything further away. */
  function resting(b, x, y, t) {
    const id = b.dataset.act,
      m = hit.was.get(id),
      n = middle(b);
    if (id === hit.id || t > Math.max(hit.up, ui.changed) + REST || Math.hypot(x - hit.x, y - hit.y) > 110 * K) return false;
    return !m || Math.hypot(m[0] - n[0], m[1] - n[1]) > 24 * K;
  }
  const buttonAt = (e) => {
      const b = e.target.closest && e.target.closest('button');
      return b && root.contains(b) ? b : null;
    },
    wake = () => {
      snd.unlock();
      snd.setOn(sound);
      if (!wake.done) {
        wake.done = 1;
        snd.music(def.music || 'calm');
        snd.more();
      }
    };
  const buttonsNow = () => {
    if (now - freeAt > 0.3) {
      freeAt = now;
      taken = [...ui.taps.keys(), 'time'].map((k) => ui.rect(k)).filter(Boolean);
    }
    return taken;
  };
  /** The buttons at the sides of the glass while one plays, as [x0, x1, y0, y1]; also while one draws, when others are there. */
  let sides = null;
  const edgeNow = () => {
    const l = [...ui.taps.keys(), 'time']
      .map((k) => ui.rect(k))
      .filter((r) => r && r.w && r.y + r.h / 2 < H * 0.8 && (r.x + r.w / 2 < W * 0.25 || r.x + r.w / 2 > W * 0.75))
      .map((r) => [r.x, r.x + r.w, r.y, r.y + r.h]);
    sides = l.length > 2 ? { W, H, l } : sides;
  };
  const edge = () => (sides && sides.W === W && sides.H === H ? sides.l : [[W - (port ? 88 : 112), W, 0, Math.min(H * 0.7, port ? 450 : 580)]]); // not seen yet, or turned since: about there
  /** The x for a thing that would come to rest at x, z: beside the buttons at the edge of the glass, not under them, where no finger gets hold of it. */
  function fromUnder(t, x, z) {
    const f = frameOf(t),
      b = bodies.get(t.id);
    if (!f || !b) return x;
    const P = b.root.position,
      c = (b.centre ? b.centre() : P.clone().addScaledVector(b.box.c, b.root.scale.x)).clone();
    c.set(c.x + x - P.x, c.y + ground(x, z) - P.y, c.z + z - P.z);
    const u = H / (2 * Math.tan((V.cam.fov * Math.PI) / 360) * V.cam.position.distanceTo(c)),
      q = px(c),
      m = Math.min(f.w, 44);
    let X = q[0];
    for (const r of buttonsNow()) {
      const mid = r.x + r.w / 2;
      if (r.y + r.h / 2 > H * 0.8 || (mid > W * 0.25 && mid < W * 0.75) || q[1] < r.y - 20 || q[1] > r.y + r.h + 20) continue;
      if (mid > W / 2) X = Math.min(X, r.x - m - 6);
      else X = Math.max(X, r.x + r.w + m + 6);
    }
    return X === q[0] ? x : x + (X - q[0]) / u;
  }
  function gripOf() {
    if (stage !== 'chosen' || !chosen || !canOf(chosen).size) return null;
    const f = frameOf(chosen);
    if (!f) return null;
    const R = clamp(Math.hypot(f.w, f.h) + 16, 62, Math.min(W, H) * 0.42),
      hold = down && down.size,
      at = (a) => [f.x + Math.cos(a) * R, f.y + Math.sin(a) * R];
    if (!hold) buttonsNow();
    const clear = ([a, b]) =>
      a > 40 && b > 40 && a < W - 40 && b < H - 40 && !taken.some((q) => a > q.x - 38 && a < q.x + q.w + 38 && b > q.y - 38 && b < q.y + q.h + 38);
    const a = hold ? hold.a : ([0.25, 0.75, -0.25, -0.75, 0, 1, -0.5].map((q) => q * Math.PI).find((q) => clear(at(q))) ?? Math.PI * 0.25); // never under a button
    return { ...f, R, k: at(a), a };
  }
  let paused = false,
    taken = [],
    freeAt = -9;
  const many = new Set(); // fingers a world has taken for itself, see `hands`
  function onDown(e) {
    wake();
    if (!loaded) return;
    idle = now;
    if (ghost && now > ghost.t - 0.5) {
      seen[ghost.key] = 1;
      ghost = null;
    }
    if (over) return;
    const b = buttonAt(e);
    if (b) {
      e.preventDefault();
      const id = b.dataset.act;
      if (press || resting(b, e.clientX, e.clientY, e.timeStamp)) return;
      press = { p: e.pointerId, id, r: b.getBoundingClientRect(), x: e.clientX, y: e.clientY, t: e.timeStamp };
      const T = ui.taps.get(id);
      if (T && T.hold) {
        b.classList.add('hold');
        press.timer = setTimeout(() => {
          b.classList.remove('hold');
          press = null;
          T.hold();
        }, 1300);
      }
      return;
    }
    if (panel) {
      if (e.target.dataset && 'close' in e.target.dataset) closePanel();
      return;
    }
    if (e.target.closest && e.target.closest('[data-time]')) {
      e.preventDefault();
      if (ui.sun.touch()) return void ding(4);
      down = { id: e.pointerId, time: 1 };
      setTime(e);
      return;
    }
    if (e.target !== ink) return;
    e.preventDefault();
    const p = pos(e);
    if (def.hands && guard(() => def.hands('down', e.pointerId, p, kit))) {
      many.add(e.pointerId);
      return;
    }
    if (down) {
      if (down.id === e.pointerId || down.pinch) return;
      if (!down.q || !chosen || stage !== 'chosen') {
        if (!palm()) return;
        down = null; // what lies still is the ball of the hand: the finger that comes now is the one that draws
        onDown(e);
        return;
      }
      down.pinch = { id: e.pointerId, q: p, d: Math.max(30, Math.hypot(p[0] - down.q[0], p[1] - down.q[1])), s: chosen.s };
      if (down.carry) letGo(down, true);
      down.thing = null;
      return;
    }
    try {
      ink.setPointerCapture(e.pointerId);
    } catch (_) {
      /* a made-up touch in a test */
    }
    down = { id: e.pointerId, p, q: p, t: now, moved: false };
    const d = down;
    if (stage === 'draw') {
      strokes.push([toPaper(p).map(r3)]);
      d.draw = 1;
      ding(4, 0, 0.04);
      if (strokes.length === 1) soon('say', say); // the line first, the buttons with the next picture
      return;
    }
    if (stage === 'paint') {
      work.last = null;
      brushTo(d, p, p);
      if (!d.paint) d[beside(p) ? 'near' : 'turn'] = 1;
      return;
    }
    if (stage === 'chosen') {
      const G = gripOf();
      if (G && Math.hypot(p[0] - G.k[0], p[1] - G.k[1]) < 48) {
        d.size = { s: chosen.s, d: Math.max(24, Math.hypot(p[0] - G.x, p[1] - G.y)), c: [G.x, G.y], a: G.a, n: 0 };
        ding(5, 0, 0.06);
        return;
      }
    }
    d.thing = thingAt(p);
    if (d.thing) {
      ding(4, 0, 0.05);
      return;
    }
    d.free = 1;
    if (!(def.touch && guard(() => def.touch('down', p, kit)))) {
      sparkle(p);
      ding(1 + ((Math.random() * 5) | 0), 0, 0.05);
    } else d.used = 1;
  }
  /** Something rests on the glass and does nothing. Its dot goes away again. */
  function palm() {
    if (down.time || down.carry || down.size) return false;
    if (down.draw) {
      const s = strokes.at(-1),
        a = toGlass(s[0]);
      if (s.some((q) => Math.hypot(toGlass(q)[0] - a[0], toGlass(q)[1] - a[1]) > 16)) return false;
      strokes.pop();
      return true;
    }
    return !down.moved && now - down.t > 0.25;
  }
  function drawTo(s, p) {
    const q = toPaper(p).map(r3),
      l = s[s.length - 1];
    if (Math.hypot(q[0] - l[0], q[1] - l[1]) > 0.013) s.push(q);
  }
  /** Where the finger will be when the picture is on the glass, as the browser foresees it: only shown, never kept, and never far. */
  function aheadOf(e, p) {
    const q = e.getPredictedEvents && e.getPredictedEvents()[0];
    if (!q || !e.isTrusted) return null;
    const a = pos(q),
      m = Math.hypot(a[0] - p[0], a[1] - p[1]);
    return m > 1 ? [p[0] + ((a[0] - p[0]) * Math.min(m, 18)) / m, p[1] + ((a[1] - p[1]) * Math.min(m, 18)) / m, now] : null;
  }
  function onMove(e) {
    if (many.has(e.pointerId)) {
      idle = now;
      guard(() => def.hands('move', e.pointerId, pos(e), kit));
      return;
    }
    if (!down) return;
    if (down.pinch && e.pointerId === down.pinch.id) {
      down.pinch.q = pos(e);
      pinch();
      return;
    }
    if (e.pointerId !== down.id) return;
    if (down.time) {
      setTime(e);
      return;
    }
    const p = pos(e),
      d = down,
      o = d.q;
    if (Math.hypot(p[0] - d.p[0], p[1] - d.p[1]) > 12) d.moved = true;
    d.q = p;
    idle = now;
    if (d.pinch) {
      pinch();
      return;
    }
    if (d.draw) {
      const s = strokes[strokes.length - 1],
        n = s.length;
      // a finger is felt more often than pictures are shown: every place it told of belongs to the line
      for (const e9 of (e.getCoalescedEvents && e.getCoalescedEvents()) || []) drawTo(s, pos(e9));
      drawTo(s, p);
      d.ahead = aheadOf(e, p);
      if (s.length > n) {
        if (now - muteTo > 0.07) {
          muteTo = now;
          play('draw', { k: 1 - p[1] / H });
        }
        if (now - sparkAt > 0.06) {
          sparkAt = now;
          sparkle(p, 1);
        }
      }
      return;
    }
    if ((d.paint || d.near) && work) {
      brushTo(d, o, p);
      if (d.paint) d.near = 0;
      else if (d.moved && !beside(p)) {
        d.near = 0;
        d.turn = 1; // it went away from the body: it wants to see the other side
      }
      return;
    }
    if (d.turn && work && work.m) {
      work.turn = (work.turn || 0) + (p[0] - o[0]) * 0.01;
      return;
    }
    if (d.size && chosen) {
      const z = d.size,
        s = (z.s * Math.hypot(p[0] - z.c[0], p[1] - z.c[1])) / z.d;
      resize(chosen, s);
      const n = Math.round(chosen.s * 6);
      if (n !== z.n) {
        z.n = n;
        ding(clamp(n - 2, 0, 11), 0, 0.05, 0.4);
      }
      return;
    }
    if (d.thing && d.moved && !d.carry && canOf(d.thing).move && bodies.has(d.thing.id)) {
      const b = bodies.get(d.thing.id);
      sync();
      d.carry = { t: d.thing, x: d.thing.x, z: d.thing.z };
      b.held9 = true;
      if (b.held) guard(() => b.held(true));
      if (stage === 'chosen' && chosen !== d.thing) chosen = d.thing;
      ding(6, 0, 0.05);
      play('squeak');
      say();
    }
    if (d.carry) {
      carry(p);
      return;
    }
    if (d.free && d.used) guard(() => def.touch('move', p, kit));
    else if (d.free && d.moved && now - sparkAt > 0.05) {
      sparkAt = now;
      sparkle(p, 2);
    }
  }
  function pinch() {
    const z = down.pinch;
    if (chosen) resize(chosen, (z.s * Math.hypot(z.q[0] - down.q[0], z.q[1] - down.q[1])) / z.d);
    down.moved = true;
  }
  const overBin = (p) => {
    const r = ui.rect('drop-bin');
    return !!r && p[0] > r.x - 24 && p[0] < r.x + r.w + 24 && p[1] > r.y - 24;
  };
  function carry(p) {
    const c = down.carry,
      b = bodies.get(c.t.id);
    if (!b) return;
    if (!c.off) {
      const f = px(b.root.position.clone());
      c.off = [f[0] - down.p[0], f[1] - down.p[1]];
    }
    const f = floorAt([p[0] + c.off[0], p[1] + c.off[1]]);
    c.far = Math.max(c.far || 0, Math.hypot(p[0] - down.p[0], p[1] - down.p[1]));
    c.over = c.far > 80 && canOf(c.t).bin && overBin(p); // the bin may come up right under the finger: a small move must never throw away
    if (f) {
      const [a, z] = inside(f);
      c.to = [a, z];
    } else c.to = c.to || [c.x, c.z];
  }
  function letGo(d, home) {
    const c = d.carry,
      t = c.t,
      b = bodies.get(t.id);
    d.carry = null;
    if (b) {
      b.held9 = false;
      b.lift9 = 1;
      b.root.rotation.z = 0;
      if (b.held) guard(() => b.held(false));
    }
    if (!home && c.over && canOf(t).bin) {
      put(t, c.x, c.z);
      say();
      remove(t);
      return;
    }
    if (!home && def.drop && guard(() => def.drop(t, d.q, kit))) {
      if (things.includes(t)) put(t, c.x, c.z);
      save();
      say();
      return;
    }
    const to = home || !c.to ? [c.x, c.z] : [fromUnder(t, ...c.to), c.to[1]];
    put(t, ...to);
    if (!home) {
      const y = ground(...to);
      burst(to[0], y + 0.1, to[1] + 0.2, 12, 1);
      play('step');
      ding(3, 0, 0.07);
      jump(t);
    }
    save();
    say();
  }
  function onUp(e) {
    const c = e.type === 'pointercancel';
    if (many.delete(e.pointerId)) {
      guard(() => def.hands(c ? 'cancel' : 'up', e.pointerId, pos(e), kit));
      return;
    }
    if (press && press.p === e.pointerId) {
      const q = press;
      press = null;
      clearTimeout(q.timer);
      root.querySelectorAll('.hold').forEach((h) => h.classList.remove('hold'));
      const m = 34,
        a = q.r;
      if (c || e.clientX < a.left - m || e.clientX > a.right + m || e.clientY < a.top - m || e.clientY > a.bottom + m) return;
      if (panel && Math.hypot(e.clientX - q.x, e.clientY - q.y) > 24) return;
      hit = { up: e.timeStamp, x: e.clientX, y: e.clientY, id: q.id, was: places() };
      tapped(q.id);
      return;
    }
    if (!down) return;
    if (down.pinch && e.pointerId === down.pinch.id) {
      down.pinch = null;
      down.free = down.thing = null;
      down.dead = 1;
      return;
    }
    if (e.pointerId !== down.id) return;
    const d = down;
    down = null;
    idle = now;
    if (d.time) {
      save();
      return;
    }
    if (d.draw) {
      const s = twinOf(strokes[strokes.length - 1]);
      if (s) {
        s.twin = true;
        strokes.push(s);
        sparkle(toGlass(s[s.length - 1]), 6);
      }
      foresee();
      ding(4, 0, 0.04);
      sparkle(d.q, 6);
      save();
      return;
    }
    if (d.carry) {
      letGo(d, c);
      return;
    }
    if ((d.paint || d.near) && work && !c) brushTo(d, d.q, pos(e)); // a flick can end before the last move was told
    if (d.size || d.pinch || d.paint || d.near || d.turn || d.dead) {
      if (d.paint) say(); // the button of the finishes shows the new paint
      save();
      return;
    }
    if (d.free) {
      if (d.used) guard(() => def.touch('up', d.q, kit));
      else if (stage === 'chosen' && !d.moved) choose(null);
      return;
    }
    if (d.thing && !c) {
      const t = d.thing,
        b = bodies.get(t.id);
      if (!things.includes(t)) return;
      if (stage !== 'play' && stage !== 'chosen') {
        if (def.touch) guard(() => def.touch('thing', d.q, kit, t));
        return;
      }
      if (b && b.tap) guard(() => b.tap(d.q));
      else {
        jump(t);
        play('giggle', { who: things.indexOf(t) % 3 });
      }
      choose(t);
    }
  }
  function tapped(id) {
    if (!loaded) return;
    const T = ui.taps.get(id);
    idle = now;
    if (T && T.tap) guard(() => T.tap());
  }
  function onClick(e) {
    if (e.detail) return;
    const b = buttonAt(e);
    if (b) tapped(b.dataset.act);
  } // from the keyboard or a helper; fingers are answered in onUp
  function setTime(e) {
    const b = ui.time.getBoundingClientRect(),
      o = tGoal;
    tGoal = clamp(1 - (((e.clientY - b.top) / b.height) * ui.slide - 38) / (ui.slide - 76));
    if (Math.floor(o * 8) !== Math.floor(tGoal * 8)) ding(Math.round(tGoal * 9), 0, 0.05);
  }
  function onKey(e) {
    if (e.target === ui.time && /Arrow/.test(e.key)) {
      tGoal = clamp(tGoal + (/Up|Right/.test(e.key) ? 0.1 : -0.1));
      save();
      e.preventDefault();
    }
    if (e.key === 'Escape' && panel) closePanel();
  }

  // ---- one picture after another
  const qual = { n: 0, t: 0, softer: null, steady: false },
    SOFT = Math.min(1.5, window.devicePixelRatio || 1);
  function frame(ms) {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    const real = (ms - last) / 1000 || 0.016,
      r = clamp(real, 0, 0.05);
    last = ms;
    now += r;
    guard(() => paint9(r, real));
  }
  function paint9(r, real) {
    if (!loaded) return;
    if (over || paused) return;
    if (now - idle < 20) used += r;
    if (!down && (Math.abs(host.clientWidth - W * K) > 6 || Math.abs(host.clientHeight - H * K) > 6)) turnRound();
    if (lost && performance.now() - lost > 700) {
      lost = 0;
      rebuild();
    }
    if (retryAt && performance.now() > retryAt) {
      retryAt = 0;
      making = build();
    }
    if (making) slice(down ? 5 : shown ? 11 : 30); // behind the cover nothing moves: fewer, longer steps are done sooner
    pics9++;
    if (next9.length && pics9 >= next9[0][2]) {
      inside9 = true;
      guard(next9.shift()[1]);
      inside9 = false;
    }
    if (V && !making && !lost && place) {
      if (Math.abs(tNow - tGoal) > 0.001) {
        tNow = calm ? tGoal : lerp(tNow, tGoal, 0.07);
        V.tod(tNow);
        if (def.time) guard(() => def.time(tNow, kit));
      }
      if (world.visible) {
        if (place.step) guard(() => place.step(r, now));
        for (const t of things) {
          const b = bodies.get(t.id);
          if (!b) continue;
          if (b.step && !b.held9) {
            b.ills9 = b.ills9 || 0;
            if (b.ills9 < 3)
              try {
                b.step(r, now);
              } catch (e) {
                b.ills9++;
                ill(e);
              }
          }
          moveBody(t, b, r);
        }
        if (def.step) guard(() => def.step(r, now, kit));
        guard(() => stepView(r));
      }
      if (work && work.m) {
        const k = clamp((now - work.born) / 0.7),
          a = calm || k >= 1 ? 1 : Math.max(0.03, back(k));
        work.g.scale.set(work.scale, work.scale, work.scale * a);
        work.turn = down && down.turn ? work.turn || 0 : (work.turn || 0) * 0.94;
        work.m.rotation.y = work.turn + (calm || down ? 0 : Math.sin(now * 0.9) * 0.18 * Math.min(1, now - idle));
      }
      sparks.step(r);
      lag9 = lerp(lag9, Math.min(real, 0.1), 0.05);
      // the line under the finger goes first: when the chip is behind, the place behind the paper is drawn in every other picture
      const wait = down && down.draw && shown && lag9 > 0.02 && (skip9 = !skip9);
      if (!wait && V.render(!!down) && !shown && V.ready) hideCover();
      if (real < 0.06 && shown && !V.waiting && !qual.steady && dpr > SOFT && ++qual.n > 0) {
        qual.t += real;
        if (qual.n >= 150) {
          const a = qual.t / qual.n;
          if (qual.softer && a > qual.softer.a * 0.92) {
            dpr = qual.softer.dpr;
            qual.steady = true;
            V.resize(W, H, dpr * K);
          } else if (a > 1 / 48) {
            qual.softer = { a, dpr };
            dpr = Math.max(SOFT, dpr - 0.25);
            V.resize(W, H, dpr * K);
          }
          qual.n = -30;
          qual.t = 0;
        }
      }
    }
    ui.day(tGoal);
    drawInk();
    if (saveAt && now > saveAt && !down && (now > saveAt + 2 || !packAll())) flush();
  }
  let lag9 = 0.016,
    skip9 = false;
  function moveBody(t, b, r) {
    if (now - b.born < 0.8) fitScale(t, b);
    if (b.jump && now - b.jump < 0.55) {
      const k = (now - b.jump) / 0.55;
      b.root.scale.set(t.s * (1 - 0.1 * Math.sin(k * TAU)), t.s * (1 + 0.14 * Math.sin(k * TAU)), t.s);
    } else if (b.jump) {
      b.jump = 0;
      fitScale(t, b);
    }
    const c = down && down.carry;
    if (c && c.t === t && c.to) {
      const P = b.root.position,
        y = ground(...c.to) + 0.28,
        k = calm ? 1 : 1 - Math.exp(-r * 22),
        dx = c.to[0] - P.x;
      P.set(P.x + dx * k, lerp(P.y, y, k), lerp(P.z, c.to[1], k));
      b.lift9 = lerp(b.lift9 || 1, c.over ? 0.5 : 1.06, 0.25);
      b.root.rotation.z = calm ? 0 : clamp(-dx * 0.5, -0.35, 0.35) + (c.over ? Math.sin(now * 16) * 0.12 : 0);
      fitScale(t, b);
      if (V) V.stale();
    }
  }
  let blank9 = false;
  function drawInk() {
    // a layer without anything on it is left alone: clearing it would make the phone lay the whole glass over the place again
    const some = stage === 'draw' || (stage === 'paint' && work && !(work.m && shown)) || (stage === 'chosen' && chosen) || flat.length || ghost;
    if (some || !blank9) x.clearRect(0, 0, W, H);
    blank9 = !some;
    if (stage === 'draw') {
      const P = paper(),
        Q = partOf(job),
        scene = Q.on === 'scene';
      if (!scene) {
        x.fillStyle = 'rgba(12,20,56,.32)';
        x.fillRect(0, 0, W, H);
        for (const [c, m] of [
          ['#d9c9a8', 10],
          [Q.paper || '#fffdf6', 5],
        ]) {
          x.fillStyle = c;
          x.beginPath();
          x.roundRect(P.x - P.r - m, P.y - P.r - m, (P.r + m) * 2, (P.r + m) * 2, 42);
          x.fill();
        }
      }
      if (Q.under) {
        x.save();
        guard(() => Q.under(x, P, job, kit));
        x.restore();
      }
      x.lineCap = x.lineJoin = 'round';
      if (seen9 && strokes.length) {
        // the cloth is there already while it is being drawn
        x.beginPath();
        seen9.forEach((p) => x.lineTo(...toGlass(p, P)));
        x.closePath();
        x.fillStyle = Q.cloth || 'rgba(255,255,255,.5)';
        x.fill();
      }
      const A = down && down.draw && down.ahead && now - down.ahead[2] < 0.04 && down.ahead,
        T = down && down.draw && strokes.length ? twinOf(strokes[strokes.length - 1]) : null,
        L = (T ? [...strokes, T] : strokes).map((s) => s.map((p) => toGlass(p, P)));
      for (const [c, w] of scene
        ? [
            ['rgba(70,50,130,.4)', 20],
            ['#fffbe0', 11],
          ]
        : [
            ['rgba(27,42,99,.12)', 24],
            ['#1b2a63', 11],
          ]) {
        x.strokeStyle = c;
        x.lineWidth = w;
        x.beginPath();
        for (const s of L) {
          x.moveTo(...s[0]);
          x.lineTo(s[0][0] + 0.1, s[0][1]);
          s.forEach((p) => x.lineTo(...p));
          if (A && s === L[strokes.length - 1]) x.lineTo(A[0], A[1]);
        }
        x.stroke();
      }
    }
    if (stage === 'draw' && seen9 && strokes.length && !(down && down.draw)) {
      // the edge as it will be, over the lines, so that the help can be seen
      const P = paper();
      x.strokeStyle = '#ff4f9a';
      x.lineWidth = 4 + 5 * clamp(1 - (now - glow9) / 0.6);
      x.beginPath();
      seen9.forEach((p) => x.lineTo(...toGlass(p, P)));
      x.closePath();
      x.stroke();
    }
    if (stage === 'paint' && work && !(work.m && shown)) {
      const P = paper(),
        n = P.r * 0.9 * 2.3,
        a = work.art,
        q = ([u, v]) => [P.x + u * P.r * 0.9, P.y - v * P.r * 0.9];
      x.save();
      x.lineJoin = 'round';
      x.beginPath();
      a.points.forEach((p) => x.lineTo(...q(p)));
      x.closePath();
      cutPath(x, a.relief, q);
      x.strokeStyle = '#fff';
      x.lineWidth = 14;
      x.stroke();
      x.clip('evenodd');
      x.drawImage(a.tex, P.x - n / 2, P.y - n / 2, n, n);
      x.restore();
    } // the place is not there yet: paint on a flat one
    const G = !(down && down.carry) && gripOf();
    if (G) {
      x.save();
      x.strokeStyle = 'rgba(255,255,255,.95)';
      x.lineWidth = 5;
      x.setLineDash([2, 13]);
      x.lineCap = 'round';
      x.beginPath();
      x.arc(G.x, G.y, G.R, 0, TAU);
      x.stroke();
      x.setLineDash([]);
      x.translate(...G.k);
      x.fillStyle = '#ff8a1f';
      x.beginPath();
      x.arc(0, 0, 32 + (calm ? 0 : Math.sin(now * 5) * 2), 0, TAU);
      x.fill();
      x.stroke();
      x.rotate(G.a);
      x.beginPath();
      for (const s of [1, -1]) {
        x.moveTo(0, 0);
        x.lineTo(15 * s, 0);
        x.moveTo(8 * s, -7);
        x.lineTo(16 * s, 0);
        x.lineTo(8 * s, 7);
      }
      x.stroke();
      x.restore();
    }
    for (let i = flat.length - 1; i >= 0; i--) {
      const s = flat[i],
        a = (now - s.t) / 0.5;
      if (a >= 1) {
        flat.splice(i, 1);
        continue;
      }
      x.fillStyle = s.c;
      x.globalAlpha = 1 - a;
      x.beginPath();
      x.arc(s.x + Math.cos(s.a) * s.v * a, s.y + Math.sin(s.a) * s.v * a + 60 * a * a, 6 * (1 - a) + 1, 0, TAU);
      x.fill();
    }
    x.globalAlpha = 1;
    remind();
    drawGhost();
    ui.pulse(
      down || panel || now - idle < 3
        ? null
        : stage === 'draw' && strokes.length
          ? 'ready'
          : stage === 'paint' && work && work.strokes > 6 && now - idle > 5
            ? 'done'
            : null,
    );
  }
  function turnRound() {
    // the screen was turned: the same place in the new format, within one picture
    const was = port;
    sync();
    layout();
    if (V && !lost) {
      V.resize(W, H, dpr * K);
      if (FRAMED) plainView(); // other buttons, another format: looked for anew
      setCam();
      if (was !== port && place && place.turn) guard(() => place.turn(port));
    }
    if (was !== port) {
      carryOver(was);
      for (const e of bin) if (e.thing) [e.thing.x, e.thing.z] = inside([e.thing.x, e.thing.z]);
      things.forEach((t) => put(t));
      if (def.turned) guard(() => def.turned(port, kit));
    }
    say();
    if (work) seat();
    if (V && place) V.tod(tNow);
  }
  const kit = {
    THREE,
    root,
    world,
    stuff,
    state,
    calm,
    env,
    ding,
    play,
    burst,
    px,
    ground,
    floorAt,
    plane,
    ray,
    spot,
    artFrom,
    puffed,
    standing,
    shadow,
    skin,
    thumb,
    begin,
    recolour,
    add,
    choose,
    remove,
    bringBack,
    resize,
    remake,
    save,
    say,
    at: thingAt,
    ghost: showGhost,
    seen9: () => seen9,
    askFace,
    askVoice,
    soft: (v) => snd.soft && snd.soft(v),
    body: (t) => bodies.get(t.id) || null,
    find,
    picOf,
    button,
    sparkle,
    jump,
    frameOf,
    fromUnder,
    /** (x, y, half width, half height) of a box on the glass -> how much of it lies under buttons or beside the glass, 0..1. */
    hidden: () => coverer(boxesNow()),
    edge,
    plainView,
    clearView,
    /** How the world itself sees its place, before the picture is moved clear of the buttons: for "how far does the glass reach". */
    get fov() {
      return FRAMED ? fov9 : V.cam.fov;
    },
    /** The picture is on its way to another place on the glass. */
    get moving() {
      return !!FRAMED && (lookAt9 === 0 || Math.hypot(goal9.x - view9.x, goal9.y - view9.y) > 3 || Math.abs(goal9.z - view9.z) > 0.01);
    },
    paper,
    prewarm: (l) => V && V.prewarm(l),
    hero: (m) => V.hero(m),
    near: (a, b, d) =>
      things.filter((t) => {
        const q = where(t);
        return Math.hypot(q[0] - a, q[1] - b) < d;
      }),
    where,
    get sound() {
      return !!sound;
    },
    get covered() {
      return !!panel;
    },
    get hasTray() {
      return !!tray;
    },
    tray: (l) => {
      tray = l;
      ding(4);
      say();
    },
    mode: (m) => {
      if (work || job) return;
      chosen = null;
      tray = null;
      stage = m || 'play';
      save();
      say();
    },
    setTime: (t) => {
      tGoal = clamp(t);
      save();
    },
    bounds,
    inside,
    get things() {
      return things;
    },
    get bin() {
      return bin;
    },
    get chosen() {
      return chosen;
    },
    get stage() {
      return stage;
    },
    get t() {
      return tNow;
    },
    get port() {
      return port;
    },
    get W() {
      return W;
    },
    get H() {
      return H;
    },
    get now() {
      return now;
    },
    get ready() {
      return shown;
    },
    get job() {
      return job;
    },
    get full() {
      return things.length >= max;
    },
    get cam() {
      return V && V.cam;
    },
    get scene() {
      return V && V.scene;
    },
    get renderer() {
      return V && V.renderer;
    },
    get view() {
      return V;
    },
    get place() {
      return place;
    },
  };
  kit.kit = kit;

  // ---- start and stop
  const stop1 = (e) => {
      if (!panel) e.preventDefault();
    },
    hide = () => {
      if (document.hidden) snd.suspend();
      else snd.resume();
      if (down && down.carry) letGo(down, true);
      down = null;
      flush();
    },
    err = (e) => ill(e.error || e.reason || e.message);
  const on = [
    [root, 'pointerdown', onDown],
    [window, 'pointermove', onMove],
    [window, 'pointerup', onUp],
    [window, 'pointercancel', onUp],
    [root, 'click', onClick],
    [root, 'keydown', onKey],
    [root, 'touchmove', stop1],
    [root, 'gesturestart', stop1],
    [root, 'dblclick', stop1],
    [root, 'contextmenu', stop1],
    [window, 'error', err],
    [window, 'unhandledrejection', err],
    [window, 'pagehide', hide],
    [document, 'visibilitychange', hide],
    [window, 'voice-changed', voiceSay],
  ];
  on.forEach(([a, k, f]) => a.addEventListener(k, f, { passive: false }));
  layout();
  paintCover();
  let text = null;
  try {
    text = env.load ? env.load() : localStorage.getItem(KEY);
  } catch (e) {
    /* nothing to be read */
  }
  function begun(had) {
    if (def.start) guard(() => def.start(kit));
    if (!things.length && stage === 'play' && def.first && !(had && bin.length)) begin({ ...def.first });
    say();
  }
  (text ? read(text).catch(ill) : Promise.resolve()).then(() => {
    const go = () => {
      late = null;
      loaded = true;
      paintCover();
      begun(!!text);
      making = build();
    };
    if (dead) return;
    if (asleep) late = go;
    else go();
  });
  if (!asleep) raf = requestAnimationFrame(frame);
  const glass = (a, b) => {
    const o = root.getBoundingClientRect();
    return [Math.round(o.left + a * K), Math.round(o.top + b * K)];
  };
  return {
    kit,
    pause: (v) => {
      if (v && !paused && def.rest) guard(() => def.rest(kit));
      paused = !!v; // the door stands before the place
      if (!v) idle = now;
    },
    /** Got ready while another world is played in: a little work, and true when nothing is left to do. Nothing moves, sounds or is saved meanwhile. */
    work(ms) {
      if (dead || !asleep) return true;
      if (late) return (late(), false);
      if (!loaded) return false;
      if (retryAt) {
        if (performance.now() > retryAt) {
          retryAt = 0;
          making = build();
        }
        return false;
      }
      if (making) return (slice(ms), false);
      if (!V || !place) return tries > 5;
      if (V.waiting || !V.ready) V.render();
      return V.ready && !V.waiting;
    },
    /** The child goes to another world and this one stays as it is, ready to come back at once. */
    rest() {
      if (asleep) return V && V.rest();
      if (down && down.carry) letGo(down, true);
      down = null;
      clearTimeout(press && press.timer);
      if (def.rest) guard(() => def.rest(kit));
      flush();
      asleep = true;
      cancelAnimationFrame(raf);
      snd.rest();
      if (V) V.rest();
    },
    wake() {
      if (!asleep || dead) return;
      asleep = false;
      met = true;
      paused = false;
      help = getHelp(); // changed in another world meanwhile: it counts for the next drawing, what is there stays
      helpWas = help.tidy;
      if (!help.guide) ghost = paperHint = null;
      sound = S.on !== false;
      snd.wake();
      snd.setOn(sound);
      if (V) {
        V.wake();
        V.resize(W, H, dpr * K);
      }
      if (late) late();
      ui.notch(env.notch ? env.notch() : [0, 0, 0, 0], K);
      idle = now;
      last = performance.now();
      if (loaded) say();
      if (work) seat(); // what lies on the table was laid out before the glass could be measured
      frame(last); // the first picture at once
    },
    use: () => V && V.use(),
    get made() {
      return V ? V.made : 0;
    },
    get whole() {
      return shown && !making && !V.waiting && !over && stage !== 'show';
    },
    /** There is something to look at and to touch. */
    get seen() {
      return shown || (loaded && (stage === 'draw' || stage === 'paint'));
    },
    get lost() {
      return !!(lost || (V && V.lost));
    },
    get weight() {
      return V ? V.renderer.info.memory.textures * 1.4 + 6 : 0; // MB, about
    },
    silent: () => {
      if (S.asked || !sound) return;
      sound = false;
      snd.setOn(false);
      say();
    },
    cloud: () => {
      if (panel === 'grown') say();
    },
    stop: () => {
      if (dead) return;
      if (down && down.carry) letGo(down, true);
      flush();
      dead = true;
      cancelAnimationFrame(raf);
      clearTimeout(press && press.timer);
      on.forEach(([a, k, f]) => a.removeEventListener(k, f));
      if (over) {
        try {
          (over.close || over.stop || (() => {})).call(over);
        } catch (e) {
          /* closing anyway */
        }
      }
      leaveTable();
      making = null;
      things.forEach(dropBody);
      if (def.stop) guard(() => def.stop(kit)); // after its things: they may still need what the world holds
      if (V) V.dispose();
      V = null;
      snd.close();
      ui.stop();
    },
    /** For tests: would a tap on this button be passed over just now? */
    resting: (id) => {
      const b = root.querySelector(`[data-act="${id}"]`);
      return !!b && resting(b, ...middle(b), performance.now());
    },
    debug: () => ({
      world: def.id,
      stage: loaded ? stage : 'making',
      full,
      ready: shown,
      waiting: V ? V.waiting : -1,
      pushed: V ? V.pushed : 0,
      dpr,
      ills,
      undo: work ? work.undo.length : strokes.length,
      bin: bin.length,
      cards: cards.length,
      part: job ? job.part : null,
      job: job ? job.kind : null,
      desk: work && work.g ? [...work.g.position.toArray(), work.g.scale.x] : null,
      panel,
      tray: !!tray,
      over: !!over,
      t: tGoal,
      sound,
      size: [W, H, K],
      kinds: Object.keys(KINDS),
      chosen: chosen && chosen.id,
      ghost: !!ghost,
      calls: V ? V.renderer.info.render.calls : 0,
      triangles: V ? V.renderer.info.render.triangles : 0,
      bytes: (() => {
        try {
          return (localStorage.getItem(KEY) || '').length;
        } catch (e) {
          return 0;
        }
      })(),
      paper:
        loaded && (stage === 'draw' || stage === 'paint')
          ? (() => {
              const P = paper();
              return [...glass(P.x, P.y), Math.round(P.r * K)];
            })()
          : null,
      view: FRAMED ? [view9.z, view9.x, view9.y].map(r3) : null,
      grip: (() => {
        const g = gripOf();
        return g ? glass(...g.k) : null;
      })(),
      things: things.map((t) => {
        const f = frameOf(t),
          p = f ? glass(f.x, f.y) : [-1, -1];
        return {
          id: t.id,
          kind: t.kind,
          x: p[0],
          y: p[1],
          r: f ? Math.round(Math.max(f.w, f.h) * K) : 0,
          s: r3(t.s),
          alive: bodies.has(t.id),
          at: [t.x, t.z],
          parts: Object.keys(t.parts),
          selected: chosen === t,
        };
      }),
    }),
  };
}

/** One world alone, for its builder: the same env as in worlds.js, kept in this page. */
export function solo(w, opt = {}) {
  const KEY = `world-${w.id}-v1`;
  return w.start(opt.host, {
    load: () => localStorage.getItem(KEY),
    save: (s) => {
      try {
        localStorage.setItem(KEY, s);
        return true;
      } catch (e) {
        return false;
      }
    },
    sound: {
      on: true,
      set(v) {
        this.on = v;
      },
    },
    lang,
    notch: () => (window.NOTCH ? window.NOTCH() : [0, 0, 0, 0]),
    door: () => {
      window.DOOR = (window.DOOR || 0) + 1;
    },
    picture: opt.save,
    health: () => {},
  });
}
