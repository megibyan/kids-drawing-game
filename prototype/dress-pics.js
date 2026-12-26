// Little pictures for the buttons of the dress-up world: the faces of the children, the places, the tools.
import { pic, at, crayon } from './worldkit.js';

const INK = '#1b2a63',
  hex = (n) => '#' + n.toString(16).padStart(6, '0');
const line = (d, c, w = 2.4, f = 'none') => `<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}"/>`;

// ---- faces: the same skin, hair and hair style as the figure
const HAIR = {
  puffs: (c) => [
    '',
    `<circle cx="9.500" cy="11" r="7.500" fill="${c}"/><circle cx="38.500" cy="11" r="7.500" fill="${c}"/>` +
      `<path d="M8 25C7 10 17 6 24 6s17 4 16 19c-2-7-6-11-16-11S10 18 8 25z" fill="${c}"/>`,
  ],
  tousle: (c) => [
    '',
    `<path d="M7 25C5 17 8 10 13 9c0-3 5-5 8-3 4-4 10-3 11 0 5-1 7 4 6 7 4 3 4 8 3 12-2-3-4-5-6-8-2 2-5 1-6-1-3 3-7 3-9 0-2 3-6 4-8 2-3 2-4 4-5 7z" fill="${c}"/>`,
  ],
  long: (c) => [
    `<path d="M7 26C5 8 16 5 24 5s19 3 17 21l1 16c-3 3-8 3-10 1H16c-3 2-7 2-10-1z" fill="${c}"/>`,
    `<path d="M9 24C9 12 16 8 24 8s15 4 15 16c-2-3-3-5-4-6-7 1.500-15 1.500-22 0-1 1-3 3-4 6z" fill="${c}"/>`,
  ],
  curly: (c) => [
    '',
    [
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
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${c}"/>`)
      .join(''),
  ],
  braids: (c, t) => [
    [8, 40]
      .map((x) => [28, 33, 38].map((y) => `<circle cx="${x}" cy="${y}" r="3.700" fill="${c}"/>`).join('') + `<circle cx="${x}" cy="41.500" r="2" fill="${t}"/>`)
      .join(''),
    `<path d="M8 25C7 10 17 6 24 6s17 4 16 19c-2-6-7-10-13-12-7 2-16 5-19 12z" fill="${c}"/>`,
  ],
  bowl: (c) => ['', `<path d="M7 27C5 10 16 6 24 6s19 4 17 21c-2-2-3-5-3-8-9 2-19 2-28 0 0 3-1 6-3 8z" fill="${c}"/>`],
};
export function faceOf(K, s = 86) {
  const [behind, front] = HAIR[K.hair](hex(K.hairC), hex(K.tie)),
    eye = (x) => `<ellipse cx="${x}" cy="28" rx="2.500" ry="3.300" fill="#20131a"/><circle cx="${x - 0.7}" cy="26.700" r="1" fill="#fff"/>`;
  return pic(
    behind +
      `<path d="M13 47c1-6 5-8 11-8s10 2 11 8z" fill="${hex(K.suit)}"/><circle cx="9" cy="28" r="2.700" fill="${hex(K.skin)}"/><circle cx="39" cy="28" r="2.700" fill="${hex(K.skin)}"/><path d="M9 26c0-9 7-13 15-13s15 4 15 13-6 15-15 15S9 35 9 26z" fill="${hex(K.skin)}"/>` +
      `<circle cx="13.500" cy="33" r="2.800" fill="${hex(K.blush)}" opacity=".55"/><circle cx="34.500" cy="33" r="2.800" fill="${hex(K.blush)}" opacity=".55"/>` +
      eye(17.5) +
      eye(30.5) +
      line('M20 34.500c2 2.300 6 2.300 8 0', '#8a2a28', 1.8) +
      front,
    s,
  );
}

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
