/* Test driver for the new worlds, and the shared checks of docs/design/worlds.md.
   Run:   ./build-world.sh garden && perl -e 'alarm 85; exec @ARGV' node kit_test.mjs garden c1 402x874
   Checks: c1 c2 c3 c4all c4one c4lose c4break c5 c6 c7 c8 c11 touch look (pictures), and c9 with world `all`. Sizes: 402x874 874x402 834x1194 1194x834 320x568.
   Own page: PAGE=out/w-garden-mine.html. Pictures go to out/kt-<world>-<check>-<size>-<n>.jpg. DPR=2 for sharp ones.
   Own play-through:  import { open } from './kit_test.mjs'; const T = await open({ world: 'garden', size: '402x874' }); ... await T.end();
     T.d() debug state | T.tap(x, y) | T.drag(points) | T.draw(points in paper units) | T.act(id) tap a button | T.has(id) | T.until(async f, ms) | T.pic(name) | T.ok(text, bool)
     T.finger(points, ms) the same with a real finger (touch events) | T.reds(name) red pixels on the paper | T.ev(js) | T.make(kind) draws one through the real screens | T.reopen() | T.turn(size) | T.errors() */
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const z = (ms) => new Promise((r) => setTimeout(r, ms)),
  CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const OUTLINE = Array.from({ length: 41 }, (_, i) => {
  const a = (i / 40) * Math.PI * 2,
    r = 0.55 + 0.14 * Math.sin(a * 3);
  return [Math.sin(a) * r, Math.cos(a) * r * 1.1 - 0.05];
});
const line = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
export const WEIRD = {
  dot: [[0, 0]],
  line: line(20, (k) => [-0.6 + 1.2 * k, 0.1]),
  zigzag: line(25, (k) => [-0.7 + 1.4 * k, Math.round(k * 24) % 2 ? 0.4 : -0.4]),
  spiral: line(90, (k) => [Math.cos(k * 19) * k * 0.7, Math.sin(k * 19) * k * 0.7]),
  fingers: [
    [-0.6, -0.7],
    [-0.7, 0.1],
    [-0.55, 0.1],
    [-0.45, -0.2],
    [-0.4, 0.6],
    [-0.25, 0.6],
    [-0.2, -0.1],
    [-0.1, 0.8],
    [0.08, 0.8],
    [0.1, -0.1],
    [0.25, 0.65],
    [0.4, 0.6],
    [0.35, -0.15],
    [0.6, 0.25],
    [0.7, 0.15],
    [0.5, -0.7],
    [-0.6, -0.7],
  ],
  scribble: line(700, (k) => [Math.sin(k * 97) * 0.8 * Math.cos(k * 13), Math.sin(k * 71 + 1) * 0.8]),
};

