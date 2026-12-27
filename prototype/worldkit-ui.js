// The screen of a world: buttons, trays, the ink on top, the cover while a place is being made. Same style as ui.js.
import { screen, COLORS } from './ui.js';
import { FINISHES, finishIcons } from './finish.js';
import { foldRow, isSmall, sunBar, FOLD_CSS, HINT_PIC } from './fold.js';
import { t as tr } from './words.js';
const TAU = Math.PI * 2;

// ---- little pictures. A button shows what will happen.
export const pic = (p, s = 86) =>
  `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
export const at = (p, x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${p}</g>`;
export const crayon = (x, y, c, k = 1, a = 38) =>
  `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><path d="M0 0l-4-8h8z" fill="#ffe0b0"/><path d="M0 0l-1.700-3.400h3.400z" fill="${c}"/>` +
  `<rect x="-4" y="-25" width="8" height="17" rx="2" fill="${c}"/><path d="M-4-12h8M-4-21h8" stroke="#1b2a63" stroke-opacity=".45" stroke-width="1.400"/></g>`;
const line = (p, s = 56, c = '#1b2a63') => pic(`<g stroke="${c}" stroke-width="3.600">${p}</g>`, s);
const arrowUp = (x, y, k, up) =>
  at(`<path d="M0-8l7 8H3v8h-6V0h-4z" fill="#ff8a1f" stroke="#fff" stroke-width="1.500"${up ? '' : ' transform="rotate(180)"'}/>`, x, y, k);
