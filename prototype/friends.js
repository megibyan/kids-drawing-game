// Three plush friends (bunny, fox, bear cub) who come to see the child's tree.
// Everything is made in code. One friend = one skeleton shared by four skinned meshes:
//   base cloth, short fur (instanced shells), knitting, face (eyes, mouth and nose are drawn in the shader).
// Motion: every frame a full pose is computed from pure functions of time (idle + base + dance or gait + act + worn toy);
// whenever something is interrupted the difference to the last shown pose is faded out, so nothing ever snaps.
import * as THREE from 'three';

const TAU = Math.PI * 2, PI = Math.PI;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const smoother = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const bell = (t) => (t <= 0 || t >= 1 ? 0 : Math.sin(PI * t));
const rand = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

/** Where they stand: [x, y, z, scale] for bunny, fox, bear. */
export const SPOTS = {
  landscape: [[-2.35, 0, .55, 1], [2.3, 0, .5, 1], [3.2, 0, .15, 1.04]],
  portrait: [[-1.55, 0, 2.5, .84], [.98, 0, 2.9, .84], [1.66, 0, 2.4, .87]],
  short: [[-2.5, 0, .5, 1], [2.45, 0, .45, 1], [3.45, 0, .1, 1.04]],
};

// ------------------------------------------------------------------ soft solids

function ellipsoid(x, y, z, e) {
  const a = (x - e[0]) / e[3], b = (y - e[1]) / e[4], c = (z - e[2]) / e[5], k0 = Math.hypot(a, b, c);
  if (k0 < 1e-5) return -Math.min(e[3], e[4], e[5]);
  return k0 * (k0 - 1) / Math.hypot(a / e[3], b / e[4], c / e[5]);
}
/** Smooth union of ellipsoids [x, y, z, rx, ry, rz, blend]. */
function soft(prims) {
  return (x, y, z) => {
    let d = 1e3;
    for (const e of prims) { const f = ellipsoid(x, y, z, e), k = e[6] || .06, h = Math.max(k - Math.abs(d - f), 0) / k; d = Math.min(d, f) - h * h * k * .25; }
    return d;
  };
}
const both = (e) => [e, [-e[0], ...e.slice(1)]];

// ------------------------------------------------------------------ cloth: gathers vertices for one mesh

class Cloth {
  constructor() { this.a = { position: [], normal: [], color: [], color2: [], aInfo: [], uv: [], skinIndex: [], skinWeight: [] }; this.idx = []; this.part = []; this.n = 0; }
  /** at(u, v) -> [position, normal, uv?]; look(p, n, u, v) -> { a, b, mask, len }; bones(p, u, v) -> [i, w, j, w] */
  grid(nu, nv, at, look, bones, part = 0, flip = false) {
    const s = this.n, A = this.a;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, [p, n, uv] = at(u, v), l = look(p, n, u, v), b = bones(p, u, v);
      A.position.push(...p); A.normal.push(...n); A.uv.push(...(uv || [u, v])); A.color.push(...l.a); A.color2.push(...(l.b || l.a)); A.aInfo.push(l.mask ?? -1, l.len ?? 0, l.kind ?? 0);
      A.skinIndex.push(b[0], b[2] || 0, 0, 0); A.skinWeight.push(b[1], b[3] || 0, 0, 0); this.part.push(part); this.n++;
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = s + j * (nu + 1) + i, r = q + nu + 1; flip ? this.idx.push(q, r, q + 1, q + 1, r, r + 1) : this.idx.push(q, q + 1, r, q + 1, r + 1, r); }
  }
  /** Every furry part is made twice: a fine cloth, and a coarser copy that carries the layers of fur. */
  furry(fur, nu, nv, ...rest) { this.grid(nu, nv, ...rest); fur.grid(Math.round(nu * .7), Math.round(nv * .7), ...rest); }
  geometry(G = THREE.BufferGeometry) {
    const g = new G();
    for (const [k, v] of Object.entries(this.a)) { const n = v.length / this.n; g.setAttribute(k, k === 'skinIndex' ? new THREE.Uint16BufferAttribute(v, n) : new THREE.Float32BufferAttribute(v, n)); }
    g.setIndex(this.idx); return g;
  }
}
/** Star-shaped skin over a solid: rays from the centre, stretched so that long shapes get even triangles. */
function starSkin(f, c, stretch) {
  return (u, v) => {
    const a = -u * TAU, t = v * PI, st = Math.sin(t);
    let x = Math.sin(a) * st * stretch[0], y = Math.cos(t) * stretch[1], z = Math.cos(a) * st * stretch[2]; const L = Math.hypot(x, y, z); x /= L; y /= L; z /= L;
    let lo = 0, hi = .9; for (let i = 0; i < 17; i++) { const m = (lo + hi) / 2; f(c[0] + x * m, c[1] + y * m, c[2] + z * m) < 0 ? lo = m : hi = m; }
    const p = [c[0] + x * lo, c[1] + y * lo, c[2] + z * lo]; return [p, gradient(f, p)];
  };
}
function gradient(f, p, e = .004) {
  const n = [f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)], l = Math.hypot(...n) || 1;
  return [n[0] / l, n[1] / l, n[2] / l];
}
const vec = {
  add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit: (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};
/** Skin given by a formula; normals from differences. out = +1 / -1 picks the outer side. */
function formula(P, out = 1, uvs = null) {
  return (u, v) => {
    const e = .002, w = clamp(v, .003, .997), a = P(u + e, w), b = P(u - e, w), c = P(u, w + e), d = P(u, w - e), n = vec.unit(vec.cross(vec.sub(a, b), vec.sub(c, d)));
    return [P(u, v), out > 0 ? n : [-n[0], -n[1], -n[2]], uvs && uvs(u, v)];
  };
}
/** A soft tube along a curve: axis(v), width(v), depth(v); side is the direction of "width". */
function tube(axis, width, depth, side = [1, 0, 0], cup = 0) {
  return (u, v) => {
    const c = axis(v), t = vec.unit(vec.sub(axis(Math.min(1, v + .01)), axis(Math.max(0, v - .01)))), s = vec.unit(vec.add(side, t, -vec.dot(side, t))), f = vec.cross(s, t), a = -u * TAU, ca = Math.cos(a), sa = Math.sin(a);
    const w = width(v), d = depth(v) * (cup && sa > 0 ? 1 - cup * (1 - ca * ca) : 1);
    return vec.add(vec.add(c, s, ca * w), f, sa * d);
  };
}
const bezier = (a, b, c, d) => (t) => { const s = 1 - t, q = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]; return [0, 1, 2].map((i) => a[i] * q[0] + b[i] * q[1] + c[i] * q[2] + d[i] * q[3]); };
const roundEnds = (v, a = .12, b = .12) => Math.sqrt(Math.max(0, 1 - (v < a ? ((a - v) / a) ** 2 : v > 1 - b ? ((v - 1 + b) / b) ** 2 : 0)));

// ------------------------------------------------------------------ materials (shared by all three)

const HASH = `
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}`;
const RIM = (k, pw) => `{float rim=pow(1.-saturate(dot(normalize(vViewPosition),normal)),${pw});outgoingLight+=rim*${k}*(diffuseColor.rgb*.75+.06)*(reflectedLight.indirectDiffuse/max(diffuseColor.rgb,vec3(.03))+reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.03))*.35);outgoingLight+=diffuseColor.rgb*.11;}`; // the last term keeps them readable in the darkest places
const VARY = 'attribute vec3 color2;attribute vec3 aInfo;varying vec3 vCol2,vInfo,vRest;';

function patch(mat, vert, frag, uniforms = {}) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    for (const [k, v] of Object.entries(vert)) s.vertexShader = s.vertexShader.replace(k, v);
    for (const [k, v] of Object.entries(frag)) s.fragmentShader = s.fragmentShader.replace(k, v);
  };
  const key = JSON.stringify([vert, frag]); mat.customProgramCacheKey = () => key; return mat;
}
const DENS = '122.';
const TINT = `
  vec3 q=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*vRest*${DENS}; float hId=h13(floor(q)), pw=sin(vRest.x*31.+vRest.y*9.)*sin(vRest.y*37.+1.)*sin(vRest.z*29.+vRest.x*11.);
  float mk=vInfo.x+(hId-.5)*FRAY; float me=max(fwidth(vInfo.x)*.8,.02);
  diffuseColor.rgb=mix(vColor.rgb,vCol2,smoothstep(-me,me,mk));`;

function makeMaterials() {
  const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, ...o });
  const base = patch(std(), {
    '#include <common>': '#include <common>\n' + VARY,
    '#include <begin_vertex>': '#include <begin_vertex>\nvCol2=color2;vInfo=aInfo;vRest=position;',
  }, {
    '#include <common>': '#include <common>\nvarying vec3 vCol2,vInfo,vRest;' + HASH,
    '#include <color_fragment>': TINT.replace('FRAY', '.03') + 'diffuseColor.rgb*=mix(1.,.84,smoothstep(.0,.008,vInfo.y))*(1.+pw*.05);',
    '#include <opaque_fragment>': RIM('.5', '3.') + '\n#include <opaque_fragment>',
  });
  const fur = patch(std({ transparent: true, alphaTest: .12 }), {
    '#include <common>': '#include <common>\n' + VARY + 'attribute float aLayer;varying float vLayer;',
    '#include <begin_vertex>': `#include <begin_vertex>
      vCol2=color2;vInfo=aInfo;vRest=position;vLayer=aLayer;
      float tuft=1.+.22*sin(position.x*43.)*sin(position.y*39.+2.)*sin(position.z*47.);
      transformed+=(normal*aLayer+vec3(0.,-.55,0.)*aLayer*aLayer)*aInfo.y*tuft;`,
  }, {
    '#include <common>': '#include <common>\nvarying vec3 vCol2,vInfo,vRest;varying float vLayer;' + HASH,
    '#include <color_fragment>': TINT.replace('FRAY', '.16') + `
      if(vInfo.y<.0015) discard;
      vec3 id=floor(q), jt=(h33(id)-.5)*.6; float dd=length(fract(q)-.5-jt), fw=length(fwidth(q))*.6;
      float rr=.74*(1.-vLayer*.62)*(.62+.5*hId), sharp=1.-smoothstep(rr-max(fw,.1),rr+max(fw,.1),dd), avg=pow(1.-vLayer*.86,1.15)*.8;
      diffuseColor.a=mix(sharp,avg,smoothstep(.4,1.,fw))*mix(1.,smoothstep(.02,.5,abs(dot(normalize(vNormal),normalize(vViewPosition)))),vLayer*.75);
      diffuseColor.rgb*=mix(.78,1.16,vLayer)*(.93+.14*hId)*(1.+pw*.06);`,
    '#include <opaque_fragment>': RIM('.85', '2.2') + '\n#include <opaque_fragment>',
  });
  // Knitting: every stitch is a V; two colours are chosen stitch by stitch from a small pattern.
  const knit = patch(std({ roughness: .9 }), {
    '#include <common>': '#include <common>\n' + VARY + 'varying vec2 vK;',
    '#include <begin_vertex>': '#include <begin_vertex>\nvCol2=color2;vInfo=aInfo;vRest=position;vK=uv;',
  }, {
    '#include <common>': `#include <common>
      varying vec3 vCol2,vInfo,vRest;varying vec2 vK;
      float stitch(vec2 k){float x=abs(fract(k.x)-.5)*2.,y=fract(k.y-x*.62);return sqrt(max(0.,sin(3.14159*y)))*(.35+.65*sqrt(max(0.,sin(3.14159*min(1.,x*1.04)))));}
      float motif(vec2 c,float kind){
        if(kind<.5)return 0.;
        if(kind<1.5)return step(mod(c.y,8.),2.5);
        if(kind<2.5){float r=mod(c.y,11.),x=abs(mod(c.x,8.)-4.);float d=step(abs(x+abs(r-5.)-3.),.5);return max(max(d,step(x+abs(r-5.),.5)),step(abs(r-10.),.5));}
        float r=c.y,x=mod(c.x,2.);return r>1.&&r<2.5?1.:(r>5.&&r<6.5?1.:(r>3.&&r<4.5?x:0.));}`,
    '#include <color_fragment>': `
      float kx=abs(fract(vK.x)-.5)*2.; vec2 kc=vec2(floor(vK.x),floor(vK.y-kx*.62)); float kf=smoothstep(.35,.9,length(fwidth(vK)));
      float kh=vInfo.y>.5?sqrt(abs(sin(vK.x*3.14159))):stitch(vK); float kd=mix(kh,.72,kf);
      diffuseColor.rgb=mix(vColor.rgb,vCol2,motif(kc,vInfo.z))*mix(.42,1.12,kd);`,
    '#include <normal_fragment_maps>': `
      {vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);vec2 dh=vec2(dFdx(kh),dFdy(kh))*.0075*(1.-kf);
      vec3 gr=sign(det)*(dh.x*r1+dh.y*r2);normal=normalize(abs(det)*normal-gr);}`,
    '#include <opaque_fragment>': RIM('.75', '2.4') + '\n#include <opaque_fragment>',
  });
  return { base, fur, knit };
}

