// Several places live beside each other: the one on the screen, and others that rest or are being got ready (worlds.js). Whatever a place hangs on
// shared things is noted here under its name, so that one place can be stopped, or put to rest, without touching the others.
//
// 1. Some materials, shapes and pictures are made once and used by every place (toy caps, bulbs, ribbons, the robin). three.js leaves a "dispose"
//    listener of the renderer on each of them, and that listener holds the whole old place: about 6 MB for every visit. letGo(name) calls the
//    listeners of that place and takes them away. A shared thing stays good, also for the other places.
// 2. Listeners on window and document. A place that nobody sees must not hear a finger: deaf(name) takes its listeners off, hears(name) puts them back.
import { EventDispatcher } from 'three';

const P = EventDispatcher.prototype,
  add = P.addEventListener,
  held = new Map(), // name -> Map(id of the thing -> { ref, fs })
  ears = new Map(), // name -> { on, list: [target, type, f, options] }
  earsOf = (n) => ears.get(n) || (ears.set(n, { on: true, list: [] }), ears.get(n));
let owner = null,
  n9 = 0;

/** Everything noted from now on belongs to this place. Gives back whose turn it was. */
export function turnOf(name) {
  const was = owner;
  owner = name;
  return was;
}

P.addEventListener = function (type, f) {
  add.call(this, type, f);
  if (type !== 'dispose' || typeof this.dispose !== 'function') return;
  const m = held.get(owner) || (held.set(owner, new Map()), held.get(owner)),
    k = (this.type || this.constructor.name) + (this.uuid || ++n9), // three.js numbers materials, shapes and textures separately, so the kind is part of the id
    e = m.get(k);
  if (e && e.ref.deref() === this) e.fs.add(f);
  else m.set(k, { ref: new WeakRef(this), fs: new Set([f]) });
};

/** Call it after a place has stopped. */
export function letGo(name = owner) {
  const list = held.get(name);
  held.delete(name);
  ears.delete(name);
  if (!list) return;
  for (const { ref, fs } of list.values()) {
    const q = ref.deref();
    if (!q) continue;
    for (const f of fs)
      try {
        if (!q.hasEventListener('dispose', f)) continue;
        q.removeEventListener('dispose', f);
        f.call(q, { type: 'dispose', target: q });
      } catch (e) {
        console.warn('letGo', e);
      }
  }
}

if (typeof window !== 'undefined')
  for (const target of [window, document]) {
    const on = target.addEventListener.bind(target),
      off = target.removeEventListener.bind(target),
      cap = (o) => !!(o && typeof o === 'object' ? o.capture : o);
    target.addEventListener = (type, f, o) => {
      if (owner === null) return on(type, f, o);
      const e = earsOf(owner);
      e.list.push([target, type, f, o]);
      if (e.on) on(type, f, o);
    };
    target.removeEventListener = (type, f, o) => {
      off(type, f, o);
      for (const e of ears.values()) e.list = e.list.filter((q) => !(q[0] === target && q[1] === type && q[2] === f && cap(q[3]) === cap(o)));
    };
    target.ears9 = { on, off };
  }
export function deaf(name) {
  const e = earsOf(name);
  if (e.on) e.list.forEach(([t, k, f, o]) => t.ears9.off(k, f, o));
  e.on = false;
}
export function hears(name) {
  const e = earsOf(name);
  if (!e.on) e.list.forEach(([t, k, f, o]) => t.ears9.on(k, f, o));
  e.on = true;
}
