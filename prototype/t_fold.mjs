// iPhone Duo: closed (466x678) -> opened (669x951) -> turned (951x669) -> closed, while playing. Nothing drawn may be lost, the picture fills the screen, every button stays on it.
//   ./build.sh; ./build-world.sh garden fold (and wild, dress); node t_fold.mjs [night|garden|wild|dress]
import { spawn } from 'node:child_process'; import { mkdirSync, writeFileSync } from 'node:fs';
const [look = 'night'] = process.argv.slice(2), port = 12000 + (process.pid % 30000), dir = process.cwd(), z = (m) => new Promise((r) => setTimeout(r, m)), X = look === 'night'; mkdirSync('out', { recursive: true });
const c = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--mute-audio', '--use-angle=metal', '--allow-file-access-from-files', '--no-first-run', `--user-data-dir=${dir}/prof/fd-${port}`, `--remote-debugging-port=${port}`, '--window-size=466,678', 'about:blank'], { stdio: 'ignore' });
let ws, id = 0, bad = 0, n = 0; const w = {};
for (let i = 0; i < 120 && !ws; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); ws = new WebSocket(l.find((x) => x.type === 'page').webSocketDebuggerUrl); } catch { await z(150); } }
await new Promise((r) => (ws.onopen = r)); ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) w[d.id](d.result || d); };
const s = (method, params = {}) => new Promise((r) => { w[++id] = r; ws.send(JSON.stringify({ id, method, params })); }), ev = async (e) => (await s('Runtime.evaluate', { expression: e, returnByValue: true })).result?.value;
const m = (type, x, y) => s('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 }), ok = (t, v, more = '') => { if (!v) bad++; console.log(v ? '  ok  ' : ' FAIL ', t, more); };
const until = async (q, ms = 15000) => { for (const e = Date.now() + ms; Date.now() < e; ) { if (await ev(q)) return true; await z(60); } return false; };
const pic = async (t) => { const r = await s('Page.captureScreenshot', { format: 'png' }); writeFileSync(`out/fold-${look}-${++n}-${t}.png`, Buffer.from(r.data, 'base64')); };
const size = (W, H) => s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
const look9 = () => ev(`(()=>{const W=innerWidth,H=innerHeight,v=[...document.querySelectorAll('canvas')].map(c=>c.getBoundingClientRect()).filter(r=>r.width>=W-7&&r.height>=H-7&&r.x<=3&&r.y<=3);const off=[...document.querySelectorAll('button')].filter(b=>{if(!b.checkVisibility({opacityProperty:true,visibilityProperty:true}))return 0;const r=b.getBoundingClientRect();if(!r.width)return 0;for(let p=b.parentElement;p;p=p.parentElement){const o=getComputedStyle(p);if(/auto|scroll/.test(o.overflowX+o.overflowY))return 0}return r.x<-1||r.y<-1||r.right>W+1||r.bottom>H+1}).map(b=>b.dataset.act||b.className);return {fill:v.length>0,off}})()`);
const fold = async (name, W, H) => { await size(W, H); const t = Date.now(); await z(60); await until('(window.G&&(G.debug().ready!==false))'); let k; for (;;) { k = await look9(); if (k.fill || Date.now() - t > 6000) break; await z(40); } const ms = Date.now() - t; await z(1600); k = await look9(); ok(`${name} ${W}x${H}: the picture fills the screen`, k.fill, `${ms} ms`); ok(`${name}: every button is on the screen`, !k.off.length, JSON.stringify(k.off)); await pic(name); };
try {
  await s('Page.enable'); await size(466, 678); await s('Page.navigate', { url: X ? `file://${dir}/play.html#night` : `file://${dir}/out/w-${look}fold.html#en` });
  if (X) {
    await until('window.G&&G.debug().stage==="draw"&&G.debug().ready'); await z(400); const x = 233, y = 420, k = 230;
    await m('mousePressed', x, y - k * 0.8); for (const [a, b] of [[-0.35, 0], [-0.1, 0], [-0.1, 0.18], [0.1, 0.18], [0.1, 0], [0.35, 0], [0, -0.8]]) for (let i = 1; i <= 4; i++) await m('mouseMoved', x + (a * k * i) / 4, y + b * k); await m('mouseReleased', x, y - k * 0.8); await until(`!!document.querySelector('[data-act=ready]')`);
    await fold('opened-while-drawing', 669, 951); ok('the drawn line is still there', await ev(`!!document.querySelector('[data-act=ready]')&&G.debug().stage==='draw'`));
    await ev(`document.querySelector('[data-act=ready]').click()`); ok('and it grows into a tree', await until('G.debug().stage==="deco"&&G.debug().ready', 25000));
  } else {
    await until('window.G&&G.debug().ready', 25000); await z(1200); ok('this is the right world', (await ev('G.debug().world')) === look);
    // a cat drawn in few lines stands for whatever the child made
    const n9 = await ev(`(()=>{const k=G.kit,P=[[-.8,-.5],[-.8,.1],[-.6,.8],[-.3,.3],[.3,.3],[.6,.8],[.8,.1],[.8,-.5],[.4,-.8],[-.4,-.8]],A=()=>k.artFrom([P.flatMap((p,m)=>{const q=P[(m+1)%P.length];return Array.from({length:6},(_,h)=>[p[0]+(q[0]-p[0])*h/6,p[1]+(q[1]-p[1])*h/6])})],{base:'#ffa74a'});
      const l={garden:[['animal',{want:'cat',v:2,grown:1}],['flower',{want:'daisy',v:2,grown:1}]],wild:[['friend',{out:1}],['friend',{out:1}]],dress:[]}[${JSON.stringify(look)}];l.forEach(([kind,data],i)=>k.add(kind,{x:i*1.2-.6,z:.6,s:1.1,data,parts:{body:A()}}));k.tray(null);k.mode('play');return k.things.length})()`); ok('something stands in it', n9 > 0, String(n9)); await z(1500);
  }
  const keep = () => ev(X ? `JSON.stringify((({hung,own,stage,look,kept,things,animals,dolls})=>({hung,own,stage,look,kept,things,animals,dolls}))(G.debug()))` : `JSON.stringify(G.kit.things.map(t=>[t.id,t.kind,t.data.want]))`), a = await keep();
  await fold('closed', 466, 678); await fold('opened', 669, 951); await fold('opened-on-its-side', 951, 669); await fold('closed-on-its-side', 678, 466); await fold('half-beside-another-app', 475, 669); await fold('closed-again', 466, 678);
  const b = await keep(); ok('nothing is lost', a === b, a === b ? '' : `${a} ${b}`); ok('no errors', !((await ev('JSON.stringify(window.S||[])')) || '[]').replace('[]', '').length, await ev('JSON.stringify(window.S||[])'));
} catch (e) { bad++; console.log('DRIVER', e.message); } finally { ws.close(); c.kill(); console.log(look, bad ? `${bad} FAIL` : 'PASS'); process.exitCode = bad ? 1 : 0; }
