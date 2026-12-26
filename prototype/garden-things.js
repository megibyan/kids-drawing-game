// The things of the playground as real bodies: a house with a door and windows, a ball, the seat of a swing, a slide and a boat. Every one is
// made out of the outline the child drew and wears the child's paint. Who plays with them is in garden-play.js.
// All painted pieces use one kind of material (the same as the butterfly's), all wood the garden's own, so no new shader is needed.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { puffGeometry } from './lab.js';
import { holesOf } from './relief.js';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lerp = (a, b, t) => a + (b - a) * t,
  smooth = (t) => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  };
const V2 = ([x, y]) => new THREE.Vector2(x, y),
  U = (x) => clamp(x / 2.3 + 0.5, 0.004, 0.996);

// ---------------------------------------------------------------- questions to an outline
/** Fewer corners, the same form (Douglas-Peucker). */
function simple(P, e = 0.008) {
  const keep = new Uint8Array(P.length),
    todo = [[0, P.length - 1]];
  keep[0] = keep[P.length - 1] = 1;
  while (todo.length) {
    const [a, b] = todo.pop(),
      [x1, y1] = P[a],
      dx = P[b][0] - x1,
      dy = P[b][1] - y1,
      l = Math.hypot(dx, dy);
    let best = e,
      at = -1;
    for (let i = a + 1; i < b; i++) {
      const d = l < 1e-6 ? Math.hypot(P[i][0] - x1, P[i][1] - y1) : Math.abs((P[i][0] - x1) * dy - (P[i][1] - y1) * dx) / l;
      if (d > best) [best, at] = [d, i];
    }
    if (at > 0) {
      keep[at] = 1;
      todo.push([a, at], [at, b]);
    }
  }
  return P.filter((_, i) => keep[i]);
}
/** What of the line y = v (or x = v with `up`) lies inside: [[from, to], ...] */
export function cut(P, v, up = false) {
  const a = up ? 1 : 0,
    b = 1 - a,
    X = [];
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (P[i][b] > v !== P[j][b] > v) X.push(P[i][a] + ((v - P[i][b]) / (P[j][b] - P[i][b])) * (P[j][a] - P[i][a]));
  X.sort((p, q) => p - q);
  const o = [];
  for (let i = 0; i + 1 < X.length; i += 2) o.push([X[i], X[i + 1]]);
  return o;
}
const widest = (l) => l.reduce((a, b) => (b[1] - b[0] > a[1] - a[0] ? b : a), [0, 0]),
  boxOf = (P) => {
    const x = P.map((p) => p[0]),
      y = P.map((p) => p[1]);
    return { x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y) };
  };
/**
 * The outline on its feet: y from 0, x round 0. A very thin or flat drawing is stretched until somebody can use it (kx, ky);
 * raw(x, y) leads back to the place on the painting.
 */
function stand(art, least = [0.6, 0.6]) {
  let P = art.points.slice();
  if (P.length > 3 && Math.hypot(P[0][0] - P.at(-1)[0], P[0][1] - P.at(-1)[1]) < 1e-3) P.pop();
  P = simple([...P, P[0]]).slice(0, -1);
  if (P.length < 3) P = [[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]]; // prettier-ignore
  if (THREE.ShapeUtils.area(P.map(V2)) < 0) P.reverse();
  const B = boxOf(P),
    kx = clamp(least[0] / Math.max(0.05, B.x1 - B.x0), 1, 3),
    ky = clamp(least[1] / Math.max(0.05, B.y1 - B.y0), 1, 3),
    mx = (B.x0 + B.x1) / 2,
    to = ([x, y]) => [(x - mx) * kx, (y - B.y0) * ky],
    raw = (x, y) => [x / kx + mx, y / ky + B.y0];
  return { P: P.map(to), to, raw, W: (B.x1 - B.x0) * kx, H: (B.y1 - B.y0) * ky, mid: (-(B.y0 + B.y1) / 2 + B.y0) * ky, mx };
}

