// Plants, animals, fruit and butterflies as small children really draw them: open lines, several strokes, half a shape, too small, too low. Then look at the pictures.
//   ./build-world.sh garden && node t_garden_real.mjs trees|blooms|tree|flower|animal|fruit|fly [size]
import { open } from './kit_test.mjs';
const [set = 'trees', size = '402x874', only] = process.argv.slice(2);
export const line = (p, n = 7, w = 0.012) => {
  const c = [];
  for (let i = 1; i < p.length; i++)
    for (let k = 0; k < n; k++) {
      const j = c.length;
      c.push([p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * k) / n + w * Math.sin(j * 1.7), p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * k) / n + w * Math.cos(j * 2.1)]);
    }
  return [...c, p.at(-1)];
};
// a circle by a small hand: egg-shaped, wobbly, and its ends do not meet
const loop = (x, y, r, ry = r, gap = 0.35, w = 0.05) =>
  Array.from({ length: 34 }, (_, i) => {
    const a = gap + (i / 33) * (6.283 - gap * 1.6),
      q = 1 + w * Math.sin(a * 3 + 1) + w * 0.6 * Math.sin(a * 7);
    return [x + Math.sin(a) * r * q, y + Math.cos(a) * ry * q];
  });
const scrawl = (x, y, r, n = 90) => Array.from({ length: n }, (_, i) => [x + r * Math.sin(i * 0.61) * Math.cos(i * 0.11), y + r * Math.cos(i * 0.47 + 1)]);
const FREE = {
  trees: {
    lolly: [loop(0, 0.25, 0.45, 0.42), line([[-0.08, -0.2], [-0.1, -0.8]]), line([[0.09, -0.22], [0.1, -0.78]])],
    stick: [loop(0, 0.3, 0.4), line([[0.02, -0.1], [-0.02, -0.75]])],
    cloud: [line([[-0.1, -0.8], [-0.1, -0.2], [-0.55, -0.15], [-0.65, 0.25], [-0.35, 0.6], [0.05, 0.75], [0.4, 0.6], [0.68, 0.2], [0.5, -0.18], [0.1, -0.2], [0.12, -0.8]])],
    ball: [loop(0, 0, 0.55, 0.5)],
    fir: [line([[0, 0.8], [-0.45, -0.35], [0.45, -0.35], [0.03, 0.78]]), line([[0, -0.35], [0, -0.75]])],
    arms: [line([[0, -0.8], [0.02, 0.6]]), line([[0, -0.1], [-0.45, 0.35]]), line([[0, 0.05], [0.42, 0.4]]), line([[0, 0.25], [-0.25, 0.6]])],
    scrawl: [scrawl(0, 0.25, 0.45), line([[0, -0.15], [0, -0.8]])],
    small: [loop(0, -0.45, 0.13), line([[0, -0.58], [0, -0.85]])],
  },
  blooms: {
    lolly: [loop(0, 0.4, 0.26), line([[0, 0.12], [0.03, -0.8]])],
    petals: [loop(0, 0.4, 0.13), ...[0, 1, 2, 3, 4].map((i) => loop(Math.sin(i * 1.257) * 0.28, 0.4 + Math.cos(i * 1.257) * 0.28, 0.14)), line([[0, 0.1], [0, -0.8]])],
    tulip: [line([[-0.25, 0.7], [-0.25, 0.25], [0, 0.1], [0.25, 0.25], [0.25, 0.7], [0.12, 0.5], [0, 0.72], [-0.12, 0.5], [-0.24, 0.68]]), line([[0, 0.1], [0, -0.8]]), loop(0.15, -0.5, 0.07, 0.2)],
    head: [loop(0, 0, 0.45)],
  },
};
const T = await open({ world: 'garden', size, name: 'real-' + set }),
  { z } = T,
  P = process.env;
const grown = () => T.until(`G.kit.things.every((t) => !G.kit.body(t) || !G.kit.body(t).p || !G.kit.body(t).p.growing)`, 12000);
const clear = () => T.ev(`(()=>{[...G.kit.things].forEach((t) => G.kit.remove(t));G.kit.tray(null);return 0})()`);
if (FREE[set])
  for (const [n, S] of Object.entries(FREE[set])) {
    if (only && !only.split(',').includes(n)) continue;
    await T.ev(`(()=>{G.kit.job&&0;G.kit.begin({kind:'${set === 'trees' ? 'tree' : 'flower'}',data:G.kit.garden.fresh?G.kit.garden.fresh():{}});return 0})()`);
    await z(250);
    for (const s of S) await T.draw(s, 2);
    if (P.INK) await T.pic(n + '-ink');
    await T.act('ready');
    await z(300);
    await grown();
    await z(900);
    await T.pic(n);
    await clear();
    await z(150);
  }
// every shape to pick: the left half only, along the dots with a shaky hand, then what became of it. All of one kind stand side by side for the picture.
const M = await import('./garden-want.js'),
  PICK = { tree: M.TREES, flower: M.FLOWERS, animal: M.ANIMALS, fly: M.WINGS, fruit: M.FRUIT }[set];
if (PICK) {
  const shaky = (p, one) => {
      const half = one || set === 'flower' && p === M.FLOWERS.bell.lines[0] ? p : p.slice(0, Math.ceil(p.length / 2));
      return half.map(([x, y], i) => [x + 0.022 * Math.sin(i * 0.9 + 1), y + 0.022 * Math.cos(i * 0.7)]);
    },
    ids = Object.keys(PICK).filter((k) => !only || only.split(',').includes(k));
  for (const [i, id] of ids.entries()) {
    if ((await T.d()).stage === 'draw') {
      // the very first drawing of an empty garden has no way back: draw it and throw it away
      await T.draw(line([[0, 0.6], [-0.5, 0.2], [0, -0.2]]), 1);
      await T.act('ready');
      await z(300);
      if (set === 'fruit') await grown();
      else await clear();
    }
    await T.act('make-' + set);
    if (!i && size !== '1194x834') await T.pic('tray');
    for (let k = 0; k < 3 && !(await T.has('want-' + id)); k++) await T.act('want-more');
    if (P.INK && i === 0) await T.pic('tray');
    await T.act('want-' + id);
    await z(350);
    if (P.INK) await T.pic(id + '-dots');
    const w = PICK[id];
    await T.draw(shaky(w.lines[0], w.one), 2);
    if (P.INK) await T.pic(id + '-ink');
    await T.act('ready');
    await z(300);
    if ((await T.d()).stage === 'paint') {
      await z(500);
      if (P.INK) await T.pic(id + '-paint');
      await T.act('done');
    }
    if (!P.ROW) {
      await grown();
      await z(set === 'animal' ? 2500 : 900);
      await T.pic(id);
      if (set !== 'fruit') await clear();
      await z(150);
    }
  }
  if (P.ROW) {
    await grown();
    await z(900);
    await T.pic('row');
  }
}
await T.clean();
process.exit((await T.end()) ? 1 : 0);
