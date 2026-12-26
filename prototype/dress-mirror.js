// The magic mirror of the avatar editor. The child sees itself in the glass and rubs: where the finger was, the glass shows the doll that is like
// the child, at the same place and with the same face. Hats it has drawn sit on both. The camera is in face.js, the likeness in likeness.js.
//
// How it is drawn: the doll stands where it always stands. Over it lies a sheet in the plane of its head: inside the glass the picture of the
// camera with the rubbed holes, outside a wall, so that only the glass shows the doll. Order: doll, sheet, hats, wall, frame (all in the opaque list
// of three.js, with blending of their own, so that nothing is sorted away).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PIC, clamp, lerp } from './worldkit.js';
import { withLook, HAIRS } from './dress-body.js';
import { hand } from './worldkit-ui.js';
import { getHelp } from './help.js';
import { PARTS, SIGNS, alikePic, partButton, tonePic, tuneRow } from './dress-tune.js';
import { faceOf, EDIT } from './dress-pics.js';
import { faceOn, faceStart, faceStop, faceLive, faceLook, faceWhy } from './face.js';
import { likeness, read } from './likeness.js';

const PI = Math.PI,
  TAU = PI * 2,
  MASK = 160, // px of the canvas that remembers where was rubbed
  GRID = 14,
  ENOUGH = 0.42, // so much of the glass rubbed: the rest goes by itself
  WIDE = 0.34, // a child's face from ear to ear is as wide as this on the doll
  AT = [0, 0.875 - 0.775, 0], // the middle of the doll's face, seen from its neck
  GIVE_UP = 9, // s without a picture
  OFFER = 10, // s without a result: then the skin can be picked by hand. Half of it when all but the skin is known
  NEXT = 0.8; // so far away is the neighbour of a skin: one can just see it
// Somebody nobody has measured yet. Never the child on the stage: a doll with its skin would look like a result.
const NEUTRAL = { hair: 'tousle', len: 1, hairC: 2, eye: 'round', iris: 1, skin: 3, extra: 0 },
  SKIN9 = [0, 2, 3, 5, 7, 9, 11],
  STYLE9 = [['fuzz', 0], ['tousle', 0], ['bowl', 1], ['bob', 1], ['long', 2], ['wavy', 2], ['curly', 1]].map(([hair, len]) => ({ hair, len }));
const smooth = (t) => ((t = clamp(t)), t * t * (3 - 2 * t));

