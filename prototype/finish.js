// What the child's toys are made of, how they hang, how they dance; and the shapes of the light-string bulbs.
// Toy units: the drawing fills -1..1, x right, y up, z towards the viewer.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { inHole, eyeHoles } from './relief.js';

export const FINISHES = ['glass', 'glitter', 'wool', 'metal', 'candy', 'glow'];
export const BULBS = ['round', 'star', 'heart', 'candle', 'icicle'];
export const DANCERS = ['bouncer', 'swinger', 'twirler', 'shaker', 'waver'];

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const random = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
const noPick = () => {};

// ---------------------------------------------------------------- light and time shared by every toy
const shared = { uT: { value: 0 }, uDay: { value: 0 } };
let calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export function setCalm(on) { calm = !!on; }
/** Call from tod(t): 0 night, .5 dusk, 1 day. Lanterns dim their halo and highlights follow the light. */
export function finishDay(t) { shared.uDay.value = clamp(t); }
const tick = () => { shared.uT.value = calm ? 3 : (performance.now() / 1000) % 3600; };

// ---------------------------------------------------------------- shading
const VERT_PARS = 'varying vec3 vO; varying vec3 vOn;\n';
const FRAG_PARS = /* glsl */`
varying vec3 vO; varying vec3 vOn;
uniform float uT, uDay, uPlanar;
uniform mat3 normalMatrix;
float white; float rim; vec3 glint;
vec3 hash3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
vec3 rainbow(float k) { return .5 + .5 * cos(6.2832 * (k + vec3(0., .33, .67))); }
float whiteness(vec3 c) { return smoothstep(.72, .9, min(c.r, min(c.g, c.b))); }
float box(vec2 p, vec2 c, vec2 s, float r, float soft) { vec2 q = abs(p - c) - s + r; return smoothstep(soft, -soft, length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r); }
// a flat plateau reads as a sticker; leaning the normals outwards makes any drawing look blown up
vec3 pillow(vec3 n, float k) { return normalize(n + vec3(vO.xy * k, 0.)); }
// a studio painted around the toy: one curved window, one low bounce light. n is in view space.
float window_(vec3 n) { vec2 p = n.xy; p.x += p.y * .16; float w = box(p, vec2(-.4, .52), vec2(.15, .17), .04, .025); return w * (1. - .75 * box(p, vec2(-.4, .52), vec2(.012, .3), .0, .012)) * (1. - .75 * box(p, vec2(-.4, .52), vec2(.3, .012), .0, .012)); }
float bounce_(vec3 n) { return smoothstep(.55, .8, dot(normalize(vec3(.62, -.62, .42)), n)) * smoothstep(.995, .9, length(n.xy)); }
// glitter: every flake is a tiny mirror with its own tilt. k = flakes per unit
vec4 flakes(vec3 p, float k) {
  vec3 q = p * k, i = floor(q - .5), best = vec3(0.); float d = 9.;
  for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) for (int z = 0; z < 2; z++) {
    vec3 c = i + vec3(x, y, z), h = hash3(c + 7.), v = c + .5 + (h - .5) * .8 - q; float e = dot(v, v); if (e < d) { d = e; best = h; }
  }
  return vec4(best, d);
}
`;
const NORMAL = (body) => `#include <normal_fragment_maps>\n{ vec3 oN = normalize(vOn);\n${body}\n normal = normalize(normalMatrix * oN) * faceDirection; }`;

