// The door: which world to play in. Four big living pictures, and under Christmas its four places. One tap changes, no reading needed.
//
//   const door = openDoor(host, { worlds, current, pick, close, notch });
//     worlds   [{ id, name, icon(size), places? }]. If icon(size) gives an <img ...> (a rendered picture), it fills the card; otherwise the
//              living picture drawn in this file is shown.
//     current  'garden', or { world: 'xmas', place: 'night' }: where the child is now (golden frame)
//     pick     (id, place) => {}   place only for a world that has places. Tapping where the child already is only closes the door.
//     fly      true: the tapped picture opens over the whole screen; it is door.flying when pick is called, and whoever opened the door ends it
//     locked   (id) => bool, ask(id): a locked world wears a small padlock; tapped, it wobbles and ask is called, the door stays (shop-ui.js)
//     close    () => {}            also after a tap beside the pictures or Escape
//     notch    optional { top, right, bottom, left } in px; without it the safe area of the page is measured
//   door.locks() after a world was locked or unlocked; door.go(id) as if its picture were tapped.
//   door.close() takes it away without calling anybody; door.resize() is only needed if the host changes without the window doing so.
import { swallow, deaf } from './tap.js';
import { PIC, NAME } from './ui.js';
import { t as tr } from './words.js';
import { PADLOCK } from './shop-ui.js';

// A rendered photo of a world, if there is one in this folder when the page is built. esbuild leaves out a require() that finds nothing, because it stands in a try.
/* global require */
const PHOTO = {};
try { PHOTO.xmas = require('./th-xmas.jpg'); } catch (e) { /* the picture of the place */ }
try { PHOTO.garden = require('./th-garden.jpg'); } catch (e) { /* the drawn picture below */ }
try { PHOTO.wild = require('./th-wild.jpg'); } catch (e) { /* the same */ }
try { PHOTO.dress = require('./th-dress.jpg'); } catch (e) { /* the same */ }
const photo = (url) => `<img alt="" draggable="false" src="${url}">`;
/** The big picture of a world: its photo, or the drawn one. */
export const pic = (world, place = 'room') => (world === 'xmas' ? photo(typeof PHOTO.xmas === 'string' ? PHOTO.xmas : PIC[place] || PIC.room) : typeof PHOTO[world] === 'string' ? photo(PHOTO[world]) : ART[world] || '');

export const XMAS_PLACES = Object.keys(PIC).map((id) => ({ id, name: NAME[id], pic: PIC[id] }));
const ORDER = ['xmas', 'garden', 'wild', 'dress'];
const NAMES = { xmas: 'Christmas', garden: 'Garden with animals', wild: 'Dinosaurs and unicorns', dress: 'Dress-up' };
const RING = { xmas: '#e5404c', garden: '#3fae5a', wild: '#8a5be0', dress: '#f0669f' };