// ---------------------------------------------------------------- pieces
/** Puts the painting on a piece whose corners are in `stand` units. `inside`: towards the middle, so that a rim shows paint and not the edge. */
function paint(g, S, at = null) {
  const p = g.attributes.position,
    uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const [x, y] = at ? at(p.getX(i), p.getY(i), i) : [p.getX(i), p.getY(i)],
      [a, b] = S.raw(x, y);
    uv[i * 2] = U(a);
    uv[i * 2 + 1] = U(b);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
const plain = (g) => {
  const n = g.index ? g.toNonIndexed() : g;
  for (const k in n.attributes) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k);
  n.clearGroups();
  return n;
};
/** A board of any form, with soft edges, standing in the picture; z: its middle. */
function board(P, holes, depth, z = 0, bevel = 0.025) {
  const s = new THREE.Shape(P.map(V2));
  s.holes = holes.map((h) => new THREE.Path(h.map(V2)));
  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.001, depth - 2 * bevel),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 2,
    curveSegments: 1,
  });
  g.translate(0, 0, z - depth / 2 + bevel);
  return toCreasedNormals(g, 0.7);
}
/** A band along a line: on it (over > 0) and into it (under), as deep as `depth`. For a roof and the sides of a slide. */
function band(L, over, under, depth, z = 0) {
  const n = L.length,
    out = [],
    inn = [];
  for (let i = 0; i < n; i++) {
    const a = L[Math.max(0, i - 1)],
      b = L[i],
      c = L[Math.min(n - 1, i + 1)],
      d1 = i ? [b[0] - a[0], b[1] - a[1]] : [c[0] - b[0], c[1] - b[1]],
      d2 = i < n - 1 ? [c[0] - b[0], c[1] - b[1]] : d1,
      l1 = Math.hypot(...d1) || 1,
      l2 = Math.hypot(...d2) || 1,
      n1 = [d1[1] / l1, -d1[0] / l1],
      n2 = [d2[1] / l2, -d2[0] / l2];
    let m = [n1[0] + n2[0], n1[1] + n2[1]];
    const q = m[0] * m[0] + m[1] * m[1];
    m = q < 0.6 ? n2 : m.map((v) => (v * 2) / q); // the corner of two boards
    out.push([b[0] + m[0] * over, b[1] + m[1] * over]);
    inn.push([b[0] - m[0] * under, b[1] - m[1] * under]);
  }
  return board([...out, ...inn.reverse()], [], depth, z, Math.min(0.022, (over + under) * 0.3));
}
const wood = (place, g, c) => place.dress(plain(g), new THREE.Color(c), 2, 0.5, 0.05);
const box = (w, h, d, x, y, z, rz = 0, r = 0.02) => {
    const g = new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    return g;
  },
  pole = (a, b, r, seg = 8) => {
    const A = new THREE.Vector3(...a),
      B = new THREE.Vector3(...b),
      l = A.distanceTo(B),
      g = new THREE.CylinderGeometry(r, r, l, seg, 1);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
    g.translate(...A.add(B).multiplyScalar(0.5).toArray());
    return g;
  };
const all = (l) => mergeGeometries(l.map(plain));

/** The painted material: lit a little by itself, because the sun of the garden stands behind the things. */
export function paintedMat(map, lift = 0.26) {
  const m = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: lift });
  m.emissiveMap = map;
  return m;
}
let white = null;
export function lampMat() {
  if (!white) {
    const c = document.createElement('canvas');
    c.width = c.height = 2;
    const x = c.getContext('2d');
    x.fillStyle = '#fff';
    x.fillRect(0, 0, 2, 2);
    white = new THREE.CanvasTexture(c);
    white.colorSpace = THREE.SRGBColorSpace;
  }
  return paintedMat(white, 0.1);
}

// ---------------------------------------------------------------- first colours
/** Where the child has not painted yet, a house has a red roof and a boat a wooden hull. Painted places stay. */
export function firstPaint(art, base, fn) {
  if (art.more && art.more.pre) return;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d', { willReadFrequently: true }),
    g = art.tex.getContext('2d', { willReadFrequently: true }),
    A = g.getImageData(0, 0, 512, 512),
    b = [1, 3, 5].map((i) => parseInt(base.slice(i, i + 2), 16));
  x.fillStyle = base;
  x.fillRect(0, 0, 512, 512);
  x.save();
  x.translate(256, 256);
  x.scale(512 / 2.3, -512 / 2.3); // now in the units of the drawing
  x.lineJoin = x.lineCap = 'round';
  fn(x);
  x.restore();
  const N = x.getImageData(0, 0, 512, 512).data,
    D = A.data;
  for (let i = 0; i < D.length; i += 4)
    if (Math.abs(D[i] - b[0]) + Math.abs(D[i + 1] - b[1]) + Math.abs(D[i + 2] - b[2]) < 14) for (let k = 0; k < 3; k++) D[i + k] = N[i + k];
  g.putImageData(A, 0, 0);
  art.more = { ...art.more, pre: 1 };
  art.thumb = art.url = null;
}

