// The magic mirror, with a pretended camera: a drawn face that moves. node t_mirror.mjs <part> <size>   part: rub | wand | ask | leave | none
// The real camera part (ios/App/Face.swift) needs the simulator or a device.
import { open } from './kit_test.mjs';
const [part = 'rub', size = '402x874', hash = 'en'] = process.argv.slice(2);
const T = await open({ world: 'dress', size, hash, name: 'mirror-' + part, wait: false });
const { z } = T;
const FAKE = `(()=>{
  const c=document.createElement('canvas'),g=c.getContext('2d');c.width=c.height=384;let run=0,t=0;
  const F=window.FK={calls:[],allow:${part !== 'no'},start:true,skin:'#9a6240',hair:'#3a2417',face:true,open:0,pucker:0,blink:0,look:null,frames:0};
  F.stopNow=()=>{clearInterval(run);F.on=false};
  F.look={skin:F.skin,hair:F.hair,hairSure:.9,bald:0,len:.7,curl:.75,up:0,glasses:.9,iris:'#5a3a20',faceRatio:.8,eyeRatio:.36,eyeSize:.2,light:.8,tags:{}};
  const e=(x,y,a,b,f)=>{g.fillStyle=f;g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fill()};
  const draw=()=>{t+=1/24;const x=.5+.07*Math.sin(t*.9),y=.5,r=.12*Math.sin(t*1.3),ya=.35*Math.sin(t*.7);
    const q=g.createLinearGradient(0,0,384,384);q.addColorStop(0,'#c9d8c4');q.addColorStop(1,'#7f98a8');g.fillStyle=q;g.fillRect(0,0,384,384);g.fillStyle='#b5875a';g.fillRect(20,30,90,120);g.fillStyle='#e8e2d0';g.fillRect(28,38,74,104);
    if(F.face){g.save();g.translate(x*384,y*384);g.rotate(r);e(0,130,95,70,'#3f7fc0');e(0,-10,84,96,F.hair);e(0,60,86,60,F.hair);e(0,70,26,40,F.skin);e(0,6,62,78,F.skin);
      for(const s of[-1,1]){const w=ya*20;e(s*25+w,-12,11,6*(1-F.blink)+.5,'#fff');e(s*25+w,-12,5.5,5.5*(1-F.blink)+.5,'#4a2c1a')}e(ya*26,14,7,5,'#7a4a30');e(ya*20,42,20-F.pucker*10,4+F.open*20,'#7a2a2a');g.restore()}
    F.frames++;const f=F.face?{x,y:y+.02,w:.32,h:.36,roll:r,yaw:ya,pitch:0,smile:.4+.4*Math.sin(t),open:F.open,pucker:F.pucker,blinkL:F.blink,blinkR:F.blink,brow:0}:null;
    if(window.faceIn)window.faceIn({j:c.toDataURL('image/jpeg',.6).split(',')[1],f})};
  window.webkit={messageHandlers:{face:{postMessage:async(m)=>{F.calls.push(m.go);if(m.go==='allow')return F.allow;if(m.go==='start'){if(!F.start)return false;clearInterval(run);run=setInterval(draw,42);F.on=true;return true}
    if(m.go==='stop'){clearInterval(run);F.on=false;return true}if(m.go==='look')return F.face?F.look:null;return true}}}};
})()`;
await T.s('Page.addScriptToEvaluateOnNewDocument', { source: FAKE });
if (part !== 'ask' && part !== 'no') await T.ev(`localStorage.setItem('face-on','1')`);
await T.s('Page.reload');
await z(300);
await T.up();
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
if (part === 'ask' || part === 'no') {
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
    T.ok('back on the stage', !(await T.has('face-no')) && (await T.d()).stage === 'play');
  } else T.ok('held: the mirror opens', await T.until(async () => (await st()) === 'see', 5000));
} else {
  await T.ev(`G.kit.state.cur=G.kit.things.find(t=>t.kind==='child').id;0`);
  if (part === 'none') await T.ev(`FK.start=false;0`);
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
  if (part === 'none') {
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
      const row = (y) => Array.from({ length: 14 }, (_, i) => [m[0] + (i / 13 - 0.5) * 2 * R * 0.7, m[1] + y * R]);
      await T.finger(row(-0.5), 16);
      await T.finger([[m[0] + R * 0.3, m[1] + R * 0.7]]);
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
      T.ok('then the editor with all choices', (await T.until(async () => (await st()) === null, 3000)) && (await T.until(() => T.has('look-hair'), 2000)));
      await z(900);
      await T.pic('after');
      const l3 = await look();
      await T.act('look-hairC');
      await T.act('look-hairC-3');
      T.ok('a choice of the editor on top of it', (await look()).hairC === 3 && (await look()).skin === l3.skin);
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
