// Shared tools for the look of every place: hero lighting, sky, mist, firs, reflections, picture grade, mesh baking.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const C = (h) => new THREE.Color(h);
export const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
// every look value is written as [night, dusk, day]
export const c3 = (a, t) => (t < .5 ? C(a[0]).lerp(C(a[1]), t * 2) : C(a[1]).lerp(C(a[2]), t * 2 - 1));
export const n3 = (a, t) => (t < .5 ? lerp(a[0], a[1], t * 2) : lerp(a[1], a[2], t * 2 - 1));

const NOISE = `
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .55*vn(p)+.3*vn(p*2.1+7.)+.15*vn(p*4.3+3.);}
`;

// ---------------------------------------------------------------- hero light
// The child's tree and toys must keep the colours the child chose at any time of day. After the normal lights
// have been added up, this takes the brightness of the light, keeps only a little of its tint, and holds it in
// a range where the paint reads true. A rim from behind lifts the shape off the background.
// one set for the page: friends and toys keep their materials when the place changes
const U = {
    hBack: { value: .4 }, hLo: { value: .4 }, hHi: { value: 1.2 }, hK: { value: 1 }, hTint: { value: .25 },
    hRim: { value: C(0xffffff) }, hRimDir: { value: new THREE.Vector3(-.5, .4, -.7) },
  };
