// From what the camera measured to a doll of this game: a cartoon that is like the child, made only of what the editor can also choose.
// `look.f` and the values beside it: docs/design/level-up.md, section E. An older doll passes over what it does not know.
// Skin lies on the line through the palette (a number between two places), hair and eyes are the measured colour, moved a little towards a clean one.
import { SKINS, HAIRS, IRISES, X } from './dress-body.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  num = (v, d = 0) => (Number.isFinite(v) ? v : d);
const rgb = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255),
  lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
  gam = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
/** OKLab: distances in it are about what an eye sees. */
export function lab(n) {
  const [r, g, b] = rgb(n).map(lin),
    l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
    m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
    s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function unlab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3,
    m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3,
    s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
    .map((v) => Math.round(clamp(gam(Math.max(0, v))) * 255))
    .reduce((n, v) => n * 256 + v, 0);
}
export const hexOf = (n) => '#' + n.toString(16).padStart(6, '0');
/** '#rrggbb' -> number, everything else -> null */
export const read = (s) => (typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s) ? parseInt(s.slice(1), 16) : null);
const far = (a, b, k = 1) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * k, (a[2] - b[2]) * k);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** The place on the line through the skins that is most like it, with one decimal place. */
export function skinAt(n) {
  const c = lab(n),
    P = SKINS.map((s) => lab(s[0]));
  let best = 0,
    bd = 9;
  for (let i = 0; i < P.length - 1; i++)
    for (let k = 0; k <= 10; k++) {
      const d = far(c, mix(P[i], P[i + 1], k / 10));
      if (d < bd) [bd, best] = [d, i + k / 10];
    }
  return Math.round(best * 10) / 10;
}
const NATURAL = [...HAIRS.slice(0, 6).map((h) => h[0]), 0x8d8a88, 0xdedbd6]; // also grey and white, for grandparents
/** Halfway to the nearest clean colour, so that the light of the room does not make it muddy. */
const clean = (n, list, k) => {
  const c = lab(n),
    P = list.map(lab),
    p = P.reduce((a, b) => (far(c, b, 1.4) < far(c, a, 1.4) ? b : a));
  const q = mix(c, p, k);
  q[0] = Math.max(q[0], 0.2);
  return hexOf(unlab(q));
};

/* What every hair style looks like from the front, read off its recipe in dress-body.js, one row for each length: how far it falls beside the face (0 chin and higher,
   .5 shoulder, 1 below), curls, how high it stands on top, how full it is (-1..1, 0 = lies loosely on the head), how much of the forehead it covers.
   `odd`: a camera from the front cannot tell it from its plainer sister, so that one comes first. */
