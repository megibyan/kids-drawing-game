// The way a child takes through the dress-up world. node t_dress.mjs <what> <size>   what: first, all, show, sets, tidy, tuck
import { open } from './kit_test.mjs';
const [what = 'first', size = '402x874', hash = 'en'] = process.argv.slice(2);
export const P = {
  dress: [
    [-0.12, 0.08],
    [-0.3, 0.02],
    [-0.32, -0.08],
    [-0.17, -0.06],
    [-0.16, -0.2],
    [-0.42, -0.66],
    [-0.2, -0.6],
    [0, -0.68],
    [0.2, -0.6],
    [0.42, -0.66],
    [0.16, -0.2],
    [0.17, -0.06],
    [0.32, -0.08],
    [0.3, 0.02],
    [0.12, 0.08],
    [0, 0.02],
    [-0.12, 0.08],
  ],
  cape: [
    [-0.14, 0.07],
    [-0.3, -0.35],
    [-0.44, -0.74],
    [-0.2, -0.68],
    [0, -0.8],
    [0.2, -0.68],
    [0.44, -0.74],
    [0.3, -0.35],
    [0.14, 0.07],
    [-0.14, 0.07],
  ],
  crown: [
    [-0.24, 0.48],
    [-0.28, 0.76],
    [-0.14, 0.62],
    [0, 0.8],
    [0.14, 0.62],
    [0.28, 0.76],
    [0.24, 0.48],
    [-0.24, 0.48],
  ],
  shield: Array.from({ length: 25 }, (_, i) => [0.48 + Math.sin((i / 24) * 6.283) * 0.2, -0.17 + Math.cos((i / 24) * 6.283) * 0.24]),
  trousers: [
    [-0.17, -0.22],
    [-0.2, -0.76],
    [-0.03, -0.76],
    [0, -0.42],
    [0.03, -0.76],
    [0.2, -0.76],
    [0.17, -0.22],
    [-0.17, -0.22],
  ],
  top: [
    [-0.1, 0.09],
    [-0.42, -0.02],
    [-0.38, -0.16],
    [-0.18, -0.08],
    [-0.18, -0.34],
    [0.18, -0.34],
    [0.18, -0.08],
    [0.38, -0.16],
    [0.42, -0.02],
    [0.1, 0.09],
    [0, 0.03],
    [-0.1, 0.09],
  ],
  wings: [
    [0.03, -0.05],
    [0.25, 0.3],
    [0.6, 0.35],
    [0.55, 0.05],
    [0.35, -0.05],
    [0.5, -0.3],
    [0.25, -0.35],
    [0.03, -0.12],
    [-0.03, -0.12],
    [-0.25, -0.35],
    [-0.5, -0.3],
    [-0.35, -0.05],
    [-0.55, 0.05],
    [-0.6, 0.35],
    [-0.25, 0.3],
    [-0.03, -0.05],
    [0.03, -0.05],
  ],
  hat: [
    [-0.34, 0.42],
    [-0.34, 0.48],
    [-0.2, 0.5],
    [-0.05, 0.95],
    [0.03, 0.97],
    [0.2, 0.5],
    [0.34, 0.48],
    [0.34, 0.42],
    [-0.34, 0.42],
  ],
  star: Array.from({ length: 11 }, (_, i) => {
    const a = (i / 10) * 6.283,
      r = i % 2 ? 0.3 : 0.7;
    return [Math.sin(a) * r, Math.cos(a) * r];
  }),
};
const T = await open({ world: 'dress', size, hash, name: 't' + what });
const { z } = T;
/** Draws one thing: which button, outline, colour 0-12, fabric. */
export async function sew(button, line, col = 1, fin = null, pat = null) {
  if ((await T.d()).stage === 'chosen') await T.act('chosen');
  if (await T.has('close-tray')) await T.act('close-tray');
  await T.act(button);
  await z(700);
  for (const l of Array.isArray(line[0][0]) ? line : [line]) await T.draw(l);
  if (sew.shoot) await T.pic('draw');
  await T.act('ready');
  await z(500);
  await T.act('col-' + col);
  await T.act('fill');
  await T.tap(...(await T.d()).paper);
  await z(120);
  if (pat) {
    await T.act('col-' + pat[1]);
    await T.act('patterns');
    await T.act('pat-' + pat[0]);
    await T.act('close-tray');
  }
  if (fin) {
    await T.act('finishes');
    await T.act('fin-' + fin);
    await T.act('close-tray');
  }
  await z(300);
  if (sew.shoot) await T.pic('paint');
  await T.act('done');
  T.ok('worn: ' + JSON.stringify(await T.ev('G.kit.things.at(-1).data')), await T.until(async () => (await T.d()).stage === 'play', 4000));
}
const face = async (k) => {
  if (!(await T.has('kid-' + k))) await T.act('kids');
  await T.act('kid-' + k);
  await z(200);
};
const J = async () => {
  const d = await T.d();
  console.log('   ', d.stage, 'calls', d.calls, 'tri', d.triangles, 'waiting', d.waiting, 'bytes', d.bytes, JSON.stringify(d.ills));
};
if (what === 'first') {
  await z(1500);
  await T.pic('open');
  await J();
  await face('c');
  await z(1200);
  await T.pic('paper');
  sew.shoot = 1;
  await T.draw(P.dress);
  await T.act('ready');
  await z(900);
  await T.pic('paint');
  await T.act('col-1');
  await T.act('fill');
  await T.tap(...(await T.d()).paper);
  await T.act('done');
  await z(1200);
  await T.pic('twirl');
  await z(2500);
  await T.pic('worn');
  await J();
  await sew('behind', P.cape, 2);
  await z(900);
  await T.pic('cape');
  await z(2500);
  await sew('front', P.crown, 4, 'metal');
  await z(2600);
  await T.pic('crowned');
  await J();
}
if (what === 'all' || what === 'show') {
  await face('a');
  await z(400);
  await T.act('back');
  await sew('front', P.dress, 1, null, ['dots', 11]);
  await sew('front', P.crown, 4, 'metal');
  await T.act('kids');
  await face('b');
  await sew('front', P.top, 9, 'metal');
  await sew('front', P.trousers, 7, 'wool', ['stripes', 11]);
  await sew('front', P.shield, 2, 'metal');
  await T.act('kids');
  await face('e');
  await sew('front', P.trousers, 7);
  await sew('behind', P.cape, 2);
  await T.act('kids');
  await face('d');
  await sew('front', P.hat, 8, 'glitter');
  await sew('behind', P.wings, 6, 'glass');
  await z(1500);
  await T.pic('four');
  await J();
}
if (process.env.COUNT)
  console.log(
    await T.ev(`(()=>{const o={};G.kit.scene.traverse((m)=>{if(!m.isMesh)return;let v=true;for(let p=m;p;p=p.parent)v=v&&p.visible;if(!v)return;
  const g=m.geometry,n=(g.index?g.index.count:g.attributes.position.count)/3*(m.count||1);const k=m.type+' '+(m.castShadow?'cast ':'')+Math.round(n);o[k]=(o[k]||0)+1;});return JSON.stringify(o)})()`),
  );
