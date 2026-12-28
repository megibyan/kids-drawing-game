// On a phone a row of buttons is one line. What does not fit lies in a folder, whose picture shows the small pictures of what is in it,
// so nothing is hidden without a trace. A tap on it lays everything out, the next one puts it away. Used by both screens (ui.js, worldkit-ui.js).
// Rows of things to choose from (toys, shapes, stories) are never folded: there the pictures are the point.
import { t as tr } from './words.js';
const ENDS = new Set(['done', 'chosen', 'strung', 'ready', 'play', 'close-done']),
  BACKS = new Set(['undo', 'unpaint', 'unbrush', 'unmold', 'unmagic', 'back', 'up', 'close-tray', 'fin-back']),
  // the first ones stay outside: what a child looks for most. What is named in LATE goes in first.
  FIRST = ['front', 'talk', 'mirror', 'thick', 'fill', 'fin', 'patterns', 'gtoy', 'string', 'needles'],
  LATE = ['wardrobe', 'behind', 'kids', 'plays', 'show', 'thin', 'finishes', 'photo', 'holes', 'reshape', 'redraw', 'redrawtree', 'smaller', 'bigger', 'bin', 'bingift', 'rub', 'lights'];
/** The friend who tells what the pictures do (hints.js). */
export const HINT_PIC =
  '<svg aria-hidden="true" width="70" height="70" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M24 3.500l5.700 12 13.200 1.700-9.700 9.100 2.500 13L24 32.900l-11.700 6.400 2.500-13-9.700-9.100 13.200-1.700z" fill="#ffd23d" stroke="#1b2a63" stroke-width="2.600"/><path d="M20 20v2M28 20v2" stroke="#1b2a63" stroke-width="3.400"/><path d="M20 26.500c2.300 2.300 5.700 2.300 8 0" stroke="#1b2a63" stroke-width="2.400"/><circle cx="38" cy="37" r="9.500" fill="#ff8a1f" stroke="#fff" stroke-width="2.400"/><path d="M35.200 34.800c.2-3.800 6-3.600 5.700-.1-.2 2-2.800 2-2.800 4M38.100 41.800v.1" stroke="#fff" stroke-width="2.600"/></svg>';
export const isSmall = (w, h) => Math.min(w, h) < 500;
const idOf = (b) => b.dataset.act || b.dataset.tool || b.dataset.fx || b.dataset.pal || b.dataset.dens || '';
const rank = (b) => {
  const id = idOf(b),
    f = FIRST.indexOf(id),
    l = LATE.indexOf(id);
  // of several to choose from (kinds of lights, of snow) the chosen one is seen
  if (b.classList.contains('on') && !b.classList.contains('t') && f < 0) return -1;
  return f >= 0 ? f : l >= 0 ? 100 + l : 50;
};
/** How wide a button is with the gap after it. Known from the style and not measured: a world that gets ready out of sight has no size. */
const wide = (b, port) => {
  const c = b.classList,
    m = parseFloat(b.style.marginLeft) || (c.contains('big') && !port ? 16 : 0),
    w = c.contains('big') ? (port ? 144 : 118) : c.contains('t') ? (port ? 76 : 78) : port ? 104 : 86;
  return w + (c.contains('big') ? 0 : m) + (port ? 7 : 9);
};

