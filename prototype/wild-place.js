// The land of the dinosaurs and unicorns. One land with two moods, 0 = warm valley, 1 = cloud meadow; `mood` slides between them while everything stands still.
// The look: every shape is a soft round pillow, and distance is made of coloured mist in clear steps, jade to apricot in the valley, lilac to butter in the meadow.
import * as THREE from 'three';
import { quads } from './wild-fx.js';
import { makeSky, mist, tint, decal, soft, blobTexture, C, c3, n3, rng, clamp, lerp, smooth } from './look-kit.js';

const TAU = Math.PI * 2;
const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const noise = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = smooth(x - i),
    g = smooth(y - j);
  return lerp(lerp(hash(i, j), hash(i + 1, j), f), lerp(hash(i, j + 1), hash(i + 1, j + 1), f), g);
};

/** The bare land without the hills the child drew: nearly flat where friends walk, soft waves around it. */
export const landAt = (x, z) => {
  const side = smooth((Math.abs(x) - 5) / 7),
    far = smooth((-z - 5) / 12);
  return (
    0.05 * Math.sin(x * 0.8 + 1) * Math.sin(z * 0.7) +
    side * 0.7 * (0.5 + 0.5 * Math.sin(x * 0.35 + z * 0.22)) +
    far * (noise(x * 0.09 + 3, z * 0.09 + 5) * 2.6 - 0.9) +
    smooth((-z - 20) / 22) * 3.4 * noise(x * 0.05 + 9, 2)
  );
};

// [night, dusk, day] of both moods
export const WILDLIGHT = {
  key: [0x9fc0ff, 0xffa66e, 0xffe6b8],
  ki: [3, 4.4, 4.6],
  kp: [
    [5, 8, -1.5],
    [-7.5, 4.6, -2.5],
    [-5.5, 8.5, 2.2],
  ],
  hs: [0x7f92f0, 0xd6b8f0, 0xe0f0ff],
  hg: [0x2a4470, 0xb08a80, 0xb4c890],
  hi: [1.9, 1.2, 1.2],
  fog: [0x2c4488, 0xf0b090, 0xb4dccb],
  fogNear: 13,
  fogFar: 78,
  rim: [0xa9ccff, 0xffc88a, 0xfff4cc],
  rk: [1.1, 1.2, 0.8],
  hh: [1.16, 1.12, 1.1],
  glow: [0.32, 0.2, 0.09],
  glowFrom: [1, 1.15, 1.4],
  shadow: 8,
  grade: { shade: [0x2a48c0, 0x9a4a86, 0x4a8a92], sk: [0.05, 0.04, 0.02], vk: [0.6, 0.45, 0.25], sat: [1.1, 1.12, 1.12] },
};
const MEADOW = { fog: [0x3a3f92, 0xf2a8c4, 0xe4c4f0], key: [0xb0b8ff, 0xffb090, 0xfff0dc] };
const SKY = [
  { top: [0x101f58, 0x4a68b8, 0x2f9fc8], mid: [0x2a4a90, 0xf09a88, 0x9fe0d8], low: [0x4a6ab0, 0xffd48c, 0xfff0c8], cloud: [0x44589a, 0xffc8a0, 0xfffdf0] },
  { top: [0x1a1a5e, 0x6a5ac0, 0x7c8cf0], mid: [0x443c98, 0xe090c8, 0xdcb8f8], low: [0x6a62b8, 0xffc4b0, 0xffd6dc], cloud: [0x5a58a8, 0xffd0dc, 0xffffff] },
];
export const RAINBOW = ['#ff6b7d', '#ffa04d', '#ffdf52', '#6fd983', '#57b8ff', '#8f7bff', '#e58bff'];

