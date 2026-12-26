// The grown-ups' help setting in the new worlds: the slider changes what is drawn and what is there, one setting for all worlds. node t_help.mjs <size>
import { open } from './kit_test.mjs';
const [size = '834x1194'] = process.argv.slice(2),
  z = (ms) => new Promise((r) => setTimeout(r, ms));
const T = await open({ world: 'dress', size, name: 'help' });
// a dress whose right side is longer and wider, drawn with a shaking hand
const K = [[-0.12, 0.08], [-0.34, 0.03], [-0.3, -0.1], [-0.17, -0.07], [-0.13, -0.22], [-0.36, -0.6], [0.05, -0.68], [0.47, -0.55], [0.19, -0.18], [0.16, -0.05], [0.33, -0.14], [0.3, 0.05], [0.12, 0.08], [0, 0], [-0.12, 0.08]],
  D = [];
for (let i = 1; i < K.length; i++) for (let k = 0; k < 8; k++) D.push([K[i - 1][0] + ((K[i][0] - K[i - 1][0]) * k) / 8 + 0.012 * Math.sin(D.length * 1.9), K[i - 1][1] + ((K[i][1] - K[i - 1][1]) * k) / 8 + 0.012 * Math.cos(D.length * 2.3)]);
D.push(D[0]);
const pts = () => T.ev(`JSON.stringify(G.kit.things.find(t=>t.kind==='cloth').art.points)`).then(JSON.parse),
  frame = () => T.ev(`JSON.stringify(G.kit.things.find(t=>t.kind==='cloth').art.frame)`).then(JSON.parse);
const skew = (p, a) => { // how different the two sides are: widest reach left and right in rows
  let s = 0, n = 0;
  for (let y = -0.85; y < 0.86; y += 0.1) {
    const x = [];
    for (let i = 1; i < p.length; i++) if (p[i][1] > y !== p[i - 1][1] > y) x.push(p[i][0] + ((y - p[i][1]) / (p[i - 1][1] - p[i][1])) * (p[i - 1][0] - p[i][0]));
    if (x.length) (s += Math.abs(Math.max(...x) + Math.min(...x) - 2 * a)), n++;
  }
  return s / n;
};
const setTo = async (v, n = '') => {
  const g = await T.rect('grown');
  await T.s('Input.dispatchMouseEvent', { type: 'mousePressed', x: g[0], y: g[1], button: 'left', buttons: 1, clickCount: 1 });
  await z(1500);
  await T.s('Input.dispatchMouseEvent', { type: 'mouseReleased', x: g[0], y: g[1], button: 'left', clickCount: 1 });
  T.ok('the grown-ups page opens', await T.until(`!!document.querySelector('[data-help]')`, 4000));
  if (n) await T.pic('panel-' + n + '-before');
  await T.ev(`(()=>{const r=document.querySelector('[data-help]');r.value=${v};r.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  await z(150);
  if (n) await T.pic('panel-' + n);
  await T.act('close');
  await z(700);
};
await z(800);
if ((await T.d()).stage === 'chosen') await T.act('chosen');
if (await T.has('close-tray')) await T.act('close-tray');
await T.act('front');
await T.draw(D);
await T.act('ready');
await T.until(async () => (await T.d()).stage === 'paint', 6000);
await z(700);
await T.act('done');
await T.until(async () => (await T.d()).stage !== 'paint', 6000);
await z(2500);
const a = await pts(), f = await frame(), ax = -f.x / f.s, s0 = skew(a, ax);
await T.pic('little');
await setTo(1, 'perfect');
const b = await pts(), s1 = skew(b, ax);
T.ok(`picture-perfect makes both sides alike: ${s0.toFixed(3)} -> ${s1.toFixed(3)}`, s1 < 0.03 && s1 < s0 / 3);
await z(1500);
await T.pic('perfect');
await setTo(0, 'exact');
const c = await pts(), s2 = skew(c, ax);
const s9 = skew(D.map(([x, y]) => [(x - f.x) / f.s, (y - f.y) / f.s]), ax); // the line of the child itself
T.ok(`exactly as drawn brings the child's own line back: ${s2.toFixed(3)}, drawn ${s9.toFixed(3)} (a little help: ${s0.toFixed(3)})`, Math.abs(s2 - s9) < 0.02 && s2 > s1 * 5);
await z(1500);
await T.pic('exact');
await setTo(0.1);
await setTo(1);
await T.reopen();
await z(2500);
await T.pic('reopened');
T.ok('kept after closing the game', (await T.ev(`JSON.parse(localStorage.getItem('play-help')).tidy`)) === 1 && skew(await pts(), ax) < 0.03);
{ const e = await T.errors(); T.ok('no error ' + JSON.stringify(e), !e.page.length); }
await T.end();
