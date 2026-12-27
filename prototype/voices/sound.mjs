// Looking at and trimming a clip: 16 bit, one channel. Nothing here is heard.
export function readWav(b) {
  let at = 12, rate = 0;
  while (at + 8 <= b.length) {
    const id = b.toString('latin1', at, at + 4), n = b.readUInt32LE(at + 4);
    if (id === 'fmt ') { rate = b.readUInt32LE(at + 12); if (b.readUInt16LE(at + 10) !== 1 || b.readUInt16LE(at + 22) !== 16) throw Error('not one channel of 16 bit'); }
    if (id === 'data') {
      const end = Math.min(b.length, at + 8 + n), x = new Float64Array((end - at - 8) >> 1);
      for (let i = 0; i < x.length; i++) x[i] = b.readInt16LE(at + 8 + i * 2) / 32768;
      return { rate, x };
    }
    at += 8 + n + (n & 1);
  }
  throw Error('no sound');
}
export function writeWav({ rate, x }) {
  const b = Buffer.alloc(44 + x.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767))), 44 + i * 2);
  return b;
}
const biquad = (x, b0, b1, b2, a1, a2) => {
  const y = new Float64Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
};
/** Loudness after ITU-R BS.1770 (K weighting, both gates), in LUFS. Clips under 0.4 s are measured as one block. */
export function loud({ rate, x }) {
  let K = Math.tan((Math.PI * 1681.974450955533) / rate), Q = 0.7071752369554196;
  const Vh = 10 ** (3.999843853973347 / 20), Vb = Vh ** 0.4996667741545416;
  let a = 1 + K / Q + K * K, y = biquad(x, (Vh + (Vb * K) / Q + K * K) / a, (2 * (K * K - Vh)) / a, (Vh - (Vb * K) / Q + K * K) / a, (2 * (K * K - 1)) / a, (1 - K / Q + K * K) / a);
  K = Math.tan((Math.PI * 38.13547087602444) / rate); Q = 0.5003270373238773; a = 1 + K / Q + K * K;
  y = biquad(y, 1, -2, 1, (2 * (K * K - 1)) / a, (1 - K / Q + K * K) / a);
  const n = Math.min(y.length, Math.round(rate * 0.4)), P = [];
  for (let i = 0; i + n <= y.length; i += n >> 2) { let q = 0; for (let j = i; j < i + n; j++) q += y[j] * y[j]; P.push(q / n); }
  const L = (p) => -0.691 + 10 * Math.log10(p + 1e-12), mean = (l) => l.reduce((s, v) => s + v, 0) / (l.length || 1);
  const g = P.filter((p) => L(p) > -70), gate = L(mean(g)) - 10;
  return L(mean(g.filter((p) => L(p) > gate)));
}
const HOP = 0.005, REST = 0.5;
/** Loudness of each 5 ms, in dB. */
function levels({ rate, x }) {
  const n = Math.round(rate * HOP), o = [];
  for (let i = 0; i < x.length; i += n) { let q = 0; const e = Math.min(x.length, i + n); for (let j = i; j < e; j++) q += x[j] * x[j]; o.push(10 * Math.log10(q / (e - i) + 1e-10)); }
  return o;
}
/** A recording of several texts with long pauses between, cut in the middle of the pauses. want: seconds each text should take, roughly. The voice breathes in the pauses, so the
    threshold is searched for: the lowest one that gives exactly as many pieces as texts, each of a likely length. null if there is none. What is in a piece is checked by listening. */
