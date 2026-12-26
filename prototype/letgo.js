// Lets go of a place that was left. Some materials, shapes and pictures are made once and used by every start (toy caps, bulbs, ribbons, the robin).
// three.js leaves a "dispose" listener of the renderer on each of them, and that listener holds the whole old place: about 6 MB for every visit.
// Everything that got such a listener is noted here (weakly); letGo() says "dispose" to it and takes the listeners away. A shared thing stays good:
// it is sent to the graphics chip again when it is next drawn.
import { EventDispatcher } from 'three';

const P = EventDispatcher.prototype,
  add = P.addEventListener;
let used = new Map(); // id -> WeakRef; three.js numbers materials, shapes and textures separately, so the kind is part of the id
P.addEventListener = function (type, f) {
  add.call(this, type, f);
  if (type === 'dispose' && typeof this.dispose === 'function') used.set((this.type || this.constructor.name) + (this.uuid || used.size), new WeakRef(this));
};

/** Call it after a place has stopped and before the next one starts. */
export function letGo() {
  const list = used;
  used = new Map();
  for (const r of list.values()) {
    const q = r.deref();
    try {
      if (!q) continue;
      q.dispose();
      for (const f of [...((q._listeners && q._listeners.dispose) || [])]) q.removeEventListener('dispose', f); // lab.js adds one of its own that stays
    } catch (e) {
      console.warn('letGo', e);
    }
  }
}
