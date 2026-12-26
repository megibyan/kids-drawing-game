// Little pictures for the buttons of the dress-up world: the faces of the children, the places, the tools.
import { pic, at, crayon } from './worldkit.js';
import { newInPicture, pictureOf } from './dress-face.js';

const INK = '#1b2a63',
  hex = (n) => '#' + n.toString(16).padStart(6, '0');
const line = (d, c, w = 2.4, f = 'none') => `<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}"/>`;

// ---- faces: the same skin, hair, hair style and eyes as the figure. A hair style gives [behind the head, before it]; n = its length, 0 short to 2 long
const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`,
  fill = (d, c) => `<path d="${d}" fill="${c}"/>`,
  sides = (f) => f(1) + f(-1),
  X = (s, d) => 24 + s * d,
  SMOOTH = 'M8 25C7 10 17 6 24 6s17 4 16 19c-2-6-6-10.500-16-10.500S10 19 8 25z'; // combed back
const HAIR = {
  fuzz: (c, t, n) => [
    '',
    n
      ? `<path d="M8.800 24C8 14 16 10.300 24 10.300S40 14 39.200 24c-1.500-4.500-5-8-15.200-8S10.300 19.500 8.800 24z" fill="${c}"${n === 1 ? ' opacity=".8"' : ''}/>` +
        (n === 2 ? [-14, -12, -8, -3, 3, 8, 12, 14].map((x) => dot(24 + x, 11 + Math.abs(x) ** 2.2 / 38, 2.7, c)).join('') : '')
      : '',
  ],
  puffs: (c, t, n) => {
    const r = [5.4, 7.5, 9.2][n];
    return [
      '',
      dot(9.5 - (n - 1) * 0.6, 11, r, c) + dot(38.5 + (n - 1) * 0.6, 11, r, c) + fill('M8 25C7 10 17 6 24 6s17 4 16 19c-2-7-6-11-16-11S10 18 8 25z', c),
    ];
  },
  tousle: (c, t, n) => [
    n === 2 ? fill('M8 20c-4 6-3 12-5 16 3 0 5-1 6-3 0 3-1 5-2 7 4 0 7-2 8-5h18c1 3 4 5 8 5-1-2-2-4-2-7 1 2 3 3 6 3-2-4-1-10-5-16z', c) : '',
    n
      ? fill('M7 25C5 17 8 10 13 9c0-3 5-5 8-3 4-4 10-3 11 0 5-1 7 4 6 7 4 3 4 8 3 12-2-3-4-5-6-8-2 2-5 1-6-1-3 3-7 3-9 0-2 3-6 4-8 2-3 2-4 4-5 7z', c)
      : fill('M8.500 23C7 15 10 11 14 10c1-3 5-4 7-2 3-3 8-2 10 1 4 0 7 4 7 7 2 2 2 5 1.500 7-1-3-3-5-5-6-2 1-4 1-5-1-3 2-6 2-8 0-2 2-5 2-7 1-2 1-5 3-6 6z', c),
  ],
  bowl: (c, t, n) => [
    n === 2 ? fill('M6 22l1 12c2 2 6 2 8 0h18c2 2 6 2 8 0l1-12z', c) : '',
    [
      fill('M8.500 23C7 11 16 7 24 7s17 4 15.500 16c-1-2-1.500-3-2-5-9 2-18 2-27 0 0 2-1 3-2 5z', c),
      fill('M7 27C5 10 16 6 24 6s19 4 17 21c-2-2-3-5-3-8-9 2-19 2-28 0 0 3-1 6-3 8z', c),
      fill('M6 30C4 10 15 5.500 24 5.500S44 10 42 30c-3-2-4-6-4-10-9 2-19 2-28 0 0 4-1 8-4 10z', c),
    ][n],
  ],
  bob: (c, t, n) => {
    const y = [32, 37, 42][n];
    return [
      fill(`M7 24C5 9 15 5 24 5s19 4 17 19l1 ${y - 26}c0 4-6 5-9 2H15c-3 3-9 2-9-2z`, c),
      fill('M8 27C7 13 14 7.500 24 7.500S41 13 40 27c-2-2-3-5-3.500-8C29 19 21 16 17 11c-1 6-4 11-9 16z', c),
    ];
  },
  long: (c, t, n) => [
    n === 1
      ? fill('M7 26C5 8 16 5 24 5s19 3 17 21l1 16c-3 3-8 3-10 1H16c-3 2-7 2-10-1z', c)
      : n
        ? fill('M7 26C5 8 16 5 24 5s19 3 17 21l2 21H5z', c)
        : fill('M7 26C5 8 16 5 24 5s19 3 17 21v8c-3 3-7 3-9 1H16c-2 2-6 2-9-1z', c),
    fill('M9 24C9 12 16 8 24 8s15 4 15 16c-2-3-3-5-4-6-7 1.500-15 1.500-22 0-1 1-3 3-4 6z', c),
  ],
  wavy: (c, t, n) => {
    const rows = [3, 4, 6][n],
      side = (s) => {
        let d = `M24 5C${X(s, 12)} 5 ${X(s, 18)} 11 ${X(s, 17)} 20`;
        for (let i = 0; i < rows; i++) d += `q${s * 5} 2.300 ${s * (i % 2 ? -1 : 1)} 4.600`;
        return d + `L24 ${20 + rows * 4.6}z`;
      };
    return [fill(side(1), c) + fill(side(-1), c), fill('M8 27C6 13 15 7 24 7s18 6 16 20c-1-5-3-8-6-9-6-1-9-4-10-6.500-2 3.500-6 6-10 6.500-3 2-5 5-6 9z', c)];
  },
  curly: (c, t, n) => [
    n === 2 ? sides((s) => [22, 27, 32, 37].map((y, i) => dot(X(s, 15.5 + (i % 2) * 1.6), y, 4.2, c) + dot(X(s, 11), y + 2, 4, c)).join('')) : '',
    (n
      ? [
          [10, 19],
          [11, 12],
          [17, 8],
          [24, 7],
          [31, 8],
          [37, 12],
          [38, 19],
          [20, 12],
          [28, 12],
        ]
      : [
          [10, 18],
          [12, 13],
          [16, 10.5],
          [21, 9],
          [27, 9],
          [32, 10.5],
          [36, 13],
          [38, 18],
          [20, 12],
          [28, 12],
        ]
    )
      .map(([x, y]) => dot(x, y, n ? 5 : 3.4, c))
      .join(''),
  ],
  afro: (c, t, n) => {
    const r = [15.5, 18, 20.5][n],
      m = [19, 20, 21][n];
    return [
      dot(24, m, r - 1, c) +
        Array.from({ length: 16 }, (_, i) =>
          dot((24 + Math.sin((i * Math.PI) / 8) * (r - 2)).toFixed(1), (m - Math.cos((i * Math.PI) / 8) * (r - 2)).toFixed(1), 4, c),
        ).join(''),
      fill('M8 25C7 10 17 7 24 7s17 3 16 18c-2-5-4-8-7-9.500-6-1.500-12-1.500-18 0C12 17 10 20 8 25z', c),
    ];
  },
  locs: (c, t, n) => {
    const y = [31, 38, 46][n],
      g = (d) => `<path d="${d}" stroke="${c}" stroke-width="4"/>`;
    return [
      sides((s) => [16, 12.5, 9].map((x, i) => g(`M${X(s, x)} 18L${X(s, x + 0.8)} ${y - i}`)).join('') + dot(X(s, 13.2), y - 1.5, 2.1, t)),
      fill('M8 24C7 10 17 6 24 6s17 4 16 18c-2-5-5-8-8-9-4 0-6-1-8-2.500-2 1.500-5 2.500-8 2.500-3 1-6 4-8 9z', c),
    ];
  },
  braids: (c, t, n) => {
    const l = [
      [28, 33],
      [28, 33, 38],
      [27, 32, 37, 42],
    ][n];
    return [
      [8, 40].map((x) => l.map((y) => dot(x, y, 3.7, c)).join('') + dot(x, l[l.length - 1] + 3.5, 2, t)).join(''),
      fill('M8 25C7 10 17 6 24 6s17 4 16 19c-2-6-7-10-13-12-7 2-16 5-19 12z', c),
    ];
  },
  pony: (c, t, n) => [
    fill(
      [
        'M24 8c4-7 14-7 17-1 2 5 1 10 3 14-5 0-9-3-11-8z',
        'M24 8c4-8 15-8 18-1 3 8 0 17 4 27-7-1-11-7-12-15z',
        'M24 8c4-8 16-8 19 0 3 11-1 24 4 38-9-2-13-12-13-24z',
      ][n],
      c,
    ),
    fill(SMOOTH, c) + `<circle cx="28" cy="7" r="2.600" fill="${t}"/>`,
  ],
  buns: (c, t, n) => {
    const r = [4.6, 6.2, 6.2][n];
    return [
      n === 2
        ? sides((s) =>
            fill(`M${X(s, 13)} 9c${s * 7} 3 ${s * 8} 14 ${s * 9} 25-${s < 0 ? -4 : 4} 0-${s < 0 ? -8 : 8}-6-${s < 0 ? -8 : 8}-14z`.replace(/--/g, ''), c),
          )
        : '',
      fill('M8 25C7 10 17 6 24 6s17 4 16 19c-2-6-7-10-16-12.500C15 15 10 19 8 25z', c) +
        sides(
          (s) =>
            dot(X(s, 13), 8.5, r, c) +
            line(`M${X(s, 13 - r * 0.45)} 8.500a${r * 0.45} ${r * 0.45} 0 1 1 ${s * r * 0.5} ${r * 0.45}`, 'rgba(255,255,255,.38)', 1.4),
        ),
    ];
  },
  bun: (c, t, n) => {
    const r = [4.4, 6, 7.4][n];
    return [
      '',
      dot(24, 7.6 - n * 0.4, r, c) +
        line(`M${24 - r * 0.45} ${7.4 - n * 0.4}a${r * 0.45} ${r * 0.45} 0 1 1 ${r * 0.5} ${r * 0.45}`, 'rgba(255,255,255,.38)', 1.4) +
        fill('M8 26C7 14 16 10 24 10s17 4 16 16c-2-6-6-10-16-10S10 20 8 26z', c) +
        (n ? sides((s) => line(`M${X(s, 14.6)} 22c${s * 2} ${3 + n} ${-s} ${5 + n} ${s * 0.6} ${7 + n * 3}`, c, 2.6)) : ''),
    ];
  },
};
let grads = 0;
/** One eye of the drawn face. near: seen close, with everything that tells the shapes apart. */
function eyeOf(K, x, near) {
  const s = x < 24 ? -1 : 1,
    iris = near || K.eyed ? hex(K.iris) : null,
    y = 28,
    ink = '#20131a',
    shine = (k = 1) => dot(x - 0.7 * k, y - 1.3 * k, 1 * k, '#fff'),
    ball = (rx, ry) =>
      `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${ink}"/>` +
      (iris
        ? `<ellipse cx="${x}" cy="${y + ry * 0.12}" rx="${rx * 0.78}" ry="${ry * 0.76}" fill="${iris}"/><ellipse cx="${x}" cy="${y}" rx="${rx * 0.42}" ry="${ry * 0.44}" fill="${ink}"/>`
        : '');
  if (K.eye === 'big')
    return (
      ball(3.3, 4.1) +
      shine(1.35) +
      fill(`M${x + 1.2} ${y + 0.2}q.200 1.400 1.400 1.600q-1.200.200-1.400 1.600q-.200-1.400-1.400-1.600q1.200-.200 1.400-1.600z`, '#fff')
    );
  if (K.eye === 'almond')
    return (
      `<path d="M${x - s * 3.7} ${y + 1.3}Q${x - s * 0.5} ${y - 4.2} ${x + s * 4.1} ${y - 1.9}Q${x + s * 1.5} ${y + 3.9} ${x - s * 3.7} ${y + 1.3}z" fill="#fff" stroke="${ink}" stroke-width=".9"/>` +
      `<g transform="translate(${x * 0.28} ${y * 0.28 - 0.15}) scale(.72)">${ball(2.9, 3.2)}</g>` +
      shine(0.75) +
      line(`M${x - s * 3.7} ${y + 1.3}Q${x - s * 0.5} ${y - 4.2} ${x + s * 4.4} ${y - 2.3}`, ink, 1.1)
    );
  if (K.eye === 'sleepy')
    return (
      ball(2.7, 3.2) + shine(0.8) + fill(`M${x - 3.4} ${y - 4}h6.800v3.300h-6.800z`, hex(K.skin)) + line(`M${x - 3.2} ${y - 0.7}q3.200-1 6.400 0`, ink, 1.1)
    );
  if (K.eye === 'lashes')
    return (
      ball(2.6, 3.4) +
      shine() +
      line(`M${x + s * 1.2} ${y - 3}l${s * 1.1}-1.600M${x + s * 2} ${y - 2.1}l${s * 1.7}-1.200M${x + s * 2.5} ${y - 0.9}l${s * 1.9}-.500`, ink, 0.9)
    );
  if (K.eye === 'dots')
    return (
      dot(x, y, 1.65, ink) + (iris ? `<path d="M${x - 1.1} ${y + 0.5}a1.200 1.200 0 0 0 2.200 0z" fill="${iris}"/>` : '') + dot(x - 0.5, y - 0.6, 0.55, '#fff')
    );
  return ball(2.5, 3.3) + shine();
}
const FRAME = {
  4: ['#e8404f', (x) => `<circle cx="${x}" cy="28" r="5"/>`],
  8: ['#2f7fe0', (x) => `<rect x="${x - 5.2}" y="23.600" width="10.400" height="8.800" rx="2.600"/>`],
  16: ['#4a2f28', (x) => `<rect x="${x - 5.8}" y="22.600" width="11.600" height="10.800" rx="4"/>`],
};
const frameOf = (K) => FRAME[K.extra & 12 || K.extra & 16];
function extrasOf(K) {
  let s = '';
  if (K.extra & 1)
    s += [
      [15, 31.5],
      [17.5, 33],
      [19.5, 31.3],
      [28.5, 31.3],
      [30.5, 33],
      [33, 31.5],
    ]
      .map(([x, y]) => dot(x, y, 0.65, 'rgba(120,50,20,.55)'))
      .join('');
  const g = frameOf(K);
  if (g)
    s += `<g stroke="${g[0]}" stroke-width="1.700">${g[1](17.5)}${g[1](30.5)}<path d="M22.500 27.500q1.500-1 3 0M9.500 26.500l3 .800M38.500 26.500l-3 .800"/></g>`;
  return s;
}
/** The face as the inside of a picture of 48 x 48. K = child of CAST or withLook(). close: only the eyes, big. */
export function faceIn(K, close) {
  const id = 'hg' + grads++,
    two = K.endC !== undefined,
    [behind, front] = HAIR[K.hair](two ? `url(#${id})` : hex(K.hairC), hex(K.tie), K.len ?? 1),
    rosy = (K.extra & 2) > 0,
    cheek = (x) =>
      rosy ? dot(x, 33, 3.7, '#ff5a6e').replace('/>', ' opacity=".62"/>') : `<circle cx="${x}" cy="33" r="2.800" fill="${hex(K.blush)}" opacity=".55"/>`;
  const defs = two
      ? `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="4" x2="0" y2="${['puffs', 'bun', 'buns', 'afro', 'fuzz', 'curly', 'tousle', 'bowl'].includes(K.hair) && K.len < 2 ? 24 : 42}"><stop offset=".3" stop-color="${hex(K.hairC)}"/><stop offset=".85" stop-color="${hex(K.endC)}"/></linearGradient></defs>`
      : '';
  if (newInPicture(K)) {
    // a person from the magic mirror
    const m = pictureOf(K, { behind, front, cheek, eye: (x) => eyeOf(K, x, close), freckles: extrasOf({ extra: K.extra & 1 }), frame: frameOf(K) });
    return defs + (close ? at(m, -23.5, -29.5, 1.98) : m);
  }
  const s =
    defs +
    behind +
    `<path d="M13 47c1-6 5-8 11-8s10 2 11 8z" fill="${hex(K.suit)}"/><circle cx="9" cy="28" r="2.700" fill="${hex(K.skin)}"/><circle cx="39" cy="28" r="2.700" fill="${hex(K.skin)}"/><path d="M9 26c0-9 7-13 15-13s15 4 15 13-6 15-15 15S9 35 9 26z" fill="${hex(K.skin)}"/>` +
    cheek(13.5) +
    cheek(34.5) +
    eyeOf(K, 17.5, close) +
    eyeOf(K, 30.5, close) +
    line('M20 34.500c2 2.300 6 2.300 8 0', '#8a2a28', 1.8) +
    extrasOf(K) +
    front;
  return close ? at(s, -23.5, -29.5, 1.98) : s;
}
export const faceOf = (K, s = 86, close = false) => pic(faceIn(K, close), s);