export const PIC = {
  check: line('<path d="M9 25l10 11L39 13"/>', 66, '#fff'),
  back: line('<path d="M29 10L14 24l15 14"/>'),
  full: pic(
    '<path d="M13 21l3-9 4 6M26 19l5.500-9 5 6" fill="none" stroke="#1b2a63" stroke-width="2.400" stroke-linejoin="round"/><circle cx="15" cy="16" r="6" fill="#ff7eb6"/><path d="M27 7l2.300 4.700 5.200.700-3.800 3.600.900 5.200-4.600-2.500-4.600 2.500.900-5.200-3.800-3.600 5.200-.700z" fill="#ffd257"/>' +
      '<circle cx="36" cy="18" r="5" fill="#6fb7ff"/><path d="M7 22h34l-3 19H10z" fill="#ffb066" stroke="#1b2a63" stroke-width="2.600" stroke-linejoin="round"/><path d="M5 22h38" stroke="#1b2a63" stroke-width="3" stroke-linecap="round"/>',
    58,
  ), // a toy box heaped to the brim
  hint: HINT_PIC,
  gear: line(
    '<circle cx="24" cy="24" r="7"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11.300 11.300l4.200 4.200M32.500 32.500l4.200 4.200M36.700 11.300l-4.200 4.200M15.500 32.500l-4.200 4.200"/>',
    30,
  ),
  // the same square: as a small hand draws it, a little calmer, and perfect with a sparkle
  help: ['M12 13c5-5 8 3 13-1s8 1 11 0c4 5-3 8 1 13s-2 7 0 11c-5 4-8-3-13 1s-8-2-12 0c-4-5 3-7-1-12s3-7 1-12z', 'M12 12c6-2 10 1 24 0c2 7-1 13 0 24c-7 2-13-1-24 0c-2-8 1-13 0-24z', 'M13 12h22a2 2 0 0 1 2 2v20a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2V14a2 2 0 0 1 2-2z'].map((d, i) =>
    pic(
      `<path d="${d}" fill="${['#ffd9e8', '#ffb3d1', '#ff7eb6'][i]}" stroke="#1b2a63" stroke-width="2.800" stroke-linejoin="round"/>` +
        [0, 1, 2].map((k) => `<circle cx="${15 + k * 9}" cy="44" r="${k <= i ? 3 : 2}" fill="${k <= i ? '#ff8a1f' : '#c3cbe0'}"/>`).join('') +
        (i === 2 ? '<path d="M39 2l1.700 5.300L46 9l-5.300 1.700L39 16l-1.700-5.300L32 9l5.300-1.700z" fill="#ffc31f" stroke="#fff" stroke-width="1"/>' : ''),
      70,
    ),
  ),
  twin: pic(
    '<path d="M24 7v35" stroke="#1b2a63" stroke-width="2.600" stroke-dasharray=".1 5"/><path d="M20 14C10 4 4 10 6 18c1 5 5 6 8 6-5 2-6 9-2 12 4 2 8-4 8-10z" fill="#ff7eb6" stroke="#1b2a63" stroke-width="2.200"/><path d="M28 14c10-10 16-4 14 4-1 5-5 6-8 6 5 2 6 9 2 12-4 2-8-4-8-10z" fill="#ffd257" stroke="#1b2a63" stroke-width="2.200"/>',
    70,
  ),
  undo: pic(
    '<path d="M12 40h15a11 11 0 0 0 0-22H12" stroke="#2b78f0" stroke-width="6"/><path d="M20 6L7 18l13 12z" fill="#2b78f0" stroke="#2b78f0" stroke-width="3"/>',
    70,
  ),
  bin: pic(
    '<path d="M12 16h24l-2.500 27h-19z" fill="#8fa0bd"/><path d="M19 21l1 17M24 21v17M29 21l-1 17" stroke="#fff" stroke-width="2.400"/><path d="M9 14h30M19 13V8h10v5" stroke="#62739a" stroke-width="3.600"/>',
    76,
  ),
  redraw: pic(
    '<path d="M22 6C10 6 6 15 9 24s8 16 15 16 14-7 14-17S33 6 22 6z" stroke="#1b2a63" stroke-width="2.800" stroke-dasharray=".1 5"/>' + crayon(28, 40, '#2b78f0', 1.05),
  ),
  camera: pic(
    '<rect x="5" y="14" width="38" height="27" rx="7" fill="#ff7eb6" stroke="#1b2a63" stroke-width="2.600"/><path d="M16 14l3-6h10l3 6z" fill="#ffd257" stroke="#1b2a63" stroke-width="2.600"/>' +
      '<circle cx="24" cy="27.500" r="9" fill="#fff" stroke="#1b2a63" stroke-width="2.600"/><circle cx="24" cy="27.500" r="5" fill="#2b78f0"/><circle cx="37.500" cy="20" r="2" fill="#fff"/>',
    74,
  ),
  sound: pic(
    '<path d="M6 18h8L25 8v32L14 30H6z" fill="#2b78f0" stroke="#1b2a63" stroke-width="2.400"/><path d="M31 17c4 4 4 10 0 14M36 12c7 7 7 17 0 24" stroke="#1b2a63" stroke-width="3.400"/>',
    72,
  ),
  silent: pic(
    '<path d="M6 18h8L25 8v32L14 30H6z" fill="#c3cadb" stroke="#7a85a6" stroke-width="2.400"/><path d="M31 18l12 12M43 18L31 30" stroke="#e0343f" stroke-width="4.600"/>',
    72,
  ),
  door: pic(
    '<circle cx="24" cy="24" r="20" fill="#8fd3ff" stroke="#1b2a63" stroke-width="2.400"/><path d="M5.500 30c6-5 12-5 18 0s13 5 19-1a20 20 0 0 1-37 1z" fill="#5cbf5a"/>' +
      '<path d="M15 12l6 9h-3l5 8H7l5-8H9z" fill="#2fa35f"/><circle cx="33" cy="15" r="5" fill="#ffd23d"/><path d="M30 34c0-8 9-8 9 0z" fill="#ff7eb6" stroke="#fff" stroke-width="1.400"/>',
    76,
  ),
  photo: pic(
    '<rect x="5" y="7" width="38" height="34" rx="4" fill="#fff" stroke="#1b2a63" stroke-width="2.600"/><rect x="9" y="11" width="30" height="21" fill="#9fdcff"/><circle cx="24" cy="22" r="7.500" fill="#ffcf9e"/>' +
      '<path d="M16.500 20c1-7 14-7 15 0-4-3-11-3-15 0z" fill="#6b4226"/><path d="M21.400 22v.1M26.600 22v.1" stroke="#1b2a63" stroke-width="2"/><path d="M21.500 25.300c1.500 1.600 3.500 1.600 5 0" stroke="#1b2a63" stroke-width="1.500"/>',
    74,
  ),
  holes: (open) =>
    pic(
      open
        ? '<path d="M24 3a21 21 0 1 0 .01 0zM24 12a12 12 0 1 1-.01 0z" fill="#ff8a1f" fill-rule="evenodd" stroke="#1b2a63" stroke-width="2.600"/>'
        : '<circle cx="24" cy="24" r="21" fill="#ff8a1f" stroke="#1b2a63" stroke-width="2.600"/><circle cx="24" cy="24" r="11" stroke="#fff3c9" stroke-width="4.800"/>',
      74,
    ),
};
export const badge = (img, mark, z = 78) =>
  `<span style="position:relative;display:flex;align-items:center;justify-content:center;width:88px;height:88px"><img alt="" draggable="false" src="${img}" style="width:${z}px;height:${z}px">` +
  `<span style="position:absolute;right:-6px;bottom:-6px;display:flex">${mark}</span></span>`;
