// Plants, animals, fruit and butterflies as small children really draw them: open lines, several strokes, half a shape, too small, too low. Then look at the pictures.
//   ./build-world.sh garden && node t_garden_real.mjs trees|blooms|tree|flower|animal|fruit|fly|keep|old [size] [one,two]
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
    three: [loop(-0.4, 0.4, 0.2), loop(0.05, 0.6, 0.2), loop(0.45, 0.35, 0.2), line([[-0.4, 0.2], [0, -0.3], [0, -0.8]]), line([[0.05, 0.4], [0, -0.3]]), line([[0.45, 0.15], [0, -0.3]])],
    shroom: [line([[-0.13, -0.8], [-0.12, 0], [-0.6, 0], [-0.5, 0.4], [0, 0.6], [0.5, 0.42], [0.6, 0], [0.13, 0], [0.13, -0.8]])],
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
      if (set === 'fruit' || set === 'fly') await grown();
      else await clear();
    }
    if (set === 'fruit' && i) await T.ev(`(()=>{const t=G.kit.things[0];delete t.parts.fruit;delete t.data.fruit;G.kit.remake(t);G.kit.say();return 0})()`);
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
      if (set === 'fly') await T.ev(`G.kit.things.filter((t)=>t.kind==='fly').forEach((t)=>G.kit.remove(t));G.kit.say();0`);
      else if (set !== 'fruit') await clear();
      await z(150);
    }
  }
  if (P.ROW) {
    await grown();
    await z(900);
    await T.pic('row');
  }
}
/** A number for everything one sees of the plants: corners, leaves, colours, places. */
const SUM = `JSON.stringify(G.kit.things.map((t)=>{const b=G.kit.body(t);if(!b||!b.p)return [t.kind,t.x,t.z,t.s];let h=0,n=0;b.p.group.traverse((o)=>{if(!o.isMesh)return;const A=[o.geometry.attributes.position.array,o.isInstancedMesh?o.instanceMatrix.array:[]];if(o.geometry.attributes.color)A.push(o.geometry.attributes.color.array);if(o.geometry.attributes.aInf&&o.isInstancedMesh)A.push(o.geometry.attributes.aInf.array);const im=o.material.map&&o.material.map.image;if(im&&im.width&&im.getContext)A.push(im.getContext('2d').getImageData(im.width>>1,im.height>>3,1,1).data);if(o.geometry.attributes.aPaint)A.push(o.geometry.attributes.aPaint.array);for(const a of A)for(let i=0;i<a.length;i++){h=(h*31+Math.round(a[i]*1e3))|0;n++}});return [t.kind,t.x,t.z,t.s,b.p.kind,b.p.leaves,n,h,b.p.U.uLeafC.value.getHexString()]}))`;
const picked = async (id) => {
  for (let i = 0; i < 6; i++) {
    const d = await T.d(),
      q = d.things.find((t) => t.id === id);
    if (d.stage === 'chosen' && d.chosen === id) return true;
    await T.tap(q.x, q.y);
    await z(300);
  }
  return false;
};
if (set === 'keep') {
  // every plant: made, alive, chosen, dressed up with one tap each, changed, kept after reopening
  for (const [kind, table] of [['tree', M.TREES], ['flower', M.FLOWERS]])
    for (const id of Object.keys(table)) {
      if (only && !only.split(',').includes(id)) continue;
      await clear();
      if ((await T.d()).stage === 'draw') await T.ev(`G.kit.begin({kind:'${kind}',twin:true,data:{v:2,want:'${id}'}});0`);
      else {
        await T.act('make-' + kind);
        for (let k = 0; k < 4 && !(await T.has('want-' + id)); k++) await T.act('want-more');
        await T.act('want-' + id);
      }
      await z(200);
      await T.draw(table[id].lines[0].slice(0, id === 'bell' ? undefined : Math.ceil(table[id].lines[0].length / 2)), 1);
      await T.act('ready');
      await z(200);
      let t = (await T.d()).things.at(-1);
      T.ok(`${id}: alive`, !!t && t.alive && (await T.ev(`G.kit.find('${t.id}').data.want`)) === id);
      await grown();
      await z(200);
      T.ok('  chosen by a tap', await picked(t.id));
      await T.act('grows');
      const a = await T.ev(SUM);
      for (const k of ['leaf', 'bloom', 'bark', 'dice']) {
        if ((id === 'bush' && k === 'bark') || (id === 'palm' && k === 'bloom')) {
          T.ok(`  ${k}: nothing to see on this one, so no button`, !(await T.has('style-' + k)));
          continue;
        }
        const b = await T.ev(SUM);
        await T.ev(`window.R9=G.kit.remake;window.M9=0;G.kit.remake=(t)=>{const s=performance.now();R9(t);M9=performance.now()-s};0`);
        await T.act('style-' + k);
        const c = await T.ev(SUM);
        T.ok(`  ${k}: another look at once (${(await T.ev('M9')).toFixed(0)} ms)`, b !== c);
        await T.ev(`G.kit.remake=R9;0`);
      }
      await T.pic(id + '-styled');
      const s0 = await T.ev(SUM);
      T.ok('  not as before', s0 !== a);
      await z(900);
      await T.reopen();
      await z(300);
      T.ok('  the same after reopening', (await T.ev(SUM)) === s0);
      if (await T.has('stop')) await T.act('stop');
      T.ok('  chosen again', await picked(t.id));
      await T.act('redraw');
      await z(200);
      await T.draw([[-0.6, 0.1], [-0.75, 0.3], [-0.6, 0.5]], 1);
      await T.act('ready');
      await z(300);
      t = (await T.d()).things.at(-1);
      T.ok('  drawn again, still what it was', t.alive && (await T.ev(`G.kit.find('${t.id}').data.want`)) === id);
      await grown();
    }
}
if (set === 'old') {
  // a garden made before there was anything to pick opens exactly as it was. OLD: the page of the old game
  const O = await open({ world: 'garden', size, name: 'old', page: P.OLD || 'out/old/prototype/out/w-garden.html' });
  for (const [kind, S] of [['tree', FREE.trees.lolly], ['tree', FREE.trees.ball], ['flower', FREE.blooms.tulip], ['flower', FREE.blooms.lolly], ['tree', FREE.trees.arms]]) {
    await O.ev(`G.kit.begin({kind:'${kind}'});0`);
    await z(200);
    for (const s of S) await O.draw(s, 1);
    await O.act('ready');
    await z(300);
  }
  await O.until(`G.kit.things.every((t) => !G.kit.body(t).p.growing)`, 15000);
  await z(1500);
  await O.reopen();
  await z(1500);
  const was = await O.ev(SUM),
    save = await O.ev(`localStorage.getItem('world-garden-v1')`);
  await O.pic('before');
  await O.end();
  await T.ev(`localStorage.setItem('world-garden-v1', ${JSON.stringify(save)});Storage.prototype.setItem=function(){};0`);
  await T.reopen();
  await z(1500);
  const is = await T.ev(SUM);
  await T.pic('after');
  if (!T.ok('five old plants: every corner, leaf and colour as before', was === is && JSON.parse(is).length === 5)) console.log(was, '\n', is);
  // the grown-ups change the help: old things stay
  await T.ev(`G.kit.things.length`);
}
await T.clean();
process.exit((await T.end()) ? 1 : 0);
