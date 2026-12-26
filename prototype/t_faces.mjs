// People made by the values of the mirror (look.f and friends), drawn on the real stage in the editor of the child.
// node t_faces.mjs <part> [size]   part: people | ends | nose | phone | zoom | tops | beards | moves | hats | pics | keep | time    Sheets: out/faces-<part>-*.png   PAGE=out/w-dress.html
import { open } from './kit_test.mjs';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { PEOPLE, NUMBERS } from './t_faces_people.mjs';
const [part = 'people', size = '834x1194', only = ''] = process.argv.slice(2);
const T = await open({ world: 'dress', size, hash: 'en', name: 'faces-' + part });
const { z } = T,
  DIR = `out/faces-${part}`,
  FIG = 'G.kit.body(G.kit.find(G.kit.state.cur)).fig';
rmSync(DIR, { recursive: true, force: true });
mkdirSync(DIR, { recursive: true });
const shots = [];
/** The head alone, cut out of the picture of the page. */
async function shot(name, wide = 1) {
  const r = await T.ev(`(()=>{const f=${FIG},g=f.body.root,V=G.kit.view.cam.position.constructor,p=new V(g.position.x,(1.0)*g.scale.x+g.position.y,g.position.z).project(G.kit.view.cam),q=new V(g.position.x,(1.36)*g.scale.x+g.position.y,g.position.z).project(G.kit.view.cam);
    return [(p.x+1)/2*innerWidth,(1-p.y)/2*innerHeight,Math.abs(p.y-q.y)/2*innerHeight]})()`);
  const h = r[2] * wide,
    s = await T.s('Page.captureScreenshot', { format: 'png', clip: { x: r[0] - h, y: r[1] - h * 0.95, width: h * 2, height: h * 2, scale: 380 / (h * 2) } }),
    f = `${DIR}/${String(shots.length).padStart(3, '0')}-${name}.png`;
  writeFileSync(f, Buffer.from(s.data, 'base64'));
  shots.push(f);
  return f;
}
const sheet = (name, cols, list = shots, tile = 300) => {
  const o = `out/faces-${name}.png`;
  execFileSync('out/cs', [o, '--columns', String(cols), '--tile', String(tile), ...list]);
  console.log('  sheet', o);
};
/** Stands still, so that two pictures can be compared. */
const still = () =>
  T.ev(`(()=>{const m=${FIG}.mover;m.act=null;m.setMode('stand');m.R=()=>.5;m.blinkAt=1e9;m.clock=0;m.glx=m.gly=0;m.glT=1e9;m.tilt=m.tiltGoal=0;m.target=null;for(let i=0;i<120;i++){m.clock=0;m.step(1/60)}
    m.step0=m.step0||m.step;m.step=function(d){this.clock=0;this.blinkAt=1e9;this.yaw=window.YAW9||0;return this.step0(1/60*0+1e-6)};return 0})()`);
