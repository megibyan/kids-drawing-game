// All sound of the game, made in code. No files, no network.
// Palette: C major. Every free sound uses C D E G A, so any touch fits the music under it.
// Instruments and effects are computed once into small buffers; a playing note is then only two nodes.

const TAU = Math.PI * 2;
const SCALE = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93]; // C5 .. A6
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const perf = () => (typeof performance === 'undefined' ? Date.now() : performance.now()) / 1000;

function seeded(s) {
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- building blocks (plain arrays)

// Raised-cosine ends: every sound starts and ends at true silence.
function ends(d, sr, a, r) {
  const A = Math.round(a * sr), R = Math.round(r * sr), n = d.length;
  for (let i = 0; i < A; i++) d[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / A);
  for (let i = 0; i < R; i++) d[n - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / R);
  return d;
}

function level(d, peak = 1) {
  let m = 1e-9;
  for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i]));
  for (let i = 0; i < d.length; i++) d[i] *= peak / m;
  return d;
}

// Struck metal or string: a sum of decaying partials [ratio, loudness, seconds to -60 dB].
function struck(sr, f, dur, parts, attack) {
  const n = Math.round(dur * sr), d = new Float32Array(n);
  for (const [ratio, amp, t60] of parts) {
    const fr = f * ratio;
    if (fr > 8500) continue;
    const w = (TAU * fr) / sr, r = 10 ** (-3 / (t60 * sr)), a = 2 * r * Math.cos(w), b = -r * r;
    let y1 = 0, y0 = (Math.sin(w) * amp) / (1 + (fr / 5000) ** 4);
    for (let i = 1; i < n; i++) { d[i] += y0; const y = a * y0 + b * y1; y1 = y0; y0 = y; }
  }
  return level(ends(d, sr, attack, 0.08));
}

// Noise through a band whose centre moves: freq(k), amp(k), k = 0..1 over the sound.
function air(sr, dur, freq, q, amp, rnd, d = new Float32Array(Math.round(dur * sr)), at = 0) {
  const n = Math.round(dur * sr), o = Math.round(at * sr);
  let a = 0, b = 0, g = 0, r = 1 / q, h = 1;
  for (let i = 0; i < n && o + i < d.length; i++) {
    if (!(i & 31)) { g = Math.tan((Math.PI * Math.min(freq(i / n), sr * 0.4)) / sr); h = 1 / (1 + g * (g + r)); }
    const v3 = rnd() * 2 - 1 - b, v1 = h * (a + g * v3), v2 = b + g * v1;
    a = 2 * v1 - a; b = 2 * v2 - b;
    d[o + i] += v1 * r * amp(i / n);
  }
  return d;
}

// Rounds off the very top (one pole at 5 kHz), so no noise ever hisses.
function dull(d, sr) {
  const k = 1 - Math.exp((-TAU * 5000) / sr);
  let y = 0;
  for (let i = 0; i < d.length; i++) d[i] = y += (d[i] - y) * k;
  return ends(d, sr, 0.002, 0.004);
}

const hump = (k, p = 0.3) => (k < p ? 0.5 - 0.5 * Math.cos((Math.PI * k) / p) : 0.5 + 0.5 * Math.cos((Math.PI * (k - p)) / (1 - p)));

// A gliding soft tone: freq(k), amp(k).
function tone(sr, dur, freq, amp, d, at = 0) {
  const n = Math.round(dur * sr), o = Math.round(at * sr);
  let p = 0;
  for (let i = 0; i < n && o + i < d.length; i++) {
    p += (TAU * freq(i / n)) / sr;
    d[o + i] += (Math.sin(p) + 0.22 * Math.sin(2 * p)) * amp(i / n);
  }
}

// One syllable of a plush animal: harmonics shaped by a small mouth.
function syllable(sr, d, at, dur, f0, mouth, amp, rnd) {
  const n = Math.round(dur * sr), o = Math.round(at * sr), H = Math.floor(4200 / Math.max(f0(0), f0(0.5), f0(1)));
  const gain = [];
  for (let h = 1; h <= H; h++) {
    const f = h * f0(0.4);
    gain.push(mouth.reduce((s, [c, w, a]) => s + a / (1 + ((f - c) / w) ** 2), 0.05) / h ** 0.7);
  }
  let p = 0;
  for (let i = 0; i < n && o + i < d.length; i++) {
    const k = i / n;
    p += (TAU * f0(k)) / sr;
    let v = 0;
    for (let h = 0; h < H; h++) v += gain[h] * Math.sin((h + 1) * p);
    d[o + i] += v * amp * hump(k, 0.25);
  }
  air(sr, dur * 0.6, () => mouth[1][0], 1.2, (k) => 0.22 * amp * hump(k), rnd, d, Math.max(0, at - 0.02));
}

// ---------------------------------------------------------------- instruments

const longBy = (m, a, b) => clamp(a * (880 / hz(m)) ** 0.4, 1.1, b);

export const INSTRUMENTS = {
  // music box / celesta: warm fundamental, a clear octave, and a short high "tine"
  box: (sr, m) => {
    const t = longBy(m, 2.5, 3.4);
    return [struck(sr, hz(m), t * 0.92, [[1, 1, t], [1.0018, 0.3, t * 0.8], [2.001, 0.24, t * 0.55], [3.01, 0.07, t * 0.3], [4.02, 0.1, t * 0.2], [6.27, 0.08, 0.12]], 0.004)];
  },
  bell: (sr, m) => {
    const t = longBy(m, 3.4, 4);
    return [struck(sr, hz(m), t * 0.92, [[1, 1, t], [1.0025, 0.45, t], [2.005, 0.3, t * 0.6], [2.76, 0.14, t * 0.35], [5.4, 0.05, 0.3]], 0.006)];
  },
  harp: (sr, m) => {
    const t = longBy(m, 1.7, 3);
    return [struck(sr, hz(m), t * 0.92, [[1, 1, t], [2, 0.55, t * 0.7], [3, 0.3, t * 0.5], [4, 0.14, t * 0.35], [5, 0.07, t * 0.25]], 0.006)];
  },
  // soft strings: a 2 s loop holding only whole cycles, so it closes without a seam
  pad: (sr, m) => {
    const L = Math.round(sr * 2), f = Math.round(hz(m) * 2), out = [new Float32Array(L), new Float32Array(L)];
    const rnd = seeded(m * 77);
    for (let h = 1; h <= 6; h++) {
      const amp = (h % 2 ? 1 : 0.7) / h ** 1.55 / (1 + ((h * f) / 2 / 1500) ** 2);
      for (const [c, off, k] of [[0, 0, 1], [1, 0, 1], [0, 1, 0.6], [1, -1, 0.6]]) {
        const w = (TAU * (f * h + off)) / 2 / sr, a = 2 * Math.cos(w), ph = off ? rnd() * TAU : h;
        const d = out[c];
        let y1 = Math.sin(ph - w), y0 = Math.sin(ph);
        for (let i = 0; i < L; i++) { d[i] += y0 * amp * k; const y = a * y0 - y1; y1 = y0; y0 = y; }
      }
    }
    for (const d of out) for (let i = 0; i < L; i++) d[i] *= 0.45;
    return out;
  },
};

