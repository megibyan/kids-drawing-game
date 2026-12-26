/* The garden's own play-through, with real fingers.   ./build-world.sh garden -g
   PAGE=out/w-garden-g.html perl -e 'alarm 85; exec @ARGV' node t_garden.mjs fruit 402x874
   Parts: grow fruit pull rain season path many calm */
import { open } from './kit_test.mjs';
const [part = 'grow', size = '402x874'] = process.argv.slice(2),
  T = await open({ world: 'garden', size, name: 'own-' + part, m: '' }),
  { ok, z } = T;
const ring = (cx, cy, rx, ry, n = 40, w = 0, k = 6) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2,
      q = 1 + w * Math.cos(a * k);
    return [cx + Math.sin(a) * rx * q, cy - Math.cos(a) * ry * q];
  });
export const SHAPES = {
  tree: [
    [-0.1, -0.8],
    [-0.12, -0.3],
    [-0.5, -0.25],
    [-0.72, 0.1],
    [-0.55, 0.45],
    [-0.2, 0.55],
    [0, 0.78],
    [0.25, 0.55],
    [0.6, 0.4],
    [0.7, 0],
    [0.4, -0.28],
    [0.12, -0.3],
    [0.12, -0.8],
  ],
  tall: [
    [-0.08, -0.8],
    [-0.1, -0.5],
    [-0.35, -0.2],
    [-0.3, 0.4],
    [0, 0.85],
    [0.3, 0.4],
    [0.35, -0.2],
    [0.1, -0.5],
    [0.08, -0.8],
  ],
  flower: [...ring(0, 0.35, 0.36, 0.36, 60, 0.22), [0, 0], [0.03, -0.8]],
  long: [
    [-0.95, 0.1],
    [-0.9, 0.35],
    [-0.6, 0.4],
    [-0.5, 0.12],
    [0.6, 0.12],
    [0.98, 0.4],
    [0.7, -0.05],
    [0.68, -0.4],
    [0.52, -0.4],
    [0.5, -0.12],
    [-0.45, -0.12],
    [-0.48, -0.4],
    [-0.64, -0.4],
    [-0.7, 0],
    [-0.95, 0.1],
  ],
  cat: [
    [-0.8, 0.15],
    [-0.75, 0.4],
    [-0.5, 0.5],
    [-0.42, 0.7],
    [-0.3, 0.5],
    [-0.25, 0.15],
    [0.45, 0.15],
    [0.75, 0.5],
    [0.8, 0.45],
    [0.6, 0],
    [0.58, -0.6],
    [0.42, -0.6],
    [0.4, -0.2],
    [0.3, -0.2],
    [0.28, -0.6],
    [0.12, -0.6],
    [0.1, -0.2],
    [-0.15, -0.2],
    [-0.18, -0.6],
    [-0.34, -0.6],
    [-0.36, -0.2],
    [-0.42, -0.6],
    [-0.56, -0.6],
    [-0.5, 0.05],
    [-0.8, 0.15],
  ],
  apple: ring(0, 0, 0.5, 0.5, 40, 0.08, 2),
  wings: [
    [0, 0.3],
    [0.4, 0.75],
    [0.8, 0.5],
    [0.6, 0.05],
    [0.7, -0.5],
    [0.3, -0.6],
    [0, -0.2],
    [-0.3, -0.6],
    [-0.7, -0.5],
    [-0.6, 0.05],
    [-0.8, 0.5],
    [-0.4, 0.75],
    [0, 0.3],
  ],
};
// the kit counts in its own px, the mouse in the window's
const css = `((p) => [p[0] / G.kit.W * innerWidth, p[1] / G.kit.H * innerHeight])`;
const frame = (i = 0) =>
  T.ev(
    `(() => { const f = G.kit.frameOf(G.kit.things[${i}]), k = innerWidth / G.kit.W; return { x: f.x * k, y: f.y * k, w: f.w * k, h: f.h * k }; })()`,
  );
const fine = (p) =>
  p.flatMap((q, i) => (i ? [0.25, 0.5, 0.75, 1].map((k) => [p[i - 1][0] + (q[0] - p[i - 1][0]) * k, p[i - 1][1] + (q[1] - p[i - 1][1]) * k]) : [q]));
