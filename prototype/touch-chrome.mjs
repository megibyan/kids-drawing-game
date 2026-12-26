// Real touches of several fingers for the tests of small hands (t_small.mjs).
import { spawn } from 'node:child_process'; import { writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url';
const z = (ms) => new Promise((r) => setTimeout(r, ms)), D = process.cwd();
export async function open(name, { size = '402x874', prof = name, q = '?first', hash = '' } = {}) {
  const [W, H] = size.split('x').map(Number), port = 12000 + ((process.pid * 7 + Math.floor(Math.random() * 999)) % 40000);
  const c = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--mute-audio', '--use-angle=metal', '--allow-file-access-from-files', '--no-first-run', `--user-data-dir=${D}/prof/${prof}-${port}`, `--remote-debugging-port=${port}`, '--window-size=1194,1194', 'about:blank'], { stdio: 'ignore' });
  const bye = () => { try { c.kill(); } catch {} }; process.on('exit', bye); for (const s of ['SIGTERM', 'SIGINT', 'SIGALRM', 'SIGHUP']) process.on(s, () => { bye(); process.exit(1); });
  let ws; for (let i = 0; i < 200; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); ws = new WebSocket(l.find((q) => q.type === 'page').webSocketDebuggerUrl); break; } catch { await z(120); } }
  await new Promise((r) => (ws.onopen = r)); let id = 0, n = 0; const w = {};
  ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) { w[d.id](d.result || d); delete w[d.id]; } };
  const s = (method, params = {}) => new Promise((r) => { w[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  const ev = async (e) => { const r = await s('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 300)); return r.result?.value; };
  const tp = (x, y, i = 1, r = 14) => ({ x, y, id: i, radiusX: r, radiusY: r, force: 1 }), te = (type, touchPoints) => s('Input.dispatchTouchEvent', { type, touchPoints });
  const T = { s, ev, z, W, H, te, tp,
    d: () => ev('G.debug()'),
    async tap(x, y, ms = 60) { await te('touchStart', [tp(x, y)]); await z(ms); await te('touchEnd', []); },
    async drag(p, ms = 14, end = true) { await te('touchStart', [tp(...p[0])]); for (const q of p.slice(1)) { await z(ms); await te('touchMove', [tp(...q)]); } if (end) { await z(30); await te('touchEnd', []); } },
    rect: (a) => ev(`(()=>{const a=${JSON.stringify(a)};let b=document.querySelector(a.startsWith('[')?a:'[data-act="'+a+'"]');if(!b||!b.offsetWidth||getComputedStyle(b).visibility==='hidden')return null;const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width,r.height]})()`),
    async act(a, wait = 700) { let r; for (let i = 0; i < 30 && !(r = await T.rect(a)); i++) await z(100); if (!r) { console.log('  !! no button', a); await T.pic('NO-' + a.replace(/\W/g, '')); return false; } await z(500); r = await T.rect(a) || r; await T.tap(r[0], r[1]); await z(wait); return true; },
    async paper() { const P = (await T.d()).paper; return P; },
    async draw(p, ms = 10) { const P = await T.paper(); if (!P) { console.log('  !! no paper'); return; } await T.drag(p.map(([a, b]) => [P[0] + a * P[2], P[1] - b * P[2]]), ms); },
    btns: () => ev(`[...document.querySelectorAll('button,[data-act],[data-time]')].filter(b=>b.offsetWidth>0&&getComputedStyle(b).visibility!=='hidden').map(b=>{const r=b.getBoundingClientRect();return (b.dataset.act||JSON.stringify(b.dataset))+'@'+Math.round(r.x+r.width/2)+','+Math.round(r.y+r.height/2)+'/'+Math.round(r.width)}).join(' ')`),
    async pic(t) { const r = await s('Page.captureScreenshot', { format: 'jpeg', quality: 80 }), f = `out/${name}-${String(++n).padStart(2, '0')}-${t}.jpg`; writeFileSync(`${D}/${f}`, Buffer.from(r.data, 'base64')); return f; },
    async see(t) { const f = await T.pic(t), d = await T.d().catch(() => ({})); console.log(f, '|', d.world || '', d.stage, d.job || '', 'things', d.things ? d.things.length + ':' + d.things.map((q) => q.kind + '#' + q.id + '@' + Math.round(q.x) + ',' + Math.round(q.y)).join(' ') : '', 'hung', d.hung, 'str', d.strings?.length, '|', await T.btns()); return d; },
    async until(f, ms = 12000) { for (const e = Date.now() + ms; Date.now() < e;) { if (typeof f === 'string' ? await ev(f).catch(() => 0) : await f()) return true; await z(80); } console.log('  !! waited in vain', String(f).slice(0, 80)); return false; },
    async reload() { await s('Page.reload'); await z(500); await T.until('!!window.G&&G.debug().ready!==false', 20000); await z(1500); },
    async end() { console.log('errors', JSON.stringify(await ev('({s:window.S,i:(G.debug().ills||[])})'))); await ev('dispatchEvent(new Event("pagehide"));0'); await z(500); await s('Browser.close').catch(() => 0); process.exit(0); } };
  await s('Page.enable'); await s('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: true });
  await s('Page.navigate', { url: pathToFileURL(`${D}/play.html`) + q + (hash ? '#' + hash : '') }); await z(400);
  await T.until('!!window.G&&!!G.debug()', 20000); await z(2500); return T;
}
export const circle = (x = 0, y = 0, r = 0.5, n = 34, end = 0.94) => Array.from({ length: n }, (_, i) => { const a = (i / (n - 1)) * 6.283 * end; return [x + Math.sin(a) * r * (1 + 0.06 * Math.sin(a * 3)), y + Math.cos(a) * r]; });
export const line = (...p) => p.flatMap((q, i) => (i ? [0.2, 0.4, 0.6, 0.8, 1].map((k) => [p[i - 1][0] + (q[0] - p[i - 1][0]) * k + 0.012 * Math.sin(k * 9 + i), p[i - 1][1] + (q[1] - p[i - 1][1]) * k]) : [q]));
export const scrawl = (x = 0, y = 0, r = 0.6, n = 90) => Array.from({ length: n }, (_, i) => [x + r * Math.sin(i * 0.61) * Math.cos(i * 0.11), y + r * Math.cos(i * 0.47 + 1)]);
