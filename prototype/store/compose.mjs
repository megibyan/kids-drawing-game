// The headline over the real frames: exact sizes, JPEG without alpha.   node store/compose.mjs <frames folder> <out folder> [locale ...]
// Captions: docs/store/listing.json (field `captions`), the same file the store text comes from. Nothing is painted into the game's frame: the band
// lies on the sky above it; only picture 1 joins two frames (the sheet of paper, and what became of the drawing).
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const [frames = 'out/store', out = 'out/store/final', ...only] = process.argv.slice(2);
const list = JSON.parse(readFileSync(process.env.LISTING || '../docs/store/listing.json', 'utf8')),
  game = (loc) => loc.split('-')[0], // zh-Hans: the game speaks zh
  SIZE = { iphone: [1320, 2868], ipad: [2064, 2752], mid: [1206, 2622], duo: [2007, 2853] },
  FROM = { mid: 'iphone' }, // same shape: made anew from the frames of the large one
  // which scene stands at place 1..6 in the store. The captions of listing.json stand in the order of the scenes; the task has its own words here
  ORDER = [1, 2, 6, 3, 4, 5],
  PLAY = { en: 'Play and learn:\nnumbers, shapes', de: 'Spielen und lernen:\nZahlen, Formen', fr: 'Jouer et apprendre\u00a0:\nnombres, formes', it: 'Giocare e imparare:\nnumeri, forme', es: 'Jugar y aprender:\nnúmeros, formas', ru: 'Играем и учимся:\nсчёт, фигуры', zh: '边玩边学\n数字和形状' },
  // what a picture shows has to be bought, or is free: said on it (App Store guideline 2.3.2). By scene; 6, the little task, is shown in the free world and says nothing
  TAG = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 },
  WORTH = { en: ['One-time purchase', 'Free'], de: ['Einmaliger Kauf', 'Kostenlos'], fr: ['Achat unique', 'Gratuit'], it: ['Acquisto unico', 'Gratis'], es: ['Compra única', 'Gratis'], ru: ['Разовая покупка', 'Бесплатно'], zh: ['一次性购买', '免费'] },
  // band colours are the game's own; the paper of picture 1 is cut from its frame at [x, y, side] in shares of the width
  BAND = ['#ffd23d', '#ffa3cc', '#ffd23d', '#8fdcff', '#ffd23d', '#a9e58b'],
  LOOK = {
    iphone: { band: 0.2, type: 158, tag: 64, paper: [0.024, 0.569, 0.952], card: { x: 0.05, y: 0.222, w: 0.66, turn: -4 }, arrow: { x: 0.7, y: 0.36, w: 0.2 } },
    duo: { band: 0.2, type: 222, tag: 76, paper: [0.0385, 0.226, 0.922], card: { x: 0.05, y: 0.23, w: 0.5, turn: -4 }, arrow: { x: 0.56, y: 0.33, w: 0.14 } },
    ipad: { band: 0.2, type: 222, tag: 76, paper: [0.0385, 0.189, 0.922], card: { x: 0.05, y: 0.235, w: 0.47, turn: -4 }, arrow: { x: 0.53, y: 0.33, w: 0.13 } },
  },
  // Fredoka has no Cyrillic and no Chinese. Russian: the round face of the system, by its file (Chrome does not find it by name).
  // Chinese: no round face is installed here, so the system's one gets a round pen around it.
  FONT = (l) => (l === 'ru' ? 'Round,sans-serif' : l.startsWith('zh') ? "'PingFang SC',sans-serif" : 'Fredoka,sans-serif');