export function heroKit() {
  const world = new THREE.Vector3(-.5, .5, -.8);
  // kind: 'toy' (deeper colour at the edge, like glass), 'plain', or 'bough' (drawn from the trunk out along +x)
  function hero(mat, kind = 'plain', gain = 1) {
    if (mat.userData.hero) return mat; mat.userData.hero = 1; const before = mat.onBeforeCompile, key0 = mat.customProgramCacheKey(), bough = kind === 'bough';
    mat.onBeforeCompile = (sh, r) => {
      if (before) before.call(mat, sh, r);
      Object.assign(sh.uniforms, U);
      if (bough) {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTip;varying vec3 vRad;uniform float hBack;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>
          vTip=clamp(position.x,0.,1.);
          #ifdef USE_INSTANCING
          vRad=normalize((modelViewMatrix*vec4((instanceMatrix*vec4(1.,.25,0.,0.)).xyz,0.)).xyz);
          #else
          vRad=vec3(0.,0.,1.);
          #endif
          ${kind === 'bough' && mat.isMeshLambertMaterial ? 'transformed*=1.-smoothstep(hBack,hBack+.2,-vRad.z);' : ''}`); // a branch that points away from us is hidden by the others: thousands of needles less
      }
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform float hLo,hHi,hK,hTint;uniform vec3 hRim,hRimDir;${bough ? 'varying float vTip;varying vec3 vRad;' : ''}`)
        .replace(/#include <lights_(physical|lambert)_fragment>/, (all) => 'diffuseColor.rgb=max(diffuseColor.rgb,vec3(.008));\n' + all) // a very thin triangle gives colours below zero at its edge
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        {
          vec3 dc=max(${mat.isMeshLambertMaterial ? 'diffuseColor.rgb' : 'material.diffuseContribution'},vec3(.004));
          vec3 irr=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/dc${mat.isMeshLambertMaterial ? `+vec3(${(mat.userData.air ?? .1).toFixed(2)})` : ''};
          float l=max(0.,dot(irr,vec3(.3,.5,.2))),ndv=saturate(dot(normal,normalize(vViewPosition)));
          float s=hLo+(hHi-hLo)*(1.-exp(-l*hK));
          float rim=pow(1.-ndv,2.5)*smoothstep(-.25,.7,dot(normal,hRimDir));
          ${bough ? '' : 's*=mix(.62,1.1,.5+.5*dot(normal,normalize(vec3(-.42,.62,.66))));'}
          ${kind === 'toy' ? `s*=mix(.74,1.04,smoothstep(0.,.7,ndv));
          reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(.3));
          #ifdef USE_CLEARCOAT
          clearcoatSpecularDirect=min(clearcoatSpecularDirect,vec3(.8));
          #endif` : ''}
          ${bough ? `s*=${gain.toFixed(2)}*mix(.3,1.2,smoothstep(.12,.92,vTip))*(.8+.36*dot(vRad,normalize(vec3(-.45,.45,.75))));
          rim=smoothstep(.45,1.,vTip)*smoothstep(-.1,.85,dot(vRad,hRimDir))*.75;` : ''}
          reflectedLight.directDiffuse=dc*s*mix(vec3(1.),irr/max(l,.001),hTint);
          reflectedLight.indirectDiffuse=vec3(0.);
          totalEmissiveRadiance+=hRim*rim*(.25+.75*dc);
        }`);
    };
    mat.customProgramCacheKey = () => `hero-${kind}-${gain}-${key0}`;
    return mat;
  }
  return { U, hero, setDir: (x, y, z) => world.set(x, y, z).normalize(), aim: (cam) => U.hRimDir.value.copy(world).transformDirection(cam.matrixWorldInverse) };
}

// ---------------------------------------------------------------- baking: many small still meshes -> a few
export function* bakeBit(root, keep = () => false) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), bins = new Map(), gone = [];
  const all = []; root.traverse((o) => all.push(o)); let n9 = 0;
  for (const o of all) {
    const m = o.material;
    if (!o.isMesh || o.isInstancedMesh || !m || m.type !== 'MeshStandardMaterial' || m.map || m.transparent || m.bumpMap || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile || keep(o)) continue;
    const key = [m.roughness.toFixed(1), m.metalness.toFixed(1), m.side, m.flatShading, o.castShadow].join();
    const size = o.geometry.attributes.position.count; if ((n9 += 150 + size) > 2500) { n9 = 0; yield; }
    const g = new THREE.BufferGeometry().copy(o.geometry); // clone() would first build a whole default shape and throw it away
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
    const n = g.attributes.position.count, had = g.attributes.color, col = new Float32Array(n * 3);
    const { r, g: gr, b } = m.color; for (let i = 0, q = 0; i < n; i++) { col[q++] = r * (had ? had.getX(i) : 1); col[q++] = gr * (had ? had.getY(i) : 1); col[q++] = b * (had ? had.getZ(i) : 1); }
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (!bins.has(key)) bins.set(key, { m, cast: o.castShadow, list: [] });
    bins.get(key).list.push(g); gone.push(o);
  }
  for (const o of gone) { o.parent.remove(o); o.geometry.dispose(); }
  for (const { m, cast, list } of bins.values()) {
    yield;
    const mesh = new THREE.Mesh(mergeGeometries(list), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: m.roughness, metalness: m.metalness, side: m.side, flatShading: m.flatShading }));
    mesh.castShadow = cast; mesh.receiveShadow = true; root.add(mesh); list.forEach((g) => g.dispose());
  }
  return root;
}
export function tint(g, fn) { // colour a geometry vertex by vertex: fn(x, y, z, i) -> Color
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const k = fn(p.getX(i), p.getY(i), p.getZ(i), i); c.set([k.r, k.g, k.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
export function canvas(w, h, fn, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** A soft see-through picture. Apple's engine adds a little noise to every gradient, differently in red, green and blue: many faint layers on a clear
    canvas become coloured specks. So the canvas gives only the transparency; the colour is one flat colour, or is drawn again on a solid ground. */
export function soft(w, h, fn, flat = [255, 255, 255], ground = null) {
  const draw = (bg) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } fn(x, w, h); return x.getImageData(0, 0, w, h).data; };
  const a = draw(null), k = ground ? draw(ground) : null, d = new Uint8Array(w * h * 4);
  for (let i = 0; i < d.length; i += 4) { for (let j = 0; j < 3; j++) d[i + j] = k ? k[i + j] : flat[j]; d[i + 3] = a[i + 3]; }
  const t = new THREE.DataTexture(d, w, h); t.colorSpace = THREE.SRGBColorSpace; t.flipY = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// ---------------------------------------------------------------- sky
export function makeSky(D) {
  const U = { top: { value: C(0) }, mid: { value: C(0) }, low: { value: C(0) }, cloud: { value: C(0) }, sunC: { value: C(0) }, sun: { value: new THREE.Vector3() }, moon: { value: new THREE.Vector3(...D.moon).normalize() }, n: { value: 0 }, au: { value: 0 }, cl: { value: 0 }, sv: { value: 0 }, time: { value: 0 }, aur: { value: D.aurora ?? 1 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;uniform vec3 top,mid,low,cloud,sunC,sun,moon;uniform float n,cl,sv,time,aur;${NOISE}
    void main(){
      vec3 d=normalize(v);float y=d.y;vec2 q=vec2(d.x/max(.2,-d.z),y);
      vec3 k=mix(low,mid,smoothstep(-.01,.11,y));k=mix(k,top,smoothstep(.07,.3,y));
      float sd=distance(d,normalize(sun));
      k+=sunC*(exp(-sd*6.)*.5+exp(-sd*22.)*.9)*sv;
      if(cl>.01){float c=fbm(vec2(q.x*5.+time*.006,q.y*26.));c=smoothstep(.5,.86,c)*smoothstep(.02,.1,y);k=mix(k,cloud+sunC*exp(-sd*5.)*.35*sv,c*cl);}
      k=mix(k,sunC*1.5+vec3(.9,.75,.5),(1.-smoothstep(.024,.029,sd))*sv);
      if(n>.01){
        vec2 g=q*95.,id=floor(g),f=fract(g)-.5;float r=h1(id);vec2 o=vec2(h1(id+3.1),h1(id+9.7))-.5;
        float s=step(.9,r)*smoothstep(.17*(r-.88)*8.,0.,length(f-o*.6));
        k+=n*s*(.65+.35*sin(time*(1.+r*2.)+r*90.))*vec3(.9,.95,1.)*1.5*smoothstep(.0,.08,y);
        for(int i=0;i<3;i++){float fi=float(i);
          float b=.075+.05*fi+.028*sin(q.x*(5.+fi*2.)+fi*2.1+time*.05)+.03*(vn(vec2(q.x*4.+time*.03,fi*9.))-.5);
          float a=(y-b);float ray=.35+.65*vn(vec2(q.x*(46.+fi*12.)+time*.12,fi*5.));
          float c=smoothstep(-.012,.01,a)*exp(-max(a,0.)*(17.+fi*3.))*ray*smoothstep(.1,.6,vn(vec2(q.x*3.+fi*4.+time*.02,2.)));
          k+=n*aur*c*mix(vec3(.10,.85,.55),vec3(.45,.25,.95),smoothstep(.0,.13,a))*.55;}
        float md=distance(d,moon);
        vec3 mc=vec3(1.,.93,.76)*(1.1-.34*smoothstep(.42,.62,fbm((d.xy-moon.xy)*62.+4.)));
        k+=n*vec3(.45,.6,1.)*(exp(-md*9.)*.34+exp(-md*30.)*.4);
        k=mix(k,mc*1.1,n*(1.-smoothstep(.0285,.031,md)));
      }
      gl_FragColor=vec4(k,1.);
    }`,
  }));
  m.renderOrder = 10; m.frustumCulled = false; // last of the solid things, so only pixels that show it pay for it
  const tod = (t) => {
    U.top.value.copy(c3(D.top, t)); U.mid.value.copy(c3(D.mid, t)); U.low.value.copy(c3(D.low, t)); U.cloud.value.copy(c3(D.cloud, t)); U.sunC.value.copy(c3([0xff9a5a, 0xffb36a, 0xfff0c0], t));
    U.n.value = clamp(1 - t * 2.4); U.cl.value = n3(D.cl || [.2, .8, .7], t); U.sv.value = clamp((t - .16) * 4.5);
    const [a, b] = D.sun, k = clamp((t - .5) * 2), dn = clamp((.5 - t) * 2); U.sun.value.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k) - dn * .3, -1).normalize();
  };
  return { mesh: m, tod, tick: (t) => { U.time.value = t; }, aim: (moon, sun) => { U.moon.value.set(...moon).normalize(); D.sun = sun; } }; // aim: the screen was turned, the next tod() moves the sun
}

