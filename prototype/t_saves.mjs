/* Real saves of the worlds, for u_sync.mjs: every kind of thing is made through the world's own code, then nobody touches the glass for a while.
   What differs between the two texts walks or grows by itself; everything else is what the child made.
   Run:  PAGE=out/w-garden.html node t_saves.mjs garden      -> out/saves-garden.json { a, b } and the list of paths that moved */
import { writeFileSync } from 'node:fs';
import { open } from './kit_test.mjs';
const w = process.argv[2] || 'garden', key = `world-${w}-v1`, T = await open({ world: w, name: 'saves', size: '834x1194' });
const read = async () => { await T.ev('dispatchEvent(new Event("pagehide"));0'); await T.z(60); return JSON.parse(await T.ev(`localStorage.getItem('${key}')`)); };
const d0 = await T.d();
await T.ev(`(()=>{const k=G.kit,blob=(c,q)=>k.artFrom([Array.from({length:41},(_,i)=>{const a=i/40*6.2832,r=.5+.14*Math.sin(a*q);return [Math.sin(a)*r,Math.cos(a)*r]})],{base:c});
  let n=0;for(const kind of ${JSON.stringify(d0.kinds)}){try{k.add(kind,{parts:{body:blob(['#ff9ed2','#ffd23d','#9adfff','#8fdc8a'][n%4],2+n%4)},data:window.DATA9&&DATA9[kind]||{}});n++}catch(e){S.push('add '+kind+' '+e.message)}}})();0`);
await T.z(1500);
if (d0.stage === 'draw') { try { await T.make(null); } catch (e) { console.log('  make:', e.message); } }
for (const k of d0.kinds) { try { if ((await T.d()).stage === 'chosen') await T.act('chosen'); await T.make(k); } catch (e) { console.log('  make', k, e.message); } }
// what is stored beside the drawings: stamps, a face, pulls, a changed thing and one in the bin, a card
await T.ev(`(()=>{const k=G.kit;k.mode(null);k.choose(null);const f=k.things.filter(t=>t.kind==='friend'&&t.data.out)[0];if(f){f.data.stamps=[{id:'s1',x:.1,y:.2,r:0},{id:'s2',all:7,x:0,y:.1}];f.data.looks={eye:[.1,.3],mouth:[.1,.1]}}
  const tr=k.things.find(t=>t.kind==='tree');if(tr){tr.data.log=[[.1,.4,.2,0,.3]];k.remake(tr)}const c=k.things.find(t=>t.kind==='cloth');if(c)c.data.fixed=1;k.remove(k.things[k.things.length-1])})();0`); await T.z(500);
try { await T.act('camera'); await T.until(async () => (await T.d()).over, 4000); await T.z(700); const r = await T.ev(`(()=>{const b=[...document.querySelectorAll('button')].filter(b=>b.offsetWidth&&/Done/.test(b.getAttribute('aria-label')||'')).pop().getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`); await T.tap(...r); await T.until(async () => (await T.d()).cards > 0, 5000); } catch (e) { console.log('  card:', e.message); }
await T.z(2500); const a = await read(); await T.z(9000); const b = await read();
const diff = (x, y, p, out) => { if (JSON.stringify(x) === JSON.stringify(y)) return out; if (x && y && typeof x === 'object' && typeof y === 'object') { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) diff(x[k], y[k], [...p, Array.isArray(x) ? '#' : k], out); } else out.add(p.join('.')); return out; };
const paths = (x, p, out) => { if (x && typeof x === 'object') for (const k in x) paths(x[k], [...p, Array.isArray(x) || /^t[a-z0-9]{8,}$/.test(k) ? '#' : k], out); else out.add(p.join('.')); return out; };
console.log(w, 'cards', a.cards.length, 'bin', a.bin.length, 'things', a.things.map((t) => t.kind).join(), 'bytes', JSON.stringify(a).length); const moved = [...diff(a, b, [], new Set())]; console.log('MOVED BY ITSELF:', moved.join('  ')); T.ok('nothing but places and clocks moves by itself', moved.every((q) => ['at', 'used', 'things.#.x', 'things.#.z'].includes(q))); console.log('ALL PATHS:', [...paths(b, [], new Set())].map((q) => q.replace(/(#\.)+#/g, '##')).filter((q, i, l) => l.indexOf(q) === i).join('  '));
writeFileSync(`out/saves-${w}.json`, JSON.stringify({ a, b })); console.log('ills', JSON.stringify(await T.errors()).slice(0, 500)); await T.end(); process.exit(0);