/** row: the row of buttons, room: its width, open: laid out. Answers the folder button, or null when everything fits. */
export function foldRow(row, { room, port, open, tap }) {
  row.querySelectorAll('.more9').forEach((e) => e.remove());
  const all = [...row.children];
  all.forEach((e) => e.classList.remove('in9'));
  const from = all.findLastIndex((e) => e.classList.contains('br')) + 1,
    list = all.slice(from).filter((e) => e.tagName === 'BUTTON');
  if (list.some((b) => b.classList.contains('c'))) return null; // colours are all to be seen
  const sum = (l) => l.reduce((a, b) => a + wide(b, port), 0);
  if (sum(list) <= room + 9) return null;
  const small = list.some((b) => b.classList.contains('t')),
    folder = (small ? (port ? 76 : 78) : port ? 104 : 86) + (port ? 7 : 9),
    keep = new Set(list.filter((b) => ENDS.has(idOf(b)) || BACKS.has(idOf(b))));
  let left = room + 9 - folder - sum([...keep]);
  for (const b of list.filter((b) => !keep.has(b)).sort((a, b) => rank(a) - rank(b) || list.indexOf(a) - list.indexOf(b))) {
    const w = wide(b, port);
    if (w > left) break;
    keep.add(b);
    left -= w;
  }
  const inside = list.filter((b) => !keep.has(b));
  if (inside.length < 2) return null; // a folder for one thing helps nobody
  const m = document.createElement('button');
  m.className = 'b more9' + (small ? ' t' : '') + (inside.some((b) => b.classList.contains('on')) && !open ? ' has9' : '');
  m.dataset.act = 'more9';
  m.setAttribute('aria-label', tr(open ? 'Fewer pictures' : 'More pictures'));
  m.setAttribute('aria-expanded', !!open);
  m.innerHTML = open
    ? '<svg aria-hidden="true" width="58" height="58" viewBox="0 0 48 48" fill="none" stroke="#1b2a63" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 18l14 14 14-14"/></svg>'
    : `<span class="four9">${inside.slice(0, 4).map((b) => `<i style="background:${(b.style.background || '#fff').replace(/"/g, "'")}"><b>${b.innerHTML}</b></i>`).join('')}</span>`;
  if (!open) inside.forEach((b) => b.classList.add('in9'));
  // before the way back and the green tick, which stay where they are
  const end = list.find((b) => ENDS.has(idOf(b)) || (BACKS.has(idOf(b)) && list.indexOf(b) > list.length / 2));
  row.insertBefore(m, end || null);
  m.inside = inside.map(idOf);
  row.more9 = tap;
  return m;
}
export const FOLD_CSS = `.xt.new9 [data-act=hint9]{animation:new9 1s ease-in-out}@keyframes new9{30%{transform:translateY(-12px) rotate(-8deg)}60%{transform:translateY(0) rotate(6deg)}}@media (prefers-reduced-motion:reduce){.xt.new9 [data-act=hint9]{animation:none;box-shadow:0 0 0 6px #ffd257}}.nostar9 .xt [data-act=hint9]{display:none!important}.xt .in9{display:none!important}.xt .more9{background:#dfe8ff;box-shadow:inset 0 0 0 4px #fff}.xt .more9.has9{box-shadow:0 0 0 7px #ffd257}.xt .four9{display:grid;grid-template-columns:1fr 1fr;gap:4px}
.xt .four9 i{width:41px;height:41px;border-radius:13px;overflow:hidden;position:relative;display:block}.xt .t.more9 .four9 i{width:31px;height:31px;border-radius:10px}
.xt .four9 b{position:absolute;left:50%;top:50%;width:88px;height:88px;margin:-44px 0 0 -44px;display:flex;align-items:center;justify-content:center;transform:scale(.4)}.xt .t.more9 .four9 b{transform:scale(.34)}
.xt.mini9 .time{height:84px!important}.xt.mini9 .time .knob{top:3px!important}`;
/** The bar for day and night on a phone: a sun, or a moon. A touch makes it the whole bar, and it goes back when it is left alone. */
export function sunBar(root, changed) {
  let small = false,
    t = 0;
  const set = (v) => {
    if (root.classList.contains('mini9') === v) return;
    root.classList.toggle('mini9', v);
    changed();
  };
  const later = () => {
    clearTimeout(t);
    t = setTimeout(() => small && set(true), 4500);
  };
  return {
    small(v) {
      small = v;
      clearTimeout(t);
      if (root.classList.contains('mini9') !== v) root.classList.toggle('mini9', v);
    },
    /** A touch on it. true: it was the sun and is the bar now, the touch is used up. */
    touch() {
      if (!small) return false;
      const was = root.classList.contains('mini9');
      later();
      if (was) set(false);
      return was;
    },
    stop: () => clearTimeout(t),
  };
}
