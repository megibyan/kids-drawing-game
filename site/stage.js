// The first screen is where you draw. A thick line on the paper, between the two words; when it closes it fills with
// colour, puffs into a knitted creature (creature.js, built from the game's own code) and stands there, alive on its own.
// Left alone, the dinosaur with three circles draws itself first. Nothing that is drawn leaves the browser.
import { somebody } from './doodle.js';
import { guideAt, listen, stageScene, walked } from './scenes.js';

const q = (s) => document.querySelector(s);
const hero = q('.hero'), pad = q('#pad'), ink = q('#ink'), gl = q('#gl'), surface = q('#surface'), invite = q('#invite'), ask = q('#invite .ask'), cta = q('#cta'), own = q('#own'), live = q('#live'), beast = q('.beast');
const small = matchMedia('(max-width: 40em), (max-height: 500px)'); // a phone: the creature gets a floor of its own
const ctaText = cta.textContent;
const hit = q('#hit'), spot2 = q('#spot2'), closing = q('#close-h'), closingText = closing.textContent;
const text = hero.dataset; // the stage's sentences, in the page's language
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const inOut = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const back = (t) => { t = clamp(t); return 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2; };
const rand = (a, b) => a + Math.random() * (b - a);
const COLORS = ['#19c39c', '#ff8a3d', '#8b6cf0', '#ffc21f', '#f5648f'];
// where the dinosaur stands inside the picture of it (.beast): the place and size the drawn one gets too
const STILL = { x0: 0.016, x1: 0.782, y0: 0.03, y1: 0.918 };
const WAIT = 5000; // ms in view, with no pointer on the paper, before it draws itself

// ---------------------------------------------------------------- where things are, in hero pixels
let W = 0, H = 0, U = 100, inkDpr = 1, lineW = 10, L = null; // L: the layout
function box(el) {
  const a = el.getBoundingClientRect(), b = hero.getBoundingClientRect();
  return { x0: a.left - b.left, y0: a.top - b.top, x1: a.right - b.left, y1: a.bottom - b.top, w: a.width, h: a.height };
}
function textBox(el) { // the letters, not the element's full width
  const r = document.createRange(); r.selectNodeContents(el);
  const a = r.getBoundingClientRect(), b = hero.getBoundingClientRect();
  return { x0: a.left - b.left, x1: a.right - b.left, w: a.width };
}
function layout() {
  const w = hero.clientWidth, h = hero.clientHeight;
  const moved = W ? [w / W, h / H] : [1, 1];
  W = w; H = h; U = H / 8;
  buttons();
  const upright = matchMedia('(max-aspect-ratio: 1/1)').matches;
  // upright: the front word stands on the copy, wherever the copy's top is in this language and at this size. The
  // stylesheet's --copy is a first guess for the moment before this runs; a guess alone let the word run through the
  // text on an upright tablet, and through longer small print on a phone.
  if (upright) hero.style.setProperty('--copy', `${Math.ceil(hero.getBoundingClientRect().bottom - q('.pitch').getBoundingClientRect().top) + 8}px`);
  else hero.style.removeProperty('--copy');
  // the two channels under the copy keep their codes in every language: where the front word is so wide that it would
  // run under them (Russian, Chinese) the word moves left as far as it needs; only if that is not enough do the codes,
  // and last the links, give way (further down)
  const frontEl = q('.word.front'), follow = q('.follow');
  frontEl.style.marginLeft = '';
  if (follow) { follow.classList.remove('tight'); follow.style.visibility = ''; }
  if (follow && !upright) { // upright: the links stand in a row under the word, nothing to give way to
    const f = box(follow), t = { ...box(frontEl), ...textBox(frontEl) };
    if (f.h > 0 && f.y1 > t.y0 - 8 && f.x0 < t.x1 + 16) frontEl.style.marginLeft = `${-Math.min(t.x1 + 16 - f.x0, Math.max(0, t.x0 - 16))}px`;
  }
  const head = box(q('.top')), word = { ...box(q('.word.back')), ...textBox(q('.word.back')) }, front = { ...box(q('.word.front')), ...textBox(q('.word.front')) }, pitch = box(q('.pitch')), b = box(beast);
  const still = { x0: b.x0 + STILL.x0 * b.w, x1: b.x0 + STILL.x1 * b.w, y0: b.y0 + STILL.y0 * b.h, y1: b.y0 + STILL.y1 * b.h };
  // the room a creature may fill: between the header and the front word, left of the copy
  const room = { x0: upright ? 0 : 12, x1: upright ? W : pitch.x0 - 16, y0: head.y1 };
  // the paper: what is drawn on. On a wide screen it lies across the lower right corner of the first word, which has to stay
  // readable in every language (IT'S, ES, IL, È, ОН, 它, ¡ESTÁ); on an upright one it lies between the two words
  const paper = upright ? { x0: 16, x1: W - 16, y0: word.y1 + 12, y1: front.y0 + front.h * 0.2 }
    : { x0: word.x0 + word.w * 0.4, x1: pitch.x0 - 32, y0: word.y0 + word.h * 0.52, y1: front.y0 + front.h * 0.3 };
  // the two channels under the copy give way to the front word: first without their codes, then not at all
  if (follow && !upright) {
    const hit = () => { const f = box(follow); return f.h > 0 && f.y1 > front.y0 - 8 && f.x0 < front.x1 + 8; };
    if (hit()) { follow.classList.add('tight'); if (hit()) follow.style.visibility = 'hidden'; }
  }
  L = { upright, still, room, stage: paper, front, word, pitch, head };
  const place2 = (el, r) => Object.assign(el.style, { left: `${r.x0}px`, top: `${r.y0}px`, width: `${r.x1 - r.x0}px`, height: `${r.y1 - r.y0}px` });
  place2(surface, paper);
  place2(invite, { x0: paper.x0, x1: paper.x1, y0: paper.y0, y1: Math.min(paper.y1, front.y0) });
  placePad();
  // the stage button: beside the front word where there is room, under the first word on an upright screen
  const side = Math.max(20, head.x0 + parseFloat(getComputedStyle(q('.top')).paddingLeft));
  const beside = !upright && own.offsetWidth + side + 24 < front.x0;
  Object.assign(own.style, { left: `${side}px`, top: `${upright ? word.y1 + 10 : beside ? front.y0 + front.h * 0.36 : head.y1 + 2}px` });
  inkDpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(9e6 / (W * H)));
  ink.width = Math.round(W * inkDpr); ink.height = Math.round(H * inkDpr);
  lineW = clamp(Math.min(W, H) * 0.016, 7, 30);
  strokes.forEach((s) => s.forEach((p) => { p[0] *= moved[0]; p[1] *= moved[1]; }));
  paint();
}