// Face: kind 0 = eye and brow, 1 = mouth, 2 = nose (plain satin). uv runs over [-1, 1] and a bit beyond.
function faceMaterial(o) {
  const U = { uEye: { value: new THREE.Vector4() }, uLook: { value: new THREE.Vector2() }, uMouth: { value: new THREE.Vector4() }, uIris: { value: new THREE.Color(o.iris) }, uBrow: { value: new THREE.Color(o.brow) }, uTeeth: { value: o.teeth || 0 } };
  const m = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, transparent: true, alphaTest: .02 }), {
    '#include <common>': '#include <common>\n' + VARY + 'varying vec2 vF;',
    '#include <begin_vertex>': '#include <begin_vertex>\nvCol2=color2;vInfo=aInfo;vRest=position;vF=uv;',
  }, {
    '#include <common>': `#include <common>
      varying vec3 vCol2,vInfo,vRest;varying vec2 vF;
      uniform vec4 uEye,uMouth;uniform vec2 uLook;uniform vec3 uIris,uBrow;uniform float uTeeth;vec3 faceGlow;
      float cut(float d){float w=max(fwidth(d),.004);return smoothstep(w,-w,d);}`,
    '#include <color_fragment>': `faceGlow=vec3(0.);
      if(vInfo.z<.5){
        float side=vInfo.x, lid=(side<0.?uEye.x:uEye.y)*(1.-uEye.z), joy=uEye.z, wide=uEye.w; vec2 q=vF;
        vec2 e=q/vec2(.85+wide*.17,.92+wide*.18); float r=length(e), ink=r-1.;
        float up=mix(1.25,-.42,lid)+mix(-.5,.42,smoothstep(.55,1.,lid))*q.x*q.x*lid; float jl=mix(-1.3,.12,joy)-.62*q.x*q.x*joy;
        float d=max(ink,q.y-up); d=max(d,up-mix(3.,.2,smoothstep(.75,1.,lid))-q.y); d=max(d,jl-q.y); d=max(d,q.y-jl-mix(2.6,.3,smoothstep(.1,.95,joy)));
        float lash=max(abs(q.y-up)-.13*smoothstep(.55,1.,lid)*(1.15-abs(q.x)),abs(q.x)-.9); if(lid>.5)d=min(d,lash);
        float open=(1.-smoothstep(.45,.9,joy))*(1.-smoothstep(.55,.95,lid));
        vec2 g=q-uLook*vec2(.2,.17); float ir=length(g/vec2(.7,.76));
        vec3 dark=vec3(.012,.008,.014); vec3 iris=uIris*(.25+1.1*smoothstep(.35,-.75,g.y));
        vec3 col=mix(dark,iris,open*smoothstep(1.02,.9,ir)*smoothstep(.5-wide*.06,.62-wide*.06,ir)*.95);
        col=mix(col,uIris*.55,open*smoothstep(.55,-.7,g.y)*smoothstep(.62,.2,ir)*.35);
        float c1=cut(length((q-vec2(-.27,.36)-uLook*.07)/vec2(1.,1.12))-.27-wide*.03), c2=cut(length(q-vec2(.33,-.36)-uLook*.07)-.12), c3=cut(length(q-vec2(.36,.3)-uLook*.07)-.06);
        float hl=(c1+c2*.8+c3*.7)*open; diffuseColor.rgb=mix(col,vec3(1.),min(hl,1.)); faceGlow=vec3(min(hl,1.))*.62+iris*open*.05*smoothstep(1.,.8,ir);
        float a=cut(d);
        float by=1.38+wide*.1+uMouth.w*.2-.2*q.x*q.x-(side*q.x)*.0; float bw=cut((length(vec2(q.x-side*.05,(q.y-by)*3.4))-.42)*.5);
        if(q.y>1.15){diffuseColor.rgb=uBrow;faceGlow=vec3(0.);a=bw;}
        diffuseColor.a=a;
      } else if(vInfo.z<1.5){
        vec2 q=vF; float x=abs(q.x), sm=uMouth.y, op=uMouth.x, ro=uMouth.z;
        float y0=mix(-.02,.44,smoothstep(.3,.9,x))*sm-.2*sin(clamp(x/.6,0.,1.)*3.14159)*(1.-op*.5)*sm;
        float line=max(abs(q.y-y0)-.062,x-mix(.7,.0,ro)), phil=max(max(abs(q.x)-.045,-q.y-.02),q.y-.52);
        float hw=mix(.6,.34,ro), dep=op*mix(.86,.72,ro)*sqrt(max(0.,1.-(x*x)/(hw*hw)));
        float hole=max(max(y0-dep-q.y,q.y-y0-ro*op*.12*sqrt(max(0.,1.-x*x/(hw*hw)))),x-hw); hole=mix(hole,(length((q-vec2(0.,-.46))/vec2(.4,.5*max(op,.05)))-1.)*.4,ro); float inside=op>.02?cut(hole):0.;
        vec3 deep=vec3(.16,.018,.03); float tongue=cut(length((q-vec2(0.,y0-dep*.0-op*.86))/vec2(.42,.42))-1.);
        vec3 mo=mix(deep,vec3(.82,.2,.24),tongue*(1.-ro*.6));
        float rim=op>.02?cut(abs(hole)-.05):0.; vec3 ink=vec3(.045,.018,.016);
        float tw=max(max(x-.17,q.y-y0+.02),y0-.24-.05*op-q.y); float teeth=uTeeth*cut(tw)*smoothstep(.0,.03,x);
        vec3 c=mix(ink,mo,inside*(1.-rim)); float a=max(max(cut(line),cut(phil)),max(inside,rim));
        c=mix(c,vec3(1.,.98,.94),teeth); float te=uTeeth*cut(abs(tw)-.022); c=mix(c,ink*2.,te*.8); a=max(a,te); a=max(a,teeth); diffuseColor.rgb=c; diffuseColor.a=a; faceGlow=vec3(teeth*.1);
      } else { diffuseColor.rgb=vColor.rgb; float s=cut(length((vF-vec2(-.25,.45))/vec2(.34,.2))-1.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),s*.55); faceGlow=vec3(s*.2); }`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nif(vInfo.z>.5&&vInfo.z<1.5||vInfo.z<.5&&vF.y>1.15)roughnessFactor=1.; else if(vInfo.z<.5)roughnessFactor=mix(.32,1.,max(uEye.z,vInfo.x<0.?uEye.x:uEye.y));',
    '#include <emissivemap_fragment>': 'totalEmissiveRadiance+=faceGlow;',
  }, U);
  m.userData.U = U; m.userData.face = 1; return m;
}

// ------------------------------------------------------------------ the three animals

const KINDS = [
  {
    name: 'bunny', height: 1.15, body: 0xb9a6c9, light: 0xfff3ea, pink: 0xf59ab0, noseColor: 0xe8637f, iris: 0x8a4fc0, brow: 0x6d5a80, teeth: 1,
    neck: [0, .4, 0], shoulder: [.115, .372, .01], hipY: .25, stance: .085, foot: [.056, .04, .105], armLen: .2,
    torso: [[0, .225, 0, .155, .165, .14, .06], [0, .345, -.005, .11, .11, .1, .08], [0, .2, .035, .125, .125, .12, .06]],
    head: [[0, .6, .0, .222, .192, .195, .05], ...both([.095, .54, .07, .13, .105, .12, .08]), ...both([.033, .535, .165, .05, .043, .05, .045])], headC: [0, .58, .02],
    eye: [.112, .592, .062, .076], mouth: [0, .518, .078], nose: [0, .562, .03, .021, .02], brows: 0,
  },
  {
    name: 'fox', height: 1.08, body: 0xee7426, light: 0xfff4e4, pink: 0xffd9b0, noseColor: 0x2a1a1c, iris: 0xc8720c, brow: 0x9a3f10,
    neck: [0, .43, 0], shoulder: [.115, .4, .01], hipY: .25, stance: .078, foot: [.055, .042, .082], armLen: .215,
    torso: [[0, .24, 0, .145, .17, .13, .06], [0, .37, -.005, .108, .115, .1, .08], [0, .2, .03, .12, .12, .11, .06]],
    head: [[0, .665, -.005, .225, .18, .185, .05], ...both([.14, .59, .03, .125, .088, .115, .09]), ...both([.222, .575, .0, .05, .034, .05, .06]), [0, .59, .15, .082, .062, .108, .07]], headC: [0, .63, .02],
    eye: [.112, .642, .058, .073], mouth: [0, .562, .056], nose: [0, .612, .034, .024, .026], brows: 0,
  },
  {
    name: 'bear', height: 1.12, body: 0xb87440, light: 0xf6d9ae, pink: 0xf0b48a, noseColor: 0x33201c, iris: 0x7a3c12, brow: 0x5e3216,
    neck: [0, .43, 0], shoulder: [.15, .4, .01], hipY: .26, stance: .108, foot: [.074, .052, .088], armLen: .215,
    torso: [[0, .24, 0, .19, .185, .165, .06], [0, .37, -.005, .14, .12, .12, .08], [0, .21, .045, .155, .145, .14, .06]],
    head: [[0, .685, -.005, .25, .212, .21, .05], ...both([.12, .62, .05, .145, .115, .13, .08]), [0, .605, .165, .096, .074, .078, .045]], headC: [0, .66, .02],
    eye: [.118, .674, .055, .068], mouth: [0, .578, .07], nose: [0, .642, .042, .028, .024], brows: 0,
  },
];

const BONES = ['hips', 'torso', 'head', 'earL', 'earL2', 'earR', 'earR2', 'armL', 'armR', 'footL', 'footR', 'tail', 'tail2', 'tail3', 'extra', 'extra2'];
const B = Object.fromEntries(BONES.map((n, i) => [n, i]));
const LAYERS = 4;

