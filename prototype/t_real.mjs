// Things as people really draw them: open lines, several strokes, not quite in the right place. node t_real.mjs crown|legs|on|more [size]
import { open } from './kit_test.mjs';
const [set = 'crown', size = '834x1194'] = process.argv.slice(2);
const line = (p, n = 7, w = 0.008) => {
  const c = [];
  for (let i = 1; i < p.length; i++) for (let k = 0; k < n; k++) { const j = c.length; c.push([p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * k) / n + w * Math.sin(j * 1.7), p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * k) / n + w * Math.cos(j * 2.1)]); }
  return [...c, p.at(-1)];
};
const ring = (x, y, r, ry = r) => Array.from({ length: 17 }, (_, i) => [x + Math.sin((i / 16) * 6.283) * r, y + Math.cos((i / 16) * 6.283) * ry]);
const zig = (x0, x1, y0, y1, n) => Array.from({ length: n * 2 + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / (n * 2), i % 2 ? y1 : y0]);
const TROUSERS = [[-0.17, -0.22], [-0.22, -0.74], [-0.04, -0.74], [0, -0.4], [0.04, -0.75], [0.21, -0.73], [0.17, -0.22], [-0.17, -0.22]];
const SETS = {
  crown: {
    zigzag: ['crown', [zig(-0.27, 0.27, 0.5, 0.74, 3)]],
    zigbase: ['crown', [zig(-0.27, 0.27, 0.52, 0.76, 3), [[-0.25, 0.47], [0.24, 0.48]]]],
    sides: ['crown', [[[-0.25, 0.42], [-0.28, 0.7], [-0.14, 0.56], [0, 0.76], [0.14, 0.56], [0.28, 0.7], [0.25, 0.42]]]],
    jewels: ['crown', [[[-0.25, 0.42], [-0.28, 0.7], [-0.14, 0.56], [0, 0.76], [0.14, 0.56], [0.28, 0.7], [0.25, 0.42], [-0.25, 0.42]], ring(-0.28, 0.72, 0.03), ring(0, 0.78, 0.03), ring(0.28, 0.72, 0.03), ring(0, 0.49, 0.03)]],
    low: ['crown', [[[-0.27, 0.28], [-0.3, 0.56], [-0.15, 0.42], [0, 0.6], [0.15, 0.42], [0.3, 0.56], [0.27, 0.28], [-0.27, 0.28]]]],
    small: ['crown', [[[-0.12, 0.48], [-0.14, 0.64], [-0.06, 0.55], [0, 0.66], [0.06, 0.55], [0.14, 0.64], [0.12, 0.48], [-0.12, 0.48]]]],
    five: ['crown', [[[-0.24, 0.46], ...zig(-0.27, 0.27, 0.58, 0.74, 5), [0.24, 0.46], [-0.24, 0.46]]]],
  },
  legs: {
    outline: ['trousers', [TROUSERS]],
    open: ['trousers', [[[-0.16, -0.24], [-0.2, -0.74], [-0.05, -0.74], [0, -0.42], [0.05, -0.74], [0.2, -0.74], [0.16, -0.24]]]],
    twolegs: ['trousers', [ring(-0.1, -0.5, 0.085, 0.27), ring(0.1, -0.5, 0.085, 0.27)]],
    lines: ['trousers', [[[-0.16, -0.24], [0.16, -0.24]], [[-0.16, -0.24], [-0.19, -0.74]], [[0.16, -0.24], [0.19, -0.74]], [[-0.02, -0.72], [0, -0.42], [0.03, -0.72]], [[-0.19, -0.74], [-0.02, -0.73]], [[0.19, -0.74], [0.03, -0.73]]]],
    shorts: ['trousers', [[[-0.17, -0.22], [-0.21, -0.5], [-0.03, -0.5], [0, -0.38], [0.03, -0.5], [0.21, -0.5], [0.17, -0.22], [-0.17, -0.22]]]],
    wide: ['trousers', [[[-0.2, -0.2], [-0.36, -0.74], [-0.06, -0.76], [0, -0.45], [0.06, -0.76], [0.36, -0.74], [0.2, -0.2], [-0.2, -0.2]]]],
  },
  on: {
    pocket: ['sign', [[[-0.15, -0.34], [-0.15, -0.44], [-0.05, -0.44], [-0.05, -0.34], [-0.15, -0.34]]]],
    belt: [null, [[[-0.19, -0.2], [0.19, -0.2], [0.19, -0.27], [-0.19, -0.27], [-0.19, -0.2]]]],
    stripe: [null, [[[-0.17, -0.3], [-0.19, -0.7]]]],
    knee: [null, [ring(0.1, -0.55, 0.05)]],
    frill: [null, [zig(-0.24, -0.02, -0.72, -0.64, 4)]],
    top: ['top', [[[-0.1, 0.07], [-0.36, -0.02], [-0.33, -0.14], [-0.17, -0.07], [-0.18, -0.32], [0.18, -0.32], [0.17, -0.07], [0.33, -0.14], [0.36, -0.02], [0.1, 0.07], [-0.1, 0.07]]]],
  },
};
// along the dotted line, as a small hand does it: beside it, and not quite closed
const small = (p) => p.map(([x, y], i) => [x + 0.008 * Math.sin(i * 0.9), y + 0.008 * Math.cos(i * 0.7)]);
const wob = (p) => line(p, 8, 0.012).map(([x, y], i) => [x + 0.022 * Math.sin(i * 0.31), y + 0.022 * Math.cos(i * 0.23)]);
const half = (p) => wob(p.slice(0, Math.ceil(p.length / 2)));
const { WANTS } = await import('./dress-want.js');
if (set.startsWith('want')) SETS[set] = Object.fromEntries(Object.entries(WANTS).filter((_, i) => Math.floor(i / 4) === +set[4] - 1).map(([k, w]) => [k, [k, w.lines.length > 1 ? (k === 'shoes' ? [small(w.lines[0])] : w.lines.map(wob)) : [half(w.lines[0])]]]));
const T = await open({ world: 'dress', size, hash: 'en', name: 'real-' + set }), { z } = T;
await T.act('kid-c');
await z(400);
const put = async (S, n) => {
  if (set.startsWith('want')) {
    if ((await T.d()).stage === 'draw') await T.act('back');
    await T.ev('G.kit.tray(null);0');
    if (!(await T.has('want-free'))) await T.act(WANTS[n].view ? 'behind' : 'front');
    for (let i = 0; i < 3 && !(await T.has('want-' + n)); i++) await T.act('want-more');
    if (n === 'dress' || n === 'cape') await T.pic('tray-' + n);
    await T.act('want-' + n);
    await z(1000);
    for (const s of S) await T.draw(s, 3);
    return;
  }
  if ((await T.d()).stage !== 'draw') await T.ev(`(G.kit.tray(null),G.kit.begin({kind:'cloth'}),0)`), await z(350);
  for (const s of S) await T.draw(line(s, 6, 0.005), 3);
};
if (set === 'on') { await put([TROUSERS]); await T.act('ready'); await z(300); await T.act('col-7'); await T.act('fill'); await T.act('done'); await z(1500); }
let c = 0;
for (const [n, [want, S]] of Object.entries(SETS[set])) {
  await put(S, n);
  if (process.env.INK) await T.pic(n + '-ink');
  await T.act('ready');
  await z(350);
  await T.act('col-' + ((c++ * 3 + 2) % 11));
  await T.act('fill');
  await T.act('done').catch(() => {});
  await z(1900);
  const r = await T.ev(`(()=>{const t=G.kit.things.filter(t=>t.kind==='cloth').at(-1);return [G.kit.kindName?G.kit.kindName(t):'',t.data.slot,t.data.kind||'',G.kit.stage].join(' ')})()`);
  const k = await T.ev(`(()=>{const t=G.kit.things.filter(t=>t.kind==='cloth').at(-1);return G.kit.def9?G.kit.def9(t):null})()`);
  console.log('  >', n, 'wanted', want, 'got', r, k);
  await T.pic(n);
  if (set !== 'on') { await T.ev(`(()=>{G.kit.things.filter(t=>t.kind==='cloth').forEach(t=>G.kit.remove?G.kit.remove(t):0);return 0})()`); await z(300); }
}
await T.clean();
await T.end();
process.exit(0);