// On an upright screen there is one button, in the copy, and its words follow what is going on: nothing lies over the
// stage. On a wide one the second button stands beside the front word.
function buttons() {
  const upright = matchMedia('(max-aspect-ratio: 1/1)').matches;
  const next = born && state === 'awake' ? (born.demo ? text.own : text.again) : null;
  cta.textContent = upright && next ? next : ctaText;
  own.textContent = next || '';
  own.hidden = upright || !next;
}

// ---------------------------------------------------------------- the line
const g = ink.getContext('2d');
let strokes = [], line = null, ghost = 1, flood = null;
function path(s) {
  g.beginPath();
  g.moveTo(s[0][0], s[0][1]);
  for (let i = 1; i < s.length - 1; i++) g.quadraticCurveTo(s[i][0], s[i][1], (s[i][0] + s[i + 1][0]) / 2, (s[i][1] + s[i + 1][1]) / 2);
  const e = s[s.length - 1];
  g.lineTo(e[0] + 0.1, e[1]);
}
function paint() {
  g.setTransform(inkDpr, 0, 0, inkDpr, 0, 0);
  g.clearRect(0, 0, W, H);
  if (flood && strokes.length) { // the colour runs into the outline just before it gets up
    g.save();
    g.beginPath(); strokes[0].forEach((p) => g.lineTo(p[0], p[1])); g.closePath(); g.clip();
    g.globalAlpha = flood.a; g.fillStyle = flood.color;
    g.beginPath(); g.arc(flood.x, flood.y, Math.max(1, flood.r), 0, 7); g.fill();
    g.restore();
  }
  g.globalAlpha = ghost;
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = token('ink'); g.lineWidth = lineW;
  for (const s of strokes) { path(s); g.stroke(); }
  if (hintT !== null && L) scribble();
  g.globalAlpha = 1;
}

// ---------------------------------------------------------------- the hint: a marker scribbles a loop, lifts, again
let hintT = null, hintRaf = 0, hintStart = 0;
function scribble() {
  const s = L.stage, w = s.x1 - s.x0, bottom = Math.min(s.y1, L.front.y0), h = bottom - s.y0;
  const r0 = Math.min(w, h) * 0.11, cx = s.x0 + w / 2, k = lineW / 11;
  // the marker never lies on the words above it: on a flat sheet the loop moves down as far as the sheet allows, then
  // the marker is drawn smaller. An upright screen has the least room: there it rather lies flatter, lifts sideways and
  // draws a flatter loop, and only then shrinks with the loop
  if (!L.askY) { const t = q('.touch'), words = box(getComputedStyle(t).display !== 'none' ? t : q('.ask')); if (words.h) L.askY = words.y1; }
  const top = (L.askY || s.y0 + h * 0.45) + 4, low = bottom - 4 - lineW * 0.4; // the highest and lowest the middle of its ink may reach
  const flat = L.upright && low - top < 80 * k * 0.7 + r0 * 1.8;
  invite.classList.toggle('flat', flat); // the little arrow would cross the marker there
  const tilt = flat ? 1.2 : 0.75, ry = flat ? 0.4 : 0.62, lift = flat ? 0 : 0.5;
  const tall = (98 * Math.cos(tilt) + 12 * Math.sin(tilt)) * k; // the marker's height as it lies
  const f = flat ? clamp((low - top) / (tall + r0 * (2 * ry + 0.06)), 0, 1) : 1, r = r0 * f;
  const small = flat ? f : clamp((low - top - r0 * (L.upright ? 1.8 : 1.3)) / tall, 0.55, 1);
  const cy = Math.min(low - r * (ry + 0.06), Math.max(s.y0 + h * 0.8, top + r * (ry + (L.upright ? lift : 0)) + tall * small));
  const at = (u) => [cx + (u - 0.5) * r0 * 4.6 + Math.sin(u * 12.6) * r0 * 0.75, cy - Math.cos(u * 12.6) * r * ry + Math.sin(u * 31) * r * 0.06];
  const t = hintT % 2.8, drawn = inOut(t / 1.7), a = 1 - clamp((t - 2.2) / 0.35);
  if (a <= 0) return;
  const pts = Array.from({ length: Math.max(2, Math.round(drawn * 90)) }, (_, i) => at((i / 89)));
  g.globalAlpha = a; g.strokeStyle = token('ink'); g.lineWidth = lineW * 0.8; path(pts); g.stroke();
  // the marker: tip on the line's end, lifted off once the loop is done
  const [x, y] = pts[pts.length - 1], up = inOut((t - 1.8) / 0.4) * r0 * 0.5;
  g.save();
  g.translate(x + up * (flat ? 1 : 0.4), y - up * lift * 2); g.rotate(tilt); g.scale(k * small, k * small);
  g.fillStyle = token('ink'); g.beginPath(); g.moveTo(0, 0); g.lineTo(-7, -18); g.lineTo(7, -18); g.fill();
  g.fillStyle = token('pop'); g.strokeStyle = token('ink'); g.lineWidth = 3;
  g.beginPath(); g.roundRect(-12, -86, 24, 68, 6); g.fill(); g.stroke();
  g.fillStyle = token('ink'); g.beginPath(); g.roundRect(-12, -98, 24, 18, 6); g.fill();
  g.restore();
}
const hinting = () => !calm && !pressed && state === 'empty' && where === 'hero' && !pad.hidden;
function hint(now) {
  hintRaf = 0;
  if (!hinting()) { hintT = null; paint(); return; }
  hintStart ||= now;
  hintT = (now - hintStart) / 1000;
  paint();
  hintRaf = requestAnimationFrame(hint);
}
function startHint() { hintStart = 0; if (!hintRaf) hintRaf = requestAnimationFrame(hint); }
function stopHint() { cancelAnimationFrame(hintRaf); hintRaf = 0; hintT = null; invite.classList.remove('flat'); paint(); }

// ---------------------------------------------------------------- the creature
// World: U css px of the hero are one unit; x = 0 is its middle, y = 0 its top, y up. The plane z = 0 lies on the page.
let E = null, R = null, T, scene, camera, sun, floorShadow, holder, inner, born = null, world = null, engine = null;
const load = () => engine || (engine = import('./creature.js').then(async (m) => {
  E = m;
  await frameGap(); // running the file and opening the graphics are two pieces of work, not one
  setup();
  warmUp().catch(() => {}); // only a head start: a real build shows its own failure
  return m;
}).catch(() => { fail(); return null; }));
// heavy work comes in pieces: after a picture has gone to the screen, or when there is nothing else to do
const frameGap = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
const spare = () => new Promise((done) => (window.requestIdleCallback ? requestIdleCallback(() => done(), { timeout: 500 }) : setTimeout(done, 50)));
const toWorld = (x, y) => [(x - W / 2) / U, -y / U];
let eye = { x: 0, y: -4 };

