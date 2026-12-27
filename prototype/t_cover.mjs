/* What the buttons cover, in numbers: things (their triangles on the glass, in little squares) against the boxes of the buttons.
   ./build-world.sh garden && perl -e 'alarm 105; exec @ARGV' node t_cover.mjs garden 402x874 [play,chosen,hands,paper,trays|all] [pics]
   Exit 1 when something a child can touch rests behind buttons for more than the shares in LIMIT. `LOOK=1` only measures. */
import { open } from './kit_test.mjs';
import { TREES, FLOWERS, ANIMALS, FRUIT, WINGS } from './garden-want.js';
import { FRIENDS, GIFTS9 } from './wild-want.js';
import { WANTS } from './dress-want.js';
const [world = 'garden', size = '402x874', what = 'all', pics] = process.argv.slice(2),
  J = JSON.stringify,
  only = what === 'all' ? null : what.split(',');
const T = await open({ world, size, hash: 'en', name: 'cover' }),
  { z } = T,
  // the safe areas of the phones: with a notch, and the small ones with a home button
  N = { '402x874': [59, 0, 34, 0], '874x402': [0, 59, 21, 59], '375x667': [20, 0, 0, 0], '320x568': [20, 0, 0, 0] }[size] || [24, 0, 20, 0];
await T.s('Page.addScriptToEvaluateOnNewDocument', { source: `window.NOTCH=()=>${JSON.stringify(N)}` });
await T.reopen();

