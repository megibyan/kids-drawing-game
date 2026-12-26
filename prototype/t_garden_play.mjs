/* The playground of the garden (docs/design/level-up.md, B4).   ./build-world.sh garden -p
   PAGE=out/w-garden-p.html ../../slot.sh perl -e 'alarm 100; exec @ARGV' node t_garden_play.mjs shapes 402x874
   Parts: shapes (shaky drawings of all five, day and night)  use (every thing is used by itself)  call (tap: at once; carried onto it; no animal)
   flick  crowd (12 animals)  leave (reopen, turn, take away in every stage)  fingers  old (a save from before)  speed */
import { open, WEIRD } from './kit_test.mjs';
const [part = 'shapes', size = '402x874', only = ''] = process.argv.slice(2),
  T = await open({ world: 'garden', size, name: 'play-' + part + (only ? '-' + only.replace(/,/g, '_') : ''), m: '' }),
  { ok, z } = T,
  KINDS = ['house', 'ball', 'swing', 'slide', 'boat'].filter((k) => !only || only.split(',').includes(k));
const ring = (cx, cy, rx, ry, n = 30, w = 0, k = 6, end = 1) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * Math.PI * 2 * end,
        q = 1 + w * Math.cos(a * k);
      return [cx + Math.sin(a) * rx * q, cy - Math.cos(a) * ry * q];
    }),
  fine = (p) => p.flatMap((q, i) => (i ? [0.25, 0.5, 0.75, 1].map((k) => [p[i - 1][0] + (q[0] - p[i - 1][0]) * k, p[i - 1][1] + (q[1] - p[i - 1][1]) * k]) : [q]));
// a hand of four years: every line wobbles, always the same way
let seed = 5;
const R = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296,
  shaky = (p, e = 0.035) => fine(p).map(([x, y], i) => [x + (R() - 0.5) * e + Math.sin(i * 0.9) * e * 0.5, y + (R() - 0.5) * e + Math.cos(i * 0.7) * e * 0.5]);
/** What children really draw: several lines, open ends, too low, too small. */
const BAD = {
  house: [[[-0.55, 0.1], [-0.6, -0.68], [0.55, -0.7], [0.58, 0.08]], [[-0.8, 0.05], [0.04, 0.72], [0.74, 0.1], [-0.7, 0.1]]],
  ball: [ring(0.05, -0.1, 0.5, 0.56, 30, 0.04, 3, 0.95)],
  swing: [[[-0.7, -0.3], [0.66, -0.26], [0.6, -0.6], [-0.5, -0.66], [-0.66, -0.34]]],
  slide: [[[-0.78, -0.66], [-0.8, 0.55], [-0.4, 0.6], [-0.14, 0.2], [0.2, -0.26], [0.84, -0.5]], [[0.8, -0.62], [-0.7, -0.68]]],
  boat: [[[-0.8, -0.1], [-0.5, -0.6], [0.5, -0.62], [0.82, -0.14], [-0.74, -0.1]], [[0, -0.1], [0.02, 0.8]], [[0.02, 0.76], [0.5, 0.1], [0, 0.06]]],
}; // prettier-ignore
const TREE = [[[-0.1, -0.8], [-0.12, -0.1], [-0.6, 0], [-0.75, 0.35], [-0.45, 0.7], [0.1, 0.8], [0.6, 0.6], [0.75, 0.2], [0.5, -0.05], [0.12, -0.1], [0.12, -0.8]]], // prettier-ignore
  CAT = [[[-0.8, 0.15], [-0.75, 0.4], [-0.5, 0.5], [-0.42, 0.7], [-0.3, 0.5], [-0.25, 0.15], [0.45, 0.15], [0.75, 0.5], [0.8, 0.45], [0.6, 0], [0.58, -0.6], [0.42, -0.6], [0.4, -0.2], [0.3, -0.2], [0.28, -0.6], [0.12, -0.6], [0.1, -0.2], [-0.15, -0.2], [-0.18, -0.6], [-0.34, -0.6], [-0.36, -0.2], [-0.42, -0.6], [-0.56, -0.6], [-0.5, 0.05], [-0.8, 0.15]]], // prettier-ignore
  BEAR = [[...ring(0, 0.45, 0.32, 0.3, 24), ...ring(0, -0.25, 0.42, 0.45, 24)].map((p) => p)],
  FUR = ['#ffb45e', '#8fa6c8', '#f2f0ea', '#b98a5a', '#ff9ec8', '#6b5a50', '#ffd97a', '#a8d08a'];
