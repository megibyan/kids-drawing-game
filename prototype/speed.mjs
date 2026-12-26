/* How fast is it? (check L-6 of docs/design/level-up.md). Always through ../../quiet.sh or on an idle Mac, or the numbers mean nothing.
   node speed.mjs start <world|new> [page] [slow]    opens it twice in a new profile: first launch (no shader and no code is kept yet), later launch
   node speed.mjs change [page] [slow]               every change between two worlds, second round
   node speed.mjs picture <empty|full> [page] [slow] [look]   script, draw calls and triangles of one picture of Christmas
   node speed.mjs door <from> [page] [slow] [pause|ready]     the three changes from one world by a tap in the door, each the first time; BACK=1: and back again
   page: play.html (default) or another copy, e.g. out/base/play.html. slow: how many times slower the processor is made (default 4). */
import { open9, z } from './speed-chrome.mjs';
import { readFileSync } from 'node:fs';
const [, , mode, ...A] = process.argv, seeds = JSON.parse(readFileSync('saves-real.json', 'utf8'));
const W = ['xmas', 'garden', 'wild', 'dress'], row = (n, o) => console.log(n.padEnd(26), JSON.stringify(o));
if (mode === 'start') {
  const [world, page = 'play.html', slow = 4] = A, B = await open9({ slow: +slow });
  // a page of the same origin without the game puts the saves there first
  await B.go('out/seed.html'); await B.ev(`localStorage.clear();0`); if (world !== 'new') await B.ev(`localStorage.setItem('world-last','${world}');0`);
  if (process.env.FULL && world === 'xmas') await B.ev(SAVE()); else if (process.env.FULL && seeds[world]) await B.ev(`localStorage.setItem('world-${world}-v1',${JSON.stringify(JSON.stringify(seeds[world]))});0`);
  const keep = await B.ev('JSON.stringify(localStorage)');
  for (const n of ['first launch', 'later launch', 'later launch']) { await B.go('out/seed.html'); await B.ev(`{localStorage.clear();const o=JSON.parse(${JSON.stringify(keep)});for(const k in o)localStorage.setItem(k,o[k])};0`); await z(300); await B.go(page + (world === 'new' ? '?first' : '')); await B.until('PROBE.t.whole!==undefined', 40000); await z(200); row(`${world} ${n}`, await B.ev('PROBE.say()')); if (n === 'first launch') { await B.again(); } }
  row('errors', await B.ev('S')); await B.end();
} else if (mode === 'change') {
  const [page = 'play.html', slow = 4, only] = A, B = await open9({ slow: +slow }); await B.go('out/seed.html'); await B.ev(`localStorage.clear();localStorage.setItem('world-last','xmas');0`); if (process.env.FULL) await B.ev(SAVE() + ';' + W.slice(1).map((w) => `localStorage.setItem('world-${w}-v1',${JSON.stringify(JSON.stringify(seeds[w]))})`).join(';') + ';0');
  await B.go(page); await B.until('PROBE.t.whole!==undefined', 40000); const sum = {};
  const trip = only ? only.split(',') : ['garden', 'wild', 'dress', 'xmas', 'wild', 'garden', 'dress', 'garden', 'xmas', 'dress', 'wild', 'xmas']; let at = 'xmas';
  for (const w of trip) { await z(+process.env.REST || 1500); await B.ev(`PROBE.want='${w}';PROBE.reset();(()=>{const a=performance.now();G.go('${w}');PROBE.call=Math.round(performance.now()-a)})();0`); await B.until('PROBE.t.whole!==undefined', 30000); const r = await B.ev('({call:PROBE.call,...PROBE.say()})'); row(`${at} -> ${w}`, r); for (const k in r) sum[k] = (sum[k] || 0) + r[k]; at = w; }
  for (const k in sum) sum[k] = Math.round(sum[k] / trip.length); row('mean', sum); row('errors', await B.ev('S')); await B.end();
} else if (mode === 'door') {
  // the way of a child: a tap on the picture in the door. answer: the first frame after the tap is on the glass; seen: the new world is on it; touch: it takes a line; whole
  const [from = 'xmas', page = 'play.html', slow = 4, pause = 800] = A, B = await open9({ slow: +slow }), others = W.filter((w) => w !== from);
  const mid = (q) => B.ev(`(()=>{const b=document.querySelector('${q}');if(!b)return null;const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`), tap = async (q) => { const [x, y] = await mid(q); for (const type of ['mousePressed', 'mouseReleased']) await B.s('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount: 1 }); };
  const go = async (w) => { for (let i = 0; i < 4 && !(await B.ev('!!document.querySelector(".dr")')); i++) { await tap('[data-act=door],[data-act=places]').catch(() => 0); await z(500); } await z(700);
    await B.ev(`PROBE.want='${w}';addEventListener('pointerup',(e)=>{const t=e.timeStamp;PROBE.reset();PROBE.zero=t;PROBE.answer=0;requestAnimationFrame(()=>{const c=new MessageChannel();c.port1.onmessage=()=>{PROBE.answer=Math.round(performance.now()-t)};c.port2.postMessage(0)})},{capture:true,once:true});0`);
    await tap(`[data-world=${w}]`); await z(150); await B.until('PROBE.t.whole!==undefined&&!document.querySelector(".dr")', 30000); const r = await B.ev('({answer:PROBE.answer,...PROBE.say()})'); return { answer: r.answer, seen: r.screen, touch: r.touch, ready: r.ready, whole: r.whole, gap: r.gap, programs: r.programs }; };
  for (const w of others) { await B.go('out/seed.html'); await B.ev(`localStorage.clear();localStorage.setItem('world-last','${from}');0`); if (process.env.FULL) await B.ev(SAVE() + ';' + W.slice(1).map((q) => `localStorage.setItem('world-${q}-v1',${JSON.stringify(JSON.stringify(seeds[q]))})`).join(';') + ';0');
    await B.go(page); await B.until('PROBE.t.whole!==undefined', 40000); if (pause === 'ready') await B.until('G.resters.length>=3&&G.resters.every(e=>e.whole)', 40000); else await z(+pause);
    row(`${from} -> ${w} first`, await go(w)); if (process.env.BACK) { await z(900); row(`${w} -> ${from} back`, await go(from)); } }
  row('errors', await B.ev('S')); await B.end();
} else if (mode === 'picture') {
  const [what = 'full', page = 'play.html', slow = 4, look = 'room'] = A, B = await open9({ slow: 1, dpr: 2 }); await B.go('out/seed.html'); await B.ev(`localStorage.clear();localStorage.setItem('world-last','xmas');0`); await B.ev(SAVE(what, look));
  await B.go(page); await B.until('PROBE.t.whole!==undefined', 40000); await z(6000); await B.slow(+slow); await z(500); row(`${look} ${what} x${slow}`, await B.ev('PROBE.count(4000)')); await B.slow(1); if (process.env.SHOT) await B.shot(process.env.SHOT); row('errors', await B.ev('S')); await B.end();
}
/** A Christmas save as a busy child makes it: 24 toys and a star, three light strings, painted and snowy, two more trees, two presents, two toys on a walk. */
function SAVE(what = 'full', look = 'room') {
  return `(()=>{const full=${what === 'full'},T=Math.PI*2,c=(n,f)=>{const e=document.createElement('canvas');e.width=e.height=n;f(e.getContext('2d'),n);return e.toDataURL('image/jpeg',.85)};
 const ring=(f)=>Array.from({length:60},(_,i)=>{const a=i/60*T,r=f(a);return [+(Math.cos(a)*r).toFixed(3),+(Math.sin(a)*r).toFixed(3)]}),forms=[a=>.9,a=>.72+.25*Math.cos(5*a),a=>.8+.15*Math.sin(3*a),a=>.7+.2*Math.cos(2*a),a=>.85+.08*Math.sin(9*a),a=>.75+.2*Math.cos(4*a)],cols=['#ff4d5e','#ffc42e','#2fb867','#2f8df5','#9a5cf0','#ff8a3d'],fins=['glass','metal','glitter','wood','felt','glass'];
 const own=Array.from({length:12},(_,i)=>({id:'o'+i,name:'Toy '+(i+1),out:false,points:ring(forms[i%6]),topper:false,finish:fins[(i*5+1)%6],tex:c(256,(x)=>{x.fillStyle=cols[i%6];x.fillRect(0,0,256,256);x.fillStyle=cols[(i+2)%6];for(let k=0;k<7;k++){x.beginPath();x.arc(40+k*31,60+(k*67)%150,16,0,T);x.fill()}})}));own.push({id:'top',name:'Star',out:false,points:ring(a=>.62+.34*Math.cos(5*a)),topper:true,finish:'metal',tex:c(256,(x)=>{x.fillStyle='#ffd23d';x.fillRect(0,0,256,256)})});
 const hang=(n,s)=>Array.from({length:n},(_,i)=>({id:'o'+(i+s)%12,u:+(.08+.72*((i*.618)%1)).toFixed(3),a:+(i*2.4).toFixed(3),s:.8})),line=(u0,p)=>({pal:p,by:1,pts:Array.from({length:70},(_,i)=>[+(u0+.22*i/70).toFixed(3),+(i/70*T*1.6).toFixed(3)])}),world=[[0,4.4],[.35,3.4],[.8,2.4],[1.3,1.3],[1.7,.5],[0,.45],[-1.7,.5],[-1.3,1.3],[-.8,2.4],[-.35,3.4],[0,4.4]];
 const tree=(n,s,k)=>({world,bin:[],form:null,cover:{d:1,leaf:null},rot:0,painted:k?[[.3,1.4,'#ff7dbb',.34,1],[.5,1.9,'#7ec8ff',.34,1]]:[],snowed:k?[[.4,1.2,2,.5],[.2,2,2,.5]]:[],hung:[...hang(n,s),...(k&&n?[{id:'top',u:1,a:0,s:1}]:[])],strings:k?Array.from({length:k},(_,i)=>line(.08+.26*i,i)):[]});
 const paper=c(384,(x)=>{x.fillStyle='#e5404c';x.fillRect(0,0,384,384);x.fillStyle='#fff';for(let i=0;i<20;i++)x.fillRect((i*83)%384,(i*47)%384,22,22)});
 const d={gifts:full?[{id:1,ribbon:'#ffd23d',shape:'box',toyId:'o1',paper},{id:2,ribbon:'#fff',shape:'round',toyId:'o2',paper}]:[],cards:[],walk:full?['o3','o5']:[],worn:[null,null,null],look:'${look}',tidy:.12,guide:true,sound:false,tNow:.42,times:{room:.42,night:.1,ice:.5,felt:1},lamp:1,booms:[],fall:true,flies:[],notes:{pals:full?3:0},used:60,own,keptS:full?[tree(6,0,1),tree(6,5,1)]:[],cur:tree(full?24:0,0,full?3:0),trash:[],flakes:[],lines:[]};
 localStorage.setItem('grow-tree-v1',JSON.stringify(d));return JSON.stringify(d).length})()`;
}
process.exit(0);
