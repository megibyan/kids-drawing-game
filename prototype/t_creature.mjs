// A herd of eight in the wild land, made from very different drawings: cost of a step and of a picture, no errors, feet that stay where they stand.
import { open } from './kit_test.mjs';
const size = process.argv[2] || '1194x834',
  T = await open({ world: 'wild', size, name: 'herd' });
const S = {
  dino: [
    [-0.95, -0.05],
    [-0.6, 0.05],
    [-0.35, 0.3],
    [0, 0.35],
    [0.25, 0.45],
    [0.35, 0.8],
    [0.7, 0.85],
    [0.9, 0.65],
    [0.85, 0.5],
    [0.55, 0.42],
    [0.5, 0.1],
    [0.45, -0.2],
    [0.42, -0.7],
    [0.2, -0.7],
    [0.15, -0.3],
    [-0.25, -0.3],
    [-0.3, -0.7],
    [-0.52, -0.7],
    [-0.5, -0.2],
    [-0.75, -0.12],
  ],
  pony: [
    [-0.8, 0.3],
    [-0.6, 0.25],
    [-0.3, 0.28],
    [0.15, 0.28],
    [0.35, 0.6],
    [0.45, 0.85],
    [0.55, 0.72],
    [0.85, 0.5],
    [0.8, 0.36],
    [0.55, 0.4],
    [0.45, 0.1],
    [0.42, -0.75],
    [0.25, -0.75],
    [0.2, -0.2],
    [-0.35, -0.2],
    [-0.4, -0.75],
    [-0.58, -0.75],
    [-0.6, 0],
    [-0.75, 0.05],
    [-0.95, -0.2],
    [-0.95, 0.1],
  ],
  rex: [
    [-0.9, -0.3],
    [-0.4, 0],
    [-0.1, 0.35],
    [0.1, 0.8],
    [0.5, 0.9],
    [0.8, 0.7],
    [0.75, 0.5],
    [0.4, 0.45],
    [0.35, 0.2],
    [0.6, 0.1],
    [0.55, 0],
    [0.32, 0.02],
    [0.25, -0.4],
    [0.3, -0.85],
    [0, -0.85],
    [-0.05, -0.5],
    [-0.4, -0.35],
  ],
  snake: Array.from({ length: 40 }, (_, i) => [-0.9 + (i / 39) * 1.8, 0.25 * Math.sin(i / 4)]),
  star: Array.from({ length: 11 }, (_, i) => {
    const a = Math.PI / 2 + (i * Math.PI) / 5,
      r = i % 2 ? 0.4 : 0.9;
    return [Math.cos(a) * r, Math.sin(a) * r];
  }),
  hand: [
    [-0.6, -0.7],
    [-0.7, 0.1],
    [-0.55, 0.1],
    [-0.45, -0.2],
    [-0.4, 0.6],
    [-0.25, 0.6],
    [-0.2, -0.1],
    [-0.1, 0.8],
    [0.08, 0.8],
    [0.1, -0.1],
    [0.25, 0.65],
    [0.4, 0.6],
    [0.35, -0.15],
    [0.6, 0.25],
    [0.7, 0.15],
    [0.5, -0.7],
  ],
  dot: [[0, 0]],
  cat: [
    [-0.8, 0.5],
    [-0.65, 0.1],
    [0.2, 0.1],
    [0.25, 0.6],
    [0.4, 0.4],
    [0.65, 0.4],
    [0.8, 0.6],
    [0.8, 0],
    [0.6, -0.15],
    [0.55, -0.7],
    [0.35, -0.7],
    [0.3, -0.3],
    [-0.3, -0.3],
    [-0.35, -0.7],
    [-0.6, -0.7],
    [-0.65, -0.1],
    [-0.95, 0.45],
  ],
};
try {
  await T.act('done');
  await T.act('back');
  await T.ev(`(()=>{const S=${JSON.stringify(S)},k=G.kit;[...k.things].forEach(t=>k.remove(t));k.state.mood=${process.argv[3] === 'meadow' ? 1 : 0};WILD9.X.place.setMood(k.state.mood);
  const col=[['#4fc48a','#2a8a66'],['#ff9ed0','#ffffff'],['#ff9a4a','#d85a3a'],['#ffd23d','#7a5cf0'],['#7fd0ff','#ffffff'],['#b79cff','#ff7eb6'],['#ff6b7d','#ffd23d'],['#f0a860','#8a4a2a']];
  const thick=(P)=>P.flatMap((p,i)=>{const q=P[(i+1)%P.length];return P.length<30&&P.length>2?Array.from({length:6},(_,n)=>[p[0]+(q[0]-p[0])*n/6,p[1]+(q[1]-p[1])*n/6]):[p]});
  const paint=(a,c)=>{const g=a.tex.getContext('2d');g.fillStyle=c[0];g.fillRect(0,0,512,512);g.fillStyle=c[1];for(let i=0;i<46;i++){g.beginPath();g.arc(20+(i*97)%480,30+(i*61)%460,9+(i*7)%13,0,7);g.fill()}return a};
  const part=(L,c)=>{const a=k.artFrom([thick(L).map(p=>p.map(v=>v*.62))],{tidy:.08,base:c});return a};
  window.MS=[];Object.entries(S).forEach(([n,P],i)=>{const a=paint(k.artFrom([thick(P)]),col[i]),parts={body:a};
    if(n==='pony'){parts.horn=part([[.4,.75],[.62,1.35],[.62,.72]],'#ffd257');parts.mane=part([[.35,.8],[.0,.6],[-.1,.2],[.2,.25],[.4,.6]],'#a97bff');parts.wings=part([[0,.1],[-.7,.8],[-.3,1.1],[.1,.8],[.1,.1]],'#ffe0f4')}
    if(n==='dino')parts.spikes=part([[-.75,.0],[-.6,.35],[-.45,.15],[-.3,.6],[-.12,.3],[.02,.75],[.18,.4],[.3,.9],[.36,.6]],'#ff8a3d');
    const t0=performance.now();k.add('friend',{parts,data:{out:1,[i%2?'uni':'dino']:1},x:-2.8+(i%4)*1.85,z:i<4?-1.2:1.1});MS.push(Math.round(performance.now()-t0))});return 1})()`);
  await T.z(2500);
  await T.pic('herd');
  console.log('   build ms each', JSON.stringify(await T.ev('MS')));
  if (size.split('x').every((v, i, l) => +l[0] < +l[1])) {
    // upright: once everybody has found its place, each friend can be seen and a tap on it reaches it and nobody else
    await T.until(`WILD9.X.friends().every(c=>!c.home||Math.hypot(c.x-c.home.x,c.z-c.home.z)<.4)`, 15000);
    await T.pic('places');
    const seen = [];
    for (let i = 0; i < 12; i++) {
      seen.push(
        await T.ev(`(()=>{const k=G.kit;return k.things.map(t=>{const f=k.frameOf(t);let n=0,m=0;for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){const p=[f.x+a*f.w*.2,f.y+b*f.h*.2],h=k.at(p);
        const c=k.body(t).friend.hit(k.ray(p),0);if(!c)continue;m++;if(h===t)n++}return [n/Math.max(1,m),k.at([f.x,f.y])===t,Math.round(Math.min(f.w,f.h)*2*innerWidth/k.W)]})})()`),
      );
      await T.z(900);
    }
    const free = seen[0].map((_, i) => seen.reduce((s, q) => s + q[i][0], 0) / seen.length),
      tap = seen.flat().filter((q) => q[1]).length / seen.flat().length;
    if (free.some((v) => v < 0.66))
      console.log(
        JSON.stringify(
          await T.ev(
            `G.kit.things.map(t=>{const c=G.kit.body(t).friend,f=G.kit.frameOf(t);return [c.x,c.z,c.home.x,c.home.z,f.x,f.y,f.w,f.h].map(v=>+v.toFixed(1)).concat(c.mode,c.go?1:0)})`,
          ),
        ),
      );
    console.log('   share of each friend that nobody covers', free.map((v) => v.toFixed(2)).join(' '), '| sizes', seen[0].map((q) => q[2]).join(' '));
    T.ok(
      'every friend is seen for at least two thirds on average',
      free.every((v) => v > 0.66),
    );
    T.ok(`a tap on the middle of a friend reaches it (${Math.round(tap * 100)} %)`, tap > 0.93);
  }
  const m =
    await T.ev(`new Promise(r=>{const F=WILD9.X.friends();let n=0,s=0,t=performance.now(),worst=0;const B=G.kit.things.map(t=>G.kit.body(t));B.forEach(b=>{const f=b.step;
b.step=(...a)=>{const q=performance.now();f(...a);s+=performance.now()-q}});
    const go=()=>{const q=performance.now();worst=Math.max(worst,q-t);t=q;if(++n<150)requestAnimationFrame(go);else r({friends:F.length,step:(s/150).toFixed(2),worst:Math.round(worst)})};requestAnimationFrame(go)})`);
  const d = await T.d();
  console.log('   ', JSON.stringify(m), 'calls', d.calls, 'triangles', d.triangles);
  T.ok('eight friends, under 250k triangles and 150 calls', m.friends === 8 && d.triangles < 250000 && d.calls < 150);
  T.ok('all steps together under 4 ms here', +m.step < 4);
  await T.ev(`WILD9.X.friends().forEach((c,i)=>c.wish('run',{x:c.x>0?-2.6:2.6,z:c.z}));0`);
  await T.z(700);
  await T.pic('run');
  await T.z(500);
  await T.pic('run2');
  await T.ev(`WILD9.X.friends().forEach((c,i)=>c.wish(['roar','sparkle','spin','jump','dance','giggle','sit','stretch'][i]));0`);
  await T.z(700);
  await T.pic('wishes');
  await T.ev('G.kit.setTime(0);0');
  await T.until(`WILD9.X.friends().filter(c=>c.mode==='sleep').length>=6`, 25000);
  const n = await T.ev(`WILD9.X.friends().filter(c=>c.mode==='sleep').length`);
  T.ok(n + ' of 8 sleep at night', n >= 6);
  await T.z(1500);
  await T.pic('night');
  await T.ev('G.kit.setTime(1);0');
  T.ok('awake by day', await T.until(`WILD9.X.friends().every(c=>c.mode!=='sleep')`, 12000));
  await T.clean();
} catch (e) {
  T.ok('DRIVER ' + e.message, false);
  console.log(JSON.stringify(await T.errors()));
}
process.exit((await T.end()) ? 1 : 0);
