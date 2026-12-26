// The land of the journey (wild-journey.js), seen from the side: a river, a rock, a cave and a nest. Built in slices when a journey starts, freed after it.
// Everything is made of the shapes and materials of the home land (`stock` in wild-place.js), so no new shader is needed.
// Also here: what a drawing becomes. Planks and slabs grow along the line under the finger, and a glowing line becomes a lamp.
import * as THREE from 'three';
import { quads } from './wild-fx.js';
import { GROUND, noise, plain, bowGeometry } from './wild-place.js';
import { puffShape } from './creatures.js';
import { newEgg } from './wild-life.js';
import { makeEgg } from './wild-egg.js';
import { C, rng, clamp, lerp, smooth, decal } from './look-kit.js';

const TAU = Math.PI * 2;
export const SLIM = 0.68, // how wide the cave is on an upright screen
  FEAST = 40;
export const RIVER = 7,
  ROCK = 15.5,
  HI = 1.75, // height of the land behind the rock
  CAVE = 24.5,
  NEST = 32.4,
  LAMPZ = -0.55; // a lamp hangs behind the friends who walk past it
const WIDE = 1.15,
  NEAR = 15; // so far the land comes towards the child; a phone held upright looks far down
const riverAt = (z) => RIVER + 0.16 * Math.min(z, 5) + 0.45 * Math.sin(z * 0.6) * smooth((Math.abs(z) - 1.2) / 2.5),
  wideAt = (z) => WIDE + 0.12 * Math.sin(z * 1.1 + 1) * smooth((Math.abs(z) - 1) / 2) + smooth((-z - 6) / 10) * 1.4,
  edgeAt = (z) => ROCK + (z < 0 ? 0.7 * Math.max(z, -5) : 0.45 * Math.min(z, 6)) + 0.25 * Math.sin(z * 1.7) * smooth((Math.abs(z) - 1) / 2),
  front = (z) => -0.7 * smooth((z - 2.6) / 3);
/** The bare land of the journey. */
export function wayAt(x, z) {
  const far = smooth((-z - 6) / 12),
    y =
      0.04 * Math.sin(x * 0.9) * Math.sin(z * 0.8) +
      (far * (noise(x * 0.09 + 3, z * 0.09 + 5) * 2.4 - 0.7) + smooth((-z - 20) / 22) * 3.4 * noise(x * 0.05 + 9, 2)) *
        lerp(smooth((Math.abs(x - riverAt(z)) - 2) / 8), 1, smooth((-z - 20) / 8)) +
      front(z) +
      HI * smooth((x - edgeAt(z) + 0.05) / 0.3);
  return lerp(lerp(-1.15, y, smooth((-z - 14) / 5)), y, smooth((Math.abs(x - riverAt(z)) - wideAt(z) + 0.12) / 0.42));
}

// [dinosaur land, rainbow land]
const LOOK = [
  {
    sand: 0xe8c98a,
    rock: [0xd69a68, 0xc47a5c, 0xe6b880, 0xb0605f],
    top: 0x8cc45a,
    water: [0x35b0c4, 0x7fe0dc],
    hall: [0x74485a, 0x4a3050, 0x94606a],
    gems: [0xffb347, 0x58e0c8, 0xffd86a, 0xff8a70],
    stone: [0xd0b8a8, 0xb8a0a4, 0xe0c8ac],
    night: 0x1c1440,
  },
  {
    sand: 0xffe6da,
    rock: [0xb8a4f0, 0xe4b6ee, 0xa6c6fa, 0xffd0e4],
    top: 0xc6f0cc,
    water: null, // the colours of the rainbow
    hall: [0x6a5ab4, 0x453c90, 0x8a72c8],
    gems: [0xff9ede, 0x8fe0ff, 0xfff0a0, 0xc8a8ff],
    stone: [0xffffff, 0xfff2fa, 0xf2f0ff],
    night: 0x1a1654,
  },
];

// ---- a pot for points and triangles
function pot(rgba = 3) {
  const P = { pos: [], col: [], idx: [] };
  /** A sheet of (nu + 1) x (nv + 1) points. at(u, v) -> [x, y, z], paint(u, v, p) -> Color, hole(u, v) true: left open. */
  P.sheet = (nu, nv, at, paint, hole) => {
    const o = P.pos.length / 3;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const p = at(i / nu, j / nv),
          c = paint(i / nu, j / nv, p);
        P.pos.push(...p);
        P.col.push(c.r, c.g, c.b);
        if (rgba === 4) P.col.push(c.a);
        if (i && j) {
          const q = o + j * (nu + 1) + i;
          if (hole && hole((i - 0.5) / nu, (j - 0.5) / nv)) continue;
          P.idx.push(q - nu - 2, q - nu - 1, q, q - nu - 2, q, q - 1);
        }
      }
  };
  P.geo = () => {
    if (rgba === 3) return plain(P.pos, P.col, P.idx);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(P.col, 4));
    g.setIndex(P.idx);
    return g;
  };
  return P;
}
const shade = (c, k) => c.clone().multiplyScalar(k);
/** A cut stone with a point, every side with its own edge. */
function gem(P, x, y, z, h, r, lean, turn, colour) {
  const tip = [x + lean * h, y + h, z],
    ring = (k, up) => {
      const a = turn + (k / 6) * TAU;
      return [x + Math.cos(a) * r * (up ? 1 : 0.8) + lean * h * up * 0.68, y + h * 0.68 * up, z + Math.sin(a) * r * (up ? 1 : 0.8)];
    };
  for (let k = 0; k < 6; k++) {
    const o = P.pos.length / 3,
      a = ring(k, 0),
      b = ring(k + 1, 0),
      c = ring(k + 1, 1),
      d = ring(k, 1),
      s = [0.72, 1.05, 0.85, 1.2, 0.78, 0.95][k];
    P.pos.push(...a, ...b, ...c, ...d, ...d, ...c, ...tip);
    for (const q of [s * 0.6, s * 0.6, s, s, s * 1.15, s * 1.15, s * 1.35]) P.col.push(colour.r * q, colour.g * q, colour.b * q);
    P.idx.push(o, o + 2, o + 1, o, o + 3, o + 2, o + 4, o + 6, o + 5);
  }
}