// ---- a few shapes, each used many times
function lumpGeometry() {
  const g = new THREE.SphereGeometry(1, 16, 10);
  g.deleteAttribute('uv');
  return tint(g, (x, y) => C(0xffffff).multiplyScalar(lerp(0.74, 1.12, smooth(y * 0.6 + 0.55))));
}
/** Leaves like long soft pillows, arched across and rounded at the tip. lots: [how many, length, rise, droop, half width, turn] */
function leafGeometry(lots, seed) {
  const pos = [],
    col = [],
    idx = [],
    R = rng(seed),
    steps = 6,
    across = [-1, -0.62, 0, 0.62, 1];
  for (const [count, len, rise, droop, wide, turn] of lots)
    for (let f = 0; f < count; f++) {
      const a = turn + ((f + (R() - 0.5) * 0.35) / count) * TAU,
        long = len * (0.88 + R() * 0.24),
        cs = Math.cos(a),
        sn = Math.sin(a),
        o = pos.length / 3;
      for (let i = 0; i <= steps; i++) {
        const t = Math.sin((i / steps) * 1.571),
          x = long * t * (1 - 0.16 * droop * t),
          y = rise * t * (1.9 - 0.9 * t) - droop * t * t,
          w = wide * (t < 0.55 ? 0.3 + 0.7 * smooth(t / 0.55) : Math.sqrt(Math.max(0.004, 1 - ((t - 0.55) / 0.45) ** 2)));
        for (const s of across) {
          const up = wide * (0.5 * (1 - s * s) - (s ? 0 : 0.13)),
            k = lerp(0.66, 1.1, smooth(t * 1.3)) * [0.7, 1.04, 0.86, 1.04, 0.7][(s > -1) + (s > -0.6) + (s > 0) + (s > 0.7)];
          pos.push(cs * x - sn * s * w, y + up, sn * x + cs * s * w);
          col.push(k, k, k);
        }
      }
      for (let i = 0; i < steps; i++)
        for (let j = 0; j < 4; j++) {
          const q = o + i * 5 + j;
          idx.push(q, q + 1, q + 6, q, q + 6, q + 5);
        }
    }
  return plain(pos, col, idx, 0.3);
}
const fernGeometry = () =>
  leafGeometry(
    [
      [6, 1, 0.75, 0.5, 0.17, 0],
      [4, 0.72, 0.95, 0.2, 0.15, 0.5],
    ],
    5,
  );
const crownGeometry = () =>
  leafGeometry(
    [
      [7, 1.12, 0.45, 0.85, 0.215, 0],
      [5, 0.86, 0.66, 0.5, 0.19, 0.4],
    ],
    9,
  );
/** One soft puff: lit from above, a little warm underneath. */
const puffTexture = () =>
  soft(128, 128, (x) => {
    for (const [a, b, r, c] of [
      [64, 70, 56, '255,243,234'],
      [42, 66, 34, '255,246,238'],
      [86, 64, 36, '255,246,238'],
      [56, 46, 34, '255,255,255'],
      [78, 48, 30, '255,255,255'],
    ]) {
      const g = x.createRadialGradient(a, b, 0, a, b, r);
      for (const [k, o] of [
        [0, 0.62],
        [0.45, 0.4],
        [0.75, 0.12],
        [1, 0],
      ])
        g.addColorStop(k, `rgba(${c},${o})`);
      x.fillStyle = g;
      x.fillRect(0, 0, 128, 128);
    }
  }, null, 'rgb(255,248,241)');
