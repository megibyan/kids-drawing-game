// The editor of a child: hair, eyes, skin and small things on the face, chosen by pictures and seen on the figure at once.
// What was chosen is data of the thing: t.data.look = { hair, len, hairC, eye, iris, skin, extra }, only what differs from CAST has to be there.
// state.looks keeps the look of every child of CAST, so it is the same child again when it comes back.
import { PIC, clamp } from './worldkit.js';
import { CAST, STYLES, EYES, HAIRS, IRISES, SKINS, X, withLook, lookOf } from './dress-body.js';
import { faceOf, EDIT } from './dress-pics.js';
import { faceCan, faceOn } from './face.js';
import { createMirror } from './dress-mirror.js';

export const STAGE = 'avatar';
const PI = Math.PI,
  castOf = (k) => CAST.find((c) => c.id === k) || CAST[0],
  isLook = (l) => !!l && typeof l === 'object' && !Array.isArray(l),
  same = (a, b) => JSON.stringify(lookOf(a)) === JSON.stringify(lookOf(b)) && a.hairC === b.hairC && a.skin === b.skin && a.iris === b.iris,
  copy = (l) => (isLook(l) ? { ...l } : null);
let E = null; // the open editor: { id, begin, redo, page, yaw, ... }

/** The child of a thing as it looks now. */
export const kidOf = (t) => withLook(castOf(t.data.k), t.data.look);
/** A child of CAST for the tray: as it stands on the stage, or as it was seen last. */
export function kidNamed(kit, k) {
  const t = kit.things.find((q) => q.kind === 'child' && q.data.k === k),
    l = kit.state.looks;
  return withLook(castOf(k), t ? t.data.look : isLook(l) ? l[k] : null);
}
/** Data for a child that comes on the stage or takes the place of another one: it brings its own look. */
export function dataFor(kit, k, data = {}) {
  const l = isLook(kit.state.looks) ? copy(kit.state.looks[k]) : null;
  data.k = k;
  delete data.look;
  if (l) data.look = l;
  return data;
}

// ---------------------------------------------------------------- what can be chosen
const ROWS = {
  hair: { name: 'Hair', list: STYLES },
  len: { name: 'How long the hair is', list: [0, 1, 2] },
  hairC: { name: 'Colour of the hair', list: HAIRS.map((_, i) => i) },
  eye: { name: 'Eyes', list: Object.keys(EYES), close: true },
  iris: { name: 'Colour of the eyes', list: IRISES.map((_, i) => i), close: true },
  skin: { name: 'Skin', list: SKINS.map((_, i) => i) },
  extra: { name: 'Freckles and glasses', list: [0, X.freckles, X.rosy, X.round, X.square] },
};
const NAMES = {
  fuzz: 'Very short hair',
  tousle: 'Tousled hair',
  bowl: 'Straight fringe',
  bob: 'Smooth hair with a parting',
  long: 'Straight hair',
  wavy: 'Wavy hair',
  curly: 'Curls',
  afro: 'A round cloud of curls',
  puffs: 'Two clouds of curls',
  locs: 'Locs',
  braids: 'Plaits',
  pony: 'Ponytail',
  buns: 'Two buns',
  bun: 'A bun',
  round: 'Round eyes',
  big: 'Big sparkling eyes',
  almond: 'Almond eyes',
  sleepy: 'Sleepy eyes',
  lashes: 'Long lashes',
  dots: 'Little button eyes',
};
const LENS = ['Short hair', 'Middle hair', 'Long hair'],
  EXTRAS = { 0: 'Nothing on the face', 1: 'Freckles', 2: 'Rosy cheeks', 4: 'Round glasses', 8: 'Blue glasses' };
const nameOf = (row, v) => (row === 'len' ? LENS[v] : row === 'extra' ? EXTRAS[v] : NAMES[v] || ROWS[row].name);
/** Freckles, red cheeks and one pair of glasses can be worn together; a second tap takes them off again. */
const mixExtra = (now, v) => (!v ? 0 : v >= X.round ? (now & 3) | (now & v ? 0 : v) : now ^ v);

