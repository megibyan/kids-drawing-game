// The home page as sheets on a pad: one gesture, one change of scene. This file knows gestures, keys, links, the tour
// and which sheet is up. How a change looks is the effect's business: fx.js picks one for the visit, and writes down the
// interface they share. Without this file the page is an ordinary page.
import effect from './fx.js';
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const scenes = [...document.querySelectorAll('main > .scene')];
const tour = document.querySelector('.tour'), points = [...document.querySelectorAll('.point')];
// the scenes' anchors stand on the scene or just before it; the first screen has none (read before the sheets are built)
const ids = scenes.map((s) => s.id || (s.previousElementSibling?.matches('.snap') ? s.previousElementSibling.id : ''));

// ---------------------------------------------------------------- the pad
root.classList.add('deck');
// all the grounds are read before the first sheet is built: a read after each move would style the page once per sheet
const grounds = scenes.map((s) => getComputedStyle(s).backgroundColor);
const leaves = scenes.map((s, i) => {
  const leaf = document.createElement('div'), page = document.createElement('div');
  leaf.className = 'leaf'; page.className = 'page';
  s.before(leaf); page.append(s); leaf.append(page);
  leaf.style.setProperty('--leaf', grounds[i]);
  return leaf;
});
const pages = leaves.map((l) => l.firstChild);
pages[0].prepend(document.querySelector('.top'));
pages.at(-1).append(document.querySelector('footer'));
pages.at(-1).classList.add('last');

let index = 0, step = 0, T = null, queued = 0;
const heard = [];
const emit = (what) => heard.forEach((f) => f(what));
export const listen = (f) => heard.push(f);
export const touring = () => tour.classList.contains('tours');
export const progress = () => step;
/** The scene the visitor is on, or is going to. The first screen is only "arrived at" once its sheet is whole again. */
export function stageScene() {
  if (!T) return scenes[index];
  const dest = T.goal ? T.to : T.from, from = T.goal ? T.from : T.to;
  return scenes[dest === 0 ? from : dest];
}
/** The number of the scene the visitor is on, or is going to. */
export const heading = () => (T ? (T.goal ? T.to : T.from) : index);
/** A stand-in for the scroll position: the creature takes its steps from it. */
export function walked() {
  const h = innerHeight;
  if (T) return (T.from + T.p * (T.to - T.from)) * h;
  return index * h + pages[index].scrollTop + (scenes[index] === tour ? (step * h) / 6 : 0);
}
/** Which line of the list the guide stands at, and where that line is on the screen; null outside the tour. */
export function guideAt() {
  if (!touring() || T || scenes[index] !== tour) return null;
  const line = points[step], at = line.getBoundingClientRect();
  return { stop: step, bottom: at.bottom, line: parseFloat(getComputedStyle(line).fontSize) * 1.1, head: tour.querySelector('h2').getBoundingClientRect().bottom, row: line.parentElement, words: Math.max(...points.map(textRight)) };
}
function textRight(el) {
  const range = document.createRange(); range.selectNodeContents(el);
  return range.getBoundingClientRect().right;
}

function mark() {
  points.forEach((b, i) => {
    const on = touring() && i === step;
    b.parentElement.classList.toggle('on', on);
    if (on) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  });
}
function show(i) {
  index = i;
  // the keys must not stay with something on a sheet that has gone
  if (document.activeElement && leaves.some((l, j) => j !== i && l.contains(document.activeElement))) document.activeElement.blur();
  leaves.forEach((l, j) => l.classList.toggle('on', j === i));
  root.classList.toggle('moved', i > 0);
  mark();
  rest();
  if (ids[i]) document.dispatchEvent(new CustomEvent('wd:count', { detail: { name: 'scene', value: ids[i] } }));
  emit('arrived');
}
// what the effect lays on a sheet while nothing moves (the turn's dog-ear)
function rest() {
  const i = index;
  effect.rest(leaves[i], leaves[i + 1] ?? null, () => go(i + 1));
}
function fits() {
  // a page that does not scroll gets no native panning at all, so that a finger on it is ours from the first pixel
  pages.forEach((p) => p.classList.toggle('still', p.scrollHeight <= p.clientHeight + 10));
  if (!T) rest();
}
function measure() {
  if (T) finish();
  root.style.setProperty('--foot', `${document.querySelector('footer').offsetHeight}px`);
  tour.classList.toggle('tours', !calm && root.classList.contains('company') && innerHeight >= 600);
  root.classList.toggle('scenes', !calm);
  fits();
  mark();
}
// where a page stands when it is arrived at: from above at its top, from below at its foot
function set(i, back) {
  pages[i].scrollTop = back ? pages[i].scrollHeight : 0;
  if (scenes[i] === tour) { step = back ? points.length - 1 : 0; mark(); }
}

