/* The journey of the wild land (wild-journey.js), played with a finger on the real screens. Run after ./build-world.sh wild:
     node t_wild_journey.mjs <check> <w>x<h> [mood 0|1] [friends]
   way: the whole way with pictures | bad: bad drawings at every place | leave, turn, reopen: in every phase | lose: the graphics go away on the way
   | fingers: five at once, wild taps, a finger that leads | none: nobody there, an egg comes first | full: 16 things | row: buttons and German | free: memory after five journeys */
import { open, OUTLINE, WEIRD } from './kit_test.mjs';
import { DINO, PONY } from './t_wild_shapes.mjs';
const [, , check = 'way', size = '1194x834', mood = '0', many = '3', ...more] = process.argv,
  dense = (P, n = 5) => P.flatMap((p, i) => (i ? Array.from({ length: n }, (_, k) => P[i - 1].map((a, j) => a + ((p[j] - a) * (k + 1)) / n)) : [p])),
  LONG = [[-0.95, -0.1], [-0.6, 0.05], [-0.3, 0.2], [0.1, 0.15], [0.3, 0.3], [0.42, 0.8], [0.55, 0.95], [0.8, 0.9], [0.85, 0.78], [0.62, 0.72], [0.58, 0.3], [0.42, -0.1], [0.4, -0.6], [0.2, -0.6], [0.15, -0.2], [-0.3, -0.2], [-0.35, -0.6], [-0.55, -0.6], [-0.55, -0.15], [-0.95, -0.1]],
  CAT = [[-0.45, -0.6], [-0.55, 0], [-0.45, 0.45], [-0.4, 0.8], [-0.15, 0.55], [0.15, 0.55], [0.4, 0.8], [0.45, 0.45], [0.55, 0], [0.45, -0.6], [0.2, -0.6], [0.15, -0.4], [-0.15, -0.4], [-0.2, -0.6], [-0.45, -0.6]],
  WING = [[0, 0], [-0.5, 0.6], [-0.15, 0.85], [0.15, 0.5], [0, 0]],
  HORN = [[-0.1, -0.2], [0.05, 0.5], [0.15, -0.2], [-0.1, -0.2]];
const T = await open({ world: 'wild', size, name: 'journey-' + check + '-' + mood, hash: check === 'row' ? 'de&notch' : 'en' }),
  z = T.z,
  J = 'WILD9.X.journey';
/** Friends without the long way over the paper; the drawings are the ones of the other tests. */
const friends = (n) =>
  T.ev(`(()=>{const k=G.kit,S=${JSON.stringify([DINO, PONY, LONG, CAT, OUTLINE].map((p) => dense(p, 3)))},W=${JSON.stringify(dense(WING, 3))},H=${JSON.stringify(dense(HORN, 3))},
    C=['#7fd08a','#ffb0d8','#7cc4f5','#ffcf5a','#b9a2f2','#ff9a86','#8fe0d0','#f2e08a'],D=['dino','uni','dino','dino','uni'];
    if(k.job)document.querySelector('[data-act=done]'); for(const t of [...k.things])k.remove(t); k.bin.length=0;
    k.state.mood=${mood};WILD9.X.place.setMood(${mood});
    for(let i=0;i<${n};i++){const q=i%5,parts={body:k.artFrom([S[q]],{base:C[i%8]})};
      if(i%5===1)parts.horn=Object.assign(k.artFrom([H],{base:'#ffd257'}),{frame:{x:.36,y:.62,s:.22}});
      if(i%5===2)parts.wings=Object.assign(k.artFrom([W],{base:'#ffc7ea'}),{frame:{x:-.1,y:.35,s:.42}});
      k.add('friend',{parts,s:[1,1.1,1.4,.7,.8][q],data:{out:1,[D[q]]:1}})}
    k.mode('play');return k.things.length})()`);
