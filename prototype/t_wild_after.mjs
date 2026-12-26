// The shared checks, begun after the first egg has hatched. They take things[0] as a finished thing, and the wild land starts with an egg nobody is in yet.
// node t_wild_after.mjs <check> <size>
import { open, CHECKS } from './kit_test.mjs';
const [, , check = 'c7', size = '402x874'] = process.argv,
  m = check.startsWith('c4') ? check.slice(2) : '',
  T = await open({ world: 'wild', size, name: 'after-' + check, m, hash: check === 'c7' ? 'de' : 'en' });
try {
  await T.z(500);
  await T.act('done');
  await T.draw([
    [-0.8, 0.1],
    [-0.2, 0.3],
    [0.4, 0.8],
    [0.8, 0.5],
    [0.4, 0.2],
    [0.4, -0.6],
    [0.1, -0.6],
    [0, -0.1],
    [-0.4, -0.1],
    [-0.5, -0.6],
    [-0.7, -0.6],
    [-0.8, 0.1],
  ]);
  await T.act('ready');
  await T.z(600);
  await T.act('done');
  T.ok('the first friend hatches', await T.until('!!G.kit.things[0].data.out', 7000));
  if (!(await CHECKS[m ? 'c4' : check](T, m || undefined))) await T.clean();
} catch (e) {
  T.ok('DRIVER ' + e.message, false);
  console.log(JSON.stringify(await T.d()).slice(0, 500));
  await T.pic('stopped');
}
process.exit((await T.end()) ? 1 : 0);
