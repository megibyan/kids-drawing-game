// Where a thing that has just been made stands: seen, to be touched, hiding nothing small.
//   placeNew(kit, t, me, { like: [x, z], far, z0, z1, x1 }) -> { x, z, c, bad }   the best free place; in a full garden the least hidden one
//   hangsHidden(kit, t, x, z) -> 0..1                                          how much of a swing on a bough there other things would cover
// Everything is a box on the ground and a shadow picture: what one sees of it from the front in small squares, once, at size 1. Laid on the glass the pictures
// tell what hides what. The sizes are those a thing will have, not those of the moment in which it still swells (docs/lessons/size-while-it-pops-up.md).
import * as THREE from 'three';

const N = 24, // squares along the longer side
  v = new THREE.Vector3(),
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** Triangles [x, y, x, y, x, y, ...] as squares: { x, y: the corner below left, c: side, w, h, bits, pts: the middles of about half of them }. */
function pictureOf(P) {
  let l = 1e9,
    r = -1e9,
    d = 1e9,
    u = -1e9;
  for (let i = 0; i < P.length; i += 2) {
    l = Math.min(l, P[i]);
    r = Math.max(r, P[i]);
    d = Math.min(d, P[i + 1]);
    u = Math.max(u, P[i + 1]);
  }
  d = Math.max(0, d);
  if (!(r > l && u > d)) return { x: 0, y: 0, c: 1, w: 0, h: 0, bits: new Uint8Array(0), pts: [] };
  const c = Math.max(r - l, u - d) / N,
    w = Math.ceil((r - l) / c - 1e-6),
    h = Math.ceil((u - d) / c - 1e-6),
    bits = new Uint8Array(w * h),
    pts = [];
  for (let i = 0; i < P.length; i += 6) {
    const [a, b, e, f, g, k] = [(P[i] - l) / c, (P[i + 1] - d) / c, (P[i + 2] - l) / c, (P[i + 3] - d) / c, (P[i + 4] - l) / c, (P[i + 5] - d) / c],
      x1 = Math.min(w - 1, Math.floor(Math.max(a, e, g))),
      y1 = Math.min(h - 1, Math.floor(Math.max(b, f, k)));
    for (let y = Math.max(0, Math.floor(Math.min(b, f, k))); y <= y1; y++)
      for (let x = Math.max(0, Math.floor(Math.min(a, e, g))); x <= x1; x++) {
        if (bits[y * w + x]) continue;
        const X = x + 0.5,
          Y = y + 0.5,
          p = (e - a) * (Y - b) - (f - b) * (X - a),
          q = (g - e) * (Y - f) - (k - f) * (X - e),
          s = (a - g) * (Y - k) - (b - k) * (X - g);
        if ((p >= 0 && q >= 0 && s >= 0) || (p <= 0 && q <= 0 && s <= 0)) bits[y * w + x] = 1;
      }
  }
  for (let y = 0; y < h; y++) for (let x = y % 2; x < w; x += 2) if (bits[y * w + x]) pts.push([l + (x + 0.5) * c, d + (y + 0.5) * c]);
  return { x: l, y: d, c, w, h, bits, pts };
}
const corners = (geo, f) => {
  const p = geo.attributes.position,
    ix = geo.index;
  for (let i = 0, n = ix ? ix.count : p.count; i < n; i++) f(v.fromBufferAttribute(p, ix ? ix.getX(i) : i));
};
function thingPicture(b) {
  const P = [],
    m = new THREE.Matrix4(),
    back = new THREE.Matrix4();
  b.root.updateWorldMatrix(true, true);
  back.copy(b.root.matrixWorld).invert();
  b.root.traverseVisible((o) => {
    if (!o.isMesh) return;
    m.multiplyMatrices(back, o.matrixWorld);
    corners(o.geometry, (c) => (c.applyMatrix4(m), P.push(c.x, c.y)));
  });
  return pictureOf(P);
}
/** A plant when it is full-grown: petals, boughs and leaves. */
function plantPicture(b) {
  const { geo, leaves } = b.p.shown(),
    P = [],
    x = (n) => b.side + n / 2,
    r = 0.1;
  corners(geo, (c) => P.push(x(c.x), c.y / 2));
  for (const { X, Y } of leaves) {
    const [a, y] = [x(X), Y / 2];
    P.push(a - r, y - r, a + r, y - r, a + r, y + r, a - r, y - r, a + r, y + r, a - r, y + r);
  }
  return pictureOf(P);
}
const HANGS = pictureOf([-0.46, 0.15, 0.46, 0.15, 0.46, 0.85, -0.46, 0.15, 0.46, 0.85, -0.46, 0.85]); // the seat of a swing on a bough, and room for who sits there

