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
if (how === 'tex') {
  await born(list[0], HANDS.shaky(FRIENDS[list[0]]));
  const { writeFileSync } = await import('node:fs');
  writeFileSync('out/z-tex.png', Buffer.from((await T.ev(`G.kit.things[0].art.tex.toDataURL()`)).split(',')[1], 'base64'));
  await T.ev(`(()=>{const t=G.kit.things[0];G.kit.state.dress={id:t.id,part:null};G.kit.mode('parts');return 0})()`);
  await wait(1500);
  const F = 'G.kit.body(G.kit.things[0]).friend';
  console.log(await T.ev(`(()=>{const c=${F},u=c.mesh.material.userData;const l=[];c.object.traverse(o=>o.isMesh&&l.push([o.name,o.visible,o.geometry.attributes.position.count,o.material.color&&o.material.color.getHexString()]));return JSON.stringify({look:u.look,mark:u.mark,parts:c.parts.map(p=>[p.type,p.box]),l})})()`));
  await T.pic('all');
  await T.ev(`${F}.object.traverse(o=>{if(o.isMesh&&o!==${F}.mesh)o.visible=false});0`);
  await T.pic('skin only');
  await T.ev(`(()=>{const m=${F}.mesh.material;m.map=null;m.needsUpdate=true;return 0})()`);
  await wait(400);
  await T.pic('without painting');
}
if (how === 'keep') {
  // everything is seen exactly once, and the last choice of the child counts
  const see = () =>
      T.ev(`(()=>{const t=G.kit.things[0],c=G.kit.body(t).friend,w=c.wears();return {parts:[...new Set(c.parts.map(p=>p.type))].sort().join(),tail:w.tail,mane:w.mane,animal:c.plan.animal?c.plan.animal.id:null,look:JSON.stringify(t.data.look||{}),n:c.mesh.geometry.attributes.position.count}})()`),
    is = (name, q, want) => T.ok(name + ' ' + JSON.stringify(q), Object.entries(want).every(([k, v]) => q[k] === v)),
    look = (l) => T.ev(`(()=>{const t=G.kit.things[0],b=G.kit.body(t);G.kit.choose(t);return 0})()`).then(async () => {
      await T.act('look');
      await wait(200);
      for (const a of l) {
        for (let i = 0; i < 5 && !(await T.has(a)); i++) await T.act('look-more');
        await T.act(a);
        await wait(150);
      }
    }),
    out = async () => {
      for (let i = 0; i < 3 && (await T.has('close-tray')); i++) await T.act('close-tray');
      await T.ev(`G.kit.choose(null);0`);
      await wait(200);
    },
    off = async (k) => {
      await T.ev(`(()=>{const t=G.kit.things[0];G.kit.state.dress={id:t.id,part:'${k}'};G.kit.mode('parts');return 0})()`);
      await T.act('part-off');
      await wait(200);
      await T.ev(`G.kit.mode('play');0`);
    };
  const NONE = 7;
  await born('unicorn', HANDS.shaky(FRIENDS.unicorn));
  await wait(400);
  is('all drawn: horn, mane and tail of the child', await see(), { parts: 'horn,mane,tail', tail: NONE, mane: 0, animal: 'unicorn' });
  await look(['look-tail', 'look-tail-1']);
  is('another tail out of the look row stands in its place', await see(), { parts: 'horn,mane', tail: 1, mane: 0 });
  await out();
  await grow('tail', 'arrow', '#7a4fd0');
  is('a tail drawn after that is seen again', await see(), { parts: 'horn,mane,tail', tail: NONE, look: '{}' });
  await look(['look-mane', 'look-mane-2']);
  is('a lion mane', await see(), { parts: 'horn,tail', mane: 2 });
  await T.act('close-tray');
  for (let i = 0; i < 5 && !(await T.has('look-undo')); i++) await T.act('look-more');
  await T.act('look-undo');
  await wait(200);
  is('the way back brings the drawn one', await see(), { parts: 'horn,mane,tail', mane: 0 });
  for (let i = 0; i < 5 && !(await T.has('look-dice')); i++) await T.act('look-more');
  await T.act('look-dice');
  await wait(200);
  is('the dice leaves what was drawn', await see(), { parts: 'horn,mane,tail', tail: NONE, mane: 0 });
  await out();
  const before = await see();
  await T.reopen();
  await wait(900);
  is('the same after reopening', await see(), before);
  await off('horn');
  const bare = await see();
  is('the horn taken off: none grows instead', bare, { parts: 'mane,tail' });
  await off('tail');
  is('the tail taken off', await see(), { parts: 'mane', tail: NONE });
  await T.reopen();
  await wait(900);
  is('and off it stays', await see(), { parts: 'mane', tail: NONE });
  await born('unicorn', HANDS.half(FRIENDS.unicorn));
  await wait(400);
  const half = await see();
  is('only half of the body drawn: the body has the rest', half, { parts: '', tail: 4, mane: 1 });
  await T.ev(`(()=>{const t=G.kit.things[0],b=G.kit.body(t);G.kit.recolour(t,'mane');return 0})()`);
  await wait(500);
  await T.act('col-2');
  await T.act('fill');
  await wait(300);
  await T.act('done');
  await wait(500);
  is('a mane painted later is the one of the child', await see(), { parts: 'mane', tail: 4, mane: 0 });
  await born('longneck', HANDS.shaky(FRIENDS.longneck));
  await grow('tail', 'horse', '#7a4fd0');
  is('a drawn tail instead of its own', await see(), { parts: 'tail', tail: NONE });
  await off('tail');
  is('without it its own comes again', await see(), { parts: '', tail: 8 });
  await born('dragon', [Array.from({ length: 30 }, (_, i) => [Math.sin((i / 29) * 6.283) * 0.62, Math.cos((i / 29) * 6.283) * 0.62])]);
  is('an own idea stays as it was drawn', await see(), { animal: null, parts: 'wings' });
  await born('threehorn', HANDS.shaky(FRIENDS.threehorn));
  await T.ev(`(()=>{const k=G.kit,t=k.things[0],{want,pieces,own,...data}=t.data,parts={...t.parts};k.remove(t);k.add('friend',{parts,data,x:0,z:.6});return 0})()`);
  is('a save without a picked friend', await see(), { animal: null, parts: 'horn' });
}
await T.clean();
await T.end();