// ---------------------------------------------------------------- the house
const DEEP = 1.15,
  arch = (x, y, w, h) => {
    const o = [[x - w / 2, y], [x + w / 2, y]], r = w / 2; // prettier-ignore
    for (let i = 0; i <= 10; i++) o.push([x + Math.cos((i / 10) * Math.PI) * r, y + h - r * 0.8 + Math.sin((i / 10) * Math.PI) * r * 0.8]);
    return o;
  },
  pane = (x, y, w, h) => {
    const o = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2,
        c = Math.cos(a),
        s = Math.sin(a),
        k = (Math.abs(c) ** 4.5 + Math.abs(s) ** 4.5) ** (-1 / 4.5);
      o.push([x + (c * k * w) / 2, y + (s * k * h) / 2]);
    }
    return o;
  };
/** Where the roof begins, and room for a door and windows. What the child drew as a loop inside is a window, or the door if it is low and tall. */
export function planHouse(art) {
  const S = stand(art, [1.05, 1.15]),
    { P, H, W } = S;
  // the roof begins at the highest place that is still (nearly) as wide as the house
  let eave = 0;
  for (let i = 1; i < 40; i++) {
    const w = widest(cut(P, (i / 40) * H));
    if (w[1] - w[0] > 0.9 * W) eave = (i / 40) * H;
  }
  // a roof that stands over the walls: its lower edge is where the drawing gets wide
  for (let y = eave; y > 0.3 * H; y -= H / 60) {
    const w = widest(cut(P, y));
    if (w[1] - w[0] < 0.86 * W) {
      eave = y + H / 60;
      break;
    }
  }
  eave = clamp(eave, 0.34 * H, 0.86 * H);
  const room = (x, y, w, h) => [-1, 0, 1].every((i) => [-1, 0, 1].every((j) => cut(P, y + (j * h) / 2).some(([a, b]) => x + (i * w) / 2 > a + 0.05 && x + (i * w) / 2 < b - 0.05)));
  // a hand draws no straight floor: the door stands above the highest bump under it
  const floor = (x, w) => Math.max(...[-0.6, -0.3, 0, 0.3, 0.6].map((i) => (cut(P, x + i * w, true)[0] || [0.2])[0])) + 0.045;
  let door = null;
  const wins = [];
  if (art.relief && art.relief.h) {
    for (const l of holesOf({ h: art.relief.h })) {
      const B = boxOf(l.map(S.to)),
        w = B.x1 - B.x0,
        h = B.y1 - B.y0;
      if (w < 0.1 || h < 0.1) continue;
      const x = (B.x0 + B.x1) / 2;
      if (!door && B.y0 < 0.3 * H && h > w * 0.95) door = { x, y: Math.max(floor(x, w), Math.min(B.y0, 0.12)), w: clamp(w, 0.26, 0.6), h: clamp(B.y1 - 0.08, 0.4, 0.95) };
      else if (wins.length < 3) wins.push({ x, y: (B.y0 + B.y1) / 2, w: clamp(w, 0.24, 0.7), h: clamp(h, 0.24, 0.7) });
    }
    if (door && !room(door.x, door.y + door.h / 2, door.w, door.h - 0.02)) door = null;
  }
  let own = wins.length;
  const seekDoor = () => {
    const h = clamp(0.4 * H, 0.42, 0.74);
    let best = -1;
    for (const w of [0.44, 0.36, 0.28])
      for (let i = 1; i < 24 && best < 0; i++) {
        const [a, b] = widest(cut(P, 0.12 + h * 0.4)),
          side = b - a > 1.2 && !own,
          x0 = side ? lerp(a, b, 0.27) : (a + b) / 2,
          x = x0 + (i % 2 ? 1 : -1) * (i >> 1) * 0.05;
        if (room(x, 0.06 + h / 2, w, h) && wins.every((q) => Math.abs(q.x - x) > (q.w + w) / 2 + 0.04 || q.y - q.h / 2 > h + 0.1)) {
          best = 1;
          door = { x, y: Math.max(0.05, floor(x, w)), w, h };
        }
      }
  };
  if (!door) seekDoor();
  // drawn windows leave no room for a door: the lowest goes, for a house needs a way in (`way`: houses made since then; older ones stay as they are)
  while (!door && own && art.more && art.more.way) {
    wins.splice(wins.reduce((m, q, i) => (q.y - q.h / 2 < wins[m].y - wins[m].h / 2 ? i : m), 0), 1);
    own = wins.length;
    seekDoor();
  }
  if (!door && art.more && art.more.way) {
    // a very bumpy floor: a small one in the middle of the wall
    const [a, b] = widest(cut(P, 0.35)),
      x = (a + b) / 2;
    door = { x, y: Math.max(0.05, floor(x, 0.28)), w: 0.28, h: 0.42 };
  }
  if (!own) {
    // one big window beside the door, or over it; a small round one in the gable
    // not over one another, or the feet of whoever looks out above are seen below
    const clear = (x, y, w, h) => wins.every((q) => Math.abs(q.x - x) > (q.w + w) / 2 + 0.02) &&
      (!door || Math.abs(x - door.x) > (w + door.w) / 2 + 0.07 || y - h / 2 > door.y + door.h + 0.07) && wins.every((q) => Math.hypot(q.x - x, q.y - y) > (q.w + w) / 2 + 0.12);
    const seek = (y0, y1, sizes) => {
      for (const s of sizes)
        for (let y = y0; y <= y1 + 1e-6; y += 0.06) {
          const [a, b] = widest(cut(P, y));
          let best = null;
          for (let x = a; x <= b; x += 0.05)
            if (room(x, y, s + 0.08, s + 0.08) && clear(x, y, s, s)) {
              const d = -Math.min(x - a, b - x) - (door ? 0.3 * Math.abs(x - door.x) : 0);
              if (!best || d < best[0]) best = [d, x];
            }
          if (best) return wins.push({ x: best[1], y, w: s, h: s });
        }
    };
    seek(0.5, Math.max(0.5, eave - 0.2), [0.64, 0.56, 0.48, 0.4, 0.32]);
    seek(Math.max(eave * 0.95, 0.75), H - 0.2, [0.4, 0.34, 0.28]);
  }
  return { ...S, eave, door, wins };
}
export function paintHouse(art) {
  const Q = planHouse(art),
    line = (x, L) => {
      x.beginPath();
      L.forEach((p) => x.lineTo(...Q.raw(...p)));
      x.closePath();
    };
  return (x) => {
    const [, y] = Q.raw(0, Q.eave);
    x.fillStyle = '#fff0cf';
    x.fillRect(-2, -2, 4, 4);
    x.fillStyle = '#e8604c';
    x.fillRect(-2, y, 4, 4);
    x.strokeStyle = '#d04a3c';
    x.lineWidth = 0.02;
    for (let r = 0; r < 14; r++)
      for (let i = -12; i < 13; i++) {
        x.beginPath();
        x.arc(i * 0.19 + (r % 2) * 0.095, y + 0.12 + r * 0.13, 0.095, Math.PI, 0);
        x.stroke();
      }
    if (Q.door) {
      x.fillStyle = '#4a93d8';
      line(x, arch(Q.door.x, Q.door.y, Q.door.w, Q.door.h));
      x.fill();
    }
  };
}
/** Everything that is part of a house. y from 0; z: the front wall stands at DEEP / 2. */
export function buildHouse(art, place, mat) {
  const Q = planHouse(art),
    { P, H, W, eave, door, wins } = Q,
    f = DEEP / 2,
    painted = [],
    solid = [],
    own = [],
    root = new THREE.Group();
  const holes = [...(door ? [arch(door.x, door.y, door.w, door.h)] : []), ...wins.map((q) => pane(q.x, q.y, q.w, q.h))];
  painted.push(paint(board(P, holes, 0.1, f - 0.05), Q));
  // side walls and back in one skin
  let inner;
  {
    const pos = [],
      n = P.length;
    for (let i = 0; i < n; i++) {
      const a = P[i],
        b = P[(i + 1) % n];
      pos.push(a[0], a[1], f - 0.04, a[0], a[1], -f, b[0], b[1], -f, a[0], a[1], f - 0.04, b[0], b[1], -f, b[0], b[1], f - 0.04);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    // the walls of the room inside: the same skin, a little smaller, and its back
    const n9 = pos.length / 3,
      in9 = new Float32Array(pos.length),
      end = new THREE.ShapeGeometry(new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x * 0.96, H * 0.02 + y * 0.96))), 1).toNonIndexed();
    for (let i = 0; i < n9; i++) in9.set([pos[i * 3] * 0.96, H * 0.02 + pos[i * 3 + 1] * 0.96, clamp(pos[i * 3 + 2], -f + 0.06, f - 0.1)], i * 3);
    inner = new THREE.BufferGeometry();
    inner.setAttribute('position', new THREE.BufferAttribute(in9, 3));
    inner.computeVertexNormals();
    inner.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n9 * 2), 2));
    end.translate(0, 0, -f + 0.06);
    inner = all([inner, end]);
    g.scale(1.004, 1, 1);
    painted.push(paint(toCreasedNormals(g, 0.7), Q));
    const back = new THREE.ShapeGeometry(new THREE.Shape(P.map(V2)), 1);
    back.translate(0, 0, -f);
    painted.push(paint(plain(back), Q));
  }
  // the roof lies on the upper edge of the drawing and stands over it all round
  const top = P.reduce((a, p, i) => (p[1] > P[a][1] ? i : a), 0);
  let run = [P[top]];
  for (let i = 1; i < P.length; i++) {
    const p = P[(top + i) % P.length];
    if (p[1] < eave - 0.02) break;
    run.push(p);
  }
  for (let i = 1; i < P.length; i++) {
    const p = P[(top - i + P.length) % P.length];
    if (p[1] < eave - 0.02 || run.includes(p)) break;
    run.unshift(p);
  }
  run.reverse(); // from the left over the top to the right (the outline runs the other way round)
  {
    // from the outermost point on the left to the one on the right, without the wobbles of the hand
    const X = run.map((p) => p[0]),
      a = X.indexOf(Math.min(...X)),
      b = X.lastIndexOf(Math.max(...X));
    if (b - a > 1) run = simple(run.slice(a, b + 1), 0.035);
  }
  if (run.length > 1) {
    const longer = (a, b) => {
      const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1,
        side = Math.sign(a[0]) || 1;
      let d = [(a[0] - b[0]) / l, (a[1] - b[1]) / l];
      if (d[1] < -0.8 || Math.sign(d[0]) !== side) d = [side * 0.8, -0.45];
      return [a[0] + d[0] * 0.13, a[1] + d[1] * 0.13];
    };
    const L = [longer(run[0], run[1]), ...run, longer(run.at(-1), run.at(-2))],
      g = band(L, 0.075, 0.03, DEEP + 0.26, 0.02),
      c = [(run[0][0] + run.at(-1)[0]) / 2, eave];
    painted.push(paint(g, Q, (x, y) => [lerp(x, c[0], 0.14), Math.max(eave + 0.05, lerp(y, c[1], 0.14))]));
  }
  const body = new THREE.Mesh(all(painted), mat);
  own.push(body.geometry);
  root.add(body);
  // the room behind the windows: dark by day, warm light at night
  const lamp = lampMat(),
    room = new THREE.Mesh(inner, lamp);
  room.userData.noShadow = 1;
  own.push(room.geometry);
  root.add(room);
  // frames, sills, a step and a chimney
  const ring = (L, x, y, k) => board(L.map(([a, b]) => [x + (a - x) * k, y + (b - y) * k]), [L], 0.07, f + 0.02, 0.012);
  for (const q of wins) {
    solid.push(wood(place, ring(pane(q.x, q.y, q.w, q.h), q.x, q.y, 1.2), 0xffffff));
    solid.push(wood(place, box(q.w * 1.34, 0.06, 0.16, q.x, q.y - q.h * 0.6, f + 0.06), 0xffffff));
  }
  if (door) {
    solid.push(wood(place, ring(arch(door.x, door.y, door.w, door.h), door.x, door.y + 0.2, 1.16), 0xffffff));
    solid.push(wood(place, box(door.w * 1.5, 0.09, 0.3, door.x, 0.035, f + 0.13), 0xc9b596));
  }
  {
    const x = W * 0.24,
      y = widest(cut(P, x, true))[1];
    if (y > eave * 0.8) {
      solid.push(wood(place, box(0.2, 0.42, 0.2, x, y + 0.12, -0.1), 0xc56a50));
      solid.push(wood(place, box(0.27, 0.07, 0.27, x, y + 0.34, -0.1), 0xf3e3c8));
      root.userData.smoke = [x, y + 0.42, -0.1];
    }
  }
  if (solid.length) {
    const m = new THREE.Mesh(mergeGeometries(solid), place.solidMat);
    own.push(m.geometry);
    root.add(m);
  }
  let leaf = null;
  if (door) {
    leaf = new THREE.Group();
    leaf.position.set(door.x - door.w / 2, 0, f - 0.03);
    const g = paint(board(arch(door.x, door.y, door.w, door.h), [], 0.05, 0), Q);
    g.translate(-leaf.position.x, 0, 0);
    const k = new THREE.SphereGeometry(0.032, 10, 8);
    k.translate(door.w * 0.82, door.y + door.h * 0.45, 0.05);
    const m = new THREE.Mesh(g, mat),
      n = new THREE.Mesh(wood(place, k, 0xffd257), place.solidMat);
    leaf.add(m, n);
    own.push(g, n.geometry);
    root.add(leaf);
  }
  return { root, body, Q, lamp, leaf, f, own };
}