/** { hw, hz: the box on the ground, pic }. Null: nothing that could hide or be hidden. */
function formOf(t, b) {
  if (b.p) {
    const half = Math.max(0.3, (b.p.box.x1 - b.p.box.x0) * 0.25) * t.s,
      g = clamp(half * 0.45, 0.18, 0.6);
    if (b.picOf !== b.p.box) [b.pic9, b.picOf] = [plantPicture(b), b.p.box]; // pulled into another shape: once more
    return { plant: 1, half, hw: g, hz: Math.max(0.28, g), pic: b.pic9 };
  }
  if (!b.play || t.kind === 'ball') return null;
  const [hw, hz] = b.foot(),
    on = t.data.on || 'own';
  if (b.picOf !== on) [b.pic9, b.picOf] = [thingPicture(b), on]; // on a bough it has no frame, on a pond no pond of its own
  return { hw, hz, pic: b.pic9 };
}
/** Its picture on the glass if it stood at x, z. */
function onGlass(kit, pic, s, x, z) {
  const y = kit.ground(x, z),
    p = kit.px(v.set(x, y, z)),
    [X, Y] = p,
    u = (kit.px(v.set(x + 1, y, z))[0] - X) * s;
  return { pic, X, Y, u };
}
const has = ({ pic: p, X, Y, u }, a, b) => {
    const i = Math.floor(((a - X) / u - p.x) / p.c),
      j = Math.floor(((Y - b) / u - p.y) / p.c);
    return i >= 0 && j >= 0 && i < p.w && j < p.h && p.bits[j * p.w + i] === 1;
  },
  points = (g) => g.pic.pts.map(([x, y]) => [g.X + x * g.u, g.Y - y * g.u]),
  share = (l, f) => l.reduce((n, p) => n + (f(p[0], p[1]) ? 1 : 0), 0) / Math.max(1, l.length);
/** All the others. A plant on its way counts where it is going. */
function others(kit, t) {
  const o = [],
    goals = kit.garden && kit.garden.goals;
  for (const q of kit.things) {
    const b = q !== t && kit.body(q);
    if (!b) continue;
    const P = b.root.position,
      [x, z] = (goals && goals.get(q.id)) || [P.x, P.z],
      f = formOf(q, b);
    if (f) o.push({ x, z, ...f, glass: onGlass(kit, f.pic, q.s, x, z) });
    else if (q.kind === 'path' && q.data.pond && q.data.pts) {
      const l = q.data.pts[0];
      o.push({ x, z, hw: q.s * Math.max(...l.map((p) => Math.abs(p[0]))), hz: q.s * Math.max(...l.map((p) => Math.abs(p[1]))) });
    }
  }
  return o;
}
export function hangsHidden(kit, t, x, z) {
  const front = others(kit, t).filter((q) => q.glass && q.z > z);
  return share(points(onGlass(kit, HANGS, t.s, x, z)), (a, b) => front.some((q) => has(q.glass, a, b)));
}
export function placeNew(kit, t, me, { like, far = 0.5, side = 0.12, z0 = -2.6, z1 = 0.5, x1 = 9 }) {
  const f = formOf(t, me);
  if (!f) return { x: like[0], z: like[1], c: 0, bad: 0 };
  const list = others(kit, t),
    edge = kit.edge(),
    lost = (a, b) => a < 4 || a > kit.W - 4 || b < 0 || b > kit.H || edge.some((r) => a > r[0] && a < r[1] && b > r[2] && b < r[3]),
    eye = kit.cam.position.z,
    wide = Math.tan((kit.cam.fov * Math.PI) / 360) * (kit.W / kit.H);
  for (const q of list) {
    // what one sees of it now
    if (!q.glass) continue;
    const front = list.filter((e) => e.glass && e.z > q.z),
      l = points(q.glass);
    q.seen = l.filter(([a, b]) => !front.some((e) => has(e.glass, a, b)));
    q.all = Math.max(1, l.length);
  }
  let best = null;
  const look = (x, z) => {
    let c = far * Math.abs(z - like[1]) + side * Math.abs(x - like[0]);
    for (const q of list) {
      const ox = f.hw + q.hw + 0.08 - Math.abs(x - q.x),
        oz = f.hz + q.hz + 0.08 - Math.abs(z - q.z);
      if (ox > 0 && oz > 0) c += 6 + 8 * Math.min(1, ox, oz); // one of the two would have to give way
      if (f.plant && q.plant) {
        // nearer than this two plants push each other away (`settle` in garden.js)
        const r = clamp((f.half + q.half) * 0.62, 0.75, kit.port ? 1.25 : 2) + 0.04,
          d = Math.hypot(x - q.x, (z - q.z) * 1.35);
        if (d < r) c += 1.5 + 3 * (r - d);
      }
    }
    if (best && c >= best.c) return;
    const mine = onGlass(kit, f.pic, t.s, x, z),
      l = points(mine),
      front = list.filter((q) => q.glass && q.z > z),
      hid = share(l, (a, b) => front.some((q) => has(q.glass, a, b))),
      low = share(l, lost); // under a button or beside the glass: no finger gets there
    let worst = 0; // how much of something that could be seen well is hidden then
    c += 10 * hid + 30 * Math.max(0, hid - 0.2) + 16 * low + 60 * Math.max(0, hid + low - 0.45); // what has just been made comes before all the others
    for (const q of list) {
      if (!q.glass || q.z > z || !q.seen.length) continue;
      const old = 1 - q.seen.length / q.all,
        now = old + (share(q.seen, (a, b) => has(mine, a, b)) * q.seen.length) / q.all;
      if (now === old) continue;
      if (old < 0.5) worst = Math.max(worst, now);
      // the last bit that can be seen counts most
      for (const [from, w] of [[0, f.plant && q.plant ? 2.5 : 4], [0.4, 12], [0.6, 50]]) c += w * (Math.max(0, now - from) - Math.max(0, old - from)); // prettier-ignore
    }
    if (!best || c < best.c) best = { c, x, z, bad: hid + low + Math.max(0, worst - 0.4) };
  };
  look(...like);
  for (let z = z0; z <= z1 + 1e-6; z += 0.3) {
    const e = Math.min(x1, Math.max(0, wide * (eye - z) - f.hw - 0.05));
    for (let i = -12; i <= 12; i++) look((i / 12) * e, z);
  }
  return { x: +best.x.toFixed(3), z: +best.z.toFixed(3), c: best.c, bad: best.bad };
}
