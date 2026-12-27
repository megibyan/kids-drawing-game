// The dress-up stage. The child draws over a figure, and what was drawn becomes cloth that the figure wears, twirls and shows.
// Figures and clothes are things of the kit, so choosing, changing, the bin and saving come from there. A piece of clothing knows
// in `data` who wears it: on = id of a figure, null = it hangs on a stand on the stage, 'box' = it lies in the wardrobe.
import { softCover } from './cover.js';
import * as THREE from 'three';
import { makeWorld, PIC, pic, at, crayon, badge, clamp, lerp } from './worldkit.js';
import { holesOf, sparksOf } from './relief.js';
import { finishIcons } from './finish.js';
import { makeBody, CAST } from './dress-body.js';
import { Mover } from './dress-pose.js';
import { WANTS } from './dress-want.js';
import { makeWants, perRow } from './wants.js';
import { CLOTH_BONES, CUTS, ClothMover, wearCloth, tuckIn, readPlace, kindOf, clothTime, clothSamples, boxOf, cutLegs } from './cloth.js';
import { buildStage, SETS, MOODS, WALL } from './dress-stage.js';
import { faceOf, ART, setPic, FABRICS } from './dress-pics.js';
import { neat } from './help.js';
import { createPlays, MODES, pieceBody, pieceTools, pieceSamples, FRIEND_PIC } from './dress-play.js';
import { starArt, starTable, turned } from './star.js';
import { mirrorSamples } from './dress-mirror.js';
import { faceCan } from './face.js';
import { MIRROR } from './dress-glass.js';
import { STAGE, kidOf, kidNamed, dataFor, editorButton, editorButtons, editorView, stepEditor, leaveEditor, restEditor, mirrorButton, toMirror, stepAsk, theMirror } from './dress-avatar.js';

const PI = Math.PI,
  UNIT = 0.8,
  MID = 0.72,
  MOST = 4,
  SIGNS = 8,
  ON_STAND = 1.4,
  WORN = 1.6; // the paper is 2 * UNIT doll units wide and MID is its middle
// The table's glossy look stands for silk here and its crystals for glass; the buttons get the fitting pictures while this world is open.
const FABRIC = { glass: 'silk', candy: 'glass', glitter: 'glitter', wool: 'wool', metal: 'metal', glow: 'glow' };
const onStage = (kit) => kit.stage === 'show' || (!!S && !!S.plays && S.plays.on); // the camera of the audience
const DECOR = { motif: 1, star: 1 }; // parts that lie on a garment and have no place on the child of their own
const RANK = { shoes: 0, trousers: 0, top: 1, skirt: 2, dress: 2 };
const rankOf = ({ kind, box }) => (kind === 'trousers' && box.y1 > 0.68 ? RANK.dress : RANK[kind] || 0); // with two legs, but from the shoulders down: an open coat goes over trousers
const r3 = (v) => Math.round(v * 1000) / 1000;
let S = null; // what belongs to the running world: made in start(), forgotten in stop()

// ---------------------------------------------------------------- where things are
const kids = (kit) => kit.things.filter((t) => t.kind === 'child');
const clothes = (kit) => kit.things.filter((t) => t.kind === 'cloth');
const wornBy = (kit, id) => clothes(kit).filter((t) => t.data.on === id);
const isSignOf = (t) => !!t.data.slot && !t.data.want && kindOf(t.data.slot, pointsOf(t)) === 'sign';
const who = (kit) => kids(kit).find((t) => t.id === kit.state.cur) || kids(kit)[0] || null;
const figure = (kit, id) => {
  const t = id && kit.find(id),
    b = t && t.kind === 'child' && kit.body(t);
  return b ? b.fig : null;
};
const toDoll = (art, back) =>
  art.points.map(([x, y]) => [r3((art.frame.x + x * art.frame.s) * UNIT * (back ? -1 : 1)), r3((art.frame.y + y * art.frame.s) * UNIT + MID)]);
const pointsOf = (t) => {
  const back = t.data.view === 'back',
    p = toDoll(t.art, back);
  if (back) return p.reverse();
  return cutLegs(
    p,
    t.art.lines.map((l) => l.map(([x, y]) => [x * UNIT, y * UNIT + MID])),
  );
};
/** Moves a drawing on its paper, so that drawing it again starts where it is worn. */
function shift(t, dx, dy) {
  const a = t.art,
    x = (dx / UNIT) * (t.data.view === 'back' ? -1 : 1),
    y = dy / UNIT;
  a.frame = { x: r3(a.frame.x + x), y: r3(a.frame.y + y), s: a.frame.s };
  a.lines = a.lines.map((l) => l.map(([p, q]) => [r3(p + x), r3(q + y)]));
}

// ---------------------------------------------------------------- the paint of a piece of clothing, with the little drawing repeated on it
function paintOf(t) {
  const m = t.parts.motif,
    f = t.parts.star,
    art = t.art;
  if (!m && !f) return art.tex;
  const c = document.createElement('canvas'),
    g = c.getContext('2d'),
    K = 222.6;
  c.width = c.height = 1024; // small pictures many times over need the finer cloth
  g.scale(2, 2);
  g.imageSmoothingQuality = 'high';
  g.drawImage(art.tex, 0, 0, 512, 512);
  if (m) {
    const stamp = (x, y, s) => {
      g.save();
      g.translate(256 + x * K, 256 - y * K);
      g.scale(s, s);
      g.beginPath();
      m.points.forEach(([a, b]) => g.lineTo(a * K, -b * K));
      g.closePath();
      g.clip();
      g.drawImage(m.tex, -256, -256);
      g.restore();
    };
    const rep = t.data.rep || 0;
    if (rep === 1) stamp(0, art.points.length ? middle(art.points) : 0, 0.3);
    else if (rep === 2) for (let j = -2; j <= 2; j += 1) for (let i = -4; i <= 4; i++) stamp(i * 0.26, j * 0.44, 0.105);
    else for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) stamp((i + (j & 1 ? 0.5 : 0)) * 0.33, j * 0.27, 0.12);
  }
  if (f) for (const [x, y, s, a] of starPlaces(t)) laid(g, f.tex, 256 + x * K, 256 - y * K, s, a);
  return c;
}
const laid = (g, tex, x, y, s, a) => {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.scale(s, s);
  g.drawImage(tex, -256, -256, 512, 512);
  g.restore();
};
/** Where the drawn pattern is sewn on: 1 once and big, 2 along the hem, 3 everywhere. As [x, y, size, turn]. */
function starPlaces(t) {
  const P = t.art.points,
    how = t.data.sew || 3,
    o = [];
  if (how === 1) return [[0, middle(P) - 0.12, 0.42, 0]];
  if (how === 2) {
    const xs = P.map((p) => p[0]),
      l = Math.min(...xs),
      r = Math.max(...xs),
      n = Math.max(3, Math.round((r - l) / 0.24));
    for (let i = 0; i < n; i++) {
      const x = l + ((i + 0.5) / n) * (r - l);
      let low = 9;
      P.forEach((p, k) => {
        const q = P[(k + 1) % P.length];
        if (p[0] > x !== q[0] > x) low = Math.min(low, p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0]));
      });
      if (low < 9) o.push([x, low + 0.17, 0.13, 0]);
    }
    return o;
  }
  for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) o.push([(i + (j & 1 ? 0.5 : 0)) * 0.36, j * 0.29, (i + j) & 1 ? 0.12 : 0.165, (j & 1) * 0.26]);
  return o;
}
/** The height at which the outline has most room for one big picture. */
function middle(p) {
  const c = boxOf(p).cy;
  let best = 0,
    w = -9;
  for (let y = -0.7; y <= 0.7; y += 0.1) {
    let a = -9,
      b = 9;
    for (let i = 0; i < p.length; i++) {
      const [x1, y1] = p[i],
        [x2, y2] = p[(i + 1) % p.length];
      if (y1 > y === y2 > y) continue;
      const x = x1 + ((y - y1) / (y2 - y1)) * (x2 - x1);
      if (x <= 0) a = Math.max(a, x);
      else b = Math.min(b, x);
    }
    const room = a > -9 && b < 9 ? Math.min(-a, b) - Math.abs(y) * 0.12 : -1;
    if (room - Math.abs(y - c) > w) [w, best] = [room - Math.abs(y - c), y];
  }
  return best;
}
const reliefOf = (art) => {
  const h = holesOf(art.relief);
  return art.relief ? { holes: h, lines: sparksOf(art.relief).slice(h.length) } : null;
};

