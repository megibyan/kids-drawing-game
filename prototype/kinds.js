// The picture buttons for the kinds of trees (trees.js). The pictures are the real trees of each place, drawn by kinds.sh.
import needles from './kinds-needles.jpg'; import ice from './kinds-ice.jpg'; import felt from './kinds-felt.jpg';
import { SPECIES, SPNAME } from './trees.js';
const ALL = ['', ...SPECIES], sheet = (look) => look === 'ice' ? 'ice' : look === 'felt' ? 'felt' : 'needles';
export const KINDCSS = `.xt .kd{display:block;flex:none;background-size:700% 100%;background-color:#f2ad92}.xt .kd.needles{background-image:url(${needles})}.xt .kd.ice{background-image:url(${ice})}.xt .kd.felt{background-image:url(${felt})}.xt .kinds{display:flex;flex-wrap:wrap;gap:14px;justify-content:center}.xt .kinds .b{height:auto;padding:7px;border-radius:30px;box-sizing:border-box}`;
const pic = (look, sp, w, more = '') => `<span class="kd ${sheet(look)}" style="width:${w}px;height:${Math.round(w * 1.13)}px;border-radius:${Math.round(w * .16)}px;background-position:${Math.max(0, ALL.indexOf(sp || '')) / 6 * 100}% 0;${more}"></span>`;
// the button in the row: the tree as it is now, and another one peeping out behind it
export const kindButton = (look, sp) => `<span style="position:relative;display:block;width:80px;height:66px">${pic(look, sp === 'larch' ? 'blue' : 'larch', 45, 'position:absolute;right:0;top:9px;transform:rotate(7deg);')}${pic(look, sp, 52, 'position:absolute;left:0;top:3px;box-shadow:0 0 0 3px #fff;')}</span>`;
export function kindPanel(W, H, look, cover, b) { // all seven at once, without scrolling, on every screen
  const cols = W < H ? 3 : 4, rows = Math.ceil(ALL.length / cols), w = Math.floor(Math.min(200, (W - 36 - (cols - 1) * 14) / cols, ((H - 40 - (rows - 1) * 14) / rows - 14) / 1.13 + 14)), now = cover.leaf ? null : cover.sp || '';
  return `<div class="veil" data-act="close"><div class="kinds" style="width:${cols * w + (cols - 1) * 14}px">${ALL.map((k) => b(`data-sp="${k}" aria-pressed="${k === now}"`, SPNAME[k] || 'Fir tree', pic(look, k, w - 14), '', (k === now ? 'on9' : '') + `" style="width:${w}px${k === now ? ';box-shadow:0 0 0 8px #ffd257' : ''}`)).join('')}</div></div>`;
}