function* buildFriend(K, mats) {
  const body = rgb(K.body), light = rgb(K.light), pink = rgb(K.pink), skin = new Cloth(), coat = new Cloth(), wool = new Cloth(), face = new Cloth(), occ = [];
  const fox = K.name === 'fox', bear = K.name === 'bear', bunny = K.name === 'bunny', [ex, ey, erx, ery] = K.eye;
  const one = (b) => () => [b, 1];
  const rest = {}; const bone = (n, parent, p) => { rest[n] = { parent, p }; };
  bone('hips', null, [0, K.hipY, 0]); bone('torso', 'hips', [0, K.hipY, 0]); bone('head', 'hips', K.neck);

  // torso with a light tummy
  const tf = soft(K.torso), tummy = (p) => 1 - Math.hypot(p[0] / (bear ? .125 : .1), (p[1] - (bear ? .235 : .25)) / (bear ? .135 : fox ? .19 : .13));
  yield;
  skin.furry(coat, 28, 20, starSkin(tf, [0, .27, 0], [1, 1.25, 1]), (p, n) => ({ a: body, b: light, mask: n[2] > 0 ? tummy(p) * .8 : -1, len: .024 }), one(B.torso), 1); occ.push([1, tf]);

  // head: seams stay visible because fur is short on the face
  const hf = soft(K.head), headMask = (p) => {
    const ax = Math.abs(p[0]);
    if (fox) { const line = .605 + .11 * smooth((ax - .07) / .12); return (line - p[1] - Math.max(0, .05 - p[2]) * 1.5) * 7 * (ax < .06 && p[1] > .6 ? .4 : 1); }
    if (bear) return p[2] < .1 ? -1 : (1 - Math.hypot(p[0] / .098, (p[1] - .606) / .078)) * .9;
    return p[2] < .08 ? -1 : Math.max(1 - Math.hypot((ax - .035) / .066, (p[1] - .532) / .052), 1 - Math.hypot(p[0] / .034, (p[1] - .64) / .13)) * .6;
  };
  const blush = rgb(fox ? 0xff9a7a : bear ? 0xf0785a : 0xff86a8), faceLen = (p) => { const e = Math.hypot((Math.abs(p[0]) - ex) / (erx * 1.55), (p[1] - ey) / (ery * 1.5)), m = Math.hypot(p[0] / .07, (p[1] - K.mouth[1]) / .06); return p[2] < .06 ? 1 : lerp(.3, 1, smooth(Math.min(e, m) - .55)); };
  yield;
  skin.furry(coat, 40, 28, starSkin(hf, K.headC, [1.1, 1, 1]), (p) => {
    const ax = Math.abs(p[0]), bl = p[2] > 0 ? Math.exp(-(((ax - ex * 1.52) / .042) ** 2) - ((p[1] - (ey - ery * 1.12)) / .032) ** 2) * .72 : 0, mix = (c) => c.map((v, i) => lerp(v, blush[i], bl));
    const tuft = fox ? smooth((ax - .15) / .09) * .022 : 0;
    return { a: mix(body), b: mix(light), mask: headMask(p), len: (.022 + tuft) * faceLen(p) };
  }, one(B.head), 2); occ.push([2, hf]);

  // ears
  for (const s of [1, -1]) {
    const E = s > 0 ? 'earL' : 'earR'; let axis, w, d, cup, at, bend, len, inner;
    if (bunny) { axis = bezier([s * .078, .735, -.02], [s * .1, .87, -.03], [s * .15, 1.0, -.03], [s * .165, 1.125, .0]); w = (v) => .062 * roundEnds(v, .5, .34) * lerp(.85, 1.08, v); d = (v) => .032 * roundEnds(v, .4, .3); cup = .75; len = .02; }
    if (fox) { axis = bezier([s * .135, .755, -.02], [s * .15, .83, -.025], [s * .175, .93, -.02], [s * .195, 1.035, -.005]); w = (v) => .1 * Math.min(roundEnds(v, .3, .1), 1.1 - v * .98) * 1; d = (v) => .042 * Math.min(roundEnds(v, .3, .1), 1.05 - v * .9); cup = .85; len = .02; }
    if (bear) { axis = bezier([s * .17, .765, -.02], [s * .19, .80, -.02], [s * .212, .85, -.02], [s * .228, .895, -.02]); w = (v) => .078 * Math.sqrt(Math.max(0, 1 - (v * 1.5 - .5) ** 2)); d = (v) => .038 * Math.sqrt(Math.max(0, 1 - (v * 1.5 - .5) ** 2)); cup = .7; len = .024; }
    const side = vec.unit([1, s * (bear ? -.45 : -.12), s * (fox ? -.35 : -.18)]);
    const P = tube(axis, w, d, side, cup), m = axis(.5), tip = axis(1); bone(E, 'head', axis(0)); bone(E + '2', E, m);
    yield;
    skin.furry(coat, 14, bunny ? 14 : 10, formula(P, 1), (p, n, u, v) => {
      const front = Math.sin(u * TAU) < 0, c = Math.cos(u * TAU), in1 = front ? (1 - Math.hypot(c / .74, (v - (bear ? .52 : .47)) / (bear ? .4 : .46))) * .9 : -1;
      const dark = fox && !front && v > .62 ? [.1, .035, .025] : body; const tipDark = fox && v > .74;
      return { a: tipDark ? [.09, .035, .03] : dark, b: fox ? light : pink, mask: tipDark ? -1 : in1, len: in1 > 0 && !fox ? .006 : len };
    }, (p, u, v) => { const k = smooth((v - .3) / .45); return [B[E], 1 - k, B[E + '2'], k]; }, s > 0 ? 3 : 4);
  }

  // arms (hanging, slightly outwards) with a round paw or a mitten at the end
  const armDir = vec.unit([.46, -.88, .12]);
  for (const s of [1, -1]) {
    const S = [s * K.shoulder[0], K.shoulder[1], K.shoulder[2]], D = [s * armDir[0], armDir[1], armDir[2]], b = B[s > 0 ? 'armL' : 'armR'], L = K.armLen, r = bear ? .06 : .05;
    bone(s > 0 ? 'armL' : 'armR', 'hips', S);
    const axis = (v) => vec.add(vec.add(S, D, (v * 1.16 - .12) * L), [s * .012, 0, .006], bell(v)), w = (v) => r * roundEnds(v, .22, .24) * lerp(.94, 1.12, smooth(v)), P = tube(axis, w, (v) => w(v) * .96, [1, 0, 0]);
    const sock = rgb(0x4a2620);
    yield;
    skin.furry(coat, 14, 10, formula(P, s > 0 ? 1 : 1), (p, n, u, v) => ({ a: body, b: sock, mask: fox ? (v - .6) * 3 : -1, len: bunny && v > .62 ? 0 : .02 }), (p, u, v) => { const k = smooth(v / .3); return [b, .35 + .65 * k, B.torso, .65 * (1 - k)]; }, s > 0 ? 5 : 6);
    if (bunny) { // mittens: ribbed cuff, round mitt, thumb, stitched heart-red pattern band
      const mc = rgb(0xe8405f), mw = rgb(0xfff2e6), mitt = (v) => vec.add(S, D, L * lerp(.66, 1.3, v));
      yield;
      wool.grid(20, 12, formula(tube(mitt, (v) => .069 * roundEnds(v, .02, .5) * lerp(.93, 1.06, bell(v)), (v) => .06 * roundEnds(v, .02, .5), [1, 0, 0]), 1, (u, v) => [u * 16, (1 - v) * 11]), (p, n, u, v) => ({ a: mc, b: mw, kind: 3 }), one(b));
      yield;
      wool.grid(20, 6, formula(tube((v) => vec.add(S, D, L * lerp(.5, .76, v)), (v) => .068 + .012 * roundEnds(v, .5, .5), (v) => .062 + .012 * roundEnds(v, .5, .5), [1, 0, 0]), 1, (u, v) => [u * 20, v]), () => ({ a: mw, len: 1 }), one(b));
      const t0 = vec.add(vec.add(S, D, L * .9), [-s * .045, .01, .035]); wool.grid(10, 7, formula(tube((v) => vec.add(t0, [-s * .035, -.012, .03], v), (v) => .029 * roundEnds(v, .3, .6), (v) => .029 * roundEnds(v, .3, .6), [0, 1, 0]), s > 0 ? 1 : 1, (u, v) => [u * 7, v * 4]), () => ({ a: mc }), one(b));
    }
  }

  // legs and feet; the foot bone sits on the ground under the ball of the foot
  for (const s of [1, -1]) {
    const F = s > 0 ? 'footL' : 'footR', x = s * K.stance, [fw, fh, fl] = K.foot, zc = bunny ? .045 : .03; bone(F, null, [x, 0, .05]);
    const f = soft([[x, fh * .98, zc, fw, fh, fl, .03], [x * .95, .12, -.005, fw * .92, .1, fw * .95, .05]]), part = s > 0 ? 7 : 8; occ.push([part, f]);
    const sock = rgb(0x4a2620);
    yield;
    skin.furry(coat, 18, 14, starSkin(f, [x, .075, .01], [1, 1.2, 1.35]), (p) => ({ a: body, b: fox ? sock : light, mask: fox ? (.1 - p[1]) * 9 : -1, len: p[1] < .012 ? .004 : .018 }), (p) => { const k = smooth((p[1] - .06) / .12); return [B[F], 1 - k, B.hips, k]; }, part);
    // stitched pads under the foot, seen when sitting
    const pad = (px, pz, rx, rz) => skin.grid(10, 4, (u, v) => { const a = -u * TAU, q = [x + px + Math.sin(a) * rx * v, 0, pz + Math.cos(a) * rz * v]; q[1] = footUnder(f, q[0], q[2]) - .006 * (1 - v * v) - .002; return [q, [0, -1, 0]]; }, () => ({ a: pink, len: 0 }), one(B[F]), part, true);
    pad(0, zc - fl * .3, fw * .52, fl * .34); for (const i of [-1, 0, 1]) pad(i * fw * .44, zc + fl * (.42 - Math.abs(i) * .08), fw * .19, fl * .15);
  }

  // tail
  if (fox) {
    const ax = bezier([.02, .17, -.1], [.2, .06, -.3], [.44, .2, -.26], [.36, .56, -.2]), w = (v) => .115 * Math.pow(Math.sin(PI * clamp(.07 + v * .93)), .75) * lerp(.7, 1.12, v) + .004;
    bone('tail', 'hips', ax(0)); bone('tail2', 'tail', ax(.38)); bone('tail3', 'tail2', ax(.7));
    yield;
    skin.furry(coat, 18, 18, formula(tube(ax, w, w, [0, 0, 1]), 1), (p, n, u, v) => ({ a: body, b: light, mask: (v - .7 + .05 * Math.sin(u * TAU * 4)) * 4, len: .042 }), (p, u, v) => { const k = clamp((v - .2) / .3), m = clamp((v - .58) / .24); return m > 0 ? [B.tail2, 1 - m, B.tail3, m] : [B.tail, 1 - k, B.tail2, k]; }, 9);
  } else {
    const c = [0, bunny ? .19 : .2, bunny ? -.155 : -.17], r = bunny ? .068 : .045, f = soft([[...c, r, r, r]]); bone('tail', 'hips', c); bone('tail2', 'tail', c); bone('tail3', 'tail2', c);
    yield;
    skin.furry(coat, 14, 10, starSkin(f, c, [1, 1, 1]), () => ({ a: bunny ? light : body, len: bunny ? .036 : .022 }), one(B.tail), 9);
  }

  // stitched details: a sewn-on patch on the tummy (bunny: heart, bear: star-cross), dashed seam round the light tummy
  const onto = (f, x, y, z0 = .45) => { let lo = 0, hi = z0; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; f(x, y, m) < 0 ? lo = m : hi = m; } return lo; };
  const thread = (f, x, y, a, l, c, off, bn) => { const z = onto(f, x, y), n = gradient(f, [x, y, z]), t = vec.unit(vec.add([Math.cos(a), Math.sin(a), 0], n, -vec.dot([Math.cos(a), Math.sin(a), 0], n))), o = vec.add([x, y, z], n, off); skin.grid(6, 4, formula(tube((v) => vec.add(vec.add(o, t, (v - .5) * l), n, .004 * bell(v)), (v) => .0052 * roundEnds(v, .3, .3), (v) => .0052 * roundEnds(v, .3, .3), n), 1), () => ({ a: c, len: 0 }), one(bn), 10); };
  if (bunny || bear) {
    const c = rgb(bunny ? 0xe8405f : 0x2f9a8a), cx = bunny ? .045 : .07, cy = bunny ? .3 : .235, size = bunny ? .042 : .05;
    const edge = (a) => { if (bunny) { const x = 16 * Math.sin(a) ** 3, y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a); return [x / 16, y / 15]; } const q = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** .8; return [Math.sin(a + .15) * q, Math.cos(a + .15) * q]; };
    skin.grid(26, 5, (u, v) => { const [x, y] = edge(-u * TAU + PI), k = 1 - v, px = cx + x * size * k, py = cy + y * size * k, z = onto(tf, px, py), n = gradient(tf, [px, py, z]); return [vec.add([px, py, z], n, .019 + .006 * Math.sqrt(1 - k * k)), n]; }, () => ({ a: c, len: 0 }), one(B.torso), 10);
    for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU, [x, y] = edge(a), [x2, y2] = edge(a + .1); thread(tf, cx + x * size * .86, cy + y * size * .86, bunny ? Math.atan2(y2 - y, x2 - x) : Math.atan2(y, x), .02, [.98, .9, .75], .0225, B.torso); }
  }

  // knitted scarf (fox) or bobble hat (bear)
  bone('extra', fox ? 'hips' : 'head', fox ? [.075, .42, .1] : [-.075, 1.0, -.03]); bone('extra2', 'extra', fox ? [.085, .33, .14] : [-.09, 1.06, -.03]);
  if (fox) {
    const c1 = rgb(0x1f9fa8), c2 = rgb(0xffe08a);
    const ring = (u, v) => { const a = -v * TAU, rr = .128 + .012 * Math.sin(a * 3 + 1), b = u * TAU; const R = rr + Math.cos(b) * .042; return [Math.sin(a) * R, .432 + Math.sin(b) * .046 + .018 * Math.cos(a + PI) + .008 * Math.sin(a * 2), Math.cos(a) * R * .96 + .005]; };
    yield;
    wool.grid(12, 40, formula(ring, 1, (u, v) => [u * 9, v * 48]), () => ({ a: c1, b: c2, kind: 1 }), one(B.torso));
    const end = (x0, x1, l, z, bn) => { const ax = bezier([x0, .44, .145], [x0, .4, .185], [x1, .36, .19], [x1, .43 - l, z]);
      wool.grid(12, 14, formula(tube(ax, (v) => .043 * roundEnds(v, .05, .03) * lerp(.85, 1.1, v), (v) => .017 * roundEnds(v, .05, .03), [1, 0, 0]), 1, (u, v) => [u * 9, v * 14]), () => ({ a: c1, b: c2, kind: 1 }), (p, u, v) => { const k = smooth((v - .3) / .5); return [B.torso, Math.max(0, 1 - v * 4), bn, 1 - Math.max(0, 1 - v * 4)]; });
      for (let i = 0; i < 5; i++) { const x = x1 + (i - 2) * .019; wool.grid(5, 4, formula(tube((v) => [x + (i - 2) * .004 * v, .434 - l - v * .034, z + .002 * Math.sin(i * 9 + v * 3)], (v) => .0085 * roundEnds(v, .1, .4), (v) => .0085 * roundEnds(v, .1, .4)), 1, (u, v) => [u * 2, v * 3]), () => ({ a: c2 }), one(bn)); } };
    end(.05, .075, .19, .165, B.extra); end(.02, .0, .13, .158, B.extra);
    const kn = soft([[.04, .435, .158, .046, .042, .034]]); wool.grid(12, 8, ((g) => (u, v) => [...g(u, v), [u * 10, v * 7]])(starSkin(kn, [.04, .435, .158], [1, 1, 1])), () => ({ a: c1, b: c2, kind: 0 }), one(B.torso));
  }
  if (bear) {
    const c1 = rgb(0xd62f45), c2 = rgb(0xfff1de), tilt = -.14, C = [0, .79, -.02];
    const turn = (p) => { const x = p[0] - C[0], y = p[1] - C[1], c = Math.cos(tilt), s = Math.sin(tilt); return [C[0] + x * c + y * s * -1, C[1] - x * s * -1 + y * c, p[2]]; };
    const dome = (u, v) => { const a = u * TAU, t = v * PI * .5, r = Math.cos(t) ** .82; return turn([Math.cos(a) * .218 * r - .03 * v * v * v, .815 + Math.sin(t) * .175, -.02 + Math.sin(a) * -.195 * r]); };
    yield;
    wool.grid(36, 14, formula(dome, 1, (u, v) => [u * 40, v * 17]), () => ({ a: c1, b: c2, kind: 2 }), one(B.head));
    const brim = (u, v) => { const a = u * TAU, b = v * TAU, R = 1 + Math.cos(b) * .085; return turn([Math.cos(a) * .222 * R, .822 + Math.sin(b) * .037, -.02 - Math.sin(a) * .2 * R]); };
    yield;
    wool.grid(40, 10, formula(brim, 1, (u, v) => [u * 44, v]), () => ({ a: c2, len: 1 }), one(B.head));
    const pc = turn([-.03, 1.02, -.02]), pf = soft([[...pc, .058, .056, .058]]); rest.extra.p = turn([-.025, .97, -.02]); rest.extra2.p = pc; skin.furry(coat, 16, 12, starSkin(pf, pc, [1, 1, 1]), () => ({ a: c2, len: .04 }), one(B.extra2), 11);
  }

  // face: patches that lie on the head
  const patchOn = (cx, cy, rx, ry, u0, u1, v0, v1, nu, nv, lift, bulge, info) => {
    const z = onto(hf, cx, cy), n = gradient(hf, [cx, cy, z], .02), r = vec.unit(vec.cross([0, 1, 0], n)), up = vec.cross(n, r), o = [cx, cy, z];
    face.grid(nu, nv, (u, v) => {
      const a = lerp(u0, u1, u), b = lerp(v0, v1, v); let p = vec.add(vec.add(vec.add(o, r, a * rx), up, b * ry), n, info.kind ? .01 : .06);
      for (let i = 0; i < 10; i++) p = vec.add(p, info.kind ? gradient(hf, p) : n, -hf(...p) * .9); const nn = gradient(hf, p, .012), dome = Math.max(0, 1 - a * a - b * b);
      return [vec.add(p, n, lift + bulge * Math.sqrt(dome)), vec.unit(vec.add(vec.add(nn, r, a * .55), up, b * .55)), [a, b]];
    }, () => info, one(B.head), 2);
  };
  yield;
  for (const s of [1, -1]) patchOn(s * ex, ey, erx, ery, -1.12, 1.12, -1.14, 1.95, 14, 18, .013, .012, { a: [1, 1, 1], mask: s, kind: 0 });
  patchOn(0, K.mouth[1], K.mouth[2], K.mouth[2], -1, 1, -1.05, .75, 16, 14, .012, 0, { a: [1, 1, 1], kind: 1 });
  { const [nx, ny, rx, ry, rz] = K.nose, z = onto(hf, nx, ny) + rz * .12, c = rgb(K.noseColor); face.grid(16, 10, (u, v) => { const a = -u * TAU, t = v * PI, st = Math.sin(t), y = Math.cos(t), x = Math.sin(a) * st, w = lerp(.62, 1.08, smooth((y + 1) / 1.7)); return [[nx + x * rx * w, ny + y * ry, z + Math.cos(a) * st * rz], vec.unit([x, y, Math.cos(a) * st]), [x, y]]; }, () => ({ a: c, kind: 2 }), one(B.head), 2); }

  // soft shade where parts meet (chin, armpits, between the legs)
  for (const cl of [skin, coat]) { const A = cl.a, P = A.position, N = A.normal; for (let i = 0; i < cl.n; i++) { const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], n = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], q = vec.add(p, n, .06); let ao = 1; for (const [part, f] of occ) if (part !== cl.part[i]) ao *= lerp(.55, 1, clamp(f(...q) / .06 + .1)); ao *= lerp(.8, 1, clamp(p[1] / .12 + .3)); for (let k = 0; k < 3; k++) { A.color[i * 3 + k] *= ao; A.color2[i * 3 + k] *= ao; } } }

  yield;
  // bigger, lower head: everything that hangs on the head is scaled about the neck in one go
  const HS = 1.13, HD = -.035, nk = K.neck, up = (p) => [nk[0] + (p[0] - nk[0]) * HS, nk[1] + HD + (p[1] - nk[1]) * HS, nk[2] + (p[2] - nk[2]) * HS], onHead = new Set([B.head, B.earL, B.earL2, B.earR, B.earR2, ...(bear ? [B.extra, B.extra2] : [])]);
  for (const cl of [skin, coat, wool, face]) { const P = cl.a.position, J = cl.a.skinIndex; for (let i = 0; i < cl.n; i++) if (onHead.has(J[i * 4])) { const q = up([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]); P[i * 3] = q[0]; P[i * 3 + 1] = q[1]; P[i * 3 + 2] = q[2]; } }
  for (const n of BONES) if (onHead.has(B[n])) rest[n].p = up(rest[n].p);
  const neckNow = rest.head.p, noseTip = up([0, K.nose[1], onto(hf, 0, K.nose[1]) + K.nose[4]]), topNow = up([0, onTop(hf, K.headC), 0])[1];

  // skeleton and meshes
  const bones = BONES.map((n) => { const b = new THREE.Bone(); b.name = n; return b; }), rig = new THREE.Group();
  BONES.forEach((n, i) => { const r = rest[n], q = r.parent ? rest[r.parent].p : [0, 0, 0]; bones[i].position.set(r.p[0] - q[0], r.p[1] - q[1], r.p[2] - q[2]); bones[i].userData.rest = bones[i].position.clone(); (r.parent ? bones[B[r.parent]] : rig).add(bones[i]); });
  rig.updateMatrixWorld(true); const skeleton = new THREE.Skeleton(bones), sphere = new THREE.Sphere(new THREE.Vector3(0, .6, 0), 1.3), eyeMat = faceMaterial(K);
  const mesh = (g, m, shadow) => { const o = new THREE.SkinnedMesh(g, m); o.bind(skeleton, new THREE.Matrix4()); o.boundingSphere = sphere; o.castShadow = shadow; o.receiveShadow = shadow; rig.add(o); return o; };
  const fg = coat.geometry(THREE.InstancedBufferGeometry); fg.instanceCount = LAYERS; fg.setAttribute('aLayer', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: LAYERS }, (_, i) => (i + 1) / LAYERS)), 1));
  // order matters: same distance, so three.js draws the see-through ones in the order they were made
  yield;
  const meshes = [mesh(skin.geometry(), mats.base, true), mesh(wool.geometry(), mats.knit, true), mesh(fg, mats.fur, false), mesh(face.geometry(), eyeMat, false)];
  return { rig, bones, meshes, face: eyeMat.userData.U, neck: neckNow, headTop: topNow, headW: K.head[0][3] * 2 * HS, nose: noseTip, dispose() { meshes.forEach((m) => m.geometry.dispose()); eyeMat.dispose(); skeleton.dispose(); } };
}
const footUnder = (f, x, z) => { let lo = .05, hi = -.03; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; f(x, m, z) < 0 ? lo = m : hi = m; } return hi; };
const onTop = (f, c) => { let lo = c[1], hi = c[1] + .5; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; f(0, m, c[2] - .03) < 0 ? lo = m : hi = m; } return lo; };