export const brush = (c, s = 50) =>
  `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 48 48" stroke-linecap="round" stroke-linejoin="round"><path d="M42 6L25 27" stroke="#8a5a34" stroke-width="6" fill="none"/>` +
  `<path d="M25 24c-6-2-11 2-12 8-1 4-4 6-8 6 4 5 18 7 23-2 2-5 1-9-3-12z" fill="${c}"/></svg>`;
export const sizer = (img, up) => badge(img, pic(arrowUp(24, 24, 2, up), 40), up ? 86 : 44);
const dab = (big, c) =>
  `<span style="display:block;position:relative;width:70px;height:70px"><span style="position:absolute;left:4px;bottom:${big ? 4 : 11}px;width:${big ? 60 : 56}px;height:${big ? 28 : 8}px;border-radius:15px;` +
  `background:${c};box-shadow:0 0 0 1.500px rgba(27,42,99,.3)"></span><svg aria-hidden="true" width="70" height="70" viewBox="0 0 48 48" style="position:absolute;left:0;top:0">${crayon(big ? 25 : 27, big ? 35 : 37, '#8a5a34', big ? 1.25 : 0.8)}</svg></span>`;
export const shapeCss = (p) =>
  `clip-path:polygon(${p
    .filter((_, i) => i % 3 === 0)
    .map(([a, b]) => `${(50 + a * 47).toFixed(1)}% ${(50 - b * 47).toFixed(1)}%`)
    .join(',')})`;
const fillPic = (p, c) =>
  `<span style="display:block;position:relative;width:72px;height:72px"><span style="position:absolute;inset:0;background:#1b2a63;opacity:.35;${shapeCss(p)}"></span>` +
  `<span style="position:absolute;inset:3px;background:${c};${shapeCss(p)}"></span></span>`;
const sized = (h, n) => h.replace('<svg', `<svg width="${n}" height="${n}"`),
  FIN = { glass: 'Glass', glitter: 'Glitter', wool: 'Wool', metal: 'Shiny foil', candy: 'Sugar', glow: 'Lantern' };

