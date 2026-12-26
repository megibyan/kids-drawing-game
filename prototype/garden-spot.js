// Where a thing that has just been made stands: seen, to be touched, hiding nothing small.
//   placeNew(kit, t, me, { like: [x, z], far, z0, z1, x1 }) -> { x, z, bad }   the best free place; in a full garden the least hidden one
//   hiddenAt(kit, t, x, z, form) -> 0..1                               how much of it other things would cover there
// Everything is a box on the ground and one or two rectangles on the glass (a tree: crown and trunk). The sizes are those a thing will have, not those of
// the moment in which it still swells (docs/lessons/size-while-it-pops-up.md).
import * as THREE from 'three';

const v = new THREE.Vector3(),
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  over = (a, b) => Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[2], b[2])),
  area = (r) => (r[1] - r[0]) * (r[3] - r[2]);
export const HANGING = { hw: 0.46, hz: 0.3, parts: [[-0.46, 0.46, 0.15, 0.85]] }; // a swing on a bough
/** { hw, hz: the box on the ground, parts: [[x0, x1, y0, y1], ...] what one sees, in garden units from the foot }. Null: nothing that could hide or be hidden. */
export function formOf(t, b) {
  if (!b) return null;
  if (b.p) {
    const half = Math.max(0.3, (b.p.box.x1 - b.p.box.x0) * 0.25) * t.s,
      h = Math.max(0.3, b.p.box.h * 0.5 * t.s),
      o = b.side * t.s,
      bush = b.p.S.stem * t.s * 0.5 < 0.35,
      g = clamp(half * 0.45, 0.18, 0.6);
    return { plant: 1, half, o, hw: g, hz: Math.max(0.28, g), parts: bush ? [[o - half, o + half, 0, h]] : [[o - half, o + half, h * 0.36, h], [o - half * 0.24, o + half * 0.24, 0, h * 0.36]] }; // prettier-ignore
  }
  if (!b.play || t.kind === 'ball') return null;
  const [hw, hz] = b.foot(1);
  if (t.data.on && t.kind === 'swing') return { ...HANGING, parts: HANGING.parts.map((q) => q.map((n) => n * t.s)) };
  if (!b.box) return { hw, hz, parts: [[-hw, hw, 0, hw]] };
  const { c, w, h } = b.box;
  if (t.kind === 'house' && t.art) {
    // under a slanted roof there is something to be seen behind it: five strips, each as high as the drawing is there
    const X = t.art.points.map((p) => p[0]),
      Y = t.art.points.map((p) => p[1]),
      [l, r, lo, hi] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)],
      n = 5;
    return {
      hw,
      hz,
      parts: Array.from({ length: n }, (_, i) => {
        const [a, d] = [l + ((r - l) * i) / n, l + ((r - l) * (i + 1)) / n],
          top = Math.max(lo, ...Y.filter((_, k) => X[k] >= a - 0.01 && X[k] <= d + 0.01));
        return [(c.x - w / 2 + (w * i) / n) * t.s, (c.x - w / 2 + (w * (i + 1)) / n) * t.s, 0, (((top - lo) / Math.max(0.1, hi - lo)) * h + 0.05) * t.s];
      }),
    };
  }
  return { hw, hz, parts: [[(c.x - w / 2) * t.s, (c.x + w / 2) * t.s, Math.max(0, c.y - h / 2) * t.s, (c.y + h / 2) * t.s]] };
}
/** Its rectangles on the glass if it stood at x, z. */
function onGlass(kit, f, x, z) {
  const y = kit.ground(x, z),
    p = kit.px(v.set(x, y, z)),
    q = kit.px(v.set(x + 1, y, z)),
    u = q[0] - p[0];
  return f.parts.map(([a, b, c, d]) => [p[0] + a * u, p[0] + b * u, p[1] - d * u, p[1] - c * u]);
}
/** All the others. A plant on its way counts where it is going. */
function others(kit, t) {
  const o = [],
    goals = kit.garden && kit.garden.goals;
  for (const q of kit.things) {
    const b = q !== t && kit.body(q);
    if (!b) continue;
    const P = b.root.position,
      to = (goals && goals.get(q.id)) || [P.x, P.z],
      f = formOf(q, b);
    if (f) o.push({ x: to[0], z: to[1], ...f, glass: onGlass(kit, f, ...to) });
    else if (q.kind === 'path' && q.data.pond && q.data.pts) {
      const l = q.data.pts[0];
      o.push({ x: P.x, z: P.z, hw: q.s * Math.max(...l.map((p) => Math.abs(p[0]))), hz: q.s * Math.max(...l.map((p) => Math.abs(p[1]))), glass: [] });
    }
  }
  return o;
}
const part = (mine, theirs) => {
  let a = 0,
    s = 0;
  for (const m of mine) {
    a += area(m);
    for (const q of theirs) s += over(m, q);
  }
  return clamp(s / Math.max(1, a));
};
export function hiddenAt(kit, t, x, z, form, list = others(kit, t)) {
  return part(onGlass(kit, form, x, z), list.filter((q) => q.z > z).flatMap((q) => q.glass));
}
export function placeNew(kit, t, me, { like, far = 0.5, side = 0.12, z0 = -2.6, z1 = 0.5, x1 = 9 }) {
  const f = formOf(t, me);
  if (!f) return { x: like[0], z: like[1], bad: 0 };
  const list = others(kit, t),
    edge = kit.edge(),
    old = list.map((q) => (q.glass.length ? part(q.glass, list.filter((e) => e.z > q.z).flatMap((e) => e.glass)) : 0)), // what hides it already
    eye = kit.cam.position.z,
    wide = Math.tan((kit.cam.fov * Math.PI) / 360) * (kit.W / kit.H);
  let best = null;
  const look = (x, z) => {
    const mine = onGlass(kit, f, x, z),
      front = list.filter((q) => q.z > z).flatMap((q) => q.glass);
    let c = far * Math.abs(z - like[1]) + side * Math.abs(x - like[0]);
    const hid = part(mine, front),
      under = part(mine, edge);
    c += 10 * hid + 24 * Math.max(0, hid - 0.3) + 16 * under; // what has just been made comes before all the others
    c += 14 * (1 - mine.reduce((a, m) => a + over(m, [0, kit.W, 0, kit.H]), 0) / Math.max(1, mine.reduce((a, m) => a + area(m), 0)));
    list.forEach((q, i) => {
      if (q.z <= z && q.glass.length) {
        const h = part(q.glass, mine);
        // what is hidden already cannot be hidden twice; the last bit that can be seen counts most
        const now = Math.min(1, old[i] + h);
        c += (q.plant && f.plant ? 2.5 : 4) * (now - old[i]) + 9 * (Math.max(0, now - 0.4) - Math.max(0, old[i] - 0.4)) + 16 * (Math.max(0, now - 0.65) - Math.max(0, old[i] - 0.65));
      }
      const ox = f.hw + q.hw + 0.08 - Math.abs(x - q.x),
        oz = f.hz + q.hz + 0.08 - Math.abs(z - q.z);
      if (ox > 0 && oz > 0) c += 6 + 8 * Math.min(1, ox, oz); // one of the two would have to give way
      if (f.plant && q.plant) {
        // nearer than this two plants push each other away (`settle` in garden.js)
        const r = clamp((f.half + q.half) * 0.62, 0.75, kit.port ? 1.25 : 2) + 0.04,
          d = Math.hypot(x - q.x, (z - q.z) * 1.35);
        if (d < r) c += 1.5 + 3 * (r - d);
      }
    });
    if (!best || c < best.c) best = { c, x, z, bad: hid + under };
  };
  look(...like);
  for (let z = z0; z <= z1 + 1e-6; z += 0.3) {
    const e = Math.min(x1, Math.max(0, wide * (eye - z) - f.hw - 0.05));
    for (let i = -12; i <= 12; i++) look((i / 12) * e, z);
  }
  return { x: +best.x.toFixed(3), z: +best.z.toFixed(3), bad: best.bad };
}