function setup() {
  T = E.THREE;
  R = new T.WebGLRenderer({ canvas: gl, alpha: true, antialias: true });
  R.toneMapping = T.NeutralToneMapping;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFShadowMap;
  scene = new T.Scene();
  scene.add(new T.HemisphereLight(0xffffff, 0xcfc4b4, 1.55));
  sun = new T.DirectionalLight(0xfff0d8, 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.002;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  const rim = new T.DirectionalLight(0xcfe0ff, 1.1);
  rim.position.set(5, 3, -4);
  scene.add(rim);
  floorShadow = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: 0.18, depthWrite: false }));
  floorShadow.receiveShadow = true;
  floorShadow.visible = false;
  holder = new T.Group(); inner = new T.Group(); holder.add(inner); // it shifts its weight about its feet
  scene.add(floorShadow, holder);
  camera = new T.PerspectiveCamera();
  size3d();
}
// The shaders and the creature code are warmed up before anybody has drawn, piece by piece in spare time. A drawing
// that is finished sooner does not wait: its own build (prepare) does the same work, and this stops.
async function warmUp() {
  const steps = E.waking([[[-0.5, -0.5], [0.5, -0.5], [0.4, 0.5], [-0.5, 0.4], [-0.5, -0.5]]], {});
  for (let step = { done: false }; !step.done;) {
    await spare();
    if (job || born) return;
    if (line || state === 'drawing') continue; // not under a moving pen
    step = steps.next();
    if (step.done) await compile(step.value.creature); // kept alive: every later creature uses its shader programs
  }
}
// Draws a new creature once where nobody sees it, so that its shaders and buffers are not made in its first visible
// picture. The canvas is wiped in the same task, before the screen gets it.
async function compile(c) {
  const all = [];
  c.object.traverse((o) => all.push([o, o.frustumCulled]));
  inner.add(c.object);
  look(0);
  const ready = R.compileAsync(scene, camera);
  c.object.removeFromParent();
  await ready;
  if (born) return; // somebody is on the canvas by now
  await frameGap();
  if (born) return;
  inner.add(c.object);
  look(0);
  const shadow = floorShadow.visible;
  floorShadow.visible = true;
  for (const [o] of all) o.frustumCulled = false;
  R.render(scene, camera);
  R.clear();
  for (const [o, was] of all) o.frustumCulled = was;
  floorShadow.visible = shadow;
  c.object.removeFromParent();
}
function size3d(w = W, h = H) {
  if (!R) return;
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.sqrt(5e6 / (w * h))));
  R.setSize(w, h, false);
  fresh = true; // a new size wipes the canvas: it is drawn again at once
}
// a camera whose window on the plane z = 0 is exactly this rectangle, seen from (ex, ey)
function frustum(x0, x1, y0, y1, ex, ey) {
  const d = 16, near = 1, k = near / d;
  camera.position.set(ex, ey, d);
  camera.updateMatrixWorld();
  camera.projectionMatrix.makePerspective((x0 - ex) * k, (x1 - ex) * k, (y1 - ey) * k, (y0 - ey) * k, near, 200);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}
function look(lift) {
  frustum(-W / (2 * U), W / (2 * U), -H / U, 0, eye.x, eye.y + lift);
}
// The creature's box on the page at a size, a place and a floor, seen with the eye where it will be.
function measure(b, size, x, floor) {
  const c = b.c;
  b.floor = floor;
  c.size = size;
  c.place(x, 0);
  c.pose(null);
  c.still(true);
  c.heading = b.turn; // as it will stand: three quarters towards you
  c.update(0.001, world);
  const height = b.box.h * size;
  eye = { x, y: floor + height * 0.55 };
  look(height * 0.22);
  b.mesh.updateWorldMatrix(true, false);
  const { min, max } = b.mesh.geometry.boundingBox;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < 8; i++) {
    const v = new T.Vector3(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(b.mesh.matrixWorld).project(camera);
    const px = ((v.x + 1) / 2) * W, py = ((1 - v.y) / 2) * H;
    x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
  }
  return { x0, x1, y0, y1 };
}
// Where it will stand: the dinosaur where the picture of it is; a visitor's own, big in the stage with its feet behind the word.
function target(b) {
  const s = L.stage, mine = !b.demo;
  // both stand on the same line and are no taller than the picture of the dinosaur; a visitor's own stays on the paper's width
  let bx = mine ? { x0: s.x0 + 12, x1: s.x1 - 12, y0: L.still.y0, y1: L.still.y1 }
    : { ...L.still, x0: Math.max(L.still.x0, 8), x1: Math.min(L.still.x1, W - 8) };
  // upright: smaller than the sheet, with air round it, and its feet just above the front word
  if (L.upright) {
    const feet = L.front.y0 - 6;
    bx = { x0: s.x0 + 28, x1: s.x1 - 28, y0: feet - (s.y1 - s.y0) * 0.63, y1: feet };
  } else if (own.offsetWidth && own.offsetLeft + own.offsetWidth + 24 < L.front.x0) bx.x0 = Math.max(bx.x0, own.offsetLeft + own.offsetWidth + 24); // clear of the button
  let size = 3, x = 0, floor = -bx.y1 / U, r;
  const cx = L.upright ? (bx.x0 + bx.x1) / 2 : mine ? clamp(b.drawn.cx, bx.x0, bx.x1) : (bx.x0 + bx.x1) / 2;
  let feet = bx.y1;
  for (let i = 0; i < 5; i++) {
    r = measure(b, size, x, floor);
    const k = Math.min((bx.x1 - bx.x0) / (r.x1 - r.x0), (bx.y1 - bx.y0) / (r.y1 - r.y0));
    if (i < 3) size *= k;
    r = measure(b, size, x, floor);
    const half = (r.x1 - r.x0) / 2;
    const want = mine ? clamp(cx, bx.x0 + half, bx.x1 - half) : cx;
    x += (want - (r.x0 + r.x1) / 2) / U;
    floor -= (feet - r.y1) / U;
  }
  return { size, x, floor, eye: { ...eye } };
}

function fail() { // no WebGL, or the file did not arrive: the picture of the dinosaur stands there
  R = null;
  document.documentElement.classList.remove('draws');
  hero.classList.remove('drawing');
  for (const e of [pad, surface, invite, own, cta, ink]) e.hidden = true;
}

// ---------------------------------------------------------------- waking
let turn = 0, timer = 0, demoRaf = 0, demo = null, state = 'empty', colour = 1, raf = 0, last = 0;