const lines = (t) => { t = t.replace(/&/g, '&amp;').replace(/</g, '&lt;'); return t.includes('\n') ? t.replace('\n', '<br>') : t.replace(/(\. |[，,] ?)(?=\S{2})/, '$1<br>'); };
LOOK.mid = { ...LOOK.iphone, type: 144, tag: 58 };
const page = (dev, n, loc) => {
  const [W, H] = SIZE[dev], L = LOOK[dev], from = FROM[dev] || dev, b = Math.round(H * L.band), url = (f) => pathToFileURL(resolve(frames, f)).href, A = L.arrow, C = L.card, P = L.paper, cw = C.w * W, k = cw / (P[2] * W),
    base = n === 1 ? `${from}-1b.png` : n === 6 ? `${from}-6-${game(loc)}.png` : `${from}-${n}.png`,
    wave = Array.from({ length: 241 }, (_, i) => `${((i / 240) * W).toFixed(1)} ${(b - 26 + 15 * Math.sin(i * 0.13 + n) + 6 * Math.sin(i * 0.325 + n * 2)).toFixed(1)}`).join('L');
  return `<!doctype html><meta charset="utf-8"><html lang="${loc}"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600&display=swap">
<style>@font-face{font-family:Round;font-weight:100 900;src:url(file:///System/Library/Fonts/SFNSRounded.ttf)}html,body{margin:0;background:#8fdcff;overflow:hidden}*{box-sizing:border-box}img,svg{position:absolute;display:block}
#t{position:absolute;left:${W * 0.055}px;right:${W * 0.055}px;top:${b * 0.06}px;height:${b * 0.82}px;display:flex;align-items:center;justify-content:center;text-align:center;font:600 ${L.type}px/1.08 ${FONT(loc)};color:#1b2a63;text-wrap:balance;letter-spacing:-.005em${loc === 'ru' ? ';font-weight:700' : loc.startsWith('zh') ? ';font-weight:600;-webkit-text-stroke:.022em #1b2a63;stroke-linejoin:round;paint-order:stroke;letter-spacing:.03em' : ''}}
#w{position:absolute;left:0;right:0;bottom:${H * 0.018}px;text-align:center;font:600 ${L.tag}px/1 ${FONT(loc)};color:#1b2a63${loc.startsWith('zh') ? ';-webkit-text-stroke:.02em #1b2a63' : ''}}#w span{display:inline-block;padding:.42em .85em .44em;border-radius:2em;background:rgba(255,253,246,.94);box-shadow:0 .08em .3em rgba(10,25,60,.28);white-space:nowrap}
.c{position:absolute;overflow:hidden;left:${C.x * W}px;top:${C.y * H}px;width:${cw}px;height:${cw}px;transform:rotate(${C.turn}deg);border-radius:${cw * 0.083}px;box-shadow:0 ${W * 0.014}px ${W * 0.035}px rgba(10,25,60,.4)}</style>
<img src="${url(base)}" style="left:0;top:0;width:${W * 1.003}px;height:${H * 1.003}px"><!-- the glass can end half a point before the picture does: that rim stays outside -->
${n === 1 ? `<div class="c"><img src="${url(`${from}-1a.png`)}" style="width:${W * k}px;left:${-P[0] * W * k}px;top:${-P[1] * W * k}px"></div>
<svg viewBox="0 0 100 130" style="left:${A.x * W}px;top:${A.y * H}px;width:${A.w * W}px;overflow:visible" fill="none" stroke-linecap="round" stroke-linejoin="round">${[['#fff', 21], ['#ff5fa8', 11]].map(([c, w]) => `<path d="M8 14C52 8 78 38 74 104M48 82C58 90 66 98 74 110C80 98 88 88 98 80" stroke="${c}" stroke-width="${w}"/>`).join('')}</svg>` : ''}
<svg width="${W}" height="${b + 40}" style="left:0;top:0"><path d="M0 0H${W}L${wave.split('L').reverse().join('L')}Z" fill="${BAND[n - 1]}"/><path d="M${wave}" fill="none" stroke="#fff" stroke-width="16"/></svg>
<div id="t"><span>${lines((n === 6 && PLAY[game(loc)]) || list[loc].captions[n - 1]).replace(/^(.*，)<br>/, '<span style="position:relative;left:.3em">$1</span><br>').replace(/(^| )(\S) /g, '$1$2\u00a0')}</span></div>${n in TAG ? `<div id="w"><span>${WORTH[game(loc)][TAG[n]]}</span></div>` : ''}`;
};
const z = (ms) => new Promise((r) => setTimeout(r, ms)), port = 12000 + (process.pid % 40000), prof = resolve('prof', 'c-' + port), work = resolve(frames, 'pages');
mkdirSync(prof, { recursive: true });
mkdirSync(work, { recursive: true });
const c = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--mute-audio', '--allow-file-access-from-files', '--no-first-run', '--hide-scrollbars', `--user-data-dir=${prof}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
process.on('exit', () => c.kill());
let ws;
for (let i = 0; i < 150 && !ws; i++) try { ws = new WebSocket((await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((q) => q.type === 'page').webSocketDebuggerUrl); } catch { await z(150); }
await new Promise((r) => (ws.onopen = r));
let id = 0, bad = 0;
const wait = {};
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (wait[d.id]) wait[d.id](d.result || d); };
const s = (method, params = {}) => new Promise((r) => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); }),
  ev = async (expression) => (await s('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;
await s('Page.enable');
for (const loc of Object.keys(list).filter((l) => Array.isArray(list[l].captions))) {
  if (only.length && !only.includes(loc)) continue;
  for (const dev of (process.env.DEV || 'iphone ipad mid duo').split(' ')) {
    const [W, H] = SIZE[dev], from = FROM[dev] || dev, [FW, FH] = SIZE[from];
    await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    for (let n = 1; n <= 6; n++) {
      const need = n === 1 ? ['1a', '1b'] : n === 6 ? ['6-' + game(loc)] : [n], miss = need.filter((f) => !existsSync(`${frames}/${from}-${f}.png`));
      if (miss.length) { console.log(' FAIL ', loc, dev, n, 'no frame', miss.join()); bad++; continue; }
      const f = `${work}/${loc}-${dev}-${n}.html`;
      writeFileSync(f, page(dev, n, loc));
      await s('Page.navigate', { url: pathToFileURL(f).href });
      for (let i = 0; i < 100 && !(await ev(`document.readyState==='complete'&&location.href.endsWith('${loc}-${dev}-${n}.html')`)); i++) await z(60);
      // the largest type with which it stays in at most two lines, no word cut
      const r = await ev(`(async()=>{await document.fonts.load("600 90px Fredoka",'Aä');await document.fonts.load('700 90px Round','Ж');await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()));
        const t=document.getElementById('t'),q=t.firstChild;let p=${LOOK[dev].type};for(;p>60;p-=3){t.style.fontSize=p+'px';const b=q.getBoundingClientRect(),lines=Math.round(b.height/(p*1.08));if(lines<=2&&b.width<=t.clientWidth+1&&b.height<=t.clientHeight)break}
        return {p,font:document.fonts.check('600 90px Fredoka')&&[...document.fonts].some(f=>f.family==='Round'&&f.status==='loaded'),tag:(w=>!w||w.getBoundingClientRect().left>40&&w.getBoundingClientRect().bottom<innerHeight-10&&w.getBoundingClientRect().height>60)(document.querySelector('#w span')),lines:Math.round(q.getBoundingClientRect().height/(p*1.08)),w:document.images[0].naturalWidth,h:document.images[0].naturalHeight}})()`);
      mkdirSync(`${out}/${loc}`, { recursive: true });
      const to = `${out}/${loc}/${dev}-${ORDER.indexOf(n) + 1}.jpg`, pic = Buffer.from((await s('Page.captureScreenshot', { format: 'jpeg', quality: 92 })).data, 'base64');
      writeFileSync(to, pic);
      const ok = r && r.font && r.tag && r.w === FW && r.h === FH && r.p > 90 && statSync(to).size < 8e6;
      if (!ok) bad++;
      console.log(ok ? '  ok  ' : ' FAIL ', loc, dev, 'scene', n, `type ${r && r.p}px, ${r && r.lines} lines, ${(pic.length / 1e6).toFixed(1)} MB`, ok ? '' : JSON.stringify(r));
    }
  }
}
ws.close(); c.kill(); await z(300);
try { rmSync(prof, { recursive: true, force: true, maxRetries: 3 }); } catch { /* later */ }
process.exit(bad ? 1 : 0);