const figOf = (kit, t) => {
  const b = t && kit.body(t);
  return (b && b.fig) || null;
};
const kidIn = (kit) => (E && kit.find(E.id)) || null;
/** The figure takes on what the data say; its clothes and its pose stay. */
function show(kit, t) {
  const f = figOf(kit, t);
  if (f) f.body.restyle(kidOf(t));
  if (kit.view) kit.view.stale();
}
function put(kit, t, look) {
  if (look) t.data.look = look;
  else delete t.data.look;
  const all = isLook(kit.state.looks) ? { ...kit.state.looks } : {};
  if (look) all[t.data.k] = { ...look };
  else delete all[t.data.k];
  kit.state.looks = all;
  show(kit, t);
  kit.save();
}
/** One answer to every tap: a sound, a few sparks, and the child shows what is new. */
function react(kit, t, row, i) {
  const f = figOf(kit, t);
  kit.ding(clamp(2 + (i % 8), 0, 11));
  if (!f) return;
  const g = f.body.root.position,
    hair = row === 'hair' || row === 'len' || row === 'hairC' || row === 'all';
  kit.play(hair ? 'rub' : 'squeak');
  if (kit.calm) return;
  kit.burst(g.x, hair ? 1.2 : 0.95, g.z + 0.25, 10, 0.8);
  if (hair) E.shake = 0;
  // eyes stay open while they are being chosen
  if (row === 'all') f.mover.play('joy');
  else if (!hair) f.mover.play(row === 'skin' ? 'giggle' : 'wow');
}
function pick(kit, row, v, i) {
  const t = kidIn(kit);
  if (!t) return;
  const K = kidOf(t),
    look = { ...(copy(t.data.look) || {}), [row]: row === 'extra' ? mixExtra(K.extra, v) : v };
  E.redo = null;
  put(kit, t, look);
  react(kit, t, row, i);
  kit.say();
}
/** Where the way back leads: to the look at the beginning; from there to what was just left; and else to the child as it once came. */
function wayBack(t) {
  const K = kidOf(t),
    first = withLook(castOf(t.data.k), E.begin);
  if (!same(K, first)) return { look: E.begin, redo: copy(t.data.look) || {} };
  if (E.redo) return { look: E.redo, redo: null };
  if (!same(K, withLook(castOf(t.data.k)))) return { look: null, redo: copy(t.data.look) };
  return null;
}
function undo(kit) {
  const t = kidIn(kit),
    w = t && wayBack(t);
  if (!w) return;
  E.redo = w.redo;
  put(kit, t, copy(w.look));
  react(kit, t, 'all', 0);
  kit.say();
}
function surprise(kit) {
  const t = kidIn(kit);
  if (!t) return;
  const now = lookOf(kidOf(t)),
    any = (l) => l[(Math.random() * l.length) | 0],
    other = (row) => any(ROWS[row].list.filter((v) => v !== now[row]));
  E.redo = null;
  put(kit, t, {
    hair: other('hair'),
    len: any([0, 1, 1, 2, 2]),
    hairC: other('hairC'),
    eye: other('eye'),
    iris: other('iris'),
    skin: other('skin'),
    extra: any([0, 0, 0, X.freckles, X.rosy, X.round, X.square, X.freckles | X.round]),
  });
  react(kit, t, 'all', 5);
  kit.play('surprise');
  kit.say();
}