let pressed = false, over = false;
function announce(t) { live.textContent = t; }
function note(t) { ask.textContent = t; }
// the finger's area: the paper while there is something to draw on, the whole room once somebody stands there
function placePad() {
  const r = born && state === 'awake' ? { ...L.room, y1: L.front.y0 + 8 } : L.stage;
  Object.assign(pad.style, { left: `${r.x0}px`, top: `${r.y0}px`, width: `${r.x1 - r.x0}px`, height: `${r.y1 - r.y0}px` });
}

// The creature for the line on the paper is built during the pause before it wakes, while nothing on the screen moves.
let job = null;
function drop() { // a line was added, or the paper cleared: what was being built is not wanted
  const j = job;
  job = null;
  j?.made.then((m) => m?.creature?.dispose());
}
function prepare() {
  drop();
  const j = job = { turn, who: demo };
  const all = strokes.flat();
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [x, y] of all) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  Object.assign(j, { x0, x1, y0, y1, tone: j.who ? j.who.color : COLORS[colour % COLORS.length] });
  const drawn = strokes.map((s) => s.slice());
  j.made = (async () => {
    if (!await load() || job !== j || !R) return null;
    const steps = E.waking(drawn.map((s) => s.map(([x, y]) => toWorld(x, y))), { color: j.tone, ink: token('ink'), calm, want: j.who ? j.who.want : null });
    let made;
    try {
      for (;;) {
        await frameGap();
        if (job !== j) return null;
        const step = steps.next();
        if (step.done) { made = step.value; break; }
      }
    } catch { return { failed: true }; }
    try { await compile(made.creature); } catch { /* it is compiled when it is first drawn */ }
    return made;
  })();
}
function wakeSoon(ms) {
  const mine = turn;
  prepare();
  timer = setTimeout(() => wakeUp(mine), ms);
}

async function wakeUp(mine) {
  const j = job;
  if (!j || mine !== turn) return;
  j.due = true; // its time has come: it only waits for the build
  const made = await j.made;
  if (!made || !R || mine !== turn || job !== j) return;
  job = null;
  if (made.failed) {
    clear();
    note(text.asleep);
    announce(text.asleep);
    return;
  }
  const { x0, x1, y0, y1, tone, who } = j;
  if (!who) {
    colour++;
    document.dispatchEvent(new CustomEvent('wd:count', { detail: { name: 'drew' } })); // a visitor's own, not the page's
  }
  const c = made.creature;
  inner.add(c.object);
  const b = born = { c, demo, turn: who ? 0.62 : 0.45, t: 0, box: made.plan.box, floor: made.floor, next: 3.4, spoke: false, drawn: { cx: (x0 + x1) / 2, size: made.size, x: made.cx, floor: made.floor } };
  c.object.traverse((o) => { if (o.isSkinnedMesh) b.mesh = o; });
  b.mesh.geometry.computeBoundingBox();
  world = { night: 0, finger: null, others: [], avoid: [], bounds: { x0: -99, x1: 99, z0: 0, z1: 0 }, ground: () => b.floor };
  state = 'awake';
  layout(); // the button is there first: the creature keeps clear of it
  b.to = target(b);
  place(b, calm ? 1 : 0);
  c.pose('draw');
  b.t = calm ? 9 : -0.55;
  if (!calm) {
    flood = { x: (x0 + x1) / 2, y: y1, r: 0, a: 1, color: tone, far: Math.hypot(x1 - x0, y1 - y0) };
    c.object.visible = false;
  } else { ghost = 0; paint(); c.pose(null); c.still(true); c.heading = b.turn; }
  stopHint();
  if (!calm) document.documentElement.classList.add('company');
  if (!demo) closing.textContent = closing.dataset.yours;
  surface.classList.add('away'); // the paper slides off: it has stepped out of it
  invite.classList.add('gone');
  pad.classList.add('done'); // a finger on it may scroll the page again
  placePad();
  layout();
  floorShadow.visible = true;
  stir();
  run();
  later();
}
// k = 0: where the line was drawn; k = 1: where it stands.
function place(b, k) {
  const d = b.drawn, t = b.to;
  const start = { x: d.x, floor: d.floor, size: d.size };
  b.floor = lerp(start.floor, t.floor, k);
  b.c.size = lerp(start.size, t.size, k);
  b.c.place(lerp(start.x, t.x, k), 0);
  eye = t.eye;
}

function life(b) { // what it does by itself: soft, one thing at a time, never at the pointer
  const c = b.c, tall = b.box.h * c.size, r = Math.random();
  const at = (dx) => ({ x: c.x + dx * tall, y: tall * rand(0.5, 1), z: tall * 1.6 });
  if (r < 0.34) c.wish('look', at(0));
  else if (r < 0.64) c.wish('look', at(Math.random() < 0.5 ? -1.6 : 1.6));
  else if (r < 0.78) c.wish('stroke'); // shuts its eyes, pleased, and wags
  else if (r < 0.9) c.wish('jump', { h: 0.14 });
  else c.wish('stretch');
  b.next = b.t + rand(2.2, 4.2);
}

// Breathing, blinking and a turned head are slow: when nothing else moves, they are drawn thirty times a second.
// Anything that travels, jumps or answers a hand, and the second or so after, is drawn in every frame.
let stirred = 0, fresh = true, seen = true;
function stir(ms = 1500) { stirred = Math.max(stirred, performance.now() + ms); }
function quiet(b, now) {
  const c = b.c, t = trip;
  if (fresh || now < stirred || b.t < 2.6 || c.act || c.go || c.air || c.speed > 0.05) return false;
  return !t || (t.k >= 1 && !(t.walking > 0) && !t.enter && !t.sunk && Math.abs((t.low || 0) - t.sink) < 0.01);
}
new IntersectionObserver((list) => { seen = list[list.length - 1].isIntersecting; if (seen) { fresh = true; run(); } }).observe(gl);

