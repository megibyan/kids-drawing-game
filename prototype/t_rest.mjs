// Worlds that rest and worlds that are got ready out of sight (worlds.js): they must be silent, still, saved, cheap, and right when they come back.
//   node t_rest.mjs
import { open9, z } from './speed-chrome.mjs';
const B = await open9({ dpr: 2, size: [834, 1194] });
let bad = 0;
const ok = (n, v) => { if (!v) bad++; console.log(v ? '  ok  ' : ' FAIL ', n); };
await B.s('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{const L=window.GLS=[],g=HTMLCanvasElement.prototype.getContext;window.DRAWS=new Map();HTMLCanvasElement.prototype.getContext=function(k,...a){const c=g.call(this,k,...a);if(c&&/webgl/.test(k)&&!L.includes(c)){L.push(c);for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const f=c[n];c[n]=function(...q){DRAWS.set(c,(DRAWS.get(c)||0)+1);return f.apply(c,q)}}}return c};
  window.live=()=>L.filter(c=>!c.isContextLost()).length;window.hidden9=()=>L.filter(c=>!c.isContextLost()&&!c.canvas.isConnected);})()` });
const ready = () => B.until('G.debug().ready&&!G.debug().waiting', 30000);
const rested = () => B.until('G.resters.length>=3&&G.resters.every(e=>e.whole)', 60000);
const go = async (w) => { await B.ev(`G.go('${w}');0`); ok('to ' + w, await B.until(`G.debug().world==='${w}'`)); await ready(); };
const fresh = async (first) => { await B.go('out/seed.html'); await B.ev(`localStorage.clear();${first ? `localStorage.setItem('world-last','${first}');` : ''}0`); await B.go('play.html'); await B.until('!!window.G'); };
const tap = async (x, y) => { await B.s('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 }); await B.s('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }); };
const mid = (q) => B.ev(`(()=>{const r=document.querySelector('${q}').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
try {
  // 1. got ready without being seen
  await fresh('garden'); await ready();
  await B.s('Input.dispatchMouseEvent', { type: 'mousePressed', x: 400, y: 500, button: 'left', buttons: 1, clickCount: 1 }); await z(2500);
  ok('nothing is got ready while a finger is down', (await B.ev('G.resters.length')) === 0);
  await B.s('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 400, y: 500, button: 'left', clickCount: 1 });
  ok('the others get ready by themselves', await rested()); console.log('   ', JSON.stringify(await B.ev('G.resters')));
  await B.ev('dispatchEvent(new Event("pagehide"));0'); await z(200);
  const keys = await B.ev('Object.keys(localStorage)');
  ok('a world nobody has been to writes no save: ' + keys, !keys.some((k) => k === 'grow-tree-v1' || k === 'world-wild-v1' || k === 'world-dress-v1'));
  // 2. still and cheap
  const still = await B.ev(`new Promise(r=>{const h=hidden9(),a=h.map(c=>DRAWS.get(c)||0);setTimeout(()=>r({n:h.length,more:h.map((c,i)=>(DRAWS.get(c)||0)-a[i]),px:h.map(c=>c.drawingBufferWidth*c.drawingBufferHeight)}),1500)})`);
  ok('resting worlds draw nothing: ' + JSON.stringify(still), still.n > 0 && still.more.every((v) => v === 0));
  ok('and hold no picture of the screen\'s size', still.px.every((v) => v <= 300 * 150));
  ok('at most one drawing canvas of a world in the page', (await B.ev(`[...document.querySelectorAll('canvas')].filter(c=>GLS.some(g=>g.canvas===c)).length`)) <= 2);
  await go('xmas'); await z(1500); await B.shot('out/rest-frost1.png'); await go('garden'); await z(600); await go('xmas'); await z(1500); await B.shot('out/rest-frost2.png'); await go('garden'); await z(300);
  // 3. a thing made, away and back, with the screen turned meanwhile
  await B.ev(`(()=>{const k=G.kit,c=[Array.from({length:41},(_,i)=>{const a=i/40*6.2832;return [Math.sin(a)*.6,Math.cos(a)*.6]})];k.add('flower',{parts:{body:k.artFrom(c,{base:'#ff9ed2'})}});})();0`).catch((e) => console.log('   add', e.message));
  await z(800); const had = await B.ev('G.debug().things.length');
  await go('wild'); await z(300); await B.s('Emulation.setDeviceMetricsOverride', { width: 1194, height: 834, deviceScaleFactor: 2, mobile: false }); await z(500); await go('garden'); await z(500);
  ok(`the garden has what it had: ${had}`, had > 0 && (await B.ev('G.debug().things.length')) === had);
  const size = await B.ev(`(()=>{const c=[...document.querySelectorAll('canvas')].find(c=>GLS.some(g=>g.canvas===c)),r=c.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height),c.width,c.height]})()`);
  ok('turned meanwhile: it fits the screen ' + size, size[0] === 1194 && size[1] === 834 && size[2] >= 1194); await B.shot('out/rest-turned.png');
  // 4. the save became another one while the world rested (from another device)
  await go('wild'); await z(300); await B.ev(`localStorage.removeItem('world-garden-v1');0`); await go('garden'); await z(300);
  ok('another save: it is read, the old place is not shown', (await B.ev('G.debug().things.length')) === 0);
  // 5. the system takes the graphics of a resting world
  await go('dress'); await z(500); await B.ev(`hidden9().forEach(c=>{const e=c.getExtension('WEBGL_lose_context');if(e)e.loseContext()});0`); await z(300); await go('garden'); await z(300);
  ok('graphics lost while resting: made anew', await B.ev(`G.debug().ready&&GLS.some(c=>c.canvas.isConnected&&!c.isContextLost())`));
  // 6. through the door: the answer to the tap, quick taps, back again
  await z(500); await tap(...(await mid('[data-act=door],[data-act=places]'))); await B.until('!!document.querySelector(".dr")'); await z(500); const at = await mid('[data-world=wild]'); await tap(...at); ok('the tapped picture opens', await B.ev('!!document.querySelector(".dr-fly")')); await tap(...at); await tap(...at);
  ok('and the world is there', await B.until('G.debug().world==="wild"&&!document.querySelector(".dr-fly,.dr")', 9000)); await ready(); ok('three taps made nothing', (await B.ev('G.debug().undo')) === 0);
  // 7. short of memory
  await B.ev('G.slim();0'); await z(400); ok('slim: only the place on the screen: ' + (await B.ev('live()')), (await B.ev('live()')) <= 2 && (await B.ev('G.resters.length')) === 0);
  for (const w of ['garden', 'dress', 'xmas', 'wild']) { await go(w); await z(300); } ok('and nothing rests afterwards: ' + (await B.ev('live()')), (await B.ev('live()')) <= 2);
  await B.ev('G.stop();0'); await z(300); ok('stop leaves no graphics', (await B.ev('live()')) === 0);
  const e = await B.ev('S'); ok('no error ' + JSON.stringify(e).slice(0, 600), !e.length);
} catch (e) { console.log('DRIVER', e.message); bad++; }
await B.end(); console.log(bad ? `  ${bad} FAILED` : '  all fine'); process.exit(bad ? 1 : 0);
