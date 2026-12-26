// What moves in the garden besides plants: fruit in the hand and on the grass, the rain cloud, drawn paths and ponds, butterflies, animals.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { readCreature, makeCreature } from './creatures.js';
import { groundAt } from './garden-place.js';
import { coarser, levels } from './garden-slim.js';
import { playDropped, playLeave } from './garden-play.js';

const TAU = Math.PI * 2,
  rng = (s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lerp = (a, b, t) => a + (b - a) * t,
  r3 = (v) => +v.toFixed(3);

// ---------------------------------------------------------------- fruit that left the tree
/** One bag per plant: its picked fruits, drawn with the material of those still hanging. Places are in the garden, not on the plant. */
export function createBag(world, plant, max = 7) {
  const T = plant.things.fruit,
    g = T.mesh.geometry,
    items = [],
    M = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    v = new THREE.Vector3(),
    s = new THREE.Vector3(),
    O = new THREE.Vector3();
  const n = Math.min(max, T.at.length),
    mesh = new THREE.InstancedMesh(g, T.mesh.material, n);
  mesh.count = 0;
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  mesh.customDepthMaterial = T.mesh.customDepthMaterial;
  world.add(mesh);
  const bag = {
    mesh,
    items,
    max: n,
    plant,
    add(o) {
      while (items.length >= n) {
        const i = items.findIndex((f) => !f.held && !f.eaten);
        items.splice(Math.max(0, i), 1);
      }
      const f = { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, s: 0.4, a: 0, k: 1, rest: false, ...o };
      items.push(f);
      return f;
    },
    step(dt, say) {
      for (const f of items) {
        if (f.held) {
          const k = 1 - Math.exp(-dt * 24);
          f.a = lerp(f.a, clamp((f.held[0] - f.x) * -1.4, -0.8, 0.8), 0.2);
          f.x = lerp(f.x, f.held[0], k);
          f.y = lerp(f.y, f.held[1], k);
          f.z = lerp(f.z, f.held[2], k);
          continue;
        }
        if (f.eaten !== undefined) {
          f.k += (f.eaten - f.k) * Math.min(1, dt * 14);
          continue;
        }
        if (f.rest) continue;
        const floor = groundAt(f.x, f.z) + f.s * 0.36;
        f.vy -= 11 * dt;
        f.x += f.vx * dt;
        f.z += f.vz * dt;
        f.y += f.vy * dt;
        f.a += f.vx * dt * 3;
        if (f.y < floor) {
          f.y = floor;
          if (Math.abs(f.vy) < 1) {
            f.rest = true;
            f.lie = 0;
            if (say) say('rest', f);
          } else {
            if (say) say('bounce', f);
            f.vy *= -0.42;
            f.vx *= 0.6;
            f.vz *= 0.6;
          }
        }
      }
      for (let i = items.length - 1; i >= 0; i--) if (items[i].eaten === 0 && items[i].k < 0.03) items.splice(i, 1);
      mesh.count = items.length;
      items.forEach((f, i) => {
        const k = f.s * f.k;
        q.setFromEuler(e.set(0, 0, f.a));
        O.set(0, k * 0.55, 0).applyQuaternion(q);
        mesh.setMatrixAt(i, M.compose(v.set(f.x, f.y, f.z).add(O), q, s.setScalar(Math.max(1e-4, k))));
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.visible = items.length > 0;
    },
    dispose() {
      mesh.removeFromParent();
      mesh.dispose();
    },
  };
  return bag;
}

// ---------------------------------------------------------------- a cloud under the finger, and what falls out of it
export function createRain({ world, place, calm }) {
  const N = calm ? 60 : 190,
    parts = [],
    R = rng(9);
  for (const [x, y, z, r] of [
    [0, 0.08, 0, 0.5],
    [-0.5, -0.04, 0.05, 0.36],
    [0.52, -0.02, 0, 0.38],
    [-0.2, 0.26, -0.1, 0.36],
    [0.24, 0.3, -0.05, 0.32],
    [0.86, -0.12, 0, 0.22],
    [-0.84, -0.12, 0, 0.22],
  ]) {
    const g = new THREE.SphereGeometry(r, 20, 14);
    g.translate(x, y, z);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.2) p.setY(i, -0.2 + (p.getY(i) + 0.2) * 0.3);
    parts.push(place.dress(g, new THREE.Color(0xf4f7ff), 0, 0.5, 0.25));
  }
  const cloud = new THREE.Mesh(mergeGeometries(parts), place.solidMat);
  cloud.visible = false;
  cloud.frustumCulled = false;
  world.add(cloud);
  const g = new THREE.SphereGeometry(1, 5, 4),
    mat = new THREE.MeshBasicMaterial({ color: 0x9fd4ff, transparent: true, opacity: 0.92, fog: false }),
    drops = new THREE.InstancedMesh(g, mat, N),
    list = [],
    M = new THREE.Matrix4(),
    v = new THREE.Vector3(),
    s = new THREE.Vector3(),
    q = new THREE.Quaternion();
  drops.frustumCulled = false;
  drops.count = 0;
  drops.renderOrder = 13;
  world.add(drops);
  const disc = (() => {
    const p = [0, 0, 0],
      uv = [1, 1],
      ix = [],
      n = 40;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        r = 1 + 0.14 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5);
      p.push(Math.cos(a) * r, 0, Math.sin(a) * r * 0.72);
      uv.push(0, 1);
      ix.push(0, 1 + ((i + 1) % n), 1 + i);
    }
    const d = new THREE.BufferGeometry();
    d.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    d.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    d.setIndex(ix);
    return d;
  })();
  const puddles = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(disc, place.waterMat);
    m.visible = false;
    m.renderOrder = 3;
    m.userData.w = 0;
    m.userData.noShadow = 1;
    world.add(m);
    return m;
  });
  let at = null,
    size = 0,
    left = 0,
    due = 0;
  return {
    cloud,
    get raining() {
      return !!at;
    },
    puddles,
    move(x, y, z) {
      if (!at) {
        cloud.position.set(x, y, z);
      }
      at = [x, y, z];
    },
    stop() {
      at = null;
      left = 0;
    },
    /** Goes on raining by itself for so many seconds. */
    last(sec) {
      left = sec;
    },
    step(dt, t, winter, onHit) {
      if (left > 0 && (left -= dt) <= 0) at = null;
      size += ((at ? 1 : 0) - size) * Math.min(1, dt * 7);
      cloud.visible = size > 0.02;
      cloud.scale.set(size * (1 + 0.03 * Math.sin(t * 5)), size, size);
      if (at) {
        cloud.position.x += (at[0] - cloud.position.x) * Math.min(1, dt * 12);
        cloud.position.y += (at[1] - cloud.position.y) * Math.min(1, dt * 12);
      }
      if (at)
        for (due += dt * (winter ? 55 : 130) * (calm ? 0.4 : 1); due > 1 && list.length < N; due--)
          list.push({
            x: cloud.position.x + (R() * 2 - 1) * 0.85,
            y: cloud.position.y - 0.2,
            z: cloud.position.z + (R() * 2 - 1) * 1,
            v: winter ? 0.9 + R() * 0.5 : 5 + R() * 2,
            p: R() * 9,
          });
      for (let i = list.length - 1; i >= 0; i--) {
        const d = list[i];
        d.v += winter ? 0 : dt * 9;
        d.y -= d.v * dt;
        if (winter) d.x += Math.sin(t * 2 + d.p) * dt * 0.4;
        if (d.y < groundAt(d.x, d.z)) {
          list.splice(i, 1);
          if (onHit) onHit(d);
          if (!winter) {
            const P =
              puddles.find((m) => m.userData.w > 0 && Math.hypot(m.position.x - d.x, m.position.z - d.z) < 1.1) ||
              (R() < 0.06 && puddles.find((m) => m.userData.w <= 0));
            if (P) {
              if (P.userData.w <= 0) P.position.set(d.x, groundAt(d.x, d.z) + 0.035, d.z + 0.25);
              P.userData.w = Math.min(1, P.userData.w + 0.022);
            }
          }
        }
      }
      drops.count = list.length;
      drops.visible = list.length > 0;
      mat.color.set(winter ? 0xffffff : 0x8fcbff).multiplyScalar(lerp(0.6, 1, place.day));
      list.forEach((d, i) => drops.setMatrixAt(i, M.compose(v.set(d.x, d.y, d.z), q, winter ? s.setScalar(0.034) : s.set(0.02, 0.17, 0.02))));
      drops.instanceMatrix.needsUpdate = true;
      for (const m of puddles) {
        const u = m.userData;
        if (u.w > 0) u.w = Math.max(0, u.w - dt / 45);
        m.visible = u.w > 0.01;
        const k = 0.15 + 0.5 * Math.sqrt(u.w);
        m.scale.set(k * Math.min(1, u.w * 9), 1, k * Math.min(1, u.w * 9));
      }
    },
    dispose() {
      cloud.geometry.dispose();
      g.dispose();
      mat.dispose();
      drops.dispose();
      disc.dispose();
    },
  };
}

