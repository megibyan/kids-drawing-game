// The new tools of the wild land with a real finger: rubbing and carrying, moving eyes and mouth, the child's own stamp.   node t_wild_tools.mjs <size>
import { open } from './kit_test.mjs';
import { DINO } from './t_wild_shapes.mjs';
const size = process.argv[2] || '402x874',
  T = await open({ world: 'wild', size, name: 'tools' }),
  z = T.z,
  K = () => T.ev('G.kit.W/innerWidth'),
  thing = async () => (await T.d()).things.find((t) => t.parts.includes('body')),
  // where a place of the drawing is on the glass
  place = (what) =>
    T.ev(`(()=>{const k=G.kit,b=k.body(k.things.find(t=>t.art)),c=b.friend,f=c.face()[${JSON.stringify(what)}]||${JSON.stringify(Array.isArray(what) ? what : null)};
    let best=null,bd=9;for(let y=0;y<k.H;y+=6)for(let x=0;x<k.W;x+=6){const q=c.flat(k.ray([x,y]));if(!q)continue;const d=Math.hypot(q[0]-f[0],q[1]-f[1]);if(d<bd){bd=d;best=[x,y]}}const K=innerWidth/k.W;return best.map(v=>v*K)})()`),
  line = (a, b, n = 12) => Array.from({ length: n }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / (n - 1), a[1] + ((b[1] - a[1]) * i) / (n - 1)]);
try {
  await z(700);
  await T.act('done');
  await T.until(async () => (await T.d()).stage === 'draw');
  await T.draw(DINO);
  await T.act('ready');
  await T.until(async () => (await T.d()).part === 'body' && (await T.d()).stage === 'paint');
  await z(700);
  await T.act('fill');
  await T.tap(...(await T.d()).paper);
  await T.act('done');
  T.ok('hatched', await T.until('!!G.kit.things[0].data.out', 9000));
  await T.until(`WILD9.X.friends()[0].speed<.02`, 6000);
  await z(1500);

  // ---- rubbing and carrying
  await T.ev(
    `(()=>{const c=WILD9.X.friends()[0],w=c.wish;window.W8={};c.wish=(n,g)=>{W8[n]=(W8[n]||0)+1;return w(n,g)};window.HELD8=0;const b=G.kit.body(G.kit.things[0]),h=b.held;
b.held=(o)=>{if(o)HELD8++;h(o)}})();0`,
  );
  let t = await thing();
  const rub = [];
  for (let i = 0; i < 40; i++) rub.push([t.x + 24 * Math.sin(i * 0.7), t.y + 3 * Math.cos(i)]);
  await T.drag(rub, 22);
  let w = await T.ev('W8');
  T.ok(`rubbing on the friend strokes it (${w.stroke || 0} times), nothing is carried`, w.stroke >= 6 && !(await T.ev('HELD8')));
  T.ok('rubbing opens no tools', (await T.d()).stage === 'play');
  await T.pic('rub');
  t = await thing();
  await T.drag(line([t.x, t.y], [t.x + 34, t.y + 2], 6), 20);
  T.ok('one short stroke opens no tools and carries nothing', (await T.d()).stage === 'play' && !(await T.ev('HELD8')));
  await z(900);
  t = await thing();
  const x0 = await T.ev('WILD9.X.friends()[0].x'),
    to = t.x > T.W / 2 ? -1 : 1;
  await T.drag(line([t.x, t.y], [t.x + to * T.W * 0.38, t.y + 10], 22), 20);
  T.ok('a clear drag away carries it', (await T.ev('HELD8')) === 1);
  await z(500);
  const moved = Math.abs((await T.ev('WILD9.X.friends()[0].x')) - x0);
  T.ok('it stands where it was let go: ' + moved.toFixed(2), moved > 0.5);
  await z(1200);

  // ---- eyes and mouth
  for (let i = 0; i < 5 && (await T.d()).stage !== 'chosen'; i++) {
    t = await thing();
    await T.tap(t.x, t.y);
    await z(400);
  }
  await T.pic('chosen');
  await T.act('face');
  await z(1200);
  await T.pic('face');
  const f0 = await T.ev('WILD9.X.friends()[0].face()'),
    e = await place('eye'),
    e2 = await place([f0.eye[0] - 0.05, f0.eye[1] - 0.28]);
  await T.drag(line(e, e2), 25);
  const f1 = await T.ev('WILD9.X.friends()[0].face()');
  T.ok(`the eyes follow the finger: ${JSON.stringify(f0.eye)} -> ${JSON.stringify(f1.eye)}`, Math.hypot(f1.eye[0] - f0.eye[0], f1.eye[1] - f0.eye[1]) > 0.12);
  if (f1.mouth) {
    const m = await place('mouth'),
      m2 = await place([f1.mouth[0] - 0.3, f1.mouth[1] - 0.3]);
    await T.drag(line(m, m2), 25);
    const f2 = await T.ev('WILD9.X.friends()[0].face()');
    T.ok(
      `the mouth follows the finger: ${JSON.stringify(f1.mouth)} -> ${JSON.stringify(f2.mouth)}`,
      Math.hypot(f2.mouth[0] - f1.mouth[0], f2.mouth[1] - f1.mouth[1]) > 0.08,
    );
  }
  await z(300);
  await T.pic('face-moved');
  const kept = await T.ev('JSON.stringify(G.kit.things[0].data.looks)');
  await T.act('close-done');
  await z(900);

  // ---- the stamp
  await T.act('stamp');
  await T.until(async () => (await T.d()).stage === 'draw');
  await z(400);
  await T.pic('stamp-draw');
  await T.draw(
    Array.from({ length: 11 }, (_, i) => [
      Math.cos(Math.PI / 2 + (i * Math.PI) / 5) * (i % 2 ? 0.3 : 0.7),
      Math.sin(Math.PI / 2 + (i * Math.PI) / 5) * (i % 2 ? 0.3 : 0.7),
    ]),
  );
  await T.act('ready');
  await T.until(async () => (await T.d()).stage === 'paint');
  await z(700);
  await T.act('done');
  await z(1200);
  await T.pic('stamp-first');
  const s0 = await T.ev('G.kit.things[0].data.stamps.length');
  await T.tap(...(await place([-0.35, 0.1])));
  T.ok('a tap presses a stamp', (await T.ev('G.kit.things[0].data.stamps.length')) === s0 + 1);
  await T.act('stamp-all');
  await z(1500);
  await T.pic('stamp-all');
  await T.act('stamp-undo');
  T.ok('the last one can be taken back', (await T.ev('G.kit.things[0].data.stamps.length')) === s0 + 1);
  await T.act('stamp-all');
  await z(300);
  await T.act('close-done');
  await z(1200);
  await T.pic('after');
  await T.z(1200);
  await T.reopen();
  await z(1500);
  T.ok(
    'eyes, mouth and stamps are there again after reopening',
    (await T.ev('G.kit.things[0].data.stamps.length')) === s0 + 2 && (await T.ev('JSON.stringify(G.kit.things[0].data.looks)')) === kept,
  );
  await T.pic('reopened');
  await T.clean();
} catch (e) {
  T.ok('DRIVER ' + e.message, false);
  console.log(JSON.stringify(await T.d()).slice(0, 700), JSON.stringify(await T.errors()));
  await T.pic('stopped');
}
process.exit((await T.end()) ? 1 : 0);