// ---------------------------------------------------------------- a figure
const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
// the child's box is thin, so that a finger on a shoe, a patch or a star meets that and not the child behind it
const proxy = (w, h, d) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), proxyMat);
  m.userData.noShadow = 1;
  return m;
};
const EYE = new THREE.Vector3();
class Figure {
  constructor(t, kit) {
    this.t = t;
    this.kit = kit;
    this.body = makeBody(kidOf(t), CLOTH_BONES);
    this.mover = new Mover(this.body, { seed: t.id.charCodeAt(t.id.length - 1), calm: kit.calm });
    this.cloth = new ClothMover(this.body, this.mover, { calm: kit.calm });
    this.worn = new Map();
    const p = proxy(0.36, 1.24, 0.14);
    p.position.y = 0.62;
    this.body.root.add(p);
    this.next = 4 + Math.random() * 6;
  }
  wear(c) {
    this.off(c.id, true);
    const points = pointsOf(c),
      k = kindOf(c.data.slot, points, !!c.data.want),
      sign = k === 'sign',
      layer = c.data.slot === 'body' && !sign ? this.order(c, k).find((q) => q.c === c).layer : 0;
    const w = wearCloth(this.body, {
      points,
      slot: c.data.slot,
      whole: !!c.data.want, // the child said what it is: never a patch
      fabric: FABRIC[c.art.finish] || 'silk',
      paint: paintOf(c),
      relief: reliefOf(c.art),
      sewn: c.parts.star && { tex: c.parts.star.tex, at: starPlaces(c) },
      cut: c.data.cut,
      size: Math.min(c.s, WORN),
      layer,
      mirror: c.data.view === 'back',
      under: sign ? this.under(c.id) : [],
    });
    w.layer = layer;
    w.mesh.raycast = () => {};
    this.worn.set(c.id, w);
    if (!sign) this.relay = true; // what lies on top has to find its place again
    this.changed();
    return w;
  }
  /** What is worn round the body, from the innermost to the outermost: by its kind, then by who was put on first. Never by the order in which it was made. */
  order(c, kind) {
    let last = -1,
      rank = -1;
    return wornBy(this.kit, this.t.id)
      .filter((q) => q === c || (q.data.slot === 'body' && this.worn.has(q.id) && this.worn.get(q.id).info.kind !== 'sign'))
      .map((q, i) => ({ c: q, i, rank: rankOf(q === c ? { kind, box: boxOf(pointsOf(q)) } : this.worn.get(q.id).info) }))
      .sort((a, b) => a.rank - b.rank || (a.c.data.put || 0) - (b.c.data.put || 0) || a.i - b.i)
      .map((q) => {
        last = q.rank === rank ? last + 1 : q.rank;
        rank = q.rank;
        return { ...q, layer: Math.min(4, last) };
      });
  }
  /** Everything a sign may lie on: the clothes, and the signs that were made before it. */
  under(id) {
    const all = wornBy(this.kit, this.t.id),
      n = all.findIndex((q) => q.id === id),
      L = [];
    for (const [i, q] of all.entries()) {
      const w = this.worn.get(q.id);
      if (!w || q.id === id || !w.mesh.visible || !['body', 'back', 'wings'].includes(w.info.slot)) continue;
      if (w.info.kind !== 'sign' || i < n) L.push(w.mesh.geometry);
    }
    return L;
  }
  lay() {
    for (const q of this.order()) if (this.worn.get(q.c.id).layer !== q.layer) dressOne(this.kit, q.c);
    this.relay = false;
    tuckIn([...this.order().map((q) => this.worn.get(q.c.id)), ...[...this.worn.values()].filter((w) => w.info.cape)].filter((w) => w.mesh.visible));
    for (const q of wornBy(this.kit, this.t.id)) {
      const w = this.worn.get(q.id);
      if (w && w.mesh.visible && w.info.kind === 'sign') dressOne(this.kit, q);
    }
  }
  off(id, quiet) {
    const w = this.worn.get(id);
    if (!w) return;
    this.worn.delete(id);
    if (w.info.kind !== 'sign') this.relay = true;
    w.dispose();
    if (!quiet) this.changed();
  }
  changed() {
    this.cloth.dress([...this.worn.values()].filter((w) => w.mesh.visible).map((w) => w.info));
    this.body.hats([...this.worn.values()].filter((w) => w.mesh.visible && w.info.hat).map((w) => w.info.hat));
    this.body.mask([...this.worn.values()].some((w) => w.mesh.visible && w.info.kind === 'mask'));
    if (this.kit.view) this.kit.view.stale();
  }
  has(...k) {
    return [...this.worn.values()].some((w) => k.includes(w.info.kind));
  }
  /** What this costume is good at. */
  special() {
    if (this.has('cape')) return 'fly';
    if (this.has('wings')) return 'flap';
    if (this.has('shield')) return 'pose';
    if (this.has('wand')) return 'wand';
    if (this.has('crown')) return 'wave';
    if (this.has('mask', 'hat')) return 'pose';
    return this.has('dress', 'skirt') ? 'twirl' : this.has('sign') ? 'pose' : 'joy';
  }
  step(dt) {
    const m = this.mover;
    if (!this.dressed) {
      // clothes may have been loaded before the child
      this.dressed = true;
      for (const c of wornBy(this.kit, this.t.id)) if (!this.worn.has(c.id)) dressOne(this.kit, c);
    }
    if (this.relay) this.lay();
    this.live(dt);
    m.step(dt);
    this.cloth.step(dt);
  }
  /** Between two taps: they look at the finger and at each other, sway, admire what they wear and greet. One after another, never all at once. */
  live(dt) {
    const m = this.mover,
      kit = this.kit;
    if (m.mode === 'draw' || onStage(kit) || kit.stage === STAGE) {
      m.lookAt(null);
      return;
    }
    if (S.plays && S.plays.watch(this, EYE)) return; // it listens to the child, or says it back
    const others = cast(kit).filter((q) => q !== this);
    this.gaze = (this.gaze || 0) - dt;
    if (S.fingerAt > 0 && kit.view) {
      m.lookAt(EYE.set(...kit.plane(S.finger, this.body.root.position.z + 0.9)));
      this.gaze = 0;
    } else if (this.gaze <= 0) {
      this.friend = others.length && Math.random() < 0.6 ? others[(Math.random() * others.length) | 0] : null;
      this.gaze = 1.6 + Math.random() * 2.2;
    }
    if (!(S.fingerAt > 0)) {
      if (this.friend && this.friend.body.root.parent) m.lookAt(EYE.copy(this.friend.body.root.position).setY(0.85));
      else m.lookAt(null);
    }
    if (kit.calm || m.busy || m.act || kit.stage !== 'play' || S.lifting) return;
    if (this.answer !== undefined && (this.answer -= dt) < 0) {
      this.answer = undefined;
      m.idle(['wave', 'giggle', 'clap'][(Math.random() * 3) | 0]);
      return;
    }
    if ((this.next -= dt) > 0 || others.some((q) => q.mover.act && q.mover.act !== 'sway')) return;
    this.next = 3.5 + Math.random() * 4;
    const q = Math.random();
    if (this.friend && q < 0.4) {
      // a greeting, and the other one answers
      m.idle('wave');
      this.friend.answer = 0.9;
      this.friend.friend = this;
      this.gaze = this.friend.gaze = 2.8;
    } else m.idle(q < 0.6 ? 'sway' : q < 0.85 && this.worn.size ? 'admire' : 'giggle');
  }
  dispose() {
    for (const w of this.worn.values()) w.dispose();
    this.worn.clear();
    this.body.root.removeFromParent();
    this.body.dispose();
  }
}