const stage = (s) => T.until(async () => (await T.d()).stage === s, 9000);
const make = async (button, shape) => {
  if (!(await T.ev('G.kit.things.length')) && button !== 'make-tree') await T.ev(`G.kit.begin({ kind: '${button.slice(5)}' });0`);
  else if ((await T.d()).stage !== 'draw') await T.act(button);
  await stage('draw');
  await z(350);
  await T.draw(shape.length > 30 ? shape : fine(shape), 3);
  await T.act('ready');
  await T.until(async () => ['paint', 'play'].includes((await T.d()).stage), 9000);
  if ((await T.d()).stage === 'paint') {
    await z(700);
    await T.act('done');
  }
  return stage('play');
};
const id = (kind, n = 0) => T.ev(`(G.kit.things.filter((t) => t.kind === '${kind}')[${n}] || {}).id`);
const grown = (kind = 'tree') =>
  T.until(
    `(() => { const t = G.kit.things.filter((q) => q.kind === '${kind}'); return t.length && t.every((q) => G.kit.body(q) && !G.kit.body(q).p.growing); })()`,
    12000,
  );
// where the fruits of a tree are on the glass
const fruits = () =>
  T.ev(`(() => { const k = G.kit, o = [], V = k.THREE.Vector3; for (const t of k.things) { const b = k.body(t), F = b && b.p && t.parts.fruit && b.p.things.fruit; if (F) F.at.forEach((s, i) => {
  if (s[4]) return; const [x, y, z] = b.p.fruitAt('fruit', i), e = b.root.scale.x * .5, p = b.root.position; o.push(${css}(k.px(new V(p.x + (x + b.p.S.foot) * e, p.y + y * e, p.z + z * e)))); }); } return o; })()`);
const loose = () =>
  T.ev(
    `[...G.kit.garden.bags.values()].flatMap((b) => b.items.map((f) => ({ x: f.x, y: f.y, z: f.z, rest: f.rest, eaten: f.eaten, at: ${css}(G.kit.px(new G.kit.THREE.Vector3(f.x, f.y + f.s * .5, f.z))) })))`,
  );
const path = (a, b, n = 16) => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
const info = () =>
  T.ev(`(() => { const r = G.kit.renderer.info; return { calls: r.render.calls, tri: r.render.triangles, prog: r.programs.length }; })()`);

