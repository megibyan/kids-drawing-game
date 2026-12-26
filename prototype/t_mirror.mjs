// The magic mirror, with a pretended camera: a drawn face that moves. node t_mirror.mjs <part> <size>   part: rub | wand | ask | no | leave | none | null | late | partial | bare | fill | eyes | signs | tune | find | whole | door (needs ./build-world.sh all)
// The real camera part (ios/App/Face.swift) needs the simulator or a device.
import { open } from './kit_test.mjs';
const [part = 'rub', size = '402x874', hash = 'en'] = process.argv.slice(2);
const T = await open({ world: part === 'door' ? 'all' : 'dress', size, hash, name: 'mirror-' + part, wait: false });
const { z } = T;
const FAKE = `(()=>{
  const c=document.createElement('canvas'),g=c.getContext('2d');c.width=c.height=384;let run=0,t=0;
  const F=window.FK={calls:[],allow:${part !== 'no'},start:true,skin:'#9a6240',hair:'#3a2417',face:true,dim:0,two:false,size:1,open:0,pucker:0,blink:0,look:null,frames:0};
  F.stopNow=()=>{clearInterval(run);F.on=false};
  F.look={skin:F.skin,hair:F.hair,hairSure:.9,bald:0,len:.7,curl:.75,up:0,glasses:.9,iris:'#5a3a20',faceRatio:.8,eyeRatio:.36,eyeSize:.2,light:.8,tags:{}};
  const e=(x,y,a,b,f)=>{g.fillStyle=f;g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fill()};
  const draw=()=>{t+=1/24;const x=.5+.07*Math.sin(t*.9),y=.5,r=.12*Math.sin(t*1.3),ya=.35*Math.sin(t*.7);
    const q=g.createLinearGradient(0,0,384,384);q.addColorStop(0,'#c9d8c4');q.addColorStop(1,'#7f98a8');g.fillStyle=q;g.fillRect(0,0,384,384);g.fillStyle='#b5875a';g.fillRect(20,30,90,120);g.fillStyle='#e8e2d0';g.fillRect(28,38,74,104);
    if(F.face){g.save();g.translate(((F.two&&F.frames%16<8?.42:0)+x-(F.two?.2:0))*384,y*384);g.rotate(r);g.scale(F.size,F.size);e(0,130,95,70,'#3f7fc0');e(0,-10,84,96,F.hair);e(0,60,86,60,F.hair);e(0,70,26,40,F.skin);e(0,6,62,78,F.skin);
      for(const s of[-1,1]){const w=ya*20;e(s*25+w,-12,11,6*(1-F.blink)+.5,'#fff');e(s*25+w,-12,5.5,5.5*(1-F.blink)+.5,'#4a2c1a')}e(ya*26,14,7,5,'#7a4a30');e(ya*20,42,20-F.pucker*10,4+F.open*20,'#7a2a2a');g.restore()}
    if(F.dim){g.fillStyle='rgba(6,6,10,'+F.dim+')';g.fillRect(0,0,384,384)}
    F.frames++;const f=F.face?{x:x+(F.two&&F.frames%16<8?.42:0)-(F.two?.2:0),y:y+.02,w:.32*F.size,h:.36*F.size,roll:r,yaw:ya,pitch:0,smile:.4+.4*Math.sin(t),open:F.open,pucker:F.pucker,blinkL:F.blink,blinkR:F.blink,brow:0}:null;
    if(window.faceIn)window.faceIn({j:c.toDataURL('image/jpeg',.6).split(',')[1],f})};
  window.webkit={messageHandlers:{face:{postMessage:async(m)=>{F.calls.push(m.go);if(m.go==='allow')return F.allow;if(m.go==='start'){if(!F.start)return false;clearInterval(run);run=setInterval(draw,42);F.on=true;return true}
    if(m.go==='stop'){clearInterval(run);F.on=false;return true}if(m.go==='look'){F.asked=(F.asked||0)+1;return F.face||(F.look&&F.look.why)?F.look:null}return true}}}};
})()`;
await T.s('Page.addScriptToEvaluateOnNewDocument', { source: FAKE });
if (part !== 'ask' && part !== 'no') await T.ev(`localStorage.setItem('face-on','1')`);
await T.s('Page.reload');
await z(300);
await T.up();
if (part === 'door') {
  await T.ev(`G.go('dress');0`);
  await T.until(() => T.ev(`G.debug().world==='dress'`), 15000);
  await T.up(20000);
}
const M = (s) => T.ev(`(()=>{const m=G.kit.mirror9&&G.kit.mirror9();return m?m.${s}:null})()`),
  st = () => M('state'),
  FIG = 'G.kit.body(G.kit.find(G.kit.state.cur)).fig',
  look = () => T.ev('G.kit.find(G.kit.state.cur).data.look||null'),
  on = () => T.ev('!!FK.on');
