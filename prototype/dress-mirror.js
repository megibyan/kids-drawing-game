// The magic mirror of the avatar editor. The child sees itself in the glass and rubs: where the finger was, the glass shows the doll that is like
// the child, at the same place and with the same face. Hats it has drawn sit on both. The camera is in face.js, the likeness in likeness.js.
//
// How it is drawn: the doll stands where it always stands. Over it lies a sheet in the plane of its head: inside the glass the picture of the
// camera with the rubbed holes, outside a wall, so that only the glass shows the doll. Order: doll, sheet, hats, wall, frame (all in the opaque list
// of three.js, with blending of their own, so that nothing is sorted away).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PIC, clamp, lerp } from './worldkit.js';
import { withLook, lookOf } from './dress-body.js';
import { faceOf, EDIT } from './dress-pics.js';
import { faceOn, faceStart, faceStop, faceLive, faceLook } from './face.js';
import { likeness } from './likeness.js';

const PI = Math.PI,
  TAU = PI * 2,
  MASK = 160, // px of the canvas that remembers where was rubbed
  GRID = 14,
  ENOUGH = 0.5, // so much of the glass rubbed: the rest goes by itself
  WIDE = 0.34, // a child's face from ear to ear is as wide as this on the doll
  AT = [0, 0.875 - 0.775, 0], // the middle of the doll's face, seen from its neck
  GIVE_UP = 9; // s without a picture
const smooth = (t) => ((t = clamp(t)), t * t * (3 - 2 * t));