const parts = {
  async calm() {
    await T.s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await T.reopen();
    await T.until('G.kit.ready', 20000);
    ok('the calm version is on', await T.ev('G.kit.calm === true'));
    const t = Date.now();
    await make('make-tree', SHAPES.tree);
    ok('it stands soon', (await grown()) && Date.now() - t < 9000);
    await T.act('season');
    await z(1500);
    await T.pic('calm');
  },
  async zoo() {
    // eight animals; the ninth is not made and nothing is lost; the glass turns while they walk
    await make('make-tree', SHAPES.tall);
    await make('make-flower', SHAPES.flower);
    await make('make-tree', SHAPES.tree);
    for (let i = 0; i < 8; i++) await make('make-animal', SHAPES.cat);
    await T.act('make-animal');
    await z(500);
    ok('eight at most', (await T.ev('G.kit.garden.pets().length')) === 8 && (await T.d()).stage === 'play');
    await z(1500);
    await T.pic('eight');
    console.log('  ', JSON.stringify(await info()));
    await T.turn();
    await z(3500);
    await T.pic('turned');
    const out = await T.ev(
      `G.kit.things.filter((t) => { const f = G.kit.frameOf(t); return f.x < 0 || f.x > G.kit.W || f.y < 0 || f.y > G.kit.H; }).length`,
    );
    ok('everybody is on the glass after turning', out === 0);
  },
  async grows() {
    // the fifth number of a fruit is the hour when it hangs again: it starts anew with each opening
    const SAME = `JSON.stringify(G.kit.things[0].data,(k,v)=>k==='fruit'&&Array.isArray(v)?v.map((f)=>Array.isArray(f)?f.slice(0,4):f):v)`;
    await make('make-tree', SHAPES.tree);
    await grown();
    const pick = async () => {
      // a tap on a fruit makes it fall and does not choose the tree: then the next one does
      for (let k = 0; k < 5 && (await T.d()).stage !== 'chosen'; k++) {
        const f = await frame();
        await T.tap(f.x + (k % 2 ? 9 * k : -9 * k), f.y - f.h * 0.1);
        await z(700);
      }
      await stage('chosen');
      await z(300);
    };
    for (const [n, s] of [
      ['leaf', SHAPES.wings],
      ['blossom', SHAPES.flower.slice(0, 61)],
      ['fruit', SHAPES.apple],
    ]) {
      await pick();
      await T.act('grows');
      await z(300);
      if (n === 'leaf') await T.pic('tray');
      await make(n, s);
      await z(1200);
      await T.pic(n);
      ok(n + ' is kept', await T.ev(`!!G.kit.things[0].parts['${n}']`));
    }
    await pick();
    await T.act('recolour');
    await stage('paint');
    await z(900);
    await T.act('col-3');
    await T.act('thick');
    const { paper: P } = await T.d();
    await T.drag(path([P[0] - P[2] * 0.5, P[1] - P[2] * 0.2], [P[0] + P[2] * 0.1, P[1] - P[2] * 0.2]), 12);
    await T.pic('brush');
    await T.act('done');
    await stage('play');
    await z(900);
    await T.pic('painted');
    const before = await T.ev(SAME);
    await T.reopen();
    await T.until('G.kit.ready', 20000);
    await z(900);
    ok(
      'the same after reopening',
      before === (await T.ev(SAME)) && (await T.ev('!G.kit.body(G.kit.things[0]).p.growing')),
    );
    await T.pic('reopened');
  },
  async night() {
    for (const s of ['flower', 'tree', 'flower']) await make(s === 'flower' ? 'make-flower' : 'make-tree', SHAPES[s]);
    await make('make-animal', SHAPES.cat);
    await grown('flower');
    for (const [n, t] of [
      ['dusk', 0.42],
      ['night', 0],
    ]) {
      await T.ev(`G.kit.setTime(${t});0`);
      await z(3500);
      await T.pic(n);
    }
    await z(6000);
    await T.pic('asleep');
    ok('the animal sleeps at night', await T.until(`G.kit.garden.pets().every((t) => G.kit.body(t).c.mode === 'sleep')`, 15000));
  },
  async grow() {
    if ((await T.d()).stage !== 'draw') await T.act('make-tree');
    await z(500);
    await T.draw(fine(SHAPES.tree), 4);
    await T.pic('drawn');
    await T.act('ready');
    for (let i = 0; i < 8; i++) {
      await T.pic('g' + i);
      await z(480);
    }
    ok('grown', await grown());
    await T.pic('done');
    const b = await frame();
    ok('the tree stands inside the glass', b && b.x > 0 && b.x < T.W);
  },
  async fruit() {
    await make('make-tree', SHAPES.tree);
    await grown();
    await make('make-fruit', SHAPES.apple);
    const F = await fruits();
    ok(`many fruits on the tree: ${F.length}`, F.length > 5);
    await T.pic('fruit');
    const a = F.sort((p, q) => p[1] - q[1])[2],
      n = F.length;
    await T.drag(path(a, [T.W * 0.5, T.H * 0.66]), 14);
    await z(200);
    ok('one is in the grass', (await loose()).length === 1 && (await fruits()).length === n - 1);
    ok('the plant itself stayed', (await T.d()).stage === 'play');
    await T.until(async () => (await loose())[0]?.rest, 5000);
    const l = (await loose())[0];
    ok('it lies still on the ground', l && l.rest);
    await T.pic('dropped');
    const up = (await fruits())[3],
      side = up[0] > (await frame()).x ? -26 : 26; // towards the middle: beside the crown it would rightly fall down
    await T.drag(path(l.at, [up[0] + side, up[1] + 6]), 14);
    await z(300);
    ok(
      'put back where the finger let go',
      (await fruits()).length === n && (await fruits()).some((q) => Math.hypot(q[0] - up[0] - side, q[1] - up[1] - 6) < 40),
    );
    await make('make-animal', SHAPES.cat);
    await z(1500);
    await T.pic('cat');
    const g = (await fruits())[1],
      q = await frame(1),
      c = [q.x, q.y];
    await T.drag(path(g, c), 12);
    await z(900);
    await T.pic('eating');
    ok('eaten', await T.until(async () => (await loose()).length === 0, 14000));
    await T.pic('eaten');
  },
  async pull() {
    await make('make-tree', SHAPES.tree);
    await grown();
    // the first tree bears apples: a tap on one makes it fall, the next tap chooses the tree
    for (let k = 0; k < 5 && (await T.d()).stage !== 'chosen'; k++) {
      const f = await frame();
      await T.tap(f.x + (k % 2 ? 9 * k : -9 * k), f.y - f.h * 0.15);
      await z(700);
    }
    ok('chosen', await stage('chosen'));
    await z(400);
    await T.pic('chosen');
    await T.act('pull');
    await z(900);
    const e = await frame();
    await T.drag(path([e.x + e.w * 0.36, e.y - e.h * 0.1], [e.x + e.w * 0.36 + 70, e.y - e.h * 0.42]), 16);
    await z(500);
    ok('one pull is kept', (await T.ev(`G.kit.things[0].data.log.length`)) === 1);
    await T.pic('pulled');
    await T.act('unpull');
    ok('and taken back', (await T.ev(`G.kit.things[0].data.log.length`)) === 0);
    await T.act('stop');
    ok('back to play', await stage('play'));
  },
  async rain() {
    await make('make-flower', SHAPES.flower);
    await grown('flower');
    await T.pic('flower');
    await T.act('rain');
    await z(300);
    const y = T.H * 0.3,
      w = Array.from({ length: 190 }, (_, i) => [T.W * (0.5 + 0.3 * Math.sin(i / 14)), y]);
    const half = T.drag(w, 16);
    await z(2600);
    await T.pic('raining');
    await half;
    await T.act('stop');
    ok('rainbow', await T.until('G.kit.garden.place.rainbow === true', 4000));
    await z(1800);
    await T.pic('rainbow');
  },
  async season() {
    await make('make-tree', SHAPES.tree);
    await grown();
    for (const [i, n] of ['autumn', 'winter', 'spring'].entries()) {
      await T.act('season');
      for (let k = 0; k < 4; k++) {
        await z(650);
        await T.pic(`${n}${k}`);
      }
      ok(n, (await T.ev('G.kit.state.season')) === (i + 2) % 4);
      await z(1200);
    }
  },
  async path() {
    await make('make-tree', SHAPES.tall);
    await T.act('make-path');
    await stage('draw');
    await z(400);
    await T.drag(ring(T.W * 0.5, T.H * 0.7, T.W * 0.2, T.H * 0.045), 12);
    await T.act('ready');
    await stage('play');
    ok('a closed line is a pond', await T.ev(`G.kit.things.some((t) => t.data.pond)`));
    await z(1200);
    await T.pic('pond');
    await T.act('make-path');
    await stage('draw');
    await z(400);
    await T.drag(
      Array.from({ length: 40 }, (_, i) => [T.W * (0.12 + 0.016 * i), T.H * (0.66 - 0.0022 * i + 0.012 * Math.sin(i / 5))]),
      12,
    );
    await T.act('ready');
    await stage('play');
    ok('an open line is a path', await T.ev(`G.kit.things.some((t) => t.kind === 'path' && !t.data.pond)`));
    await z(1500);
    await T.pic('path');
  },
  async front() {
    // eight animals one after the other: each new one is in front, whole on the glass, and stays there for its first seconds
    for (let i = 0; i < 8; i++) {
      await make('make-animal', SHAPES[i % 2 ? 'cat' : 'long']);
      const at = () =>
        T.ev(`(() => { const k = G.kit, P = k.garden.pets(), t = k.things.at(-1), b = k.body(t), f = k.frameOf(t);
          const F = (q) => { const c = k.body(q).c, e = k.cam.position.z - c.z, s = k.H / 2 / Math.tan(k.cam.fov * Math.PI / 360) / e; return { x: k.px(new k.THREE.Vector3(c.x, 0, c.z))[0], w: (k.body(q).half() - .06) * s, z: c.z }; };
          const me = F(t), over = P.filter((q) => q !== t).map(F).filter((q) => q.z > me.z - .12).map((q) => Math.max(0, Math.min(q.x + q.w, me.x + me.w) - Math.max(q.x - q.w, me.x - me.w)) / (2 * me.w));
          return { x: b.c.x, z: b.c.z, off: Math.max(0, me.w - me.x, me.x + me.w - k.W) / (2 * me.w), over: Math.max(0, ...over) }; })()`);
      await z(900);
      const a = await at();
      await z(2600);
      const b = await at();
      ok(
        `animal ${i + 1}: covered ${b.over.toFixed(2)}, off the glass ${b.off.toFixed(2)}, moved ${Math.hypot(a.x - b.x, a.z - b.z).toFixed(2)}`,
        b.over < 0.25 && b.off < 0.03 && Math.hypot(a.x - b.x, a.z - b.z) < 0.35,
      );
      if (i === 3 || i === 7) await T.pic('front' + (i + 1));
    }
    let off = 0;
    for (let i = 0; i < 20; i++) {
      await z(400);
      off = Math.max(
        off,
        await T.ev(`Math.max(...G.kit.garden.pets().map((t) => { const k = G.kit, b = k.body(t), c = b.c, s = k.H / 2 / Math.tan(k.cam.fov * Math.PI / 360) / (k.cam.position.z - c.z), w = (b.half() - .06) * s, x = k.px(new k.THREE.Vector3(c.x, 0, c.z))[0];
          return Math.max(0, w - x, x + w - k.W) / (2 * w); }))`),
      );
    }
    ok(`walking about nobody leaves the glass: ${off.toFixed(2)}`, off < 0.08);
    // carried to the edge by the child: it comes back in
    const f = await frame(0);
    await T.drag(path([f.x, f.y], [T.W - 6, f.y], 14), 14);
    await z(1800);
    const q = await frame(0);
    ok(`put down at the edge it is whole again: ${(q.x + q.w / 2 - T.W).toFixed(0)} px beyond`, q.x + q.w / 2 < T.W + 0.12 * q.w);
    await T.pic('edge');
  },
  async raintap() {
    await make('make-tree', SHAPES.tree);
    await grown();
    const wet = () => T.ev('G.kit.garden.rain.raining');
    await T.act('rain');
    await z(500);
    ok('it rains at once', await wet());
    await z(1200);
    await T.pic('rain1');
    ok('for about three seconds', (await wet()) && (await T.until('!G.kit.garden.rain.raining', 4000)));
    await z(900);
    await T.tap(T.W * 0.35, T.H * 0.25);
    await z(700);
    ok('a tap makes a full cloud', (await wet()) && (await T.ev('G.kit.garden.rain.cloud.scale.y')) > 0.95);
    await T.pic('rain2');
    ok('and it ends', await T.until('!G.kit.garden.rain.raining', 4000));
    await T.act('stop');
    ok('back', await stage('play'));
  },
  async fruittap() {
    await make('make-tree', SHAPES.tree);
    await grown();
    await make('make-fruit', SHAPES.apple);
    await z(2700);
    await T.pic('ghost');
    ok('the finger showed it once', await T.ev(`!!JSON.parse(localStorage.getItem('world-garden-v1') || '{}').seen?.fruit || G.debug().ghost`));
    await z(2500);
    const n = (await fruits()).length,
      a = (await fruits()).sort((p, q) => p[1] - q[1])[2];
    await T.tap(...a);
    ok('the tree is not chosen', (await T.d()).stage === 'play');
    ok('one fell', (await loose()).length === 1 && (await fruits()).length === n - 1);
    await z(250);
    await T.pic('falls');
    await T.until(async () => (await loose())[0]?.rest, 5000);
    await z(300);
    const l = await loose();
    await T.ev(`dispatchEvent(new Event('pagehide'));0`);
    await z(300);
    await T.ev('location.reload();0');
    await z(400);
    await T.until('!!window.G&&!!G.kit&&G.kit.ready', 20000);
    await z(1200);
    const m = await loose();
    ok(`it still lies there: ${JSON.stringify(m.map((f) => [f.x, f.z]))}`, m.length === 1 && Math.hypot(m[0].x - l[0].x, m[0].z - l[0].z) < 0.02);
    await T.pic('again');
    const top = await frame();
    await T.tap(top.x, top.y + top.h * 0.38);
    ok('trunk or leaves choose the tree', await stage('chosen'));
  },
  async signs() {
    // an empty garden and nobody there: a wild butterfly comes and goes; it is not one of the child's things
    await make('make-tree', SHAPES.tree); // made and thrown away: an empty garden that is not the very first one
    await T.ev('G.kit.remove(G.kit.things[0]);0');
    await stage('play');
    await z(500);
    ok('it comes', await T.until('!!G.kit.garden.visitor', 30000));
    await z(7000);
    await T.pic('visitor');
    ok('nothing was added', (await T.ev('G.kit.things.length')) === 0);
    ok('it leaves', await T.until('!G.kit.garden.visitor', 25000));
  },
  async foot() {
    // where the first tree and the first flower stand, every button must be below their foot
    for (const [k, sh] of [
      ['tree', 'tree'],
      ['flower', 'flower'],
    ]) {
      await make('make-' + k, SHAPES[sh]);
      await z(2500);
      const q = JSON.parse(
        await T.ev(`(() => { const k = G.kit, t = k.garden.plants().at(-1), [x, zz] = k.body(t).foot(), p = k.px(new k.THREE.Vector3(x, k.ground(x, zz), zz)),
          B = [...document.querySelectorAll('button')].filter((b) => b.offsetWidth).map((b) => b.getBoundingClientRect()).filter((b) => b.top > innerHeight * .55 && Math.abs(b.left + b.width / 2 - p[0] * innerWidth / k.W) < innerWidth * .2);
          return JSON.stringify([p[1] * innerHeight / k.H, Math.min(...B.map((b) => b.top))]); })()`),
      );
      ok(`${k}: its foot (${q[0].toFixed(0)}) is above the buttons (${q[1].toFixed(0)})`, q[0] < q[1] - 4);
      await T.pic('foot-' + k);
    }
  },
  async slow() {
    // a slow device: every picture takes 30 ms longer. The garden gets lighter by itself and does not break
    await make('make-tree', SHAPES.tree);
    await grown('tree');
    await make('make-animal', SHAPES.cat);
    await z(1500);
    const cost = () =>
      T.ev(
        `new Promise((r) => { const R = G.kit.renderer.info.render, a = []; const f = () => { a.push(R.triangles); a.length < 40 ? requestAnimationFrame(f) : r(Math.max(...a)); }; requestAnimationFrame(f); })`,
      );
    const was = await cost();
    ok('not slow at first', (await T.ev('G.kit.garden.pace.slow')) === 0);
    await T.ev(
      `(() => { const f = () => { const e = performance.now() + 30; while (performance.now() < e); if (!window.quick) requestAnimationFrame(f); }; f(); })();0`,
    );
    ok('it notices', await T.until('G.kit.garden.pace.slow === 1', 5000));
    ok('and once more', await T.until('G.kit.garden.pace.slow === 2', 8000));
    await z(800);
    const now = await cost();
    ok(`lighter: ${was} -> ${now} triangles`, now < was * 0.85);
    await T.ev('window.quick = 1;0');
    await z(300);
    await T.pic('slow');
  },
  async ids() {
    // two devices are joined thing by thing: everything made is in an array and has an id that never changes
    await make('make-tree', SHAPES.tree);
    await grown('tree');
    await make('make-flower', SHAPES.flower);
    await make('make-animal', SHAPES.cat);
    await make('make-fly', SHAPES.wings);
    const read = async () => {
      await T.ev(`dispatchEvent(new Event('pagehide'));0`);
      await z(300);
      return JSON.parse(
        await T.ev(`(() => { const s = JSON.parse(localStorage.getItem('world-garden-v1'));
        return JSON.stringify({ top: Object.keys(s), lists: Object.keys(s).filter((k) => Array.isArray(s[k])), ids: s.things.map((t) => t.id), kinds: s.things.map((t) => t.kind), state: s.state, cards: s.cards.map((c) => c.id || c.i), data: s.things.map((t) => Object.keys(t.data || {}).join()) }); })()`),
      );
    };
    const a = await read();
    console.log('  ', JSON.stringify(a));
    ok('things is an array and each has its own id', a.ids.length === 4 && a.ids.every(Boolean) && new Set(a.ids).size === 4);
    await T.ev('location.reload();0');
    await z(400);
    await T.until('!!window.G&&!!G.kit&&G.kit.ready', 20000);
    const b = await read();
    ok('the same ids after a new start', b.ids.join() === a.ids.join());
  },
  async many() {
    const list = ['tree', 'flower', 'tall', 'flower', 'tree', 'flower', 'tall'];
    for (const s of list) await make(s === 'flower' ? 'make-flower' : 'make-tree', SHAPES[s]);
    await grown('tree');
    await grown('flower');
    const near = () =>
      T.ev(
        `(() => { const P = G.kit.garden.plants().map((t) => G.kit.body(t).foot()); let m = 9; P.forEach((a, i) => P.forEach((b, j) => { if (i < j) m = Math.min(m, Math.hypot(a[0] - b[0], a[1] - b[1])); })); return m; })()`,
      );
    ok(`nobody stands in anybody: ${(await near()).toFixed(2)}`, (await near()) > 0.6);
    await T.pic('seven');
    await make('make-animal', SHAPES.cat);
    await make('make-fly', SHAPES.wings);
    await make('make-fruit', SHAPES.apple);
    await z(1500);
    await T.pic('full');
    console.log('  ', JSON.stringify(await info()));
    const ms = await T.ev(
      `new Promise((r) => { let n = 0, a = performance.now(); const f = () => { if (++n < 90) requestAnimationFrame(f); else r((performance.now() - a) / 90); }; f(); })`,
    );
    console.log('   ms per frame on this Mac', ms.toFixed(1));
  },
};
await T.until('G.kit.ready', 20000);
await parts[part]();
console.log('  ', JSON.stringify(await info()));
await T.clean();
await T.end();
