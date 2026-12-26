// Pictures of the real game for the store, the door and the README. No text in them, no photo.   node store.mjs <what> <size>:<dpr> [out folder]
//   what: garden | wild | dress | alive-a (the drawing) | alive-b (what became of it)       BARE=1 without the buttons        ZOOM=.8 closer
//   store sizes: 440x956:3 = 1320 x 2868 (iPhone 6.9), 1032x1376:2 = 2064 x 2752 (iPad 13).   Christmas: shots.mjs; the joined picture: store-join.swift
import { writeFileSync, mkdirSync } from 'node:fs';
const [what = 'garden', sz = '440x956:3', dir = 'out/store'] = process.argv.slice(2), [size, dpr = '2'] = sz.split(':'), [W, H] = size.split('x').map(Number), port = H > W, wide = W > H * 1.2;
process.env.DPR = dpr; mkdirSync(dir, { recursive: true });
const { open } = await import('./kit_test.mjs');
const world = what.startsWith('alive') ? 'wild' : what, T = await open({ world, size, hash: 'de&notch', name: 'store', page: `out/w-${world}.html`, seed: `()=>{Object.defineProperty(window,'devicePixelRatio',{get:()=>2})}` });

const HELP = `(()=>{const k=G.kit;window.K=k;
 const sm=(p,shut=true)=>{const o=[],n=p.length,q=(i)=>shut?p[(i+n)%n]:p[Math.max(0,Math.min(n-1,i))];for(let i=0;i<(shut?n:n-1);i++)for(let j=0;j<8;j++){const t=j/8,[a,b,c,d]=[q(i-1),q(i),q(i+1),q(i+2)];o.push([0,1].map(v=>.5*(2*b[v]+(c[v]-a[v])*t+(2*a[v]-5*b[v]+4*c[v]-d[v])*t*t+(3*b[v]-a[v]-3*c[v]+d[v])*t*t*t)))}if(shut)o.push(o[0]);return o};
 window.sm=sm;
 window.art=(lines,base,paint,o={})=>{const a=k.artFrom([].concat(lines),{tidy:.06,base,...o});if(paint){const g=a.tex.getContext('2d');g.save();g.translate(256,256);g.scale(512/2.3,-512/2.3);paint(g,a);g.restore()}return a};
 window.dots=(c,n=26,r=.07)=>(g)=>{g.fillStyle=c;for(let i=0;i<n;i++){g.beginPath();g.arc(((i*.618)%1)*2-1,((i*.382+.13*(i%5))%1)*2-1,r*(.8+.4*((i*.7)%1)),0,7);g.fill()}};
 window.stripes=(cs,w=.12)=>(g)=>{let i=0;for(let y=1.1;y>-1.1;y-=w){g.fillStyle=cs[i++%cs.length];g.fillRect(-1.2,y-w,2.4,w+.01)}};
 return 0})()`;