export function plain(pos, col, idx, lift = 0) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (lift) {
    // leaves are lit like the round bush they form, so no leaf turns black
    const n = g.attributes.normal,
      p = g.attributes.position,
      v = new THREE.Vector3(),
      w = new THREE.Vector3();
    for (let i = 0; i < n.count; i++) {
      v.fromBufferAttribute(n, i);
      if (v.y < 0) v.negate();
      w.set(p.getX(i), Math.max(0.3, p.getY(i)), p.getZ(i)).normalize();
      v.lerp(w, lift).normalize();
      n.setXYZ(i, v.x, v.y, v.z);
    }
  }
  return g;
}
function tuftGeometry() {
  const pos = [],
    col = [],
    idx = [];
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4,
      r = 0.05 + 0.03 * i,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r,
      h = 0.75 + 0.25 * Math.sin(i * 4),
      o = pos.length / 3,
      dx = Math.cos(a + 1.57) * 0.045,
      dz = Math.sin(a + 1.57) * 0.045;
    pos.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + dx * 0.8 + x, h * 0.6, z + dz * 0.8 + z, x - dx * 0.8 + x, h * 0.6, z - dz * 0.8 + z, x * 4, h, z * 4);
    col.push(...[0.72, 0.72, 0.95, 0.95, 1.18].flatMap((k) => [k, k, k]));
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3, o + 3, o + 2, o + 4);
  }
  return plain(pos, col, idx, 0.9);
}
function flowerGeometry() {
  const pos = [],
    col = [],
    idx = [],
    n = 6;
  pos.push(-0.02, 0, 0, 0.02, 0, 0, 0, 0.8, 0);
  col.push(0.3, 0.75, 0.35, 0.3, 0.75, 0.35, 0.4, 0.85, 0.4);
  idx.push(0, 1, 2);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      o = pos.length / 3,
      P = (r, b, y, k) => {
        pos.push(Math.cos(a + b) * r, 0.8 + y + Math.sin(a + b) * r * 0.7, Math.sin(a + b) * r * -0.5 + 0.04);
        col.push(k, k, k);
      };
    P(0.05, 0, 0, 0.9);
    P(0.22, -0.42, 0.02, 1);
    P(0.33, 0, 0.03, 1.12);
    P(0.22, 0.42, 0.02, 1);
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const c = pos.length / 3;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    pos.push(Math.cos(a) * 0.09, 0.8 + Math.sin(a) * 0.07, Math.sin(a) * -0.045 + 0.09);
    col.push(1.25, 1.05, 0.45);
    if (i > 1) idx.push(c, c + i - 1, c + i);
  }
  return plain(pos, col, idx, 0.8);
}
function trunkGeometry() {
  const g = new THREE.CylinderGeometry(0.1, 0.17, 1, 10, 14, true);
  g.deleteAttribute('uv');
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + 0.5,
      k = 1 + 0.16 * Math.abs(Math.sin(y * 22)),
      bend = 0.22 * y * y;
    p.setXYZ(i, p.getX(i) * k + bend, y, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return tint(g, (x, y) => C(0xffffff).multiplyScalar(0.72 + 0.3 * Math.abs(Math.sin(y * 22))));
}
function volcanoGeometry() {
  const L = [new THREE.Vector2(22, -4.5), new THREE.Vector2(15.5, -1.6)];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    L.push(new THREE.Vector2(9.5 * (1 - t) ** 1.75 + 1.55, t * 9));
  }
  L.push(new THREE.Vector2(1.3, 9.15), new THREE.Vector2(1.0, 8.8), new THREE.Vector2(0.01, 8.3));
  const g = new THREE.LatheGeometry(L, 48);
  g.deleteAttribute('uv');
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)),
      y = p.getY(i),
      k = 1 + (0.09 * Math.sin(a * 7 + Math.sin(y)) + 0.05 * Math.sin(a * 13 + 2)) * (1 - y / 12);
    p.setXYZ(i, p.getX(i) * k, y + 0.12 * Math.sin(a * 5) * Math.max(0, y / 9), p.getZ(i) * k);
  }
  g.computeVertexNormals();
  const low = C(0x5fae86),
    mid = C(0xc9857a),
    high = C(0x9a5a76),
    lava = C(0xffa040).multiplyScalar(1.5);
  return tint(g, (x, y, z) => {
    const a = Math.atan2(z, x),
      c = low
        .clone()
        .lerp(mid, smooth((y - 0.9 + Math.sin(a * 6) * 0.6) / 3))
        .lerp(high, smooth((y - 5) / 3.6));
    const run = Math.abs((((a * 5) / TAU + 10.23 + 0.12 * Math.sin(y * 1.4)) % 1) - 0.5) * 2;
    const flow = smooth((0.2 - run) / 0.14) * smooth((y - 5.2 - 1.6 * Math.sin(Math.floor((a * 5) / TAU + 10.23) * 2)) / 1.2);
    return c.lerp(lava, Math.max(flow, y > 8.65 ? 1 : 0));
  });
}