function frame(now) {
  raf = 0;
  if (!born || !R) return;
  if (!calm && now - last < 30 && quiet(born, now)) return run();
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  const b = born, c = b.c, before = b.t;
  b.t += dt * (b.t < 2 ? hurry : 1);
  if (!calm) {
    // birth: the flat drawing fills with air, then settles where it lives
    c.object.scale.z = Math.max(0.03, back(b.t / 0.8));
    c.object.visible = b.t >= 0;
    if (before < 0 && b.t >= 0) c.resize(c.size); // a little squash as it pops
    if (b.t < 1.3) {
      if (flood) flood.r = flood.far * 1.1 * clamp((b.t + 0.55) / 0.5) ** 1.6, flood.a = 1 - clamp((b.t - 0.05) / 0.3);
      ghost = 1 - inOut((b.t - 0.1) / 0.6);
      paint();
    } else if (flood || ghost) { flood = null; ghost = 0; paint(); }
    const moving = b.t > 0.55 && before < 1.45;
    if (moving) { place(b, inOut((b.t - 0.55) / 0.85)); c.pose('draw'); }
    if (before < 1.45 && b.t >= 1.45) { place(b, 1); c.pose(null); c.still(true); c.heading = 0; }
    if (b.t >= 1.45 && b.t - dt < 2.5) c.heading = b.turn * inOut((b.t - 1.45) / 1); // it turns round to you
    if (before < 1.75 && b.t >= 1.75) c.wish('jump', { h: 0.2 });
    if (b.t > b.next && !(trip && (trip.walking > 0 || trip.k < 1))) life(b);
  }
  if (!b.spoke && b.t > 2) { b.spoke = true; announce(calm ? text.calm : text.tap); }
  // weight from one side to the other, about the feet
  const sway = calm || b.t < 2.5 || where !== 'hero' ? 0 : Math.sin(b.t * 0.9) * 0.014 * clamp((b.t - 2.5) / 2);
  holder.position.set(c.x, b.floor, 0);
  inner.position.set(-c.x, -b.floor, 0);
  holder.rotation.z = sway;
  if (where === 'hero') {
    c.update(dt, world);
    look(b.box.h * c.size * 0.22 * (calm ? 1 : inOut((b.t - 0.5) / 1)));
  } else if (!travel(b, dt)) { goHome(); c.update(dt, world); look(b.box.h * c.size * 0.22); }
  holder.position.set(c.x, b.floor, 0);
  inner.position.set(-c.x, -b.floor, 0);
  const reach = Math.max(b.box.w, b.box.h) * c.size;
  floorShadow.visible = c.object.visible;
  floorShadow.position.set(c.x, b.floor - 0.002, 0);
  floorShadow.scale.set(reach * 3, 1, reach * 2);
  sun.position.set(c.x - reach * 0.45, b.floor + reach * 3.6, reach * 1.5);
  sun.target.position.set(c.x, b.floor, 0);
  Object.assign(sun.shadow.camera, { left: -reach * 1.4, right: reach * 1.4, top: reach * 1.4, bottom: -reach * 1.4, near: 0.1, far: reach * 8 });
  sun.shadow.camera.updateProjectionMatrix();
  if (seen && !(trip && trip.sunk > 0.98)) { R.render(scene, camera); fresh = false; } // not where nobody can see it
  if (!calm) run();
}
function run() { if (!raf && born) raf = requestAnimationFrame(frame); }

// ---------------------------------------------------------------- it comes along down the page
// 'hero': on the first screen. Otherwise the canvas leaves it and is one small window that goes where the creature goes:
// along the bottom edge, one step for every bit of scrolling, and up to its place beside the store button at the end.
let where = 'hero', trip = null, lastY = 0, lead = 0, face = 1;
let view = { w: innerWidth, h: innerHeight }; // kept, not asked every frame
addEventListener('resize', () => { view = { w: innerWidth, h: innerHeight }; });
function visible(el) { // how much of an element is on screen; nothing if its scene is not the one up, or on the way up
  const scene = el.closest('.scene');
  if (scene && scene !== stageScene()) return 0;
  const r = el.getBoundingClientRect();
  if (!r.height) return 0;
  return clamp((Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / r.height);
}
const words = [...document.querySelectorAll('main h2, main p, main li label, main li h3, main a, main button, footer a, footer p')].filter((e) => e !== own);
function onWords(x0, y0, x1, y1) { // would a box on the screen lie on something to read or press?
  const range = document.createRange();
  return words.some((el) => {
    const r = el.getBoundingClientRect();
    if (!r.height || r.right < x0 || r.left > x1 || r.bottom < y0 || r.top > y1) return false;
    const scene = el.closest('.scene, footer');
    if (scene && !scene.closest('.leaf.on')) return false; // its sheet is not up
    range.selectNodeContents(el);
    return [...range.getClientRects()].some((q) => q.right > x0 && q.left < x1 && q.bottom > y0 && q.top < y1);
  });
}
function stepAside(t, b, x, floorY, m) { // at rest: walk to the nearest bare spot; if there is none, sink to a peek
  const half = (t.wp * t.body.w) / t.body.h / 2, clear = (px) => !onWords(px - half, floorY - t.wp, px + half, floorY);
  t.low = 0;
  if (clear(x)) return;
  const spots = [];
  for (let px = m; px <= view.w - m; px += Math.max(20, half / 2)) spots.push(px);
  const bare = spots.sort((a, c) => Math.abs(a - x) - Math.abs(c - x)).find(clear);
  if (bare === undefined) t.low = 1; else t.aim = bare;
}
const walkPx = () => (small.matches ? 64 : clamp(Math.min(innerHeight * 0.13, innerWidth * 0.22), 76, 300));
function measureBody(b) { // its height and width in world units, side on
  const c = b.c, old = c.heading;
  c.heading = 0.35; c.update(0.001, world);
  b.mesh.updateWorldMatrix(true, false);
  const { min, max } = b.mesh.geometry.boundingBox;
  let x0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < 8; i++) {
    const v = new T.Vector3(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(b.mesh.matrixWorld);
    x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y1 = Math.max(y1, v.y);
  }
  c.heading = old;
  return { h: Math.max(0.1, y1 - b.floor), w: Math.max(0.1, x1 - x0) };
}
function settle() { // finish the birth at once: it is wanted somewhere else
  const b = born;
  if (b.t >= 2) return;
  b.t = 2; place(b, 1);
  b.c.pose(null); b.c.still(true); b.c.object.scale.z = 1; b.c.object.visible = true;
  flood = null; ghost = 0; paint();
}
// the three places it can be, as feet on the screen and a height in pixels
function heroPlace() {
  const r = hero.getBoundingClientRect(), b = born;
  return { x: r.left + W / 2 + b.to.x * U, y: r.top - b.to.floor * U, h: trip.body.h * U };
}
function spotPlace() {
  const r = spot2.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.bottom - 10, h: Math.min(r.height * 0.78, (r.width * 0.92 * trip.body.h) / trip.body.w) };
}
function leaveHero() {
  settle();
  const b = born, c = b.c;
  place(b, 1);
  const body = measureBody(b);
  trip = { body, k: 0, from: null, to: 'lane', wp: walkPx(), pace: 1, idle: 0, sunk: 0, small: small.matches };
  trip.ppu = trip.wp / body.h;
  trip.from = heroPlace();
  const sr = spot2.getBoundingClientRect();
  const big = trip.from.h * 1.25; // the window holds it at the size it starts from
  trip.box = { w: Math.ceil(Math.max((trip.wp * 1.6 * body.w) / body.h, trip.wp * 3, sr.width, (big * body.w) / body.h)), h: Math.ceil(Math.max(trip.wp * 2.2, sr.height, big)) };
  document.body.append(gl, hit);
  gl.className = 'walker';
  Object.assign(gl.style, { width: `${trip.box.w}px`, height: `${trip.box.h}px` });
  size3d(trip.box.w, trip.box.h);
  if (trip.small) { // no flight over the words: it comes up out of its floor
    trip.sunk = 1;
    trip.x = view.w * 0.3;
    trip.from = { x: trip.x, y: view.h - 10, h: trip.wp };
    trip.k = 1;
  } else trip.x = clamp(trip.from.x, trip.wp, innerWidth - trip.wp);
  trip.now = { ...trip.from };
  c.place(trip.x / trip.ppu, 0, 0.35);
  if (!trip.small) c.wish('jump', { h: 0.3 }); // down off the poster
  face = trip.x > innerWidth * 0.6 ? -1 : 1;
  lead = 0;
  where = 'walk';
}
// put the canvas back on the first screen
function unwalk() {
  hero.insertBefore(gl, pad);
  gl.className = ''; gl.removeAttribute('style');
  trip = null;
  where = 'hero';
  hit.hidden = true;
  ground.classList.remove('up');
  size3d();
}
function goHome() {
  const b = born, c = b.c;
  unwalk();
  c.wish('stop'); c.still(true);
  place(b, 1); c.heading = b.turn;
  c.wish('jump', { h: 0.14 });
}
function dock(yes) { // beside the button it scrolls with the page, natively
  if (yes === trip.docked) return;
  trip.docked = yes;
  if (yes) { spot2.append(gl, hit); gl.style.transform = ''; } else document.body.append(gl, hit);
  gl.classList.toggle('docked', yes);
}