/** The whole land. A generator: every yield is a place to pause. */
export function* wayBit(kit, stock, mood, bands) {
  const L = LOOK[mood ? 1 : 0],
    group = new THREE.Group(),
    R = rng(31 + mood),
    mine = [], // geometries and materials that are thrown away with the journey
    many = [],
    keep = (o) => (mine.push(o), o),
    mesh = (geo, mat, cast) => {
      const m = new THREE.Mesh(keep(geo), mat);
      m.castShadow = !!cast;
      m.receiveShadow = true;
      m.frustumCulled = true;
      group.add(m);
      return m;
    },
    own = (more) => keep(kit.hero(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, ...more })));
  group.name = 'way';
  const rock = L.rock.map(C),
    top = C(L.top);

  // ---- ground
  {
    const nx = 230,
      nz = 48,
      pos = [],
      col = [],
      idx = [],
      G = GROUND[mood ? 1 : 0].map(C),
      sand = C(L.sand),
      q = C(0);
    for (let j = 0; j <= nz; j++) {
      const z = j < 9 ? lerp(NEAR, 2.6, j / 9) : lerp(2.6, -48, ((j - 9) / (nz - 9)) ** 1.5),
        wide = Math.max(0, -z) * 0.75;
      for (let i = 0; i <= nx; i++) {
        const x = lerp(-10 - wide, NEST + 9 + wide, i / nx),
          d = Math.abs(x - riverAt(z)) - wideAt(z);
        pos.push(x, wayAt(x, z), z);
        q.copy(G[0])
          .lerp(G[1], smooth(noise(x * 0.35 + 2, z * 0.4) * 1.4 - 0.2))
          .lerp(G[2], 0.45 * smooth(noise(x * 1.4, z * 1.5) * 1.6 - 0.6))
          .lerp(G[3], 0.25 * smooth(noise(x * 0.2 + 7, z * 0.22) * 2 - 1))
          .lerp(G[4], 0.72 * smooth((0.95 - Math.abs(z + 0.12 * Math.sin(x * 1.3))) / 0.5))
          .lerp(sand, 0.85 * smooth((0.75 - d) / 0.5));
        if (d < 0.05) q.multiplyScalar(0.8);
        col.push(q.r, q.g, q.b);
        if (i && j) {
          const n = j * (nx + 1) + i;
          idx.push(n - nx - 2, n - nx - 1, n - 1, n - nx - 1, n, n - 1);
        }
      }
      if (j % 3 === 2) yield;
    }
    mesh(plain(pos, col, idx), stock.solid);
  }
  yield;

  // ---- the river
  const water = own({ roughness: 0.16, side: THREE.DoubleSide }),
    ripple = (() => {
      const P = pot(),
        cs = L.water ? L.water.map(C) : bands.map((c) => C(c).lerp(C(0xffffff), 0.28));
      P.sheet(
        14,
        60,
        (u, v) => {
          const z = lerp(NEAR, -18, v);
          return [riverAt(z) + (u * 2 - 1) * (wideAt(z) + 0.35), -0.4, z];
        },
        (u, v) => {
          if (L.water) return cs[0].clone().lerp(cs[1], smooth(Math.abs(u * 2 - 1) * 1.5 - 0.5) * 0.8 + 0.16 * Math.sin(v * 60 + u * 9));
          const f = clamp(u * cs.length - 0.5, 0, cs.length - 1.001),
            k = Math.floor(f);
          return cs[k].clone().lerp(cs[k + 1], smooth((f - k) * 1.6 - 0.3));
        },
      );
      return mesh(P.geo(), water);
    })(),
    still = ripple.geometry.attributes.position.array.slice(),
    FOAM = 16,
    foam = quads(FOAM, stock.puff, 3);
  mine.push(foam.geometry);
  group.add(foam);
  function flow(now) {
    const p = ripple.geometry.attributes.position,
      f = foam.geometry.attributes.position,
      c = foam.geometry.attributes.color;
    for (let i = 0; i < p.count; i++) p.array[i * 3 + 1] = still[i * 3 + 1] + 0.035 * Math.sin(still[i * 3 + 2] * 2.6 + now * 2.6 + still[i * 3] * 1.7);
    p.needsUpdate = true;
    for (let i = 0; i < FOAM; i++) {
      const a = (i / FOAM + now * 0.045) % 1,
        z = lerp(-9, 5.6, a),
        x = riverAt(z) + Math.sin(i * 2.4 + a * 3) * wideAt(z) * 0.62,
        r = 0.12 + 0.09 * (i % 3),
        y = -0.33;
      f.array.set([x - r, y, z + r * 1.6, x + r, y, z + r * 1.6, x + r, y, z - r * 1.6, x - r, y, z - r * 1.6], i * 12);
      const o = 0.75 * smooth(a / 0.15) * smooth((1 - a) / 0.12);
      for (let k = 0; k < 4; k++) c.array.set([1.05, 1.05, 1.05, o], i * 16 + k * 4);
    }
    f.needsUpdate = c.needsUpdate = true;
  }
  flow(3);
  yield;

  // ---- the rock: soft layers, one on the other
  {
    const P = pot(),
      layer = 4;
    P.sheet(
      110,
      22,
      (u, v) => {
        const z = lerp(NEAR, -13, u),
          k = Math.min(1, v / 0.86),
          n = Math.floor(k * layer * 0.999),
          low = wayAt(edgeAt(z) - 1.1, z),
          out = 0.32 + 0.17 * Math.sqrt(Math.abs(Math.sin(k * layer * Math.PI))) + 0.08 * Math.sqrt(Math.abs(Math.sin(z * 1.9 + n * 1.9))),
          back = v > 0.86 ? ((v - 0.86) / 0.14) * 0.8 : 0;
        return [edgeAt(z) - out + back, lerp(low - 0.1, HI + front(z) + 0.03, k ** 0.95) + 0.05 * Math.sin((back / 0.8) * Math.PI), z + 0.35 * (out - back)];
      },
      (u, v) => {
        const k = Math.min(1, v / 0.86),
          n = Math.floor(k * layer * 0.999),
          z = lerp(NEAR, -13, u);
        return v > 0.87
          ? top.clone()
          : shade(rock[n % 4], 0.62 + 0.46 * Math.sqrt(Math.abs(Math.sin(k * layer * Math.PI))) - 0.12 * (1 - Math.sqrt(Math.abs(Math.sin(z * 1.9 + n * 1.9)))));
      },
    );
    mesh(P.geo(), own({ side: THREE.DoubleSide }), true);
  }
  yield;

  // ---- the cave: a round hill, open to the child, with a way through from side to side
  const arch = (a) => [Math.cos(a) * 2.75, Math.max(-0.4, Math.sin(a)) ** 1 * 3.15],
    // the way through is a clean square of the sheet, so its edge is a clean line
    NU = 44,
    side = (u) => u < 9.2 / NU || u > 1 - 9.2 / NU,
    inner = (u, z) => {
      const [x, y] = arch(turnOf(u)),
        v = clamp((1.1 - z) / 3.4),
        s = Math.sqrt(Math.max(0, 1 - (v * 0.995) ** 3)),
        b = 1 + 0.05 * Math.sin(u * 31) * Math.sin(v * 17 + 1);
      return [CAVE + x * s * b, HI + y * s * b, z];
    },
    cave = [], // its meshes: on an upright screen they are pushed together to a tall cave
    hall = own({ side: THREE.DoubleSide }),
    hill = own({ side: THREE.DoubleSide }),
    turnOf = (u) => lerp(Math.PI + 0.14, -0.14, u);
  {
    const inside = L.hall.map(C),
      I = pot(),
      O = pot();
    I.sheet(
      NU,
      17,
      (u, v) => inner(u, lerp(1.1, -2.3, v)),
      (u, v) => shade(inside[1], 1).lerp(inside[0], 0.5 + 0.5 * Math.sin(u * 22 + v * 5)).lerp(inside[2], 0.5 * smooth(Math.sin(v * 21 + u * 4))),
      (u, v) => side(u) && v < 10 / 17,
    );
    O.sheet(
      NU,
      18,
      (u, v) => {
        // round the way through the outside meets the inside
        const i = Math.round(u * NU),
          j = Math.round(v * 18),
          low = i <= 9 || i >= NU - 9;
        if (low && j === 7) return inner(u, -0.9);
        if ((i === 9 || i === NU - 9) && j < 7) return inner(u, lerp(1.1, -0.9, j / 7));
        const [x, y] = arch(turnOf(u)),
          s = (1.13 + 0.3 * Math.sin(v * 1.9)) * Math.sqrt(Math.max(0, 1 - (v * 0.995) ** 4)),
          b = 1 + 0.06 * Math.sin(u * 19 + 2) * Math.sin(v * 9 + 1);
        return [CAVE + x * s * b, HI + y * s * b, lerp(1.15, -4.4, v)];
      },
      (u, v, p) => {
        const h = (p[1] - HI) / 3.9,
          n = Math.floor(clamp(h) * 6.99);
        return shade(rock[n % 4], 0.8 + 0.25 * Math.abs(Math.sin(h * 6.99 * Math.PI))).lerp(top, smooth((h - 0.72 - 0.07 * Math.sin(u * 40)) / 0.12));
      },
      (u, v) => side(u) && v < 7 / 18,
    );
    yield;
    // the round frame of the mouth
    O.sheet(
      56,
      12,
      (u, v) => {
        const a = turnOf(u),
          [x, y] = arch(a),
          t = v * TAU,
          r = 0.44 + 0.1 * Math.sqrt(Math.abs(Math.sin(u * 9 * Math.PI)));
        return [CAVE + x * 1.05 + Math.cos(a) * Math.cos(t) * r, HI + y * 1.05 + Math.sin(a) * Math.cos(t) * r, 1.2 + Math.sin(t) * r * 0.9];
      },
      (u, v) => shade(rock[Math.floor(u * 9) % 4], 0.68 + 0.42 * Math.sqrt(Math.abs(Math.sin(u * 9 * Math.PI)))),
    );
    cave.push(mesh(I.geo(), hall), mesh(O.geo(), hill, true));
  }
  yield;
  const gems = own({ roughness: 0.3, side: THREE.DoubleSide }),
    colours = L.gems.map(C);
  {
    const P = pot();
    for (let i = 0; i < 19; i++) {
      const u = i / 18,
        a = lerp(-2.05, 2.05, u) + (R() - 0.5) * 0.2,
        deep = Math.sqrt(Math.max(0, 1 - (a / 2.75) ** 2));
      if (i % 6 === 5) gem(P, CAVE + a * 0.7, HI + 2.7 * Math.sqrt(1 - (a / 2.75) ** 2), -1.1, -0.35 - R() * 0.3, 0.1, 0, R(), colours[i % 4]);
      else gem(P, CAVE + a, HI - 0.05, -0.75 - 1.05 * deep - R() * 0.25, 0.4 + R() * 0.75, 0.1 + R() * 0.1, (R() - 0.5) * 0.5, R() * 2, colours[i % 4]);
    }
    for (const [x, z, h] of [
      [-3.9, -1.7, 0.6],
      [-4.25, -1.5, 0.4],
      [3.95, -1.6, 0.7],
      [4.3, -1.4, 0.42],
    ])
      gem(P, CAVE + x, HI - 0.05, z, h, 0.13, x > 0 ? 0.2 : -0.2, 1, colours[Math.abs(x * 10) % 4 | 0]);
    cave.push(mesh(P.geo(), gems));
  }
  // the dark: a soft blue veil in the mouth, and the light of the lamp takes it away from where it hangs
  const veil = (() => {
      const P = pot(4),
        c = C(L.night);
      P.sheet(
        36,
        12,
        (u, v) => {
          const [x, y] = arch(lerp(Math.PI, 0, u));
          return [CAVE + x * v, HI + y * v, 0.98];
        },
        () => ({ r: c.r, g: c.g, b: c.b, a: 1 }),
      );
      const m = new THREE.Mesh(keep(P.geo()), stock.dark || keep(stock.bow.clone()));
      m.material.opacity = 1;
      m.renderOrder = 4;
      group.add(m);
      return m;
    })(),
    lamp = { x: CAVE, y: HI + 1.8 };
  cave.push(veil);
  let shown9 = -1,
    thin = 1;
  function slim(on) {
    thin = on ? SLIM : 1;
    for (const m of cave) {
      m.scale.x = thin;
      m.position.x = CAVE * (1 - thin);
    }
    shown9 = -1;
  }
  /** r: how far the light has come; 0 dark, 6 everything. */
  function light(r, x = lamp.x, y = lamp.y) {
    if (Math.abs(r - shown9) < 0.004 && x === lamp.x && y === lamp.y) return;
    shown9 = r;
    lamp.x = x;
    lamp.y = y;
    const p = veil.geometry.attributes.position,
      c = veil.geometry.attributes.color,
      k = smooth(r / 4.5);
    for (let i = 0; i < p.count; i++) c.array[i * 4 + 3] = 0.8 * smooth((Math.hypot(CAVE + (p.getX(i) - CAVE) * thin - x, p.getY(i) - y) - r + 1.4) / 1.6);
    c.needsUpdate = true;
    veil.visible = r < 5.9;
    hall.color.setScalar(lerp(0.55, 1.35, k));
    gems.color.setScalar(lerp(0.7, 1.75, k));
  }
  light(0);
  yield;

  // ---- plants: each kind once
  const inst = (geo, list, cast) => {
    if (!list.length) return null;
    const m = new THREE.InstancedMesh(geo, stock.leafy, list.length),
      M = new THREE.Matrix4(),
      Q = new THREE.Quaternion(),
      Y = new THREE.Vector3(0, 1, 0),
      q = C(0);
    list.forEach((o, i) => {
      m.setMatrixAt(i, M.compose(new THREE.Vector3(o.x, o.y ?? wayAt(o.x, o.z), o.z), Q.setFromAxisAngle(Y, o.r ?? R() * TAU), new THREE.Vector3(o.s, o.h ?? o.s, o.s)));
      m.setColorAt(i, q.set(o.c));
    });
    m.castShadow = !!cast;
    m.computeBoundingSphere();
    m.userData.noPick = 1;
    many.push(m);
    group.add(m);
    return m;
  };
  const pick = (l) => l[(R() * l.length) | 0],
    dry = (x, z, r = 0.5) => Math.abs(x - riverAt(z)) > wideAt(z) + r && Math.abs(x - edgeAt(z)) > r + 0.2 && Math.hypot((x - CAVE) / 5, (z + 1.3) / 3.6) > 1,
    green = [0x4fb878, 0x6fc85a, 0x2f9c7c, 0x9ad05a],
    pastel = [0xffb8dc, 0xc8b4ff, 0xb4e8ff, 0xfff0a8, 0xffcfae],
    ferns = [],
    crowns = [],
    trunks = [],
    lumps = [],
    tufts = [],
    flowers = [],
    // trees behind the way, each at a place of its own
    trees = [-5.5, -2.6, 0.9, 3.2, 10.6, 12.2, 17.6, 19.4, 30.2, 34.8, 37.2, 40].map((x, i) => [x + (R() - 0.5) * 0.6, -4.4 - (i % 3) * 1.7 - R()]);
  for (const [x, z] of trees) {
    if (!dry(x, z, 0.7)) continue;
    const y = wayAt(x, z),
      r = R() * TAU;
    if (!mood) {
      const h = 2.1 + R() * 1.4;
      trunks.push({ x, z, s: 1.15, h, r, c: 0xb88a68 });
      crowns.push({ x: x + Math.cos(r) * 0.25, z: z - Math.sin(r) * 0.25, y: y + h - 0.1, s: 1.4 + R() * 0.4, r, c: pick([0x3fae70, 0x7cc858, 0x54bc84]) });
    } else {
      const h = 1.1 + R() * 0.7,
        s = 0.7 + R() * 0.4,
        c = pick(pastel);
      trunks.push({ x, z, s: 0.8, h, r, c: 0xfff0dc });
      for (const [a, b, k] of [
        [0, 0.55, 1],
        [-0.62, 0.3, 0.66],
        [0.6, 0.36, 0.7],
        [0.1, 1.2, 0.66],
      ])
        lumps.push({ x: x + a * s, z: z + 0.2 * k, y: y + h + b * s, s: s * k, c });
    }
  }
  for (let i = 0; i < 46; i++) {
    const x = lerp(-8, NEST + 8, (i + R()) / 46),
      z = i % 5 === 4 ? 2.7 + R() * 0.7 + (i % 2) * 2.5 : -2.7 - R() * 5;
    if (!dry(x, z, 0.7)) continue;
    if (!mood) ferns.push({ x, z, s: (z > 0 ? 0.45 : 0.75) + R() * 0.6, c: pick(green) });
    else if (i % 2) for (const [a, b, k] of [[0, 0.3, 1], [-0.9, 0.1, 0.7], [0.95, 0.1, 0.74]]) lumps.push({ x: x + a * (z > 0 ? 0.22 : 0.5), z, y: wayAt(x, z) + b * (z > 0 ? 0.2 : 0.5), s: (z > 0 ? 0.22 : 0.5) * k, c: pick([0xffffff, 0xfff4fa, 0xfaf4ff]) });
    else flowers.push({ x, z, s: 0.7 + R() * 0.3, r: R() * 0.8 - 0.4, c: pick(pastel) });
  }
  yield;
  for (let i = 0; i < 32; i++) {
    // along the water: round stones, or little clouds
    const s = i % 2 ? 1 : -1,
      z = lerp(8.5, -8.5, i / 31) + (R() - 0.5) * 0.3;
    if (Math.abs(z) < 1.35) continue; // here comes the bridge
    const k = (0.17 + R() * 0.2) * (z > 2 ? 0.75 : 1);
    lumps.push({ x: riverAt(z) + s * (wideAt(z) + 0.22), z, y: -0.12, s: k * 1.3, h: k, c: mood ? pick([0xffffff, 0xfff0fa]) : pick(L.stone) });
  }
  for (let i = 0; i < 380; i++) {
    const x = lerp(-9, NEST + 9, R()),
      z = R() < 0.4 ? 1.1 + R() ** 1.4 * 7 : -1.1 - R() ** 1.3 * 9;
    if (!dry(x, z, 0.3)) continue;
    tufts.push({ x, z, s: 0.14 + R() * 0.16, c: mood ? pick([0xa8e0b0, 0xc8ecb0, 0xb4e0dc]) : pick([0x5cb85c, 0x86c858, 0x48a870]) });
  }
  for (let i = 0; i < 130; i++) {
    const near = i > 106,
      a = R() * TAU,
      x = near ? NEST + Math.cos(a) * (1.35 + R() * 1.3) : lerp(-8, NEST + 8, R()),
      z = near ? -0.5 + Math.sin(a) * (1.1 + R() * 0.7) : R() < 0.5 ? 1.4 + R() * 7 : -1.4 - R() * 5;
    if (!dry(x, z, 0.35)) continue;
    flowers.push({ x, z, s: 0.3 + R() * 0.22, r: R() * 0.8 - 0.4, c: mood || i % 3 ? pick(pastel) : pick([0xff8a5c, 0xffc84a, 0xff6f8a]) });
  }
  // the place of the nest: two trees that bow to it, or a small rainbow over it
  if (!mood)
    for (const [x, r] of [
      [-2.1, 0],
      [2.1, Math.PI],
    ]) {
      const y = wayAt(NEST + x, -1.7);
      trunks.push({ x: NEST + x, z: -1.7, s: 1.5, h: 2.6, r, c: 0xb88a68 });
      crowns.push({ x: NEST + x + Math.cos(r) * 0.33, z: -1.7, y: y + 2.5, s: 1.35, r, c: 0x54bc84 });
    }
  else {
    const b = mesh(bowGeometry(bands, 1.75, 2.7, 40), veil.material.clone());
    keep(b.material);
    b.receiveShadow = false;
    b.position.set(NEST, HI - 0.25, -1.5);
    b.renderOrder = 2;
  }
  inst(stock.fern, ferns);
  inst(stock.crown, crowns, true);
  yield;
  inst(stock.trunk, trunks, true);
  inst(stock.lump, lumps, true);
  yield;
  inst(stock.tuft, tufts);
  inst(stock.bloom, flowers);
  yield;

  // ---- the surprise
  const art = newEgg(mood),
    egg = makeEgg(art, kit, 0.95);
  egg.root.position.set(NEST, HI, -0.35);
  egg.root.traverse((o) => {
    if (o.isMesh && !o.userData.noShadow) o.castShadow = true;
  });
  group.add(egg.root);
  // the dotted line to draw along: pearls that pop when the finger comes by
  const PEARLS = 26,
    pearls = new THREE.InstancedMesh(stock.lump, stock.leafy, PEARLS);
  for (let i = 0; i < PEARLS; i++) pearls.setColorAt(i, C(0xffffff).multiplyScalar(1.25));
  pearls.frustumCulled = false;
  pearls.castShadow = false;
  many.push(pearls);
  group.add(pearls);
  // what flies out of the egg when there is no room at home for one more: a meadow of flowers
  const feast = new THREE.InstancedMesh(stock.bloom, stock.leafy, FEAST);
  for (let i = 0; i < FEAST; i++) feast.setColorAt(i, C([0xff8fc8, 0xffd25a, 0x8fd8ff, 0xc8a8ff, 0xff9a7a, 0xffffff][i % 6]));
  feast.frustumCulled = false;
  feast.castShadow = false;
  feast.visible = false;
  many.push(feast);
  group.add(feast);
  yield;
  return {
    group,
    egg,
    pearls,
    feast,
    flow,
    light,
    slim,
    dispose() {
      group.removeFromParent();
      const spot = egg.root.children.at(-1); // the soft shadow below it belongs to nobody else
      spot.geometry.dispose();
      spot.material.dispose();
      egg.dispose();
      many.forEach((m) => m.dispose());
      mine.forEach((o) => o.dispose());
    },
  };
}

