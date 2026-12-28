// The index tabs on the page's edge: one per scene, plain links to the scenes' own anchors, so they work with any way
// of moving through the page and without this file. This file adds which tab is "here", and finishes a trip that the
// browser aimed short.
const tabs = [...document.querySelectorAll('.tabs a')];
const scene = (a) => document.getElementById(a.hash.slice(1)); // "#top" names no element: the very top
let asked = false;
function here() {
  asked = false;
  const mid = innerHeight / 2;
  let now = tabs[0];
  for (const a of tabs) if (scene(a) && scene(a).getBoundingClientRect().top <= mid) now = a;
  for (const a of tabs) { if (a === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
}
const ask = () => { if (!asked) { asked = true; requestAnimationFrame(here); } };

// The browser does the travelling. But the page grows once somebody has left the first screen (the tour gets its
// length when a creature comes along), so a first jump from the top is aimed at where the scene was and stops short.
// When the travelling has stopped, look again and go the rest of the way; a visitor who scrolls meanwhile is left alone.
let aim = null, tries = 0, lastY = -1, since = 0;
function arrive(t) {
  if (!aim) return;
  if (scrollY !== lastY) { lastY = scrollY; since = t; }
  if (t - since < 160) return requestAnimationFrame(arrive);
  const s = scene(aim), off = s ? s.getBoundingClientRect().top : -scrollY;
  if (Math.abs(off) > 2 && tries-- > 0) { if (s) s.scrollIntoView(); else scrollTo(0, 0); since = t; return requestAnimationFrame(arrive); }
  aim = null;
}
// while the look is being chosen: ?nav=2 and ?nav=3 show the two other looks (goes when one is picked)
{ const n = new URLSearchParams(location.search).get('nav'); if (n === '2' || n === '3') document.documentElement.dataset.nav = n; }
if (tabs.length) {
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  for (const a of tabs) a.addEventListener('click', () => { aim = a; tries = 2; lastY = -1; since = performance.now(); requestAnimationFrame(arrive); });
  for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, () => { aim = null; }, { passive: true, capture: true });
  here();
}
