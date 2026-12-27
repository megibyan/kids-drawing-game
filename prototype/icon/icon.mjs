// node icon/icon.mjs <out folder> <v[:m[:n]]> ...   renders icon.js as PNG (sRGB). light and tint are opaque RGB without alpha, dark is transparent. No library needed.
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { deflateSync, crc32 } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const [dir, ...list] = process.argv.slice(2), z = (ms) => new Promise((r) => setTimeout(r, ms)), port = 12000 + (process.pid % 40000), prof = mkdtempSync(join(tmpdir(), 'icon-')), here = dirname(fileURLToPath(import.meta.url));
mkdirSync(dir, { recursive: true });
const page = join(prof, 'icon.html'); writeFileSync(page, `<!doctype html><script>window.S=[];onerror=(m)=>S.push(m)</script><script src="${pathToFileURL(join(here, 'icon.js'))}"></script>`);
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(crc32(b), b.length + 4); return o; };
function png(px, n, alpha) { // empty places are laid on black for tinted, as Apple's own tinted icons
  const c = alpha ? 4 : 3, raw = Buffer.alloc(n * (n * c + 1)); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, o = y * (n * c + 1) + 1 + x * c; for (let b = 0; b < 3; b++) raw[o + b] = alpha ? px[i + b] : Math.round((px[i + b] * px[i + 3]) / 255); if (alpha) raw[o + 3] = px[i + 3]; }
  const h = Buffer.alloc(13); h.writeUInt32BE(n); h.writeUInt32BE(n, 4); h[8] = 8; h[9] = alpha ? 6 : 2; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('sRGB', Buffer.from([0])), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]); }
const c = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--mute-audio', '--use-angle=metal', '--allow-file-access-from-files', '--no-first-run', `--user-data-dir=${prof}/p`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
process.on('exit', () => c.kill()); for (const s of ['SIGTERM', 'SIGINT', 'SIGALRM', 'SIGHUP']) process.on(s, () => process.exit(1));
let ws; for (let i = 0; i < 150 && !ws; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); ws = new WebSocket(l.find((q) => q.type === 'page').webSocketDebuggerUrl); } catch { await z(100); } }
await new Promise((r) => { ws.onopen = r; }); let id = 0; const wait = {}; ws.onmessage = (e) => { const d = JSON.parse(e.data); if (wait[d.id]) wait[d.id](d.result || d); };
const s = (method, params = {}) => new Promise((r) => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); }), ev = async (e) => (await s('Runtime.evaluate', { expression: e, returnByValue: true })).result?.value;
await s('Page.enable');
for (const item of list) {
  const [v, m = 'light', n = '1024'] = item.split(':'), f = join(dir, `${v}-${m}-${n}.png`); await s('Page.navigate', { url: pathToFileURL(page) + `?v=${v}&m=${m}&n=${n}` });
  for (let i = 0; i < 600 && (await ev('document.title')) !== 'done' && !(await ev('window.S&&S.length')); i++) await z(100);
  const err = await ev('S.join("\\n")'); if (err || (await ev('document.title')) !== 'done') { console.log(item, err || 'not ready'); process.exitCode = 1; continue; }
  writeFileSync(f, png(Buffer.from(await ev('OUT'), 'base64'), +n, m === 'dark')); console.log(f);
}
c.kill(); await z(300); try { rmSync(prof, { recursive: true, force: true, maxRetries: 3 }); } catch { /* the system cleans it */ }
