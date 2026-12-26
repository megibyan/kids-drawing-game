/* The same moment in two builds, side by side: has a change for speed cost anything in the picture?
   Run:  node t_same.mjs garden out/before/w-garden.html out/w-garden.html [402x874]
   The clock of the page is ours and the dice are the same, so everything walks the same steps. Prints how far the two pictures differ (0..255) and writes
   out/same-<world>-<size>-<moment>-a|b.png at sharpness 2. */
import { open } from './kit_test.mjs';
import { FILL } from './t_speed.mjs';
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const [world, A, B, size = '402x874'] = process.argv.slice(2);
process.env.DPR = '2';
const CLOCK = `(()=>{let a=7,N=0;const seed=()=>{a=7;N=0};Math.random=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const raf=window.requestAnimationFrame.bind(window),real=performance.now.bind(performance);let q=[],id=0,t=0,go=true,on=false,off=0;window.TICK=()=>on;
 window.requestAnimationFrame=f=>(q.push([++id,f]),id);window.cancelAnimationFrame=i=>{q=q.filter(e=>e[0]!==i)};
 performance.now=()=>on?off+t:real();Date.now=()=>1.79e12+Math.floor(on?t:0);
 const turn=()=>{const l=q;q=[];t+=on?1000/60:1e-6;if(on)a=++N*7919;l.forEach(e=>e[1](t));if(on)a=++N*7919};const loop=()=>{raf(loop);if(go)turn()};raf(loop);
 window.STEP=async(n,f)=>{go=false;if(!on){off=real();on=true;}for(let i=0;i<n;i++){if(f)f(i);turn();if(i%4===3)await new Promise(r=>raf(r))}};window.SEED=seed})()`;
const shots = [];
for (const [k, page] of [['a', A], ['b', B]]) {
  const T = await open({ world, size, wait: false, page, name: 'same' });
  await T.s('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK });
  await T.s('Page.reload');
  await T.z(400);
  await T.up();
  await T.until('G.debug().waiting===0', 12000);
  const snap = async (name) => {
    await T.z(120);
    const r = await T.s('Page.captureScreenshot', { format: 'png' }),
      f = `out/same-${world}-${size}-${name}-${k}.png`;
    writeFileSync(f, Buffer.from(r.data, 'base64'));
    shots.push([name, k, r.data]);
  };
  if (world === 'wild') {
    await T.ev('STEP(1);0'); // the egg first
    await T.tap(...(await T.rect('done')));
    await T.ev('SEED();STEP(900)');
    if ((await T.d()).stage === 'draw') await T.tap(...(await T.rect('back')));
  }
  await T.ev(`(async()=>{SEED();const k=G.kit;k.mode('play');const L=(${FILL[world]})(k);await STEP(L.length*2,(i)=>{const n=${world === 'wild' ? 15 : 23};if(i%2===0&&k.things.length<n)L[i/2]()});})()`);
  await T.z(1500);
  await T.ev(`STEP(360)`);
  await T.until('G.debug().waiting===0', 6000);
  await snap('day');
  await T.ev(`G.kit.setTime(0.5);STEP(140)`);
  await snap('dusk');
  await T.ev(`G.kit.setTime(0.02);STEP(140)`);
  await snap('night');
  await T.clean();
  if (k === 'b')
    for (const name of ['day', 'dusk', 'night']) {
      const [x, y] = ['a', 'b'].map((q) => shots.find((s) => s[0] === name && s[1] === q)[2]);
      const d = await T.ev(`(async()=>{const L=[];for(const s of ${JSON.stringify([x, y])}){const i=new Image();i.src='data:image/png;base64,'+s;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);L.push(g.getImageData(0,0,c.width,c.height).data)}
        let s=0,n=0,far=0;for(let i=0;i<L[0].length;i+=4){const d=Math.max(Math.abs(L[0][i]-L[1][i]),Math.abs(L[0][i+1]-L[1][i+1]),Math.abs(L[0][i+2]-L[1][i+2]));s+=d;n++;if(d>24)far++}return [+(s/n).toFixed(3),+(100*far/n).toFixed(2)]})()`);
      console.log(`   ${name}: mean difference ${d[0]} of 255, ${d[1]} % of the points differ by more than 24`);
    }
  await T.end();
}
for (const name of ['day', 'dusk', 'night']) {
  const f = ['a', 'b'].map((k) => `out/same-${world}-${size}-${name}-${k}.png`);
  try { execFileSync('out/cs', [`out/same-${world}-${size}-${name}.png`, '--columns', '2', '--tile', '804', ...f]); } catch { /* only the sheet is missing */ }
}
process.exit(0);
