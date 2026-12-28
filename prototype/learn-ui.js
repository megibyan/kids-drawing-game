// The little tasks on the screen: the cakes that ask for the age, the bubble of a friend, the task itself. The rules are in learn.js, the voice in say.js.
//   askAge(host, { notch, ding, done(age | null) })                        three cakes with 4, 6 and 8 candles; the arrow skips it
//   offer(host, { notch, pic, open(), gone() })                            a bubble; it leaves by itself after 25 s
//   openTask(host, { task, pics, notch, ding, sound(), done(misses | null) })   null: closed without an answer
// Each returns { close() }.
import { getLearn, setLearn, judge, help, rowsOf } from './learn.js';
import { say, hush, warm } from './say.js';
import { t as tr } from './words.js';

const INK = '#1b2a63';
const svg = (p, box = '0 0 48 48') => `<svg aria-hidden="true" viewBox="${box}" width="100%" height="100%" fill="none" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const star = Array.from({ length: 10 }, (_, i) => [24 + Math.sin((i * Math.PI) / 5) * (i % 2 ? 9 : 20), 25 - Math.cos((i * Math.PI) / 5) * (i % 2 ? 9 : 20)].map((v) => v.toFixed(1)).join(' ')).join('L');
// used when the child has not drawn anything yet, and for the second and third thing of a pattern: they must not look alike
const SPARE = [
  svg(`<path d="M24 15c-5-5-17-3-17 10 0 11 8 18 17 15 9 3 17-4 17-15 0-13-12-15-17-10z" fill="#f0443a" stroke="${INK}" stroke-width="2.4"/><path d="M24 15c0-5 2-8 5-10" stroke="#7a4a24" stroke-width="3"/>`),
  svg(`<path d="M${star}z" fill="#ffd23d" stroke="${INK}" stroke-width="2.4"/>`),
  svg(`<rect x="8" y="8" width="32" height="32" rx="7" fill="#5fb8ff" stroke="${INK}" stroke-width="2.4"/><circle cx="24" cy="24" r="7" fill="#fff"/>`),
];
const poly = (n, r, a0 = 0) => 'M' + Array.from({ length: n }, (_, i) => [24 + Math.sin(a0 + (i * 2 * Math.PI) / n) * r, 24 - Math.cos(a0 + (i * 2 * Math.PI) / n) * r].map((v) => v.toFixed(1)).join(' ')).join('L') + 'z';
const FORM = { circle: '<circle cx="24" cy="24" r="17"/>', square: '<path d="M9 9h30v30H9z"/>', triangle: `<path d="${poly(3, 20)}"/>`, rectangle: '<path d="M4 14h40v20H4z"/>', hexagon: `<path d="${poly(6, 19)}"/>` };
const BACK = svg(`<path d="M29 9L14 24l15 15" stroke="${INK}" stroke-width="6"/>`),
  TICK = svg('<path d="M9 25l10 11L39 13" stroke="#fff" stroke-width="6"/>'),
  EAR = svg(`<path d="M6 18h8L25 8v32L14 30H6z" fill="#2b78f0" stroke="${INK}" stroke-width="2.4"/><path d="M31 17c4 4 4 10 0 14M36 12c7 7 7 17 0 24" stroke="${INK}" stroke-width="3.4"/>`);
const cake = (n, c) =>
  svg(
    Array.from({ length: n }, (_, i) => {
      const x = 50 + (i - (n - 1) / 2) * (n > 4 ? 10.5 : 15);
      return `<path d="M${x} 48V30" stroke="${['#5fb8ff', '#ff7eb6', '#7bd08a'][i % 3]}" stroke-width="5"/><path d="M${x} 25c-4-4 0-8 0-11 0 3 4 7 0 11z" fill="#ffb021" stroke="#ff8a1f" stroke-width="1.5"/>`;
    }).join('') + `<rect x="8" y="48" width="84" height="38" rx="9" fill="${c}" stroke="${INK}" stroke-width="3"/><path d="M8 60c7 9 14 9 21 0 7 9 14 9 21 0 7 9 14 9 21 0 7 9 14 9 21 0v-4a9 9 0 0 0-9-9H17a9 9 0 0 0-9 9z" fill="#fff" stroke="${INK}" stroke-width="3"/>`,
    '0 6 100 86',
  );

const CSS = `.ln{position:absolute;inset:0;z-index:45;display:flex;align-items:center;justify-content:center;background:rgba(16,26,74,.45);touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;font:800 26px ui-rounded,-apple-system,system-ui,sans-serif;color:${INK}}
.ln *{box-sizing:border-box}.ln svg,.ln img{display:block;pointer-events:none}.ln img{width:100%;height:100%;object-fit:contain}
.ln button{font:inherit;color:inherit;border:0;margin:0;padding:0;background:none;cursor:pointer;touch-action:none}
.ln button:active{transform:scale(.94)}.ln :focus-visible{outline:5px solid #6fb7ff;outline-offset:3px}
.ln .sheet{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:10px;width:min(100%,780px);height:min(100%,680px);background:#fff8e8;border-radius:34px;padding:12px;animation:ln-in .3s cubic-bezier(.2,1.3,.5,1) both}
.ln .sheet.task{height:auto;max-height:calc(100% - var(--f)*.62);margin-top:calc(var(--f)*.62);padding-top:calc(var(--f)*.34);gap:clamp(8px,2.4vmin,22px)}
.ln .fr{position:absolute;left:50%;top:calc(var(--f)*-.62);width:var(--f);height:var(--f);margin-left:calc(var(--f)*-.5);animation:ln-nod 2.6s ease-in-out infinite;transform-origin:50% 100%}.ln .fr>*{position:absolute;inset:0;width:100%;height:100%}
.ln .fr.glad{animation:ln-hop .5s ease-in-out 3}@keyframes ln-nod{50%{transform:rotate(4deg) translateY(-3px)}}@keyframes ln-hop{50%{transform:translateY(-22px) scale(1.06)}}
.ln .show:empty{display:none}.ln .task .show{flex:0 1 auto}.ln .show.line{flex-wrap:nowrap;gap:6px}
.ln .cue{display:flex;flex-direction:column;align-items:center;gap:3px;margin-top:4px}.ln .cue:empty{display:none}.ln .cue svg{display:block;width:auto;height:44px}.ln .cue b{font-size:30px;line-height:1}.ln .num{display:flex;flex-direction:column;align-items:center;gap:6px;width:100%}.ln .num svg{display:block;width:auto;max-width:88%;height:clamp(30px,8vmin,56px)}
.ln .top{display:flex;align-items:center;gap:12px;width:100%}.ln .top p{margin:0;flex:1;text-align:center;text-wrap:balance;font-size:clamp(19px,3.4vmin,30px)}
.ln .r{flex:none;width:68px;height:68px;border-radius:50%;background:#fff;padding:14px;box-shadow:0 3px 0 #d9cfb4}
.ln .show{flex:1;min-height:0;width:100%;display:flex;flex-wrap:wrap;align-items:center;align-content:center;justify-content:center;gap:6px 26px}
.ln .heap{display:flex;flex-direction:column;gap:5px;align-items:flex-start}.ln .row{display:flex;gap:5px}
.ln .th{position:relative;width:var(--u);height:var(--u);transition:transform .2s,opacity .2s}.ln .th.out{opacity:.25}.ln .th.lit{transform:scale(1.15)}
.ln .th i{position:absolute;right:-3px;bottom:-4px;min-width:25px;height:25px;border-radius:13px;background:${INK};color:#fff;font:800 16px/25px ui-rounded,system-ui;text-align:center;font-style:normal}
.ln .th.tap{width:max(68px,var(--u));height:max(68px,var(--u));background:#fff;border-radius:16px;padding:5px}.ln .show:has(.tap){gap:12px}.ln .th.in{transform:translateY(-6px)}.ln .th.in::before{content:"";position:absolute;inset:-3px;border-radius:14px;border:5px solid #35b85a}
.ln .big{font-size:clamp(40px,11vmin,84px);line-height:1}
.ln .opts{display:flex;justify-content:center;gap:16px;width:100%}
.ln .o{display:flex;align-items:center;justify-content:center;width:clamp(84px,24vmin,132px);height:clamp(76px,19vmin,116px);padding:10px;border-radius:26px;background:#fff;box-shadow:0 5px 0 #d9cfb4;font-size:clamp(34px,8vmin,54px)}
.ln .huge .o:not(.wide){width:clamp(88px,28vmin,190px);height:clamp(88px,28vmin,190px)}.ln.up .huge:has(.wide){flex-direction:column;align-items:center}.ln .o.wide{width:auto;height:auto;min-width:96px;min-height:96px;padding:14px}.ln .o.no{animation:ln-no .35s}.ln .o.off{opacity:.25;pointer-events:none}.ln .o.yes{background:#c9f2cf;box-shadow:0 0 0 6px #35b85a}.ln .o.look{animation:ln-look 1s ease-in-out infinite}
.ln .tick{width:96px;height:80px;border-radius:26px;background:#35b85a;padding:14px 22px}
.ln .cakes{flex:1;min-height:0;display:flex;gap:16px;width:100%;justify-content:center;align-items:center}.ln.up .cakes{flex-direction:column;gap:10px}
.ln .cakes button{flex:1;max-width:220px;max-height:250px;height:100%;min-height:0;display:flex;flex-direction:column;align-items:center;gap:2px;border-radius:28px;background:#fff;padding:12px;box-shadow:0 5px 0 #d9cfb4;font-size:30px}
.ln.up .cakes button{max-width:none;height:auto;width:min(260px,70vw)}.ln .cakes span{flex:1;min-height:0;display:block;width:100%}
.ln-b{position:absolute;z-index:30;left:50%;width:104px;height:104px;margin:0 0 0 -52px;padding:15px;border:0;border-radius:50%;background:#fff;box-shadow:0 6px 20px rgba(4,8,40,.4),0 0 0 6px #ffd23d;cursor:pointer;touch-action:none;animation:ln-in .4s cubic-bezier(.2,1.3,.5,1) both}
.ln-b>*{pointer-events:none;width:100%;height:100%;object-fit:contain}.ln-b::after{content:"?";position:absolute;right:-6px;top:-6px;width:38px;height:38px;border-radius:50%;background:#ff8a1f;color:#fff;font:900 26px/38px ui-rounded,system-ui;text-align:center}
@keyframes ln-in{from{opacity:0;transform:scale(.85)}}@keyframes ln-no{25%{transform:translateX(-9px)}75%{transform:translateX(9px)}}@keyframes ln-look{50%{transform:scale(1.08)}}
@media (prefers-reduced-motion:reduce){.ln *,.ln-b{animation:none!important;transition:none!important}}`;
function frame(host, notch = [0, 0, 0, 0], name) {
  if (!document.getElementById('ln-css')) {
    const s = document.createElement('style');
    s.id = 'ln-css';
    s.textContent = CSS;
    document.head.append(s);
  }
  const root = document.createElement('div'),
    size = () => root.classList.toggle('up', host.clientHeight > host.clientWidth);
  root.className = 'ln';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', name);
  root.tabIndex = -1;
  root.style.outline = 'none';
  const was = document.activeElement;
  root.style.padding = notch.map((v) => Math.max(10, v) + 'px').join(' ');
  for (const k of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchmove', 'contextmenu', 'dblclick', 'gesturestart'])
    root.addEventListener(k, (e) => {
      e.stopPropagation();
      if (!k.startsWith('pointer')) e.preventDefault();
    }, { passive: false });
  size();
  window.addEventListener('resize', size);
  host.append(root);
  root.focus({ preventScroll: true });
  return {
    root,
    end: () => {
      window.removeEventListener('resize', size);
      root.remove();
      if (was && was.isConnected && was.focus) was.focus({ preventScroll: true });
    },
  };
}
/** Small fingers slide: a tap counts when it comes up near the button it went down on. Clicks of keyboard and VoiceOver count too. */
function onTap(root, f) {
  let from = null, at = 0;
  root.addEventListener('pointerdown', (e) => (from = e.target.closest('button')));
  root.addEventListener('pointerup', (e) => {
    const b = from;
    from = null;
    if (!b || !root.contains(b)) return;
    const r = b.getBoundingClientRect(), m = 26;
    if (e.clientX < r.left - m || e.clientX > r.right + m || e.clientY < r.top - m || e.clientY > r.bottom + m) return;
    at = performance.now();
    f(b);
  });
  root.addEventListener('click', (e) => {
    e.stopPropagation();
    const b = e.target.closest('button');
    if (b && performance.now() - at > 600) f(b);
  });
}

export function askAge(host, { notch, ding = () => {}, done }) {
  const F = frame(host, notch, tr('How old is the child?'));
  let over = false;
  const born = performance.now(),
    end = (age) => {
      if (over) return;
      over = true;
      // the finger's click still follows: let it land here
      setTimeout(F.end, 60);
      done(age);
    };
  F.root.innerHTML = `<div class="sheet"><div class="top"><button class="r" data-skip aria-label="${tr('Not now')}">${BACK}</button><p>${tr('How old is the child?')}</p><span style="width:68px"></span></div>
    <div class="cakes">${[['a', 4, '#ffb3d1', '3-4'], ['b', 6, '#ffd98a', '5-6'], ['c', 8, '#a9e3b4', '7-8']].map(([a, n, c, l]) => `<button data-age="${a}" aria-label="${l}"><span>${cake(n, c)}</span>${l.replace('-', '–')}</button>`).join('')}</div></div>`;
  onTap(F.root, (b) => {
    if (performance.now() - born < 250) return;
    ding(4);
    end(b.dataset.age || null);
  });
  // closed by the game, not by a finger: it is asked again next time
  return { close: () => ((over = true), F.end()) };
}

export function offer(host, { notch = [0, 0, 0, 0], pic, open, gone }) {
  warm(); // the recordings are there when the task opens
  const F = frame(host, notch, '');
  F.end();
  const b = document.createElement('button');
  b.className = 'ln-b';
  b.dataset.act = 'learn';
  b.setAttribute('aria-label', tr('A little task'));
  // on a narrow glass below the buttons at the top, which reach nearly to the middle
  b.style.top = Math.max(14, notch[0] + 8) + (host.clientWidth < 500 ? 78 : 0) + 'px';
  b.innerHTML = pic ? `<img alt="" draggable="false" src="${pic}">` : SPARE[1];
  let over = false;
  const end = (f) => {
      if (over) return;
      over = true;
      clearTimeout(t);
      setTimeout(() => b.remove(), 60);
      if (f) f();
    },
    t = setTimeout(() => end(gone), 25000);
  for (const k of ['pointerdown', 'pointermove', 'pointerup']) b.addEventListener(k, (e) => e.stopPropagation());
  b.addEventListener('click', (e) => (e.stopPropagation(), end(open)));
  host.append(b);
  return { bubble: true, close: () => end(null) };
}

/** Who asks: the newest drawing of the child, with eyes that look down at the task. */
const friend = (own) => `<span class="fr">${own}<svg aria-hidden="true" viewBox="0 0 48 48" class="ey">${[17, 31].map((x) => `<circle cx="${x}" cy="21" r="6" fill="#fff" stroke="${INK}" stroke-width="1.6"/><circle cx="${x}" cy="23" r="3" fill="${INK}"/><circle cx="${x + 1}" cy="21.8" r="1" fill="#fff"/>`).join('')}<path d="M20 32q4 4 8 0" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg></span>`;
/** What is wanted, as a picture: for who cannot read and has the sound off, and as the first hint. */
function cue(task) {
  if (task.skill === 'shape') return `<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="${INK}" stroke-width="3" stroke-dasharray="5 4">${FORM[task.answer]}</g></svg>`;
  if (task.skill === 'give') return `<b>${task.answer}</b><svg viewBox="0 0 ${task.answer * 14} 14" style="width:auto;height:14px" aria-hidden="true">${Array.from({ length: task.answer }, (_, i) => `<circle cx="${i * 14 + 7}" cy="7" r="5" fill="${INK}"/>`).join('')}</svg>`;
  if (task.skill === 'more') return `<svg viewBox="0 0 60 44" aria-hidden="true"><rect x="8" y="28" width="16" height="14" rx="3" fill="#c9cfe6"/><rect x="34" y="6" width="16" height="36" rx="3" fill="#ffb01f" stroke="${INK}" stroke-width="3"/></svg>`;
  return '';
}
/** A number as sticks of ten and single ones. */
const sticks = (n) => {
  const t = Math.floor(n / 10), o = n % 10, w = t * 7 + (o ? 4 + Math.ceil(o / 5) * 8 : 0);
  return `<svg class="tens" viewBox="0 0 ${w} 42" aria-hidden="true">${Array.from({ length: t }, (_, i) => `<rect x="${i * 7 + 1}" y="1" width="5" height="40" rx="2" fill="#2b78f0"/>`).join('')}${Array.from({ length: o }, (_, i) => `<circle cx="${t * 7 + 8 + Math.floor(i / 5) * 8}" cy="${37 - (i % 5) * 8}" r="3.2" fill="#ff9a3d"/>`).join('')}</svg>`;
};
/** The question in the player's language, with its numbers. */
export const sentence = (task) => {
  const n = task.ask.slice(1);
  return tr(task.ask[0].replace(/\{n\}/g, () => n.shift()));
};
/** What the friend says when it is right. */
const cheer = (task) => (task.skill === 'shape' ? tr(task.answer) : task.show.sides || typeof task.answer !== 'number' || task.skill === 'pattern' ? tr('Yes!') : String(task.answer));
/** How many things are counted aloud at most: as a hint, or when they are picked one by one. */
const counted = ({ skill, show: S }) => (S.sides || S.line ? 0 : S.rows ? S.rows.reduce((a, b) => a + b, 0) : S.op === '+' ? S.a + S.b : S.op === '-' ? S.a - S.b : S.groups ? S.groups * S.each : 0);
/** Everything a task can say. voices/list.mjs makes the list of recordings from it: whatever speaks in openTask has to be here (t_voices.mjs). */
export const spoken = (task) => [sentence(task), cheer(task), ...(task.skill === 'more' && !task.show.sides ? task.options.map(String) : []), ...Array.from({ length: counted(task) }, (_, i) => String(i + 1))];
export function openTask(host, { task, pics = [], notch, ding = () => {}, sound = () => true, done }) {
  const F = frame(host, notch, tr('A little task')),
    { root } = F,
    S = task.show,
    text = sentence(task),
    speak = (s) => sound() && say(s),
    own = pics.length ? `<img alt="" draggable="false" src="${pics[0]}">` : SPARE[0],
    kinds = [own, SPARE[1], SPARE[2]],
    many = task.skill === 'groups' ? Math.max(S.each, S.groups) : 5;
  const thing = (k = 0, cls = '', tag = 'span') => `<${tag} class="th ${cls}">${kinds[k]}</${tag}>`,
    heap = (n, cls = '', tag) => `<span class="heap">${rowsOf(n).map((r) => `<span class="row">${thing(0, cls, tag).repeat(r)}</span>`).join('')}</span>`,
    big = (s) => `<span class="big">${s}</span>`;
  let misses = 0, over = false, busy = false;
  const timers = new Set(),
    later = (f, ms) => {
      const t = setTimeout(() => (timers.delete(t), over || f()), ms);
      timers.add(t);
    };
  const showing = () => {
    const seen = misses > 0 || task.age === 'b';
    if (S.rows && S.sides) return '';
    if (task.skill === 'give') return thing(0, 'tap', 'button').repeat(S.rows.reduce((a, b) => a + b, 0)); // they wrap by themselves: fingers need room
    if (S.rows) return heap(S.rows.reduce((a, b) => a + b, 0));
    if (S.line) return S.line.map((k) => thing(k)).join('') + `<span class="th big" style="text-align:center">?</span>`;
    if (S.groups) return `<span class="heap">${`<span class="row">${thing().repeat(S.each)}</span>`.repeat(S.groups)}</span>`;
    if (S.op === '+') return (seen ? heap(S.a) + big('+') + heap(S.b) : '') + (seen && task.age === 'b' ? '' : big(`${S.a} + ${S.b}`));
    if (S.op === '-') return (seen ? `<span class="heap">${rowsOf(S.a).map((r, i) => `<span class="row">${Array.from({ length: r }, (_, j) => thing(0, i * 5 + j >= S.a - S.b ? 'out' : '')).join('')}</span>`).join('')}</span>` : '') + (task.age === 'b' ? '' : big(`${S.a} − ${S.b}`));
    return '';
  };
  const face = (v) => {
    if (S.sides) return heap(v);
    if (task.skill === 'pattern') return thing(v);
    if (task.skill === 'more') return misses ? `<span class="num">${v}${sticks(v)}</span>` : v;
    if (task.skill === 'shape') return svg(`<g fill="#ff9a3d" stroke="${INK}" stroke-width="2.6" transform="rotate(${S.turn} 24 24) translate(24 24) scale(.86) translate(-24 -24)">${FORM[v]}</g>`);
    return v;
  };
  function fit() {
    const up = host.clientHeight > host.clientWidth,
      W = Math.min(780, host.clientWidth - 24) - 34,
      f = Math.max(76, Math.min(150, host.clientHeight * 0.16)),
      H = Math.min(680, host.clientHeight - 24) - f,
      n = S.line ? S.line.length + 1 : S.sides ? (up ? 5.6 : 11) : S.op && !up ? 12 : many + 0.5,
      tall = (v) => rowsOf(v).length,
      deep = S.groups || (S.sides ? (up ? tall(S.rows[0]) + tall(S.rows[1]) + 0.4 : Math.max(...S.rows.map(tall))) : S.op === '+' ? (up ? tall(S.a) + tall(S.b) : Math.max(tall(S.a), tall(S.b))) : S.op ? tall(S.a) : S.rows ? S.rows.length : 1);
    root.style.setProperty('--f', f.toFixed(0) + 'px');
    root.style.setProperty('--u', Math.max(26, Math.min(104, W / n - 6, (H - (S.sides ? 130 : up ? 210 : 196)) / deep - 6)).toFixed(0) + 'px');
  }
  function draw() {
    const h = help(task, misses);
    root.innerHTML = `<div class="sheet task">${friend(own)}<div class="top"><button class="r" data-close aria-label="${tr('Close')}">${BACK}</button><p>${text}${misses || !sound() ? `<span class="cue">${cue(task)}</span>` : ''}</p><button class="r" data-again aria-label="${tr('Say it again')}">${EAR}</button></div>
      <div class="show${S.line ? ' line' : ''}">${showing()}</div><div class="opts${S.sides || task.skill === 'shape' || (task.skill === 'more') ? ' huge' : ''}">${task.skill === 'give' ? `<button class="tick" data-ready aria-label="${tr('Ready')}">${TICK}</button>` : task.options.map((v, i) => `<button class="o${S.sides ? ' wide' : ''}${h.options.includes(v) ? '' : ' off'}${h.together && v === task.answer ? ' look' : ''}" data-i="${i}" aria-label="${task.skill === 'shape' ? tr(v) : v}">${face(v)}</button>`).join('')}</div></div>`;
    // names for VoiceOver
    root.querySelectorAll('button.th').forEach((b, i) => (b.setAttribute('aria-label', tr(`Picture ${i + 1}`)), b.setAttribute('aria-pressed', 'false')));
    if (task.skill === 'pattern') root.querySelectorAll('.o').forEach((b) => b.setAttribute('aria-label', tr(`Picture ${task.options[+b.dataset.i] + 1}`)));
    fit();
  }
  /** Counts the things aloud, one by one, with their numbers: this is the hint. */
  function count(list, from = 0) {
    let at = 500;
    // a long number word needs its time: the next one would cut it off
    // the longest recordings take 1.0 s up to ten, 1.6 s up to twenty and 2.4 s after that
    const needs = (n) => (n <= 10 ? 1050 : n <= 20 ? 1600 : 2400),
      when = (n) => (at += needs(n)) - needs(n);
    list.forEach((el, i) =>
      later(() => {
        el.classList.add('lit');
        el.insertAdjacentHTML('beforeend', `<i>${from + i + 1}</i>`);
        ding(i % 10, 0, 0.06);
        speak(String(from + i + 1));
        later(() => el.classList.remove('lit'), 380);
      }, when(from + i + 1)),
    );
  }
  function showWay() {
    const q = (s) => [...root.querySelectorAll(s)];
    if (S.sides) q('.o').forEach((o) => [...o.querySelectorAll('.th')].forEach((el, i) => el.insertAdjacentHTML('beforeend', `<i>${i + 1}</i>`)));
    else if (task.skill === 'give') count(q('.th.in'));
    else if (S.line) q('.show .th').slice(0, -1).forEach((el, i) => later(() => (el.classList.add('lit'), ding(S.line[i] * 3, 0, 0.06), later(() => el.classList.remove('lit'), 300)), 300 + i * 420));
    else if (S.rows || S.op || S.groups) count(q('.show .th:not(.out)'));
    else if (task.skill === 'more') task.options.forEach((v, i) => later(() => speak(String(v)), i * 2400)); // one after the other: each number has its own recording
    else speak(text);
  }
  function end(v) {
    if (over) return;
    over = true;
    timers.forEach(clearTimeout);
    hush();
    window.removeEventListener('resize', fit);
    setTimeout(F.end, 60);
    done(v);
  }
  function good(b) {
    busy = true;
    timers.forEach(clearTimeout);
    timers.clear();
    if (b) b.classList.add('yes');
    root.querySelector('.fr').classList.add('glad');
    [4, 6, 9].forEach((n, i) => ding(n, i * 0.09));
    speak(cheer(task));
    later(() => end(misses), 1500);
  }
  function miss(b) {
    misses++;
    busy = true;
    timers.forEach(clearTimeout);
    timers.clear();
    if (b) b.classList.add('no');
    ding(1, 0, 0.06);
    later(() => {
      busy = false;
      if (task.skill !== 'give') draw();
      else {
        root.querySelectorAll('.th i').forEach((i) => i.remove());
        const p = root.querySelector('.top p');
        if (!p.querySelector('.cue')) p.insertAdjacentHTML('beforeend', `<span class="cue">${cue(task)}</span>`);
      }
      if (task.skill === 'give' && misses > 2) {
        // together: the friend lays the right number out, the child only says ready
        root.querySelectorAll('.show .th').forEach((el, i) => el.setAttribute('aria-pressed', el.classList.toggle('in', i < task.answer)));
      }
      showWay();
    }, 380);
  }
  onTap(root, (b) => {
    if (over) return;
    if ('close' in b.dataset) return end(null);
    if ('again' in b.dataset) return ding(3), speak(text);
    if (busy) return;
    if (b.classList.contains('th')) {
      // a hint that is still counting ends: the numbers would be the old ones
      timers.forEach(clearTimeout);
      timers.clear();
      root.querySelectorAll('.th i').forEach((i) => i.remove());
      root.querySelectorAll('.th.lit').forEach((i) => i.classList.remove('lit'));
      b.setAttribute('aria-pressed', b.classList.toggle('in'));
      const n = root.querySelectorAll('.th.in').length;
      ding(n % 10);
      if (n) speak(String(n));
      return;
    }
    if ('ready' in b.dataset) return judge(task, root.querySelectorAll('.th.in').length) ? good(b) : miss(b);
    if (b.dataset.i) judge(task, task.options[+b.dataset.i]) ? good(b) : miss(b);
  });
  window.addEventListener('resize', fit);
  draw();
  later(() => speak(text), 350);
  const close = () => end(null);
  return { close, task, root };
}

/** The star beside the picture of the place (hints.js): there until it has told about this world, then it goes by itself; the switch behind the gear keeps it or puts it away. */
export const starOn = (world) => {
  try {
    const set = localStorage.getItem('play-star'),
      seen = (localStorage.getItem('hint-seen') || '').split(' '); // '1' is from builds up to 15: it was used
    return set ? set === 'on' : !seen.includes('1') && !seen.includes(world);
  } catch (e) {
    return true;
  }
};
/** For the grown-ups' page of every world. */
export function learnPart() {
  const s = getLearn(),
    o = { age: s.age, every: s.age ? s.every : 0 }, // without an age no task comes
    pick = (name, v, now, label) => `<label class="chk" style="display:inline-flex;margin-right:14px"><input type="radio" name="${name}" value="${v}" ${v === now ? 'checked' : ''}>${label}</label>`;
  return `<h3>${tr('Little tasks')}</h3><p>${tr('Now and then a friend asks something: counting, shapes, patterns. Playing goes on without an answer.')}</p>
    <div data-learn>${[['a', '3–4'], ['b', '5–6'], ['c', '7–8']].map(([v, l]) => pick('ln-age', v, o.age, l)).join('')}</div>
    <div data-learn>${[[0, tr('Off')], [5, tr('Every 5 minutes')], [10, tr('Every 10 minutes')]].map(([v, l]) => pick('ln-every', v, o.every, l)).join('')}</div><p>${tr('The voices were made with AI.')}</p>
    <div data-star><label class="chk"><input type="checkbox" data-star9 ${document.documentElement.classList.contains('nostar9') ? '' : 'checked'}>${tr('Helper star: says what every button does')}</label></div>`;
}
export function learnWire(card) {
  if (!card) return;
  const star = card.querySelector('[data-star9]');
  if (star)
    star.onchange = () => {
      try {
        localStorage.setItem('play-star', star.checked ? 'on' : 'off');
      } catch (e) {
        /* nothing can be kept here: for this time only */
      }
      document.documentElement.classList.toggle('nostar9', !star.checked);
    };
  for (const r of card.querySelectorAll('[data-learn] input'))
    r.onchange = () => {
      const o = setLearn(r.name === 'ln-age' ? { age: r.value, asked: true } : { every: +r.value, ...(+r.value && !getLearn().age ? { age: 'b', asked: true } : {}) });
      for (const q of card.querySelectorAll('[data-learn] input')) q.checked = q.value === (q.name === 'ln-age' ? o.age : String(o.age ? o.every : 0));
      window.dispatchEvent(new Event('learn-changed'));
    };
}
