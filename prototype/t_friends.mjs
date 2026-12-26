// The picked friends of the wild land, traced shakily and painted by a child, close up: who was drawn completely, who only half, and with other parts put on later.
// node t_friends.mjs <drawn|half|parts|keep> [size] [ids]
import { open } from './kit_test.mjs';
import { HANDS } from './t_wild_real.mjs';
import { execFileSync } from 'node:child_process';
const { FRIENDS, STYLES } = await import('./wild-want.js');
const [how = 'drawn', size = '1194x834', ids] = process.argv.slice(2),
  T = await open({ world: 'wild', size, name: 'friend-' + how }),
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  list = ids ? ids.split(',') : Object.keys(FRIENDS),
  shots = [];
/** A friend as the paper and the table make it, without waiting for the egg. */
const born = (id, strokes) =>
  T.ev(`(()=>{const k=G.kit,K=WILD9.friend,S=${JSON.stringify(strokes)},want='${id}';k.things.slice().forEach(t=>k.remove(t));
    const e=k.add('friend',{parts:{},data:{want,[/uni|peg/.test(want)?'uni':'dino']:1},x:0,z:.6}),job={kind:'friend',id:e.id,part:'body',fresh:1},P=K.parts.body;
    const a=k.artFrom(S,{base:P.base,tidy:.12,mend:(s)=>P.mend(s,job,k),neat:(p,q,f)=>P.neat(p,q,f,job,k)});
    const g=a.tex.getContext('2d');g.lineCap='round';g.lineWidth=26;g.strokeStyle='#e8408a';g.beginPath();for(let i=0;i<9;i++)g.lineTo(i%2?300:190,215+i*16);g.stroke();
    e.art=e.parts.body=a;K.made(e,job,k);
    const parts={...e.parts},data={...e.data,out:1};k.remove(e);return k.add('friend',{parts,data,x:0,z:.6}).id})()`);
/** A part drawn along its dots and painted, as the paper makes it. */
const grow = (part, style, colour) =>
  T.ev(`(()=>{const k=G.kit,t=k.things[0],K=WILD9.friend,P=K.parts['${part}'],job={kind:'friend',id:t.id,part:'${part}',fresh:1,data:{want:'${style}'}},L=WILD9.dotsOf(job,k),
    S=L.map(l=>[...l,l[0]].map(([x,y],i)=>[x+.012*Math.sin(i*1.3),y+.012*Math.cos(i*1.1)]));
    const a=k.artFrom(S,{base:'${colour}',tidy:.12,mend:(s)=>P.mend(s,job,k),neat:(p,q,f)=>P.neat(p,q,f,job,k)}),b=k.body(t);
    t.parts['${part}']=a;b.change('${part}',a);K.made(t,job,k);return Object.keys(t.parts).join()})()`);
const near = async (name) => {
  await T.ev(`(()=>{const t=G.kit.things[0];G.kit.state.dress={id:t.id,part:null};G.kit.mode('parts');return 0})()`);
  await wait(1500);
  shots.push(await T.pic(name));
  await T.ev(`G.kit.mode('play');0`);
  await wait(500);
};
const sheet = (name, cols) => {
  const png = shots.splice(0).map((f) => (execFileSync('sips', ['-s', 'format', 'png', f, '--out', f.replace('.jpg', '.png')]), f.replace('.jpg', '.png')));
  execFileSync('out/cs', [`out/friends-${name}-${size}.png`, '--columns', String(cols), '--tile', '480', ...png]);
  console.log('  sheet', `out/friends-${name}-${size}.png`);
};
for (let i = 0; i < 6 && (await T.d()).stage !== 'play'; i++) (await T.act((await T.has('back')) ? 'back' : 'done').catch(() => {})), await wait(400);
if (how === 'drawn' || how === 'half') {
  for (const id of list) {
    await born(id, how === 'drawn' ? HANDS.shaky(FRIENDS[id]) : HANDS.half(FRIENDS[id]));
    await near(id);
  }
  sheet(how, 4);
} else if (how === 'parts') {
  const C = { horn: '#ff5fa2', spikes: '#3fbf86', wings: '#57b8ff', mane: '#ff8a3d', tail: '#7a4fd0' };
  for (const id of list) {
    await born(id, HANDS.shaky(FRIENDS[id]));
    let n = list.indexOf(id);
    for (const [k, c] of Object.entries(C)) await grow(k, Object.keys(STYLES[k])[n++ % 3], c);
    await near(id);
  }
  sheet('parts', 4);
}
await T.clean();
await T.end();