// ---------------------------------------------------------------- clothes: worn, on a stand, or in the wardrobe
const standMat = new THREE.MeshStandardMaterial({ color: 0xc98d58, roughness: 0.6 });
function dressOne(kit, t) {
  const f = figure(kit, t.data.on);
  if (!f || !t.art) return null;
  if (!t.data.slot) t.data.slot = readPlace(pointsOf(t), t.data.view);
  const w = f.wear(t),
    b = kit.body(t);
  if (b) b.fit(w);
  return w;
}
/** What the finger carries hangs in front of everybody, so the child sees where it goes. */
function lift9(kit, t, from, drawn = from) {
  const q = kit.px(from),
    d = kit.px(drawn),
    g = kit.puffed({ ...t.art, tex: paintOf(t) }, { size: t.art.frame.s * UNIT * Math.min(t.s, ON_STAND), thick: 0.25 });
  g.traverse((o) => (o.castShadow = false));
  S.toy = { g, z: Math.max(...kids(kit).map((k) => k.z), -1) + 0.45, off: [q[0] - S.grip[0], q[1] - S.grip[1]] };
  S.lastOff = [d[0] - S.grip[0], d[1] - S.grip[1]]; // from its outline and from where the finger came down, or every small tug would move it
  kit.world.add(g);
}
function drop9() {
  if (S.toy) S.toy.g.removeFromParent();
  S.toy = null;
}
function clothBody(t, kit) {
  const root = new THREE.Group(),
    on = t.data.on;
  if (on === null) {
    const size = t.art.frame.s * UNIT,
      low = Math.min(...t.art.points.map((p) => p[1])) * size,
      tall = t.data.slot === 'head' || t.data.slot === 'face' ? 0.5 : 0.24,
      toy = kit.puffed({ ...t.art, tex: paintOf(t) }, { size, thick: 0.25 }),
      half = Math.max(...t.art.points.map((p) => Math.abs(p[0]))) * size,
      cap = (s) => Math.min(1, ON_STAND / s),
      all = new THREE.Group(); // however big it is worn, on its stand it stays smaller than a child
    toy.position.y = tall - low;
    all.scale.setScalar(cap(t.s));
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, tall + 0.1, 10), standMat),
      foot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.03, 20), standMat);
    rod.position.y = tall / 2;
    foot.position.y = 0.015;
    all.add(toy, rod, foot, kit.shadow(0.2));
    root.add(all);
    const me = {
      root,
      step: (dt, now) => {
        toy.rotation.y = kit.calm ? 0 : Math.sin(now * 0.9 + t.x * 3) * 0.3;
        if (kit.body(t) && kit.body(t).held9) return;
        // a stand makes room for the children: to the side as far as there is room, and always behind them
        const B = kit.bounds(),
          near = half * Math.min(t.s, ON_STAND) + 0.2;
        let x = 0,
          z = t.z;
        for (const k of kids(kit)) {
          const d = t.x - k.x;
          if (Math.abs(d) < 0.56) x += (d < 0 ? -1 : 1) * (0.56 - Math.abs(d));
          if (Math.abs(d) < near) z = Math.min(z, k.z - 0.45);
        }
        t.x = clamp(t.x + clamp(x, -dt * 1.4, dt * 1.4), Math.min(t.x, B.x0), Math.max(t.x, B.x1));
        t.z = Math.max(t.z - dt * 2, z, Math.min(t.z, B.z0));
        root.position.x = t.x;
        root.position.z = t.z;
      },
      tap: () => (kit.jump(t), kit.play('hang')),
      held(yes) {
        all.visible = !yes;
        drop9();
        if (yes) lift9(kit, t, toy.getWorldPosition(new THREE.Vector3()));
      },
      resized(s) {
        const k = cap(s) / all.scale.x;
        all.scale.setScalar(cap(s));
        if (me.box) Object.assign(me.box, { c: me.box.c.multiplyScalar(k), w: me.box.w * k, h: me.box.h * k });
      },
      dispose: () => rod.geometry.dispose(),
    };
    return me;
  }
  const box = proxy(1, 1, 1),
    mid = new THREE.Vector3(),
    dims = new THREE.Vector3(0.3, 0.3, 0.3),
    off = new THREE.Vector3(0, 0.6, 0);
  let late = 0;
  root.add(box);
  box.scale.set(0.3, 0.3, 0.3);
  const me = {
    root,
    grows: true,
    fit(w) {
      const g = w.mesh.geometry,
        r = t.s;
      g.computeBoundingBox();
      const b = g.boundingBox;
      b.getSize(dims).multiplyScalar(1.02);
      b.getCenter(off);
      if (w.info.slot === 'back') off.z -= 0.02;
      if (w.info.kind === 'sign') {
        // in front of everything it may lie on, or the finger would find the dress first
        const sg = w.info.slot === 'back' ? -1 : 1;
        off.z = sg * 0.42;
        dims.max(new THREE.Vector3(0.18, 0.18, 0));
        dims.z = 0.04;
      }
      dims.max(new THREE.Vector3(0.12, 0.12, 0.04));
      if (me.box) Object.assign(me.box, { w: dims.x / r, h: dims.y / r });
    },
    centre: () => (figure(kit, t.data.on) ? mid : mid.set(-60, 0, -20)),
    place() {
      const f = figure(kit, t.data.on);
      if (!f) return;
      const g = f.body.root;
      if (!me.held9) root.position.set(g.position.x, 0, g.position.z);
      mid.copy(off).applyQuaternion(g.quaternion).multiplyScalar(g.scale.x).add(g.position);
      const s = root.scale.x || 1;
      box.position.copy(mid).sub(root.position).divideScalar(s);
      box.quaternion.copy(g.quaternion);
      box.scale.copy(dims).multiplyScalar(g.scale.x / s);
    },
    step: () => me.place(),
    tap: () => {
      const f = figure(kit, t.data.on);
      if (f && !f.mover.busy) f.mover.play('admire');
      kit.play('rub');
    },
    held(yes) {
      const f = figure(kit, t.data.on),
        w = f && f.worn.get(t.id);
      if (w) {
        w.mesh.visible = !yes;
        f.changed();
      }
      if (w && w.info.kind !== 'sign') f.relay = true;
      drop9();
      if (yes && f) {
        const b = boxOf(pointsOf(t)),
          g = f.body.root;
        lift9(kit, t, mid.clone(), new THREE.Vector3(b.cx, b.cy, 0).multiplyScalar(g.scale.x).add(g.position));
      }
    },
    resized() {
      late = 0.12;
    },
    tick(dt) {
      if (late > 0 && (late -= dt) <= 0) dressOne(kit, t);
    },
    change(part) {
      if (part === 'body') return false;
      dressOne(kit, t);
      return true;
    },
    dispose() {
      box.geometry.dispose();
      for (const k of kids(kit)) {
        const f = figure(kit, k.id);
        if (f) f.off(t.id);
      }
    },
  };
  // while the place is being built, each piece is put on in its own step behind the cover, not all of them in the first picture
  const f0 = kit.view && !kit.view.ready && figure(kit, t.data.on);
  if (f0 && !f0.worn.has(t.id)) {
    const w = dressOne(kit, t);
    if (w) me.fit(w);
  }
  return me;
}
/** Somebody puts it on. What was on the same place before goes into the wardrobe; on the body several things may be worn. */
function putOn(kit, t, id, slot) {
  const f = figure(kit, id),
    was = t.data.on;
  if (!f) return;
  if (figure(kit, was)) figure(kit, was).off(t.id);
  t.data.on = id;
  if (t.data.slot === 'body' || slot === 'body' || !t.data.slot) t.data.put = Math.max(0, ...wornBy(kit, id).map((q) => (q !== t && q.data.put) || 0)) + 1; // put on last, worn on top
  if (slot) t.data.slot = slot;
  if (!t.data.slot) t.data.slot = readPlace(pointsOf(t), t.data.view);
  const side = boxOf(pointsOf(t)).cx < 0,
    sign = isSignOf(t),
    rivals = wornBy(kit, id).filter((q) => q !== t && (sign || q.data.slot === t.data.slot) && isSignOf(q) === sign);
  const out = sign
    ? rivals.slice(0, Math.max(0, rivals.length - SIGNS + 1))
    : t.data.slot === 'body'
      ? rivals.slice(0, Math.max(0, rivals.length - 3))
      : t.data.slot === 'hand'
        ? rivals.filter((q) => boxOf(pointsOf(q)).cx < 0 === side)
        : rivals;
  out.forEach((q) => stow(kit, q));
  kit.remake(t);
  dressOne(kit, t);
  kit.save();
  kit.say();
}
function stow(kit, t) {
  t.data.on = 'box';
  kit.remake(t);
  kit.save();
}
function cheer(kit, t) {
  const f = figure(kit, t.data.on);
  if (!f) return;
  f.mover.play(f.worn.get(t.id) && ['skirt', 'dress', 'cape'].includes(f.worn.get(t.id).info.kind) && !kit.calm ? 'twirl' : 'joy');
  kit.play('grow');
}
/** To another part of the body, in the middle of it. */
function moveTo(kit, t, slot) {
  const b = boxOf(pointsOf(t)),
    to = { head: [0, 1.1 + b.h / 2], face: [0, 0.94], body: [0, 0.79 - b.h / 2], back: [0, 0.77 - b.h / 2], wings: [0, 0.66], hand: [0.36, 0.59] }[slot];
  if (slot === 'body' && !t.data.want && kindOf('body', pointsOf(t)) === 'sign') to[1] = 0.6;
  if (t.data.slot !== slot) shift(t, to[0] - b.cx, to[1] - b.cy);
  t.data.fixed = 1;
  const id = kit.find(t.data.on) ? t.data.on : (who(kit) || {}).id;
  putOn(kit, t, id, slot);
  cheer(kit, t);
  kit.choose(t);
}

// ---------------------------------------------------------------- figures come and go
const HOME = {
  wide: [
    [0, 0.3],
    [-1.02, 0],
    [1.02, 0],
    [2.0, 0.2],
  ],
  tall: [
    [-0.02, 0.6],
    [0.62, 0.35],
    [-0.64, 0.35],
    [1.16, -0.05],
  ],
};
function bringKid(kit, k) {
  const L = HOME[kit.port ? 'tall' : 'wide'],
    free = L.find(([x, z]) => kids(kit).every((t) => Math.hypot(t.x - x, t.z - z) > 0.5)) || kit.spot();
  const t = kit.add('child', { x: free[0], z: free[1], data: dataFor(kit, k) });
  kit.state.cur = t.id;
  return t;
}
/** One tap on a face: that child is there. A fifth one takes the place of the child whose turn it is, and wears the same clothes. */
function pickKid(kit, k) {
  const here = kids(kit).find((t) => t.data.k === k);
  if (here) {
    kit.state.cur = here.id;
    const f = figure(kit, here.id);
    if (f) f.mover.play('wave');
  } else if (kids(kit).length < MOST && !S.first) hello(kit, bringKid(kit, k));
  else changeKid(kit, who(kit), k);
  if (S.first) {
    S.first = false;
    kit.tray(null);
    draw(kit, 'front');
  } else {
    kit.save();
    kidsTray(kit);
  }
}
function changeKid(kit, t, k) {
  if (!t) return bringKid(kit, k);
  dataFor(kit, k, t.data);
  kit.remake(t);
  wornBy(kit, t.id).forEach((c) => dressOne(kit, c));
  hello(kit, t);
  return t;
}
const hello = (kit, t) => {
  const f = figure(kit, t.id);
  if (f) f.mover.play('wave');
  kit.play('giggle');
};
const kidsTray = (kit) =>
  kit.tray([
    ...CAST.map((c) => ({ id: 'kid-' + c.id, name: 'This child', pic: faceOf(kidNamed(kit, c.id)), on: kids(kit).some((t) => t.data.k === c.id), tap: () => pickKid(kit, c.id) })),
    // at the very first question "who?" one answer is: me. Later the first row has that button, and here is the comb
    ...(who(kit) ? [S.first && faceCan() ? mirrorButton(kit, who(kit)) : editorButton(kit, who(kit))] : []),
  ]);