const RECIPES = {
  glass: {
    mat: { roughness: .12, metalness: 0, transparent: true, side: THREE.DoubleSide },
    colour: `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .95, 1.), white * .8);`,
    normal: `oN = pillow(oN, .55);`,
    light: /* glsl */`
      float fz = 1. - abs(normal.z), edge = pow(fz, 2.2);
      vec3 c = diffuseColor.rgb, pearl = mix(vec3(1.), .55 + .6 * rainbow(fz * .9 + vO.y * .22 + vO.x * .12), .75);
      c = mix(c, vec3(.94, .97, 1.) * mix(vec3(1.), pearl, .55), white * .75);
      float night = mix(1., .62, uDay);
      if (!gl_FrontFacing) { // the far wall: light that came through the paint and pooled low on the inside
        float pool = smoothstep(1.3, .0, length(vO.xy - vec2(.22, -.42)));
        outgoingLight = c * (.35 + 1.15 * pool) * night; diffuseColor.a = mix(.95, .85, white);
      } else {
        float pool = smoothstep(1.15, .0, length(vO.xy - vec2(.2, -.38)));
        vec3 body = c * (.3 + .75 * pool * pool) * night + outgoingLight * .42;
        body = mix(body, c * c * .55 + outgoingLight * .25, edge * .7 * (1. - white)); // glass is deepest where you look along the wall
        float lip = smoothstep(.72, .97, fz); body += (mix(c, vec3(1.), .55) * lip * .55 + pearl * white * edge * .35) * mix(1., .8, uDay);
        float w = window_(normal), b = bounce_(normal);
        body = mix(body, vec3(1.25), w * .92) + mix(c, vec3(1.), .5) * b * .55;
        outgoingLight = body; diffuseColor.a = clamp(mix(.78, .62, white) + edge * .4 + w + b * .4 + pool * .1, 0., 1.);
      }`,
  },
  glitter: {
    mat: { roughness: .42, metalness: .1 },
    pars: 'vec4 flA, flB; float flM;',
    colour: /* glsl */`
      float px = length(fwidth(vO)), lod = clamp(log2(px * 34. / .3), 0., 3.), l0 = floor(lod); flM = smoothstep(.25, .75, lod - l0);
      flA = flakes(vO + 3.1, 34. / exp2(l0)); flB = flakes(vO + 3.1, 17. / exp2(l0));
      vec3 h = mix(flA.xyz, flB.xyz, step(.5, flM));
      diffuseColor.rgb = mix(diffuseColor.rgb * mix(.5, 1.25, h.x), mix(vec3(.72, .74, .84), .55 + .5 * rainbow(h.y), .62) * mix(.72, 1.1, h.x), white);`,
    normal: `vec3 t = mix(flA.xyz, flB.xyz, step(.5, flM)) - .5; oN = normalize(pillow(oN, .4) + t * .75);`,
    light: /* glsl */`
      vec3 h = mix(flA.xyz, flB.xyz, step(.5, flM));
      // which flakes catch the light depends on the way the toy faces, so they twinkle as it turns
      vec3 turn = normalize(normalMatrix * vec3(.3, .2, 1.));
      float ph = dot(h, vec3(3., 5., 7.)) + dot(turn, vec3(9., 7., 3.)) * (1. + h.z) + uT * (.25 + .5 * h.y);
      float tw = pow(.5 + .5 * sin(ph * 6.2832 * .5), 14.);
      vec3 spark = mix(sqrt(diffuseColor.rgb + .02) * 1.5, mix(vec3(1.), rainbow(h.x + h.z), .45) * 1.6, mix(.3, .6, white));
      outgoingLight = min(outgoingLight, vec3(1.4)) * .72 + diffuseColor.rgb * .16 + spark * tw * 1.4 + spark * .2 * step(.8, h.z) + vec3(1.) * bounce_(normalize(normalMatrix * pillow(normalize(vOn), .5))) * .08;`,
  },
  wool: {
    mat: { roughness: 1, metalness: 0 },
    pars: 'vec3 knitTilt; float knitH;',
    map: /* glsl */`
      const float K = 12.; vec2 q = vO.xy * K; q.y *= 1.12; float col = floor(q.x), fx = q.x - col - .5, sx = fx < 0. ? -1. : 1., ax = abs(fx);
      float yy = q.y - ax * 1.25, row = floor(yy), fy = yy - row - .5; vec2 l = vec2((ax - .25) / .25, fy / .5);
      knitH = clamp(1. - .62 * l.x * l.x - .55 * l.y * l.y, 0., 1.);
      float ply = sin((l.x * 1.4 + l.y * 2.6) * 3.6); float sharp = smoothstep(.55, .12, length(fwidth(q)));
      knitTilt = vec3(vec2(sx * l.x, l.y * .8) * .85 + vec2(sx * ply * .22, 0.) * sharp, 0.);
      vec2 mid = vec2(col + .5 + sx * .25, (row + .5 + .25 * 1.25) / 1.12); mid.y = (row + .5 + .3125) / 1.12;
      vec2 at = vMapUv + (vec2(mid.x, mid.y) / K - vO.xy) / 2.3 * .72 * uPlanar;
      diffuseColor *= texture2D(map, clamp(at, 0., 1.));`,
    colour: /* glsl */`
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .9, .76), white * .75);
      float side = smoothstep(.75, .25, abs(vOn.z)); knitH = mix(knitH, .62, side); knitTilt *= 1. - side;
      diffuseColor.rgb *= mix(.34, 1.12, smoothstep(.0, .75, knitH)); diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.06));`,
    normal: `oN = normalize(pillow(oN, .3) + knitTilt * sign(oN.z) * vec3(1., 1., 1.));`,
    light: `float f = pow(1. - abs(normal.z), 2.); outgoingLight = outgoingLight * 1.08 + diffuseColor.rgb * (.1 + f * .4);`,
  },
  metal: {
    mat: { roughness: .2, metalness: 1 },
    colour: `diffuseColor.rgb = mix(diffuseColor.rgb * .93 + .05, vec3(.8, .81, .86), white);`,
    // foil: smooth in the middle, pinched where it is sealed
    normal: /* glsl */`
      float a = atan(vO.y, vO.x), e = pow(rim, 2.5) * smoothstep(.3, .75, length(vO.xy));
      vec3 cr = vec3(sin(a * 46. + sin(a * 9.) * 3.), cos(a * 39. + 1.7 * sin(a * 7.)), 0.) * .34 * e;
      cr += vec3(sin(vO.y * 5. + vO.x * 3.), sin(vO.x * 6. - vO.y * 2.), 0.) * .11;
      oN = normalize(pillow(oN, .7) + cr);`,
    light: /* glsl */`
      vec3 n = normal, r = reflect(vec3(0., 0., -1.), n); float y = r.y + r.x * -.22;
      // horizon line, bright sky just above it, darker overhead, a second soft light at the top: that contrast is what says "metal"
      float sky = smoothstep(-.03, .04, y) * mix(1., .3, smoothstep(.04, .62, y)) + smoothstep(.6, .76, y) * smoothstep(1., .84, y) * .8;
      float low = smoothstep(.0, -.6, y) * .5 * smoothstep(-1.05, -.55, y) + .07;
      float lum = sky + low;
      vec3 c = diffuseColor.rgb, rich = pow(c, vec3(1.25)), m = rich * lum * mix(.98, 1.05, uDay) + rich * .1;
      m = mix(m, m * mix(vec3(1.0, .95, .88), vec3(.8, .9, 1.08), smoothstep(-.4, .5, y)), white);
      outgoingLight = m + min(outgoingLight, vec3(1.)) * .22 + mix(c, vec3(1.), .8) * window_(n) * 1.1 + mix(c, vec3(1.), .3) * pow(1. - abs(n.z), 3.) * .22;`,
  },
  candy: {
    mat: { roughness: .3, metalness: 0 },
    colour: /* glsl */`
      float sw = .5 + .5 * sin(atan(vO.y, vO.x) * 3. + length(vO.xy) * 5.);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(1., .93, .95), vec3(1., .62, .74), smoothstep(.42, .58, sw)), white * .85);`,
    normal: `oN = pillow(oN, .6);`,
    light: /* glsl */`
      float fz = 1. - abs(normal.z); vec3 c = diffuseColor.rgb;
      // jelly: light soaks in and leaves again at the thin edge, so shadows stay coloured
      vec3 deep = c * (.4 + .45 * smoothstep(-.7, .8, -vO.y)) + pow(c, vec3(.7)) * pow(fz, 1.6) * .5;
      float gl = smoothstep(.3, .0, length((normal.xy - vec2(-.3, .5)) * vec2(1., 1.7)));
      outgoingLight = outgoingLight * .55 + deep * mix(.8, .72, uDay) + vec3(1.) * gl * .85 + bounce_(normal) * .22 * mix(c, vec3(1.), .6);`,
  },
  glow: {
    mat: { roughness: .8, metalness: 0 },
    colour: `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.96, .5, .09), white * .96);`,
    normal: `float rib = sin(vO.y * 34.); oN = normalize(pillow(oN, .4) + vec3(0., cos(vO.y * 34.) * .3 * smoothstep(.09, .03, fwidth(vO.y)), 0.));`,
    light: /* glsl */`
      float d = length(vO.xy - vec2(0., -.1)), face = abs(normal.z), core = exp(-d * d * 3.2) * smoothstep(.35, .95, face), fl = 1. + .05 * sin(uT * 2.1 + vO.x) + .03 * sin(uT * 5.3);
      float rib = mix(1., .84 + .16 * sin(vO.y * 34.), smoothstep(.09, .03, fwidth(vO.y)));
      // coloured paper with a flame behind it: hot in the middle, deep and saturated where the paper turns away
      vec3 c = diffuseColor.rgb, edge = mix(pow(c, vec3(1.3)) * .55, vec3(.8, .2, .02), white);
      float hot = exp(-d * d * mix(2.6, 3.4, white)) * smoothstep(.2, .95, face);
      vec3 lamp = mix(edge, c * 1.05, smoothstep(.15, 1., face) * (.35 + .65 * exp(-d * d * 1.3))) * rib;
      lamp = mix(lamp, mix(c * 1.5 + vec3(.06, .05, .02) * max(c.r, max(c.g, c.b)), vec3(2.1, 1.6, .75), white), hot * mix(.8, 1., white)) + vec3(1., .7, .3) * core * mix(.25 * max(c.r, max(c.g, c.b)), .8, white);
      outgoingLight = lamp * fl * mix(1., 1.4, uDay) + outgoingLight * mix(.06, .2, uDay);`,
  },
};

let hero = (m) => m; export function setHero(h) { hero = h; } // keeps the child's paint true at every time of day
function material(finish, map, colour, planar) {
  const R = RECIPES[finish], m = new THREE.MeshStandardMaterial({ ...R.mat, map: map || null, color: colour });
  const own = { uPlanar: { value: planar ? 1 : 0 } };
  m.customProgramCacheKey = () => 'toy-' + finish;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shared, own);
    sh.vertexShader = VERT_PARS + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position; vOn = normal;');
    const plain = map ? '#include <map_fragment>' : '';
    const mapped = R.map && map ? R.map : R.map ? R.map.replace(/vec2 at[\s\S]*$/, '') : plain;
    sh.fragmentShader = FRAG_PARS + (R.pars || '') + '\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `rim = 1. - clamp(abs(vO.z) / .4, 0., 1.);\n${mapped}\nwhite = whiteness(diffuseColor.rgb);\n${R.colour}`)
      .replace('#include <normal_fragment_maps>', NORMAL(R.normal))
      .replace('#include <opaque_fragment>', `{ ${R.light} }\n#include <opaque_fragment>`);
  };
  return finish === 'metal' || finish === 'glow' ? m : hero(m, 'toy');
}

