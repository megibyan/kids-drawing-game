// One real frame of the game, without words.   node store/shoot.mjs <iphone|ipad> <1a|1b|2|3|4|5|6> [language of the game] [out folder]
// Runs in the folder `prototype` (or a copy of it) after ./build.sh. See make.sh.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
const [dev = 'iphone', n = '2', lang = 'en', out = 'out/store'] = process.argv.slice(2),
  here = dirname(fileURLToPath(import.meta.url)),
  SIZE = { iphone: ['440x956', 3, 59], ipad: ['1032x1376', 2, 24], duo: ['669x951', 3, 24], head: ['1920x823', 2, 0], search: ['1920x1280', 2, 0] }[dev];
process.env.DPR = SIZE[1];
mkdirSync(out, { recursive: true });
const { open } = await import(process.cwd() + '/kit_test.mjs'),
  { SCENES } = await import('./scenes.mjs'),
  S = SCENES[n];
const T = await open({
  page: 'play.html', hash: 'learn', size: SIZE[0], name: 'store', wait: false,
});
// the places of the kit are sharpened by ST.sharp; the Christmas place has a ceiling of 2 (and lowers it on a busy Mac): for a still picture it is lifted
const FINE = `(()=>{const m=Math.min;Math.min=function(a,b){return arguments.length===2&&b===devicePixelRatio&&(a===2||a===1.5)?${SIZE[1] === 3 ? 3 : 2.6}:m.apply(Math,arguments)}})();`;
// what the game finds saved. Written before the page starts: a page that is left still saves its own state over it
const SAVED = `(()=>{localStorage.clear();localStorage.setItem('world-last','${S.world}');localStorage.setItem('world-sound','1');localStorage.setItem('play-learn',JSON.stringify({age:'${S.age || 'b'}',every:0,asked:true,steps:{}}));${S.seed || ''}})();`;
await T.s('Page.addScriptToEvaluateOnNewDocument', { source: readFileSync(here + '/clock.js', 'utf8') + SAVED + (S.fine ? FINE : '') + `window.LANG_OVERRIDE='${lang}';window.NOTCH=()=>[${SIZE[2]},0,${dev === 'iphone' ? 34 : 20},0];window.MEMORY=3;Math.random=(()=>{let s=${S.dice || 7};return()=>((s=(s*16807)%2147483647)/2147483647)})();` + (S.before || '') });
await T.s('Page.reload');
await T.z(500);
// part: [middle x, middle y, share] of the glass, enlarged to the full size
const [CW, CH] = SIZE[0].split('x').map(Number), shot = async (name, part) => { const f = `${out}/${dev}-${name}.png`; writeFileSync(f, Buffer.from((await T.s('Page.captureScreenshot', { format: 'png', ...(part ? { clip: { x: CW * (part[0] - part[2] / 2), y: CH * (part[1] - part[2] / 2), width: CW * part[2], height: CH * part[2], scale: 1 / part[2] } } : {}) })).data, 'base64')); console.log('picture', f); };
try {
  T.ok('the place is ready', await T.until('window.G&&G.debug().ready===true', 70000));
  await T.ev(readFileSync(here + '/page.js', 'utf8') + ';0');
  await S.run(T, { dev, pad: dev !== 'iphone', lang, shot, name: n + (S.words ? '-' + lang : '') });
  const e = await T.ev('({s:window.S,l:G.lines})');
  if (e.s.length || e.l.length) console.log('ERRORS', JSON.stringify(e).slice(0, 700));
} catch (e) { T.ok('DRIVER ' + e.message, false); await shot(n + '-stopped'); }
process.exit((await T.end()) ? 1 : 0);