// ---------------------------------------------------------------- open and close
export function openEditor(kit, t) {
  if (!t) return;
  kit.state.cur = t.id;
  E = { id: t.id, begin: copy(t.data.look), redo: null, page: null, yaw: 0, shake: 9 };
  kit.mode(STAGE);
  kit.play('open');
  kit.ding(6);
}
function closeEditor(kit) {
  const t = kidIn(kit),
    f = figOf(kit, t);
  leaveEditor(kit);
  kit.mode('play');
  kit.ding(7);
  if (f) f.mover.play('joy');
  kit.play('giggle');
}
/** Also when the world is left in the middle: the look is saved with every tap, so there is nothing else to do. */
export function leaveEditor(kit) {
  if (E && E.mirror) E.mirror.close();
  if (E && E.pane) E.pane.remove();
  const f = kit && figOf(kit, kidIn(kit));
  if (f) f.mover.yaw = 0;
  E = null;
}
// ---------------------------------------------------------------- the magic mirror
/** From the editor or straight from the tray. Without the word of a grown-up there is first a card that asks for it. */
export function openMirror(kit, t) {
  if (!faceOn()) {
    kit.askFace(() => openMirror(kit, t));
    return;
  }
  const q = t || kidIn(kit);
  if (!q) return;
  if (kit.stage !== STAGE) openEditor(kit, q);
  if (!E || E.mirror || kit.stage !== STAGE) return;
  E.page = null;
  E.yaw = 0;
  E.shake = 9;
  const id = q.id,
    me = () => kit.find(id);
  E.mirror = createMirror(kit, {
    begin: copy(q.data.look),
    fig: () => figOf(kit, me()),
    kid: () => kidOf(me()),
    cast: () => castOf(me().data.k),
    put: (look) => me() && put(kit, me(), look),
    say: () => kit.say(),
    away: () => {
      if (E && E.mirror) {
        E.mirror.close();
        E.mirror = null;
      }
      kit.say();
    },
  });
  kit.play('whoosh');
  kit.ding(3);
  kit.say();
}
export const mirrorButton = (kit, t) => ({ id: 'mirror', name: 'The magic mirror', pic: EDIT.mirror(kidOf(t)), bg: '#fff1c4', tap: () => openMirror(kit, t) });
/** The place stands still: nobody looks into the camera now. */
export const restEditor = () => E && E.mirror && E.mirror.rest();
export const theMirror = () => (E && E.mirror) || null; // for tests
/** The button in the tray of the children. */
export const editorButton = (kit, t) => ({
  id: 'avatar',
  name: 'Change how this child looks',
  pic: EDIT.open(kidOf(t)),
  bg: '#fff1c4',
  tap: () => openEditor(kit, t),
});

export function editorButtons(kit) {
  if (!E) wake(kit);
  const t = kidIn(kit);
  if (!t) return [{ id: 'look-done', name: 'Ready', pic: PIC.check, bg: '#1f9d57', tap: () => closeEditor(kit) }];
  const glass = E.mirror && E.mirror.buttons();
  if (glass) return glass;
  const K = { ...kidOf(t), eyed: 1 },
    turn = (page) => () => {
      E.page = page;
      kit.ding(page ? 4 : 2);
      kit.say();
    },
    row = ROWS[E.page];
  if (row) {
    const now = lookOf(K);
    return [
      { id: 'look-back', name: 'Back', pic: PIC.back, tap: turn(null) },
      ...row.list.map((v, i) => ({
        id: `look-${E.page}-${v}`,
        name: nameOf(E.page, v),
        pic: faceOf({ ...withLook(K, { [E.page]: v }), eyed: 1 }, 88, !!row.close),
        on: E.page === 'extra' && v ? (now.extra & v) > 0 : now[E.page] === v,
        tap: () => pick(kit, E.page, v, i),
      })),
    ];
  }
  const w = wayBack(t);
  return [
    ...(faceCan() ? [mirrorButton(kit, t)] : []),
    ...Object.keys(ROWS).map((id) => ({ id: 'look-' + id, name: ROWS[id].name, pic: EDIT[id](K), tap: turn(id) })),
    { id: 'look-dice', name: 'A surprise', pic: EDIT.dice, bg: '#fff1c4', tap: () => surprise(kit) },
    {
      id: 'look-undo',
      name: 'The look from before',
      pic: w ? EDIT.undo({ ...withLook(castOf(t.data.k), w.look), eyed: 1 }) : '',
      off: !w,
      tap: () => undo(kit),
    },
    { id: 'look-done', name: 'Ready', pic: PIC.check, bg: '#1f9d57', tap: () => closeEditor(kit) },
  ];
}
/** The page was opened again in the middle of it. */
function wake(kit) {
  const t = kit.things.find((q) => q.id === kit.state.cur && q.kind === 'child') || kit.things.find((q) => q.kind === 'child');
  E = { id: t && t.id, begin: t ? copy(t.data.look) : null, redo: null, page: null, yaw: 0, shake: 9 };
}

