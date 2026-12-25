// The ice kingdom: mountains with snowy tops, a dark clear lake, glowing crystals at the edges.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { C, rng, lerp, clamp, smooth, c3, n3, makeSky, ridge, mist, tint, decal } from './look-kit.js';

function* range(seed, w, d, h, nx, nz) { // a mountain range as a height field, snow where it is high and not steep
  const g = new THREE.PlaneGeometry(w, d, nx, nz); yield; g.rotateX(-Math.PI / 2); yield;
  const p = g.attributes.position, R = rng(seed), peaks = Array.from({ length: 11 }, (_, i) => [(i + .5 + (R() - .5) * .7) / 11 * w - w / 2, (R() - .5) * d * .3, (.5 + R() * .5) * h * (.55 + .55 * smooth(Math.abs((i - 5) / 5))), 1.4 + R() * 1.1]);
  for (let i = 0; i < p.count; i++) {
    if (i % 450 === 449) yield;
    const x = p.getX(i), z = p.getZ(i); let y = 0;
    for (const [a, b, k, s] of peaks) { const q = Math.hypot((x - a), (z - b) * 1.1), ang = Math.atan2(z - b, x - a); y = Math.max(y, k * (1 - q / (k * s * .62) * (1 + .16 * Math.sin(ang * 5 + a) + .08 * Math.sin(ang * 11 + b)))); }
    y += (Math.sin(x * 2.1 + z) * Math.sin(z * 2.7 + seed) * .16 + Math.sin(x * 5.3) * Math.sin(z * 4.1) * .07) * Math.min(1, y); p.setY(i, y - .1);
  }
  yield; const f = g.toNonIndexed(); yield; f.computeVertexNormals(); yield; const N = f.attributes.normal;
  const Q = f.attributes.position.array, n = Q.length, c = new Float32Array(n), blue = C(0x5f7fd0);
  for (let i = 0; i < n; i += 3) {
    if (i % 9000 === 8997) yield;
    const s = smooth((Q[i + 1] / h - .2 + (N.array[i + 1] - .55) * .9 + .1 * Math.sin(Q[i] * 3 + Q[i + 2] * 2)) * 2.6); c[i] = blue.r + (1 - blue.r) * s; c[i + 1] = blue.g + (1 - blue.g) * s; c[i + 2] = blue.b + (1 - blue.b) * s;
  }
  f.setAttribute('color', new THREE.BufferAttribute(c, 3)); return f;
}
function crystal(R, h, r) { // a six-sided column with a pointed, slightly off-centre tip
  const g = new THREE.CylinderGeometry(r * .82, r, h, 6, 1).toNonIndexed(), t = new THREE.ConeGeometry(r * .82, h * .42, 6, 1).toNonIndexed(), a = R() * 6; g.translate(0, h / 2, 0); t.translate(0, h * 1.21, 0);
  const q = mergeGeometries([g, t]); q.deleteAttribute('uv'); q.rotateY(a); const top = h * 1.42, hue = R(), lo = C(0x1f6fd0).lerp(C(0x7a4fd8), hue), hi = C(0xa8f2ff).lerp(C(0xffc4f0), hue);
  return tint(q, (x, y) => lo.clone().lerp(hi, clamp(y / top) ** 1.2));
}