function draw(kit, view, t) {
  const f = t || who(kit) || bringKid(kit, 'a');
  kit.state.cur = f.id;
  const start = (want) => {
    const w = WANTS[want];
    kit.tray(null);
    kit.begin({ kind: 'cloth', twin: !!w && !w.one, data: { on: f.id, view, ...(w ? { want, slot: w.slot, fixed: 1 } : {}) } });
    if (w) kit.ghost('draw-' + want, () => ghostPath(kit, w.lines[0]));
    else if (view === 'back') kit.ghost('draw-back', () => ghostPath(kit, CAPE));
  };
  kit.choose(null);
  wants.tray(kit, view, start);
}
const WANT_NAMES = { dress: 'A dress', crown: 'A crown', trousers: 'Trousers', top: 'A shirt', skirt: 'A skirt', hat: 'A hat', mask: 'A mask', shoes: 'Shoes', wand: 'A magic wand', cape: 'A cape', wings: 'Wings' };
const wants = makeWants(WANTS, { names: WANT_NAMES, free: ART.free, more: ART.more, pic, head: 0.3 });
const ghostPath = (kit, P) => {
  const q = kit.paper();
  return P.map(([x, y]) => [q.x + x * q.r, q.y - y * q.r]);
};
const DRESS = [
  [-0.12, 0.08],
  [-0.2, -0.2],
  [-0.42, -0.62],
  [0, -0.7],
  [0.42, -0.62],
  [0.2, -0.2],
  [0.12, 0.08],
  [0, 0.03],
  [-0.12, 0.08],
];
const CAPE = [
  [-0.14, 0.07],
  [-0.3, -0.35],
  [-0.44, -0.74],
  [0, -0.8],
  [0.44, -0.74],
  [0.3, -0.35],
  [0.14, 0.07],
  [-0.14, 0.07],
];

/** All clothes, the newest first. On a phone at most two rows, beside each other one: the arrows turn the page and never move. */
function wardrobe(kit, page = 0) {
  const me = who(kit),
    n = perRow(kit),
    cells = kit.port ? n * 2 : n,
    list = clothes(kit)
      .map((t, i) => [t, i])
      .reverse(),
    paged = list.length > cells - 1,
    size = paged ? cells - 3 : cells - 1,
    last = Math.ceil(list.length / size) - 1,
    at9 = clamp(page, 0, last);
  const items = list.slice(at9 * size, (at9 + 1) * size).map(([t, i]) => ({
    id: 'wear-' + i,
    name: 'Put this on',
    pic: badge(
      kit.picOf(t),
      t.data.on === (me && me.id)
        ? pic('<circle cx="24" cy="24" r="17" fill="#1f9d57" stroke="#fff" stroke-width="3"/><path d="M15 25l7 7 12-14" stroke="#fff" stroke-width="5"/>', 38)
        : '',
    ),
    tap: () => {
      const f = who(kit) || bringKid(kit, 'a');
      if (t.data.on === f.id) {
        kit.tray(null);
        kit.choose(t);
        return;
      }
      putOn(kit, t, f.id);
      cheer(kit, t);
      wardrobe(kit, at9);
    },
  }));
  if (paged) {
    while (items.length < size) items.push({ id: 'none-' + items.length, name: 'Wardrobe', pic: '', off: true, tap: () => {} });
    const turn = (id, name, to, pic9) => ({ id, name, pic: pic9, off: to < 0 || to > last, bg: '#fff1c4', tap: () => wardrobe(kit, to) });
    items.splice(kit.port ? n - 1 : 0, 0, turn('page-back', 'Clothes before these', at9 - 1, ART.before));
    items.push(turn('page-on', 'More clothes', at9 + 1, ART.more));
  }
  kit.tray(items);
}
/** Undressing puts the whole outfit away together, and the same button brings the whole outfit back. */
function outfit(kit, t) {
  if (performance.now() - (S.changedAt || -1e4) < 600) return; // a double tap is one wish
  S.changedAt = performance.now();
  const on = wornBy(kit, t.id);
  if (on.length) {
    t.data.last = on.map((c) => c.id);
    on.forEach((c) => stow(kit, c));
    kit.play('hang');
  } else {
    lastOf(kit, t).forEach((c) => putOn(kit, c, t.id));
    const f = figure(kit, t.id);
    if (f) f.mover.play('joy');
    kit.play('grow');
  }
  kit.save();
  kit.say();
}
const lastOf = (kit, t) => (t.data.last || []).map((id) => kit.find(id)).filter((c) => c && c.kind === 'cloth' && (c.data.on === 'box' || c.data.on === null));
function placeTray(kit) {
  kit.tray([
    ...SETS.map((id) => ({
      id: 'set-' + id,
      name: { castle: 'Castle', city: 'Roofs of the city', sea: 'Ship', own: 'My own place' }[id],
      pic: setPic(id),
      on: kit.state.set === id,
      tap: () => goTo(kit, id),
    })),
    { id: 'make-piece', name: 'Draw something for the stage', pic: ART.piece, tap: () => (kit.tray(null), kit.begin({ kind: 'piece' })) },
    { id: 'make-friend', name: 'Draw a friend', pic: FRIEND_PIC, tap: () => (kit.tray(null), kit.begin({ kind: 'piece', data: { face: 1, move: 'walk' } })) },
  ]);
}
function goTo(kit, id) {
  kit.state.set = id;
  if (id === 'own') wall(kit);
  if (kit.place && kit.place.set) kit.place.set(id);
  kit.play('whoosh');
  kids(kit).forEach((t) => figure(kit, t.id) && figure(kit, t.id).mover.play('wow'));
  kit.save();
  placeTray(kit);
}
const placeButton = (kit) => ({ id: 'places', name: 'Another place', pic: setPic(kit.state.set || 'castle'), tap: () => placeTray(kit) });
/** An upright phone has room for two rows of four: with clothes the place hangs below the camera instead of beginning a third row. */
const aside = (kit) => kit.port && perRow(kit) * 2 < 9 && clothes(kit).length > 0 && S.plays.talkButton().length > 0;
/** The wall of the child's own place is a drawing like any other, only that it begins as an empty sheet. */
function wall(kit) {
  const t = kit.things.find((q) => q.kind === 'wall');
  if (t) return t;
  const h = WALL.h / WALL.w,
    n = 14,
    P = [];
  const side = (a, b) => {
    for (let i = 0; i < n; i++) P.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]);
  };
  side([-1, -h], [1, -h]);
  side([1, -h], [1, h]);
  side([1, h], [-1, h]);
  side([-1, h], [-1, -h]);
  const art = {
    ...kit.artFrom([], { base: '#dff3ff' }),
    points: P.map((p) => p.map(r3)),
    lines: [[...P, P[0]].map((p) => p.map((v) => r3(v * 0.9)))],
    frame: { x: 0, y: 0, s: 0.9 },
    relief: null,
  };
  return kit.add('wall', { art, x: 0, z: 0 });
}

// ---------------------------------------------------------------- the show
function* sleep(s) {
  for (let t = 0; t < s; ) t += yield;
}
function* until(f, most = 12) {
  for (let t = 0; t < most && !f(); ) t += yield;
}
const cast = (kit) =>
  kids(kit)
    .map((t) => figure(kit, t.id))
    .filter(Boolean);