// =====================================================================  what a drawing becomes
export const WAYS = [
  { x0: RIVER - 1.4, x1: RIVER + 1.4, y0: 0, y1: 0, stop: RIVER - 2.05, view: RIVER - 0.35 },
  { x0: ROCK - 2, x1: ROCK + 0.45, y0: 0, y1: HI, stop: ROCK - 3, view: ROCK - 1.15 },
  { x0: CAVE - 3.7, x1: CAVE + 3.7, y0: HI, y1: HI, stop: CAVE - 4.1, view: CAVE - 0.6 },
  { stop: NEST - 1.7, view: NEST - 0.35 },
];
/** The same places on an upright screen: everything stands closer together, so that the camera can come nearer. */
export const TALL = [
  { ...WAYS[0], stop: RIVER - 2, view: RIVER - 0.6 },
  { ...WAYS[1], stop: ROCK - 2.75, view: ROCK - 1.3 },
  { ...WAYS[2], x0: CAVE - 2.6, x1: CAVE + 2.6, stop: CAVE - 2.95, view: CAVE - 0.62 },
  { stop: NEST - 1.5, view: NEST },
];
/** What lies there as pearls: a round bridge, stairs, a star. */
export const OFFERS = [
  Array.from({ length: 26 }, (_, i) => [RIVER - 1.55 + (3.1 * i) / 25, 0.08 + 0.75 * Math.sin((i / 25) * Math.PI)]),
  (() => {
    const l = [];
    for (let k = 0; k < 5; k++) {
      const x = ROCK - 2.05 + k * 0.42,
        y = 0.12 + k * 0.35;
      l.push([x, y], [x, y + 0.175], [x, y + 0.35], [x + 0.14, y + 0.35], [x + 0.28, y + 0.35]);
    }
    return l;
  })(),
  Array.from({ length: 26 }, (_, i) => {
    const k = (i / 25) * 10,
      a = (j) => [Math.sin((j * Math.PI) / 5) * (j % 2 ? 0.36 : 0.8), Math.cos((j * Math.PI) / 5) * (j % 2 ? 0.36 : 0.8)],
      p = a(Math.floor(k)),
      q = a(Math.floor(k) + 1),
      f = k % 1;
    return [CAVE + lerp(p[0], q[0], f), HI + 1.85 + lerp(p[1], q[1], f)];
  }),
];
const CUTS = 8;
/** Holds planks, rails and glowing lines in one mesh that grows while the finger draws. what: 0 bridge, 1 stairs, 2 lamp. */
export function makeCraft(stock, what, mood, bands, most = 9000) {
  const glow = what === 2,
    n4 = glow ? 4 : 3,
    pos = new Float32Array(most * 3),
    nor = new Float32Array(most * 3),
    col = new Float32Array(most * n4),
    idx = new Uint16Array(most * 6),
    g = new THREE.BufferGeometry(),
    A = [new THREE.BufferAttribute(pos, 3), new THREE.BufferAttribute(nor, 3), new THREE.BufferAttribute(col, n4), new THREE.BufferAttribute(idx, 1)];
  g.setAttribute('position', A[0]);
  g.setAttribute('normal', A[1]);
  g.setAttribute('color', A[2]);
  g.setIndex(A[3]);
  const mat = glow ? stock.bow.clone() : stock.solid,
    mesh = new THREE.Mesh(g, mat),
    group = new THREE.Group();
  if (glow) {
    mat.opacity = 1;
    mat.depthWrite = true;
    mesh.renderOrder = 6;
  }
  mesh.castShadow = mesh.receiveShadow = !glow;
  mesh.frustumCulled = false;
  group.add(mesh);
  let nv = 0,
    ni = 0,
    fromV = 0,
    fromI = 0,
    count = 0,
    slabs = 0,
    lines = [];
  const wood = (mood ? bands : ['#d09a5c', '#bb8044', '#dfae70', '#b0743f']).map((c) => (mood ? C(c).lerp(C(0xffffff), 0.25) : C(c))),
    slab = (mood ? ['#ffffff', '#ffe2f2', '#e2e6ff', '#fff6d8'] : ['#d8c4b4', '#bfa8a4', '#e6d2ba', '#c8b0a0']).map(C),
    rail = C(mood ? 0xfff4ff : 0x8e5c36),
    hot = [C(0xfff3c4).multiplyScalar(1.5), C(mood ? 0xff9ee0 : 0xff9a3c).multiplyScalar(1.25)];
  const v = (x, y, z, a, b, c, q, k = 1) => {
    pos.set([x, y, z], nv * 3);
    nor.set([a, b, c], nv * 3);
    if (glow) col.set([q.r * k, q.g * k, q.b * k, 1], nv * 4);
    else col.set([q.r * k, q.g * k, q.b * k], nv * 3);
    return nv++;
  };
  /** A bar across the way with soft edges: middle, turn, half length, half width, half height. */
  function bar(x, y, a, L, w, h, c, z0 = 0) {
    if (nv + 44 > most || ni + 260 > idx.length) return;
    const cs = Math.cos(a),
      sn = Math.sin(a),
      o = nv,
      soft = Math.min(0.07, L * 0.4);
    for (const [z, k] of [
      [-L, 0.7],
      [-L + soft, 1],
      [L - soft, 1],
      [L, 0.7],
    ])
      for (let i = 0; i < CUTS; i++) {
        const t = ((i + 0.5) / CUTS) * TAU,
          ex = Math.cos(t),
          ey = Math.sin(t),
          px = Math.sign(ex) * Math.abs(ex) ** 0.45 * w * k,
          py = Math.sign(ey) * Math.abs(ey) ** 0.45 * h * k,
          nz = k < 1 ? Math.sign(z) * 0.9 : 0,
          nn = Math.hypot(1, nz);
        v(x + px * cs - py * sn, y + px * sn + py * cs, z0 + z, (ex * cs - ey * sn) / nn, (ex * sn + ey * cs) / nn, nz / nn, c, py > 0 ? 1.06 : 0.72);
      }
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < CUTS; i++) {
        const p = o + r * CUTS + i,
          q = o + r * CUTS + ((i + 1) % CUTS);
        idx.set([p, q, q + CUTS, p, q + CUTS, p + CUTS], ni);
        ni += 6;
      }
    for (const [r, s] of [
      [0, 1],
      [3, -1],
    ]) {
      const m = v(x, y, z0 + (r ? L : -L), 0, 0, r ? 1 : -1, c, 0.95),
        b = o + r * CUTS;
      for (let i = 0; i < CUTS; i++) {
        idx.set(s > 0 ? [m, b + ((i + 1) % CUTS), b + i] : [m, b + i, b + ((i + 1) % CUTS)], ni);
        ni += 3;
      }
    }
  }
  /** One more ring of a round line; joined to the ring before if there is one. */
  function ring(x, y, z, a, r, c, was) {
    const N = glow ? 10 : 6;
    if (nv + N > most || ni + N * 6 > idx.length) return was;
    const o = nv;
    for (let i = 0; i < N; i++) {
      const t = (i / N) * TAU,
        s = Math.sin(t),
        k = Math.cos(t),
        q = glow ? hot[0].clone().lerp(hot[1], 1 - Math.max(0, s) ** 0.7) : c;
      v(x - Math.sin(a) * k * r, y + Math.cos(a) * k * r, z + s * r, -Math.sin(a) * k, Math.cos(a) * k, s, q);
    }
    if (was >= 0)
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N;
        idx.set([was + i, was + j, o + j, was + i, o + j, o + i], ni);
        ni += 6;
      }
    return o;
  }
  function ball(x, y, z, r, c) {
    let was = -1;
    for (let i = 0; i <= 8; i++) {
      const t = (i / 8) * Math.PI;
      was = ring(x - Math.cos(t) * r, y, z, 0, Math.max(0.001, Math.sin(t) * r), c, was);
    }
  }
  const W = {
    group,
    mesh,
    /** Steps of stone, not the rungs of a ladder. */
    get slabs() {
      return slabs;
    },
    clear() {
      nv = ni = fromV = fromI = count = slabs = 0;
      lines = [];
      g.setDrawRange(0, 0);
    },
    /** A line begins, goes on, ends. Returns how many planks were laid just now, for the sound. */
    begin(x, y) {
      const s = { x, y, l: [[x, y]], a: null, d: 0, r: [-1, -1], steep: null };
      lines.push(s);
      return s;
    },
    to(s, x, y) {
      const dx = x - s.x,
        dy = y - s.y,
        d = Math.hypot(dx, dy);
      if (d < 0.05) return 0;
      // the pieces are short even when the finger was fast
      const n = Math.ceil(d / 0.12),
        x0 = s.x,
        y0 = s.y,
        was = count;
      let a = Math.atan2(dy, dx);
      if (s.a !== null) a = s.a + Math.atan2(Math.sin(a - s.a), Math.cos(a - s.a)) * 0.7;
      for (let i = 1; i <= n; i++) {
        const qx = x0 + (dx * i) / n,
          qy = y0 + (dy * i) / n;
        if (glow) {
          if (s.r[0] < 0) {
            ball(x0, y0, LAMPZ, 0.115, null);
            s.r[0] = ring(x0, y0, LAMPZ, a, 0.115, null, -1);
          }
          s.r[0] = ring(qx, qy, LAMPZ, a, 0.115, null, s.r[0]);
          count++;
        } else lay(s, qx, qy, a, d / n);
      }
      s.a = a;
      s.x = x;
      s.y = y;
      s.l.push([x, y]);
      return count - was;
    },
    end(s) {
      if (s.up) (s.steep === null || s.up.length > 3) && s.up.forEach((p) => rung(s, ...p));
      if (s.l.length < 2) W.dot(s.x, s.y);
      else if (glow) ball(s.x, s.y, LAMPZ, 0.115, null);
    },
    dot(x, y) {
      count++;
      if (glow) {
        ball(x, y, LAMPZ, 0.3, null);
        return;
      }
      if (what) bar(x, y, 0, 0.5, 0.3, 0.16, slab[count % 4]);
      else bar(x, y, 0, 0.55, 0.36, 0.13, wood[count % wood.length]);
    },
    /** Stones under the steps, from the ground up to the line. path: [[x, y], ...] */
    fill(path) {
      const L = path.at(-1)[0];
      for (let x = path[0][0] + 0.2; x < L - 0.25; x += 0.36) {
        const y = heightOf(path, x);
        for (let h = 0.13, k = 0; h < y - 0.12; h += 0.3, k++) bar(x + (k % 2 ? 0.03 : -0.03), h, 0, 0.46, 0.2, Math.min(0.165, (y - h) / 2 + 0.08), slab[(k + ((x * 9) | 0)) % 4]);
      }
    },
    /** The chain that holds the lamp. */
    hang(x, y, y1) {
      for (let q = y; q < y1; q += 0.13) ball(x, q, LAMPZ, 0.045, null);
    },
    /** A closed form glows as a whole: a star, a heart, a moon. */
    lantern(points) {
      const xs = points.map((p) => p[0]),
        ys = points.map((p) => p[1]),
        cx = (Math.min(...xs) + Math.max(...xs)) / 2,
        cy = (Math.min(...ys) + Math.max(...ys)) / 2,
        s = Math.max(Math.max(...xs) - cx, Math.max(...ys) - cy, 0.1),
        q = puffShape(points.map(([x, y]) => [(x - cx) / s, (y - cy) / s]), { deep: 0.9, cell: 0.07 }),
        N = q.attributes.normal,
        c = new Float32Array(N.count * 4),
        t = C(0);
      for (let i = 0; i < N.count; i++) {
        t.copy(hot[1]).lerp(hot[0], Math.max(0, N.getZ(i)) ** 1.6);
        c.set([t.r, t.g, t.b, 1], i * 4);
      }
      q.setAttribute('color', new THREE.BufferAttribute(c, 4));
      const m = new THREE.Mesh(q, mat);
      m.scale.setScalar(s);
      m.position.set(cx, cy, LAMPZ);
      m.renderOrder = 6;
      group.add(m);
      if (W.body) W.body.geometry.dispose();
      W.body = m;
    },
    /** What is new goes to the graphics, nothing else. Several fingers call this before one picture: three.js clears the ranges once it has sent them, never do it here. */
    show() {
      if (nv === fromV && ni === fromI) return;
      if (nv < fromV) fromV = fromI = 0;
      A.slice(0, 3).forEach((a) => {
        a.addUpdateRange(fromV * a.itemSize, (nv - fromV) * a.itemSize);
        a.needsUpdate = true;
      });
      A[3].addUpdateRange(fromI, ni - fromI);
      A[3].needsUpdate = true;
      fromV = nv;
      fromI = ni;
      g.setDrawRange(0, ni);
    },
    dispose() {
      group.removeFromParent();
      g.dispose();
      if (glow) mat.dispose();
      if (W.body) W.body.geometry.dispose();
    },
  };
  function rung(s, x, y, a, d) {
    s.d += d;
    const px = -Math.sin(a) * 0.02,
      py = Math.cos(a) * 0.02;
    if (what) {
      // a ladder shows its rungs to the child and leans behind the friend who climbs it
      const nx = -Math.sin(a) * 0.3,
        ny = Math.cos(a) * 0.3;
      for (const k of [0, 1]) s.r[k] = ring(x + (k ? nx : -nx), y + (k ? ny : -ny), 0.3, a, 0.07, rail, s.r[k]);
      if (s.d > 0.25 || s.steep === null) {
        s.d = 0;
        const c = wood[++count % wood.length];
        ring(x + nx, y + ny, 0.32, a + Math.PI / 2, 0.055, c, ring(x - nx, y - ny, 0.32, a + Math.PI / 2, 0.055, c, -1));
      }
      s.steep = true;
      return;
    }
    for (const k of [0, 1]) s.r[k] = ring(x - px, y - py, k ? 0.5 : -0.5, a, 0.062, rail, s.r[k]);
    if (s.d > 0.19 || s.steep === null) {
      s.d = 0;
      count++;
      bar(x, y, a, 0.56, 0.085, 0.045, wood[count % wood.length]);
    }
    s.steep = true;
  }
  function lay(s, x, y, a, d) {
    if (!what) return rung(s, x, y, a, d);
    if (Math.abs(Math.atan(Math.tan(a))) > 1.1) {
      // upright: a short piece is only the front of a step, a long one becomes a ladder with rungs
      if (s.up) s.up.push([x, y, a, d]);
      else if (s.steep) rung(s, x, y, a, d);
      else s.up = [[x, y, a, d]];
      if (s.up && s.up.reduce((q, p) => q + p[3], 0) > 0.6) {
        s.up.forEach((p) => rung(s, ...p));
        s.up = null;
      }
      return;
    }
    const step = s.up || s.steep !== false;
    s.up = null;
    s.r = [-1, -1];
    s.d += d;
    if (s.d > 0.3 || step) {
      s.d = 0;
      count++;
      slabs++;
      bar(x + (step ? 0.1 : 0), y - 0.05, 0, 0.52, 0.21, 0.09, slab[count % 4]);
    }
    s.steep = false;
  }
  W.clear();
  return W;
}
export const heightOf = (path, x) => {
  if (x <= path[0][0]) return path[0][1];
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]];
    if (x <= b[0]) return b[0] - a[0] < 1e-4 ? b[1] : lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0]));
  }
  return path.at(-1)[1];
};