/** First the painting table with the first egg is left. */
const clear = async () => {
  if ((await T.d()).stage === 'paint') {
    await z(600);
    await T.act('done');
    await T.until(async () => (await T.d()).stage === 'draw', 3000);
  }
  if ((await T.d()).stage === 'draw') await T.act('back');
};
const j = () => T.ev(`(()=>{const j=${J};return j?{phase:j.phase,at:j.at,x:j.x,there:!!j.there,dark:j.dark,n:j.party.length,ways:j.ways.map(Boolean),lines:j.at<3?j.lines.length:0,p:j.party.map(f=>[+f.c.x.toFixed(2),+f.c.y.toFixed(2),f.done,!!f.ride])}:null})()`);
/** Points of the land as places on the glass. */
const glass = (l) =>
  T.ev(`(()=>{const V=new WILD9.THREE.Vector3(),K=G.debug().size[2],z=${J}.at===2?-.55:0;return ${JSON.stringify(l)}.map(([x,y])=>G.kit.px(V.set(x,y,z)).map(q=>q*K))})()`);
const line = async (l, ms = 8) => T.drag(await glass(dense(l, 5)), ms);
const phase = (p, at, ms = 25000) => T.until(`${J}&&${J}.phase==='${p}'&&${J}.at===${at}`, ms);
const DRAW = [
  [[5.55, 0.05], [6.2, 0.55], [7, 0.75], [7.8, 0.5], [8.45, 0]],
  [[13.4, 0], [13.42, 0.35], [13.85, 0.38], [13.87, 0.75], [14.3, 0.78], [14.33, 1.2], [14.75, 1.2], [14.8, 1.75], [15.3, 1.78]],
  Array.from({ length: 11 }, (_, i) => [24.4 + Math.sin((i * Math.PI) / 5) * (i % 2 ? 0.36 : 0.8), 3.55 + Math.cos((i * Math.PI) / 5) * (i % 2 ? 0.36 : 0.8)]),
];
const go = async (n = +many) => {
  await friends(n);
  await z(900);
  await T.act('journey');
};
const pass = async (k, l = [DRAW[k]]) => {
  T.ok(`place ${k}: the first one waits`, await phase('wait', k));
  for (const q of l) await line(q);
  T.ok(`place ${k}: they go over`, await T.until(`${J}.at===${k + 1}`, 30000));
};
try {
  await clear();
  if (check === 'way') {
    await go();
    await z(500);
    await T.pic('off');
    for (let k = 0; k < 3; k++) {
      await phase('wait', k);
      if (more.includes('short') && k < +more[1]) {
        await line(DRAW[k]);
        await phase('go', k + 1, 40000);
        continue;
      }
      await z(700);
      await T.pic(`${k}-wait`);
      await line(DRAW[k]);
      await z(200);
      await T.pic(`${k}-drawn`);
      await phase('test', k);
      await T.until(`${J}.phase==='cross'`, 9000);
      await z(300);
      await T.pic(`${k}-test`);
      await z(1300);
      await T.pic(`${k}-cross`);
      const c = await T.d();
      console.log('   calls', c.calls, 'triangles', c.triangles, 'waiting', c.waiting);
      T.ok(`place ${k} is behind them`, await phase('go', k + 1, 40000));
    }
    T.ok('at the nest', await phase('nest', 3));
    await z(1800);
    await T.pic('nest');
    const n = (await T.d()).things.length;
    await T.tap(...(await glass([[32.4, 2.6]]))[0]);
    await z(700);
    let d = await T.d();
    T.ok('the new egg is to be painted', d.stage === 'paint' && d.part === 'egg' && d.things.length === n + 1);
    await T.pic('egg');
    await T.act('done');
    await z(400);
    await T.act('back');
    await z(900);
    d = await T.d();
    T.ok('home again', d.stage === 'play' && !(await j()));
    await T.pic('home');
  }
  if (check === 'at') {
    // straight to one place: at <size> <mood> <friends> <place> <drawing as JSON, or nothing>
    await friends(+many);
    await T.ev(`G.kit.state.journey={at:${more[0]},draw:[[],[],[]]};G.kit.mode('journey');0`);
    await phase(+more[0] > 2 ? 'nest' : 'wait', +more[0]);
    await z(more[2] ? 0 : 1200);
    await T.pic('at' + more[0]);
    if (more[1]) {
      for (const l of JSON.parse(more[1])) await line(l, 6);
      await z(150);
      await T.pic('drawn');
      await phase('cross', +more[0]);
      await z(1500);
      await T.pic('over');
    }
  }
  await T.clean();
} catch (e) {
  T.ok('DRIVER ' + e.message, false);
  console.log(JSON.stringify(await j().catch(() => null)), JSON.stringify(await T.errors().catch(() => null)));
  await T.pic('stopped').catch(() => {});
}
process.exit((await T.end()) ? 1 : 0);
