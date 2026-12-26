// "What shall it be?" for the garden: the dotted shapes, their pictures, and the first colours of fruit and wings. How they are drawn and helped is in wants.js.
// Paper units as in worldkit.js: -1..1, y up. A plant stands on y = -.85. No imports from the kit: tests load it in node.
import { both } from './wants.js';

const TAU = Math.PI * 2;
/** Soft line through a few points; a point marked with a third number stays a corner. */
export function soft(P, n = 5) {
  const o = [];
  for (let i = 0; i < P.length - 1; i++) {
    const b = P[i],
      c = P[i + 1],
      a = b[2] || !i ? b : P[i - 1],
      d = c[2] || i + 2 >= P.length ? c : P[i + 2];
    for (let k = 0; k < n; k++) {
      const t = k / n,
        f = (q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
      o.push([+f(0).toFixed(3), +f(1).toFixed(3)]);
    }
  }
  return [...o, P.at(-1).slice(0, 2)];
}
const pair = (P, n) => both(soft(P, n)),
  // a head of petals round (0, y) and the stem below it, the left half
  petals = (n, y, r0, r1, sharp = 0) => {
    const o = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * (Math.PI - 0.1),
        w = Math.abs(Math.cos((a * n) / 2)),
        r = r0 + (r1 - r0) * (sharp ? w ** 1.6 : Math.sqrt(w));
      o.push([+(-Math.sin(a) * r).toFixed(3), +(y + Math.cos(a) * r).toFixed(3)]);
    }
    return both([...o, [-0.035, y - r0 - 0.05], [-0.035, -0.85], [0, -0.85]]);
  },
  disc = (x, y, r) => Array.from({ length: 21 }, (_, i) => [+(x + Math.sin((i / 20) * TAU) * r).toFixed(3), +(y + Math.cos((i / 20) * TAU) * r).toFixed(3)]);

// ---------------------------------------------------------------- the shapes
// over: more of the little picture, in paper units. low: below this height the picture is trunk or stem.
const dots = (l, r, c) => l.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join(''),
  lines = (d, c, w) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
