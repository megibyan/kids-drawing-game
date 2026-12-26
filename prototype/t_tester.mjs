// What a tester of 5 to 6 years found: a crest is no spider, the rainbow shows all its colours, corners stay corners, an undone eye is gone, a pattern is always seen.
// [PAGE=out/w-wild.html] node t_tester.mjs [size] [checks 12345]      garden and dress: node t_tester.mjs 402x874 2 garden
import { open } from './kit_test.mjs';
const [, , size = '402x874', which = '12345', world = 'wild'] = process.argv,
  T = await open({ world, size, name: 'tester' }),
  z = (ms) => new Promise((r) => setTimeout(r, ms)),
  wob = (p, a = 0.008) => p.flatMap((q, i) => (i ? Array.from({ length: 5 }, (_, k) => [p[i - 1][0] + ((q[0] - p[i - 1][0]) * (k + 1)) / 5 + a * Math.sin(i * 2 + k), p[i - 1][1] + ((q[1] - p[i - 1][1]) * (k + 1)) / 5 + a * Math.cos(i + k)]) : [q])),
  D = [[-0.9, -0.35], [-0.6, -0.1], [-0.5, 0.25], [-0.35, 0], [-0.22, 0.45], [-0.05, 0.1], [0.08, 0.55], [0.2, 0.15], [0.32, 0.6], [0.4, 0.35], [0.5, 0.65], [0.8, 0.6], [0.85, 0.4], [0.6, 0.32], [0.55, 0], [0.5, -0.25], [0.5, -0.7], [0.3, -0.7], [0.25, -0.35], [-0.15, -0.35], [-0.2, -0.7], [-0.4, -0.7], [-0.4, -0.35], [-0.88, -0.36]],
  eye = Array.from({ length: 12 }, (_, i) => [0.68 + 0.04 * Math.cos(i * 0.6), 0.52 + 0.04 * Math.sin(i * 0.6)]),
  has = (n) => which.includes(n),
  home = async () => {
    for (let i = 0; i < 6 && (await T.d()).stage !== 'play'; i++) (await T.act((await T.has('back')) ? 'back' : 'done').catch(() => {}), await z(400));
  },
  paint = async (l, ms = 5) => {
    const { paper: P } = await T.d();
    await T.finger(l.map(([a, b]) => [P[0] + a * P[2], P[1] - b * P[2]]), ms);
    await z(300);
  },
  /** The free pencil of a new friend, with 1, 2 or 3 dots of help. */
  pencil = async (dots) => {
    await home();
    await T.ev(`G.kit.things.slice().forEach(t=>G.kit.remove(t));0`);
    await T.act('new-egg');
    await z(700);
    await T.act('done');
    await z(900);
    await T.act('want-free');
    await z(700);
    for (let i = 0; i < 3 && (await T.ev(`JSON.parse(localStorage.getItem('play-help')||'{"tidy":0.12}').tidy`)) !== [0, 0.12, 1][dots - 1]; i++) (await T.act('help'), await z(300));
  },
  /** How much of the painted shape each of the six colours of the rainbow has, in per cent. */
  colours = (art) =>
    T.ev(`(()=>{const a=${art},g=a.tex.getContext('2d'),p=new Path2D();a.points.forEach(([x,y])=>p.lineTo(256+x*222.6,256-y*222.6));const I=g.getImageData(0,0,512,512).data,o=[0,0,0,0,0,0];let n=0;
      for(let y=4;y<512;y+=8)for(let x=4;x<512;x+=8)if(g.isPointInPath(p,x,y)){const k=(y*512+x)*4,[r,h,b]=[I[k],I[k+1],I[k+2]],M=Math.max(r,h,b),m=Math.min(r,h,b);n++;if(M-m<40)continue;const t=(M===r?((h-b)/(M-m)+6)%6:M===h?(b-r)/(M-m)+2:(r-h)/(M-m)+4);o[Math.floor((t+.5)%6)]++}
      return o.map(v=>Math.round(100*v/n))})()`),
  table = async (part) => {
    await T.ev(`G.kit.recolour([...G.kit.things].reverse().find(t=>t.art||t.parts&&t.parts${part ? `['${part}']` : ''})${part ? `,'${part}'` : ''});0`);
    await T.until(async () => (await T.d()).stage === 'paint', 3000);
    await z(500);
  };