if (what === 'show') {
  await T.act('show');
  for (let i = 0; i < 12; i++) {
    await z(i ? 2100 : 1900);
    await T.pic('show' + i);
  }
  await T.act('camera');
  await z(2500);
  await T.pic('card');
  await J();
}
if (what === 'sets') {
  await face('b');
  await z(500);
  await T.act('back');
  await z(900);
  await T.pic('castle');
  for (const s of ['city', 'sea', 'own']) {
    if (!(await T.has('set-' + s))) await T.act('places');
    await T.act('set-' + s);
    await z(3000);
    await T.act('close-tray');
    await z(300);
    await T.pic(s);
    await J();
  }
  if (process.env.NIGHT) {
    await T.ev('G.kit.setTime(.03);0');
    for (const s of ['castle', 'city', 'sea', 'own']) {
      await T.act('places');
      await T.act('set-' + s);
      await z(1500);
      await T.act('close-tray');
      await z(300);
      await T.pic('night-' + s);
    }
  }
}
const data = (i) =>
  T.ev(`(()=>{const c=G.kit.things.filter(t=>t.kind==='cloth')[${i}];return c&&{...c.data,parts:Object.keys(c.parts),kid:(G.kit.find(c.data.on)||{data:{}}).data.k}})()`);
const at = async (id) => (await T.d()).things.find((t) => t.id === id);
const choose = async (t) => {
  if ((await T.d()).stage === 'chosen') await T.act('chosen');
  const q = await at(t);
  await T.tap(q.x, q.y);
  await z(400);
  return (await T.d()).chosen === t;
};
const haul = async (a, b) => {
  const n = 14;
  await T.drag(
    Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]),
    16,
  );
  await z(900);
};
if (what === 'tidy') {
  await face('c');
  await z(300);
  await T.act('back');
  await sew('front', P.dress, 7);
  await z(2600);
  const dress = (await T.d()).things.find((t) => t.kind === 'cloth').id;
  T.ok('the dress can be chosen', await choose(dress));
  await T.act('decor');
  await T.act('motif');
  await z(500);
  await T.draw(P.star);
  await T.act('ready');
  await z(500);
  await T.act('col-2');
  await T.act('fill');
  await T.tap(...(await T.d()).paper);
  await z(200);
  await T.act('done');
  await z(3000);
  T.ok('it has a motif, all over: ' + JSON.stringify(await data(0)), (await data(0)).parts.includes('motif'));
  await T.pic('all-over');
  for (const n of ['once', 'rows']) {
    if ((await T.d()).stage !== 'chosen') await choose(dress);
    if (!(await T.has('repeat'))) await T.act('decor');
    await T.act('repeat');
    await z(700);
    await T.pic(n);
  }
  if ((await T.d()).stage === 'chosen') await T.act('chosen');
  if (await T.has('close-tray')) await T.act('close-tray');
  await T.act('kids');
  await face('b');
  await z(1200);
  if (await T.has('close-tray')) await T.act('close-tray');
  else if (!(await T.has('kids'))) await T.act('back');
  const two = (await T.d()).things.filter((t) => t.kind === 'child');
  T.ok('two children', two.length === 2);
  const q = await at(dress);
  await haul([q.x, q.y], [two[1].x, two[1].y + (q.y - two[0].y)]);
  T.ok('dragged to the other child: ' + (await data(0)).kid, (await data(0)).kid === 'b');
  await z(2500);
  await T.pic('moved');
  if ((await T.d()).stage === 'chosen') await T.act('chosen');
  const r = await at(dress);
  await haul([r.x, r.y], [r.x + Math.sign(r.x - two[0].x) * T.W * 0.17, r.y]);
  console.log('   pulled off', JSON.stringify(await data(0)));
  await z(900);
  await T.pic('off');
  if (!(await T.has('close-tray')) && (await T.d()).stage === 'chosen') await T.act('chosen');
  if ((await data(0)).on !== null) T.ok('pulled off it hangs on a stand', false);
  else {
    T.ok('pulled off it hangs on a stand', true);
  }
  T.ok('chosen on the stand', await choose(dress));
  await T.act('where');
  await z(300);
  await T.pic('where');
  await T.act('stow');
  await z(500);
  T.ok('in the wardrobe', (await data(0)).on === 'box');
  if ((await T.d()).stage === 'chosen') await T.act('chosen');
  await T.act('wardrobe');
  await z(300);
  await T.pic('wardrobe');
  await T.act('wear-0');
  await z(600);
  T.ok('worn again by ' + (await data(0)).kid, !!(await data(0)).kid);
  if (await T.has('close-tray')) await T.act('close-tray');
  await z(2600);
  await T.act('places');
  await T.act('set-own');
  await z(2600);
  await T.act('close-tray');
  await T.act('paint-wall');
  await z(900);
  await T.act('col-5');
  await T.act('thick');
  const p = (await T.d()).paper;
  for (let i = 0; i < 4; i++) await haul([p[0] - p[2] * 0.7, p[1] - p[2] * (0.5 - i * 0.3)], [p[0] + p[2] * 0.7, p[1] - p[2] * (0.4 - i * 0.3)]);
  await T.pic('wall-table');
  await T.act('done');
  await z(1500);
  await T.pic('wall');
  const a = await T.d();
  await T.reopen();
  await z(1200);
  const b = await T.d();
  T.ok('the same after opening again', a.things.length === b.things.length && b.things.every((t) => t.alive));
  await T.pic('reopened');
  await J();
}
if (what === 'fly') {
  await face('c');
  await z(400);
  await T.act('back');
  const ring = Array.from({ length: 21 }, (_, i) => [Math.sin((i / 20) * 6.283) * 0.11, -0.42 + Math.cos((i / 20) * 6.283) * 0.11]);
  await sew('front', P.trousers, 5);
  await sew('behind', [P.cape, ring], 0);
  await z(2800);
  const c = await T.ev(`G.kit.things.at(-1).parts.body.relief`);
  console.log('   inside lines', JSON.stringify(c).slice(0, 80));
  await T.act('show');
  for (let i = 0; i < 16; i++) {
    await z(900);
    await T.pic('fly' + i);
  }
}
if (what === 'calm') {
  // less movement asked for by the device
  await T.s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await T.reopen();
  T.ok('calm', await T.ev('G.kit.calm'));
  await face('e');
  await z(600);
  if (await T.has('back')) await T.act('back');
  else await T.act('close-tray');
  await sew('front', P.dress, 1);
  await sew('behind', P.cape, 2);
  await z(500);
  await T.act('show');
  for (let i = 0; i < 6; i++) {
    await z(2000);
    await T.pic('calm' + i);
  }
}
if (what === 'tuck') {
  // what is worn underneath stays inside what covers it, seen from all round, standing and in motion
  const scale = (p, kx, ky = 1, cy = -0.2) => p.map(([x, y]) => [x * kx, cy + (y - cy) * ky]),
    box = (x, y1, y0) => [[-x, y1], [x, y1], [x, y0], [-x, y0], [-x, y1]],
    narrow = [[-0.1, 0.07], [-0.2, 0.03], [-0.2, -0.04], [-0.13, -0.06], [-0.11, -0.2], [-0.24, -0.62], [0.24, -0.62], [0.11, -0.2], [0.13, -0.06], [0.2, -0.04], [0.2, 0.03], [0.1, 0.07], [-0.1, 0.07]],
    loose = [[-0.27, -0.1], [-0.38, -0.76], [-0.05, -0.76], [0, -0.45], [0.05, -0.76], [0.38, -0.76], [0.27, -0.1], [-0.27, -0.1]],
    coat = [[0.05, 0.08], [0.3, 0.02], [0.32, -0.12], [0.2, -0.1], [0.22, -0.6], [0.06, -0.6], [0.05, -0.05], [-0.05, -0.05], [-0.06, -0.6], [-0.22, -0.6], [-0.2, -0.1], [-0.32, -0.12], [-0.3, 0.02], [-0.05, 0.08], [0.05, 0.08]];
  // name: doll, inner, outer. A piece: [want, outline, view]
  const SETS = {
    'trousers+dress': ['c', ['trousers', P.trousers], ['dress', P.dress]],
    'loose+narrow': ['a', ['trousers', loose], ['dress', narrow]],
    'trousers+shirt': ['b', ['trousers', scale(P.trousers, 1.5)], ['top', P.top]],
    'shirt+dress': ['d', ['top', P.top], ['dress', P.dress]],
    'wideshirt+narrow': ['e', ['top', scale(P.top, 1.15, 1.2)], ['dress', narrow]],
    'dress+dress': ['f', ['dress', P.dress], ['dress', narrow]],
    'shirt+skirt': ['c', ['top', scale(P.top, 1.2, 1.3)], ['skirt', [[-0.15, -0.2], [-0.3, -0.56], [0.3, -0.56], [0.15, -0.2], [-0.15, -0.2]]]],
    'trousers+coat': ['b', ['trousers', loose], ['dress', coat]],
    'trousers+cape': ['a', ['trousers', loose], ['cape', P.cape, 'back']],
  };
  await face('c');
  await T.act('back');
  await sew('front', P.trousers, 7);
  await sew('front', P.dress, 1);
  await z(2600);
  await T.pic('drawn');
  // SEEN: which share of the inner piece shows where the outer one covers it. The outer one and the doll are laid down as pictures of depth from eight sides, in the pose of this moment.
  await T.ev(`(()=>{const K=G.kit,V=new K.THREE.Vector3(),sum=(a)=>{let h=0;for(const v of a)h=(h*31+Math.round(v*1e5))|0;return h};
    window.FIG=()=>K.body(K.find(K.state.cur)).fig;
    window.PAIR=()=>{const L=K.things.filter(t=>t.kind==='cloth'&&t.data.on===K.state.cur),w=(t)=>FIG().worn.get(t.id);return L.map(w)};
    window.LOOKS=()=>PAIR().map(w=>sum(w.mesh.geometry.attributes.position.array)+'/'+sum(w.mesh.geometry.attributes.skinWeight.array)+'/'+w.layer).sort().join(' ');
    window.SUM=(w)=>sum(w.mesh.geometry.attributes.position.array)+'/'+sum(w.mesh.geometry.attributes.normal.array)+'/'+sum(w.mesh.geometry.attributes.skinWeight.array);
    window.WEAR=(L)=>{for(const t of K.things.filter(t=>t.kind==='cloth'))K.remove(t);window.OLD=window.OLD||{};
      return L.map(([want,p,view='front',c])=>{const x=document.createElement('canvas');x.width=x.height=512;const g=x.getContext('2d');g.fillStyle=c;g.fillRect(0,0,512,512);
        const art={...window.ART,points:p,lines:[p],frame:{x:0,y:0,s:1},tex:x};return K.add('cloth',{x:0,z:0,art,data:{on:K.state.cur,view,want,slot:view==='back'?'back':'body',fixed:1}}).id})};
    window.ART={...K.things.find(t=>t.kind==='cloth').art,relief:null};
    window.SEEN=(a,b,drawn,low=0)=>{const g=.007,N=300,pos=(w)=>{const m=w.mesh,n=m.geometry.attributes.position.count,o=new Float32Array(n*3);m.skeleton.update();for(let i=0;i<n;i++){m.getVertexPosition(i,V);V.toArray(o,i*3)}return o},
      A=pos(a),S=[b.mesh,FIG().body.mesh].map(mesh=>[pos({mesh}),mesh.geometry.index?mesh.geometry.index.array:Uint32Array.from({length:mesh.geometry.attributes.position.count},(_,i)=>i)]),R=drawn||a.mesh.geometry.attributes.position.array,si=a.mesh.geometry.attributes.skinIndex.array,sw=a.mesh.geometry.attributes.skinWeight.array,
      B=b.info.box,back=b.info.slot==='back',lo=Math.max(low,B.y0+(b.info.kind==='dress'||b.info.kind==='skirt'?.1:.05)),hi=Math.min(.68,B.y1-.04);let all=0;const zone=[];
      for(let i=0;i<R.length/3;i++){const y=R[i*3+1];let arm=0;for(let d=0;d<4;d++)if(si[i*4+d]>=3&&si[i*4+d]<=6)arm+=sw[i*4+d];if(y>lo&&y<hi&&arm<.3)zone.push(i)}
      const J=a.mesh.geometry.index.array,is=new Set(zone);for(let t=3;t<J.length;t+=3)if(is.has(J[t])&&is.has(J[t+1])&&is.has(J[t+2]))zone.push(-t); // and the middle of every triangle
      const by=[];for(let v=0;v<8;v++){if(back&&v!==4)continue;const c=Math.cos(v*Math.PI/4),s=Math.sin(v*Math.PI/4),D=new Float32Array(N*N).fill(-9),X=(P,i)=>[(P[i]*c-P[i+2]*s)/g+N/2,(P[i+1]+.3)/g,P[i]*s+P[i+2]*c];
        for(const [Q,I] of S)for(let t=0;t<I.length;t+=3){const [ax,ay,az]=X(Q,I[t]*3),[bx,by,bz]=X(Q,I[t+1]*3),[cx,cy,cz]=X(Q,I[t+2]*3),det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(det)<1e-9)continue;
          for(let j=Math.max(0,Math.ceil(Math.min(ay,by,cy)));j<=Math.min(N-1,Math.max(ay,by,cy));j++)for(let i=Math.max(0,Math.ceil(Math.min(ax,bx,cx)));i<=Math.min(N-1,Math.max(ax,bx,cx));i++){const u=((by-cy)*(i-cx)+(cx-bx)*(j-cy))/det,w=((cy-ay)*(i-cx)+(ax-cx)*(j-cy))/det,q=1-u-w;if(u<-.01||w<-.01||q<-.01)continue;const z=u*az+w*bz+q*cz;if(z>D[j*N+i])D[j*N+i]=z}}
        let n=0;for(const i of zone){const [x,y,z]=i<0?[0,1,2].map(d=>(X(A,J[-i]*3)[d]+X(A,J[1-i]*3)[d]+X(A,J[2-i]*3)[d])/3):X(A,i*3),k=Math.floor(y)*N+Math.floor(x);if(z>Math.max(D[k],D[k+1],D[k+N],D[k+N+1])+.0003){n++;if(window.WHERE)WHERE.push([v,...[0,1,2].map(d=>+a.mesh.geometry.attributes.position.array[(i<0?J[-i]:i)*3+d].toFixed(3))].join(' '))}}by.push(n);all+=n}
      return {seen:+(all/Math.max(1,zone.length*by.length)).toFixed(4),zone:zone.length,by:by.join(' ')}};0})()`);
  const alone = (i) => T.ev(`(()=>{const w=PAIR()[${i}];return SUM(w)})()`),
    MOVES = { still: 'f.mover.yaw=0', side: 'f.mover.yaw=1.57', behind: 'f.mover.yaw=3.14' };
  const see = async (n, most) => {
    const r = await T.ev(`(()=>{const [a,b]=PAIR();window.WHERE=[];return SEEN(a,b,window.DRAWN)})()`);
    if (r.seen > most) console.log('   at', await T.ev(`(()=>{const w=WHERE;return w.filter((_,i)=>i%Math.ceil(w.length/14)===0).join(' | ')})()`));
    T.ok(`${n}: ${JSON.stringify(r)}`, r.zone > 100 && r.seen <= most);
  };
  for (const [n, [kid, a, b]] of Object.entries(SETS)) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(n)) continue;
    await T.ev(`(()=>{const t=G.kit.find(G.kit.state.cur);t.data.k='${kid}';delete t.data.look;G.kit.remake(t);WEAR([${JSON.stringify([a[0], a[1], a[2] || 'front', '#2060ff'])}]);0})()`);
    await z(500);
    const was = await alone(0);
    await T.ev(`(()=>{window.DRAWN=PAIR()[0].mesh.geometry.attributes.position.array.slice();WEAR([${[a, b].map((q, i) => JSON.stringify([q[0], q[1], q[2] || 'front', i ? '#ff3040' : '#2060ff']))}]);0})()`);
    await z(700);
    const cape = n === 'trousers+cape'; // it blows about, so it is only looked at from behind, and not while it flies
    await see(n + ', standing', cape ? 0.03 : 0.002);
    for (const [m, js] of Object.entries(MOVES)) {
      await T.ev(`(()=>{const f=FIG();f.mover.play&&0;${js};0})()`);
      await z(350);
      await T.pic(n + '-' + m);
    }
    await T.ev(`(FIG().mover.yaw=0,FIG().mover.play('twirl'),0)`);
    let worst = 0;
    for (let i = 0; i < 9; i++) {
      await z(170);
      const r = await T.ev(`(()=>{const [a,b]=PAIR();return SEEN(a,b,window.DRAWN,b.info.skirt?.44:0).seen})()`);
      worst = Math.max(worst, r);
      if (i === 4) await T.pic(n + '-twirl');
    }
    T.ok(`${n}, turning: ${worst}`, cape || worst <= 0.002);
    await z(1500);
    const both = await T.ev('LOOKS()');
    if (a[0] !== b[0]) {
      await T.ev(`(WEAR([${[b, a].map((q) => JSON.stringify([q[0], q[1], q[2] || 'front', '#20c060']))}]),0)`);
      await z(600);
      const other = await T.ev('LOOKS()');
      T.ok(`${n}: the same whichever was made first`, other === both);
      if (other !== both) console.log(both, '|', other);
    }
    await T.ev(`(()=>{const L=G.kit.things.filter(t=>t.kind==='cloth'),o=L.find(t=>t.data.want==='${b[0]}'&&(${a[0] !== b[0]}||t===L.at(-1)));G.kit.remove(o);0})()`);
    await z(500);
    if (n === 'trousers+dress') T.ok('worked out in ' + (await T.ev(`(()=>{const f=FIG(),t=performance.now();for(let i=0;i<5;i++)f.lay();return ((performance.now()-t)/5).toFixed(1)})()`)) + ' ms, only when clothes change', !(await T.ev('FIG().relay')));
    T.ok(`${n}: alone again it is as it was drawn`, (await alone(0)) === was);
  }
  if (!process.env.ONLY) {
    await T.ev(`(WEAR([${[SETS['dress+dress'][1], SETS['dress+dress'][2], SETS['trousers+dress'][1]].map((q, i) => JSON.stringify([q[0], q[1], 'front', ['#ff3040', '#ffd040', '#2060ff'][i]]))}]),0)`);
    await z(800);
    const a = await T.ev('LOOKS()');
    await T.reopen();
    await z(1200);
    await T.ev(`(()=>{const K=G.kit,sum=(a)=>{let h=0;for(const v of a)h=(h*31+Math.round(v*1e5))|0;return h},f=K.body(K.find(K.state.cur)).fig;window.LOOKS=()=>[...f.worn.values()].map(w=>sum(w.mesh.geometry.attributes.position.array)+'/'+sum(w.mesh.geometry.attributes.skinWeight.array)+'/'+w.layer).sort().join(' ');0})()`);
    const b = await T.ev('LOOKS()');
    T.ok('three pieces are the same after opening again', a === b);
    if (a !== b) console.log(a, '|', b);
    await T.pic('reopened');
  }
}
await T.clean();
await T.end();
process.exit(0);