await T.ev(HELP);
const SHAPE = `const flip=(l)=>sm(l.map(([x,y])=>[-x,y])),fl=(l)=>l.map(([x,y])=>[-x,y]);const S={
 cat:sm([[-.5,-.8],[-.62,-.2],[-.6,.3],[-.62,.82],[-.3,.56],[0,.6],[.3,.56],[.62,.82],[.6,.3],[.62,-.2],[.5,-.8],[0,-.86]]),
 bunny:sm([[-.42,-.8],[-.56,-.3],[-.5,.12],[-.42,.3],[-.5,.85],[-.36,1],[-.2,.8],[-.14,.4],[.14,.4],[.2,.8],[.36,1],[.5,.85],[.42,.3],[.5,.12],[.56,-.3],[.42,-.8],[0,-.86]]),
 long:sm([[-.98,.1],[-.78,.12],[-.52,.18],[-.3,.24],[-.06,.18],[.04,.34],[.02,.62],[.12,.9],[.42,1.02],[.76,.96],[.95,.74],[.9,.48],[.68,.36],[.5,.28],[.48,.04],[.42,-.24],[.42,-.66],[.12,-.68],[.06,-.38],[-.16,-.38],[-.24,-.68],[-.53,-.64],[-.58,-.3],[-.74,-.12]]),
 pony:sm([[-.8,.14],[-.6,.24],[-.2,.2],[.1,.24],[.2,.52],[.3,.86],[.42,1],[.56,.88],[.88,.66],[.9,.46],[.7,.38],[.56,.34],[.5,.06],[.46,-.28],[.44,-.8],[.2,-.8],[.16,-.34],[-.32,-.34],[-.38,-.8],[-.62,-.8],[-.64,-.2]]),
 tri:sm([[-.95,-.05],[-.6,.2],[-.2,.36],[.15,.3],[.3,.56],[.55,.62],[.8,.4],[.96,.1],[.8,-.08],[.5,-.06],[.46,-.3],[.44,-.7],[.16,-.7],[.1,-.36],[-.2,-.36],[-.26,-.7],[-.54,-.7],[-.56,-.26],[-.76,-.14]]),
 tree:sm([[-.1,-.95],[-.09,-.5],[-.2,-.34],[-.5,-.36],[-.74,-.12],[-.76,.2],[-.6,.42],[-.54,.7],[-.2,.86],[.08,.96],[.4,.84],[.62,.6],[.74,.3],[.76,-.06],[.52,-.34],[.22,-.34],[.09,-.5],[.1,-.95]]),
 flower:[...Array.from({length:61},(_,i)=>{const a=i/60*6.283,r=.36*(1+.22*Math.cos(a*6));return [Math.sin(a)*r,.35-Math.cos(a)*r]}),[0,0],[.03,-.8]],
 apple:Array.from({length:40},(_,i)=>[Math.sin(i/39*6.283)*.6,Math.cos(i/39*6.283)*.56]),
 star:Array.from({length:11},(_,i)=>{const a=i/10*6.283,r=i%2?.42:.85;return [Math.sin(a)*r,Math.cos(a)*r]}),
 heart:sm([[0,-.8],[-.7,-.1],[-.72,.42],[-.36,.62],[0,.34],[.36,.62],[.72,.42],[.7,-.1]])};`;