// ---- in the page: how much of a thing lies under buttons, outside the glass, or free
const PAGE = `window.CV=(()=>{
  const Q=9,k=()=>G.kit;
  const boxes=()=>[...document.querySelectorAll('.xt [data-act],.xt [data-time],.xt [data-sign]')].filter(b=>b.offsetWidth>0&&getComputedStyle(b).visibility!=='hidden').map(b=>{const r=b.getBoundingClientRect();return {id:b.dataset.act||(b.dataset.sign?'sign':'time'),x0:r.left,x1:r.right,y0:r.top,y1:r.bottom,r:parseFloat(getComputedStyle(b).borderRadius)*r.width/b.offsetWidth}});
  const under=(B,x,y)=>B.find(b=>{if(x<b.x0||x>b.x1||y<b.y0||y>b.y1)return false;const r=Math.min(b.r,(b.x1-b.x0)/2),cx=Math.max(b.x0+r,Math.min(b.x1-r,x)),cy=Math.max(b.y0+r,Math.min(b.y1-r,y));return Math.hypot(x-cx,y-cy)<=r+.5});
  const glass=(v)=>{const [a,b]=k().px(v),r=k().root.getBoundingClientRect();return [r.left+a*r.width/k().W,r.top+b*r.height/k().H]};
  function cells(root){
    const V=new (k().THREE.Vector3)(),C=new Set();
    root.updateWorldMatrix(true,true);
    root.traverseVisible(o=>{
      if(!o.isMesh||o.userData.noPick||o.userData.noShadow||!o.geometry.attributes.position)return;
      const m=o.material;if(m&&(m.visible===false||(m.transparent&&m.opacity<.05)))return;
      const g=o.geometry,P=g.attributes.position,I=g.index,cnt=Math.min(g.drawRange.count===Infinity?1e9:g.drawRange.count,I?I.count:P.count),n=Math.floor(cnt/3),st=Math.max(1,Math.floor(n/2500));
      const im=o.isInstancedMesh?Math.min(o.count,60):1,M=new (k().THREE.Matrix4)();
      for(let q=0;q<im;q++){ if(o.isInstancedMesh)o.getMatrixAt(q,M);
      for(let t=0;t<n;t+=st){const a=[];for(let i=0;i<3;i++){const j=I?I.getX(t*3+i):t*3+i;o.getVertexPosition(j,V);if(o.isInstancedMesh)V.applyMatrix4(M);V.applyMatrix4(o.matrixWorld);a.push(glass(V))}
        const L=Math.max(Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),Math.hypot(a[0][0]-a[2][0],a[0][1]-a[2][1])),N=Math.min(24,Math.max(1,Math.ceil(L/Q)));
        if(!(L<3000))continue;
        for(let i=0;i<=N;i++)for(let j=0;j<=N-i;j++){const u=i/N,v=j/N,w=1-u-v;C.add(Math.round((a[0][0]*w+a[1][0]*u+a[2][0]*v)/Q)*4096+Math.round((a[0][1]*w+a[1][1]*u+a[2][1]*v)/Q))}
      }}
    });
    return [...C].map(c=>{const y=((c+2048)%4096)-2048;return [((c-y)/4096)*Q,y*Q]});
  }
  function one(t,B=boxes()){const b=k().body(t);if(!b||!b.root.parent&&!b.fig)return null;const c=cells(b.fig?b.fig.body.root:b.root);if(!c.length)return null;
    let u=0,o=0;const by={};for(const [x,y] of c){if(x<0||y<0||x>innerWidth||y>innerHeight)o++;else{const h=under(B,x,y);if(h){u++;by[h.id]=(by[h.id]||0)+1}}}
    const X=c.map(p=>p[0]),Y=c.map(p=>p[1]);
    return {id:t.id,kind:t.kind,want:t.data&&t.data.want,under:+(u/c.length).toFixed(3),out:+(o/c.length).toFixed(3),n:c.length,by:Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>k+':'+Math.round(v/c.length*100)).join(' '),box:[Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)]}}
  const all=()=>{const B=boxes();return k().things.map(t=>one(t,B)).filter(Boolean)};
  return {boxes,under,cells,one,all,glass};
})();0`;
// ---- well filled places, with the shapes a child draws along the dots
const FILL = {
  garden: `(()=>{const k=G.kit,T=${J(TREES)},F=${J(FLOWERS)},A=${J(ANIMALS)},R=${J(FRUIT)},W=${J(WINGS)},P=k.port;
    [...k.things].forEach(t=>k.remove(t));k.tray(null);k.mode('play');
    const art=(l,c)=>k.artFrom(l,{tidy:.03,fine:.5,base:c}),add=(kind,want,tab,x,z,s,more={})=>k.add(kind,{x,z,s,data:{v:2,want,grown:1,...more.data},parts:{body:art(tab[want].lines,tab[want].c),...more.parts}}),w=(o,i)=>Object.keys(o)[i%Object.keys(o).length];
    const X=P?1.6:3.9;
    add('tree',w(T,0),T,-X*.8,-2.6,1.6,{parts:{fruit:art([R.apple.lines[0]],'#f2463c')}});add('tree',w(T,1),T,X*.85,-1.4,1.5);add('tree',w(T,2),T,.1,-4,1.4);
    add('flower',w(F,0),F,-X,.9,1.2);add('flower',w(F,1),F,X*.95,1,1.2);add('flower',w(F,2),F,-X*.35,.2,1);add('flower',w(F,3),F,X*.4,-.4,1);
    for(let i=0;i<5;i++)add('animal',w(A,i),A,(i-2)*X*.42,1.4-(i%2)*1.2,1);
    k.add('house',{x:-X*.45,z:-2,s:1.1,data:{want:'house',put:1},parts:{body:art([[[-.6,-.72],[-.6,.12],[-.82,.1],[0,.82],[.8,.12],[.6,.12],[.6,-.72],[-.6,-.72]]],'#ffe9a8')}});
    k.add('fly',{x:.4,z:.6,s:1,data:{},parts:{body:art([W[w(W,0)].lines?W[w(W,0)].lines[0]:W[w(W,0)][0]],'#8f6cf0')}});return k.things.length})()`,
  wild: `(()=>{const k=G.kit,F=${J(FRIENDS)},E=${J(Object.fromEntries(Object.entries(GIFTS9).map(([k, v]) => [k, Object.values(v)[0].line])))},P=k.port;
    [...k.things].forEach(t=>k.remove(t));k.tray(null);k.mode('play');const art=(l,c)=>k.artFrom(l,{tidy:.03,fine:.5,base:c}),shut=(p)=>[...p,p[0]],names=Object.keys(F),X=P?1.5:3.3,C=['#38cfa0','#ff9a4a','#fff4fb','#6fb7ff','#ffd257'];
    [[-X,1.6],[X,1.4],[0,.4],[-X*.6,-1.6],[X*.7,-2]].slice(0,5).forEach(([x,z],i)=>k.add('friend',{x,z,s:1.1,data:{want:names[i%names.length],out:1},parts:{body:art([shut(F[names[i%names.length]].body)],C[i])}}));
    const g=(kind,x,z,s,c)=>k.add(kind,{x,z,s,data:{},parts:{body:art([shut(E[kind])],c)}});
    g('treat',-X*.5,1.9,1,'#ffb066');g('flower',X*.9,.3,1,'#ff8fc4');g('hill',-X*.8,-2,1,'#8fd66a');g('cloud',X*.4,-1.5,1,'#ffffff');return k.things.length})()`,
  dress: `(()=>{const k=G.kit,D=${J(WANTS)};k.tray(null);k.mode('play');const art=(l,c)=>k.artFrom(l,{tidy:.03,fine:.5,base:c}),P=k.port,kid=k.things.filter(t=>t.kind==='child');
    const more=(q,x,z)=>k.add('child',{x,z,data:{...JSON.parse(JSON.stringify(kid[0].data)),k:q}});if(kid.length<2){more('b',P?.62:1.1,.35);more('c',P?-.64:-1.1,.35)}
    const me=k.things.filter(t=>t.kind==='child');[['dress',0,'#ff8fc0'],['crown',0,'#ffc93d'],['cape',1,'#6f7cf0'],['hat',2,'#58b98a']].forEach(([w,i,c])=>k.add('cloth',{data:{want:w,slot:D[w].slot,view:D[w].view||'front',on:me[i].id},parts:{body:art([D[w].lines[0]],c)}}));
    k.add('cloth',{x:P?-.95:-1.9,z:-1,data:{want:'dress',slot:'body',view:'front',on:null},parts:{body:art([D.dress.lines[0]],'#8fe3a0')}});
    const star=Array.from({length:21},(_,i)=>{const a=i/20*6.283;return [Math.sin(a)*(i%4<2?.7:.45),Math.cos(a)*(i%4<2?.7:.45)]});
    k.add('piece',{x:P?.95:1.9,z:-1.1,s:1,data:{},parts:{body:art([star],'#ffd257')}});k.add('piece',{x:P?-1:-2,z:.5,s:.8,data:{},parts:{body:art([star],'#ff9ed2')}});return k.things.length})()`,
};
await T.ev(PAGE);
if (world === 'wild') await T.first(), await T.act('chosen').catch(() => {});
if (world === 'dress' && (await T.has('kid-a'))) await T.act('kid-a'), await z(400);
if ((await T.d()).stage === 'draw' && (await T.has('back'))) await T.act('back');
if ((await T.d()).stage === 'draw') await T.free(), await T.draw(FRUIT.apple.lines[0]), await T.act('ready'), await z(900), (await T.has('done')) && (await T.act('done')), await z(500);
if (world === 'dress') await T.ev(`G.kit.things.filter(t=>t.kind==='cloth').forEach(t=>G.kit.remove(t));0`);
console.log('  things', await T.ev(FILL[world]));
await T.until('!G.debug().waiting', 20000);
await z(5000);

