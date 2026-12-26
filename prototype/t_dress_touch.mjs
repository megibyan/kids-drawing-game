// The faults a critic found in the dress-up world, played again with real touches (a touch is followed by a late click, a mouse is not).
// node t_dress_touch.mjs <what> <size>   what: signs, off, many, stand, show, calm
import { open } from './kit_test.mjs';
const [what = 'signs', size = '402x874'] = process.argv.slice(2);
const T = await open({ world: 'dress', size, name: 'q' + what }),
  { z, s } = T;
await s('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
await s('Emulation.setEmitTouchEventsForMouse', { enabled: false });
const touch = (type, p) => s('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1], id: 0 }] : [] });
T.tap = async (x, y) => {
  await touch('touchStart', [x, y]);
  await z(50);
  await touch('touchEnd');
};
T.drag = async (p, ms = 12, hold = null) => {
  await touch('touchStart', p[0]);
  for (const q of p.slice(1)) {
    await touch('touchMove', q);
    if (ms) await z(ms);
  }
  if (hold) await hold();
  await touch('touchEnd');
};
const line = (a, b, n = 16) => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
const star = (x, y, r, k = 0.45) =>
  Array.from({ length: 11 }, (_, i) => {
    const a = (i / 10) * 6.2832,
      q = i % 2 ? r * k : r;
    return [x + Math.sin(a) * q, y + Math.cos(a) * q];
  });
const ring = (x, y, r) => Array.from({ length: 19 }, (_, i) => [x + Math.sin((i / 18) * 6.2832) * r, y + Math.cos((i / 18) * 6.2832) * r]);
const DRESS = [
    [-0.12, 0.08],
    [-0.3, 0.02],
    [-0.32, -0.08],
    [-0.17, -0.06],
    [-0.16, -0.2],
    [-0.42, -0.66],
    [0, -0.68],
    [0.42, -0.66],
    [0.16, -0.2],
    [0.17, -0.06],
    [0.32, -0.08],
    [0.3, 0.02],
    [0.12, 0.08],
    [0, 0.02],
    [-0.12, 0.08],
  ],
  TOP = [
    [-0.1, 0.09],
    [-0.52, -0.06],
    [-0.48, -0.26],
    [-0.2, -0.16],
    [-0.18, -0.38],
    [0.18, -0.38],
    [0.2, -0.16],
    [0.48, -0.26],
    [0.52, -0.06],
    [0.1, 0.09],
    [0, 0.03],
    [-0.1, 0.09],
  ],
  CAPE = [
    [-0.14, 0.07],
    [-0.3, -0.35],
    [-0.44, -0.74],
    [0, -0.8],
    [0.44, -0.74],
    [0.3, -0.35],
    [0.14, 0.07],
    [-0.14, 0.07],
  ];
const stage = async () => (await T.d()).stage;
async function plain() {
  if ((await stage()) === 'chosen') await T.act('chosen');
  if ((await stage()) === 'draw') await T.act('back');
  if (await T.has('close-tray')) await T.act('close-tray');
}
async function sew(shape, col, where = 'front', fin = null) {
  await plain();
  await T.act(where);
  await z(700);
  await T.draw(shape);
  await T.act('ready');
  await z(400);
  await T.act('col-' + col);
  await T.act('fill');
  await T.tap(...(await T.d()).paper);
  await z(150);
  if (fin) {
    await T.act('finishes');
    await T.act('fin-' + fin);
    await T.act('close-tray');
  }
  await T.act('done');
  await T.until(async () => (await stage()) === 'play', 4000);
  await z(300);
}
const info = () =>
  T.ev(
    `G.kit.things.filter(t=>t.kind==='cloth').map(t=>{const k=G.kit.find(t.data.on),w=k&&G.kit.body(k)&&G.kit.body(k).fig.worn.get(t.id);return {id:t.id,on:t.data.on,slot:t.data.slot,kind:w&&w.info.kind,flat:w&&w.info.hat?w.info.hat.flat:9}})`,
  );
const kid = async (k) => {
  await plain();
  await T.act('kids');
  await T.act('kid-' + k);
  await z(300);
  await plain();
};
const child = async (i = 0) => (await T.d()).things.filter((t) => t.kind === 'child')[i];
const still = () => T.until(`G.kit.things.filter(t=>t.kind==='child').every(t=>!G.kit.body(t).fig.mover.act)`, 6000);
const calm = async () => {
  await s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await T.reopen();
  T.ok('calm', await T.ev('G.kit.calm'));
};
/** Is a tap on this place of the doll an answer from that thing? */
const pick = (id, x, y, zz) =>
  T.ev(
    `(()=>{const k=G.kit.things.find(t=>t.kind==='child'),p=G.kit.body(k).root.position,V=G.kit.THREE.Vector3;const q=G.kit.at(G.kit.px(new V(p.x+${x},${y},p.z+${zz})));const b=G.kit.body(G.kit.find(${JSON.stringify(id)})),h=G.kit.ray(G.kit.px(new V(p.x+${x},${y},p.z+${zz}))).intersectObject(G.kit.stuff,true).slice(0,3).map(h=>[h.object.type,h.object.parent.type,h.distance,h.object.scale.toArray(),h.object.position.toArray()]);return q&&q.id===${JSON.stringify(id)}||(console.log(1),window.WHY=JSON.stringify([q&&q.kind,q&&q.data,h,b.root.children[0].position,b.root.children[0].scale]),false)})()`,
  );

if (what === 'calm') await calm();
if (await T.has('kid-a')) await T.act('kid-a'); // opened a second time the child is already there
await z(500);
await plain();

if (what === 'signs') {
  await sew(star(0, -0.13, 0.13), 4);
  let L = await info();
  T.ok('a star on the bare suit is a sign: ' + L[0].kind, L[0].kind === 'sign');
  await still();
  await T.pic('bare');
  await sew(TOP, 7);
  await sew(ring(0.08, -0.58, 0.07), 2);
  await sew(star(-0.105, 0.28, 0.08), 12);
  await sew(star(-0.36, 0.5, 0.09), 5);
  L = await info();
  T.ok('kinds: ' + L.map((q) => q.kind).join(' '), L.map((q) => q.kind).join() === 'sign,top,sign,mask,clip');
  T.ok(
    'the hair keeps its shape',
    L.every((q) => q.flat === 9),
  );
  await z(200);
  const above = await T.ev(
    `(()=>{const f=G.kit.body(G.kit.things.find(t=>t.kind==='child')).fig,w=[...f.worn.values()],top=(m,x,y)=>{const p=m.geometry.attributes.position;let b=-9;for(let i=0;i<p.count;i++)if(Math.hypot(p.getX(i)-x,p.getY(i)-y)<.02)b=Math.max(b,p.getZ(i));return b};return [top(w.find(q=>q.info.kind==='sign'&&q.info.box.cy>.5).mesh,0,.61),top(w.find(q=>q.info.kind==='top').mesh,0,.61)]})()`,
  );
  T.ok('the star lies above the shirt made after it: ' + above.map((v) => v.toFixed(3)), above[0] > above[1]);
  await still();
  await T.pic('all');
  for (const [i, n, x, y, d] of [
    [0, 'star', 0, 0.61, 0.2],
    [2, 'dot', 0.064, 0.256, 0.08],
    [3, 'patch', -0.084, 0.945, 0.2],
    [4, 'hair star', -0.235, 1.1, 0.07],
  ]) {
    await still();
    if (!T.ok('the finger finds the ' + n, await pick(L[i].id, x, y, d))) console.log(await T.ev('window.WHY'));
  }
  await T.ev(`G.kit.body(G.kit.things[0]).fig.mover.play('wave');0`);
  for (let i = 0; i < 3; i++) {
    await z(350);
    await T.pic('wave' + i);
  }
  await still();
  await sew(DRESS, 1);
  await T.pic('dress-twirl');
  await still();
  await T.pic('dress');
}
if (what === 'off' || what === 'calm') {
  await sew(DRESS, 1);
  await sew(CAPE, 2, 'behind');
  await sew(star(0, -0.13, 0.1), 4);
  const n = (await T.d()).things.length;
  await still();
  await T.pic('dressed');
  const c = await child(),
    face = async () => {
      const q = await child();
      return T.ev(
        `(()=>{const k=G.kit.find('${q.id}'),V=G.kit.THREE.Vector3,p=G.kit.body(k).root.position,a=G.kit.px(new V(p.x,.93,p.z+.2));return [a[0]*innerWidth/G.kit.W,a[1]*innerHeight/G.kit.H]})()`,
      );
    };
  await T.tap(...(await face()));
  await z(500);
  T.ok('the child is chosen by its face', (await T.d()).chosen === c.id);
  const bin0 = await T.rect('bin'),
    u = await T.rect('undress');
  await T.pic('chosen');
  await T.tap(...u);
  await z(110);
  await T.tap(...u);
  await z(700);
  let L = await info();
  T.ok('a double tap on undress keeps the child', (await T.d()).things.length === n && (await child()).id === c.id);
  T.ok(
    'everything is off',
    L.every((q) => q.on === 'box'),
  );
  const bin1 = await T.rect('bin');
  T.ok('the bin did not move', String(bin0) === String(bin1));
  await T.pic('bare');
  await T.act('undress');
  await z(500);
  L = await info();
  T.ok(
    'one tap brings the whole outfit back',
    L.every((q) => q.on === c.id && q.kind),
  );
  await still();
  await T.pic('again');
  await plain();
  const p = await face();
  await T.drag(line(p, [p[0], T.H * 0.7]), 16, async () => {
    const r = await T.rect('drop-bin');
    T.ok('the big bin is there', !!r);
    for (const q of line([p[0], T.H * 0.7], r, 8)) {
      await touch('touchMove', q);
      await z(20);
    }
    await z(300);
    await T.pic('over-bin');
  });
  await z(800);
  T.ok('the dressed child is in the bin', !(await child()));
  await T.pic('gone');
  await T.act('back');
  await z(1200);
  L = await info();
  T.ok('brought back with everything on: ' + L.map((q) => q.kind), (await child()).id === c.id && L.length === 3 && L.every((q) => q.kind));
  await still();
  await T.pic('back');
  const q = await face(),
    x0 = await T.ev('G.kit.things.find((t)=>t.kind===`child`).x');
  await T.drag(line(q, [q[0] + T.W * 0.12, q[1]]), 16);
  await z(700);
  const x1 = await T.ev('G.kit.things.find((t)=>t.kind===`child`).x'); // the camera goes with it, so the place on the stage counts
  T.ok('a dressed child can be moved', (await info()).every((w) => w.kind) && x1 - x0 > 0.1);
  await T.reopen();
  await z(1500);
  T.ok(
    'dressed after opening again',
    (await info()).every((w) => w.kind),
  );
  if (what === 'calm') {
    const acts = [];
    for (let i = 0; i < 60; i++) {
      acts.push(await T.ev(`G.kit.body(G.kit.things.find(t=>t.kind==='child')).fig.mover.act`));
      await z(100);
    }
    T.ok(
      'calm: nothing starts by itself',
      acts.slice(25).every((a) => !a),
    );
    await T.act('show');
    await z(6000);
    await T.pic('calm-show');
    await T.act('stop');
    await z(500);
    await T.pic('calm-after');
    const e = await child();
    T.ok(
      'after the show the child stands in the picture',
      e.x > 0 &&
        e.x < T.W &&
        (await T.ev(`(()=>{const k=G.kit.things.find(t=>t.kind==='child'),p=G.kit.body(k).root.position;return Math.hypot(p.x-k.x,p.z-k.z)<.05})()`)),
    );
  }
}
if (what === 'many') {
  await kid('b');
  await sew(DRESS, 1);
  await sew(star(0, -0.13, 0.14), 4);
  await T.ev(
    `(()=>{const c=G.kit.things.filter(t=>t.kind==='cloth');for(let i=0;i<19;i++){const t=c[i%2],a=G.kit.artFrom([t.art.lines[0]],{base:['#e8408a','#2b78f0','#27b05c','#ff8a1f','#8a4be6'][i%5]});G.kit.add('cloth',{art:{...a,points:t.art.points,frame:{...t.art.frame}},x:0,z:0,data:{on:'box',view:'front',slot:'body'}})}})();0`,
  );
  await z(500);
  await T.act('wardrobe');
  await z(500);
  const seen = new Set(),
    rows = new Set(); // a button that was just pressed swells by 2 px
  let camera = null;
  for (let p = 0; p < 9; p++) {
    const b = await T.ev(
      `[...document.querySelectorAll('.row button')].filter(b=>getComputedStyle(b).visibility!=='hidden').map(b=>[b.dataset.act,Math.round(b.getBoundingClientRect().top),b.offsetWidth])`,
    );
    b.forEach(([a, y]) => (a.startsWith('wear') && seen.add(a), [...rows].some((q) => Math.abs(q - y) < 12) || rows.add(y)));
    camera = await T.rect('camera');
    if (p < 2) await T.pic('page' + p);
    if (!(await T.has('page-on'))) break;
    const r = await T.rect('page-on');
    await T.act('page-on');
    if (await T.has('page-on')) T.ok('the arrow stays where it was', String(await T.rect('page-on')) === String(r));
  }
  T.ok('all clothes can be reached: ' + seen.size, seen.size === 21);
  T.ok('rows: ' + [...rows], rows.size <= 2);
  T.ok('the camera button is free', !camera || camera[1] < Math.min(...rows));
  await T.pic('last');
  await T.act('page-back');
  await T.act([...(await T.ev(`[...document.querySelectorAll('[data-act^=wear]')].map(b=>b.dataset.act)`))][0]);
  await z(600);
  T.ok('putting on keeps the page open', (await T.has('page-back')) || (await T.has('page-on')));
}
if (what === 'stand') {
  await kid('b');
  await sew(DRESS, 1);
  await still();
  const id = (await info())[0].id,
    q = (await T.d()).things.find((t) => t.id === id);
  const spots = async () => (await T.d()).things.filter((t) => t.kind === 'child');
  const K = await spots(),
    me = (await info())[0].on,
    mine = K.find((k) => k.id === me),
    other = K.find((k) => k.id !== me);
  const way = Math.sign(mine.x - other.x) || 1;
  await T.drag(line([q.x, q.y], [q.x + way * T.W * 0.2, q.y]), 16);
  await z(1500);
  T.ok('on a stand', (await info())[0].on === null);
  await T.pic('stand');
  await T.ev(`G.kit.resize(G.kit.find('${id}'),2.2);0`);
  await z(2500);
  await T.pic('stand-big');
  const a = (await T.d()).things.find((t) => t.id === id),
    to = (await spots()).find((k) => k.id === other.id);
  await T.drag(line([a.x, a.y], [to.x, to.y + T.H * 0.1], 20), 16, async () => {
    await z(250);
    await T.pic('giving');
  });
  await z(900);
  T.ok('given to the other child', (await info())[0].on === other.id);
  await still();
  await T.pic('given');
}
if (what === 'show') {
  await sew(DRESS, 1);
  await kid('b');
  await sew(TOP, 7);
  await sew(star(0, -0.13, 0.13), 4);
  await kid('c');
  await sew(CAPE, 2, 'behind');
  const did = {};
  let looks = 0;
  for (let i = 0; i < 90; i++) {
    const L = await T.ev(`G.kit.things.filter(t=>t.kind==='child').map(t=>{const m=G.kit.body(t).fig.mover;return [m.act,!!m.target]})`);
    L.forEach(([a, l], j) => (a && (did[j + a] = (did[j + a] || 0) + 1), (looks += l ? 1 : 0)));
    await z(120);
  }
  T.ok('they do small things of their own: ' + JSON.stringify(did) + ' and look at somebody ' + looks + ' of 270', Object.keys(did).length > 2 && looks > 20);
  for (let i = 0; i < 4; i++) {
    await z(1100);
    await T.pic('idle' + i);
  }
  await T.act('show');
  for (let i = 0; i < 9; i++) {
    await z(2100);
    await T.pic('show' + i);
  }
  await T.act('stop');
  await z(6000);
  const ends = await T.ev(`G.kit.things.filter(t=>t.kind==='child').map(t=>{const p=G.kit.body(t).root.position;return Math.hypot(p.x-t.x,p.z-t.z)})`),
    all = (await T.d()).things.filter((t) => t.kind === 'child');
  T.ok('everybody is home and in the picture', ends.every((d) => d < 0.05) && all.every((t) => t.x > 0 && t.x < T.W));
  await T.pic('home');
}
await T.clean();
await T.end();
process.exit(T.bad() ? 1 : 0);