// colours of the ground: three greens and a warm one, then the path. The same for the journey (wild-way.js)
export const GROUND = [
  [0x4fa35e, 0x7ab652, 0x2c8a6c, 0xc8b45c, 0xe2c07e],
  [0x86cfa4, 0xaedb8e, 0x86b8e8, 0xeaa6d8, 0xffdcc4],
];
const VALLEY = 0,
  CLOUDS = 1,
  BOTH = 2;

export function* placeBit(kit) {
  const { world, calm } = kit,
    R = rng(21),
    wind = { value: 0 };
  // ---- sky and mist
  const S = makeSky({
      ...SKY[0],
      moon: [0.24, 0.3, -1],
      sun: [
        [-0.34, 0.07],
        [-0.3, 0.34],
      ],
      aurora: 0,
    }),
    U = S.mesh.material.uniforms;
  world.add(S.mesh);
  yield;

  // ---- materials: one for solid things, one for everything that is repeated and moves in the wind
  const solid = kit.hero(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })),
    leafy = kit.hero(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })),
    before = leafy.onBeforeCompile,
    key0 = leafy.customProgramCacheKey();
  leafy.onBeforeCompile = (sh, r) => {
    before.call(leafy, sh, r);
    sh.uniforms.wind9 = wind;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float wind9;').replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
      {float w=sin(wind9*1.3+instanceMatrix[3].x*.9+instanceMatrix[3].z*.7)+.4*sin(wind9*2.9+instanceMatrix[3].x*2.);
      float up=max(0.,position.y);transformed.x+=w*.05*up*up;transformed.y-=abs(w)*.012*up;}
      #endif`,
    );
  };
  leafy.customProgramCacheKey = () => 'wild-leafy-' + key0;

  // ---- ground
  const nx = 96,
    nz = 74,
    pos = [],
    A = [],
    B = [],
    idx = [];
  {
    const [a, b] = GROUND.map((l) => l.map(C)),
      q = C(0);
    for (let j = 0; j <= nz; j++) {
      const z = lerp(10, -58, (j / nz) ** 1.5),
        wide = lerp(12, 62, (j / nz) ** 1.15);
      for (let i = 0; i <= nx; i++) {
        const x = ((i / nx) * 2 - 1) * wide,
          y = landAt(x, z),
          m = noise(x * 0.35 + 2, z * 0.4),
          f = noise(x * 1.4, z * 1.5),
          path = smooth((0.9 - Math.abs(x - 1.5 * Math.sin(z * 0.28) * smooth((-z + 1) / 6) + 0.2) / (1 + smooth(-z / 14))) / 0.7) * smooth((-z - 1) / 3);
        pos.push(x, y, z);
        for (const [L, c, p] of [
          [A, a, a[4]],
          [B, b, b[4]],
        ]) {
          q.copy(c[0])
            .lerp(c[1], smooth(m * 1.4 - 0.2))
            .lerp(c[2], 0.45 * smooth(f * 1.6 - 0.6))
            .lerp(c[3], 0.25 * smooth(noise(x * 0.2 + 7, z * 0.22) * 2 - 1));
          q.lerp(p, path * 0.75);
          L.push(q.r, q.g, q.b);
        }
        if (i && j) {
          const n = j * (nx + 1) + i;
          idx.push(n - nx - 2, n - nx - 1, n - 1, n - nx - 1, n, n - 1);
        }
      }
      if (j % 20 === 0) yield;
    }
  }
  const G = plain(pos, A.slice(), idx),
    land = new THREE.Mesh(G, solid);
  land.receiveShadow = true;
  land.frustumCulled = false;
  world.add(land);
  yield;

  // ---- the mountain of the valley
  const mountain = new THREE.Group(),
    cone = new THREE.Mesh(volcanoGeometry(), solid),
    blob = blobTexture(),
    fire = decal(blob, 0xff9a4a, 9, 9, 0, 9.6, 0.4, 0.6, true);
  fire.rotation.x = 0;
  // smoke: soft pictures that grow, drift and fade, all in one mesh; the material is the one of the prints and bubbles
  const PUFFS = 15,
    smoke = quads(
      PUFFS,
      new THREE.MeshBasicMaterial({ map: puffTexture(), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false }),
      1,
    );
  smoke.position.set(0, 9, 0.5);
  function puff(now) {
    const p = smoke.geometry.attributes.position,
      c = smoke.geometry.attributes.color,
      tone = c3([0x9aa4dc, 0xffd9c8, 0xffffff], hour),
      thick = n3([0.55, 0.85, 0.95], hour);
    for (let i = 0; i < PUFFS; i++) {
      const a = (i / PUFFS + now * 0.018) % 1,
        up = a ** 0.85,
        x = Math.sin(a * 4.2 + i * 1.7) * 0.4 * up + 3.6 * a * a,
        y = up * 7.4,
        r = (0.8 + 2.4 * up) * (i % 3 ? 1 : 1.25),
        turn = i * 2.4 + a * (i % 2 ? 1.2 : -1.2),
        o = thick * smooth(a / 0.1) * (1 - smooth((a - 0.25) / 0.75));
      for (let k = 0; k < 4; k++) {
        const b = turn * 0.25 + Math.PI * (0.25 + k * 0.5);
        p.setXYZ(i * 4 + k, x + Math.cos(b) * r * 1.42, y + Math.sin(b) * r * 1.25, i * 0.01);
        c.setXYZW(i * 4 + k, tone.r, tone.g, tone.b, o);
      }
    }
    p.needsUpdate = c.needsUpdate = true;
  }
  mountain.add(cone, fire, smoke);
  world.add(mountain);
  yield;

  // ---- everything that is there many times: [x, y, z, sx, sy, turn, mood, colour, colour in the other mood]
  const plants = [],
    many = (geo, list, cast) => {
      const m = new THREE.InstancedMesh(geo, leafy, list.length),
        q = C(0);
      list.forEach((o, i) => m.setColorAt(i, q.set(o.c)));
      m.frustumCulled = false;
      m.castShadow = !!cast;
      m.receiveShadow = false;
      m.userData.noPick = 1;
      plants.push({ m, list, one: list.every((o) => o.mood === list[0].mood) && list[0].mood !== BOTH ? list[0].mood : null });
      world.add(m);
      return m;
    },
    it = (x, z, s, mood, c, more) => ({ x, z, y: landAt(x, z), sx: s, sy: s, r: R() * TAU, mood, c, late: R() * 0.35, ...more });
  const side = (near, wide) => (R() < 0.5 ? -1 : 1) * (near + R() * wide);
  const ferns = [],
    crowns = [],
    trunks = [],
    lumps = [],
    tufts = [],
    flowers = [],
    green = [0x4fb878, 0x6fc85a, 0x2f9c7c, 0x9ad05a],
    pastel = [0xffb8dc, 0xc8b4ff, 0xb4e8ff, 0xfff0a8, 0xffcfae],
    tint9 = (l) => l[(R() * l.length) | 0];
  for (let i = 0; i < 26; i++) {
    const z = 0.6 - R() * 15;
    ferns.push(it(side(4.9 - z * 0.13, 4.5), z, 0.8 + R() * 0.9, VALLEY, tint9(green)));
  }
  for (const [x, z, s] of [
    [-5.2, 2.4, 1.5],
    [5.4, 2.2, 1.35],
    [-6.4, 0.6, 1.9],
    [6.6, 0.2, 1.8],
    [-2.7, 1.9, 0.01],
    [-2.9, -5.2, 0.9],
    [3.3, -5.6, 1],
  ])
    ferns.push(it(x, z, s, VALLEY, tint9(green)));
  for (let i = 0; i < 11; i++) {
    const z = -4.6 - i * 1.5 - R(),
      x = (i % 2 ? 1 : -1) * (3.4 + i * 0.75 + R() * 2.2),
      h = 2 + R() * 1.7,
      o = it(x, z, 1, VALLEY, 0xb88a68, { sx: 1.15, sy: h });
    trunks.push(o);
    crowns.push(
      it(x, z, 1.45 + R() * 0.45, VALLEY, tint9([0x3fae70, 0x7cc858, 0x54bc84]), {
        y: o.y + h - 0.1,
        x: x + Math.cos(o.r) * 0.25,
        z: z - Math.sin(o.r) * 0.25,
        late: o.late,
      }),
    );
  }
  for (let i = 0; i < 9; i++) {
    // round trees of the meadow
    const z = -5 - i * 1.7 - R() * 1.5,
      x = (i % 2 ? -1 : 1) * (3.6 + i * 0.8 + R() * 2),
      h = 1.1 + R() * 0.7,
      s = 0.75 + R() * 0.5,
      c = tint9(pastel),
      o = it(x, z, 1, CLOUDS, 0xfff0dc, { sx: 0.8, sy: h });
    trunks.push(o);
    for (const [a, b, k] of [
      [0, 0.55, 1],
      [-0.62, 0.3, 0.66],
      [0.6, 0.36, 0.7],
      [0.1, 1.2, 0.66],
    ])
      lumps.push(it(x + a * s, z + 0.2 * k, s * k, CLOUDS, c, { y: o.y + h + b * s, late: o.late }));
  }
  for (let i = 0; i < 17; i++) {
    // clouds lying on the meadow, big ones far away
    const far = i > 6,
      z = far ? -12 - (i - 6) * 2.4 : -1 - i * 1.3,
      x = (i % 2 ? 1 : -1) * (far ? 2.5 + R() * 15 : 5.6 + R() * 2.2),
      s = far ? 1.5 + R() * 1.3 : 0.55 + R() * 0.3;
    for (const [a, b, k] of [
      [0, 0.35, 1],
      [-1.1, 0.1, 0.72],
      [1.12, 0.12, 0.78],
      [0.45, 0.8, 0.6],
      [-1.85, 0, 0.45],
    ])
      lumps.push(it(x + a * s, z + R() * 0.4, s * k, CLOUDS, tint9([0xffffff, 0xfff4fa, 0xfaf4ff]), { y: landAt(x, z) + b * s, r: 0, cloud: 1 }));
  }
  for (let i = 0; i < 16; i++) {
    // smooth stones along the edge of the valley
    const z = 1.5 - R() * 11,
      s = 0.2 + R() * 0.38;
    lumps.push(it(side(4.4 - z * 0.14, 3), z, s * 1.4, VALLEY, tint9([0xc8a8a8, 0xb8a4bc, 0xd8bca4]), { sy: s }));
  }
  for (let i = 0; i < 620; i++) {
    const z = 3.6 - R() ** 0.8 * 16,
      x = (R() * 2 - 1) * (5.5 - z * 0.5),
      open = Math.abs(x) < 3.6 && z > -2.6;
    if (open && R() < 0.72) continue;
    tufts.push(
      it(x, z, open ? 0.13 + R() * 0.08 : 0.2 + R() * 0.22, BOTH, tint9([0x5cb85c, 0x86c858, 0x48a870]), { c2: tint9([0xa8e0b0, 0xc8ecb0, 0xb4e0dc]) }),
    );
  }
  for (let i = 0; i < 120; i++) {
    const z = 2.8 - R() * 11,
      x = (R() * 2 - 1) * (5.6 - z * 0.45);
    if (Math.abs(x) < 3.2 && z > -2.4 && R() < 0.75) continue;
    const both = i % 4 === 0;
    flowers.push(
      it(x, z, 0.3 + R() * 0.22, both ? BOTH : CLOUDS, both ? tint9([0xff8a5c, 0xffc84a, 0xff6f8a]) : tint9(pastel), { r: R() * 0.8 - 0.4, c2: tint9(pastel) }),
    );
  }
  const fern = fernGeometry(),
    crown = crownGeometry(),
    trunk = trunkGeometry(),
    tuft = tuftGeometry(),
    bloom = flowerGeometry();
  many(fern, ferns);
  many(crown, crowns, true);
  yield;
  for (const k of [VALLEY, CLOUDS])
    many(
      trunk,
      trunks.filter((o) => o.mood === k),
      true,
    );
  // two lots, so that what the other mood needs costs nothing
  const lump = lumpGeometry(),
    lot = (k) => lumps.filter((o) => o.mood === k);
  many(lump, lot(VALLEY));
  many(lump, lot(CLOUDS));
  yield;
  many(tuft, tufts);
  many(bloom, flowers);
  yield;

  // ---- the rainbow of the meadow, in the colours the child gave it
  const bow = new THREE.Mesh(
    bowGeometry(RAINBOW),
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false }),
  );
  bow.position.set(0, -1.2, -22);
  bow.renderOrder = -4;
  bow.frustumCulled = false;
  world.add(bow);
  const veils = [
      mist(kit, -13, 1.1, 60, 5, [0x4a68b0, 0xffc49a, 0xe8f8d8], [0.4, 0.4, 0.3]),
      mist(kit, -24, 2.6, 90, 9, [0x4a68b0, 0xffb48c, 0xfff0c8], [0.5, 0.5, 0.42]),
    ],
    veilB = [
      [0x6a68c0, 0xffb8d0, 0xfff4fc],
      [0x6a68c0, 0xffc0c8, 0xffe4f4],
    ];
  veils.forEach((v) => world.add(v.mesh));
  yield;

  // ---- both moods, and the hours
  let mood = kit.state.mood ? 1 : 0,
    goal = mood,
    hour = kit.t,
    hidden = false,
    gone = false, // the friends are on a journey, the near land is put away
    along = 0,
    turned = 0,
    turned9 = 1; // Reduced Motion: the smoke stands, and is drawn again only when the hour changes
  const M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    P = new THREE.Vector3(),
    Z = new THREE.Vector3(),
    Y = new THREE.Vector3(0, 1, 0),
    pop = (k) => (k <= 0 ? 0.0001 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2);
  const share = (o) => {
    if (o.mood === BOTH) return 1;
    const k = o.mood === CLOUDS ? mood : 1 - mood;
    return pop((k * 1.9 - 0.55 - o.late) / 0.6);
  };
  function set(p, i, o) {
    const k = Math.max(0.0001, share(o));
    M.compose(P.set(o.x, o.y, o.z), Q.setFromAxisAngle(Y, o.r), Z.set(o.sx * k, o.sy * k, o.sx * k));
    p.m.setMatrixAt(i, M);
  }
  const q1 = C(0),
    q2 = C(0);
  function plant() {
    for (const p of plants) {
      if (p.one !== null) p.m.visible = !gone && (p.one === CLOUDS ? mood > 0.01 : mood < 0.99);
      p.list.forEach((o, i) => {
        set(p, i, o);
        if (o.c2) p.m.setColorAt(i, q1.set(o.c).lerp(q2.set(o.c2), mood));
      });
      p.m.instanceMatrix.needsUpdate = true;
      if (p.list[0].c2) p.m.instanceColor.needsUpdate = true;
    }
    const c = G.attributes.color,
      m = smooth(mood);
    for (let i = 0; i < c.array.length; i++) c.array[i] = A[i] + (B[i] - A[i]) * m;
    c.needsUpdate = true;
    const k = smooth(1 - mood * 1.25);
    mountain.visible = k > 0.01;
    mountain.scale.set(1, Math.max(0.01, k), 1);
  }
  function light() {
    const t = hour,
      m = smooth(mood),
      V = kit.view;
    S.tod(t);
    for (const n of ['top', 'mid', 'low', 'cloud']) U[n].value.copy(c3(SKY[0][n], t)).lerp(c3(SKY[1][n], t), m);
    veils.forEach((v, i) => {
      v.tod(t);
      v.mesh.material.color.lerp(c3(veilB[i], t), m);
    });
    if (V && V.scene.fog) V.scene.fog.color.copy(c3(WILDLIGHT.fog, t)).lerp(c3(MEADOW.fog, t), m);
    if (V) V.key.color.copy(c3(WILDLIGHT.key, t)).lerp(c3(MEADOW.key, t), m);
    bow.material.opacity = hidden ? 0 : m * n3([0.4, 0.62, 0.7], t);
    bow.visible = bow.material.opacity > 0.01;
    fire.material.opacity = n3([0.95, 0.7, 0.35], t) * (1 - m);
  }
  plant();
  light();
  yield;
  // ---- for the journey: the far things stay and go along, everything near makes room
  const far = [S.mesh, mountain, bow, ...veils.map((v) => v.mesh)],
    home = world.children.filter((o) => !far.includes(o));
  return {
    /** What the journey is built from: the same shapes and materials, so that it needs no new shader. */
    stock: { solid, leafy, puff: smoke.material, bow: bow.material, blob, fern, crown, trunk, lump, tuft, bloom },
    /** true: the near land is put away. */
    away(on) {
      gone = !!on;
      for (const o of home) o.visible = !on;
      if (on) return;
      along = 0;
      S.mesh.position.x = 0;
      turned = 1; // plants of the other mood stay hidden
    },
    /** The far things follow the traveller, the mountain a little slower. */
    follow(x) {
      along = x;
      S.mesh.position.x = x;
      mountain.position.x = (kit.port ? 1.4 : -5.5) + x * 0.86;
      bow.position.x = (kit.port ? -0.4 : 2.5) + x * 0.86;
    },
    get mood() {
      return goal;
    },
    volcano: mountain,
    palm: crowns[1],
    setMood(m) {
      goal = m;
      if (calm) mood = goal;
      plant();
      light();
    },
    rainbow(colours, away) {
      // the child's own rainbow stands in the meadow instead of this one
      hidden = !!away;
      const g = bow.geometry;
      bow.geometry = bowGeometry(colours || RAINBOW);
      g.dispose();
      light();
    },
    ground: landAt,
    tod(t) {
      hour = t;
      turned9 = 1;
      light();
    },
    turn(port) {
      mountain.position.set(port ? 1.4 : -5.5, -2.6, -30);
      mountain.scale.x = mountain.scale.z = 1;
      bow.scale.setScalar(port ? 0.62 : 1);
      bow.position.x = port ? -0.4 : 2.5;
      turned = 1; // on a journey follow() puts them right again in the same picture
    },
    step(dt, now) {
      S.tick(now);
      if (!calm) wind.value = now;
      veils.forEach((v) => {
        v.tick(calm ? 0 : now);
        v.mesh.position.x += along;
      });
      if (mood !== goal || turned) {
        mood = goal > mood ? Math.min(goal, mood + dt / 2.2) : Math.max(goal, mood - dt / 2.2);
        turned = 0;
        plant();
        light();
        kit.view.stale();
      }
      if (mood < 0.99 && (!calm || turned9)) {
        turned9 = 0;
        puff(calm ? 40 : now);
        if (!calm) fire.scale.setScalar(1 + 0.07 * Math.sin(now * 2.3));
      }
    },
  };
}

/** A flat arch of soft colour bands, colours from the outside to the inside. */
export function bowGeometry(colours, r0 = 9.4, r1 = 13, n = 48) {
  const pos = [],
    col = [],
    idx = [],
    bands = colours.map(C),
    rows = 21;
  for (let j = 0; j <= rows; j++) {
    const u = j / rows,
      f = clamp(u * bands.length - 0.5, 0, bands.length - 1),
      k = Math.floor(f),
      c = bands[k].clone().lerp(bands[Math.min(bands.length - 1, k + 1)], smooth((f - k) * 1.6 - 0.3));
    for (let i = 0; i <= n; i++) {
      const a = Math.PI * (i / n),
        r = lerp(r1, r0, u);
      pos.push(Math.cos(a) * r, Math.sin(a) * r, 0);
      col.push(c.r, c.g, c.b, Math.sin(Math.PI * clamp(u * 0.96 + 0.02)) ** 0.5 * smooth(Math.sin(a) * 2.6));
      if (i && j) {
        const q = j * (n + 1) + i;
        idx.push(q - n - 2, q - n - 1, q - 1, q - n - 1, q, q - 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  return g;
}
