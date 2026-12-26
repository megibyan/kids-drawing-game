// The garden itself. The look: everything is lit from behind by a low warm sun, so leaves, petals and grass glow, long soft shadows run towards the
// child, and patchwork hills fade into haze behind an old stone wall with a round moon gate. No black, no hard edge; shade is always blue-green or violet.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { patch, depthOf, plantUniforms, seasonWeights } from './garden-shade.js';
import { coarser, levels, only, outwards } from './garden-slim.js';

const TAU = Math.PI * 2,
  GA = 2.399963,
  C = (h) => new THREE.Color(h),
  rng = (s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lerp = (a, b, t) => a + (b - a) * t,
  smooth = (t) => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  };
const c3 = (a, t) => (t < 0.5 ? C(a[0]).lerp(C(a[1]), t * 2) : C(a[1]).lerp(C(a[2]), t * 2 - 1)),
  n3 = (a, t) => (t < 0.5 ? lerp(a[0], a[1], t * 2) : lerp(a[1], a[2], t * 2 - 1));
const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const noise = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = smooth(x - i),
    g = smooth(y - j);
  return lerp(lerp(hash(i, j), hash(i + 1, j), f), lerp(hash(i, j + 1), hash(i + 1, j + 1), f), g);
};

// [night, dusk, day] for the kit's light
export const GARDENLIGHT = {
  studio: 'ice',
  key: [0x9fc0ff, 0xffa765, 0xffe2a8],
  ki: [3.4, 5.2, 5.4],
  kp: [
    [5.5, 8, -5.5],
    [-7.5, 4.2, -7],
    [-6, 8.2, -5.5],
  ],
  hs: [0x7488e8, 0xc9b4ee, 0xd8ecff],
  hg: [0x1f3a5c, 0xb08a6c, 0xb4c878],
  hi: [2.1, 1.25, 1.3],
  fill: [0x8ea6ff, 0xffd9c4, 0xfff6e8],
  fi: [1.0, 0.8, 1.0],
  env: [0.4, 0.45, 0.5],
  ex: [1.12, 0.92, 0.84],
  fog: [0x27408c, 0xf3b48c, 0xd6ecec],
  fogNear: 13,
  fogFar: 74,
  rim: [0xa9ccff, 0xffc07a, 0xfff2c8],
  rk: [1.1, 1.3, 0.9],
  rd: [-0.6, 0.5, -0.62],
  glow: [0.34, 0.2, 0.1],
  glowFrom: [0.95, 1.15, 1.35],
  shadow: 8,
  grade: {
    shade: [0x2a48c0, 0x8a4a90, 0x4a8a9a],
    sk: [0.05, 0.045, 0.02],
    vig: [0x5a76e0, 0xc4869c, 0xc4dcc0],
    vk: [0.7, 0.5, 0.32],
    sat: [1.1, 1.12, 1.12],
  },
};
const WALLZ = -7.2,
  GATE = { x: 1.9, y: 1.32, r: 1.42 };
export const groundAt = (x, z) => {
  // flat where plants stand, rolling hills behind the wall
  const far = smooth((-z - 9) / 16),
    side = smooth((Math.abs(x) - 7) / 12);
  return (
    0.05 * Math.sin(x * 0.7 + 1) * Math.sin(z * 0.6) +
    side * 0.55 * (1 + Math.sin(x * 0.3 + z * 0.2)) * 0.5 -
    smooth((-z - 7.5) / 6) * 0.8 +
    far * (noise(x * 0.055 + 3.3, z * 0.06 + 8) * 7.2 - 1.2 + smooth((-z - 34) / 26) * 5.5 * noise(x * 0.035 + 9, 2))
  );
};

const SKYV =
  'varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const SKYF = `varying vec3 v;uniform vec3 top,mid,low,lit,dim,sunC,sun,moon;uniform float n,sv,time,cover;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.;a*=.5;}return s;}
