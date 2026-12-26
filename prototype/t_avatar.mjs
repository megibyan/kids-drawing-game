// The editor of a child, through real taps. node t_avatar.mjs <part> <size>   part: hair | eyes | keep | hats | time
import { open } from './kit_test.mjs';
import { P } from './t_dress_shapes.mjs';
const [part = 'keep', size = '402x874', hash = 'en'] = process.argv.slice(2);
const T = await open({ world: 'dress', size, hash, name: 'avatar-' + part });
const { z } = T,
  FIG = 'G.kit.body(G.kit.find(G.kit.state.cur)).fig',
  look = () => T.ev('G.kit.find(G.kit.state.cur).data.look||null'),
  K = () => T.ev(`(({hair,len,hairC,eye,iris,skin,extra})=>({hair,len,hairC,eye,iris,skin,extra}))(${FIG}.body.K)`),
  mem = () => T.ev('({g:G.kit.renderer.info.memory.geometries,t:G.kit.renderer.info.memory.textures,p:G.kit.renderer.info.programs.length})'),
  same = (a, b) => JSON.stringify(a) === JSON.stringify(b),
  STYLES = ['fuzz', 'tousle', 'bowl', 'bob', 'long', 'wavy', 'curly', 'afro', 'puffs', 'locs', 'braids', 'pony', 'buns', 'bun'];
