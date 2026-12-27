// The card for grown-ups: a sum as the gate, asked every time, then the page where worlds are unlocked. Prices and answers come from shop.js.
//   openShop(host, { shop, world, notch, pic(world), name(world), ding, bought(world), done() }) -> { close(), root }
//     world   the locked world that was tapped; null when it comes from behind the gear, then all worlds are rows
//     kept(world)  something was made there before it was locked: then the card says that nothing is lost
//     bought  that world has been unlocked and its small joy is over: the card is gone, open the world
//     done    the card was left; whatever lay below is there as it was
import { FOR_SALE, makeSum, ALL } from './shop.js';
import { swallow, deaf } from './tap.js';
import { t as tr } from './words.js';

const INK = '#1b2a63',
  ABOUT = { garden: 'Draw plants and animals, and watch them grow and play.', wild: 'Paint an egg, draw who is inside, and go on a journey together.', dress: 'Draw clothes, put them on and act in your own play.' };
const svg = (p, box = '0 0 48 48') => `<svg aria-hidden="true" viewBox="${box}" width="100%" height="100%" fill="none" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
export const PADLOCK = svg(`<path d="M15 22v-6a9 9 0 0 1 18 0v6" stroke="${INK}" stroke-width="5"/><rect x="9" y="21" width="30" height="22" rx="6" fill="#ffc83a" stroke="${INK}" stroke-width="3"/><circle cx="24" cy="30" r="3" fill="${INK}"/><path d="M24 31v5" stroke="${INK}" stroke-width="3.4"/>`);
// a big person and a small one hand in hand: get a grown-up
const ADULT = svg(`<circle cx="18" cy="10" r="6.5" fill="${INK}"/><path d="M18 19c-6 0-9 4-9 9v6h4v11h10V34h4v-6c0-5-3-9-9-9z" fill="${INK}"/><circle cx="37" cy="25" r="4.600" fill="#ff8a1f"/><path d="M37 31c-4 0-6 2.500-6 6v3h2.500v5h7v-5H43v-3c0-3.500-2-6-6-6z" fill="#ff8a1f"/><path d="M26 30l6 5" stroke="${INK}" stroke-width="3.400"/>`);
const BACK = svg(`<path d="M29 9L14 24l15 15" stroke="${INK}" stroke-width="6"/>`),
  RUB = svg(`<path d="M16 11h25v26H16L5 24z" fill="#e8ecf7" stroke="${INK}" stroke-width="3"/><path d="M23 19l10 10M33 19L23 29" stroke="${INK}" stroke-width="4"/>`),
  TICK = svg('<path d="M9 25l10 11L39 13" stroke="#fff" stroke-width="6"/>');

const SLOW = (typeof window !== 'undefined' && window.SHOP_SLOW) || 30000;
const CSS = `.gs{position:absolute;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:rgba(16,26,74,.55);touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;font:500 17px/1.35 ui-rounded,-apple-system,system-ui,sans-serif;color:${INK};outline:none}
.gs *{box-sizing:border-box}.gs svg,.gs img{display:block;pointer-events:none}.gs p{margin:0;text-wrap:balance}
.gs button{font:inherit;color:inherit;border:0;margin:0;padding:0;background:none;cursor:pointer;touch-action:manipulation}
.gs button:active{transform:scale(.96)}.gs :focus-visible{outline:4px solid #2b78f0;outline-offset:3px}.gs button[disabled]{opacity:.45;cursor:default;transform:none}
.gs .sheet{display:flex;flex-direction:column;gap:12px;width:min(100%,520px);max-height:100%;background:#fff8e8;border-radius:34px;padding:14px;animation:gs-in .25s ease-out both}
.gs.wide .sheet{width:min(100%,800px)}.gs.big .sheet{padding:22px;gap:20px}.gs.low .sheet,.gs.tiny .sheet{padding:10px;gap:8px;border-radius:28px}
.gs .top{flex:none;display:flex;align-items:center;gap:10px}.gs .top h2{margin:0;flex:1;font-size:23px;font-weight:800;line-height:1.15;text-align:center}
.gs .r{flex:none;width:68px;height:68px;border-radius:50%;background:#fff;padding:14px;box-shadow:0 3px 0 #d9cfb4}.gs .who{flex:none;width:68px;height:52px;padding:0 8px}
.gs.low .r{width:58px;height:58px}.gs.low .who{height:46px}
.gs .mid{min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;display:flex;flex-direction:column;gap:12px;padding:4px}
.gs.wide .mid{flex-direction:row;gap:22px;align-items:safe center}.gs.wide .mid>*{flex:1 1 0;min-width:0}.gs.wide .mid>.solo{flex:0 1 520px;margin:0 auto}.gs.tiny .mid{gap:7px}
.gs .pic{position:relative;flex:none;border-radius:22px;overflow:hidden;background:#fff}.gs .pic>*{width:100%;height:100%;object-fit:cover}
.gs .pic .lk{position:absolute;right:6px;top:6px;width:42px;height:42px;padding:6px;border-radius:50%;background:#fff}
.gs .one .lk{width:32px;height:32px;padding:4px;right:4px;top:4px}
.gs .ask{display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center}.gs .ask .pic{width:min(100%,230px);height:clamp(76px,17vh,190px)}.gs.low .ask .pic{height:104px}.gs.big .ask .pic{width:min(100%,300px)}
.gs .sum{display:flex;align-items:center;gap:10px;font-size:34px;font-weight:800;line-height:1;white-space:nowrap}.gs .sum output{min-width:96px;height:52px;border-radius:14px;background:#fff;box-shadow:inset 0 0 0 3px #b9c2df;padding:0 10px;font:inherit;display:flex;align-items:center;justify-content:center}
.gs .hm{min-height:1.35em;font-size:16px}.gs.tiny .ask{gap:6px}.gs.tiny .ask .pic{height:74px}.gs.tiny .sum{font-size:30px}.gs.tiny .sum output{height:44px}
.gs .pad{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%;max-width:330px;margin:0 auto}.gs .pad button{height:56px;border-radius:18px;background:#fff;box-shadow:0 3px 0 #d9cfb4;font-size:27px;font-weight:700;display:flex;align-items:center;justify-content:center}
.gs.tiny .pad button{height:50px}.gs.big .pad button{height:68px}.gs .pad svg{width:34px;height:34px}.gs .pad .go{background:#1d4fb8}
.gs .one{display:flex;flex-direction:column;gap:10px}.gs .one .h{display:flex;gap:14px;align-items:center}.gs .one .pic{width:clamp(96px,30%,170px);aspect-ratio:1}.gs.tiny .one .pic{width:74px}.gs.big .one .pic{width:170px}
.gs h3{margin:0;font-size:21px;font-weight:800;line-height:1.2}.gs .one .h p{margin-top:5px;font-size:16px}.gs .once{font-size:15px;text-align:center}
.gs .buy{min-height:58px;width:100%;border-radius:29px;background:#1d4fb8;color:#fff;font-size:20px;font-weight:700;padding:8px 18px}.gs .buy.yes{background:#23833f;opacity:1}.gs.tiny .buy{min-height:52px}
.gs .note{padding:10px 14px;border-radius:16px;background:#fff1cf;text-align:center;font-size:16px}.gs .note:empty{display:none}
.gs .more{display:flex;flex-direction:column;gap:8px}.gs.low.wide .mid>.solo{flex-basis:740px}.gs.low.wide .solo>.more:first-child{display:grid;grid-template-columns:1fr 1fr}.gs.low.wide .solo>.more:first-child>:not(.row){grid-column:1/-1}.gs .more h4{margin:2px 0 0;font-size:16px;font-weight:700}
.gs .row{display:flex;align-items:center;gap:10px;background:#fff;border-radius:18px;padding:7px}.gs .row .pic{width:52px;height:52px;border-radius:13px}.gs .row b{flex:1;min-width:0;font-size:16px;font-weight:700;line-height:1.2}.gs.tiny .row{padding:2px 6px}.gs.tiny .row .pic{width:42px;height:42px}.gs.tiny .more{gap:5px}.gs.low .row{padding:5px 7px}.gs.low .row .pic{width:48px;height:48px}
.gs .row button{flex:none;min-height:46px;min-width:84px;padding:4px 14px;border-radius:23px;background:#e3e9fa;font-weight:700;font-size:16px}.gs.tiny .row button{min-height:44px}.gs .row .ok{flex:none;width:44px;height:44px;border-radius:50%;background:#23833f;padding:9px}
.gs .soft{display:flex;flex-wrap:wrap;gap:4px 8px;justify-content:center}.gs .soft button,.gs .again{min-height:46px;padding:4px 12px;font-size:16px;font-weight:600;color:#1d4fb8;text-decoration:underline;text-underline-offset:4px}.gs.tiny .soft{gap:0 8px}.gs.tiny .soft button{min-height:44px;font-size:14px;padding:4px 2px}
/* a small screen with something to say: the sentence about the world makes room */
.gs.tiny:has(.note:not(:empty)) :is(.one .h p,.more h4){display:none}.gs.low:has(.note:not(:empty)) .one .h p{font-size:14px;margin-top:2px;line-height:1.25}.gs.low:has(.note:not(:empty)) .one .pic{width:80px}.gs.tiny .one .lk{width:26px;height:26px;padding:3px;right:2px;top:2px}.gs.tiny:has(.note:not(:empty)) .one .pic{width:60px}.gs.tiny .note{padding:6px 10px;font-size:15px}.gs.tiny .one,.gs.low .one{gap:6px}.gs.low .note{padding:6px 12px}.gs.low .one .pic{width:96px}.gs.low .more{gap:5px}.gs.low .again{min-height:44px;padding:0 12px}
.gs .glad{animation:gs-hop .5s ease-in-out 2}.gs .no{animation:gs-no .35s}
@keyframes gs-in{from{opacity:0;transform:scale(.94)}}@keyframes gs-hop{50%{transform:translateY(-12px) scale(1.04)}}@keyframes gs-no{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
@media (prefers-reduced-motion:reduce){.gs *{animation:none!important}}`;

export function openShop(host, { shop, world = null, notch = [0, 0, 0, 0], pic, name, kept = () => false, ding = () => {}, bought, done }) {
  if (!document.getElementById('gs-css')) {
    const s = document.createElement('style');
    s.id = 'gs-css';
    s.textContent = CSS;
    document.head.append(s);
  }
  const root = document.createElement('div'),
    was = document.activeElement,
    born = performance.now(),
    timers = new Set(),
    asked = new Set(); // bought in here and now waiting for approval: not offered again before the next visit
  let over = false,
    view = 'gate',
    sum = makeSum(),
    typed = '',
    wrong = 0,
    price = 'load', // load | ready | none
    busy = '', // what the App Store is doing for us now
    note = '',
    turn = 0, // which question to the App Store is the newest
    open = 0, // how many of them have no answer yet
    glad = false;
  root.className = 'gs';
  root.tabIndex = -1;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', tr('For grown-ups'));
  root.style.padding = notch.map((v) => Math.max(10, v) + 'px').join(' ');
  root.innerHTML = `<section class="sheet"><div class="top"><button class="r" data-do="leave" aria-label="${tr('Back')}">${BACK}</button><h2>${tr('For grown-ups')}</h2><span class="who">${ADULT}</span></div><div class="mid"></div></section>`;
  const mid = root.querySelector('.mid'),
    later = (f, ms) => {
      const t = setTimeout(() => (timers.delete(t), over || f()), ms);
      timers.add(t);
    };
  const picture = (w, lock) => `<div class="pic">${pic(w)}${lock ? `<span class="lk">${PADLOCK}</span>` : ''}</div>`;

  function gate() {
    mid.innerHTML = `<div class="ask">${world ? picture(world, true) : ''}<p>${tr('To go on, please solve this:')}</p><div class="sum"><span>${sum.a} × ${sum.b} =</span><output aria-label="${tr('Your answer')}">${typed}</output></div><p class="hm" role="status">${note}</p></div>
      <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-n="${n}">${n}</button>`).join('')}<button data-do="rub" aria-label="${tr('Delete the last number')}">${RUB}</button><button data-n="0">0</button><button class="go" data-do="solve" aria-label="${tr('Ready')}">${TICK}</button></div>`;
  }
  const cost = (w) => (price === 'ready' ? shop.price(w) : '');
  function headline(w) {
    const p = cost(w),
      open = !shop.locked(w),
      wait = shop.pending(w);
    return `<div class="one"><div class="h${glad ? ' glad' : ''}">${picture(w, !open)}<div><h3>${name(w)}</h3><p>${kept(w) && !open ? tr('Everything made here is safe. It is there again as soon as the world is open.') : tr(ABOUT[w])}</p></div></div>${
      open
        ? `<button class="buy yes" data-do="enter">${tr('Unlocked')}</button>`
        : (wait ? `<p class="note" data-wait>${tr('Waiting for approval. The world opens as soon as it is allowed.')}</p>` : '') +
          (wait && asked.has(w)
            ? ''
            : `<p class="once">${tr('One-time purchase, no subscription')}</p>` +
              (p || price === 'load'
                ? `<button class="buy" data-buy="${w}" ${busy || !p ? 'disabled' : ''}>${busy === w ? tr('One moment…') : p ? `${tr('Unlock')} · ${p}` : tr('Asking for the price…')}</button>`
                : offline()))
    }</div>`;
  }
  const offline = () => `<div class="note" data-offline>${tr('The App Store cannot be reached right now.')}<br><button class="again" data-do="again" ${busy ? 'disabled' : ''}>${tr('Try again')}</button></div>`;
  function row(w) {
    const p = cost(w),
      open = !shop.locked(w),
      wait = shop.pending(w) && asked.has(w);
    return `<div class="row" data-row="${w}">${picture(w)}<b>${name(w)}${wait ? `<br><small>${tr('Waiting for approval. The world opens as soon as it is allowed.')}</small>` : ''}</b>${
      open
        ? `<span class="ok" role="img" aria-label="${tr('Unlocked')}">${TICK}</span>`
        : wait || !p
          ? ''
          : `<button data-buy="${w}" ${busy ? 'disabled' : ''} aria-label="${name(w)}: ${tr('Unlock')} · ${p}">${busy === w ? '…' : p}</button>`
    }</div>`;
  }
  /** All of them at once. Only while none is open: nobody pays twice for a world. */
  function together() {
    const p = cost(ALL);
    if (world || !p || !FOR_SALE.every((w) => shop.locked(w) && !shop.pending(w))) return '';
    return `<div class="row" data-row="${ALL}"><b>${tr('All three worlds')}</b><button data-buy="${ALL}" ${busy ? 'disabled' : ''} aria-label="${tr('All three worlds')}: ${tr('Unlock')} · ${p}">${busy === ALL ? '…' : p}</button></div>`;
  }
  const seen = new Set(FOR_SALE.filter((w) => w !== world && shop.locked(w))); // what was locked when the card came: a world bought here stays, with a tick
  function page() {
    const rows = FOR_SALE.filter((w) => (world ? seen.has(w) && (price !== 'none' || !shop.locked(w)) : true)), // without a price there is nothing to offer
      any = FOR_SALE.some((w) => shop.locked(w)),
      off = price === 'none' && !world && any ? offline() : '',
      list = rows.length ? `<div class="more">${world ? `<h4>${tr('More worlds')}</h4>` : any ? `<p class="once">${tr('One-time purchase, no subscription')}</p>` : `<p class="once">${tr('All worlds are unlocked.')}</p>`}${rows.map(row).join('')}${together()}${off}</div>` : '',
      end = `<p class="note" role="status">${note}</p><div class="soft"><button data-do="code" ${busy ? 'disabled' : ''}>${busy === 'code' ? tr('One moment…') : tr('I have a code')}</button><button data-do="restore" ${busy ? 'disabled' : ''}>${busy === 'restore' ? tr('One moment…') : tr('Restore purchases')}</button></div>`,
      at = document.activeElement && root.contains(document.activeElement) ? document.activeElement.dataset : null,
      y = mid.scrollTop;
    mid.innerHTML = world ? headline(world) + `<div class="more">${list}${end}</div>` : `<div class="more solo">${list}${end}</div>`;
    mid.scrollTop = y;
    // a page that is written anew keeps the place of the keyboard and of VoiceOver
    const same = at && (at.do ? root.querySelector(`[data-do="${at.do}"]`) : at.buy ? root.querySelector(`[data-buy="${at.buy}"]`) : null);
    if (same && !same.disabled) same.focus({ preventScroll: true });
    else if (!root.contains(document.activeElement)) root.focus({ preventScroll: true });
  }
  const draw = () => over || (view === 'gate' ? gate() : page());

  async function prices() {
    price = 'load';
    if (view === 'page') draw();
    price = (await shop.load()) ? 'ready' : 'none';
    if (view === 'page') draw();
  }
  /** The world that was tapped is open: a small joy, then into it. */
  function joy() {
    if (glad || over) return;
    glad = true;
    note = '';
    [4, 6, 9].forEach((n, i) => ding(n, i * 0.09));
    draw();
    later(() => end(true), 1500);
  }
  function news() {
    if (over) return;
    if (shop.free) return world ? end(true) : end(false); // here nothing is sold
    if (world && !shop.locked(world)) {
      if (view === 'page') joy();
      else end(true);
      return;
    }
    if (view === 'page') draw();
  }
  const SAY = {
    cancelled: 'The App Store ended this and nothing has changed. If that was not you, please try again.', // a sign-in the App Store refuses is told to the app as cancelled too, so silence would look broken
    failed: 'That did not work. Please try again later.',
    offline: 'The App Store cannot be reached right now.',
    off: 'Purchases are switched off on this device.',
    nothing: 'No purchases were found for this Apple account.',
    restored: 'Your purchases are back.',
  };
  async function deal(what, f, w) {
    if (busy || glad) return;
    busy = what;
    note = '';
    draw();
    const mine = ++turn,
      had = FOR_SALE.filter(shop.locked).length;
    open++;
    // no answer for long: the card can be used again, and a purchase that comes through later opens its world by itself (news)
    later(() => {
      if (busy !== what || mine !== turn) return;
      busy = '';
      note = tr('This is taking a while. If it goes through, the world opens by itself.');
      draw();
    }, SLOW);
    const r = await f();
    open--;
    if (over) return;
    if (mine !== turn) return news(); // something newer has been asked since
    busy = '';
    if (r === 'pending' && w) (w === ALL ? FOR_SALE : [w]).forEach((x) => asked.add(x));
    note = SAY[r] && !(r === 'cancelled' && FOR_SALE.filter(shop.locked).length !== had) ? tr(SAY[r]) : '';
    if (r === 'bought' && w !== world) [4, 6, 9].forEach((n, i) => ding(n, i * 0.09));
    if (world && !shop.locked(world)) return joy();
    draw();
  }
  function solve() {
    if (!typed) return;
    if (+typed === sum.answer) {
      view = 'page';
      note = '';
      root.dataset.view = 'page';
      page();
      root.focus({ preventScroll: true });
      return;
    }
    ding(1, 0, 0.06);
    if (++wrong >= 3) return end(false);
    sum = makeSum(sum.id);
    typed = '';
    note = tr('That was not right. Here is a new one.');
    draw();
    mid.querySelector('.sum').classList.add('no');
  }
  function type(n) {
    note = '';
    typed = n < 0 ? typed.slice(0, -1) : (typed + n).slice(0, 4);
    mid.querySelector('output').textContent = typed;
    mid.querySelector('.hm').textContent = '';
  }
  function act(b) {
    if (over || b.disabled) return;
    const d = b.dataset;
    if (d.do === 'leave') return end(false);
    if (view === 'gate') {
      if (d.n) type(d.n);
      else if (d.do === 'rub') type(-1);
      else if (d.do === 'solve') solve();
      return;
    }
    if (d.buy) deal(d.buy, () => shop.buy(d.buy), d.buy);
    else if (d.do === 'code') deal('code', shop.code);
    else if (d.do === 'restore') deal('restore', shop.restore);
    else if (d.do === 'again') prices();
    else if (d.do === 'enter') end(true);
  }

  // nothing below hears a finger, a key or VoiceOver while the card is there
  const under = [...host.children].filter((e) => !e.inert);
  under.forEach((e) => (e.inert = true));
  const key = (e) => {
    e.stopImmediatePropagation(); // the door below listens for Escape as well
    if (e.key === 'Escape') return end(false);
    if (view !== 'gate') return;
    if (/^[0-9]$/.test(e.key)) type(e.key);
    else if (e.key === 'Backspace') type(-1);
    else if (e.key === 'Enter' && !(document.activeElement && document.activeElement.closest('.gs button'))) solve();
  };
  window.addEventListener('keydown', key, true);
  const size = () => {
    const W = host.clientWidth,
      H = host.clientHeight,
      c = root.classList;
    c.toggle('wide', W > H && H < 760);
    c.toggle('low', H < 480);
    c.toggle('tiny', W < 380 && H < 700);
    c.toggle('big', W >= 600 && H >= 760);
  };
  const ro = new ResizeObserver(size);
  let from = null,
    at = 0;
  root.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    from = { b: e.target.closest('button'), beside: e.target === root, x: e.clientX, y: e.clientY };
  });
  root.addEventListener('pointerup', (e) => {
    e.stopPropagation();
    const f = from;
    from = null;
    if (!f || performance.now() - born < 250) return;
    if (f.beside && Math.hypot(e.clientX - f.x, e.clientY - f.y) < 24) return leaveAt(e);
    if (!f.b || !root.contains(f.b)) return;
    const r = f.b.getBoundingClientRect(),
      m = 20;
    if (e.clientX < r.left - m || e.clientX > r.right + m || e.clientY < r.top - m || e.clientY > r.bottom + m) return;
    at = performance.now();
    if (f.b.dataset.do === 'leave') leaveAt(e);
    else act(f.b);
    if (over) swallow(), deaf(e.clientX, e.clientY);
  });
  function leaveAt(e) {
    swallow(); // the click of this finger still comes, and the card is gone by then
    deaf(e.clientX, e.clientY);
    end(false);
  }
  root.addEventListener('pointercancel', (e) => (e.stopPropagation(), (from = null))); // the finger scrolls
  root.addEventListener('pointermove', (e) => e.stopPropagation());
  for (const k of ['contextmenu', 'dblclick', 'gesturestart', 'touchmove'])
    root.addEventListener(k, (e) => {
      e.stopPropagation();
      if (k !== 'touchmove' || !(e.target.closest('.mid') && mid.scrollHeight > mid.clientHeight + 1)) e.preventDefault();
    }, { passive: false });
  root.addEventListener('click', (e) => {
    e.stopPropagation();
    const b = e.target.closest('button');
    if (b && performance.now() - at > 600) act(b); // keyboard and VoiceOver
  });
  const quit = shop.watch(news);
  const away = () => document.hidden && !open && end(false); // a phone that was put away asks the sum again, but nobody is thrown out while paying
  document.addEventListener('visibilitychange', away);
  /** Takes the card away without telling anybody. */
  function close() {
    if (over) return false;
    over = true;
    timers.forEach(clearTimeout);
    quit();
    document.removeEventListener('visibilitychange', away);
    ro.disconnect();
    window.removeEventListener('keydown', key, true);
    under.forEach((e) => (e.inert = false));
    root.remove();
    if (was && was.isConnected && was.focus) was.focus({ preventScroll: true });
    return true;
  }
  function end(open) {
    if (!close()) return;
    if (open && world) bought(world);
    else done();
  }
  host.append(root);
  size();
  ro.observe(host);
  root.dataset.view = 'gate';
  draw();
  root.focus({ preventScroll: true });
  prices(); // so that they are there when the sum is solved
  return { close, root };
}

/** For the grown-ups' page behind the gear of every world. */
export const shopPart = () => `<div data-shop style="display:flex;flex-direction:column;gap:14px;align-items:flex-start"><h3>${tr('Worlds')}</h3><p>${tr('Christmas is free. Here you can unlock other worlds, use a code or restore purchases.')}</p><button type="button" class="ok x" data-shop-open>${tr('Manage worlds')}</button></div>`;
