// "More like me": big picture buttons that change one thing of a face, a little less or a little more. The mirror (dress-mirror.js) and the editor
// (dress-avatar.js) use the same rows. The values are those of docs/design/level-up.md, part E: look.f, beard, top, vol. Who draws them on the doll is dress-body.js.
import { PIC, pic, at, clamp } from './worldkit.js';
import { faceIn } from './dress-pics.js';

const INK = '#1b2a63',
  STEP = 0.25, // one tap: four taps lead from the middle to the end
  hex = (n) => '#' + n.toString(16).padStart(6, '0'),
  isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o),
  num = (v) => (Number.isFinite(v) ? clamp(v, -1, 1) : 0),
  mix = (a, b, t) => [16, 8, 0].reduce((n, s) => n * 256 + Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t), 0);

// ---------------------------------------------------------------- a simple face that shows one thing very clearly
const line = (d, c, w = 2, f = 'none') => `<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}"/>`;
/** L = { f, beard, top, vol }; what is left out is ordinary. */
function head(K, L = {}, bald) {
  const f = L.f || {},
    n = (k) => num(f[k]),
    skin = hex(K.skin),
    shade = hex(mix(K.skin, 0x5a1a10, 0.42)),
    hair = hex(K.hairC),
    brow = hex(mix(K.hairC, 0x3a2016, 0.35)),
    w = 13.5 * (1 + 0.24 * n('wide')),
    top = 9 - 2 * n('long'),
    chin = 40.5 + 4.5 * n('long'),
    jy = chin - 7,
    jw = w * (0.83 + 0.19 * n('jaw')),
    jc = w * (0.42 + 0.3 * n('jaw')),
    y = 25,
    face = `M24 ${top}C${24 + w} ${top} ${24 + w} 18 ${24 + w} 25C${24 + w} 29 ${24 + jw} ${jy - 2} ${24 + jw} ${jy}Q${24 + jc} ${chin} 24 ${chin}Q${24 - jc} ${chin} ${24 - jw} ${jy}C${24 - jw} ${jy - 2} ${24 - w} 29 ${24 - w} 25C${24 - w} 18 ${24 - w} ${top} 24 ${top}z`;
  let s = `<circle cx="${24 - w}" cy="27" r="3" fill="${skin}"/><circle cx="${24 + w}" cy="27" r="3" fill="${skin}"/>`;
  if (L.beard === 5) s += `<path d="M${24 - w} 28C${24 - w} 44 ${20 - 2} ${chin + 9} 24 ${chin + 9}S${24 + w} 44 ${24 + w} 28z" fill="${hair}"/>`;
  s += `<path d="${face}" fill="${skin}"/>`;
  const m = 35.5 + n('long') * 2.5,
    mw = 4.6 * (1 + 0.55 * n('mouthWide')),
    lips = n('lips');
  if (L.beard === 1)
    for (let i = 0; i < 34; i++) {
      const a = (i * 2.399) % 6.283,
        r = Math.sqrt((i + 1) / 34),
        x = Math.cos(a) * r * jw * 0.86,
        q = 35 + Math.sin(a) * r * 5.2;
      if (q > 31.5) s += `<circle cx="${(24 + x).toFixed(1)}" cy="${q.toFixed(1)}" r=".55" fill="${hair}" opacity=".85"/>`;
    }
  if (L.beard === 3) s += `<path d="M19 38.500q5-2.500 10 0q0 6-5 7-5-1-5-7z" fill="${hair}"/>`;
  if (L.beard > 3)
    s += `<path d="M${24 - w} 27C${24 - w + 1} 33 ${24 - w + 3} 33 18 31.500q6-1.500 12 0C${24 + w - 3} 33 ${24 + w - 1} 33 ${24 + w} 27C${24 + w} 32 ${24 + jw + 0.4} ${jy} ${24 + jc + 1.5} ${chin}Q24 ${chin + (L.beard === 5 ? 8 : 1.6)} ${24 - jc - 1.5} ${chin}C${24 - jw - 0.4} ${jy} ${24 - w} 32 ${24 - w} 27z" fill="${hair}"/>`;
  // mouth
  if (lips > 0 || L.beard > 3) {
    const k = 1.6 + 2 * Math.max(0, lips);
    s += `<path d="M${24 - mw} ${m}Q${24 - mw * 0.5} ${m - k} 24 ${m - k * 0.55}Q${24 + mw * 0.5} ${m - k} ${24 + mw} ${m}Q24 ${m + k * 1.9} ${24 - mw} ${m}z" fill="#c8504e"/>` + line(`M${24 - mw} ${m}q${mw} 1.600 ${mw * 2} 0`, '#7a2a28', 1);
  } else s += line(`M${24 - mw} ${m - 0.6}q${mw} ${3.2 + lips} ${mw * 2} 0`, '#8a2a28', 1.8 + 0.9 * lips);
  if (L.beard > 1) s += `<path d="M24 32.200c-3-1.800-7-.5-8.500 2 3 1.300 6 1 8.500-.2 2.500 1.200 5.500 1.500 8.500.2-1.500-2.500-5.500-3.800-8.500-2z" fill="${hair}"/>`;
  // nose
  const big = 1 + 0.55 * n('noseBig'),
    nw = 2.7 * big * (1 + 0.65 * n('noseWide')),
    ny = 30.6 + 2.2 * n('noseLong') + 1.4 * n('noseBig'),
    b = n('noseBend') * 4.2;
  s +=
    (b ? line(`M24 21.500Q${24 + b * 1.7} ${(21 + ny) / 2} 24 ${ny - 0.6}`, shade, 2.2) : '') +
    line(`M${24 - nw * 0.85} ${ny - 2}Q${24 - nw * 1.45} ${ny + 0.6} ${24 - nw * 0.45} ${ny + 0.9}Q24 ${ny + 2.1} ${24 + nw * 0.45} ${ny + 0.9}Q${24 + nw * 1.45} ${ny + 0.6} ${24 + nw * 0.85} ${ny - 2}`, shade, 1.7);
  // eyes and brows
  const ex = 6.6 * (1 + 0.3 * n('eyeGap')) + 0.4 * n('wide'),
    er = 3.1 * (1 + 0.42 * n('eyeBig')),
    eo = er * (1 + 0.35 * n('eyeOpen')),
    by = y - er - 2.4 - 2.4 * n('browUp'),
    arch = 1.6 + 2.6 * n('browArch');
  for (const q of [-1, 1]) {
    const x = 24 + q * ex;
    s += `<g transform="rotate(${-q * 27 * n('eyeTilt')} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="${er * 1.32}" ry="${eo}" fill="#fff"/><circle cx="${x}" cy="${y + 0.2}" r="${Math.min(er * 0.9, eo)}" fill="${hex(K.iris)}"/><circle cx="${x}" cy="${y + 0.2}" r="${er * 0.56}" fill="#20131a"/><circle cx="${x - er * 0.3}" cy="${y - er * 0.32}" r="${er * 0.3}" fill="#fff"/>${line(`M${x - er * 1.26} ${y + 0.2}C${x - er} ${y - eo * 1.28} ${x + er} ${y - eo * 1.28} ${x + er * 1.26} ${y + 0.2}`, '#33202a', 1.1)}</g>`;
    s += line(`M${x - q * 3.8} ${by + 0.8}Q${x} ${by - arch} ${x + q * 4.2} ${by + 1}`, brow, 1.9 * (1 + 0.8 * n('browThick')));
  }
  if (bald) return s;
  // hair: a cap with the line over the forehead
  const v = 2.6 + 2.6 * num(L.vol),
    W = w + v * 0.8,
    out = `M${24 - w} 25C${24 - W - 1.5} 12 ${24 - W * 0.7} ${top - v} 24 ${top - v}S${24 + W + 1.5} 12 ${24 + w} 25`,
    X = (d) => 24 + (d * w) / 13.5,
    line9 = [
      `C${X(12)} 19 ${X(9)} 16 24 16S${X(-12)} 19 ${X(-13.5)} 25z`,
      `C${X(13)} 22 ${X(12)} 20 ${X(11.5)} 20.5L${X(8)} 21.500L${X(6)} 19.500L${X(2.5)} 21.500L24 19.500L${X(-4)} 21.500L${X(-6.5)} 19.500L${X(-9)} 21.500L${X(-11.5)} 20.5C${X(-12)} 20 ${X(-13)} 22 ${X(-13.5)} 25z`,
      `C${X(13)} 20 ${X(11)} 14 ${X(6)} 11C${X(3)} 17 ${X(-6)} 18.500 ${X(-12)} 20Q${X(-13)} 22 ${X(-13.5)} 25z`,
      `C${X(13)} 22 ${X(12)} 20 ${X(12)} 20C${X(6)} 18.500 ${X(-3)} 17 ${X(-6)} 11C${X(-11)} 14 ${X(-13)} 20 ${X(-13.5)} 25z`,
      `C${X(12.5)} 18 ${X(10)} 12.500 24 12.500S${X(-12.5)} 18 ${X(-13.5)} 25z`,
      `C${X(12)} 20 ${X(12)} 16 ${X(10.5)} 13C${X(6)} ${top + 1} ${X(-6)} ${top + 1} ${X(-10.5)} 13C${X(-12)} 16 ${X(-12)} 20 ${X(-13.5)} 25z`,
    ][L.top || 0];
  s += `<path d="${out}${line9}" fill="${hair}"/>`;
  const comb = hex(mix(K.hairC, 0xffffff, 0.35));
  if (L.top === 2) s += line(`M${X(6)} 11Q${X(5)} 8 ${X(4)} ${top - v + 1.2}M${X(3)} 13Q${X(-4)} 16 ${X(-10)} 17`, comb, 1);
  if (L.top === 3) s += line(`M${X(-6)} 11Q${X(-5)} 8 ${X(-4)} ${top - v + 1.2}M${X(-3)} 13Q${X(4)} 16 ${X(10)} 17`, comb, 1);
  if (L.top === 4) s += line([-7, -2.5, 2.5, 7].map((d) => `M${X(d)} 12.500Q${X(d * 0.9)} 9 ${X(d * 0.6)} ${top - v + 1.4}`).join(''), comb, 1);
  return s;
}
/** The nose from the side: what lies on its back is only seen there. */
function profile(K, f) {
  const n = (k) => num(f[k]),
    h = 6 * n('noseHump'),
    t = 5 * n('noseTip');
  return (
    `<path d="M-2 -2H24C26 5 25 9 24 13Q${27 + h} ${20 - Math.abs(h) * 0.15} ${33 - Math.abs(t) * 0.25} ${27 - t}Q36.500 ${30 - t} 33 ${32 - t * 0.6}Q29 33 26.500 33Q26 36 28.500 37.500Q27 39.500 28 41.500Q27 44 25.500 50H-2z" fill="${hex(K.skin)}" stroke="${hex(mix(K.skin, 0x5a1a10, 0.45))}" stroke-width="1.700"/>` +
    line('M30 30.300q-1.800-1.600-3 .6', hex(mix(K.skin, 0x5a1a10, 0.55)), 1.6) +
    line('M26 39.500q-4 1-6-1.500', '#8a2a28', 1.8) +
    `<ellipse cx="17" cy="15.500" rx="3" ry="4" fill="#20131a"/><circle cx="18" cy="14" r="1.200" fill="#fff"/>` +
    line('M12.500 9q4-3 8-.5', hex(mix(K.hairC, 0x3a2016, 0.35)), 2) +
    `<circle cx="12" cy="29" r="3.600" fill="${hex(K.blush || 0xf08a70)}" opacity=".5"/>`
  );
}
// what the button looks at: [x, y, how near]
const NEAR = { face: [24, 25, 1.12], eyes: [24, 25, 1.5], brows: [24, 21.5, 1.5], nose: [24, 27.5, 1.9], mouth: [24, 35.5, 1.95], beard: [24, 31, 1.18], hair: [24, 20.5, 1.12] };
const arrow = (x, y, turn) => `<path transform="translate(${x} ${y}) rotate(${turn})" d="M-5.500-4.500L0 1.500l5.500-6" stroke="#fff" stroke-width="6"/><path transform="translate(${x} ${y}) rotate(${turn})" d="M-5.500-4.500L0 1.500l5.500-6" stroke="#ff8a1f" stroke-width="3.600"/>`;
/** Where it goes to, for what is hard to see on a small picture. */
const way = (k, d) =>
  k === 'wide' || k === 'eyeGap'
    ? arrow(k === 'wide' ? 4 : 5, k === 'wide' ? 25 : 40, d * 90) + arrow(k === 'wide' ? 44 : 43, k === 'wide' ? 25 : 40, -d * 90)
    : k === 'long'
      ? arrow(40, 6, d > 0 ? 180 : 0) + arrow(40, 43, d > 0 ? 0 : 180)
      : '';
