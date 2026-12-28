// What do the pictures do? A small star goes from button to button: the button is lit, its picture is shown large, the words are written and spoken.
// A child who touches a button hears about that one; a second touch on the same one presses it. A touch beside everything ends it.
//   openHints(host, { box: the world on the screen, notch, ding, sound(), done })   returns { close() }
// Names come from the buttons themselves (aria-label), so a new button in any world is explained without a line here.
import { say, hush, warm } from './say.js';
import { HINT_PIC } from './fold.js';
import { swallow } from './tap.js';
import { t as tr } from './words.js';
const CSS = `.hn{position:absolute;inset:0;z-index:44;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;font:800 22px ui-rounded,-apple-system,system-ui,sans-serif;color:#1b2a63}
.hn .lit{position:absolute;border-radius:24px;box-shadow:0 0 0 5px #ffd23d,0 0 0 4000px rgba(16,26,74,.5);transition:left .35s,top .35s,width .35s,height .35s}
.hn .say{position:absolute;box-sizing:border-box;display:flex;align-items:center;gap:14px;padding:12px 18px 12px 12px;border-radius:30px;background:#fff8e8;box-shadow:0 8px 26px rgba(4,8,40,.35);transition:top .3s}
.hn .say p{margin:0;flex:1;text-wrap:balance;line-height:1.2;overflow-wrap:anywhere}.hn .big{flex:none;width:112px;height:112px;border-radius:26px;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#fff}
.hn .big>div{flex:none;display:flex;align-items:center;justify-content:center;animation:hn-pop .45s cubic-bezier(.2,1.5,.5,1) both}.hn .big *{pointer-events:none}
.hn .star{position:absolute;width:62px;height:62px;transition:left .35s,top .35s;animation:hn-hop .9s ease-in-out infinite}.hn .star svg{width:100%;height:100%}
.hn .x{position:absolute;right:-8px;top:-14px;width:48px;height:48px;border:0;border-radius:50%;background:#1f9d57;padding:10px}.hn .x svg{display:block;width:100%;height:100%}
@keyframes hn-pop{from{transform:scale(.6)}}@keyframes hn-hop{50%{transform:translateY(-9px)}}
@media (prefers-reduced-motion:reduce){.hn *{animation:none!important;transition:none!important}}`;
/** Where the name of a button says too little of what it does. */
export const SAYS = { more9: 'More pictures', gtoy: 'Draw a new toy', places: 'Other places to play' };
const TICK = '<svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 25l10 11L39 13"/></svg>';