// The floor of a phone: the page fades into the colour of the scene behind it along the bottom, without a line or a
// panel, so the creature walks on the page itself and still never stands on words or pictures.
const ground = document.createElement('div');
ground.id = 'floor';
ground.setAttribute('aria-hidden', 'true');
document.body.append(ground);
function paintGround() {
  const under = stageScene();
  ground.dataset.on = under.matches('.pay, .faq, .hero') ? 'field' : under.matches('.close') ? 'ink' : 'paper';
}
// Where it stands on the tour: after the words on a wide screen, in the margin on a narrow one; its feet on the line.
function linePlace(guide) {
  const row = guide.row.getBoundingClientRect(), wide = trip.body.w / trip.body.h;
  // as much room as there is between the words and what comes next: a wide creature is drawn lower, not over them
  const room = trip.small ? parseFloat(getComputedStyle(guide.row).paddingRight) - 4 : row.left + row.width * 0.62 - guide.words - 48;
  // on the first line it stays below the headline
  const h = Math.min(trip.small ? trip.wp * 0.95 : Math.min(clamp(guide.line * 1.9, 90, 520), guide.bottom - guide.head - 6), room / wide);
  const x = trip.small ? row.right - room / 2 : guide.words + (h * wide) / 2 + 24;
  return { x, y: guide.bottom, h };
}

