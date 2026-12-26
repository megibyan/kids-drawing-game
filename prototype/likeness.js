// From what the camera measured to a doll of this game: a cartoon that is like the child, made only of what the editor can also choose.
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

/** Three hair styles, the likeliest first. All of them suit every child: which one it is, only the child knows. */
export function hairOf(m) {
  const len = clamp(num(m.len)),
    curl = clamp(num(m.curl)),
    up = clamp(num(m.up)),
    tag = (...k) => Math.max(0, ...Object.entries(m.tags || {}).map(([n, v]) => (k.some((q) => n.toLowerCase().includes(q)) ? num(v) : 0))),
    n = len > 0.62 ? 2 : len > 0.26 ? 1 : 0,
    L = [];
  const add = (hair, l = n) => L.some((q) => q.hair === hair) || L.push({ hair, len: l });
  if (num(m.bald) > 0.6) add('fuzz', 0);
  if (tag('dreadlock', 'locs') > 0.4) add('locs', Math.max(1, n));
  if (tag('braid', 'pigtail') > 0.4) add('braids', Math.max(1, n));
  if (tag('ponytail') > 0.4) add('pony', 1);
  if (up > 0.5) (curl > 0.6 ? ['afro', 'puffs'] : ['bun', 'buns']).forEach((h) => add(h, 1));
  if (curl > 0.6) (n === 0 ? ['curly', 'afro', 'fuzz'] : n === 1 ? ['curly', 'afro', 'puffs'] : ['curly', 'locs', 'puffs']).forEach((h) => add(h));
  else if (curl > 0.35) (n === 0 ? ['tousle', 'curly', 'bowl'] : ['wavy', 'curly', 'pony']).forEach((h) => add(h));
  else (n === 0 ? ['tousle', 'bowl', 'pony'] : n === 1 ? ['bob', 'wavy', 'bowl'] : ['long', 'wavy', 'pony']).forEach((h) => add(h, h === 'pony' ? Math.max(1, n) : n));
  return L.slice(0, 3);
}
/** { look, hairs } for the doll. `was` = the look that is saved, with extra: what the camera could not see stays exactly as it is. */
export function likeness(m, was) {
  const hairs = hairOf(m),
    skin = read(m.skin),
    hair = num(m.bald) > 0.6 ? null : read(m.hair),
    iris = read(m.iris),
    open = num(m.eyeRatio, 0.36),
    look = { ...was, ...hairs[0] };
  if (skin !== null) look.skin = skinAt(skin);
  if (hair !== null && num(m.hairSure, 1) > 0.25) look.hairC = clean(hair, NATURAL, 0.4);
  if (iris !== null) look.iris = clean(iris, IRISES.slice(0, 7), 0.6);
  look.eye = open < 0.29 ? 'almond' : open > 0.44 ? 'big' : 'round';
  look.extra = (num(was && was.extra) & 3) | (num(m.glasses) > 0.5 ? X.round : 0);
  return { look, hairs };
}