export function* iceLand({ tall, world, tods, ticks, sprite, blob, turns = [] }) {
  const MOON = (tall) => tall ? [.055, .215, -1] : [.2, .19, -1], SUN = (tall) => tall ? [[.1, .11], [-.08, .2]] : [[.2, .095], [-.26, .2]];
  const MIST = [0x4f7ad0, 0xf6cfe0, 0xdff3fd];
  const sky = makeSky({ top: [0x070b34, 0x3570cc, 0x2b8be6], mid: [0x1c2f86, 0xa8b0ee, 0x86cff6], low: [0x3f66c0, 0xffc6bc, 0xe2f6ff], cloud: [0x2d3f92, 0xffc0d0, 0xffffff], moon: MOON(tall), sun: SUN(tall), aurora: 1.7 }); turns.push((t) => sky.aim(MOON(t), SUN(t)));
  world.add(sky.mesh); tods.push(sky.tod); ticks.push(sky.tick);
  const back = ridge({ z: -48, y: -.5, h: 10, f: .07, seed: 6, order: -9, snow: .75, top: [0x31479f, 0x8a78cc, 0x8fbfec], mist: MIST }); world.add(back.mesh); tods.push(back.tod);
  yield; const rock = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, flatShading: true });
  for (const [s, z, w, h, d] of [[3, -30, 58, 7.2, 14], [8, -21, 50, 4.2, 9]]) { const m = new THREE.Mesh(yield* range(s, w, d, h, 92, 18), rock); m.position.z = z; world.add(m); yield; }
  for (const [z, y, h, op] of [[-25, .7, 4.6, [.5, .6, .6]], [-15, .15, 1.8, [.45, .55, .5]]]) { const q = mist(world, z, y, 60, h, MIST, op, -5); world.add(q.mesh); tods.push(q.tod); ticks.push(q.tick); }

  // the lake: deep colour below, sky colour at a flat angle, white cracks and swept snow
  const U = { deep: { value: C(0) }, near: { value: C(0) }, sheen: { value: C(0) }, snow: { value: C(0) }, sunC: { value: C(0) }, time: { value: 0 }, au: { value: 0 } };
  const ice = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .3 });
  ice.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vG;uniform vec3 deep,near,sheen,snow,sunC;uniform float time,au;
      float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.3));}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
      float crack(vec2 p){vec2 i=floor(p),f=fract(p);float a=8.,b=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),q=g+h2(i+g)-f;float d=dot(q,q);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
      float swept(vec2 g){float r=length(g*vec2(.82,1.));return clamp(smoothstep(2.5,1.5,r+.7*(vn(g*1.7)-.5))+smoothstep(.56,.74,vn(g*vec2(.33,.8)+4.)*.7+.3*vn(g*vec2(1.4,3.)))*.8,0.,1.);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float gd=length(vG.xz),sn=swept(vG.xz);vec2 cp=vG.xz*.55+.35*vec2(vn(vG.xz*1.3),vn(vG.xz*1.3+9.));
      float cr=smoothstep(.055,.0,crack(cp))*.75+smoothstep(.05,0.,crack(cp*2.7+5.))*.28;cr*=(1.-smoothstep(9.,17.,gd))*(1.-sn);
      vec3 body=mix(near,deep,smoothstep(1.5,8.,gd+2.*vn(vG.xz*.4)))*(.8+.4*vn(vG.xz*.9));
      diffuseColor.rgb=mix(mix(body,vec3(.86,.96,1.),cr*.7),snow,sn);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.16,.95,sn);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {vec3 vd=normalize(cameraPosition-vG);float fr=pow(1.-vd.y,4.)*(1.-sn);totalEmissiveRadiance+=sheen*fr*.8+body*.16*(1.-sn);
       float s=au*fr*smoothstep(.35,.8,vn(vec2(vG.x*.35+time*.02,vG.z*.08)));totalEmissiveRadiance+=vec3(.1,.75,.55)*s*.45;}`);
  };
  const lake = new THREE.Mesh(new THREE.CircleGeometry(46, 48), ice); lake.rotation.x = -Math.PI / 2; lake.receiveShadow = true; world.add(lake);
  ticks.push((t) => { U.time.value = t; });
  tods.push((t) => { U.deep.value.copy(c3([0x0d2a72, 0x2470b8, 0x1f86cc], t)); U.near.value.copy(c3([0x2a6cc8, 0x4db4dc, 0x58c2ee], t)); U.sheen.value.copy(c3([0x3b62c4, 0xe8b4d4, 0xc4ebfb], t)); U.snow.value.copy(c3([0xdfeaff, 0xfdf1fa, 0xffffff], t)); U.au.value = clamp(1 - t * 2.4); });

  yield;
  // crystal clusters frame the picture; the middle stays free for the tree and its friends
  const R = rng(12), list = [], glints = [];
  const cluster = (x, z, size, n) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + R(), d = i ? size * (.16 + .2 * R()) * Math.sqrt(i) : 0, h = size * (i ? .28 + .5 * R() : 1), g = crystal(R, h, size * (.1 + .05 * R())), lean = i ? .16 + .4 * R() : .05; g.rotateZ(-Math.cos(a) * lean); g.rotateX(Math.sin(a) * lean); g.translate(x + Math.cos(a) * d, -.06, z + Math.sin(a) * d); list.push(g); } glints.push([x, z, size]); };
  for (const c of [[-7.4, -6.4, 2.7, 9], [7.6, -6.8, 3.1, 10], [-5.6, -8.6, 1.9, 7], [5.5, -9.2, 1.7, 7], [-9.6, -9.5, 3.4, 8], [10.2, -10, 3.6, 8], [-2.2, -10.5, 1.0, 5], [2.6, -11.5, 1.2, 5], [5.4, -2.2, .85, 6], [-5.9, -2.6, .95, 6]]) { cluster(...c); yield; }
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, flatShading: true, roughness: .12, clearcoat: 1, clearcoatRoughness: .05, iridescence: .6, iridescenceIOR: 1.4, envMapIntensity: 1.3 });
  mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*(.16+.4*pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.));'); };
  const all = new THREE.Mesh(mergeGeometries(list), mat); all.castShadow = true; world.add(all);
  for (const [x, z, s] of glints) { world.add(decal(blob, 0x173a8c, s * 1.7, s * 1.3, x, .015, z, .4)); if (s > 1.5) { const h = sprite(0x7fdcff, s * 1.7, x, s * .5, z + .3, .12); tods.push((t) => { h.material.opacity = n3([.24, .12, .04], t); }); } }
}