// ---------------------------------------------------------------- the outline, and points on the skin
function heightAt(geo) { // z of the front skin near x, y
  const p = geo.attributes.position.array, F = []; for (let i = 0; i < p.length; i += 3) if (p[i + 2] > 0) F.push(p[i], p[i + 1], p[i + 2]); const A = new Float32Array(F);
  return (x, y) => { let b = 1e9, z = 0; for (let i = 0; i < A.length; i += 3) { const dx = A[i] - x, dy = A[i + 1] - y, e = dx * dx + dy * dy; if (e < b) { b = e; z = A[i + 2]; } } return z; };
}
const ROUND = Array.from({ length: 49 }, (_, i) => [Math.cos(i / 48 * TAU) * .86, Math.sin(i / 48 * TAU) * .86]);
const insideOf = (pts) => (x, y) => { let w = 0; for (let i = 1; i < pts.length; i++) { const [x1, y1] = pts[i - 1], [x2, y2] = pts[i]; if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) w += y2 > y1 ? 1 : -1; } return w !== 0; };
function walk(pts, step, ins = insideOf(pts)) { // even points round the outline with the inward direction
  const acc = [0]; for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = acc[acc.length - 1], n = Math.max(12, Math.round(L / step)), P = [];
  for (let i = 0, k = 1; i < n; i++) { const t = i / n * L; while (k < pts.length - 1 && acc[k] < t) k++; const f = clamp((t - acc[k - 1]) / (acc[k] - acc[k - 1] || 1)); P.push([lerp(pts[k - 1][0], pts[k][0], f), lerp(pts[k - 1][1], pts[k][1], f)]); }
  return P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; if (!ins(p[0] + nx * .03, p[1] + ny * .03)) { nx = -nx; ny = -ny; } return { x: p[0], y: p[1], nx, ny }; });
}
function scatter(geo, n, seed, keep) { // n random points on the skin: position, normal, uv
  const R = random(seed), P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, I = geo.index, count = I.count / 3, area = new Float32Array(count + 1);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), out = [];
  for (let i = 0; i < count; i++) { a.fromBufferAttribute(P, I.getX(i * 3)); b.fromBufferAttribute(P, I.getX(i * 3 + 1)).sub(a); c.fromBufferAttribute(P, I.getX(i * 3 + 2)).sub(a); area[i + 1] = area[i] + b.cross(c).length(); }
  for (let tries = 0; out.length < n && tries < n * 12; tries++) {
    const t = R() * area[count]; let lo = 0, hi = count; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (area[m] <= t) lo = m; else hi = m; }
    const i = I.getX(lo * 3 + (R() * 3 | 0)), z = Math.abs(P.getZ(i)); if (R() > keep(z, P.getY(i))) continue;
    out.push({ x: P.getX(i), y: P.getY(i), z: P.getZ(i), nx: N.getX(i), ny: N.getY(i), nz: N.getZ(i), u: U.getX(i), v: U.getY(i) });
  }
  return out;
}
const painted = (g, c) => { const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };

// ---------------------------------------------------------------- wool: loose hairs and a blanket stitch round the edge (one mesh)
const NO_MAP = 9; // u of this and above means "thread, not paint"
function woolExtra(geo, pts, yarn) {
  const hairs = [...scatter(geo, 2200, 5, (z) => z < .13 ? 1 : .04), ...scatter(geo, 1300, 9, () => 1)], R = random(3);
  const pos = [], nor = [], uv = [], col = [], idx = [], d = new THREE.Vector3(), s = new THREE.Vector3(), q = new THREE.Vector3();
  for (const h of hairs) {
    d.set(h.nx + (R() - .5) * 1.3, h.ny + (R() - .5) * 1.3, h.nz + (R() - .5) * 1.3).normalize(); q.set(R() - .5, R() - .5, R() - .5); s.crossVectors(d, q).normalize().multiplyScalar(.0032);
    const l = .022 + R() * R() * .055, k = pos.length / 3, tone = .85 + R() * .3;
    pos.push(h.x - s.x, h.y - s.y, h.z - s.z, h.x + s.x, h.y + s.y, h.z + s.z, h.x + d.x * l, h.y + d.y * l, h.z + d.z * l);
    for (let i = 0; i < 3; i++) { nor.push(h.nx, h.ny, h.nz); uv.push(h.u, h.v); col.push(tone, tone, tone); } idx.push(k, k + 1, k + 2);
  }
  const hair = new THREE.BufferGeometry(); hair.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hair.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); hair.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); hair.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); hair.setIndex(idx);
  const holes = geo.userData.holes || [], z = heightAt(geo), in0 = insideOf(pts), ins = holes.length ? (x, y) => in0(x, y) && !inHole(holes, x, y) : in0, parts = [hair], rims = holes.map((p) => [...p, p[0]]); // holes are hemmed like the edge
  const thread = (curve, seg, r, round = 5) => { const t = painted(new THREE.TubeGeometry(curve, seg, r, round), yarn), u = t.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, NO_MAP + 1); parts.push(t); };
  const V = (x, y, h) => new THREE.Vector3(x, y, h), ring = [...walk(pts, .155, ins), ...rims.flatMap((p) => walk(p, .155, ins))];
  for (const p of ring) {
    let k = .115; while (k > .055 && !ins(p.x + p.nx * k * 1.7, p.y + p.ny * k * 1.7)) k -= .02;
    const x = p.x + p.nx * k, y = p.y + p.ny * k, h = z(x, y) + .012, hm = z(p.x + p.nx * k * .4, p.y + p.ny * k * .4) + .022;
    thread(new THREE.CatmullRomCurve3([V(x, y, h), V(p.x + p.nx * k * .4, p.y + p.ny * k * .4, hm), V(p.x - p.nx * .03, p.y - p.ny * .03, 0), V(p.x + p.nx * k * .4, p.y + p.ny * k * .4, -hm), V(x, y, -h)]), 8, .0165);
  }
  for (const e of [pts, ...rims]) { const w = walk(e, .07, ins); thread(new THREE.CatmullRomCurve3(w.map((p) => V(p.x - p.nx * .022, p.y - p.ny * .022, 0)), true), Math.min(220, Math.round(w.length * 1.36)), .019); }
  return mergeGeometries(parts);
}
function woolMaterial(map, colour) {
  const m = new THREE.MeshStandardMaterial({ map, color: map ? 0xffffff : colour, roughness: 1, vertexColors: true, side: THREE.DoubleSide });
  m.customProgramCacheKey = () => 'toy-hair';
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
    #ifdef USE_MAP
      if (vMapUv.x < ${NO_MAP}.) { vec3 c = texture2D(map, vMapUv).rgb; float w = smoothstep(.72, .9, min(c.r, min(c.g, c.b))); diffuseColor.rgb *= mix(c, vec3(1., .9, .76), w * .75); }
    #endif`).replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * .16;\n#include <opaque_fragment>'); };
  return hero(m);
}

