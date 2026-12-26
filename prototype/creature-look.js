// Make an animal your own: eyes, mouth, ears, tail, coat, pattern and mane as one row of pictures, the same in the garden and in the wild land.
// Every tap shows on the animal at once and is kept in t.data.look, only what the child chose. A dice, and a way back.
//
//   lookTray(kit, thing, { creature, back })   opens the row; creature: the creature, or () => creature; back(): called when the child goes back out of the row
//   lookPic(pic, thing)                        the picture of the button that opens it: this animal's face as it looks now
import { LOOKS } from './creature-parts.js';
import { ANIMALS } from './creature-animals.js';
import { perRow } from './wants.js';

const ROWS = ['eye', 'mouth', 'ear', 'tail', 'coat', 'mark', 'mane'],
  NAMES = {
    eye: ['Eyes', 'Round eyes', 'Big blue eyes', 'Little button eyes', 'Sleepy eyes', 'Long lashes', 'Cat eyes', 'Star eyes', 'Heart eyes'],
    mouth: ['Mouth', 'A smile', 'A laugh', 'Two teeth', 'Tongue out', 'A round mouth', 'A cat mouth', 'Little fangs'],
    ear: ['Ears', 'Pointed ears', 'Floppy ears', 'Long ears', 'Round ears', 'Very big ears', 'Little ears', 'Ears with tufts', 'No ears'],
    tail: ['Tail', 'A long tail', 'A bushy tail', 'A fluffy ball', 'A curly tail', 'A tail of hair', 'A dragon tail', 'Tail feathers', 'No tail', 'A dinosaur tail'],
    coat: ['Coat', 'Smooth', 'Fur', 'Scales', 'Wool', 'Feathers', 'Glitter'],
    mark: ['Pattern', 'No pattern', 'Spots', 'Stripes', 'Patches', 'White socks', 'Stars'],
    mane: ['Mane', 'No mane', 'A mane', 'A lion mane', 'Spikes', 'Plates', 'A tuft of hair', 'A rainbow mane'],
  },
  INK = '#1b2a63',
  line = (w = 2.2) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

// ===================================================================== pictures
const wears = (t, l) => ({ ...((ANIMALS[t.data && t.data.want] || {}).look || {}), ...l });
/** The colour most of the painting has, once for each painting. */
const tones = new WeakMap();
function toneOf(t) {
  const a = t.art || (t.parts && t.parts.body);
  if (!a || !a.tex) return '#f2a65a';
  if (!tones.has(a)) {
    const c = document.createElement('canvas');
    c.width = c.height = 5;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(a.tex, a.tex.width * 0.24, a.tex.height * 0.24, a.tex.width * 0.52, a.tex.height * 0.52, 0, 0, 5, 5);
    const d = g.getImageData(0, 0, 5, 5).data,
      P = Array.from({ length: 25 }, (_, i) => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]),
      far = (p) => P.reduce((s, q) => s + Math.min(90, Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2])), 0);
    tones.set(a, `rgb(${P.reduce((m, p) => (far(p) < far(m) ? p : m)).join()})`);
  }
  return tones.get(a);
}
const darker = (c, k = 0.55) => {
  const v = c.match(/\d+/g).map(Number);
  return c[0] === '#' ? '#8a4a2a' : v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11 < 60 ? `rgb(${v.map((q) => Math.round(q + (255 - q) * 0.6)).join()})` : `rgb(${v.map((q) => Math.round(q * k)).join()})`;
};
const star = (x, y, r, c, more = '') => `<path d="M${Array.from({ length: 10 }, (_, i) => `${(x + Math.sin((i * Math.PI) / 5) * (i % 2 ? r * 0.45 : r)).toFixed(1)} ${(y - Math.cos((i * Math.PI) / 5) * (i % 2 ? r * 0.45 : r)).toFixed(1)}`).join('L')}z" fill="${c}" ${more}/>`,
  heart = (x, y, k, c) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 5C-7 0-5-5-2-5-1-5 0-4 0-3 0-4 1-5 2-5 5-5 7 0 0 5z" fill="${c}"/>`;
