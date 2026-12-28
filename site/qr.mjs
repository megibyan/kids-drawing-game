// A small QR encoder: byte mode, error correction M, versions 1 to 10, all eight masks. Returns inline SVG.
// site/tools/check-qr.sh proves that the codes on the built pages decode to their addresses.

// per version: check bytes per block, then [blocks, data bytes per block] groups (ISO 18004, level M)
const VERSIONS = [
  [10, [1, 16]], [16, [1, 28]], [26, [1, 44]], [18, [2, 32]], [24, [2, 43]],
  [16, [4, 27]], [18, [4, 31]], [22, [2, 38], [2, 39]], [22, [3, 36], [2, 37]], [26, [4, 43], [1, 44]],
];
const ALIGN = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
const MASKS = [
  (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
  (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0,
];

// GF(256) with x^8 + x^4 + x^3 + x^2 + 1
const mul = (a, b) => {
  let r = 0;
  for (let i = 7; i >= 0; i--) r = (r << 1) ^ ((r >>> 7) * 0x11d) ^ (((b >>> i) & 1) * a);
  return r;
};
function checkBytes(data, n) {
  let gen = [1], root = 1;
  for (let i = 0; i < n; i++) {
    gen = [...gen, 0].map((c, j) => c ^ (j ? mul(gen[j - 1], root) : 0));
    root = mul(root, 2);
  }
  const rest = new Array(n).fill(0);
  for (const byte of data) {
    const f = byte ^ rest.shift();
    rest.push(0);
    for (let j = 0; j < n; j++) rest[j] ^= mul(gen[j + 1], f);
  }
  return rest;
}

function codewords(text) {
  const bytes = [...Buffer.from(text, 'utf8')];
  const dataLength = (v) => VERSIONS[v - 1].slice(1).reduce((s, [n, len]) => s + n * len, 0);
  let version = 1;
  while (version <= VERSIONS.length && 4 + (version < 10 ? 8 : 16) + 8 * bytes.length > 8 * dataLength(version)) version++;
  if (version > VERSIONS.length) throw new Error(`too long for the QR encoder: ${text}`);
  const bits = [];
  const put = (value, n) => { for (let i = n - 1; i >= 0; i--) bits.push((value >>> i) & 1); };
  put(4, 4); put(bytes.length, version < 10 ? 8 : 16);
  for (const b of bytes) put(b, 8);
  const capacity = 8 * dataLength(version);
  put(0, Math.min(4, capacity - bits.length));
  put(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) put(pad, 8);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));

  const [ec, ...groups] = VERSIONS[version - 1];
  const blocks = [];
  for (const [n, len] of groups) for (let i = 0; i < n; i++) blocks.push(data.splice(0, len));
  const checks = blocks.map((b) => checkBytes(b, ec));
  const out = [];
  for (let i = 0; i < Math.max(...blocks.map((b) => b.length)); i++) for (const b of blocks) if (i < b.length) out.push(b[i]);
  for (let i = 0; i < ec; i++) for (const c of checks) out.push(c[i]);
  return { version, out };
}

function penalty(m) {
  const n = m.length;
  let p = 0, dark = 0;
  const lines = [...m, ...m.map((_, x) => m.map((r) => r[x]))];
  for (const line of lines) {
    let run = 1;
    for (let i = 1; i <= n; i++) {
      if (i < n && line[i] === line[i - 1]) run++;
      else { if (run >= 5) p += run - 2; run = 1; }
    }
    const s = line.map(Number).join('');
    for (let i = 0; i + 11 <= n; i++) {
      const w = s.slice(i, i + 11);
      if (w === '10111010000' || w === '00001011101') p += 40;
    }
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (m[y][x]) dark++;
    if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) p += 3;
  }
  return p + Math.floor(Math.abs((dark * 100) / (n * n) - 50) / 5) * 10;
}

export function matrix(text) {
  const { version, out } = codewords(text);
  const n = 17 + 4 * version;
  const m = Array.from({ length: n }, () => new Array(n).fill(false));
  const fixed = Array.from({ length: n }, () => new Array(n).fill(false));
  const set = (x, y, on) => { m[y][x] = !!on; fixed[y][x] = true; };

  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
      if (x >= 0 && y >= 0 && x < n && y < n) set(x, y, d !== 2 && d !== 4);
    }
  }
  const a = ALIGN[version - 1];
  for (const cy of a) for (const cx of a) {
    if ((cx === 6 && cy === 6) || (cx === 6 && cy === a.at(-1)) || (cy === 6 && cx === a.at(-1))) continue;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }
  const format = (mask) => {
    const data = mask; // level M is 00, so the five bits are the mask number
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const bits = ((data << 10) | rem) ^ 0x5412;
    const bit = (i) => (bits >>> i) & 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i));
    set(8, n - 8, 1);
  };
  format(0); // reserves the places
  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const bits = (version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const u = n - 11 + (i % 3), v = Math.floor(i / 3);
      set(u, v, (bits >>> i) & 1); set(v, u, (bits >>> i) & 1);
    }
  }
  // the data, two columns at a time, up and down, from the right
  let i = 0;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < n; step++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j, y = (right + 1) & 2 ? step : n - 1 - step;
        if (fixed[y][x] || i >= out.length * 8) continue;
        m[y][x] = !!((out[i >>> 3] >>> (7 - (i & 7))) & 1);
        i++;
      }
    }
  }
  const flip = (mask) => {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixed[y][x] && MASKS[mask](x, y)) m[y][x] = !m[y][x];
  };
  let best = 0, score = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    flip(mask); format(mask);
    const p = penalty(m);
    if (p < score) { score = p; best = mask; }
    flip(mask);
  }
  flip(best); format(best);
  return m;
}

export function qrSvg(text) {
  const m = matrix(text), size = m.length + 8; // 4 modules of quiet zone on each side
  let d = '';
  m.forEach((row, y) => row.forEach((on, x) => { if (on) d += `M${x + 4} ${y + 4}h1v1h-1z`; }));
  return `<svg class="qr" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" aria-hidden="true" focusable="false"><rect width="${size}" height="${size}" fill="#fff"/><path fill="#1c2a5e" d="${d}"/></svg>`;
}
