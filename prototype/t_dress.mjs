// The way a child takes through the dress-up world. node t_dress.mjs <what> <size>   what: first, all, show, sets, tidy
import { open } from './kit_test.mjs';
const [what = 'first', size = '402x874', hash = 'en'] = process.argv.slice(2);
export const P = {
  dress: [
    [-0.12, 0.08],
    [-0.3, 0.02],
    [-0.32, -0.08],
    [-0.17, -0.06],
    [-0.16, -0.2],
    [-0.42, -0.66],
    [-0.2, -0.6],
    [0, -0.68],
    [0.2, -0.6],
    [0.42, -0.66],
    [0.16, -0.2],
    [0.17, -0.06],
    [0.32, -0.08],
    [0.3, 0.02],
    [0.12, 0.08],
    [0, 0.02],
    [-0.12, 0.08],
  ],
  cape: [
    [-0.14, 0.07],
    [-0.3, -0.35],
    [-0.44, -0.74],
    [-0.2, -0.68],
    [0, -0.8],
    [0.2, -0.68],
    [0.44, -0.74],
    [0.3, -0.35],
    [0.14, 0.07],
    [-0.14, 0.07],
  ],
  crown: [
    [-0.24, 0.48],
    [-0.28, 0.76],
    [-0.14, 0.62],
    [0, 0.8],
    [0.14, 0.62],
    [0.28, 0.76],
    [0.24, 0.48],
    [-0.24, 0.48],
  ],
  shield: Array.from({ length: 25 }, (_, i) => [0.48 + Math.sin((i / 24) * 6.283) * 0.2, -0.17 + Math.cos((i / 24) * 6.283) * 0.24]),
  trousers: [
    [-0.17, -0.22],
    [-0.2, -0.76],
    [-0.03, -0.76],
    [0, -0.42],
    [0.03, -0.76],
    [0.2, -0.76],
    [0.17, -0.22],
    [-0.17, -0.22],
  ],
  top: [
    [-0.1, 0.09],
    [-0.42, -0.02],
    [-0.38, -0.16],
    [-0.18, -0.08],
    [-0.18, -0.34],
    [0.18, -0.34],
    [0.18, -0.08],
    [0.38, -0.16],
    [0.42, -0.02],
    [0.1, 0.09],
    [0, 0.03],
    [-0.1, 0.09],
  ],
  wings: [
    [0.03, -0.05],
    [0.25, 0.3],
    [0.6, 0.35],
    [0.55, 0.05],
    [0.35, -0.05],
    [0.5, -0.3],
    [0.25, -0.35],
    [0.03, -0.12],
    [-0.03, -0.12],
    [-0.25, -0.35],
    [-0.5, -0.3],
    [-0.35, -0.05],
    [-0.55, 0.05],
    [-0.6, 0.35],
    [-0.25, 0.3],
    [-0.03, -0.05],
    [0.03, -0.05],
  ],
  hat: [
    [-0.34, 0.42],
    [-0.34, 0.48],
    [-0.2, 0.5],
    [-0.05, 0.95],
    [0.03, 0.97],
    [0.2, 0.5],
    [0.34, 0.48],
    [0.34, 0.42],
    [-0.34, 0.42],
  ],
  star: Array.from({ length: 11 }, (_, i) => {
    const a = (i / 10) * 6.283,
      r = i % 2 ? 0.3 : 0.7;
    return [Math.sin(a) * r, Math.cos(a) * r];
  }),
};
const T = await open({ world: 'dress', size, hash, name: 't' + what });
const { z } = T;
/** Draws one thing: which button, outline, colour 0-12, fabric. */
export async function sew(button, line, col = 1, fin = null, pat = null) {
  if ((await T.d()).stage === 'chosen') await T.act('chosen');
  if (await T.has('close-tray')) await T.act('close-tray');
  await T.act(button);
  await z(700);
  for (const l of Array.isArray(line[0][0]) ? line : [line]) await T.draw(l);
  if (sew.shoot) await T.pic('draw');
  await T.act('ready');
  await z(500);
  await T.act('col-' + col);
  await T.act('fill');
  await T.tap(...(await T.d()).paper);
  await z(120);
  if (pat) {
    await T.act('col-' + pat[1]);
    await T.act('patterns');
    await T.act('pat-' + pat[0]);
    await T.act('close-tray');
  }
  if (fin) {
    await T.act('finishes');
    await T.act('fin-' + fin);
    await T.act('close-tray');
  }
  await z(300);
  if (sew.shoot) await T.pic('paint');
  await T.act('done');
  T.ok('worn: ' + JSON.stringify(await T.ev('G.kit.things.at(-1).data')), await T.until(async () => (await T.d()).stage === 'play', 4000));
}
const face = async (k) => {
  if (!(await T.has('kid-' + k))) await T.act('kids');
  await T.act('kid-' + k);
  await z(200);
};
const J = async () => {
  const d = await T.d();
  console.log('   ', d.stage, 'calls', d.calls, 'tri', d.triangles, 'waiting', d.waiting, 'bytes', d.bytes, JSON.stringify(d.ills));
};
if (what === 'first') {
  await z(1500);
  await T.pic('open');
  await J();
  await face('c');
  await z(1200);
  await T.pic('paper');
  sew.shoot = 1;
  await T.draw(P.dress);
  await T.act('ready');
  await z(900);
  await T.pic('paint');
  await T.act('col-1');
  await T.act('fill');
  await T.tap(...(await T.d()).paper);
  await T.act('done');
  await z(1200);
  await T.pic('twirl');
  await z(2500);
  await T.pic('worn');
  await J();
  await sew('behind', P.cape, 2);
  await z(900);
  await T.pic('cape');
  await z(2500);
  await sew('front', P.crown, 4, 'metal');
  await z(2600);
  await T.pic('crowned');
  await J();
}
if (what === 'all' || what === 'show') {
  await face('a');
  await z(400);
  await T.act('back');
  await sew('front', P.dress, 1, null, ['dots', 11]);
  await sew('front', P.crown, 4, 'metal');
  await T.act('kids');
  await face('b');
  await sew('front', P.top, 9, 'metal');
  await sew('front', P.trousers, 7, 'wool', ['stripes', 11]);
  await sew('front', P.shield, 2, 'metal');
  await T.act('kids');
  await face('e');
  await sew('front', P.trousers, 7);
  await sew('behind', P.cape, 2);
  await T.act('kids');
  await face('d');
  await sew('front', P.hat, 8, 'glitter');
  await sew('behind', P.wings, 6, 'glass');
  await z(1500);
  await T.pic('four');
  await J();
}
if (process.env.COUNT)
  console.log(
    await T.ev(`(()=>{const o={};G.kit.scene.traverse((m)=>{if(!m.isMesh)return;let v=true;for(let p=m;p;p=p.parent)v=v&&p.visible;if(!v)return;
  const g=m.geometry,n=(g.index?g.index.count:g.attributes.position.count)/3*(m.count||1);const k=m.type+' '+(m.castShadow?'cast ':'')+Math.round(n);o[k]=(o[k]||0)+1;});return JSON.stringify(o)})()`),
  );
