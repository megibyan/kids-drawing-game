// The home page as scenes: each slides over the one before with a drawn edge, while that one sinks back. A wheel or
// trackpad gesture glides to the next scene, one for each gesture; after a key has come to rest the page does the same
// (no CSS snapping: a wheel could not leave a scene with it). Without this file (or with less motion asked for) it is a page.
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const scenes = [...document.querySelectorAll('.scene')];
const tour = document.querySelector('.tour'), points = [...document.querySelectorAll('.point')];
let tops = [], stop = -1;
export const touring = () => tour.classList.contains('tours');

function measure() {
  root.style.setProperty('--foot', `${document.querySelector('footer').offsetHeight}px`);
  // the tour needs a creature to lead it and a screen it fits on
  tour.classList.toggle('tours', !calm && root.classList.contains('company') && innerHeight >= 600);
  for (const s of scenes) {
    const fits = !calm && (s === tour ? touring() : s.offsetHeight <= innerHeight + 2);
    s.classList.toggle('stacks', fits && s !== tour);
  }
  root.classList.toggle('scenes', !calm);
  stop = -1;
  base = scrollY;
  look();
}
// where the tour is, 0 (first label) to 5 (last), continuously
export function progress() {
  const r = tour.getBoundingClientRect();
  return clamp(-r.top / Math.max(1, r.height - innerHeight)) * (points.length - 1);
}
/** Which line of the list the guide stands at, and where that line is on the screen; null outside the tour. */
export function guideAt(small) {
  if (!touring()) return null;
  const r = tour.getBoundingClientRect(), h = innerHeight;
  // on a small screen it steps in only once the list holds still; on a wide one a little earlier
  if (r.top > (small ? 2 : h * 0.3) || r.bottom < h * (small ? 1 : 0.8) - 2) return null;
  const i = Math.round(progress()), line = points[i], at = line.getBoundingClientRect();
  return { stop: i, bottom: at.bottom, line: parseFloat(getComputedStyle(line).fontSize) * 1.1, head: tour.querySelector('h2').getBoundingClientRect().bottom, row: line.parentElement, words: Math.max(...points.map(textRight)) };
}
function textRight(el) {
  const range = document.createRange(); range.selectNodeContents(el);
  return range.getBoundingClientRect().right;
}
function look() {
  const h = innerHeight;
  tops = scenes.map((s) => s.getBoundingClientRect().top);
  scenes.forEach((s, i) => {
    // how far the next one has come over this one
    const cover = s.classList.contains('stacks') && i + 1 < scenes.length ? clamp((h - tops[i + 1]) / h) : 0;
    s.style.setProperty('--cover', cover.toFixed(3));
    s.classList.toggle('arriving', i > 0 && tops[i] < h - 4); // its edge shows only while it travels
    if (!calm && i && tops[i] < h * 0.3) s.classList.add('in'); // its headline settles, once
  });
  root.classList.toggle('moved', scrollY > 8);
  if (touring()) {
    const now = Math.round(progress());
    if (now !== stop) {
      stop = now;
      points.forEach((b, i) => { b.parentElement.classList.toggle('on', i === now); if (i === now) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    }
  } else points.forEach((b) => b.removeAttribute('aria-current'));
}
points.forEach((b, i) => {
  const go = () => {
    if (!touring()) return;
    input = null; // this scroll is ours: nothing to settle
    const top = scrollY + tour.getBoundingClientRect().top;
    scrollTo({ top: top + (i / (points.length - 1)) * (tour.offsetHeight - innerHeight) });
  };
  b.addEventListener('click', go);
  b.addEventListener('focus', () => b.matches(':focus-visible') && go());
});
// Tabbing back into a scene that lies under a later one: the browser thinks it is in view, so bring it out.
addEventListener('focusin', (e) => {
  const s = e.target.closest?.('.scene.stacks');
  if (!s) return;
  const i = scenes.indexOf(s), next = scenes[i + 1];
  if (next && next.getBoundingClientRect().top < e.target.getBoundingClientRect().bottom) {
    const mark = s.previousElementSibling?.classList.contains('snap') ? s.previousElementSibling : null;
    scrollTo({ top: mark ? scrollY + mark.getBoundingClientRect().top : 0 });
  }
});
// ---------------------------------------------------------------- the settle
// Keys and the scrollbar scroll the browser's own way; once that has come to rest after a key, the page glides on to the
// next scene in that direction. The wheel is taken over (below): a trackpad's momentum would otherwise carry the page
// past a scene, and settling from there would send it on to the one after. A finger is left alone: a swipe is already a
// flick with its own momentum. Scenes taller than the screen are read freely.
const coarse = matchMedia('(pointer: coarse)');
const QUIET = 200; // ms without a wheel tick or a key before the page may move: longer than the gap between two ticks
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
let base = scrollY, input = null, inputAt = 0, down = false, going = null, goal = 0, glidedTo = 0, gesture = null, wait = 0, idle = 0;
function places() { // the stops, and the stretches that scroll freely
  const stops = [], free = [], h = innerHeight, max = root.scrollHeight - h;
  let y = scenes[0].parentElement.offsetTop;
  for (const s of scenes[0].parentElement.children) {
    const tall = s.offsetHeight;
    if (s.classList.contains('scene')) {
      stops.push(y);
      if (s === tour && touring()) for (let i = 1; i < points.length; i++) stops.push(y + (i / (points.length - 1)) * (tall - h));
      else if (tall > h + 2) { stops.push(y + tall - h); free.push([y, y + tall - h]); }
    }
    y += tall;
  }
  stops.push(max);
  return { stops: [...new Set(stops.map((v) => Math.round(clamp(v, 0, max))))].sort((a, b) => a - b), free };
}
function settle() {
  if (down || going !== null) return;
  const since = performance.now() - inputAt;
  if (since < QUIET) { wait = setTimeout(settle, QUIET - since); return; }
  const y = scrollY, how = input, travel = y - base;
  input = null;
  if (!how || calm || coarse.matches || Math.abs(travel) < 1) { base = y; return; }
  const { stops, free } = places();
  if (free.some(([a, b]) => y > a + 2 && y < b - 2)) { base = y; return; }
  // a key press is a decision however short it is (an arrow moves 40 px)
  let to;
  if (Math.abs(travel) >= (how === 'key' ? 1 : innerHeight * 0.06)) to = travel > 0 ? stops.find((s) => s >= y - 2) : stops.findLast((s) => s <= y + 2);
  else to = stops.reduce((a, b) => (Math.abs(b - base) < Math.abs(a - base) ? b : a));
  to ??= y;
  base = to;
  if (Math.abs(to - y) < 2) return;
  glide(to);
}
// The glide is stepped here, not handed to scrollTo({behavior: 'smooth'}): Chrome swallowed a wheel tick that arrived
// during one (measured), and the visitor's own scroll has to win from the first tick.
function glide(to) {
  goal = to;
  const from = glidedTo = scrollY, ms = clamp(260 + Math.abs(to - from) * 0.45, 300, 720);
  let t0 = 0;
  const step = (now) => {
    t0 ||= now;
    const t = clamp((now - t0) / ms), k = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
    scrollTo({ top: from + (to - from) * k, behavior: 'instant' });
    glidedTo = scrollY;
    going = t < 1 ? requestAnimationFrame(step) : null;
  };
  going = requestAnimationFrame(step);
}
function ended() {
  clearTimeout(wait);
  if (going !== null) return; // our own glide
  wait = setTimeout(settle, 30);
}
function took(how) { // the visitor's hand: a glide under way is given up at once
  inputAt = performance.now();
  if (going !== null) {
    cancelAnimationFrame(going);
    going = null;
    base = glidedTo; // not scrollY: the tick that took over may have moved the page already
  }
  if (how === 'wheel' || how === 'key') input = how; // 'wheel': one that was left to the browser
}
// One gesture is one run of wheel events: a notch, or a swipe with all the momentum that follows it. It moves the page
// by one stop, and the rest of the run is swallowed. A new one begins after a pause, on turning round, on a fresh push
// while the momentum of the last is dying away, or when a wheel simply keeps turning. Every event is held back from the
// first: a browser may not let a later one of a run be cancelled if the first was not.
function wheel(e) {
  if (e.ctrlKey || !e.deltaY) return; // a pinch, or sideways
  if (calm || coarse.matches || !e.cancelable || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.target.closest?.('.langs ul')) { took('wheel'); return; }
  e.preventDefault();
  const now = e.timeStamp, dir = Math.sign(e.deltaY), g = gesture; // when it happened, not when the page got to it
  const size = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1); // lines, pages: in px
  // a push is three rises running (one event that the browser made of two is not), once the momentum is below half
  const rises = g && size > g.last ? g.rises + 1 : 0, from = g && (g.rises ? g.from : g.last);
  const again = g && g.stepped !== null && now - g.stepped >= 250 &&
    ((g.faded && rises >= 3 && size >= Math.max(12, 2 * from)) || (now - g.stepped >= 900 && size >= 60 && size >= 0.9 * g.peak));
  if (!g || now - g.at >= QUIET || dir !== g.dir || again) gesture = { dir, peak: size, faded: false, rises: 0, from: size, sum: 0, stepped: null };
  else {
    g.peak = Math.max(g.peak, size);
    g.faded ||= size < g.peak / 2 && size < g.last;
    g.rises = rises;
    g.from = from;
  }
  const it = gesture;
  it.at = now;
  it.last = size;
  input = null; // nothing is left for the settle to do
  clearTimeout(wait);
  if (it.stepped !== null) return;
  const { stops, free } = places();
  // a swipe on top of a glide the same way counts on from where that one is going
  const y = going !== null && Math.sign(goal - scrollY) === dir ? goal : scrollY;
  const read = free.find(([a, b]) => (dir > 0 ? y >= a - 2 && y < b - 2 : y <= b + 2 && y > a + 2));
  let to;
  if (read) { // inside a scene taller than the screen: it follows the wheel, and stops at the scene's end
    const end = dir > 0 ? read[1] : read[0];
    to = dir > 0 ? Math.min(end, y + size) : Math.max(end, y - size);
    if (to === end) it.stepped = now;
  } else {
    it.sum += size;
    if (it.sum < innerHeight * 0.06) return; // a touch is not a swipe
    it.stepped = now;
    to = dir > 0 ? stops.find((s) => s > y + 2) : stops.findLast((s) => s < y - 2);
    if (to === undefined) return;
  }
  if (going !== null) { cancelAnimationFrame(going); going = null; }
  base = to;
  if (read) scrollTo({ top: to, behavior: 'instant' });
  else glide(to);
}
addEventListener('wheel', wheel, { passive: false });
addEventListener('keydown', (e) => {
  if (!SCROLL_KEYS.has(e.key) || e.altKey || e.ctrlKey || e.metaKey || (e.key === ' ' && e.target.closest?.('button, #pad'))) return;
  took('key');
});
for (const type of ['pointerdown', 'touchstart']) addEventListener(type, () => { down = true; took('press'); }, { passive: true, capture: true });
for (const type of ['pointerup', 'pointercancel', 'touchend', 'touchcancel']) addEventListener(type, () => { down = false; if (input) ended(); }, { passive: true, capture: true });
const hasEnd = 'onscrollend' in window;
if (hasEnd) addEventListener('scrollend', ended);

let pending = 0;
addEventListener('scroll', () => {
  clearTimeout(wait);
  if (!hasEnd) { clearTimeout(idle); idle = setTimeout(ended, 140); }
});
addEventListener('scroll', () => { pending ||= requestAnimationFrame(() => { pending = 0; look(); }); }, { passive: true });
addEventListener('resize', measure);
new MutationObserver(() => { if (root.classList.contains('company') !== touring()) measure(); }).observe(root, { attributeFilter: ['class'] });
document.fonts.ready.then(measure);
addEventListener('load', measure);