function eyePic(n, x, y, r, c) {
  const white = `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${line(1.6)}/>`,
    ball = (iris, k = 0.72) => `${white}<circle cx="${x}" cy="${y}" r="${r * k}" fill="${iris}"/><circle cx="${x}" cy="${y}" r="${r * k * 0.66}" fill="#120a14"/><circle cx="${x - r * 0.24}" cy="${y - r * 0.28}" r="${r * 0.24}" fill="#fff"/>`;
  return [
    () => ball('#8a4f1c'),
    () => ball('#2b78f0', 0.84),
    () => `<circle cx="${x}" cy="${y}" r="${r * 0.72}" fill="#120a14"/><circle cx="${x - r * 0.22}" cy="${y - r * 0.24}" r="${r * 0.22}" fill="#fff"/>`,
    () => `${ball('#5f8a2c')}<path d="M${x - r} ${y}a${r} ${r} 0 0 1 ${2 * r} 0z" fill="${c}" ${line(1.8)}/>`,
    () => `${ball('#8a4cc8')}<path d="M${x - r} ${y - r * 0.4}l${-r * 0.5} ${-r * 0.4}M${x - r * 0.45} ${y - r * 0.9}l${-r * 0.25} ${-r * 0.6}M${x + r * 0.45} ${y - r * 0.9}l${r * 0.25} ${-r * 0.6}M${x + r} ${y - r * 0.4}l${r * 0.5} ${-r * 0.4}" ${line(2)}/>`,
    () => `<circle cx="${x}" cy="${y}" r="${r}" fill="#b4d43a" ${line(1.6)}/><ellipse cx="${x}" cy="${y}" rx="${r * 0.24}" ry="${r * 0.78}" fill="#120a14"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.35}" r="${r * 0.2}" fill="#fff"/>`,
    () => `${white}<circle cx="${x}" cy="${y}" r="${r * 0.84}" fill="#2f7fd8"/>${star(x, y, r * 0.68, '#ffd93b')}`,
    () => `${white}<circle cx="${x}" cy="${y}" r="${r * 0.84}" fill="#b8265e"/>${heart(x, y, r * 0.115, '#ff8fb4')}`,
  ][n || 0]();
}
function mouthPic(n, x, y, k) {
  const g = (p) => `<g transform="translate(${x} ${y}) scale(${k})">${p}</g>`,
    smile = `<path d="M-6-1C-4 4 4 4 6-1" fill="none" ${line(2)}/>`;
  return g(
    [
      smile,
      `<path d="M-6-2h12C6 7-6 7-6-2z" fill="#6b1024" ${line(1.8)}/><path d="M-3 3.400c2-2 4-2 6 0-1.500 1.700-4.500 1.700-6 0z" fill="#ff6f7f"/>`,
      `<path d="M-3.400 1.800h3.200v4.400h-3.200zM.2 1.800h3.200v4.400H.2z" fill="#fff" ${line(1.2)}/>${smile}`,
      `<path d="M-.5 2.200c0 6 6 6 5.500-.6z" fill="#ff6f7f" ${line(1.4)}/>${smile}`,
      `<ellipse cx="0" cy="1.500" rx="2.800" ry="3.400" fill="#6b1024" ${line(1.8)}/>`,
      `<path d="M-6 0c1 4 5 4 6 0 1 4 5 4 6 0" fill="none" ${line(2)}/><path d="M-2-4h4l-2 2.600z" fill="#ff8fa4" ${line(1.2)}/>`,
      `<path d="M-4.400 1.200l1 4 1.600-3zM4.400 1.200l-1 4-1.600-3z" fill="#fff" ${line(1)}/>${smile}`,
    ][n || 0],
  );
}
function earPic(n, c) {
  const p = '#ff9fb0',
    two = (s) => s + `<g transform="translate(48 0) scale(-1 1)">${s}</g>`;
  return [
    () => two(`<path d="M10 24L9 5l13 9z" fill="${c}" ${line()}/><path d="M12.500 17l-.6-7 5 4z" fill="${p}"/>`),
    () => two(`<path d="M15 15C5 12 1 24 5 35c5 3 9-4 9-11z" fill="${darker(c, 0.72)}" ${line()}/>`),
    () => two(`<path d="M14 18C6 4 12-3 16 2c4 4 5 10 5 13z" fill="${c}" ${line()}/><path d="M15 12c-3-5-2-8 0-7 2 3 3 5 3 7z" fill="${p}"/>`),
    () => two(`<circle cx="12" cy="14" r="7" fill="${c}" ${line()}/><circle cx="12" cy="14" r="3.600" fill="${p}"/>`),
    () => two(`<circle cx="8.500" cy="15" r="10.500" fill="${c}" ${line()}/><circle cx="8.500" cy="15" r="6.400" fill="${p}"/>`),
    () => two(`<path d="M13 17l0-8 7 5z" fill="${c}" ${line()}/>`),
    () => two(`<path d="M10 24L9 7l13 8z" fill="${c}" ${line()}/><path d="M9 8L6 1M9 8l1-7" ${line(2.4)}/>`),
    () => '',
  ][n ?? 7]();
}
function manePic(n, h) {
  return [
    () => '',
    () => `<path d="M24 6C10 4 5 18 8 38c3 2 5-1 5-5 2 1 4-2 3-6zM24 6c14-2 19 12 16 32-3 2-5-1-5-5-2 1-4-2-3-6z" fill="${h}" ${line()}/>`,
    () => `<path d="M${Array.from({ length: 24 }, (_, i) => `${(24 + Math.sin((i * Math.PI) / 12) * (i % 2 ? 17 : 23)).toFixed(1)} ${(26 - Math.cos((i * Math.PI) / 12) * (i % 2 ? 17 : 22)).toFixed(1)}`).join('L')}z" fill="${h}" ${line()}/>`,
    () => `<path d="M12 16L10 5l7 6 2-9 5 7 5-7 2 9 7-6-2 11z" fill="${h}" ${line()}/>`,
    () => `<path d="M13 17C8 10 11 4 13 3c4 2 6 6 5 11zM18 14c-2-7 2-12 6-14 4 2 8 7 6 14zM35 17c5-7 2-13 0-14-4 2-6 6-5 11z" fill="${h}" ${line()}/>`,
    () => '',
    () => `<g ${line(1.6)}><path d="M24 6C12 4 5 16 7 36l4 1c-1-14 3-22 13-25z" fill="#ff5468"/><path d="M24 6c12-2 19 10 17 30l-4 1c1-14-3-22-13-25z" fill="#57a8ff"/><path d="M11 37l4-3c-1-9 2-15 9-18v-4C14 15 10 23 11 37z" fill="#ffd23d"/><path d="M37 37l-4-3c1-9-2-15-9-18v-4c10 3 14 11 13 25z" fill="#58c468"/></g>`,
  ][n || 0]();
}
const tuftPic = (h) => `<path d="M17 13c-3-6-1-9 1-10 0 3 2 4 3 4-1-4 2-7 5-7-1 3 0 4 1 5 2-3 5-3 6-1-3 1-4 4-3 9z" fill="${h}" ${line()}/>`;
/** The face of an animal with this look. */
function faceSvg(l, c) {
  const h = darker(c);
  return `<g>${manePic(l.mane, h)}${earPic(l.ear, c)}<path d="M24 11C12 11 8 20 8 29c0 10 7 16 16 16s16-6 16-16c0-9-4-18-16-18z" fill="${c}" ${line(2.4)}/>${l.mane === 5 ? tuftPic(h) : ''}${eyePic(l.eye, 17.5, 25, 5, c)}${eyePic(l.eye, 30.5, 25, 5, c)}${mouthPic(l.mouth, 24, 36, 0.95)}</g>`;
}
function tailPic(n, c) {
  const h = darker(c),
    t = [
      `<path d="M20 34C8 34 10 20 14 13c2-4-2-8-5-5" fill="none" stroke="${INK}" stroke-width="9"/><path d="M20 34C8 34 10 20 14 13c2-4-2-8-5-5" fill="none" stroke="${c}" stroke-width="5"/>`,
      `<path d="M24 36C8 38 2 26 6 15 7 9 5 6 3 4c10-2 18 6 16 17z" fill="${c}" ${line()}/><path d="M6 15C7 9 5 6 3 4c7-1 12 2 14 7-4-1-7 1-11 4z" fill="#fff" ${line(1.8)}/>`,
      `<circle cx="16" cy="29" r="9" fill="#fff" ${line()}/>`,
      `<path d="M24 32c-6 0-14-2-13-8 1-5 8-4 7 1-1 6-13 4-13-4" fill="none" stroke="${INK}" stroke-width="7.500"/><path d="M24 32c-6 0-14-2-13-8 1-5 8-4 7 1-1 6-13 4-13-4" fill="none" stroke="${c}" stroke-width="3.600"/>`,
      `<path d="M24 24C10 16 4 26 6 42c4 3 6-2 6-6 2 3 5 1 4-4 3 1 6-1 8-4z" fill="${h}" ${line()}/>`,
      `<path d="M24 36C12 36 12 26 11 16" fill="none" stroke="${INK}" stroke-width="8"/><path d="M24 36C12 36 12 26 11 16" fill="none" stroke="${c}" stroke-width="4"/><path d="M11 3L3 14l5 1v4h6v-4l5-1z" fill="${h}" ${line()}/>`,
      `<path d="M24 34C14 34 4 30 3 22c4 0 6 1 8 3-3-5-5-9-3-14 4 2 6 5 7 9 0-5 1-9 4-11 4 6 5 14 5 25z" fill="${c}" ${line()}/>`,
      '',
      `<path d="M28 20C16 20 12 32 2 33c6 7 18 7 26 6z" fill="${c}" ${line()}/>`,
    ][n ?? 7];
  // the back half of an animal, seen from the side
  return `${t}<path d="M46 18H32c-9 0-12 7-12 13v13h9v-8h17z" fill="${c}" ${line(2.4)}/>${n === 7 ? `<path d="M7 24l8 8M15 24l-8 8" stroke="#b9c0d8" stroke-width="3"/>` : ''}`;
}
let ids = 0;
function skinPic(l, c, row) {
  // a piece of the coat: a soft cushion with fur, scales or pattern on it
  const h = darker(c),
    id = `lk${ids++}`,
    shape = 'M24 5c13 0 19 7 19 19s-6 19-19 19S5 36 5 24 11 5 24 5z',
    P = [];
  if (row === 'mark') {
    const m = l.mark;
    if (m === 1) for (const [x, y, r] of [[14, 15, 5], [31, 12, 4], [24, 25, 5.5], [37, 27, 4.5], [11, 30, 4], [29, 38, 4.5]]) P.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${h}"/>`);
    if (m === 2) for (const x of [8, 19, 30, 41]) P.push(`<path d="M${x} 2c5 14-5 26 0 44" stroke="${h}" stroke-width="4.600" fill="none"/>`);
    if (m === 3) P.push(`<path d="M3 10c10-8 20 0 15 9S6 24 3 20zM30 3c10 0 18 8 14 16s-12 4-14-2 0-9 0-14zM20 30c8-4 15 2 13 9s-15 9-18 3 0-10 5-12z" fill="${h}"/>`);
    if (m === 4) P.push(`<path d="M0 32c6-4 10 3 16 0s10 3 16 0 10 2 16 0v16H0z" fill="${/255,2[45]/.test(c) ? h : '#fffaf0'}"/>`);
    if (m === 5) for (const [x, y, r] of [[15, 16, 6], [33, 14, 5], [25, 30, 7], [38, 34, 4], [11, 34, 4.5]]) P.push(star(x, y, r, '#ffd93b', line(1)));
  } else {
    const k = l.coat;
    if (k === 1) for (let i = 0; i < 26; i++) P.push(`<path d="M${6 + ((i * 11) % 38)} ${8 + ((i * 7) % 33)}l-1.500 6" stroke="${h}" stroke-opacity=".7" stroke-width="1.800"/>`);
    if (k === 2 || k === 4)
      for (let y = 0; y < 6; y++)
        for (let x = 0; x < 6; x++) {
          const X = x * 9 + (y % 2) * 4.5 - 1,
            Y = y * 8 + 2;
          P.push(k === 2 ? `<path d="M${X - 4.5} ${Y}a4.500 5.500 0 0 0 9 0" fill="none" stroke="${h}" stroke-width="2"/>` : `<path d="M${X - 4} ${Y}c0 5 2 8 4 9 2-1 4-4 4-9M${X} ${Y}v7" fill="none" stroke="${h}" stroke-width="1.400"/>`);
        }
    if (k === 3) for (let i = 0; i < 20; i++) P.push(`<path d="M${8 + ((i * 13) % 36)} ${9 + ((i * 17) % 33)}c3-3 6 1 3 3s-6-2-3-5" fill="none" stroke="${h}" stroke-opacity=".75" stroke-width="1.700"/>`);
    if (k === 5) for (let i = 0; i < 9; i++) P.push(`<path transform="translate(${9 + ((i * 17) % 32)} ${10 + ((i * 11) % 30)}) scale(${i % 3 ? 0.7 : 1.1})" d="M0-4.500L1-1l3.500 1L1 1 0 4.500-1 1-4.500 0-1-1z" fill="#fff"/>`);
    if (!k) P.push('<path d="M13 17c3-5 7-6 11-6" stroke="#fff" stroke-opacity=".85" stroke-width="3.600" fill="none"/>');
  }
  return `<clipPath id="${id}"><path d="${shape}"/></clipPath><path d="${shape}" fill="${c}"/><g clip-path="url(#${id})">${P.join('')}</g><path d="${shape}" ${line(2.4)}/>`;
}
/** Only the eyes or only the mouth, big, on a round piece of the animal. */
const bitPic = (l, c, row) =>
  `<circle cx="24" cy="24" r="21" fill="${c}" ${line(2.2)}/>${row === 'eye' ? eyePic(l.eye, 14, 25, 8, c) + eyePic(l.eye, 34, 25, 8, c) : mouthPic(l.mouth, 24, 23, 2.3)}`;
