// The shots of the App Store preview. Everything is played with a finger on the glass; what stood there before was put there in the way the game keeps it.
import { TREES, FLOWERS, ANIMALS, FRUIT } from '../garden-want.js';
import { FRIENDS } from '../wild-want.js';
import { WANTS } from '../dress-want.js';
import { SCENES } from './scenes.mjs';
const J = JSON.stringify;
export const hand = (p, a = 0.014, seed = 0) => { const o = []; for (let i = 1; i < p.length; i++) { const n = Math.max(1, Math.round(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / 0.03)); for (let k = 0; k < n; k++) o.push([p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * k) / n, p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * k) / n]); } o.push(p.at(-1)); return o.map(([x, y], i) => [x + a * Math.sin(i * 0.23 + seed) + a * 0.35 * Math.sin(i * 0.9 + seed * 2), y + a * Math.cos(i * 0.19 + seed * 3) + a * 0.35 * Math.cos(i * 1.1)]); };
/** The garden. `at`: tree and swing (none: left out), as [x, z, size]. */
const garden = ({ tree: [tx, tz, ts] = [0.95, -1.0, 1.5], swing: W = [-0.75, -0.5, 1.2] } = {}) => `(()=>{const k=G.kit,{wob,art,spots,shut}=ST;ST.clear();const T=${J(TREES)},F=${J(FLOWERS)},R=${J(FRUIT)};
  const add=(kind,want,tab,x,z,s,o={})=>k.add(kind,{x,z,s,data:{v:2,want,grown:1,...o.data},parts:{body:art(tab[want].lines.map((l,i)=>wob(l,.014,i)),o.c||tab[want].c,o.paint),...o.parts}});
  const tree=add('tree','round',T,${tx},${tz},${ts},{parts:{fruit:art([wob(R.apple.lines[0],.02)],'#f2463c')}});
  const swing=${!!W}&&k.add('swing',{x:${(W||[0,0,1])[0]},z:${(W||[0,0,1])[1]},s:${(W||[0,0,1])[2]},data:{want:'swing'},parts:{body:art([wob([[-.72,-.28],[.72,-.28],[.56,-.66],[-.56,-.66],[-.72,-.28]],.014)],'#ff7eb6',spots('#ffffff',[[-.4,-.45],[0,-.5],[.4,-.45]],.08))}});
  add('flower','sunflower',F,-1.6,.5,.6);add('flower','tulip',F,1.55,.7,.5);window.H9={tree,swing};return 0})()`;