// ---------------------------------------------------------------- candy: sugar crystals, thick on the rim, thin over the drawing
let crystalGeo, crystalMat;
function sugar() {
  if (!crystalGeo) {
    crystalGeo = new THREE.BoxGeometry(1, 1, 1);
    crystalMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .25, metalness: 0 });
    crystalMat.customProgramCacheKey = () => 'toy-sugar';
    crystalMat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, shared);
      sh.vertexShader = 'varying float vS;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvS = fract(instanceMatrix[3].x * 37.7 + instanceMatrix[3].y * 91.3);\n#endif');
      sh.fragmentShader = 'varying float vS; uniform float uT;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = outgoingLight * .75 + .2 + pow(.5 + .5 * sin(vS * 40. + uT * (1. + vS) + normal.x * 7.), 18.) * 1.3 * step(.45, vS);\n#include <opaque_fragment>');
    };
  }
  return [crystalGeo, crystalMat];
}
function sugarSpots(geo) {
  const P = scatter(geo, 560, 21, (z, y) => z < .16 ? 1 : z < .25 ? .3 : .03 + .05 * smooth((y + .1) / 1)), R = random(8), M = new Float32Array(P.length * 16), o = new THREE.Object3D();
  P.forEach((p, i) => { o.position.set(p.x + p.nx * .008, p.y + p.ny * .008, p.z + p.nz * .008); o.rotation.set(R() * 6, R() * 6, R() * 6); const s = .026 + R() * .032; o.scale.set(s, s * (.8 + R() * .5), s); o.updateMatrix(); o.matrix.toArray(M, i * 16); });
  return M;
}

// ---------------------------------------------------------------- glow: a soft halo in the toy's own colour
let haloTex;
function halo() {
  if (!haloTex) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, .85], [.25, .62], [.45, .3], [.7, .08], [1, 0]].forEach(([k, a]) => g.addColorStop(k, `rgba(255,255,255,${a})`)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); haloTex = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.setScalar(3.3); return s;
}
let probe;
function meanColour(tex, out) { // the paint's average; unpainted paper counts as candle light
  const img = tex && tex.image; if (!img) return out;
  if (!probe) { const c = document.createElement('canvas'); c.width = c.height = 8; probe = c.getContext('2d', { willReadFrequently: true }); }
  probe.drawImage(img, 0, 0, 8, 8); const d = probe.getImageData(0, 0, 8, 8).data, c = new THREE.Color(); let r = 0, g = 0, b = 0, n = 0;
  for (let y = 2; y < 6; y++) for (let x = 2; x < 6; x++) { const i = (y * 8 + x) * 4; c.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, THREE.SRGBColorSpace); if (Math.min(c.r, c.g, c.b) > .72) c.setRGB(1, .72, .34); r += c.r; g += c.g; b += c.b; n++; }
  out.setRGB(r / n, g / n, b / n); const k = clamp(1 - Math.max(out.r, out.g, out.b) / .25); // a dark lantern still leaks candle light
  return out.lerp(new THREE.Color(.55, .3, .1), k);
}

// ---------------------------------------------------------------- cap, wire hook and ribbon (one mesh, shared by all toys)
const YARN = ['#e8364c', '#22a873', '#a06cf5', '#3f8cf5', '#ff6fae'];
const RIBBONS = ['#e2263f', '#1f9d6b', '#8a4be6', '#2f7df0', '#ff6fae'];
const hardware = [];
let hardMat;
function hardwareFor(ribbon, neck) { // neck: a rod for drawings with a dip at the top (heart, cat), so the bow stays in sight
  const i = ((ribbon % RIBBONS.length) + RIBBONS.length) % RIBBONS.length, key = i + (neck ? RIBBONS.length : 0); if (hardware[key]) return hardware[key];
  const GOLD = '#ffc247', parts = [], metal = (g, m) => { const n = g.attributes.position.count; g.setAttribute('aMetal', new THREE.BufferAttribute(new Float32Array(n).fill(m), 1)); parts.push(g.index ? g.toNonIndexed() : g); };
  // crown cap with a scalloped, fluted skirt
  const cap = new THREE.LatheGeometry([[.16, -.1], [.188, -.112], [.196, -.1], [.176, -.04], [.16, .02], [.156, .07], [.134, .115], [.085, .14], [.001, .146]].map(([r, y]) => new THREE.Vector2(r, y)), 48), p = cap.attributes.position;
  for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), a = Math.atan2(z, x), low = clamp((.1 - y) / .16), f = 1 + .045 * Math.cos(a * 8) * low; p.setXYZ(k, x * f, y - .022 * low * low * Math.cos(a * 8), z * f); }
  cap.computeVertexNormals(); metal(painted(cap, GOLD), 1);
  const ring = new THREE.TorusGeometry(.062, .019, 7, 18); ring.translate(0, .2, 0); metal(painted(ring, GOLD), 1);
  const wire = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, .15, .012], [.012, .22, .02], [.018, .31, 0], [.07, .39, -.02], [.05, .47, -.05], [-.03, .475, -.08], [-.055, .42, -.1]].map((v) => new THREE.Vector3(...v))), 18, .013, 5); metal(painted(wire, '#ffd982'), 1);
  // bow: two puffy loops, two tails, a knot
  const c = new THREE.Color(RIBBONS[i]), shade = (g, f) => { const q = g.attributes.position, a = new Float32Array(q.count * 3); for (let k = 0; k < q.count; k++) { const m = f(q.getX(k), q.getY(k), q.getZ(k)); a.set([c.r * m, c.g * m, c.b * m], k * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  for (const s of [-1, 1]) {
    // a band that leaves the knot, turns round and comes back; seen from the front you look at its broad side and a little into it
    const N = 16, W = 4, pos = [], idx = [], tone = [];
    for (let k = 0; k <= N; k++) { const q = k / N * TAU, r = (1 - Math.cos(q)) / 2, x = r * .235, back = q > Math.PI, half = .028 + .055 * Math.sin(r * Math.PI * .56), up = Math.sin(q) * .05;
      for (let w = 0; w <= W; w++) { const v = w / W * 2 - 1; pos.push(x + .012 * v * v * r, v * half + up * .75 + r * .035, (back ? -1 : 1) * Math.sin(r * Math.PI) * .05 + .02 * (1 - v * v) * (back ? -1 : 1)); tone.push(back ? .42 : .8 + .35 * Math.cos((r - .55) * 3.4) - .12 * Math.abs(v)); } }
    for (let k = 0; k < N; k++) for (let w = 0; w < W; w++) { const p = k * (W + 1) + w; idx.push(p, p + W + 1, p + 1, p + 1, p + W + 1, p + W + 2); }
    const loop = new THREE.BufferGeometry(); loop.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); loop.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(tone.length * 2), 2)); loop.setIndex(idx);
    if (s < 0) { const q = loop.attributes.position; for (let k = 0; k < q.count; k++) q.setX(k, -q.getX(k)); loop.setIndex(idx.map((v, k) => idx[k % 3 === 1 ? k + 1 : k % 3 === 2 ? k - 1 : k])); }
    loop.computeVertexNormals(); { const a = new Float32Array(tone.length * 3); tone.forEach((m, k) => a.set([c.r * m, c.g * m, c.b * m], k * 3)); loop.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    loop.rotateZ(s * .16); loop.translate(0, .06, .18); metal(loop, 0);
    const tail = new THREE.BoxGeometry(.075, .27, .012, 2, 5, 1), t = tail.attributes.position;
    for (let k = 0; k < t.count; k++) { const v = .135 - t.getY(k), e = v / .27, notch = e > .99 ? (1 - Math.abs(t.getX(k)) / .0375) * .035 : 0; t.setXYZ(k, t.getX(k) * (.6 + e * .7) + s * (.03 + e * .11 + .02 * Math.sin(e * 5)), -v + notch, t.getZ(k) + .02 * Math.sin(e * 4.5) + e * .1); }
    tail.computeVertexNormals(); shade(tail, (x, y) => .72 + .3 * Math.abs(y) / .27); tail.scale(.72, .72, 1); tail.translate(0, .05, .17); metal(tail, 0);
  }
  const knot = new THREE.SphereGeometry(.05, 10, 8); knot.scale(.8, .9, .7); knot.translate(0, .06, .19); metal(shade(knot, () => 1), 0);
  if (neck) { const rod = new THREE.CylinderGeometry(.045, .06, .4, 10); rod.translate(0, -.24, 0); metal(painted(rod, GOLD), 1); }
  return hardware[key] = mergeGeometries(parts);
}
function hardwareMaterial() {
  if (hardMat) return hardMat;
  hardMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: .26, side: THREE.DoubleSide });
  hardMat.customProgramCacheKey = () => 'toy-cap';
  hardMat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute float aMetal; varying float vMe;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMe = aMetal;');
    sh.fragmentShader = 'varying float vMe;\n' + sh.fragmentShader.replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMe; roughnessFactor = mix(.5, .24, vMe);')
      .replace('#include <opaque_fragment>', `{ vec3 r = reflect(vec3(0., 0., -1.), normal); float s = smoothstep(-.05, .1, r.y) * mix(1., .45, smoothstep(.1, .9, r.y)) + .18 + smoothstep(.9, 1., dot(normal, normalize(vec3(-.4, .55, .72)))) * .9;
        outgoingLight = mix(outgoingLight + diffuseColor.rgb * (.12 + .3 * pow(1. - abs(normal.z), 2.)), outgoingLight * .5 + diffuseColor.rgb * s * .8, vMe); }\n#include <opaque_fragment>`);
  };
  return hardMat;
}

