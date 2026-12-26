// The 3D part of worldkit.js: renderer, light, glow, and shaders that nobody ever waits for without a limit.
// The rules behind it: docs/lessons/speed-on-a-phone.md and never-wait-for-ever.md. The same ideas as in lab.js, for any place.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { Glow, Finish } from './glow.js';
import { setHero, finishDay, setCalm } from './finish.js';
import { C, c3, n3, heroKit, reflections, gradePass } from './look-kit.js';

const PATIENCE = 4000,
  LIMIT = 11000; // ms: one shader without news, and all of them together
let mute = false; // this chip does not report finished shaders; known for all places once it has been seen

// Every value is [night, dusk, day]. A world hands in only what it wants different.
export const LIGHT = {
  studio: 'ice', // reflections: room, night, ice or felt (look-kit.js)
  key: [0x9dbcff, 0xffbe8c, 0xfff2da],
  ki: [1.7, 3.4, 2.7],
  kp: [
    [5, 8, 4],
    [-7, 5, 3],
    [-5, 9, 5],
  ], // sun or moon; it throws the shadow
  hs: [0x5a78e0, 0xb8c4f4, 0xcdeaff],
  hg: [0x24407c, 0xa8a088, 0xa8c890],
  hi: [1.1, 1.15, 1.05], // sky and ground light
  fill: [0x9db4ff, 0xffe8dc, 0xffffff],
  fi: [0.5, 0.45, 0.45],
  env: [0.4, 0.45, 0.5],
  ex: [1.08, 0.95, 0.84], // from the camera, reflections, exposure
  fog: [0x2b3f7d, 0xdcb6b8, 0xcfe8f6],
  fogNear: 16,
  fogFar: 60, // fogFar 0: none
  rim: [0xa9ccff, 0xffc890, 0xffffff],
  rk: [1.1, 1.1, 0.55],
  rd: [-0.6, 0.5, -0.62],
  lo: [0.56, 0.52, 0.58],
  hh: [1.2, 1.24, 1.24],
  tint: [0.15, 0.16, 0.12],
  glow: [0.24, 0.16, 0.06],
  glowFrom: [1.1, 1.2, 1.5],
  shadow: 8, // half the width of the ground that gets shadows
  grade: { shade: [0x2a48c0, 0x6a5ab0, 0x5a8ab0], sk: [0.05, 0.04, 0.02], vig: [0x6a86e0, 0xb49cc4, 0xbcd4dc], vk: [0.7, 0.5, 0.35], sat: [1.08, 1.1, 1.1] },
};

// Glass is drawn twice, first its far wall, then its near one. three.js does that by turning the material round and back, and works out its shader anew
// each time, in every picture. Here a glass material has two shadows of itself that stay as they are; everything else they share with it.
const walls = new WeakMap();
function wallsOf(m) {
  let w = walls.get(m);
  if (!w) {
    w = [THREE.BackSide, THREE.FrontSide].map((side, i) =>
      Object.create(m, {
        side: { value: side },
        id: { value: m.id + 0.25 * (i + 1) },
        uuid: { value: m.uuid + i },
        version: { get: () => m.version, set() {} },
        _listeners: { value: undefined, writable: true },
      }),
    );
    walls.set(m, w);
    m.forceSinglePass = true;
    m.addEventListener('dispose', () => w.forEach((q) => q.dispatchEvent({ type: 'dispose' })));
  }
  return w;
}
const isGlass = (m) => walls.has(m) || (m.transparent && m.side === THREE.DoubleSide && !m.forceSinglePass),
  flatOnes = (m) => (isGlass(m) ? wallsOf(m) : m);
const matsOf = (o) => (!o.material ? [] : Array.isArray(o.material) ? o.material.flatMap(flatOnes) : isGlass(o.material) ? wallsOf(o.material) : [o.material]);
const kindOf = (o) => (o.isInstancedMesh ? (o.instanceColor ? 3 : 1) : o.isSkinnedMesh ? 2 : 0);
const four = () => [0, 1, 2, 3].map(() => new WeakSet());