// ---------------------------------------------------------------- far hills with a line of little trees on top
export function ridge(D) {
  const U = { a: { value: C(0) }, b: { value: C(0) }, s: { value: C(0) } }, W = D.w || 90, H = D.h;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, uniforms: U,
    vertexShader: `varying vec2 p;void main(){p=vec2(position.x,position.y+${(H / 2).toFixed(2)});gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 p;uniform vec3 a,b,s;${NOISE}
    float tree(float x,float w,float hgt){float i=floor(x/w),f=abs(fract(x/w)-.5)*2.;float r=h1(vec2(i,${(D.seed || 1).toFixed(1)}));float t=1.-f*(1.1+.5*r);t+=.09*(1.-fract(t*4.5));return max(0.,t)*hgt*(.35+.8*r)*step(.12,r);}
    void main(){
      float x=p.x+${(D.seed || 1).toFixed(1)}*37.,hill=${(H * .62).toFixed(2)}*(.35+.65*vn(vec2(x*${(D.f || .06).toFixed(3)},${(D.seed || 1).toFixed(1)})))+.25*vn(vec2(x*.5,4.));
      float T=${D.trees ? `max(tree(x,${D.trees.toFixed(2)},${(D.th || 2).toFixed(2)}),tree(x+.37*${D.trees.toFixed(2)},${(D.trees * 1.37).toFixed(2)},${((D.th || 2) * .8).toFixed(2)}))` : '0.'};
      float top=hill+T,e=fwidth(p.y)+.02,al=1.-smoothstep(top-e,top+e,p.y);if(al<.01)discard;
      vec3 k=mix(b,a,smoothstep(${(H * .1).toFixed(2)},${(H * .75).toFixed(2)},p.y));
      k=mix(k,s,${(D.snow ?? .5).toFixed(2)}*(1.-smoothstep(hill-.5,hill+.15,p.y))*smoothstep(.25,.75,fbm(vec2(x*.35,p.y*.9)))*smoothstep(0.,1.5,p.y));
      gl_FragColor=vec4(k,al);
    }`,
  }));
  m.position.set(0, D.y + H / 2, D.z); m.renderOrder = D.order ?? -8;
  return { mesh: m, tod: (t) => { U.a.value.copy(c3(D.top, t)); U.b.value.copy(c3(D.mist, t)); U.s.value.copy(c3(D.snowC || [0x7f9be0, 0xffc9c4, 0xffffff], t)); } };
}