void main(){vec3 d=normalize(v);float y=d.y;vec3 k=mix(low,mid,smoothstep(-.02,.2,y));k=mix(k,top,smoothstep(.14,.6,y));float sd=distance(d,normalize(sun));
k+=sunC*(exp(-sd*3.2)*.34+exp(-sd*14.)*.6)*sv;
vec2 q=vec2(d.x/max(.25,-d.z)*2.6+time*.004,y*7.);float base=fb(q+vec2(0.,-.2)),up=fb(q+vec2(-.22,.5));
float c=smoothstep(.43-.16*cover,.6-.1*cover,base*(1.+.25*smoothstep(.05,.3,y)))*smoothstep(.03,.14,y);float light=clamp(.55+(base-up)*2.6,0.,1.);
k=mix(k,mix(dim,lit,light)+sunC*exp(-sd*4.)*.35*sv,c*.92);
if(n>.01){vec2 g=vec2(d.x/max(.2,-d.z),y)*120.,id=floor(g),f=fract(g)-.5;float r=h1(id);vec2 o=vec2(h1(id+3.1),h1(id+9.7))-.5;
k+=n*(1.-c)*step(.9,r)*smoothstep(.2*(r-.82)*7.,0.,length(f-o*.6))*(.6+.4*sin(time*(1.+r*2.)+r*90.))*vec3(1.,.96,.86)*1.7*smoothstep(0.,.1,y);
float md=distance(d,normalize(moon));k+=n*vec3(.5,.62,1.)*(exp(-md*7.)*.4+exp(-md*24.)*.35);
vec3 mc=vec3(1.,.95,.8)*(1.2-.3*smoothstep(.45,.6,fb((d.xy-moon.xy)*30.)));k=mix(k,mc*1.2,n*(1.-smoothstep(.062,.066,md)));}
gl_FragColor=vec4(k,1.);}`;

/** A soft stone: a box that was rounded by weather. */
function stone(w, h, d, R) {
  const g = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2),
    p = g.attributes.position,
    v = new THREE.Vector3(),
    j = [R(), R(), R()];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 - 0.23 * (v.lengthSq() / 0.75) ** 1.5 + 0.04 * Math.sin(v.x * 9 + j[0] * 9) * Math.sin(v.y * 7 + j[1] * 9);
    v.multiplyScalar(k * 1.08);
    p.setXYZ(i, v.x * w, v.y * h, v.z * d);
  }
  g.computeVertexNormals();
  return g;
}
function dress(g, col, sea, chance = 0.5, thin = 0.05) {
  // the corner values the 'solid' shader needs
  const n = g.attributes.position.count,
    F = (k, s, v) => {
      const a = new Float32Array(n * s);
      for (let i = 0; i < n; i++) a.set(v, i * s);
      g.setAttribute(k, new THREE.BufferAttribute(a, s));
    };
  F('color', 3, [col.r, col.g, col.b]);
  F('aC', 3, [0, 0, 0]);
  F('aD', 4, [0, 0, 0, 0]);
  F('aB', 4, [-1, sea, chance, thin]);
  F('aPaint', 4, [0, 0, 0, 0]);
  g.deleteAttribute('uv');
  return g;
}

export function* placeBit({ view, G, calm = false, into = view.scene }) {
  const { tods } = view,
    P = plantUniforms(),
    world = new THREE.Group(),
    ticks = [],
    R = rng(11);
  P.uH.value = 60;
  P.uGrow.value = 2;
  into.add(world);
  const own = [],
    keep = (m) => {
      own.push(m);
      return m;
    },
    solidMat = keep(patch(new THREE.MeshLambertMaterial({ vertexColors: true }), 'solid', G, P)),
    leafMat = keep(patch(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), 'leaf', G, P));
  const solidDepth = keep(depthOf('solid', G, P));
  G.uWind.value = calm ? 0.25 : 1;
  // ---- sky
  const U = {
    n: { value: 0 },
    sv: { value: 0 },
    time: { value: 0 },
    cover: { value: 0 },
    sun: { value: new THREE.Vector3() },
    moon: { value: new THREE.Vector3(0.2, 0.42, -1).normalize() },
  };
  for (const k of ['top', 'mid', 'low', 'lit', 'dim', 'sunC']) U[k] = { value: C(0) };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(110, 24, 16),
    keep(new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: SKYV, fragmentShader: SKYF })),
  );
  sky.renderOrder = 10;
  sky.frustumCulled = false;
  world.add(sky);
  yield;
  // ---- meadow and hills in one piece
  let meadow = null;
  {
    const nx = 110,
      nz = 96,
      pos = [],
      col = [],
      land = [],
      idx = [],
      tone = [0x6b9e40, 0x86a848, 0x5a8c42, 0xa8b552, 0x7a9f50, 0xd0bc5c].map(C),
      a = C(0),
      b = C(0x3f7a34);
    for (let j = 0; j <= nz; j++) {
      const z = lerp(9, -86, (j / nz) ** 1.55),
        wide = lerp(13, 92, (j / nz) ** 1.2);
      for (let i = 0; i <= nx; i++) {
        const x = ((i / nx) * 2 - 1) * wide,
          y = groundAt(x, z);
        pos.push(x, y, z);
        const far = smooth((-z - 10) / 5),
          warpX = x + Math.sin(z * 0.25) * 2.4,
          warpZ = z + Math.sin(x * 0.2) * 2,
          cx = Math.floor(warpX / 7.5),
          cz = Math.floor(warpZ / 6),
          edge = Math.min(Math.abs(warpX / 7.5 - Math.round(warpX / 7.5)) * 7.5, Math.abs(warpZ / 6 - Math.round(warpZ / 6)) * 6);
        a.copy(tone[1])
          .lerp(tone[2], noise(x * 0.5, z * 0.6))
          .lerp(b, 0.35 * noise(x * 1.7 + 4, z * 1.7));
        const field = tone[(hash(cx, cz) * 6) | 0].clone();
        field.multiplyScalar(0.92 + 0.14 * Math.sin((hash(cz, cx) > 0.5 ? warpX : warpZ) * 5));
        if (edge < 0.5) field.lerp(b, 0.7);
        a.lerp(field, far);
        col.push(a.r, a.g, a.b);
        land.push(far, noise(x * 0.8, z * 0.8));
        if (i && j) {
          const q = j * (nx + 1) + i;
          idx.push(q - nx - 2, q - nx - 1, q - 1, q - nx - 1, q, q - 1);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aLand', new THREE.Float32BufferAttribute(land, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    meadow = outwards(g, 12.6);
    const m = new THREE.Mesh(g, keep(patch(new THREE.MeshLambertMaterial({ vertexColors: true }), 'land', G, P)));
    m.receiveShadow = true;
    m.frustumCulled = false;
    world.add(m);
  }
  yield;
  // ---- round trees and hedges on the hills
  {
    const parts = [],
      greens = [0x4f8f3a, 0x3f7d3c, 0x6da544, 0x86a83e].map(C),
      lump = new THREE.SphereGeometry(1, 12, 8),
      spots = [];
    lump.deleteAttribute('uv');
    {
      const p = lump.attributes.position,
        v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        v.multiplyScalar(1 + 0.13 * Math.sin(v.x * 5 + 1) * Math.sin(v.y * 6) * Math.sin(v.z * 5 + 2));
        p.setXYZ(i, v.x, v.y, v.z);
      }
      lump.computeVertexNormals();
    }
    for (let i = 0; i < 400 && spots.length < 46; i++) {
      const z = -14 - R() ** 1.3 * 46,
        x = (R() * 2 - 1) * (9 - z * 0.7);
      if (noise(x * 0.13 + 2, z * 0.13) < 0.5 || groundAt(x, z) > 4.2 || (Math.abs(x - 2.6) < 2.6 && z > -26)) continue;
      spots.push([x, z, 0.7 + R() * 0.8]);
    }
    for (const [x, z, s] of spots)
      for (let k = 0; k < 2; k++) {
        const g = lump.clone(),
          q = s * [0.8, 0.62, 0.55][k];
        g.scale(q, q * (1.05 + R() * 0.4), q);
        g.translate(x + [0, 0.62, -0.6][k] * s, groundAt(x, z) + s * [1.15, 0.75, 0.85][k], z + [0, 0.3, 0.2][k]);
        parts.push(dress(g, greens[(R() * 4) | 0], 1, R(), 0.3));
      }
    const all = mergeGeometries(parts),
      nz = all.attributes.normal;
    all.setIndex(only(all, (a, b, c) => Math.max(nz.getZ(a), nz.getZ(b), nz.getZ(c)) > -0.1)); // nobody walks behind the hills
    const m = new THREE.Mesh(all, solidMat);
    m.frustumCulled = false;
    world.add(m);
  }
  yield;
  // ---- the wall with the moon gate
  const ivy = [],
    wallG = new THREE.Group();
  world.add(wallG);
  {
    const parts = [],
      tones = [0xc9b596, 0xb8a284, 0xd8c7a8, 0xa9977f, 0xc4a58c].map(C),
      wallZ = (x) => WALLZ + 0.012 * (x - GATE.x) ** 2,
      put = (w, h, d, x, y, z, rz = 0) => {
        const g = stone(w, h, d, R);
        g.rotateZ(rz);
        g.rotateY(-0.024 * (x - GATE.x));
        g.translate(x, y, z);
        parts.push(dress(g, tones[(R() * 5) | 0].clone().multiplyScalar(0.9 + R() * 0.2), 2));
      };
    const n = 19;
    for (let i = 0; i < n; i++) {
      const a = -0.62 + (i / (n - 1)) * (Math.PI + 1.24),
        r = GATE.r + 0.17;
      put(0.44, 0.33, 0.74, GATE.x + Math.cos(a) * r, GATE.y + Math.sin(a) * r, WALLZ, a + Math.PI / 2 - Math.PI / 2);
    }
    for (let row = 0; row < 4; row++)
      for (let x = -22; x < 26;) {
        const w = 0.46 + R() * 0.42,
          h = 0.36,
          mx = x + w / 2,
          y = 0.1 + row * h + (R() - 0.5) * 0.03,
          d = Math.hypot(mx - GATE.x, y - GATE.y);
        x += w * 0.97;
        if (d < GATE.r + 0.36 + w * 0.3) continue;
        const base = groundAt(mx, wallZ(mx));
        put(w, h, 0.56, mx, base + y, wallZ(mx));
        if (R() < 0.33 && Math.abs(mx) < 9) ivy.push([mx, base + y + 0.2 + R() * 0.3, wallZ(mx) + 0.3]);
      }
    for (let x = -22; x < 26;) {
      const w = 0.7 + R() * 0.3,
        mx = x + w / 2;
      x += w * 0.98;
      if (Math.abs(mx - GATE.x) < GATE.r + 0.3) continue;
      put(w, 0.17, 0.74, mx, groundAt(mx, wallZ(mx)) + 1.55, wallZ(mx));
    }
    const all = mergeGeometries(parts),
      n9 = all.attributes.normal,
      m = new THREE.Mesh(all, solidMat);
    levels(m, {
      full: only(all, (a, b, c) => Math.max(n9.getZ(a), n9.getZ(b), n9.getZ(c)) > -0.15 && Math.min(n9.getY(a), n9.getY(b), n9.getY(c)) > -0.8),
      shadow: coarser(all, 4000, 0.16),
    });
    m.customDepthMaterial = solidDepth;
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    wallG.add(m);
  }
  yield;
  // ---- grass, wild flowers, ivy: all drawn by the leaf shader
  const many = (g, n, fn, shadow) => {
    const inf = new Float32Array(n * 4),
      paint = new Float32Array(n * 4),
      out = new Float32Array(n * 3),
      m = new THREE.InstancedMesh(g, leafMat, n),
      q = new THREE.Quaternion(),
      M = new THREE.Matrix4(),
      e = new THREE.Euler();
    for (let i = 0; i < n; i++) {
      const o = fn(i);
      inf.set([-1, o.r, o.shade ?? 1, o.kind], i * 4);
      paint.set(o.paint, i * 4);
      out.set(o.out || [0, 1, 0], i * 3);
      q.setFromEuler(e.set(o.rx || 0, o.ry || 0, 0));
      m.setMatrixAt(i, M.compose(new THREE.Vector3(...o.at), q, new THREE.Vector3(o.s, o.sy || o.s, o.s)));
    }
    g.setAttribute('aInf', new THREE.InstancedBufferAttribute(inf, 4));
    g.setAttribute('aPaint', new THREE.InstancedBufferAttribute(paint, 4));
    g.setAttribute('aOut', new THREE.InstancedBufferAttribute(out, 3));
    m.frustumCulled = false;
    m.receiveShadow = true;
    m.castShadow = !!shadow;
    world.add(m);
    return m;
  };
  const geo = (pos, idx, nor) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor || pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setIndex(idx);
    return g;
  };
  const tuftOf = (fine) => {
    const p = [],
      ix = [],
      Q = rng(3);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + Q(),
        r = 0.25 + Q() * 0.3,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r,
        l = 0.7 + Q() * 0.5,
        w = 0.085,
        lx = Math.cos(a) * 0.35 * l,
        lz = Math.sin(a) * 0.35 * l,
        sx = -Math.sin(a + 0.5) * w,
        sz = Math.cos(a + 0.5) * w,
        b = p.length / 3;
      p.push(
        x - sx,
        0,
        z - sz,
        x + sx,
        0,
        z + sz,
        x - sx * 0.8 + lx * 0.35,
        l * 0.55,
        z - sz * 0.8 + lz * 0.35,
        x + sx * 0.8 + lx * 0.35,
        l * 0.55,
        z + sz * 0.8 + lz * 0.35,
        x + lx,
        l,
        z + lz,
      );
      if (fine) ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4);
      else ix.push(b, b + 1, b + 4);
    }
    return geo(p, ix);
  };
  // Near the eye a blade has three pieces and bends, further back it is one triangle. Each half of the tufts can be left out (slow devices),
  // and in each the tufts are sorted from the middle outwards, so an upright screen draws only those it can show.
  const greens = [0x5a8f3a, 0x769f3e, 0x4c8040, 0x98ac4a].map(C),
    NEAR = 1.6,
    beds = [];
  {
    const n = calm ? 2100 : 2700,
      all = [];
    for (let i = 0; i < n; i++) {
      const z = 7 - R() ** 0.85 * 13.9,
        x = (R() * 2 - 1) * (4.4 + (7 - z) * 0.62),
        c = greens[(R() * 4) | 0],
        s = 0.2 + 0.16 * R() * (noise(x, z) + 0.5) + (z < -6 ? 0.1 : z > -4.6 && z < 2.8 ? -0.085 : 0);
      all.push({
        x,
        z,
        s,
        spare: i % 5 < 2,
        wide: Math.abs(x) / (12.6 - z),
        o: { r: R(), kind: 1, paint: [c.r, c.g, c.b, 0], at: [x, groundAt(x, z) - 0.01, z], s, ry: i * GA },
      });
    }
    all.sort((a, b) => a.wide - b.wide);
    for (const near of [true, false])
      for (const spare of [false, true]) {
        const list = all.filter((q) => q.z > NEAR === near && q.spare === spare);
        beds.push({ mesh: many(tuftOf(near), list.length, (i) => list[i].o), list, spare, at: list.map((q) => [q.x, q.z, q.s, q.o.ry]) });
      }
  }
  yield;
  const bloom = (() => {
    const p = [-0.03, 0, 0, 0.03, 0, 0, 0, 0.82, 0],
      ix = [0, 1, 2];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU,
        b = p.length / 3;
      p.push(
        0,
        0.84,
        0,
        Math.cos(a - 0.42) * 0.3,
        0.97,
        Math.sin(a - 0.42) * 0.3,
        Math.cos(a) * 0.38,
        0.95,
        Math.sin(a) * 0.38,
        Math.cos(a + 0.42) * 0.3,
        0.97,
        Math.sin(a + 0.42) * 0.3,
      );
      ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    return geo(p, ix);
  })();
  const petals = [0xffffff, 0xffe04a, 0xff8fc0, 0xb98cff, 0xff7a5c].map(C),
    flowerAt = [];
  const flowers = many(bloom, 190, (i) => {
    const k = (i * 7) % 23,
      cx = (hash(k, 1) * 2 - 1) * 6.5,
      cz = 3.4 - hash(k, 2) * 9.6,
      a = i * GA,
      d = Math.sqrt(R()) * 1.1,
      x = cx + Math.cos(a) * d,
      z = cz + Math.sin(a) * d,
      c = petals[k % 5];
    const s = 0.24 + R() * 0.16;
    flowerAt.push([x, z, s, i]);
    return { r: R(), kind: 2, paint: [c.r, c.g, c.b, 1], at: [x, groundAt(x, z), z], s, ry: i, rx: 0.3 * R() };
  });
  const leafG = (() => {
    const p = [],
      ix = [],
      nn = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4,
        c = Math.cos(a),
        s = Math.sin(a),
        b = p.length / 3;
      p.push(0, 0, 0, c * 0.5 - s * 0.3, s * 0.5 + c * 0.3, 0.18, c, s, 0.02, c * 0.5 + s * 0.3, s * 0.5 - c * 0.3, 0.18);
      nn.push(0, 0, 1, -s * 0.5, c * 0.5, 0.8, 0, 0, 1, s * 0.5, -c * 0.5, 0.8);
      ix.push(b, b + 3, b + 2, b, b + 2, b + 1);
    }
    return geo(p, ix, nn);
  })();
  {
    const list = [];
    for (const [x, y, z] of ivy) for (let k = 0; k < 7; k++) list.push([x + (R() - 0.5) * 0.9, y - R() * 0.9 + 0.25, z + R() * 0.12]);
    for (let i = 0; i < 90; i++) {
      const a = 0.1 + (i / 90) * 2.1 + (R() - 0.5) * 0.2,
        r = GATE.r + 0.1 + R() * 0.42;
      list.push([GATE.x + Math.cos(a) * r, GATE.y + Math.sin(a) * r, WALLZ + 0.42 + R() * 0.1]);
    }
    const g1 = C(0x4a8a35),
      rose = C(0xff7fae);
    const m = many(leafG, list.length, (i) => {
      const f = i > list.length - 90 && i % 6 === 0;
      return {
        r: R() * 0.7,
        shade: 0.5 + 0.5 * R(),
        kind: 0,
        paint: f ? [rose.r, rose.g, rose.b, 1] : [g1.r, g1.g, g1.b, 0.75],
        at: list[i],
        s: f ? 0.15 : 0.15 + R() * 0.08,
        out: [(R() - 0.5) * 0.8, 0.45, 0.8],
        rx: (R() - 0.5) * 0.8,
        ry: (R() - 0.5) * 0.8,
      };
    });
    wallG.add(m);
  }
  yield;
  // ---- the air: petals in spring, light seeds in summer, golden leaves in autumn, snow in winter, fireflies in warm nights
  const nAir = calm ? 60 : 190,
    AU = { uTime: G.uTime, uW0: G.uW0, uW1: G.uW1, uFront: G.uFront, uNight: G.uNight, uDay: { value: C(1) } };
  {
    const g = new THREE.InstancedBufferGeometry(),
      base = new THREE.PlaneGeometry(1, 1),
      s = new Float32Array(nAir * 4);
    for (let i = 0; i < s.length; i++) s[i] = R();
    g.index = base.index;
    g.setAttribute('position', base.attributes.position);
    g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4));
    g.instanceCount = nAir;
    const m = new THREE.Mesh(
      g,
      keep(
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          uniforms: AU,
          vertexShader: `attribute vec4 aS; uniform float uTime, uFront, uNight; uniform vec4 uW0, uW1; varying vec2 p; varying vec4 vW; varying float vR, vA;
      void main(){ p = position.xy; vR = aS.w; float t = uTime * (.35 + aS.z * .3); vec3 o = vec3((aS.x * 2. - 1.) * 8., 0., mix(4.5, -7., aS.y));
      float s = smoothstep(-1.6, 1.6, uFront - o.x); vec4 W = mix(uW0, uW1, s); vW = W;
        float fly = step(.62, aS.w) * uNight * (W.x + W.y), fall = 1. - fly, sp = .55 * W.x + .1 * W.y + .8 * W.z + .75 * W.w;
      float life = fract(aS.z * 7. + uTime * (.06 + .05 * aS.w) * (sp + .12) * 1.6);
        o.y = mix(mix(6.8, 0., life), .4 + 1.6 * aS.z + .5 * sin(uTime * .7 + aS.x * 50.), fly); o.x += sin(uTime * .8 + aS.x * 40.) * .5 + life * 1.2 * fall;
      o.z += cos(uTime * .6 + aS.y * 40.) * .35;
        float size = mix((.075 * W.x + .03 * W.y + .12 * W.z + .055 * W.w) * (.7 + .6 * aS.w), .2, fly);
      vA = mix(smoothstep(0., .05, life) * smoothstep(1., .93, life) * (W.x * .8 + W.y * .5 + W.z + W.w), pow(.5 + .5 * sin(uTime * 1.6 + aS.x * 60.), 2.), fly);
      if (fall > .5 && aS.w > .25 + .3 * W.x + .55 * W.z + .75 * W.w) size = 0.;
        float a = uTime * (1. + aS.w * 2.) + aS.x * 30., flat9 = 1. - fly - W.w * fall; vec2 q = p;
      q = mat2(cos(a), -sin(a), sin(a), cos(a)) * (q * vec2(1., mix(1., .25 + .75 * abs(sin(a * 1.3)), max(0., flat9))));
        vec4 mv = viewMatrix * vec4(o, 1.); mv.xy += q * size; gl_Position = projectionMatrix * mv; vR = fly > .5 ? -1. : aS.w; }`,
          fragmentShader: `uniform vec3 uDay; varying vec2 p; varying vec4 vW; varying float vR, vA; void main(){ float r = length(p) * 2., e; vec3 c;
      if (vR < 0.) { float g = max(0., 1. - r); c = vec3(1., .86, .35) * (.6 + 2.2 * g * g); e = g * g * vA; }
      else { float lf = 1. - smoothstep(.82, .95, length(p * vec2(2., 3.4 + p.x * 3.))), so = 1. - smoothstep(.3, 1., r);
      c = uDay * (vec3(1., .72, .84) * vW.x + vec3(1., .97, .82) * vW.y + mix(vec3(.95, .55, .06), vec3(.85, .2, .04), fract(vR * 9.)) * vW.z + vec3(1.) * vW.w);
      e = mix(so, lf, vW.x + vW.z) * vA; } if (e < .01) discard; gl_FragColor = vec4(c, e); }`,
        }),
      ),
    );
    m.frustumCulled = false;
    m.renderOrder = 12;
    world.add(m);
  }
  yield;
  // ---- water: ponds and puddles, one shader. uv.x: 0 at the bank, 1 in the middle; uv.y how full it is
  const WU = { uTime: G.uTime, sky: { value: C(0) }, deep: { value: C(0) }, shine: { value: C(0) }, ice: { value: 0 } },
    waterMat = keep(
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { ...WU, full: { value: 1 } },
        vertexShader:
          'varying vec2 u; varying vec3 w, e; void main(){ u = uv; vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; e = normalize(cameraPosition - w); gl_Position = ' +
          'projectionMatrix * viewMatrix * q; }',
        fragmentShader: `varying vec2 u; varying vec3 w, e; uniform vec3 sky, deep, shine; uniform float uTime, full, ice; void main(){ float d = u.x - (1. - full);
      if (d < .0) discard; float s = 0.; vec2 n = vec2(0.); for (int i = 0; i < 3; i++) { float f = 3. + float(i) * 2.7, a = float(i) * 2.1; vec2 k = vec2(cos(a), sin(a));
      float h = dot(w.xz, k) * f + uTime * (1. + float(i) * .4); n += k * cos(h) * .045; s += sin(h); }
      float fr = pow(1. - clamp(e.y + n.x + n.y, 0., 1.), 1.6); vec3 c = mix(deep, sky, clamp(fr * 1.15 + .12, 0., 1.));
      c += shine * smoothstep(1.9, 2.7, s) * .8 * (1. - ice); c = mix(c, vec3(.82, .92, 1.) * (sky * .5 + .5), ice * .75); c = mix(c * .7 + .12, c, smoothstep(0., .22, d));
      gl_FragColor = vec4(c, smoothstep(0., .1, d) * .94); }`,
      }),
    );
  // ---- the rainbow
  const RU = { on: { value: 0 }, open: { value: 0 } },
    bow = new THREE.Mesh(
      new THREE.RingGeometry(9.4, 11.4, 90, 1, 0, Math.PI),
      keep(
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          fog: false,
          uniforms: RU,
          vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
          fragmentShader: `varying vec3 p; uniform float on, open; void main(){ float r = (length(p.xy) - 9.4) / 2., a = atan(p.y, p.x) / 3.14159;
      vec3 c = clamp(abs(mod((1. - r) * 4.6 + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.); c = mix(vec3(1.), c, .82) * 1.15;
      float e = smoothstep(0., .12, r) * smoothstep(1., .88, r) * smoothstep(a - .02, a + .05, open * 1.1) * smoothstep(0., .12, p.y / 11.); gl_FragColor = vec4(c, e * on * .62); }`,
        }),
      ),
    );
  bow.position.set(-1, -1.6, -30);
  bow.visible = false;
  bow.renderOrder = 11;
  world.add(bow);

  let W = 1,
    season = 1,
    sweep = null,
    day = 1;
  const sunDir = new THREE.Vector3();
  tods.push((t) => {
    day = t;
    const night = clamp(1 - t * 2.3);
    G.uNight.value = night;
    sunDir.copy(view.key.position).sub(view.key.target.position).normalize();
    G.uSunW.value.copy(sunDir);
    G.uSunC.value.copy(c3([0x5c86ff, 0xff9a4a, 0xfff0b0], t)).multiplyScalar(n3([0.35, 1.7, 1.55], t));
    const w = seasonNow(),
      snow = w.w,
      gold = w.z;
    U.top.value.copy(c3([0x0c1650, 0x5a6cc8, 0x3f9be8], t));
    U.mid.value.copy(c3([0x24409c, 0xf0a0a8, 0x9ad4f4], t));
    U.low.value.copy(c3([0x5a78d0, 0xffc68a, 0xf2f3d8], t));
    U.lit.value.copy(c3([0x4a64b8, 0xffd8b4, 0xffffff], t));
    U.dim.value.copy(c3([0x1c2f7c, 0xc07fa8, 0xb4d0ec], t));
    U.sunC.value.copy(c3([0xff9a5a, 0xffa050, 0xfff0c0], t));
    if (gold) {
      U.mid.value.lerp(C(0xffd9a0), gold * 0.35 * t);
      U.low.value.lerp(C(0xffe0a8), gold * 0.5 * t);
    }
    if (snow) {
      U.top.value.lerp(c3([0x101a58, 0x8a90d0, 0x8fb8e4], t), snow * 0.7);
      U.mid.value.lerp(c3([0x24409c, 0xe8b4c4, 0xd4e4f4], t), snow * 0.6);
    }
    view.renderer.toneMappingExposure *= 1 - 0.1 * snow;
    U.n.value = night;
    U.sv.value = clamp((t - 0.12) * 4);
    U.sun.value.set(lerp(-0.42, -0.5, t), n3([-0.3, 0.16, 0.62], t), -1).normalize();
    WU.sky.value.copy(U.mid.value).lerp(U.low.value, 0.35);
    WU.deep.value.copy(c3([0x14307c, 0x6a5a98, 0x2f86a8], t));
    WU.shine.value
      .copy(U.sunC.value)
      .lerp(C(0xffffff), 0.4)
      .multiplyScalar(lerp(0.6, 1.2, t));
    WU.ice.value = snow;
    AU.uDay.value.copy(c3([0x7f9cff, 0xffd8c0, 0xffffff], t));
  });
  const seasonNow = () => {
    const k = clamp((G.uFront.value + 9) / 18),
      a = G.uW0.value,
      b = G.uW1.value;
    return new THREE.Vector4().copy(a).lerp(b, k);
  };
  const place = {
    world,
    bow,
    waterMat,
    solidMat,
    leafMat,
    solidDepth,
    stone: (w, h, d, col, R) => dress(stone(w, h, d, R), C(col), 2),
    dress,
    WU,
    ticks,
    gate: GATE,
    wallZ: WALLZ,
    get season() {
      return season;
    },
    get sweeping() {
      return !!sweep;
    },
    get day() {
      return day;
    },
    /** The season runs through the garden from left to right. */
    setSeason(i, move = true) {
      G.uW0.value.copy(sweep ? G.uW1.value : G.uW1.value);
      season = i;
      G.uW1.value = seasonWeights(i);
      if (move) {
        G.uFront.value = -12;
        sweep = { t: 0 };
      } else {
        G.uW0.value.copy(G.uW1.value);
        G.uFront.value = 60;
        sweep = null;
        view.tod(day);
      }
    },
    front: () => (sweep ? G.uFront.value : null),
    wet: 0,
    cover: 0,
    clear(test) {
      // grass and flowers make room for a path or a pond
      const M = new THREE.Matrix4(),
        q = new THREE.Quaternion(),
        e = new THREE.Euler();
      for (const [m, A] of [...beds.map((b) => [b.mesh, b.at]), [flowers, flowerAt]]) {
        A.forEach(([x, z, s, ry], i) => {
          const k = test(x, z);
          q.setFromEuler(e.set(0, ry, 0));
          m.setMatrixAt(i, M.compose(new THREE.Vector3(x, groundAt(x, z) - 0.01, z), q, new THREE.Vector3().setScalar(s * k + 1e-4)));
        });
        m.instanceMatrix.needsUpdate = true;
      }
    },
    /** Fewer blades for a slow device. */
    thin(on) {
      for (const b of beds) if (b.spare) b.mesh.visible = !on;
    },
    aim(aspect, fov = 38) {
      W = aspect;
      const half = Math.tan((fov * Math.PI) / 360) * aspect * 1.25 + 0.06;
      meadow(half);
      for (const b of beds) {
        const n = b.list.findIndex((q) => q.wide > half);
        b.mesh.count = n < 0 ? b.list.length : n;
      }
      wallG.position.x = aspect < 0.8 ? 0.35 : clamp(1.1 + aspect * 1.7, 2, 5);
      bow.scale.setScalar(clamp(0.42 + aspect * 0.55, 0.55, 1.15));
      U.moon.value.set(aspect < 0.8 ? 0.1 : 0.36, aspect < 0.8 ? 0.3 : 0.19, -1).normalize();
      void W;
    },
    tick(t, dt) {
      G.uTime.value = t;
      U.time.value = t;
      U.cover.value += (place.cover - U.cover.value) * Math.min(1, dt * 1.2);
      if (sweep) {
        sweep.t += dt / (calm ? 1.2 : 3.4);
        G.uFront.value = lerp(-12, 13, sweep.t);
        view.tod(day);
        if (sweep.t >= 1) {
          sweep = null;
          G.uW0.value.copy(G.uW1.value);
          G.uFront.value = 60;
          view.tod(day);
        }
      }
      const want = place.rainbow ? 1 : 0;
      RU.on.value += (want - RU.on.value) * Math.min(1, dt * 0.9);
      RU.open.value = want ? Math.min(1, RU.open.value + dt * 0.55) : RU.on.value < 0.02 ? 0 : RU.open.value;
      bow.visible = RU.on.value > 0.01;
      for (const f of ticks) f(t, dt);
    },
    rainbow: false,
    dispose() {
      world.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose();
          if (o.isInstancedMesh) o.dispose();
        }
      });
      own.forEach((m) => m.dispose());
      world.removeFromParent();
    },
  };
  return place;
}