// ---- things to wear and to do
const doll = `<circle cx="24" cy="10" r="7" fill="#ffd2ac" stroke="${INK}" stroke-width="2"/><path d="M24 17v14M24 21l-11 7M24 21l11 7M24 30l-5 14M24 30l5 14" stroke="${INK}" stroke-width="3.400"/>`;
const small = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ff8a1f" stroke="#fff" stroke-width="1.600"/>`;
const dress = (c) => `<path d="M17 8c3 3 11 3 14 0l3 9-4 1 8 21c-9 4-19 4-28 0l8-21-4-1z" fill="${c}" stroke="${INK}" stroke-width="2.200"/>`;
const cape = (c) =>
  `<path d="M18 7h12l8 32c-3-2-5-2-7 1-2-3-5-3-7 0-2-3-5-3-7 0-2-3-4-3-7-1z" fill="${c}" stroke="${INK}" stroke-width="2.200"/><circle cx="24" cy="8.500" r="3" fill="#ffc93c" stroke="${INK}" stroke-width="1.600"/>`;
const star = (x, y, r, c) =>
  `<path d="${Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5,
      q = i % 2 ? r * 0.46 : r;
    return (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1);
  }).join('')}z" fill="${c}"/>`;
const cloth = (inner) => `<rect x="5" y="5" width="38" height="38" rx="9" fill="#ff9ed2" stroke="${INK}" stroke-width="2.200"/>` + inner;
const bare = (x) =>
  `<g transform="translate(${x} 3) scale(.86)"><circle cx="24" cy="9" r="7.500" fill="#ffd2ac" stroke="${INK}" stroke-width="2.400"/><path d="M19 18h10l6 11-4 2-3-4 1 15h-4l-1-9-1 9h-4l1-15-3 4-4-2z" fill="#8fe0c8" stroke="${INK}" stroke-width="2.200"/></g>`;