// each frame on the way down: where it wants to be, and the camera that shows it there
function travel(b, dt) {
  const c = b.c, t = trip;
  const home = visible(hero) >= 0.55, close = !home && visible(spot2) >= 0.55;
  const guide = home || close ? null : guideAt(t.small);
  let want = home ? 'home' : close ? 'spot' : guide ? 'line' : 'lane';
  if (t.small && want === 'home') return false;
  if (want !== t.to) {
    // a phone: it ducks where it is, and comes up where it is wanted. A wide screen: it hops across.
    if (!t.small || t.sunk >= 1) {
      t.from = { ...t.now };
      t.to = want;
      t.k = t.small ? 1 : 0;
      dock(false);
      c.wish('stop'); t.aim = undefined; t.v = 0; t.soft = undefined; t.walking = 0;
      if (want === 'lane' || want === 'line') t.stop = undefined;
      if (want !== 'lane' && !t.small) c.wish('jump', { h: 0.25 });
    }
  }
  const ducking = t.small && want !== t.to;
  t.sunk = clamp(t.sunk + (ducking ? dt / 0.16 : -dt / 0.28));
  t.k = Math.min(1, t.k + dt / 0.7);
  const x = c.x * t.ppu, floorY = view.h - 10;
  // the walk along the pages is never the position: it feeds an aim, a critically damped spring follows the aim, the legs follow that
  const dy = walked() - lastY;
  lastY = walked();
  const m = (t.wp * b.box.w * 0.55) / b.box.h + 8;
  if (t.to === 'lane' && t.enter) { // running in after the visitor
    t.aim = t.enter;
    if (x > t.enter - t.wp * 0.4) t.enter = 0;
  } else if (t.to === 'lane' && t.k > 0.6) {
    let step = dy * 0.45 * face;
    if ((t.aim > view.w - m && step > 0) || (t.aim < m && step < 0)) { face = -face; step = -step; }
    t.aim = clamp((t.aim ?? x) + step, m, view.w - m);
    t.aim = clamp(t.aim, x - view.w / 3, x + view.w / 3);
  } else t.aim = x;
  t.soft ??= x; t.v ??= 0;
  const w0 = 7; // rad/s: eases in, arrives without overshooting the spot
  t.v += (w0 * w0 * (t.aim - t.soft) - 2 * w0 * t.v) * dt;
  t.soft += t.v * dt;
  const gap = t.aim - x, moving = t.to === 'lane' && (Math.abs(gap) > 5 || Math.abs(t.v) > 25);
  if (moving) {
    c.still(false);
    c.wish('run', { x: clamp(t.soft + clamp(t.v * 0.45, -t.wp, t.wp), m, view.w - m) / t.ppu, z: 0 });
    t.walking = 0.2;
  } else if (t.walking > 0) {
    t.walking -= dt;
    if (t.walking <= 0) { c.wish('stop'); c.still(true); b.next = b.t + 1.5; }
  }
  // far behind after a flick: the same gait, faster (its whole clock runs faster, so the feet still do not slide)
  t.pace += (1 + clamp((Math.abs(gap) / view.w - 0.08) * 12, 0, 2.2) - t.pace) * Math.min(1, dt * 5);
  c.update(dt * t.pace, world);
  // the page has been still for a moment: not on top of the words (a phone's floor has none)
  t.idle = dy || t.to !== 'lane' || t.small ? 0 : t.idle + dt;
  if (!t.idle) t.low = 0, t.seen = -1;
  else if (t.idle > 0.6 && t.k >= 1 && !t.enter && t.seen !== walked()) { t.seen = walked(); stepAside(t, b, x, floorY, m); }
  t.sink = (t.sink || 0) + ((t.low || 0) - (t.sink || 0)) * Math.min(1, dt * 6);

  let target;
  if (t.to === 'home') target = heroPlace();
  else if (t.to === 'spot') target = spotPlace();
  else if (t.to === 'line') {
    // while it ducks away from the list the line may be gone already: it stays where it was
    if (guide) {
      const at = linePlace(guide);
      if (t.stop !== guide.stop) { // the next line: a small hop, and it turns to what it shows
        if (t.stop !== undefined) c.wish('jump', { h: 0.12 });
        t.stop = guide.stop;
        c.wish('look', { x: c.x + t.body.h * 3, y: b.floor + t.body.h * 0.6, z: t.body.h * 2 });
      }
      // a critically damped spring on the screen position
      const s = t.on ??= { x: at.x, y: t.small ? at.y : t.now.y, vx: 0, vy: 0 };
      for (const k of ['x', 'y']) {
        const v = `v${k}`;
        s[v] += (110 * (at[k] - s[k]) - 21 * s[v]) * dt;
        s[k] += s[v] * dt;
      }
      t.line = { x: s.x, y: s.y, h: at.h };
    }
    target = t.line ?? t.now;
  } else target = { x: c.x * t.ppu, y: floorY, h: t.wp };
  if (t.to !== 'line') t.on = null;
  const k = inOut(t.k), f = t.from;
  t.now = { x: lerp(f.x, target.x, k), y: lerp(f.y, target.y, k), h: lerp(f.h, target.h, k) };
  // from one place to another off the floor it is a hop, not a slide: an arc, as high as the way is long
  if (t.k < 1 && !(t.small && t.sunk > 0)) t.now.y -= Math.sin(Math.PI * t.k) * Math.min(t.now.h * 0.6, Math.hypot(target.x - f.x, target.y - f.y) * 0.25);
  if (t.k >= 1 && t.to === 'home') return false;
  if (t.k >= 1 && t.to === 'spot') dock(true);
  if (t.to === 'spot' || t.to === 'line') { // round to the viewer
    const turnTo = t.to === 'spot' ? 1.05 : 0.95;
    c.heading += (turnTo - c.heading) * Math.min(1, dt * 4);
  } else if (t.to === 'lane' && !(t.walking > 0) && c.speed < 0.05) {
    const turnTo = Math.cos(c.heading) >= 0 ? 0.55 : Math.PI - 0.55;
    c.heading += (turnTo - c.heading) * Math.min(1, dt * 3);
  }
  const under = inOut(t.sunk);
  const { x: fx, h } = t.now, fy = t.now.y + (t.sink || 0) * h * 0.78, ppu = h / t.body.h, bw = t.box.w, bh = t.box.h, foot = 14;
  const drop = under * h * 1.5;
  gl.style.clipPath = under > 0.001 ? `inset(0 0 ${(drop + (under > 0.02 ? foot : 0)).toFixed(1)}px 0)` : '';
  gl.style.visibility = under > 0.98 ? 'hidden' : '';
  if (t.docked) {
    const r = spot2.getBoundingClientRect();
    gl.style.left = `${r.width / 2 - bw / 2}px`; gl.style.top = `${r.height - 10 + foot - bh + drop}px`;
  } else {
    gl.style.left = gl.style.top = '0px';
    gl.style.transform = `translate3d(${fx - bw / 2}px, ${fy + foot - bh + drop}px, 0)`;
  }
  const up = t.small && t.to === 'lane';
  if (up) paintGround();
  ground.classList.toggle('up', up);
  frustum(c.x - bw / 2 / ppu, c.x + bw / 2 / ppu, b.floor - foot / ppu, b.floor + (bh - foot) / ppu, c.x, b.floor + t.body.h * 0.6);
  // the only part of all this that takes a pointer
  const w = (h * t.body.w) / t.body.h * 0.8;
  hit.hidden = under > 0.5;
  const o = t.docked ? spot2.getBoundingClientRect() : { left: 0, top: 0 };
  Object.assign(hit.style, { left: `${fx - w / 2 - o.left}px`, top: `${fy - h - o.top}px`, width: `${w}px`, height: `${h}px` });
  return true;
}
function move() {
  if (born && R && !calm && where === 'hero' && visible(hero) < 0.45) leaveHero();
  run();
}
hit.addEventListener('click', () => born && poke());
let pending = 0;
const later = () => { if (!pending) pending = requestAnimationFrame(() => { pending = 0; move(); }); };
// the sheets say when they are left, moving and arrived at (scenes.js)
listen((what) => {
  stir(); // drawn in every frame while there may be somewhere to travel
  if (what === 'leaving' && born && R && !calm) {
    if (trip?.docked) { dock(false); trip.to = 'lane'; trip.k = 1; trip.sunk = 1; }
    move();
    if (!trip?.small) born.c.wish('jump', { h: 0.2 });
  }
  if (what === 'leaving') onTheWay();
  if (what === 'arrived') { if (born && R && !calm) move(); else onTheWay(); if (hinting() && !hintRaf) startHint(); }
  later();
});
addEventListener('resize', () => stir());

// ---------------------------------------------------------------- hands
function clear() {
  turn++;
  drop();
  clearTimeout(timer);
  cancelAnimationFrame(demoRaf);
  demo = null;
  hurry = 1;
  if (born) { born.c.dispose(); born.c.object.removeFromParent(); born = null; R.clear(); }
  strokes = []; line = null; ghost = 1; flood = null; state = 'empty';
  document.documentElement.classList.remove('company');
  closing.textContent = closingText;
  if (R && trip) unwalk();
  hit.hidden = true;
  buttons();
  pad.classList.remove('done');
  surface.classList.remove('away');
  invite.classList.remove('gone');
  note(pressed ? text.start : text.invite);
  announce('');
  if (L) placePad();
  paint();
}
// Both buttons. With a pointer: here is the paper, go. From the keyboard (no line can be drawn): watch one being drawn.
function invited(e) {
  hero.classList.add('drawing'); // with less motion asked for, the picture makes way now
  pressed = touched = true;
  load();
  pad.hidden = surface.hidden = invite.hidden = false;
  if (e.detail === 0) { selfDraw(); announce(text.watch); return; }
  clear();
  layout();
  stopHint();
  surface.classList.remove('bounce');
  void surface.offsetWidth; // so that it bounces again
  surface.classList.add('bounce');
  announce(text.start);
  pad.focus({ preventScroll: true });
  pad.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
}
cta.addEventListener('click', invited);
own.addEventListener('click', invited);