const seen = (page, s, more = '') => {
  const [x, y, k] = NEAR[page];
  return pic(at(s, 24 - k * x, 24 - k * y, k) + more);
};

// ---------------------------------------------------------------- the rows: at most eight buttons with the way back, so two rows on a phone
const PAIRS = {
  face: [
    ['wide', 'Narrower face', 'Wider face'],
    ['long', 'Shorter face', 'Longer face'],
    ['jaw', 'Round chin', 'Strong chin'],
  ],
  eyes: [
    ['eyeBig', 'Smaller eyes', 'Bigger eyes'],
    ['eyeGap', 'Eyes closer together', 'Eyes further apart'],
    ['eyeTilt', 'Eyes that go down', 'Eyes that go up'],
  ],
  brows: [
    ['browThick', 'Thinner eyebrows', 'Thicker eyebrows'],
    ['browArch', 'Straight eyebrows', 'Curved eyebrows'],
    ['browUp', 'Lower eyebrows', 'Higher eyebrows'],
  ],
  nose: [
    ['noseBig', 'Smaller nose', 'Bigger nose'],
    ['noseWide', 'Narrower nose', 'Wider nose'],
    ['noseLong', 'Shorter nose', 'Longer nose'],
  ],
  nose2: [
    ['noseHump', 'Nose with a dip', 'Nose with a hump'],
    ['noseTip', 'Tip of the nose down', 'Tip of the nose up'],
    ['noseBend', 'Nose to one side', 'Nose to the other side'],
  ],
  mouth: [
    ['mouthWide', 'Smaller mouth', 'Wider mouth'],
    ['lips', 'Thinner lips', 'Fuller lips'],
  ],
};
const NAMES = { face: 'Shape of the face', eyes: 'Shape of the eyes', brows: 'Eyebrows', nose: 'Nose', mouth: 'Mouth', beard: 'Beard', hair: 'How the hair lies' },
  BEARDS = ['No beard', 'Stubble', 'Moustache', 'Little chin beard', 'Short beard', 'Long beard'],
  TOPS = [null, 'Fringe', 'Parting on one side', 'Parting on the other side', 'Swept back', 'High forehead'];