// ---------------------------------------------------------------- the ball: as round in depth as it was drawn on the paper
export function ballForm(art, asBall) {
  const P = art.points,
    A = THREE.ShapeUtils.area(P.map(V2)) || 1e-6;
  let cx = 0,
    cy = 0;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const k = P[j][0] * P[i][1] - P[i][0] * P[j][1];
    cx += (P[j][0] + P[i][0]) * k;
    cy += (P[j][1] + P[i][1]) * k;
  }
  cx /= 6 * A;
  cy /= 6 * A;
  const n = 64,
    r = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2,
        c = Math.cos(a),
        s = Math.sin(a);
      let far = 0;
      for (let k = 0, j = P.length - 1; k < P.length; j = k++) {
        const [x1, y1] = [P[j][0] - cx, P[j][1] - cy],
          [x2, y2] = [P[k][0] - cx, P[k][1] - cy],
          d = c * (y2 - y1) - s * (x2 - x1);
        if (Math.abs(d) < 1e-9) continue;
        const t = (x1 * (y2 - y1) - y1 * (x2 - x1)) / d,
          u = (x1 * s - y1 * c) / d;
        if (t > 0 && u >= 0 && u <= 1) far = Math.max(far, t);
      }
      return far;
    }),
    mean = r.reduce((a, b) => a + b) / n,
    round = Number.isFinite(mean) && mean > 0.1 && Math.min(...r) > (asBall ? 0.42 : 0.62) * mean;
  if (!round) return { geo: null, r: 0.75 };
  const g = new THREE.SphereGeometry(1, 30, 20);
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  const G = mergeVertices(g, 1e-4),
    p = G.attributes.position,
    uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      a = ((Math.atan2(y, x) / (Math.PI * 2) + 1) % 1) * n,
      k = Math.floor(a),
      R = lerp(lerp(r[k % n], r[(k + 1) % n], a - k), mean, asBall ? 0.35 : 0.1);
    uv[i * 2] = U(cx + x * Math.min(R, r[k % n]) * 0.96);
    uv[i * 2 + 1] = U(cy + y * Math.min(R, r[k % n]) * 0.96);
    p.setXYZ(i, x * R, y * R, p.getZ(i) * mean);
  }
  G.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  G.computeVertexNormals();
  return { geo: G, r: mean, round };
}
/** A beach ball, so that one sees it roll. */
export const paintBall = () => (x) => {
  const C = ['#ffd23d', '#ff6f61', '#fffdf6', '#46b6ff', '#ffd23d', '#7ed957'];
  x.translate(-0.12, 0.16);
  C.forEach((c, i) => {
    x.fillStyle = c;
    x.beginPath();
    x.moveTo(0, 0);
    for (let k = 0; k <= 12; k++) x.lineTo(Math.cos((i / 6) * Math.PI * 2 + k * 0.05) * k * 0.2, Math.sin((i / 6) * Math.PI * 2 + k * 0.05) * k * 0.2);
    for (let k = 12; k >= 0; k--) x.lineTo(Math.cos(((i + 1) / 6) * Math.PI * 2 + k * 0.05) * k * 0.2, Math.sin(((i + 1) / 6) * Math.PI * 2 + k * 0.05) * k * 0.2);
    x.fill();
  });
  x.fillStyle = '#fffdf6';
  x.beginPath();
  x.arc(0, 0, 0.13, 0, 7);
  x.fill();
};
export const toyForm = (art) => puffGeometry(art.points, 0.5, 34).clone();