const CSS = `.dr{position:absolute;inset:0;z-index:40;background:radial-gradient(circle at 50% 35%,#2f4a9e,#101a4a 75%);touch-action:none;
user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;overflow:hidden}
.dr *{box-sizing:border-box}
.dr button{position:absolute;margin:0;padding:0;border:0;cursor:pointer;overflow:hidden;background:#fff;touch-action:none}
.dr button>*{pointer-events:none}
.dr button:active{transform:scale(.96)}
.dr :focus-visible{outline:5px solid #6fb7ff;outline-offset:3px}
.dr .w{border-radius:30px;border:7px solid var(--c);box-shadow:0 8px 26px rgba(4,8,40,.45);animation:dr-in .38s cubic-bezier(.2,1.3,.5,1) both}
.dr .w>*{display:block;width:100%;height:100%;object-fit:cover;border-radius:22px}
.dr .w[data-world=garden]>*{object-position:50% 85%}.dr .w[data-world=wild]>*{object-position:50% 58%}.dr .w[data-world=xmas]>*{object-position:50% 12%}
.dr .w>.lk{position:absolute;right:5px;top:5px;width:clamp(36px,11vmin,54px);height:clamp(36px,11vmin,54px);padding:5px;border-radius:50%;background:#fff;box-shadow:0 2px 8px rgba(4,8,40,.35)}
.dr .tab{position:absolute;background:var(--c);border-radius:26px}
.dr .p{border-radius:19px;border:4px solid #fff}
.dr .p img{display:block;width:100%;height:100%;object-fit:cover;border-radius:14px}
.dr .now{border-color:#ffd23d;box-shadow:0 0 0 5px #ffd23d,0 0 34px 8px rgba(255,214,61,.55)}
.dr .p.now{box-shadow:0 0 0 4px #ffd23d}
.dr .x{border-radius:50%;background:rgba(255,255,255,.95);display:flex;align-items:center;justify-content:center}
.dr-g{transform-box:fill-box}
@keyframes dr-in{from{opacity:0;transform:scale(.86)}}
@keyframes dr-sway{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}
@keyframes dr-hop{0%,62%,100%{transform:none}70%{transform:scale(1.05,.92)}80%{transform:translateY(-13px) scale(.97,1.05)}91%{transform:scale(1.05,.94)}}
@keyframes dr-nod{0%,55%,100%{transform:none}70%,85%{transform:rotate(-7deg)}}
@keyframes dr-rock{0%,60%,100%{transform:none}66%,78%{transform:rotate(-7deg)}72%,84%{transform:rotate(7deg)}}
@keyframes dr-turn{0%,100%{transform:scaleX(1)}50%{transform:scaleX(.9) rotate(2deg)}}
@keyframes dr-glow{50%{opacity:.35}}
.dr-sway{animation:dr-sway 3.4s ease-in-out infinite;transform-origin:50% 100%}
.dr-hop{animation:dr-hop 3.1s ease-in-out infinite;transform-origin:50% 100%}
.dr-nod{animation:dr-nod 3.7s ease-in-out infinite;transform-origin:20% 90%}
.dr-rock{animation:dr-rock 3.3s ease-in-out infinite;transform-origin:50% 100%}
.dr-turn{animation:dr-turn 2.6s ease-in-out infinite;transform-origin:50% 100%}
.dr-glow{animation:dr-glow 2.2s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.dr *{animation:none!important}}
.dr-fly{position:absolute;inset:0;z-index:41;overflow:hidden;touch-action:none;transition:opacity .24s}
.dr-fly>div{position:absolute;overflow:hidden;will-change:transform}
.dr-fly>div>*{display:block;width:100%;height:100%;object-fit:cover}`;

/** The picture that was tapped opens and fills the screen: the answer to the tap, and something to look at while the place behind it is made. It moves by
 *  itself (only `transform`), so it goes on while the page is busy. through(): touches reach what lies below. end(): it fades away. */
