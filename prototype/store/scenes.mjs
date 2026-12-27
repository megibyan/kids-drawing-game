// The six scenes. Paper units: -1..1, y up. Shapes come from the game's own dotted outlines (what a child draws along), with a shaky hand, or are free drawings.
import { TREES, FLOWERS, ANIMALS, FRUIT, WINGS } from '../garden-want.js';
import { FRIENDS, GIFTS9 } from '../wild-want.js';
import { WANTS } from '../dress-want.js';
const J = JSON.stringify;
/** Lets the place finish and stand still, then takes the picture. */
const settle = async (T, ms = 2500) => {
  await T.until('!G.debug().waiting', 60000);
  await T.z(ms);
  await T.ev('ST.sharp();new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))).then(()=>0)');
};
const play = async (T) => { await T.ev(`(()=>{const k=G.kit;if(G.debug().stage!=='play')k.mode('play');return 0})()`); };
/** A small hand: slow wander, a little tremble. The same as ST.wob, for lines that are drawn on the glass. */
const hand = (p, a = 0.016, seed = 0) => { const o = []; for (let i = 1; i < p.length; i++) { const n = Math.max(1, Math.round(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / 0.035)); for (let k = 0; k < n; k++) o.push([p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * k) / n, p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * k) / n]); } o.push(p.at(-1)); return o.map(([x, y], i) => [x + a * Math.sin(i * 0.23 + seed) + a * 0.35 * Math.sin(i * 0.9 + seed * 2), y + a * Math.cos(i * 0.19 + seed * 3) + a * 0.35 * Math.cos(i * 1.1)]); };
const ring = (x, y, r, ry = r, n = 18) => Array.from({ length: n + 1 }, (_, i) => [x + Math.sin((i / n) * 6.4) * r, y + Math.cos((i / n) * 6.4) * ry]);
/** The drawing of picture 1: outline and spots. */
const DINO = [hand([...FRIENDS.longneck.body, FRIENDS.longneck.body[0]].map(([x, y]) => [x * 0.93, y * 0.93])), ring(-0.36, -0.12, 0.075, 0.07), ring(-0.06, -0.09, 0.09, 0.08), ring(0.25, -0.14, 0.08, 0.085)];
/** The land of the dinosaurs begins with an egg on the table: past it, into the open. */
const past = async (T) => { await T.act('done'); await T.z(500); await T.ev(`(()=>{ST.clear();G.kit.tray(null);G.kit.mode('play');return 0})()`); };
export const SCENES = {
  // header and search picture: the dinosaur from the side, three pictures of the same moment: with it, without it, and only its shape. half.mjs joins them
  wide: {
    world: 'wild',
    async run(T, o) {
      await past(T);
      await T.ev(`(()=>{const k=G.kit,{wob,shut,art,bars,spots}=ST,F=${J(FRIENDS)},D=${J(DINO)};
        const add=(want,x,z,s,c,paint)=>k.add('friend',{x,z,s,data:{want,out:1},parts:{body:art([wob(shut(F[want].body),.016,x)],c,paint)}});
        const long=k.add('friend',{x:0,z:1,s:${o.dev==='head'?1.55:1.45},data:{want:'longneck',out:1},parts:{body:art(D,'#38cfa0',(g)=>{for(const [i,c] of [[1,'#ffe14a'],[2,'#ff9d3d'],[3,'#ffe14a']]){g.fillStyle=c;g.beginPath();D[i].forEach(([x,y])=>g.lineTo(x,y));g.fill()}})}});
        const uni=add('unicorn',.7,1,1.15,'#fff4fb',spots('#ff9fd0',[[-.3,-.05],[-.05,.05,.8],[-.45,.05,.7]],.07));
        const three=add('threehorn',.2,-1,1.2,'#ff9a4a',bars('#d9581c',[[-.45,.2,-.42,0],[-.25,.28,-.22,.05],[-.05,.28,-.02,.08]],.07));
        window.H9={long,uni,three};return 0})()`);
      await play(T);
      await T.ev('ST.quiet(true);0');
      await settle(T, 1500);
      await T.ev(`(()=>{const {long,uni,three}=H9;ST.stand(long,${o.dev === 'head' ? '-.15' : '-.2'},2.6,.12);ST.stand(uni,${o.dev === 'head' ? '2.45,2.5' : '2.3,2.5'},Math.PI/2+.75);ST.stand(three,1.35,.9,Math.PI/2+.45);ST.crop(${o.dev === 'head' ? '[.505,.665,1.25]' : '[.505,.665,1.2]'});return 0})()`);
      await settle(T, 900);
      await T.ev('CLK.hold();0');
      const still = () => T.ev('(async()=>{for(let i=0;i<4;i++){await CLK.step(0);await CLK.sleep(60)}return 0})()');
      await still(); await o.shot('wide-a');
      await T.ev('H9.root=G.kit.body(H9.long).root;H9.root.visible=false;0');
      await still(); await o.shot('wide-b');
      await T.ev(`(()=>{H9.root.visible=true;const s=G.kit.scene;const keep=new Set();for(let q=H9.root;q;q=q.parent)keep.add(q);const walk=(q)=>{for(const c of q.children){if(c===H9.root||c.isLight||c.isCamera)continue;if(keep.has(c))walk(c);else c.visible=false}};walk(s);s.background=null;s.fog=null;return 0})()`);
      await still(); await o.shot('wide-m');
    },
  },
  '1a': {
    world: 'wild',
    async run(T, o) {
      await past(T);
      await T.ev(`(()=>{const k=G.kit;k.begin({kind:'friend',data:{}});return 0})()`);
      await T.z(800);
      for (const l of DINO.slice(0, -1)) await T.draw(l, 1);
      // the last spot is being drawn: the finger is still down, so only the child's own lines are on the paper
      const [cx, cy, r] = (await T.d()).paper, at = ([x, y]) => [{ x: cx + x * r, y: cy - y * r }], touch = (type, p) => T.s('Input.dispatchTouchEvent', { type, touchPoints: p ? at(p) : [] }), l = DINO.at(-1);
      await touch('touchStart', l[0]);
      for (const p of l.slice(1)) await touch('touchMove', p);
      await T.z(700);
      await o.shot(o.name);
      await touch('touchEnd');
    },
  },
  '1b': {
    world: 'wild',
    async run(T, o) {
      await past(T);
      await T.ev(`(()=>{const D=${J(DINO)},k=G.kit;const t=k.add('friend',{x:0,z:1,s:${o.pad ? 2 : 1.6},data:{want:'longneck',out:1},parts:{body:ST.art(D,'#38cfa0',(g)=>{for(const [i,c] of [[1,'#ffe14a'],[2,'#ff9d3d'],[3,'#ffe14a']]){g.fillStyle=c;g.beginPath();D[i].forEach(([x,y])=>g.lineTo(x,y));g.fill()}})}});window.H9={t};return 0})()`);
      await play(T);
      await T.ev('ST.quiet(true);0');
      await settle(T, 1500);
      await T.ev(`(()=>{ST.stand(H9.t,${o.pad ? '.35,3.4' : '.1,3.7'},Math.PI/2-.95);ST.crop(${o.pad ? '[.5,.42,1]' : '[.5,.42,1]'});return 0})()`);
      await settle(T, 900);
      await o.shot(o.name);
    },
  },
  3: {
    world: 'wild',
    async run(T, o) {
      await past(T);
      await T.ev(`(()=>{const P=${!o.pad},k=G.kit,{wob,shut,ring,art,spots,bars,all,crayon}=ST;ST.clear();
        const F=${J(FRIENDS)};
        const add=(want,x,z,s,c,paint,o={})=>k.add('friend',{x,z,s,data:{want,out:1,...o},parts:{body:art([wob(shut(F[want].body),.016,x)],c,paint)}});
        const bow=(r,a,b)=>Array.from({length:25},(_,i)=>{const q=a+(b-a)*i/24;return [Math.cos(q)*r,-.42+Math.sin(q)*r]});
        k.add('rainbow',{x:P?.1:.2,z:P?-3.4:-2.6,s:P?1.7:2.3,parts:{body:art([wob(shut([...bow(1,Math.PI,0),...bow(.55,0,Math.PI)]),.012)],'#ffffff',(g)=>{['#ff5a6a','#ff9d3d','#ffd93d','#5ccf72','#4fb0ff','#8f6cf0'].forEach((c,i)=>{g.fillStyle=c;g.beginPath();g.arc(0,-.42,1.12-i*.09,0,7);g.fill()})},{finish:'wool'})}});
        const long=add('longneck',-.7,1,P?1.42:1.75,'#38cfa0',spots('#ffe14a',[[-.5,-.05],[-.2,.05,1.2],[.1,-.05],[.35,.1],[.45,.45,.8],[-.75,-.1,.7],[.0,-.3,.8]],.09));
        const uni=add('unicorn',.7,1,P?1.2:1.5,'#fff4fb',spots('#ff9fd0',[[-.3,-.05],[-.05,.05,.8],[-.45,.05,.7]],.07));
        const three=add('threehorn',.2,-1,P?1.1:1.5,'#ff9a4a',bars('#d9581c',[[-.45,.2,-.42,0],[-.25,.28,-.22,.05],[-.05,.28,-.02,.08]],.07));
        window.H9={long,uni,three};return 0})()`);
      await play(T);
      await T.ev('ST.quiet(true);0');
      await settle(T, 1500);
      await T.ev(`(()=>{const {long,uni,three}=H9;ST.stand(long,${o.pad ? '-1.15,2.6' : '-.54,3.0'},Math.PI/2-1.0);ST.stand(uni,${o.pad ? '1.6,3.2' : '.78,3.7'},Math.PI/2+.75);ST.stand(three,${o.pad ? '.62,.3,Math.PI/2+.6' : '-.85,-.2,Math.PI/2-.7'});ST.crop(${o.pad ? '[.5,.45,.97]' : '[.5,.46,.97]'});return 0})()`);
      await settle(T, 900);
      await o.shot(o.name);
    },
  },
  2: {
    world: 'garden',
    async run(T, o) {
      await T.ev(`(()=>{const P=${!o.pad},k=G.kit,{wob,shut,ring,art,spots,bars,all}=ST;ST.clear();
        k.garden.play={visits:[],rest:new Map(),used:new Map(),mob:new Set(),dueIn:1e9,look:'',move:0,at:0,called:null}; // nobody goes to play by itself
        try{Object.defineProperty(k.garden.pace,'slow',{get:()=>0,set(){}})}catch(e){}
        const T=${J(TREES)},F=${J(FLOWERS)},A=${J(ANIMALS)},R=${J(FRUIT)},W=${J(WINGS)};
        const add=(kind,want,tab,x,z,s,o={})=>k.add(kind,{x,z,s,data:{v:2,want,grown:1,...o.data},parts:{body:art(tab[want].lines.map((l,i)=>wob(l,o.a??.014,i+(o.seed||0))),o.c||tab[want].c,o.paint),...o.parts}});
        add('tree','round',T,P?1.05:1.45,P?-.7:-1.0,P?1.75:1.9,{parts:{fruit:art([wob(R.apple.lines[0],.02)],'#f2463c')}});
        k.add('house',{x:P?-1.15:-1.55,z:P?-2.3:-1.9,s:P?1.35:1.6,data:{want:'house',put:1},parts:{body:art([wob([[-.6,-.72],[-.6,.12],[-.82,.1],[0,.82],[.8,.12],[.6,.12],[.6,-.72],[-.6,-.72]],.012,2),wob(shut([[-.12,-.7],[-.12,-.25],[.14,-.25],[.14,-.7]]),.008),wob(shut([[-.45,-.1],[-.2,-.1],[-.2,-.34],[-.45,-.34]]),.008,1)],'#ffe9a8',(g)=>{ST.crayon(g,'#ff6b5e',0,.42,.8,.36,{ang:0,step:.06,wide:.09})})}});
        const sw=k.add('swing',{x:P?-.1:.2,z:P?.3:.2,s:P?1.25:1.4,data:{want:'swing'},parts:{body:art([wob([[-.72,-.28],[.72,-.28],[.56,-.66],[-.56,-.66],[-.72,-.28]],.014)],'#ff7eb6',spots('#ffffff',[[-.4,-.45],[0,-.5],[.4,-.45]],.08))}});
        add('flower','sunflower',F,P?-1.5:-2.3,P?-.2:.0,P?.8:1.0);add('flower','tulip',F,P?1.5:2.35,P?.5:.5,.6);add('flower','daisy',F,P?1.0:-1.7,P?1.2:1.0,.45,{c:'#ffffff'});
        const cat=add('animal','cat',A,1,1.3,P?.95:1.2,{c:'#ffa74a',paint:bars('#e06a1c',[[-.05,.2,-.02,-.02],[.15,.2,.16,-.02],[.34,.2,.36,0],[-.7,.55,-.68,.42],[-.52,.55,-.52,.42]],.07)});
        const rab=add('animal','rabbit',A,.2,.2,P?1.05:1.15,{c:'#ffffff',paint:spots('#ff9fc6',[[.1,-.1],[.35,.02],[.5,-.25],[-.4,.7,.8]],.1)});
        const duck=add('animal','duck',A,-1.2,1.4,P?.62:.85,{c:'#ffd84a'});
        add('fly','peacock',W,.2,1,.9,{a:.01});add('fly','blue',W,${o.dev === 'duo' ? '-1.3,1.2' : '-.4,.8'},.8,{a:.01});
        window.H9={cat,rab,duck,sw};return 0})()`);
      await play(T);
      await T.ev('ST.quiet(true);0');
      await settle(T, 2500);
      await T.ev(`(()=>{const {rab,sw}=H9,S=G.kit.garden.play;
        S.visits.push({t:sw.id,pet:rab.id,kind:'swing',phase:'go',called:true,w:6,a:0,goal:[0,0]});return 0})()`);
      await T.z(2500);
      await T.ev(`(()=>{const {cat,duck}=H9;ST.stand(cat,${o.pad ? '.95,4.6' : '.42,5.0'},Math.PI/2+.75);ST.stand(duck,${o.dev === 'duo' ? '-1.12,4.5' : o.pad ? '-1.35,4.6' : '-.72,4.9'},Math.PI/2-.7);ST.crop(${o.dev === 'duo' ? '[.49,.42,1.04]' : o.pad ? '[.5,.445,.97]' : '[.5,.485,.94]'});return 0})()`);
      await settle(T, 900);
      await o.shot(o.name);
    },
  },
  4: {
    world: 'dress',
    async run(T, o) {
      await T.ev(`(()=>{const P=${!o.pad},K=G.kit,W=${J(WANTS)},{art,wob,shut,spots,bars,all,crayon}=ST;K.state.set='castle';
        const first=K.things.find(t=>t.kind==='child');[...K.things].forEach(t=>t!==first&&K.remove(t));
        const kid=(k,x,z)=>K.add('child',{x,z,data:{k}});
        const wear=(on,what,c,paint,o={},data={})=>K.add('cloth',{art:art(W[what].lines.map((l,i)=>wob(l,.009,i+on.id.length+what.length)),c,paint,o),data:{on:on.id,want:what,view:W[what].view||'front',slot:W[what].slot,fixed:1,...data}});
        if(first)K.remove(first);
        const star=(x,y,r,c)=>(g)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<10;i++){const q=i*Math.PI/5+.08,k=i%2?r*.45:r;g.lineTo(x+Math.sin(q)*k,y+Math.cos(q)*k)}g.fill()};
        const heart=(x,y,r,c)=>(g)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<30;i++){const q=i/30*6.283;g.lineTo(x+r*Math.sin(q)**3,y+r*(.81*Math.cos(q)-.31*Math.cos(2*q)-.12*Math.cos(3*q)))}g.fill()};
        const a=kid('a',${o.pad ? '-.8,.6' : '-.62,.3'}),b=kid('b',${o.pad ? '-.05,.85' : '-.02,.5'});
        wear(a,'dress','#ff6fb5',all(heart(-.02,-.42,.1,'#fff'),spots('#ffe14a',[[-.24,-.56],[.24,-.55],[-.14,-.33,.8],[.15,-.32,.8],[0,-.6],[-.07,-.12,.7],[.08,-.14,.7]],.035)),{},{cut:'frills'});
        wear(a,'crown','#ffc93d');
        wear(a,'wings','#7fd4ff',spots('#ffffff',[[-.4,.2],[.4,.21],[-.3,-.2,.8],[.31,-.2,.8]],.06));
        wear(b,'top','#2f7bf0',star(0,-.12,.13,'#ffd23d'));wear(b,'trousers','#3a56d8');
        wear(b,'cape','#e8404c',star(0,-.35,.2,'#ffd23d'));wear(b,'mask','#e8404c');
        if(!P){const d=kid('e',.66,.6);wear(d,'top','#38b56a',bars('#ffe14a',[[-.16,-.06,.16,-.05],[-.17,-.16,.17,-.17],[-.17,-.26,.17,-.25]],.04));wear(d,'skirt','#a56bea',spots('#ffffff',[[-.2,-.48],[0,-.5],[.2,-.47],[-.1,-.34],[.1,-.33]],.035),{},{cut:'pleats'});wear(d,'hat','#6a55d8',all(star(0,.68,.08,'#ffd23d'),spots('#ffd23d',[[-.12,.52,.8],[.14,.51,.8]],.03)))}
        K.state.cur=(P?b:a).id;return 0})()`);
      await T.z(600);
      await T.ev('ST.quiet(true);0');
      await T.ev(`ST.crop(${o.pad ? '[.585,.44,.8]' : '[.535,.45,.88]'});0`);
      await settle(T, 2600);
      await o.shot(o.name);
    },
  },
  5: {
    world: 'xmas',
    fine: true,
    // the tree as the game keeps it: the line of the tree, toys drawn by a small hand with their paint, where each one hangs
    seed: `localStorage.setItem('play-help',JSON.stringify({tidy:.12,guide:false}));(()=>{
      const TAU=6.2832,GA=2.39996,R=((s)=>()=>((s=(s*16807)%2147483647)/2147483647))(17),U=222.6;
      const wob=(p,a,q)=>{const o=[];for(let i=1;i<p.length;i++){const n=Math.max(1,Math.round(Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])/.09));for(let k=0;k<n;k++)o.push([p[i-1][0]+(p[i][0]-p[i-1][0])*k/n,p[i-1][1]+(p[i][1]-p[i-1][1])*k/n])}const w=o.map(([x,y],i)=>[Math.max(-1,Math.min(1,x+a*Math.sin(i*.6+q)+a*.4*Math.sin(i*1.9+q*2))),Math.max(-1,Math.min(1,y+a*Math.cos(i*.5+q*3)))]);w.push(w[0].slice());return w};
      const ring=(r,n=30)=>Array.from({length:n+1},(_,i)=>[Math.sin(i/n*TAU)*r,Math.cos(i/n*TAU)*r]);
      const star=Array.from({length:11},(_,i)=>{const a=i*Math.PI/5,r=i%2?.45:.98;return [Math.sin(a)*r,Math.cos(a)*r]}),
        heart=Array.from({length:33},(_,i)=>{const t=i/32*TAU;return [.95*Math.sin(t)**3,(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/17]}),
        fish=[[-.95,.05],[-.7,.42],[-.2,.62],[.3,.45],[.55,.16],[.98,.55],[.88,0],[1,-.52],[.55,-.14],[.25,-.48],[-.25,-.6],[-.72,-.36],[-.95,.05]],
        cat=[[-.78,.95],[-.72,.2],[-.8,-.25],[-.5,-.75],[0,-.9],[.5,-.75],[.82,-.2],[.72,.25],[.8,.98],[.34,.6],[-.3,.6],[-.78,.95]],
        rocket=[[0,1],[.34,.5],[.36,-.2],[.72,-.72],[.3,-.6],[.16,-.95],[-.16,-.95],[-.3,-.6],[-.72,-.72],[-.36,-.2],[-.34,.5],[0,1]],
        house=[[-.7,-.85],[-.7,.12],[-.95,.12],[0,.98],[.95,.12],[.7,.12],[.7,-.85],[-.7,-.85]],
        man=[[0,.98],[.34,.85],[.42,.55],[.28,.3],[.55,.05],[.95,.25],[.98,.05],[.6,-.2],[.62,-.6],[.35,-.95],[-.35,-.95],[-.62,-.6],[-.6,-.2],[-.98,.05],[-.95,.25],[-.55,.05],[-.28,.3],[-.42,.55],[-.34,.85],[0,.98]];
      const L=(g,c,w,...ls)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';for(const l of ls){g.beginPath();l.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}},
        D=(g,c,r,...ps)=>{g.fillStyle=c;for(const [x,y] of ps){g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}},
        eyes=(g,x,y,r=.1)=>{for(const q of[-1,1]){D(g,'#fff',r*1.35,[q*x,y]);D(g,'#1b2a63',r*.8,[q*x+.01,y-.01])}},
        smile=(g,y,w=.2)=>L(g,'#1b2a63',.055,Array.from({length:9},(_,i)=>[(i/4-1)*w,y-.1*Math.sin(i/8*Math.PI)]));
      const T=[
        ['star',star,'#ffc93c',g=>{eyes(g,.16,.1);smile(g,-.12)}],
        ['fish',fish,'#2fb4e9',g=>{L(g,'#ffd84d',.09,[[-.2,.5],[-.12,0],[-.2,-.5]],[[.08,.45],[.16,0],[.08,-.42]]);D(g,'#fff',.13,[-.58,.12]);D(g,'#1b2a63',.07,[-.59,.12])}],
        ['heart',heart,'#f0355f',g=>{D(g,'#ffd1dc',.1,[-.4,.4],[.42,.38],[0,.1],[-.3,-.1],[.3,-.12],[0,-.5])}],
        ['cat',cat,'#ff9b3d',g=>{eyes(g,.32,.12,.12);D(g,'#ff6f91',.08,[0,-.14]);smile(g,-.3,.22);L(g,'#fff',.04,[[.3,-.2],[.72,-.12]],[[.3,-.3],[.7,-.34]],[[-.3,-.2],[-.72,-.12]],[[-.3,-.3],[-.7,-.34]])}],
        ['rocket',rocket,'#8a5cf0',g=>{D(g,'#ffe066',.2,[0,.3]);D(g,'#5fc4ff',.13,[0,.3]);L(g,'#ffe066',.1,[[-.3,-.2],[.3,-.2]],[[-.3,-.42],[.3,-.42]])}],
        ['ball',ring(.97),'#1fa58f',g=>{L(g,'#fff',.1,Array.from({length:13},(_,i)=>[i/6-1,i%2?.12:-.14]));D(g,'#ffe14a',.08,[-.4,.5],[0,.58],[.4,.5],[-.4,-.5],[0,-.58],[.4,-.5])}],
        ['house',house,'#ff7a59',g=>{L(g,'#7a2f2a',.12,[[-.85,.16],[0,.88],[.85,.16]]);g.fillStyle='#fff3b0';g.fillRect(-.48,-.3,.36,.34);g.fillStyle='#7a4a24';g.fillRect(.1,-.84,.36,.62)}],
        ['ball2',ring(.95),'#ff6fb5',g=>{L(g,'#fff',.09,Array.from({length:40},(_,i)=>[Math.sin(i*.4)*i*.018,Math.cos(i*.4)*i*.018]))}],
        ['snowman',man,'#eaf6ff',g=>{D(g,'#1b2a63',.055,[-.14,.66],[.14,.66],[0,-.05],[0,-.32],[0,-.6]);L(g,'#ff8a1f',.08,[[0,.55],[.16,.5]]);L(g,'#e8404c',.13,[[-.32,.27],[0,.2],[.34,.28]])}],
        ['ball3',ring(.96),'#3e7bfa',g=>{D(g,'#ffd23d',.13,[-.42,.32],[.36,.4],[0,-.02],[-.4,-.42],[.44,-.36],[0,.72],[0,-.72])}]];
      const own=[...T,['top',star,'#ffd24a',g=>{eyes(g,.17,.1,.11);smile(g,-.12,.2);D(g,'#ff9db0',.07,[-.34,-.02],[.34,-.02])}]].map(([id,p,c,f],n)=>{const k=document.createElement('canvas');k.width=k.height=256;const g=k.getContext('2d');g.fillStyle=c;g.fillRect(0,0,256,256);g.translate(128,128);g.scale(U/2,-U/2);f(g);return {id,name:id,out:true,points:wob(p,id==='top'?.02:.035,n),topper:id==='top',finish:n%3===1?'glitter':undefined,tex:k.toDataURL('image/jpeg',.9)}});
      const side=[[0,4.25],[.42,3.45],[.27,3.36],[.86,2.55],[.6,2.46],[1.28,1.6],[.92,1.5],[1.66,.45]],all=[...side.map(([x,y])=>[-x*1.04-.02,y-.05*x]).reverse(),...side.slice(1).map(([x,y])=>[x*.97+.04,y]),[0,.38]];all.push(all[0]);
      const world=[];for(let i=1;i<all.length;i++)for(let k=0;k<9;k++)world.push([0,1].map(d=>+(all[i-1][d]+(all[i][d]-all[i-1][d])*k/9+(R()-.5)*.04).toFixed(3)));
      const n=26,hung=Array.from({length:n},(_,i)=>{const u=.05+.83*(1-Math.sqrt(1-(i+.5)/n*.97));return {id:T[(i*3+(i/10|0))%T.length][0],u,a:Math.PI/2+.25+.95*Math.sin(i*GA+.4),s:.6*(1.1-.5*u)}});hung.push({id:'top',u:1,a:0,s:.8});
      const strings=[0,1].map(q=>({pal:q?0:0,by:'store'+q,pts:Array.from({length:90},(_,i)=>{const t=i/89;return [.06+.82*t,q*Math.PI+t*TAU*2.6]})}));
      localStorage.setItem('grow-tree-v1',JSON.stringify({at:null,gifts:[],draft:null,cards:[],walk:[],worn:[],look:'night',tidy:.12,guide:false,sound:false,tNow:.12,times:{room:.5,night:.12,ice:.5,felt:1},lamp:1,booms:[],fall:true,flies:[],notes:{trees:1,toys:11,strings:2,strokes:9,flakes:0,magic:1,photos:0},used:9,own,keptS:[],cur:{world,bin:[],form:null,cover:{d:1,leaf:null},rot:.25,painted:[],snowed:[],hung,strings},trash:[],flakes:[],lines:[]}));
    })();`,
    async run(T, o) {
      T.ok('the tree is there', await T.until("G.debug().stage==='deco'", 20000));
      await T.ev(`(()=>{const s=document.createElement('style');s.textContent='button,[data-act],[data-time],.row{visibility:hidden!important}';document.head.append(s);for(const c of document.querySelectorAll('canvas'))if(!c.getContext('webgl2'))c.style.visibility='hidden';/* the sheet with the arrows that say: turn me */return 0})()`);
      await T.z(9000);
      await o.shot(o.name, o.dev === 'duo' ? [0.49, 0.395, 0.78] : o.pad ? [0.48, 0.42, 0.74] : [0.5, 0.415, 0.86]);
    },
  },
};
/** A little task. It comes in every world, so it is taken in the Christmas one, which is free: over the tree of scene 5, asked by something that hangs there. */
SCENES[6] = {
  world: 'xmas',
  fine: true,
  words: true,
  // one toy is still in the child's hand: the friend who asks is always something drawn here
  seed: SCENES[5].seed.replace('out:true', "out:id!=='cat'") + `localStorage.setItem('play-learn',JSON.stringify({age:'b',every:0,asked:true,steps:{b:{count:{step:0,run:0}}}}));`,
  async run(T, o) {
    T.ok('the tree is there', await T.until("G.debug().stage==='deco'", 20000));
    await T.z(5000);
    // tasks come in turn: put them away until it is the one that counts, with a number that looks good
    const got = await T.ev(`(async()=>{const L=G.learn,z=(ms)=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<200;i++){L.ask();const b=document.querySelector('.ln-b:last-of-type');if(b)b.click();await z(30);
      const S=[...document.querySelectorAll('.ln .show')].pop(),n=S?S.querySelectorAll('.th').length:0;
      if(S&&S.querySelectorAll('.heap').length===1&&!S.querySelector('.big,.tap')&&n===7)return n;
      if(L.note)L.note.close();document.querySelectorAll('.ln').length&&await z(60)}return 0})()`);
    if (!T.ok('a task that counts: ' + got, got > 0)) return;
    await T.ev(`(()=>{const s=document.createElement('style');s.textContent='button:not(.ln *),[data-act]:not(.ln *),[data-time]:not(.ln *),.row:not(.ln *){visibility:hidden!important}.ln *{animation:none!important}';document.head.append(s);for(const c of document.querySelectorAll('canvas'))if(!c.getContext('webgl2')&&!c.closest('.ln'))c.style.visibility='hidden';return 0})()`);
    await T.z(2500);
    await o.shot(o.name, o.dev === 'duo' ? [0.5, 0.5, 1] : o.pad ? [0.5, 0.42, 0.82] : [0.5, 0.485, 0.97]);
  },
};
