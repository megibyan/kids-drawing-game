// The wild land with the drawings a four-year-old makes: shaky, open, several strokes, half of it missing, too small, too low, or something else altogether.
// node t_wild_real.mjs <friends> [size] [how]     friends: longneck,unicorn | all | first | parts | own      how: shaky half strokes small gap (default: another one for each)
import { open } from './kit_test.mjs';
const { FRIENDS, STYLES } = await import('./wild-want.js');
const [who = 'all', size = '834x1194', how9] = process.argv.slice(2);
const line = (p, n = 3) => p.flatMap((q, i) => (i ? Array.from({ length: n }, (_, k) => [p[i - 1][0] + ((q[0] - p[i - 1][0]) * (k + 1)) / n, p[i - 1][1] + ((q[1] - p[i - 1][1]) * (k + 1)) / n]) : [q])),
  wob = (p, a = 0.035, d = 0) => line(p, 1).map(([x, y], i) => [x + a * Math.sin(i * 0.61 + d) + 0.4 * a * Math.sin(i * 1.7), y + a * Math.cos(i * 0.47 + d) + 0.4 * a * Math.cos(i * 1.9)]);
/** One outline as different hands draw it. */
export const HANDS = {
  shaky: (F) => [wob([...F.body, F.body[0]], 0.045), ...F.more.map((m, i) => wob([...m[1], m[1][0]], 0.03, i))],
  half: (F) => [wob(F.body.slice(0, Math.floor(F.body.length * 0.62)), 0.035)],
  strokes: (F) => {
    const n = F.body.length,
      at = [0, 0.27, 0.5, 0.78, 1].map((k) => Math.floor(k * n));
    return [...at.slice(1).map((e, i) => wob(F.body.slice(at[i] + 2, e - 1), 0.035, i * 2)), ...F.more.slice(0, 1).map((m) => wob(m[1].slice(0, -3), 0.02))];
  },
  small: (F) => HANDS.shaky(F).map((s) => s.map(([x, y]) => [x * 0.5 - 0.15, y * 0.46 - 0.42])),
  gap: (F) => [wob(F.body.slice(3, -9), 0.05, 1), ...F.more.slice(-1).map((m) => wob(m[1].slice(2, -2), 0.025))],
};
if (process.argv[1].endsWith('t_wild_real.mjs')) {
  const T = await open({ world: 'wild', size, name: 'real-' + who.split(',')[0] }),
    { z } = T;
  const last = () => T.ev(`(()=>{const t=G.kit.things.filter(t=>t.kind==='friend').at(-1);return t&&{id:t.id,out:!!t.data.out,want:t.data.want||null,parts:Object.keys(t.parts).join()}})()`);
  const egg = async (i) => {
    if ((await T.d()).stage !== 'paint') await T.act('new-egg');
    await T.until(async () => (await T.d()).stage === 'paint', 4000);
    await T.act('col-' + ((i * 3 + 1) % 9));
    await T.act('fill');
    await z(500);
    await T.act('done');
    await T.until(() => T.has('want-free'), 3000);
  };
  const pick = async (k) => {
    for (let i = 0; i < 4 && !(await T.has('want-' + k)); i++) await T.act('want-more');
    await T.act('want-' + k);
    await z(450);
  };
  const born = async (name) => {
    await z(600);
    await T.act('done');
    T.ok(name + ' hatches', await T.until(async () => ((q) => q && q.out)(await last()), 7000));
  };
  if (who === 'first') {
    await z(900);
    await T.pic('1-egg');
    await egg(1);
    await z(900);
    await T.pic('2-who');
    await pick('unicorn');
    await T.pic('3-dots');
    for (const s of HANDS.strokes(FRIENDS.unicorn)) await T.draw(s, 2);
    await T.pic('4-ink');
    await T.act('ready');
    await z(700);
    await T.pic('5-table');
    await T.act('done');
    await z(1250);
    await T.pic('6-knock');
    await T.until(`document.hidden||1`, 1);
    await z(1450);
    await T.pic('7-peep');
    await T.until(async () => ((q) => q && q.out)(await last()), 7000);
    await z(250);
    await T.pic('8-out');
    await z(1100);
    await T.pic('9-shown');
    await z(3200);
    await T.pic('10-home');
    await T.act('new-egg');
    await z(700);
    await T.act('back').catch(() => {});
    await T.pic('11-back');
  } else if (who === 'parts') {
    await egg(0);
    await pick('free');
    const { DINO } = await import('./t_wild_shapes.mjs');
    await T.draw(line(DINO, 5));
    await T.act('ready');
    await born('free dinosaur');
    await z(4200);
    let n = 0;
    for (const k of (how9 && STYLES[how9] ? [how9] : Object.keys(STYLES)))
      for (const st of Object.keys(STYLES[k])) {
        await T.ev('G.kit.mode("play");G.kit.choose(G.kit.things[0]);0');
        await z(250);
        await T.act('parts');
        await T.act('part-' + k);
        if (await T.has('part-draw')) await T.act('part-draw');
        await z(200);
        if (!n++ || st === Object.keys(STYLES[k])[0]) await T.pic('tray-' + k);
        await T.act('style-' + st);
        await z(300);
        const L = await T.ev(`G.kit.kind9?0:WILD9.dots(G.kit)`);
        await T.draw(wob(L[0].slice(0, -4), 0.02), 2);
        await T.pic(k + '-' + st + '-ink');
        await T.act('ready');
        await z(650);
        await T.act('done');
        await z(400);
        await T.ev(`(()=>{const t=G.kit.things[0];G.kit.state.dress={id:t.id,how:'face'};G.kit.mode('close');return 0})()`);
        await z(1100);
        await T.pic(k + '-' + st);
        await T.ev(`(()=>{const t=G.kit.things[0];G.kit.mode('play');return 0})()`);
        if (st === Object.keys(STYLES[k]).at(-1)) await T.ev(`(()=>{const t=G.kit.things[0];delete t.parts['${k}'];G.kit.body(t).dress();return 0})()`);
        await z(300);
      }
  } else if (who === 'gifts') {
    const { GIFTS9 } = await import('./wild-want.js');
    for (const [i, k] of ['longneck', 'unicorn'].entries()) {
      await egg(i);
      await pick(k);
      for (const s of HANDS.half(FRIENDS[k])) await T.draw(s, 1);
      await T.act('ready');
      await born(k);
      await z(3600);
    }
    for (const k of how9 ? how9.split(',') : ['hill', 'treat', 'flower', 'cloud', 'rainbow'])
      for (const w of k === 'rainbow' ? [k] : Object.keys(GIFTS9[k])) {
        await T.act('gifts');
        if (w === 'hill') await T.pic('tray');
        await T.act('gift-' + k);
        await z(300);
        if (k !== 'rainbow') {
          const L = GIFTS9[k][w].line;
          await T.draw(wob(L.slice(0, -Math.floor(L.length * 0.2)), 0.03), 2);
          await T.pic(w + '-ink');
          await T.act('ready');
        }
        await z(700);
        await T.pic(w + '-table');
        await T.act('done');
        await z(1800);
        await T.pic(w);
      }
    // one use every 5 to 10 s: two more must come within 25 s
    const uses = () => T.ev('JSON.stringify(WILD9.X.used||[])').then(JSON.parse),
      t0 = (await T.ev('G.kit.now')) || 0,
      late = async () => (await uses()).filter((q) => q[1] > t0);
    for (let i = 0; i < 5; i++) await z(3000), await T.pic('use-' + i);
    await T.until(async () => (await late()).length > 1, 10000);
    console.log('   uses', JSON.stringify(await uses()), 'from', t0.toFixed(1));
    T.ok('the friends use the gifts by themselves', (await late()).length > 1);
  } else if (who === 'keep') {
    // every step survives closing and turning
    const [W, H] = size.split('x'),
      look = async (n) => {
        const f = () => T.ev(`(()=>{const d=G.debug();return JSON.stringify([d.stage,[...document.querySelectorAll('.row [data-act]')].map(b=>b.dataset.act).join(),G.kit.things.map(t=>[t.id,t.data.want||0,!!t.data.out,Object.keys(t.parts).sort().join(),JSON.stringify(t.data.pieces||0).length,t.art?t.art.points.length:0])])})()`);
        await z(400);
        const a = await f();
        await T.reopen();
        await z(300);
        const b = await f();
        T.ok('reopened: ' + n, a === b) || console.log(a, '\n', b);
        await T.turn(`${H}x${W}`);
        await z(400);
        await T.pic(n + '-turned');
        await T.turn(`${W}x${H}`);
        await z(300);
      };
    await egg(2);
    await look('who');
    await pick('threehorn');
    await look('dots');
    for (const s of HANDS.shaky(FRIENDS.threehorn)) await T.draw(s, 1);
    await look('ink');
    await T.act('ready');
    await z(500);
    await look('table');
    await T.act('done');
    await z(900);
    await T.turn(`${H}x${W}`);
    await z(300);
    await T.pic('knock-turned');
    await T.turn(`${W}x${H}`);
    T.ok('hatches after a turn', await T.until(async () => (await last()).out, 7000));
    await z(4000);
    await look('home');
    await T.ev('G.kit.choose(G.kit.things[0]);0');
    await z(300);
    await T.act('parts');
    await T.act('part-wings');
    await look('styles');
    await T.act('style-bat');
    await z(300);
    await look('wings');
    await T.draw(wob((await T.ev('WILD9.dots(G.kit)'))[0], 0.02), 2);
    await T.act('ready');
    await z(500);
    await look('wings-table');
    await T.act('done');
    await z(2500);
    await look('winged');
    // the shape again, with the help set to each of its three steps
    for (const n of [0, 1, 2]) {
      await T.ev('G.kit.choose(G.kit.things[0]);0');
      await z(300);
      await T.act('redraw');
      for (let i = 0; i < n + 1; i++) await T.act('help');
      await z(300);
      await T.pic('help-' + n);
      await T.act('back');
    }
  } else if (who === 'own') {
    // other ideas stay: a round one, a cat face, a line, with a picked shape under them
    const ring = (x, y, r) => Array.from({ length: 30 }, (_, i) => [x + Math.sin((i / 29) * 6.283) * r, y + Math.cos((i / 29) * 6.283) * r]);
    const OWN = { round: [ring(0, 0, 0.62), ring(-0.2, 0.2, 0.06), ring(0.2, 0.2, 0.06)], snail: [Array.from({ length: 60 }, (_, i) => [Math.cos(i * 0.25) * i * 0.011, Math.sin(i * 0.25) * i * 0.011])], line: [line([[-0.6, -0.5], [0.5, 0.6]], 9)] };
    let i = 0;
    for (const [k, S] of Object.entries(OWN)) {
      await egg(i);
      await pick(['unicorn', 'longneck', 'dragon'][i++]);
      for (const s of S) await T.draw(s, 3);
      await T.act('ready');
      await z(300);
      await T.pic(k + '-table');
      await born(k);
      await z(1300);
      await T.pic(k);
      await z(1800);
    }
  } else {
    const list = who === 'all' ? Object.keys(FRIENDS) : who.split(','),
      hands = Object.keys(HANDS);
    let i = 0;
    for (const k of list) {
      const how = how9 || hands[i % hands.length];
      await egg(i++);
      await pick(k);
      for (const s of HANDS[how](FRIENDS[k])) await T.draw(s, 1);
      await T.pic(`${k}-${how}-ink`);
      await T.act('ready');
      await z(600);
      await T.pic(`${k}-${how}-table`);
      await born(`${k} (${how})`);
      await z(1500);
      await T.pic(`${k}-${how}`);
      const q = await last();
      T.ok(`${k} is ${q.want}, parts ${q.parts}`, q.want === k && FRIENDS[k].more.every((m) => q.parts.includes(m[0])));
      await z(2300);
      await T.pic(`${k}-${how}-home`);
      if (list.length > 5 && i % 3 === 0) await T.ev('G.kit.things.slice().forEach(t=>G.kit.remove(t));0'), await z(300);
    }
  }
  await T.clean();
  await T.end();
  process.exit(0);
}