// ---- what a thing is made of: the child's own thing in that material. A world with its own pictures in finishIcons (cloth) keeps them.
const BALLS = { ...finishIcons };
const spread = (n, f) => {
  let s = '',
    a = 7;
  const R = () => (a = (a * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) s += f(R() * 48, R() * 48, R, i);
  return s;
};
const glint = (x, y, r, c = '#fff') =>
  `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z" fill="${c}"/>`;
const bits = (n, size, cols) =>
  spread(n, (x, y, R, i) => {
    const k = size * (0.7 + R() * 0.7);
    return `<rect x="${(x - k).toFixed(1)}" y="${(y - k).toFixed(1)}" width="${(k * 2).toFixed(1)}" height="${(k * 2).toFixed(1)}" transform="rotate(${(R() * 90) | 0} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${cols[i % cols.length]}"/>`;
  });
const stitches = () => {
  let s = '';
  for (let y = 1; y < 50; y += 5.4) for (let x = 2; x < 50; x += 5.4) s += `M${x - 2.1} ${(y - 1.7).toFixed(1)}l2.1 3.800l2.1-3.800`;
  return `<path d="${s}" stroke="#1b2a63" stroke-opacity=".28" stroke-width="3.400"/><path d="${s}" stroke="#fff" stroke-opacity=".85" stroke-width="1.700"/>`;
};
const LOOKS = {
  glass: (id) => ({
    on:
      `<defs><linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6fbff" stop-opacity=".75"/><stop offset=".5" stop-color="#d8f5ff" stop-opacity=".22"/>` +
      `<stop offset="1" stop-color="#1b86d0" stop-opacity=".4"/></linearGradient></defs><rect width="48" height="48" fill="url(#${id}g)"/><path d="M4 30L30 4M10 36L36 10" stroke="#fff" stroke-opacity=".9" stroke-width="3.400"/>`,
    line: ['#2a9fe0', 1.6],
  }),
  glitter: () => ({
    on: bits(150, 1.2, ['#ff5fb4', '#fff', '#c81f86', '#ffe27a', '#ffd84a', '#8fe3ff']),
    over: (x, y, w, h) => glint(x - w * 0.3, y - h * 0.3, 7) + glint(x + w * 0.3, y + h * 0.25, 6) + glint(x + w * 0.4, y - h * 0.4, 5, '#ffd84a'),
  }),
  wool: () => ({ on: stitches(), line: ['#fff', 3.6, '.1 3.200'] }),
  metal: (id) => ({
    on:
      `<defs><linearGradient id="${id}m" x1=".1" y1="0" x2=".5" y2="1">` +
      [
        [0, '#5b3a00', 0.45],
        [0.2, '#fff', 0.35],
        [0.36, '#fff', 0.95],
        [0.48, '#fff', 0.3],
        [0.54, '#2a1a00', 0.62],
        [0.74, '#fff', 0.1],
        [0.88, '#fff', 0.75],
        [1, '#2a1a00', 0.45],
      ]
        .map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`)
        .join('') +
      `</linearGradient></defs><rect width="48" height="48" fill="#ffc531" fill-opacity=".3"/><rect width="48" height="48" fill="url(#${id}m)"/>`,
    over: (x, y, w, h) => glint(x - w * 0.24, y - h * 0.26, 6.5),
  }),
  candy: () => ({ on: '<rect width="48" height="48" fill="#ffb3cf" fill-opacity=".35"/>' + bits(80, 1.5, ['#fff', '#fff', '#dff1ff']), line: ['#fff', 4.4, '.1 4.600'] }),
  glow: (id) => ({
    under: ['#ffc531', 9],
    on:
      `<defs><radialGradient id="${id}l"><stop offset="0" stop-color="#fffbe0"/><stop offset=".45" stop-color="#ffe06a" stop-opacity=".75"/><stop offset="1" stop-color="#ff9a1f" stop-opacity=".35"/></radialGradient></defs>` +
      `<rect width="48" height="48" fill="url(#${id}l)"/>`,
  }),
};
/** k: the finish, P: { points, look: picture of the thing as it is painted }, n: size in px */
export function finishPic(k, P, n) {
  if (!LOOKS[k] || finishIcons[k] !== BALLS[k] || !P.look) return sized(finishIcons[k] || finishIcons.glass, n);
  const id = `fp${k}${n}`,
    L = LOOKS[k](id),
    q = P.points.map(([a, b]) => [(a / 2.3 + 0.5) * 48, (0.5 - b / 2.3) * 48]),
    [X, Y] = [0, 1].map((i) => [Math.min(...q.map((p) => p[i])), Math.max(...q.map((p) => p[i]))]),
    d = 'M' + q.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L') + 'z',
    w = X[1] - X[0],
    h = Y[1] - Y[0],
    m = Math.max(w, h) + (L.under ? L.under[1] + 1 : 6),
    box = `${((X[0] + X[1] - m) / 2).toFixed(1)} ${((Y[0] + Y[1] - m) / 2).toFixed(1)} ${m.toFixed(1)} ${m.toFixed(1)}`,
    ring = ([c, t, dash], o = 1) => `<path d="${d}" stroke="${c}" stroke-opacity="${o}" stroke-width="${t}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
  return (
    `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="${box}" fill="none" stroke-linecap="round" stroke-linejoin="round"><clipPath id="${id}"><path d="${d}"/></clipPath>` +
    `${L.under ? ring(L.under, 0.45) + ring([L.under[0], L.under[1] * 0.55], 0.8) : ''}<image href="${P.look}" width="48" height="48"/><g clip-path="url(#${id})">${L.on}</g>` +
    `${L.line ? ring(L.line) : ''}${L.over ? L.over((X[0] + X[1]) / 2, (Y[0] + Y[1]) / 2, w, h) : ''}</svg>`
  );
}

// ---- patterns for the painting table: drawn over the paint in the chosen colour
const heart = (g, x, y, r) => {
  g.beginPath();
  for (let i = 0; i <= 24; i++) {
    const t = (i / 24) * TAU;
    g.lineTo(x + Math.sin(t) ** 3 * r, y - ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16) * r);
  }
  g.fill();
};
const star = (g, x, y, r) => {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5,
      q = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
  g.fill();
};
const grid = (g, n, f) => {
  const d = g.canvas.width / n;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) f((i + (j % 2) / 2) * d, j * d, d, i, j);
};
export const PATTERNS = {
  dots: [
    'Dots',
    (g) =>
      grid(g, 6, (x, y, d) => {
        g.beginPath();
        g.arc(x, y, d * 0.24, 0, TAU);
        g.fill();
      }),
  ],
  stripes: [
    'Stripes',
    (g) => {
      const n = g.canvas.width,
        d = n / 7;
      for (let i = 0; i < 7; i++) g.fillRect(0, (i + 0.25) * d, n, d * 0.5);
    },
  ],
  checks: [
    'Checks',
    (g) => {
      const d = g.canvas.width / 8;
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if ((i + j) % 2) g.fillRect(i * d, j * d, d, d);
    },
  ],
  scales: [
    'Scales',
    (g) => {
      g.lineWidth = g.canvas.width / 60;
      grid(g, 7, (x, y, d) => {
        g.beginPath();
        g.arc(x, y, d * 0.5, 0, Math.PI);
        g.stroke();
      });
    },
  ],
  hearts: ['Hearts', (g) => grid(g, 5, (x, y, d) => heart(g, x, y, d * 0.28))],
  stars: ['Stars', (g) => grid(g, 5, (x, y, d) => star(g, x, y, d * 0.33))],
  flowers: [
    'Flowers',
    (g) =>
      grid(g, 5, (x, y, d) => {
        for (let k = 0; k < 5; k++) {
          g.beginPath();
          g.arc(x + Math.cos((k * TAU) / 5) * d * 0.18, y + Math.sin((k * TAU) / 5) * d * 0.18, d * 0.13, 0, TAU);
          g.fill();
        }
      }),
  ],
  zigzag: [
    'Zigzag',
    (g) => {
      const n = g.canvas.width,
        d = n / 6;
      g.lineWidth = n / 26;
      for (let j = 0; j < 6; j++) {
        g.beginPath();
        for (let i = 0; i <= 12; i++) g.lineTo((i * d) / 2, (j + 0.5) * d + (i % 2 ? d * 0.2 : -d * 0.2));
        g.stroke();
      }
    },
  ],
};
const patPics = {};
const patPic = (k, col, base) => {
  const id = k + col + base;
  if (patPics[id]) return patPics[id];
  const c = document.createElement('canvas');
  c.width = c.height = 74;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 74, 74);
  g.fillStyle = g.strokeStyle = col;
  PATTERNS[k][1](g);
  return (patPics[id] = `<img alt="" src="${c.toDataURL()}" style="width:74px;height:74px;border-radius:18px">`);
};