// ------------------------------------------------------------------ pose

const CH = ['bx', 'by', 'bz', 'rx', 'ry', 'rz', 'sq', 'hx', 'hy', 'hz', 'ex', 'ez', 'eb', 'ex2', 'ez2', 'eb2', 'lx', 'ly', 'lz', 'Rx', 'Ry', 'Rz', 'flx', 'fly', 'flz', 'flp', 'frx', 'fry', 'frz', 'frp', 'fyaw', 'tx', 'ty', 'tc', 'lidL', 'lidR', 'joy', 'wide', 'open', 'smile', 'round', 'brow', 'spin', 'free'];
const C = Object.fromEntries(CH.map((n, i) => [n, i])), N = CH.length;
const Z = new THREE.Vector3(), Z2 = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ');

const GAIT = { bunny: { step: .4, time: .5 }, fox: { step: .2, time: .19 }, bear: { step: .235, time: .33 } };
const ACT = { cheer: 1.25, wow: 1.05, giggle: 1.1, clap: 1.3, proud: 1.5 };

/** A loose part on its own spring (ears, tail, scarf, bobble). */
class Loose { constructor(f, d) { this.x = 0; this.v = 0; this.k = (TAU * f) ** 2; this.c = 2 * d * TAU * f; } step(goal, h) { this.v += ((goal - this.x) * this.k - this.v * this.c) * h; this.x = clamp(this.x + this.v * h, -1.4, 1.4); } }