export const TREES = {
  round: {
    c: '#5fb544',
    low: -0.2,
    lines: [pair([[0, 0.84], [-0.28, 0.78], [-0.54, 0.6], [-0.68, 0.28], [-0.6, -0.04], [-0.36, -0.2], [-0.12, -0.2, 1], [-0.1, -0.5], [-0.15, -0.85, 1], [0, -0.85]])],
    over: dots([[-0.3, 0.42], [0.18, 0.55], [0.36, 0.12], [-0.12, 0.08], [-0.42, 0.02]], 0.11, '#f0443a'),
  },
  fir: {
    c: '#2f8a55',
    low: -0.44,
    lines: [both([[0, 0.9], [-0.27, 0.46], [-0.13, 0.46], [-0.44, 0.04], [-0.24, 0.04], [-0.62, -0.44], [-0.09, -0.44], [-0.09, -0.85], [0, -0.85]])],
    over: lines('M-.2 .46Q0 .36 .2 .46M-.32 .04Q0 -.1 .32 .04', '#1f6b41', 0.07),
  },
  palm: {
    c: '#4db848',
    low: 0.3,
    lines: [pair([[0, 0.66], [-0.2, 0.84], [-0.52, 0.8], [-0.82, 0.42, 1], [-0.5, 0.5], [-0.34, 0.44, 1], [-0.52, 0.28], [-0.56, 0.0, 1], [-0.3, 0.18], [-0.08, 0.36, 1], [-0.07, -0.3], [-0.11, -0.85, 1], [0, -0.85]])],
    over: dots([[-0.11, 0.3], [0.12, 0.3], [0, 0.2]], 0.1, '#7a4a28'),
  },
  willow: {
    c: '#8fc24a',
    low: -0.42,
    lines: [pair([[0, 0.78], [-0.34, 0.7], [-0.62, 0.42], [-0.74, -0.08], [-0.72, -0.62, 1], [-0.56, -0.42], [-0.42, -0.66, 1], [-0.28, -0.4], [-0.12, -0.42, 1], [-0.1, -0.6], [-0.13, -0.85, 1], [0, -0.85]])],
    over: lines('M-.5 .3L-.54 -.4M-.27 .5L-.28 -.3M0 .55V-.3M.27 .5L.28 -.3M.5 .3L.54 -.4', '#5d8f2c', 0.06),
  },
  heart: {
    c: '#ff6f91',
    low: -0.3,
    lines: [pair([[0, 0.52, 1], [-0.2, 0.8], [-0.48, 0.82], [-0.68, 0.56], [-0.6, 0.2], [-0.34, -0.1], [-0.09, -0.3, 1], [-0.08, -0.55], [-0.13, -0.85, 1], [0, -0.85]])],
  },
  bush: {
    c: '#5fb544',
    lines: [pair([[0, 0.2], [-0.24, 0.24], [-0.42, 0.06], [-0.66, -0.02], [-0.74, -0.3], [-0.86, -0.54], [-0.72, -0.8], [-0.5, -0.85, 1], [0, -0.85]])],
    over: dots([[-0.4, -0.3], [0.05, -0.05], [0.42, -0.25], [-0.1, -0.5], [0.5, -0.6], [-0.55, -0.62]], 0.1, '#ff8fc0'),
  },
};
export const FLOWERS = {
  tulip: {
    c: '#ff5a6e',
    low: 0.06,
    leafy: 1,
    lines: [pair([[0, 0.8, 1], [-0.13, 0.58, 1], [-0.32, 0.8, 1], [-0.37, 0.46], [-0.24, 0.12], [-0.04, 0.03, 1], [-0.035, -0.4], [-0.035, -0.85, 1], [0, -0.85]])],
    over: lines('M-.13 .58Q-.2 .3 0 .06Q.2 .3 .13 .58', '#c8304c', 0.05),
  },
  daisy: { c: '#ffffff', low: -0.04, leafy: 1, lines: [petals(10, 0.4, 0.31, 0.46), disc(0, 0.4, 0.15)], over: dots([[0, 0.4]], 0.17, '#ffc531') },
  sunflower: { c: '#ffc21f', low: -0.14, leafy: 1, lines: [petals(14, 0.34, 0.36, 0.54, 1), disc(0, 0.34, 0.25)], over: dots([[0, 0.34]], 0.26, '#7a4520') },
  rose: {
    c: '#e8335a',
    low: 0.0,
    leafy: 1,
    lines: [pair([[0, 0.84], [-0.2, 0.86], [-0.4, 0.68], [-0.44, 0.4], [-0.28, 0.12], [-0.04, 0.0, 1], [-0.035, -0.4], [-0.035, -0.85, 1], [0, -0.85]])],
    over: lines('M0 .46Q.14 .5 .1 .62Q-.02 .74 -.15 .62Q-.24 .42 -.02 .3Q.26 .26 .27 .56', '#a81238', 0.055),
  },
  bell: {
    c: '#7a7cf0',
    leafy: 1,
    lines: [
      soft([[-0.4, 0.42], [-0.54, 0.34], [-0.58, 0.1], [-0.72, -0.18, 1], [-0.56, -0.1, 1], [-0.4, -0.2, 1], [-0.24, -0.1, 1], [-0.08, -0.18, 1], [-0.22, 0.1], [-0.26, 0.34], [-0.4, 0.42]]),
      soft([[0.4, 0.42], [0.54, 0.34], [0.58, 0.1], [0.72, -0.18, 1], [0.56, -0.1, 1], [0.4, -0.2, 1], [0.24, -0.1, 1], [0.08, -0.18, 1], [0.22, 0.1], [0.26, 0.34], [0.4, 0.42]]),
      [[0, 0.8], [0, -0.85]],
    ],
    over: lines('M-.4 .42Q-.36 .74 0 .78Q.36 .74 .4 .42', '#3f9a45', 0.06),
  },
};
const zigback = () => {
  const o = [[-0.44, 0.02]];
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI * (0.86 - (i / 14) * 0.9),
      r = i % 2 ? 1 : 0.78;
    o.push([+(0.12 + Math.cos(a) * 0.72 * r).toFixed(3), +(-0.32 + Math.sin(a) * 0.86 * r).toFixed(3)]);
  }
  return o;
};
/** From the side, looking to the left; two legs that one sees are enough, the living animal gets the others. */
export const ANIMALS = {
  cat: {
    c: '#ffb45e',
    lines: [soft([[-0.84, 0.18], [-0.8, 0.42], [-0.76, 0.7, 1], [-0.6, 0.52, 1], [-0.46, 0.52, 1], [-0.3, 0.7, 1], [-0.26, 0.4], [-0.14, 0.2], [0.14, 0.2], [0.44, 0.2], [0.56, 0.5], [0.66, 0.82], [0.78, 0.76], [0.72, 0.4], [0.62, 0.02], [0.6, -0.62, 1], [0.42, -0.62, 1], [0.38, -0.22, 1], [-0.14, -0.22, 1], [-0.18, -0.62, 1], [-0.36, -0.62, 1], [-0.42, -0.1], [-0.64, -0.02], [-0.84, 0.18]], 3)],
  },
  dog: {
    c: '#c98a55',
    lines: [soft([[-0.94, 0.2], [-0.9, 0.36], [-0.66, 0.42], [-0.56, 0.6], [-0.36, 0.64], [-0.22, 0.5], [-0.14, 0.2], [0.1, 0.18], [0.44, 0.2], [0.6, 0.42], [0.76, 0.66], [0.84, 0.56], [0.72, 0.2], [0.62, -0.06], [0.62, -0.64, 1], [0.42, -0.64, 1], [0.38, -0.2, 1], [-0.12, -0.2, 1], [-0.16, -0.64, 1], [-0.36, -0.64, 1], [-0.4, -0.06], [-0.56, 0.08], [-0.94, 0.2]], 3)],
  },
  rabbit: {
    c: '#e8d8c4',
    lines: [soft([[-0.66, 0.16], [-0.62, 0.36], [-0.5, 0.44, 1], [-0.58, 0.72], [-0.5, 0.94], [-0.4, 0.8], [-0.36, 0.5, 1], [-0.3, 0.8], [-0.18, 0.94], [-0.12, 0.72], [-0.2, 0.38, 1], [-0.06, 0.2], [0.24, 0.24], [0.5, 0.06], [0.62, -0.12, 1], [0.78, -0.06], [0.82, -0.24], [0.64, -0.32, 1], [0.6, -0.6, 1], [0.2, -0.62, 1], [0.12, -0.4, 1], [-0.16, -0.4, 1], [-0.18, -0.62, 1], [-0.4, -0.62, 1], [-0.4, -0.14], [-0.54, 0.0], [-0.66, 0.16]], 3)],
  },
  duck: {
    c: '#ffd84a',
    lines: [soft([[-0.94, 0.3, 1], [-0.68, 0.44, 1], [-0.6, 0.62], [-0.42, 0.7], [-0.24, 0.58], [-0.22, 0.32], [-0.06, 0.14], [0.3, 0.12], [0.62, 0.22], [0.9, 0.38, 1], [0.8, -0.02], [0.52, -0.32], [0.18, -0.42, 1], [0.18, -0.66, 1], [-0.04, -0.66, 1], [-0.02, -0.42, 1], [-0.3, -0.34], [-0.52, -0.08], [-0.52, 0.16], [-0.66, 0.24, 1], [-0.94, 0.3, 1]], 3)],
  },
  hedgehog: {
    c: '#a5764a',
    lines: [[[-0.92, -0.28], [-0.66, -0.06], ...zigback(), [0.72, -0.46], [0.5, -0.46], [0.48, -0.62], [0.3, -0.62], [0.28, -0.46], [-0.3, -0.46], [-0.32, -0.62], [-0.5, -0.62], [-0.52, -0.46], [-0.82, -0.4], [-0.92, -0.28]]],
  },
  horse: {
    c: '#b07a4c',
    lines: [soft([[-0.92, 0.4], [-0.86, 0.56], [-0.62, 0.74], [-0.54, 0.92, 1], [-0.42, 0.76], [-0.28, 0.48], [-0.14, 0.24], [0.14, 0.18], [0.46, 0.22], [0.66, 0.2], [0.84, 0.02], [0.9, -0.36, 1], [0.76, -0.34, 1], [0.66, -0.04], [0.6, -0.24], [0.6, -0.8, 1], [0.44, -0.8, 1], [0.38, -0.18, 1], [-0.12, -0.2, 1], [-0.18, -0.8, 1], [-0.34, -0.8, 1], [-0.38, -0.12], [-0.46, 0.18], [-0.58, 0.36], [-0.8, 0.3], [-0.92, 0.4]], 3)],
  },
};
for (const k in ANIMALS) ANIMALS[k].one = 1;
export const FRUIT = {
  apple: { c: '#f2463c', lines: [pair([[0, 0.56, 1], [-0.24, 0.7], [-0.58, 0.6], [-0.74, 0.2], [-0.6, -0.34], [-0.3, -0.68], [0, -0.6]])], over: lines('M0 .56Q.02 .8 .16 .92', '#7a4a28', 0.09) },
  pear: { c: '#c3d94a', lines: [pair([[0, 0.78], [-0.18, 0.72], [-0.26, 0.4], [-0.36, 0.08], [-0.6, -0.26], [-0.5, -0.66], [-0.2, -0.82], [0, -0.78]])], over: lines('M0 .78Q.02 .9 .12 1', '#7a4a28', 0.09) },
  cherry: { c: '#d81e3c', lines: [pair([[0, 0.84, 1], [-0.1, 0.62], [-0.28, 0.2, 1], [-0.58, 0.12], [-0.78, -0.2], [-0.68, -0.56], [-0.38, -0.7], [-0.1, -0.52], [-0.03, -0.16], [-0.18, 0.18, 1], [-0.06, 0.44], [0, 0.6, 1]])] },
  strawberry: { c: '#ee2f3f', lines: [pair([[0, 0.66], [-0.3, 0.74], [-0.62, 0.52], [-0.62, 0.14], [-0.4, -0.36], [0, -0.82, 1]])], over: dots([[-0.3, 0.2], [0.06, 0.26], [0.36, 0.16], [-0.14, -0.12], [0.18, -0.18], [0, -0.46]], 0.05, '#ffe9a0') + '<path d="M-.4 .62L-.2 .4L0 .62L.2 .4L.4 .62L0 .8z" fill="#4fae3f"/>' },
  banana: { one: 1, c: '#ffd22e', lines: [soft([[-0.56, 0.72, 1], [-0.4, 0.76, 1], [-0.32, 0.3], [-0.06, -0.12], [0.36, -0.32], [0.76, -0.3, 1], [0.74, -0.48, 1], [0.34, -0.66], [-0.14, -0.54], [-0.46, -0.14], [-0.6, 0.34], [-0.56, 0.72, 1]])] },
  plum: { c: '#7b4bc0', lines: [pair([[0, 0.72], [-0.3, 0.66], [-0.54, 0.34], [-0.58, -0.1], [-0.38, -0.56], [0, -0.74]])], over: lines('M0 .72Q.02 .86 .12 .96', '#7a4a28', 0.09) },
};
export const WINGS = {
  peacock: { c: '#ff8a3c', d: ['#5a2a20', '#ffe9a0'], lines: [pair([[0, 0.24, 1], [-0.24, 0.6], [-0.62, 0.8], [-0.86, 0.56], [-0.72, 0.16], [-0.5, 0.0, 1], [-0.68, -0.26], [-0.54, -0.6], [-0.24, -0.58], [0, -0.22, 1]])] },
  swallow: { c: '#ffd83a', d: ['#3a3550', '#4a8cff'], lines: [pair([[0, 0.24, 1], [-0.3, 0.66], [-0.86, 0.82, 1], [-0.76, 0.3], [-0.5, 0.0, 1], [-0.62, -0.3], [-0.5, -0.54], [-0.5, -0.88, 1], [-0.36, -0.86, 1], [-0.32, -0.56], [0, -0.22, 1]])] },
  heart: { c: '#ff8fc4', d: ['#d43f8d', '#ffffff'], lines: [pair([[0, 0.2, 1], [-0.12, 0.62], [-0.4, 0.78], [-0.7, 0.56], [-0.66, 0.24], [-0.36, 0.02, 1], [-0.6, -0.2], [-0.56, -0.5], [-0.3, -0.6], [0, -0.24, 1]])] },
  blue: { c: '#5aa8ff', d: ['#2a4a9c', '#e6f4ff'], lines: [pair([[0, 0.22, 1], [-0.4, 0.56], [-0.88, 0.56, 1], [-0.86, 0.2], [-0.58, -0.04, 1], [-0.78, -0.3], [-0.6, -0.66, 1], [-0.24, -0.5], [0, -0.2, 1]])] },
};
export const NAMES = {
  round: 'A round tree', fir: 'A fir tree', palm: 'A palm tree', willow: 'A willow', heart: 'A heart tree', bush: 'A bush',
  tulip: 'A tulip', daisy: 'A daisy', sunflower: 'A sunflower', rose: 'A rose', bell: 'A bellflower',
  cat: 'A cat', dog: 'A dog', rabbit: 'A rabbit', duck: 'A duck', hedgehog: 'A hedgehog', horse: 'A horse',
  apple: 'An apple', pear: 'A pear', cherry: 'Cherries', strawberry: 'A strawberry', banana: 'A banana', plum: 'A plum',
  peacock: 'A bright butterfly', swallow: 'A butterfly with tails', blue: 'A blue butterfly',
}; // heart: tree and wings share the word, see garden.js

