// The Christmas tree stands in the middle wherever it was drawn, can be carried, is turned by the ring at its foot, and stays where it was put.
//   node t_move.mjs [402x874] [look]
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const [size = '402x874', look = 'night'] = process.argv.slice(2), [W, H] = size.split('x').map(Number), port = 12000 + (process.pid % 30000), dir = process.cwd(), z = (m) => new Promise((r) => setTimeout(r, m));
mkdirSync('out', { recursive: true });
const c = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--mute-audio', '--use-angle=metal', '--allow-file-access-from-files', '--no-first-run', `--user-data-dir=${dir}/prof/mv-${port}`, `--remote-debugging-port=${port}`, `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
let ws, id = 0, bad = 0, n = 0; const w = {};
for (let i = 0; i < 120 && !ws; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); ws = new WebSocket(l.find((x) => x.type === 'page').webSocketDebuggerUrl); } catch { await z(150); } }
await new Promise((r) => (ws.onopen = r)); ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) w[d.id](d.result || d); };
const s = (method, params = {}) => new Promise((r) => { w[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const ev = async (e) => (await s('Runtime.evaluate', { expression: e, returnByValue: true })).result?.value, m = (type, x, y) => s('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
const ok = (t, v, more = '') => { if (!v) bad++; console.log(v ? '  ok  ' : ' FAIL ', t, more); }, until = async (q, ms = 15000) => { for (const e = Date.now() + ms; Date.now() < e; ) { if (await ev(q)) return true; await z(80); } return false; };
const drag = async (a, b, k = 12) => { await m('mousePressed', ...a); for (let i = 1; i <= k; i++) { await m('mouseMoved', a[0] + ((b[0] - a[0]) * i) / k, a[1] + ((b[1] - a[1]) * i) / k); await z(16); } await m('mouseReleased', ...b); };
const pic = async (t) => { const r = await s('Page.captureScreenshot', { format: 'jpeg', quality: 85 }); writeFileSync(`out/mv-${look}-${size}-${++n}-${t}.jpg`, Buffer.from(r.data, 'base64')); };
const tree = async () => JSON.parse(await ev('JSON.stringify(G.debug().tree9)')), rest = async () => { await until('(()=>{const t=G.debug().tree9;const q=window.q9;window.q9=t.x;return Math.abs(q-t.x)<.0005&&t.y===0})()', 6000); await z(150); return tree(); };
const K = () => ev(`(()=>{const v=document.querySelector('canvas').getBoundingClientRect();return [v.x,v.y,v.width]})()`), near = (a, b, e = 0.06) => Math.abs(a - b) < e;
try {
  await s('Page.enable'); await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false }); await s('Page.navigate', { url: `file://${dir}/play.html#${look}` });
  await until('window.G&&G.debug().stage==="draw"&&G.debug().ready'); await z(500);
  const k = Math.min(W, H) * 0.5, X = W * 0.68, Y = H * 0.62; // drawn well to the right
  await m('mousePressed', X, Y - k * 0.8); for (const [a, b] of [[-0.35, 0], [-0.1, 0], [-0.1, 0.18], [0.1, 0.18], [0.1, 0], [0.35, 0], [0, -0.8]]) { for (let i = 1; i <= 4; i++) await m('mouseMoved', X + a * k * (i / 4), Y + b * k); } await m('mouseReleased', X, Y - k * 0.8);
  await until(`!!document.querySelector('[data-act=ready]')`); await ev(`document.querySelector('[data-act=ready]').click()`); await until('G.debug().stage==="deco"&&G.debug().ready', 25000);
  let t = await rest(); ok('a tree drawn at the side stands in the middle', near(t.x, t.mid, 0.02), `${t.x} ${t.mid}`); await z(900); await pic('middle');
  const scale = async () => { const r = (await tree()).ring, v = await K(), kk = await ev('innerWidth') / (await ev('innerWidth')); return { r, v, kk }; };
  const f = await ev(`(()=>{const i=document.querySelectorAll('canvas');const d=Math.min(2,devicePixelRatio||1);return G.debug().K||null})()`);
  const S = f || (await ev('G.scale9')) || 1, foot = async () => { const { r, v } = await scale(); return [v[0] + r.c[0] * S, v[1] + (r.c[1] + r.b) * S]; };
  let q = await foot(), body = [q[0], q[1] - H * 0.2]; const side = W * 0.17;
  await drag(body, [body[0] + side, body[1]]); let a = await rest(); ok('dragging the tree carries it', a.x > t.x + 0.3, `${t.x} -> ${a.x}`); ok('and does not turn it', near(a.rot, t.rot, 0.01), `${t.rot} ${a.rot}`); await pic('carried');
  q = await foot(); await drag(q, [q[0] - W * 0.2, q[1]]); await z(60); let b = await tree(); ok('the ring turns it', Math.abs(b.rot - a.rot) > 0.3, `${a.rot} ${b.rot}`); ok('and does not carry it', near(b.x, a.x), `${b.x}`);
  await z(1500); b = await tree(); q = await foot(); await m('mousePressed', ...q); await m('mouseReleased', ...q); await z(2600); const d = await tree(); ok('a tap on the ring turns it a quarter', near(d.rot - b.rot, Math.PI / 2, 0.15), `${d.rot - b.rot}`);
  await drag([body[0] + side, body[1]], [body[0] + side + W * 2, body[1]]); let e = await rest(); ok('it cannot be carried out of the picture', (await foot())[0] < W - 20, `${e.x}`); await pic('edge');
  await drag([(await foot())[0], body[1]], [(await foot())[0] - side, body[1]]); e = await rest(); await z(1500);
  await s('Page.reload'); await until('window.G&&G.debug().stage==="deco"&&G.debug().ready', 25000); let g = await rest(); ok('it stands there again after a new start', near(g.x, e.x, 0.03), `${e.x} ${g.x}`);
  // an older version did not write down where the tree stands: take that away before the game starts, once
  const once = await s('Page.addScriptToEvaluateOnNewDocument', { source: `if(!sessionStorage.cut){sessionStorage.cut=1;const o=JSON.parse(localStorage['grow-tree-v1']);window.cut9=0;const f=(q)=>{if(q&&typeof q==='object'){if('rot' in q&&typeof q.at==='number'){delete q.at;window.cut9++}Object.values(q).forEach(f)}};f(o);localStorage['grow-tree-v1']=JSON.stringify(o)}` });
  await s('Page.reload'); await until('window.G&&G.debug().stage==="deco"&&G.debug().ready', 25000); ok('the old save has no place in it', (await ev('window.cut9')) > 0, String(await ev('window.cut9'))); g = await rest(); ok('a picture from an older version stands in the middle', near(g.x, g.mid, 0.03), `${g.x} ${g.mid}`);
  await s('Emulation.setDeviceMetricsOverride', { width: H, height: W, deviceScaleFactor: 1, mobile: false }); await z(3000); await until('G.debug().ready'); g = await rest(); ok('and after turning the phone', near(g.x, g.mid, 0.03), `${g.x}`); await pic('turned');
  ok('no errors', !((await ev('JSON.stringify(window.S||[])')) || '[]').replace('[]', '').length, await ev('JSON.stringify(window.S||[])'));
} catch (e) { bad++; console.log('DRIVER', e.message, await ev('JSON.stringify(G.debug())').catch(() => '')); } finally { ws.close(); c.kill(); }
console.log(bad ? `  ${bad} FAILED` : '  all passed'); process.exit(bad ? 1 : 0);