// ---------------------------------------------------------------- one change of scene, played by the effect
// T.p runs from 0 (the scene left) to 1 (the scene reached); the effect draws it, the pad only asks.
function begin(to, goal) {
  document.querySelector('.top .langs[open]')?.removeAttribute('open'); // not left open on a sheet that goes
  emit('leaving'); // first, so that the creature has left the sheet before the effect looks at it
  T = { from: index, to, goal, p: 0 };
  const move = T;
  T.fx = effect.change(leaves[move.from], leaves[move.to], Math.sign(move.to - move.from), (p) => { move.p = p; emit('moving'); });
  emit('heading');
}
function finish() {
  const move = T;
  T = null;
  move.fx.destroy();
  show(move.goal ? move.to : move.from);
  // the waiting gesture: on a sheet taller than the screen it reads on, as it would have; otherwise it turns the next
  if (queued) { const q = queued; queued = 0; requestAnimationFrame(() => onward(q)); }
}
function run() {
  const move = T;
  move.fx.run(move.goal).then((arrived) => { if (arrived && T === move) finish(); });
}

/** Go to a scene: one change of sheet whatever the distance. `foot`: arrive at its end, as when reading backwards. */
export function go(i, { instant = false, keep = false, foot = false } = {}) {
  i = clamp(i, 0, scenes.length - 1);
  queued = 0;
  if (T) finish();
  if (i === index) { if (!keep) set(i, false); emit('arrived'); return; }
  if (!keep) set(i, foot);
  if (instant) return show(i);
  begin(i, 1);
  run();
}
// one decision of the visitor's: a line down the tour, or a sheet
function act(dir) {
  if (T) { // while a sheet is moving: the other way turns it round, the same way waits its turn (one at most)
    const towards = (T.goal ? 1 : -1) * Math.sign(T.to - T.from);
    if (dir !== towards) { T.goal = 1 - T.goal; queued = 0; emit('leaving'); run(); emit('heading'); } else queued = dir;
    return;
  }
  if (scenes[index] === tour && touring() && step + dir >= 0 && step + dir < points.length) { step += dir; mark(); emit('moving'); return; }
  if (index + dir >= 0 && index + dir < scenes.length) go(index + dir, { foot: dir < 0 }); // at either end there is nothing to do
}
// a gesture that could not be followed as it was made (a sheet was moving): read on if the sheet has more, else turn
function onward(dir) {
  if (canScroll(dir)) pages[index].scrollBy({ top: dir * innerHeight * 0.6, behavior: 'smooth' });
  else act(dir);
}
const canScroll = (dir) => { const p = pages[index]; return !T && !p.classList.contains('still') && (dir > 0 ? p.scrollTop + p.clientHeight < p.scrollHeight - 2 : p.scrollTop > 2); };

// ---------------------------------------------------------------- a finger
let touch = null;
const drawingPad = (el) => el.closest?.('#pad:not(.done)');
addEventListener('touchstart', (e) => {
  if (e.touches.length > 1) { if (touch?.drag) release(true); touch = null; return; }
  const p = e.touches[0];
  touch = drawingPad(e.target) || e.target.closest('.langs') || (window.visualViewport?.scale ?? 1) > 1.01 ? null
    : { x: p.clientX, y: p.clientY, ly: p.clientY, lt: e.timeStamp, v: 0, dir: 0, mode: null, drag: false, locked: !!T };
}, { passive: true });
addEventListener('touchmove', (e) => {
  if (!touch || e.touches.length > 1) return;
  const p = e.touches[0], dx = p.clientX - touch.x, dy = touch.y - p.clientY;
  if (touch.mode === null) {
    if (!dx && !dy) return;
    if (Math.abs(dx) > Math.abs(dy)) { touch.mode = 'side'; return; }
    touch.dir = Math.sign(dy);
    touch.mode = canScroll(touch.dir) ? 'scroll' : 'ours';
  }
  if (touch.mode !== 'ours') return;
  if (e.cancelable) e.preventDefault();
  const dt = e.timeStamp - touch.lt;
  if (dt > 0) { touch.v = 0.4 * touch.v + 0.6 * ((touch.ly - p.clientY) / dt); touch.ly = p.clientY; touch.lt = e.timeStamp; }
  const pull = dy * touch.dir;
  if (!touch.drag) {
    if (pull < 10 || touch.locked || calm || T) return;
    const to = index + touch.dir;
    if (to < 0 || to >= scenes.length || (scenes[index] === tour && touring() && step + touch.dir >= 0 && step + touch.dir < points.length)) return;
    touch.drag = true;
    set(to, touch.dir < 0);
    begin(to, 1);
    touch.move = T;
  }
  if (T !== touch.move) return;
  touch.done = clamp(pull / (innerHeight * 0.55));
  T.fx.drag(touch.done);
}, { passive: false });
function release(cancel) {
  const g = touch;
  if (!g?.drag || T !== g.move) return;
  const speed = g.v * g.dir;
  T.goal = +(!cancel && speed > -0.15 && (g.done > 0.22 || speed > 0.35));
  emit('leaving');
  run();
  emit('heading');
}
function ended(e) {
  const g = touch;
  if (!g || e.touches.length) return;
  if (g.drag) release(e.type === 'touchcancel');
  else if (g.mode === 'ours' && e.type === 'touchend') {
    const p = e.changedTouches[0];
    if ((g.y - p.clientY) * g.dir > 36) onward(g.dir);
  }
  touch = null;
}
addEventListener('touchend', ended, { passive: true });
addEventListener('touchcancel', ended, { passive: true });