// ---------------------------------------------------------------- what it is made of
const HEAD = 'varying vec2 vP;';
const VERT = `${HEAD}void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const OVAL = `uniform vec2 uAB;uniform float uT,uOut,uK;float oval(vec2 p){vec2 q=p/uAB;float l=length(q);return (l-1.)*l/max(length(q/uAB),1e-4);}
  float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`;
const GLASS = `${HEAD}${OVAL}uniform sampler2D uVid,uMask;uniform vec2 uFace,uHead;uniform float uZoom,uSee,uEdge,uHave;uniform vec4 uRip[4];
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
  void main(){
    float d=oval(vP); if(d>.004)discard;
    vec2 off=vec2(0.);float shine=0.;
    for(int i=0;i<4;i++){vec4 r=uRip[i];if(r.w<=0.)continue;vec2 v=vP-r.xy;float l=length(v)+1e-4,w=l-r.z*.62,a=exp(-w*w*900.)*r.w;off+=v/l*a*.035*sin(w*120.);shine+=a*.35;}
    vec2 mu=(vP+off)/uAB*.5/1.06+.5;
    float m=texture2D(uMask,mu).r+(n2(vP*46.+uT*.35)-.5)*.16;
    float hole=smoothstep(.4,.56,m),rim=smoothstep(.12,.45,m)*(1.-smoothstep(.5,.82,m));
    vec2 uv=uFace+(vP+off*1.5-uHead)*uZoom*(1.-rim*.06);
    vec2 e=min(uv,1.-uv);float in1=smoothstep(-.01,.09,min(e.x,e.y))*uSee;
    vec3 c=texture2D(uVid,clamp(uv,.002,.998)).rgb;
    float sw=n2(vP*7.+vec2(uT*.25,-uT*.18))+.5*n2(vP*15.-uT*.3);
    vec3 silver=mix(vec3(.34,.42,.72),vec3(.86,.9,1.),smoothstep(.35,1.1,sw+vP.y*.5));
    silver+=vec3(1.,.95,.8)*pow(h21(floor(vP*70.)),60.)*smoothstep(.5,.1,length(fract(vP*70.)-.5))*(.5+.5*sin(uT*4.+h21(floor(vP*70.)+3.)*40.));
    c=mix(silver,c,in1);
    // where was rubbed before anything is known: only magic, never a doll that is somebody else
    vec2 cell=floor(vP*34.),spk=fract(vP*34.)-.5;float tw=h21(cell+7.);
    vec3 magic=mix(vec3(.98,.72,.36),vec3(1.,.93,.72),smoothstep(.3,1.2,sw))+vec3(1.,.95,.8)*smoothstep(.34,.0,length(spk))*step(.72,tw)*(.5+.5*sin(uT*5.+tw*60.));
    c=mix(c,magic,hole*(1.-uHave));
    float a=1.-hole*uHave;
    // the glass: a bright slant, darker towards the frame, and gold where the picture melts
    float slant=smoothstep(.05,.0,abs(vP.x+vP.y*.55+.13))*.10+smoothstep(.016,.0,abs(vP.x+vP.y*.55+.04))*.09;
    float dark=smoothstep(-.09,0.,d);
    vec3 gold=vec3(1.7,1.05,.38)*rim*(1.+.8*pow(n2(vP*90.+uT*2.),3.))*uEdge;
    vec3 add=gold+vec3(slant+shine*.5);
    float A=clamp(max(a,max(rim*.75*uEdge,dark*.35)),0.,1.);
    vec3 col=c*(1.-dark*.55)*uK*a+add*uK;
    float o=1.-smoothstep(0.,.5,uOut);
    gl_FragColor=vec4(col*o,clamp(A,0.,1.)*o);
  }`;
const WALL = `${HEAD}${OVAL}void main(){
    float d=oval(vP);if(d<-.004)discard;
    vec2 g=vP*7.5;g.x+=mod(floor(g.y),2.)*.5;vec2 f=fract(g)-.5;float a=atan(f.y,f.x),r=length(f),st=r*(1.+.42*cos(a*5.-1.57));
    float s1=smoothstep(.115,.095,st),tw=.5+.5*sin(uT*1.3+h21(floor(g))*40.);
    float top=smoothstep(-.7,.9,vP.y);
    vec3 c=mix(vec3(.105,.05,.215),vec3(.30,.13,.43),top);
    c+=vec3(.55,.33,.10)*s1*(.28+.55*tw*tw);
    c+=vec3(.55,.30,.42)*exp(-max(d,0.)*4.2)*.55;            // light that the mirror throws on the wall
    c*=1.-.62*smoothstep(.17,.0,oval(vP+vec2(-.02,.05)));      // and its shadow
    c*=1.-.35*smoothstep(.45,1.5,length(vP));
    float R=uOut*2.4,q=d-R,hole=smoothstep(-.02,.10,q);
    c+=vec3(2.,1.3,.5)*exp(-q*q*160.)*step(.001,uOut);
    gl_FragColor=vec4(c*uK,uOut>0.?hole:1.);
  }`;
const over = (fragmentShader, uniforms) =>
  new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
    transparent: false, // on purpose: see above
    blending: THREE.CustomBlending,
    blendSrc: fragmentShader === GLASS ? THREE.OneFactor : THREE.SrcAlphaFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
let frameGeo = {};
/** The golden frame round an oval a x b: a thick and a thin ring, pearls, leaves at the sides and a star on top. */
export function frameShape(a, b) {
  const key = a + 'x' + b;
  if (frameGeo[key]) return frameGeo[key];
  const L = [],
    put = (g, c, at, turn, s) => {
      if (g.index) g = g.toNonIndexed();
      g.deleteAttribute('uv');
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(...(at || [0, 0, 0])),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...(turn || [0, 0, 0]))),
        new THREE.Vector3(...(s || [1, 1, 1])),
      );
      g.applyMatrix4(m);
      const col = new THREE.Color(c),
        n = g.attributes.position.count,
        A = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) A.set([col.r, col.g, col.b], i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(A, 3));
      L.push(g);
    },
    ring = (k, r, c, z = 0, n = 96) => {
      const P = Array.from({ length: 64 }, (_, i) => new THREE.Vector3(Math.cos((i / 64) * TAU) * (a + k), Math.sin((i / 64) * TAU) * (b + k), z));
      put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, true), n, r, 10, true), c);
    };
  const GOLD = 0xf4b63c,
    PALE = 0xffdf94;
  ring(0.03, 0.026, GOLD);
  ring(0.002, 0.0085, PALE, 0.016);
  ring(0.06, 0.009, PALE, 0.006);
  for (let i = 0; i < 40; i++) {
    const t = (i / 40) * TAU;
    put(new THREE.SphereGeometry(i % 5 ? 0.0085 : 0.014, 10, 8), i % 5 ? 0xfff4dc : 0xff7fb4, [Math.cos(t) * (a + 0.03), Math.sin(t) * (b + 0.03), 0.026]);
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const t = PI / 2 + s * (0.26 + i * 0.105),
        k = 1 - Math.abs(i - 3.5) * 0.1;
      put(new THREE.SphereGeometry(0.03, 10, 8), i % 2 ? GOLD : PALE, [Math.cos(t) * (a + 0.075), Math.sin(t) * (b + 0.075), 0], [0, 0, t - PI / 2 - s * 0.7], [0.42 * k, 1.05 * k, 0.4]);
    }
  const star = new THREE.Shape(Array.from({ length: 10 }, (_, i) => new THREE.Vector2(Math.sin((i / 10) * TAU) * (i % 2 ? 0.036 : 0.07), Math.cos((i / 10) * TAU) * (i % 2 ? 0.036 : 0.07))));
  put(new THREE.ExtrudeGeometry(star, { depth: 0.016, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.01, bevelSegments: 3 }), PALE, [0, b + 0.078, 0]);
  put(new THREE.SphereGeometry(0.021, 14, 10), 0xff5f9e, [0, b + 0.078, 0.028], null, [1, 1, 0.7]);
  return (frameGeo[key] = mergeGeometries(L));
}
/** Gold that stands before everything: on a narrow screen the curtains are nearer to the eye than the mirror and would cut its sides off. */
const goldMat = () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.55, roughness: 0.27, envMapIntensity: 1.5, fog: false, transparent: false });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  gl_Position.z = gl_Position.z * .02 - gl_Position.w * .98;');
  };
  m.customProgramCacheKey = () => 'mirror-frame';
  return m;
};
const uniforms = (vid, mask) => ({
  uAB: { value: new THREE.Vector2(0.31, 0.4) },
  uT: { value: 0 },
  uOut: { value: 0 },
  uK: { value: 1 },
  uVid: { value: vid },
  uMask: { value: mask },
  uFace: { value: new THREE.Vector2(0.5, 0.5) },
  uHead: { value: new THREE.Vector2(0, 0) },
  uZoom: { value: 0.9 },
  uSee: { value: 0 },
  uEdge: { value: 1 },
  uHave: { value: 0 },
  uRip: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
});
const grey = () => {
  const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
};
/** So that their shaders are ready before the mirror is opened. */
export function mirrorSamples() {
  const t = grey(),
    U = uniforms(t, t),
    p = new THREE.PlaneGeometry(1, 1);
  return [new THREE.Mesh(p, over(GLASS, U)), new THREE.Mesh(p, over(WALL, U)), new THREE.Mesh(frameShape(0.31, 0.4), goldMat())];
}

// ---------------------------------------------------------------- the mirror
/** help = { fig(), kid(), cast(), put(look), begin, say(), away(), pane(), toy }: the figure, the child as it looks now, saving a look, and what follows when it is over.
    toy: there is no camera, or no leave to use it. Then the mirror only opens like a door, and the editor is behind it. */
export function createMirror(kit, help) {
  const own9 = document.createElement('canvas'),
    vid = new THREE.Texture(),
    c = document.createElement('canvas'),
    g = c.getContext('2d', { willReadFrequently: true }),
    mask = new THREE.CanvasTexture(c),
    U = uniforms(vid, mask),
    glass = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), over(GLASS, U)),
    wall = new THREE.Mesh(glass.geometry, over(WALL, U)),
    gold = goldMat();
  let frame = null,
    port = null,
    state = help.toy ? 'toy' : 'wait', // wait -> see -> melt -> doll -> out, or toy -> out
    age = 0,
    dark = 0, // s without a picture
    face = null, // smoothed, as it came with the last picture
    seen = 0, // s with a face in the glass
    lookT = 0.5,
    asking = false,
    like = null, // { look, hairs } the last measured likeness. As long as it is null no doll is shown
    got = {}, // what single tries have found so far
    why = null, // the reason a try gave: 'dark', 'far', 'none', 'turned', 'slow'
    fill = 0, // tries since the doll is out
    lack = 0, // s in the glass without a result
    offer = false, // the skin can be picked by hand
    wanted = false, // the child has rubbed enough or used the wand: the doll comes as soon as there is one
    lum = 1, // how bright the picture is
    count = 0,
    jumps = [], // the face was suddenly somewhere else: there are two
    page = null, // the open row of choices
    cmp = null, // where the picture and the doll meet, -1..1; null: only the doll
    auto = 0, // where the border was put by itself
    idle = 0, // s since a finger was in the glass
    pass = -1, // the hand that shows how: 0..1
    passes = 0,
    lost = 0, // s without a face
    own = null, // the look that was shown last, and is kept at the end
    styles = [], // [worn now, the two others]
    kept = false,
    parts = new Set(),
    shown9 = new Set(), // what only the hand wiped to show it: that work still belongs to the child
    rung = 0,
    melt = 0,
    fingers = new Map(), // every finger rubs for itself: a palm on the glass stops nobody
    tries = 0,
    starting = false,
    mouth = 0,
    kiss = 0,
    dead = false;
  const spots = []; // holes that grow after a tap: { x, y, t }
  c.width = c.height = MASK;
  vid.colorSpace = THREE.SRGBColorSpace;
  vid.generateMipmaps = false;
  vid.minFilter = vid.magFilter = THREE.LinearFilter;
  mask.generateMipmaps = false;
  mask.minFilter = THREE.LinearFilter;
  mask.flipY = true;
  for (const [m, o] of [
    [glass, 40],
    [wall, 42],
  ]) {
    m.renderOrder = o;
    m.frustumCulled = false;
    m.raycast = () => {};
    m.userData.noPick = m.userData.noShadow = 1;
    kit.world.add(m);
  }
  const fog = () => {
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#000';
    g.fillRect(0, 0, MASK, MASK);
    mask.needsUpdate = true;
    cmp = null;
    parts.clear();
    shown9.clear();
    spots.length = 0;
    rung = melt = 0;
  };
  fog();
  const AB = () => U.uAB.value;
  function build() {
    port = kit.port;
    AB().set(port ? 0.31 : 0.33, port ? 0.41 : 0.375);
    if (frame) frame.removeFromParent();
    frame = new THREE.Mesh(frameShape(AB().x, AB().y), gold);
    frame.renderOrder = 43;
    frame.frustumCulled = false;
    frame.raycast = () => {};
    frame.userData.noPick = frame.userData.noShadow = 1;
    kit.world.add(frame);
  }

  // ---- how the doll takes part: its face belongs to the opaque list as long as the glass lies over it, hats come after the glass
  const layers = (on) => {
    const f = help.fig();
    if (!f) return;
    const m = f.body.faceMesh.material;
    m.transparent = !on;
    m.blending = on ? THREE.CustomBlending : THREE.NormalBlending; // the same formula
    for (const w of f.worn.values()) {
      const hat = on && (w.info.slot === 'head' || w.info.slot === 'face');
      if (w.was9 === undefined) w.was9 = w.mesh.renderOrder;
      w.mesh.renderOrder = hat ? 41 : w.was9;
    }
  };
  const wear = (look) => {
    const f = help.fig();
    own = look;
    if (f) f.body.restyle(withLook(help.cast(), look));
    if (kit.view) kit.view.stale();
  };
  const keep = () => {
    if (!own) return;
    kept = true;
    help.put({ ...own });
  };

  // ---- the pictures over the glass: what is missing, the hand that shows how, the knob between person and doll
  const bubble = (css) => {
      const e = document.createElement('div');
      e.style.cssText = `position:absolute;left:0;top:0;pointer-events:none;opacity:0;transition:opacity .25s;${css}`;
      return e;
    },
    sign = bubble('width:140px;height:140px;margin:-70px 0 0 -70px;border-radius:70px;background:#fff;border:6px solid #ffc638;box-sizing:border-box;display:grid;place-items:center;box-shadow:0 6px 18px rgba(20,10,50,.45)'),
    knob = bubble('width:72px;height:72px;margin:-36px 0 0 -36px;border-radius:36px;background:#ffc638;border:4px solid #fff;box-sizing:border-box;box-shadow:0 4px 12px rgba(20,10,50,.45);display:grid;place-items:center'),
    finger = document.createElement('canvas');
  finger.width = 260;
  finger.height = 300;
  finger.style.cssText = 'position:absolute;left:0;top:0;width:130px;height:150px;margin:-18px 0 0 -40px;pointer-events:none;opacity:0;transition:opacity .25s';
  sign.dataset.sign9 = '';
  knob.dataset.knob9 = '';
  knob.innerHTML = '<svg aria-hidden="true" width="46" height="46" viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M16 12L5 24l11 12M32 12l11 12-11 12"/></svg>';
  {
    const x = finger.getContext('2d');
    x.scale(2, 2);
    hand(x, 40, 18, 0.8, true);
  }
  const put9 = (e, on, x, y, s = 1) => {
    const o = on ? '1' : '0';
    if (e.style.opacity !== o) e.style.opacity = o;
    if (!on) return;
    const p = help.pane && help.pane();
    if (p && e.parentNode !== p) p.append(e);
    const q = kit.px(V9.set(glass.position.x + x, glass.position.y + y, glass.position.z));
    e.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) scale(${s.toFixed(3)})`;
  };
  const V9 = new THREE.Vector3(),
    tiny = document.createElement('canvas');
  tiny.width = tiny.height = 8;
  let told = null;
  /** What keeps the mirror from knowing who is there, or null. */
  function missing() {
    if (state !== 'see' || dark > 1.5) return null;
    if (jumps.length > 2) return 'two';
    if (like) return null;
    if (lum < 0.13 || why === 'dark') return 'dark';
    if (lost > 1.4) return 'none';
    if (face && (face.w < 0.15 || why === 'far')) return 'far';
    if (why === 'none' || why === 'turned' || lack > 4.5 || (wanted && lack > 2.5)) return 'none';
    return null;
  }
  function overlay(dt) {
    const m = missing();
    if (m && m !== told) {
      sign.innerHTML = SIGNS[m];
      kit.ding(3);
    }
    if (m !== told) sign.dataset.sign9 = m || '';
    told = m;
    const A = AB();
    put9(sign, !!m, 0, -A.y * 0.66, kit.calm ? 1 : 1 + 0.05 * Math.sin(U.uT.value * 4));
    put9(knob, state === 'doll' && cmp !== null, (cmp || 0) * A.x, -A.y * 0.62);
    // the hand rubs a little itself: what it leaves behind says more than any picture. Nobody helps for long? Then it ends the work.
    idle += dt;
    const guide = getHelp().guide && state === 'see' && !!like && !m && !fingers.size && !spots.length;
    if (!guide) pass = -1;
    else if (pass < 0 && idle > (passes ? 2.6 : 0.35)) pass = 0;
    if (pass >= 0) {
      pass += dt / 1.7;
      const t = Math.min(1, pass),
        x = Math.sin(t * PI * 3 + (passes & 1 ? PI : 0)) * 0.6 * A.x,
        y = (0.34 - 0.6 * t - 0.12 * (passes % 3)) * A.y;
      if (passes >= 2) for (const c of shown9) parts.add(c); // twice shown and nobody helps: now its work counts
      wipe(x, y, 0.062, passes < 2 ? shown9 : parts);
      put9(finger, true, x, y);
      if (pass > 1.05) {
        pass = -1;
        passes++;
        idle = 0;
      }
    } else put9(finger, false);
  }

  // ---- the camera
  function frameIn({ img, f }) {
    if (dead) return;
    if (own9.width !== img.width || own9.height !== img.height) {
      vid.dispose();
      own9.width = img.width;
      own9.height = img.height;
    }
    own9.getContext('2d').drawImage(img, 0, 0); // an own copy: the picture itself is freed at once
    if (count++ % 12 === 0) {
      // only how bright it is, from 64 dots
      const q = tiny.getContext('2d', { willReadFrequently: true });
      q.drawImage(img, 0, 0, 8, 8);
      const d = q.getImageData(0, 0, 8, 8).data;
      let n = 0;
      for (let i = 0; i < 256; i += 4) n += 0.3 * d[i] + 0.6 * d[i + 1] + 0.1 * d[i + 2];
      lum = n / 64 / 255;
    }
    vid.image = own9;
    vid.needsUpdate = true;
    dark = 0;
    if (state === 'wait') {
      state = 'see';
      kit.ding(5);
      kit.ding(9, 0.12);
      idle = 0;
      help.say();
    }
    if (!f) {
      face = face && { ...face, lost: (face.lost || 0) + 1 };
      if (face && face.lost > 12) face = null;
      return;
    }
    const now = U.uT.value;
    if ((face && Math.abs(f.x - face.x) > 0.22) || f.n > 1) jumps.push(now);
    jumps = jumps.filter((t) => now - t < 2.5);
    const k = face ? 0.55 : 1,
      o = { lost: 0 };
    for (const n of Object.keys(f)) if (Number.isFinite(f[n])) o[n] = lerp(face ? face[n] : f[n], f[n], k);
    face = o;
  }
  async function start() {
    if (starting) return;
    starting = true;
    const ok = await faceStart(frameIn);
    starting = false;
    if (!ok && !dead && !document.hidden && ++tries > 2) sorry();
  }
  /** No picture came: the mirror goes as if nothing had been. */
  function sorry() {
    if (state === 'out' || dead) return;
    kit.ding(1);
    help.away();
  }
  /** Takes up an answer. While nobody has rubbed yet the last word counts; then only what is still missing is filled in. */
  function take(m, only) {
    const has = (o, k) => o && o[k] !== null && o[k] !== undefined,
      n = { ...got, shape: { ...got.shape } };
    // what belongs together comes together
    for (const L of [['skin'], ['len', 'curl', 'up', 'vol', 'fringe', 'knots', 'bald', 'tags', 'top'], ['hair', 'hairSure'], ['iris'], ['browC'], ['beard', 'beardC'], ['glasses', 'frame']]) {
      if (!has(m, L[0]) || (only && has(got, L[0]))) continue;
      if (L[0] === 'hair' && m.hairSure <= 0.25) continue; // that says nothing
      for (const k of L) if (has(m, k)) n[k] = m[k];
    }
    if (!has(n, 'len') && m.bald > 0.6) n.bald = m.bald;
    for (const k in m.shape || {}) if (Number.isFinite(m.shape[k]) && !(only && Number.isFinite(n.shape[k]))) n.shape[k] = m.shape[k];
    got = n;
  }
  const whole = () => read(got.skin) !== null && Number.isFinite(got.len) && !!got.hair && !!got.iris && Object.keys(got.shape || {}).length > 9;
  /** The doll that belongs to what is known. What was not seen is neutral, never taken from the child on the stage. */
  function dollOf(base) {
    const l = likeness(got, base);
    if (!Number.isFinite(got.len) && !(got.bald > 0.6)) {
      // nothing of the hair was seen
      Object.assign(l.look, { hair: base.hair, len: base.len });
      l.hairs = [{ hair: base.hair, len: base.len }, ...l.hairs].filter((h, i, L) => L.findIndex((q) => q.hair === h.hair) === i).slice(0, 3);
    }
    return l;
  }
  /** Without a skin there is no doll. Half an answer is kept and put together with the next one. */
  async function measure() {
    if (asking) return;
    asking = true;
    const m = await faceLook();
    asking = false;
    why = faceWhy() || null;
    const begun = parts.size > 0 || state !== 'see';
    if (dead || state === 'out' || state === 'toy' || state === 'wait' || !m || (like && like.own)) return;
    take(m, begun && !!like);
    if (read(got.skin) === null) return;
    const l = dollOf(NEUTRAL);
    if (!like) return found(l);
    if (JSON.stringify(l) === JSON.stringify(like)) return;
    if (!begun) return found(l);
    // the doll is already seen: only what is new goes on it, and nothing that a hand has changed
    const next = { ...own },
      f = { ...own.f },
      same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    for (const k of new Set([...Object.keys(l.look), ...Object.keys(like.look)])) if (k !== 'f' && same(own[k], like.look[k])) next[k] = l.look[k];
    const o = like.look.f || {};
    for (const k in l.look.f || {}) if ((f[k] || 0) === (o[k] || 0)) f[k] = l.look.f[k];
    if (Object.keys(f).length) next.f = f;
    for (const k in next) if (next[k] === undefined) delete next[k];
    if (same(styles, like.hairs.slice(0, 3))) styles = l.hairs.slice(0, 3);
    like = l;
    if (same(next, own)) return;
    wear(next);
    if (state === 'doll') {
      keep();
      kit.ding(8);
      help.say();
    }
  }
  /** Now there is a doll to show. */
  function found(l) {
    const fresh = !like;
    like = l;
    styles = l.hairs.slice(0, 3);
    wear({ ...l.look });
    if (!fresh) return;
    offer = false;
    idle = 0;
    kit.ding(6);
    kit.ding(10, 0.1);
    if (parts.size) party(12);
    if (wanted && state === 'see') finish();
    else help.say();
  }
  /** Nobody could be measured: the person says which skin it is, and goes on from there. */
  function byHand(i) {
    const seen9 = { hair: !!got.hair, len: Number.isFinite(got.len) || got.bald > 0.6 };
    delete got.skin;
    const l = dollOf({ ...NEUTRAL, skin: i });
    found({ look: l.look, hairs: seen9.len ? l.hairs : STYLE9.slice(1, 4), own: 1 });
    finish();
    page = !seen9.hair ? 'hairC' : !seen9.len ? 'style' : null; // only what the glass does not know is asked
  }

  // ---- rubbing
  const cell = (x, y) => Math.floor(((x / AB().x) * 0.5 + 0.5) * GRID) + GRID * Math.floor(((y / AB().y) * 0.5 + 0.5) * GRID);
  const CELLS = (() => {
    let n = 0;
    for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) if (Math.hypot(((i + 0.5) / GRID) * 2 - 1, ((j + 0.5) / GRID) * 2 - 1) < 0.92) n++;
    return n;
  })();
  /** A round hole at p (in the plane of the glass, from its middle), r wide. */
  function wipe(x, y, r, to = parts) {
    const ax = AB().x,
      ay = AB().y,
      px = ((x / ax) * 0.5) / 1.06 + 0.5,
      py = 0.5 - ((y / ay) * 0.5) / 1.06,
      rx = ((r / ax) * 0.5) / 1.06;
    g.save();
    g.translate(px * MASK, py * MASK);
    g.scale(rx * MASK, (rx * MASK * ax) / ay);
    const q = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    q.addColorStop(0, 'rgba(255,255,255,.95)');
    q.addColorStop(0.55, 'rgba(255,255,255,.75)');
    q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q;
    g.globalCompositeOperation = 'lighten';
    g.beginPath();
    g.arc(0, 0, 1, 0, TAU);
    g.fill();
    g.restore();
    mask.needsUpdate = true;
    const k = r * 0.62;
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) {
        const a = x + (i / 3) * k,
          b = y + (j / 3) * k;
        if (Math.hypot(i, j) <= 3.1 && Math.hypot(a / ax, b / ay) < 0.97) to.add(cell(a, b));
      }
    const n = Math.floor((parts.size / CELLS) * 16);
    if (n > rung) {
      rung = n;
      kit.ding(Math.min(11, n), 0, 0.09); // the scale climbs while the glass gets clear
    }
    if (parts.size / CELLS > ENOUGH && state === 'see') finish();
  }
  const party = (n) => {
    const q = glass.position;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      kit.burst(q.x + Math.cos(a) * AB().x, q.y + Math.sin(a) * AB().y, q.z + 0.34, Math.ceil(n / 3), 0.7);
    }
  };
  function ripple(x, y, k = 1) {
    if (kit.calm) return;
    const R = U.uRip.value;
    const r = R.reduce((a, b) => (b.w < a.w ? b : a));
    r.set(x, y, 0, k);
  }
  function finish() {
    if (state !== 'see') return;
    if (!like) {
      // not before there is one: it comes by itself as soon as it is known
      if (!wanted) {
        kit.play('rub');
        party(8);
        ripple(0, 0, 1.2);
      }
      wanted = true;
      return;
    }
    state = 'melt';
    melt = 0;
    kit.play('surprise');
    ripple(0, 0, 1.3);
    help.say();
  }
  /** Person on the left, doll on the right: to compare while something is changed. The finger moves the border. */
  function compare(v) {
    cmp = v;
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#fff';
    if (v !== null) {
      const x = ((v * 0.5) / 1.06 + 0.5) * MASK,
        q = g.createLinearGradient(x - 4, 0, x + 4, 0);
      q.addColorStop(0, '#000');
      q.addColorStop(1, '#fff');
      g.fillStyle = q;
    }
    g.fillRect(0, 0, MASK, MASK);
    mask.needsUpdate = true;
  }
  const local = (p) => {
    const q = kit.plane(p, glass.position.z);
    return q && [q[0] - glass.position.x, q[1] - glass.position.y];
  };
  const inGlass = (p) => p && Math.hypot(p[0] / AB().x, p[1] / AB().y) < 1.02;
  function touch(type, id, p) {
    const q = local(p);
    if (!q || state === 'out' || state === 'toy') return;
    idle = 0;
    if (cmp !== null) {
      if (type === 'down' && inGlass(q)) fingers.set(id, { q, way: 0 });
      if (fingers.has(id) && (type === 'down' || type === 'move')) compare(clamp(q[0] / AB().x, -0.8, 0.8));
      if (type === 'up' || type === 'cancel') fingers.delete(id);
      return;
    }
    if (type === 'down') {
      fingers.set(id, { q, way: 0 });
      if (!inGlass(q)) return;
      ripple(q[0], q[1]);
      kit.play('rub');
      if (state === 'see') wipe(q[0], q[1], 0.06);
      else {
        kit.ding(4 + ((Math.random() * 6) | 0));
        kit.burst(glass.position.x + q[0], glass.position.y + q[1], glass.position.z + 0.34, 8, 0.7);
      }
      return;
    }
    const last = fingers.get(id);
    if (!last) return;
    if (type === 'move') {
      const d = Math.hypot(q[0] - last.q[0], q[1] - last.q[1]),
        n = Math.max(1, Math.ceil(d / 0.03));
      if (d < 0.004) return;
      last.way += d;
      if (state === 'see') for (let i = 1; i <= n; i++) wipe(lerp(last.q[0], q[0], i / n), lerp(last.q[1], q[1], i / n), 0.085);
      if (Math.random() < 0.3 && inGlass(q)) kit.burst(glass.position.x + q[0], glass.position.y + q[1], glass.position.z + 0.34, 2, 0.5, '#ffe27a');
      last.q = q;
      return;
    }
    if (last.way < 0.03 && state === 'see' && inGlass(q) && type === 'up') spots.push({ x: q[0], y: q[1], t: 0 }); // a tap opens a window of its own
    fingers.delete(id);
  }

  // ---- buttons
  const again = () => {
    fog();
    like = null;
    got = {};
    why = page = null;
    own = null;
    offer = wanted = false;
    fill = lack = lost = seen = passes = idle = 0;
    lookT = 0.3;
    state = faceLive() ? 'see' : 'wait';
    age = dark = 0;
    kit.play('whoosh');
    ripple(0, 0, 1);
    help.say();
  };
  /** Something was changed by hand. */
  const change = (look, n = 6) => {
    wear(look);
    keep();
    kit.ding(clamp(n, 0, 11));
    kit.play('rub');
    kit.burst(glass.position.x + (cmp === null ? 0 : 0.12), glass.position.y + 0.3, glass.position.z + 0.34, 8, 0.8);
    help.say();
  };
  const open = (p) => {
    page = p;
    kit.ding(p ? 4 : 2);
    if (!p) compare(null);
    else {
      // what lies in the middle of the face must be seen whole on the doll; a border that a finger has moved stays
      const v = ['nose', 'nose2', 'mouth', 'beard'].includes(p) ? -0.42 : 0;
      if (cmp === null || (cmp === auto && v !== auto)) compare((auto = v));
    }
    help.say();
  };
  function buttons() {
    const back = {
      id: 'mirror-back',
      name: kept ? 'The look from before' : 'Back',
      pic: kept ? EDIT.undo({ ...withLook(help.cast(), help.begin), eyed: 1 }) : PIC.back,
      tap: () => {
        own = null;
        help.put(help.begin ? { ...help.begin } : null);
        kit.ding(2);
        help.away();
      },
    };
    if (state === 'out' || state === 'toy') return null;
    if (state !== 'doll') {
      if (offer && state === 'see')
        return [back, ...SKIN9.map((i) => ({ id: 'mirror-skin-' + i, name: 'Skin', pic: faceOf({ ...withLook(help.cast(), { ...NEUTRAL, skin: i }), eyed: 1 }), tap: () => byHand(i) }))];
      return [back, { id: 'mirror-magic', name: 'Magic', pic: EDIT.wand, bg: '#fff1c4', big: 1, off: state === 'wait', tap: finish }];
    }
    const K = { ...withLook(help.cast(), own || help.begin), eyed: 1 },
      like9 = (l) => faceOf({ ...withLook(K, l), eyed: 1 });
    if (page === 'hairC')
      return [
        { id: 'tune-back', name: 'Back', pic: PIC.back, tap: () => open(null) },
        ...[0, 1, 2, 3, 4, 5, '#8d8a88'].map((c, i) => ({ id: 'mirror-colour-' + i, name: 'Colour of the hair', pic: like9({ hairC: c }), tap: () => (Number.isFinite(got.len) ? ((page = null), compare(null)) : (page = 'style'), change({ ...own, hairC: c }, i + 2)) })),
      ];
    if (page === 'style')
      return [
        { id: 'tune-back', name: 'Back', pic: PIC.back, tap: () => open(null) },
        ...STYLE9.map((h, i) => ({ id: 'mirror-style-' + i, name: 'Other hair', pic: like9(h), tap: () => ((page = null), compare(null), (styles = [h, ...STYLE9.filter((q) => q !== h).slice(1, 3)]), change({ ...own, ...h }, i + 2)) })),
      ];
    if (page === 'all') return [{ id: 'tune-back', name: 'Back', pic: PIC.back, tap: () => open(null) }, ...PARTS.map((p) => partButton(K, own, p, () => open(p)))];
    if (page)
      return tuneRow(
        K,
        own,
        page,
        (look, n, end) => {
          if (end) kit.ding(0);
          change(look, n);
        },
        (p) => open(p || 'all'),
      );
    const skin = Number.isFinite(own && own.skin) ? own.skin : NEUTRAL.skin,
      tone = (d) => {
        const v = Math.round(clamp(skin + d * NEXT, 0, 11) * 10) / 10;
        return { id: d < 0 ? 'mirror-lighter' : 'mirror-darker', name: d < 0 ? 'Lighter skin' : 'Darker skin', pic: tonePic(withLook(K, { skin: v })), off: v === skin, tap: () => change({ ...own, skin: v }, 6 - d * 2) };
      };
    // eight at most: two rows on a phone. A hair style that is taken changes places with the one that was worn
    return [
      back,
      ...styles.slice(1).map((h, i) => ({
        id: 'mirror-hair-' + (i + 1),
        name: 'Other hair',
        pic: like9(h),
        tap: () => {
          styles[i + 1] = { hair: own.hair, len: own.len };
          change({ ...own, ...h }, 4 + i * 2);
        },
      })),
      { id: 'mirror-alike', name: 'More like me', pic: alikePic(K), bg: '#fff1c4', tap: () => open('all') },
      tone(-1),
      tone(1),
      { id: 'mirror-again', name: 'Look into the mirror again', pic: EDIT.mirror(K), tap: again },
      { id: 'mirror-done', name: 'Ready', pic: PIC.check, bg: '#1f9d57', tap: leave },
    ];
  }
  /** The doll comes out: the wall opens, the frame flies past the child, and the doll jumps for joy. */
  function leave() {
    if (state === 'out') return;
    if (own) keep();
    state = 'out';
    age = 0;
    for (const e of [sign, knob, finger]) e.style.opacity = 0;
    faceStop();
    const f = help.fig();
    if (f) {
      f.mover.mirror = null;
      f.mover.blend(0.35);
      f.mover.play('joy');
    }
    kit.play('whoosh');
    kit.play('giggle');
    party(26);
    help.say();
  }

  // ---- every frame
  function step(dt) {
    const f = help.fig();
    if (dead || !f) return;
    if (glass.parent !== kit.world) return help.away(); // the graphics were lost and the place was built anew
    if (port !== kit.port || !frame) build();
    age += dt;
    U.uT.value += kit.calm ? dt * 0.3 : dt;
    for (const r of U.uRip.value)
      if (r.w > 0) {
        r.z += dt;
        r.w = Math.max(0, r.w - dt * 0.95);
      }
    layers(true);
    if (kit.view) U.uK.value = 1 / kit.view.renderer.toneMappingExposure;
    // where the glass stands: in the plane of the doll's head, and the frame before everything the doll holds, on the same line of sight
    const g0 = f.body.root.position,
      cam = kit.cam.position;
    glass.position.set(g0.x, port ? 0.985 : 0.975, g0.z);
    wall.position.copy(glass.position);
    const near = 1 - 0.36 / Math.max(0.8, cam.distanceTo(glass.position)),
      go = state === 'out' ? smooth(age / 0.75) : 0;
    frame.position.copy(cam).lerp(glass.position, near);
    frame.scale.setScalar(near * (1 + go * 2.4));
    frame.rotation.z = kit.calm ? 0 : Math.sin(U.uT.value * 0.9) * 0.006;
    frame.visible = go < 0.98;
    U.uOut.value = go;
    if (state === 'out') {
      if (age > 0.9) help.away(true);
      return;
    }
    if (state === 'toy') {
      if (age > 0.55) leave();
      return;
    }
    if (!faceOn()) return help.away(); // a grown-up switched it off
    if (kit.covered) {
      // a grown-up reads the panel: nobody is filmed behind it
      faceStop();
      dark = 0;
    } else if (!faceLive()) start();
    dark += dt;
    if (dark > 3 && dark - dt <= 3 && state !== 'wait' && !starting) faceStop(); // the pictures just ended (a call, another app): the next step starts anew
    if (dark > GIVE_UP) return sorry();
    lost = face ? 0 : lost + dt;
    if (state === 'see' && !like && dark < 1.5 && !kit.covered) {
      lack += dt;
      if (lack > (got.shape && Object.keys(got.shape).length ? OFFER / 2 : OFFER) && !offer) {
        offer = true;
        kit.ding(5);
        help.say();
      }
    }
    U.uHave.value += ((like ? 1 : 0) - U.uHave.value) * (1 - Math.exp(-dt * 7));
    if (!like) U.uHave.value = 0; // at once: not even for a moment somebody else
    overlay(dt);
    U.uSee.value += ((state === 'wait' || dark > 1.5 ? 0 : 1) - U.uSee.value) * (1 - Math.exp(-dt * 6));

    // the picture moves so that the child's face lies on the doll's
    const head = f.body.bones[f.body.at.head],
      h = head.localToWorld(new THREE.Vector3(...AT)),
      s = f.body.root.scale.x || 1,
      zoom = face ? clamp(face.w / (WIDE * s), 0.45, 1.5) : 1.05,
      k = 1 - Math.exp(-dt * (face ? 14 : 3));
    U.uHead.value.set(h.x - glass.position.x, h.y - glass.position.y);
    if (!face) U.uHead.value.multiplyScalar(0);
    U.uZoom.value += (zoom - U.uZoom.value) * (1 - Math.exp(-dt * 5));
    U.uFace.value.x += ((face ? face.x : 0.5) - U.uFace.value.x) * k;
    U.uFace.value.y += ((face ? 1 - face.y : 0.5) - U.uFace.value.y) * k;
    if (face) {
      const m = f.mover.mirror || (f.mover.blend(0.4), (f.mover.mirror = {}));
      Object.assign(m, face);
      m.x = clamp((face.x - 0.5) * 2.4, -1, 1);
    } else if (f.mover.mirror) {
      f.mover.mirror = null;
      f.mover.blend(0.4);
    }
    f.mover.yaw = 0;

    if ((face || !like) && state !== 'melt') {
      seen += dt;
      if (!like || (!like.own && (state === 'see' ? !parts.size || !whole() : fill < 8 && !whole()))) {
        lookT -= dt;
        if (lookT < 0) {
          lookT = like ? 1.4 : 0.5;
          if (state === 'doll') fill++; // a few more tries for what is still missing
          measure();
        }
      }
    }
    if (face && like && state !== 'melt') {
      // what the face can do: stars out of a wide open mouth, pink ones for a kiss
      const at = head.localToWorld(new THREE.Vector3(0, 0.05, 0.2));
      mouth = face.open > 0.5 ? mouth + dt : 0;
      if (mouth > 0 && Math.floor(mouth / 0.16) !== Math.floor((mouth - dt) / 0.16)) kit.burst(at.x, at.y, glass.position.z + 0.36, 5, 1.2);
      if (mouth > 0 && mouth <= dt * 1.5) kit.play('squeak');
      if (face.pucker > 0.62 && face.open < 0.35 && (kiss -= dt) < 0) {
        kiss = 0.9;
        kit.burst(at.x, at.y, glass.position.z + 0.36, 14, 1.1, '#ff6fa8');
        kit.ding(9);
      }
    }
    for (let i = spots.length - 1; i >= 0; i--) {
      const q = spots[i];
      q.t += dt;
      wipe(q.x, q.y, 0.05 + 0.11 * smooth(q.t / 0.45));
      if (q.t > 0.45) spots.splice(i, 1);
      if (state !== 'see') break;
    }
    if (state === 'melt') {
      melt += dt;
      wipe(0, 0, 0.1 + melt * 1.15);
      if (melt > 0.85) {
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = '#fff';
        g.fillRect(0, 0, MASK, MASK);
        mask.needsUpdate = true;
        state = 'doll';
        if (page) compare(0); // it goes on with a choice
        keep();
        party(20);
        kit.ding(7);
        kit.ding(9, 0.1);
        kit.ding(11, 0.2);
        help.say();
      }
    }
  }
  function close() {
    if (dead) return;
    dead = true;
    faceStop();
    for (const e of [sign, knob, finger]) e.remove();
    layers(false);
    const f = help.fig();
    if (f && f.mover.mirror) {
      f.mover.mirror = null;
      f.mover.blend(0.35);
    }
    if (f) f.body.restyle(help.kid()); // what was only tried on is taken off
    for (const m of [glass, wall, frame]) if (m) m.removeFromParent();
    glass.geometry.dispose();
    glass.material.dispose();
    wall.material.dispose();
    gold.dispose();
    vid.dispose();
    vid.image = null;
    own9.width = own9.height = 1;
    tiny.width = 8; // also the 64 dots are wiped
    mask.dispose();
  }
  return {
    step,
    touch,
    buttons,
    close,
    rest() {
      faceStop();
      U.uSee.value = 0; // and no picture stays on the glass
      own9.width = own9.height = 1;
      tiny.width = 8; // also the 64 dots are wiped
    },
    get state() {
      return state;
    },
    get out() {
      return state === 'out';
    },
    get rubbed() {
      return parts.size / CELLS;
    },
    /** what the picture over the glass says is missing */
    get sign() {
      return told;
    },
    /** is there a doll to be seen now? */
    get have() {
      return U.uHave.value;
    },
    get offer() {
      return offer;
    },
    get page() {
      return page;
    },
    get cmp() {
      return cmp;
    },
    get like() {
      return like;
    },
    get face() {
      return face;
    },
    /** Eye and aim: the whole frame above the buttons. */
    view(foot, tv) {
      const top = port ? 0.035 : 0.02,
        y0 = 0.985 - (port ? 0.53 : 0.47),
        y1 = 0.985 + (port ? 0.57 : 0.53),
        room = Math.max(0.3, foot - top - 0.015),
        side = (port ? 0.42 : 0.45) / Math.max(0.2, 1 - (port ? 0 : 230) / kit.W),
        hh = Math.max((y1 - y0) / room / 2, (side * kit.H) / kit.W),
        d = hh / tv,
        y = (y0 + y1) / 2 + (top + room / 2 - 0.5) * 2 * hh,
        q = help.fig() ? help.fig().body.root.position : { x: 0, z: 0 };
      return [q.x, y, q.z + d, q.x, y, q.z];
    },
  };
}