function lineUp(kit, F) {
  const gap = kit.port ? Math.min(0.72, 1.9 / Math.max(1, F.length)) : 0.95;
  return F.map((f, i) => [(i - (F.length - 1) / 2) * gap, kit.port ? (i % 2 ? -0.1 : 0.15) : 0]);
}
function* act(kit, f, a = f.special()) {
  const P = kit.place,
    x = f.body.root.position.x,
    z = f.body.root.position.z;
  P.aim(x, z);
  if (f.has('crown') && a === 'wave') {
    f.mover.play('wave');
    yield* sleep(0.5);
    P.nod();
    cast(kit).forEach((q) => q !== f && q.mover.play('bow'));
    [2, 4, 7].forEach((n, i) => kit.ding(n, i * 0.14));
    yield* sleep(2.2);
  } else {
    f.mover.flyR = kit.port ? 0.5 : 0.95;
    f.mover.play(a);
    kit.play(a === 'fly' || a === 'twirl' || a === 'flap' ? 'whoosh' : 'surprise');
    if (a === 'wand')
      for (let i = 0; i < 6; i++) {
        yield* sleep(0.2);
        kit.burst(x + (i - 2.5) * 0.12, 1.1 + (i % 3) * 0.2, z + 0.4, 10, 1);
      }
    yield* until(() => !f.mover.act, 8);
  }
}
function* gala(kit) {
  const P = kit.place,
    F = cast(kit),
    L = lineUp(kit, F),
    out = (kit.port ? 1.5 : 3.0) + 0.7;
  P.curtain(0);
  yield* sleep(kit.calm ? 0.3 : 0.85);
  F.forEach((f) => {
    f.mover.stop();
    f.body.root.position.set(-out, 0, -0.2);
    f.mover.yaw = PI / 2;
  });
  P.show(true);
  yield* sleep(0.4);
  P.curtain(1);
  kit.play('applause');
  P.clap(1.5);
  yield* sleep(0.7);
  for (let i = 0; i < F.length; i++) {
    const f = F[i],
      g = f.body.root.position;
    let n = 0;
    f.mover.walkTo(0, 0.75, 0, 0.95);
    yield* until(() => {
      P.aim(g.x, g.z);
      if (((g.x * 3) | 0) !== n) {
        n = (g.x * 3) | 0;
        kit.play('step');
      }
      return !f.mover.go;
    }, 9);
    yield* sleep(0.15);
    kit.play('whoosh');
    f.mover.play('twirl');
    yield* until(() => !f.mover.act, 5);
    const a = f.special();
    if (a !== 'twirl') yield* act(kit, f, a);
    f.mover.play('bow');
    kit.play('applause');
    P.clap(2);
    kit.burst(g.x, 1.5, g.z, 24, 1.6);
    yield* until(() => !f.mover.act, 4);
    f.mover.walkTo(...L[i], 0, 0.9);
    yield* sleep(0.5);
  }
  yield* until(() => F.every((f) => !f.mover.go), 6);
  P.aim(0, 0.2);
  F.forEach((f) => f.mover.play('bow'));
  kit.play('applause');
  P.clap(3);
  yield* sleep(2.4);
  F.forEach((f) => f.mover.play('joy'));
  for (let i = 0; i < 5; i++) {
    kit.burst((i - 2) * 0.5, 2.2, 0.3, 26, 1.8);
    kit.ding(3 + i);
    yield* sleep(0.22);
  }
}
function openShow(kit) {
  if (!kids(kit).length) bringKid(kit, 'a');
  kids(kit).forEach((t) => (t.data.home = [t.x, t.z]));
  kit.mode('show');
  S.play = gala(kit);
}
function closeShow(kit) {
  S.play = null;
  kit.place.show(false);
  kit.place.curtain(1);
  kit.mode('play');
  kids(kit).forEach((t) => {
    const f = figure(kit, t.id),
      h = t.data.home;
    if (!f || !h) return;
    f.mover.stop();
    if (kit.calm) {
      // the camera does not travel in Reduced Motion, so nobody may be left behind on the way
      f.body.root.position.set(h[0], 0, h[1]);
      f.mover.yaw = 0;
    } else {
      f.mover.walkTo(h[0], h[1], 0, 1.1);
      f.mover.arrived = () => {
        // saving on the way may have kept a place half way home
        [t.x, t.z] = [r3(f.body.root.position.x), r3(f.body.root.position.z)];
        f.mover.arrived = null;
        kit.save();
      };
    }
    [t.x, t.z] = h;
    delete t.data.home;
  });
}
/** A wish during the show: whoever is on the stage does it, the next one at the next tap. */
function wish(kit, a, f) {
  const F = cast(kit);
  if (!F.length) return;
  f = f || F[(S.turn = ((S.turn ?? -1) + 1) % F.length)];
  if (S.play && !S.wish)
    F.forEach((q, i) => {
      if (Math.abs(q.body.root.position.x) > (kit.port ? 1.4 : 2.6)) {
        const p = lineUp(kit, F)[i];
        q.body.root.position.set(p[0], 0, p[1]);
        q.mover.stop();
        q.mover.yaw = 0;
      }
    });
  S.wish = true;
  S.play = (function* () {
    if (f.mover.go) yield* until(() => !f.mover.go, 5);
    yield* act(kit, f, a || f.special());
    kit.play('applause');
    kit.place.clap(1.2);
  })();
}

// ---------------------------------------------------------------- the camera
const FOV = (port) => (port ? 34 : 30);
/** Where the buttons begin, from 0 at the top to 1. It is only measured again when they may have changed. */
function footOf(kit) {
  const key = kit.stage + kit.W + 'x' + kit.H;
  if (S.footKey !== key || (S.footN = (S.footN || 0) + 1) % 40 === 0) {
    const e = kit.root.querySelector('.row'),
      r = e && e.parentNode.parentNode.getBoundingClientRect();
    S.foot = r && r.height ? clamp((e.getBoundingClientRect().top - r.top) / r.height, 0.6, 1) : 0.8;
    S.footKey = key;
  }
  return S.foot;
}
function goal(kit) {
  const { W, H, port, stage, job } = kit,
    tv = Math.tan((FOV(port) * PI) / 360),
    th = (tv * W) / H;
  if (job && job.kind === 'cloth' && !DECOR[job.part] && stage === 'draw') {
    const t = kit.find(S.drawOn),
      P = kit.paper();
    if (t) {
      const d = (H * UNIT) / (2 * tv * P.r),
        y = MID + ((P.y - H / 2) * UNIT) / P.r;
      const x = t.x + ((W / 2 - P.x) * UNIT) / P.r;
      return [x, y, t.z + d, x, y, t.z];
    }
  }
  if (stage === STAGE) return editorView(kit, footOf(kit), tv);
  let x0 = 9,
    x1 = -9,
    z1 = -9,
    tall = 1.75;
  if (onStage(kit)) [x0, x1, z1] = port ? [-1.12, 1.12, 0.6] : [-1.9, 1.9, 0.6];
  else
    for (const t of kit.things) {
      if (t.kind === 'wall' || (t.kind === 'cloth' && t.data.on !== null)) continue;
      const w = t.kind === 'child' ? 0.46 : 0.55 * t.s;
      x0 = Math.min(x0, t.x - w);
      x1 = Math.max(x1, t.x + w);
      z1 = Math.max(z1, t.z);
      if (t.kind === 'piece') tall = Math.max(tall, 1.5 * t.s + 0.3);
    }
  if (x0 > x1) [x0, x1, z1] = [-0.6, 0.6, 0.3];
  // the golden mirror stands at the left edge of the picture: nobody has to stand behind it
  const left = mirrorOn(kit) ? -1 + 2 * MIRROR.share(kit) : -1,
    arm = left > -1 ? (port ? 0.16 : 0) : 0, // an arm may reach before it
    grip = stage === 'chosen' && kit.chosen && kit.chosen.kind !== 'child' ? 180 / W : 0, // room for the handle for its size: else it hops to the other side
    hh = Math.max(tall / 1.36, ((x1 - x0) / 2 / th) * tv * (port ? 1.06 : 1.17), left > -1 ? ((x1 - x0 - arm * 2) / ((port ? 0.95 : 0.86) - grip - left) / th) * tv : 0, port ? 1.75 : 1.28),
    d = hh / tv,
    y = (onStage(kit) ? 2 * (footOf(kit) - (port ? 0.1 : 0.07)) - 1 : port ? 0.42 : 0.5) * hh, // in the show the feet stay above the audience
    mid = (x0 + x1) / 2,
    cx = left > -1 ? Math.min(mid, x0 + arm - (left * hh * th) / tv) : mid;
  // on a small phone the column with the camera ends beside a star or somebody's head: the picture gives way
  const m = clearOf(kit, { cx, y, z1, d, hh, left });
  return [cx + m.x, y + m.y + d * m.z * 0.1, z1 + d * m.z, cx + m.x, y + m.y, z1];
}
/** Further away (z times) and to the side, so that nobody is behind a button. Looked for again when something stands elsewhere or other buttons come. */
function clearOf(kit, { cx, y, z1, d, hh, left }) {
  const none = { x: 0, y: 0, z: 1 },
    { W, H } = kit;
  if (onStage(kit) || (kit.stage !== 'play' && kit.stage !== 'chosen') || !kit.ready) return none;
  if (S.lifting) return S.clear || none;
  const L = kit.things.filter((t) => t.kind === 'child' || t.kind === 'piece' || (t.kind === 'cloth' && t.data.on === null)),
    foot = footOf(kit),
    key = [W, H, foot.toFixed(2), left.toFixed(2), hh.toFixed(2), kit.stage, kit.chosen && kit.chosen.id, kit.hasTray, ...L.map((t) => [t.x, t.z, t.s])].join();
  if (S.clearKey === key && (S.clearN = (S.clearN || 0) + 1) % 90) return S.clear;
  S.clearKey = key;
  const boxes = L.map((t) => {
    const b = kit.body(t);
    if (!b) return null;
    const kid = t.kind === 'child',
      u = (H / 2 / hh) * (d / (d + z1 - t.z)), // px for one unit where it stands
      w = kid ? 0.42 : (b.box.w * t.s) / 2,
      h = kid ? 0.86 : (b.box.h * t.s) / 2,
      c = kid ? 0.84 : b.root.position.y + b.box.c.y * t.s,
      up = 0.1 * (z1 - t.z); // the camera looks down a little: what stands further back is seen higher
    return { x: W / 2 + (t.x - cx) * u, y: H / 2 - (c + up - y) * u, w: w * u, h: h * u, k: t === kit.chosen ? 6 : 1 };
  }).filter(Boolean);
  const m = kit.clearView(boxes, left > -1 ? [[0, H * 0.3, ((left + 1) / 2) * W, foot * H]] : []),
    U = (2 * hh) / H / m.z;
  return (S.clear = { x: -m.x * U, y: m.y * U, z: 1 / m.z });
}
const mirrorOn = (kit) => (kit.stage === 'play' || kit.stage === 'chosen') && !onStage(kit);
/** A tap on the golden mirror. While a thing is chosen its own handle comes first. */
function atMirror(kit, type, id, p) {
  const M = kit.place && kit.place.mirror;
  if (!M) return false;
  if (type === 'down') {
    if (!mirrorOn(kit) || !M.hit(p)) return false;
    const t = kit.stage === 'chosen' && kit.chosen,
      f = t && kit.frameOf(t);
    if (f && Math.hypot(p[0] - f.x, p[1] - f.y) < Math.hypot(f.w, f.h) + 64) return false;
    S.glass = { id, p };
    M.press();
    kit.ding(6);
    return true;
  }
  const g = S.glass;
  if (!g || g.id !== id) return false;
  if (type === 'up' || type === 'cancel') {
    S.glass = null;
    if (type === 'up' && mirrorOn(kit) && M.hit(p)) {
      const t = who(kit) || bringKid(kit, 'a');
      kit.choose(null);
      toMirror(kit, t);
    }
  }
  return true;
}
function shoot(kit, dt) {
  if (!kit.cam) return;
  const g = goal(kit),
    hold = S.lifting;
  if (!S.eye || S.wasPort !== kit.port || kit.calm) S.eye = g;
  else if (!hold) {
    const k = 1 - Math.exp(-dt * 5.5);
    S.eye = S.eye.map((v, i) => lerp(v, g[i], k));
  }
  S.wasPort = kit.port;
  const c = kit.cam,
    e = S.eye;
  c.position.set(e[0], e[1], e[2]);
  c.lookAt(e[3], e[4], e[5]);
  c.updateMatrixWorld(true);
}