/** An animal, a tree or a pond put there without drawing, as if it had been made before. */
const put = (kind, lines, x, zz, o = {}) =>
  T.ev(
    `(() => { const k = G.kit, a = k.artFrom(${JSON.stringify(lines.map((l) => fine(l)))}, { base: '${o.c || '#58a83e'}' }); return k.add('${kind}', { art: a, x: ${x}, z: ${zz}, s: ${o.s || 1}, data: ${JSON.stringify(o.data || {})} }).id; })()`,
  );
const pets = async (n) => {
  for (let i = 0; i < n; i++) await put('animal', i % 3 === 2 ? BEAR : CAT, -1.2 + ((i * 0.9) % 2.6), 1.2 - (i % 4) * 0.6, { c: FUR[i % 8], s: 0.8 });
  await T.ev(`G.kit.things.filter((t) => t.kind === 'animal').forEach((t) => { const b = G.kit.body(t); b.fresh = 0; b.c.hold = false; });0`);
};
const play = () => T.ev('G.kit.garden.play.visits.map((v) => ({ kind: v.kind, phase: v.phase, a: v.a, pet: v.pet, t: v.t, out: v.out || 0, called: v.called }))'),
  back = async () => {
    if (!(await T.d()).things.length) await put('tree', TREE, 1.7, -2.6, { s: 0.7 }); // the very first drawing has no way back
    await z(200);
    if ((await T.d()).stage === 'draw' && (await T.has('back'))) await T.act('back');
    await T.until(async () => (await T.d()).stage !== 'draw', 2000);
    await z(400);
  },
  one = (kind) => T.ev(`(G.kit.things.filter((t) => t.kind === '${kind}').at(-1) || {}).id`),
  on = (kind, ms = 9000) => T.until(async () => (await play()).some((v) => v.kind === kind && (v.phase === 'on' || v.phase === 'play')), ms),
  bare = () => T.ev(`[...G.kit.things].filter((t) => ${JSON.stringify(['house', 'ball', 'swing', 'slide', 'boat'])}.includes(t.kind)).forEach((t) => G.kit.remove(t)); 0`);
/** Through the real buttons: tray, picture, drawing, table. */
async function make(kind, lines = BAD[kind], pic = false) {
  await back();
  if ((await T.d()).stage === 'chosen') await T.act('chosen');
  await T.act('make-play');
  await z(200);
  if (pic) await T.pic('tray');
  await T.act('want-' + kind);
  await T.until(async () => (await T.d()).stage === 'draw', 3000);
  await z(250);
  if (pic) await T.pic(kind + '-paper');
  for (const l of lines) await T.draw(shaky(l), 2);
  await z(150);
  if (pic) await T.pic(kind + '-drawn');
  await T.act('ready');
  await T.until(async () => (await T.d()).stage === 'paint', 5000);
  await z(700);
  if (pic) await T.pic(kind + '-table');
  await T.act('done');
  await T.until(async () => (await T.d()).stage === 'play', 5000);
  return one(kind);
}
const quick = (kind, x = 0, zz = -1, o = {}) =>
  T.ev(`(() => { const k = G.kit, W = ${JSON.stringify(BAD[kind].map((l) => shaky(l)))}, t = k.add('${kind}', { art: k.artFrom(W, { base: ${JSON.stringify({ house: '#fffdf6', ball: '#ffd23d', swing: '#ff7eb6', slide: '#4a9dff', boat: '#fffdf6' }[kind])} }), x: ${x}, z: ${zz}, s: ${o.s || 1}, data: { want: '${kind}' } }); return t.id; })()`);