class Friend {
  constructor(K, i, made, calm, ground, shadowGeo, shadowMat) {
    Object.assign(this, { K, calm, ground, name: K.name, where: 'away', worn: null, holding: null });
    this.R = rand(101 + i * 977); this.root = new THREE.Group(); this.root.name = K.name; this.root.visible = false; this.made = made; this.root.add(this.made.rig);
    this.blob = new THREE.Mesh(shadowGeo, shadowMat.clone()); this.blob.position.y = .012; this.root.add(this.blob);
    this.P = new Float32Array(N); this.shown = new Float32Array(N); this.off = new Float32Array(N); this.mixT = 1; this.mixD = .3; this.fresh = true;
    this.clock = this.R() * 20; this.act = null; this.actT = 0; this.actLen = 1; this.dancing = false; this.bpm = 100; this.phase = 0; this.sitting = false; this.asleep = false;
    this.target = null; this.tv = new THREE.Vector3(); this.gx = 0; this.gy = 0; this.vx = 0; this.vy = 0; this.sx = 0; this.sy = 0; this.glx = 0; this.gly = 0; this.glT = this.R() * 2;
    this.blinkAt = 1 + this.R() * 3; this.blinkT = 9; this.twice = false; this.flickAt = 2 + this.R() * 3; this.tilt = 0; this.tiltGoal = 0;
    this.loose = { eL: new Loose(3.1, .24), eR: new Loose(2.8, .22), eL2: new Loose(2.4, .2), eR2: new Loose(2.2, .19), tail: new Loose(1.7, .3), tail2: new Loose(1.5, .22), ex: new Loose(2.6, .2), ez: new Loose(2.3, .2) };
    this.lastY = 0; this.lastV = 0; this.lastYaw = 0; this.vert = 0; this.turn = 0;
    this.yaw = 0; this.go = null; this.feet = [{ x: 0, y: 0, z: 0, p: 0, yaw: 0, down: true }, { x: 0, y: 0, z: 0, p: 0, yaw: 0, down: true }]; this.show = 1; this.showGoal = 1;
    this.grip = new THREE.Group(); this.made.bones[B.hips].add(this.grip); this.grip.position.set(0, K.neck[1] - .1 - K.hipY, .0); this.perch = new THREE.Group(); this.wearK = 0; this.held = null; this.wearData = null; this.hugW = 0; this.holdW = .1; this.holdK = 0;
    this.late = 0; this.doze = 0; this.dozeT = 0;
  }

  // ---- what the game calls
  arrive(from, to) {
    if (this.where === 'away') { this.root.position.copy(from); this.yaw = 0; this.fresh = true; this.root.visible = true; if (this.calm) this.show = 0; }
    this.sitting = this.asleep = false; this.where = 'coming'; this.travel(to);
  }
  leave(to) { if (this.where === 'away') return; this.sitting = this.asleep = false; this.dancing = false; this.where = 'leaving'; this.travel(to); }
  /** Stand there at once, no journey (for example when a saved game opens). */
  appear(at) { this.root.position.copy(at); this.root.visible = true; this.yaw = 0; this.go = null; this.where = 'here'; this.fresh = true; this.late = 0; this.show = 1; }
  lookAt(v) { if (v) { this.tv.copy(v); this.target = this.tv; } else this.target = null; }
  cheer() { this.play('cheer'); } wow() { this.play('wow'); } giggle() { this.play('giggle'); } clap() { this.play('clap'); }
  dance(on, bpm = 100, phase = 0) { on = !!on; if (on !== this.dancing || (on && (bpm !== this.bpm || phase !== this.phase))) this.blend(.35); this.dancing = on; if (on) { this.bpm = bpm > 0 ? bpm : 100; this.phase = phase || 0; if (this.asleep) this.asleep = false; } }
  sit(on) { on = !!on; if (on !== this.sitting) { this.sitting = on; this.blend(.55); } }
  sleep(on) { on = !!on; if (on !== this.asleep) { this.asleep = on; this.act = null; if (on) this.dancing = false; this.blend(on ? 1.3 : .8); } }

  hold(obj) {
    const old = this.holding; if (obj === old) return old; if (old) { this.held = null; this.holding = null; if (old.parent === this.grip) (this.root.parent || this.root).attach(old); }
    if (obj) { this.root.updateWorldMatrix(true, true); this.grip.attach(obj); const b = boxIn(obj, this.grip); this.held = { from: obj.position.clone(), to: obj.position.clone().sub(b.getCenter(Z)), q: obj.quaternion.clone(), t: 0, w: (b.max.x - b.min.x) / 2, d: (b.max.z - b.min.z) / 2, h: (b.max.y - b.min.y) / 2 }; this.holding = obj; if (this.worn && this.name === 'bear') this.placeWorn(); }
    this.blend(.3); return old;
  }
  /** Put on a toy the child drew. Returns the toy that was worn before (with its own size and turn restored). */
  wear(obj, size = .3) {
    const old = this.worn; if (obj === old && obj) return old;
    if (old) { const d = this.wearData; this.perch.remove(old); old.position.copy(d.p); old.quaternion.copy(d.q); old.scale.copy(d.s); this.worn = null; this.wearData = null; }
    if (obj) {
      this.wearData = { p: obj.position.clone(), q: obj.quaternion.clone(), s: obj.scale.clone() }; obj.removeFromParent(); obj.position.set(0, 0, 0); obj.quaternion.identity(); obj.scale.setScalar(1); obj.updateMatrixWorld(true);
      const b = boxIn(obj, null), w = Math.max(b.max.x - b.min.x, .01), h = Math.max(b.max.y - b.min.y, .01), head = this.made.headW, most = Math.min(size, head * 1.3 / w, (this.name === 'bear' ? .44 : .5) / h);
      obj.scale.setScalar(most); const lift = this.name === 'bear' ? (b.max.y + b.min.y) / 2 : b.min.y; obj.position.set(-(b.max.x + b.min.x) / 2 * most, -lift * most, -(b.max.z + b.min.z) / 2 * most);
      this.perch.add(obj); this.worn = obj; this.wearSize = { w: w * most / 2, h: h * most, d: (b.max.z - b.min.z) * most / 2 }; this.wearK = this.name === 'fox' ? -.6 : 0; this.placeWorn(); if (!this.asleep) this.play('proud');
    }
    this.blend(.35); return old;
  }
  placeWorn() {
    const p = this.perch, K = this.K, bn = this.made.bones, s = this.wearSize; p.rotation.set(0, 0, 0);
    if (this.name === 'bunny') { bn[B.head].add(p); p.position.set(0, this.made.headTop - this.made.neck[1] + .004, .015); }
    else if (this.name === 'fox') { bn[B.head].add(p); p.position.set(0, this.made.nose[1] - this.made.neck[1] + .012, this.made.nose[2] - .012); }
    else { bn[B.hips].add(p); p.position.set(0, .235 - K.hipY + .01, .185 + s.d); }
  }
  /** For touch tests, in world units, together with centre(). */
  get hitRadius() { return this.K.height * .56 * (this.root.scale.x || 1); }
  centre(out = new THREE.Vector3()) { return this.made.bones[B.hips].getWorldPosition(out).lerp(this.made.bones[B.head].getWorldPosition(Z2), .75); }

  // ---- inside
  play(a) {
    if (this.where === 'away') return; if (this.asleep && a !== 'giggle') return;
    if (this.act === a && (a === 'giggle' || a === 'clap') && this.actT < this.actLen) { this.actLen = Math.min(this.actT + ACT[a] * .8, this.actT + 2); return; }
    this.act = a; this.actT = 0; this.actLen = ACT[a]; this.blend(.16);
  }
  blend(d) { if (this.mixGo) this.mixD = Math.max(this.mixD, d); else this.mixD = d; this.mixGo = true; }

  travel(to) {
    const g = this.root, s = g.scale.x || 1, W = GAIT[this.name], face = g.rotation.y, dx = to.x - g.position.x, dz = to.z - g.position.z, D = Math.hypot(dx, dz);
    const w = { x: g.position.x, y: g.position.y, z: g.position.z, X: to.x, Y: to.y, Z: to.z, dx: D ? dx / D : 0, dz: D ? dz / D : 1, D, s, t: 0, yaw0: this.yaw };
    if (this.calm || D < .04 * s) { w.fade = true; w.t = 0; this.go = w; this.blend(.2); return; }
    // she keeps a little of her face towards the child while walking sideways
    const dir = wrap(Math.atan2(dx, dz) - face); w.dir = clamp(dir, -2.4, 2.4) * (Math.abs(dir) < 1.9 ? .86 : 1); w.face = face;
    w.n = Math.max(this.name === 'bunny' ? 1 : 3, Math.round(D / (W.step * s))); w.T = W.time; w.r = Math.min(1.2, w.n / 2);
    if (!this.go && this.feet[0].down !== undefined) this.feetFromPose(); w.f0 = this.feet.map((f) => ({ x: f.x, y: f.y, z: f.z, p: f.p, yaw: f.yaw })); w.first = this.name === 'bunny' ? 0 : w.dx > 0 ? 1 : 0; this.go = w; this.blend(.18);
  }
  feetFromPose() { const p = this.fresh ? this.restFeet(this.P) : this.shown, g = this.root, s = g.scale.x || 1, a = g.rotation.y + this.yaw + p[C.spin], c = Math.cos(a), n = Math.sin(a); for (let i = 0; i < 2; i++) { const k = i ? C.frx : C.flx, x = p[k], z = p[k + 2], f = this.feet[i]; f.x = g.position.x + (x * c + z * n) * s; f.z = g.position.z + (-x * n + z * c) * s; f.y = p[k + 1]; f.p = p[k + 3]; f.yaw = a; } }
  restFeet(P) { P[C.flx] = this.K.stance; P[C.frx] = -this.K.stance; P[C.flz] = P[C.frz] = .05; P[C.fly] = P[C.fry] = P[C.flp] = P[C.frp] = P[C.fyaw] = P[C.spin] = P[C.free] = 0; return P; }
  walkX(w, q) { const r = w.r, V = w.D / (w.n - r); if (q <= 0) return 0; if (q >= w.n) return w.D; if (q < r) return .5 * V * q * q / r; if (q > w.n - r) return w.D - .5 * V * (w.n - q) ** 2 / r; return V * (q - r / 2); }
  walkYaw(w, q) { const a = w.n < 3 ? .8 : 1.4; return lerp(w.yaw0 + wrap(w.dir - w.yaw0) * smooth(q / a), 0, smooth((q - (w.n - 1.7)) / 2.3)); }
  plant(w, i, d, yaw, out) { const a = w.face + yaw, c = Math.cos(a), n = Math.sin(a), x = i ? -this.K.stance : this.K.stance, z = .05; out.x = w.x + w.dx * d + (x * c + z * n) * w.s; out.z = w.z + w.dz * d + (-x * n + z * c) * w.s; out.yaw = a; }