/** The things that can be changed, always in this order: from the whole face down, then beard and hair. */
export const PARTS = Object.keys(NAMES);
const clean = (l, k) => {
  const v = l && l[k];
  return Number.isInteger(v) && v > 0 && v < 6 ? v : 0;
};
const valOf = (look, k) => num(k === 'vol' ? look && look.vol : look && isObj(look.f) && look.f[k]);
/** The same look with one number moved by d. In the middle nothing is written, so that an untouched face stays the doll of always. */
export function moved(look, k, d) {
  const v = Math.round(clamp(valOf(look, k) + d, -1, 1) * 8) / 8,
    o = { ...look };
  if (k === 'vol') {
    if (v) o.vol = v;
    else delete o.vol;
    return o;
  }
  const f = isObj(o.f) ? { ...o.f } : {};
  if (v) f[k] = v;
  else delete f[k];
  if (Object.keys(f).length) o.f = f;
  else delete o.f;
  return o;
}
const chosen = (look, k, v) => {
  const o = { ...look };
  if (v) o[k] = v;
  else delete o[k];
  return o;
};
/** The picture of one part, as it is now. */
export const partPic = (K, look, page) =>
  seen(page, head(K, { f: isObj(look && look.f) ? look.f : {}, beard: page === 'beard' ? clean(look, 'beard') || 4 : page === 'mouth' ? 0 : clean(look, 'beard'), top: clean(look, 'top') || (page === 'hair' ? 2 : 0), vol: num(look && look.vol) }, page === 'nose' || page === 'mouth'));
