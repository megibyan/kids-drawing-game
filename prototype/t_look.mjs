// The animals and what they wear, without a world.   ../../slot.sh node t_look.mjs <what> [tag]
//   sheet: all fourteen from shaky drawings | free: the same drawings as free drawings | front, back: from other sides | walk, run: strips | looks: every number of every row on a cat
//   acts: what each one does by itself | wild: random looks | check: everything of L-2 that needs no world, with numbers
import { spawn, execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
//   world <garden|wild> <w>x<h> [ids]: in the real world: every want made, alive, chosen, changed by the row of buttons, kept after reopening (L-2)
if (process.argv[2] === 'world') await inWorld(process.argv[3], process.argv[4], process.argv[5]);
async function inWorld(world, size, only) {
  const { open } = await import('./kit_test.mjs'),
    T = await open({ world, size }),
    GARDEN = ['cat', 'dog', 'rabbit', 'duck', 'hedgehog', 'horse'],
    WILD = ['longneck', 'threehorn', 'plateback', 'bigjaw', 'flyer', 'unicorn', 'pegasus', 'dragon'],
    ids = only ? only.split(',') : world === 'garden' ? GARDEN : WILD,
    { animalLine } = await animals(),
    wait = (ms) => new Promise((r) => setTimeout(r, ms));
  for (const id of ids) {
    await T.ev(`window.__kit = 0`);
    // the thing as a save would hold it: outline and painting of the child, and the picked animal
    const line = animalLine(id).map(([x, y], i) => [x * 0.86 + 0.015 * Math.sin(i * 2.3), y * 0.9 + 0.015 * Math.cos(i * 1.7)]);
    await T.plant(id, line);
    await wait(500);
  }
  await T.end();
}
async function animals() {
  const f = `out/animals${process.pid}.mjs`;
  execFileSync('npx', ['esbuild', 'creature-animals.js', '--bundle', '--format=esm', `--outfile=${f}`, '--log-level=error']);
  const m = await import(pathToFileURL(`${process.cwd()}/${f}`));
  rmSync(f);
  return m;
}
const [what = 'sheet', tag = ''] = process.argv.slice(2),
  z = (ms) => new Promise((r) => setTimeout(r, ms)),
  port = 13000 + ((process.pid * 7) % 40000),
  prof = `${process.cwd()}/prof/l-${port}`;
mkdirSync('out', { recursive: true });
mkdirSync(prof, { recursive: true });
execFileSync('npx', ['esbuild', process.env.STAND || 'stand.js', '--bundle', '--loader:.txt=text', '--loader:.jpg=dataurl', '--format=iife', `--outfile=out/stand${port}.js`, '--log-level=warning'], { stdio: 'inherit' });
writeFileSync(`out/stand${port}.html`, `<!doctype html><meta charset="utf-8"><body><script>window.S=[];onerror=(m,s,l,c,e)=>S.push(m+(e&&e.stack||''));for(const k of ['error','warn']){const f=console[k];console[k]=(...a)=>{S.push(a.join(' ').slice(0,1500));f(...a)}}</script><script src="stand${port}.js"></script>`);
const c = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--mute-audio', '--use-angle=metal', '--allow-file-access-from-files', '--no-first-run', `--user-data-dir=${prof}`, `--remote-debugging-port=${port}`, '--window-size=1400,1300', 'about:blank'], { stdio: 'ignore' });
const bye = () => {
  c.kill();
  for (const f of [`out/stand${port}.js`, `out/stand${port}.html`]) rmSync(f, { force: true });
};
process.on('exit', bye);
for (const q of ['SIGTERM', 'SIGINT', 'SIGALRM']) process.on(q, () => process.exit(1));
let ws;
for (let i = 0; i < 150 && !ws; i++) {
  try {
    const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    ws = new WebSocket(l.find((q) => q.type === 'page').webSocketDebuggerUrl);
  } catch {
    await z(100);
  }
}
await new Promise((r) => (ws.onopen = r));
let id = 0,
  bad = 0;
const open = {};
ws.onmessage = (e) => {
  const d = JSON.parse(e.data);
  if (d.id) open[d.id](d.result || d), delete open[d.id];
};
const s = (method, params = {}) => new Promise((r) => ((open[++id] = r), ws.send(JSON.stringify({ id, method, params })))),
  ev = async (e) => {
    const r = await s('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 900));
    return r.result?.value;
  },
  ok = (t, v) => {
    if (!v) bad++;
    console.log(v ? '  ok  ' : ' FAIL ', t);
  };
await s('Page.enable');
await s('Page.navigate', { url: pathToFileURL(`${process.cwd()}/out/stand${port}.html`) + '' });
for (let i = 0; i < 100 && !(await ev('!!window.STAND').catch(() => 0)); i++) await z(80);
const pic = async (name, w, h) => {
  await s('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await z(120);
  const r = await s('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
  const f = `out/look-${name}${tag}.jpg`;
  writeFileSync(f, Buffer.from(r.data, 'base64'));
  console.log('  picture', f);
};
const show = async (name, list, { secs = 1.2, cols = 4, draw = {}, act = '' } = {}) => {
  const m = await ev(`STAND.set(${JSON.stringify(list)})`);
  await ev(`STAND.step(${secs});${act};0`);
  const d = await ev(`STAND.draw(${cols},${JSON.stringify(draw)})`);
  await pic(name, cols * 340, Math.ceil(list.length / cols) * 300);
  return { m, d };
};
const ids = await ev('STAND.ids'),
  all = ids.map((q) => ({ id: q }));
const PLAY = {
  async sheet() {
    const { m, d } = await show('sheet', all, { draw: { drawing: true } });
    for (const q of m) console.log('   ', JSON.stringify(q));
    console.log('   ', JSON.stringify(d));
  },
  free: () => show('free', ids.map((q) => ({ id: q, free: 1 })), { draw: { drawing: true } }),
  front: () => show('front', all, { draw: { turn: 0.75 } }),
  back: () => show('back', all, { draw: { turn: -2.4, high: 0.25 } }),
  async looks() {
    const L = await ev('STAND.LOOKS');
    for (const k in L) {
      const close = k === 'eye' || k === 'mouth';
      await show('l-' + k, L[k].map((_, i) => ({ id: k === 'mouth' ? 'dog' : k === 'mane' ? 'horse' : 'cat', plain: k === 'mark' || k === 'coat', look: { [k]: i }, ...(close ? { near: 3, turn: 0.5 } : { turn: 0.35 }) })));
    }
  },
  async walk(speed = 'go') {
    for (const w of (process.argv[4] || 'horse,cat,longneck,duck').split(',')) {
      await ev(`STAND.set([{id:'${w}'}]);STAND.each(c=>{c.hold=false;c.place(-2.4,0);c.wish('${speed}',{x:2.6,z:0})});0`);
      await ev('STAND.step(.5)');
      const n = 8,
        shots = [];
      for (let i = 0; i < n; i++) {
        await ev('STAND.step(.07);STAND.draw(1);0');
        await s('Emulation.setDeviceMetricsOverride', { width: 340, height: 300, deviceScaleFactor: 1, mobile: false });
        const r = await s('Page.captureScreenshot', { format: 'png' }),
          f = `out/look-w${i}-${port}.png`;
        writeFileSync(f, Buffer.from(r.data, 'base64'));
        shots.push(f);
      }
      execFileSync('out/cs', [`out/look-${speed}-${w}${tag}.png`, '--columns', '4', '--tile', '340', ...shots]);
      shots.forEach((f) => rmSync(f));
      console.log('  picture', `out/look-${speed}-${w}${tag}.png`);
    }
  },
  run: () => PLAY.walk('run'),
  async acts() {
    for (let k = 0; k < 3; k++) {
      await ev(`STAND.set(${JSON.stringify(all)});STAND.step(.5);for(let i=0;i<${k};i++){STAND.each(c=>c.wish('trick'));STAND.step(4)}STAND.each(c=>c.wish('trick'));STAND.step(.62);0`);
      await ev('STAND.draw(4);0');
      await pic('acts' + k, 1360, 1200);
    }
  },
  wild: () =>
    show(
      'wild',
      Array.from({ length: 16 }, (_, i) => ({ id: ids[(i * 5) % 14], free: i % 4 === 3, look: { eye: (i * 3) % 8, mouth: (i * 5) % 7, ear: (i * 3 + 1) % 8, tail: (i * 7) % 8, coat: (i * 5) % 6, mark: (i * 2 + 1) % 6, mane: (i * 3 + 2) % 7 }, turn: 0.35 })),
    ),
};
try {
  await PLAY[what]();
} catch (e) {
  ok(what + ' ' + e.message, false);
}
const errors = await ev('S');
ok('no error ' + JSON.stringify(errors).slice(0, 1800), !errors.length);
bye();
await z(150);
rmSync(prof, { recursive: true, force: true, maxRetries: 3 });
process.exit(bad ? 1 : 0);