  /** Moves the root along the ground and the feet by whole steps: a foot on the ground never moves. */
  stepTravel(dt, P) {
    const w = this.go, g = this.root, bunny = this.name === 'bunny'; w.t += dt;
    if (w.fade) { const out = this.where === 'leaving'; w.show0 ??= this.show;
      if (w.D < .04 * w.s && !out) { g.position.set(w.X, w.Y, w.Z); this.show = Math.min(1, this.show + dt / .5); if (this.show >= 1) this.arrived(); } // already there
      else if (!w.moved) { this.show = w.show0 * (1 - smooth(w.t / .45)); if (this.show <= .001) { if (out) this.arrived(); else { g.position.set(w.X, w.Y, w.Z); this.yaw = 0; w.moved = true; w.t = 0; } } }
      else { const k = smooth(w.t / .6); this.show = k; if (k >= 1) this.arrived(); } this.restFeet(P); return; }
    const q = w.t / w.T; let d; const T1 = this.t1 || (this.t1 = {}), T0 = this.t0 || (this.t0 = {});
    if (bunny) {
      const n = w.n, h = Math.min(Math.floor(q), n), f = q - h, land = .22, prog = (v) => v - .84 * Math.sin(TAU * v) / TAU; d = h >= n ? w.D : (h + prog(f)) * w.D / n;
      const air = clamp((f - land) / (1 - 2 * land)), up = h < n ? 4 * air * (1 - air) : 0, side = f < .5 ? f : 1 - f, crouch = h < n ? smooth(1 - side / land) : 1; const yawAt = (k) => k <= 0 ? w.yaw0 : k >= n ? 0 : w.dir;
      this.yaw = lerp(yawAt(h), yawAt(h + 1), smooth(air));
      for (let i = 0; i < 2; i++) { const F = this.feet[i]; if (h <= 0) Object.assign(T0, w.f0[i]); else this.plant(w, i, h * w.D / n, yawAt(h), T0); if (h < n) this.plant(w, i, (h + 1) * w.D / n, yawAt(h + 1), T1); else Object.assign(T1, T0); const a = clamp((air - i * .05) / .95), m = smooth(a); F.x = lerp(T0.x, T1.x, m); F.z = lerp(T0.z, T1.z, m); F.yaw = T0.yaw + wrap(T1.yaw - T0.yaw) * m; F.y = 4 * a * (1 - a) * .15 + (h ? 0 : w.f0[i].y * (1 - smooth(w.t / .12))); F.p = a > 0 && a < 1 ? .75 * Math.sin(PI * a) * (1 - a * 1.15) : 0; F.down = a <= 0 || a >= 1; }
      P[C.by] += up * .2 - crouch * .05; P[C.sq] += up * .02 + bell((f - .16) / .3) * .09 - crouch * .13; P[C.rx] += .16 + (air > 0 && air < 1 ? (air - .5) * .34 : -.05); P[C.hx] -= .12 + (air - .5) * .2; P[C.ex] -= bell(air) * .25; P[C.ex2] -= bell(air) * .25;
      P[C.ly] += .08 + up * .05; P[C.Ry] += .08 + up * .05; P[C.lz] += .1; P[C.Rz] += .1; P[C.open] = Math.max(P[C.open], up * .45);
      if (q >= n) { this.arrived(); }
    } else {
      const bear = !!(this.name === 'bear'), n = w.n; d = this.walkX(w, q); this.yaw = this.walkYaw(w, q); const early = bear ? 0 : .12, late = bear ? .86 : .95, life = smooth(Math.min(q, n + 1 - q));
      for (let i = 0; i < 2; i++) { const F = this.feet[i], par = (i + w.first) % 2; let k = Math.floor(q + early); if ((k % 2 + 2) % 2 !== par) k--; k = Math.min(k, (n % 2 === par) ? n : n - 1);
        const goal = (k, out) => { if (k < 0) return Object.assign(out, w.f0[i]); const V = w.D / (n - w.r); this.plant(w, i, k >= n - 1 ? w.D : Math.min(w.D, this.walkX(w, k + 1) + .5 * V), this.walkYaw(w, k + 1), out); if (k >= n - 1) { this.plant(w, i, w.D, 0, out); } return out; };
        goal(k - 2, T0); goal(k, T1); if (k < 0) Object.assign(T1, T0);
        const a = k < 0 ? 0 : clamp((q - k + early) / (late + early)), m = lerp(a, smooth(a), .75); F.x = lerp(T0.x, T1.x, m); F.z = lerp(T0.z, T1.z, m); F.yaw = T0.yaw + wrap(T1.yaw - T0.yaw) * m; F.y = Math.sin(PI * a) * (bear ? .055 : .07) + (k < 2 ? w.f0[i].y * (1 - smooth(w.t / .12)) * (a <= 0 ? 1 : 0) : 0); F.p = a > 0 && a < 1 ? Math.sin(PI * a) * lerp(.75, -.45, a) : 0; F.down = a <= 0 || a >= 1; }
      const s = Math.sin(PI * (q + w.first)), b = Math.abs(Math.sin(PI * q));
      if (bear) { P[C.rz] += s * .13 * life; P[C.bx] += -s * .035 * life; P[C.by] += (b * .022 - .012) * life; P[C.hz] -= s * .09 * life; P[C.ry] += Math.cos(PI * (q + w.first)) * .13 * life; P[C.rx] += .05 * life; P[C.lx] += .05 * life; P[C.Rx] += .05 * life; P[C.ly] += .03 * life; P[C.Ry] += .03 * life; const c = Math.cos(PI * (q + w.first)); P[C.lz] += c * .08 * life; P[C.Rz] -= c * .08 * life; P[C.sq] -= (1 - b) * .035 * life; }
      else { P[C.by] += (b * .05 - .014) * life; P[C.sq] += (b - .5) * .05 * life; P[C.rx] += .13 * life; P[C.hx] -= .1 * life; const c = Math.cos(PI * (q + w.first)); P[C.lz] += (.04 + c * .1) * life; P[C.Rz] += (.04 - c * .1) * life; P[C.ly] += .05 * life; P[C.Ry] += .05 * life; P[C.rz] += s * .035 * life; P[C.hz] -= s * .03 * life; P[C.ry] += c * .1 * life; P[C.ty] += s * .22 * life; P[C.tx] += .12 * life; }
      if (q >= n + 1) this.arrived();
    }
    const k = w.D ? d / w.D : 1; g.position.x = w.x + w.dx * d; g.position.z = w.z + w.dz * d; g.position.y = this.ground ? this.ground(g.position.x, g.position.z) : lerp(w.y, w.Y, k);
    if (!this.go) { this.restFeet(P); return; }
    const a = g.rotation.y + this.yaw, c = Math.cos(a), m = Math.sin(a);
    for (let i = 0; i < 2; i++) { const F = this.feet[i], k2 = i ? C.frx : C.flx, x = (F.x - g.position.x) / w.s, z = (F.z - g.position.z) / w.s; P[k2] = x * c - z * m; P[k2 + 2] = x * m + z * c; P[k2 + 1] = F.y; P[k2 + 3] = F.p; F.rel = wrap(F.yaw - a); }
  }
  arrived() { // the change to the next pose starts one frame later, when that pose is known (it may be sitting or dancing)
    this.go = null; this.feet[0].rel = this.feet[1].rel = 0; this.late = this.sitting ? .55 : .3;
    if (this.where === 'leaving') { this.where = 'away'; this.root.visible = false; this.act = null; this.late = 0; } else this.where = 'here';
  }

  look(dt) { // glances, or the thing the game points at; the head follows on a soft spring, the eyes lead
    const T = this.clock; let yaw = 0, pitch = 0;
    if (this.target && !this.asleep) { const g = this.root, s = g.scale.x || 1, h = this.K.neck[1] + .18; Z.copy(this.target); g.updateWorldMatrix(true, false); g.worldToLocal(Z); yaw = clamp(wrap(Math.atan2(Z.x, Math.max(Z.z, -.6) + .35) - this.yaw), -.72, .72); pitch = clamp(-Math.atan2(Z.y - h, Math.hypot(Z.x, Z.z) + .25), -.55, .42); }
    else { this.glT -= dt; if (this.glT <= 0) { this.glT = 1 + this.R() * 2.4; const home = this.R() < .4; this.glx = home ? 0 : (this.R() * 2 - 1) * .62; this.gly = home ? 0 : this.R() * .4 - .27; this.tiltGoal = this.R() < .4 ? (this.R() * 2 - 1) * .2 : 0; } yaw = this.glx; pitch = this.gly; if (this.go) yaw *= .3; }
    const h = Math.min(dt, .05) / 2; for (let i = 0; i < 2; i++) { this.vx += ((yaw - this.gx) * 52 - this.vx * 13) * h; this.gx += this.vx * h; this.vy += ((pitch - this.gy) * 52 - this.vy * 13) * h; this.gy += this.vy * h; }
    const k = 1 - Math.exp(-dt * 16); this.sx += (clamp((yaw - this.gx) * 1.6 + yaw * .5, -1, 1) - this.sx) * k; this.sy += (clamp(-(pitch - this.gy) * 1.8 - pitch * .7, -1, 1) - this.sy) * k; this.tilt += (this.tiltGoal - this.tilt) * (1 - Math.exp(-dt * 3));
    this.blinkAt -= dt; if (this.blinkAt <= 0) { this.blinkT = 0; this.twice = !this.twice && this.R() < .2; this.blinkAt = this.twice ? .26 : 2.4 + this.R() * 3.4; } this.blinkT += dt;
    this.flickAt -= dt; if (this.flickAt <= 0) { this.flickAt = 1.6 + this.R() * 3.6; const L = this.loose, r = this.R(); if (!this.calm || r < .5) { if (r < .35) { L.eL.v += 5; L.eL2.v += 4; } else if (r < .7) { L.eR.v -= 5; L.eR2.v -= 4; } else { L.tail.v += (this.R() < .5 ? -1 : 1) * 5; } } }
  }

  step(dt, t) {
    if (this.where === 'away') return; dt = Number.isFinite(dt) ? clamp(dt, 0, .1) : 0; this.clock += dt;
    if (this.late) { this.blend(this.late); this.late = 0; if (!this.go) { this.shown[C.spin] += this.yaw; this.yaw = 0; } }
    if (!(this.go && this.go.fade)) this.show = Math.min(1, this.show + dt / .35);
    const P = this.P, K = this.K, T = this.clock, name = this.name, calm = this.calm, bunny = name === 'bunny', fox = name === 'fox', bear = name === 'bear'; this.look(dt);
    if (this.act && !this.asleep) { this.actT += dt; if (this.actT >= this.actLen) { this.act = null; this.blend(.22); } } else if (this.act) { this.actT += dt; if (this.actT >= this.actLen) this.act = null; }
    if (this.fresh) { this.feetFromPose(); }

    // --- idle that never stops
    P.fill(0); this.restFeet(P); const rate = [1.95, 2.3, 1.6][bunny ? 0 : fox ? 1 : 2], br = Math.sin(this.asleep ? T * TAU / 4.2 : T * rate);
    P[C.sq] = 1 + br * (this.asleep ? .028 : .013); P[C.smile] = .85; P[C.lx] = P[C.Rx] = .1; P[C.ly] = P[C.Ry] = -K.armLen * .86 + br * .006; P[C.lz] = P[C.Rz] = .035;
    const sway = Math.sin(T * .73 + 1); P[C.bx] = sway * .012; P[C.rz] = -sway * .022; P[C.hz] = this.tilt + sway * .018; P[C.hx] = br * .012; P[C.ty] = Math.sin(T * 1.3) * (fox ? .16 : .1); P[C.tx] = Math.sin(T * .9) * .05;
    P[C.ez] = P[C.ez2] = Math.sin(T * .6) * .02;

    if (this.asleep && !this.go) this.poseSleep(P, T, br); else if (this.sitting && !this.go) this.poseSit(P, T);
    const seated = (this.sitting || this.asleep) && !this.go;
    if (!this.asleep) { P[C.hy] += this.gx * .82; P[C.hx] += this.gy * .8; if (!this.go) { P[C.ry] += this.gx * .16; } }
    if (this.dancing && !this.go && !this.asleep) this.poseDance(P, t, seated);
    if (this.go) this.stepTravel(dt, P); if (this.where === 'away') return;
    if (this.act) this.poseAct(P, seated);
    if (this.worn && !this.asleep) this.poseWorn(P, T);
    if (this.holding) this.poseHold(P);
    const nap = this.asleep && !this.go; this.dozeT = nap ? this.dozeT + dt : 0; this.doze = clamp(this.doze + (nap ? (this.dozeT > .2 ? 1 : 0) : -1) * dt / .16); // eyes shut in one soft move while yawning, never half shut
    { const k = this.blinkT < .15 ? Math.sin(PI * this.blinkT / .15) : 0; P[C.lidL] = Math.max(P[C.lidL], k); P[C.lidR] = Math.max(P[C.lidR], k); P[C.lidL] = Math.max(P[C.lidL], smooth(this.doze)); P[C.lidR] = Math.max(P[C.lidR], smooth(this.doze)); }

    // --- fade the difference to what was shown when something changed
    const S = this.shown, O = this.off;
    if (this.fresh) { O.fill(0); this.mixT = 1; this.mixGo = false; this.fresh = false; }
    if (this.mixGo) { for (let i = 0; i < N; i++) O[i] = S[i] - P[i]; O[C.spin] = wrap(O[C.spin]); O[C.lidL] = O[C.lidR] = 0; this.mixT = 0; this.mixGo = false; if (this.go && !this.go.fade) for (let i = C.flx; i <= C.fyaw; i++) O[i] = 0; }
    this.mixT = Math.min(1, this.mixT + dt / this.mixD); const k = 1 - smoother(this.mixT * .92 + .08); for (let i = 0; i < N; i++) { const v = P[i] + O[i] * k; S[i] = Number.isFinite(v) ? v : 0; }
    this.apply(S, dt);
  }