/** The very first drawing has no way back on the glass until something stands there: then the place is played in. */
const toPlay = async ({ T, ev }) => { await T.z(300); if ((await T.d()).stage === 'draw') { await T.until("!!document.querySelector('[data-act=back]')", 3000); await T.act('back'); } if (!(await T.until("G.debug().stage==='play'", 4000))) throw Error('still ' + (await T.d()).stage); };
const still = '(()=>{const b=G.kit.body(H9.cat);b.fresh=0;b.c.hold=true;return 0})()';
export const SHOTS = {
  cat: {
    world: 'garden',
    async run(F) {
      const { T } = F;
      await F.ev(garden()); await F.ev("G.kit.mode('play');0"); await T.until('!G.debug().waiting', 30000); await T.z(2500);
      await F.ev("G.kit.begin({kind:'animal',data:{want:'cat'}});0"); await T.z(700);
      console.log(J(await F.ev('[G.debug().stage,G.debug().part]')), await T.buttons());
      await F.hold(); await F.skip(400);
      const L = ANIMALS.cat.lines.map((l, i) => hand(l, 0.012, i));
      await F.draw(L, 44); await F.play(3);
      await F.skip(400); await F.act('ready');
      await F.until("G.debug().stage==='paint'"); await F.skip(700);
      console.log(await T.buttons());
      await F.act('col-1', { k: 2 }); await F.act('fill', { k: 2 }); await F.play(6);
      await F.skip(600); await F.act('done', { k: 2 });
      await F.play(75);
    },
  },
  feed: {
    world: 'garden',
    async run(F) {
      const { T } = F;
      await F.ev(garden({ tree: [0.75, -0.7, 1.6], swing: null }));
      await F.ev(`(()=>{const A=${J(ANIMALS)},{art,wob}=ST,k=G.kit;H9.cat=k.add('animal',{x:-.8,z:1.0,s:1.35,data:{want:'cat',v:2,grown:1},parts:{body:art(A.cat.lines.map((l,i)=>wob(l,.012,i)),'#ff8a2a')}});return 0})()`);
      await F.ev(still); await toPlay(F); await F.ev(still); await T.until('!G.debug().waiting', 30000); await T.z(300);
      await F.hold(); await F.ev(still + ';G.kit.body(H9.cat).c.place(-.8, 1, .25);0'); await F.skip(300); // it stands and looks to the tree until it is fed
      const p = await F.ev(`(()=>{const k=G.kit,all=[],f=k.frameOf(H9.cat);for(let y=.2*k.H;y<.75*k.H;y+=6)for(let x=.2*k.W;x<.75*k.W;x+=6)if(k.garden.fruitAt([x,y]))all.push([x,y]);all.sort((a,b)=>b[1]-a[1]);const low=all[0],g=all.filter(q=>Math.hypot(q[0]-low[0],q[1]-low[1])<34),m=[0,1].map(i=>g.reduce((s,q)=>s+q[i],0)/g.length),q=k.frameOf(H9.cat);const u=innerWidth/k.W;return {n:all.length,a:m.map(v=>v*u),c:[q.x*u,q.y*u],w:q.w*u,h:q.h*u}})()`);
      console.log(J(p)); if (!p.n) throw Error('no fruit'); await F.play(4);
      const to = [p.c[0] + 0.4 * p.w, p.c[1] - 0.2 * p.h];
      await F.finger(Array.from({ length: 25 }, (_, i) => { const t = i / 24, e = t * t * (3 - 2 * t); return [p.a[0] + (to[0] - p.a[0]) * e, p.a[1] + (to[1] - p.a[1]) * e - 40 * Math.sin(t * 3.14)]; }), 22);
      await F.play(110);
    },
  },
  swing: {
    world: 'garden',
    async run(F) {
      const { T } = F;
      await F.ev(garden({ tree: [1.15, -1.9, 1.7], swing: [0, 0.7, 1.9] }));
      await F.ev(`(()=>{const A=${J(ANIMALS)},{art,wob}=ST,k=G.kit;H9.cat=k.add('animal',{x:-.9,z:1.4,s:1.5,data:{want:'cat',v:2,grown:1},parts:{body:art(A.cat.lines.map((l,i)=>wob(l,.012,i)),'#ff8a2a')}});return 0})()`);
      await toPlay(F); await T.until('!G.debug().waiting', 30000); await T.z(1000);
      await F.hold(); await F.until("G.kit.garden.play.visits.some(v=>v.kind==='swing'&&v.phase==='on')", 25000); await F.skip(1500);
      await F.play(120);
    },
  },
  hatch: {
    world: 'wild',
    async run(F) {
      const { T } = F, N = { rec: false };
      await T.act('done'); await T.z(500);
      await F.ev(`(()=>{const k=G.kit,{wob,shut,art,spots,bars}=ST,F=${J(FRIENDS)};ST.clear();k.tray(null);k.mode('play');
        const bow=(r,a,b)=>Array.from({length:25},(_,i)=>{const q=a+(b-a)*i/24;return [Math.cos(q)*r,-.42+Math.sin(q)*r]});
        k.add('rainbow',{x:.1,z:-3.4,s:1.7,parts:{body:art([wob(shut([...bow(1,Math.PI,0),...bow(.55,0,Math.PI)]),.012)],'#ffffff',(g)=>{['#ff5a6a','#ff9d3d','#ffd93d','#5ccf72','#4fb0ff','#8f6cf0'].forEach((c,i)=>{g.fillStyle=c;g.beginPath();g.arc(0,-.42,1.12-i*.09,0,7);g.fill()})},{finish:'wool'})}});
        const uni=k.add('friend',{x:1.0,z:.3,s:1.1,data:{want:'unicorn',out:1},parts:{body:art([wob(shut(F.unicorn.body),.016,1)],'#fff4fb',spots('#ff9fd0',[[-.3,-.05],[-.05,.05,.8],[-.45,.05,.7]],.07))}});window.H9={uni};return 0})()`);
      await T.until('!G.debug().waiting', 30000); await T.z(2500); console.log(await T.buttons());
      await F.hold(); await F.skip(300);
      await F.act('new-egg', N); await F.until("G.debug().stage==='paint'"); await F.skip(800);
      await F.act('col-2', N); await F.act('fill', N); await F.skip(800); await F.act('done', N); await F.skip(900); console.log(await T.buttons());
      await F.act('want-longneck', N); await F.skip(700);
      const L = FRIENDS.longneck.body; await F.draw([hand([...L, L[0]], 0.012)], 30, N); await F.skip(500); await F.act('ready', N);
      await F.until("G.debug().stage==='paint'"); await F.skip(800); await F.act('col-4', N); await F.act('fill', N); await F.skip(900); await F.act('done', { k: 2, rec: false });
      await F.play(190);
    },
  },
  dress: {
    world: 'dress',
    async run(F) {
      const { T } = F, W = WANTS;
      await F.ev(`(()=>{const K=G.kit,W=${J(WANTS)},{art,wob}=ST;K.state.set='castle';const first=K.things.find(t=>t.kind==='child');[...K.things].forEach(t=>t!==first&&K.remove(t));const a=K.add('child',{x:0,z:.4,data:{k:'a'}});K.remove(first);
        K.add('cloth',{art:art(W.crown.lines.map((l,i)=>wob(l,.009,i)),'#ffc93d'),data:{on:a.id,want:'crown',view:W.crown.view||'front',slot:W.crown.slot,fixed:1}});K.state.cur=a.id;K.tray(null);return 0})()`);
      await T.until('!G.debug().waiting', 30000); await T.z(2500); console.log(await T.buttons());
      if (await T.has('close-tray')) await T.act('close-tray'); await T.z(500); console.log(await T.buttons());
      await T.act('front'); await T.z(900); console.log(await T.buttons()); if (await T.has('want-dress')) await T.act('want-dress'); await T.z(900);
      await F.hold(); await F.skip(200);
      await F.draw(W.dress.lines.map((l, i) => hand(l, 0.007, i)), 36); await F.play(3); await F.skip(400); await F.act('ready', { k: 2 });
      await F.until("G.debug().stage==='paint'"); await F.skip(700); console.log(await T.buttons());
      await F.act('col-7', { k: 2 }); await F.act('fill', { k: 2 }); await F.play(8); await F.skip(600); await F.act('done', { k: 2 }); await F.play(80);
    },
  },
  xmas: {
    world: 'xmas',
    seed: SCENES[5].seed.replace('sound:false', 'sound:true,lit:true').replace('strings=[0,1]', 'strings=[]'),
    async run(F) {
      const { T } = F;
      await T.until("G.debug().stage==='deco'", 20000); await T.z(6000); console.log(await T.buttons());
      await T.act('string'); await T.z(900); console.log(await T.buttons());
      await F.hold(); await F.skip(300); await F.play(3);
      // round and round the tree, from the lowest toy to the star; on the phone it stands always in the same place
      const at = await F.ev('(()=>{const d=G.debug(),k=innerWidth/d.size[0];return d.at.map(a=>[a[0],a[1]*k,a[2]*k])})()'), top = at.find((a) => a[0]), low = Math.max(...at.map((a) => a[2])), wide = Math.max(...at.map((a) => Math.abs(a[1] - top[1])));
      const [cx, y0, high, side] = F.pad ? [top[1], low - 20, low - top[2] - 70, wide * 0.85] : [221, 585, 330, 118]; console.log(J([top, low, wide]));
      const P = Array.from({ length: 80 }, (_, i) => { const t = i / 79; return [cx + Math.sin(t * 15) * (side * (1 - t) + side * 0.14), y0 - high * t]; });
      await F.finger(P, 62); await F.play(6);
      console.log(await T.buttons());
      await F.act('lamp', { k: 3 }); await F.play(75);
    },
  },
  task: {
    world: 'xmas',
    words: true,
    seed: SCENES[6].seed.replace('sound:false', 'sound:true'),
    async run(F) {
      const { T } = F;
      await T.until("G.debug().stage==='deco'", 20000); await T.z(6000);
      await F.ev("for(const c of document.querySelectorAll('canvas'))if(!c.getContext('webgl2'))c.style.visibility='hidden';0"); // the arrows round the foot of the tree
      const got = await F.ev(`(async()=>{const L=G.learn,z=(ms)=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<150;i++){L.ask();const b=document.querySelector('.ln-b:last-of-type');if(b)b.click();await z(30);const S=[...document.querySelectorAll('.ln .show')].pop(),n=S?S.querySelectorAll('.th').length:0;if(S&&S.querySelectorAll('.heap').length===1&&!S.querySelector('.big,.tap')&&n===6&&!/\\d/.test(document.querySelector('.ln .top p').textContent))return n;if(L.note)L.note.close();document.querySelectorAll('.ln').length&&await z(60)}return 0})()`);
      if (!got) throw Error('no task that counts'); await T.z(1200); await F.hold(); await F.skip(200); await F.play(26);
      const a = await F.ev(`(()=>{const b=[...document.querySelectorAll('.ln .opts button,.ln .opts .o')].find(b=>b.textContent.trim()==='${got}');const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
      await F.tap(a); await F.play(90);
    },
  },
  /** Nothing to see: the music of the garden, half a minute in one piece, laid under the whole film. The shots themselves are taken without music. */
  music: {
    world: 'garden', page: 'play.html', dice: 11, blind: true,
    async run(F) { const { T } = F; await F.ev(garden()); await toPlay(F); await T.z(500); await T.tap(220, 150); await T.z(300); await F.hold(); await F.play(900); },
  },
};
/** The cut: which pictures of which shot, and what is said on them: the place has to be bought, or is free. */
export const CUT = [['cat', 0, 128, 'buy'], ['feed', 2, 112, 'buy'], ['swing', 0, 78, 'buy'], ['hatch', 42, 168, 'buy'], ['dress', 0, 126, 'buy'], ['xmas', 0, 136, 'free'], ['task', 6, 112, 'free']];
export const TAGS = {
  en: { buy: 'One-time purchase', free: 'Free' }, de: { buy: 'Einmaliger Kauf', free: 'Kostenlos' }, fr: { buy: 'Achat unique', free: 'Gratuit' }, it: { buy: 'Acquisto unico', free: 'Gratis' },
  es: { buy: 'Compra única', free: 'Gratis' }, ru: { buy: 'Разовая покупка', free: 'Бесплатно' }, zh: { buy: '一次性购买', free: '免费' },
}; // the same words as in compose.mjs