// ---------------------------------------------------------------- effects: name -> channels (v = variant)

const MOUTHS = [
  { f: 470, say: [[620, 170, 1], [1900, 320, 0.4], [2700, 400, 0.12]] }, // bunny
  { f: 370, say: [[560, 150, 1], [1550, 280, 0.42], [2400, 400, 0.12]] }, // fox
  { f: 235, say: [[480, 140, 1], [1050, 230, 0.5], [2100, 350, 0.12]] }, // bear
];

const EFFECTS = {
  draw: (sr, r) => ends(air(sr, 0.13, (k) => 850 + 350 * k, 0.9, (k) => hump(k, 0.35) * (0.75 + 0.25 * r()), r), sr, 0.008, 0.03),
  paint: (sr, r) => ends(air(sr, 0.2, (k) => 520 + 280 * Math.sin(k * 3), 0.8, (k) => hump(k, 0.45), r), sr, 0.01, 0.05),
  rub: (sr, r) => ends(air(sr, 0.17, (k) => 780 + 260 * Math.sin(k * 5), 1.6, (k) => hump(k, 0.4) * (0.7 + 0.3 * Math.sin(k * 34)), r), sr, 0.008, 0.04),
  puff: (sr, r) => {
    const d = air(sr, 0.5, (k) => 420 + 500 * hump(k, 0.35), 0.7, (k) => 0.75 * hump(k, 0.12) * (1 - k), r);
    tone(sr, 0.17, (k) => 230 + 330 * k ** 0.7, (k) => 0.55 * hump(k, 0.25), d, 0.004);
    return ends(d, sr, 0.005, 0.12);
  },
  whoosh: (sr, r) => ends(air(sr, 0.75, (k) => 320 + 620 * hump(k, 0.45), 0.8, (k) => hump(k, 0.4) ** 1.4, r), sr, 0.02, 0.15),
  hush: (sr, r) => ends(air(sr, 1.1, (k) => 1900 + 700 * k, 0.9, (k) => hump(k, 0.2) ** 1.5, r), sr, 0.02, 0.3),
  swell: (sr, r) => ends(air(sr, 4.4, (k) => 350 + 1500 * k ** 1.5, 0.7, (k) => hump(k, 0.78) ** 1.3, r), sr, 0.1, 0.3),
  boom: (sr, r) => {
    const d = air(sr, 1.5, (k) => 520 * (1 - k) ** 1.6 + 170, 0.6, (k) => Math.exp(-5 * k), r);
    air(sr, 0.35, (k) => 800 - 350 * k, 0.7, (k) => 0.5 * Math.exp(-6 * k), r, d);
    tone(sr, 0.7, (k) => 118 - 50 * k, (k) => 0.4 * Math.exp(-5 * k), d);
    return ends(d, sr, 0.016, 0.5);
  },
  unwrap: (sr, r) => {
    const d = new Float32Array(Math.round(sr * 1.15));
    for (let i = 0; i < 44; i++) {
      const c = 700 + 1250 * r(), a = (0.25 + 0.75 * r() ** 2) * (i < 26 ? 0.8 : 0.45);
      air(sr, 0.018 + 0.05 * r(), () => c, 1.1, (k) => a * hump(k, 0.2), r, d, (i / 44) ** 0.85 * 1.05 * (0.96 + 0.04 * r()));
    }
    // the tear: noise in quick little teeth, moving up
    air(sr, 0.4, (k) => 750 + 950 * k, 0.8, (k) => 0.75 * hump(k, 0.6) * (0.55 + 0.45 * Math.sin(k * 150)), r, d, 0.34);
    return ends(d, sr, 0.006, 0.1);
  },
  shutter: (sr, r) => {
    const d = new Float32Array(Math.round(sr * 0.3));
    for (const [at, c, a] of [[0, 1500, 0.8], [0.012, 700, 0.8], [0.105, 1100, 0.6], [0.112, 560, 0.7]]) {
      air(sr, 0.06, () => c, 1.6, (k) => a * hump(k, 0.12) * (1 - k), r, d, at);
    }
    return ends(d, sr, 0.004, 0.08);
  },
  step: (sr, r) => {
    const d = new Float32Array(Math.round(sr * 0.17));
    for (let i = 0; i < 9; i++) {
      const c = 500 + 900 * r();
      air(sr, 0.03, () => c, 1, (k) => (1 - i / 11) * (0.4 + 0.6 * r() * 0.2) * hump(k, 0.3), r, d, i * 0.013);
    }
    return ends(d, sr, 0.006, 0.05);
  },
  applause: (sr, r) => [0, 1].map(() => {
    const d = new Float32Array(Math.round(sr * 2.4));
    for (let p = 0; p < 6; p++) {
      const c = 420 + 90 * p, gap = 0.17 + 0.035 * r();
      for (let t = r() * 0.2; t < 2.2; t += gap * (0.9 + 0.2 * r())) {
        const a = hump(t / 2.3, 0.25) * (0.5 + 0.5 * r());
        air(sr, 0.055, () => c, 0.9, (k) => a * hump(k, 0.14) * (1 - k), r, d, t);
      }
    }
    return ends(d, sr, 0.01, 0.2);
  }),
  kick: (sr, r) => {
    const d = air(sr, 0.28, () => 420, 0.7, (k) => 0.4 * Math.exp(-14 * k), r);
    tone(sr, 0.26, (k) => 130 - 62 * k ** 0.5, (k) => 0.9 * Math.exp(-5 * k), d);
    return ends(d, sr, 0.007, 0.08);
  },
  shaker: (sr, r) => ends(air(sr, 0.11, () => 3900, 1.1, (k) => hump(k, 0.4), r), sr, 0.01, 0.03),
  // sleigh bells: many tiny jingles, kept below 5.5 kHz
  sleigh: (sr, r) => {
    const d = new Float32Array(Math.round(sr * 0.4));
    for (let i = 0; i < 16; i++) {
      const s = struck(sr, 2300 + 2700 * r(), 0.22, [[1, 1, 0.2]], 0.003), o = Math.round(sr * 0.13 * r()), a = 0.3 + 0.7 * r();
      for (let j = 0; j < s.length && o + j < d.length; j++) d[o + j] += s[j] * a;
    }
    return ends(d, sr, 0.004, 0.08);
  },
  // horse hoof: hollow and round
  hoof: (sr, r, v) => {
    const f = v % 2 ? 620 : 830, d = struck(sr, f, 0.14, [[1, 1, 0.09], [1.52, 0.4, 0.06]], 0.004);
    air(sr, 0.03, () => f * 1.3, 1, (k) => 0.3 * hump(k, 0.2), r, d);
    return ends(d, sr, 0.004, 0.04);
  },
};