// ---------------------------------------------------------------- the swing: the child draws the seat
export const HANG = 1.72; // height of the beam
export function buildSeat(art, place, mat) {
  const S = stand(art, [0.8, 0.22]),
    k = Math.min(0.92 / S.W, 0.52 / S.H),
    g = paint(board(S.P, [], 0.62 / k, 0, 0.05), S);
  g.scale(k, k, k);
  const top = widest(cut(S.P, 0, true))[1] * k || S.H * k,
    w = Math.min(0.36, S.W * k * 0.4),
    rope = [];
  for (const z of [-0.36, 0.36])
    for (const s of [-1, 1]) {
      const y = (cut(S.P, (s * w) / k, true).at(-1) || [0, top / k])[1] * k;
      rope.push([s * w, y - 0.04, z]);
    }
  void place;
  return { geo: g, top, rope, W: S.W * k, H: S.H * k };
}
export function buildFrame(place) {
  const h = HANG,
    l = [];
  for (const z of [-0.52, 0.52]) {
    for (const s of [-1, 1]) l.push(wood(place, pole([s * 0.58, 0, z * 1.12], [s * -0.03, h + 0.06, z], 0.055), 0xc98a55));
    l.push(wood(place, pole([-0.36, h * 0.42, z * 1.07], [0.36, h * 0.42, z * 1.07], 0.035), 0xb87a48));
  }
  l.push(wood(place, pole([0, h, -0.7], [0, h, 0.7], 0.065, 10), 0xd89a62));
  for (const z of [-0.7, 0.7]) {
    const k = new THREE.SphereGeometry(0.09, 12, 8);
    k.translate(0, h, z);
    l.push(wood(place, k, 0xffc93d));
  }
  return mergeGeometries(l);
}
/** Four ropes from the beam (y = 0) down to y = -1; the length is set by its scale. */
export const buildRopes = (place, rope) => mergeGeometries(rope.map(([x, , z]) => wood(place, pole([0, 0, z], [x, -1, z], 0.016, 5), 0xf0dcae)));