const like = (l) => T.ev(`(()=>{const t=performance.now();${FIG}.body.like(${JSON.stringify(l)});if(G.kit.view)G.kit.view.stale();return performance.now()-t})()`);
const yaw = (a) => T.ev(`window.YAW9=${a};0`);
if ((await T.d()).stage === 'chosen') await T.act('chosen');
if (!(await T.has('avatar'))) await T.act('kids');
await T.until(() => T.has('avatar'), 2500);
await T.act('avatar');
await z(900);
await still();
const cast = (id) => T.ev(`(()=>{const t=G.kit.find(G.kit.state.cur);t.data.k='${id}';return 0})()`);
if (part === 'people') {
  for (const [k, p] of Object.entries(PEOPLE)) {
    if (only && !only.split(',').includes(k)) continue;
    const ms = await like(p.look);
    await z(170);
    shots.push((await shot(k), shots.pop()) + '=' + k + ' ' + ms.toFixed(0) + 'ms');
  }
  sheet('people', only ? 4 : 7, shots, only ? 480 : 300);
}
if (part === 'ends') {
  const base = { hair: only || 'fuzz', len: 1, skin: 2, hairC: 2, iris: 4 };
  for (const n of NUMBERS)
    for (const v of [-1, 0, 1]) {
      await like({ ...base, f: v ? { [n]: v } : {} });
      if (n.startsWith('nose')) await yaw(process.env.YAW ? +process.env.YAW : 0);
      await z(150);
      shots.push((await shot(n), shots.pop()) + '=' + n + ' ' + v);
    }
  sheet('ends', 9, shots, 240);
}
if (part === 'zoom') {
  // single looks, big: node t_faces.mjs zoom 834x1194 '[{"f":{"noseHump":1}}]'
  for (const l of JSON.parse(only)) {
    await like({ hair: 'tousle', len: 0, top: 4, skin: 2, hairC: 2, iris: 4, grown: 1, ...l });
    await yaw(+(process.env.YAW || 0));
    await z(200);
    shots.push((await shot('z', 0.7), shots.pop()) + '=' + JSON.stringify(l.f || l).replace(/["{}]/g, ''));
  }
  sheet('zoom', 4, shots, 420);
}
if (part === 'pics') {
  // the little pictures of the buttons beside the dolls; the module is bundled for this test alone
  execFileSync('npx', ['esbuild', 'dress-pics.js', '--bundle', '--loader:.jpg=dataurl', '--loader:.txt=text', '--outfile=out/faces-pics.js', '--format=iife', '--global-name=PICS', '--log-level=warning']);
  await T.ev(readFileSync('out/faces-pics.js', 'utf8') + ';window.PIC9=PICS.faceOf;0');
  for (const [k, p] of Object.entries(PEOPLE)) {
    await like(p.look);
    await T.ev(`(()=>{let d=document.getElementById('p9');if(!d){d=document.createElement('div');d.id='p9';d.style.cssText='position:fixed;left:0;top:0;z-index:99999;background:#fff';document.body.append(d)}d.innerHTML=window.PIC9(${FIG}.body.K,150);d.firstElementChild.style.cssText='width:150px;height:150px;display:block';return 0})()`);
    await z(160);
    shots.push((await shot(k), shots.pop()) + '=' + k);
    const s = await T.s('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 150, height: 150, scale: 2 } }),
      f = `${DIR}/${String(shots.length).padStart(3, '0')}-pic.png`;
    writeFileSync(f, Buffer.from(s.data, 'base64'));
    shots.push(f + '=' + k);
  }
  await T.ev('S.length=0;0'); // a second three.js came with the bundle of this test
  sheet('pics', 14, shots, 200);
}
if (part === 'nose') {
  // every nose from the front, half turned and from the side
  const base = { hair: 'tousle', len: 0, top: 4, skin: +(only || 2), hairC: 2, iris: 4, grown: 1 },
    N = [{}, { noseBig: -1 }, { noseBig: 1 }, { noseWide: -1 }, { noseWide: 1 }, { noseLong: -1 }, { noseLong: 1 }, { noseHump: -1 }, { noseHump: 1 }, { noseTip: -1 }, { noseTip: 1 }, { noseBend: -1 }, { noseBend: 1 }, { noseBig: 1, noseHump: 1, noseTip: -0.5 }, { noseBig: 1, noseWide: 1, noseLong: 1, noseHump: 1 }];
  for (const y of [0, 0.6, 1.5])
    for (const f of N) {
      await like({ ...base, f });
      await yaw(y);
      await z(160);
      shots.push((await shot('n', 0.72), shots.pop()) + '=' + (Object.entries(f).map(([k, v]) => k.slice(4) + v).join(' ') || '0'));
    }
  await yaw(0);
  sheet('nose', 15, shots, 190);
}
if (part === 'phone') {
  // the noses as large as on a phone (402x874, sharpness 3): every number at -1 .. 1, three skins, front and turned by 30 degrees
  const base = { hair: 'tousle', len: 0, top: 4, hairC: 1, iris: 0, grown: 1 },
    names = NUMBERS.filter((n) => n.startsWith('nose'));
  for (const skin of only ? only.split(',').map(Number) : [1, 5, 9])
    for (const y of [0, 0.52])
      for (const n of names)
        for (const v of [-1, -0.5, 0, 0.5, 1]) {
          await like({ ...base, skin, f: v ? { [n]: v } : {} });
          await yaw(y);
          await z(110);
          shots.push((await shot('n', 0.56), shots.pop()) + '=' + n.slice(4) + v);
        }
  await yaw(0);
  for (const [i, k] of (only ? only.split(',') : [1, 5, 9]).entries()) sheet('phone-' + k, 15, shots.slice(i * names.length * 10, (i + 1) * names.length * 10), 200);
}
if (part === 'tops') {
  const styles = ['fuzz', 'tousle', 'bowl', 'bob', 'long', 'wavy', 'curly', 'afro', 'puffs', 'locs', 'braids', 'pony', 'buns', 'bun'];
  for (const n of [0, 1, 2, 3, 4, 5, 6, 7])
    for (const h of styles) {
      const top = n < 6 ? n : 0,
        vol = n < 6 ? 0 : n === 6 ? -1 : 1;
      await like({ hair: h, len: +(only || 1), skin: 2, hairC: 2, iris: 4, top, vol });
      await z(150);
      shots.push((await shot(h), shots.pop()) + '=' + h + ' ' + (vol ? 'vol' + vol : top));
    }
  sheet('tops', 14, shots, 190);
}
if (part === 'beards') {
  for (const y of [0, 0.7, 1.4])
    for (const b of [1, 2, 3, 4, 5]) {
      await like({ hair: 'tousle', len: 0, top: 4, skin: 2, hairC: '#5a3018', iris: 4, beard: b, f: { jaw: 0.25 } });
      await yaw(y);
      await z(250);
      shots.push((await shot(b), shots.pop()) + '=' + b);
    }
  await yaw(0);
  sheet('beards', 5, shots, 400);
}
if (part === 'moves') {
  // the faces the live mirror makes
  const M = { rest: {}, smile: { smile: 1 }, open: { open: 1 }, both: { open: 0.6, smile: 1 }, kiss: { pucker: 1 }, kissopen: { pucker: 1, open: 0.7 }, blink: { blinkL: 1, blinkR: 1 }, wink: { blinkL: 1, smile: 0.6 }, brow: { brow: 1 }, low: { brow: -0.6 } };
  for (const k of (only || 'dad1,dad2,opa1,uncle,oma1,aunt,mum2,baby').split(',')) {
    await like(PEOPLE[k].look);
    for (const [n, m] of Object.entries(M)) {
      await T.ev(`(()=>{${FIG}.mover.mirror={x:0,y:0,roll:0,yaw:0,pitch:0,blinkL:0,blinkR:0,open:0,pucker:0,smile:0.5,brow:0,...${JSON.stringify(m)}};return 0})()`);
      await z(160);
      shots.push((await shot(n), shots.pop()) + '=' + k + ' ' + n);
    }
  }
  sheet('moves', 10, shots, 260);
}
if (part === 'hats') {
  // what children draw, on heads of every form: DRAW=crown|hat|mask
  const { P } = await import(process.cwd() + '/t_dress_shapes.mjs'),
    n = process.env.DRAW || 'crown';
  P.mask = Array.from({ length: 41 }, (_, i) => [Math.sin((i / 40) * 6.283) * 0.2, 0.33 + Math.cos((i / 40) * 6.283) * 0.1]);
  await T.act('look-done');
  if ((await T.d()).stage === 'chosen') await T.act('chosen');
  await T.act('front');
  await z(500);
  await T.draw(P[n]);
  await T.act('ready');
  await z(500);
  await T.act('col-4').catch(() => 0);
  await T.act('fill').catch(() => 0);
  await T.tap(...(await T.d()).paper);
  await T.act('done');
  await z(1800);
  if ((await T.d()).stage === 'chosen') await T.act('chosen');
  if (!(await T.has('avatar'))) await T.act('kids');
  await T.act('avatar');
  await z(900);
  await still();
  console.log('   worn', await T.ev(`[...${FIG}.worn.values()].map(w=>w.info.kind).join()`));
  for (const y of [0, 0.75])
    for (const k of (only || 'boy7,mum1,dad2,opa1,oma2,aunt,dad3,uncle2,boy9,baby,opa3,man5').split(',')) {
      await like(PEOPLE[k].look);
      await yaw(y);
      await z(220);
      shots.push((await shot(k), shots.pop()) + '=' + k);
    }
  sheet('hats-' + n, 6, shots, 340);
}
if (part === 'keep') {
  // nothing new chosen: exactly the picture of before. OLD=out/w-dress-old.html makes the pictures to compare with.
  const L = [];
  for (const h of ['fuzz', 'tousle', 'bowl', 'bob', 'long', 'wavy', 'curly', 'afro', 'puffs', 'locs', 'braids', 'pony', 'buns', 'bun']) L.push({ hair: h, len: L.length % 3, eye: ['round', 'big', 'almond', 'sleepy', 'lashes', 'dots'][L.length % 6], iris: L.length % 8, skin: L.length % 12, hairC: L.length, extra: [0, 1, 2, 4, 8, 5][L.length % 6], brow: 0x3a2016 });
  const { HAIRS, SKINS } = await import(process.cwd() + '/dress-body.js').catch(() => ({}));
  for (const l of L) {
    const k = { ...l, hairC: HAIRS[l.hairC][0], endC: HAIRS[l.hairC][1], skin: SKINS[l.skin][0], blush: SKINS[l.skin][1] };
    await T.ev(`(()=>{const b=${FIG}.body;b.restyle({...b.K,endC:undefined,...${JSON.stringify(k)}});G.kit.view.stale();return 0})()`);
    await z(250);
    // every corner, colour and weight of the shapes as one number: pictures alone differ a little from run to run
    console.log('   shape', l.hair, await T.ev(`(()=>{let h=2166136261;const eat=(a)=>{const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);for(let i=0;i<b.length;i++)h=Math.imul(h^b[i],16777619)};${FIG}.body.root.children.filter(o=>o.isSkinnedMesh).slice(0,3).forEach(o=>{for(const k of Object.keys(o.geometry.attributes).sort())eat(o.geometry.attributes[k].array);if(o.geometry.index)eat(o.geometry.index.array)});return (h>>>0).toString(16)})()`));
    await shot(l.hair);
  }
  sheet('keep' + (process.env.TAG || ''), 7);
}
if (part === 'time') {
  const all = [];
  for (const [k, p] of [...Object.entries(PEOPLE), ...Object.entries(PEOPLE)]) {
    all.push([k, await like(p.look), await T.ev('new Promise(r=>{const t=performance.now();requestAnimationFrame(()=>requestAnimationFrame(()=>r(performance.now()-t)))})')]);
    await z(60);
  }
  const one = [];
  for (const n of NUMBERS) for (const v of [-0.5, 0.625]) one.push([n + v, await like({ ...PEOPLE.dad2.look, f: { ...PEOPLE.dad2.look.f, [n]: v } })]);
  const top = (l) => l.sort((a, b) => b[1] - a[1]).slice(0, 5).map((a) => `${a[0]} ${a[1].toFixed(0)}`).join(', '),
    mid = (l) => l[l.length >> 1][1].toFixed(0);
  console.log('   another person: slowest', top(all), 'middle', mid(all), '| one number: slowest', top(one), 'middle', mid(one));
  T.ok('one number under 50 ms', one[0][1] < 50);
  T.ok('another person under 50 ms', all[0][1] < 50);
  console.log('   programs', await T.ev('G.kit.view.renderer.info.programs.length'), 'geometries', await T.ev('G.kit.view.renderer.info.memory.geometries'), 'triangles', await T.ev(`${FIG}.body.triangles`));
}
await T.clean?.();
process.exit((await T.end()) ? 1 : 0);