for (const who of [0, 1, 2]) {
  const { f, say } = MOUTHS[who], slow = 1 + who * 0.13;
  EFFECTS['giggle' + who] = (sr, r, v) => {
    const n = 4 + (v % 2), d = new Float32Array(Math.round(sr * (0.2 + n * 0.125 * slow)));
    for (let i = 0; i < n; i++) {
      const top = f * (1.16 - 0.07 * i + 0.08 * r());
      syllable(sr, d, 0.02 + i * 0.125 * slow, 0.095 * slow, (k) => top * (1 + 0.1 * Math.sin(k * 3) - 0.07 * k), say, 1 - 0.13 * i, r);
    }
    return ends(d, sr, 0.006, 0.05);
  };
  EFFECTS['squeak' + who] = (sr, r) => {
    const d = new Float32Array(Math.round(sr * 0.32 * slow));
    syllable(sr, d, 0.01, 0.13 * slow, (k) => f * (1.05 + 0.45 * k), say, 0.9, r);
    syllable(sr, d, 0.13 * slow, 0.16 * slow, (k) => f * (1.5 - 0.35 * k), say, 0.7, r);
    return ends(d, sr, 0.006, 0.05);
  };
}
const VARIANTS = { draw: 5, paint: 4, rub: 4, step: 4, puff: 2, shaker: 3, sleigh: 3, hoof: 2, giggle0: 3, giggle1: 3, giggle2: 3 };

// Room echo: soft, dark, 1.5 s.
function room(sr) {
  const n = Math.round(sr * 1.5);
  return [11, 12].map((s) => {
    const r = seeded(s), d = new Float32Array(n);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const k = i / n;
      lp += ((r() * 2 - 1) - lp) * (0.42 - 0.34 * k);
      d[i] = lp * Math.exp(-6 * k) * Math.min(1, i / (sr * 0.012));
    }
    return ends(d, sr, 0.002, 0.2);
  });
}

// ---------------------------------------------------------------- written music