const at = (e) => { const r = hero.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function onCreature(e) {
  if (!born) return null;
  const r = gl.getBoundingClientRect(), rc = new T.Raycaster();
  rc.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
  return born.c.hit(rc, 0.15);
}
const TRICKS = [['giggle'], ['jump', { h: 0.35 }], ['stroke'], ['dance']];
let trick = 0, touched = false;
function poke() { // the one thing that answers the visitor
  const [name, o] = TRICKS[trick++ % TRICKS.length];
  born.c.wish(name, o && trip?.small ? { h: 0.12 } : o); // on a phone's floor it jumps lower
  born.next = born.t + rand(3, 4);
  stir();
  run();
}
function begin(p, id) {
  drop();
  strokes.push([p]);
  line = { id, s: strokes[strokes.length - 1] };
  state = 'drawing';
  stopHint();
  invite.classList.add('gone');
  paint();
}
// A keyboard's ring stays on the paper while the mouse or a finger takes over: the focus does not move, so the browser
// keeps calling it visible. A pointer puts the ring away; the next key on the paper, or leaving it, brings it back.
const ringless = (yes) => pad.classList.toggle('by-pointer', yes);
pad.addEventListener('blur', () => ringless(false));
pad.addEventListener('pointerdown', (e) => {
  ringless(true);
  if (e.button > 0 || line) return;
  touched = true;
  load();
  if (born) { if (onCreature(e)) poke(); return; }
  if (R && job?.due && !job.who) return; // theirs is just getting up: a touch now does not undo it
  if (demo) clear(); // the visitor's own line comes first
  clearTimeout(timer);
  pad.setPointerCapture(e.pointerId);
  begin(at(e), e.pointerId);
});
pad.addEventListener('pointermove', (e) => {
  if (!line || e.pointerId !== line.id) return;
  const s = L.stage, m = lineW;
  for (const c of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
    const p = at(c), l = line.s[line.s.length - 1];
    p[0] = clamp(p[0], s.x0 + m, s.x1 - m); p[1] = clamp(p[1], s.y0 + m, s.y1 - m);
    if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 3) line.s.push(p);
  }
  paint();
});
function lift(e) {
  if (!line || e.pointerId !== line.id) return;
  line = null;
  const length = strokes.flat().reduce((a, p, i, l) => a + (i ? Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0);
  if (length < 60) { clear(); note(text.short); announce(text.short); return; }
  state = 'waiting';
  wakeSoon(900); // time for a spot or a tail
}
pad.addEventListener('pointerup', lift);
pad.addEventListener('pointercancel', lift);
pad.addEventListener('keydown', (e) => {
  ringless(false);
  if (e.key !== 'Enter' && e.key !== ' ') return;
  e.preventDefault();
  touched = true;
  if (born) return poke();
  selfDraw();
  announce(text.watch);
});
pad.addEventListener('pointerenter', (e) => { over = e.pointerType === 'mouse'; });
pad.addEventListener('pointerleave', () => { over = false; });

// ---------------------------------------------------------------- it draws itself: somebody different each time
let hurry = 1; // larger once the visitor has moved on
function selfDraw() {
  clear();
  layout();
  demo = somebody();
  load();
  invite.classList.add('gone');
  announce(text.first);
  const raw = demo.strokes(), pts = raw.flat();
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const s = L.stage, m = lineW * 1.6;
  const floor = Math.min(s.y1 - m, L.front.y0 + (L.upright ? 0 : L.front.h * 0.2)); // all of the line is seen
  const k = Math.min((s.x1 - s.x0 - 2 * m) / (x1 - x0), (floor - s.y0 - m) / (y1 - y0));
  const todo = raw.map((line) => line.map(([x, y]) => [(s.x0 + s.x1) / 2 + (x - (x0 + x1) / 2) * k, floor - (y - y0) * k]));
  const took = [1.9, ...todo.slice(1).map(() => 0.6 / (todo.length - 1))];
  let i = 0, t = 0, then = 0;
  const mine = turn;
  state = 'drawing';
  if (calm) { strokes = todo; paint(); wakeSoon(600); return; }
  const step = (now) => {
    if (mine !== turn) return;
    t += (Math.min(0.05, (now - (then || now)) / 1000) * hurry) / took[i];
    then = now;
    const n = Math.max(1, Math.round(todo[i].length * (i ? clamp(t) : lerp(clamp(t), inOut(t), 0.6))));
    strokes[i] = todo[i].slice(0, n);
    paint();
    if (t >= 1) { i++; t = 0; }
    if (i < todo.length) demoRaf = requestAnimationFrame(step);
    else wakeSoon(250 / hurry);
  };
  demoRaf = requestAnimationFrame(step);
}
// Nobody scrolls alone: with no creature yet, somebody is drawn at once and comes along. A visitor's own line wins.
function onTheWay() {
  if (calm || pad.hidden || born || line || stageScene() === hero) return;
  if (strokes.length && !demo) return; // theirs: waiting to wake, or waking
  if (hurry > 1) return;
  touched = true;
  if (demo) { hurry = 3; if (state === 'waiting') wakeUp(turn); return; }
  hurry = 3;
  const h = hurry;
  selfDraw();
  hurry = h;
}

// ---------------------------------------------------------------- start
const can = document.createElement('canvas').getContext('webgl2');
if (!can) fail();
else {
  can.getExtension('WEBGL_lose_context')?.loseContext();
  document.documentElement.classList.add('staged');
  ink.hidden = false;
  document.fonts.ready.then(() => {
    cta.hidden = false;
    layout();
    if (calm) return; // the picture stays; drawing is there for whoever asks
    pad.hidden = surface.hidden = invite.hidden = false;
    layout();
    startHint();
    requestAnimationFrame(() => requestAnimationFrame(load)); // after the first paint
    // left alone in view for a while, it shows how: once, and never while somebody is about to
    let waited = 0;
    const clock = setInterval(() => {
      if (touched) return clearInterval(clock);
      if (visible(hero) < 0.7 || over || document.hidden || state !== 'empty') return;
      waited += 250;
      if (waited >= WAIT) { clearInterval(clock); selfDraw(); }
    }, 250);
  });
  let resizing = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(resizing);
    resizing = requestAnimationFrame(() => {
      if (!L || (W === hero.clientWidth && H === hero.clientHeight)) return;
      if (line || state === 'drawing' || state === 'waiting') { clear(); startHint(); }
      layout();
      size3d();
      if (born) {
        if (trip) unwalk();
        born.to = target(born); place(born, 1); born.c.pose(null); born.c.still(true); born.c.heading = born.turn;
        move();
      }
    });
  }).observe(hero);
}
