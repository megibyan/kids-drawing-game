// First visits in every order: what lies ready to be drawn or painted must be seen, although the world was got ready out of sight;
// both settings (help with drawing, the grown-ups' gear) are on every first screen.   ./build.sh && node t_visits.mjs [402x874]
import { open9, z } from './speed-chrome.mjs';
const size = (process.argv[2] || '402x874').split('x').map(Number),
  B = await open9({ dpr: 1, size });
let bad = 0;
const ok = (n, v) => {
  if (!v) bad++;
  console.log(v ? '  ok  ' : ' FAIL ', n);
};
const seen = (a) => B.ev(`(()=>{const e=document.querySelector('[data-act="${a}"]');if(!e||!e.offsetWidth)return false;const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()`);
const tap = async (a) => {
  const [x, y] = await B.ev(`(()=>{const r=document.querySelector('[data-act="${a}"]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
  for (const type of ['mousePressed', 'mouseReleased']) await B.s('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount: 1 });
  await z(500);
};
try {
  for (const way of [['xmas', 'garden', 'wild'], ['dress', 'garden', 'wild'], ['garden', 'dress', 'xmas', 'wild']]) {
    await B.go('out/seed.html');
    await B.ev(`localStorage.clear();localStorage.setItem('world-last','${way[0]}');0`);
    await B.go('play.html');
    for (const w of way) {
      const n = way.join('-') + ', ' + w;
      if (w !== way[0]) await B.ev(`G.go('${w}');0`);
      ok(n + ': there', await B.until(`G.debug().world==='${w}'&&G.debug().ready&&!G.debug().waiting`, 30000));
      if (w !== way.at(-1)) await B.until('G.resters.length>=2&&G.resters.every(e=>e.whole)', 30000);
      await z(900);
      ok(n + ': the gear is there', await seen('grown'));
      if (w === 'xmas' || w === 'garden') ok(n + ': help with drawing is there', await seen('help'));
      if (w === 'wild') {
        const a = await B.ev('G.debug().desk');
        ok(n + ': the egg lies there ' + JSON.stringify(a), !!a && a.every((v) => typeof v === 'number') && a[3] > 0.05);
      }
      await B.shot(`out/visit-${way.join('')}-${w}.png`);
    }
  }
  await B.go('out/seed.html');
  await B.ev(`localStorage.clear();localStorage.setItem('world-last','xmas');0`);
  await B.go('play.html');
  await B.until('G.debug().ready');
  await z(600);
  const l = [];
  for (let i = 0; i < 4; i++) {
    l.push(await B.ev(`document.querySelector('[data-act="help"]').getAttribute('aria-label')`));
    await tap('help');
  }
  ok('Christmas: a tap changes the help, three steps, round again: ' + l, new Set(l).size === 3 && l[0] === l[3]);
  // set in one world, true in all: also in those that were waiting out of sight
  await B.until('G.resters.length>=2&&G.resters.every(e=>e.whole)', 40000);
  await tap('help');
  const label = `document.querySelector('[data-act="help"]').getAttribute('aria-label')`,
    want = await B.ev(label);
  await B.ev(`G.go('garden');0`);
  await B.until(`G.debug().world==='garden'&&G.debug().ready&&!!document.querySelector('[data-act="help"]')`, 20000);
  await z(500);
  ok('help set in Christmas is true in the garden: ' + want, !!want && (await B.ev(label)) === want);
  await tap('help');
  const next = await B.ev(label);
  await B.ev(`G.go('xmas');0`);
  await B.until(`G.debug().world==='xmas'&&G.debug().ready`, 20000);
  await z(500);
  ok('and back again: ' + (await B.ev(label)), next !== want && (await B.ev(label)) === next);
  const e = await B.ev('S');
  ok('no error ' + JSON.stringify(e).slice(0, 400), !e.length);
} catch (e) {
  console.log('DRIVER', e.message);
  bad++;
}
await B.end();
console.log(bad ? `  ${bad} FAILED` : '  all fine');
process.exit(bad ? 1 : 0);
