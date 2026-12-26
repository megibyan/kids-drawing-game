// Chrome for speed.mjs: a profile that survives a restart, the probe in every page, a processor that can be slowed down.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
export const z = (ms) => new Promise((r) => setTimeout(r, ms));
export async function open9({ slow = 1, dpr = 1, size = [1194, 834] } = {}) {
  const dir = process.cwd(), prof = `${dir}/prof/speed-${process.pid}`, probe = readFileSync('speed-probe.js', 'utf8'); mkdirSync(prof, { recursive: true }); mkdirSync('out', { recursive: true }); writeFileSync('out/seed.html', '<!doctype html><script>window.S=[]</script>');
  let c, ws, s, n = 0; const S = process.env.SIZE ? process.env.SIZE.split('x').map(Number) : size;
  async function up() {
    const port = 12000 + ((process.pid * 7 + ++n * 31) % 40000); c = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--mute-audio', '--use-angle=metal', '--allow-file-access-from-files', '--no-first-run', `--user-data-dir=${prof}`, `--remote-debugging-port=${port}`, '--window-size=1194,1194', 'about:blank'], { stdio: 'ignore' });
    for (let i = 0; i < 150; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); ws = new WebSocket(l.find((q) => q.type === 'page').webSocketDebuggerUrl); break; } catch { await z(100); } }
    await new Promise((r) => { ws.onopen = r; }); let id = 0; const w = {}; ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) w[d.id](d.result || d); }; s = (method, params = {}) => new Promise((r) => { w[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
    await s('Page.enable'); await s('Emulation.setDeviceMetricsOverride', { width: S[0], height: S[1], deviceScaleFactor: dpr, mobile: false }); await s('Page.addScriptToEvaluateOnNewDocument', { source: probe }); await s('Emulation.setCPUThrottlingRate', { rate: slow });
  }
  await up(); process.on('exit', () => { try { c.kill('SIGKILL'); } catch { /* gone */ } try { rmSync(prof, { recursive: true, force: true }); } catch { /* later */ } });
  const ev = async (e) => { const r = await s('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 400)); return r.result?.value; };
  return { ev, s: (...a) => s(...a), slow: (rate) => s('Emulation.setCPUThrottlingRate', { rate }), go: async (page) => { await s('Page.navigate', { url: `file://${dir}/${page}` }); await z(60); }, until: async (q, ms = 15000) => { for (const e = Date.now() + ms; Date.now() < e;) { try { if (await ev(q)) return true; } catch { /* the page is on its way */ } await z(80); } console.log('  gave up:', q, JSON.stringify(await ev('PROBE.say()').catch(() => null))); return false; },
    shot: async (f) => { const r = await s('Page.captureScreenshot', { format: 'png' }); writeFileSync(f, Buffer.from(r.data, 'base64')); }, again: async () => { await s('Browser.close'); await z(900); try { c.kill(); } catch { /* gone */ } await up(); }, end: async () => { try { ws.close(); } catch { /* gone */ } c.kill('SIGKILL'); await z(300); } };
}
