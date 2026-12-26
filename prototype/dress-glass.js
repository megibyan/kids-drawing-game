// The golden mirror that stands on the dress-up stage, in every place, and leads to the magic mirror. Like the curtains it belongs to the edge of the
// picture: it stands before everybody, always whole, beside the column of buttons (or under it) and above the row. The camera leaves room for it (MIRROR.share).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp } from './look-kit.js';
import { frameShape } from './dress-mirror.js';
import { faceIn } from './dress-pics.js';

const A = 0.25,
  B = 0.4, // half sizes of the glass
  FEET = 0.2, // below the glass
  TALL = 2 * B + FEET + 0.17,
  WIDE = 2 * (A + 0.1),
  Z = 1.15; // before the children, behind the curtain
let geo = null;
/** Frame and two curved feet, in one piece. */
function shape() {
  if (geo) return geo;
  const L = [frameShape(A, B)],
    put = (g, c) => {
      if (g.index) g = g.toNonIndexed();
      g.deleteAttribute('uv');
      const q = new THREE.Color(c),
        n = g.attributes.position.count,
        a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) a.set([q.r, q.g, q.b], i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      L.push(g);
    };
  for (const s of [-1, 1]) {
    const P = [
      [0.13, -B + 0.02, 0],
      [0.15, -B - 0.09, 0],
      [0.23, -B - 0.15, 0.02],
      [0.27, -B - 0.17, 0.05],
    ].map(([x, y, z]) => new THREE.Vector3(x * s, y, z));
    put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 14, 0.026, 8), 0xf4b63c);
    const e = new THREE.SphereGeometry(0.036, 12, 8);
    e.translate(0.275 * s, -B - 0.166, 0.055);
    put(e, 0xffdf94);
  }
  const bar = new THREE.CylinderGeometry(0.016, 0.016, 0.3, 8);
  bar.rotateZ(Math.PI / 2);
  bar.translate(0, -B - 0.085, 0);
  put(bar, 0xffdf94);
  return (geo = mergeGeometries(L));
}
const canvas = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
/** So much of the picture, from the left, belongs to the mirror. */
export const MIRROR = { now: 0.3, share: () => MIRROR.now };