// ---------------------------------------------------------------- the slide
export function buildSlide(art, place, mat) {
  const Q = stand(art, [1.5, 0.95]),
    { P, H, W } = Q,
    D = 0.62,
    up = (x) => (cut(P, x, true).at(-1) || [0, 0.02])[1];
  // down goes the longer side
  let tops = [];
  for (let i = 1; i < 60; i++) {
    const x = lerp(-W / 2, W / 2, i / 60);
    if (up(x) > H * 0.93) tops.push(x);
  }
  if (!tops.length) tops = [0];
  const t0 = tops[0],
    t1 = tops.at(-1),
    dir = W / 2 - t1 >= t0 + W / 2 ? 1 : -1,
    from = dir > 0 ? t1 : t0,
    back = dir > 0 ? t0 : t1,
    edge = (dir * W) / 2,
    short = Math.abs(edge - from) < 0.55 * H, // a block or a circle: the chute comes out of it at the side
    end = short ? edge + dir * 0.75 * H : edge,
    n = 26,
    way = [];
  let low = H;
  for (let i = 0; i <= n; i++) {
    const x = lerp(from, end - dir * 0.03, i / n);
    low = Math.min(low, short ? Math.max(0.14, H * (1 - smooth(i / n) ** 0.85)) : up(x)); // it never goes up again
    way.push([x, low]);
  }
  for (let k = 0; k < 6; k++) for (let i = 1; i < n; i++) way[i][1] = (way[i - 1][1] + 2 * way[i][1] + way[i + 1][1]) / 4;
  way[n][1] = Math.min(way[n][1], 0.16);
  way[n - 1][1] = Math.min(way[n - 1][1], (way[n - 2][1] + way[n][1]) / 2);
  const holes = art.relief ? holesOf(art.relief).map((l) => l.map(Q.to)) : [],
    painted = [paint(board(P, holes, D - 0.1), Q)],
    solid = [],
    line = dir > 0 ? way : way.slice().reverse(),
    into = (x, y) => [lerp(x, from, 0.06), Math.max(0.05, y - 0.12)];
  for (const z of [-1, 1]) painted.push(paint(band(line, 0.13, 0.05, 0.07, (z * D) / 2), Q, into));
  solid.push(wood(place, band(line, 0.035, 0.02, D - 0.05), 0xfff3d6));
  if (short) for (const z of [-0.24, 0.24]) solid.push(wood(place, pole([way[17][0], 0, z], [way[17][0], way[17][1], z], 0.035), 0xd89a62));
  // a ladder on the steep side
  const foot = -dir * (W / 2 + 0.24),
    head = back - dir * 0.02,
    m = Math.max(3, Math.round(H / 0.24));
  for (const z of [-0.24, 0.24]) solid.push(wood(place, pole([foot, 0, z], [head, H + 0.3, z], 0.035), 0xd89a62));
  for (let i = 1; i <= m; i++) {
    const k = (i / (m + 1)) * (H / (H + 0.3)) * 1.06;
    solid.push(wood(place, pole([lerp(foot, head, k), k * (H + 0.3), -0.27], [lerp(foot, head, k), k * (H + 0.3), 0.27], 0.03), 0xffc93d));
  }
  return { Q, way, dir, far: Math.max(W / 2, Math.abs(end)), foot, head, H, W, body: all(painted), solid: mergeGeometries(solid), top: [back, from] };
}