  poseSit(P, T) {
    const K = this.K; P[C.by] -= K.hipY - (this.name === 'bear' ? .2 : .175); P[C.rx] -= .07; P[C.hx] += .05; P[C.bz] -= .02;
    P[C.flx] = K.stance + .055; P[C.frx] = -K.stance - .055; P[C.flz] = P[C.frz] = .235; P[C.fly] = P[C.fry] = .125; P[C.flp] = P[C.frp] = -1.18; P[C.flp] += Math.sin(T * 1.7) * .09; P[C.frp] += Math.sin(T * 1.7 + 2) * .09; P[C.fyaw] = .3;
    P[C.lx] = P[C.Rx] = .035; P[C.ly] = P[C.Ry] = -.165; P[C.lz] = P[C.Rz] = .115; if (this.name === 'fox') { P[C.tx] += .25; }
  }
  poseSleep(P, T, br) { // body curled to one side behind the head, chin on the paws, tail round the front
    const K = this.K, fox = this.name === 'fox', s = fox ? 1 : -1; P[C.by] -= K.hipY - .14; P[C.bz] -= .2; P[C.rx] = 1.36; P[C.ry] = -.85 * s; P[C.rz] = 0; P[C.bx] = .2 * s; P[C.free] = 1; P[C.hx] = .1; P[C.hy] = .12 * s; P[C.hz] = -.16 * s + br * .012; P[C.smile] = 1; P[C.joy] = 0;
    P[C.flx] = .02 + .16 * s + K.stance; P[C.frx] = .02 + .16 * s - K.stance; P[C.flz] = P[C.frz] = -.14; P[C.fyaw] = 0; P[C.lx] = -.03 + .13 * s; P[C.Rx] = -.03 - .13 * s; P[C.ly] = P[C.Ry] = .15; P[C.lz] = P[C.Rz] = .1; { const y = bell(this.dozeT / 1.3); P[C.open] = y * .75; P[C.round] = y * .7; } P[C.ex] = P[C.ex2] = -.5; P[C.eb] = P[C.eb2] = -.4; P[C.ez] = P[C.ez2] = .25; P[C.ty] = fox ? -.95 : 0; P[C.tx] = 0; P[C.tc] = fox ? .35 : 0;
    if (this.act === 'giggle') { const e = Math.sin(PI * clamp(this.actT / this.actLen)); P[C.hz] += Math.sin(this.actT * 14) * .03 * e; P[C.open] = .15 * e; }
  }

  /** beat = t * bpm / 60 + phase; the feet land on every whole beat. */
  poseDance(P, t, seated) {
    const calm = this.calm, b = (Number.isFinite(t) ? t : this.clock) * this.bpm / 60 + this.phase, bar = Math.floor(b / 4), s1 = Math.sin(PI * b), c1 = Math.cos(PI * b), up = Math.abs(s1), hit = 1 - up, side = Math.floor(b) % 2 ? -1 : 1, still = seated || calm; P[C.joy] = smooth(Math.sin(b * PI / 8 + 1) * 3 - .6); P[C.open] = .3 + .3 * up; P[C.smile] = 1; P[C.brow] = .5;
    if (calm) { P[C.rz] += Math.sin(PI * b / 2) * .05; P[C.hz] += Math.sin(PI * b / 2 + .4) * .09; P[C.ly] += .1 + .03 * s1; P[C.Ry] += .1 - .03 * s1; P[C.lz] += .1; P[C.Rz] += .1; P[C.open] = .15; return; }
    if (this.name === 'bunny') { // springy hops, one paw up then the other, a little twist
      const w = Math.cos(PI * b / 2) , tw = Math.sin(PI * b / 2 + .4); P[C.ry] += tw * .3; P[C.hy] -= tw * .16; P[C.hz] += w * .13; P[C.sq] += up * .05 - hit ** 3 * .11; P[C.ly] = lerp(-.02, .21, smooth(.5 + w)); P[C.Ry] = lerp(-.02, .21, smooth(.5 - w)); P[C.lx] = P[C.Rx] = .19; P[C.lz] = P[C.Rz] = .11;
      if (still) P[C.by] += up * .015; else { const h = up * .11; P[C.by] += h - hit ** 3 * .03; P[C.fly] = Math.max(0, h * .95 - .005); P[C.fry] = Math.max(0, h * .95 - .005); P[C.flp] = P[C.frp] = up * .45; }
    } else if (this.name === 'fox') { // hips side to side, both paws to one side, and a jump with a full turn at the end of two bars
      const p8 = ((b % 8) + 8) % 8, j = clamp(p8 - 6, 0, 2) , air = still ? 0 : p8 > 6 ? bell((p8 - 6.35) / 1.3) : 0, k = p8 > 6 ? 1 - bell(j / 2) : 1;
      P[C.bx] += c1 * .055 * k; P[C.rz] += c1 * .13 * k; P[C.hz] -= c1 * .16 * k; P[C.ry] += c1 * .16 * k; P[C.sq] += (up * .04 - hit ** 3 * .07); P[C.lx] = .13 - c1 * -.07 * k; P[C.Rx] = .13 - c1 * .07 * k; P[C.ly] = .06 + .1 * c1 * k; P[C.Ry] = .06 - .1 * c1 * k; P[C.lz] = P[C.Rz] = .1; P[C.ty] -= c1 * .45; P[C.tx] += .15 * up;
      if (!still) { if (air > 0) { P[C.by] += air * .17; P[C.fly] = P[C.fry] = air * .15; P[C.flp] = P[C.frp] = air * .5; P[C.ly] = lerp(P[C.ly], .2, air); P[C.Ry] = lerp(P[C.Ry], .2, air); } else if (k > .98) { const l = Math.max(0, -c1), r = Math.max(0, c1); P[C.fly] = smooth(l * 1.4 - .4) * .035; P[C.flp] = smooth(l * 1.4 - .4) * .45; P[C.fry] = smooth(r * 1.4 - .4) * .035; P[C.frp] = smooth(r * 1.4 - .4) * .45; } P[C.spin] = p8 > 6 ? TAU * smooth((p8 - 6.35) / 1.3) : 0; if (P[C.spin] >= TAU - 1e-4) P[C.spin] = 0; P[C.by] -= p8 > 6 && p8 < 6.35 ? bell((p8 - 6) / .35) * .03 : 0; }
    } else { // big slow rock from foot to foot, tummy forward, paws clap in front at the end of each bar
      const r = Math.sin(PI * b), l = smooth(Math.max(0, r) * 1.3), q = smooth(Math.max(0, -r) * 1.3), p4 = ((b % 4) + 4) % 4, over = smooth((p4 - 2.5) / .4) * smooth((4.1 - p4) / .3); P[C.rz] -= r * .15; P[C.bx] -= r * .045 * (still ? .3 : 1); P[C.hz] += r * .12; P[C.sq] -= hit ** 2 * .06; P[C.rx] -= .06;
      if (!still) { P[C.fly] = l * .06; P[C.fry] = q * .06; P[C.flx] += l * .03; P[C.frx] -= q * .03; } const pump = r * .07; P[C.lx] = lerp(.16, -.1, over); P[C.Rx] = lerp(.16, -.1, over); P[C.ly] = lerp(.0 + pump, .04, over); P[C.Ry] = lerp(.0 - pump, .04, over); P[C.lz] = P[C.Rz] = lerp(.12, .2, over); if (over > .5) { const c = Math.abs(Math.sin(PI * (b - .5) * 1)); P[C.lx] += .1 * (1 - c); P[C.Rx] += .1 * (1 - c); }
    }
  }

  poseAct(P, seated) {
    const T = this.actT, L = this.actLen, u = T / L, e = smooth(T / .16) * smooth((L - T) / .3), calm = this.calm, feet = !this.go && !seated && !calm, name = this.name, to = (c, v, k = e) => { P[c] = lerp(P[c], v, k); };
    if (this.asleep) return; if (this.dancing && this.act === 'cheer') { to(C.joy, 1); to(C.open, .9); return; }
    if (this.act === 'cheer') {
      to(C.joy, 1); to(C.open, .95); to(C.smile, 1); to(C.brow, 1); const wob = Math.sin(T * 17) * .03 * e; to(C.lx, .2); to(C.Rx, .2); to(C.ly, .17 + wob); to(C.Ry, .17 - wob); to(C.lz, .1); to(C.Rz, .1); P[C.hx] -= .13 * e;
      const jump = (t0, len, h) => { const k = clamp((T - t0) / len), a = 4 * k * (1 - k), pre = bell((T - t0 + .13) / .16), post = bell((T - t0 - len) / .2); const f = feet ? 1 : 0; P[C.by] += (a * h - (pre * .035 + post * .03)) * f + (seated && !calm ? a * h * .2 : 0); P[C.sq] += calm ? 0 : a * .06 - pre * .1 - post * .1; if (f && a > 0) { P[C.fly] += a * h * .92; P[C.fry] += a * h * .92; P[C.flp] += a * .5; P[C.frp] += a * .5; } };
      if (calm) P[C.rz] += Math.sin(T * 6) * .035 * e; else if (name === 'bear') { jump(.13, .36, .13); P[C.rz] += Math.sin((T - .5) * 13) * .09 * smooth((T - .5) / .1) * e; P[C.hz] += Math.sin((T - .5) * 13 + .6) * .07 * e; } else { jump(.13, .38, name === 'bunny' ? .24 : .19); jump(.66, .3, name === 'bunny' ? .13 : .1); if (name === 'fox') P[C.ty] += Math.sin(T * 19) * .4 * e; P[C.ez] += .1 * e; P[C.ez2] += .1 * e; }
    } else if (this.act === 'wow') {
      const g = smooth(T / .12) * smooth((L - T) / .3); to(C.wide, 1, g); to(C.joy, 0, g); to(C.open, .9, g); to(C.round, .45, g); to(C.brow, 1.6, g); to(C.lx, .0, g); to(C.Rx, .0, g); to(C.ly, .02, g); to(C.Ry, .02, g); to(C.lz, .18, g); to(C.Rz, .18, g); if (!calm) { P[C.sq] += bell(T / .5) * .07 - bell((T + .06) / .16) * .05; P[C.rx] -= .08 * g; } P[C.hx] -= .06 * g; P[C.ex] += .12 * g; P[C.ex2] += .12 * g;
    } else if (this.act === 'giggle') {
      const f = Math.sin(T * 26) * smooth((L - T) / .7) * smooth(T / .08); to(C.joy, 1); to(C.open, .5 + .25 * Math.abs(f)); to(C.smile, 1); to(C.lx, -.06); to(C.Rx, -.07); to(C.ly, .03); to(C.Ry, .01); to(C.lz, .17); to(C.Rz, .175); P[C.hz] += .14 * e; P[C.hx] += .06 * e; if (!calm) { P[C.by] += (Math.abs(f) * .014) * (feet ? 1 : .4); P[C.sq] += f * .028; P[C.rz] += f * .035; P[C.rx] += .07 * e; }
    } else if (this.act === 'clap') {
      const k = Math.abs(Math.cos(T * 11.5)) ** .8, x = lerp(.0, .115, k); to(C.joy, .0); to(C.open, .6); to(C.smile, 1); to(C.brow, .8); to(C.lx, -.09 + x); to(C.Rx, -.09 + x); to(C.ly, .03); to(C.Ry, .03); to(C.lz, .2); to(C.Rz, .2); P[C.hz] += Math.sin(T * 5.75) * .07 * e; if (!calm) P[C.sq] += (k - .5) * .035 * e;
    } else if (this.act === 'proud') { // chest out, a happy look at it, eyes closed with joy
      const g = smooth(T / .2) * smooth((L - T) / .35); to(C.joy, smooth((T - .45) / .15) * smooth((L - .2 - T) / .2), 1); to(C.wide, 1 - smooth((T - .3) / .2), g); to(C.open, .55, g); to(C.brow, 1, g); P[C.rx] -= .09 * g; if (!calm) { P[C.sq] += bell(T / .45) * .07 + .025 * g; P[C.by] += .012 * g; if (feet) { const k = bell((T - .1) / .3); P[C.by] += k * .05; P[C.fly] += k * .045; P[C.fry] += k * .045; } } if (name !== 'fox') { P[C.hx] -= .06 * g; P[C.hz] += Math.sin(T * 7) * .06 * g; } if (name === 'bunny') { to(C.lx, .06, g); to(C.Rx, .06, g); to(C.ly, -.09, g); to(C.Ry, -.09, g); to(C.lz, .05, g); to(C.Rz, .05, g); }
    }
  }
  poseWorn(P, T) {
    this.placeK = 1; const s = this.wearSize;
    if (this.name === 'fox') { const w = Math.sin(T * 2.9) * .035 + Math.sin(T * 4.7 + 1) * .022, w2 = Math.sin(T * 3.7 + 2) * .03; P[C.hx] = -.7 + w2 - P[C.rx] * .8; P[C.hy] *= .3; P[C.hz] = w - P[C.rz] * .7; P[C.lx] = lerp(P[C.lx], .15, .8); P[C.Rx] = lerp(P[C.Rx], .15, .8); P[C.ly] = lerp(P[C.ly], -.03 + w, .8); P[C.Ry] = lerp(P[C.Ry], -.03 - w, .8); }
    else if (this.name === 'bunny') { const k = clamp(s.w / .16, .4, 1); P[C.ez] += .3 * k; P[C.ez2] += .3 * k; P[C.hz] *= .6; }
    else if (!this.holding) { const w = Math.min(s.w, .24); P[C.lx] = w - this.K.shoulder[0] + .012; P[C.Rx] = P[C.lx]; P[C.ly] = -.15; P[C.Ry] = -.125; P[C.lz] = P[C.Rz] = .185 + s.d * 1.2; P[C.rx] -= .05; }
  }
  poseHold(P) { const h = this.held, w = clamp(h.w, .05, .26); P[C.lx] = P[C.Rx] = w - this.K.shoulder[0] + .02; P[C.ly] = P[C.Ry] = -.1; P[C.lz] = P[C.Rz] = .19 + Math.min(h.d, .2) * .7; P[C.rx] -= .05; }

