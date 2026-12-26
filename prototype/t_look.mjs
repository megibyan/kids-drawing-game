// The animals and what they wear, without a world.   ../../slot.sh node t_look.mjs <what> [tag]
//   sheet: all fourteen from shaky drawings | free: the same drawings as free drawings | front, back: from other sides | walk, run: strips | looks: every number of every row on a cat
//   acts: what each one does by itself | wild: random looks | check: everything of L-2 that needs no world, with numbers
import { spawn, execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
//   world <garden|wild> <w>x<h> [ids]: in the real world: every want made, alive, chosen, changed by the row of buttons, kept after reopening (L-2)
if (process.argv[2] === 'world') await inWorld(process.argv[3], process.argv[4], process.argv[5]);
async function inWorld(world, size = '402x874', only) {
  const { open } = await import('./kit_test.mjs'),
    T = await open({ world, size, name: 'look' }),
    FRIENDS = world === 'wild' ? (await import('./wild-want.js')).FRIENDS : null,
    LIST = { garden: ['cat', 'dog', 'rabbit', 'duck', 'hedgehog', 'horse'], wild: ['longneck', 'threehorn', 'plateback', 'bigjaw', 'flyer', 'unicorn', 'pegasus', 'dragon'] },
    list = only ? only.split(',') : LIST[world],
    { animalLine } = await animals(),
    wait = (ms) => new Promise((r) => setTimeout(r, ms)),
    of = (id) => `(()=>{const t=G.kit.things.find(q=>q.data.want==='${id}'),b=t&&G.kit.body(t);return {t,c:b&&(b.friend||b.c)}})()`;
  try {
    await T.ev(`[...G.kit.things].forEach(t=>G.kit.remove(t));0`);
    await T.ev(`G.kit.mode&&G.kit.stage!=='play'&&0`);
    for (let i = 0; i < 6 && (await T.d()).stage !== 'play'; i++) {
      const s = (await T.d()).stage;
      if (s === 'paint') await T.act('done');
      else if (await T.has('back')) await T.act('back');
      else break;
      await wait(400);
    }
    await T.ev(`[...G.kit.things].forEach(t=>G.kit.remove(t));0`);
    const n = list.length,
      lines = Object.fromEntries(list.map((id) => [id, (FRIENDS ? [...FRIENDS[id].body, FRIENDS[id].body[0]] : animalLine(id)).map(([x, y], i) => [+(x * 0.88 + 0.02 * Math.sin(i * 2.3)).toFixed(3), +(y * 0.92 + 0.02 * Math.cos(i * 1.7)).toFixed(3)])]));
    // the way a save holds them: outline and painting of the child, and the picked animal
    const ms = await T.ev(`(()=>{const k=G.kit,L=${JSON.stringify(lines)},ms=[],col=['#f39a3c','#c98a52','#e9dccb','#ffd62e','#5aa6e0','#b57ae0','#ff9ed0','#36b28a'];
      Object.entries(L).forEach(([id,P],i)=>{const a=k.artFrom([P],{base:col[i%8]}),t0=performance.now();
        k.add('${world === 'garden' ? 'animal' : 'friend'}',{parts:{body:a},data:{want:id,out:1,${world === 'garden' ? '' : `[/uni|peg/.test(id)?'uni':'dino']:1`}},x:-1.4+(i%4)*.95,z:i<4?1.2:-.6});ms.push(Math.round(performance.now()-t0))});return ms})()`);
    console.log('   build ms', JSON.stringify(ms));
    await wait(1800);
    await T.pic('all');
    T.ok('all alive as their animal', await T.ev(`${JSON.stringify(list)}.every(id=>{const q=${of('X').replace("'X'", 'id')};return q.c&&q.c.plan.animal&&q.c.plan.animal.id===id})`));
    const same = [];
    for (const id of list) {
      await T.ev(`G.kit.choose(${of(id)}.t);0`);
      await T.act('look');
      T.ok(id + ': the row opens', await T.until(() => T.has('look-dice'), 3000));
      // from the very edge it comes whole into the middle: measured on the points of its skin
      for (const s of [1, -1]) {
        await T.ev(`(()=>{const c=${of(id)}.c,b=c.world.bounds;c.x=${s}>0?b.x1:b.x0;return 0})()`);
        await wait(2200);
        const [x0, x1, W] = await T.ev(`(()=>{const c=${of(id)}.c,m=c.mesh,p=m.geometry.attributes.position,v=c.spot('eye').clone();let a=1e9,b=-1e9;m.updateWorldMatrix(true,false);
          for(let i=0;i<p.count;i+=5){m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld);const q=G.kit.px(v)[0];a=Math.min(a,q);b=Math.max(b,q)}return [a,b,G.kit.W].map(Math.round)})()`);
        T.ok(`${id}: whole on the glass from the ${s > 0 ? 'right' : 'left'} edge ${x0}..${x1} of ${W}`, x0 >= 0 && x1 <= W);
      }
      // three others stand right before it: they go, and nobody comes back while the row is open
      await T.ev(`(()=>{const c=${of(id)}.c,O=c.world.others.filter(q=>q!==c).slice(0,3),b=c.world.bounds;O.forEach((q,i)=>{q.wish('stop');q.x=c.x+(i-1)*.35;q.z=Math.min(b.z1,c.z+.35+.2*i)});return 0})()`);
      if (id === list[0]) await T.pic('crowd');
      // seconds of the game: on a Mac with much to do they are longer than those of the clock
      const game = async (s) => {
        await T.ev(`(()=>{const c=${of(id)}.c;if(!window.C9){window.C9=c;const u=c.update;c.update=(dt,w)=>{window.T9+=dt;return u(dt,w)}}window.T9=0;return 0})()`);
        T.ok(`${id}: the game goes on`, await T.until(() => T.ev(`window.T9>=${s}`), 25000));
      };
      if (process.env.TRACE)
        for (let i = 0; i < 16; i++) {
          console.log('  t', await T.ev(`(()=>{const c=${of(id)}.c;return JSON.stringify([+(window.T9||0).toFixed(1),'x '+c.x.toFixed(1)+' z '+c.z.toFixed(1),...c.world.others.filter(q=>q!==c&&q.z>c.z&&Math.abs(q.x-c.x)<1.3).map(q=>q.plan.animal.id+' '+q.x.toFixed(1)+' '+q.z.toFixed(1)+(q.go?' > '+q.go.x.toFixed(1)+' '+q.go.z.toFixed(1)+' v'+q.speed.toFixed(1)+' t'+q.go.t.toFixed(1):' stands '+(q.act?'act':'')))])})()`));
          await wait(200);
        }
      await game(2.6);
      let most = 0;
      for (let i = 0; i < 6; i++) {
        most = Math.max(most, await T.ev(`(()=>{const c=${of(id)}.c,cells=(q)=>{const m=q.mesh,p=m.geometry.attributes.position,v=c.spot('eye').clone(),S=new Set();m.updateWorldMatrix(true,false);
          for(let i=0;i<p.count;i+=3){m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld);const s=G.kit.px(v);S.add((s[0]/9|0)+','+(s[1]/9|0))}return S},me=cells(c),h=new Set();
          for(const q of c.world.others)if(q!==c&&q.z>c.z)for(const s of cells(q))if(me.has(s))h.add(s);return Math.round(100*h.size/me.size)})()`));
        await wait(350);
      }
      if (most > 3)
        console.log('  who:', await T.ev(`(()=>{const c=${of(id)}.c,f=(q)=>[q.plan.animal&&q.plan.animal.id,q.x,q.z,q.mode,!!q.go,q.go&&[q.go.x,q.go.z],q.stay,q.hold,q.riding,q.size,q.extent().w,JSON.stringify(q.act||q.doing||0)].map(v=>typeof v==='number'?+v.toFixed(2):v).join(' ');return JSON.stringify([JSON.stringify(c.world.bounds),f(c),...c.world.others.filter(q=>q!==c).map(f)])})()`));
      T.ok(`${id}: nobody stands before it, hidden at most ${most} %`, most <= 3);
      const rows = await T.ev(`new Set([...document.querySelectorAll('.row [data-act], [data-act]')].filter(b=>b.offsetWidth&&/^(look|close)/.test(b.dataset.act)).map(b=>Math.round(b.getBoundingClientRect().top/12))).size`);
      if (id === list[0]) {
        T.ok('at most two rows of buttons: ' + rows, rows <= 2);
        await T.pic('row');
      }
      const k = ['eye', 'mouth', 'ear', 'tail', 'coat', 'mark', 'mane'][list.indexOf(id) % 7];
      const reach = async (a) => {
        for (let i = 0; i < 5 && !(await T.has(a)); i++) await T.act('look-more');
        await T.act(a);
      };
      await reach('look-' + k);
      await wait(120);
      if (id === list[0]) await T.pic('row-' + k);
      if (id === list[0]) {
        for (const o of ['mouth', 'ear', 'tail', 'coat', 'mark', 'mane']) {
          await T.act('close-tray');
          await reach('look-' + o);
          await wait(250);
          await T.pic('row-' + o);
        }
        await T.act('close-tray');
        await reach('look-' + k);
      }
      await reach(`look-${k}-3`);
      T.ok(`${id}: ${k} 3 is worn at once and kept`, await T.ev(`(()=>{const q=${of(id)};return q.t.data.look.${k}===3&&q.c.wears().${k}===3})()`));
      await T.act('close-tray');
      await wait(100);
      await reach('look-dice');
      await wait(100);
      T.ok(id + ': dice', await T.ev(`(()=>{const q=${of(id)},b=G.kit.body(q.t),n=b.owns?['mane','tail'].filter(b.owns).length:0;return Object.keys(q.t.data.look).length===7-n})()`));
      await reach('look-undo');
      await wait(100);
      const undone = await T.ev(`JSON.stringify(${of(id)}.t.data.look||{})`);
      T.ok(id + ': a way back ' + undone, undone === '{}');
      await reach('look-undo');
      await wait(100);
      T.ok(id + ': and forward again', await T.ev(`Object.keys(${of(id)}.t.data.look||{}).length===7`));
      await T.act('close-tray');
      await wait(100);
      T.ok(id + ': back at its tools', (await T.d()).stage === 'chosen');
      await T.act('chosen');
      same.push(await T.ev(`JSON.stringify(${of(id)}.t.data.look)`));
    }
    await wait(600);
    await T.pic('dressed');
    await T.reopen();
    await wait(1200);
    const after = [];
    for (const id of list) after.push(await T.ev(`(()=>{const q=${of(id)};return q.c&&q.c.plan.animal?JSON.stringify(q.t.data.look):''})()`));
    T.ok(n + ' kept after reopening, with their look', after.join() === same.join());
    // riding: it sits on what moves, and comes down when it stops
    const r = await T.ev(`new Promise(r=>{const q=${of(list[0])},t0=performance.now();let done=0,far=0;const at=()=>{const t=(performance.now()-t0)/1000;return t<2.2?{x:.4*Math.sin(t*3),y:.9,z:.8,tilt:.3*Math.sin(t*3)}:null};
      q.c.wish('ride',{at,done:()=>done++});const look=()=>{const t=(performance.now()-t0)/1000,p=at();if(t>.9&&!q.c.pushed9){q.c.pushed9=1;q.c.wish('go',{x:-2,z:-1});q.c.wish('jump')}if(t>.8&&p)far=Math.max(far,Math.hypot(q.c.x-p.x,q.c.y-p.y,q.c.z-p.z));t<4?requestAnimationFrame(look):r({done,far:+far.toFixed(2),riding:!!q.c.riding,air:+q.c.air.toFixed(2)})};look()})`);
    T.ok('ride: stays on the seat, hops down once ' + JSON.stringify(r), r.done === 1 && r.far < 0.12 && !r.riding && r.air < 0.05);
    const cost = await T.ev(`new Promise(r=>{let n=0,s=0;const L=G.kit.things.map(t=>G.kit.body(t)).filter(b=>b&&b.step);L.forEach(b=>{const f=b.step;b.step=(...a)=>{const q=performance.now();const v=f(...a);s+=performance.now()-q;return v}});const go=()=>++n<120?requestAnimationFrame(go):r(+(s/120).toFixed(2));go()})`);
    const d = await T.d(),
      set = await T.ev(`(()=>{const c=${of(list[0])}.c,l=[];for(let i=0;i<12;i++){const t=performance.now();c.setLook({eye:i%8,ear:i%7,mane:i%6,tail:i%8});l.push(performance.now()-t)}return Math.max(...l).toFixed(1)})()`);
    console.log(`   ${n} animals: a step of all ${cost} ms, calls ${d.calls}, triangles ${d.triangles}; longest setLook ${set} ms`);
    await T.clean();
  } catch (e) {
    T.ok('DRIVER ' + e.message, false);
    await T.pic('broken');
    console.log(JSON.stringify(await T.errors()).slice(0, 900));
  }
  process.exit((await T.end()) ? 1 : 0);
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
  async all() {
    for (const k of ['sheet', 'free', 'front']) await PLAY[k]();
  },
  async sheet() {
    const { m, d } = await show('sheet', all, { draw: { drawing: true } });
    for (const q of m) console.log('   ', JSON.stringify(q));
    console.log('   ', JSON.stringify(d));
  },
  free: () => show('free', ids.map((q) => ({ id: q, free: 1 })), { draw: { drawing: true } }),
  async bad() {
    // no drawing is so lost that the picked animal does not stand there
    const l = await ev('STAND.lost'),
      W = ['cat', 'horse', 'longneck', 'bigjaw', 'duck', 'dragon'];
    const { m } = await show('bad', l.flatMap((q, i) => [0, 1].map((k) => ({ id: q, want: W[(i + k * 3) % 6] }))), { draw: { drawing: true } });
    ok('lost drawings: all are animals', m.every((q) => q[3] !== '' && q[5] > 3000));
  },
  front: () => show('front', all, { draw: { turn: 0.75 } }),
  back: () => show('back', all, { draw: { turn: -2.4, high: 0.25 } }),
  async looks() {
    const L = await ev('STAND.LOOKS');
    for (const k in L) {
      const close = k === 'eye' || k === 'mouth';
      await show('l-' + k, L[k].map((_, i) => ({ id: k === 'mouth' ? 'dog' : k === 'mane' ? 'horse' : 'cat', plain: k === 'mark' || k === 'coat', look: { [k]: i }, ...(close ? { near: k === "mouth" ? 1.7 : 3, turn: 0.5 } : { turn: 0.35 }) })));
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