const PARTS = {
  async shapes() {
    await put('tree', TREE, -1.2, -1.6, { s: 1.5 });
    await back();
    await pets(2);
    for (const k of KINDS) {
      await make(k, BAD[k], true);
      ok(k + ' is there', !!(await one(k)));
      ok('somebody comes at once', await on(k));
      await z(2300);
      await T.pic(k + '-day');
      if (k === 'house') {
        await T.ev('G.kit.setTime(0);0');
        await z(4500);
        await T.pic(k + '-night');
        await T.ev('G.kit.setTime(1);0');
      }
      await bare();
      await z(300);
    }
  },
  async use() {
    await back();
    // nobody touches anything: every thing is used by itself, and the animals come off it again
    await pets(3);
    await put('tree', TREE, 1.1, -2, { s: 1.4 });
    for (const k of KINDS) {
      const id = await quick(k, -0.4, -1);
      const t0 = Date.now();
      ok(k + ' is used by itself', await on(k, 20000));
      console.log('   after', ((Date.now() - t0) / 1000).toFixed(1), 's');
      for (let i = 0; i < 4; i++) {
        await z(k === 'slide' ? 700 : 1100);
        await T.pic(k + i);
      }
      ok('and comes off again', await T.until(async () => !(await play()).some((v) => v.t === id && v.phase === 'on' && v.a > 26), 100) && (k === 'ball' || k === 'slide' ? await T.until(async () => !(await play()).some((v) => v.t === id), 25000) : true));
      await bare();
      await z(700);
      ok('nobody hangs in the air', await T.ev(`G.kit.things.filter((t) => t.kind === 'animal').every((t) => { const b = G.kit.body(t); return !b.ride && b.c.air < 0.9 && Math.abs(b.c.size - b.full()) < 0.05 * b.full(); })`));
    }
  },
  async call() {
    const P = async (id) => ((t) => [t.x, t.y])((await T.d()).things.find((t) => t.id === id));
    // no animal yet: the thing itself answers
    await back();
    for (const k of KINDS) {
      const id = await quick(k, 0, -0.8);
      await z(900);
      await T.tap(...(await P(id)));
      await z(250);
      ok(k + ' alone: chosen and no visit', (await T.d()).stage === 'chosen' && !(await play()).length);
      await T.pic(k + '-alone');
      if ((await T.d()).stage === 'chosen') await T.act('chosen');
      await bare();
      await z(200);
    }
    await pets(1);
    for (const k of KINDS) {
      const id = await quick(k, 0, -0.8);
      await z(700);
      await T.ev(`G.kit.garden.play.dueIn = 1e9;0`); // nobody has an idea of its own now
      await bare9(id);
      await T.tap(...(await P(id)));
      await z(120);
      ok(k + ' tapped: on its way at once', (await play()).some((v) => v.t === id));
      ok('is there', await on(k, 7000));
      // now a hand carries the animal onto it
      await T.ev(`G.kit.choose(null);G.kit.garden.play.dueIn = 1e9;0`).catch(() => 0);
      const pet = await T.ev(`G.kit.things.find((t) => t.kind === 'animal').id`);
      await T.until(async () => !(await play()).length, 200);
      await T.ev(`(() => { const b = G.kit.body(G.kit.find('${pet}')); G.kit.things.length; })()`);
      const a = await P(pet),
        b = await P(id);
      if (k !== 'ball') {
        await T.drag(Array.from({ length: 16 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / 15 + (i < 8 ? i * 4 : (15 - i) * 4), a[1] + ((b[1] - a[1]) * i) / 15]), 14);
        await z(700);
        ok('carried onto it: it is on it', (await play()).some((v) => v.t === id && ['up', 'on'].includes(v.phase)));
      }
      await T.pic(k + '-carried');
      if ((await T.d()).stage === 'chosen') await T.act('chosen');
      await bare();
      await z(900);
    }
  },
  async flick() {
    await back();
    const id = await quick('ball', 0, 0),
      at = async () => ({ ...(await T.d()).things.find((t) => t.id === id), ...(await T.ev(`(() => { const b = G.kit.body(G.kit.find('${id}')), p = b.root.position; return { px: p.x, pz: p.z, v: b.speed() }; })()`)) });
    await z(900);
    for (const [dx, dy, t] of [[90, -40, 'right'], [-140, 20, 'left'], [0, -110, 'away'], [40, 90, 'near']]) { // prettier-ignore
      const a = await at();
      await T.drag(Array.from({ length: 8 }, (_, i) => [a.x + (dx * i) / 7, a.y + (dy * i) / 7]), 12);
      const b = await at();
      await z(700);
      const c = await at();
      ok(`flicked ${t}: rolls on by ${Math.hypot(c.px - b.px, c.pz - b.pz).toFixed(2)}`, Math.hypot(c.px - b.px, c.pz - b.pz) > 0.12);
      await z(1500);
      const e = await at();
      ok('all of it on the glass', e.x > 10 && e.x < T.W - 10 && e.y > 10 && e.y < T.H - 10);
      if ((await T.d()).stage === 'chosen') await T.act('chosen');
    }
    await T.pic('ball');
  },
  async crowd() {
    await back();
    await put('tree', TREE, -1.3, -2, { s: 1.5 });
    await pets(+process.env.PETS || 12);
    for (const k of KINDS) await make(k); // each finds its own place
    await z(4000);
    await T.pic('early');
    await z(5000);
    const p = await play();
    ok('several play: ' + p.map((v) => v.kind + ' ' + v.phase).join(), p.length >= 4);
    for (const k of KINDS) ok('never more than there is room for: ' + k, p.filter((v) => v.kind === k).length <= 2);
    const o = await T.ev(`(() => { const k = G.kit, L = k.things.filter((t) => ['house', 'slide', 'boat', 'swing'].includes(t.kind) && k.body(t).solid).map((t) => { const [w, d] = k.body(t).foot(), p = k.body(t).root.position; return { k: t.kind, x: p.x, z: p.z, w, d }; }), o = [];
      for (const a of L) for (const b of L) if (a.k < b.k) { const x = a.w + b.w - Math.abs(a.x - b.x), z = a.d + b.d - Math.abs(a.z - b.z); if (x > 0.2 && z > 0.2) o.push(a.k + '/' + b.k + ' ' + Math.min(x, z).toFixed(2)); } return o; })()`);
    ok('nothing stands in another thing ' + o.join(), !o.length);
    await T.pic('later');
    await T.ev('G.kit.setTime(0);0');
    await z(6000);
    await T.pic('night');
    ok('at night only the house is used', (await play()).every((v) => v.kind === 'house' || v.phase === 'down' || v.called));
  },
  async leave() {
    await pets(only ? 1 : 8);
    for (const k of ['house', 'ball', 'swing', 'slide', 'boat']) {
      const id = await quick(k, 0, -0.9);
      for (const ph of ['go', 'up', 'on', 'down']) {
        if (k === 'ball' && ph !== 'go') continue;
        await T.ev(`G.kit.garden.play && (G.kit.garden.play.rest.clear(), (G.kit.garden.play.dueIn = 0));0`);
        await T.until(async () => (await play()).some((v) => (ph === 'go' ? ['go', 'run', 'play'].includes(v.phase) : v.phase === ph)), ph === 'down' ? 1500 : 6000);
        if (ph === 'on') await T.turn();
        await T.reopen();
        const s = await T.ev(`({ n: G.kit.things.length, alive: G.kit.things.every((t) => G.kit.body(t)), bad: G.kit.things.filter((t) => ![t.x, t.z, t.s].every(Number.isFinite)).length, s: G.kit.things.filter((t) => t.kind === 'animal').map((t) => t.s) })`);
        ok(`${k} left while "${ph}": all there again`, s.n === (only ? 2 : 9) && s.alive && !s.bad && s.s.every((v) => Math.abs(v - 0.8) < 0.01));
      }
      await T.until(async () => (await play()).length, 5000);
      await bare(); // the thing goes while somebody is on it
      await z(900);
      ok('taken away: everybody stands', await T.ev(`G.kit.things.filter((t) => t.kind === 'animal').every((t) => { const b = G.kit.body(t); return !b.ride && b.c.air < 0.9; })`));
    }
  },
  async fingers() {
    await back();
    await pets(8);
    for (const [i, k] of KINDS.entries()) await quick(k, -1 + i * 0.5, -1.5 + (i % 3) * 0.6);
    await z(3000);
    const five = (n) => Array.from({ length: 5 }, (_, i) => ({ x: T.W * (0.14 + 0.18 * i) + 26 * Math.sin(n * 0.7 + i), y: T.H * (0.46 + 0.07 * (i % 3)) + 40 * Math.cos(n * 0.5 + i * 2), radiusX: 14, radiusY: 14, force: 1, id: i + 1 }));
    for (let r = 0; r < 8; r++) {
      await T.s('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: five(r * 9) });
      for (let n = 0; n < 14; n++) await T.s('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: five(r * 9 + n) }), await z(16);
      await T.s('Input.dispatchTouchEvent', { type: r % 3 ? 'touchEnd' : 'touchCancel', touchPoints: [] });
      await z(200);
    }
    await z(2500);
    ok('everything is still there', (await T.d()).things.length >= 11);
    if ((await T.d()).stage === 'chosen') await T.act('chosen');
    ok('back to the garden', (await T.d()).stage === 'play');
    await T.pic('after');
  },
  async weird() {
    for (const k of KINDS)
      for (const w in WEIRD) {
        const r = await T.ev(`(() => { try { const k = G.kit, a = k.artFrom(${JSON.stringify([WEIRD[w]].flat(Array.isArray(WEIRD[w][0][0]) ? 1 : 0))}, { base: '#4a9dff' }); if (!a) return 'none'; const t = k.add('${k}', { art: a, x: 0, z: -1, s: 1, data: { want: '${k}' } }), b = k.body(t); let n = 0; b.root.traverse((o) => { if (o.isMesh) { const p = o.geometry.attributes.position.array; for (const v of p) if (!Number.isFinite(v)) n++; } }); return n || !b.play ? 'broken ' + n : 'ok'; } catch (e) { return e.message; } })()`);
        await z(950);
        if (['blob', 'line', 'dot', 'scribble'].includes(w) || r !== 'ok') await T.pic(k + '-' + w);
        ok(`${k} from "${w}": ${r}`, r === 'ok' || r === 'none');
        await bare();
      }
  },
};
const bare9 = (id) => T.ev(`(() => { const S = G.kit.garden.play; S.visits.slice().forEach((v) => (v.long = 0)); })()`);
await PARTS[part]();
await T.clean();
process.exit((await T.end()) ? 1 : 0);