// ---------------------------------------------------------------- putting it together
const extras = new WeakMap(); // body geometry -> { wool, sugar }: a shape hung twice is only worked out once
const cached = (geo, key, make) => { const h = extras.get(geo) || {}; extras.set(geo, h); return h[key] || (h[key] = make()); };
const seedOf = (pts) => { let s = 0; for (const [x, y] of pts) s = (s * 31 + Math.round(x * 50) * 7 + Math.round(y * 50) * 13) | 0; return Math.abs(s); };

/**
 * Turn a toy from makeToy() into one of the six materials. Call again with another name to change it (cheap; the paint is kept).
 * o.points        closed outline used for puffGeometry (needed by wool's stitched rim); a circle is assumed without it
 * o.textureCanvas the child's 512px canvas; left out, the body's present map is kept and still is body.material.map
 * o.envMap        optional; scene.environment is used by itself
 * o.topper        no cap, no hook; stands on its foot
 * o.ribbon        0..4, else chosen from the drawing itself
 */
export function finishToy(toy, finish = 'glass', o = {}) {
  if (!RECIPES[finish]) finish = 'glass';
  const U = toy.userData, body = U.body || (U.body = toy.children.find((c) => c.isMesh)), old = body.material, planar = !(body.geometry.parameters && body.geometry.parameters.radius);
  const pts = o.points || U.points || ROUND; U.points = pts;
  let map = old.map || null; if (o.textureCanvas && (!map || map.image !== o.textureCanvas)) { if (map) map.dispose(); map = new THREE.CanvasTexture(o.textureCanvas); map.colorSpace = THREE.SRGBColorSpace; }
  if (map) map.anisotropy = 4;
  if (U.rig === undefined) { // first time: swap the plain cap for ours and hang everything from the hook
    for (const c of toy.children.slice()) if (c !== body) { toy.remove(c); if (c.geometry) c.geometry.dispose(); }
    const topper = U.topper = !!o.topper, topperless = !topper, dip = Math.max(...pts.filter((p) => Math.abs(p[0]) < .34).map((p) => p[1]), -9), lift = topperless ? clamp(dip - (U.top ?? 1.3) + .3 - .06, 0, .34) : 0, top = (U.top ?? 1.3) - .3 + lift, pivot = topper ? -.8 : top + .47, rig = new THREE.Group(), hung = new THREE.Group();
    rig.position.y = pivot; hung.position.y = -pivot; rig.rotation.order = 'ZXY'; rig.add(hung); toy.add(rig); hung.add(body);
    if (!topper) { const ribbon = U.ribbon = Math.abs(o.ribbon ?? seedOf(pts)) % 5, cap = new THREE.Mesh(hardwareFor(ribbon, lift > .07), hardwareMaterial()); cap.position.y = top + .04; cap.castShadow = true; hung.add(cap); U.cap = cap; }
    Object.assign(U, { rig, hung, pivot, seed: seedOf(pts) });
  }
  const colour = U.colour || (U.colour = old.color.clone());
  if (U.extra) { body.remove(U.extra); if (U.extra.isInstancedMesh) U.extra.dispose(); else U.extra.material.dispose(); U.extra = null; }
  body.material = material(finish, map, colour, planar); if (o.envMap) body.material.envMap = o.envMap; if (old !== body.material) old.dispose();
  body.castShadow = true; body.onBeforeRender = tick; U.finish = finish;
  const ribbon = U.ribbon ?? 0; let x = null;
  if (finish === 'wool') { x = new THREE.Mesh(cached(body.geometry, 'wool', () => woolExtra(body.geometry, pts, YARN[ribbon % 5])), woolMaterial(map, colour)); }
  if (finish === 'candy') { const M = cached(body.geometry, 'sugar', () => sugarSpots(body.geometry)); x = new THREE.InstancedMesh(...sugar(), M.length / 16); x.instanceMatrix.array.set(M); }
  if (finish === 'glow') {
    x = halo(); let seen = -1, when = 0; const c = new THREE.Color().copy(colour); if (map) meanColour(map, c);
    x.onBeforeRender = () => { const t = performance.now(); if (map && map.version !== seen && t - when > 250) { seen = map.version; when = t; meanColour(map, c); } x.material.color.copy(c).multiplyScalar(lerp(1.5, .75, shared.uDay.value) * (calm ? 1 : 1 + .06 * Math.sin(t / 480))); };
  }
  if (x) { x.raycast = noPick; x.castShadow = false; body.add(x); U.extra = x; }
  return toy;
}
/** Frees what belongs to this toy alone (materials and paint texture). Shared geometry stays. */
export function disposeToy(toy) { const U = toy.userData; if (U.extra) { if (U.extra.isInstancedMesh) U.extra.dispose(); else U.extra.material.dispose(); } if (U.body) { if (U.body.material.map) U.body.material.map.dispose(); U.body.material.dispose(); } }

// one of every toy surface, so that their shaders can be built before the first toy hangs
export function prewarm(renderer) {
  const g = new THREE.Group(), cv = document.createElement('canvas'); cv.width = cv.height = 8; const geo = new THREE.PlaneGeometry(.02, .02, 2, 2);
  for (const f of FINISHES) { const t = new THREE.Group(), b = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(cv) })); t.add(b); t.userData.body = b; t.userData.top = 1; finishToy(t, f); g.add(t); }
  g.add(new THREE.Mesh(eyesGeometry(), eyesMaterial())); const im = new THREE.InstancedMesh(bulbs.round, bulbMaterial(), 1); im.setColorAt(0, new THREE.Color(1, 1, 1)); g.add(im);
  g.traverse((o) => { o.frustumCulled = false; o.castShadow = o.receiveShadow = !!o.isMesh; }); g.scale.setScalar(1e-6); g.position.set(0, 2, 0); return g;
}