export const partButton = (K, look, page, tap) => ({ id: 'tune-' + page, name: NAMES[page], pic: partPic(K, look, page), tap });
/** One row of choices. set(look, n, end): the new look; n for the sound; end: it was at its end already. go(page | null). */
export function tuneRow(K, look, page, set, go) {
  const back = { id: 'tune-back', name: 'Back', pic: PIC.back, tap: () => go(page === 'nose2' ? 'nose' : null) },
    show = page === 'nose2' ? 'nose' : page;
  if (page === 'beard')
    return [
      back,
      ...BEARDS.map((name, i) => ({ id: 'beard-' + i, name, pic: seen('beard', head(K, { beard: i })), on: clean(look, 'beard') === i, tap: () => set(chosen(look, 'beard', i), i + 2) })),
    ];
  const pair = ([k, less, more]) =>
    [-1, 1].map((d) => {
      const L = k === 'vol' ? { vol: d, top: clean(look, 'top') } : { f: { [k]: d } };
      return {
        id: `${k}-${d < 0 ? 'less' : 'more'}`,
        name: d < 0 ? less : more,
        pic: k === 'noseHump' || k === 'noseTip' ? pic(profile(K, L.f)) : seen(show, head(K, L, show === 'nose' || show === 'mouth'), way(k, d)),
        tap: () => set(moved(look, k, d * STEP), 5 + Math.round(valOf(look, k) * 4) + d, Math.abs(valOf(look, k) + d * STEP) > 1),
      };
    });
  if (page === 'hair')
    return [
      back,
      ...[1, 2, 3, 4, 5].map((i) => ({ id: 'top-' + i, name: TOPS[i], pic: seen('hair', head(K, { top: i })), on: clean(look, 'top') === i, tap: () => set(chosen(look, 'top', clean(look, 'top') === i ? 0 : i), i + 2) })),
      ...pair(['vol', 'Less hair', 'More hair']),
    ];
  return [back, ...PAIRS[page].flatMap(pair), ...(page === 'nose' ? [{ id: 'tune-nose2', name: 'More for the nose', pic: pic(profile(K, { noseHump: 0.8 })), bg: '#fff1c4', tap: () => go('nose2') }] : [])];
}

