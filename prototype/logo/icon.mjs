// node logo/icon.mjs <out folder> <v[:m[:n[:c[:s]]]]> ...   renders pictures of icon.js as PNG. Only dark ones are transparent. Run from prototype/.
import { spawn } from 'node:child_process';
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const [dir, ...list] = process.argv.slice(2), z = (ms) => new Promise((r) => setTimeout(r, ms)), port = 12000 + (process.pid % 40000), prof = `${process.cwd()}/prof/i-${port}`;
mkdirSync(dir, { recursive: true }); mkdirSync(prof, { recursive: true }); mkdirSync('out', { recursive: true });
// the bodies are made for a phone; one big picture can have them finer
const FINE = [['const N = 104', 'const N = 207'], ['cell = 0.037', 'cell = 0.02'], ['0.03,\n      side ? 1 : 1.1', '0.018,\n      side ? 1 : 1.1']];
await build({ entryPoints: ['logo/icon.js'], outfile: 'out/icon.js', bundle: true, format: 'iife', logLevel: 'warning', loader: { '.txt': 'text', '.jpg': 'dataurl' }, plugins: [{ name: 'fine', setup: (b) => b.onLoad({ filter: /creatures\.js$/ }, (a) => ({ contents: FINE.reduce((s, [x, y]) => { if (!s.includes(x)) console.log('creatures.js has changed, not finer:', x); return s.replace(x, y); }, readFileSync(a.path, 'utf8')), loader: 'js' })) }] });
writeFileSync('out/icon.html', '<!doctype html><meta charset="utf-8"><body><script>window.S=[];onerror=(m,s,l,c,e)=>S.push(m+(e&&e.stack||""))</script><script src="icon.js"></script>');
const c = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--mute-audio', '--use-angle=metal', '--allow-file-access-from-files', '--no-first-run', `--user-data-dir=${prof}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
process.on('exit', () => { c.kill(); });
let ws; for (let i = 0; i < 150 && !ws; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); ws = new WebSocket(l.find((q) => q.type === 'page').webSocketDebuggerUrl); } catch { await z(100); } }
await new Promise((r) => { ws.onopen = r; }); let id = 0; const wait = {}; ws.onmessage = (e) => { const d = JSON.parse(e.data); if (wait[d.id]) wait[d.id](d.result || d); };
const s = (method, params = {}) => new Promise((r) => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); }), ev = async (e) => (await s('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.value;
await s('Page.enable');
for (const item of list) {
  const [v, m = 'light', n = 1024, c = '', seed = ''] = item.split(':'), f = `${dir}/${v}${c}${seed}-${m}-${n}.png`;
  await s('Emulation.setDeviceMetricsOverride', { width: +n, height: +n, deviceScaleFactor: 1, mobile: false });
  await s('Page.navigate', { url: pathToFileURL('out/icon.html') + `?v=${v}&m=${m}&n=${n}&c=${c}&s=${seed}` });
  for (let i = 0; i < 300 && (await ev('document.title')) !== 'done' && !(await ev('S.length')); i++) await z(100);
  const err = await ev('S.join("\\n")'); if (err) { console.log(item, err.slice(0, 600)); process.exitCode = 1; continue; }
  const data = m !== 'dark' ? (await s('Page.captureScreenshot', { format: 'png' })).data : (await ev('OUT.toDataURL("image/png")')).split(',')[1]; // a picture of the page has no alpha channel
  writeFileSync(f, Buffer.from(data, 'base64')); console.log(f);
}
c.kill(); await z(200); try { rmSync(prof, { recursive: true, force: true, maxRetries: 3 }); } catch { /* the next cleaning takes it */ }