const enter = async () => {
  if (!(await T.has('mirror'))) await T.act('kids');
  await T.act('mirror');
};
const mid = () => T.ev(`(()=>{const p=${FIG}.body.root.position;return [G.kit.px(new G.kit.THREE.Vector3(p.x,.985,p.z)),G.kit.px(new G.kit.THREE.Vector3(p.x+.25,.985,p.z))].map(q=>q.map(v=>v*innerWidth/G.kit.W))})()`);
const room = async (what) => {
  const bad =
    await T.ev(`(()=>{const o=[],k=G.debug().size[2],r=[...document.querySelectorAll('.xt.wk [data-act]')].filter(b=>b.offsetWidth&&getComputedStyle(b).visibility!=='hidden').map(b=>[b.dataset.act,b.getBoundingClientRect()]);
    for(const [a,q] of r){if(q.left<-1||q.top<-1||q.right>innerWidth+1||q.bottom>innerHeight+1)o.push(a+' outside');if(/^mirror/.test(a)&&q.width/k<75.9)o.push(a+' small '+q.width/k);
      for(const [b,w] of r)if(a<b&&Math.min(q.right,w.right)-Math.max(q.left,w.left)>2&&Math.min(q.bottom,w.bottom)-Math.max(q.top,w.top)>2)o.push(a+' over '+b)}return o})()`);
  T.ok(`${what}: buttons fit ${bad.join(', ')}`, !bad.length);
};
const sees = async () => T.ok('the child sees itself', await T.until(async () => (await st()) === 'see', 6000)),
  rubAll = async () => {
    const [m, r] = await mid(),
      R = r[0] - m[0];
    for (const y of [-1.2, -0.6, 0, 0.6, 1.2, -0.9, 0.3]) if ((await st()) === 'see') await T.finger(Array.from({ length: 14 }, (_, i) => [m[0] + (i / 13 - 0.5) * 2 * R * 0.8, m[1] + y * R]), 12);
  },
  noDoll = async (what, before) => T.ok(`${what}: no doll, nothing saved`, (await st()) === 'see' && (await M('have')) === 0 && JSON.stringify(await look()) === JSON.stringify(before)),
  FULL = { skin: '#f3c9a8', hair: '#8a5a30', hairSure: 0.9, bald: 0, len: 0.1, curl: 0.1, up: 0, glasses: 0, iris: '#3b78c8', faceRatio: 0.8, eyeRatio: 0.36, eyeSize: 0.2, light: 0.8, tags: {} },
  set = (o) => T.ev(`Object.assign(FK,${JSON.stringify(o)});0`);
