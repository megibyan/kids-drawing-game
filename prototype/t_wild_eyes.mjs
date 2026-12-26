// Eyes the child drew itself on animals seen from the side: they come alive where they were drawn, and none stays behind when they are moved.
import { open } from './kit_test.mjs';
import { DINO, PONY } from './t_wild_shapes.mjs';
const size = process.argv[2] || '1194x834',
  T = await open({ world: 'wild', size, name: 'eyes' });
const ring = (x, y, r, n = 14) => Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos((i / n) * 6.2832), y + r * Math.sin((i / n) * 6.2832)]);
const S = {
  'a dot': [
    DINO,
    [
      [0.62, 0.68],
      [0.63, 0.68],
    ],
  ],
  'a ring with a dot': [
    PONY,
    ring(0.52, 0.55, 0.08),
    [
      [0.53, 0.55],
      [0.54, 0.55],
    ],
  ],
  'a big ring far back': [DINO, ring(0.42, 0.62, 0.1)],
  'two rings side by side': [PONY, ring(0.46, 0.6, 0.06), ring(0.62, 0.55, 0.06)],
  'looks to the left': [
    PONY.map(([x, y]) => [-x, y]),
    ring(-0.52, 0.55, 0.08),
    [
      [-0.7, 0.42],
      [-0.62, 0.37],
      [-0.55, 0.4],
    ],
  ],
};
try {
  await T.act('done');
  await T.act('back');
  const r = await T.ev(`(()=>{const S=${JSON.stringify(S)},k=G.kit;[...k.things].forEach(t=>k.remove(t));
  return Object.entries(S).map(([n,L],i)=>{const a=k.artFrom(L.map((l,j)=>j?l:l.flatMap((p,m)=>{const q=l[(m+1)%l.length];return Array.from({length:5},(_,h)=>[p[0]+(q[0]-p[0])*h/5,p[1]+(q[1]-p[1])*h/5])})),{base:['#8fdc8a','#ffc7ea','#ffb35c','#b9a5ff','#8fd8ff'][i]});
    k.add('friend',{parts:{body:a},data:{out:1,[i%2?'uni':'dino']:1}});const p=k.body(k.things.at(-1)).friend.plan;return [n,p.view,p.dir,p.eyes.map(e=>[e.x,e.y,e.r].map(v=>+v.toFixed(2))),p.eyes.some(e=>e.own),p.face.eyes.length]})})()`);
  for (const [i, q] of r.entries()) {
    const want = Object.values(S)[i][1],
      cx = want.reduce((s, p) => s + p[0], 0) / want.length,
      cy = want.reduce((s, p) => s + p[1], 0) / want.length,
      d = Math.min(...q[3].map((e) => Math.hypot(e[0] - cx, e[1] - cy)));
    console.log('  ', JSON.stringify(q));
    // the kit centres and smooths a drawing, which moves everything on it by the same few hundredths; two eyes may also be read as a face to the front
    T.ok(`${q[0]}: read as ${q[1]}, alive where it was drawn (${d.toFixed(2)} away)`, q[4] && d < 0.09 && (q[1] === 'side' || want === undefined || i === 3));
  }
  await T.z(2500);
  await T.pic('all');
  for (let i = 0; i < r.length; i++) {
    await T.ev(`G.kit.state.dress={id:G.kit.things[${i}].id,how:'face'};G.kit.mode('close');0`);
    await T.z(1100);
    await T.pic('close');
    await T.ev(
      `(()=>{const t=G.kit.things[${i}],b=G.kit.body(t),f=b.friend.face();b.friend.setFace({eye:[f.eye[0]*.55,f.eye[1]*.35]});t.data.looks=b.friend.face();b.recoat()})();0`,
    );
    await T.z(500);
    await T.pic('moved');
  }
  await T.clean();
} catch (e) {
  T.ok('DRIVER ' + e.message, false);
}
process.exit((await T.end()) ? 1 : 0);