const enter = async () => {
  if ((await T.d()).stage === 'chosen') await T.act('chosen');
  if (!(await T.has('avatar'))) await T.act('kids');
  if (!(await T.until(() => T.has('avatar'), 2500))) console.log('   no tray:', (await T.d()).stage, await T.pic('no-tray'));
  await T.act('avatar');
  T.ok('the editor is open', (await T.d()).stage === 'avatar');
  await z(900);
};
let at = null;
const HOME = { hair: 'g1', len: 'g1', hairC: 'g1', eye: 'g2', iris: 'g2', extra: 'g3' };
const openRow = async (row) => {
  if (HOME[row]) await T.act('look-in-' + HOME[row]);
  await T.act('look-' + row);
  at = row;
};
const home = async () => {
  for (let i = 0; i < 3 && (await T.has('look-back')); i++) await T.act('look-back');
};
const choose = async (row, v) => {
  if (!(await T.has(`look-${row}-${v}`))) {
    if (!(await T.has('look-more')) || !(await T.has('look-back')) || at !== row) {
      for (let i = 0; i < 2 && (await T.has('look-back')); i++) await T.act('look-back');
      await openRow(row);
    }
    for (let i = 0; i < 4 && !(await T.has(`look-${row}-${v}`)); i++) await T.act('look-more');
  }
  await T.act(`look-${row}-${v}`);
};
/** Every button in the glass, big enough, and none over another. */
const room = async (what) => {
  const bad =
    await T.ev(`(()=>{const o=[],k=G.debug().size[2],r=[...document.querySelectorAll('.xt.wk [data-act]')].filter(b=>b.offsetWidth&&getComputedStyle(b).visibility!=='hidden').map(b=>[b.dataset.act,b.getBoundingClientRect()]);
    for(const [a,q] of r){if(q.left<-1||q.top<-1||q.right>innerWidth+1||q.bottom>innerHeight+1)o.push(a+' outside');if(/^look/.test(a)&&q.width/k<75.9)o.push(a+' small '+q.width/k);
      for(const [b,w] of r)if(a<b&&Math.min(q.right,w.right)-Math.max(q.left,w.left)>2&&Math.min(q.bottom,w.bottom)-Math.max(q.top,w.top)>2)o.push(a+' over '+b)}return o})()`);
  T.ok(`${what}: buttons fit ${bad.join(', ')}`, !bad.length);
};
await enter();
if (part === 'hair') {
  await room('menu');
  for (const h of STYLES)
    for (const l of [0, 1, 2]) {
      await choose('hair', h);
      await choose('len', l);
      const k = await K();
      if (k.hair !== h || k.len !== l) T.ok(`${h} ${l}`, false);
      if (h === STYLES[0] && !l) await room('len');
      await z(l === 1 ? 1500 : 1300);
      if (process.env.PICS) await T.pic(h + l);
    }
  T.ok('all styles in all lengths', true);
}
if (part === 'eyes') {
  for (const [row, list] of Object.entries({
    eye: ['big', 'almond', 'sleepy', 'lashes', 'dots', 'round'],
    iris: [0, 1, 2, 3, 4, 5, 6, 7],
    skin: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    hairC: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
  })) {
    for (const v of list) {
      await choose(row, v);
      const l = await look();
      if (l[row] !== v) T.ok(row + ' ' + v, false);
      await z(1500);
      if (process.env.PICS) await T.pic(row + v);
    }
    await room(row);
    T.ok(`every ${row} can be chosen`, true);
  }
  for (const [v, want] of [
    [1, 1],
    [2, 3],
    [4, 7],
    [8, 11],
    [8, 3],
    [0, 0],
  ]) {
    await choose('extra', v);
    T.ok(`extra ${v} -> ${(await look()).extra}`, (await look()).extra === want);
    await z(1300);
    if (process.env.PICS) await T.pic('extra' + want);
  }
  for (const act of ['wow', 'giggle', 'admire'])
    for (const e of ['big', 'almond', 'sleepy', 'lashes', 'dots']) {
      await T.ev(`(()=>{const f=${FIG};f.body.restyle({...f.body.K,eye:'${e}'});f.mover.play('${act}')})();0`);
      await z(500);
      if (process.env.PICS) await T.pic(act + '-' + e);
    }
}
if (part === 'keep') {
  const k0 = await K();
  T.ok('nothing written by opening: ' + JSON.stringify(await T.ev('G.kit.find(G.kit.state.cur).data')), !(await look()));
  await T.pic('menu');
  await choose('hair', 'pony');
  await choose('hairC', 11);
  await choose('eye', 'lashes');
  await choose('skin', 2);
  const k1 = await K();
  await home();
  await T.act('look-undo');
  T.ok('back to the look at the beginning', same(await K(), k0));
  await T.act('look-undo');
  T.ok('and forward again', same(await K(), k1));
  // the finger turns the child, and does not carry it away
  const d0 = (await T.d()).things[0],
    x = T.W / 2,
    y = T.H * 0.3;
  await T.drag(
    Array.from({ length: 12 }, (_, i) => [x + i * 8, y]),
    12,
  );
  const yaw = await T.ev(`${FIG}.mover.yaw`),
    d1 = (await T.d()).things[0];
  T.ok(`turned by ${yaw.toFixed(2)}, still there`, Math.abs(yaw) > 0.3 && (await T.d()).stage === 'avatar' && Math.abs(d0.x - d1.x) < 40);
  await T.turn();
  await z(1500);
  T.ok('the same after turning the device', (await T.d()).stage === 'avatar' && same(await K(), k1));
  await room('turned');
  await T.pic('turned');
  await openRow('hair');
  await z(700);
  await room('turned hair');
  await T.pic('turned-hair');
  await T.turn();
  await z(900);
  await T.reopen();
  await z(900);
  T.ok('the same after opening again, still in the editor', (await T.d()).stage === 'avatar' && same(await K(), k1));
  await home();
  await T.act('look-dice');
  T.ok('a surprise changes it', !same(await K(), k1));
  const k2 = await K();
  await T.act('look-done');
  await z(1200);
  T.ok('the tick leaves and keeps the look', (await T.d()).stage === 'play' && same(await K(), k2));
  T.ok('no sheet is left over the stage', !(await T.ev(`!!document.querySelector('[data-pane]')`)));
  await T.pic('done');
  // other children come and go
  await T.act('kids');
  await T.act('kid-b');
  await z(700);
  T.ok('another child is as it always was', (await T.ev('G.kit.things.length')) === 2 && !(await look()) && (await K()).hair === 'tousle');
  for (const k of ['c', 'd', 'a']) await T.act('kid-' + k);
  T.ok('the first one still has its look', same(await K(), k2));
  await T.act('kid-e');
  await z(700);
  T.ok('a fifth takes its place without its look: ' + (await K()).hair, (await K()).hair === 'braids' && !(await look()));
  await T.act('kid-a');
  await z(700);
  T.ok('and it comes back with its look', same(await K(), k2));
  await T.pic('tray');
  await T.act('close-tray');
  // an old save, and one with nonsense in it
  await T.ev(`(()=>{dispatchEvent(new Event('pagehide'));const k=Object.keys(localStorage).find(q=>/dress/.test(q)&&!/-(old|bad)$/.test(q)),s=JSON.parse(localStorage[k]);delete s.state.looks;
    s.things=s.things.filter(t=>t.kind==='child').slice(0,2);s.things[0].data={k:'c'};s.things[1].data={k:'d',look:{hair:'nope',len:9,hairC:-1,eye:'toString',iris:'x',skin:99,extra:77}};s.state.cur=s.things[0].id;
    localStorage.setItem(k,JSON.stringify(s));Storage.prototype.setItem=()=>{};return 0})()`);
  await T.reopen();
  await z(900);
  const o = await T.ev(
    `G.kit.things.map(t=>{const {hair,len,hairC,eye,iris,skin,extra}=G.kit.body(t).fig.body.K;return [hair,len,hairC,eye,iris,skin,extra]})`,
  );
  T.ok('old save: ' + JSON.stringify(o[0]), same(o[0], ['long', 1, 0x1d1a24, 'round', 0x5a3420, 0xe2a878, 0]));
  T.ok('nonsense is passed over: ' + JSON.stringify(o[1]), same(o[1], ['curly', 1, 0x3a2016, 'round', 0x6b3b18, 0xa3653c, 0]));
  await T.pic('old');
}
if (part === 'hats') {
  await T.act('look-done');
  for (const [n, l] of Object.entries({ crown: P.crown, hat: P.hat })) {
    if ((await T.d()).stage === 'chosen') await T.act('chosen');
    await T.act('front');
    await z(500);
    await T.draw(l);
    await T.act('ready');
    await z(500);
    await T.act('col-4');
    await T.act('fill');
    await T.tap(...(await T.d()).paper);
    await T.act('done');
    await z(1800);
    await enter();
    for (const h of ['afro', 'pony', 'bun', 'tousle']) {
      await choose('hair', h);
      await z(1700);
      await T.pic(n + '-' + h);
    }
    T.ok(n + ' is still worn', await T.ev(`[...${FIG}.worn.values()].some(w=>w.info.hat)`));
    await home();
    await T.act('look-done');
    await z(900);
  }
}
if (part === 'time') {
  await openRow('hair');
  await T.act('look-hair-bob');
  await z(1200);
  const m0 = await mem();
  const tap = (id) =>
    T.ev(`(async()=>{const b=document.querySelector('[data-act="${id}"]'),t=performance.now();b.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:0}));const a=performance.now()-t;
      let last=performance.now(),gap=0;for(let i=0;i<3;i++){await new Promise(requestAnimationFrame);const n=performance.now();gap=Math.max(gap,n-last);last=n}return [a,gap]})()`);
  const all = [];
  for (const l of [0, 2, 1]) {
    await home();
    await openRow('len');
    await tap('look-len-' + l);
    await home();
    await openRow('hair');
    for (const h of STYLES) {
      for (let i = 0; i < 4 && !(await T.has('look-hair-' + h)); i++) await T.act('look-more');
      all.push([h + l, ...(await tap('look-hair-' + h))]);
      await z(60);
    }
  }
  all.sort((a, b) => b[1] - a[1]);
  const mid = all[all.length >> 1];
  console.log(
    '   slowest',
    all
      .slice(0, 5)
      .map((a) => `${a[0]} ${a[1].toFixed(0)} ms, frame ${a[2].toFixed(0)}`)
      .join(' | '),
    '; middle',
    mid[1].toFixed(0),
    'ms; longest frame',
    Math.max(...all.map((a) => a[2])).toFixed(0),
  );
  T.ok('every change of hair under 60 ms', all[0][1] < 60);
  await home();
  await openRow('hairC');
  const c = [];
  for (let i = 0; i < 14; i++) {
    for (let q = 0; q < 4 && !(await T.has('look-hairC-' + i)); q++) await T.act('look-more');
    c.push((await tap('look-hairC-' + i))[0]);
  }
  console.log('   colour', Math.max(...c).toFixed(1), 'ms at most');
  await home();
  await choose('hair', 'bob');
  await z(1500);
  const m1 = await mem();
  T.ok(`${all.length + 14} changes: ${JSON.stringify(m0)} -> ${JSON.stringify(m1)}`, m1.g <= m0.g && m1.p <= m0.p && m1.t <= m0.t);
}
await T.clean();
const bad = await T.end();
process.exit(bad ? 1 : 0);
