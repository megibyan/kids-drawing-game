// What the smallest do: draw a house without a door, rest a palm on the glass, tap a picture twice.   ./build.sh && node t_small.mjs house|palm|twice
import { open, circle, line, scrawl } from './touch-chrome.mjs';
const part = process.argv[2] || 'house',
  T = await open('small-' + part);
let bad = 0;
const ok = (n, v) => {
  if (!v) bad++;
  console.log(v ? '  ok  ' : ' FAIL ', n);
};
const into = async (w) => {
  await T.act(`[data-world="${w}"]`, 300);
  ok(w + ' is there', await T.until(`G.debug().ready&&G.debug().world==="${w}"`, 20000));
  await T.z(700);
};
try {
  if (part === 'house') {
    await into('garden');
    await T.draw(circle(0, 0.3, 0.3));
    await T.act('ready', 1500);
    for (const w of ['dog', 'cat']) {
      await T.act('make-animal', 400);
      await T.act('want-' + w, 500);
      await T.draw(scrawl(0, 0, 0.5));
      await T.act('ready', 700);
      await T.act('done', 800);
    }
    await T.act('make-play', 300);
    await T.act('want-house', 400);
    await T.draw(line([-0.5, -0.6], [-0.5, 0.1], [0, 0.7], [0.5, 0.1]));
    await T.act('ready', 600);
    await T.act('done', 300);
    const seen = new Set();
    for (let i = 0; i < 24; i++) {
      seen.add((await T.d()).things.filter((q) => q.kind === 'animal').map((a) => Math.round(a.x / 6)).join('/'));
      await T.z(700);
    }
    ok('the animals go on living beside a house without a door: ' + seen.size, seen.size > 5);
    await T.pic('house');
  }
  if (part === 'palm') {
    await into('garden');
    for (const [n, X, Y] of [['low', 350, 650], ['side', 370, 480]]) {
      const P = await T.paper(),
        pts = circle(0, 0.2, 0.4).map(([x, y]) => [P[0] + x * P[2], P[1] - y * P[2]]),
        hand = T.tp(X, Y, 1, 45);
      await T.te('touchStart', [hand]);
      await T.z(400);
      await T.te('touchStart', [hand, T.tp(...pts[0], 2)]);
      for (const q of pts) {
        await T.te('touchMove', [hand, T.tp(...q, 2)]);
        await T.z(14);
      }
      await T.te('touchEnd', [hand]);
      await T.z(150);
      await T.te('touchEnd', []);
      await T.z(200);
      const d = await T.d();
      ok(`a palm lies ${n}: the finger draws, one line and no dot: ${d.undo}`, d.undo === 1);
      await T.pic('palm-' + n);
      await T.act('unline', 500);
      ok('and it can be taken back', (await T.d()).undo === 0);
    }
  }
  if (part === 'twice') {
    await into('xmas');
    await T.drag(line([200, 230], [90, 610], [310, 610], [205, 235]), 20);
    await T.act('ready', 500);
    ok('a tree', await T.until('G.debug().stage==="deco"'));
    for (const [p, gap] of [['night', 150], ['felt', 250], ['ice', 350], ['room', 450]]) {
      await T.act('places', 900);
      const r = await T.rect(`[data-place="${p}"]`);
      await T.tap(r[0], r[1]);
      await T.z(gap);
      await T.tap(r[0], r[1]);
      await T.z(1500);
      const d = await T.d();
      ok(`two taps on ${p}, ${gap} ms apart: only the place changes (${d.look}, ${d.stage}, ${d.group || '-'})`, d.look === p && d.stage === 'deco' && !d.group && !d.door);
    }
  }
  const e = await T.ev('({s:window.S,i:G.debug().ills||[]})');
  ok('no error ' + JSON.stringify(e).slice(0, 300), !(e.s || []).length && !e.i.length);
} catch (e) {
  console.log('DRIVER', e.message);
  bad++;
}
console.log(bad ? `  ${bad} FAILED` : '  all fine');
process.exitCode = bad ? 1 : 0;
process.exit(process.exitCode);