export const colourOf = (i) => (/^#/.test(COLORS[i][1]) ? COLORS[i][1] : '#ff7dbb');
/** The row of the painting table. P: { brush, tool, open, finish, holes, points, look, can } */
export function paintRow(P, act) {
  const now = COLORS[P.brush][1],
    solid = colourOf(P.brush),
    can = P.can,
    B = [],
    base = P.brush === 9 ? '#ffb0cf' : '#ffffff';
  if (P.open) {
    B.push({ id: 'close-tray', name: 'Back to painting', pic: PIC.back, tap: () => act.open(null) });
    if (P.open === 'finish') for (const k of FINISHES) B.push({ id: 'fin-' + k, name: FIN[k], pic: finishPic(k, P, 86), on: P.finish === k, tap: () => act.finish(k) });
    else for (const k in PATTERNS) B.push({ id: 'pat-' + k, name: PATTERNS[k][0], pic: patPic(k, solid, base), tap: () => act.pattern(k) });
  } else {
    COLORS.forEach(([name, c], i) => B.push({ id: 'col-' + i, name, bg: c, cls: 'c', on: i === P.brush, tap: () => act.brush(i) }));
    B.push({ br: 1 });
    B.push(
      { id: 'thin', name: 'Thin brush', pic: dab(false, now), cls: 't', on: P.tool === 'thin', tap: () => act.tool('thin') },
      { id: 'thick', name: 'Big brush', pic: dab(true, now), cls: 't', on: P.tool === 'thick', tap: () => act.tool('thick') },
    );
    if (!can.sheet) B.push({ id: 'fill', name: 'Fill everything', pic: fillPic(P.points, now), cls: 't', on: P.tool === 'fill', tap: () => act.tool('fill') });
    if (can.pattern) B.push({ id: 'patterns', name: 'Patterns', pic: patPic('stars', solid, base), cls: 't', tap: () => act.open('pattern') });
    if (can.finish) B.push({ id: 'finishes', name: 'What it is made of', pic: finishPic(P.finish || 'glass', P, 70), cls: 't', tap: () => act.open('finish') });
    if (P.holes) B.push({ id: 'holes', name: P.holes === 'open' ? 'Close the holes' : 'Open the holes', pic: PIC.holes(P.holes !== 'open'), cls: 't', tap: act.holes });
    if (can.photo) B.push({ id: 'photo', name: 'Put a photo on it', pic: PIC.photo, cls: 't', tap: act.photo });
    if (!can.sheet) B.push({ id: 'reshape', name: 'Draw the shape again', pic: PIC.redraw, cls: 't', tap: act.reshape });
    B.push(
      { id: 'undo', name: 'Undo', pic: PIC.undo, cls: 't', tap: act.undo },
    );
  }
  B.push({ id: 'done', name: 'Ready', pic: PIC.check, bg: '#1f9d57', cls: P.open ? '' : 't', gap: 1, tap: act.done });
  return B;
}

const CSS = `.xt.wk .col{position:absolute;top:calc(20px + var(--t,0px));display:flex;flex-direction:column;gap:10px;align-items:center;pointer-events:none}.xt.wk .col>*{pointer-events:auto}
.xt.wk .col.l{left:calc(20px + var(--l,0px))}.xt.wk .col.r{right:calc(20px - var(--r,0px))}.xt.wk .wb{width:84px;height:84px;border-radius:26px;background:rgba(255,255,255,.92);flex:none;box-sizing:border-box}.xt.wk .wb svg,.xt.wk .wb img{max-width:74px;max-height:74px}
.xt.wk .wb.on{box-shadow:0 0 0 6px #ffd257}.xt.wk .wb.back9{border:5px solid #ff9a2e;position:relative}.xt.wk .g{position:static;width:64px;height:64px;border-radius:32px}
.xt.wk .time{position:relative;right:auto;top:auto;flex:none}.xt.wk .row{margin-bottom:var(--b,0px)}.xt.wk.short .row{left:calc(112px + var(--l,0px));right:calc(112px - var(--r,0px))}.xt.wk.wide9 .row{left:calc(8px + var(--l,0px));right:calc(8px - var(--r,0px))}
.xt.wk.port.wide9 .row{left:4px;right:4px}.xt.wk.short .b.c,.xt.wk.short .g{width:68px;height:68px}.xt.wk.short .b.t{width:78px;height:78px}.xt.wk.short.wide9 .row{gap:8px}.xt.wk .sign{width:64px;height:64px;border-radius:20px;background:rgba(255,255,255,.85);display:grid;place-items:center;flex:none}.xt.wk .col .sign{pointer-events:none}.xt.wk .g.beside{position:absolute;left:94px;top:10px}.xt.wk .wb.hint9{position:absolute;left:94px;top:0}.xt.wk.first9 .tip{left:calc(20px + var(--l,0px));top:calc(112px + var(--t,0px))}.xt.wk .tip{left:calc(110px + var(--l,0px));top:calc(26px + var(--t,0px))}
.xt.wk canvas.cover{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;transition:opacity .7s}.xt.wk .b.dark,.xt.wk .b.sky{color:#fff}.xt.wk .b.pop{animation:wkpop .35s}
.xt.wk .s,.xt.wk .g,.xt.wk .tip,.xt.wk .time{translate:none!important}@keyframes wkpop{40%{transform:scale(1.12)}}@media (prefers-reduced-motion:reduce){.xt.wk canvas.cover{transition:none}.xt.wk .b.pop{animation:none}}`;

export function createScreen(host, on) {
  if (!document.getElementById('xt-css')) screen(document.createElement('div'), () => {}); // brings the style of ui.js into the page
  if (!document.getElementById('wk-css')) {
    const s = document.createElement('style');
    s.id = 'wk-css';
    s.textContent = CSS + FOLD_CSS;
    document.head.append(s);
  }
  const root = document.createElement('div');
  root.className = 'xt wk';
  host.replaceChildren(root);
  const mk = (t, c) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    root.append(e);
    return e;
  };
  let view = mk('canvas', 'f');
  const cover = mk('canvas', 'cover'),
    ink = mk('canvas', 'f');
  ink.setAttribute('aria-label', tr('Drawing area'));
  const foot = mk('div'),
    left = mk('div', 'col l'),
    right = mk('div', 'col r'),
    tip = mk('span', 'tip'),
    top = mk('div'),
    file = mk('input');
  tip.textContent = tr('For grown-ups: press and hold');
  file.type = 'file';
  file.accept = 'image/*';
  file.style.display = 'none';
  file.setAttribute('aria-label', tr('Put a photo on it'));
  file.onchange = () => {
    const f = file.files[0];
    file.value = '';
    if (f) on.photo(f);
  };
  const time = document.createElement('div');
  time.className = 'time';
  time.dataset.time = '';
  time.tabIndex = 0;
  time.innerHTML = '<div class="knob"></div>';
  for (const [k, v] of [
    ['role', 'slider'],
    ['aria-label', tr('Time of day')],
    ['aria-orientation', 'vertical'],
    ['aria-valuemin', 0],
    ['aria-valuemax', 100],
  ])
    time.setAttribute(k, v);
  const sign = document.createElement('div'); // the memory is full: only a picture, it takes no touch
  sign.className = 'sign';
  sign.dataset.sign = 'full';
  sign.setAttribute('role', 'img');
  sign.setAttribute('aria-label', tr('The space for this game is full.'));
  sign.innerHTML = PIC.full;
  const taps = new Map(),
    was = {};
  let W = 0,
    H = 0,
    knob = -1,
    footAt = null,
    changed = -1e4,
    slide = 270; // height of the bar for day and night
  let foldable = false,
    small9 = false,
    open9 = null, // where the folder is laid out: the key of the row it belongs to
    key9 = '';
  const sun = sunBar(root, () => {
    footAt = null;
    on.say();
  });
  /** One line on a phone (fold.js). After every change of the row or of the glass. */
  function fold() {
    const row = foot.querySelector('.row');
    taps.delete('more9');
    if (!row) return;
    const wide9 = root.classList.contains('wide9'),
      port = W < H,
      tap = () => {
        open9 = open9 === key9 ? null : key9;
        on.say(true);
      },
      m =
        small9 && foldable
          ? foldRow(row, { room: W - (port ? 8 : wide9 ? 16 : 224), port, open: open9 === key9, tap })
          : (row.querySelectorAll('.more9').forEach((e) => e.remove()), row.querySelectorAll('.in9').forEach((e) => e.classList.remove('in9')), null);
    if (m) taps.set('more9', { key: 'row', tap });
    footAt = null;
  }
  const html = (b, base) =>
    b.br
      ? '<i class="br"></i>'
      : `<button class="${base} ${b.cls || ''}${b.on ? ' ' + (b.cls === 'c' ? 'on' : base === 'b' && b.cls !== 't' ? 'p on' : 'on') : ''}${b.big ? ' big' : ''}" data-act="${b.id}" aria-label="${tr(b.name).replace(/"/g, '&quot;')}"` +
        `${b.on === undefined ? '' : ` aria-pressed="${!!b.on}"`} style="${b.bg ? `background:${b.bg.replace(/"/g, "'")};` : ''}${b.gap ? 'margin-left:14px;' : ''}${b.off ? 'visibility:hidden;' : ''}">${b.pic || ''}</button>`;
  function fill(el, key, list, base, wrap) {
    const old = [...taps].filter(([, v]) => v.key === key).map(([k]) => k);
    if (list.some((b) => b.id && !old.includes(b.id))) {
      changed = performance.now();
      // nobody sees a button before it is drawn, and a new dress may hold the pictures up for a while
      requestAnimationFrame(() => requestAnimationFrame(() => (changed = performance.now())));
    }
    for (const k of old) taps.delete(k);
    list.forEach((b) => {
      if (b.id) taps.set(b.id, { key, tap: b.tap, hold: b.hold });
    });
    const h = list.map((b) => (b.node ? `<!--${b.id}-->` : html(b, base))).join('');
    if (was[key] === h) return false;
    was[key] = h;
    el.innerHTML = wrap && h ? wrap(h) : h;
    footAt = null;
    list.forEach((b, i) => {
      if (b.node) el.insertBefore(b.node, [...el.children][i] || null);
    });
    return true;
  }
  return {
    root,
    ink,
    cover,
    time,
    sign,
    taps,
    get view() {
      return view;
    },
    get slide() {
      return slide;
    },
    /** when a button came up that was not there before */
    get changed() {
      return changed;
    },
    fresh() {
      const n = document.createElement('canvas');
      n.className = 'f';
      view.replaceWith(n);
      view = n;
      return n;
    },
    size(w, h, k) {
      W = w;
      H = h;
      footAt = null;
      root.classList.toggle('port', w < h);
      root.classList.toggle('short', w > h && h < 720);
      small9 = isSmall(w * k, h * k);
      sun.small(small9);
      slide = w < h && h < 1000 ? 200 : 270; // on a low upright glass the column ends above the things on the ground
      time.style.height = slide + 'px';
      knob = -1;
      Object.assign(root.style, { width: w + 'px', height: h + 'px', transform: k === 1 ? '' : `scale(${k})` });
      fold();
    },
    notch(n, k) {
      // [top, right, bottom, left] in px of the glass; the same sums as in the shell page of the app
      const wide = W > H,
        set = (a, v) => root.style.setProperty(a, v / k + 'px');
      set('--l', Math.max(0, n[3] - 8));
      set('--r', -Math.max(0, n[1] - 8));
      set('--t', wide ? 0 : Math.max(0, n[0] - 8));
      set('--b', wide ? 0 : Math.max(0, n[2] - 12));
      footAt = null;
    },
    /** key: what the row belongs to; with another one an open folder is closed. null: never folded (things to choose from). */
    row(list, key = null) {
      fill(foot, 'row', list, 'b', (h) => `<div class="row">${h}</div>`);
      foldable = key !== null;
      if (key !== key9) open9 = null;
      key9 = key;
      fold();
    },
    sun,
    left: (list) => fill(left, 'l', list, 'wb'),
    right: (list) => fill(right, 'r', list, 'wb'),
    wide(v) {
      if (root.classList.contains('wide9') !== v) {
        root.classList.toggle('wide9', v);
        footAt = null;
      }
    },
    panel(h, list = []) {
      if (was.panel === h) return;
      was.panel = h;
      for (const [k, v] of taps) if (v.key === 'panel') taps.delete(k);
      list.forEach((b) => taps.set(b.id, { key: 'panel', tap: b.tap, hold: b.hold }));
      top.innerHTML = h || '';
    },
    button: (b) => html(b, 'b'),
    get top() {
      return top;
    },
    footTop() {
      if (footAt === null) {
        const e = root.querySelector('.row'),
          o = root.getBoundingClientRect();
        if (!o.height) return H * 0.7; // got ready out of sight (worlds.js): nothing can be measured yet, and nothing wrong may be kept
        footAt = e ? ((e.getBoundingClientRect().top - o.top) / o.height) * H : H;
      }
      return footAt;
    },
    rect(id) {
      const e = root.querySelector(id === 'time' ? '[data-time]' : id === 'full' ? '[data-sign]' : `[data-act="${id}"]`); // the slider for day and night is no button
      if (!e || !e.offsetWidth) return null;
      const r = e.getBoundingClientRect(),
        o = root.getBoundingClientRect(),
        k = W / o.width;
      return { x: (r.left - o.left) * k, y: (r.top - o.top) * k, w: r.width * k, h: r.height * k, off: e.style.visibility === 'hidden' };
    },
    pulse(id) {
      if (was.pulse === id) return;
      was.pulse = id;
      root.querySelectorAll('.pulse').forEach((e) => e.classList.remove('pulse'));
      let e = id && root.querySelector(`[data-act="${id}"]`);
      if (e && e.classList.contains('in9')) e = root.querySelector('.more9');
      if (e) e.classList.add('pulse');
    },
    pop(id) {
      const e = root.querySelector(`[data-act="${id}"]`);
      if (e) {
        e.classList.remove('pop');
        void e.offsetWidth;
        e.classList.add('pop');
      }
    },
    tip() {
      tip.style.opacity = 1;
      clearTimeout(tip.t);
      tip.t = setTimeout(() => {
        tip.style.opacity = 0;
      }, 2200);
    },
    file: () => file.click(),
    day(t) {
      if (Math.abs(t - knob) < 0.002) return;
      knob = t;
      const k = time.firstChild;
      k.style.top = `${3 + (1 - t) * (slide - 84)}px`;
      k.classList.toggle('night', t < 0.08);
      k.style.background =
        t > 0.3 ? `radial-gradient(circle,#fff6cf 0 30%,${t > 0.7 ? '#ffd23d' : '#ffa53d'} 62%)` : 'radial-gradient(circle at 68% 34%,#33437f 0 44%,#fff4cf 46%)';
      time.setAttribute('aria-valuenow', Math.round(t * 100));
      time.setAttribute('aria-valuetext', tr(t < 0.3 ? 'Night' : t < 0.7 ? 'Sunset' : 'Day'));
    },
    stop() {
      sun.stop();
      clearTimeout(tip.t);
      root.remove();
    },
  };
}

/** A child's pointing hand, its finger tip at (0, 0). */
export function hand(x, px, py, k = 1, down = false) {
  x.save();
  x.translate(px, py);
  x.rotate(-0.32);
  x.scale(k * (down ? 0.94 : 1), k * (down ? 0.94 : 1));
  x.lineJoin = x.lineCap = 'round';
  x.shadowColor = 'rgba(20,20,60,.35)';
  x.shadowBlur = 14;
  x.shadowOffsetY = 6;
  x.beginPath();
  x.moveTo(-9, 10);
  x.quadraticCurveTo(-9, -3, 0, -3);
  x.quadraticCurveTo(9, -3, 9, 10);
  x.lineTo(9, 40);
  x.quadraticCurveTo(26, 34, 28, 46);
  x.quadraticCurveTo(42, 42, 43, 54);
  x.quadraticCurveTo(56, 52, 55, 66);
  x.quadraticCurveTo(56, 98, 38, 106);
  x.lineTo(6, 106);
  x.quadraticCurveTo(-14, 90, -28, 66);
  x.quadraticCurveTo(-32, 54, -20, 54);
  x.quadraticCurveTo(-14, 55, -9, 62);
  x.closePath();
  x.fillStyle = '#ffffff';
  x.fill();
  x.shadowColor = 'transparent';
  x.strokeStyle = '#1b2a63';
  x.lineWidth = 4.5;
  x.stroke();
  x.beginPath();
  x.moveTo(28, 48);
  x.lineTo(28, 62);
  x.moveTo(43, 56);
  x.lineTo(43, 68);
  x.lineWidth = 3.5;
  x.stroke();
  x.restore();
}
