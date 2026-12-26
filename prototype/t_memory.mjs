// How many worlds rest on a small, a middle and a large device, and whether a memory warning frees them at once.
// Run:  node t_memory.mjs
import { open9, z } from './speed-chrome.mjs';
let bad = 0;
const ok = (what, good, more = '') => { console.log(good ? '  ok  ' : ' FAIL ', what, more); if (!good) bad++; };
const COUNT = `(()=>{const had=HTMLCanvasElement.prototype.getContext,all=[];HTMLCanvasElement.prototype.getContext=function(k,...a){const c=had.call(this,k,...a);if(c&&/webgl/.test(k)&&!all.includes(c))all.push(c);return c};window.alive=()=>all.filter(c=>!c.isContextLost()).length})()`;
for (const [gb, most] of [[2.9, 1], [3.8, 2], [7.5, 3]]) {
  const B = await open9({ size: [402, 874] });
  await B.s('Page.addScriptToEvaluateOnNewDocument', { source: `window.MEMORY=${gb};${COUNT}` });
  await B.go('out/seed.html');
  await B.ev(`localStorage.clear();localStorage.setItem('world-last','garden');0`);
  await B.go('play.html');
  await B.until('PROBE.t.ready!==undefined', 20000);
  const G = '(window.game||window.G)';
  let max = 0;
  for (const e = Date.now() + 25000; Date.now() < e;) { max = Math.max(max, await B.ev(`${G}.resters.length`)); if (max >= most && (await B.ev(`${G}.resters.every(e=>e.whole)`))) break; await z(300); }
  await z(3000); // would one more come?
  const n = await B.ev(`${G}.resters.length`);
  ok(`${gb} GB: ${most} at rest`, n === most, `${n}, contexts ${await B.ev('alive()')}`);
  const left = JSON.parse(await B.ev(`${G}.slim();JSON.stringify([${G}.resters.length,alive()])`));
  ok('a memory warning frees them at once', left[0] === 0 && left[1] <= 2, `resting ${left[0]}, contexts ${left[1]}`);
  await z(4000);
  ok('and none is made again', (await B.ev(`${G}.resters.length`)) === 0);
  await B.end();
}
console.log(bad ? `  ${bad} FAILED` : '  all fine');
process.exit(bad ? 1 : 0);
