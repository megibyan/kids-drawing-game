// One shot of the App Store preview, frame by frame on a stopped clock: 30 pictures a second whatever the Mac is doing, and the sound the game makes in that time.
// node store/film.mjs <shot> [out folder] [every: only each n-th picture, to look at]      The shots: film-shots.mjs. Put together by film.sh
import { writeFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
// DEV=phone (443 x 960 points) or ipad (1032 x 1376 points, made smaller when joined). FILM_LANG=de ...: only for a shot that shows words; its folder is then <shot>-<language>
const [name = 'cat', out = 'out/film', every = '1'] = process.argv.slice(2), here = dirname(fileURLToPath(import.meta.url)), PAD = process.env.DEV === 'ipad', [W, H] = PAD ? [1032, 1376] : [443, 960], LANG = process.env.FILM_LANG || 'en', DT = 1000 / 30;
process.env.DPR = '2';
const { open } = await import(process.cwd() + '/kit_test.mjs'), { SHOTS } = await import('./film-shots.mjs'), S = SHOTS[name];
const dir = `${out}/${name}${S.words ? '-' + LANG : ''}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
const T = await open({ page: S.page || 'film.html', hash: 'learn', size: `${W}x${H}`, name: 'film', wait: false });
await T.s('Page.addScriptToEvaluateOnNewDocument', { source: readFileSync(here + '/clock.js', 'utf8') + readFileSync(here + '/audio.js', 'utf8') +
  `(()=>{localStorage.clear();localStorage.setItem('world-last','${S.world}');localStorage.setItem('world-sound','1');localStorage.setItem('play-help',JSON.stringify({tidy:.12,guide:false}));localStorage.setItem('play-learn',JSON.stringify({age:'b',every:0,asked:true,steps:{b:{count:{step:0,run:0}}}}));${S.seed || ''}})();
  window.LANG_OVERRIDE='${LANG}';window.NOTCH=()=>[${PAD ? 24 : 40},0,20,0];window.MEMORY=3;Math.random=(()=>{let s=${(PAD && S.dicePad) || S.dice || 7};return()=>((s=(s*16807)%2147483647)/2147483647)})();` });
await T.s('Page.reload'); await T.z(500);
let last = 0, again = 0, n = 0, shot = 0, t = 0, held = false; const ranges = [];
const F = {
  T, DT, W, H, pad: PAD,
  async hold() { t = await T.ev('CLK.hold()'); held = true; },
  /** A picture of the glass. Now and then Chrome gives one without the 3D canvas (a flat dark place, so a far smaller file): the page draws again in the same moment and it is taken anew. */
  async look() { for (let i = 0; ; i++) { const b = Buffer.from((await T.s('Page.captureScreenshot', { format: 'jpeg', quality: 96 })).data, 'base64'); if (!last || b.length > last * 0.6 || i > 4) { if (i) { again += i; if (i > 4) console.log('  small picture kept', n - 1, b.length, last); } last = b.length; return b; } await T.ev('CLK.step(0.01)'); } },
  async frame() { t = await T.ev(`CLK.step(${DT})`); },
  /** Goes on for so many pictures; they are in the film. */
  async play(k = 1) { for (let i = 0; i < k; i++) { if (!ranges.length || Math.abs(ranges.at(-1)[1] - t) > 1) ranges.push([t, t]); await F.frame(); ranges.at(-1)[1] = t; if (n++ % +every === 0 && !S.blind) { writeFileSync(`${dir}/${String(n - 1).padStart(4, '0')}.jpg`, await F.look()); shot++; } } },
  /** Goes on and is not in the film: a cut. */
  async skip(ms) { for (let e = t + ms; t < e;) await F.frame(); },
  async until(js, ms = 8000, rec = false) { for (const e = t + ms; t < e;) { if (await T.ev(js)) return true; await (rec ? F.play(1) : F.frame()); } throw Error('did not come: ' + js); },
  dot: (x, y, on) => T.ev(`(()=>{let d=document.getElementById('dot9');if(!d){d=document.createElement('div');d.id='dot9';d.style.cssText='position:fixed;left:-23px;top:-23px;width:46px;height:46px;border-radius:50%;background:rgba(255,255,255,.55);box-shadow:0 0 0 3px rgba(27,42,99,.35),0 3px 10px rgba(0,0,0,.25);pointer-events:none;z-index:2147483647';document.body.append(d)}d.style.transform='translate(${x}px,${y}px)';d.style.opacity='${on ? 1 : 0}';return 0})()`),
  touch: (type, p) => T.s('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1], radiusX: 12, radiusY: 12, force: 1, id: 1 }] : [] }),
  /** A finger goes along these points in so many pictures. */
  async finger(P, k, { rec = true, keep = false } = {}) {
    const go = (c) => (rec ? F.play(c) : F.frame()); await F.dot(...P[0], true); await F.touch('touchStart', P[0]); await go(1);
    for (let i = 1; i <= k; i++) { const a = ((i - 1) / k) * (P.length - 1), b = (i / k) * (P.length - 1); for (let j = Math.floor(a) + 1; j <= Math.floor(b); j++) await F.touch('touchMove', P[j]); const q = P[Math.round(b)]; await F.dot(...q, true); await go(1); }
    if (!keep) { await F.touch('touchEnd'); await F.dot(...P.at(-1), false); }
  },
  async tap(p, { rec = true, k = 4 } = {}) { const go = () => (rec ? F.play(1) : F.frame()); await F.dot(...p, true); await F.touch('touchStart', p); for (let i = 0; i < k; i++) await go(); await F.touch('touchEnd'); await F.dot(...p, false); await go(); },
  async act(id, o = {}) { await F.until(`(()=>{const b=document.querySelector('[data-act="${id}"]');return !!b&&b.offsetWidth>0&&getComputedStyle(b).visibility!=='hidden'&&(!G.resting||!G.resting('${id}'))})()`, 6000); await F.tap(await T.rect(id), o); },
  /** Lines in paper units, all in so many pictures. */
  async draw(lines, k, o = {}) { const P = (await T.d()).paper, L = lines.map((l) => l.map(([a, b]) => [P[0] + a * P[2], P[1] - b * P[2]])), len = (l) => l.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0), all = L.reduce((s, l) => s + len(l), 0); for (const l of L) await F.finger(l, Math.max(3, Math.round((k * len(l)) / all)), o); },
  ev: T.ev,
};
let bad = 0;
try {
  if (!(await T.until('window.G&&G.debug().ready===true', 70000))) throw Error('the place is not ready');
  await T.ev(readFileSync(here + '/page.js', 'utf8') + ';0');
  await S.run(F);
} catch (e) { console.log(' FAIL ', name, e.message); bad = 1; writeFileSync(`${dir}/stopped.jpg`, Buffer.from((await T.s('Page.captureScreenshot', { format: 'jpeg', quality: 80 })).data, 'base64')); console.log(JSON.stringify(await T.ev('({st:G.debug().stage,s:window.S,l:G.lines})').catch(() => 0)).slice(0, 500)); }
if (ranges.length) { const b = await T.ev(`SOUND(${JSON.stringify(ranges)})`); b.forEach((q, i) => writeFileSync(`${dir}/sound-${i}.f32`, Buffer.from(q, 'base64'))); }
writeFileSync(`${dir}/shot.json`, JSON.stringify({ frames: n, ranges }));
const e = await T.ev('({s:window.S,l:G.lines})').catch(() => ({ s: [], l: [] })); if (e.s.length || e.l.length) console.log('ERRORS', JSON.stringify(e).slice(0, 500));
console.log(bad ? '' : '  ok  ', name, n, 'pictures', (n / 30).toFixed(2) + ' s', ranges.length, 'pieces', again, 'taken again');
await T.end(); process.exit(bad);