export function split(w, want) {
  const raw = levels(w), l = raw.map((_, i) => Math.max(...raw.slice(Math.max(0, i - 2), i + 3))), top = [...raw].sort((a, b) => b - a)[Math.floor(raw.length * 0.1)], k = Math.round(w.rate * HOP);
  for (let under = 34; under >= 16; under -= 1)
    for (const rest of [0.45, 0.35, 0.28]) {
      const parts = [];
      l.forEach((v, i) => { if (v < top - under) return; const p = parts.at(-1); if (p && (i - p[1]) * HOP <= rest) p[1] = i; else parts.push([i, i]); });
      const real = parts.filter((p) => (p[1] - p[0]) * HOP > 0.2);
      if (real.length !== want.length || real.some((p, i) => { const s = ((p[1] - p[0]) * HOP) / want[i]; return s < 0.5 || s > 1.9; })) continue;
      // cut where it is quietest between two words
      const at = [0, ...real.slice(1).map((p, i) => { let best = 1e9, c = 0; for (let j = real[i][1] + 1; j < p[0]; j++) { const m = Math.max(...raw.slice(Math.max(0, j - 6), j + 7)) + Math.abs(j - (real[i][1] + p[0]) / 2) * 0.05; if (m < best) best = m, c = j; } return c; }), raw.length];
      return real.map((p, i) => ({ rate: w.rate, x: w.x.slice(at[i] * k, at[i + 1] * k) }));
    }
  return null;
}
/** Cuts the silence round the words, fades the edges, brings it to `lufs`. Returns the clip and what looked wrong: { rate, x, gain, faults } */
/** word: a single number. Only the loudest connected piece is kept, with its soft beginning and end: the voice breathes between numbers. */
function word(l, top, floor) {
  const parts = [];
  l.forEach((v, i) => { if (v < top - 24) return; const p = parts.at(-1); if (p && i - p[1] <= 56) p[1] = i; else parts.push([i, i]); });
  const sum = (p) => l.slice(p[0], p[1] + 1).reduce((a, v) => a + 10 ** (v / 10), 0);
  let [a, b] = parts.sort((p, q) => sum(q) - sum(p))[0];
  while (a > 0 && l[a - 1] >= floor && parts[0][0] - a < 24) a--;
  // the t of acht comes after a short silence
  for (let j = b + 1, still = 0; j < l.length && j - parts[0][1] < 50 && still < 20; j++) if (l[j] >= floor + 4) b = j, still = 0; else still++;
  return [a, b];
}
export function tidy(w, lufs = -18, one = false) {
  const l = levels(w), top = [...l].sort((a, b) => b - a)[Math.floor(l.length * 0.1)], floor = Math.max(-62, top - 38), faults = [];
  // pieces of sound with their silences between; a pause of 60 ms inside a word is not one
  const parts = [];
  l.forEach((v, i) => { if (v < floor) return; const p = parts.at(-1); if (p && i - p[1] <= 12) p[1] = i; else parts.push([i, i]); });
  if (!parts.length || top < -55) return { ...w, faults: ['silent'] };
  if (one) parts.splice(0, 99999, word(l, top, floor));
  // a click or a breath long before or after the words is no part of them
  const small = (p) => (p[1] - p[0] + 1) * HOP < 0.045;
  while (parts.length > 1 && small(parts[0]) && parts[1][0] - parts[0][1] > 30) parts.shift(), faults.push('(click before)');
  while (parts.length > 1 && small(parts.at(-1)) && parts.at(-1)[0] - parts.at(-2)[1] > 30) parts.pop(), faults.push('(click after)');
  // neither is a breath: soft, and with a clear gap to the words
  const peakOf = (p) => Math.max(...l.slice(p[0], p[1] + 1)), breath = (p) => peakOf(p) < top - 17;
  while (parts.length > 1 && breath(parts[0]) && parts[1][0] - parts[0][1] > 24) parts.shift();
  while (parts.length > 1 && breath(parts.at(-1)) && parts.at(-1)[0] - parts.at(-2)[1] > 30) parts.pop();
  const from = parts[0][0], to = parts.at(-1)[1];
  // a voice needs some milliseconds to rise and to fade, even in a hard t; a cut one is there at once and loud (a breath that begins the recording is 20 to 40 dB below the words)
  const ms = (a, n) => { let q = 0; for (let j = 0; j < n; j++) q += w.x[a + j] ** 2; return 10 * Math.log10(q / n + 1e-10); }, two = Math.round(w.rate * 0.002);
  if (from === 0 && ms(0, two) > Math.max(Math.max(...l.slice(0, 8)) - 3, top - 18)) faults.push('starts in the middle');
  if (to >= l.length - 2 && ms(w.x.length - two, two) > Math.max(Math.max(...l.slice(-9)) - 3, top - 18)) faults.push('ends in the middle');
  parts.slice(1).forEach((p, i) => { const gap = (p[0] - parts[i][1]) * HOP; if (gap > 1.1) faults.push(`silence of ${gap.toFixed(2)} s`); });
  const n = Math.round(w.rate * HOP), a = Math.max(0, (from - 6) * n), b = Math.min(w.x.length, (to + 17) * n);
  let x = w.x.slice(a, b);
  // a pause between two sentences is half a second at most: the middle of a longer one is taken out, and the two ends run into each other
  for (const [i, p] of [...parts.slice(1).entries()].reverse()) {
    const from = (parts[i][1] + 1) * n - a, gap = p[0] * n - a - from, over = gap - Math.round(w.rate * REST);
    if (over <= 0) continue;
    const cut = from + ((gap - over) >> 1), f = Math.round(w.rate * 0.02), y = new Float64Array(x.length - over);
    y.set(x.subarray(0, cut)); y.set(x.subarray(cut + over), cut);
    for (let j = 0; j < f; j++) y[cut - f + j] = x[cut - f + j] * (1 - j / f) + x[cut + over - f + j] * (j / f);
    x = y;
  }
  const g = 10 ** ((lufs - loud({ rate: w.rate, x })) / 20);
  let peak = 0; for (const v of x) peak = Math.max(peak, Math.abs(v));
  const flat = x.reduce((s, v, i) => s + (i && Math.abs(v) > 0.985 && v === x[i - 1] ? 1 : 0), 0);
  if (flat > 8) faults.push('clipped');
  // the loudest samples are bent softly instead of making the whole clip quieter
  const soft = (v) => { const s = Math.abs(v); return s < 0.7 ? v : Math.sign(v) * (0.7 + 0.2 * Math.tanh((s - 0.7) / 0.2)); };
  const fi = Math.round(w.rate * 0.008), fo = Math.round(w.rate * 0.04);
  for (let i = 0; i < x.length; i++) x[i] = soft(x[i] * g) * Math.min(1, i / fi, (x.length - 1 - i) / fo);
  if (peak * g > 1.6) faults.push('(very uneven)');
  return { rate: w.rate, x, gain: 20 * Math.log10(g), faults, words: (to - from + 1) * HOP };
}
/** The pitch of the voice (middle of all voiced pieces, Hz) and how far it moves (10 % to 90 %, half tones). */
export function pitch({ rate, x }) {
  const n = Math.round(rate * 0.04), o = [];
  for (let i = 0; i + 2 * n < x.length; i += n) {
    let e = 0; for (let j = 0; j < n; j++) e += x[i + j] ** 2; if (e / n < 1e-4) continue;
    let best = 0, lag = 0;
    for (let k = Math.round(rate / 450); k < rate / 75; k++) { let c = 0, f = 0; for (let j = 0; j < n; j++) c += x[i + j] * x[i + j + k], f += x[i + j + k] ** 2; c /= Math.sqrt(e * f) + 1e-9; if (c > best + 0.02) best = c, lag = k; }
    if (best > 0.75) o.push(rate / lag);
  }
  o.sort((a, b) => a - b);
  const q = (k) => o[Math.floor((o.length - 1) * k)] || 0;
  return { hz: q(0.5), range: 12 * Math.log2(q(0.9) / (q(0.1) || 1)) };
}