const LIMIT = { play: 0.2, chosen: 0.06 },
  sum = {};
const show = (l) => l.map((q) => `${q.kind}${q.want ? '/' + q.want : ''} ${Math.round(q.under * 100)}%${q.out ? ' out ' + Math.round(q.out * 100) + '%' : ''} (${q.by})`).join(', ');
const note = (n, l, limit) => {
  const m = Math.max(0, ...l.map((q) => q.under));
  sum[n] = Math.round(m * 100);
  const bad = l.filter((q) => q.under > limit);
  if (process.env.LOOK) console.log(`  ${n}: most ${Math.round(m * 100)}%`, show(l.filter((q) => q.under > 0.03)));
  else T.ok(`${n}: most covered ${Math.round(m * 100)} % (limit ${Math.round(limit * 100)} %) ${show(bad)}`, !bad.length);
};
/** Over some seconds: everybody walks about. What counts is how much of a thing lies under buttons on the average, and at worst. */
async function during(ms) {
  const A = new Map();
  let n = 0;
  for (const e = Date.now() + ms; Date.now() < e; await z(350)) {
    n++;
    for (const q of await T.ev('CV.all()')) {
      const a = A.get(q.id) || { ...q, under: 0, out: 0, most: 0 };
      a.under += q.under;
      a.out += q.out;
      if (q.under >= a.most) (a.most = q.under), (a.by = q.by);
      A.set(q.id, a);
    }
  }
  return [...A.values()].map((a) => ({ ...a, under: a.under / n, out: a.out / n }));
}
const want = (s) => !only || only.includes(s);
if (want('play')) {
  const l = await during(12000);
  if (pics) await T.pic('play');
  note('play', l.filter((q) => q.kind !== 'wall' && !(q.kind === 'cloth' && q.n < 4)), LIMIT.play);
  console.log('   mean', Math.round((l.reduce((a, q) => a + q.under, 0) / l.length) * 100), '%  row begins at', await T.ev(`Math.round((document.querySelector('.row')||{getBoundingClientRect:()=>({top:0})}).getBoundingClientRect().top)`));
}
const things = await T.ev('G.kit.things.map(t=>({id:t.id,kind:t.kind,want:t.data.want}))');
if (want('chosen')) {
  const seen = {};
  for (const t of things) {
    if ((seen[t.kind] = (seen[t.kind] || 0) + 1) > (process.env.EACH || 2)) continue;
    await T.ev(`(()=>{const k=G.kit;k.choose(null);k.choose(k.find('${t.id}'));return 0})()`);
    await z(2600);
    const q = await T.ev(`(()=>{const q=CV.one(G.kit.find('${t.id}')),g=G.debug().grip;if(q&&g){const B=CV.boxes();q.grip=!!CV.under(B,...g)||g[0]<20||g[1]<20||g[0]>innerWidth-20||g[1]>innerHeight-20}return q})()`);
    if (!q) continue;
    if (pics) await T.pic('chosen-' + t.kind + seen[t.kind]);
    note(`chosen ${t.kind}/${t.want || ''}`, [q], LIMIT.chosen);
    if (q.out > 0.05) console.log('   out of the glass', q.out, q.box.map(Math.round).join());
    if (q.grip !== undefined && !process.env.LOOK) T.ok('   its handle is free', !q.grip);
    else if (q.grip === true) console.log('   HANDLE COVERED');
  }
  await T.ev('G.kit.choose(null);0');
}
// ---- let go where buttons are, made as big as it gets, and the modes in which one works on a thing
if (want('hands')) {
  const kind = { garden: 'animal', wild: 'friend', dress: 'piece' }[world],
    one = async (id, name, limit) => {
      const q = await T.ev(`CV.one(G.kit.find('${id}'))`);
      if (q) note(name, [q], limit);
      if (pics) await T.pic(name.replace(/[^a-z]+/gi, '-'));
    },
    ids = things.filter((t) => t.kind === kind).map((t) => t.id);
  for (const [i, to] of ['camera', 'row', 'door'].entries()) {
    await T.ev('G.kit.choose(null);G.kit.tray(null);0');
    await z(1500);
    const id = ids[i % ids.length],
      p = (await T.d()).things.find((q) => q.id === id),
      e = await T.ev(`(()=>{const e=document.querySelector('${to === 'row' ? '.row [data-act]' : `[data-act=${to}]`}').getBoundingClientRect();return [e.x+e.width/2,e.y+e.height*${to === 'row' ? 0.2 : 0.8}]})()`);
    await T.drag(Array.from({ length: 16 }, (_, k) => [p.x + ((e[0] - p.x) * k) / 15, p.y + ((e[1] - p.y) * k) / 15]), 30);
    await z(3200);
    await one(id, `let go at ${to}`, LIMIT.play);
  }
  const big = things.find((t) => t.kind === { garden: 'tree', wild: 'friend', dress: 'piece' }[world]);
  await T.ev(`(()=>{const k=G.kit,t=k.find('${big.id}');k.choose(null);k.choose(t);return 0})()`);
  await z(400);
  for (let i = 0; i < 4; i++) if (await T.has('bigger')) await T.act('bigger');
  await z(2600);
  await one(big.id, 'made bigger', 0.12);
  for (const a of { garden: ['grows', 'pull'], wild: ['parts'], dress: [] }[world]) {
    await T.ev(`(()=>{const k=G.kit;k.mode('play');k.choose(k.find('${big.id}'));return 0})()`);
    await z(1500);
    if (!(await T.has(a))) continue;
    await T.act(a);
    await z(2600);
    await one(big.id, 'mode ' + a, 0.12);
  }
  await T.ev("G.kit.mode('play');0");
  if (world === 'wild') {
    await z(900);
    await T.act('new-egg');
    await z(900);
    await T.act('done');
    await z(2600);
    if (pics) await T.pic('who');
    note('an egg waits', (await T.ev('CV.all()')).filter((q) => q.id === '' + q.id && q.kind === 'friend').slice(-1), 0.06);
  }
}
const PAPER = `(()=>{const P=G.debug().paper;if(!P)return null;const B=CV.boxes();let n=0,u=0;for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){n++;const x=P[0]+i/10*P[2],y=P[1]+j/10*P[2];if(CV.under(B,x,y)||x<0||y<0||x>innerWidth||y>innerHeight)u++}return [u/n,...P]})()`;
if (want('paper')) {
  for (const k of { garden: ['tree', 'animal'], wild: ['treat'], dress: ['cloth', 'piece'] }[world]) {
    await T.ev(`G.kit.begin({kind:'${k}',data:{}});0`);
    await z(1500);
    const p = await T.ev(PAPER);
    if (pics) await T.pic('paper-' + k);
    if (process.env.LOOK) console.log('  paper', k, p);
    else T.ok(`paper of ${k}: ${Math.round(p[0] * 100)} % under buttons`, p[0] < 0.02);
    await T.draw(FRUIT.apple.lines[0]);
    await T.act('ready');
    await z(900);
    if ((await T.d()).stage === 'paint') {
      const q = await T.ev(PAPER);
      if (pics) await T.pic('paint-' + k);
      if (process.env.LOOK) console.log('  painting', k, q);
      else T.ok(`painting ${k}: ${Math.round(q[0] * 100)} % under buttons`, q[0] < 0.02);
      await T.act('done');
      await z(1200);
    }
    await T.ev('G.kit.mode("play");0');
  }
}
if (want('trays')) {
  const S = {
    garden: ['make-play', 'rain'],
    wild: ['gifts'],
    dress: null,
  }[world] || (await T.buttons()).split(',').filter((b) => !['back', 'camera', 'door', 'grown', 'sound', 'time'].includes(b));
  for (const a of S) {
    await T.ev('G.kit.choose(null);G.kit.tray(null);G.kit.mode("play");0');
    await z(900);
    if (!(await T.has(a))) continue;
    await T.act(a);
    await z(2600);
    const l = await T.ev('CV.all()'),
      d = await T.d();
    if (pics) await T.pic('tray-' + a);
    console.log(`  after ${a}: stage ${d.stage}, tray ${d.tray}, row at ${await T.ev(`Math.round((document.querySelector('.row')||{getBoundingClientRect:()=>({top:-1})}).getBoundingClientRect().top)`)}; covered`, show(l.filter((q) => q.under > 0.1)));
  }
}
console.log('SUM', world, size, J(sum));
await T.clean();
process.exit((await T.end()) ? 1 : 0);