// ---------------------------------------------------------------- the boat: the wide lower part is the hull, the rest is the sail
export function planBoat(art) {
  const Q = stand(art, [1.5, 0.5]),
    { P, H, W } = Q,
    w = (y) => {
      const c = cut(P, y);
      return c.length ? c.at(-1)[1] - c[0][0] : 0;
    };
  let deck = H,
    most = 0;
  for (let i = 1; i < 60; i++) {
    const y = (i / 60) * H,
      a = w(y);
    most = Math.max(most, a);
    if (y > 0.1 * H && y < 0.72 * H && a < 0.62 * most) {
      deck = y - H / 60;
      break;
    }
  }
  if (deck === H && H > 0.42 * W) deck = 0.5 * H; // a lump or a circle: the lower half floats, the upper half is the sail
  const [a, b] = deck < H ? (() => { const c = cut(P, deck * 0.94); return [c[0][0], c.at(-1)[1]]; })() : [-W / 2, W / 2]; // prettier-ignore
  return { ...Q, deck, a, b };
}
export const paintBoat = (art) => {
  const Q = planBoat(art),
    y = Q.raw(0, Q.deck)[1];
  return (x) => {
    x.fillStyle = '#fff6e2';
    x.fillRect(-2, -2, 4, 4);
    x.fillStyle = '#e8604c';
    x.fillRect(-2, -2, 4, y + 2.02);
    x.fillStyle = '#ffd257';
    x.fillRect(-2, y - 0.13, 4, 0.07);
    if (Q.deck < Q.H) {
      x.fillStyle = '#63c7ff';
      for (let i = 0; i < 6; i += 2) x.fillRect(-2, y + 0.18 + i * 0.17, 4, 0.17);
    }
  };
};
export function buildBoat(art, place, mat) {
  const Q = planBoat(art),
    { P, deck, a, b } = Q,
    n = 22,
    m = 12,
    B = Math.min(0.42, (b - a) * 0.26),
    pos = [],
    ix = [],
    rim = [],
    low = [];
  for (let i = 0; i <= n; i++) {
    const x = lerp(a + 0.01, b - 0.01, i / n),
      c = cut(P, x, true),
      y0 = c.length ? c[0][0] : 0,
      y1 = c.length ? c.reduce((t, q) => (q[0] < deck ? Math.max(t, Math.min(q[1], deck)) : t), y0) : deck;
    rim.push([x, Math.max(y1, y0 + 0.06)]);
    low.push(y0);
  }
  for (let k = 0; k < 2; k++) for (let i = 1; i < n; i++) rim[i][1] = (rim[i - 1][1] + 2 * rim[i][1] + rim[i + 1][1]) / 4;
  const wide = (i) => B * Math.max(0.05, 1 - Math.abs((i / n) * 2 - 1) ** 2.6);
  const bowl = (k, lift) => {
    pos.length = ix.length = 0;
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const t = (j / m) * Math.PI,
          y = lerp(rim[i][1], low[i] + lift, Math.sin(t) ** 0.75);
        pos.push(rim[i][0] * (k < 1 ? 0.95 : 1), y, Math.cos(t) * wide(i) * k);
        if (i && j) {
          const q = i * (m + 1) + j;
          ix.push(q - m - 2, q - 1, q - m - 1, q - m - 1, q - 1, q);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos.slice(), 3));
    g.setIndex(ix.slice());
    g.computeVertexNormals();
    return g;
  };
  const painted = [paint(plain(bowl(1, 0)), Q)],
    solid = [];
  {
    // the inside looks up, so its triangles are turned round
    const g = bowl(0.86, 0.1),
      I = g.index.array;
    for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
    g.computeVertexNormals();
    solid.push(wood(place, g, 0xc98a55));
  }
  for (const s of [-1, 1]) {
    const c = new THREE.CatmullRomCurve3(rim.map(([x, y], i) => new THREE.Vector3(x, y, s * wide(i) * 0.95)));
    solid.push(wood(place, new THREE.TubeGeometry(c, n, 0.032, 6), 0xffe3b0));
  }
  const S = P.filter((p) => p[1] > deck + 0.14),
    tall = deck < Q.H - 0.12 && S.length > 2;
  let mast = lerp(a, b, 0.5),
    H = Q.H;
  if (tall) {
    const at = widest(cut(P, lerp(deck, Q.H, 0.5)));
    mast = (at[0] + at[1]) / 2;
    painted.push(paint(board(S, [], 0.07, -0.16, 0.02), Q));
  } else {
    // only a hull was drawn: a mast with a little flag in the same colours
    H = deck + 0.85;
    const y = H - 0.02;
    painted.push(paint(board([[mast, y - 0.32], [mast + 0.42, y - 0.17], [mast, y]], [], 0.04, -0.16, 0.012), Q, (x, h) => [lerp(a, b, 0.3 + 0.3 * (x - mast)), deck * 0.5 + (h - y) * 0.2])); // prettier-ignore
  }
  solid.push(wood(place, pole([mast, 0.12, -0.2], [mast, H + 0.06, -0.2], 0.035), 0xe0b07a));
  const k = new THREE.SphereGeometry(0.06, 10, 8);
  k.translate(mast, H + 0.08, -0.2);
  solid.push(wood(place, k, 0xffc93d));
  const mid = low[n >> 1];
  return { Q, body: all(painted), solid: mergeGeometries(solid), half: (b - a) / 2, x: (a + b) / 2, wide: B, seat: lerp(mid, rim[n >> 1][1], 0.66), deck, H, water: mid + (rim[n >> 1][1] - mid) * 0.32 };
}