/** The words between two sentences: the two silences that leave a middle of the right length, the likeliest first; who listens decides. want: seconds of the three parts, roughly. */
export function middle(w, a, want, b, most = 6) {
  const l = levels(w), top = [...l].sort((p, q) => q - p)[Math.floor(l.length * 0.1)], k = Math.round(w.rate * HOP), whole = l.length * HOP, share = a / (a + b);
  const all = [];
  for (const under of [34, 28, 22]) {
    const gaps = [];
    l.forEach((v, i) => { if (v >= top - under) return; const g = gaps.at(-1); if (g && i - g[1] <= 2) g[1] = i; else gaps.push([i, i]); });
    const g = gaps.filter((q) => (q[1] - q[0]) * HOP > 0.22 && q[0] * HOP > a * 0.4 && q[1] * HOP < whole - b * 0.4);
    for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
      const mid = (g[j][0] - g[i][1]) * HOP, first = g[i][0] * HOP, last = whole - g[j][1] * HOP;
      if (mid < want * 0.4 || mid > want * 2.6) continue;
      const q = Math.min(1.2, (g[i][1] - g[i][0]) * HOP) + Math.min(1.2, (g[j][1] - g[j][0]) * HOP) - Math.abs(Math.log(mid / want)) * 0.5 - Math.abs(first / (first + last) - share) * 3;
      const c = { q, from: (g[i][0] + g[i][1]) >> 1, to: (g[j][0] + g[j][1]) >> 1 };
      if (!all.some((o) => Math.abs(o.from - c.from) + Math.abs(o.to - c.to) < 8)) all.push(c);
    }
  }
  return all.sort((p, q) => q.q - p.q).slice(0, most).map((c) => ({ rate: w.rate, x: w.x.slice(c.from * k, c.to * k) }));
}

/** A short phrase that was said word by word: its inner silences become an eighth of a second. */
export function flowing(w) {
  const l = levels(w), top = [...l].sort((p, q) => q - p)[Math.floor(l.length * 0.1)], k = Math.round(w.rate * HOP), gaps = [], keep = Math.round(0.06 / HOP);
  l.forEach((v, i) => { if (v >= top - 28) return; const g = gaps.at(-1); if (g && i - g[1] <= 2) g[1] = i; else gaps.push([i, i]); });
  const first = l.findIndex((v) => v >= top - 28), last = l.findLastIndex((v) => v >= top - 28), out = [];
  let from = 0;
  for (const g of gaps) if (g[0] > first && g[1] < last && (g[1] - g[0]) * HOP > 0.2) { out.push(w.x.slice(from * k, (g[0] + keep) * k)); from = g[1] - keep; }
  out.push(w.x.slice(from * k));
  const fade = Math.round(w.rate * 0.01), x = new Float64Array(out.reduce((a, p) => a + p.length, 0));
  let at = 0;
  out.forEach((p, n) => { for (let i = 0; i < p.length; i++) x[at + i] = p[i] * (n ? Math.min(1, i / fade) : 1) * (n < out.length - 1 ? Math.min(1, (p.length - 1 - i) / fade) : 1); at += p.length; });
  return { rate: w.rate, x };
}