// ---------------------------------------------------------------- mist: wide soft cards that drift
let mistTex = null, mistFor = null;
export function mist(owner, z, y, w, h, col, op, order = -6) {
  if (mistFor !== owner) { // one texture per renderer
    mistFor = owner;
    mistTex = soft(256, 64, (x, W, H) => {
      const R = rng(7); for (let i = 0; i < 46; i++) {
        const a = 40 + R() * (W - 80), b = H * (.5 + (R() - .5) * .22), r = 12 + R() * 16, g = x.createRadialGradient(a, b, 0, a, b, r);
        g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      }
    });
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, depthWrite: false, fog: false }));
  m.position.set(0, y, z); m.renderOrder = order;
  return { mesh: m, tod: (t) => { m.material.color.copy(c3(col, t)); m.material.opacity = n3(op, t); }, tick: (t) => { m.position.x = Math.sin(t * .04 + z) * 1.6; } };
}

// ---------------------------------------------------------------- snow-laden firs for the background
export function snowFir(seed, tiers = 6, seg = 16, rings = 5, snowy = .66) {
  const R = rng(seed), pos = [], col = [], idx = [], green = C(0x1f7a58), dark = C(0x10453c), white = C(0xffffff);
  for (let k = 0; k < tiers; k++) {
    const f = k / tiers, y0 = .3 + f * 2.75, r = (1 - f * .84) * 1.02, h = .95 - f * .28, ph = R() * 6, lob = 5 + (k % 3), base = pos.length / 3;
    for (let j = 0; j <= rings + 1; j++) for (let i = 0; i <= seg; i++) {
      const under = j > rings, u = under ? .3 : j / rings, a = i / seg * Math.PI * 2, w = 1 + (.08 * Math.sin(a * lob + ph) + .05 * Math.sin(a * 3 + ph * 2)) * u, rr = r * (u * .97 + .03) * w;
      pos.push(Math.cos(a) * rr, y0 + h * (1 - u) ** .8 - (under ? h * .66 : .16 * r * u * u * (1 + .4 * Math.sin(a * lob + ph))), Math.sin(a) * rr);
      const edge = Math.sin(a * lob + ph) * .5 + Math.sin(a * 5 + ph * 3 + k) * .35, s = under ? 0 : smooth((snowy + edge * .2 - u) * 5 + .5);
      const c = (under ? dark : green).clone().lerp(white, s); col.push(c.r, c.g, c.b);
    }
    for (let j = 0; j <= rings; j++) for (let i = 0; i < seg; i++) { const a = base + j * (seg + 1) + i, b = a + seg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
export function plantFirs(geo, spots, mat) { // spots: [x, y, z, size, tall]
  const F = new THREE.InstancedMesh(geo, mat, spots.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), R = rng(spots.length + 3);
  spots.forEach(([x, y, z, s, tall], i) => { M.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set((R() - .5) * .05, R() * 6.3, (R() - .5) * .07)), new THREE.Vector3(s, s * tall, s)); F.setMatrixAt(i, M); F.setColorAt(i, C(0xffffff).lerp(C(0xa9c4e8), R() * .6)); });
  F.computeBoundingSphere(); return F;
}

// a line of fir sprigs along a curve: garlands and wreaths
// Functions with a star do their work in small pieces: the game can draw a picture between two of them
export const whole = (steps) => { for (;;) { const q = steps.next(); if (q.done) return q.value; } };
export const sprigs = (...a) => whole(sprigsBit(...a)), bake = (...a) => whole(bakeBit(...a));
export function* sprigsBit(curve, n, r, seed = 1, len = .2) {
  const R = rng(seed), list = [], up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), M = new THREE.Matrix4(), g0 = new THREE.ConeGeometry(.034, 1, 4, 1); g0.translate(0, .5, 0); g0.deleteAttribute('uv');
  for (let i = 0; i < n; i++) {
    if (i % 40 === 39) yield;
    const t = i / n, p = curve.getPointAt(t), T = curve.getTangentAt(t), d = new THREE.Vector3(R() - .5, R() - .5, R() - .5).normalize().multiplyScalar(1.1).addScaledVector(T, .7 * (R() > .5 ? 1 : -1)).normalize();
    const g = g0.clone(), l = len * (.7 + R() * .6), c = C(0x2f8a5c).lerp(C(0x8fd08a), R() * .5).multiplyScalar(.6 + R() * .6);
    g.applyMatrix4(M.compose(p.addScaledVector(d, r * R()), q.setFromUnitVectors(up, d), new THREE.Vector3(1, l, 1))); list.push(tint(g, (x, y, z, j) => (j % 5 ? c : c)));
  }
  return mergeGeometries(list);
}