// ---------------------------------------------------------------- a line on the ground: open = stepping stones, closed = a pond
/** glass points that were already put on the floor, [[x, z], ...] -> { c: [x, z], pts, pond } in garden units, rounded so that a saved one is the same. */
export function readPath(lines) {
  let P = lines.reduce((a, b) => (b.length > a.length ? b : a), []);
  if (!P.length) P = [[0, 0]];
  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  let len = 0;
  for (let i = 1; i < P.length; i++) len += D(P[i], P[i - 1]);
  const pond = P.length > 6 && len > 1.2 && D(P[0], P[P.length - 1]) < 0.3 * len;
  if (len < 0.35) P = [P[0], [P[0][0] + 0.01, P[0][1]]];
  const all = pond ? [P] : lines.filter((l) => l.length),
    flat = all.flat();
  const xs = flat.map((p) => p[0]),
    zs = flat.map((p) => p[1]),
    c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2];
  return {
    c: c.map(r3),
    pond,
    pts: all.map((l) =>
      l.filter((_, i) => i % Math.max(1, Math.ceil(l.length / 60)) === 0 || i === l.length - 1).map(([x, z]) => [r3(x - c[0]), r3(z - c[1])]),
    ),
  };
}
const walk = (P, gap, fn) => {
  let left = 0;
  fn(P[0], 0);
  for (let i = 1, k = 1; i < P.length; i++) {
    const a = P[i - 1],
      b = P[i],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let t = gap - left;
    for (; t <= l; t += gap) fn([lerp(a[0], b[0], t / l), lerp(a[1], b[1], t / l)], k++);
    left = l - (t - gap);
  }
};
export function makePath(data, place, at) {
  const root = new THREE.Group(),
    R = rng(5),
    y = (x, z) => groundAt(at.x + x, at.z + z) - groundAt(at.x, at.z),
    parts = [],
    tones = [0xc9bca8, 0xb5a690, 0xd9cdb8, 0xa89a8a],
    put = (x, z, w, h) => {
      const g = place.stone(w, h, w * (0.7 + R() * 0.25), tones[(R() * 4) | 0], R);
      g.rotateY(R() * 3);
      g.translate(x, y(x, z) + h * 0.28, z);
      parts.push(g);
    };
  if (data.pond) {
    let P = data.pts[0];
    for (let t = 0; t < 2; t++)
      P = P.map((q, i) => {
        const a = P[(i + P.length - 1) % P.length],
          b = P[(i + 1) % P.length];
        return [(a[0] + 2 * q[0] + b[0]) / 4, (a[1] + 2 * q[1] + b[1]) / 4];
      });
    const c = P.map((p) => new THREE.Vector2(...p)),
      inner = P.map((p) => [p[0] * 0.62, p[1] * 0.62]),
      pos = [],
      uv = [],
      ix = [],
      n = P.length;
    P.forEach((p, i) => {
      pos.push(p[0], 0.05, p[1], inner[i][0], 0.05, inner[i][1]);
      uv.push(0, 1, 0.7, 1);
      const j = (i + 1) % n;
      ix.push(i * 2, i * 2 + 1, j * 2, j * 2, i * 2 + 1, j * 2 + 1);
    });
    let F = [];
    try {
      F = THREE.ShapeUtils.triangulateShape(c, []);
    } catch (_) {
      /* a knot: the ring is enough */
    }
    for (const f of F) ix.push(...f.map((k) => k * 2 + 1));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    const m = new THREE.Mesh(g, place.waterMat);
    m.material.side = THREE.DoubleSide;
    m.renderOrder = 3;
    m.userData.noShadow = 1;
    root.add(m);
    walk([...P, P[0]], 0.27, ([x, z]) => put(x * 1.03, z * 1.03, 0.25 + R() * 0.12, 0.16 + R() * 0.08));
  } else for (const l of data.pts) walk(l, 0.46, ([x, z], i) => put(x + (i % 2 ? 0.06 : -0.06), z, 0.42 + R() * 0.1, 0.13));
  if (parts.length) {
    const m = new THREE.Mesh(mergeGeometries(parts), place.solidMat);
    m.receiveShadow = true;
    root.add(m);
  }
  return {
    root,
    dispose: () =>
      root.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
      }),
  };
}
export const pathPicture = (d) => {
  const c = document.createElement('canvas');
  c.width = c.height = 160;
  const x = c.getContext('2d'),
    all = (d.pts || [[[0, 0]]]).flat(),
    k = 58 / Math.max(0.3, ...all.map((p) => Math.max(Math.abs(p[0]), Math.abs(p[1]))));
  x.lineJoin = x.lineCap = 'round';
  x.translate(80, 80);
  x.beginPath();
  for (const l of d.pts || []) {
    l.forEach(([a, b], i) => (i ? x.lineTo(a * k, b * k) : x.moveTo(a * k, b * k)));
    if (d.pond) x.closePath();
    else x.lineTo(l[l.length - 1][0] * k + 0.1, l[l.length - 1][1] * k);
  }
  if (d.pond) {
    x.fillStyle = '#5cc3ee';
    x.fill();
  }
  x.lineWidth = d.pond ? 14 : 26;
  x.setLineDash(d.pond ? [1, 19] : [1, 34]);
  x.strokeStyle = '#b9a88e';
  x.stroke();
  return c.toDataURL();
};
/** 0 where the grass must go, 1 where it stays */
export const pathRoom = (t, x, z) => {
  const d = t.data;
  if (!d.pts) return 1;
  const a = (x - t.x) / t.s,
    b = (z - t.z) / t.s;
  let m = 9;
  for (const l of d.pts) {
    let c = false;
    for (let i = 0, k = l.length - 1; i < l.length; k = i++) {
      const [x1, y1] = l[k],
        [x2, y2] = l[i],
        dx = x2 - x1,
        dy = y2 - y1,
        e = clamp(((a - x1) * dx + (b - y1) * dy) / (dx * dx + dy * dy || 1e-9));
      if (i || d.pond) m = Math.min(m, Math.hypot(a - x1 - e * dx, b - y1 - e * dy));
      if (y1 > b !== y2 > b && a < ((x2 - x1) * (b - y1)) / (y2 - y1) + x1) c = !c;
    }
    if (d.pond && c) return 0;
  }
  return clamp((m - 0.2) * 5);
};