  /** The only place that writes to the bones. */
  apply(p, dt) {
    const bn = this.made.bones, K = this.K, sq = clamp(p[C.sq], .72, 1.25), fat = 1 / Math.sqrt(sq), h = bn[B.hips], rest = (b) => b.userData.rest, L = this.loose, rig = this.made.rig;
    rig.rotation.y = this.yaw + p[C.spin]; rig.scale.setScalar(Math.max(.0001, this.show));
    h.position.set(p[C.bx], K.hipY + p[C.by], p[C.bz]); h.rotation.set(p[C.rx], p[C.ry], p[C.rz], 'YXZ');
    const drop = (sq - 1) * K.hipY; if (!this.asleep) h.position.y += drop * .6; bn[B.torso].scale.set(fat, sq, fat);
    const up = (b) => { const r = rest(b); b.position.set(r.x * fat, r.y * sq, r.z * fat); }; up(bn[B.head]); up(bn[B.armL]); up(bn[B.armR]); up(bn[B.tail]); if (this.name === 'fox') up(bn[B.extra]);
    const hq = 1 + (sq - 1) * .45; bn[B.head].scale.set(1 / Math.sqrt(hq), hq, 1 / Math.sqrt(hq)); bn[B.head].rotation.set(clamp(p[C.hx], -1.5, .7), clamp(p[C.hy], -1.1, 1.1), clamp(p[C.hz], -.6, .6), 'YXZ');
    if (p[C.free] > .001) { const b = bn[B.head]; Q.copy(h.quaternion).invert().multiply(b.quaternion); b.quaternion.slerp(Q, clamp(p[C.free])); } // asleep: the head lies level whatever the body does

    // loose parts feel how the body moves
    const y = p[C.by] + sq * .3, v = dt > 0 ? (y - this.lastY) / dt : 0, yaw = p[C.hy] + p[C.ry] + this.yaw, tv = dt > 0 ? clamp(wrap(yaw - this.lastYaw) / dt, -8, 8) : 0; this.lastY = y; this.lastYaw = yaw; const kv = 1 - Math.exp(-dt * 30); this.vert += (clamp(v, -3, 3) - this.vert) * kv; this.turn += (tv - this.turn) * kv;
    const n = Math.max(1, Math.ceil(dt / .008)), hh = dt / n, pull = this.name === 'bunny' ? .34 : .13;
    for (let i = 0; i < n; i++) { L.eL.step(-this.vert * pull, hh); L.eR.step(-this.vert * pull, hh); L.eL2.step(-this.vert * pull * 1.3 + L.eL.x * .5, hh); L.eR2.step(-this.vert * pull * 1.3 + L.eR.x * .5, hh); L.tail.step(-this.turn * .07, hh); L.tail2.step(L.tail.x * 1.2, hh); L.ex.step(-this.vert * .35, hh); L.ez.step(-this.turn * .08 - p[C.rz] * .8, hh); }
    const fold = this.name === 'bunny' ? 1 : 0; for (const [e, s, a] of [['earL', 1, L.eL], ['earR', -1, L.eR]]) { const k = s > 0 ? C.ex : C.ex2, b = bn[B[e]], b2 = bn[B[e + '2']], l2 = s > 0 ? L.eL2 : L.eR2; b.rotation.set(p[k] - a.x * .5 * fold, 0, -s * Math.max(-.1, p[k + 1] - a.x * (fold ? .9 : .8))); b2.rotation.set(p[k + 2] - l2.x * .6 * fold + (fold && s < 0 ? .95 : 0), 0, -s * (-l2.x * .5) + (fold && s < 0 ? .55 : 0)); }
    if (this.name === 'fox') { bn[B.tail].rotation.set(p[C.tx], p[C.ty] + L.tail.x * .7, 0); bn[B.tail2].rotation.set(0, p[C.ty] * .5 + L.tail2.x * .6, p[C.tc] * .6 + p[C.ty] * .2); bn[B.tail3].rotation.set(0, p[C.ty] * .4 + L.tail2.x * .6, p[C.tc] * .8 + p[C.ty] * .3); bn[B.extra].rotation.set(clamp(-L.ex.x * .7 - p[C.rx], -.6, .12), 0, L.ez.x * .8); }
    else { bn[B.tail].rotation.set(0, p[C.ty] * 1.5 + L.tail.x, 0); if (this.name === 'bear') { bn[B.extra2].rotation.z = L.ez.x; const r = rest(bn[B.extra2]); bn[B.extra2].position.set(r.x + L.ez.x * -.05, r.y - Math.abs(L.ex.x) * .03, r.z); } }

    // paws reach for a point: turn the arm towards it and stretch a little
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, b = bn[i ? B.armR : B.armL], k = i ? C.Rx : C.lx; Z.set(s * p[k], p[k + 1], p[k + 2]); const len = Z.length() || .01; Z.divideScalar(len); Z2.set(s * .46, -.88, .12).normalize(); b.quaternion.setFromUnitVectors(Z2, Z); const st = clamp(len / K.armLen, .8, 1.28); armScale(b, Z2, st); }
    for (let i = 0; i < 2; i++) { const b = bn[i ? B.footR : B.footL], k = i ? C.frx : C.flx; b.position.set(p[k], Math.max(0, p[k + 1]), p[k + 2]); b.rotation.set(p[k + 3], (this.go && this.feet[i].rel || 0) + (i ? -1 : 1) * p[C.fyaw], 0, 'YXZ'); }

    // face
    const F = this.made.face, joy = clamp(p[C.joy]); F.uEye.value.set(clamp(p[C.lidL]), clamp(p[C.lidR]), joy, clamp(p[C.wide])); F.uMouth.value.set(clamp(p[C.open]), clamp(p[C.smile], .3, 1), clamp(p[C.round]), clamp(p[C.brow], 0, 1.6)); F.uLook.value.set(this.asleep ? 0 : this.sx, this.asleep ? 0 : this.sy);

    // toy that is worn, thing that is held
    if (this.worn) { this.wearK = Math.min(1, this.wearK + dt / .32); const k = Math.max(.001, this.wearK), q = this.perch; q.scale.setScalar(this.calm ? smooth(k) : k < .7 ? smooth(k / .7) * 1.12 : lerp(1.12, 1, smooth((k - .7) / .3))); if (this.name === 'fox') q.rotation.set(-p[C.hx] - p[C.rx] * .9, 0, -p[C.hz] - p[C.rz] + Math.sin(this.clock * 2.9 + .8) * .05); else if (this.name === 'bear') { q.rotation.set(0, 0, .06); q.visible = !this.holding; } }
    if (this.held) { const o = this.holding, d = this.held; if (o.parent !== this.grip) { this.held = this.holding = null; this.blend(.3); } else { d.t = Math.min(1, d.t + dt / .3); const k = smooth(d.t); Z.copy(d.to); Z.y += -.02; Z.z += .16 + d.d; o.position.lerpVectors(d.from, Z, k); } }
    const air = Math.max(0, Math.min(p[C.fly], p[C.fry])); this.blob.scale.setScalar(this.show * (this.asleep ? 1.35 : 1) * (1 + air)); this.blob.material.opacity = .5 * (1 - clamp(air * 2.6)) * this.show; this.blob.position.set(0, .012, this.sitting ? .06 : 0);
  }
  dispose() { this.made.dispose(); this.blob.material.dispose(); }
}
/** Stretch along the arm only (the arm does not lie on an axis, so the bone gets length by moving scale onto y and x together). */
function armScale(b, dir, st) { b.scale.set(lerp(1, st, Math.abs(dir.x)), lerp(1, st, Math.abs(dir.y)), 1); }
function boxIn(obj, space) { const b = new THREE.Box3(), m = new THREE.Matrix4(), t = new THREE.Box3(); obj.updateWorldMatrix(true, true); const inv = new THREE.Matrix4(); if (space) inv.copy(space.matrixWorld).invert(); obj.traverse((o) => { if (!o.isMesh || o.visible === false) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); t.copy(o.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld)); b.union(t); }); if (b.isEmpty()) b.set(new THREE.Vector3(-.1, -.1, -.1), new THREE.Vector3(.1, .1, .1)); return b; }

/** ground(x, z) -> height is optional: pass it where the floor is not flat. */
export function* friendsBit({ calm = false, ground = null } = {}) {
  const group = new THREE.Group(), mats = makeMaterials(); group.name = 'friends';
  const sg = new THREE.PlaneGeometry(.95, .72).rotateX(-PI / 2), sm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float opacity;void main(){float r=length(v);gl_FragColor=vec4(.05,.03,.09,opacity*pow(max(0.,1.-r),1.5));}', uniforms: { opacity: { value: .5 } } });
  const list = []; for (const [i, K] of KINDS.entries()) { const made = yield* buildFriend(K, mats); yield; list.push(new Friend(K, i, made, calm, ground, sg, sm)); yield; } for (const f of list) { const u = f.blob.material.uniforms; f.blob.onBeforeRender = () => { u.opacity.value = f.blob.material.opacity; }; group.add(f.root); }
  return { group, list, step(dt, t) { for (const f of list) f.step(dt, t); }, dispose() { for (const f of list) f.dispose(); Object.values(mats).forEach((m) => m.dispose()); sg.dispose(); sm.dispose(); group.removeFromParent(); } };
}

export const createFriends = (o) => { const s = friendsBit(o); for (;;) { const q = s.next(); if (q.done) return q.value; } };
