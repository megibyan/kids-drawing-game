// The kit's own checks c4 and c7 for the dress world. They recolour "the first thing"; here that is a child, which nobody drew
// and nobody can recolour, so they are pointed at the first drawn thing. Nothing else is changed.   node t_dress_kit.mjs c7 402x874
import { open, CHECKS } from './kit_test.mjs';
const [check = 'c7', size = '402x874'] = process.argv.slice(2),
  m = check.startsWith('c4') ? check.slice(2) : '';
const T = await open({ world: 'dress', size, name: check, m, hash: check === 'c7' ? 'de' : 'en', wait: !m }),
  ev = T.ev;
T.ev = (s, ...a) => ev(s.replaceAll('G.kit.things[0]', "G.kit.things.find((t)=>t.kind!=='child')"), ...a);
console.log('dress', check, size, '(first drawn thing)');
let soft = false;
try {
  soft = await CHECKS[m ? 'c4' : check](T, m || undefined);
  if (!soft) await T.clean();
} catch (e) {
  T.ok('DRIVER ' + e.message, false);
  await T.pic('stopped');
}
process.exit((await T.end()) ? 1 : 0);
