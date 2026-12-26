// German in every place only the wild land has: the egg, the parts, the gifts.
import { open } from './kit_test.mjs';
const T = await open({ world: 'wild', size: process.argv[2] || '402x874', hash: 'de', name: 'de' }),
  seen = new Set(),
  EN =
    /\b(the|draw|take|make|your|again|bring|back|done|ready|colour|smaller|bigger|throw|away|off|something|egg|new|to|horn on|spikes|wings|mane|tail|who|is|in it|paint|flower|cloud|hill|rainbow|volcano)\b/i,
  look = async (n) => {
    const l = await T.ev(`[...document.querySelectorAll('.xt [aria-label]')].filter(e=>e.offsetWidth).map(e=>e.getAttribute('aria-label'))`),
      bad = l.filter((q) => EN.test(q) && !/ist|im Ei/.test(q));
    l.forEach((q) => seen.add(q));
    T.ok(`${n}: ${l.length} names ${bad.length ? 'ENGLISH ' + bad : ''}`, !bad.length);
  };
try {
  await T.z(500);
  await look('paint the egg');
  await T.act('done');
  await look('draw');
  await T.act('back');
  await look('chosen egg');
  await T.act('inside');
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
  await T.until('!!G.kit.things[0].data.out', 7000);
  await look('play');
  await T.act('mood');
  await look('other mood');
  await T.act('gifts');
  await look('gifts');
  await T.act('close-tray');
  await T.ev('G.kit.choose(G.kit.things[0]);0');
  await look('chosen friend');
  await T.act('parts');
  await look('parts');
  await T.act('part-horn');
  await T.draw([
    [0.1, 0.4],
    [0.3, 0.9],
    [0.4, 0.4],
  ]);
  await T.act('ready');
  await T.z(600);
  await T.act('done');
  const wide = await T.ev(
    `(()=>{const P=G.kit.things[0].parts.horn.points;let a=0;P.forEach((p,i)=>{const q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1]});return Math.abs(a)/2})()`,
  );
  T.ok('an open horn is filled: ' + wide.toFixed(2), wide > 0.4);
  await T.ev('G.kit.choose(G.kit.things[0]);0');
  await T.act('parts');
  await T.act('part-horn');
  await look('one part');
  await T.act('part-off');
  T.ok('the horn is off, and in the bin', await T.ev('!G.kit.things[0].parts.horn && G.kit.bin.length === 1'));
  await look('after taking it off');
  await T.act('parts-back');
  await T.act('chosen');
  await T.act('back');
  T.ok('and can be brought back', await T.ev('!!G.kit.things[0].parts.horn'));
  console.log([...seen].join(' | '));
  await T.clean();
} catch (e) {
  T.ok('DRIVER ' + e.message, false);
  console.log(JSON.stringify(await T.d()).slice(0, 400), JSON.stringify(await T.errors()));
}
process.exit((await T.end()) ? 1 : 0);