const flying = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(.56)">${dress('#ff7eb6')}</g>`;
const flake = (x, y, r, c, w = 3.4) =>
  `<g transform="translate(${x} ${y})" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none">${[0, 60, 120, 180, 240, 300].map((a) => `<path transform="rotate(${a})" d="M0 0V${-r}M0 ${-r * 0.55}l${r * 0.3} ${-r * 0.28}M0 ${-r * 0.55}l${-r * 0.3} ${-r * 0.28}"/>`).join('')}</g>`;
const gown = (x) =>
  `<path d="M18 6l3 3h6l3-3 8 5-4 7-4-2 1 4 8 21q-15 6-30 0l8-21 1-4-4 2-4-7z" fill="#ff7ab8" stroke="${INK}" stroke-width="2.200" stroke-linejoin="round"/>${x}`;
export const ART = {
  undress: pic(bare(-10) + flying(20, 1, 12) + line('M22 41c6 4 13 2 17-6', '#ff8a1f', 4) + '<path d="M44 37l-5-9-6 7z" fill="#ff8a1f"/>', 80),
  redress: pic(bare(-10) + flying(20, 1, 12) + line('M41 32c-1 9-8 12-14 9', '#1f9d57', 4) + '<path d="M28 35l-8 5 8 7z" fill="#1f9d57"/>', 80),
  more: pic(line('M16 9l17 15-17 15', '#2b78f0', 7)),
  before: pic(line('M32 9L15 24l17 15', '#2b78f0', 7)),
  front: pic(at(dress('#ff7eb6'), -4, 0) + crayon(30, 41, '#2b78f0')),
  back: pic(at(cape('#e8505a'), -4, 0) + crayon(30, 41, '#2b78f0')),
  wardrobe: pic(
    `<rect x="7" y="4" width="34" height="38" rx="4" fill="#c98d58" stroke="${INK}" stroke-width="2.400"/><path d="M11 44v-2M37 44v-2" stroke="${INK}" stroke-width="3"/><rect x="11" y="8" width="26" height="30" rx="2" fill="#7a4a30"/><path d="M12 12h24" stroke="#e8c08a" stroke-width="2"/><path d="M16 14l-3 16h8l-2-16z" fill="#ff7eb6"/><path d="M24 14l-2.500 11h6.500l-2-11z" fill="#6fd0ff"/><path d="M31 14l-2 18h6l-2-18z" fill="#ffd23d"/>`,
  ),
  show: pic(
    `<path d="M4 6h40v8c-4 4-8 0-10 0-3 4-7 4-10 0-3 4-7 4-10 0-2 0-6 4-10 0z" fill="#e23f5c" stroke="${INK}" stroke-width="2"/><path d="M4 12c2 10 2 20 0 30h7c2-10 1-20-2-28zM44 12c-2 10-2 20 0 30h-7c-2-10-1-20 2-28z" fill="#e23f5c" stroke="${INK}" stroke-width="2"/><path d="M12 42h24" stroke="#c98d58" stroke-width="5"/>${star(24, 27, 10, '#ffc31f')}`,
  ),
  again: pic(line('M38 24a14 14 0 1 1-5-10.700', '#2b78f0', 5.5) + '<path d="M36 4v12H24z" fill="#2b78f0"/>', 78),
  twirl: pic(at(dress('#8a4be6'), 5, 2, 0.78) + line('M5 33c4 12 34 12 38 0', '#ff8a1f', 3.6) + '<path d="M46 36l-3-8-5 6z" fill="#ff8a1f"/>'),
  special: pic(star(24, 25, 19, '#ffc31f') + star(24, 25, 9, '#fff3b8') + star(41, 9, 5, '#ff7eb6') + star(7, 10, 4, '#6fd0ff')),
  light: (c) =>
    `<span style="display:block;position:relative;width:76px;height:76px"><span style="position:absolute;left:8px;top:32px;width:60px;height:42px;background:${c};clip-path:polygon(32% 0,68% 0,100% 100%,0 100%);border-radius:0 0 14px 14px"></span>${pic(`<path d="M15 6h18l3 13H12z" fill="#5a6aa8" stroke="${INK}" stroke-width="2.400"/><path d="M24 6V2" stroke="${INK}" stroke-width="3"/>`, 76).replace('<svg ', '<svg style="position:absolute;left:0;top:0" ')}</span>`,
  piece: pic(
    at(
      `<path d="M24 4l9 12h-5l9 12h-9v8h-8v-8h-9l9-12h-5z" fill="#46b86a" stroke="${INK}" stroke-width="2.200"/><path d="M14 40h20" stroke="#c98d58" stroke-width="5"/>`,
      -5,
      2,
    ) + crayon(33, 41, '#e8408a'),
  ),
  wall: pic(
    `<rect x="4" y="7" width="40" height="29" rx="3" fill="#dff3ff" stroke="#c98d58" stroke-width="3.600"/><path d="M8 32c6-9 11-8 15-2 4-5 9-6 17 2z" fill="#6cc86a"/><circle cx="14" cy="15" r="4" fill="#ffc93c"/>` +
      crayon(33, 43, '#e8408a'),
  ),
  motif: pic(crayon(24, 42, '#e8408a', 1.1) + star(12, 14, 9, '#ffc31f'), 46),
  free: pic(line('M7 36c4-14 9-14 9-5s7 7 8-3 7-8 8-1', '#e8408a', 4) + crayon(33, 30, '#2b78f0', 1.15)),
  pen: pic(crayon(24, 42, '#2b78f0', 1.2), 42),
  star: pic(flake(24, 24, 19, '#2b78f0')),
  sew: [
    pic(cloth([14, 24, 34].map((y, j) => [13, 24, 35].map((x) => (j % 2 && x > 30 ? '' : flake(x + (j % 2) * 5.5, y, 5, '#fff', 1.6))).join('')).join(''))),
    pic(cloth(flake(24, 25, 13, '#fff', 2.6))),
    pic(cloth([13, 24, 35].map((x) => flake(x, 35, 5, '#fff', 1.7)).join(''))),
  ],
  cut: {
    plain: pic(gown('')),
    pleats: pic(gown('<path d="M20 20L12 42M22.500 20L18.500 42M25.500 20L29.500 42M28 20L36 42" stroke="#a81f5c" stroke-width="2" fill="none"/>')),
    frills: pic(gown('<path d="M15 26q2.250 4 4.500 0t4.500 0 4.500 0 4.500 0M12 34q3 4 6 0t6 0 6 0 6 0" stroke="#a81f5c" stroke-width="2.200" fill="none"/>')),
    quilt: pic(gown('<path d="M17 24l16 16M23 19l14 15M12 34l8 8M31 24L15 40M25 19L11 34M36 34l-8 8" stroke="#a81f5c" stroke-width="1.700" fill="none"/>')),
    petals: pic(gown('<path d="M16 25a4 4 0 0 0 8 0 4 4 0 0 0 8 0M12.500 32a3.800 4 0 0 0 7.600 0 3.800 4 0 0 0 7.700 0 3.800 4 0 0 0 7.700 0M11 38.500a3.300 4 0 0 0 6.500 0 3.300 4 0 0 0 6.500 0 3.300 4 0 0 0 6.500 0 3.300 4 0 0 0 6.500 0" stroke="#a81f5c" stroke-width="1.800" fill="none"/>')),
  },
  rep: [
    pic(cloth([14, 24, 34].map((y, j) => [13, 24, 35].map((x) => (j % 2 && x > 30 ? '' : star(x + (j % 2) * 5.5, y, 4.6, '#fff'))).join('')).join(''))),
    pic(cloth(star(24, 24, 13, '#fff'))),
    pic(cloth([15, 33].map((y) => [12, 20, 28, 36].map((x) => star(x, y, 4.4, '#fff')).join('')).join(''))),
  ],
  swap: pic(
    `<circle cx="15" cy="17" r="9" fill="#ffd2ac" stroke="${INK}" stroke-width="2.200"/><path d="M6 16c0-9 17-10 18 0-6-3-12-3-18 0z" fill="#c2521b"/><circle cx="33" cy="31" r="9" fill="#a3653c" stroke="${INK}" stroke-width="2.200"/><path d="M24 30c0-9 17-10 18 0-6-3-12-3-18 0z" fill="#2a1712"/>` +
      line('M29 8c6 0 10 3 11 9M19 41c-6 0-10-3-11-9', '#ff8a1f', 3),
  ),
  where: pic(doll + small(24, 3.8) + small(24, 25) + small(10, 29) + small(37, 13)),
  at: {
    head: pic(doll + `<path d="M15 6l1-6 4 4 4-5 4 5 4-4 1 6z" transform="translate(0 1.500)" fill="#ffc31f" stroke="${INK}" stroke-width="1.600"/>`),
    face: pic(doll + `<path d="M15 9c4-2 14-2 18 0 0 5-5 5-9 2-4 3-9 3-9-2z" fill="#ff8a1f" stroke="${INK}" stroke-width="1.200"/>`),
    body: pic(doll + `<path d="M20 18h8l7 19H13z" fill="#ff8a1f" stroke="${INK}" stroke-width="1.600"/>`),
    back: pic(`<path d="M20 17h8l10 25H10z" fill="#ff8a1f" stroke="${INK}" stroke-width="1.600"/>` + doll),
    wings: pic(
      `<path d="M24 22C16 8 4 8 4 18c0 7 6 8 9 8-5 3-4 10 1 10 5 0 9-6 10-14 1 8 5 14 10 14 5 0 6-7 1-10 3 0 9-1 9-8 0-10-12-10-20 4z" fill="#ff8a1f" stroke="${INK}" stroke-width="1.600"/>` +
        doll,
    ),
    hand: pic(doll + `<path d="M31 22h11c0 9-2 12-5.500 15-3.500-3-5.500-6-5.500-15z" fill="#ff8a1f" stroke="${INK}" stroke-width="1.600"/>`),
  },
};
const SETS = {
  castle: `<rect x="3" y="3" width="42" height="42" rx="9" fill="#9fdcff"/><path d="M8 40V18h4v3h4v-3h4v3h8v-3h4v3h4v-3h4v22z" fill="#c8b2c0" stroke="${INK}" stroke-width="2"/><path d="M20 40v-8a4 4 0 0 1 8 0v8z" fill="#7a4a58"/><path d="M14 18V8l8 3-8 3z" fill="#e8505a"/><path d="M34 18V8l8 3-8 3z" fill="#e8505a"/>`,
  city: `<rect x="3" y="3" width="42" height="42" rx="9" fill="#3a4a9c"/><circle cx="36" cy="12" r="5" fill="#ffe9a0"/><path d="M6 41V22h10v19z" fill="#d86a5a"/><path d="M17 41V13h11v28z" fill="#8c98d0"/><path d="M29 41V26h13v15z" fill="#e0a058"/><path d="M9 27h1M13 27h.1M9 33h1M13 33h.1M20 18h1M25 18h.1M20 24h1M25 24h.1M20 30h1M25 30h.1M33 31h1M38 31h.1M33 36h1M38 36h.1" stroke="#ffe9a0" stroke-width="3"/>`,
  sea: `<rect x="3" y="3" width="42" height="42" rx="9" fill="#9fe0ff"/><path d="M23 30V7" stroke="#8a5a34" stroke-width="3"/><path d="M25 8c9 3 12 9 11 17H25z" fill="#fff"/><path d="M21 11c-6 3-9 8-9 14h9z" fill="#e8505a"/><path d="M8 28h32c-2 6-5 9-8 9H16c-4 0-7-4-8-9z" fill="#b5774a" stroke="${INK}" stroke-width="2"/><path d="M4 39c4-4 7-4 10 0 3-4 7-4 10 0 3-4 7-4 10 0 3-4 7-4 10 0v1c0 3-2 5-6 5H10c-4 0-6-2-6-5z" fill="#2a9ad4"/>`,
  own: `<rect x="3" y="3" width="42" height="42" rx="9" fill="#ffe9c4"/><rect x="8" y="9" width="32" height="23" rx="2" fill="#fff" stroke="#c98d58" stroke-width="3"/><path d="M12 28c3-9 6 2 9-7s6 6 9-3 4 2 6 1" stroke="#e8408a" stroke-width="3"/><path d="M14 34l-3 8M34 34l3 8" stroke="#c98d58" stroke-width="3"/>`,
};
export const setPic = (id) => pic(SETS[id] || SETS.castle);
/** Silk and glass as pictures for the choice of materials on the painting table. */
export const FABRICS = {
  glass: pic(
    `<path d="M7 12c8-6 12 4 20-1s10-4 14-1v26c-6-4-9 3-16 2s-11-5-18 1z" fill="#ff7eb6" stroke="${INK}" stroke-width="2.200"/><path d="M14 14c3 8-2 13 1 21M24 14c3 8-2 13 1 21M34 12c3 8-2 13 1 21" stroke="#ffd2ea" stroke-width="3.400"/>`,
  ),
  candy: pic(
    `<path d="M24 4l15 11-4 20-11 9-11-9-4-20z" fill="#bff0ff" fill-opacity=".85" stroke="${INK}" stroke-width="2.200"/><path d="M9 15l15 6 15-6M24 21v23M24 21L13 35M24 21l11 14" stroke="#fff" stroke-width="2.200"/><path d="M16 10l5-2" stroke="#fff" stroke-width="3.600"/>`,
  ),
};

