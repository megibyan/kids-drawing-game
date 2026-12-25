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

const INSTRUMENTS = {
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

// one finished sound: a list of channels
function make(name, n, sr) {
  if (name === 'room') return room(sr);
  if (INSTRUMENTS[name]) return INSTRUMENTS[name](sr, n);
  const d = EFFECTS[name](sr, seeded(n * 991 + name.length * 37 + name.charCodeAt(0)), n), c = Array.isArray(d) ? d : [d];
  c.forEach((x) => level(dull(x, sr)));
  return c;
}

export { EFFECTS, INSTRUMENTS, SCALE, VARIANTS, clamp, dull, level, make, perf, room, seeded };