// ---------------------------------------------------------------- the pictures of the buttons: the dotted shape, with the colours it will have
export function picture(pic, w) {
  const P = w.lines.flat(),
    X = P.map((p) => p[0]),
    Y = P.map((p) => p[1]),
    x0 = Math.min(...X),
    x1 = Math.max(...X),
    y0 = Math.min(...Y),
    y1 = Math.max(...Y),
    k = 40 / Math.max(x1 - x0, y1 - y0, 1),
    d = (l) => 'M' + l.map((p) => p.map((v) => v.toFixed(2)).join(' ')).join('L') + (l.length > 2 ? 'z' : ''),
    id = 'w' + Math.round(k * 1e4) + w.c.slice(1) + Math.round((w.low || 0) * -100 + 200),
    all = w.lines.filter((l) => l.length > 2).map(d).join(''),
    stick = w.lines.filter((l) => l.length === 2).map(d).join('');
  return pic(
    `<g transform="translate(24 24) scale(${k.toFixed(2)} ${(-k).toFixed(2)}) translate(${(-(x0 + x1) / 2).toFixed(3)} ${(-(y0 + y1) / 2).toFixed(3)})">` +
      (stick ? `<path d="${stick}" stroke="#3f9a45" stroke-width=".09"/>` : '') +
      `<path d="${d(w.lines[0])}" fill="${w.c}"/>` +
      (w.lines[1] && w.lines[1].length > 2 ? `<path d="${d(w.lines[1])}" fill="${w.c}"/>` : '') +
      (w.low !== undefined ? `<clipPath id="${id}"><path d="${d(w.lines[0])}"/></clipPath><rect clip-path="url(#${id})" x="-1" y="-1" width="2" height="${(w.low + 1).toFixed(2)}" fill="${w.leafy ? '#3f9a45' : '#8a5a34'}"/>` : '') +
      (w.over || '') +
      `<path d="${w.over && w.lines[1] && w.lines[1].length > 2 && w.low !== undefined ? d(w.lines[0]) : all}" stroke="#1b2a63" stroke-width="${(2.4 / k).toFixed(3)}"/>` +
      (w.leafy ? '<path d="M0 -.72Q-.34 -.62 -.36 -.26Q-.06 -.36 0 -.72Q.34 -.62 .36 -.26Q.06 -.36 0 -.72" fill="#5fb544" stroke="#1b2a63" stroke-width=".05"/>' : '') +
      '</g>',
  );
}

