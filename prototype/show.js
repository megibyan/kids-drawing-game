// The show: camera and light as a pure function of the song, so any moment can be drawn and checked.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// [start, x,y,z, tx,ty,tz, fov], start as a share of the song
const WIDE = [
  [0, 0, 2.3, 10.9, 0, 2.15, 0, 32],
  [.1, -2.1, 1.0, 8.4, 0, 2.05, 0, 36],
  [.25, 1.5, 2.2, 8.0, 0, 2.1, 0, 33],
  [.38, -1.4, 2.7, 8.2, 0, 2.2, 0, 33],
  [.5, 1.9, 1.35, 10.4, 0, 1.8, 0, 34],
  [.7, 0, 2.6, 13.2, 0, 2.75, 0, 35],
  [.9, 0, 2.35, 11.4, 0, 2.2, 0, 32],
];
const TALL = [
  [0, 0, 2.5, 14.4, 0, 2.2, 0, 38],
  [.1, -2.1, 1.2, 12, 0, 2.1, 0, 38],
  [.25, 1.3, 2.3, 11.4, 0, 2.1, 0, 38],
  [.38, -1.2, 2.8, 11.6, 0, 2.2, 0, 38],
  [.5, 1.5, 1.6, 14.6, 0, 2, 0, 38],
  [.7, 0, 3, 16.6, 0, 3, 0, 38],
  [.9, 0, 2.5, 14.8, 0, 2.3, 0, 38],
];
const EASE = .045; // about 1.7 s of glide into each shot
export function shot(f, tall, calm) {
  const S = tall ? TALL : WIDE; if (calm) return S[S.length - 1].slice(1);
  let i = 0; while (i < S.length - 1 && f >= S[i + 1][0]) i++;
  const len = (S[i + 1] ? S[i + 1][0] : 1) - S[i][0], drift = clamp((f - S[i][0]) / len), a = S[i].slice(1), k = smooth((f - S[i][0]) / EASE / 1.6);
  const slow = (q, d) => [q[0] * (1 - .12 * d), q[1] + .1 * d, q[2] - .35 * d, ...q.slice(3)]; // never quite still
  return i ? mix(slow(S[i - 1].slice(1), 1), slow(a, drift), k) : slow(a, drift);
}
export const light = (f) => f < .03 ? 1 - smooth(f / .03) : f > .9 ? .25 * smooth((f - .9) / .1) : 0; // 1 = as it was, 0 = dark
export const PART = { lights: .1, solos: .22, dance: .5, sky: .7, end: .9 };