if (has('1')) {
  await home();
  const bad = await T.ev(`(()=>{const D=${JSON.stringify(D)},bad=[];let n=0;
    for(const turn of [1,-1])for(const from of [2,4,0])for(const high of [.7,1,1.25])for(const tidy of [0,.12]){
      const L=D.filter((p,i)=>!(from&&i>1&&i<2+from)).map(([x,y],i)=>[x*turn,y>.2&&x<.35?y*high:y]),S=[L.flatMap((q,i)=>i?[.25,.5,.75,1].map(k=>[L[i-1][0]+(q[0]-L[i-1][0])*k,L[i-1][1]+(q[1]-L[i-1][1])*k]):[q])];
      const a=G.kit.artFrom(S,{tidy,fine:tidy?.5:1}),t=G.kit.add('friend',{parts:{egg:a,body:a},data:{want:'free',out:1},x:0,z:.6}),c=G.kit.body(t).friend,b=c.plan.box,e=c.plan.eyes[0],u=(e.x-b.x0)/b.w,v=(e.y-b.y0)/b.h;
      n++;const f=c.plan.fit,A=a.frame,ex=((e.x-f.x)/f.k)*A.s+A.x,ey=((e.y-f.y)/f.k)*A.s+A.y;if(Math.hypot(ex-.68*turn,ey-.46)>.24)bad.push([turn,from,high,tidy,+u.toFixed(2),+v.toFixed(2),c.plan.view,c.plan.limbs.map(l=>l.kind+[l.base[0],l.base[1],l.end[0],l.end[1],l.far,l.size,l.fatEnd].map(v=>'_'+v.toFixed(2)).join('')).join('/'),'box',b.x0.toFixed(2),b.x1.toFixed(2),b.y0.toFixed(2),b.y1.toFixed(2)].join(' '));G.kit.remove(t)}
    return JSON.stringify([n,...bad])})()`);
  T.ok('1 the eye is on the head: wrong ' + (JSON.parse(bad).length - 1) + ' of ' + JSON.parse(bad)[0] + ' ' + bad.slice(0, 400), JSON.parse(bad).length === 1);
}
if (has('3') || has('1')) {
  for (const dots of [1, 2, 3]) {
    await pencil(dots);
    await paint(wob(D));
    if (dots < 3) await T.pic('paper-' + dots);
    await T.act('ready');
    await z(900);
    await T.pic('table-' + dots);
    await T.act('done');
    await T.until(() => T.ev(`!!(G.kit.things[0]||{data:{}}).data.out`), 12000);
    await z(1500);
    // how deep the notches between the points still are, compared with the drawing
    const deep = await T.ev(`(()=>{const a=G.kit.things[0].parts.body,f=a.frame,P=a.points.map(([x,y])=>[f.x+x*f.s,f.y+y*f.s]),D=${JSON.stringify(D)},near=(q)=>Math.min(...P.map(p=>Math.hypot(p[0]-q[0],p[1]-q[1])));
      return JSON.stringify({tips:[2,4,6,8].map(i=>+near(D[i]).toFixed(3)),notches:[3,5,7].map(i=>+near(D[i]).toFixed(3))})})()`),
      q = JSON.parse(deep),
      most = Math.max(...q.tips, ...q.notches);
    if (dots < 3) T.ok(`3 at ${dots} dot(s) every corner is where it was drawn, ${deep}`, most < [0.11, 0.25][dots - 1]);
    await T.ev(`(()=>{const t=G.kit.things[0];G.kit.state.dress={id:t.id,part:null};G.kit.mode('parts');return 0})()`);
    await z(1500);
    await T.pic('close-' + dots);
    const e = await T.ev(`(()=>{const a=G.kit.things[0].parts.body,p=G.kit.body(G.kit.things[0]).friend.plan,e=p.eyes[0];return [((e.x-p.fit.x)/p.fit.k)*a.frame.s+a.frame.x,((e.y-p.fit.y)/p.fit.k)*a.frame.s+a.frame.y].map(v=>+v.toFixed(2))})()`);
    if (process.env.WHY) console.log(await T.ev(`JSON.stringify(G.kit.body(G.kit.things[0]).friend.plan.limbs.map(l=>[l.kind,l.base,l.end,l.far,l.size,l.fatEnd,l.a]))+JSON.stringify(G.kit.body(G.kit.things[0]).friend.plan.box)+G.kit.body(G.kit.things[0]).friend.plan.legs.length+JSON.stringify(G.kit.body(G.kit.things[0]).friend.plan.ears)`));
    T.ok(`1 at ${dots} dot(s) the eye is on the head: ${e}`, Math.hypot(e[0] - 0.68, e[1] - 0.46) < 0.24);
    await T.ev(`G.kit.mode('play');0`);
    await z(400);
  }
}
if (has('4')) {
  await pencil(1);
  await paint(wob(D));
  await paint(eye);
  await T.act('ready');
  await z(800);
  await T.act('reshape');
  await z(800);
  await T.act('unline');
  await z(400);
  await T.act('ready');
  await z(900);
  await T.pic('undone');
  await T.act('done');
  await T.until(() => T.ev(`!!(G.kit.things[0]||{data:{}}).data.out`), 12000);
  const q = await T.ev(`(()=>{const a=G.kit.things[0].parts.body,I=a.tex.getContext('2d').getImageData(0,0,512,512).data;let n=0;for(let i=0;i<I.length;i+=4)if(Math.abs(I[i]-I[0])+Math.abs(I[i+1]-I[1])+Math.abs(I[i+2]-I[2])>24)n++;return [!!a.relief,n]})()`);
  T.ok('4 the undone eye is gone: ' + JSON.stringify(q), !q[0] && q[1] === 0);
}
if (has('2')) {
  await home();
  const things = {
    wild: `const L=[[-.7,-.2],[-.3,.2],[.3,.3],[.7,.1],[.6,-.4],[-.5,-.5],[-.7,-.2]],a=G.kit.artFrom([L],{}),h=G.kit.artFrom([[[0,0],[.1,.7],[.2,0],[0,0]]],{});G.kit.add('friend',{parts:{egg:a,body:a,horn:h},data:{want:'free',out:1},x:0,z:.6})`,
    garden: `const L=[[-.7,-.2],[-.3,.2],[.3,.3],[.7,.1],[.6,-.4],[-.5,-.5],[-.7,-.2]];G.kit.add('animal',{art:G.kit.artFrom([L],{}),x:0,z:.6,s:1})`,
  }[world];
  if (world === 'dress') await T.make(process.argv[5]);
  if (things) await T.ev(`(()=>{G.kit.things.slice().forEach(t=>G.kit.remove(t));${things};return 0})()`);
  await z(500);
  for (const part of world === 'wild' ? ['body', 'horn'] : ['']) {
    await table(part);
    await T.act('col-11');
    await T.act('fill');
    await z(300);
    await T.pic('rainbow-' + (part || world));
    await T.act('done');
    await z(700);
    const l = await colours(part ? `G.kit.things[0].parts.${part}` : '[...G.kit.things].reverse().find(t=>t.art).art');
    T.ok(`2 ${part || world}: all six colours, ${l} %`, Math.min(...l) >= 4);
    await home();
  }
}
if (has('5') && world === 'wild') {
  await home();
  await T.ev(`(()=>{G.kit.things.slice().forEach(t=>G.kit.remove(t));const L=[[-.7,-.5],[-.7,.5],[.7,.5],[.7,-.5],[-.7,-.5]],a=G.kit.artFrom([L],{});G.kit.add('friend',{parts:{egg:a,body:a},data:{want:'free',out:1},x:0,z:.6});return 0})()`);
  await z(400);
  for (const [name, col, pat] of [['purple', 6, 'dots'], ['black', 10, 'stripes'], ['white', 9, 'hearts'], ['yellow', 2, 'stars'], ['rainbow', 11, 'checks']]) {
    await table('body');
    await T.act('col-' + col);
    await T.act('fill');
    await z(200);
    await T.act('done');
    await z(500);
    await T.ev(`window.B9=G.kit.things[0].parts.body.tex.getContext('2d').getImageData(0,0,512,512).data;0`);
    await table('body');
    await T.act('col-' + col);
    await T.act('patterns');
    await T.act('pat-' + pat);
    await z(300);
    if (col === 6 || col === 11) await T.pic('pattern-' + name);
    await T.act('close-tray').catch(() => {});
    await T.act('done');
    await z(500);
    const n = await T.ev(`(()=>{const A=window.B9,B=G.kit.things[0].parts.body.tex.getContext('2d').getImageData(0,0,512,512).data;let n=0;for(let i=0;i<A.length;i+=4)if(Math.hypot(A[i]-B[i],A[i+1]-B[i+1],A[i+2]-B[i+2])>50)n++;return Math.round(100*n/262144)})()`);
    T.ok(`5 ${pat} in ${name} on ${name} are seen: ${n} % of the sheet`, n >= 5);
  }
}
await T.clean();
process.exit((await T.end()) ? 1 : 0);