// ---- the editor of a child
const hairOnly = (K, c) => {
  const [b, f] = HAIR[K.hair](c, hex(K.tie), K.len ?? 1);
  return b + `<path d="M9 26c0-9 7-13 15-13s15 4 15 13-6 15-15 15S9 35 9 26z" fill="#dfe5f2"/>` + f;
};
const arrow = (x, y, k, turn) =>
  `<path transform="translate(${x} ${y}) rotate(${turn}) scale(${k})" d="M0-8l7 8H3v8h-6V0h-4z" fill="#ff8a1f" stroke="#fff" stroke-width="1.500"/>`;
const comb = `<g transform="translate(35 35) rotate(-38)"><rect x="-10" y="-5" width="20" height="5.500" rx="2" fill="#2b78f0" stroke="#fff" stroke-width="1.200"/><path d="M-8 1v6M-4.800 1v6M-1.600 1v6M1.600 1v6M4.800 1v6M8 1v6" stroke="#fff" stroke-width="3.400"/><path d="M-8 1v6M-4.800 1v6M-1.600 1v6M1.600 1v6M4.800 1v6M8 1v6" stroke="#2b78f0" stroke-width="2"/></g>`;
const drop = (x, y, c, k = 1) =>
  `<path transform="translate(${x} ${y}) scale(${k})" d="M0-8c4 5 6 7.500 6 10.500a6 6 0 0 1-12 0C-6-.500-4-3 0-8z" fill="${c}" stroke="#fff" stroke-width="1.600"/>`;