export function standingMirror(kit, gold) {
  const root = new THREE.Group(),
    body = new THREE.Group(),
    N = 256,
    face = document.createElement('canvas');
  face.width = N;
  face.height = Math.round((N * B) / A);
  const map = new THREE.CanvasTexture(face);
  map.colorSpace = THREE.SRGBColorSpace;
  const glassG = new THREE.CircleGeometry(1, 48),
    glass = new THREE.Mesh(glassG, new THREE.MeshBasicMaterial({ map, transparent: true, fog: false })),
    // a bright band that goes over the glass now and then, and a star that lights up on the gold
    bandT = canvas(128, 128, (g) => {
      const q = g.createLinearGradient(0, 24, 128, 104);
      for (const [a, c] of [
        [0.36, 0],
        [0.44, 0.75],
        [0.52, 0.8],
        [0.56, 0.1],
        [0.6, 0.45],
        [0.64, 0],
      ])
        q.addColorStop(a, `rgba(255,255,255,${c})`);
      g.fillStyle = q;
      g.fillRect(0, 0, 128, 128);
    }),
    starT = canvas(64, 64, (g) => {
      g.translate(32, 32);
      const q = g.createRadialGradient(0, 0, 0, 0, 0, 30);
      q.addColorStop(0, 'rgba(255,255,255,1)');
      q.addColorStop(0.25, 'rgba(255,240,180,.9)');
      q.addColorStop(1, 'rgba(255,210,90,0)');
      g.fillStyle = q;
      g.beginPath();
      for (let i = 0; i < 8; i++) g.lineTo(Math.cos((i * Math.PI) / 4) * (i % 2 ? 6 : 31), Math.sin((i * Math.PI) / 4) * (i % 2 ? 6 : 31));
      g.fill();
    }),
    shine = (map9) => new THREE.MeshBasicMaterial({ map: map9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
    band = new THREE.Mesh(glassG, shine(bandT)),
    star = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), shine(starT)),
    frame = new THREE.Mesh(shape(), gold);
  glass.scale.set(A, B, 1);
  band.scale.set(A, B, 1);
  band.position.z = 0.004;
  band.renderOrder = 7;
  star.position.z = 0.06;
  star.renderOrder = 8;
  body.add(frame, glass, band, star);
  root.add(body, kit.shadow(0.34));
  root.traverse((o) => {
    o.raycast = () => {};
    o.frustumCulled = false;
    o.userData.noPick = o.userData.noShadow = 1;
  });
  root.visible = false;
  kit.world.add(root);

  let shown = '',
    R = null, // where it is on the glass of the device: { x, y, w, h } in logical px, y = its foot
    col = { r: 104, b: 230 },
    n = 0,
    key = '',
    t = 0,
    hop = 9,
    starAt = 0;
  /** Whoever stands on the stage looks out of the glass. */
  function paint(K) {
    const g = face.getContext('2d'),
      h = face.height,
      back = () => {
        const q = g.createLinearGradient(0, 0, N, h);
        q.addColorStop(0, '#f4fbff');
        q.addColorStop(0.5, '#bfe0fa');
        q.addColorStop(1, '#93b9ec');
        g.fillStyle = q;
        g.fillRect(0, 0, N, h);
      };
    back();
    map.needsUpdate = true;
    if (!K) return;
    const my = shown,
      img = new Image();
    img.onload = () => {
      if (my !== shown) return;
      back();
      const s = N * 0.98;
      g.drawImage(img, (N - s) / 2, h * 0.27, s, s);
      const q = g.createLinearGradient(0, h * 0.7, 0, h * 0.94);
      q.addColorStop(0, 'rgba(147,185,236,0)');
      q.addColorStop(1, 'rgba(147,185,236,1)');
      g.fillStyle = q;
      g.fillRect(0, h * 0.7, N, h * 0.3);
      map.needsUpdate = true;
      if (kit.view) kit.view.stale();
    };
    img.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round">${faceIn(K)}</svg>`);
  }
  /** Where the buttons of the left column end. */
  function measure() {
    const L = kit.root.querySelectorAll('.col.l>*'),
      q = kit.root.getBoundingClientRect(),
      k = kit.W / q.width;
    if (!q.width) return; // the world is out of sight: what is known stays
    let r = 0,
      b = 0;
    for (const e of L) {
      const p = e.getBoundingClientRect();
      if (!p.width) continue;
      r = Math.max(r, (p.right - q.left) * k);
      b = Math.max(b, (p.bottom - q.top) * k);
    }
    if (r) col = { r, b };
  }
  return {
    get rect() {
      return root.visible ? R : null;
    },
    hit: (p) => root.visible && !!R && Math.abs(p[0] - R.x) < R.w / 2 + 12 && p[1] > R.y - R.h - 12 && p[1] < R.y + 14,
    press() {
      hop = 0;
      t = 0;
    },
    step(dt, now, { on, foot, kid }) {
      root.visible = !!on;
      if (!on) {
        R = null;
        return;
      }
      const { W, H, port } = kit,
        k9 = `${W}x${H}`;
      if (k9 !== key || n++ % 30 === 0) measure();
      if (k9 !== key) R = null;
      key = k9;
      // ---- its place on the glass of the device
      const top = port ? col.b + 16 : H * 0.13,
        x0 = port ? W * 0.065 + 4 : Math.max(col.r + 14, W * 0.075),
        low = foot * H - 12,
        h9 = Math.min(low - top, H * (port ? 0.25 : 0.52), (W * (port ? 0.25 : 0.17) * TALL) / WIDE),
        h = Math.max(h9, 150),
        want = { x: x0 + (h * WIDE) / TALL / 2, y: low, w: (h * WIDE) / TALL, h };
      // it stands on the floor of the stage: not lower than the floor is there
      const V = kit.px(new THREE.Vector3(kit.cam.position.x, 0, Z));
      let z = Z;
      if (V[1] < low) want.y = Math.max(V[1], top + h);
      else {
        const f = kit.floorAt([want.x, low]);
        z = f ? clamp(f[1], -2, Z) : Z;
      }
      if (!R) R = want;
      else for (const q of ['x', 'y', 'w', 'h']) R[q] = lerp(R[q], want[q], 1 - Math.exp(-dt * 7));
      MIRROR.now = (want.x + want.w / 2 + 4) / W;
      const a = kit.plane([R.x, R.y], z),
        b = kit.plane([R.x, R.y - R.h], z);
      root.position.set(a[0], a[1], z);
      root.scale.setScalar(Math.max(0.05, (b[1] - a[1]) / TALL));
      body.position.y = B + FEET;
      // ---- it glints now and then
      t += dt;
      hop += dt;
      const calm = kit.calm,
        s = (t % 4.2) / 1.1;
      band.visible = s < 1;
      bandT.offset.set(calm ? 0 : lerp(0.75, -0.75, clamp(s)), 0);
      band.material.opacity = calm ? 0.5 * Math.sin(Math.PI * clamp(s)) : 1;
      const u = (t % 4.2) - 1.0;
      star.visible = u > 0 && u < 0.7;
      if (star.visible) {
        if (star.userData.k !== Math.floor(t / 4.2)) {
          star.userData.k = Math.floor(t / 4.2);
          starAt = [0.9, 2.2, 1.57, 0.3][star.userData.k % 4];
        }
        star.position.x = Math.cos(starAt) * (A + 0.03);
        star.position.y = Math.sin(starAt) * (B + 0.03) + (starAt === 1.57 ? 0.05 : 0);
        star.scale.setScalar(Math.max(0.01, Math.sin((u / 0.7) * Math.PI)) * 1.1);
        star.rotation.z = calm ? 0 : u * 1.2;
      }
      const j = hop < 0.45 ? Math.sin((hop / 0.45) * Math.PI) : 0;
      body.scale.setScalar(1 + 0.07 * j);
      body.rotation.set(-0.05, 0.16, calm ? 0 : Math.sin(now * 1.1) * 0.012);
      if (kid) {
        const id = [kid.id, kid.hair, kid.len, kid.hairC, kid.endC, kid.eye, kid.iris, kid.skin, kid.extra, kid.beard, kid.top, kid.vol, kid.f && JSON.stringify(kid.f)].join();
        if (id !== shown) {
          shown = id;
          paint(kid);
        }
      } else if (shown !== '-') {
        shown = '-';
        paint(null);
      }
    },
  };
}