// ---------------------------------------------------------------- the dance
const keys = (f, K) => { let i = 1; while (i < K.length - 1 && f > K[i][0]) i++; const a = K[i - 1], b = K[i]; return lerp(a[1], b[1], smooth((f - a[0]) / (b[0] - a[0]))); };
const B_Y = [[0, .97], [.14, 1.2], [.4, .98], [.62, 1.07], [.84, .76], [1, .97]], B_H = [[0, 0], [.3, 1], [.66, 0], [1, 0]];
const S_T = [[0, -1], [.1, -1.12], [.42, .92], [.5, 1], [.6, 1.12], [.92, -.92], [1, -1]];
const T_S = [[0, 0], [.1, -.07], [.44, 1.06], [.54, .985], [.62, 1], [1, 1]], T_Y = [[0, 1], [.1, .84], [.26, 1.16], [.48, .9], [.6, 1.03], [.75, 1], [1, 1]];
const K_E = [[0, 0], [.08, .0], [.2, 1], [.6, .75], [1, 0]];
/**
 * Pure: the same input gives the same pose. t seconds, beat = running beat count (3.25 = a quarter past beat 3),
 * energy 0..1, seed picks the dancer (or pass its name). Angles in radians, lengths in toy units, scales keep the volume.
 */
export function pose(t, beat, energy, seed, out = {}) {
  const who = typeof seed === 'string' ? DANCERS.indexOf(seed) : Math.abs(Math.floor(seed)) % 5, s = typeof seed === 'string' ? 0 : (seed * .618) % 1, e = clamp(energy) * (calm ? .3 : 1);
  const f = ((beat % 1) + 1) % 1, two = (((beat / 2) % 1) + 1) % 1, four = (((beat / 4) % 1) + 1) % 1;
  let sy = 1, tilt = .025 * Math.sin(t * 1.3 + s * 6) * (1 - e), lean = 0, spin = 0, hop = 0, x = 0;
  if (who === 0) { sy = keys(f, B_Y); hop = keys(f, B_H) * .2; tilt += .09 * Math.sin(beat * Math.PI) * e; }
  if (who === 1) { const a = keys(two, S_T), late = keys((two + .93) % 1, S_T); tilt += a * .5 * e; spin = late * .3 * e; sy = 1 + .1 * (1 - Math.abs(a)) - .03; }
  if (who === 2) { spin = calm ? .2 * Math.sin(beat * Math.PI / 2) * e : keys(four, T_S) * TAU * smooth(e * 5); sy = keys(four, T_Y); hop = .1 * Math.sin(clamp((four - .12) / .36) * Math.PI); tilt += .14 * Math.sin(clamp((four - .5) / .5) * TAU) * (1 - four) * e; }
  if (who === 3) { const k = keys(two, K_E); tilt += k * .24 * Math.sin(beat * TAU * 2) * e; x = k * .05 * Math.sin(beat * TAU * 2 - .8); sy = 1 - .16 * keys(two, [[0, 0], [.1, 1], [.24, -.6], [.5, 0], [1, 0]]) + .05 * k * Math.cos(beat * TAU * 2); }
  if (who === 4) { const a = beat * Math.PI / 2; tilt += .26 * Math.sin(a) * e; lean = .22 * Math.sin(a * 2 - .6) * e; spin = .4 * Math.sin(a - .9) * e; x = .07 * Math.sin(a + .5); sy = 1 + .1 * Math.sin(a * 2 + .4); hop = .04 * (1 + Math.cos(a * 2)); }
  sy = lerp(1 + .012 * Math.sin(t * 1.7 + s * 9), sy, e);
  out.sy = sy; out.sx = 1 / Math.sqrt(sy); out.tilt = tilt; out.lean = lean; out.spin = spin; out.hop = hop * e; out.x = x * e; return out;
}