const picOf = (row, l, c) => (row === 'eye' || row === 'mouth' ? bitPic(l, c, row) : row === 'tail' ? tailPic(l.tail, c) : row === 'coat' || row === 'mark' ? skinPic(l, c, row) : faceSvg(l, c));
const DICE = `<g transform="rotate(-12 24 24)"><rect x="8" y="8" width="32" height="32" rx="8" fill="#fff" ${line(2.6)}/>${[[16, 16, '#e8404f'], [32, 16, '#2b78f0'], [24, 24, '#ffb31f'], [16, 32, '#1f9d57'], [32, 32, '#9258e2']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="3.600" fill="${c}"/>`).join('')}</g>`,
  MORE = `<circle cx="10" cy="24" r="5" fill="#e8404f"/><circle cx="24" cy="24" r="5" fill="#ffb31f"/><circle cx="38" cy="24" r="5" fill="#2b78f0"/>`,
  BACK = `<path d="M15 8L5 17l10 8M6 17h20c22 1 20 25 1 25" fill="none" stroke="${INK}" stroke-width="4.600"/>`,
  SVG = (p, s = 86) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;

/** The picture of the button that opens the row. pic: the frame of worldkit (or nothing). */
export const lookPic = (pic, thing) =>
  (pic || SVG)(
    `<g transform="translate(-1 1) scale(.9)">${faceSvg(wears(thing, thing.data && thing.data.look), toneOf(thing))}</g>` +
      `<g transform="translate(39 38)"><circle r="8.500" fill="#fff1c4" ${line(1.8)}/>${star(0, 0, 6, '#ffb31f')}</g>`,
  );

// ===================================================================== the row
let E = null; // the open row: { id, begin, redo, row, page }
const isLook = (l) => !!l && typeof l === 'object' && !Array.isArray(l),
  /** Saves may come from anywhere: only numbers that exist are kept. */
  clean = (l) => {
    const o = {};
    if (isLook(l)) for (const k of ROWS) if (Number.isInteger(l[k]) && l[k] >= 0 && l[k] < LOOKS[k].length) o[k] = l[k];
    return o;
  },
  same = (a, b) => ROWS.every((k) => a[k] === b[k]);

export function lookTray(kit, thing, { creature = null, back = null } = {}) {
  const me = (E = { id: thing.id, begin: clean(thing.data.look), redo: null, row: null, page: 0 }),
    find = () => kit.find(me.id),
    // the animal may be built anew while the row is open
    animal = () => {
      const t = find(),
        b = t && kit.body(t),
        c = b && (b.friend || b.c);
      return c && c.setLook ? c : typeof creature === 'function' ? creature() : creature;
    };
  if (kit.stage === 'chosen') kit.choose(null);
  const watch = () => {
    const c = animal();
    if (c && c.watch) c.watch(() => E === me && kit.hasTray && kit.stage === 'play');
  };
  const put = (l, i, row) => {
    const t = find(),
      c = animal();
    if (!t) return;
    if (Object.keys(l).length) t.data.look = l;
    else delete t.data.look;
    if (c) {
      c.setLook(l);
      // parts the child drew stand back for a look that was chosen in their place, and come again on the way back
      const b = kit.body(t);
      if (b && b.dress) b.dress();
      const at = c.spot(row === 'tail' || row === 'coat' || row === 'mark' ? 'back' : 'head');
      if (!kit.calm) kit.burst(at.x, at.y, at.z + 0.2, 10, 0.8);
      if (row === 'all') c.wish('trick');
      else if (row === 'mouth') c.wish('giggle');
    }
    kit.ding(Math.min(11, 2 + (i % 8)));
    kit.play(row === 'coat' || row === 'mane' || row === 'all' ? 'rub' : 'squeak');
    kit.save();
    show();
  };
  const wayBack = (now) => {
    if (!same(now, me.begin)) return { look: me.begin, redo: now };
    if (me.redo) return { look: me.redo, redo: null };
    if (Object.keys(now).length) return { look: {}, redo: now };
    return null;
  };
  /** Buttons in at most two rows; the kit puts its own way back in front. */
  function lay(all) {
    const n = perRow(kit),
      room = Math.max(3, (kit.port ? n * 2 : n) - 1);
    if (all.length <= room) return all;
    const size = room - 1,
      pages = Math.ceil(all.length / size);
    me.page %= pages;
    return [
      ...all.slice(me.page * size, (me.page + 1) * size),
      {
        id: 'look-more',
        name: 'More to choose',
        pic: SVG(MORE),
        bg: '#fff1c4',
        tap: () => {
          me.page++;
          show();
        },
      },
    ];
  }
  function show() {
    const t = find();
    if (!t) return;
    const now = clean(t.data.look),
      full = wears(t, now),
      c = toneOf(t),
      row = me.row;
    let list;
    if (row) {
      list = lay(
        LOOKS[row].map((_, i) => ({
          id: `look-${row}-${i}`,
          name: NAMES[row][i + 1],
          pic: SVG(picOf(row, { ...full, [row]: i }, c)),
          on: full[row] === i && !(kit.body(t) && kit.body(t).owns && kit.body(t).owns(row)),
          tap: () => {
            me.redo = null;
            put({ ...now, [row]: i }, i, row);
          },
        })),
      );
      list.up = () => {
        me.row = null;
        me.page = me.from || 0;
        show();
      };
    } else {
      const w = wayBack(now);
      list = lay([
        {
          id: 'look-dice',
          name: 'A surprise',
          pic: SVG(DICE),
          bg: '#fff1c4',
          tap: () => {
            const any = (k) => {
              const l = LOOKS[k].map((_, i) => i).filter((i) => i !== full[k] && !(LOOKS[k][i] === 'none' && Math.random() < 0.6));
              return l[(Math.random() * l.length) | 0];
            };
            me.redo = null;
            // what the child drew itself is no matter of luck
            const b = kit.body(t);
            put(Object.fromEntries(ROWS.filter((k) => !(b && b.owns && b.owns(k))).map((k) => [k, any(k)])), 5, 'all');
            kit.play('surprise');
          },
        },
        ...ROWS.map((k) => ({
          id: 'look-' + k,
          name: NAMES[k][0],
          pic: SVG(picOf(k, { ...full, ...(k === 'mark' && !full.mark ? { mark: 1 } : k === 'mane' && !full.mane ? { mane: 1 } : k === 'coat' && !full.coat ? { coat: 1 } : k === 'tail' && (full.tail ?? 7) === 7 ? { tail: 0 } : k === 'ear' && (full.ear ?? 7) === 7 ? { ear: 0 } : {}) }, c)),
          tap: () => {
            me.row = k;
            me.from = me.page;
            me.page = 0;
            show();
          },
        })),
        {
          id: 'look-undo',
          name: 'The look from before',
          pic: SVG(BACK + (w ? `<g transform="translate(19 15) scale(.64)">${faceSvg(wears(t, w.look), c)}</g>` : '')),
          off: !w,
          tap: () => {
            me.redo = w.redo;
            put({ ...w.look }, 0, 'all');
          },
        },
      ]);
      // the way back of the kit leads to the tools of this animal again
      list.up = () => {
        E = null;
        if (back) back();
        else kit.choose(find());
      };
    }
    kit.tray(list);
  }
  show();
  watch();
}