// 'e5/1.5 r/.5' -> [[midi or null, beats], ...]; bar lines are only for the reader
function tune(s) {
  return s.split(/[\s|]+/).filter(Boolean).map((w) => {
    const [n, b] = w.split('/');
    return [n === 'r' ? null : { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[n[0]] + 12 * (+n[1] + 1), +b];
  });
}

const CHORDS = { // bass, then the soft strings above it
  C: [48, 55, 60, 64], Am: [45, 57, 60, 64], F: [41, 57, 60, 65], G: [43, 55, 59, 62],
  G7: [43, 59, 62, 65], Dm: [50, 57, 62, 65], Em: [40, 55, 59, 64],
};

// Background phrases, own compositions. Four bars each: chords, melody.
const MOODS = {
  calm: {
    beat: 60 / 76, meter: 3,
    phrases: [
      ['C Am F G', 'g5/2 e5/1 | a5/2 e5/1 | f5/1 a5/1 c6/1 | d6/2 b5/1'],
      ['C Em F C', 'e6/2 d6/1 | b5/3 | c6/1 a5/1 f5/1 | g5/3'],
      ['F C Dm G', 'a5/2 c6/1 | g5/2 e5/1 | f5/1 e5/1 d5/1 | g5/3'],
      ['Am F C G', 'c6/2 a5/1 | a5/1 c6/1 f6/1 | e6/2 c6/1 | d6/3'],
      ['F G Em Am', 'c6/3 | d6/1 c6/1 b5/1 | g5/2 b5/1 | a5/3'],
      ['C F C G', 'c5/1 e5/1 g5/1 | a5/3 | g5/1 e5/1 c5/1 | d5/3'],
      ['Am Em F G', 'e5/1 a5/1 c6/1 | b5/2 g5/1 | a5/1.5 g5/.5 f5/1 | g5/2 d5/1'],
    ],
    closes: [
      ['Dm G C C', 'f5/1 a5/1 d6/1 | b5/2 g5/1 | e5/1 g5/1 e6/1 | c6/3'],
      ['F Em Dm C', 'a5/1 g5/1 a5/1 | b5/2 g5/1 | a5/1 f5/1 d5/1 | c5/3'],
      ['F G C C', 'a5/1 c6/1 a5/1 | g5/1 d6/1 b5/1 | c6/3 | r/3'],
    ],
  },
  night: {
    beat: 60 / 58, meter: 4,
    phrases: [
      ['Am F C G', 'e6/3 c6/1 | a5/4 | g5/2 e6/2 | d6/4'],
      ['F C Dm Am', 'c6/2 a5/2 | g5/4 | f5/1 a5/1 d6/2 | c6/4'],
      ['C G Am F', 'g5/3 a5/1 | b5/2 d6/2 | c6/4 | a5/2 r/2'],
      ['Dm Am F C', 'd6/2 a5/2 | c6/2 e5/2 | f5/2 a5/2 | g5/4'],
      ['F Em Am G', 'r/2 a5/2 | b5/3 g5/1 | a5/2 c6/2 | d6/4'],
    ],
    closes: [
      ['F G Am Am', 'a5/2 c6/2 | d6/3 b5/1 | c6/4 | r/4'],
      ['F C G C', 'r/2 a5/2 | g5/1 c6/1 e6/2 | d6/4 | c6/4'],
    ],
  },
};

const TREE_A = 'g4/1 | c5/.75 c5/.25 c5/1.5 d5/.5 | e5/.75 e5/.25 e5/1.5 e5/.5 | d5/.5 e5/.5 f5/1 b4/1 | ';
const BELLS = 'e5/1 e5/1 e5/2 | e5/1 e5/1 e5/2 | e5/1 g5/1 c5/1.5 d5/.5 | e5/4 | ';

// Show songs, written an octave below where the music box plays them. Chords: one entry per bar, 'X:2 Y' = X for 2 beats, then Y.
// from: bar at which each layer joins.
const SONGS = {
  // O Tannenbaum: traditional melody (in print long before 1900). Last two bars are an own ending.
  tannenbaum: {
    bpm: 92, meter: 3, pickup: 1,
    melody: TREE_A + 'd5/1 c5/1 ' + TREE_A + 'd5/1 c5/1 '
      + 'r/.5 g5/.5 | g5/.5 e5/.5 a5/1.5 g5/.5 | g5/.5 f5/.5 f5/1.5 f5/.5 | f5/.5 d5/.5 g5/1.5 f5/.5 | f5/.5 e5/.5 e5/1 '
      + TREE_A + 'd5/1 c5/2 | f5/1 a5/1 b5/1 | c6/3',
    chords: 'C|Am|Dm:2 G7|G:1 C|C|Am|Dm:2 G7|G:1 C|C|Dm:1 G7|G7|C|C|Am|Dm:2 G7|G:1 C|F:2 G7|C',
    from: { harp: 2, pad: 4, bell: 8, beat: 8, full: 12 }, beat: 'waltz',
  },
  // Jingle Bells: J. Pierpont, 1857; half a verse and the refrain as sung since the 1890s.
  jingle: {
    bpm: 168, meter: 4, pickup: 0,
    melody: 'g4/1 e5/1 d5/1 c5/1 | g4/3 g4/.5 g4/.5 | g4/1 e5/1 d5/1 c5/1 | a4/4 | a4/1 f5/1 e5/1 d5/1 | b4/4 | g5/1 g5/1 f5/1 d5/1 | e5/4 | '
      + BELLS + 'f5/1 f5/1 f5/1.5 f5/.5 | f5/1 e5/1 e5/1 e5/.5 e5/.5 | e5/1 d5/1 d5/1 e5/1 | d5/2 g5/2 | '
      + BELLS + 'f5/1 f5/1 f5/1.5 f5/.5 | f5/1 e5/1 e5/1 e5/.5 e5/.5 | g5/1 g5/1 f5/1 d5/1 | c5/4',
    chords: 'C|C|C|F|Dm|G|G7|C|C|C|C|C|F|C|Dm|G|C|C|C|C|F|C|G7|C',
    from: { harp: 2, pad: 4, bell: 8, beat: 8, full: 16 }, beat: 'sleigh',
  },
  // Silent Night: F. X. Gruber, 1818.
  stille: {
    bpm: 112, meter: 3, pickup: 0,
    melody: 'g4/1.5 a4/.5 g4/1 | e4/3 | g4/1.5 a4/.5 g4/1 | e4/3 | d5/2 d5/1 | b4/3 | c5/2 c5/1 | g4/3 | '
      + 'a4/2 a4/1 | c5/1.5 b4/.5 a4/1 | g4/1.5 a4/.5 g4/1 | e4/3 | a4/2 a4/1 | c5/1.5 b4/.5 a4/1 | g4/1.5 a4/.5 g4/1 | e4/3 | '
      + 'd5/2 d5/1 | f5/1.5 d5/.5 b4/1 | c5/3 | e5/3 | c5/1 g4/1 e4/1 | g4/1.5 f4/.5 d4/1 | c4/3',
    chords: 'C|C|C|C|G|G7|C|C|F|F|C|C|F|F|C|C|G7|G7|C|C|C|G7|C',
    from: { harp: 2, pad: 4, bell: 8, beat: 99, full: 16 }, beat: 'none',
  },
};

// Turns a song into { notes, beats, finale, length, events }; events are [t, instrument, midi, gain, seconds, side].
export function arrange(which) {
  const s = SONGS[which] || SONGS.tannenbaum, sec = 60 / s.bpm;
  const mel = tune(s.melody), total = mel.reduce((a, n) => a + n[1], 0), lastLen = mel[mel.length - 1][1];
  const end = total - lastLen, slowFrom = end - s.meter;
  // steady beat, slowing a little in the last bar before the final chord
  const time = (b) => {
    const x = clamp(b - slowFrom, 0, s.meter);
    return (b + (0.3 * x * x) / (2 * s.meter)) * sec;
  };
  const E = [], notes = [], F = s.from, finale = time(end);
  const barOf = (b) => Math.floor((b - s.pickup) / s.meter + 1e-6);
  let b = 0;
  for (const [m, len] of mel) {
    if (m !== null) {
      const inBar = (((b - s.pickup) % s.meter) + s.meter) % s.meter, strong = inBar < 0.01, bar = barOf(b), t = time(b);
      notes.push({ t, midi: m + 12, beat: b, strong });
      const g = (strong ? 0.2 : 0.16) * (bar < F.pad ? 1.1 : 1);
      E.push([t, 'box', m + 12, g, 3, 0]);
      if (bar >= F.full) E.push([t, 'box', m, g * 0.6, 2, -1]);
      if (bar >= F.bell && (strong || len >= 1.5) && b < end) E.push([t, 'bell', m + 12, 0.055, 3, 1]);
    }
    b += len;
  }
  s.chords.split('|').forEach((cell, bar) => {
    let at = s.pickup + bar * s.meter;
    const stop = at + s.meter;
    for (const w of cell.split(' ')) {
      const [name, l] = w.split(':'), len = l ? +l : stop - at, [bass, ...up] = CHORDS[name], t = time(at);
      if (at < end) {
        if (bar >= F.pad) for (const m of up) E.push([t, 'pad', m, bar >= F.full ? 0.05 : 0.036, time(at + len) - t, 0]);
        if (bar >= F.harp) {
          E.push([t, 'harp', bass, bar >= F.full ? 0.17 : 0.12, 2.4, 0]);
          // broken chord between the melody notes; in quick songs only on 1 and 3
          const step = s.bpm > 140 ? 2 : 1;
          for (let k = step, i = 0; k < len - 0.01; k += step, i++) {
            E.push([time(at + k), 'harp', up[i % 3] , 0.075, 1.6, i % 2 ? 1 : -1]);
            if (bar >= F.pad && s.bpm < 140) E.push([time(at + k + 0.5), 'harp', up[(i + 1) % 3] + 12, 0.04, 1.4, i % 2 ? -1 : 1]);
          }
        }
      }
      at += len;
    }
    if (bar >= F.beat && s.pickup + bar * s.meter < end) {
      for (let k = 0; k < s.meter; k++) {
        const t = time(s.pickup + bar * s.meter + k), big = bar >= F.full ? 1.3 : 1;
        if (s.beat === 'waltz') {
          if (!k) E.push([t, 'kick', 0, 0.13 * big, 0, 0]);
          else E.push([t, 'shaker', k, 0.028 * big, 0, 1]);
          if (bar >= F.full && !k) E.push([t, 'sleigh', bar, 0.035, 0, -1]);
        } else {
          if (k % 2 === 0) E.push([t, 'kick', 0, (k ? 0.08 : 0.13) * big, 0, 0]);
          E.push([t, 'sleigh', k, (k % 2 ? 0.045 : 0.03) * big, 0, 1]);
          E.push([t, 'hoof', k, 0.035 * big, 0, -1]);
        }
      }
    }
  });
  // the glorious last chord: strings swell, a run climbs, bells ring out
  for (const m of [48, 55, 60, 64, 67, 72]) E.push([finale - 0.05, 'pad', m, 0.062, 2.6, 0]);
  E.push([finale, 'harp', 36 + 12, 0.24, 3, 0], [finale, 'kick', 0, 0.2, 0, 0], [finale, 'sleigh', 1, 0.07, 0, 1], [finale + 0.16, 'sleigh', 2, 0.05, 0, -1]);
  [72, 76, 79, 84, 88, 91, 96].forEach((m, i) => E.push([finale + 0.07 * i, 'box', m, 0.13 - 0.008 * i, 3, (i % 3) - 1]));
  [72, 79, 84].forEach((m, i) => E.push([finale + 0.02 * i, 'bell', m, 0.09, 4, i - 1]));
  [84, 88, 91].forEach((m, i) => E.push([finale + 1.05 + 0.13 * i, 'bell', m, 0.04, 3, i - 1]));
  E.sort((x, y) => x[0] - y[0]);
  const beats = [];
  for (let k = 0; k <= end + 0.01; k++) beats.push(time(k));
  return { bpm: s.bpm, meter: s.meter, pickup: s.pickup, notes, beats, finale, length: finale + 5.2, events: E };
}

// ---------------------------------------------------------------- the module

const MAX_FX = 24;
const LOUD = { music: 0.36, fx: 1.15, show: 0.6 };

// opt.context: build on a given context (used by the offline checks), then call tick() by hand.
export function createSound(opt = {}) {
  const given = opt.context || null;
  const AC = given ? null : typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  const rnd = seeded(opt.seed ?? (Math.random() * 1e9) | 0);
  let heard = -1;
  let ac = null, G = null, on = true, hidden = false, closed = false, broken = !given && !AC;
  let voices = [], waiting = [], timer = 0, stuck = 0, stuckAt = -9, sleep = 0;
  const cache = new Map();

  // ---- clock. Follows the audio clock while it runs, and the computer's clock when it does not,
  // so a show never freezes because the sound is off, blocked or interrupted. Stands still while the page is hidden.
  let M = 0, lastP = perf(), offset = 0, lastC = -1, movedP = -9, free = true, late = 0;
  function clock() {
    if (given) return given.currentTime;
    const p = perf(), dp = p - lastP;
    lastP = p;
    const c = ac ? ac.currentTime : 0;
    if (ac && ac.state === 'running' && c !== lastC) {
      if (lastC < 0 || c > lastC) movedP = p;
      lastC = c;
    }
    if (ac && ac.state === 'running' && p - movedP < 0.3) {
      if (free) { // the audio clock is back: tie it to ours, and forget notes planned on the old tie
        free = false;
        const o = M + dp - c;
        if (Math.abs(o - offset) > 0.05) for (const v of voices) if (v.t > c && v.bus !== 'fx') hush(v, c);
        offset = o;
      }
      M = Math.max(M, c + offset + Math.min(p - movedP, 0.03));
    } else if (!(hidden && !closed)) {
      free = true;
      M += dp;
    }
    return M;
  }
  const audioTime = (m) => m - (given ? 0 : offset);
  const live = () => !!G && on && !hidden && (given || ac.state === 'running');

  // ---- graph
  function build() {
    const node = (type, set = {}, ...to) => {
      const n = ac['create' + type]();
      for (const k in set) { if (n[k] instanceof AudioParam) n[k].value = set[k]; else n[k] = set[k]; }
      to.forEach((t) => n.connect(t));
      return n;
    };
    const gate = node('Gain', { gain: on ? 1 : 0 }, ac.destination);
    // last safety: straight line up to -8 dBFS, then a soft bend that never passes -3.5 dBFS
    const curve = new Float32Array(4097), knee = 0.4, top = 0.665;
    for (let i = 0; i < curve.length; i++) {
      const x = i / 2048 - 1, a = Math.abs(x);
      curve[i] = Math.sign(x) * (a < knee ? a : knee + (top - knee) * Math.tanh((a - knee) / (top - knee)));
    }
    const shape = node('WaveShaper', { curve }, gate);
    const trim = node('Gain', { gain: 0.8 }, shape); // the compressor itself adds about 6 dB (measured in Chrome)
    const press = node('DynamicsCompressor', { threshold: -15, knee: 8, ratio: 8, attack: 0.004, release: 0.22 }, trim);
    const soft = node('BiquadFilter', { type: 'highshelf', frequency: 5200, gain: -7 }, press);
    const low = node('BiquadFilter', { type: 'highpass', frequency: 45, Q: 0.5 }, soft);
    const echo = node('Convolver', { buffer: buffer(room(ac.sampleRate)) }, low);
    const bus = (gain, wet, out = low) => {
      const mid = node('Gain', { gain }, out), send = node('Gain', { gain: wet }, echo);
      mid.connect(send);
      return { out: mid, send, side: [node('StereoPanner', { pan: -0.45 }, mid), mid, node('StereoPanner', { pan: 0.45 }, mid)] };
    };
    const duck = node('Gain', {}, low), musicWet = node('Gain', {}, echo);
    const deck = () => {
      const d = bus(0, 0, duck);
      d.send.disconnect(); d.send.gain.value = 0.4; d.send.connect(musicWet);
      return d;
    };
    G = { gate, duck, musicWet, fx: bus(LOUD.fx, 0.2), show: bus(LOUD.show, 0.3), calm: deck(), night: deck(), duckEnd: 0 };
  }

  function buffer(chans) {
    const b = ac.createBuffer(chans.length, chans[0].length, ac.sampleRate);
    chans.forEach((d, i) => b.getChannelData(i).set(d));
    return b;
  }
  function sample(name, n) {
    const key = name + n + '@' + ac.sampleRate;
    let b = cache.get(key);
    if (!b) {
      if (INSTRUMENTS[name]) b = buffer(INSTRUMENTS[name](ac.sampleRate, n));
      else {
        const d = EFFECTS[name](ac.sampleRate, seeded(n * 991 + name.length * 37 + name.charCodeAt(0)), n);
        const c = Array.isArray(d) ? d : [d];
        c.forEach((x) => level(dull(x, ac.sampleRate)));
        b = buffer(c);
      }
      cache.set(key, b);
    }
    return b;
  }

  // Computes likely sounds in small slices, so no first touch has to wait.
  function warm() {
    // what a child meets first comes first: drawing, notes, then the growing tree
    const list = [['draw', 0], ...SCALE.map((m) => ['box', m]), ['swell', 0]];
    for (const m of [48, 55, 60, 53, 57, 65, 64, 67, 72]) list.push(['pad', m]);
    for (const m of [72, 76, 79, 84]) list.push(['bell', m]);
    for (const m of [60, 64, 67, 69, 96]) list.push(['box', m]);
    for (const k of Object.keys(EFFECTS)) for (let v = 0; v < (VARIANTS[k] || 1); v++) list.push([k, v]);
    for (const m of new Set(Object.values(CHORDS).flat())) list.push(['pad', m]);
    const step = () => {
      if (closed || !ac) return;
      const t = perf();
      while (list.length && perf() - t < 0.003) sample(...list.shift());
      if (list.length) setTimeout(step, 25);
    };
    setTimeout(step, 30);
  }

  // ---- voices. Gains only ever move by setTargetAtTime after the start, so any voice can be faded from any point.
  function hush(v, t) {
    if (v.gone) return;
    v.gone = true;
    try {
      if (v.t > t) v.src.stop(0);
      else { v.env.gain.cancelScheduledValues(t); v.env.gain.setTargetAtTime(0, t, 0.012); v.src.stop(t + 0.12); }
    } catch { /* already stopped */ }
    v.end = Math.min(v.end, t + 0.12);
  }
  function voice(name, n, { t, g, bus = 'fx', side = 0, long = 0, rate = 1 }) {
    const c = ac.currentTime;
    t = Math.max(t, c);
    if (voices.length > 40) voices = voices.filter((v) => v.end > c);
    if (bus === 'fx') {
      const busy = voices.filter((v) => v.bus === 'fx' && !v.gone && v.t <= t && v.end > t);
      if (busy.length >= MAX_FX) {
        const old = busy.reduce((a, v) => (v.t < a.t ? v : a));
        hush(old, Math.max(c, old.t));
      }
      const near = busy.filter((v) => t - v.t < 0.25).length;
      g /= Math.sqrt(1 + near / 5);
    }
    const b = sample(name, n), src = ac.createBufferSource(), env = ac.createGain(), pad = name === 'pad';
    src.buffer = b;
    src.playbackRate.value = rate;
    let end;
    if (pad) {
      const rise = clamp(long * 0.3, 0.12, 0.9), fall = bus === 'show' ? 0.35 : 0.8;
      src.loop = true;
      env.gain.value = 0;
      env.gain.setValueAtTime(0, t);
      env.gain.setTargetAtTime(g, t, rise);
      env.gain.setTargetAtTime(0, t + long, fall);
      end = t + long + fall * 6.5;
    } else {
      const whole = b.duration / rate;
      env.gain.value = g;
      end = t + whole;
      if (long && long < whole) { // shorten the ring by adding decay
        env.gain.setValueAtTime(g, t);
        env.gain.setTargetAtTime(0, t + 0.02, 1 / (6.9 * (1 / long - 0.9 / whole)));
        env.gain.setTargetAtTime(0, t + long, 0.03);
        end = t + long + 0.25;
      }
    }
    src.connect(env).connect(G[bus].side[side + 1]);
    src.start(t, pad ? rnd() * 1.9 : 0);
    src.stop(end);
    const v = { src, env, t, end, bus, gone: false };
    src.onended = () => { env.disconnect(); v.end = 0; };
    voices.push(v);
    return v;
  }

  // A new compressor opens from zero over its first 0.08 s: without this wait the very first note loses its attack.
  const soon = () => Math.max(ac.currentTime, 0.08);

  // Runs f(audio time) now, or as soon as a touch has woken the audio (dropped if that takes too long).
  function sound(f) {
    if (closed || broken || !on || hidden) return;
    try {
      if (!wake()) return;
      const m = clock();
      if (live()) f(soon());
      else if (waiting.length < 12) waiting.push([m, f]);
    } catch { /* silence is always allowed */ }
  }
  function flush() {
    const list = waiting, m = clock();
    waiting = [];
    if (live()) for (const [at, f] of list) if (m - at < 0.6) f(soon());
  }
  function duck(t, hold, depth = 0.6) {
    if (t + hold < G.duckEnd + 0.12) return;
    G.duckEnd = t + hold;
    for (const n of [G.duck, G.musicWet]) {
      n.gain.cancelScheduledValues(t);
      n.gain.setTargetAtTime(depth, t, 0.06);
      n.gain.setTargetAtTime(1, t + hold, 0.7);
    }
  }

  // ---- life of the audio context
  function wake() {
    if (closed || broken) return false;
    if (!ac) {
      try { ac = given || new AC({ latencyHint: 'interactive' }); build(); } catch { broken = true; ac = G = null; return false; }
      lastC = -1;
      if (!given) {
        const mine = ac;
        ac.onstatechange = () => {
          if (mine !== ac) return;
          clock();
          if (ac.state === 'running') flush(); else if (on && !hidden) nudge();
        };
        warm();
      }
    }
    if (!given && ac.state !== 'running') nudge();
    return true;
  }
  function nudge() { // also right for Safari's 'interrupted'
    if (!ac || !on || hidden || ac.state === 'closed') return;
    try { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); } catch { /* next touch tries again */ }
  }
  function drop() {
    const old = ac;
    ac = G = null; voices = []; free = true; lastC = -1;
    if (old && !given) { old.onstatechange = null; try { const p = old.close(); if (p && p.catch) p.catch(() => {}); } catch { /* gone */ } }
  }
  function rest() { // fade, then stop the audio hardware
    if (!ac || given) return;
    clearTimeout(sleep);
    sleep = setTimeout(() => { if ((!on || hidden) && ac && ac.state === 'running') ac.suspend().catch(() => {}); }, 260);
  }
  function gate() {
    if (!G) return;
    const open = on && !hidden, t = ac.currentTime;
    G.gate.gain.cancelScheduledValues(t);
    G.gate.gain.setTargetAtTime(open ? 1 : 0, t, open ? 0.06 : 0.025);
    clearTimeout(cutting);
    if (open) { if (G.cut) { G.gate.connect(ac.destination); G.cut = false; } clearTimeout(sleep); nudge(); }
    else { const g = G; cutting = setTimeout(() => { if (g === G && G && (!on || hidden)) { G.gate.disconnect(); G.cut = true; } }, 110); rest(); } // off means off: after the short fade the wire is pulled
  }
  let cutting = 0;

  // ---- background music: phrases in paragraphs, with breaths and long rests
  let mode = 'off', next = 0, bars = [], recent = [], paragraph = 0;
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  function compose() {
    const P = MOODS[mode], put = (ph, how) => {
      const notes = tune(ph[1]);
      let left = 0, bar = null;
      const names = ph[0].split(' ').map((c) => ({ chord: c, notes: [], ...how }));
      for (const [m, len] of notes) {
        const i = Math.floor(left / P.meter + 1e-6);
        bar = names[i];
        if (m !== null) bar.notes.push([left - i * P.meter, m, len]);
        left += len;
      }
      bars.push(...names);
    };
    paragraph++;
    if (paragraph % 3 === 0) { // a long rest: only strings, now and then one bell
      for (const c of pick(['C F Am G C', 'F C Dm F C C', 'Am F C C'])
        .split(' ')) bars.push({ chord: c, notes: [], lone: rnd() < 0.45, arp: 0, pad: 0.8 });
      return;
    }
    const fresh = P.phrases.filter((p) => !recent.includes(p)), a = pick(fresh), b = pick(fresh.filter((p) => p !== a));
    recent = [a, b];
    const arp = mode === 'night' ? pick([0, 1, 1]) : pick([1, 2, 2, 3]);
    put(a, { arp: paragraph === 1 ? 0 : arp, pad: 1 });
    if (rnd() < 0.6) put(a, { arp, pad: 1, thin: 0.3, echo: 0.3 }); // same idea again, a little changed
    put(b, { arp, pad: 1, inst: rnd() < 0.3 ? 'bell' : 'box', echo: 0.12 });
    put(pick(P.closes), { arp: Math.min(arp, 1), pad: 1, echo: 0.1 });
    const breath = 1 + Math.floor(rnd() * 3);
    for (let i = 0; i < breath; i++) bars.push({ chord: 'C', notes: [], pad: i < breath - 1 ? 0.7 : 0, arp: 0 });
  }
  function playBar(at) {
    if (!bars.length) compose();
    const { beat, meter } = MOODS[mode], b = bars.shift(), [bass, ...up] = CHORDS[b.chord], bus = mode;
    const put = (name, n, beats, g, long, side = 0) => voice(name, n, { t: audioTime(at + beats * beat) + rnd() * 0.014, g: g * (0.9 + 0.2 * rnd()), bus, side, long });
    if (b.pad) for (const m of up) put('pad', m, 0, 0.05 * b.pad, meter * beat);
    if (b.arp) {
      put('harp', bass, 0, 0.13, 2.6);
      if (b.arp > 1) for (let k = 1; k < meter; k++) if (b.arp > 2 || rnd() < 0.8) put('harp', up[k % 3], k, 0.06, 1.6, k % 2 ? 1 : -1);
      if (b.arp > 2) put('harp', up[2] + 12, meter - 0.5, 0.035, 1.4, 1);
    }
    for (const [k, m, len] of b.notes) {
      if (k && b.thin && rnd() < b.thin) continue;
      put(b.inst || 'box', m, k, (k ? 0.12 : 0.145) * (b.inst === 'bell' ? 0.7 : 1), 3);
      if (b.echo && len >= 2 && rnd() < b.echo) put('bell', m + (m < 82 ? 12 : 0), k + 1, 0.035, 3, rnd() < 0.5 ? -1 : 1);
    }
    if (b.lone) put('bell', pick([79, 84, 88, 91]), Math.floor(rnd() * meter), 0.06, 4, rnd() < 0.5 ? -1 : 1);
    next = at + beat * meter;
  }
  function level2(m, tau) { // cross-fade: one deck falls while the other rises
    if (!G) return;
    const t = ac.currentTime;
    for (const k of ['calm', 'night']) {
      G[k].out.gain.cancelScheduledValues(t);
      G[k].out.gain.setTargetAtTime(k === m ? LOUD.music : 0, t, tau);
    }
  }
  function music(m) {
    if (!MOODS[m]) m = 'off';
    if (m === mode || closed) return;
    mode = m; bars = []; paragraph = 0;
    next = clock() + (song ? 0 : 0.6);
    if (!song) level2(m, 1.3);
    run();
  }

  // ---- the show
  let song = null;
  function show(which) {
    if (song) song.stop();
    if (!SONGS[which]) which = 'tannenbaum';
    if (on && !hidden) wake();
    const s = arrange(which), t0 = clock() + 0.9;
    const mine = { which, t0, at: 0, events: s.events, end: t0 + s.length, stop: null };
    if (G) {
      level2('off', 0.35);
      G.show.out.gain.cancelScheduledValues(ac.currentTime);
      G.show.out.gain.setTargetAtTime(LOUD.show, ac.currentTime, 0.03);
    }
    mine.stop = () => { if (song === mine) endShow(0.15); };
    song = mine;
    run();
    const { events, ...rest0 } = s;
    return { which, t0, ...rest0, stop: mine.stop };
  }
  function endShow(tau) {
    song = null;
    next = clock() + 1.2; bars = [];
    if (!G) return;
    const t = ac.currentTime;
    if (tau) {
      G.show.out.gain.cancelScheduledValues(t);
      G.show.out.gain.setTargetAtTime(0, t, tau);
      for (const v of voices) if (v.bus === 'show') { if (v.t > t) hush(v, t); else { try { v.src.stop(t + tau * 9); } catch { /* done */ } } }
    }
    level2(mode, 1.6);
  }

  // Plans the coming 1.2 s, enough to ride over a long frame while the tree is rebuilt.
  function tick() {
    if (closed) return;
    const m = clock(), ahead = m + 1.2;
    if (song) {
      const s = song;
      for (; s.at < s.events.length && s.t0 + s.events[s.at][0] < ahead; s.at++) {
        const [t, name, n, g, long, side] = s.events[s.at], at = s.t0 + t;
        if (live() && at > m - 0.06) voice(name, VARIANTS[name] ? n % VARIANTS[name] : n, { t: audioTime(at), g, bus: 'show', side, long });
      }
      if (m > s.end) endShow(0);
    } else if (mode !== 'off') {
      if (next < m) next = m + 0.1;
      if (live()) while (next < ahead) playBar(next);
    }
    if (!given && !song && mode === 'off') { clearInterval(timer); timer = 0; }
  }
  function run() { if (!given && !timer && !broken) timer = setInterval(tick, 120); tick(); }

  // ---- single sounds
  const lastAt = {};
  const box = (t, i, g, long, side = 0) => voice('box', typeof i === 'number' && i > 20 ? i : SCALE[((i % 10) + 10) % 10], { t, g, long, side });
  const fx = (name, t, g, o = {}) => voice(name, Math.floor(rnd() * (VARIANTS[name] || 1)), { t, g, ...o });
  const who = (o) => clamp(Math.round(o.who || 0), 0, 2);

  const PLAY = {
    draw: (t, o) => fx('draw', t, 0.055, { rate: 0.8 + 0.5 * clamp(o.k ?? 0.5) }),
    paint: (t, o) => fx('paint', t, 0.06, { rate: 0.85 + 0.4 * clamp(o.k ?? rnd()) }),
    rub: (t) => fx('rub', t, 0.075, { rate: 0.9 + 0.25 * rnd() }),
    puff: (t) => { duck(t, 0.35); fx('puff', t, 0.22); },
    hang: (t, o) => {
      duck(t, 0.5);
      const i = Math.floor(clamp(o.k ?? rnd()) * 5);
      fx('kick', t, 0.07, { rate: 1.6 });
      box(t, i, 0.12, 1.6); box(t + 0.07, i + 2, 0.1, 1.8, 1); box(t + 0.15, i + 4, 0.09, 2.2, -1);
      fx('sleigh', t + 0.03, 0.035, { side: 1 });
    },
    snow: (t) => {
      fx('hush', t, 0.03);
      for (let i = 0; i < 4; i++) voice('bell', pick([84, 86, 88, 91, 93]), { t: t + i * 0.09 + rnd() * 0.05, g: 0.035, long: 1.6, side: (i % 3) - 1 });
    },
    boom: (t, o) => {
      const q = o.quiet ? 0.45 : 1, side = Math.floor(rnd() * 3) - 1;
      duck(t, 0.5, 0.75);
      fx('boom', t, 0.26 * q, { rate: 0.9 + 0.25 * rnd(), side });
      for (let i = 0; i < 9; i++) box(t + 0.2 + i * 0.085 + rnd() * 0.05, pick([9, 8, 7, 6, 5]) - (i >> 2), 0.035 * q * (1 - i / 13), 0.9, (i % 3) - 1);
    },
    whoosh: (t) => fx('whoosh', t, 0.13, { rate: 0.92 + 0.2 * rnd() }),
    unwrap: (t) => { duck(t, 0.9); fx('unwrap', t, 0.15); },
    surprise: (t) => {
      duck(t, 1.3, 0.5);
      [72, 76, 79, 84, 88, 91].forEach((m, i) => box(t + i * 0.065, m, 0.11, 1.8, (i % 3) - 1));
      [72, 79, 84, 88].forEach((m, i) => voice('bell', m, { t: t + 0.46 + i * 0.012, g: 0.075, long: 3, side: (i % 3) - 1 }));
      fx('sleigh', t + 0.46, 0.06); fx('sleigh', t + 0.6, 0.04, { side: 1 });
      voice('harp', 60, { t: t + 0.46, g: 0.16, long: 2 });
    },
    shutter: (t) => { duck(t, 0.2); fx('shutter', t, 0.24); },
    giggle: (t, o) => { duck(t, 0.7); fx('giggle' + who(o), t, 0.15, { rate: 0.96 + 0.09 * rnd(), side: o.side || 0 }); },
    squeak: (t, o) => { duck(t, 0.3); fx('squeak' + who(o), t, 0.13, { rate: 0.95 + 0.12 * rnd(), side: o.side || 0 }); },
    step: (t) => fx('step', t, 0.11, { rate: 0.85 + 0.35 * rnd() }),
    open: (t) => { fx('whoosh', t, 0.035, { rate: 1.7 }); box(t, 3, 0.075, 0.9); box(t + 0.08, 5, 0.075, 1.1); },
    close: (t) => { fx('whoosh', t, 0.03, { rate: 1.5 }); box(t, 5, 0.065, 0.8); box(t + 0.08, 3, 0.07, 1); },
    applause: (t) => { duck(t, 1.8, 0.7); fx('applause', t, 0.2); },
    grow: (t) => {
      duck(t, 3.8, 0.3);
      fx('swell', t, 0.07);
      [[0, [48, 55, 60]], [1.35, [53, 57, 60, 65]], [2.7, [55, 60, 64, 67, 72]]].forEach(([at, c], i) => {
        c.forEach((m) => voice('pad', m, { t: t + at, g: 0.034 + 0.012 * i, long: i < 2 ? 1.35 : 1 }));
      });
      const run0 = [60, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91, 93];
      // the run starts slowly and hurries upward with the tree, then blooms
      run0.forEach((m, i) => box(t + 2.75 * (i / 14) ** 0.72, m, 0.055 + 0.004 * i, 1.8, (i % 3) - 1));
      [72, 76, 79, 84].forEach((m, i) => voice('bell', m, { t: t + 2.8 + i * 0.05, g: 0.07, long: 3, side: (i % 3) - 1 }));
      fx('sleigh', t + 2.8, 0.045);
      [91, 88, 93, 96].forEach((m, i) => box(t + 3.2 + i * 0.2, m, 0.03, 1.2, (i % 3) - 1));
    },
  };
  const GAP = { draw: 0.045, paint: 0.06, rub: 0.07, step: 0.05, snow: 0.12, boom: 0.09, hang: 0.05, giggle: 0.15, squeak: 0.1, applause: 0.8, grow: 1, surprise: 0.3, unwrap: 0.3 };

  return {
    ding(i, when = 0, g = 0.11, long = 1.1) {
      const n = Math.round(i) || 0;
      sound((t) => { if (g > 0.05) duck(t + when, 0.25, 0.7); box(t + when, ((n % 10) + 10) % 10, g, clamp(long * 1.6, 0.3, 4)); });
    },
    puff() { this.play('puff'); },
    play(name, o = {}) {
      const f = Object.hasOwn(PLAY, name) && PLAY[name];
      if (!f) return;
      sound((t) => {
        if (t - (lastAt[name] ?? -9) < (GAP[name] || 0.03) && t >= lastAt[name]) return;
        lastAt[name] = t;
        f(t, o || {});
      });
    },
    music,
    show,
    // time as heard: the show's t0 + t is reached when that note leaves the speaker
    now() {
      const m = clock();
      if (ac && !given && Number.isFinite(ac.outputLatency)) late += (clamp(ac.outputLatency, 0, 0.35) - late) * 0.02;
      return (heard = Math.max(heard, m - late));
    },
    setOn(v) {
      v = !!v;
      if (v === on || closed) return;
      clock();
      on = v; waiting = [];
      if (v && !ac && (song || mode !== 'off')) wake();
      gate();
      if (v) { if (!song) level2(mode, 1.3); run(); }
    },
    // call inside a touch handler
    unlock() {
      if (closed || broken || !on || hidden) return;
      clock();
      // Safari can say 'running' (or refuse to resume) while its clock stands still: at the third touch start afresh
      if (ac && !given) {
        const dead = ac.state === 'closed' || (perf() - movedP > 1 && lastC >= 0);
        if (!dead) stuck = 0;
        else if (perf() - stuckAt > 0.4) { stuck++; stuckAt = perf(); }
        if (ac.state === 'closed' || stuck > 2) { drop(); stuck = 0; movedP = perf(); }
      }
      const fresh = !ac;
      if (!wake()) return;
      if (fresh) {
        try { const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, ac.sampleRate); s.connect(ac.destination); s.start(0); } catch { /* fine */ }
        if (!song) level2(mode, 1.3);
        run();
      }
    },
    suspend() { if (!hidden && !closed) { clock(); hidden = true; gate(); } },
    resume() { if (hidden && !closed) { clock(); hidden = false; lastP = perf(); gate(); run(); } },
    close() {
      if (closed) return;
      song = null; mode = 'off'; waiting = [];
      clearInterval(timer); clearTimeout(sleep); timer = 0;
      if (G && !given) { on = false; const t = ac.currentTime; G.gate.gain.setTargetAtTime(0, t, 0.02); }
      closed = true;
      if (!given) setTimeout(drop, 150);
    },
    songs: Object.keys(SONGS),
    // for checks
    tick,
    debug: () => ({ state: ac ? ac.state : 'none', on, hidden, mode, song: song && song.which, free,
      voices: ac ? voices.filter((v) => v.end > ac.currentTime && v.t <= ac.currentTime).length : 0,
      planned: ac ? voices.filter((v) => v.t > ac.currentTime).length : 0, baked: cache.size }),
    context: () => ac,
  };
}