// ---------------------------------------------------------------- soft dark patch where something touches the ground
export function blobTexture() {
  return soft(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.72)'); g.addColorStop(.7, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
}
export function decal(tex, color, w, d, x, y, z, op, add = false) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity: op, depthWrite: false, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1; return m;
}

// ---------------------------------------------------------------- reflections: a small painted studio per place and hour
export function reflections(renderer, scene, look, ask) {
  const pm = new THREE.PMREMGenerator(renderer); let at = -1, rt = null;
  const PLACES = {
    room: { hi: [0x1b2148, 0x5a4668, 0xe9dccb], lo: [0x2a1610, 0x5a3322, 0xa07a5c], win: [0x6f93ff, 0xffb27a, 0xf2f8ff], wk: [2.2, 7, 9], warm: [9, 9, 5] },
    night: { hi: [0x0c1a4a, 0x3b56a8, 0x6fb4ee], lo: [0x4a5fa8, 0xb48bb8, 0xe6f0fc], win: [0x9cc0ff, 0xffb884, 0xfffaf0], wk: [4, 8, 9], warm: [8, 7, 3] },
    ice: { hi: [0x101a58, 0x5c5fc0, 0x5fb2f0], lo: [0x2b5aa0, 0x8fb4e0, 0xcdeafa], win: [0x8fe0ff, 0xffb0c0, 0xffffff], wk: [4, 7, 8], warm: [4, 5, 3] },
    felt: { hi: [0x2a2a55, 0x9a7f86, 0xe6e6da], lo: [0x4a2f20, 0xa8744c, 0xc99a6c], win: [0x7f9cff, 0xffd0a0, 0xffffff], wk: [2, 6, 8], warm: [9, 7, 4] },
  }, S = PLACES[look] || PLACES.night;
  function sky(t) {
    const e = new THREE.Scene(), bin = [];
    const card = (col, k, x, y, z, w, h, round) => { const g = round ? new THREE.CircleGeometry(w, 20) : new THREE.PlaneGeometry(w, h), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: C(col).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); bin.push(m); return m; };
    const dome = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), new THREE.ShaderMaterial({ side: 1, uniforms: { a: { value: c3(S.hi, t) }, b: { value: c3(S.lo, t) } }, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 v;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.15,.45,v.y))+vec3(.25)*exp(-abs(v.y)*14.)*a,1.);}' })); e.add(dome); bin.push(dome);
    const win = c3(S.win, t), k = n3(S.wk, t), warm = n3(S.warm, t);
    for (const [dx, dy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) card(win, k, -8 + dx * 1.35, 6.5 + dy * 1.5, 8 - dx * 1.2, 2.3, 2.6); // a big paned window, upper left, seen in every glass toy
    card(win, k * .55, 9, 7, -7, 5, 4); card(win, k * .4, -10, 3, -8, 3, 7);
    card(0xffc27a, warm, 9.5, 1.5, 6, 1.5, 3.2);
    const R = rng(3); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, y = -1 + R() * 7; card([0xffd08a, 0xff8a6a, 0x9ad0ff, 0xffe9b8][i % 4], 6 + 6 * (1 - t), Math.cos(a) * 11, y, Math.sin(a) * 11, .28, 0, true); }
    return { e, bin };
  }
  function paint(t) {
    const { e, bin } = sky(t), next = pm.fromScene(e, .008); scene.environment = next.texture;
    // three.js applies a material's own envMapIntensity only when it holds the map itself
    scene.traverse((o) => { if (o.material && o.material.userData && o.material.userData.shiny) o.material.envMap = next.texture; }); if (rt) rt.dispose(); rt = next; bin.forEach((m) => { m.geometry.dispose(); m.material.dispose(); });
  }
  const env = (t) => { const q = Math.round(t * 4) / 4; if (q !== at) { at = q; paint(q); } };
  env.ask = (t) => { let e; const m = ask(() => { e = pm.fromScene(sky(t).e, .008); }); e.dispose(); return m; };
  return env;
}