// ---------------------------------------------------------------- the child before the camera
/** A sheet of glass over the stage: a finger turns the child, and cannot carry anybody away meanwhile. */
function pane(kit) {
  const ink = document.querySelector('.xt.wk canvas[aria-label]');
  if (!ink) return;
  const p = document.createElement('div');
  p.dataset.pane = 'avatar';
  p.style.cssText = 'position:absolute;inset:0;touch-action:none';
  ink.after(p);
  const stop = (e) => {
    if (!E || !E.hold || E.hold.id !== e.pointerId) return;
    const h = E.hold;
    E.hold = null;
    E.rest = 1.6;
    const f = figOf(kit, kidIn(kit));
    if (h.moved || e.type !== 'pointerup' || !f) return;
    f.mover.play('giggle');
    kit.play('giggle');
  };
  const glass = (type) => (e) => {
    if (!E || !E.mirror) return;
    const r = p.getBoundingClientRect();
    if (type === 'down') p.setPointerCapture(e.pointerId);
    E.mirror.touch(type, e.pointerId, [((e.clientX - r.left) / r.width) * kit.W, ((e.clientY - r.top) / r.height) * kit.H]);
  };
  for (const [n, type] of Object.entries({ pointerdown: 'down', pointermove: 'move', pointerup: 'up', pointercancel: 'cancel' })) p.addEventListener(n, glass(type));
  p.addEventListener('pointerdown', (e) => {
    if (!E || E.hold || E.mirror) return;
    p.setPointerCapture(e.pointerId);
    E.hold = { id: e.pointerId, x: e.clientX, yaw: E.yaw, moved: false };
    E.shake = 9;
  });
  p.addEventListener('pointermove', (e) => {
    if (!E || !E.hold || E.hold.id !== e.pointerId) return;
    const d = e.clientX - E.hold.x;
    if (Math.abs(d) > 8) E.hold.moved = true;
    if (E.hold.moved) E.yaw = E.hold.yaw + (d / p.clientWidth) * PI * 1.6;
  });
  p.addEventListener('pointerup', stop);
  p.addEventListener('pointercancel', stop);
  E.pane = p;
}
/** Every frame, after the figures were placed. */
export function stepEditor(kit, dt) {
  if (kit.stage !== STAGE) {
    if (E) leaveEditor(kit);
    return;
  }
  if (!E) wake(kit);
  const t = kidIn(kit);
  if (!t) {
    // it was taken away on another device
    leaveEditor();
    kit.mode('play');
    return;
  }
  if (!E.pane || !E.pane.isConnected) pane(kit);
  for (const q of kit.things) {
    const f = q.kind === 'child' && figOf(kit, q);
    if (f) f.body.root.visible = q === t;
  }
  const f = figOf(kit, t);
  if (!f) return;
  if (E.mirror) {
    E.hold = null;
    return E.mirror.step(dt);
  }
  if (!E.hold && (E.rest = (E.rest || 0) - dt) < 0) {
    E.yaw = Math.atan2(Math.sin(E.yaw), Math.cos(E.yaw)) * Math.exp(-dt * 3.5); // the face comes back by itself
  }
  E.shake += dt;
  const s = E.shake / 1.5; // new hair is shown from both sides, and swings
  f.mover.yaw = E.yaw + (s < 1 ? Math.sin(s * PI * 2) * 1.05 * (1 - s * s) : 0);
}
/** Eye and aim of the camera: head and shoulders big in the room above the buttons. `foot` = where they begin, 0 top to 1. */
export function editorView(kit, foot, tv) {
  if (E && E.mirror && !E.mirror.out) return E.mirror.view(foot, tv);
  const t = kidIn(kit) || { x: 0, z: 0 },
    port = kit.port,
    y0 = port ? 0.42 : 0.56,
    y1 = 1.4,
    top = port ? 0.03 : 0.02,
    room = Math.max(0.3, foot - top - 0.01),
    side = (port ? 0.345 : 0.4) / Math.max(0.2, 1 - (port ? 190 : 230) / kit.W), // the columns of buttons at both sides stay free
    hh = Math.max((y1 - y0) / room / 2, (side * kit.H) / kit.W),
    d = hh / tv,
    y = (y0 + y1) / 2 + (top + room / 2 - 0.5) * 2 * hh;
  const x = t.x + (port ? 0.045 : 0); // a little to the left: the column on the right is the longer one
  return [x, y + d * 0.05, t.z + d, x, y, t.z];
}