const shut = (l) => {
  if (l.length < 6) return false;
  const xs = l.map((p) => p[0]),
    ys = l.map((p) => p[1]),
    w = Math.max(...xs) - Math.min(...xs),
    h = Math.max(...ys) - Math.min(...ys);
  let a = 0;
  l.forEach((p, i) => {
    const q = l[(i + 1) % l.length];
    a += p[0] * q[1] - q[0] * p[1];
  });
  return Math.hypot(l[0][0] - l.at(-1)[0], l[0][1] - l.at(-1)[1]) < 0.35 * Math.max(w, h) && Math.abs(a / 2) > 0.22 * w * h && Math.min(w, h) > 0.25;
};
/**
 * Any lines become a way that carries. lines: [[[x, y], ...], ...] in the land.
 * -> { lines: moved to where they hold, more: pieces that were missing, path: where the friends walk, dx, dy, flip, bodies: closed forms (lamp) }
 */
export function planWay(what, lines, port) {
  const w = (port ? TALL : WAYS)[what],
    thin = port ? SLIM : 1,
    all = lines.flat(),
    xs = all.map((p) => p[0]),
    ys = all.map((p) => p[1]),
    B = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) },
    line = [
      [w.x0, w.y0],
      [w.x1, w.y1],
    ];
  if (what === 2) {
    // inside the cave, below its roof
    const cx = (B.x0 + B.x1) / 2,
      cy = (B.y0 + B.y1) / 2,
      dx = clamp(cx, CAVE - 1.7 * thin, CAVE + 1.7 * thin) - cx,
      roof = HI + 2.9 * Math.sqrt(1 - ((cx + dx - CAVE) / (2.9 * thin)) ** 2),
      dy = clamp(cy, HI + 0.7, Math.max(HI + 0.8, roof - 0.25 - (B.y1 - B.y0) / 2)) - cy,
      L = lines.map((l) => l.map(([x, y]) => [x + dx, y + dy])),
      high = L.flat().reduce((a, b) => (b[1] > a[1] ? b : a));
    return { lines: L, more: [], path: line, dx, dy, flip: false, bodies: L.filter(shut), lamp: [cx + dx, cy + dy], top: high, roof };
  }
  let dx = 0,
    dy = 0,
    flip = false,
    L = lines;
  const tall = B.y1 - B.y0,
    wide = B.x1 - B.x0;
  if (what === 0) {
    if (B.x1 < w.x0 + 0.5) dx = w.x0 + 0.5 - B.x1 + Math.min(0.9, wide / 2);
    if (B.x0 > w.x1 - 0.5) dx = w.x1 - 0.5 - B.x0 - Math.min(0.9, wide / 2);
  } else {
    // stairs that lead down turn round
    const near = all.filter((p) => p[0] < B.x0 + wide * 0.3),
      far = all.filter((p) => p[0] > B.x1 - wide * 0.3),
      mean = (l) => l.reduce((a, p) => a + p[1], 0) / Math.max(1, l.length);
    if (wide > 0.5 && tall > 0.5 && mean(near) > mean(far) + 0.3 * tall) {
      flip = true;
      L = lines.map((l) => l.map(([x, y]) => [B.x0 + B.x1 - x, y]));
    }
    // a ladder stands free in front of the rock, so that all of it can be seen
    const cx = (B.x0 + B.x1) / 2;
    if (wide < 0.55 && tall > 0.6) dx = clamp(cx, ROCK - 1.9, ROCK - 1.05) - cx;
    else dx = B.x1 < ROCK - 0.3 ? ROCK - 0.3 - B.x1 : B.x0 > ROCK - 0.35 ? ROCK - 0.35 - B.x0 - Math.min(wide, 0.3) : 0;
  }
  // the highest line over each bit of the way
  const STEP = 0.1,
    from = Math.max(w.x0 - 0.8, Math.min(w.x0, B.x0 + dx)),
    to = what ? w.x1 : Math.min(w.x1 + 0.8, Math.max(w.x1, B.x1 + dx)),
    N = Math.round((to - from) / STEP),
    env = new Array(N + 1).fill(null),
    low = new Array(N + 1).fill(null),
    put = (x, y) => {
      const i = clamp(Math.round((x + dx - from) / STEP), 0, N);
      if (env[i] === null || y > env[i]) env[i] = y;
      if (low[i] === null || y < low[i]) low[i] = y;
    };
  for (const l of L) {
    put(...l[0]);
    for (let i = 1; i < l.length; i++) {
      const n = Math.max(1, Math.ceil(Math.abs(l[i][0] - l[i - 1][0]) / (STEP * 0.5)));
      for (let k = 1; k <= n; k++) put(lerp(l[i - 1][0], l[i][0], k / n), lerp(l[i - 1][1], l[i][1], k / n));
    }
  }
  const has = env.map((y, i) => (y === null ? -1 : i)).filter((i) => i >= 0);
  if (what === 0) {
    // both ends come to lie on the banks; something small comes to lie level with them
    const ends = has.length > 0.55 * N ? [env[has[0]], env[has.at(-1)]] : [Math.max(...has.map((i) => env[i]))];
    dy = 0.07 - ends.reduce((a, b) => a + b, 0) / ends.length;
  } else dy = tall < 0.35 ? clamp(B.y0, 0.1, HI - 0.1) - B.y0 : 0.1 - B.y0;
  if (tall > 0.35 && what && B.y1 + dy > HI + 0.35) dy += Math.max(HI + 0.35 - B.y1 - dy, -0.5);
  const y = env.map((q) => (q === null ? null : clamp(q + dy, what ? 0 : -0.24, what ? HI + 0.25 : 1.7))),
    bare = env.map((q) => q === null || q + dy < (what ? 0 : -0.3));
  const at = (i) => from + i * STEP,
    wall = Math.round((ROCK - 0.15 - from) / STEP); // from here on it is the top of the rock
  if (what) {
    // the way goes on the ground up to the first step, and level from the last one to the rock
    for (let i = 0; i < has[0]; i++) y[i] = 0;
    for (let i = has.at(-1) + 1; i <= N; i++) y[i] = y[has.at(-1)];
    for (let i = wall; i <= N; i++) y[i] = HI;
  } else {
    y[0] = w.y0;
    y[N] = w.y1;
  }
  for (let i = 0, a = 0; i <= N; i++)
    if (y[i] !== null) {
      for (let k = a + 1; k < i; k++) y[k] = lerp(y[a], y[i], (k - a) / (i - a));
      a = i;
    }
  // no holes to fall into: a zigzag is walked along its tips
  let walk = y.map((q, i) => (what && i < has[0] ? 0 : Math.max(...y.slice(Math.max(0, i - 2), what ? i + 1 : i + 3))));
  if (what) for (let i = 1; i <= N; i++) walk[i] = Math.max(walk[i], walk[i - 1]);
  const flat = walk;
  walk = walk.map((q, i) => (i && i < N ? (walk[i - 1] + 2 * q + walk[i + 1]) / 4 : i ? w.y1 : w.y0));
  if (what) walk = walk.map((q) => Math.min(q, HI + 0.12));
  const path = walk.map((q, i) => [at(i), q]),
    more = [];
  for (let i = 0, open9 = null; i <= N; i++) {
    // level pieces over what was left out, and rungs where the way jumps up and no line leads there
    const x = at(i),
      need = (bare[i] || flat[i] - env[i] - dy > 0.45) && x > w.x0 - 0.15 && x < (what ? ROCK - 0.2 : w.x1 + 0.15) && !(what && i < has[0]);
    if (need) {
      if (!open9) more.push((open9 = i ? [[at(i - 1), flat[i - 1]]] : []));
      open9.push([x, flat[i]]);
    } else {
      if (open9 && Math.abs(flat[i] - open9.at(-1)[1]) < 0.3) open9.push([x, flat[i]]);
      open9 = null;
    }
    if (!i) continue;
    const [a, b] = [Math.min(flat[i], flat[i - 1]), Math.max(flat[i], flat[i - 1])],
      j = flat[i] > flat[i - 1] ? i : i - 1;
    if (b - a > 0.6 && Math.min(...low.slice(Math.max(0, j - 3), j + 4).map((q) => q ?? 9)) + dy > a + 0.3) more.push([[at(j) - 0.06, a], [at(j) - 0.02, lerp(a, b, 0.5)], [at(j), Math.min(b, HI + 0.1)]]);
  }
  return { lines: L.map((l) => l.map(([a, b]) => [a + dx, b + dy])), more: more.filter((l) => l.length > 1), path, dx, dy, flip, bodies: [] };
}