const FRONT = {
  fuzz: [null, { len: 0, curl: 0, up: 0, vol: -0.9, fringe: 0 }, { len: 0, curl: 0.95, up: 0, vol: -0.5, fringe: 0, odd: 0.1 }],
  tousle: [
    { len: 0, curl: 0.1, up: 0, vol: -0.35, fringe: 0.1 },
    { len: 0.1, curl: 0.2, up: 0.05, vol: 0.15, fringe: 0.65 },
    { len: 0.3, curl: 0.2, up: 0.05, vol: 0.15, fringe: 0.8 },
  ],
  bowl: [
    { len: 0, curl: 0, up: 0, vol: -0.15, fringe: 0.35, odd: 0.05 },
    { len: 0.12, curl: 0, up: 0, vol: 0, fringe: 0.9 },
    { len: 0.3, curl: 0, up: 0, vol: 0.05, fringe: 1 },
  ],
  bob: [
    { len: 0.22, curl: 0, up: 0, vol: 0, fringe: 0 },
    { len: 0.38, curl: 0, up: 0, vol: 0.1, fringe: 0 },
    { len: 0.52, curl: 0, up: 0, vol: 0.1, fringe: 0 },
  ],
  long: [
    { len: 0.35, curl: 0, up: 0, vol: 0, fringe: 0.95 },
    { len: 0.6, curl: 0, up: 0, vol: 0, fringe: 0.95 },
    { len: 1, curl: 0, up: 0, vol: 0, fringe: 0.45 },
  ],
  wavy: [
    { len: 0.4, curl: 0.5, up: 0, vol: 0.15, fringe: 0 },
    { len: 0.65, curl: 0.45, up: 0, vol: 0.15, fringe: 0 },
    { len: 1, curl: 0.5, up: 0, vol: 0.15, fringe: 0 },
  ],
  curly: [
    { len: 0, curl: 1, up: 0, vol: 0, fringe: 0.1 },
    { len: 0.15, curl: 1, up: 0.1, vol: 0.4, fringe: 0.3 },
    { len: 0.7, curl: 0.9, up: 0.1, vol: 0.4, fringe: 0.3 },
  ],
  afro: [
    { len: 0, curl: 1, up: 0.15, vol: 0.35, fringe: 0, odd: 0.05 },
    { len: 0.1, curl: 1, up: 0.6, vol: 0.8, fringe: 0 },
    { len: 0.2, curl: 1, up: 1, vol: 1, fringe: 0 },
  ],
  puffs: [null, { len: 0, curl: 0.95, up: 0.6, vol: 0.5, fringe: 0, knots: 2, odd: 0.15 }, null],
  locs: [null, { len: 0.5, curl: 0.6, up: 0, vol: 0, fringe: 0, odd: 0.3 }, { len: 1, curl: 0.6, up: 0, vol: 0.05, fringe: 0, odd: 0.3 }],
  braids: [null, { len: 0.75, curl: 0.25, up: 0, vol: -0.4, fringe: 0, odd: 0.3 }, { len: 1, curl: 0.25, up: 0, vol: -0.4, fringe: 0, odd: 0.3 }],
  pony: [null, { len: 0.05, curl: 0, up: 0.1, vol: -0.5, fringe: 0, odd: 0.25 }, null],
  buns: [null, { len: 0, curl: 0, up: 0.5, vol: -0.3, fringe: 0, knots: 2, odd: 0.05 }, null],
  bun: [{ len: 0, curl: 0, up: 0.6, vol: -0.4, fringe: 0, knots: 1 }, { len: 0.05, curl: 0, up: 0.95, vol: -0.3, fringe: 0, knots: 1 }, null],
};
const USUAL = { len: 0.2, curl: 0.1, up: 0, vol: -0.1, fringe: 0.3 }, // for what was not seen
  WEIGH = { len: 2.4, curl: 1.8, up: 1.4, vol: 0.7, fringe: 0.9 };
/** Three hair styles, the best match first: every style in every length against what was measured. Three different ones, so there is a real choice. */
export function hairOf(m) {
  if (num(m.bald) > 0.6)
    return [
      { hair: 'fuzz', len: 0 },
      { hair: 'fuzz', len: 1 },
      { hair: 'tousle', len: 0 },
    ];
  const tag = (...k) => Math.max(0, ...Object.entries(m.tags || {}).map(([n, v]) => (k.some((q) => n.toLowerCase().includes(q)) ? num(v) : 0))),
    said = { locs: tag('dreadlock', 'locs'), braids: tag('braid', 'pigtail'), pony: tag('ponytail') },
    L = [];
  for (const [hair, rows] of Object.entries(FRONT)) {
    const best = rows
      .map((r, len) => {
        if (!r) return null;
        let d = num(said[hair]) > 0.4 ? -1 : r.odd || 0;
        for (const k of Object.keys(WEIGH)) d += WEIGH[k] * (clamp(num(m[k], USUAL[k]), k === 'vol' ? -1 : 0) - r[k]) ** 2;
        if (Number.isFinite(m.knots)) d += 0.5 * Math.min(2, Math.abs(m.knots - (r.knots || 0)));
        return { hair, len, d };
      })
      .filter(Boolean)
      .reduce((a, b) => (b.d < a.d ? b : a));
    L.push(best);
  }
  return L.sort((a, b) => a.d - b.d)
    .slice(0, 3)
    .map(({ hair, len }) => ({ hair, len }));
}