const SCENE = {
  garden: () => `${SHAPE}[...K.things].forEach(t=>K.remove(t));const P=${port};
   const add=(kind,parts,x,z,s,data={})=>K.add(kind,{parts,x,z,s,data:{grown:1,...data}});
   add('tree',{body:art([S.tree],'#4fae4a'),fruit:art([S.apple],'#e8323e')},P?-.1:-1.5,P?-1.7:-1.1,P?1.55:1.5);
   add('flower',{body:art([S.flower],'#ff7fbf')},P?1.0:.55,P?-.3:-.6,P?.95:1.0);add('flower',{body:art([S.flower],'#ffb02e')},P?-1.15:2.7,P?.3:-.3,P?.75:.85);if(!P)add('flower',{body:art([S.flower],'#9a6cf0')},-3.1,.2,.8);
   add('animal',{body:art([S.bunny],'#fff6ea',(g)=>{g.fillStyle='#ffb3c4';for(const s of[-1,1]){g.beginPath();g.ellipse(s*.34,.72,.07,.2,0,0,7);g.fill()}})},P?-.62:-.15,P?1.7:1.6,P?1.05:1.2);
   add('animal',{body:art([S.cat],'#ff9a3d',stripes(['#ff9a3d','#ff9a3d','#e8741f'],.13))},P?.62:1.35,P?1.9:1.7,P?1.05:1.2);`,
  wild: () => `${SHAPE}[...K.things].forEach(t=>K.remove(t));const P=${port};
   const add=(parts,x,z,s,d)=>K.add('friend',{parts,x,z,s,data:{out:1,...d}});
   K.add('rainbow',{art:art([sm([[-.98,-.4],[-.9,.1],[-.6,.5],[0,.7],[.6,.5],[.9,.1],[.98,-.4],[.6,-.4],[.5,-.05],[.3,.18],[0,.28],[-.3,.18],[-.5,-.05],[-.6,-.4]])],'#ffffff',(g)=>{['#ff5a6a','#ff9d3d','#ffd93d','#5ccf72','#4fb0ff','#8f6cf0'].forEach((c,i)=>{g.fillStyle=c;g.beginPath();g.arc(0,-.42,1.12-i*.075,0,7);g.fill()})},{finish:'wool'}),x:P?0:.2,z:P?-3.6:-1.9,s:P?1.6:1.65});
   add({body:art([S.long],'#22c79f',dots('#ffe14a',22,.075)),spikes:art([sm([[-.7,.1],[-.6,.42],[-.46,.2],[-.32,.56],[-.18,.22],[-.04,.55],[.0,.3]],false)],'#ff7a3d')},P?-.74:-1.5,P?1.15:.3,P?1.25:1.5,{dino:1});
   add({body:art([S.pony],'#ffffff',dots('#ffd0ea',10,.06)),horn:art([([[.44,.94],[.62,1.5],[.66,.86],[.44,.94]])],'#ffc21a'),mane:art([sm([[.36,.98],[.2,.86],[.1,.6],[.02,.3],[.14,.28],[.24,.5],[.32,.78]])],'#ff6fb5'),tail:art([sm([[-.76,.2],[-1.0,.1],[-1.12,-.2],[-1.0,-.42],[-.9,-.2],[-.74,.02]])],'#8f6cf0')},P?.66:1.45,P?1.9:.7,P?1.1:1.4,{uni:1});
   if(!P)add({body:art([S.tri],'#ff9a4a',dots('#c9501a',14,.06))},3.2,-.5,1.0,{dino:1});`,
  one: () => `${SHAPE}[...K.things].forEach(t=>K.remove(t));K.add('friend',{parts:{body:art([S.long],'#22c79f',dots('#ffe14a',22,.075))},x:0,z:${port ? 1.4 : 1.2},s:${port ? 1.9 : 1.9},data:{out:1,dino:1}});`,
  dress: () => `const first=K.things.find(t=>t.kind==='child');[...K.things].forEach(t=>t!==first&&K.remove(t));const P=${port};
   const both=(h)=>[...h,...h.map(([x,y])=>[-x,y]).reverse()],line=(p)=>{const o=[];for(let i=1;i<p.length;i++)for(let j=0;j<8;j++)o.push([p[i-1][0]+(p[i][0]-p[i-1][0])*j/8,p[i-1][1]+(p[i][1]-p[i-1][1])*j/8]);o.push(p[p.length-1]);return o},L=(h)=>[line([...both(h),h[0]])];
   const kid=(k,x,z,t)=>{if(t){t.x=x;t.z=z;K.remake(t);K.state.cur=t.id;return t.id}return K.add('child',{x,z,data:{k}}).id},wear=(on,slot,h,c,paint,fin,view='front')=>K.add('cloth',{art:art(L(h),c,paint,{finish:fin||'glass'}),data:{on,view,slot,fixed:1}});
   const D=[[0,.03],[-.12,.08],[-.3,.02],[-.32,-.09],[-.17,-.07],[-.15,-.22],[-.4,-.64],[0,-.68]],C=[[0,.86],[-.15,.62],[-.31,.8],[-.26,.44],[0,.42]],T=[[0,.03],[-.11,.08],[-.42,-.02],[-.38,-.16],[-.18,-.08],[-.18,-.34],[0,-.35]],B=[[0,-.2],[-.17,-.2],[-.22,-.74],[-.045,-.75],[0,-.42]],Q=[[0,.07],[-.14,.07],[-.3,-.35],[-.44,-.74],[-.2,-.68],[0,-.78]],M=[[0,.34],[-.12,.38],[-.3,.42],[-.25,.21],[-.11,.17],[0,.23]];
   const a=kid('a',P?-.4:-.75,P?.2:.3,first);wear(a,'body',D,'#ff6fb5',dots('#ffffff',30,.07));wear(a,'head',C,'#ffc93d');
   const b=kid('b',P?.42:.7,P?.5:.5);wear(b,'body',T,'#2f7bf0',(g)=>{g.fillStyle='#ffd23d';g.beginPath();for(let i=0;i<10;i++){const q=i*Math.PI/5,r=i%2?.16:.38;g.lineTo(Math.sin(q)*r,-.05+Math.cos(q)*r)}g.fill()});wear(b,'body',B,'#3a56d8');wear(b,'back',Q,'#e8404c',null,null,'back');wear(b,'face',M,'#e8404c');
   if(!P){const c=kid('d',2.1,.1);wear(c,'body',T,'#38b56a',stripes(['#38b56a','#ffe14a'],.2));wear(c,'body',B,'#8a5fd0')}`,
};
// what part of the glass is shown: middle x, middle y, share. Upright, wide, square
const CROP = { garden: [[0.49, 0.51, 0.84], [0.5, 0.5, 1], [0.5, 0.55, 0.8]], wild: [[0.53, 0.52, 0.9], [0.5, 0.5, 1], [0.53, 0.54, 0.86]], dress: [[0.5, 0.48, 0.94], [0.5, 0.5, 1], [0.5, 0.55, 0.7]], 'alive-b': [[0.55, 0.56, 0.95], [0.5, 0.5, 1], [0.5, 0.5, 1]] };
const shoot = async (n) => { const f = `${dir}/${what}-${W * dpr}x${H * dpr}${n || ''}.png`; writeFileSync(f, Buffer.from((await T.s('Page.captureScreenshot', { format: 'png' })).data, 'base64')); console.log('  picture', f); };
const quiet = `(()=>{const k=G.kit;k.choose(null);k.tray(null);const s=document.createElement('style');s.textContent=${process.env.BARE ? "'.xt [data-act],.xt .row,.xt .time,.xt .g,.xt [data-time],.xt button,[data-sign]{visibility:hidden!important}'" : "'[data-sign]{visibility:hidden!important}'"};document.head.append(s);return 0})()`;
try {
  if (world === 'wild') { await T.act('done'); await T.until(async () => (await T.d()).stage === 'draw', 6000); await T.z(400); }
  if (world === 'wild' && what !== 'alive-a') { await T.act('back'); await T.z(500); }
  if (what === 'alive-a') {
    await T.until(async () => (await T.d()).stage === 'draw', 6000);
    const pts = await T.ev(`(()=>{${SHAPE}return S.long})()`);
    await T.draw(pts, 4); await T.z(700);
    if (process.env.BARE) await T.ev(`(()=>{const s=document.createElement('style');s.textContent='.xt button{visibility:hidden!important}';document.head.append(s);return 0})()`);
    await T.z(200); await shoot();
  } else {
    await T.ev(`(()=>{${SCENE[what === 'alive-b' ? 'one' : what]()};return 0})()`);
    if (await T.has('back')) await T.act('back').catch(() => {});
    await T.ev(quiet); await T.z(1500);
    await T.ev(`(()=>{const c=${JSON.stringify(CROP[what] && (port ? CROP[what][0] : wide ? CROP[what][1] : CROP[what][2]) || null)};if(c){const z=c[2]*${+(process.env.ZOOM || 1)},w=${W}*z,h=${H}*z;K.cam.setViewOffset(${W},${H},${W}*c[0]-w/2,${H}*c[1]-h/2,w,h)}
     for(const t of K.things){const b=K.body(t),f=b&&(b.friend||(b.c&&b.c.place&&b.c));if(f){f.hold=true;f.place(t.x,t.z,t.kind==='animal'?Math.PI/2:t.data.uni?Math.PI-.45:.45);f.pose('photo')}}return 0})()`);
    for (let i = 0; i < +(process.env.SHOTS || 3); i++) { await T.z(i ? 700 : 3200); await shoot(i ? '-' + i : ''); }
    console.log(JSON.stringify((await T.d()).things.map((t) => [t.kind, Math.round(t.x), Math.round(t.y)])));
  }
  console.log(JSON.stringify(await T.errors()).slice(0, 500));
} catch (e) { console.log('DRIVER', e.message); await shoot('-stopped'); }
await T.end(); process.exit(0);
