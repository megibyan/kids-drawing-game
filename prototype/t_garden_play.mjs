/* The playground of the garden (docs/design/level-up.md, B4).   ./build-world.sh garden -p
   PAGE=out/w-garden-p.html ../../slot.sh perl -e 'alarm 100; exec @ARGV' node t_garden_play.mjs shapes 402x874
   Parts: shapes (shaky drawings of all five, day and night)  use (every thing is used by itself)  call (tap: at once; carried onto it; no animal)
   poor (one line, a dot, a zigzag ... for all five: can it still be used)  seen (what was just made is not hidden, hides nothing small, is not under a button)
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
const PLAYS = ['house', 'swing', 'slide', 'boat'],
  POOR = {
    slash: [[[-0.6, 0.5], [0, 0.02], [0.6, -0.5]]], back: [[[-0.5, -0.4], [0.5, 0.35]]], flat: [[[-0.7, 0.1], [0.7, 0.12]]], up: [[[0, -0.6], [0.04, 0.6]]], dot: [[[0, 0], [0.01, 0]]],
    zigzag: [Array.from({ length: 9 }, (_, i) => [-0.7 + 0.175 * i, i % 2 ? 0.35 : -0.3])], tiny: [ring(0.4, 0.4, 0.08, 0.08)], open: [[[-0.5, -0.6], [-0.5, 0.1], [0, 0.7], [0.5, 0.1]]],
    vee: [[[-0.5, 0.5], [0, -0.4], [0.5, 0.5]]], roof: [[[-0.6, -0.1], [0, 0.5], [0.6, -0.1]]], ring: [ring(0, 0, 0.55, 0.6, 30, 0.03, 3, 0.95)],
    scribble: [Array.from({ length: 60 }, (_, i) => [0.6 * Math.sin(i * 0.61) * Math.cos(i * 0.11), 0.55 * Math.cos(i * 0.47 + 1)])],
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
const lines9 = async () => {
  const { build } = await import('esbuild');
  await build({ stdin: { contents: "export { animalLine } from './creature-animals.js'", resolveDir: '.' }, bundle: true, format: 'esm', platform: 'node', outfile: 'out/lines9.mjs', logLevel: 'error' });
  return import(new URL('out/lines9.mjs', import.meta.url).href);
};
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
      const first = ((await play()).find((v) => v.t === id && ['on', 'play'].includes(v.phase)) || {}).pet;
      for (let i = 0; i < 4; i++) {
        await z(k === 'slide' ? 700 : 1100);
        await T.pic(k + i);
      }
      // the one that got on gets off by itself; another one may take its place at once
      ok('and comes off again', !!first && (await T.until(async () => !(await play()).some((v) => v.t === id && v.pet === first), 45000)));
      await bare();
      await z(700);
      ok('nobody hangs in the air', await T.ev(`G.kit.things.filter((t) => t.kind === 'animal').every((t) => { const b = G.kit.body(t); return !b.ride && b.c.air < 0.9 && Math.abs(b.c.size - b.full()) < 0.05 * b.full(); })`));
    }
  },
  /** Every animal one can pick, on everything one can ride: it gets on, fits, and comes off again. */
  async kinds() {
    await back();
    await put('tree', TREE, 1.3, -2.2, { s: 1.2 });
    const { animalLine } = await lines9(),
      C = { cat: '#ff9d3d', dog: '#b98a5a', rabbit: '#f2ece2', duck: '#ffd23d', hedgehog: '#a5734a', horse: '#9a5a30' };
    for (const w of Object.keys(C)) {
      const pet = await put('animal', [animalLine(w)], 1.2, 0.8, { c: C[w], s: 1, data: { want: w } });
      await z(300);
      await T.ev(`(() => { const b = G.kit.body(G.kit.find('${pet}')); b.fresh = 0; b.c.hold = false; })();0`);
      for (const k of KINDS.filter((q) => q !== 'ball')) {
        const id = await quick(k, -0.4, -0.8);
        await z(400);
        await T.ev('G.kit.garden.play.dueIn = 0;0');
        ok(`${w} on the ${k}`, await on(k, 20000));
        await z(1000);
        await T.pic(w + '-' + k);
        const fit = await T.ev(`G.kit.body(G.kit.find('${pet}')).fit`);
        ok(`it is not made tiny: ${fit?.toFixed(2)}`, fit > 0.4);
        await bare();
        await z(500);
        ok('and stands on the ground again', await T.until(() => T.ev(`(() => { const b = G.kit.body(G.kit.find('${pet}')); return !b.ride && b.c.air < 0.3 && Math.abs(b.c.size - b.full()) < 0.05 * b.full(); })()`), 3000));
      }
      await T.ev(`G.kit.remove(G.kit.find('${pet}'));0`);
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
    for (const k of KINDS) ok('never more than there is room for: ' + k, p.filter((v) => v.kind === k && v.phase !== 'down').length <= 2);
    const o = await T.ev(`(() => { const k = G.kit, L = k.things.filter((t) => ['house', 'slide', 'boat', 'swing'].includes(t.kind) && k.body(t).solid).map((t) => { const [w, d] = k.body(t).foot(), p = k.body(t).root.position; return { k: t.kind, x: p.x, z: p.z, w, d }; }), o = [];
      for (const a of L) for (const b of L) if (a.k < b.k) { const x = a.w + b.w - Math.abs(a.x - b.x), z = a.d + b.d - Math.abs(a.z - b.z); if (x > 0.2 && z > 0.2) o.push(a.k + '/' + b.k + ' ' + Math.min(x, z).toFixed(2)); } return o; })()`);
    ok('nothing stands in another thing ' + o.join(), !o.length);
    await T.pic('later');
    await T.ev('G.kit.setTime(0);0');
    await z(6000);
    await T.pic('night');
    const nn = await play();
    ok('at night only the house is used: ' + nn.map((v) => v.kind + ' ' + v.phase + (v.called ? '!' : '')).join(), nn.every((v) => v.kind === 'house' || v.phase === 'down' || v.called));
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
  async speed() {
    // run it alone (quiet.sh): what the playground costs with 12 animals, and how long the picture stands still when a thing is made
    await back();
    await put('tree', TREE, -1.3, -2, { s: 1.5 });
    await pets(12);
    await z(3000);
    const look = () =>
      T.ev(
        `new Promise((r) => { const L = []; let a = performance.now(); const f = () => { const q = performance.now(); L.push(q - a); a = q; if (L.length < 150) requestAnimationFrame(f); else { L.sort((x, y) => x - y); const i = G.kit.renderer.info; r({ ms: +(L.reduce((x, y) => x + y) / L.length).toFixed(1), p95: +L[142].toFixed(1), calls: i.render.calls, tri: i.render.triangles, prog: i.programs.length }); } }; f(); })`,
      );
    console.log('   12 animals alone   ', JSON.stringify(await look()));
    await T.ev('G.kit.burst(0, 0.5, 0, 4);0'); // the sparks of the kit have their own shader, that is not to be counted here
    await z(300);
    for (const [i, k] of KINDS.entries()) {
      const a = JSON.stringify(BAD[k].map((l) => shaky(l)));
      const r = await T.ev(
        `new Promise((r) => { const p0 = G.kit.renderer.info.programs.length, art = G.kit.artFrom(${a}, { base: '#4a9dff' }), q = performance.now(); G.kit.add('${k}', { art, x: ${-1 + i * 0.5}, z: ${-1.5 + (i % 3) * 0.6}, data: { want: '${k}' } }); const made = performance.now() - q; let n = 0, m = 0, l = performance.now(); const f = () => { const e = performance.now(); m = Math.max(m, e - l); l = e; if (++n < 12) requestAnimationFrame(f); else r({ made: +made.toFixed(1), longest: +m.toFixed(1), shaders: G.kit.renderer.info.programs.length - p0 }); }; requestAnimationFrame(f); })`,
      );
      console.log('   ' + k.padEnd(7), JSON.stringify(r));
      ok('no new shader', r.shaders === 0);
    }
    await z(5000);
    console.log('   with all five things', JSON.stringify(await look()));
  },
  async pond() {
    // a drawn pond takes the boat, a tree takes the swing; both go along when pond or tree are carried away or thrown away
    await back();
    const tree = await put('tree', TREE, 0.9, -2.2, { s: 1.6 });
    const pond = await T.ev(`(() => { const p = ${JSON.stringify(ring(0, 0, 1, 0.55, 40))}; return G.kit.add('path', { x: -0.7, z: -0.2, s: 1, data: { pts: [p], pond: true } }).id; })()`);
    await pets(3);
    const boat = await make('boat'),
      swing = await make('swing');
    const where = () => T.ev(`Object.fromEntries(G.kit.things.map((t) => [t.id, { on: t.data.on, x: G.kit.body(t).root.position.x, z: G.kit.body(t).root.position.z }]))`);
    let w = await where();
    ok('the boat is on the pond', w[boat].on === pond && Math.hypot(w[boat].x - w[pond].x, w[boat].z - w[pond].z) < 0.8);
    ok('the swing hangs on the tree', w[swing].on === tree);
    await on('boat');
    await on('swing');
    await z(1800);
    await T.pic('pond');
    // the animal in the boat is thrown away
    const gone = await T.ev(`(() => { const id = G.kit.garden.play.visits.find((v) => v.kind === 'boat').pet; G.kit.remove(G.kit.find(id)); return id; })()`);
    await z(600);
    ok('its place is free again', !(await play()).some((v) => v.pet === gone));
    await T.ev(`G.kit.remove(G.kit.find('${pond}'));G.kit.remove(G.kit.find('${tree}'));0`);
    await z(1800);
    w = await where();
    ok('without tree and pond they stand by themselves', !w[boat].on && !w[swing].on);
    await T.pic('alone');
    // painted anew and drawn anew
    const id = await make('house');
    await z(500);
    for (const how of ['recolour', 'redraw']) {
      const t = (await T.d()).things.find((q) => q.id === id);
      if ((await T.d()).stage !== 'chosen') await T.tap(t.x, t.y);
      await z(300);
      if (!(await T.has(how))) { ok('button ' + how, false); continue; } // prettier-ignore
      await T.act(how);
      await z(500);
      if (how === 'recolour') {
        await T.act('col-3');
        const P = (await T.d()).paper;
        await T.drag(Array.from({ length: 12 }, (_, i) => [P[0] - P[2] * 0.35 + i * P[2] * 0.06, P[1] - P[2] * 0.35]), 10);
      } else {
        await T.draw(shaky([[0.3, 0.5], [0.3, 0.85], [0.55, 0.85], [0.55, 0.3]]), 4); // prettier-ignore
        await T.act('ready');
        await z(700);
      }
      await T.pic(how + '-table');
      if ((await T.d()).stage === 'paint') await T.act('done');
      await z(900);
      await T.pic(how);
      ok(how + ': still one house', (await T.ev(`G.kit.things.filter((t) => t.kind === 'house').length`)) === 1 && (await T.d()).things.find((q) => q.id === id).alive);
    }
  },
  async old() {
    // a garden saved by the page from before the playground (OLD=out/w-garden-old.html) opens here with the same things at the same places
    const O = await open({ world: 'garden', size, name: 'play-old', page: process.env.OLD || 'out/w-garden-old.html' });
    const add = (kind, l, x, zz, s, data = {}) => O.ev(`G.kit.add('${kind}', { art: G.kit.artFrom(${JSON.stringify(l.map((q) => fine(q)))}, { base: '#58a83e' }), x: ${x}, z: ${zz}, s: ${s}, data: ${JSON.stringify(data)} }).id`);
    await add('tree', TREE, -1, -1.8, 1.2);
    await add('flower', TREE, 0.9, -0.6, 0.8);
    await add('animal', CAT, 0.2, 0.4, 0.8);
    await z(1200);
    await O.ev('G.kit.save();dispatchEvent(new Event("pagehide"));0');
    await z(900);
    const all = await O.ev('JSON.stringify(Object.fromEntries(Object.entries(localStorage)))'),
      a = (await O.d()).things.map((t) => [t.kind, t.id, t.s, t.parts.join()]);
    await O.end();
    // (the page that puts the save there is empty and must not write over it when it goes)
    const N = await open({ world: 'garden', size, name: 'play-old2', seed: `() => { const o = ${all}; for (const k in o) localStorage.setItem(k, o[k]); Storage.prototype.setItem = () => 0; }` });
    await z(1500);
    const b = (await N.d()).things.map((t) => [t.kind, t.id, t.s, t.parts.join()]);
    ok(`the old garden is the same (${b.length} things)`, b.length === 3 && JSON.stringify(a) === JSON.stringify(b));
    ok('all alive', (await N.d()).things.every((t) => t.alive));
    await N.clean();
    await N.end();
  },
  /** The least a child of three draws. SHAPE=slash,dot picks some. */
  async poor() {
    await back();
    await pets(2);
    for (const k of KINDS)
      for (const w of Object.keys(POOR)) {
        if (process.env.SHAPE && !process.env.SHAPE.split(',').includes(w)) continue;
        const id = await make(k, POOR[w]);
        await on(k, 7000);
        await z(k === 'house' ? 1900 : 900);
        await T.pic(k + '-' + w);
        const q = await T.ev(`(() => { const t = G.kit.find('${id}'), b = G.kit.body(t), P = t.art.points, X = P.map((p) => p[0]), Y = P.map((p) => p[1]), x0 = Math.min(...X), y0 = Math.min(...Y), W = Math.max(...X) - x0, H = Math.max(...Y) - y0,
          across = (y) => { const c = []; P.forEach((p, i) => { const q = P[(i || P.length) - 1]; if (p[1] > y !== q[1] > y) c.push(p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0])); }); return Math.max(...c) - Math.min(...c); };
          let a = 0; P.forEach((p, i) => { const q = P[(i || P.length) - 1]; a += q[0] * p[1] - p[0] * q[1]; });
          return { W, H, foot: across(y0 + 0.06 * H) / W, full: Math.abs(a / 2) / (W * H), wide: b.foot()[0] / t.s, door: !!b.door, round: !!b.round }; })()`);
        const n = JSON.stringify(q, (_, v) => (typeof v === 'number' ? +v.toFixed(2) : v));
        if (k === 'house') ok(`house from "${w}": stands on the ground and has a way in ${n}`, q.door && q.foot > 0.45 && q.full > 0.5 && q.H > 0.4 * q.W && q.W > 0.4 * q.H);
        if (k === 'ball') ok(`ball from "${w}": round ${n}`, q.round);
        if (k === 'boat') ok(`boat from "${w}": room for an animal ${n}`, q.wide > 0.7);
        ok('somebody plays with it', (await play()).some((v) => v.t === id));
        await bare();
        await z(400);
      }
  },
  /** One thing after another by a small hand. Rays through the glass count what of the new one is really to be seen. */
  async seen() {
    const look = (id) =>
      T.ev(`(() => { const k = G.kit, t = k.find('${id}'), b = k.body(t), f = k.frameOf(t), S = b.root.parent; let n = 0, hid = 0, under = 0; const by = {};
        const s = innerWidth / k.W, who = (o) => { for (; o && o.parent !== S; o = o.parent); return o; };
        for (let i = 0; i < 15; i++) for (let j = 0; j < 15; j++) { const p = [f.x + f.w * (i / 7 - 1), f.y + f.h * (j / 7 - 1)], r = k.ray(p); if (!r.intersectObject(b.root, true).length) continue; n++;
          if (p[0] < 0 || p[0] > k.W) { under++; continue; }
          const e = document.elementFromPoint(p[0] * s, p[1] * s); if (e && e.closest('button,[data-time]')) under++;
          const a = r.intersectObject(S, true).find((h) => h.object.isMesh && !h.object.userData.noPick), o = a && who(a.object); if (o && o !== b.root) { const q = k.things.find((e) => k.body(e).root === o); if (q && !['animal', 'fly', 'ball'].includes(q.kind)) hid++, (by[q.kind] = (by[q.kind] || 0) + 1); } }
        return { n, hid: +(hid / Math.max(1, n)).toFixed(2), under: +(under / Math.max(1, n)).toFixed(2), by: JSON.stringify(by), x: b.root.position.x, z: b.root.position.z }; })()`),
      plant = async (kind, l) => {
        await back();
        await T.act('make-' + kind);
        await z(250);
        await T.act('want-free');
        await T.until(async () => (await T.d()).stage === 'draw', 3000);
        await z(200);
        for (const q of l) await T.draw(shaky(q), 2);
        await T.act('ready');
        await T.until(() => T.ev(`G.kit.stage === 'play' && G.kit.things.every((t) => !G.kit.body(t).p || !G.kit.body(t).p.growing)`), 9000);
        return one(kind);
      },
      ids = () => T.ev(`G.kit.things.filter((t) => t.kind !== 'animal').map((t) => t.id)`),
      all = async () => Object.fromEntries(await Promise.all((await ids()).map(async (i) => [i, { ...(await look(i)), kind: await T.ev(`G.kit.find('${i}').kind`) }])));
    const DAISY = [ring(0, 0.1, 0.16, 0.16), [[0, -0.08], [0.02, -0.6]]], TALL = [ring(0, 0.5, 0.34, 0.32), [[0, 0.2], [0.02, -0.85]]]; // prettier-ignore
    if ((await T.d()).stage === 'draw') { // the very first one
      await T.draw(shaky(ring(0, 0.1, 0.55, 0.5)), 2);
      await T.act('ready');
      await z(3600);
    }
    await pets(1);
    const steps = (only || 'daisy,house,slide,swing,tall,boat,house,daisy,tree').split(',');
    let was = await all(), kept = null; // prettier-ignore
    for (const [i, w] of steps.entries()) {
      const id = w === 'daisy' ? await plant('flower', DAISY) : w === 'tall' ? await plant('flower', TALL) : w === 'tree' ? await plant('tree', TREE) : await make(w, w === 'house' ? POOR.slash : BAD[w]);
      await z(2600);
      await T.pic(i + '-' + w);
      const now = await all(), me = now[id]; // prettier-ignore
      const full = i > 5 && T.H > T.W; // on a narrow glass nothing is free after six things (one of them put in the middle by hand): the least hidden place
      ok(`${i} ${w}: to be seen ${JSON.stringify(me)}`, full ? me.hid + me.under <= 0.6 : me.hid <= (i < 5 ? 0.3 : 0.5) && me.under <= 0.2);
      for (const q in was) {
        if (!now[q]) continue;
        const text = `   ${was[q].kind} is not covered now: ${was[q].hid} -> ${now[q].hid}`;
        if (full) console.log('  full ' + text);
        else ok(text, now[q].hid <= Math.max(0.6, was[q].hid + 0.15));
        const d = Math.hypot(now[q].x - was[q].x, now[q].z - was[q].z);
        if (PLAYS.includes(was[q].kind) || q === kept) ok(`   ${was[q].kind} stays where it was: ${d.toFixed(2)}`, d < (q === kept ? 0.02 : 0.3));
      }
      if (i === 1) {
        // the hand puts it somewhere: there it stays
        const t = (await T.d()).things.find((e) => e.id === id);
        await T.drag(Array.from({ length: 12 }, (_, j) => [t.x + (T.W * 0.4 - t.x) * (j / 11), t.y + 60 * (j / 11)]), 14);
        await z(2600);
        if ((await T.d()).stage === 'chosen') await T.act('chosen');
        await z(300);
        kept = id;
      }
      was = await all();
    }
    const a = await all();
    await T.reopen();
    await z(2600);
    const b = await all();
    ok('opened again: everything at its place', Object.keys(a).every((q) => b[q] && Math.hypot(a[q].x - b[q].x, a[q].z - b[q].z) < 0.12));
    await T.pic('again');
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