// ---------------------------------------------------------------- a butterfly: whatever was drawn, folded along its middle
// body and feelers are one piece and the same for all, so all of them are drawn in one go (userData.crowd, worldkit-view.js)
let trunk = null;
function trunkOf() {
  if (!trunk) {
    const feel = [-1, 1].map((s) => new THREE.CylinderGeometry(0.014, 0.014, 0.36, 4).rotateZ(-s * 0.5).translate(s * 0.1, 0.52, 0.03));
    trunk = { geo: mergeGeometries([new THREE.CapsuleGeometry(0.075, 0.62, 4, 8), ...feel]), mat: new THREE.MeshLambertMaterial({ color: 0x4a3550 }), users: 0 };
  }
  trunk.users++;
  return trunk;
}
function trunkBack() {
  if (--trunk.users) return;
  trunk.geo.dispose();
  trunk.mat.dispose();
  trunk = null;
}
export function makeButterfly(t, kit, spotFor) {
  const half = (s) => {
      const P = t.art.points,
        o = [];
      for (let i = 0; i < P.length; i++) {
        const a = P[i],
          b = P[(i + 1) % P.length],
          ia = a[0] * s >= 0,
          ib = b[0] * s >= 0;
        if (ia) o.push(a);
        if (ia !== ib) {
          const f = a[0] / (a[0] - b[0]);
          o.push([0, lerp(a[1], b[1], f)]);
        }
      }
      return o;
    },
    pos = [],
    uv = [],
    ix = [];
  for (const s of [1, -1]) {
    const P = half(s);
    if (P.length < 3) continue;
    const from = pos.length / 3,
      c = P.map((p) => new THREE.Vector2(...p));
    let F = [];
    try {
      F = THREE.ShapeUtils.triangulateShape(c, []);
    } catch (_) {
      F = [];
    }
    P.forEach(([x, y]) => {
      pos.push(x, y, 0);
      uv.push(x / 2.3 + 0.5, y / 2.3 + 0.5);
    });
    for (const f of F) ix.push(...f.map((k) => k + from));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      pos.map((_, i) => (i % 3 === 2 ? 1 : 0)),
      3,
    ),
  );
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  const rest = pos.slice();
  const root = new THREE.Group(),
    fly = new THREE.Group(),
    wings = new THREE.Mesh(
      g,
      new THREE.MeshLambertMaterial({ map: kit.skin(t.art), side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.22 }),
    );
  wings.material.emissiveMap = wings.material.map;
  wings.castShadow = true;
  const T = trunkOf(),
    body = new THREE.Mesh(T.geo, T.mat);
  body.userData.crowd = 1;
  body.castShadow = true;
  fly.add(wings, body);
  root.add(fly);
  fly.scale.setScalar(0.3);
  fly.position.y = 1.6;
  const seed = [...t.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7),
    R = rng(Math.abs(seed)),
    me = { root, to: null, wait: 0, sit: 0, call: null };
  let y = 1.6,
    ph = R() * 9,
    vx = 0;
  me.centre = () => fly.getWorldPosition(new THREE.Vector3());
  me.dispose = () => {
    g.dispose();
    wings.material.map.dispose();
    wings.material.dispose();
    trunkBack();
  };
  me.tap = () => {
    me.sit = 0;
    me.to = null;
    me.loop = 1;
    kit.play('giggle', { who: 2 });
  };
  me.step = (dt, now) => {
    const night = kit.t < 0.25;
    if (!me.to || (me.wait -= dt) < 0) {
      me.to = spotFor(R, night);
      me.wait = 4 + R() * 6;
    }
    const P = root.position,
      [tx, ty, tz] = me.to,
      dx = tx - P.x,
      dz = tz - P.z,
      dy = ty - y,
      d = Math.hypot(dx, dz, dy),
      there = d < 0.12,
      sp = kit.calm ? 0.5 : 1.1;
    vx = lerp(vx, there ? 0 : (dx / (d || 1)) * sp, 0.04);
    if (!there) {
      P.x += vx * dt;
      P.z += (dz / (d || 1)) * sp * dt;
      y += ((dy / (d || 1)) * sp + Math.sin(now * 3.1 + ph) * 0.5 * Math.min(1, d)) * dt;
    }
    if (me.loop > 0) me.loop = Math.max(0, me.loop - dt);
    fly.position.y = y - P.y;
    fly.rotation.set(there ? -0.5 : -0.35, clamp(vx * 0.7, -0.8, 0.8), clamp(-vx * 0.3, -0.4, 0.4) + (me.loop || 0) * TAU);
    const speed = there ? 2.2 : 15,
      a = there ? 0.75 + 0.6 * Math.sin(now * speed + ph) : 0.35 + 0.85 * Math.sin(now * speed + ph),
      p = g.attributes.position,
      c = Math.cos(a),
      s = Math.sin(a);
    for (let i = 0; i < p.count; i++) {
      const x = rest[i * 3];
      p.setX(i, x * c);
      p.setZ(i, Math.abs(x) * s);
    }
    p.needsUpdate = true;
  };
  me.step(0, 0);
  return me;
}