function flyFrom(host, b) {
  const o = host.getBoundingClientRect(), r = b.getBoundingClientRect(), root = document.createElement('div'), card = document.createElement('div'), W = o.width, H = o.height; root.className = 'dr-fly'; root.append(card);
  card.style.cssText = `left:${r.left - o.left}px;top:${r.top - o.top}px;width:${r.width}px;height:${r.height}px;border-radius:22px`; card.innerHTML = b.innerHTML; host.append(root);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, k = Math.max(W / r.width, H / r.height) * 1.02, to = (q) => `translate(${W / 2 - (r.left - o.left + r.width / 2)}px,${H / 2 - (r.top - o.top + r.height / 2)}px) scale(${q})`;
  if (card.animate) { if (still) card.style.transform = to(k); else { card.animate([{ transform: 'none' }, { transform: to(k) }], { duration: 300, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' }); card.animate([{ transform: to(k) }, { transform: to(k * 1.12) }], { delay: 300, duration: 5000, easing: 'ease-out', fill: 'forwards' }); } } else card.style.transform = to(k);
  let over = false; return { root, through: () => { root.style.pointerEvents = 'none'; }, end: () => { if (over) return; over = true; root.style.pointerEvents = 'none'; root.style.opacity = 0; setTimeout(() => root.remove(), 260); }, drop: () => { over = true; root.remove(); } };
}

const svg9 = (inner) => '<svg aria-hidden="true" viewBox="7 7 186 186" width="100%" height="100%" style="overflow:visible"'
  + ` fill="none" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
const g = (cls, inner, more = '') => `<g class="dr-g ${cls}" ${more}>${inner}</g>`;
const eyes = (x, y, d, r = 3.4) => [x, x + d].map((a) => `<circle cx="${a}" cy="${y}" r="${r}" fill="#2a1a3a"/><circle cx="${a - r * .3}" cy="${y - r * .35}" r="${r * .36}" fill="#fff"/>`).join('');
const apple = (x, y) => `<circle cx="${x}" cy="${y}" r="8" fill="#ef3d47"/><path d="M${x} ${y - 7}c0-3 1-4 3-5" stroke="#7a4a24" stroke-width="2"/><circle cx="${x - 2.6}" cy="${y - 2.6}" r="2" fill="#fff" opacity=".7"/>`;
const petals = (x, y, c) => Array.from({ length: 6 }, (_, i) => {
  const a = i * Math.PI / 3; return `<circle cx="${(x + Math.cos(a) * 9).toFixed(1)}" cy="${(y + Math.sin(a) * 9).toFixed(1)}" r="6.4" fill="${c}"/>`; }).join('') + `<circle cx="${x}" cy="${y}" r="6" fill="#ffd23d"/>`;

const GARDEN = svg9('<rect x="-100" y="-100" width="400" height="400" fill="#9fdcff"/><circle cx="160" cy="38" r="19" fill="#ffd94a"/><circle cx="160" cy="38" r="28" fill="#ffd94a" opacity=".3"/>'
  + '<path d="M-100 132c60-34 120-26 200-8s140 4 200-10v190h-400z" fill="#8fd36a"/><path d="M-100 158c70-16 130-14 200-2s130 2 200-6v150h-400z" fill="#6cc24f"/>'
  + g('dr-sway', '<path d="M66 162c3-20 4-46 1-76h17c-2 30-1 56 4 76z" fill="#9a6236"/><path d="M76 24c18-8 36 4 36 20 16 6 18 30 2 38-6 16-28 18-39 9-14 8-34 2-38-13-15-8-12-32 4-36 1-16 18-26 35-18z" fill="#3aa655"/>'
    + '<path d="M54 46c5-9 14-13 23-11" stroke="#7bd08a" stroke-width="5"/>' + apple(58, 66) + apple(82, 52) + apple(98, 72) + apple(74, 82))
  + g('dr-hop', '<ellipse cx="139" cy="149" rx="25" ry="23" fill="#fff4e6"/><path d="M127 108c-9-18-9-37-1-39 8-1 12 18 11 36zM147 105c1-19 8-37 16-34 7 3 3 23-8 38z" fill="#fff4e6"/><path d="M129 101c-4-11-4-21-1-23 4 0 5 11 5 21zM151 100c1-11 5-20 8-19 3 2 0 12-5 20z" fill="#ffb3c4"/>'
    + '<circle cx="141" cy="120" r="22" fill="#fff4e6"/>' + eyes(133, 118, 16, 3.6) + '<path d="M138.500 126h5l-2.500 3.200z" fill="#f27d95"/><path d="M136 131c2 2.600 4 2.600 5 0 1 2.600 3 2.600 5 0" stroke="#6b4a52" stroke-width="1.800"/><circle cx="126" cy="127" r="4" fill="#ffc4cf"/><circle cx="156" cy="127" r="4" fill="#ffc4cf"/><ellipse cx="128" cy="169" rx="10" ry="6" fill="#ffe9d2"/><ellipse cx="150" cy="169" rx="10" ry="6" fill="#ffe9d2"/>')
  + g('dr-sway', '<path d="M34 186c-1-14 0-24 2-34" stroke="#2f8f45" stroke-width="4"/><path d="M35 172c-9 0-13-4-15-10 8-1 13 3 15 10z" fill="#2f8f45"/>' + petals(37, 146, '#ff7fbf'), 'style="animation-delay:-1.2s"')
  + g('dr-sway', '<path d="M180 190c0-12-1-18-3-26" stroke="#2f8f45" stroke-width="4"/>' + petals(176, 158, '#ff9a3d'), 'style="animation-delay:-2s"'));

const bow = (r, c) => `<path d="M${100 - r} 118a${r} ${r} 0 0 1 ${2 * r} 0" stroke="${c}" stroke-width="9"/>`;
const WILD = svg9('<rect x="-100" y="-100" width="400" height="400" fill="#ffd9b8"/><rect x="-100" y="-100" width="400" height="170" fill="#c9b6ff" opacity=".55"/>'
  + '<g opacity=".85">' + bow(92, '#ff7a86') + bow(83, '#ffb44d') + bow(74, '#ffe66b') + bow(65, '#7fdc92') + bow(56, '#6fbcff') + '</g>'
  + '<path d="M-100 128c70-22 140-20 200-6s140 6 200-4v190h-400z" fill="#79cf86"/><path d="M-100 160c70-12 140-10 200 0s140 0 200-4v150h-400z" fill="#56b871"/>'
  + g('dr-nod', '<path d="M22 164c-14-10-20-22-19-32 9 8 17 10 25 8 6-18 24-24 38-20 6-18 2-38 6-52 4-13 27-14 33-1 4 10-3 18-14 18-4 14-1 36-6 54-3 11-6 18-8 25z" fill="#37b6a3"/>'
    + '<path d="M30 134l4-14 9 9 5-15 9 11 7-14 7 8 1-18 7 4 0-16 5 1" fill="#ff8a3d" stroke="#ff8a3d" stroke-width="3"/><path d="M33 160v18h15v-14M62 162v17h15v-17" fill="#2b9c8b" stroke="#2b9c8b" stroke-width="4"/>'
    + eyes(87, 64, 11, 3.500) + '<path d="M88 76c4 4 9 3 12-1" stroke="#17665b" stroke-width="2.400"/><g fill="#86e0c8"><circle cx="44" cy="142" r="4.500"/><circle cx="60" cy="150" r="3.600"/><circle cx="74" cy="128" r="3.600"/></g>')
  + g('dr-hop', '<path d="M118 150v30h11v-18h22v18h11v-34z" fill="#efe6ff"/><path d="M178 132c14 2 16 18 9 32-7-6-13-14-13-24z" fill="#ff86c0"/><path d="M181 138c8 6 8 14 5 21" stroke="#ffd257" stroke-width="3.600"/>'
    + '<ellipse cx="146" cy="142" rx="34" ry="21" fill="#fff"/><path d="M112 140c-3-16-2-28 6-37l22 14-4 30z" fill="#fff"/><ellipse cx="118" cy="104" rx="21" ry="16" transform="rotate(-14 118 104)" fill="#fff"/><ellipse cx="103" cy="110" rx="9" ry="8" fill="#ffe1ec"/>'
    + '<path d="M118 88l-6-31 15 28z" fill="#ffc83a" stroke="#e39a14" stroke-width="1.600"/><path d="M116 77l7-3M114.500 68l4-2" stroke="#e39a14" stroke-width="2"/><path d="M128 87c12-3 21 8 18 18 9 4 11 15 5 23-6-3-10-6-11-12-7-1-11-7-10-13-5-4-5-11-2-16z" fill="#ff86c0"/>'
    + '<path d="M133 91c9 1 13 10 9 18 7 2 9 9 6 15" stroke="#7ec8ff" stroke-width="4"/><path d="M129 88l9-10 1 12z" fill="#fff"/>' + eyes(111, 101, 13, 3.400) + '<path d="M101 115c3 2.500 6 2.500 8 0" stroke="#a0607a" stroke-width="2"/>', 'style="animation-delay:-.9s"')
  + g('dr-rock', '<path d="M100 153c12 0 18 15 18 25a18 15 0 0 1-36 0c0-10 6-25 18-25z" fill="#fff3d6"/><path d="M84 170l6 5 6-6 6 6 6-6 6 6 3-3" stroke="#ff6f91" stroke-width="4"/><g fill="#6fbcff"><circle cx="93" cy="184" r="3"/><circle cx="105" cy="185" r="3"/><circle cx="100" cy="161" r="3"/></g>'));

const DRESS = svg9('<rect x="-100" y="-100" width="400" height="400" fill="#5a2c86"/><circle cx="100" cy="92" r="92" fill="#ffd9f0" opacity=".3"/><circle cx="100" cy="98" r="66" fill="#fff1fa" opacity=".42"/>'
  + '<path d="M-100 184h400v120h-400z" fill="#a9622f"/><ellipse cx="100" cy="184" rx="170" ry="30" fill="#d98c4b"/><ellipse cx="100" cy="178" rx="160" ry="24" fill="#f3b877"/>'
  + g('dr-turn', '<path d="M126 78c12-7 26-7 38 0 9 26 18 54 17 80-20 9-51 9-70 0 0-26 6-54 15-80z" fill="#e33c4b"/>', 'style="animation-delay:-1.100s"')
  + '<path d="M133 124h24l3 52h-11l-4-32-4 32h-11z" fill="#2f6fe0"/><path d="M129 86c10-5 22-5 32 0l-3 42h-26z" fill="#3b82f6"/><path d="M130 90l-13 25M160 90l14 25" stroke="#3b82f6" stroke-width="9"/><circle cx="116" cy="117" r="5.500" fill="#8a5a3c"/><circle cx="175" cy="117" r="5.500" fill="#8a5a3c"/>'
  + '<path d="M145 92l3.600 7.300 8 1.100-5.800 5.600 1.400 8-7.200-3.800-7.200 3.800 1.400-8-5.800-5.600 8-1.100z" fill="#ffd23d"/><circle cx="145" cy="62" r="19" fill="#8a5a3c"/><path d="M125 60c-2-17 9-25 21-25s22 9 19 25c-5-9-11-12-20-12s-15 3-20 12z" fill="#2a1a20"/>'
  + '<path d="M126 58h38v9c-8 4-14 2-19-2-5 4-11 6-19 2z" fill="#e33c4b"/>' + '<ellipse cx="137" cy="62" rx="4.600" ry="4" fill="#fff"/><ellipse cx="153" cy="62" rx="4.600" ry="4" fill="#fff"/><circle cx="137" cy="62" r="2.500" fill="#2a1a3a"/><circle cx="153" cy="62" r="2.500" fill="#2a1a3a"/><path d="M139 72c3 4 9 4 12 0" stroke="#4a2a1c" stroke-width="2.200"/><path d="M130 176h13M148 176h13" stroke="#e33c4b" stroke-width="8"/>'
  + g('dr-turn', '<path d="M52 102c-4 0-12 24-34 66 20 14 58 14 80 0-20-40-28-64-34-66z" fill="#ff7fbf"/><path d="M27 151c9 7 15-2 22 3s13 4 19-1 13 5 21-1" stroke="#fff" stroke-width="4.500"/><g fill="#ffd23d"><circle cx="44" cy="132" r="4"/><circle cx="60" cy="138" r="4"/><circle cx="72" cy="126" r="4"/><circle cx="54" cy="118" r="3.400"/></g>'
    + '<path d="M44 82c9-5 20-5 28 0l-3 23H47z" fill="#ff5ca8"/><path d="M45 86L27 74M71 86l18-12" stroke="#ff5ca8" stroke-width="8"/><circle cx="25" cy="72" r="5" fill="#ffd3b0"/><circle cx="91" cy="72" r="5" fill="#ffd3b0"/>'
    + '<path d="M36 60c-4 18-2 28 4 32h36c6-5 8-16 4-32z" fill="#d9772b"/><circle cx="58" cy="60" r="19" fill="#ffd3b0"/><path d="M38 62c-3-19 8-27 20-27s23 8 20 27c-4-9-9-14-20-14s-16 5-20 14z" fill="#d9772b"/>'
    + '<path d="M42 38l-2-19 10 9 8-13 8 13 10-9-2 19c-10-5-22-5-32 0z" fill="#ffd23d" stroke="#e39a14" stroke-width="1.800"/><circle cx="58" cy="30" r="3" fill="#ff5c7a"/>' + eyes(51, 61, 14, 3.300) + '<path d="M52 69c3 4 9 4 12 0" stroke="#b05a4a" stroke-width="2.200"/><circle cx="46" cy="67" r="3.400" fill="#ffaeb0"/><circle cx="70" cy="67" r="3.400" fill="#ffaeb0"/>')
  + '<path d="M-100-100h400V8c-20 14-34 14-50 0-16 14-34 14-50 0-16 14-34 14-50 0-16 14-34 14-50 0-16 14-34 14-50 0C34 22 16 22 0 8c-16 14-34 14-50 0-16 14-34 14-50 0z" fill="#e23a55"/>'
  + '<g class="dr-glow" fill="#fff6c0"><circle cx="16" cy="44" r="3"/><circle cx="184" cy="40" r="3"/><circle cx="104" cy="32" r="2.600"/><circle cx="100" cy="150" r="2.600"/><circle cx="188" cy="110" r="2.600"/><circle cx="10" cy="104" r="2.600"/></g>');

const ART = { garden: GARDEN, wild: WILD, dress: DRESS };
const BACK = '<svg aria-hidden="true" width="58%" height="58%" viewBox="0 0 48 48" fill="none" stroke="#1b2a63" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M29 9L14 24l15 15"/></svg>';

/** Where everything stands, in px of the host. Nothing overlaps, nothing scrolls. `n` is the safe area. Kept apart so that a test can ask for every size. */
export function doorPlan(W, H, n = { top: 0, right: 0, bottom: 0, left: 0 }) {
  const edge = Math.max(10, Math.min(W, H) * .026), L = Math.max(edge, n.left), R = Math.max(edge, n.right), T = Math.max(edge, n.top), B = Math.max(edge, n.bottom);
  const wide = W > H, low = H < 560, gap = Math.max(10, Math.min(22, Math.min(W, H) * .026)), x = Math.max(64, Math.min(92, Math.min(W, H) * .11));
  // a low, wide screen has all four pictures in one row; everything else has them two by two, Christmas always just above its places
  const row = wide && low, inW = Math.min(W - L - R, row ? 1e4 : (H - T - B) * (wide ? 1.2 : 1.35)), x0 = L + (W - L - R - inW) / 2, cols = row ? 4 : 2, pad = 8;
  const cw = (inW - gap * (cols - 1)) / cols, pw = Math.max(64, Math.min(wide && !low ? 190 : 150, (inW - pad * 5) / 4)), ph = Math.max(64, Math.min(pw * .8, H * .17));
  const strip = ph + pad * 2, head = wide ? 0 : x + gap, side = head ? 0 : x + gap, X0 = Math.max(x0, L + side), inn = Math.min(inW, W - R - X0), c2 = (inn - gap * (cols - 1)) / cols;
  const free = H - T - B - head - strip - 6, ch = row ? free : Math.min((free - gap) / 2, c2 * 1.42), all = (row ? ch : ch * 2 + gap) + strip + 6, top = Math.max(T + head, T + (H - T - B - all) / 2);
  const at = row ? { xmas: [0, 0], garden: [1, 0], wild: [2, 0], dress: [3, 0] } : { garden: [0, 0], wild: [1, 0], xmas: [0, 1], dress: [1, 1] };
  const worlds = {}; for (const k in at) worlds[k] = [X0 + at[k][0] * (c2 + gap), top + at[k][1] * (ch + gap), c2, ch];
  const [sx, sy, sw, sh] = worlds.xmas, py = sy + sh + 6, tab = [sx, sy + sh / 2, sw, sh / 2 + 6 + strip / 2], q = Math.min(pw, (inn - pad * 5) / 4), plate = [sx, py, q * 4 + pad * 5, strip];
  const places = [0, 1, 2, 3].map((i) => [sx + pad + i * (q + pad), py + pad, q, ph]);
  return { worlds, places, tab, plate, back: [L, T, x, x], cw };
}

function safeArea() {
  const e = document.createElement('div');
  e.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
  document.body.append(e); const s = getComputedStyle(e), v = (k) => parseFloat(s['padding' + k]) || 0, n = { top: v('Top'), right: v('Right'), bottom: v('Bottom'), left: v('Left') }; e.remove(); return n;
}

// The picker is gone as soon as the finger is lifted: swallow() takes the click that still follows, or it would press what lies below.
export function openDoor(host, { worlds = [], current = 'xmas', pick, close, notch, fly = false, locked = () => false, ask } = {}) {
  if (!document.getElementById('dr-css')) { const s = document.createElement('style'); s.id = 'dr-css'; s.textContent = CSS; document.head.append(s); }
  const now = typeof current === 'string' ? { world: current } : { ...current }, byId = new Map(worlds.map((w) => [w.id, w])), ids = ORDER.filter((k) => !worlds.length || byId.has(k));
  const place = now.place || 'room', root = document.createElement('div'); root.className = 'dr'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', tr('Change the place'));
  const nameOf = (k) => tr((byId.get(k) || {}).name || NAMES[k]), P = ((byId.get('xmas') || {}).places || XMAS_PLACES).slice(0, 4), hasPlaces = ids.includes('xmas');
  const art = (k, size) => { const w = byId.get(k); let a = null; try { a = w && w.icon ? w.icon(size) : null; } catch (e) { a = null; }
    if (typeof a === 'string' && !/^\s*<(img|picture|video)/.test(a) && (ART[k] || k === 'xmas')) a = null; // a small button picture is too plain for a big card; a rendered one is not
    return a || pic(k, place); };
  const shut = (k) => k !== 'xmas' && !!locked(k), label = (k) => nameOf(k) + (shut(k) ? '. ' + tr('Only grown-ups can open this') : ''), lock = `<span class="lk">${PADLOCK}</span>`;
  let done = false;
  function lay() {
    const W = Math.max(280, host.clientWidth), H = Math.max(280, host.clientHeight), D = doorPlan(W, H, notch || safeArea()), box = ([x, y, w, h]) => `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px`;
    root.innerHTML = (hasPlaces ? `<div class="tab" style="${box(D.tab)};--c:${RING.xmas};border-radius:30px 30px 0 0"></div><div class="tab" style="${box(D.plate)};--c:${RING.xmas}"></div>` : '')
      + ids.map((k, i) => `<button class="w${k === now.world ? ' now' : ''}" data-world="${k}" aria-label="${label(k)}" aria-pressed="${k === now.world}" style="${box(D.worlds[k])};--c:${RING[k]};animation-delay:${i * 60}ms">${art(k, Math.round(Math.max(D.worlds[k][2], D.worlds[k][3])))}${shut(k) ? lock : ''}</button>`).join('')
      + (hasPlaces ? P.map((p, i) => `<button class="p${now.world === 'xmas' && p.id === place ? ' now' : ''}" data-place="${p.id}" data-look="${p.id}" aria-label="${tr(p.name)}" aria-pressed="${now.world === 'xmas' && p.id === place}" style="${box(D.places[i])}"><img alt="" draggable="false" src="${p.pic}"></button>`).join('') : '')
      + `<button class="x" data-back aria-label="${tr('Close')}" style="${box(D.back)}">${BACK}</button>`;
  }
  function gone() { if (done) return false; done = true; if (ro) ro.disconnect(); window.removeEventListener('keydown', key); root.remove(); return true; }
  const leave = () => { if (gone() && close) close(); }, choose = (w, p) => { if (!done && shut(w)) { wobble(w); if (ask) ask(w); return; } if (w === now.world && (w !== 'xmas' || !p || p === place)) { leave(); return; } const b = root.querySelector(p ? `[data-place="${p}"]` : `[data-world="${w}"]`); if (done) return; if (fly && b) api.flying = flyFrom(host, b); if (gone()) { if (pick) pick(w, p); } };
  const wobble = (w) => { const b = root.querySelector(`[data-world="${w}"]`); if (b && b.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) b.animate([0, -3, 3, -2, 0].map((a) => ({ transform: `rotate(${a}deg)` })), { duration: 260 }); };
  const locks = () => { for (const k of ids) { const b = root.querySelector(`[data-world="${k}"]`), l = b && b.querySelector('.lk'); if (!b) continue; b.setAttribute('aria-label', label(k)); if (l && !shut(k)) l.remove(); else if (!l && shut(k)) b.insertAdjacentHTML('beforeend', lock); } };
  const key = (e) => { if (e.key === 'Escape') leave(); }, born = performance.now(); let from = null;
  // the finger that opened the door is still on the glass: only a finger that came down in here counts
  root.addEventListener('pointerdown', (e) => { e.stopPropagation(); from = { b: e.target.closest('button'), x: e.clientX, y: e.clientY }; });
  for (const k of ['pointermove', 'pointercancel', 'touchmove', 'contextmenu', 'dblclick', 'gesturestart']) root.addEventListener(k, (e) => { e.stopPropagation(); if (k !== 'pointermove' && k !== 'pointercancel') e.preventDefault(); }, { passive: false });
  const act = (b) => { if (!b) leave(); else if (b.dataset.world) choose(b.dataset.world); else if (b.dataset.place) choose('xmas', b.dataset.place); else leave(); };
  root.addEventListener('pointerup', (e) => { swallow(); const f = from; from = null; if (!f || performance.now() - born < 150) return; const b = f.b;
    if (b) { const r = b.getBoundingClientRect(), m = 26; if (e.clientX > r.left - m && e.clientX < r.right + m && e.clientY > r.top - m && e.clientY < r.bottom + m) { deaf(e.clientX, e.clientY); act(b); } } else if (Math.hypot(e.clientX - f.x, e.clientY - f.y) < 24) act(null); });
  root.addEventListener('click', (e) => { e.stopPropagation(); if (e.detail === 0) act(e.target.closest('button')); }); // keyboard and VoiceOver
  window.addEventListener('keydown', key); const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => { if (!done) lay(); });
  host.append(root); lay(); if (ro) ro.observe(host);
  const api = { flying: null, close: gone, resize: lay, locks, go: (w) => choose(w), root, debug: () => ({ open: !done, world: now.world, place: now.world === 'xmas' ? place : null, buttons: [...root.querySelectorAll('button')].map((b) => { const r = b.getBoundingClientRect(); return { id: b.dataset.world || b.dataset.place || 'back', x: r.x, y: r.y, w: r.width, h: r.height }; }) }) }; return api;
}