/** Before and without a result: never the child of the stage. FK.look is set before the mirror opens, see below. */
const EXTRA = {
  async null(before) {
    await sees();
    await z(700);
    await rubAll();
    await noDoll('all rubbed without a result', before);
    await T.pic('magic');
    await T.act('mirror-magic');
    await z(600);
    await noDoll('wand without a result', before);
    T.ok('it keeps trying: ' + (await T.ev('FK.asked')), (await T.ev('FK.asked')) > 3);
    T.ok('a picture says what to do', await T.until(async () => (await M('sign')) === 'none', 5000));
    T.ok('after a while the skin can be picked', await T.until(() => T.has('mirror-skin-2'), 9000));
    await z(400);
    await room('offer');
    await T.pic('offer');
    await noDoll('offered', before);
    await T.act('mirror-skin-2');
    T.ok('a doll with that skin', (await T.until(async () => (await st()) === 'doll', 4000)) && (await look()).skin === 2 && (await look()).hairC === 2);
    await z(700);
    await room('colours');
    await T.pic('colours');
    await T.act('mirror-colour-4');
    await z(300);
    await room('styles');
    await T.act('mirror-style-4');
    await z(700);
    const l = await look();
    T.ok('hair by hand: ' + JSON.stringify(l), l.hairC === 4 && l.hair === 'long' && l.len === 2 && l.skin === 2);
    await set({ look: { ...FULL, skin: '#3b2219' } });
    await z(2500);
    T.ok('a late measurement changes nothing that was picked', JSON.stringify(await look()) === JSON.stringify(l));
    await room('doll');
    await T.pic('doll');
  },
  async late(before) {
    await sees();
    await z(500);
    await rubAll();
    await noDoll('rubbed before the result', before);
    await set({ look: FULL });
    T.ok('then it comes by itself', await T.until(async () => (await st()) === 'doll', 5000));
    const l = await look();
    T.ok('with its own skin ' + l.skin, l.skin < 2.5 && l.len === 0 && l.hair !== 'puffs');
    await z(800);
    await T.pic('doll');
  },
  async partial(before) {
    await sees();
    await z(1500);
    await T.act('mirror-magic');
    await z(600);
    await noDoll('hair without skin', before);
    await set({ look: { skin: '#f3c9a8', hair: null, why: 'slow' } });
    T.ok('skin alone is enough', await T.until(async () => (await st()) === 'doll', 5000));
    const l = await look();
    T.ok('put together from both answers: ' + JSON.stringify(l), l.skin < 2.5 && /^#/.test(l.hairC) && l.hair === 'long' && l.len === 2);
  },
  /** A fuller answer after the doll is out: it fills in what was missing, and changes nothing that is there or was picked. */
  async fill() {
    await sees();
    await rubAll();
    T.ok('the doll is out with half an answer', await T.until(async () => (await st()) === 'doll', 6000));
    const a = await look();
    T.ok('nothing seen of hair and eyes: neutral ' + JSON.stringify(a), a.skin < 2.5 && a.hair === 'tousle' && a.hairC === 2 && a.iris === 1 && a.f.wide > 0);
    await T.act('mirror-darker');
    const p = (await look()).skin;
    await set({ look: { ...FULL, skin: '#3b2219', len: 0.9, shape: { wide: -2, long: 2 } } });
    T.ok('what was missing comes', await T.until(async () => (await look()).iris !== 1, 8000));
    const l = await look();
    T.ok('hair, eyes, length of the face new, width and picked skin as they were: ' + JSON.stringify(l), l.hair === 'long' && /^#/.test(l.hairC) && l.f.long > 0 && l.f.wide === a.f.wide && l.skin === p);
    await T.act('mirror-hair-1');
    const m = await look();
    await set({ look: { ...FULL, len: 0.1, curl: 1, up: 1, beard: 4, shape: { long: -2 } } });
    await z(5000);
    const e = await look();
    T.ok('known things never change again', ['hair', 'len', 'hairC', 'iris', 'skin'].every((k) => e[k] === m[k]) && e.f.long === m.f.long);
  },
  /** Everything but the skin, as with eyes nearly shut: the skin is asked soon, the rest is kept. */
  async eyes(before) {
    await sees();
    await rubAll();
    await noDoll('no skin', before);
    T.ok('the skin is asked soon', await T.until(() => T.has('mirror-skin-2'), 6500));
    await noDoll('asked', before);
    await T.act('mirror-skin-2');
    T.ok('the doll comes', await T.until(async () => (await st()) === 'doll', 4000));
    const l = await look();
    T.ok('picked skin, measured face and hair: ' + JSON.stringify(l), l.skin === 2 && l.f.wide > 0 && l.f.noseBig > 0 && /^#/.test(l.hairC) && l.len === 0 && ['bowl', 'tousle', 'bob'].includes(l.hair)); // short and plain, as measured
    T.ok('and nothing is asked that is known', (await T.has('mirror-done')) && !(await T.has('mirror-colour-1')));
    await z(700);
    await T.pic('doll');
  },
  /** The whole way: numbers of the camera part -> likeness.js -> the doll, with everything it can tell. */
  async whole() {
    await sees();
    await z(900);
    await T.act('mirror-magic');
    await T.until(async () => (await st()) === 'doll', 6000);
    const l = await look();
    T.ok('all of it is in the look: ' + JSON.stringify(l), l.skin < 2.5 && l.f.wide > 0 && l.f.jaw > 0 && l.f.noseBig > 0 && l.f.noseHump > 0 && l.f.browThick > 0 && l.beard === 4 && l.top === 3 && l.vol === -0.5 && /^#/.test(l.browC));
    const k = await T.ev(`(()=>{const k=${FIG}.body.K;return {f:k.f,beard:k.beard,top:k.top,vol:k.vol}})()`);
    T.ok('and in the doll: ' + JSON.stringify(k), k.f && k.f.noseBig === l.f.noseBig && k.beard === 4 && k.top === 3 && k.vol === -0.5);
    await z(900);
    await room('doll');
    await T.pic('doll');
    await T.act('mirror-alike');
    await T.act('tune-nose');
    await T.act('noseBig-less');
    await T.act('noseBig-less');
    await T.act('noseBig-less');
    await z(500);
    await T.pic('nose');
    T.ok('the nose is seen whole on the doll', (await M('cmp')) < -0.3);
    T.ok('corrected on the doll', (await T.ev(`${FIG}.body.K.f.noseBig||0`)) < l.f.noseBig);
    await T.act('tune-back');
    await T.act('tune-back');
    await T.act('mirror-done');
    await z(2200);
    T.ok('the camera is off', !(await on()));
    await T.pic('after');
  },
  /** Through the door while the mirror is open: the camera ends at once, stays off while the world rests, and comes back only with the mirror. */
  async door() {
    const away = async (what) => {
      await T.act('door');
      T.ok(`${what}: door open, camera off`, await T.until(async () => !(await on()), 1500));
      await z(700);
      const p = await T.ev(`(()=>{const r=document.querySelector('.dr [data-world=garden]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`),
        n = await T.ev(`FK.calls.filter(c=>c==='start').length`);
      await T.tap(...p);
      T.ok(`${what}: in the garden`, await T.until(() => T.ev(`G.debug().world==='garden'&&!document.querySelector('.dr')`), 15000));
      await T.up(20000);
      await z(2500);
      T.ok(`${what}: the world rests and the camera never started again`, (await T.ev(`G.resters.some(e=>(e.id||e)==='dress')`)) && !(await on()) && (await T.ev(`FK.calls.filter(c=>c==='start').length`)) === n);
      await T.ev(`G.go('dress');0`);
      await T.until(() => T.ev(`G.debug().world==='dress'`), 15000);
      await T.up(20000);
      await z(1500);
    };
    await sees();
    await away('looking');
    const s = await st();
    T.ok(`back: the mirror and the camera belong together (${s})`, (s === null) === !(await on()));
    if (s) await T.act('mirror-magic');
    else await T.act('mirror');
    if (!s) await sees(), await T.act('mirror-magic');
    T.ok('the doll comes', await T.until(async () => (await st()) === 'doll', 8000));
    await T.act('mirror-alike');
    await T.act('tune-nose');
    const l = await look();
    await away('correcting');
    T.ok('the doll is as it was', JSON.stringify(await look()) === JSON.stringify(l));
    await room('back');
    await T.pic('back');
    // the door opened and shut again: the same world goes on
    if (await st()) {
      await T.act('door');
      await z(900);
      T.ok('only the door: camera off', !(await on()));
      const q = await T.ev(`(()=>{const r=document.querySelector('.dr [data-world=dress]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
      await T.tap(...q);
      await z(2500);
      T.ok('and goes on', (await st()) === 'doll' && (await on()));
      while (await T.has('tune-back')) await T.act('tune-back');
      await T.act('mirror-done');
      await z(1500);
    }
    T.ok('at the end the camera is off', !(await on()));
    const r = await T.until(() => T.has('look-done'), 3000);
    if (r) await T.act('look-done');
    await z(1500);
    T.ok('the golden mirror stands where it stood', await T.ev(`(()=>{const r=G.kit.place.mirror.rect;return !!r&&r.w>76&&r.x-r.w/2>0})()`));
  },
  /** Only the skin, nothing of the hair: the hair of the child on the stage (puffs, black) must not come along. */
  async bare(before) {
    await sees();
    await T.act('mirror-magic');
    T.ok('skin alone is enough', await T.until(async () => (await st()) === 'doll', 6000));
    const l = await look();
    T.ok(`neutral hair, not that of the stage: ${(before || {}).hair || 'puffs'} -> ${JSON.stringify(l)}`, l.skin < 2.5 && l.hair === 'tousle' && l.hairC === 2);
    await z(700);
    await T.pic('doll');
  },
  async signs(before) {
    await sees();
    const want = async (s, o) => {
      await set({ face: true, dim: 0, two: false, size: 1, look: null, ...o });
      T.ok(`${s}: said by picture`, await T.until(async () => (await M('sign')) === s, 5000));
      await z(500);
      await T.pic(s);
      await noDoll(s, before);
    };
    await want('dark', { dim: 0.93 });
    await want('far', { size: 0.35 });
    await want('none', { face: false });
    await want('two', { two: true });
    await want('dark', { look: { why: 'dark' } });
    await want('far', { look: { why: 'far' } });
    await set({ look: FULL, face: true, size: 1, two: false, dim: 0 });
    await z(3500);
    T.ok('all well: no picture', !(await M('sign')) && (await M('have')) > 0.9);
    T.ok('the hand shows it and the glass opens by itself', await T.until(async () => (await st()) === 'doll', 25000));
  },
  async tune() {
    await sees();
    await T.until(() => M('have>.9'), 3000);
    await T.act('mirror-magic');
    await T.until(async () => (await st()) === 'doll', 4000);
    await z(500);
    const s0 = (await look()).skin;
    await T.act('mirror-lighter');
    await T.act('mirror-lighter');
    T.ok(`lighter ${s0} -> ${(await look()).skin}`, Math.abs(s0 - (await look()).skin - 1.6) < 0.06);
    await T.act('mirror-darker');
    T.ok('darker', Math.abs(s0 - (await look()).skin - 0.8) < 0.06);
    const h0 = (await look()).hair;
    await T.act('mirror-hair-1');
    await T.act('mirror-hair-1');
    T.ok('hair there and back with the same button', (await look()).hair === h0);
    await T.act('mirror-alike');
    await z(500);
    await room('alike');
    await T.pic('alike');
    T.ok('half person, half doll', (await M('cmp')) === 0);
    for (const p of ['face', 'eyes', 'brows', 'nose', 'mouth', 'beard', 'hair']) {
      await T.act('tune-' + p);
      await z(350);
      await room(p);
      if (p === 'nose') {
        await T.act('noseBig-more');
        await T.act('noseBig-more');
        await T.pic('nose');
        await T.act('tune-nose2');
        await z(300);
        await room('nose2');
        await T.act('noseHump-more');
        await T.act('noseTip-more');
        await T.act('noseTip-less');
        await T.act('noseBend-less');
        await T.act('tune-back');
      }
      if (p === 'face') for (let i = 0; i < 6; i++) await T.act('wide-more');
      if (p === 'beard') await T.act('beard-4');
      if (p === 'hair') {
        await T.act('top-2');
        await T.act('vol-more');
        await T.act('top-2');
        await T.act('top-4');
        await T.pic('hair');
      }
      await T.act('tune-back');
    }
    const l = await look();
    T.ok('kept: ' + JSON.stringify(l), l.f.wide === 1 && l.f.noseBig === 0.5 && l.f.noseHump === 0.25 && l.f.noseBend === -0.25 && !('noseTip' in l.f) && l.beard === 4 && l.top === 4 && l.vol === 0.25);
    const [m, r] = await mid();
    await T.finger(Array.from({ length: 8 }, (_, i) => [m[0] + (i / 7) * (r[0] - m[0]), m[1]]), 16);
    T.ok('the finger moves the border: ' + (await M('cmp')), (await M('cmp')) > 0.4);
    await T.pic('border');
    await T.act('tune-back');
    T.ok('the whole doll again', (await M('cmp')) === null);
    await T.act('mirror-done');
    await T.until(() => T.has('look-in-g3'), 3000);
    await z(900);
    T.ok('the same in the editor', !(await on()) && JSON.stringify(await look()) === JSON.stringify(l));
    await T.act('look-in-g3');
    await z(300);
    await room('face in the editor');
    await T.act('look-t-face');
    await T.act('long-less');
    T.ok('and changed there', (await look()).f.long === -0.25);
    await T.act('tune-back');
    await T.act('look-back');
    await T.act('look-done');
    const l2 = await look();
    await z(900);
    await T.reopen();
    T.ok('kept after opening again', JSON.stringify(await look()) === JSON.stringify(l2));
  },
};
if (part === 'find') {
  await z(1200);
  const at = async () => {
    const r = await T.ev('(()=>{const r=G.kit.place.mirror.rect,k=innerWidth/G.kit.W;return r&&{x:r.x*k,y:r.y*k,w:r.w*k,h:r.h*k,cm:Math.min(r.w,r.h)}})()');
    return r;
  };
  const check = async (what) => {
    const r = await at();
    if (!T.ok(`${what}: it stands there`, !!r)) return;
    const o = await T.ev(`(()=>{const r=${JSON.stringify(r)},a=[r.x-r.w/2,r.y-r.h,r.x+r.w/2,r.y];return [...document.querySelectorAll('.xt.wk [data-act],.xt.wk [data-time]')].filter(b=>b.offsetWidth&&getComputedStyle(b).visibility!=='hidden').filter(b=>{const q=b.getBoundingClientRect();return Math.min(q.right,a[2])-Math.max(q.left,a[0])>1&&Math.min(q.bottom,a[3])-Math.max(q.top,a[1])>1}).map(b=>b.dataset.act||'time').join()})()`),
      kids = (await T.d()).things.filter((t) => t.kind === 'child' && t.x < r.x + r.w / 2 + 4 && t.x > r.x - r.w / 2).length;
    T.ok(`${what}: whole, big enough (${Math.round(r.cm)}), no button and no child on it ${o}`, !o && !kids && r.cm > 76 && r.x - r.w / 2 > 0 && r.y - r.h > 0 && r.y < T.H);
    // everything on the stage stands beside the mirror, and across also beside the right column
    const bad = await T.ev(`(()=>{const k=G.kit,r=k.place.mirror.rect,W=k.W,port=k.port,V=k.cam.position.clone(),q=(x,z)=>k.px(V.set(x,.5,z))[0];
      const o=[...document.querySelectorAll('.xt.wk .col.r>*')].map(e=>e.getBoundingClientRect()).filter(b=>b.width).map(b=>b.left*W/innerWidth),R=Math.min(W,...o);
      return k.things.filter(t=>t.kind!=='wall'&&!(t.kind==='cloth'&&t.data.on!==null)).filter(t=>{const w=t.kind==='child'?.24:.4*t.s;return q(t.x-w,t.z)<r.x+r.w/2-6||(!port&&q(t.x+w,t.z)>R+6)}).map(t=>t.kind+' '+Math.round(q(t.x-.24,t.z))+' '+Math.round(q(t.x+.24,t.z))+' | '+Math.round(r.x+r.w/2)+' '+Math.round(R)).join(', ')})()`);
    T.ok(`${what}: nothing behind it or under the right buttons ${bad}`, !bad);
    await T.pic(what);
  };
  await check('first');
  // from the very first question one tap leads to the own face
  const r = await at();
  await T.finger([[r.x, r.y - r.h / 2]]);
  T.ok('one tap: the child sees itself', await T.until(async () => (await st()) === 'see', 6000));
  await T.act('mirror-back');
  await T.act('look-done');
  await z(1200);
  for (const s of ['city', 'sea', 'own', 'castle']) {
    await T.act('places');
    await T.act('set-' + s);
    await T.act('close-tray');
    await z(1300);
    await check(s);
  }
  for (const k of ['b', 'c', 'd']) {
    await T.act('kids');
    await T.act('kid-' + k);
    await T.act('close-tray');
  }
  await z(2500);
  await check('four');
  await T.turn();
  await z(2000);
  await check('turned');
  await T.make((await T.d()).kinds[0]);
  await z(2500);
  await check('drawn');
  if ((await T.d()).stage === 'chosen') await T.ev('G.kit.choose(null);0');
  await room('row');
  await T.act('mirror');
  T.ok('and the button of the first row', await T.until(async () => (await st()) === 'see', 6000));
} else if (part === 'ask' || part === 'no') {
  await enter();
  await T.until(`!!document.querySelector('[data-act="face-yes"]')`, 2000);
  await T.pic('card');
  T.ok('a card for grown-ups, no camera', !(await on()) && !(await T.ev(`FK.calls.join()`)));
  await T.act('face-yes');
  await z(500);
  T.ok('a tap allows nothing', !(await T.ev('FK.calls.length')));
  const p = await T.rect('face-yes'),
    b = (type) => T.s('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount: 1 });
  await b('mousePressed');
  await z(1600);
  await b('mouseReleased');
  await z(500);
  if (part === 'no') {
    T.ok('refused: the card says why, no mirror', (await T.ev(`document.querySelector('.card').textContent.match(/not allowed|nicht erlaubt/)!==null`)) && !(await st()));
    await T.act('face-no');
    await z(1500);
    T.ok('refused is no dead end: the editor opens', !(await T.has('face-no')) && (await T.d()).stage === 'avatar' && (await T.has('look-dice')) && !(await st()));
    T.ok('no camera ran', !(await T.ev(`FK.calls.includes('start')`)));
    await T.act('look-done');
    await z(900);
    const r = await T.ev('G.kit.place.mirror.rect');
    await T.tap(((r.x) * T.W) / (await T.ev('G.kit.W')), ((r.y - r.h / 2) * T.H) / (await T.ev('G.kit.H')));
    await z(1500);
    T.ok('the big mirror does not ask again today, it opens the editor', (await T.d()).stage === 'avatar' && !(await T.has('face-yes')));
    await T.act('mirror');
    T.ok('the button in the editor still asks', await T.until(() => T.has('face-yes'), 1500));
  } else T.ok('held: the mirror opens', await T.until(async () => (await st()) === 'see', 5000));
} else {
  await T.ev(`G.kit.state.cur=G.kit.things.find(t=>t.kind==='child').id;0`);
  if (part === 'none') await T.ev(`FK.start=false;0`);
  if (['null', 'late', 'signs'].includes(part)) await set({ look: null });
  if (part === 'whole') await set({ look: { ...FULL, top: 3, vol: -0.5, beard: 4, beardC: '#5a3a22', browC: '#4a3020', shape: { wide: 1.5, jaw: 2, noseBig: 3, noseHump: 2.5, noseLong: 1, browThick: 2, eyeOpen: -1 } } });
  if (part === 'bare') await set({ look: { skin: '#f3c9a8', why: 'slow' } });
  if (part === 'partial') await set({ look: { shape: { wide: 2 }, hair: '#8a5a30', hairSure: 0.9, len: 0.8, curl: 0.1, why: 'dark' } });
  if (part === 'fill') await set({ look: { skin: '#f3c9a8', shape: { wide: 2 }, why: 'slow' } });
  if (part === 'eyes') await set({ look: { shape: { wide: 2, noseBig: 2 }, hair: '#8a5a30', hairSure: 0.9, len: 0.1, curl: 0.1, up: 0, why: 'slow' } });
  if (process.env.HAT) {
    await T.act('close-tray').catch(() => 0);
    await T.act('front');
    await T.draw([[-0.25, 0.5], [-0.3, 0.78], [-0.14, 0.64], [0, 0.86], [0.14, 0.64], [0.3, 0.78], [0.25, 0.5], [-0.25, 0.5]].flatMap((p, i, L) => (i ? [0.25, 0.5, 0.75, 1].map((k) => [L[i - 1][0] + (p[0] - L[i - 1][0]) * k, L[i - 1][1] + (p[1] - L[i - 1][1]) * k]) : [p])));
    await T.act('ready');
    await z(900);
    await T.act('fill');
    await T.tap(...(await T.d()).paper.map((v, i) => (i === 1 ? v - (0.6 * v) / v - 90 : v)).slice(0, 2));
    await T.act('done');
    await z(1500);
    if ((await T.d()).stage === 'chosen') await T.act('chosen');
  }
  const before = await look();
  await enter();
  if (EXTRA[part]) await EXTRA[part](before);
  else if (part === 'none') {
    T.ok('no camera: the mirror goes by itself', await T.until(async () => (await st()) === null, 4000));
    T.ok('nothing is changed', JSON.stringify(await look()) === JSON.stringify(before));
  } else {
    T.ok('the child sees itself', await T.until(async () => (await st()) === 'see', 6000));
    await z(1600);
    T.ok('measured before anything is rubbed', !!(await M('like')));
    T.ok('nothing saved yet', JSON.stringify(await look()) === JSON.stringify(before));
    await room('mirror');
    await T.pic('see');
    const [m, r] = await mid(),
      R = r[0] - m[0];
    if (part === 'rub') {
      await T.until(() => M('have>.9'), 3000);
      const row = (y) => Array.from({ length: 14 }, (_, i) => [m[0] + (i / 13 - 0.5) * 2 * R * 0.7, m[1] + y * R]);
      await T.finger(row(-0.5), 16);
      await z(700);
      await T.pic('half');
      T.ok(`partly rubbed (${((await M('rubbed')) || 0).toFixed(2)}), still the mirror`, (await st()) === 'see');
      for (const y of [-1.2, 0, 0.5, 1, 1.4, -0.9]) if ((await st()) === 'see') await T.finger(row(y), 14);
    } else await T.act('mirror-magic');
    T.ok('it melts to the doll', await T.until(async () => (await st()) === 'doll', 5000));
    const l = await look();
    console.log('   ', JSON.stringify(l));
    T.ok('the doll is like the child: curls, long, glasses, own skin', l && l.hair === 'curly' && l.len === 2 && l.extra & 4 && l.skin > 5.5 && l.skin < 7.5 && /^#/.test(l.hairC));
    await z(900);
    await room('doll');
    await T.pic('doll');
    await T.ev('FK.open=.9;0');
    await z(700);
    T.ok('the doll opens its mouth', (await T.ev(`${FIG}.body.face.uMouth.value.x`)) > 0.7);
    await T.pic('mouth');
    await T.ev('FK.open=0;FK.blink=1;0');
    await z(500);
    T.ok('and shuts its eyes', (await T.ev(`${FIG}.body.face.uEye.value.x`)) > 0.8);
    await T.ev('FK.blink=0;0');
    if (part === 'leave') {
      const p0 = await T.ev('FK.frames');
      await T.act('door').catch(() => 0);
      await z(400);
      T.ok('hidden page: the camera is off', (await T.ev(`Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));!FK.on`)) === true);
      await T.ev(`Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'));0`);
      T.ok('and on again afterwards', await T.until(on, 3000), p0);
      await T.ev('FK.stopNow();0');
      T.ok('the pictures ended by themselves: they come again', !(await on()) && (await T.until(on, 6000)));
      await T.turn();
      await z(1200);
      await room('turned');
      await T.pic('turned');
      await T.act('mirror-back');
      await z(400);
      T.ok('back: the look from before, no camera', JSON.stringify(await look()) === JSON.stringify(before) && !(await on()) && (await st()) === null);
    } else {
      await T.act('mirror-hair-1');
      const l2 = await look();
      T.ok('another hair style: ' + l2.hair, l2.hair !== l.hair && l2.skin === l.skin);
      await T.act('mirror-again');
      await z(700);
      T.ok('foggy again', (await st()) === 'see');
      await T.act('mirror-magic');
      await T.until(async () => (await st()) === 'doll', 4000);
      await T.act('mirror-done');
      await z(330);
      await T.pic('out');
      T.ok('the camera is off at once', !(await on()));
      T.ok('then the editor with all choices', (await T.until(async () => (await st()) === null, 3000)) && (await T.until(() => T.has('look-in-g1'), 2000)));
      await z(900);
      await T.pic('after');
      const l3 = await look();
      await T.act('look-in-g1');
      await T.act('look-hairC');
      await T.act('look-hairC-3');
      T.ok('a choice of the editor on top of it', (await look()).hairC === 3 && (await look()).skin === l3.skin);
      await T.act('look-back');
      await T.act('look-back');
      await T.act('look-done');
      await z(1200);
      await T.pic('stage');
      const l4 = await look();
      await T.reopen();
      T.ok('kept after opening again', JSON.stringify(await look()) === JSON.stringify(l4));
    }
  }
}
await T.clean();
process.exit(await T.end());
