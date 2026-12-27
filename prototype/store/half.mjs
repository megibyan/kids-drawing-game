// Header (3840 x 1646) and search picture (3840 x 2560), one each for all languages, no words: the dinosaur of the frames `wide-a`, still a child's line at its tail.
// node store/half.mjs <frames folder> <out folder> [head|search] [safe]     safe: shows the field that is never cut off
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
const [frames = 'out/store', out = 'out/store/final', only = '', guide = ''] = process.argv.slice(2), here = dirname(fileURLToPath(import.meta.url));
const ALL = { head: { W: 3840, H: 1646, safe: [1097, 493, 1646, 661], file: 'header' }, search: { W: 3840, H: 2560, safe: [836, 765, 2168, 1030], file: 'search' } };
const z = (ms) => new Promise((r) => setTimeout(r, ms)), port = 12000 + (process.pid % 40000), prof = resolve('prof', 'h-' + port);
mkdirSync(prof, { recursive: true }); mkdirSync(out, { recursive: true });
const c = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--mute-audio', '--use-angle=metal', '--allow-file-access-from-files', '--no-first-run', '--hide-scrollbars', `--user-data-dir=${prof}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
process.on('exit', () => c.kill()); for (const s of ['SIGTERM', 'SIGINT', 'SIGALRM', 'SIGHUP']) process.on(s, () => process.exit(1));
let ws; for (let i = 0; i < 150 && !ws; i++) try { ws = new WebSocket((await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((q) => q.type === 'page').webSocketDebuggerUrl); } catch { await z(150); }
await new Promise((r) => (ws.onopen = r));
let id = 0, bad = 0; const wait = {};
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (wait[d.id]) wait[d.id](d.result || d); };
const s = (method, params = {}) => new Promise((r) => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); }),
  ev = async (expression) => { const r = await s('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result?.value; };
await s('Page.enable');
// the crayon of the app icon: its own formula, everything else left out
const icon = readFileSync(here + '/../icon/icon.js', 'utf8').replace(/float shadow\(vec3 p, vec3 l, float k\)\{/, '$& return 1.; ').replace(/vec2 map\(vec3 p\)\{/, `$& { vec3 c = p - TIP; float t = dot(c, AX), r = length(c - AX * t); float wax = smax(smax(r - (.045 + .42 * max(t, 0.)), r - .125, .02), max(-t, t - .25), .03); vec2 o = vec2(wax, 4.); float pap = smax(smax(r - .165, .2 - t, .03), t - 1.15, .05); return near(o, vec2(pap, t > .27 && t < .33 ? 6. : 5.)); }`).replace('uniform vec4 S[64];', '$&').replace("vec3(-.76, .1, .06)", 'vec3(-.35, -.62, 0.)').replace('float occ(vec3 p, vec3 n){', '$& return 1.; ');
async function crayon() {
  const f = resolve(prof, 'crayon.html');
  writeFileSync(f, `<!doctype html><title>x</title><script>onerror=(m)=>document.title='bad '+m</script><script>${icon}</script>`);
  await s('Page.navigate', { url: pathToFileURL(f).href + '?v=crayon&m=dark&n=1000&r=2' });
  for (let i = 0; i < 300 && (await ev('document.title')) === 'x'; i++) await z(100);
  const t = await ev('document.title'); if (t !== 'done') throw Error('crayon ' + t);
  const b = await ev(`(()=>{const c=document.createElement('canvas');c.width=c.height=N;c.getContext('2d').putImageData(im,0,0);return c.toDataURL('image/png')})()`);
  writeFileSync(resolve(prof, 'crayon.png'), Buffer.from(b.split(',')[1], 'base64'));
}
/** Runs in the page. */
async function join(o) {
  const { W, H } = o, load = async (u) => { const i = new Image(); i.src = u; await i.decode(); return i; }, [A, B, M, C] = await Promise.all(o.pics.map(load));
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const px = (i) => { const [, g] = mk(); g.drawImage(i, 0, 0, W, H); return g.getImageData(0, 0, W, H); };
  const a = px(A), m = px(M).data, n = W * H, on = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const r = m[i * 4], g = m[i * 4 + 1], b = m[i * 4 + 2]; on[i] = g > 46 || r > 90 ? 1 : 0; }
  const largest = (on) => {
    const mark = new Int32Array(n), size = [0]; for (let k = 0; k < n; k++) if (on[k] && !mark[k]) { const c = size.length, st = [k]; let q = 0; mark[k] = c; while (st.length) { const i = st.pop(); q++; for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < n && on[j] && !mark[j]) { mark[j] = c; st.push(j); } } size.push(q); }
    const big = size.indexOf(Math.max(...size)); for (let i = 0; i < n; i++) on[i] = mark[i] === big ? 1 : 0;
  };
  largest(on);
  { // what is not reached from the rim belongs to it: pupils, dark lines
    const seen = new Uint8Array(n), st = [0]; seen[0] = 1;
    while (st.length) { const i = st.pop(), x = i % W; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < n && !seen[j] && !on[j]) { seen[j] = 1; st.push(j); } }
    for (let i = 0; i < n; i++) on[i] = seen[i] ? 0 : 1;
  }
  let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on[y * W + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const S = y1 - y0, cut = (y) => { const t = (y - y0) / S; return x0 + (x1 - x0) * o.cut + S * (0.02 * Math.sin(t * 24 + 1) + 0.1 * (0.7 - t)); };
  // round the shape: every point of its rim in order
  const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && on[y * W + x], rim = []; let sy = y0, sx = x0; while (!at(sx, sy)) sx++;
  { let x = sx, y = sy, d = 0; const D8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]; let k = 0; do { rim.push([x, y]); let q = (d + 5) % 8, i = 0; for (; i < 8; i++, q = (q + 1) % 8) if (at(x + D8[q][0], y + D8[q][1])) break; if (i === 8) break; d = q; x += D8[q][0]; y += D8[q][1]; } while ((x !== sx || y !== sy) && ++k < 60000); }
  const w = S * o.line, L = rim.length, R = Math.round(S * 0.028), smooth = []; // a calmer line than the rim of the scales, with a small tremble
  for (let i = 0; i < L; i += 3) { let X = 0, Y = 0, q = 0; for (let j = -R; j <= R; j++) { const p = rim[(i + j + L) % L], e = Math.exp(-((j / R) ** 2) * 2); X += p[0] * e; Y += p[1] * e; q += e; } const v = i / (S * 0.09); smooth.push([X / q + S * 0.004 * Math.sin(v), Y / q + S * 0.004 * Math.cos(v * 1.3)]); }
  const [out, g] = mk(); g.drawImage(B, 0, 0, W, H);
  // the ground under the living half, with its shadow: comes in softly. The body: up to the wavy edge
  const wider = (c0) => { const o = new Uint8Array(c0); for (let k = 0; k < 4; k++) { const c = o.slice(); for (let y = Math.max(1, y0 - 8); y < Math.min(H - 1, y1 + 8); y++) for (let x = Math.max(1, x0 - 8); x < Math.min(W - 1, x1 + 8); x++) { const i = y * W + x; if (!c[i] && (c[i - 1] || c[i + 1] || c[i - W] || c[i + W])) o[i] = 1; } } return o; };
  const alive = on.slice(); for (let y = 0; y < H; y++) { const c = cut(y); for (let x = 0; x < W && x < c; x++) alive[y * W + x] = 0; } largest(alive); // a bit of the far leg must not stay behind
  const near = wider(on), skin = wider(alive);
  const soil = new ImageData(new Uint8ClampedArray(a.data), W, H), body = new ImageData(new Uint8ClampedArray(a.data), W, H);
  for (let y = 0; y < H; y++) { const c = cut(y); for (let x = 0; x < W; x++) { const i = y * W + x, q = x - c, e = Math.max(0, Math.min(1, q + 0.5)), f = Math.max(0, Math.min(1, q / (S * 0.5) + 0.1)); soil.data[i * 4 + 3] = near[i] ? 0 : 255 * f * f * (3 - 2 * f); body.data[i * 4 + 3] = skin[i] ? 255 * e : 0;
    if (skin[i] && q > -2 && q < S * 0.05) { const s = 0.62 + 0.38 * Math.sqrt(Math.max(0, q) / (S * 0.05)); for (let b = 0; b < 3; b++) body.data[i * 4 + b] *= s; } } } // the skin bends round at its edge
  const lay = (d) => { const [c, x] = mk(); x.putImageData(d, 0, 0); g.drawImage(c, 0, 0); };
  lay(soil);
  const path = (P) => { g.beginPath(); let pen = false; for (const [x, y] of P) { if (x > cut(y) + S * (y > y0 + S * 0.6 ? 0.05 : 0.008)) { pen = false; continue; } pen ? g.lineTo(x, y) : g.moveTo(x, y); pen = true; } };
  const spots = o.rings.map(([x, y, r]) => Array.from({ length: 40 }, (_, i) => { const v = (i / 39) * 6.4, q = r * (1 + 0.05 * Math.sin(v * 3)); return [x0 + (x1 - x0) * x + Math.sin(v) * q * S, y0 + S * y - Math.cos(v) * q * S * 1.08]; }));
  g.lineCap = g.lineJoin = 'round';
  const stroke = (P, k) => { g.save(); g.shadowColor = 'rgba(16,50,40,.5)'; g.shadowBlur = w * 0.7; g.shadowOffsetY = w * 0.35; path(P); g.strokeStyle = o.ink[0]; g.lineWidth = w * k; g.stroke(); g.restore(); path(P); g.strokeStyle = o.ink[1]; g.lineWidth = w * k * o.ink[2]; g.stroke(); };
  const first = smooth.findIndex(([x, y]) => x < cut(y)), P = [...smooth.slice(first), ...smooth.slice(0, first)];
  g.save(); g.beginPath(); for (const [x, y] of P) g.lineTo(Math.min(x, cut(y) + w), y); g.closePath(); g.fillStyle = 'rgba(255,252,240,.3)'; g.fill(); g.restore();
  stroke(P, 1); for (const q of spots) if (q.every(([x, y]) => x < cut(y) - w * 0.4)) stroke(q, 0.72);
  lay(body);
  // a few sparks where the line comes alive
  const sp = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 8; i++) { const v = (i * Math.PI) / 4, q = i % 2 ? r * 0.3 : r; g.lineTo(x + Math.sin(v) * q, y - Math.cos(v) * q); } g.closePath(); g.save(); g.shadowColor = 'rgba(255,240,150,.95)'; g.shadowBlur = r * 1.2; g.fill(); g.restore(); };
  for (const [x, t, r, c] of o.sparks) { const y = y0 + S * t; sp(cut(y) + S * x, y, S * r, c); }
  // the crayon stands on the tip of the tail
  const tip = smooth.reduce((p, q) => (q[0] < p[0] ? q : p)), k = S * o.pen; g.save(); g.shadowColor = 'rgba(16,40,40,.35)'; g.shadowBlur = w; g.shadowOffsetX = -w * 0.4; g.shadowOffsetY = w * 0.5; g.translate(tip[0], tip[1]); g.scale(-1, 1); g.rotate(o.lean); g.drawImage(C, -o.tip[0] * k, -o.tip[1] * k, k, k); g.restore();
  g.drawImage(out, 0, H - 5, W, 1, 0, H - 3, W, 3); // the glass can end half a point before the picture does
  if (o.guide) { g.strokeStyle = '#f0f'; g.lineWidth = 5; g.strokeRect(...o.safe); }
  window.PIC = out.toDataURL('image/jpeg', 0.94); const d = g.getImageData(0, 0, W, H).data; // PNG without alpha is written outside
  let q = ''; const rgb = new Uint8Array(n * 3); for (let i = 0; i < n; i++) for (let b = 0; b < 3; b++) rgb[i * 3 + b] = d[i * 4 + b];
  window.RGB = rgb; return { box: [x0, y0, x1, y1], tip, rim: L };
}
import { deflateSync, crc32 } from 'node:zlib';
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(crc32(b), b.length + 4); return o; };
function png(px, W, H) { const raw = Buffer.alloc(H * (W * 3 + 1)); for (let y = 0; y < H; y++) { const o = y * (W * 3 + 1); raw[o] = y ? 2 : 0; for (let i = 0; i < W * 3; i++) raw[o + 1 + i] = y ? px[y * W * 3 + i] - px[(y - 1) * W * 3 + i] : px[i]; } const h = Buffer.alloc(13); h.writeUInt32BE(W); h.writeUInt32BE(H, 4); h[8] = 8; h[9] = 2; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('sRGB', Buffer.from([0])), chunk('IDAT', deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]); }
try {
  await crayon();
  writeFileSync(resolve(prof, 'join.html'), '<!doctype html>');
  await s('Page.navigate', { url: pathToFileURL(resolve(prof, 'join.html')).href }); await z(300);
  for (const [dev, q] of Object.entries(ALL)) {
    if (only && only !== 'all' && only !== dev) continue;
    const file = (f) => 'data:image/png;base64,' + readFileSync(f).toString('base64');
    const o = { ...q, guide: guide === 'safe', cut: 0.525, line: 0.042, ink: JSON.parse(process.env.INK || '["#e3ebf5","#ffffff",0.72]'), pen: 0.62, lean: 0.1, tip: [0.27, 0.74], rings: [[0.415, 0.665, 0.042]], sparks: [[-0.05, 0.42, 0.06, '#fff'], [0.03, 0.36, 0.035, '#ffe66b'], [-0.13, 0.36, 0.035, '#ffe66b'], [-0.03, 1.02, 0.04, '#fff']], pics: [...['a', 'b', 'm'].map((n) => file(`${frames}/${dev}-wide-${n}.png`)), file(resolve(prof, 'crayon.png'))] };
    const r = await ev(`(${join})(${JSON.stringify(o)})`);
    const b64 = await ev(`(()=>{let s='';for(let i=0;i<RGB.length;i+=32766)s+=btoa(String.fromCharCode(...RGB.subarray(i,i+32766)));return s})()`), to = `${out}/${q.file}${o.guide ? '-safe' : ''}.png`, px = Buffer.from(b64, 'base64');
    const [sx, sy, sw, sh] = q.safe, inside = r.box[0] >= sx && r.box[1] >= sy && r.box[2] <= sx + sw && r.box[3] <= sy + sh; if (!inside || px.length !== q.W * q.H * 3) bad++;
    writeFileSync(to, png(px, q.W, q.H));
    console.log(inside ? '  ok  ' : ' FAIL ', to, 'dinosaur', r.box.join(), 'safe', [sx, sy, sx + sw, sy + sh].join());
  }
} catch (e) { console.log(' FAIL ', e.message); bad++; }
ws.close(); c.kill(); await z(300); try { rmSync(prof, { recursive: true, force: true, maxRetries: 3 }); } catch { /* later */ }
process.exit(bad ? 1 : 0);