// ---------------------------------------------------------------- a wheel, or two fingers on a trackpad
// One gesture is one run of wheel events: a notch, or a swipe with all the momentum that follows it. It changes one
// sheet and the rest of the run is swallowed. A new one begins after a pause, on turning round, on a fresh push while the
// momentum of the last is dying away, or when a wheel simply keeps turning.
let gesture = null;
addEventListener('wheel', (e) => {
  if (e.ctrlKey || !e.deltaY || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.target.closest?.('.langs ul')) return;
  const now = e.timeStamp, dir = Math.sign(e.deltaY), g = gesture;
  const size = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1);
  // a push is three rises running, once the momentum is below half
  const rises = g && size > g.last ? g.rises + 1 : 0, from = g && (g.rises ? g.from : g.last);
  const again = g && g.stepped !== null && now - g.stepped >= 250 &&
    ((g.faded && rises >= 3 && size >= Math.max(12, 2 * from)) || (now - g.stepped >= 900 && size >= 60 && size >= 0.9 * g.peak));
  if (!g || now - g.at >= 200 || dir !== g.dir || again) gesture = { dir, peak: size, faded: false, rises: 0, from: size, sum: 0, stepped: null, reading: canScroll(dir) };
  else {
    g.peak = Math.max(g.peak, size);
    g.faded ||= size < g.peak / 2 && size < g.last;
    g.rises = rises;
    g.from = from;
  }
  const it = gesture;
  it.at = now;
  it.last = size;
  if (it.reading) return; // the sheet scrolls, natively; reaching its end does not turn it in the same gesture
  e.preventDefault();
  if (it.stepped !== null) return;
  it.sum += size;
  if (it.sum < Math.min(48, innerHeight * 0.06)) return; // a touch is not a swipe
  it.stepped = now;
  act(dir);
}, { passive: false });

// ---------------------------------------------------------------- keys, links, focus
addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('.langs, input, textarea')) return;
  if (e.key === ' ' && e.target.closest?.('button, #pad, a')) return;
  if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); return go(e.key === 'Home' ? 0 : scenes.length - 1); }
  const dir = e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey) ? 1 : e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === ' ' ? -1 : 0;
  if (!dir) return;
  e.preventDefault();
  if (canScroll(dir)) return pages[index].scrollBy({ top: dir * (e.key.startsWith('Arrow') ? 80 : innerHeight * 0.8), behavior: calm ? 'auto' : 'smooth' });
  if (!e.repeat) act(dir);
});
export function sceneOf(hash) {
  if (hash === '#top') return 0; // names no element: the very top
  const el = hash.length > 1 && document.getElementById(hash.slice(1));
  if (!el) return -1;
  return scenes.indexOf(el.matches('.snap') ? el.nextElementSibling?.querySelector?.('.scene') : el.closest('.scene'));
}
addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^="#"]');
  if (!a) return;
  const i = sceneOf(a.hash);
  if (i < 0) return;
  e.preventDefault();
  history.replaceState(null, '', a.hash === '#top' ? location.pathname + location.search : a.hash);
  go(i);
});
addEventListener('hashchange', () => { const i = sceneOf(location.hash); if (i >= 0) go(i); });
// tabbing into another sheet brings it up
addEventListener('focusin', (e) => {
  const i = leaves.findIndex((l) => l.contains(e.target));
  if (i >= 0 && i !== index && !T) go(i, { instant: true, keep: true });
});
points.forEach((b, i) => {
  const pick = () => { if (touring() && !T) { step = i; mark(); emit('moving'); } };
  b.addEventListener('click', pick);
  b.addEventListener('focus', () => b.matches(':focus-visible') && pick());
});
// a sheet scrolled under a finger asks many times a frame: the effect looks once per frame
let looking = 0;
const look = () => { if (!looking) looking = requestAnimationFrame(() => { looking = 0; if (!T) rest(); }); };
pages.forEach((p) => p.addEventListener('scroll', () => { emit('moving'); look(); }, { passive: true }));
let wide = innerWidth, tall = innerHeight;
addEventListener('resize', () => { if (innerWidth !== wide || innerHeight !== tall) { wide = innerWidth; tall = innerHeight; measure(); } });
new MutationObserver(() => { if (root.classList.contains('company') !== touring()) measure(); else fits(); }).observe(root, { attributeFilter: ['class'] });
const start = sceneOf(location.hash);
show(Math.max(0, start));
document.fonts.ready.then(measure);
addEventListener('load', measure);
// arrived by an address that names a scene: say so once the first screen is ready for it
if (index) addEventListener('load', () => document.fonts.ready.then(() => requestAnimationFrame(() => emit('arrived'))));
