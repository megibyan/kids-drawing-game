// The awkward moments of the own play. node t_play2.mjs <fingers|close|turn|gone> <size>
import { open } from './kit_test.mjs';
const [what = 'fingers', size = '834x1194'] = process.argv.slice(2),
  T = await open({ world: 'dress', size, hash: 'en', name: 'play2' + what }),
  { z } = T,
  stage = () => T.ev('G.kit.stage'),
  pos = () => T.ev(`(()=>{const f=innerWidth/G.kit.W;return G.kit.things.map(t=>{const p=G.kit.body(t).root.position,q=G.kit.px(p.clone().setY(p.y+.5));return {id:t.id,k:t.kind,x:q[0]*f,y:q[1]*f,wx:p.x,wz:p.z,at:[t.x,t.z],home:t.data.home||null,m:t.data.move,face:t.data.face,vis:G.kit.body(t).root.visible}})})()`);
await z(900);
await T.act('kid-c');
await z(300);
if (await T.has('back')) await T.act('back');
await T.ev(`(()=>{const k=G.kit;k.choose(null);k.tray(null);k.say()})()`);
// a round friend, made without the drawing table
await T.ev(`(()=>{const k=G.kit,l=[Array.from({length:40},(_,i)=>[Math.cos(i/39*6.283)*.6,Math.sin(i/39*6.283)*.6])],a=k.artFrom(l.map(q=>({p:q,c:'#e8408a',w:.05})).map(q=>q.p),{tidy:.5});k.add('piece',{art:a,data:{face:1,move:'walk'}})})()`).catch((e) => console.log('add', e.message));
await z(1200);
let P = await pos();
T.ok('child and friend: ' + JSON.stringify(P.map((p) => [p.k, p.face, p.m])), P.length === 2);
const home = P.map((p) => p.at);
await T.act('plays');
await T.act('story-voyage');
await z(700);
await T.act('scene-0');
await z(2500);
if (what === 'fingers') {
  P = await pos();
  const f = P.find((p) => p.k === 'piece'),
    c = P.find((p) => p.k === 'child');
  await T.tap(f.x, f.y);
  await z(700);
  T.ok('a tap on the friend opens its tools: ' + (await stage()), (await T.has('move')) && (await T.has('face')));
  await T.act('move');
  await z(300);
  await T.pic('moves');
  await T.act('move-fly');
  await z(300);
  await T.act('close-tray');
  await z(900);
  T.ok('it flies, and the scene goes on: ' + (await stage()), (await pos()).find((p) => p.k === 'piece').m === 'fly' && (await stage()) === 'scene');
  await T.act('rec');
  await z(700);
  P = await pos();
  const two = P.map((p) => [p.x, p.y]),
    go = (type, k) => T.s('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : two.map((p, i) => ({ x: p[0] + (i ? -1 : 1) * k, y: p[1] - k * 0.1, id: i + 1, force: 1 })) });
  await T.s('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await go('touchStart', 0);
  for (let i = 1; i <= 16; i++) {
    await go('touchMove', i * (T.W * 0.012));
    await z(45);
  }
  await z(500);
  const Q = await pos();
  await go('touchEnd', 0);
  T.ok('both follow, each its own finger: ' + JSON.stringify(P.map((p, i) => [p.wx, Q[i].wx].map((v) => +v.toFixed(2)))), P.every((p, i) => Math.abs(Q[i].wx - p.wx) > 0.08));
  await T.act('rec-stop');
  await z(900);
  const w = await T.ev(`(()=>{const s=G.kit.state.plays[0].scenes[0];return [new Set(s.tr.map(e=>e[1])).size,s.len]})()`);
  T.ok('both ways are kept: ' + w, w[0] === 2);
}
if (what === 'close') {
  await T.act('rec');
  await z(900);
  await T.reopen();
  await z(1500);
  P = await pos();
  T.ok('opened again: at home and playing: ' + (await stage()) + JSON.stringify(P.map((p) => p.at)), (await stage()) === 'play' && P.every((p) => !p.home) && P.every((p, i) => Math.hypot(p.at[0] - home[i][0], p.at[1] - home[i][1]) < 0.06));
  T.ok('the begun play waits on the shelf', (await T.ev('G.kit.state.plays.length')) === 1);
  await T.act('plays');
  await z(400);
  await T.act('play-' + (await T.ev('G.kit.state.plays[0].id')));
  await z(600);
  T.ok('and goes on', (await stage()) === 'studio');
}
if (what === 'turn') {
  await T.act('rec');
  await z(1500);
  await T.turn();
  await z(1800);
  T.ok('turned while playing: the scene is kept: ' + (await stage()), (await stage()) === 'studio' && (await T.ev('G.kit.state.plays[0].scenes[0].len')) > 1);
  await T.act('premiere');
  await z(2200);
  await T.turn();
  await z(2500);
  T.ok('turned in the premiere: it goes on: ' + (await stage()), (await stage()) === 'premiere');
  await T.pic('turned');
}
if (what === 'gone') {
  await T.act('rec');
  await z(1500);
  await T.act('rec-stop');
  await z(700);
  await T.ev(`G.kit.remove(G.kit.things.find(t=>t.kind==='piece'))`);
  await z(300);
  await T.act('premiere');
  await z(9000);
  T.ok('the premiere runs without the friend: ' + (await stage()), (await stage()) === 'premiere');
  await T.act('stop');
  await z(400);
  await T.act('stop');
  await z(900);
  P = await pos();
  T.ok('home again', (await stage()) === 'play' && P.length === 1 && P[0].vis && !P[0].home);
}
if (what === 'late') {
  // whoever is made after a scene waits outside while it is shown; a play that was damaged does not close the shelf
  await T.act('rec');
  await z(1500);
  await T.act('rec-stop');
  await z(700);
  const id = await T.ev(`G.kit.add('child',{x:.5,z:.2,data:{k:'d'}}).id`);
  await z(500);
  await T.act('premiere');
  await T.until('G.kit.place.open>.6', 6000);
  await z(600);
  T.ok('made later: not in the old scene', (await pos()).find((p) => p.id === id).vis === false);
  await T.act('stop');
  await z(400);
  T.ok('afterwards everybody is there', (await pos()).every((p) => p.vis));
  await T.act('stop');
  await z(400);
  await T.ev(`G.kit.state.plays.unshift(null,{id:'x'},{id:'y',story:'?',scenes:[{len:3,set:'moon'},{},{}]});G.kit.save()`);
  await T.reopen();
  await z(1500);
  await T.act('plays');
  await z(400);
  T.ok('the damaged ones are mended or left out: ' + (await T.ev('G.kit.state.plays.map(p=>p.id)')), (await T.ev('G.kit.state.plays.length')) === 2);
  await T.act('play-y');
  await z(400);
  T.ok('and open', (await stage()) === 'studio' && (await T.has('scene-0')));
}
if (what === 'wide') {
  // opened across, closed upright: everybody stands inside and in the same share of the room
  await T.turn();
  await z(1500);
  const a = await pos();
  await T.act('stop');
  await z(300);
  await T.act('stop');
  await z(700);
  P = await pos();
  T.ok('home in the other format: ' + JSON.stringify([home, P.map((p) => p.at)]), P.every((p, i) => Math.abs(p.at[0]) <= 2.3 && !p.home) && a.length === 2);
}
await T.clean();
await T.end();
process.exit(0);