// ---------------------------------------------------------------- what it is made of
const HEAD = 'varying vec2 vP;';
const VERT = `${HEAD}void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const OVAL = `uniform vec2 uAB;uniform float uT,uOut,uK;float oval(vec2 p){vec2 q=p/uAB;float l=length(q);return (l-1.)*l/max(length(q/uAB),1e-4);}
  float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`;
const GLASS = `${HEAD}${OVAL}uniform sampler2D uVid,uMask;uniform vec2 uFace,uHead;uniform float uZoom,uSee,uEdge;uniform vec4 uRip[4];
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
    silver+=vec3(1.,.95,.8)*pow(h21(floor(vP*70.)),60.)*(.5+.5*sin(uT*4.+h21(floor(vP*70.)+3.)*40.));
    c=mix(silver,c,in1);
    float a=1.-hole;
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
function frameShape(a, b) {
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
/** help = { fig(), kid(), castKid, put(look), begin, say(), away() }: the figure, the child as it looks now, saving a look, and what follows when it is over. */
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
    state = 'wait', // wait -> see -> melt -> doll -> out
    age = 0,
    dark = 0, // s without a picture
    face = null, // smoothed, as it came with the last picture
    seen = 0, // s with a face in the glass
    lookT = 0.5,
    asking = false,
    like = null, // { look, hairs } the last measured likeness
    own = null, // the look that was shown last, and is kept at the end
    shownHair = 0,
    kept = false,
    parts = new Set(),
    rung = 0,
    melt = 0,
    fingers = new Map(), // every finger rubs for itself: a palm on the glass stops nobody
    tries = 0,
    starting = false,
    mouth = 0,
    kiss = 0,
    dead = false,
    first = true;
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
    parts.clear();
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

  // ---- the camera
  function frameIn({ img, f }) {
    if (dead) return;
    if (own9.width !== img.width || own9.height !== img.height) {
      vid.dispose();
      own9.width = img.width;
      own9.height = img.height;
    }
    own9.getContext('2d').drawImage(img, 0, 0); // an own copy: the picture itself is freed at once
    vid.image = own9;
    vid.needsUpdate = true;
    dark = 0;
    if (state === 'wait') {
      state = 'see';
      kit.ding(5);
      kit.ding(9, 0.12);
      help.say();
      hint();
    }
    if (!f) {
      face = face && { ...face, lost: (face.lost || 0) + 1 };
      if (face && face.lost > 12) face = null;
      return;
    }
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
  async function measure() {
    if (asking) return;
    asking = true;
    const m = await faceLook();
    asking = false;
    if (!m || dead || state === 'out') return;
    if (like && (parts.size || state !== 'see')) return; // once rubbing has begun the doll stays as it is
    const l = likeness(m, { ...(own || help.begin), extra: lookOf(help.kid()).extra });
    if (like && JSON.stringify(l) === JSON.stringify(like)) return;
    like = l;
    wear({ ...l.look });
    if (state === 'doll') {
      keep();
      party(16);
      help.say();
    }
  }
  function hint() {
    if (!first) return;
    first = false;
    kit.ghost('mirror-rub', () => {
      const q = glass.position,
        p = Array.from({ length: 40 }, (_, i) => kit.px(new THREE.Vector3(q.x + Math.sin((i / 39) * TAU * 1.5) * AB().x * 0.55, q.y + 0.2 - (i / 39) * 0.34, q.z)));
      return p;
    });
  }

  // ---- rubbing
  const cell = (x, y) => Math.floor(((x / AB().x) * 0.5 + 0.5) * GRID) + GRID * Math.floor(((y / AB().y) * 0.5 + 0.5) * GRID);
  const CELLS = (() => {
    let n = 0;
    for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) if (Math.hypot(((i + 0.5) / GRID) * 2 - 1, ((j + 0.5) / GRID) * 2 - 1) < 0.92) n++;
    return n;
  })();
  /** A round hole at p (in the plane of the glass, from its middle), r wide. */
  function wipe(x, y, r) {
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
        if (Math.hypot(i, j) <= 3.1 && Math.hypot(a / ax, b / ay) < 0.97) parts.add(cell(a, b));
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
    state = 'melt';
    melt = 0;
    kit.play('surprise');
    ripple(0, 0, 1.3);
    help.say();
  }
  const local = (p) => {
    const q = kit.plane(p, glass.position.z);
    return q && [q[0] - glass.position.x, q[1] - glass.position.y];
  };
  const inGlass = (p) => p && Math.hypot(p[0] / AB().x, p[1] / AB().y) < 1.02;
  function touch(type, id, p) {
    const q = local(p);
    if (!q || state === 'out') return;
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
    seen = 0;
    lookT = 0.3;
    state = faceLive() ? 'see' : 'wait';
    age = dark = 0;
    kit.play('whoosh');
    ripple(0, 0, 1);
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
    if (state === 'out') return null;
    if (state !== 'doll') return [back, { id: 'mirror-magic', name: 'Magic', pic: EDIT.wand, bg: '#fff1c4', big: 1, off: state === 'wait', tap: finish }];
    const K = { ...withLook(help.cast(), own || help.begin), eyed: 1 };
    return [
      back,
      { id: 'mirror-again', name: 'Look into the mirror again', pic: EDIT.mirror(K), tap: again },
      ...((like && like.hairs) || []).map((h, i) => ({
        id: 'mirror-hair-' + i,
        name: 'Other hair',
        pic: faceOf({ ...withLook(K, h), eyed: 1 }),
        on: shownHair === i,
        tap: () => {
          shownHair = i;
          wear({ ...own, ...h });
          keep();
          kit.ding(4 + i * 2);
          kit.play('rub');
          kit.burst(glass.position.x, glass.position.y + 0.3, glass.position.z + 0.34, 12, 0.9);
          help.say();
        },
      })),
      { id: 'mirror-done', name: 'Ready', pic: PIC.check, bg: '#1f9d57', tap: leave },
    ];
  }
  /** The doll comes out: the wall opens, the frame flies past the child, and the doll jumps for joy. */
  function leave() {
    if (state === 'out') return;
    if (own) keep();
    state = 'out';
    age = 0;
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
    if (!faceOn()) return help.away(); // a grown-up switched it off
    if (kit.covered) {
      // a grown-up reads the panel: nobody is filmed behind it
      faceStop();
      dark = 0;
    } else if (!faceLive()) start();
    dark += dt;
    if (dark > 3 && dark - dt <= 3 && state !== 'wait' && !starting) faceStop(); // the pictures just ended (a call, another app): the next step starts anew
    if (dark > GIVE_UP) return sorry();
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

    if (face && state !== 'melt') {
      seen += dt;
      if (!like || (state === 'see' && !parts.size)) {
        lookT -= dt;
        if (lookT < 0) {
          lookT = 1.4;
          measure();
        }
      }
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
        shownHair = 0;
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