/* The face. `m.shape` says how far each number is from the average of that age, in standard deviations (Face.swift; what was not seen is missing).
   An unusual thing is drawn stronger, as a caricature does: 1.75 times (Rhodes, Brennan, Carey 1987: people are known sooner from such a drawing). At 3 deviations
   the doll is at its end, and it gets there softly. What goes with where somebody's family comes from (nose, lips, the shape of the lids) is taken over
   as it is and never made stronger: a doll that is like the child, not a joke about its people. */
const AS_IT_IS = ['noseWide', 'noseBig', 'noseHump', 'noseBend', 'lips', 'eyeOpen', 'eyeTilt'];
export const SHAPE = ['wide', 'long', 'jaw', 'chin', 'cheek', 'eyeGap', 'eyeBig', 'eyeOpen', 'eyeTilt', 'browUp', 'browArch', 'browThick', 'noseWide', 'noseLong', 'noseBig', 'noseHump', 'noseTip', 'noseBend', 'mouthWide', 'lips', 'ears'];
/** one number of the seam: -1..1 in steps of .125 */
export const strong = (k, z) => {
  const as = AS_IT_IS.includes(k);
  return Math.round(clamp(Math.tanh((z / 3) * (as ? 1 : 1.75)), as ? -0.625 : -1, as ? 0.625 : 1) * 8) / 8 || 0;
};
/** { look, hairs } for the doll. `was` = the look that is saved, with extra: what the camera could not see stays exactly as it is. */
export function likeness(m, was) {
  const hairs = hairOf(m),
    skin = read(m.skin),
    bald = num(m.bald) > 0.6,
    hair = bald ? null : read(m.hair),
    iris = read(m.iris),
    brow = read(m.browC),
    beard = read(m.beardC),
    look = { ...was, ...(Number.isFinite(m.len) || bald ? hairs[0] : {}) }; // the outline of the hair may come later or never
  if (skin !== null) look.skin = skinAt(skin);
  if (hair !== null && num(m.hairSure, 1) > 0.25) look.hairC = clean(hair, NATURAL, 0.4);
  if (iris !== null) look.iris = clean(iris, IRISES.slice(0, 7), 0.6);
  // shape: only what was measured is new, 0 needs no word
  const f = { ...(was && was.f) };
  for (const k of SHAPE) if (m.shape && Number.isFinite(m.shape[k])) f[k] = strong(k, m.shape[k]);
  for (const k of Object.keys(f)) if (!f[k]) delete f[k];
  if (m.shape || Object.keys(f).length) look.f = f; // empty: somebody was measured and is quite average, that is not the doll of before
  else delete look.f;
  if (Number.isFinite(m.grown)) look.grown = Math.round(clamp(m.grown) * 2) / 2; // only how much of a nose the doll has: child, in between, grown-up
  if (brow !== null) look.browC = clean(brow, NATURAL, 0.3);
  if (Number.isInteger(m.beard) && m.beard >= 0 && m.beard < 6) {
    delete look.beard;
    delete look.beardC;
    if (m.beard) {
      look.beard = m.beard;
      if (beard !== null) look.beardC = clean(beard, NATURAL, 0.3);
      else if (look.hairC) look.beardC = look.hairC;
    }
  }
  if (Number.isInteger(m.top) && m.top >= 0 && m.top < 6) {
    // the camera counts from the mirror (2 = parted at its left), the doll from itself (2 = its own left, at the right of the picture)
    if (m.top && !bald) look.top = m.top === 2 ? 3 : m.top === 3 ? 2 : m.top;
    else delete look.top;
  }
  if (Number.isFinite(m.vol)) {
    const v = Math.round(clamp(m.vol, -1) * 8) / 8;
    if (v && !bald) look.vol = v;
    else delete look.vol;
  }
  const frame = num(m.glasses) > 0.5 ? (m.frame === 'square' ? X.square : m.frame === 'large' ? X.large || X.round : X.round) : 0;
  look.extra = (num(was && was.extra) & 3) | frame;
  return { look, hairs };
}
