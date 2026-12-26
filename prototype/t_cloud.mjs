// The iCloud switch is behind the gear of every world, tells the app, and shows the same state everywhere. No iCloud needed: the app's side is played here.
// ./build.sh && node t_cloud.mjs [402x874]
import { open9, z } from './speed-chrome.mjs';
const size = (process.argv[2] || '402x874').split('x').map(Number),
  B = await open9({ dpr: 1, size });
let bad = 0;
const ok = (n, v) => {
  if (!v) bad++;
  console.log(v ? '  ok  ' : ' FAIL ', n);
};
const at = (q) => B.ev(`(()=>{const e=document.querySelector('${q}');if(!e)return null;if(e.closest('.card'))e.scrollIntoView({block:'nearest'});scrollTo(0,0);const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
const press = async (q, ms = 40) => {
  const p = await at(q);
  if (!p) return ok('there is ' + q, false);
  const m = (type, buttons) => B.s('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: 'left', buttons, clickCount: 1 });
  await m('mousePressed', 1);
  await z(ms);
  await m('mouseReleased', 0);
  await z(500);
};
const BOX = '[data-cloud],[data-set="cloud"]',
  is = () => B.ev(`(()=>{const e=document.querySelector('${BOX}');return e?{on:e.checked,say:e.closest('label').nextElementSibling.textContent}:null})()`);
try {
  await B.go('out/seed.html');
  await B.ev(`localStorage.clear();localStorage.setItem('world-last','xmas');0`);
  await B.go('play.html');
  await B.until('G.debug().ready');
  await B.ev(`window.TOLD=[];G.cloud({on:false,state:'off',set:(v)=>TOLD.push(v)});0`);
  let on = false;
  for (const w of ['xmas', 'garden', 'wild', 'dress']) {
    if (w !== 'xmas') await B.ev(`G.go('${w}');0`);
    ok(w + ' is there', await B.until(`G.debug().world==='${w}'&&G.debug().ready`, 30000));
    await z(700);
    await press('[data-act="grown"]', 1700);
    let c = await is();
    ok(`${w}: the switch is there and shows what was set before: ${JSON.stringify(c)}`, !!c && c.on === on);
    if (!c) {
      console.log(await B.ev(`JSON.stringify({p:G.debug().panel,s:G.debug().stage,card:!!document.querySelector('.card')})`));
      await B.shot(`out/cloud-none-${w}.png`);
      continue;
    }
    await press(BOX);
    on = !on;
    c = await is();
    ok(`${w}: the app was told (${await B.ev('TOLD.at(-1)')})`, (await B.ev('TOLD.at(-1)')) === on && c.on === on);
    await B.ev(`G.cloud({on:${on},state:'${on ? 'ok' : 'off'}'});0`);
    await z(300);
    c = await is();
    ok(`${w}: the answer of the app is shown: ${c.say}`, c.on === on && /saved in your|same Apple/.test(c.say));
    if (w === 'wild') await B.shot('out/cloud-wild.png');
    await press('[data-act="close"]');
  }
  ok('told once for each tap', (await B.ev('TOLD.length')) === 4);
  const e = await B.ev('S');
  ok('no error ' + JSON.stringify(e), !e.length);
} catch (e) {
  console.log('DRIVER', e.message);
  bad++;
}
console.log(bad ? `  ${bad} FAILED` : '  all fine');
await B.end?.();
process.exit(bad ? 1 : 0);