export const EDIT = {
  mirror: (K) =>
    pic(
      `<ellipse cx="23" cy="25" rx="19" ry="21" fill="#dff0ff" stroke="#f0ad2e" stroke-width="4.600"/>` +
        at(faceIn(K), 6, 8.500, 0.72) +
        `<path d="M10 20c1-6 4-10 8-12" stroke="#fff" stroke-width="2.600"/>` +
        star(23, 4, 6, '#ffc31f') +
        star(41, 38, 7.500, '#ff6fae') +
        star(43, 25, 4, '#6fd0ff'),
    ),
  wand: pic(`<path d="M8 41L27 21" stroke="#fff" stroke-width="9"/><path d="M8 41L27 21" stroke="#8a4be6" stroke-width="5.500"/>` + star(31, 16, 14, '#ffc31f') + star(9, 14, 5, '#ff6fae') + star(41, 36, 5, '#6fd0ff')),
  open: (K) => pic(at(faceIn(K), -3, -3, 0.94) + comb + star(41, 9, 7, '#ffc31f')),
  hair: (K) => pic(at(hairOnly(K, hex(K.hairC)), -2, -1, 0.94) + comb),
  len: (K) =>
    pic(
      at(hairOnly({ ...K, len: 2 }, hex(K.hairC)), -1, 4, 0.8) +
        `<path d="M42 14v20" stroke="#ff8a1f" stroke-width="4"/>` +
        arrow(42, 11, 0.95, 0) +
        arrow(42, 37, 0.95, 180),
    ),
  hairC: (K) => pic(at(hairOnly(K, hex(K.hairC)), -3, -2, 0.9) + drop(38, 21, '#ff6fae', 0.9) + drop(29, 38, '#4fd3ac', 0.9) + drop(41, 38, '#3d86ee', 0.9)),
  eye: (K) =>
    pic(`<rect x="1" y="9" width="46" height="30" rx="13" fill="${hex(K.skin)}"/>` + at(eyeOf(K, 17.5, true) + eyeOf(K, 30.5, true), -21.6, -29.2, 1.9)),
  iris: (K) =>
    pic(
      `<ellipse cx="24" cy="24" rx="21" ry="17" fill="#fff" stroke="${INK}" stroke-width="2.600"/>` +
        ['#4fb6dc', '#2f8f6a', '#b9791f', '#8a5fd0']
          .map((c, i) => `<path d="M24 24V11a13 13 0 0 1 13 13z" fill="${c}" transform="rotate(${i * 90} 24 24)"/>`)
          .join('') +
        dot(24, 24, 6, '#20131a') +
        dot(20.5, 20, 3, '#fff'),
    ),
  skin: () =>
    pic(
      ['#50301f', '#a3653c', '#e2a878', '#ffdcc6']
        .map(
          (c, i) =>
            `<circle cx="${[15, 33, 15, 33][i]}" cy="${[15, 15, 33, 33][i]}" r="11" fill="${c}" stroke="#fff" stroke-width="1.600"/>` +
            `<path d="M${[15, 33, 15, 33][i] - 4} ${[17, 17, 35, 35][i]}q4 4 8 0" stroke="${i ? '#7a2a20' : '#f0c0a8'}" stroke-width="1.700"/>`,
        )
        .join(''),
    ),
  extra: (K) =>
    pic(
      `<rect x="1" y="7" width="46" height="35" rx="14" fill="${hex(K.skin)}"/>` +
        at(`<g stroke="#e8404f" stroke-width="2">${FRAME[4][1](17.5)}${FRAME[4][1](30.5)}<path d="M22.500 27.500q1.500-1 3 0"/></g>`, -14.4, -24, 1.6) +
        [10, 14, 18, 30, 34, 38].map((x, i) => dot(x, 34 + (i % 3 === 1 ? 2.5 : 0), 1.3, 'rgba(120,50,20,.6)')).join(''),
    ),
  dice: pic(
    `<g transform="rotate(-12 24 24)"><rect x="8" y="8" width="32" height="32" rx="8" fill="#fff" stroke="${INK}" stroke-width="2.600"/>${[
      [16, 16, '#e8404f'],
      [32, 16, '#2b78f0'],
      [24, 24, '#ffb31f'],
      [16, 32, '#1f9d57'],
      [32, 32, '#9258e2'],
    ]
      .map(([x, y, c]) => dot(x, y, 3.6, c))
      .join('')}</g>` + star(42, 8, 5, '#ffc31f'),
  ),
  undo: (K) =>
    pic(
      at(faceIn(K), -2, -3, 0.86) +
        at(
          '<path d="M12 40h15a11 11 0 0 0 0-22H12" stroke="#fff" stroke-width="10"/><path d="M12 40h15a11 11 0 0 0 0-22H12" stroke="#2b78f0" stroke-width="6"/><path d="M20 6L7 18l13 12z" fill="#2b78f0" stroke="#fff" stroke-width="2"/>',
          22,
          22,
          0.55,
        ),
    ),
};