// ---------------------------------------------------------------- the world
const CLOTH = {
  base: '#fff7ea',
  tidy: 0.06,
  neat: (p, t, f, job, kit) => neat(kit ? wants.pull(p, t, f, job, kit) : p, t, -f.x / f.s),
  mend: wants.mend,
  focus: wants.focus,
  twin: true,
  demo: DRESS,
  under: underDoll,
};
// for grown-ups: a dress and a crown as a small child draws them, a little shaky and longer on one side
const shaky = (p, n = 9) => {
  const o = [];
  for (let i = 1; i < p.length; i++)
    for (let k = 0; k < n; k++) {
      const j = o.length;
      o.push([lerp(p[i - 1][0], p[i][0], k / n) + 0.012 * Math.sin(j * 1.9), lerp(p[i - 1][1], p[i][1], k / n) + 0.012 * Math.cos(j * 2.3)]);
    }
  return [...o, o[0]];
};
const HELPSHAPES = [
  { part: CLOTH, color: '#ff8fc0', lines: [shaky([[-0.12, 0.08], [-0.34, 0.03], [-0.3, -0.1], [-0.17, -0.07], [-0.13, -0.22], [-0.36, -0.6], [0.05, -0.68], [0.47, -0.55], [0.19, -0.18], [0.16, -0.05], [0.33, -0.14], [0.3, 0.05], [0.12, 0.08], [0, 0], [-0.12, 0.08]])] },
  { part: CLOTH, color: '#ffc93d', lines: [shaky([[-0.24, 0.44], [-0.3, 0.7], [-0.14, 0.6], [-0.02, 0.82], [0.12, 0.58], [0.27, 0.77], [0.25, 0.48], [-0.24, 0.44]])] },
];
/** Both ways to draw on cloth, and where the drawing goes. Nothing is left before the child says so. */
function decorTray(kit, t) {
  kit.choose(null);
  const turn = (key, n) => () => {
    t.data[key] = ((t.data[key] || 3) % 3) + 1;
    dressOne(kit, t);
    kit.ding(n + t.data[key]);
    kit.save();
    decorTray(kit, t);
  };
  const L = [
    { id: 'star', name: 'Draw a pattern like a snowflake', pic: badge(kit.picOf(t), t.parts.star ? ART.pen : ART.star), tap: () => (kit.tray(null), kit.begin({ kind: 'cloth', id: t.id, part: 'star' })) },
  ];
  if (t.parts.star) L.push({ id: 'sew', name: 'Once, along the hem or everywhere', pic: ART.sew[(t.data.sew || 3) % 3], tap: turn('sew', 4) });
  L.push({ id: 'motif', name: 'Draw a little picture for the cloth', pic: badge(kit.picOf(t), t.parts.motif ? ART.pen : ART.motif), tap: () => (kit.tray(null), kit.begin({ kind: 'cloth', id: t.id, part: 'motif' })) });
  if (t.parts.motif) L.push({ id: 'repeat', name: 'Once, in rows or everywhere', pic: ART.rep[(t.data.rep || 3) % 3], tap: turn('rep', 4) });
  kit.tray(L);
}
const CUT_NAMES = { plain: 'Smooth', pleats: 'Pleats', frills: 'Frills', quilt: 'Quilted', petals: 'Petals' };
/** Pleats, frills and so on. The tray stays: a child tries one after the other. */
function cutTray(kit, t) {
  kit.choose(null);
  kit.tray(
    CUTS.map((c, i) => ({
      id: 'cut-' + c,
      name: CUT_NAMES[c],
      pic: ART.cut[c],
      on: (t.data.cut || 'plain') === c,
      tap: () => {
        t.data.cut = c;
        dressOne(kit, t);
        cheer(kit, t);
        kit.ding(3 + i);
        kit.save();
        cutTray(kit, t);
      },
    })),
  );
}
const KINDS = {
  cloth: {
    min: 0.4,
    max: WORN, // bigger than this it would hide the face of whoever wears it
    parts: {
      body: CLOTH,
      motif: {
        finish: false,
        base: '#ffd23d',
        demo: [
          [0, 0.5],
          [0.15, 0.15],
          [0.5, 0.12],
          [0.22, -0.12],
          [0.32, -0.5],
          [0, -0.26],
          [-0.32, -0.5],
          [-0.22, -0.12],
          [-0.5, 0.12],
          [-0.15, 0.15],
          [0, 0.5],
        ],
      },
      star: { sheet: starArt, turns: turned, finish: false, photo: false, pattern: false, model: (art, kit) => starTable(art, kit.find(kit.job.id).art.tex) },
    },
    make: clothBody,
    made(t, job, kit) {
      if (DECOR[job.part]) {
        if (job.part === 'star') t.data.sew = t.data.sew || 3;
        else t.data.rep = t.data.rep || 3;
        dressOne(kit, t);
        cheer(kit, t);
        return;
      }
      t.data.view = t.data.view || 'front';
      const back = figure(kit, t.data.on);
      if (!job.id || !back) {
        const on = back ? t.data.on : (who(kit) || bringKid(kit, 'a')).id;
        if (t.data.on !== null || !job.id) putOn(kit, t, on, t.data.fixed ? null : readPlace(pointsOf(t), t.data.view));
      } else {
        if (!t.data.fixed) t.data.slot = readPlace(pointsOf(t), t.data.view);
        dressOne(kit, t);
      }
      cheer(kit, t);
    },
    tools(t, kit) {
      const list = [{ id: 'decor', name: 'Patterns for the cloth', pic: ART.star, tap: () => decorTray(kit, t) }];
      if (!isSignOf(t) && ['body', 'back', 'wings', 'head'].includes(t.data.slot))
        list.push({ id: 'cut', name: 'How the cloth is made', pic: ART.cut[t.data.cut || 'plain'], tap: () => cutTray(kit, t) });
      list.push({
        id: 'where',
        name: 'Wear it somewhere else',
        pic: ART.where,
        tap: () => {
          kit.choose(null);
          kit.tray([
            ...['head', 'face', 'body', 'back', 'wings', 'hand'].map((s) => ({
              id: 'at-' + s,
              name: { head: 'On the head', face: 'On the face', body: 'On the body', back: 'As a cape', wings: 'As wings', hand: 'In the hand' }[s],
              pic: ART.at[s],
              on: t.data.slot === s,
              tap: () => (kit.tray(null), moveTo(kit, t, s)),
            })),
            {
              id: 'stow',
              name: 'Into the wardrobe',
              pic: ART.wardrobe,
              tap: () => {
                kit.tray(null);
                stow(kit, t);
                kit.play('hang');
              },
            },
          ]);
        },
      });
      return list;
    },
  },
  piece: {
    size: 0.6,
    max: 3.4,
    parts: {
      body: {
        base: '#ffe08a',
        demo: [
          [0, 0.7],
          [-0.5, 0],
          [-0.2, 0],
          [-0.55, -0.6],
          [0.55, -0.6],
          [0.2, 0],
          [0.5, 0],
          [0, 0.7],
        ],
      },
    },
    make: pieceBody,
    tools: pieceTools,
    spot: (t, kit) => [kit.port ? (Math.random() < 0.5 ? -0.8 : 0.8) : Math.random() < 0.5 ? -1.7 : 1.7, -1.1],
  },
};
// Figures and the painted wall are things too, but nobody draws them on the empty paper: they are not in the list of kinds.
const hidden = (name, value) => Object.defineProperty(KINDS, name, { value, enumerable: false });
hidden('child', {
  can: { size: false, recolour: false, redraw: false },
  pic: (t) =>
    'data:image/svg+xml;utf8,' + encodeURIComponent(faceOf(kidOf(t)).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')),
  make(t, kit) {
    const fig = new Figure(t, kit),
      face = new THREE.Vector3();
    if (S.ready) S.greet = t.id;
    return {
      root: fig.body.root,
      fig,
      centre: () => face.set(0, 0.95, 0.1).applyQuaternion(fig.body.root.quaternion).multiplyScalar(fig.body.root.scale.x).add(fig.body.root.position), // clothes lie over its middle
      step: (dt) => fig.step(dt),
      tap() {
        kit.state.cur = t.id;
        if (!fig.mover.busy) fig.mover.play(['giggle', 'wave', 'joy'][(S.n = (S.n || 0) + 1) % 3]);
        kit.play('giggle', { who: CAST.findIndex((c) => c.id === t.data.k) % 3 });
      },
      held(yes) {
        if (yes) fig.mover.stop();
      },
      dispose: () => fig.dispose(),
    };
  },
  // the outfit button stands first, far from the bin, and keeps its place: nothing moves under a finger that taps twice
  tools: (t, kit) => [
    {
      id: 'undress',
      name: wornBy(kit, t.id).length ? 'Take everything off' : 'Put everything on again',
      pic: wornBy(kit, t.id).length ? ART.undress : ART.redress,
      off: !wornBy(kit, t.id).length && !lastOf(kit, t).length,
      tap: () => outfit(kit, t),
    },
    { id: 'front', name: 'Draw something to wear', pic: ART.front, tap: () => draw(kit, 'front', t) },
    { id: 'behind', name: 'Draw something for the back', pic: ART.back, tap: () => draw(kit, 'back', t) },
    ...S.plays.talkTo(t),
    {
      id: 'swap',
      name: 'Another child',
      pic: ART.swap,
      tap: () => {
        const free = CAST.map((c) => c.id),
          n = free.indexOf(t.data.k);
        const k = free.map((_, i) => free[(n + 1 + i) % free.length]).find((q) => !kids(kit).some((o) => o.data.k === q));
        if (k) changeKid(kit, t, k);
        kit.save();
        kit.say();
      },
    },
  ],
});
hidden('wall', {
  can: { size: false, move: false, bin: false, redraw: false },
  parts: { body: { finish: false, base: '#dff3ff', model: (art, kit) => sheetOf(art, kit) } },
  make(t, kit) {
    const root = new THREE.Group();
    S.sheet = t.id;
    S.wallAt = null;
    return { root, centre: () => new THREE.Vector3(-60, 0, -20), change: () => ((S.wallAt = null), true) };
  },
});
function sheetOf(art, kit) {
  const g = new THREE.Group(),
    geo = new THREE.ShapeGeometry(new THREE.Shape(art.points.map((p) => new THREE.Vector2(...p)))),
    p = geo.attributes.position,
    uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2.3 + 0.5, p.getY(i) / 2.3 + 0.5);
  const map = kit.skin(art),
    m = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ map, roughness: 0.9, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.22 }),
    );
  g.add(m);
  g.userData.body = m;
  g.userData.dispose = () => {
    geo.dispose();
    m.material.dispose();
    map.dispose();
  };
  return g;
}
/** Instead of a white sheet the child sees the figure itself, in a soft light. */
function underDoll(x, P, job, kit) {
  x.clearRect(0, 0, kit.W, kit.H);
  if (!kit.ready) return;
  const g = x.createRadialGradient(P.x, P.y, P.r * 0.35, P.x, P.y, P.r * 1.25);
  g.addColorStop(0, 'rgba(255,250,236,.12)');
  g.addColorStop(0.55, 'rgba(255,250,236,.4)');
  g.addColorStop(1, 'rgba(255,250,236,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, kit.W, kit.H);
  wants.guide(x, P, job, kit);
}

export const dressWorld = makeWorld({
  id: 'dress',
  name: 'Dress-up',
  icon: (s = 86) =>
    pic(
      '<rect x="2" y="2" width="44" height="44" rx="12" fill="#ffd0e4"/><path d="M17 12c3 3 11 3 14 0l3 8-4 2 8 18c-8 4-20 4-28 0l8-18-4-2z" fill="#8a4be6" stroke="#fff" stroke-width="1.600"/><path d="M15 34l3-3 3 3 3-3 3 3 3-3 3 3" stroke="#ffd23d" stroke-width="2"/><path d="M16 9l1-5 4 3 3-4 3 4 4-3 1 5z" fill="#ffc93c"/>',
      s,
    ),
  colours: ['#6a4a86', '#d8a8b8', '#c98d58'],
  cover: softCover('dress', ['#6a4a86', '#d8a8b8', '#c98d58']),
  max: 40,
  face: true, // and the one for the camera of the magic mirror
  voice: true, // the grown-ups' panel has the switch for recording voices
  light: {
    studio: 'room',
    shadow: 4.6,
    key: [0xa8b8ff, 0xffc890, 0xfff7ec],
    ki: [2.0, 3.0, 2.9],
    kp: [
      [2.5, 6, 5],
      [-3.5, 5, 5],
      [-2.6, 6.5, 5.5],
    ],
    hs: [0x7a86e8, 0xe0c0e8, 0xf0ecff],
    hg: [0x4a3868, 0xb08878, 0xc8b0a8],
    hi: [1.25, 1.2, 1.2],
    fog: [0x2c3a80, 0xe8b0a8, 0xd0e8f8],
    fogNear: 14,
    fogFar: 70,
    rim: [0xa9ccff, 0xffc890, 0xffffff],
    glow: [0.3, 0.18, 0.08],
    glowFrom: [1.05, 1.15, 1.4],
  },
  framed: false, // see goal()
  camera(port) {
    const e = (S && S.eye) || [0, 1.2, 7, 0, 0.9, 0];
    return { from: e.slice(0, 3), at: e.slice(3), fov: FOV(port) };
  },
  bounds: (port) => (port ? { x0: -1.25, x1: 1.25, z0: -1.4, z1: 0.9 } : { x0: -2.3, x1: 2.3, z0: -1.4, z1: 0.9 }),
  *place(kit) {
    return yield* buildStage(kit, SETS.includes(kit.state.set) ? kit.state.set : 'castle');
  },
  samples: () => [...clothSamples(), ...pieceSamples(), ...mirrorSamples()],
  hands: (type, id, p, kit) => !!S && (S.plays.touch(type, id, p) || atMirror(kit, type, id, p)),
  kinds: KINDS,
  helpShape: HELPSHAPES,
  helpText: "Dotted: the child's line. Coloured: what it becomes. All clothes change when you close this.",
  start(kit) {
    if (S && S.plays) S.plays.close();
    if (S) S.off();
    const move = (e) => {
      const r = kit.view && kit.view.renderer.domElement.getBoundingClientRect();
      if (r) S.finger = [((e.clientX - r.left) / r.width) * kit.W, ((e.clientY - r.top) / r.height) * kit.H];
    };
    const look = (e) => {
      move(e);
      if (S) S.grip = S.finger;
      if (S) S.fingerAt = 2.4; // so long they look where the finger was
    };
    window.addEventListener('pointermove', move, true);
    window.addEventListener('pointerdown', look, true);
    const icons = { glass: finishIcons.glass, candy: finishIcons.candy };
    Object.assign(finishIcons, FABRICS);
    S = {
      finger: [0, 0],
      grip: [0, 0],
      ready: false,
      off: () => {
        Object.assign(finishIcons, icons);
        window.removeEventListener('pointermove', move, true);
        window.removeEventListener('pointerdown', look, true);
      },
    };
    kit.mirror9 = theMirror; // for tests
    kit.state.set = kit.state.set || 'castle';
    S.plays = createPlays(kit, { kids, figure, wall, bring: (k) => bringKid(k, 'a') });
    if (kit.stage !== 'show') S.plays.wake();
    if (!kids(kit).length && !clothes(kit).length && !kit.bin.length) {
      bringKid(kit, 'a');
      S.first = true;
      kidsTray(kit);
    }
    if (kit.stage === 'show') kids(kit).forEach((t) => (t.data.home = t.data.home || [t.x, t.z]));
  },
  bare: () => !!theMirror() && !theMirror().out,
  rest: () => {
    restEditor();
    if (S && S.plays) S.plays.rest();
  },
  stop() {
    leaveEditor();
    if (S && S.plays) S.plays.close();
    if (S) S.off();
    S = null;
  },
  ready(kit) {
    S.ready = true;
    if (kit.stage === 'show') kit.place.show(true);
    S.plays.ready();
    kids(kit).forEach((t) => figure(kit, t.id) && figure(kit, t.id).mover.play('wave'));
  },
  turned(port, kit) {
    if (S.plays.on) return S.plays.turned();
    if (kit.stage === 'show') {
      const F = cast(kit),
        L = lineUp(kit, F);
      S.play = null;
      F.forEach((f, i) => {
        f.mover.stop();
        f.body.root.position.set(L[i][0], 0, L[i][1]);
        f.mover.yaw = 0;
      });
    } else kids(kit).forEach((t) => figure(kit, t.id) && figure(kit, t.id).mover.stop());
  },
  step(dt, now, kit) {
    if (!S) return;
    clothTime(now, kit.t);
    const j = kit.job,
      sewing = j && j.kind === 'cloth' && !DECOR[j.part] && kit.stage === 'draw';
    if (sewing) {
      const old = j.id && kit.find(j.id),
        on = (old ? old.data.on : j.data.on) || kit.state.cur;
      S.drawOn = kit.find(on) && kit.find(on).kind === 'child' ? on : (who(kit) || bringKid(kit, 'a')).id;
      S.back = (old ? old.data.view : j.data.view) === 'back';
    }
    if (S.toy) S.fingerAt = 1;
    S.fingerAt = (S.fingerAt || 0) - dt;
    S.lifting = false;
    for (const t of kids(kit)) {
      const f = figure(kit, t.id);
      if (!f) continue;
      const here = sewing && t.id === S.drawOn;
      f.body.root.visible = !sewing || here;
      if (sewing && here && f.mover.mode !== 'draw') f.mover.stop();
      f.mover.setMode(here ? 'draw' : 'stand');
      if (here || f.was) f.mover.yaw = here && S.back ? PI : 0;
      f.was = here;
      if (kit.body(t).held9) S.lifting = true;
    }
    stepAsk(kit);
    stepEditor(kit, dt);
    let made = 0;
    for (const t of clothes(kit)) {
      const b = kit.body(t);
      if (!b) continue;
      if (b.held9) S.lifting = true;
      if (b.tick) b.tick(dt);
      const f = figure(kit, t.data.on);
      if (f && !f.worn.has(t.id) && made++ < 1) dressOne(kit, t);
      if (f && !b.fit) kit.remake(t);
      else if (b.place) b.place();
    }
    if (S.toy) {
      const p = kit.plane([S.finger[0] + S.toy.off[0], S.finger[1] + S.toy.off[1]], S.toy.z);
      S.toy.g.position.set(...p);
    }
    const old = kit.find(S.sheet),
      P = kit.place;
    if (P.sets.own && old && S.wallAt !== P.sets.own) {
      S.wallAt = P.sets.own;
      if (S.wallMesh) {
        S.wallMesh.removeFromParent();
        S.wallMesh.userData.dispose();
      }
      const m = (S.wallMesh = sheetOf(old.art, kit));
      m.position.set(WALL.x, WALL.y, WALL.z);
      m.scale.setScalar(WALL.w / 2);
      m.userData.body.receiveShadow = true;
      P.sets.own.add(m);
    }
    if (S.play) {
      const q = S.play;
      if (S.play.fresh === undefined) {
        S.play.fresh = 1;
        q.next();
      } else if (q.next(dt).done && S.play === q) S.play = null;
    }
    S.plays.step(dt);
    shoot(kit, dt);
    P.frame(kit.cam, sewing, onStage(kit) ? footOf(kit) : 0.8);
    P.mirror.step(dt, now, { on: mirrorOn(kit), foot: footOf(kit), kid: who(kit) && kidOf(who(kit)) });
  },
  drop(t, p, kit) {
    if (t.kind !== 'cloth') return false;
    let best = null,
      bd = 9;
    for (const k of kids(kit)) {
      const g = kit.body(k).fig.body.root.position,
        off = S.lastOff || [0, 0],
        q = kit.plane([p[0] + off[0], p[1] + off[1]], g.z),
        k9 = kit.body(k).fig.body.root.scale.x,
        x = (q[0] - g.x) / k9,
        y = q[1] / k9;
      if (Math.abs(x) < 0.62 && y > -0.15 && y < 1.75 && Math.abs(x) < bd) [bd, best] = [Math.abs(x), { k, x, y }];
    }
    // pulled off to the side it comes off and hangs beside the child; what can be held goes into the hand instead
    if (
      best &&
      t.data.on === best.k.id &&
      ['body', 'back', 'wings', 'head', 'face'].includes(t.data.slot) &&
      Math.abs(best.x) > 0.27 &&
      Math.abs(best.x - boxOf(pointsOf(t)).cx) > 0.24
    )
      best = null;
    if (!best) {
      if (t.data.on !== null) {
        t.data.on = null;
        kit.remake(t);
      }
      kit.play('hang');
      return false;
    }
    const b = boxOf(pointsOf(t)),
      dx = best.x - b.cx,
      dy = best.y - b.cy,
      far = Math.hypot(dx, dy),
      same = t.data.on === best.k.id;
    if (same && far < 0.22) {
      shift(t, Math.abs(best.x) < 0.035 ? -b.cx : dx, dy);
      dressOne(kit, t);
    } else if (same && !(t.data.slot === 'back' && best.y > 0.1 && best.y < 0.9)) {
      shift(t, dx, dy);
      putOn(kit, t, best.k.id, readPlace(pointsOf(t), 'front'));
    } else putOn(kit, t, best.k.id);
    kit.state.cur = best.k.id;
    kit.play('hang');
    if (!same) cheer(kit, t);
    return true;
  },
  touch(type, p, kit, t) {
    if (kit.stage === 'show') {
      if (t && t.kind === 'child') wish(kit, null, figure(kit, t.id));
      else {
        const q = kit.floorAt(p);
        if (q) kit.place.aim(clamp(q[0], -2.4, 2.4), clamp(q[1], -1.6, 1.2));
      }
      return true;
    }
    if (kit.stage !== 'play' || kit.state.set !== 'own' || !S.wallMesh) return false;
    if (type === 'down') return kit.ray(p).intersectObject(S.wallMesh, true).length > 0;
    if (type === 'up') kit.recolour(wall(kit));
    return true;
  },
  buttons(kit) {
    if (MODES[kit.stage]) return S.plays.buttons();
    if (kit.stage === STAGE) {
      S.first = false; // the first child was looked after instead of dressed
      return editorButtons(kit);
    }
    if (kit.stage === 'show')
      return [
        { id: 'stop', name: 'Back', pic: PIC.back, tap: () => closeShow(kit) },
        {
          id: 'again',
          name: 'The show from the start',
          pic: ART.again,
          tap: () => {
            S.wish = false;
            S.play = gala(kit);
          },
        },
        { id: 'twirl', name: 'Turn round', pic: ART.twirl, tap: () => wish(kit, 'twirl') },
        { id: 'special', name: 'Do what the costume can do', pic: ART.special, tap: () => wish(kit) },
        {
          id: 'light',
          name: MOODS[(kit.state.mood || 0) % MOODS.length][0],
          pic: ART.light(MOODS[(kit.state.mood || 0) % MOODS.length][1]),
          tap: () => {
            kit.state.mood = ((kit.state.mood || 0) + 1) % MOODS.length;
            kit.place.mood(kit.state.mood);
            kit.ding(3 + kit.state.mood);
            kit.save();
            kit.say();
          },
        },
      ];
    const me = who(kit),
      all = clothes(kit);
    return [
      { id: 'front', name: 'Draw something to wear', pic: ART.front, tap: () => draw(kit, 'front') },
      { id: 'behind', name: 'Draw something for the back', pic: ART.back, tap: () => draw(kit, 'back') },
      ...S.plays.talkButton(),
      ...(me ? [mirrorButton(kit, me)] : []),
      { id: 'kids', name: 'Who is on the stage', pic: faceOf(me ? kidOf(me) : CAST[0]), tap: () => kidsTray(kit) },
      ...(all.length ? [{ id: 'wardrobe', name: 'Wardrobe', pic: ART.wardrobe, tap: () => wardrobe(kit) }] : []),
      ...(aside(kit) ? [] : [placeButton(kit)]),
      ...(all.length ? [{ id: 'show', name: 'Start the show', pic: ART.show, bg: '#fff1c4', tap: () => openShow(kit) }] : []),
      S.plays.button(),
    ];
  },
  right: (kit) => (kit.stage === 'play' && !kit.hasTray && aside(kit) ? [placeButton(kit)] : []),
  left: (kit) =>
    kit.state.set === 'own' && kit.stage === 'play' ? [{ id: 'paint-wall', name: 'Paint the wall', pic: ART.wall, tap: () => kit.recolour(wall(kit)) }] : [],
});