// ---------------------------------------------------------------- first colours: fruit and wings look like themselves before the child paints
const K = 512 / 2.3;
/** Paints on a new drawing, once: seeds of a strawberry, the dark edge of a wing. art: see ART in worldkit.js */
export function firstPaint(art, table, id) {
  const w = table[id];
  if (!w) return;
  // only on a clean sheet: whoever comes back in the middle of painting finds everything as it was
  const c = document.createElement('canvas');
  c.width = c.height = 24;
  const q9 = c.getContext('2d', { willReadFrequently: true });
  q9.drawImage(art.tex, 0, 0, 24, 24);
  const D = q9.getImageData(0, 0, 24, 24).data;
  for (let i = 4; i < D.length; i += 4) if (Math.abs(D[i] - D[0]) + Math.abs(D[i + 1] - D[1]) + Math.abs(D[i + 2] - D[2]) > 24) return;
  const g = art.tex.getContext('2d'),
    P = art.points,
    X = (x) => 256 + x * K,
    Y = (y) => 256 - y * K,
    path = () => {
      g.beginPath();
      P.forEach(([x, y]) => g.lineTo(X(x), Y(y)));
      g.closePath();
    },
    y1 = Math.max(...P.map((p) => p[1])),
    y0 = Math.min(...P.map((p) => p[1])),
    x1 = Math.max(...P.map((p) => Math.abs(p[0])));
  g.save();
  path();
  g.clip();
  g.lineJoin = g.lineCap = 'round';
  if (w.d) {
    g.strokeStyle = w.d[0];
    g.lineWidth = 46;
    path();
    g.stroke();
    // light dots in the dark edge and an eye on every wing
    for (const s of [-1, 1])
      for (const [u, v, r, c] of [[0.52, 0.5, 30, w.d[0]], [0.52, 0.5, 19, w.d[1]], [0.52, 0.5, 8, w.d[0]], [0.38, -0.5, 21, w.d[0]], [0.38, -0.5, 12, w.d[1]]]) {
        g.fillStyle = c;
        g.beginPath();
        g.arc(X(s * u * x1), Y(v * y1), r, 0, TAU);
        g.fill();
      }
    g.fillStyle = w.d[1];
    for (let i = 0; i < P.length; i += Math.max(4, Math.round(P.length / 34))) {
      const [x, y] = P[i];
      if (Math.abs(x) < 0.45 * x1) continue;
      g.beginPath();
      g.arc(X(x * 0.955), Y(y * 0.955), 5, 0, TAU);
      g.fill();
    }
  } else if (id === 'strawberry') {
    g.fillStyle = '#ffe9a0';
    for (let j = 0; j < 7; j++)
      for (let i = -3; i <= 3; i++) {
        g.beginPath();
        g.ellipse(X((i + (j % 2) / 2) * 0.27), Y(y1 - 0.52 - j * 0.24), 5, 8, 0, 0, TAU);
        g.fill();
      }
    g.fillStyle = '#4fae3f';
    g.beginPath();
    for (let i = -5; i <= 5; i++) g.lineTo(X(i * 0.16), Y(y1 - (i % 2 ? 0.42 : 0.16)));
    g.lineTo(X(1), Y(1.1));
    g.lineTo(X(-1), Y(1.1));
    g.fill();
  } else if (id === 'cherry') {
    // the stalks are green: everything above the two balls
    g.fillStyle = '#5f9c3a';
    g.fillRect(0, 0, 512, Y(y1 - (y1 - y0) * 0.4));
  } else if (id === 'banana') {
    g.fillStyle = '#7a5a2a';
    for (const f of [(a, b) => b[1] - b[0] * 0.3 - (a[1] - a[0] * 0.3), (a, b) => b[0] - a[0]]) {
      const e = P.reduce((a, b) => (f(a, b) > 0 ? b : a));
      g.beginPath();
      g.arc(X(e[0]), Y(e[1]), 24, 0, TAU);
      g.fill();
    }
  } else {
    const q = g.createRadialGradient(X(-0.35), Y(0.35), 10, X(-0.35), Y(0.35), 210);
    q.addColorStop(0, 'rgba(255,244,190,.6)');
    q.addColorStop(1, 'rgba(255,240,180,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, 512, 512);
  }
  g.restore();
}