// ---------------------------------------------------------------- the last touch on the picture
export function gradePass(out, D) {
  const U = { gSh: { value: C(0) }, gVig: { value: C(0) }, gV: { value: .3 }, gS: { value: 1.05 } }, m = out.material;
  Object.assign(m.uniforms, U);
  const i = m.fragmentShader.lastIndexOf('}');
  m.fragmentShader = m.fragmentShader.slice(0, i).replace('varying vec2 vUv;', 'varying vec2 vUv;uniform vec3 gSh,gVig;uniform float gV,gS;') + `
    vec3 c=gl_FragColor.rgb;float l=dot(c,vec3(.3,.59,.11));
    c=mix(vec3(l),c,gS);c+=gSh*(1.-l)*(1.-l);c=mix(c,c*c*(3.-2.*c),.16);
    vec2 q=(vUv-vec2(.5,.52))*vec2(1.,.92);float v=smoothstep(.3,.86,length(q)*1.18);
    c=mix(c,c*gVig,v*gV*(1.-.85*smoothstep(.62,.95,l)));
    c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
    gl_FragColor=vec4(c,1.);}`;
  m.needsUpdate = true;
  return (t) => { U.gSh.value.copy(c3(D.shade, t)).multiplyScalar(n3(D.sk || [.05, .05, .03], t)); U.gVig.value.copy(c3(D.vig, t)); U.gV.value = n3(D.vk, t); U.gS.value = n3(D.sat || [1.08, 1.08, 1.06], t); };
}
