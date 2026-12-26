// The story of the wild land, played through the real screens: egg, creature, hatching, parts, gifts, both moods, night.
import { open } from './kit_test.mjs';
const size = process.argv[2] || '1194x834',
  want = process.argv[3] || 'story';
import { DINO, PONY } from './t_wild_shapes.mjs';
export { DINO, PONY };
export const dense = (P, n = 5) =>
  P.flatMap((p, i) =>
    i
      ? Array.from({ length: n }, (_, k) => {
          const a = P[i - 1],
            t = (k + 1) / n;
          return [a[0] + (p[0] - a[0]) * t, a[1] + (p[1] - a[1]) * t];
        })
      : [p],
  );
const T = await open({ world: 'wild', size, name: want }),
  z = T.z;
const paint = async (cols = [4], pat) => {
  await T.until(async () => (await T.d()).stage === 'paint', 4000);
  for (const [i, c] of cols.entries()) {
    await T.act('col-' + c);
    if (!i) {
      await T.act('fill');
      await T.tap(...(await T.d()).paper);
    }
  }
  await z(500);
};
const friend = async (P, c) => {
  await T.act('done');
  await T.until(async () => (await T.d()).stage === 'draw', 3000);
  await T.draw(dense(P));
};
try {
  if (want === 'story') {
    T.ok('starts with an egg to paint', (await T.d()).stage === 'paint');
    await z(800);
    await T.pic('egg');
    await paint([1, 5]);
    const p = (await T.d()).paper;
    for (const y of [-0.4, 0, 0.4])
      await T.drag(
        Array.from({ length: 16 }, (_, i) => [p[0] + (i / 15 - 0.5) * p[2] * 1.1, p[1] + y * p[2] + Math.sin(i) * 12]),
        4,
      );
    await friend(DINO);
    await z(200);
    await T.pic('who');
    await T.act('ready');
    await paint([4]);
    await T.pic('paint');
    await T.act('done');
    await z(1700);
    await T.pic('cracks');
    T.ok('hatches', await T.until('!!G.kit.things[0].data.out', 5000));
    await z(450);
    await T.pic('hatch');
    await z(1600);
    await T.pic('out');
    await T.act('mood');
    await z(2600);
    await T.act('new-egg');
    await paint([8]);
    await friend(PONY);
    await T.act('ready');
    await paint([7]);
    await T.act('done');
    await T.until('!!G.kit.things[1].data.out', 7000);
    await z(1500);
    await T.pic('meadow');
    await T.ev('G.kit.choose(G.kit.things[1]);0');
    await z(300);
    await T.act('parts');
    await z(200);
    await T.pic('parts');
    await T.act('part-horn');
    await z(1500);
    await T.pic('horn');
    await T.draw(
      dense([
        [0.18, 0.5],
        [0.42, 0.95],
        [0.4, 0.45],
      ]),
    );
    await T.act('ready');
    await paint([3]);
    await T.act('done');
    await z(1200);
    await T.pic('unicorn');
    await T.ev('G.kit.choose(G.kit.things[1]);0');
    await T.act('parts');
    await T.act('part-spikes');
    await T.draw(
      dense([
        [-0.45, 0.17],
        [-0.35, 0.42],
        [-0.25, 0.17],
        [-0.15, 0.44],
        [-0.02, 0.18],
        [0.08, 0.45],
        [0.16, 0.28],
      ]),
    );
    await T.act('ready');
    await paint([1]);
    await T.act('done');
    await z(1300);
    await T.pic('spikes');
    await T.clean();
  }
  if (want === 'gifts') {
    await T.ev(`G.kit.setTime(${process.argv[4] || 1});0`);
    for (let i = 0; i < 2; i++) {
      if (i) await T.act('new-egg');
      await paint([1 + i]);
      await friend(i ? PONY : DINO);
      await T.act('ready');
      await paint([i ? 7 : 4]);
      await T.act('done');
      await T.until(`G.kit.things[${i}]&&!!G.kit.things[${i}].data.out`, 7000);
    }
    const at = {
      hill: [
        [0.2, -0.5],
        [0.4, -0.2],
        [0.65, 0],
        [0.9, -0.2],
        [1.1, -0.5],
      ],
      cloud: [
        [-1, 0.8],
        [-0.8, 1.05],
        [-0.5, 1.1],
        [-0.2, 0.95],
        [-0.3, 0.75],
        [-0.7, 0.7],
        [-1, 0.8],
      ],
      flower: [
        [-0.9, -0.3],
        [-0.75, -0.05],
        [-0.6, -0.3],
        [-0.75, -0.5],
        [-0.9, -0.3],
      ],
    };
    for (const k of ['hill', 'cloud', 'flower', 'treat']) {
      await T.act('gifts');
      if (k === 'hill') await T.pic('tray');
      await T.act('gift-' + k);
      await z(200);
      await T.draw(
        at[k]
          ? dense(at[k])
          : dense([
              [-0.7, 0],
              [0, 0.35],
              [0.7, 0],
              [0, -0.35],
              [-0.7, 0],
            ]),
      );
      if (k !== 'treat') await T.pic('draw-' + k);
      await T.act('ready');
      await paint([{ hill: 3, cloud: 9, flower: 1, treat: 2 }[k] ?? 1]);
      await T.act('done');
      await z(k === 'treat' || k === 'hill' ? 2600 : 900);
      await T.pic('with-' + k);
    }
    await T.act('gifts');
    await T.act('gift-rainbow');
    await z(700);
    await T.pic('bow');
    await T.act('done');
    await z(900);
    await T.pic('with-bow');
    await T.act('mood');
    await z(2800);
    await T.pic('mood');
    console.log(JSON.stringify(await T.d()).slice(0, 700));
    await T.clean();
  }
} catch (e) {
  T.ok('DRIVER ' + e.message, false);
  console.log(JSON.stringify(await T.errors()), JSON.stringify(await T.d()).slice(0, 600));
  await T.pic('stopped');
}
process.exit((await T.end()) ? 1 : 0);