export function openHints(host, { box, notch = [0, 0, 0, 0], ding = () => {}, sound = () => true, done }) {
  if (!document.getElementById('hn-css')) {
    const s = document.createElement('style');
    s.id = 'hn-css';
    s.textContent = CSS;
    document.head.append(s);
  }
  warm();
  const root = document.createElement('div'),
    born = performance.now();
  root.className = 'hn';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', tr('What do the pictures do?'));
  root.innerHTML = `<div class="lit"></div><div class="say"><div class="big"></div><p aria-live="polite"></p><button class="x" data-end aria-label="${tr('Done')}">${TICK}</button></div><div class="star">${HINT_PIC}</div>`;
  host.append(root);
  const [lit, card, star] = root.children,
    big = card.firstChild,
    text = card.children[1];
  let at = null, // the button it is about
    timer = 0,
    over = false,
    laid = false, // the folder was opened by the star
    told = new Set();
  /** Every button that can be seen, the row first, then the sides. Colours speak only when they are touched. */
  const buttons = () => {
    const all = [...box.querySelectorAll('.xt .row .b,.xt .col [data-act],.xt .s,.xt [data-time]')].filter((b) => b.offsetWidth > 0 && getComputedStyle(b).visibility !== 'hidden' && !['hint9', 'grown'].includes(b.dataset.act));
    return all.filter((b, i) => all.indexOf(b) === i).sort((a, b) => !a.closest('.row') - !b.closest('.row'));
  };
  const keyOf = (b) => (b.hasAttribute('data-time') ? 'time' : ['act', 'tool', 'fx', 'pal', 'dens', 'toy', 'off', 'flake', 'brush', 'fin'].map((k) => b.dataset[k] !== undefined && k + b.dataset[k]).find(Boolean));
  const find = (k) => buttons().find((b) => keyOf(b) === k);
  const nameOf = (b) => (SAYS[b.dataset.act] ? tr(SAYS[b.dataset.act]) : b.getAttribute('aria-label') || '');
  function show(b) {
    clearTimeout(timer);
    at = keyOf(b);
    told.add(at);
    const o = host.getBoundingClientRect(),
      r = b.getBoundingClientRect(),
      W = o.width,
      H = o.height,
      x = r.left - o.left,
      y = r.top - o.top,
      name = nameOf(b);
    Object.assign(lit.style, { left: x - 3 + 'px', top: y - 3 + 'px', width: r.width + 6 + 'px', height: r.height + 6 + 'px', borderRadius: Math.min(r.width, r.height) * (b.classList.contains('c') ? 0.5 : 0.3) + 'px' });
    // the button's own picture, as large as the card allows
    const c = document.createElement('div'),
      time = b.hasAttribute('data-time'),
      w = b.offsetWidth,
      h = time ? w : b.offsetHeight,
      k = 108 / Math.max(w, h);
    c.innerHTML = time ? '<svg aria-hidden="true" width="84" height="84" viewBox="0 0 48 48"><path d="M24 4a20 20 0 0 0 0 40z" fill="#ffd23d"/><path d="M24 4a20 20 0 0 1 0 40z" fill="#33437f"/><path d="M33 14a9 9 0 1 0 6 15 10 10 0 0 1-6-15z" fill="#fff4cf"/></svg>' : b.innerHTML;
    c.className = b.className.replace(/\b(pulse|pop|hold|on)\b/g, '');
    c.style.cssText = `position:static;margin:0;box-shadow:none;border:0;width:${w}px;height:${h}px;zoom:${k}`;
    const x9 = document.createElement('div'); // the look of a button hangs on the class of the screen
    x9.className = 'xt';
    x9.style.cssText = 'background:none;overflow:visible';
    x9.append(c);
    big.style.background = b.style.background || '#fff';
    c.style.background = 'none';
    big.replaceChildren(x9);
    text.textContent = name;
    const wide = Math.min(W - 24 - notch[1] - notch[3], 460);
    card.style.width = wide + 'px';
    const hi = card.offsetHeight,
      mid = x + r.width / 2,
      down = y > H / 2,
      // not over the button: above it when it is low, below it when it is high, else beside
      top = down ? Math.max(notch[0] + 18, Math.min(y - hi - 64, H * 0.42)) : Math.min(H - hi - 12, y + r.height + 64);
    card.style.left = Math.max(12 + notch[3], Math.min(W - wide - 12 - notch[1], mid - wide / 2)) + 'px';
    card.style.top = top + 'px';
    star.style.left = Math.max(4, Math.min(W - 66, mid - 31)) + 'px';
    star.style.top = (down ? y - 66 : y + r.height + 5) + 'px';
    ding(3 + (told.size % 5), 0, 0.05);
    if (sound()) say(name);
    timer = setTimeout(next, 1900 + name.length * 65);
  }
  function next() {
    if (over) return;
    const l = buttons().filter((b) => !b.classList.contains('c')),
      now = l.find((b) => keyOf(b) === at),
      row = now && now.closest('.row');
    // the folder has been told about: it opens, and what was in it comes next
    if (at === 'actmore9' && !laid && row && row.more9 && now.getAttribute('aria-expanded') !== 'true') {
      laid = true;
      row.more9();
      return void requestAnimationFrame(next);
    }
    const b = l.find((b) => !told.has(keyOf(b)));
    if (b) show(b);
    else end();
  }
  function end(press) {
    if (over) return;
    over = true;
    clearTimeout(timer);
    window.removeEventListener('resize', again);
    hush();
    root.remove();
    done(told.size);
    if (press && press.isConnected) press.click();
  }
  function again() {
    const b = at && find(at);
    b ? show(b) : end();
  }
  const touch = (e) => {
    if (e.target.closest('[data-end]')) return swallow(), ding(2), end();
    const p = 10,
      b = buttons().find((q) => {
        const r = q.getBoundingClientRect();
        return e.clientX > r.left - p && e.clientX < r.right + p && e.clientY > r.top - p && e.clientY < r.bottom + p;
      });
    if (b) {
      if (keyOf(b) !== at) return show(b);
      swallow();
      return end(b.hasAttribute('data-time') ? null : b); // the bar is moved with the finger, not pressed
    }
    if (e.target.closest('.say')) return again(); // once more
    if (performance.now() - born < 500) return; // the second tap of a double tap
    swallow();
    ding(2);
    end();
  };
  let from = null;
  for (const k of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchmove', 'click', 'contextmenu', 'dblclick', 'gesturestart'])
    root.addEventListener(k, (e) => {
      e.stopPropagation();
      if (k === 'pointerdown') from = e.pointerId;
      if (k === 'pointerup' && from === e.pointerId) (from = null), touch(e);
      if (k === 'pointercancel') from = null;
      if (k === 'click' && !e.detail && e.target.closest('[data-end]')) end();
      if (!k.startsWith('pointer')) e.preventDefault();
    }, { passive: false });
  window.addEventListener('resize', again);
  const first = buttons().find((b) => !b.classList.contains('c'));
  if (first) show(first);
  else end();
  return { root, close: () => end() };
}
