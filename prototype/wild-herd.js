// A place of its own for everybody, so that each friend of a herd can be seen and tapped. Few friends walk where they like.
import { Vector3 } from 'three';

const FREE = 4,
  v = new Vector3();
/** How two boxes on the glass lie to each other: 1 and more means side by side. */
const gap = (a, b) => Math.max(Math.abs(a.x - b.x) / (a.w + b.w), Math.abs(a.y - b.y) / (a.h + b.h));

export function homes(kit, X) {
  const F = kit.things
      .filter((t) => t.kind === 'friend')
      .map((t) => ({ t, c: (kit.body(t) || {}).friend }))
      .filter((q) => q.c && q.t.id !== X.star), // who has just hatched is still being looked at
    rest = kit.things.filter((t) => (t.kind !== 'friend' ? t.kind === 'flower' || t.kind === 'treat' : !t.data.out)),
    key = [kit.port, F.length < FREE, ...F.map((q) => q.t.id + q.t.s), ...rest.map((t) => t.id), ...[...X.pins].map(String)].join();
  if (key === X.herd) return;
  const all = X.herd === null || X.herd === undefined;
  X.herd = key;
  const at = (c, t, x, z) => {
    // the box of a friend on the glass if it stood there
    const s = c.size0 || c.size,
      b = c.plan.box,
      p = kit.px(v.set(x, kit.ground(x, z) + b.h * s * 0.5, z)),
      u = kit.H / (2 * Math.tan((kit.cam.fov * Math.PI) / 360) * kit.cam.position.distanceTo(v));
    return { x: p[0], y: p[1], w: b.w * s * u * 0.5, h: b.h * s * u * 0.5 };
  };
  if (F.length < FREE) {
    F.forEach((q) => (q.c.home = null));
    return;
  }
  const taken = rest.map((t) => kit.frameOf(t)).filter(Boolean),
    open = [],
    B = kit.bounds();
  for (const q of F) {
    const p = X.pins.get(q.t.id),
      h = q.c.home;
    if (p) q.c.home = { x: p[0], z: p[1], r: 0.25 };
    else if (all || !h) {
      open.push(q);
      continue;
    }
    taken.push(at(q.c, q.t, q.c.home.x, q.c.home.z));
  }
  // the big ones first: they find the fewest places. Then twice more round, now that everybody stands somewhere
  open.sort((a, b) => b.c.radius - a.c.radius);
  const hid = kit.hidden(),
    spots = (q) => {
    const l = [];
    for (let z = B.z1; z >= B.z0; z -= 0.42) {
      const f = (B.flare || 0) * (B.z1 - z);
      for (let k = 0; k <= 12; k++) {
        const x = B.x0 - f + ((B.x1 - B.x0 + 2 * f) * k) / 12,
          a = at(q.c, q.t, x, z);
        if (a.x - a.w > 6 && a.x + a.w < kit.W - 6) l.push({ a, x, z, cost: (B.z1 - z) * (all ? 0.012 : 0.05) + Math.abs(x - q.c.x) * 0.004 + 1.5 * hid(a.x, a.y, a.w, a.h) });
      }
    }
    return l;
  };
  open.forEach((q) => (q.l = spots(q)));
  for (let round = 0; round < 3; round++)
    for (const q of open) {
      const others = [...taken, ...open.filter((o) => o !== q && o.a).map((o) => o.a)];
      let most = -1e9;
      for (const p of q.l) {
        const s = Math.min(1.25, ...others.map((o) => gap(p.a, o))) - p.cost;
        if (s > most) {
          most = s;
          q.a = p.a;
          q.c.home = { x: p.x, z: p.z, r: 0.25 };
        }
      }
      if (!q.a) q.c.home = { x: q.c.x, z: q.c.z, r: 0.25 };
    }
  // no hurry on the way there, but it starts at once
  for (const q of open) q.c.wish('go', { x: q.c.home.x, z: q.c.home.z });
}