// What a child does before anything finished stands in a world. `wild` starts with an egg nobody is in yet: colour it, draw who is inside, see it hatch.
export const FIRST = {
  async wild(T) {
    const at = (stage, part) => T.until(async () => ((d) => d.stage === stage && d.part === part)(await T.d()), 9000);
    await T.up();
    await at('paint', 'egg');
    await z(700);
    await T.act('done');
    await T.until(() => T.has('want-free'), 3000); // who is in the egg? the free pencil
    await T.free();
    await at('draw', 'body');
    await T.draw(OUTLINE);
    await T.act('ready');
    await at('paint', 'body');
    await z(700); // the tick rests for half a second so that a double tap skips nothing
    await T.act('done');
    T.ok('first step: the first egg hatches', await T.until('!!G.kit.things[0].data.out', 9000));
  },
};
export async function open({
  world = 'garden',
  size = '402x874',
  hash = 'en',
  m = '',
  name = 't',
  page = process.env.PAGE || `out/w-${world}.html`,
  wait = true,
  seed = null,
  flags = [],
} = {}) {
  let [W, H] = size.split('x').map(Number);
  const dir = process.cwd(),
    port = 12000 + ((process.pid * 7 + Math.floor(Math.random() * 999)) % 40000),
    prof = `${dir}/prof/k-${port}`;
  mkdirSync('out', { recursive: true });
  mkdirSync(prof, { recursive: true });
  const c = spawn(
    CHROME,
    [
      '--headless=new',
      '--mute-audio',
      '--use-angle=metal',
      '--allow-file-access-from-files',
      '--no-first-run',
      `--user-data-dir=${prof}`,
      `--remote-debugging-port=${port}`,
      '--window-size=1194,1194',
      ...flags,
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  const bye = () => {
    try {
      c.kill();
    } catch {
      /* gone */
    }
  };
  process.on('exit', bye);
  for (const q of ['SIGTERM', 'SIGINT', 'SIGALRM', 'SIGHUP'])
    process.on(q, () => {
      bye();
      process.exit(1);
    });
  let ws;
  for (let i = 0; i < 150; i++) {
    try {
      const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      ws = new WebSocket(l.find((q) => q.type === 'page').webSocketDebuggerUrl);
      break;
    } catch {
      await z(120);
    }
  }
  await new Promise((r) => {
    ws.onopen = r;
  });
  let id = 0,
    bad = 0,
    n = 0;
  const wait9 = {};
  ws.onmessage = (e) => {
    const d = JSON.parse(e.data);
    if (d.id) {
      wait9[d.id](d.result || d);
      delete wait9[d.id];
    }
  };
  const s = (method, params = {}) =>
    new Promise((r) => {
      wait9[++id] = r;
      ws.send(JSON.stringify({ id, method, params }));
    });
  const ev = async (e) => {
    const r = await s('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw Error('page: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 300));
    return r.result?.value;
  };
  const mouse = (type, x, y) => s('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  const T = {
    s,
    ev,
    z,
    get W() {
      return W;
    },
    get H() {
      return H;
    },
    bad: () => bad,
    first: async () => FIRST[world] && FIRST[world](T),
    ok: (t, v) => {
      if (!v) bad++;
      console.log(v ? '  ok  ' : ' FAIL ', t);
      return v;
    },
    d: () => ev('G.debug()'),
    async tap(x, y) {
      await mouse('mousePressed', x, y);
      await mouse('mouseReleased', x, y);
    },
    async drag(p, ms = 12) {
      await mouse('mousePressed', ...p[0]);
      for (const q of p.slice(1)) {
        await mouse('mouseMoved', ...q);
        if (ms) await z(ms);
      }
      await mouse('mouseReleased', ...p.at(-1));
    },
    async finger(p, ms = 12, last = true) {
      const at = ([x, y]) => [{ x, y, radiusX: 14, radiusY: 14, force: 1, id: 1 }];
      await s('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(p[0]) });
      for (const q of p.slice(1)) {
        if (ms) await z(ms);
        await s('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(q) });
      }
      if (last) await s('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    },
    async reds() {
      // how many pixels of the glass above the buttons are red now
      const r = await s('Page.captureScreenshot', { format: 'png' }),
        y = (await ev(`(document.querySelector('.row')||{getBoundingClientRect:()=>({top:innerHeight})}).getBoundingClientRect().top`)) - 6;
      return ev(`(async()=>{const i=new Image();i.src='data:image/png;base64,${r.data}';await i.decode();const c=document.createElement('canvas');c.width=${W};c.height=Math.max(1,${y});
        const g=c.getContext('2d');g.drawImage(i,0,0,${W},${W}*i.height/i.width);const d=g.getImageData(0,0,c.width,c.height).data;let n=0;
        for(let k=0;k<d.length;k+=4)if(d[k]>130&&d[k+1]<d[k]*.5&&d[k+2]<d[k]*.55)n++;return n})()`);
    },
    async until(f, ms = 15000) {
      for (const e = Date.now() + ms; Date.now() < e;) {
        if (typeof f === 'string' ? await ev(f).catch(() => false) : await f()) return true;
        await z(80);
      }
      return false;
    },
    rect: (a) =>
      ev(
        `(()=>{const b=document.querySelector('[data-act="${a}"]');if(!b||!b.offsetWidth||getComputedStyle(b).visibility==='hidden')return null;const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`,
      ),
    has: async (a) => !!(await T.rect(a)),
    async act(a) {
      if (['back', 'ready', 'unline'].includes(a) && (await T.has('want-free'))) await T.free();
      if (!(await T.has(a)) && (await ev(`!!document.querySelector('.in9[data-act="${a}"]')`))) await T.act('more9'), await z(250); // on a phone it lies in the folder (fold.js)
      if (!(await T.until(() => T.has(a), 3000))) throw Error('no button ' + a);
      await z(330);
      await T.until(`!G.resting||!G.resting('${a}')`, 1500); // a button that came up under the finger rests for a moment
      await T.tap(...(await T.rect(a)));
      await z(60);
    },
    async free() {
      // the question what it shall be: the free pencil
      if (await T.has('want-free')) await T.act('want-free'), await z(350);
    },
    async draw(p, ms = 6) {
      await T.free();
      const { paper: P } = await T.d();
      if (!P) throw Error('no paper');
      await T.drag(
        p.map(([a, b]) => [P[0] + a * P[2], P[1] - b * P[2]]),
        ms,
      );
    },
    async pic(t) {
      const r = await s('Page.captureScreenshot', { format: 'jpeg', quality: 88 }),
        f = `out/kt-${world}-${name}-${W}x${H}-${++n}-${t}.jpg`;
      writeFileSync(f, Buffer.from(r.data, 'base64'));
      console.log('  picture', f);
      return f;
    },
    buttons: () =>
      ev(
        `[...document.querySelectorAll('[data-act],[data-time]')].filter(b=>b.offsetWidth>0&&getComputedStyle(b).visibility!=='hidden').map(b=>b.dataset.act||'time').sort().join()`,
      ),
    async size(q) {
      [W, H] = q.split('x').map(Number);
      await s('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: +(process.env.DPR || 1), mobile: false });
    },
    async turn(q) {
      await T.size(q || `${H}x${W}`);
    },
    async reopen() {
      await ev('dispatchEvent(new Event("pagehide"));0');
      await s('Page.reload');
      await z(300);
      await T.up();
    },
    async up(ms = 30000) {
      const v = await T.until('!!window.G&&G.debug().ready===true', ms);
      if (!v) console.log('  not ready', JSON.stringify(await T.d().catch((e) => e.message)));
      return v;
    },
    async make(kind, how) {
      // through the real screens, from wherever the world is now
      const n0 = (await T.d()).things.length;
      let d = await T.d();
      if (d.stage !== 'draw' && !kind) kind = d.kinds[0];
      if (d.stage !== 'draw' || (kind && d.job !== kind)) {
        if (d.stage === 'chosen') await T.act('chosen');
        if (kind) await ev(`G.kit.begin({kind:'${kind}'});0`);
      }
      await T.draw(how || OUTLINE);
      await T.act('ready');
      for (let i = 0; i < 8; i++) {
        d = await T.d();
        if (d.stage === 'paint') {
          await T.act('col-' + ((i * 3 + 1) % 11));
          await T.act('fill');
          await T.tap(...d.paper);
          await T.act('col-' + (i + 5));
          await T.act('thick');
          await T.tap(d.paper[0] + d.paper[2] * 0.2, d.paper[1]);
          await z(400);
          await T.act('done');
        } else if (d.stage === 'draw' && d.things.length > n0) await T.act('back');
        else if (d.stage === 'draw') {
          await T.draw(OUTLINE);
          await T.act('ready');
        } else break;
      }
      await T.until(async () => {
        const q = await T.d();
        return q.things.length > n0 && q.things.at(-1).alive;
      }, 5000);
      d = await T.d();
      return d.things.at(-1);
    },
    errors: () => ev('({page:window.S||[],ills:G.debug().ills||[]})'),
    async clean(t = 'no error') {
      const e = await T.errors(),
        l = [...e.page, ...e.ills];
      T.ok(t + (l.length ? ' ' + JSON.stringify(l).slice(0, 600) : ''), !l.length);
    },
    async end() {
      bye();
      await z(150);
      try {
        rmSync(prof, { recursive: true, force: true, maxRetries: 3 });
      } catch {
        /* the next cleaning takes it */
      }
      console.log(bad ? `  ${bad} FAILED` : '  all fine');
      return bad;
    },
  };
  await s('Page.enable');
  await s('Page.addScriptToEvaluateOnNewDocument', {
    source: `(()=>{const M='${m}',P=WebGL2RenderingContext.prototype,g=P.getProgramParameter,l=P.linkProgram;let n=0;P.linkProgram=function(p){p.n9=++n;return l.call(this,p)};
    P.getProgramParameter=function(p,k){if(k===0x91B1&&(M==='all'||M==='one'&&p.n9%9===5))return false;return g.call(this,p,k)};if(M==='break')window.BREAK9=1;
    window.lose=()=>{const c=[...document.querySelectorAll('canvas')].map(c=>c.getContext('webgl2')).filter(Boolean),X=c.map(q=>q.getExtension('WEBGL_lose_context'));X.forEach(x=>x&&x.loseContext());return c.length}})()`,
  });
  await T.size(size);
  if (seed) {
    await s('Page.navigate', { url: pathToFileURL(`${dir}/${page}`) + '#' + hash });
    await z(300);
    await ev(`(${seed})();0`);
  }
  await s('Page.navigate', { url: pathToFileURL(`${dir}/${page}`) + '#' + hash });
  await z(200);
  if (seed) {
    await s('Page.reload');
    await z(200);
  }
  T.ok('page starts', await T.until('!!window.G&&!!G.debug()&&G.debug().stage!=="making"', 10000));
  if (wait) T.ok('place ready', await T.up());
  return T;
}

const same = (a, b) =>
  a.stage === b.stage &&
  a.things.length === b.things.length &&
  a.bin === b.bin &&
  a.things.every((t, i) => t.id === b.things[i].id && t.kind === b.things[i].kind && t.s === b.things[i].s && t.parts.join() === b.things[i].parts.join());
const pickThing = async (T, i = 0) => {
  for (let k = 0; k < 6; k++) {
    const d = await T.d(),
      t = d.things[i];
    if (d.stage === 'chosen' && d.chosen === t.id) return true;
    if (d.stage === 'chosen') await T.act('chosen');
    const q = (await T.d()).things[i];
    await T.tap(q.x, q.y);
    await z(350);
  }
  return false;
};

/** A chosen thing comes to rest within 5 s (it may hop clear of its buttons first) and then stays for 2 s: only so a finger hits it and its handle. */
const still = async (T, id) => {
  let from = null,
    since = Date.now();
  for (const t0 = Date.now(); Date.now() - t0 < 9000; await z(120)) {
    const d = await T.d(),
      q = d.things.find((e) => e.id === id);
    if (d.stage !== 'chosen' || !q) return true; // things without tools
    if (!from || Math.hypot(q.x - from.x, q.y - from.y) > 14) {
      from = q;
      since = Date.now();
    } else if (Date.now() - since > 2000) return true;
  }
  return false;
};

export const CHECKS = {
  async c1(T) {
    // empty start -> draw -> ready -> alive within 5 s
    const d0 = await T.d();
    T.ok(`empty start opens the paper (${d0.stage})`, d0.stage === 'draw' || d0.buttons !== null);
    if (d0.stage === 'draw') await T.pic('empty');
    if (d0.stage !== 'draw') await T.ev(`G.kit.begin({kind:'${d0.kinds[0]}'});0`);
    await T.draw(OUTLINE);
    await T.act('ready');
    const t0 = Date.now();
    let d = await T.d();
    if (d.stage === 'paint') {
      await z(700);
      await T.pic('paint');
      await T.act('done');
    }
    for (let i = 0; i < 4 && (d = await T.d()).stage !== 'play' && d.stage !== 'chosen'; i++) {
      await z(600);
      if (await T.has('done')) await T.act('done');
      else if (await T.has('back')) await T.act('back');
    }
    const t1 = Date.now();
    T.ok('alive', await T.until(async () => (await T.d()).things.some((t) => t.alive), 5000));
    console.log(`   ${Date.now() - t1} ms after the last tap, ${Date.now() - t0} ms after ready`);
    await z(1500);
    await T.pic('alive');
    d = await T.d();
    console.log('   calls', d.calls, 'triangles', d.triangles, 'waiting', d.waiting, 'bytes', d.bytes);
  },
  async c2(T) {
    // close and reopen at every stage
    const cmp = async (n) => {
      await z(300);
      const a = await T.d(),
        A = await T.buttons();
      await T.reopen();
      await z(300);
      const b = await T.d(),
        B = await T.buttons();
      if (!T.ok(`reopen in ${n}: ${a.stage}, ${a.things.length} things`, same(a, b) && A === B))
        console.log('   before', A, JSON.stringify(a.things.map((t) => [t.kind, t.s])), '\n   after ', B, b.stage, JSON.stringify(b.things.map((t) => [t.kind, t.s])));
      return b;
    };
    const d = await T.d();
    if (d.stage !== 'draw') await T.ev(`G.kit.begin({kind:'${d.kinds[0]}'});0`);
    await cmp('draw, empty');
    await T.draw(OUTLINE);
    await cmp('draw, a line');
    await T.act('ready');
    if ((await T.d()).stage === 'paint') {
      await T.tap(...(await T.d()).paper);
      await cmp('paint');
      await z(500);
      await T.act('done');
    }
    for (let i = 0; i < 5 && (await T.d()).stage === 'draw'; i++) await T.act('back');
    await cmp('play');
    T.ok('choose', await pickThing(T));
    await cmp('chosen');
    await T.ev(`G.kit.resize(G.kit.things[0],1.4);G.kit.setTime(.05);0`);
    await z(1000);
    const b = await cmp('resized, at night');
    T.ok('the hour is kept', Math.abs(b.t - 0.05) < 0.01);
    if (b.stage === 'chosen') await T.act('bin');
    await cmp('one thing in the bin');
  },
  async c3(T) {
    // turn at every stage: a complete picture within 100 ms
    const d = await T.d();
    await T.ev(
      `window.F9=[];(()=>{const f=(t)=>{F9.push([t,document.querySelector('.xt').getBoundingClientRect().width,innerWidth]);if(F9.length>400)F9.shift();requestAnimationFrame(f)};requestAnimationFrame(f)})();0`,
    );
    const turn = async (n) => {
      const a = await T.d();
      await T.ev('F9.length=0;0');
      await T.turn();
      await z(500);
      const late = await T.ev(
          `(()=>{const w=innerWidth,i=F9.findIndex(q=>q[2]===w),j=F9.findIndex(q=>q[2]===w&&Math.abs(q[1]-w)<8);return i<0||j<0?-1:F9[j][0]-F9[i][0]})()`,
        ),
        b = await T.d();
      T.ok(`turned in ${n}: ${late.toFixed(0)} ms, stage ${a.stage} -> ${b.stage}`, late >= 0 && late < 100 && same(a, b));
      const out = b.things.filter((t) => a.stage !== 'draw' && a.stage !== 'paint' && (t.x < 0 || t.y < 0 || t.x > T.W || t.y > T.H));
      T.ok('everything is on the glass ' + JSON.stringify(out.map((t) => [t.x, t.y])), !out.length);
      await T.pic('turned-' + n);
    };
    if (d.stage !== 'draw') await T.ev(`G.kit.begin({kind:'${d.kinds[0]}'});0`);
    await T.draw(OUTLINE);
    await turn('draw');
    await T.act('ready');
    await z(900);
    if ((await T.d()).stage === 'paint') {
      await turn('paint');
      await T.act('done');
    }
    for (let i = 0; i < 5 && (await T.d()).stage === 'draw'; i++) await T.act('back');
    await z(900);
    await T.make(d.kinds.at(-1));
    await turn('play');
    T.ok('choose', await pickThing(T));
    await turn('chosen');
  },
  async c4(T, m) {
    // graphics that never report, get lost, or a place that fails
    if (m === 'lose') await T.first(); // it recolours things[0]
    const t = await T.make();
    T.ok('made something', !!t && t.alive);
    T.ok('ready', await T.up(16000));
    await T.pic(m + '-made');
    if (m === 'break') {
      const d = await T.d();
      T.ok('broke once and went on: ' + JSON.stringify(d.ills), d.ills.length >= 1 && d.ready);
      return true;
    }
    if (m === 'lose') {
      for (const at of ['play', 'paint']) {
        if (at === 'paint') {
          await T.ev(`G.kit.recolour(G.kit.things.find((t) => t.parts.body));0`);
          await z(600);
        }
        const a = await T.d();
        console.log('   lost', await T.ev('lose()'));
        await z(900);
        T.ok(`back after the loss in ${at}`, await T.up(16000));
        await z(500);
        const b = await T.d();
        T.ok('same things, same stage', same(a, b) && b.things.every((q) => q.alive));
        await T.pic('lose-' + at);
      }
      await T.act('done');
      const n = (await T.d()).things.length;
      await T.make();
      T.ok('can go on making', (await T.d()).things.length === n + 1);
      return true;
    }
    const d = await T.d();
    T.ok(`pushed ${d.pushed}, waiting ${d.waiting}`, d.ready);
    // a walking creature may stand before the first thing: then the tap rightly takes the one in front
    const own = await pickThing(T);
    T.ok('the editing buttons come', (own || (await T.d()).stage === 'chosen') && (await T.has('chosen')) && (await T.has('bin')));
  },
  async c5(T, kinds) {
    // everything a thing can be asked for, for every kind
    const d0 = await T.d();
    for (const k of kinds || d0.kinds) {
      console.log('  kind', k);
      await T.ev(`[...G.kit.things].forEach((t) => G.kit.remove(t));0`);
      const t = await T.make(k);
      if (!T.ok('made', !!t && t.kind === k)) continue;
      const i = (await T.d()).things.findIndex((q) => q.id === t.id),
        id = t.id,
        get = async () => (await T.d()).things.find((q) => q.id === id);
      await z(700);
      T.ok('a tap chooses it', await pickThing(T, i));
      T.ok('what is chosen stands still', await still(T, id));
      const has = async (b) => T.has(b);
      if (await has('bigger')) {
        const s = (await get()).s;
        await T.act('bigger');
        const big = (await get()).s;
        T.ok('bigger', big > s);
        await T.act('smaller');
        T.ok('smaller', (await get()).s < big / 1.25); // not `back to s`: near the largest size the first step was shorter
        const g = (await T.d()).grip,
          q = await get();
        if (g) {
          await T.drag(line(8, (e) => [g[0] + (g[0] - q.x) * e * 0.25, g[1] + (g[1] - q.y) * e * 0.25]));
          T.ok('the grip pulls it bigger', (await get()).s > s);
        }
      }
      if (await has('recolour')) {
        await T.act('recolour');
        await z(600);
        T.ok('recolour opens the table', (await T.d()).stage === 'paint');
        await T.act('col-2');
        await T.act('fill');
        await T.tap(...(await T.d()).paper);
        await z(300);
        await T.act('done');
        T.ok('and gives it back', (await get()).alive);
        if ((await T.d()).stage === 'draw') await T.act('back');
        await pickThing(T, i);
      }
      if (await has('redraw')) {
        await T.act('redraw');
        await z(300);
        const d = await T.d();
        T.ok('redraw shows the old lines', d.stage === 'draw' && d.undo > 0);
        await T.draw([
          [-0.8, 0.3],
          [-0.3, 0.6],
        ]);
        await T.act('ready');
        await z(700);
        if ((await T.d()).stage === 'paint') await T.act('done');
        for (let e = 0; e < 4 && (await T.d()).stage === 'draw'; e++) await T.act('back');
        T.ok('redrawn', (await get()).alive);
        await pickThing(T, i);
      }
      if (await has('chosen')) await T.act('chosen');
      await z(500);
      const n = (await T.d()).things.length;
      for (let e = 0; e < 10; e++) {
        const q = await get();
        await T.drag(
          [
            [q.x, q.y],
            [q.x + 9, q.y + 3],
            [q.x + 18 * (e % 2 ? -1 : 1), q.y + 6],
          ],
          8,
        );
      }
      T.ok('10 small moves remove nothing', (await T.d()).things.length === n);
      if ((await T.d()).stage === 'chosen') await T.act('chosen');
      let q = await get();
      const a = q.at;
      const to = [T.W * (q.x > T.W / 2 ? 0.3 : 0.7), q.y];
      await T.drag(line(14, (e) => [q.x + (to[0] - q.x) * e, q.y]));
      await z(300);
      const b = (await get()).at;
      T.ok(`moved ${a} -> ${b}`, Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.15);
      if ((await T.d()).stage === 'chosen') await T.act('chosen');
      q = await get();
      const m = (type, x, y) => T.s('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
      await m('mousePressed', q.x, q.y);
      await m('mouseMoved', q.x + 20, q.y + 10);
      await z(120);
      const r = await T.rect('drop-bin');
      if (T.ok('a bin comes up while carrying', !!r)) {
        await m('mouseMoved', ...r);
        await z(200);
        await m('mouseReleased', ...r);
        await z(200);
        T.ok('dropped in the bin', !(await get()));
        await T.act('back');
        T.ok('brought back', !!(await get()));
      } else await m('mouseReleased', q.x, q.y);
      await z(800);
      T.ok(
        'choose again',
        await pickThing(
          T,
          (await T.d()).things.findIndex((e) => e.id === id),
        ),
      );
      await T.act('bin');
      T.ok('bin button', !(await get()));
      await T.act('back');
      T.ok('brought back again', !!(await get()));
      if ((await T.d()).stage === 'chosen') await T.act('chosen');
      await T.pic('kind-' + k);
    }
  },
  async c6(T, kinds) {
    const d0 = await T.d(),
      K = kinds || d0.kinds;
    let i = 0;
    for (const w in WEIRD) {
      const k = K[i++ % K.length],
        t = await T.make(k, WEIRD[w]);
      T.ok(`${w} as ${k}: alive`, !!t && t.alive);
      await z(300);
    }
    await z(900);
    await T.pic('weird');
  },
  async c7(T) {
    // German: every spoken name and text must have a German word, nothing may be wider than its button
    const seen = new Set(),
      look = async (n) => {
        const l = await T.ev(
          `[...document.querySelectorAll('.xt [aria-label],.xt .tip,.xt h2,.xt h3,.xt p:not([data-tech]),.xt .ok')].map(e=>e.getAttribute('aria-label')||e.textContent.trim()).filter(Boolean)`,
        );
        l.forEach((q) => seen.add(q));
        const wide = await T.ev(
          `[...document.querySelectorAll('.xt .ok,.xt h2,.xt h3,.xt .tip')].filter(e=>e.offsetWidth&&e.scrollWidth>e.clientWidth+1).map(e=>e.textContent)`,
        );
        T.ok(n + ': nothing cut off ' + JSON.stringify(wide), !wide.length);
      };
    const d = await T.d();
    await look('first');
    await T.first();
    await T.make(d.kinds[0]);
    await look('play');
    await T.ev(`G.kit.begin({kind:'${d.kinds.at(-1)}'});0`);
    await look('draw');
    await T.act('back');
    await T.ev(`G.kit.recolour(G.kit.things.find((t) => t.parts.body));0`);
    await z(300);
    await look('paint');
    await T.act('patterns');
    await look('patterns');
    await T.act('close-tray');
    if (await T.has('finishes')) {
      await T.act('finishes');
      await look('finishes');
    }
    await z(300);
    await T.act('done');
    await pickThing(T);
    await look('chosen');
    await T.act('bin');
    await look('bin');
    for (const b of (await T.buttons()).split(',').filter((q) => !['door', 'back', 'grown', 'sound', 'time', 'camera'].includes(q))) {
      await T.act(b).catch(() => {});
      await z(200);
      await look('button ' + b);
      await T.ev(`G.kit.tray(null);G.kit.job?0:G.kit.mode('play');0`);
      if ((await T.d()).stage === 'paint') {
        await z(700); // a button may lead to the painting table first; its tick leads on to the paper
        await T.act('done');
      }
      if ((await T.has('back')) && (await T.d()).stage === 'draw') await T.act('back');
    }
    const g = await T.rect('grown');
    await T.s('Input.dispatchMouseEvent', { type: 'mousePressed', x: g[0], y: g[1], button: 'left', buttons: 1, clickCount: 1 });
    await z(1500);
    await T.s('Input.dispatchMouseEvent', { type: 'mouseReleased', x: g[0], y: g[1], button: 'left', clickCount: 1 });
    await look('panel');
    await T.pic('panel');
    await T.act('close');
    const EN =
      /\b(the|draw|take|make|your|again|bring|back|done|ready|colour|color|smaller|bigger|throw|away|sound|off|put|open|close|with|and|for|what|dots|stripes|hearts|stars|flowers|undo|blue|red|yellow|green|white|black|brown|purple)\b/i;
    const left = [...seen].filter((q) => EN.test(q));
    console.log('   ' + [...seen].join(' | ').slice(0, 1800));
    T.ok('no English left ' + JSON.stringify(left), !left.length);
  },
  async c8(T) {
    // 40 fast taps, for 20 s
    await T.make();
    const e = Date.now() + 20000;
    let n = 0;
    while (Date.now() < e) {
      const bs = await T.ev(
        `[...document.querySelectorAll('button[data-act]')].filter(b=>b.offsetWidth>0&&!['door','camera','snap','photo','wipe','unwipe','save'].includes(b.dataset.act)).map(b=>{const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})`,
      );
      for (let i = 0; i < 40 && Date.now() < e; i++) {
        const p = Math.random() < 0.5 && bs.length ? bs[(Math.random() * bs.length) | 0] : [Math.random() * T.W, Math.random() * T.H];
        await T.tap(...p);
        n++;
        await z(12);
      }
    }
    console.log('  ', n, 'taps');
    await z(500);
    let d = await T.d();
    console.log('   after:', d.stage, d.panel, d.things.length, 'things', d.over ? 'and the photo card' : '');
    if (d.over) {
      // a tap reached the camera. The card is a place of its own; a child leaves it by its green tick
      const q = await T.ev(
        `(()=>{const b=document.querySelector('.sx [data-k=done]'),r=b&&b.getBoundingClientRect();return r&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('[data-k=done]')===b?[r.x+r.width/2,r.y+r.height/2,Math.min(r.width,r.height)]:null})()`,
      );
      T.ok('the photo card shows its tick, a finger wide', !!q && q[2] >= 44);
      if (q) await T.tap(q[0], q[1]);
      T.ok('the tick closes the photo card', await T.until("!G.debug().over&&!document.querySelector('.sx')", 5000)); // it fades for a moment and still takes the finger
      d = await T.d();
    }
    if (d.panel) (await T.tap(3, 3), (await T.has('close')) && (await T.act('close')));
    for (let i = 0; i < 8 && (d = await T.d()).stage !== 'play'; i++) {
      for (const b of ['close', 'close-tray', 'done', 'back', 'chosen', 'stop'])
        if (await T.has(b)) {
          await T.act(b);
          break;
        }
      await z(500);
      if ((await T.d()).stage !== d.stage) continue;
      await T.ev(`G.kit.job?0:G.kit.mode('play');0`);
    }
    d = await T.d();
    T.ok('finds back to play: ' + d.stage, d.stage === 'play');
    if (await T.has('close-tray')) await T.act('close-tray');
    const t = await T.make(d.kinds[0]);
    T.ok('the buttons still work', !!t);
  },
  async c11(T) {
    // buttons: no overlap, clear of notch and home bar, at least 64 logical px
    const look = async (n) => {
      const r =
        await T.ev(`(()=>{const x=document.querySelector('.xt'),K=x.getBoundingClientRect().width/x.offsetWidth,N=window.NOTCH?NOTCH():[0,0,0,0],B=[...document.querySelectorAll('.xt button,.xt [data-time]')].filter(b=>b.offsetWidth>0&&getComputedStyle(b).visibility!=='hidden').map(b=>{const r=b.getBoundingClientRect();return {n:b.dataset.act||'time',a:r.left,b:r.top,c:r.right,d:r.bottom,w:b.offsetWidth,h:b.offsetHeight}}),o=[];
        for(let i=0;i<B.length;i++){const p=B[i];if(p.a<-1||p.b<-1||p.c>innerWidth+1||p.d>innerHeight+1)o.push(p.n+' off the glass');if(p.w<64||p.h<64)o.push(p.n+' small '+p.w+'x'+p.h);const wide=innerWidth>innerHeight;if(wide?(p.a<N[3]-9&&N[3])||(p.c>innerWidth-N[1]+9&&N[1]):(p.b<N[0]-9&&N[0])||(p.d>innerHeight-N[2]+13&&N[2]))o.push(p.n+' in the notch');for(let j=i+1;j<B.length;j++){const q=B[j];if(p.a<q.c-1&&q.a<p.c-1&&p.b<q.d-1&&q.b<p.d-1)o.push(p.n+' over '+q.n)}}return o})()`);
      T.ok(`${n}: ${r.length ? r.slice(0, 8).join(', ') : 'clear'}`, !r.length);
    };
    const d = await T.d();
    await look('first');
    if (d.stage === 'draw') {
      await T.draw(OUTLINE);
      await look('draw');
      await T.act('ready');
      await z(500);
    } else await T.ev(`G.kit.begin({kind:'${d.kinds[0]}'});0`);
    if ((await T.d()).stage === 'paint') {
      await look('paint');
      await T.pic('paint');
      await T.act('patterns');
      await look('patterns');
      await T.act('close-tray');
      if (await T.has('finishes')) {
        await T.act('finishes');
        await look('finishes');
      }
      await z(300);
      await T.act('done');
    }
    for (let i = 0; i < 5 && (await T.d()).stage === 'draw'; i++) await T.act('back');
    await T.make(d.kinds.at(-1));
    await look('play');
    await T.pic('play');
    T.ok('choose', await pickThing(T));
    await look('chosen');
    await T.pic('chosen');
    await T.act('bin');
    await look('something in the bin');
    const mine = (await T.buttons()).split(',').filter((q) => !['door', 'back', 'grown', 'sound', 'time', 'camera'].includes(q));
    for (const b of mine) {
      if (!(await T.has(b))) continue;
      await T.act(b);
      await z(250);
      await look('after ' + b);
      await T.ev(`G.kit.tray(null);G.kit.job?0:G.kit.mode('play');0`);
      if ((await T.d()).stage === 'draw') await T.act('back');
    }
  },
  async look(T) {
    await z(800);
    await T.pic('first');
    const d = await T.d();
    for (const k of d.kinds) await T.make(k);
    await T.make(d.kinds[0], WEIRD.fingers);
    await z(1500);
    await T.pic('day');
    await T.ev('G.kit.setTime(.5);0');
    await z(1500);
    await T.pic('dusk');
    await T.ev('G.kit.setTime(0);0');
    await z(1500);
    await T.pic('night');
    const q = await T.d();
    console.log('   calls', q.calls, 'triangles', q.triangles, 'waiting', q.waiting, 'bytes', q.bytes);
  },
  async touch(T) {
    // what a child critic with a real finger ran into
    await T.s('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    const press = async (id) => {
        if (!(await T.has(id)) && id !== 'more9' && (await T.has('more9')) && (await T.ev(`!!document.querySelector('.in9[data-act="${id}"]')`))) await press('more9'), await z(250);
        if (!(await T.until(() => T.has(id), 3000))) throw Error('no button ' + id);
        await z(330);
        await T.until(`!G.resting||!G.resting('${id}')`, 1500);
        await T.finger([await T.rect(id)]);
        await z(80);
      },
      blob = async () => {
        const { paper: P } = await T.d();
        await T.finger(
          OUTLINE.map(([a, b]) => [P[0] + a * P[2], P[1] - b * P[2]]),
          6,
        );
      },
      table = async () => {
        if ((await T.d()).stage !== 'draw' || (await T.d()).kinds.some((k) => k === 'animal' || k === 'cloud')) await T.ev(`G.kit.begin({kind:G.debug().kinds.find((k)=>k==='animal'||k==='cloud')||G.debug().kinds[0]});0`);
        await blob();
        await press('ready');
        T.ok('at the painting table', await T.until(async () => (await T.d()).stage === 'paint', 4000));
        await z(900);
      };
    await T.first();
    await table();
    const red = await T.ev(`+[...document.querySelectorAll('[data-act^=col-]')].find(b=>/^red$/i.test(b.getAttribute('aria-label'))).dataset.act.slice(4)`);
    const [X, Y, R] = (await T.d()).paper;
    // 1. strokes that begin beside the body
    await press('col-' + red);
    await press('thin');
    let n = await T.reds();
    for (const [t, y, k, ms] of [
      ['from the left', -0.4, 1, 16],
      ['from the right', -0.2, -1, 16],
      ['quick', 0, 1, 0],
      ['very quick', 0.2, -1, 8],
      ['last one', 0.35, 1, 16],
    ]) {
      const u = (await T.d()).undo,
        m = t === 'very quick' ? 2 : 14;
      await T.finger(
        line(m + 1, (q) => [X + k * R * (-0.86 + 1.72 * q), Y - y * R]),
        ms,
      );
      await z(250);
      const v = await T.reds();
      T.ok(`stripe ${t}, begun beside the body, is there: red ${n} -> ${v}, undo ${u} -> ${(await T.d()).undo}`, v > n + R * 0.8 && (await T.d()).undo === u + 1);
      n = v;
    }
    await T.pic('stripes');
    await press('undo');
    await z(200);
    T.ok(`one tap on undo takes exactly one stripe: ${n} -> ${await T.reds()}`, (await T.reds()) < n - R * 0.8 && (await T.d()).undo === 4);
    const u0 = (await T.d()).undo;
    await T.finger(line(9, (q) => [X - R * 0.92 + 0.1 * R * q, Y - R * (0.8 - 1.6 * q)]));
    T.ok('a finger that never comes to the body paints nothing', (await T.d()).undo === u0);
    // 3. fill
    while ((await T.d()).undo) await press('undo');
    await z(200);
    const n0 = await T.reds();
    await press('fill');
    await z(250);
    const n1 = await T.reds();
    T.ok(`fill colours at once: ${n0} -> ${n1}`, n1 > n0 + R * R * 0.4);
    await T.pic('filled');
    await T.finger([[X, Y]]);
    await z(150);
    await press('undo');
    await z(250);
    T.ok(`one undo takes the filling away: ${await T.reds()}`, (await T.reds()) < n0 + R * 5);
    // taps one after the other on neighbours that stood there all the time
    const a = await T.rect('thick'),
      b = await T.rect('fill'),
      near = Math.abs(a[1] - b[1]) < 9 ? [a[0] + (b[0] - a[0]) * 0.36, a[1]] : a,
      far = near === a ? b : [a[0] + (b[0] - a[0]) * 0.66, a[1]];
    await T.finger([near]);
    await z(110);
    await T.finger([far]);
    await z(250);
    T.ok(`a quick tap on the next button counts: ${await T.reds()}`, (await T.reds()) > n0 + R * R * 0.4);
    // 4. the finish
    const cap = `[...document.querySelectorAll('[data-act=finishes],[data-act^=fin-]')].filter(b=>b.innerHTML.includes('M19 7h10l1.2 5.5'))`;
    T.ok('the finish button shows no bauble', !(await T.ev(cap + '.length')));
    await press('finishes');
    await z(200);
    T.ok('six finishes, no bauble', (await T.ev(`document.querySelectorAll('[data-act^=fin-]').length`)) === 6 && !(await T.ev(cap + '.length')));
    await T.pic('finishes');
    await press('close-tray');
    // 2. the slow double tap on the tick
    for (const gap of [200, 360, 500, 650]) {
      const s0 = (await T.d()).stage;
      if (s0 !== 'paint') await table();
      await z(700);
      const p = await T.rect('done');
      await T.ev(`window.D9||addEventListener('pointerdown',(e)=>D9.push(e.timeStamp),true);window.D9=[];0`);
      await T.finger([p]);
      await z(120);
      const d1 = await T.d(),
        r1 = await T.buttons();
      await z(gap - 120);
      const under = await T.ev(`(e=>e&&(e.closest('[data-act]')||{dataset:{}}).dataset.act||'')(document.elementFromPoint(${p}))`);
      await T.finger([p]);
      await z(120);
      const d2 = await T.d();
      T.ok(
        `two taps on the tick, ${gap} ms apart (really ${Math.round(await T.ev('D9[1]-D9[0]'))}), over [${under}]: ${d1.stage} stays ${d2.stage}`,
        d1.stage !== 'paint' && d2.stage === d1.stage && d2.things.length === d1.things.length && r1 === (await T.buttons()),
      );
      if (gap === 500) {
        const o = (await T.ev(`[...document.querySelectorAll('.row [data-act]')].map(b=>b.dataset.act)`)).filter((k) => k !== under);
        await T.pic('after');
        console.log('   buttons below', o.join());
      }
      if (d2.stage !== 'play') {
        if (await T.has('stop')) await press('stop');
        if (await T.has('back')) await press('back');
      }
    }
    // the first tick: the next one comes up in the same place
    await T.ev(`G.kit.begin({kind:G.debug().kinds.find((k)=>k==='animal'||k==='cloud')||G.debug().kinds[0]});0`);
    await blob();
    await z(400);
    const p = await T.rect('ready');
    await T.finger([p]);
    await T.until(async () => (await T.d()).stage === 'paint', 3000);
    await z(560);
    await T.finger([p]);
    await z(150);
    T.ok('two slow taps on the first tick do not skip the painting', (await T.d()).stage === 'paint');
    await z(800);
    await T.finger([await T.rect('done')]);
    await z(200);
    T.ok('a moment later the tick works', (await T.d()).stage !== 'paint');
    // a deliberate tap elsewhere right after the row has changed
    const d = await T.d(),
      e =
        await T.ev(`(()=>{const p=${JSON.stringify(p)};return [...document.querySelectorAll('[data-act]')].map(b=>{const r=b.getBoundingClientRect();return [b.dataset.act,r.x+r.width/2,r.y+r.height/2]})
        .filter(q=>Math.hypot(q[1]-p[0],q[2]-p[1])>125&&/^(make|rain|sound|gear)/.test(q[0]))[0]})()`);
    if (e) {
      await T.finger([[e[1], e[2]]]);
      await z(150);
      const q = await T.d();
      T.ok(`a tap on ${e[0]} further away counts at once`, q.stage !== d.stage || q.sound !== d.sound || q.panel !== d.panel || q.tray !== d.tray);
    } else console.log('   no button far from the tick here');
  },
  async c9(T) {
    // world `all`: 12 changes; every world comes back as it was, memory and graphics contexts do not grow
    const L = ['garden', 'wild', 'dress'],
      was = {},
      heap = async () => {
        await T.s('HeapProfiler.collectGarbage');
        await z(200);
        await T.s('HeapProfiler.collectGarbage');
        return Math.round((await T.s('Runtime.getHeapUsage')).usedSize / 1e5) / 10;
      };
    const H9 = [];
    for (const w of L) {
      await T.ev(`G.go('${w}');0`);
      T.ok(w + ' ready', await T.up(20000));
      await T.make();
      await z(300);
      was[w] = await T.d();
    }
    const h0 = await heap();
    for (let i = 0; i < 12; i++) {
      const w = ['xmas', ...L][i % 4];
      await T.ev(`G.go('${w}');0`);
      const r = await T.up(20000),
        d = await T.d();
      T.ok(
        `${i + 1} ${w}: ready ${d.ready}, ${d.things ? d.things.length + ' things' : d.stage}`,
        r && d.world === w && (!was[w] || d.things.length === was[w].things.length),
      );
      if (i % 4 === 3) H9.push(await heap());
    }
    const cv = await T.ev(`[...document.querySelectorAll('canvas')].filter(c=>{try{return !!c.getContext('webgl2')}catch(e){return false}}).length`);
    console.log('   heap MB', h0, H9);
    T.ok('one graphics context: ' + cv, cv <= 1);
    T.ok('memory does not grow', H9[2] - H9[0] < 12);
  },
};
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [, , world = 'garden', check = 'c1', size = '402x874', ...kinds] = process.argv,
    m = check.startsWith('c4') ? check.slice(2) : '',
    T = await open({ world, size, name: check, m, hash: check === 'c7' ? 'de' : check === 'c11' ? 'en&notch' : 'en', wait: !m }).catch((e) => {
      console.log('DRIVER', e.message);
      process.exit(2);
    });
  console.log(world, check, size);
  try {
    const mayBreak = await CHECKS[m ? 'c4' : check](T, m || (kinds.length ? kinds : undefined));
    if (!mayBreak) await T.clean();
  } catch (e) {
    T.ok('DRIVER ' + e.message, false);
    try {
      console.log('  ', JSON.stringify(await T.d()).slice(0, 900), JSON.stringify(await T.errors()));
      await T.pic('stopped');
    } catch {
      /* the page is gone */
    }
  }
  process.exit((await T.end()) ? 1 : 0);
}