export function createView(canvas, { width, height, dpr, light = {}, calm = false, patient = false }) {
  const D = { ...LIGHT, ...light, grade: { ...LIGHT.grade, ...light.grade } };
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.debug.checkShaderErrors = false;
  const drawOne = renderer.renderBufferDirect;
  renderer.renderBufferDirect = function (c, s, g, m, o, k) {
    const w = walls.get(m);
    if (!w) return drawOne.call(this, c, s, g, m, o, k);
    drawOne.call(this, c, s, g, w[0], o, k);
    drawOne.call(this, c, s, g, w[1], o, k);
  };
  renderer.info.autoReset = false; // counts of a whole picture, not of its last step
  renderer.setPixelRatio(dpr);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(34, width / height, 0.1, 140);
  scene.add(cam);
  if (D.fogFar) scene.fog = new THREE.Fog(0xffffff, D.fogNear, D.fogFar);
  const HK = heroKit();
  setHero(HK.hero);
  setCalm(calm);

  // ---- light
  const key = new THREE.DirectionalLight(),
    hemi = new THREE.HemisphereLight(),
    fill = new THREE.DirectionalLight();
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  key.shadow.radius = 5;
  const w9 = D.shadow;
  Object.assign(key.shadow.camera, { left: -w9, right: w9, top: w9, bottom: -w9, near: 1, far: 40 });
  fill.position.set(-1.5, 4.5, 9);
  scene.add(key, key.target, hemi, fill);
  const desk = new THREE.PointLight(0xffe6c4, 0, 9);
  desk.position.set(-1.6, 1.4, -1.2);
  cam.add(desk); // the lamp of the painting table

  const comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: 4, resolveDepthBuffer: false }));
  comp.renderTarget1.samples = 0;
  comp.setPixelRatio(dpr);
  comp.setSize(width, height);
  comp.addPass(new RenderPass(scene, cam));
  const bloom = new Glow(new THREE.Vector2(width, height), 0.15, 0.5, 1.2),
    out = new Finish(bloom);
  comp.addPass(bloom);
  comp.addPass(out);
  const grade = gradePass(out, D.grade),
    tods = [];
  let today = 1,
    envOK = false;
  const env = reflections(renderer, scene, D.studio, ask);
  function tod(t) {
    today = t;
    finishDay(t);
    if (envOK) env(t);
    key.color.copy(c3(D.key, t));
    key.intensity = n3(D.ki, t);
    key.position
      .set(
        ...[0, 1, 2].map((i) =>
          n3(
            D.kp.map((p) => p[i]),
            t,
          ),
        ),
      )
      .add(key.target.position);
    hemi.color.copy(c3(D.hs, t));
    hemi.groundColor.copy(c3(D.hg, t));
    hemi.intensity = n3(D.hi, t);
    fill.color.copy(c3(D.fill, t));
    fill.intensity = n3(D.fi, t);
    scene.environmentIntensity = n3(D.env, t);
    renderer.toneMappingExposure = n3(D.ex, t);
    if (scene.fog) scene.fog.color.copy(c3(D.fog, t));
    const u = HK.U,
      e = n3(D.ex, t);
    u.hLo.value = n3(D.lo, t) / e;
    u.hHi.value = n3(D.hh, t) / e;
    u.hTint.value = n3(D.tint, t);
    u.hRim.value.copy(c3(D.rim, t)).multiplyScalar(n3(D.rk, t));
    HK.setDir(...D.rd);
    bloom.strength = n3(D.glow, t);
    bloom.threshold = n3(D.glowFrom, t);
    grade(t);
    for (const f of tods) f(t);
  }

  // ---- shaders
  // Runs a piece of drawing without drawing; gives the shaders it needs as a list of small steps.
  function ask(draw) {
    const seen = new Set(),
      list = [],
      was = [renderer.render, renderer.renderBufferDirect];
    const one = (o, c, sc, m) => {
      const k = m || o.material,
        id = k && k.uuid + kindOf(o);
      if (!k || Array.isArray(k) || seen.has(id)) return;
      seen.add(id);
      const rt = renderer.getRenderTarget();
      list.push(() => {
        const had = o.material,
          kids = o.children,
          fog = scene.fog,
          e = scene.environment,
          at = renderer.getRenderTarget();
        o.material = k;
        o.children = [];
        if (m) scene.fog = scene.environment = null;
        renderer.setRenderTarget(rt);
        try {
          renderer.compile(o, c, sc);
        } finally {
          renderer.setRenderTarget(at);
          o.material = had;
          o.children = kids;
          scene.fog = fog;
          scene.environment = e;
        }
        return k;
      });
    };
    renderer.render = (o, c) =>
      o.traverse((q) => {
        if (q.material) one(q, c, o);
      });
    renderer.renderBufferDirect = (c, sc, geo, m, o) => one(o, c || cam, scene, m);
    try {
      draw();
    } finally {
      [renderer.render, renderer.renderBufferDirect] = was;
    }
    return list;
  }
  const sure = new WeakMap();
  let okAt = 0,
    pushed = 0;
  // Some chips never report a finished shader. After a while the state of the link is asked for: that question waits, but always gets an answer.
  function ready1(p) {
    const a = sure.get(p);
    if (a === true) return true;
    const t = performance.now();
    if (p.isReady()) {
      sure.set(p, true);
      okAt = t;
      return true;
    }
    if (a === undefined) {
      sure.set(p, t);
      return false;
    }
    if (t - Math.max(a, okAt) < (mute ? 30 : PATIENCE)) return false;
    const gl = renderer.getContext();
    gl.getProgramParameter(p.program, gl.LINK_STATUS);
    pushed++;
    mute = true;
    sure.set(p, true);
    okAt = performance.now();
    return true;
  }
  const programs = (m) => {
    const P = renderer.properties.get(m).programs;
    return P ? [...P.values()] : [];
  };
  const linked = (m) => programs(m).every(ready1);
  let made = 0; // shaders handed over and things drawn for the first time: after each the graphics are busy for a while (worlds.js)
  function askFor(o, mat) {
    made++;
    // the shader of this one thing, not of its children
    const kids = o.children,
      had = o.material,
      was = renderer.getRenderTarget();
    o.children = [];
    if (mat) o.material = mat;
    renderer.setRenderTarget(comp.readBuffer);
    try {
      renderer.compile(o, cam, scene);
    } finally {
      renderer.setRenderTarget(was);
      o.children = kids;
      o.material = had;
    }
  }
  const fine = four(),
    asked = four(),
    used = new WeakSet(),
    lows = new WeakMap(),
    lowSeen = new Map(),
    swapped = [],
    hidden = [],
    going = [];
  let phase = 0,
    todo = [],
    open = [],
    fresh = 0,
    waiting = 1,
    bare = 1, // things that not even have a stand-in yet
    ready = false,
    born = performance.now(),
    force = false;
  // Until its own shader is there, a thing wears a plain one with the same colour and picture.
  function low(m) {
    let q = lows.get(m);
    if (q) return q;
    q = new THREE.MeshBasicMaterial({
      side: m.side === THREE.FrontSide ? THREE.FrontSide : THREE.DoubleSide,
      transparent: m.transparent,
      opacity: m.opacity,
      depthWrite: m.depthWrite,
      depthTest: m.depthTest,
      vertexColors: m.vertexColors,
      map: m.map || null,
      color: m.color,
      fog: m.fog,
      alphaTest: m.alphaTest,
      polygonOffset: m.polygonOffset,
      polygonOffsetFactor: m.polygonOffsetFactor,
      polygonOffsetUnits: m.polygonOffsetUnits,
    });
    if (m.userData.paints) {
      // it works its colour or its shape out by itself: the stand-in does the same with the same values, but without its light and its gloss
      q.onBeforeCompile = (sh, r) => {
        const hide = /#include <(?!common>|map_fragment>|color_fragment>)(\w+)>/g;
        sh.fragmentShader = sh.fragmentShader.replace(hide, '#keep <$1>');
        m.onBeforeCompile(sh, r);
        sh.fragmentShader = sh.fragmentShader.replace(hide, '').replace(/#keep </g, '#include <');
        // the simple shader's picture half knows a direction of the skin that its other half never sends
        sh.vertexShader = 'varying vec3 vNormal;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nvNormal = normalize( normalMatrix * normal );');
      };
      q.customProgramCacheKey = () => 'low-' + m.customProgramCacheKey();
    }
    lows.set(m, q);
    m.addEventListener('dispose', () => q.dispose());
    return q;
  }
  const fits = (m) => m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial;
  const standsIn = (o) => matsOf(o).length > 0 && matsOf(o).every(fits);
  const m0 = (q) => (q.customProgramCacheKey === THREE.Material.prototype.customProgramCacheKey ? '' : q.customProgramCacheKey());
  const lowOf = (o) => (Array.isArray(o.material) ? o.material.map(low) : low(o.material));
  function lowGood(o) {
    if (!standsIn(o)) return false;
    let ok = true;
    for (const q of [lowOf(o)].flat()) {
      const k = [kindOf(o), q.side, q.transparent, q.vertexColors, !!q.map, q.fog, q.alphaTest > 0, m0(q)].join();
      let e = lowSeen.get(k);
      if (!e) {
        askFor(o, q);
        lowSeen.set(k, (e = { m: q, ok: false }));
      }
      if (!(e.ok || (e.ok = linked(e.m)))) ok = false;
    }
    return ok;
  }
  function good(o) {
    const k = kindOf(o),
      M = matsOf(o);
    if (M.every((m) => fine[k].has(m))) return true;
    if (!force) {
      if (!M.every((m) => asked[k].has(m))) {
        for (const m of M) {
          // glass has two shaders: out of sight they too are asked for one after the other
          if (asked[k].has(m)) continue;
          if (going.length >= (patient ? 1 : 5)) break;
          if (M.length > 1) askFor(o, m);
          else askFor(o);
          asked[k].add(m);
          going.push([m]);
        }
        return false;
      }
      if (!M.every(linked)) return false;
      const isNew = M.some((m) => programs(m).some((p) => !used.has(p)));
      if (isNew) {
        if (fresh <= 0) return false;
        fresh--;
        made++;
      } // the first drawing costs too
    }
    M.forEach((m) => {
      programs(m).forEach((p) => used.add(p));
      fine[k].add(m);
    });
    return true;
  }
  // ---- many small things that look the same (eyes, lids, mouths, soft spots on the floor) are drawn in one go. A mesh joins with userData.crowd = 1,
  // or 2 when only the colour of its material is its own. Until the shader for many is there, each is drawn by itself.
  const crowds = new Map(),
    crowdGroup = new THREE.Group();
  let coming = 0; // crowds whose shader is not there yet
  crowdGroup.name = 'crowds';
  crowdGroup.matrixAutoUpdate = false;
  scene.add(crowdGroup);
  function grow(c, o, n) {
    const mat = c.mesh ? c.mesh.material : c.own ? o.material.clone() : o.material,
      m = new THREE.InstancedMesh(o.geometry, mat, n);
    if (c.own) {
      mat.color.set(0xffffff);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
      if (c.mesh) m.instanceColor.array.set(c.mesh.instanceColor.array);
    }
    if (c.mesh) {
      m.instanceMatrix.array.set(c.mesh.instanceMatrix.array);
      c.mesh.removeFromParent();
      c.mesh.dispose();
    }
    m.renderOrder = o.renderOrder;
    m.castShadow = o.castShadow;
    m.receiveShadow = o.receiveShadow;
    m.frustumCulled = m.matrixAutoUpdate = false;
    m.raycast = () => {};
    m.count = 0;
    c.mesh = m;
    c.room = n;
    crowdGroup.add(m);
  }
  const alone = (c) => {
    c.mesh.removeFromParent();
    c.mesh.dispose();
    if (c.own) c.mesh.material.dispose();
  };
  /** True: this mesh is drawn with its crowd in this picture. */
  function joins(o) {
    if (o.renderOrder > 100 || o.userData.sample || o.matrixWorld.determinant() < 0) return false; // on the painting table; a sample; turned inside out
    const own = o.userData.crowd === 2,
      by = own ? o.userData.kin : o.material;
    let L = crowds.get(o.geometry);
    if (!L) crowds.set(o.geometry, (L = new Map()));
    let c = L.get(by);
    if (!c) {
      L.set(by, (c = { own, n: 0, ok: false, idle: 0 }));
      grow(c, o, 32);
    }
    if (!c.ok) {
      c.mesh.count = 1;
      if (!(c.ok = good(c.mesh))) {
        if (!c.n) coming++;
        c.idle = 0;
        c.n = -1; // counted once in this picture; counted() puts it back
        return false;
      }
      c.n = 0;
    }
    if (c.n === c.room) grow(c, o, c.room * 2);
    const M = c.mesh,
      at = c.n++ * 16,
      A = M.instanceMatrix.array,
      E = o.matrixWorld.elements;
    for (let i = 0; i < 16; i++) A[at + i] = E[i];
    if (own) o.material.color.toArray(M.instanceColor.array, (c.n - 1) * 3);
    return true;
  }
  function counted() {
    for (const [g, L] of crowds)
      for (const [by, c] of L) {
        const M = c.mesh;
        c.n = Math.max(0, c.n);
        M.count = c.n;
        M.visible = c.n > 0;
        if (c.n) {
          c.idle = 0;
          M.instanceMatrix.clearUpdateRanges();
          M.instanceMatrix.addUpdateRange(0, c.n * 16);
          M.instanceMatrix.needsUpdate = true;
          if (c.own) {
            M.instanceColor.clearUpdateRanges();
            M.instanceColor.addUpdateRange(0, c.n * 3);
            M.instanceColor.needsUpdate = true;
          }
        } else if (++c.idle > 600) {
          alone(c);
          L.delete(by);
          if (!L.size) crowds.delete(g);
        }
        c.n = 0;
      }
  }
  function dressUp(hand) {
    for (let i = going.length - 1; i >= 0; i--) if (going[i].every(linked)) going.splice(i, 1);
    fresh = hand || ready || patient ? 1 : 3;
    // Somebody waits behind the cover: first only the plain stand-ins, a few small shaders. The dear ones are asked for when the place is on the screen.
    const early = !ready && !patient && !force;
    let n = 0;
    bare = 0;
    crowdGroup.visible = false;
    coming = 0;
    scene.traverseVisible((o) => {
      if (!o.material) return;
      if (early && (o.userData.sample || (standsIn(o) && !matsOf(o).every((m) => fine[kindOf(o)].has(m))))) {
        if (!o.userData.sample) {
          n++;
          if (!lowGood(o)) bare++;
        }
        swapped.push(o); // samples of what may come later wait: their dear shaders would stand before the small ones
        return;
      }
      if (o.userData.crowd && !early && joins(o)) {
        hidden.push(o, o.layers.mask);
        o.layers.mask = 0;
        return;
      }
      if (good(o)) return;
      if (!o.userData.sample) {
        n++;
        bare++;
      }
      swapped.push(o);
    });
    crowdGroup.visible = true;
    counted();
    for (const o of swapped)
      if ((ready || early) && !o.userData.sample && lowGood(o)) {
        o.userData.had9 = o.material;
        o.material = lowOf(o);
      } else {
        hidden.push(o, o.layers.mask);
        o.layers.mask = 0;
      }
    // a place that is got ready out of sight is only done when its crowds are; one that somebody waits for is shown before that
    waiting = n + (ready || patient ? coming : 0);
  }
  function undress() {
    for (const o of swapped)
      if (o.userData.had9) {
        o.material = o.userData.had9;
        delete o.userData.had9;
      }
    swapped.length = 0;
    while (hidden.length) {
      const m = hidden.pop();
      hidden.pop().layers.mask = m;
    }
  }
  // The steps before anything can be drawn at all. True: go on and draw.
  function prepare() {
    if (phase > 2) return true;
    if (patient) born = performance.now(); // got ready while nobody waits: the time limit begins when somebody does
    if (performance.now() - born > LIMIT) {
      force = true;
      todo = [];
      open = [];
    }
    if (phase === 0) {
      phase = 1;
      tod(today);
      todo = [
        ...ask(() => {
          comp.passes[0].enabled = false;
          comp.render();
          comp.passes[0].enabled = true;
        }),
        ...env.ask(today),
      ];
    }
    // out of sight one shader at a time: on a new device each costs up to half a second, and the place on the screen stands still meanwhile
    if (patient && open.length && !linked(open[0])) return false;
    for (let i = 0; i < (patient ? 1 : 3) && todo.length; i++) {
      open.push(todo.shift()());
      made++;
    }
    open = open.filter((m) => m && !linked(m));
    if (todo.length || open.length) return false;
    if (phase === 1) {
      phase = 2;
      envOK = true;
      env(today);
      todo = ask(() => {
        renderer.shadowMap.needsUpdate = true;
        renderer.shadowMap.render([key], scene, cam);
      });
      renderer.shadowMap.needsUpdate = false;
      return false;
    }
    phase = 3;
    return true;
  }
  let shade = 0,
    stale = true;
  const samples = [];
  /** One picture. hand: a finger is drawing, so nothing dear may happen now. False: nothing could be drawn yet. */
  function render(hand = false) {
    if (!prepare()) return false;
    if (!ready && performance.now() - born > LIMIT) force = true;
    scene.updateMatrixWorld(); // once, here: the crowds need to know where everybody is
    dressUp(hand);
    if (stale || ++shade > 1) {
      renderer.shadowMap.needsUpdate = true;
      stale = false;
      shade = 0;
    }
    HK.aim(cam);
    renderer.info.reset();
    scene.matrixWorldAutoUpdate = false;
    try {
      comp.render();
    } finally {
      scene.matrixWorldAutoUpdate = true;
      undress();
    }
    if (!waiting || (!patient && !bare)) ready = true;
    if (samples.length && ready && samples.every((s) => s.every((o) => matsOf(o).every((m) => fine[kindOf(o)].has(m)))))
      samples.splice(0).forEach((s) => s[0].userData.top.removeFromParent());
    return true;
  }
  const shot = () => {
    for (let i = 0; i < 2; i++) render();
    return canvas;
  };
  return {
    renderer,
    scene,
    cam,
    key,
    desk,
    bloom,
    tods,
    tod,
    env,
    render,
    shot,
    hero: HK.hero,
    light: D,
    get ready() {
      return ready;
    },
    get waiting() {
      return waiting + samples.length;
    },
    get pushed() {
      return pushed;
    },
    get made() {
      return made;
    },
    stale: () => {
      stale = true;
    },
    /** The place is not looked at: the big pictures it is drawn on are given back (120 MB on a phone); its things, their pictures and all shaders stay. */
    rest() {
      renderer.setDrawingBufferSize(8, 8, 1);
      comp._pixelRatio = 1;
      comp.setSize(64, 64);
      if (key.shadow.map) {
        key.shadow.map.dispose();
        key.shadow.map = null;
      }
    },
    wake() {
      patient = false;
      born = performance.now();
      stale = true;
    },
    /** What finish.js keeps for the place whose turn it is. */
    use() {
      setHero(HK.hero);
      setCalm(calm);
      finishDay(today);
    },
    get lost() {
      return renderer.getContext().isContextLost();
    },
    /** Objects whose shaders will be needed later: built in quiet moments, drawn once too small to see, then taken out. */
    prewarm(list) {
      const g = new THREE.Group();
      g.scale.setScalar(1e-5);
      g.position.set(0, 0, -5);
      cam.add(g); // in front of the camera, or it would be left out
      for (const o of list) {
        g.add(o);
        const all = [];
        o.traverse((q) => {
          if (q.material) {
            q.frustumCulled = false;
            q.userData.sample = 1;
            q.userData.top = o;
            all.push(q);
          }
        });
        if (all.length) samples.push(all);
      }
    },
    resize(w, h, d) {
      renderer.setDrawingBufferSize(w, h, d);
      comp._pixelRatio = d;
      comp.setSize(w, h);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      stale = true;
    },
    dispose() {
      for (const L of crowds.values()) L.forEach(alone);
      crowds.clear();
      comp.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
