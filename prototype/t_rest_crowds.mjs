// What is drawn in one go (crowds) and glass with its two walls must be there again when a world comes back from its rest.   ./build.sh && node t_rest_crowds.mjs
import { open9, z } from './speed-chrome.mjs';
import { DINO, PONY } from './t_wild_shapes.mjs';
const B = await open9({ dpr: 2, size: [402, 874] });
let bad = 0;
const ok = (n, v) => { if (!v) bad++; console.log(v ? '  ok  ' : '  BAD ', n); };
const all = (q) => q.crowds.reduce((a, b) => a + b, 0); // the sum: a smile that opens moves to another crowd
const ready = () => B.until('G.debug().ready&&!G.debug().waiting', 40000);
const tap = async (id) => {
  const p = await B.ev(`(()=>{const b=document.querySelector('[data-act=${id}]');if(!b)return null;const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
  if (!p) return;
  for (const type of ['mousePressed', 'mouseReleased']) await B.s('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: 'left', clickCount: 1 });
};
const go = async (w) => { await B.ev(`G.go('${w}');0`); await B.until(`G.debug().world==='${w}'`); ok(w + ' is there', await ready()); await z(900); };
// how many are drawn together, how many glass walls were drawn, and how many shaders were looked up anew in ten pictures
// (a speech bubble or footprints come and go: they are no glass)
const look = () => B.ev(`(async()=>{const V=G.kit.view,R=V.renderer,o=R.renderBufferDirect,C=V.scene.getObjectByName('crowds');let calls=0,glass=0;
  R.renderBufferDirect=function(...a){if(a[3].isMeshStandardMaterial&&a[3].transparent&&a[3].side===2)glass++;return o.apply(this,a)};const p=R.info.programs.length;for(let i=0;i<10;i++){await new Promise(r=>requestAnimationFrame(r));calls=R.info.render.calls}
  R.renderBufferDirect=o;return {crowds:C.children.map(m=>m.count).sort((a,b)=>a-b),glass:glass/10,calls,programs:R.info.programs.length-p,lost:R.getContext().isContextLost()}})()`);
try {
  await B.go('out/seed.html'); await B.ev(`localStorage.clear();localStorage.setItem('world-last','garden');0`); await B.go('play.html'); await B.until('!!window.G'); await ready();
  await B.ev(`(()=>{const k=G.kit;k.mode('play');[${JSON.stringify(DINO)},${JSON.stringify(PONY)},${JSON.stringify(DINO)}].forEach((l,i)=>k.add('animal',{art:k.artFrom([l],{base:['#f2a65a','#8fc7ff','#ffffff'][i]})}))})();0`);
  await z(4000); const g = await look(); console.log('   garden', JSON.stringify(g)); ok('animals are drawn in crowds', g.crowds.some((n) => n >= 3));
  await go('wild');
  await tap('done'); await z(9000); if ((await B.ev('G.debug().stage')) === 'draw') { await tap('back'); await z(600); } // the first egg, else only its painting table is seen
  await B.ev(`(()=>{const k=G.kit;k.mode('play');for(let i=0;i<3;i++)k.add('flower',{art:k.artFrom([Array.from({length:41},(_,i)=>[Math.sin(i/40*6.2832)*.6,Math.cos(i/40*6.2832)*.6])],{base:'#ff8fc4'})});k.add('friend',{data:{out:1},art:k.artFrom([${JSON.stringify(PONY)}],{base:'#8fd08a'})})})();0`);
  await z(4000);
  const inWild = await look(); console.log('   wild', JSON.stringify(inWild)); ok('crowds and glass in the wild land', inWild.crowds.some((n) => n > 0) && inWild.glass > 0);
  for (let n = 1; n < 3; n++) {
    await go('garden'); const a = await look(); console.log('   garden again', JSON.stringify(a));
    ok(`round ${n}: the crowds are whole`, all(a) === all(g)); ok(`round ${n}: no new shader`, a.programs === 0 && !a.lost);
    await go('wild'); const b = await look(); console.log('   wild again', JSON.stringify(b));
    ok(`round ${n}: crowds and glass as before`, all(b) === all(inWild) && b.glass === inWild.glass && b.programs === 0);
  }
  await B.shot('out/rest-crowds-wild.png'); await go('garden'); await B.shot('out/rest-crowds-garden.png');
  const e = await B.ev('S'); ok('no error ' + JSON.stringify(e).slice(0, 400), !e.length);
} catch (e) { console.log('DRIVER', e.message); bad++; }
await B.end(); console.log(bad ? `  ${bad} FAILED` : '  all fine'); process.exit(bad ? 1 : 0);