// ---------------------------------------------------------------- pictures of the mirror
const gold = (x, y, a, b, w = 3.6) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="#dff0ff" stroke="#b97a12" stroke-width="${w + 1.6}"/><ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="#dff0ff" stroke="#ffc638" stroke-width="${w}"/>`;
const star = (x, y, r, c) =>
  `<path d="${Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5,
      q = i % 2 ? r * 0.45 : r;
    return `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`;
  }).join('')}z" fill="${c}" stroke="#fff" stroke-width="1.200"/>`;
const plain = '<circle cx="0" cy="0" r="9.500" fill="#ffd7b0" stroke="#1b2a63" stroke-width="2"/><circle cx="-3.400" cy="-1" r="1.300" fill="#1b2a63"/><circle cx="3.400" cy="-1" r="1.300" fill="#1b2a63"/><path d="M-3.600 3q3.600 3.600 7.200 0" stroke="#1b2a63" stroke-width="1.700"/>';
const someone = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${plain}</g>`;
/** The button in the first row: somebody seen from behind looks into the golden mirror, and there is the doll. */
export const mePic = (K) =>
  pic(
    gold(29, 20, 15.5, 17.5) +
      at(faceIn(K), 15.4, 5.6, 0.56) +
      star(29, 2.8, 5, '#ffc31f') +
      `<path d="M0 48c0-7 5-10 11-10s11 3 11 10z" fill="#3f8fe8" stroke="#fff" stroke-width="1.600"/><circle cx="11" cy="31" r="9.500" fill="#fff"/><circle cx="2.600" cy="32" r="2.200" fill="${hex(K.skin)}"/><circle cx="19.400" cy="32" r="2.200" fill="${hex(K.skin)}"/><circle cx="11" cy="30.500" r="8.300" fill="${hex(K.hairC)}"/>`,
  );
/** Only the skin: a round face without hair, so that nobody takes it for another hair style. */
export const tonePic = (K) =>
  pic(
    `<circle cx="24" cy="24" r="21" fill="${hex(K.skin)}" stroke="${hex(mix(K.skin, 0x5a1a10, 0.3))}" stroke-width="2"/><circle cx="16.500" cy="22" r="2.300" fill="#20131a"/><circle cx="31.500" cy="22" r="2.300" fill="#20131a"/><circle cx="11.500" cy="29" r="3.400" fill="${hex(K.blush)}" opacity=".6"/><circle cx="36.500" cy="29" r="3.400" fill="${hex(K.blush)}" opacity=".6"/><path d="M18 30q6 5.500 12 0" stroke="#8a2a28" stroke-width="2.400"/>`,
  );
/** Half the person, half the doll, less and more: the way to the rows above. */
export const alikePic = (K) =>
  pic(
    at(faceIn(K), 0, -3, 1) +
      `<circle cx="10" cy="38" r="8.500" fill="#2b78f0" stroke="#fff" stroke-width="2"/><path d="M6 38h8" stroke="#fff" stroke-width="3"/><circle cx="38" cy="38" r="8.500" fill="#ff8a1f" stroke="#fff" stroke-width="2"/><path d="M34 38h8M38 34v8" stroke="#fff" stroke-width="3"/>`,
  );
/** What the mirror is missing, as a picture. */
export const SIGNS = {
  dark: pic(
    `<path d="M29 13L4 25v14L33 21z" fill="#ffe88a" opacity=".9"/><path d="M27 11l9-8 9 9-8 9z" fill="#ff8a1f" stroke="${INK}" stroke-width="2.200"/><path d="M41 4l3-2M46 9l2-1M40 17l5 6" stroke="${INK}" stroke-width="2.400"/>` + someone(14, 34, 1.05),
    124,
  ),
  far: pic(someone(9, 12, 0.5) + someone(32, 30, 1.45) + '<path d="M14 17l5 5M20 17v6h-6" stroke="#ff8a1f" stroke-width="3.400"/>', 124),
  two: pic(
    someone(16, 26, 1.12) + `<circle cx="16" cy="26" r="14" stroke="#1f9d57" stroke-width="3.400"/><g opacity=".4">${someone(38, 28, 0.72)}</g>` + '<path d="M33 41h11M40 37l4.500 4-4.500 4" stroke="#ff8a1f" stroke-width="3"/>',
    124,
  ),
  none: pic(
    `<rect x="10" y="4" width="28" height="40" rx="7" fill="#fff" stroke="${INK}" stroke-width="2.600"/><ellipse cx="24" cy="25" rx="11.500" ry="14" stroke="#ffc638" stroke-width="2.600" stroke-dasharray="3.500 4"/>` +
      someone(24, 25, 0.84) +
      '<path d="M3 24h5M5.500 21l3 3-3 3M45 24h-5M42.500 21l-3 3 3 3" stroke="#ff8a1f" stroke-width="2.600"/>',
    124,
  ),
};