// ---------------------------------------------------------------- an animal
// A garden animal is hardly ever drawn flying: a shape that the reader takes for wings, though it stands on two or more legs, is read again as a
// walker seen from the side. Two humps joined by a waist without legs stay what they are.
function readSide(art, want) {
  const plan = readCreature(art.points, art.relief, art.tex, { want });
  if (plan.animal) return plan;
  if (plan.gait !== 'flutter' || footed(art.points) < 2) return plan;
  return readCreature(art.points, art.relief, art.tex, { view: 'side' });
}
// how many separate pieces of the outline reach down to the ground
function footed(P) {
  let lo = 1e9,
    hi = -1e9;
  for (const p of P) {
    lo = Math.min(lo, p[1]);
    hi = Math.max(hi, p[1]);
  }
  const y = lo + 0.12 * (hi - lo),
    X = [];
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length];
    if (p[1] > y !== q[1] > y) X.push(p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0]));
  });
  X.sort((a, b) => a - b);
  let n = 0;
  for (let i = 0; i + 1 < X.length; i += 2) if (X[i + 1] - X[i] > 0.05) n++;
  return n;
}
export function makeAnimal(t, kit, worldOf) {
  const art = t.art,
    base = 0.62,
    root = new THREE.Group(),
    last = { s: t.s },
    world = Object.create(worldOf, { bounds: { value: { ...worldOf.bounds }, writable: true } }); // the same garden, but a long animal has to stop earlier
  const plan = readSide(art, t.data.want);
  const c = makeCreature(plan, {
    kind: 'pet',
    size: base * t.s,
    calm: kit.calm,
    texture: kit.skin(art),
    want: t.data.want,
    look: t.data.look,
    anchor: root,
    say: (n, C, x) => worldOf.say(n, C, x),
  });
  root.add(c.object);
  c.place(t.x, t.z);
  let use = () => {};
  c.object.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const G = o.geometry;
    G.userData.lists ||= { full: [...G.index.array], coarse: coarser(G, 5000), shadow: coarser(G, 800) };
    use = levels(o, G.userData.lists);
  });
  const follow = () => root.position.set(c.x, kit.ground(c.x, c.z), c.z);
  // While it plays on something, a call has to wait until it is down again (garden-play.js sees `later` and lets it off).
  const wish = c.wish;
  c.wish = (what, a) => {
    if (!me.ride || !['come', 'go', 'run', 'eat', 'play'].includes(what)) return wish(what, a);
    me.later = () => wish(what, a);
    return c;
  };
  const me = {
    root,
    c,
    grows: true,
    busy: 0,
    fresh: 0,
    world,
    /** How it is carried along by a swing, a slide or a boat. at(dt) -> { x, y, z, tilt, fit, h }: place of its feet, how far it leans on the glass,
        its size there, the way it looks. When creatures.js knows the wish `ride`, only rideOn, rideOff and rideStep change. */
    ride: null,
    fit: 1,
    later: null,
    wish9: wish,
    rideOn(at) {
      me.ride = at;
      c.go = null;
      c.root.rotation.order = 'ZYX'; // so that leaning is always leaning to the side of the glass
    },
    rideOff() {
      me.ride = null;
      c.held = null;
      if (c.mode === 'sit') c.mode = 'awake';
      me.size9(1);
    },
    /** Its size without what a small window or boat makes of it. */
    full: () => base * t.s * me.small,
    size9(k) {
      me.fit = k;
      c.size = me.full() * k; // not resize(): that wobbles, and this happens in every picture
    },
    rideStep(dt) {
      const q = me.ride(dt),
        y = kit.ground(q.x, q.z);
      if (!me.ride) return;
      c.x = q.x;
      c.z = q.z;
      c.air = q.y - y;
      c.held = { x: q.x, z: q.z, y: c.air };
      if (q.h !== undefined) c.heading = q.h;
      me.size9(q.fit);
      c.update(dt, world);
      c.root.rotation.z = q.tilt;
      root.position.set(q.x, q.y, q.z);
    },
    /** Half the length of the whole drawing, tail and all. */
    half: () => plan.box.w * 0.5 * c.size + 0.06,
    /** From middle to middle on both sides, at the depth z. */
    side(z) {
      const b = world.bounds;
      return b.x1 + b.flare * (b.z1 - z) - c.radius * 0.9;
    },
    /** The full body for one or two animals; in a crowd nobody misses the finest triangles. */
    crowd(on, k, dt) {
      use(on ? 'coarse' : 'full');
      if (Math.abs(k - me.small) < 0.003) return;
      me.small = lerp(me.small, k, 1 - Math.exp(-dt * 3));
      c.resize(me.full() * me.fit);
    },
    small: 1,
    step(dt) {
      if (last.s !== t.s) me.resized(t.s);
      if (me.ride) return me.rideStep(dt);
      // somebody else moved the root (thrown back from the bin, the screen turned): the creature goes along
      if (Math.hypot(root.position.x - c.x, root.position.z - c.z) > 0.6) c.place(root.position.x, root.position.z);
      c.still(kit.chosen === t); // who is chosen does not stroll away from under the finger
      c.update(dt, world);
      // whoever was put or grew half off the screen comes back in
      const e = me.side(c.z);
      if (Math.abs(c.x) > e) c.x = lerp(c.x, Math.sign(c.x) * e, 1 - Math.exp(-dt * 5));
      if (me.fresh > 0 && (me.fresh -= dt) <= 0) c.hold = false;
      follow();
    },
    carry(dt) {
      c.held = { x: root.position.x, z: root.position.z, y: 0.3 };
      c.update(dt, world);
    },
    held(on) {
      if (on) {
        playLeave(kit, t);
        c.wish('wake');
      } else {
        c.held = null;
        me.put = performance.now(); // the child's place counts
        c.home = c.home && { ...c.home, x: root.position.x, z: root.position.z };
        playDropped(kit, t);
      }
    },
    resized(s) {
      last.s = s;
      c.resize(base * s * me.small * me.fit);
    },
    tap() {
      c.wish(Math.random() < 0.5 ? 'giggle' : 'jump');
      kit.play('giggle', { who: c.id % 3 });
    },
    change(part, a) {
      if (a.points !== art.points && a.points.join() !== art.points.join()) return false;
      c.setTexture(kit.skin(a));
      return true;
    },
    dispose: () => c.dispose(),
  };
  follow();
  c.update(0.016, world);
  return me;
}