let eyesGeo, eyesMat;
function eyesGeometry() { // one eye of radius 1, looking forward
  if (eyesGeo) return eyesGeo;
  const part = (r, x, y, z, flat, c) => { const g = new THREE.SphereGeometry(r, 16, 12); g.scale(1, 1, flat); g.translate(x, y, z); return painted(g, c); };
  return eyesGeo = mergeGeometries([part(1, 0, 0, 0, .42, '#ffffff'), part(.64, 0, -.04, .24, .4, '#241c33'), part(.22, -.2, .22, .44, .4, '#ffffff'), part(.1, .2, -.24, .46, .4, '#ffffff')]);
}
function eyesMaterial() {
  if (eyesMat) return eyesMat;
  eyesMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .25 }); eyesMat.customProgramCacheKey = () => 'toy-eyes';
  eyesMat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = outgoingLight * .6 + diffuseColor.rgb * .42;\n#include <opaque_fragment>'); }; return eyesMat;
}
/** Where two eyes fit inside any silhouette: { x, y, gap, r }. Large, central and clear of the bow wins; never outside the drawing. */
export function eyeSpot(pts, holes = []) {
  let best = null, score = -9; const in0 = insideOf(pts), ins = (x, y) => in0(x, y) && !inHole(holes, x, y), seg = [pts, ...holes.map((p) => [...p, p[0]])].flatMap((q) => q.slice(1).map((b, i) => [q[i], b]));
  const room = (x, y) => { if (!ins(x, y)) return 0; let m = 9; for (const [[a, b], [c, d]] of seg) { const dx = c - a, dy = d - b, t = clamp(((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1e-9)); m = Math.min(m, Math.hypot(x - a - t * dx, y - b - t * dy)); } return m; };
  const top = Math.max(...pts.map((p) => p[1]));
  for (let y = -.8; y <= .85; y += .1) for (let x = -.8; x <= .81; x += .1) for (const gap of [.24, .2, .16, .12]) {
    if (!ins(x - gap, y) || !ins(x + gap, y) || (y > top - .42 && Math.abs(x) < .35 && gap < .2)) continue;
    const r = Math.min(gap * .74, room(x - gap, y) * .82, room(x + gap, y) * .82); if (r < .055) continue;
    const s = r * 7 - Math.abs(y - .22) * .55 - Math.abs(x) * .4; if (s > score) { score = s; best = { x, y, gap, r }; }
  }
  return best || { x: 0, y: 0, gap: .1, r: .08 };
}
/**
 * Wake a finished toy for the show. const d = awake(toy, { face: true, seed }); every frame d.update(t, beat, energy); at the end d.sleep().
 * dancer: a name from DANCERS, or left to the seed.
 */
export function awake(toy, { face = false, seed, dancer } = {}) {
  const U = toy.userData; if (!U.rig) finishToy(toy, U.finish || 'glass'); if (U.dance) U.dance.stop();
  const id = seed ?? U.seed ?? 0, who = dancer || id, P = {}, rig = U.rig, eyes = []; let born = null, bye = null;
  if (face) {
    const H = U.body.geometry.userData.holes, own = eyeHoles(H), e = own ? { r: Math.max(.08, Math.min(own[0].r, own[1].r) * .95) } : U.eyes || (U.eyes = eyeSpot(U.points, H)), z = heightAt(U.body.geometry); // holes the child drew as eyes are the eyes
    for (const s of [-1, 1]) { const m = new THREE.Mesh(eyesGeometry(), eyesMaterial()), h = own && own[s > 0 ? 1 : 0]; if (h) m.position.set(h.x, h.y, .2); else m.position.set(e.x + s * e.gap, e.y, z(e.x + s * e.gap, e.y) - e.r * .06); m.raycast = noPick; m.scale.setScalar(.001); U.hung.add(m); eyes.push(m); }
    eyes.r = e.r;
  }
  const rest = () => { rig.position.set(0, U.pivot, 0); rig.rotation.set(0, 0, 0); rig.scale.set(1, 1, 1); };
  const D = U.dance = {
    dancer: typeof who === 'string' ? who : DANCERS[who % 5],
    update(t, beat, energy = 1) {
      if (born === null) born = t; const k = bye === null ? smooth((t - born) / .6) : 1 - smooth((t - bye) / .5); if (bye !== null && k <= 0) { D.stop(); return false; }
      pose(t, beat, energy * k, who, P); rig.position.set(P.x, U.pivot + P.hop, 0); rig.rotation.set(P.lean, P.spin, P.tilt); rig.scale.set(P.sx, P.sy, P.sx);
      if (eyes.length) { const c = (t + (id * .37) % 3) % 3.1, lid = calm ? 1 : clamp(Math.abs(c - .09) / .09, .06, 1), r = eyes.r * Math.max(.001, k + .25 * Math.sin(k * Math.PI)); for (const m of eyes) m.scale.set(r, r * lid, r); }
      return true;
    },
    sleep(t) { if (t === undefined) D.stop(); else bye = t; },
    stop() { rest(); for (const m of eyes) U.hung.remove(m); eyes.length = 0; if (U.dance === D) U.dance = null; },
  };
  return D;
}

// ---------------------------------------------------------------- bulbs for the light strings
// Hanging point at the origin, body below it, front along +z. Vertex colours carry the shading, instance colour the light.
function bulb(parts) { return mergeGeometries(parts.map((g) => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; })); }
const toned = (g, f) => { const p = g.attributes.position, a = new Float32Array(p.count * 3); g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < p.count; i++) a.fill(f(n.getX(i), n.getY(i), n.getZ(i), p.getY(i)), i * 3, i * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const lit = (nx, ny, nz) => .62 + .3 * Math.max(0, nz) + .22 * Math.max(0, ny - nx * .5);
const socket = (r = .021, h = .034, n = 8) => { const g = new THREE.CylinderGeometry(r * .85, r, h, n, 1, false); g.translate(0, -h / 2 + .008, 0); return toned(g, () => .1); };
function flatShape(pts, scale, thick, drop) { // a pillow: outline, a raised inner ring, a middle point; front and back
  const n = pts.length, pos = [], idx = [], ringOf = (k, z) => pts.map(([x, y]) => pos.push(x * scale * k, y * scale * k, z) / 3 - 1);
  const e = ringOf(1, 0); for (const s of [1, -1]) { const m = ringOf(.62, thick * s), c = pos.push(0, 0, thick * 1.25 * s) / 3 - 1; for (let i = 0; i < n; i++) { const j = (i + 1) % n, t = [[e[i], e[j], m[j]], [e[i], m[j], m[i]], [m[i], m[j], c]]; for (const [a, b, d] of t) s > 0 ? idx.push(a, b, d) : idx.push(a, d, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.translate(0, -drop, 0); return g;
}
const starPts = Array.from({ length: 20 }, (_, i) => { const a = Math.PI / 2 + i * TAU / 20, r = [1, .74, .56, .74][i % 4]; return [Math.cos(a) * r, Math.sin(a) * r]; });
const heartPts = Array.from({ length: 22 }, (_, i) => { const t = -i / 22 * TAU; return [16 * Math.sin(t) ** 3 / 16, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]; });
const lathe = (prof, n) => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), n);
export const bulbs = {
  round: (() => { const g = new THREE.SphereGeometry(.05, 12, 9); g.scale(1, 1.08, 1); g.translate(0, -.066, 0); return bulb([toned(g, lit), socket()]); })(),
  star: bulb([toned(flatShape(starPts, .088, .026, .1), (x, y, z) => .55 + .5 * Math.abs(z)), socket()]),
  heart: bulb([toned(flatShape(heartPts, .074, .03, .064), (x, y, z) => .55 + .5 * Math.abs(z)), socket()]),
  candle: (() => { // a little candle standing on the wire with a bright flame
    const wax = lathe([[.0, .064], [.02, .062], [.023, .05], [.023, -.02], [.0, -.02]], 9), flame = lathe([[.0, .165], [.011, .135], [.022, .105], [.02, .083], [.0, .07]], 9), dish = lathe([[.046, -.012], [.04, -.026], [.0, -.03]], 10);
    return bulb([toned(wax, (x, y) => .34 + .1 * y - .08 * x), toned(flame, (x, y, z, h) => 1.25 - (h - .08) * 3), toned(dish, () => .14)]);
  })(),
  icicle: (() => { const g = lathe([[.0, -.205], [.009, -.17], [.013, -.13], [.021, -.095], [.023, -.06], [.032, -.03], [.03, -.006], [.0, .0]], 9); return bulb([toned(g, (x, y, z, h) => (.5 + .4 * Math.max(0, z) + .3 * Math.max(0, -x)) * (1 + h * -1.2)), socket(.024, .026)]); })(),
};
let bulbMat;
/** One material for every string: like the old MeshBasicMaterial, but the bulb has form. */
export const bulbMaterial = () => bulbMat || (bulbMat = new THREE.MeshBasicMaterial({ vertexColors: true }));
const BO = new THREE.Object3D();
/** Matrix for bulb i at p, with angle a round the tree. Flat shapes face outwards; neighbours tilt a little differently. */
export function bulbMatrix(kind, p, a, i, out = new THREE.Matrix4()) {
  const k = Math.sin(i * 12.9898) * 43758.5453, r = k - Math.floor(k) - .5; BO.position.copy(p); BO.rotation.set(kind === 'candle' ? 0 : -.12, Math.PI / 2 - a, kind === 'candle' || kind === 'icicle' ? r * .1 : r * .6, 'YXZ'); BO.scale.setScalar(kind === 'icicle' ? .85 + Math.abs(r) * .6 : 1); BO.updateMatrix(); return out.copy(BO.matrix);
}

// ---------------------------------------------------------------- button pictures
const svg = (s) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" aria-hidden="true">${s}</svg>`;
const CAP = '<path d="M24 2.2a3.4 3.4 0 0 1 3.2 4.5" fill="none" stroke="#d9971c" stroke-width="1.8" stroke-linecap="round"/><path d="M19 7h10l1.2 5.5H17.8z" fill="#ffc531"/><path d="M19 7h3l-.6 5.5h-3.6z" fill="#ffe28a"/>';
const ball = (fill, extra = '') => `<circle cx="24" cy="28" r="17" fill="${fill}"${extra}/>`;
const grad = (id, stops, at = 'cx=".36" cy=".3" r=".8"') => `<defs><radialGradient id="${id}" ${at}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient></defs>`;
const spark = (x, y, r, c = '#fff') => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z" fill="${c}"/>`;
const iconWool = () => { let s = ''; for (let r = 0; r < 6; r++) for (let c = -3; c <= 3; c++) { const x = 24 + c * 5.4, y = 14.5 + r * 5.6; if (Math.hypot(x - 24, y + 1 - 28) < 16) s += `<path d="M${x - 2.1} ${y - 1.6}l2.1 4.2l2.1-4.2" fill="none" stroke="#ffb3a8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`; } return s; };
const iconFuzz = () => Array.from({ length: 34 }, (_, i) => { const a = i / 34 * TAU, b = a + .14; return `M${(24 + Math.cos(a) * 16).toFixed(1)} ${(28 + Math.sin(a) * 16).toFixed(1)}L${(24 + Math.cos(b) * 19).toFixed(1)} ${(28 + Math.sin(b) * 19).toFixed(1)}`; }).join('');
const iconFlakes = () => { const R = random(12); let s = ''; for (let i = 0; i < 90; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 15.8, x = 24 + Math.cos(a) * r, y = 28 + Math.sin(a) * r, k = 1 + R() * 1.3; s += `<rect x="${(x - k).toFixed(1)}" y="${(y - k).toFixed(1)}" width="${(k * 2).toFixed(1)}" height="${(k * 2).toFixed(1)}" transform="rotate(${R() * 90 | 0} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${['#ff5fb4', '#ffd6f0', '#c81f86', '#ffe27a', '#ff8fd0', '#8fe3ff'][i % 6]}"/>`; } return s; };
const iconSugar = () => { const R = random(4); let s = ''; for (let i = 0; i < 70; i++) { const a = R() * TAU, r = i < 54 ? 14.6 + R() * 3 : Math.sqrt(R()) * 13, x = 24 + Math.cos(a) * r, y = 28 + Math.sin(a) * r; s += `<rect x="${(x - 1.4).toFixed(1)}" y="${(y - 1.4).toFixed(1)}" width="2.8" height="2.8" rx=".5" transform="rotate(${R() * 90 | 0} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${i % 3 ? '#fff' : '#e4f3ff'}"/>`; } return s; };
export const finishIcons = {
  glass: svg(grad('fiG', [[0, '#d8f7ff', .75], [.55, '#6fd0f5', .6], [.86, '#2a9fe0', .85], [1, '#1577bd']], 'cx=".56" cy=".66" r=".62"') + ball('url(#fiG)') + '<circle cx="24" cy="28" r="16" fill="none" stroke="#e9fbff" stroke-width="1.6" opacity=".8"/><path d="M12.5 25.5c.8-4.6 3.6-8 7.6-9.3l1.4 3.2l-5.6 7z" fill="#fff"/><path d="M32 39.5c3-1.6 5-4.2 5.7-7.3" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>' + CAP),
  glitter: svg(ball('#e6389c') + iconFlakes() + spark(16, 21, 6.5) + spark(32, 33, 5.5) + spark(31, 18.5, 3.6) + spark(41.5, 13, 5, '#ffd84a') + spark(6, 38, 4, '#ffd84a') + CAP),
  wool: svg(`<path d="${iconFuzz()}" stroke="#e8574a" stroke-width="1.6" stroke-linecap="round"/>` + ball('#e8574a') + iconWool() + CAP),
  metal: svg('<defs><linearGradient id="fiM" x1=".2" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#b87708"/><stop offset=".2" stop-color="#ffe9a0"/><stop offset=".36" stop-color="#fff"/><stop offset=".47" stop-color="#ffd04a"/><stop offset=".53" stop-color="#8a5200"/><stop offset=".72" stop-color="#e09c1c"/><stop offset=".9" stop-color="#ffe48c"/><stop offset="1" stop-color="#c07c10"/></linearGradient></defs>' + ball('url(#fiM)') + spark(16, 19, 5.5) + CAP),
  candy: svg(ball('#ff9db4') + '<circle cx="24" cy="28" r="15.6" fill="#fff"/>' + '<g fill="#ff4f78">' + Array.from({ length: 5 }, (_, i) => `<path transform="rotate(${i * 72} 24 28)" d="M24 28C24 21 28 15 35.5 15.7C32 12 28 11 24 11.2C20 16 20 23 24 28z"/>`).join('') + '</g>' + iconSugar() + '<ellipse cx="18" cy="20" rx="4.2" ry="2.4" transform="rotate(-38 18 20)" fill="#fff" opacity=".95"/>' + CAP),
  glow: svg(grad('fiL', [[0, '#fffbe0'], [.4, '#ffe06a'], [1, '#ff9a1f']], 'cx=".5" cy=".58" r=".6"') + grad('fiH', [[.5, '#ffd34a', .9], [1, '#ffb01f', 0]], '') + '<circle cx="24" cy="28" r="23" fill="url(#fiH)"/><circle cx="24" cy="28" r="14.5" fill="url(#fiL)"/><path d="M24 20c4 4.6 5.4 7.2 5.4 10a5.4 5.4 0 0 1-10.8 0c0-2.8 1.4-5.4 5.4-10z" fill="#ff8a1f"/><path d="M24 26c2 2.4 2.7 3.7 2.7 5.2a2.7 2.7 0 0 1-5.4 0c0-1.5.7-2.8 2.7-5.2z" fill="#fff6c2"/><g stroke="#ffc02e" stroke-width="2.4" stroke-linecap="round"><path d="M5 28H1.8M46.2 28H43M9.5 42.5l-2.2 2.2M38.5 42.5l2.2 2.2M9.5 13.5l-2.2-2.2M38.5 13.5l2.2-2.2"/></g>' + CAP),
};
const WIRE = '<path d="M3 8Q24 17 45 8" fill="none" stroke="#2f7a4f" stroke-width="2.8" stroke-linecap="round"/><rect x="20.5" y="10" width="7" height="7" rx="1.6" fill="#2f7a4f"/>';
export const bulbIcons = {
  round: svg('<circle cx="24" cy="29" r="19" fill="#ffd84a" opacity=".3"/>' + WIRE + '<circle cx="24" cy="29" r="13" fill="#ffc42e"/><ellipse cx="19.5" cy="24" rx="4" ry="3" transform="rotate(-35 19.5 24)" fill="#fff8d8"/>'),
  star: svg('<circle cx="24" cy="31" r="17" fill="#ffd84a" opacity=".3"/>' + WIRE + '<path d="M24 15.5l4.5 9.3l10.2 1.4l-7.4 7.1l1.8 10.1L24 38.6l-9.1 4.8l1.8-10.1l-7.4-7.1l10.2-1.4z" fill="#ffcf2e" stroke="#ffcf2e" stroke-width="3" stroke-linejoin="round"/><path d="M24 20l-2.7 6l-6 .9" fill="none" stroke="#fff8d8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'),
  heart: svg('<circle cx="24" cy="30" r="17" fill="#ff8fae" opacity=".3"/>' + WIRE + '<path d="M24 44C12 35 10 29.5 10 25.5a7.3 7.3 0 0 1 14-3a7.3 7.3 0 0 1 14 3C38 29.5 36 35 24 44z" fill="#ff4a6e"/><path d="M14.5 26a3.6 3.6 0 0 1 3-3.8" fill="none" stroke="#ffd9e2" stroke-width="2.8" stroke-linecap="round"/>'),
  candle: svg('<circle cx="24" cy="13" r="12" fill="#ffd84a" opacity=".35"/><path d="M3 40Q24 47 45 40" fill="none" stroke="#2f7a4f" stroke-width="2.8" stroke-linecap="round"/><path d="M14 38h20l-3 5.5H17z" fill="#2f7a4f"/><rect x="18.5" y="21" width="11" height="17.5" rx="2" fill="#fff3dc"/><path d="M18.5 28l11-4v5l-11 4z" fill="#ff5a6e"/><path d="M24 3.5c4.2 5 5.4 7.6 5.4 10.2a5.4 5.4 0 0 1-10.8 0c0-2.6 1.2-5.2 5.4-10.2z" fill="#ff9d1f"/><path d="M24 10.5c1.8 2.2 2.4 3.3 2.4 4.6a2.4 2.4 0 0 1-4.8 0c0-1.3.6-2.4 2.4-4.6z" fill="#fff6c2"/>'),
  icicle: svg('<path d="M3 7Q24 13 45 7" fill="none" stroke="#2f7a4f" stroke-width="2.8" stroke-linecap="round"/><g stroke-linejoin="round" stroke-width="2"><path d="M18 11h12l-6 34z" fill="#8fdcff" stroke="#8fdcff"/><path d="M6 10h8l-4 20z" fill="#a9e6ff" stroke="#a9e6ff"/><path d="M34 10h8l-4 23z" fill="#a9e6ff" stroke="#a9e6ff"/></g><path d="M21.5 14l1.8 17M9 13l.8 8M37 13l.8 9" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>'),
};