if (what === 'show') {
  await T.act('show');
  for (let i = 0; i < 12; i++) {
    await z(i ? 2100 : 1900);
    await T.pic('show' + i);
  }
  await T.act('camera');
  await z(2500);
  await T.pic('card');
  await J();
}
if (what === 'sets') {
  await face('b');
  await z(500);
  await T.act('back');
  await z(900);
  await T.pic('castle');
  for (const s of ['city', 'sea', 'own']) {
    if (!(await T.has('set-' + s))) await T.act('places');
    await T.act('set-' + s);
    await z(3000);
    await T.act('close-tray');
    await z(300);
    await T.pic(s);
    await J();
  }
  if (process.env.NIGHT) {
    await T.ev('G.kit.setTime(.03);0');
    for (const s of ['castle', 'city', 'sea', 'own']) {
      await T.act('places');
      await T.act('set-' + s);
      await z(1500);
      await T.act('close-tray');
      await z(300);
      await T.pic('night-' + s);
    }
  }
}
const data = (i) =>
  T.ev(`(()=>{const c=G.kit.things.filter(t=>t.kind==='cloth')[${i}];return c&&{...c.data,parts:Object.keys(c.parts),kid:(G.kit.find(c.data.on)||{data:{}}).data.k}})()`);
const at = async (id) => (await T.d()).things.find((t) => t.id === id);
const choose = async (t) => {
  if ((await T.d()).stage === 'chosen') await T.act('chosen');
  const q = await at(t);
  await T.tap(q.x, q.y);
  await z(400);
  return (await T.d()).chosen === t;
};
const haul = async (a, b) => {
  const n = 14;
  await T.drag(
    Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]),
    16,
  );
  await z(900);
};
if (what === 'tidy') {
  await face('c');
  await z(300);
  await T.act('back');
  await sew('front', P.dress, 7);
  await z(2600);
  const dress = (await T.d()).things.find((t) => t.kind === 'cloth').id;
  T.ok('the dress can be chosen', await choose(dress));
  await T.act('decor');
  await T.act('motif');
  await z(500);
  await T.draw(P.star);
  await T.act('ready');
  await z(500);
  await T.act('col-2');
  await T.act('fill');
  await T.tap(...(await T.d()).paper);
  await z(200);
  await T.act('done');
  await z(3000);
  T.ok('it has a motif, all over: ' + JSON.stringify(await data(0)), (await data(0)).parts.includes('motif'));
  await T.pic('all-over');
  for (const n of ['once', 'rows']) {
    if ((await T.d()).stage !== 'chosen') await choose(dress);
    if (!(await T.has('repeat'))) await T.act('decor');
    await T.act('repeat');
    await z(700);
    await T.pic(n);
  }
  if ((await T.d()).stage === 'chosen') await T.act('chosen');
  if (await T.has('close-tray')) await T.act('close-tray');
  await T.act('kids');
  await face('b');
  await z(1200);
  if (await T.has('close-tray')) await T.act('close-tray');
  else if (!(await T.has('kids'))) await T.act('back');
  const two = (await T.d()).things.filter((t) => t.kind === 'child');
  T.ok('two children', two.length === 2);
  const q = await at(dress);
  await haul([q.x, q.y], [two[1].x, two[1].y + (q.y - two[0].y)]);
  T.ok('dragged to the other child: ' + (await data(0)).kid, (await data(0)).kid === 'b');
  await z(2500);
  await T.pic('moved');
  if ((await T.d()).stage === 'chosen') await T.act('chosen');
  const r = await at(dress);
  await haul([r.x, r.y], [r.x + Math.sign(r.x - two[0].x) * T.W * 0.17, r.y]);
  console.log('   pulled off', JSON.stringify(await data(0)));
  await z(900);
  await T.pic('off');
  if (!(await T.has('close-tray')) && (await T.d()).stage === 'chosen') await T.act('chosen');
  if ((await data(0)).on !== null) T.ok('pulled off it hangs on a stand', false);
  else {
    T.ok('pulled off it hangs on a stand', true);
  }
  T.ok('chosen on the stand', await choose(dress));
  await T.act('where');
  await z(300);
  await T.pic('where');
  await T.act('stow');
  await z(500);
  T.ok('in the wardrobe', (await data(0)).on === 'box');
  if ((await T.d()).stage === 'chosen') await T.act('chosen');
  await T.act('wardrobe');
  await z(300);
  await T.pic('wardrobe');
  await T.act('wear-0');
  await z(600);
  T.ok('worn again by ' + (await data(0)).kid, !!(await data(0)).kid);
  if (await T.has('close-tray')) await T.act('close-tray');
  await z(2600);
  await T.act('places');
  await T.act('set-own');
  await z(2600);
  await T.act('close-tray');
  await T.act('paint-wall');
  await z(900);
  await T.act('col-5');
  await T.act('thick');
  const p = (await T.d()).paper;
  for (let i = 0; i < 4; i++) await haul([p[0] - p[2] * 0.7, p[1] - p[2] * (0.5 - i * 0.3)], [p[0] + p[2] * 0.7, p[1] - p[2] * (0.4 - i * 0.3)]);
  await T.pic('wall-table');
  await T.act('done');
  await z(1500);
  await T.pic('wall');
  const a = await T.d();
  await T.reopen();
  await z(1200);
  const b = await T.d();
  T.ok('the same after opening again', a.things.length === b.things.length && b.things.every((t) => t.alive));
  await T.pic('reopened');
  await J();
}
if (what === 'fly') {
  await face('c');
  await z(400);
  await T.act('back');
  const ring = Array.from({ length: 21 }, (_, i) => [Math.sin((i / 20) * 6.283) * 0.11, -0.42 + Math.cos((i / 20) * 6.283) * 0.11]);
  await sew('front', P.trousers, 5);
  await sew('behind', [P.cape, ring], 0);
  await z(2800);
  const c = await T.ev(`G.kit.things.at(-1).parts.body.relief`);
  console.log('   inside lines', JSON.stringify(c).slice(0, 80));
  await T.act('show');
  for (let i = 0; i < 16; i++) {
    await z(900);
    await T.pic('fly' + i);
  }
}
if (what === 'calm') {
  // less movement asked for by the device
  await T.s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await T.reopen();
  T.ok('calm', await T.ev('G.kit.calm'));
  await face('e');
  await z(600);
  if (await T.has('back')) await T.act('back');
  else await T.act('close-tray');
  await sew('front', P.dress, 1);
  await sew('behind', P.cape, 2);
  await z(500);
  await T.act('show');
  for (let i = 0; i < 6; i++) {
    await z(2000);
    await T.pic('calm' + i);
  }
}
await T.clean();
await T.end();
process.exit(0);
