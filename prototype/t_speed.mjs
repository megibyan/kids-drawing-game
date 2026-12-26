/* What one world costs (check L-6 of docs/design/level-up.md), on this Mac with the processor slowed 4 times as a stand-in for a phone.
   Run:  ./build-world.sh garden && node t_speed.mjs garden [402x874] [name]      PAGE=out/other.html measures another build, SLOW=1 without slowing.
   Prints one table and writes out/speed-<world>-<name>.json.  `node t_speed.mjs garden 402x874 now prof` prints where the time goes with 24 things instead.
   Columns: script = ms of our own code in each picture, calls / triangles / bytes = asked of and sent to the graphics in each picture, layout = times the page was measured again.
   Build = from an empty page: open = the child can draw, ready = the place is seen, script = ms of our own work, longest = longest piece of it.
   Pauses = the longest single piece of work while the child does that. touch = ms from the finger to the first pixel of its line.
   What it cannot show: the time the graphics chip needs, heat, and the real delay of a glass screen. */
import { open } from './kit_test.mjs';
import { writeFileSync } from 'node:fs';
import { DINO, PONY } from './t_wild_shapes.mjs';
const [world = 'garden', size = '402x874', name = 'now', prof] = process.argv.slice(2),
  SLOW = +(process.env.SLOW || 4),
  z = (ms) => new Promise((r) => setTimeout(r, ms));
process.env.DPR = process.env.DPR || '2';

// runs before the page: the same dice every time, and counters around the graphics, the pictures and the lines
export const COUNT = `(()=>{let a=7;Math.random=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const Q=window.Q9={frames:[],gaps:[],calls:0,tris:0,bytes:0,long:[],line:[],texts:0},P=WebGL2RenderingContext.prototype;
 for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const f=P[k];P[k]=function(...q){Q.calls++;const n=k.includes('Arrays')?q[2]:q[1],i=k.includes('Instanced')?q[q.length-1]:1;if(q[0]===4)Q.tris+=n/3*i;return f.apply(this,q)}}
 for(const k of ['bufferData','bufferSubData']){const f=P[k];P[k]=function(...q){const d=q[k==='bufferData'?1:2];Q.bytes+=k==='bufferSubData'&&q[4]?q[4]*d.BYTES_PER_ELEMENT:typeof d==='number'?0:d.byteLength||0;return f.apply(this,q)}}
 for(const k of ['texImage2D','texSubImage2D']){const f=P[k];P[k]=function(...q){const s=q[q.length-1];if(s&&s.width)Q.bytes+=s.width*s.height*4;else if(s&&s.byteLength)Q.bytes+=s.byteLength;return f.apply(this,q)}}
 const raf=window.requestAnimationFrame;let was=0;window.requestAnimationFrame=(f)=>raf.call(window,(ms)=>{const t=performance.now();if(was!==ms){if(was)Q.gaps.push(ms-was);was=ms;Q.frames.push(0)}f(ms);Q.frames[Q.frames.length-1]+=performance.now()-t});
 new PerformanceObserver(l=>l.getEntries().forEach(e=>Q.long.push(e.duration))).observe({entryTypes:['longtask']});
 let at=0;window.addEventListener('pointerdown',e=>{at=e.timeStamp},true);const S=CanvasRenderingContext2D.prototype,st=S.stroke;
 S.stroke=function(...q){st.apply(this,q);if(at&&this.canvas.classList.contains('f')&&this.lineWidth===11){Q.line.push(performance.now()-at);at=0}};
 const td=HTMLCanvasElement.prototype.toDataURL;HTMLCanvasElement.prototype.toDataURL=function(...q){Q.texts++;return td.apply(this,q)};
 const T9=setInterval(()=>{try{const d=window.G&&G.debug();if(!d)return;if(!Q.open&&d.stage!=='making')Q.open=performance.now();if(d.ready){Q.ready=performance.now();Q.build={open:Q.open,ready:Q.ready,script:Q.frames.reduce((a,b)=>a+b,0),longest:Math.max(0,...Q.long,...Q.frames),over50:Q.long.length};clearInterval(T9)}}catch(e){}},30);
 window.zero9=()=>{Q.frames=[];Q.gaps=[];Q.calls=Q.tris=Q.bytes=Q.texts=0;Q.long=[];Q.line=[]}})()`;

const TREE = [
    [-0.12, -0.9], [-0.12, -0.2], [-0.6, -0.1], [-0.75, 0.3], [-0.4, 0.75], [0.05, 0.9], [0.5, 0.7], [0.75, 0.25], [0.55, -0.12], [0.14, -0.2], [0.14, -0.9], [-0.12, -0.9],
  ],
  BLOSSOM = Array.from({ length: 60 }, (_, i) => [Math.sin(i / 59 * 6.283) * (0.5 + 0.2 * Math.cos((i / 59) * 6.283 * 5)), Math.cos((i / 59) * 6.283) * (0.5 + 0.2 * Math.cos((i / 59) * 6.283 * 5))]),
  DRESS = [
    [-0.13, 0.42], [-0.3, 0.36], [-0.26, 0.2], [-0.16, 0.22], [-0.15, 0.05], [-0.36, -0.5], [0.36, -0.5], [0.15, 0.05], [0.16, 0.22], [0.26, 0.2], [0.3, 0.36], [0.13, 0.42], [-0.13, 0.42],
  ],
  CROWN = [[-0.16, 0.66], [-0.18, 0.86], [-0.08, 0.76], [0, 0.9], [0.08, 0.76], [0.18, 0.86], [0.16, 0.66], [-0.16, 0.66]];
/** 23 things and one more while measuring: dress and garden hold 24 and more, the wild land 16. One in each picture, as the screens do it. */
export const FILL = {
  garden: `(k)=>{const A=(l,b)=>k.artFrom([l],{base:b}),L=[];for(let i=0;i<6;i++)L.push(['tree',${JSON.stringify(TREE)},'#4fa83a'],['flower',${JSON.stringify(BLOSSOM)},'#ff8fc4']);L.length=7;
    for(let i=0;i<8;i++)L.push(['animal',i%2?${JSON.stringify(DINO)}:${JSON.stringify(PONY)},['#f2a65a','#8fc7ff','#ffffff','#c9a27a'][i%4]]);for(let i=0;i<9;i++)L.push(['fly',${JSON.stringify(BLOSSOM)},'#b9a4ff']);
    return L.map(([kind,l,b])=>()=>k.add(kind,{art:A(l,b)}))}`,
  wild: `(k)=>{const A=(l,b)=>k.artFrom([l],{base:b}),L=[];for(let i=0;i<6;i++)L.push(['friend',i%2?${JSON.stringify(DINO)}:${JSON.stringify(PONY)},['#8fd08a','#ffc7ea','#ffb25a','#9ad0ff'][i%4],{data:{out:1}}]);
    for(let i=0;i<4;i++)L.push(['flower',${JSON.stringify(BLOSSOM)},'#ff8fc4']);for(let i=0;i<2;i++)L.push(['treat',${JSON.stringify(BLOSSOM)},'#ffd257']);for(let i=0;i<3;i++)L.push(['cloud',${JSON.stringify(BLOSSOM)},'#ffffff']);
    return L.map(([kind,l,b,o])=>()=>k.add(kind,{art:A(l,b),...o}))}`,
  dress: `(k)=>{const A=(l,b)=>k.artFrom([l],{base:b}),K=['b','c','d'],F=[];for(const q of K)F.push(()=>k.add('child',{x:[-0.9,0.9,0.1][K.indexOf(q)],z:[-0.6,-0.6,-1.2][K.indexOf(q)],data:{...k.things.find(t=>t.kind==='child').data,k:q}}));
    const on=(i)=>k.things.filter(t=>t.kind==='child')[i%4].id;for(let i=0;i<4;i++)F.push(()=>k.add('cloth',{art:A(${JSON.stringify(DRESS)},['#ff7eb6','#6ca8ff','#ffd257','#58c98f'][i]),data:{on:on(i),view:'front',slot:'body',fixed:1}}),
      ()=>k.add('cloth',{art:A(${JSON.stringify(CROWN)},'#ffd257'),data:{on:on(i),view:'front',slot:'head',fixed:1}}));
    while(F.length<23)F.push(()=>k.add('piece',{art:A(${JSON.stringify(BLOSSOM)},'#ffe08a')}));return F}`,
};
export async function fill(T, world = process.argv[2]) {
  if (world === 'wild' && (await T.d()).stage === 'paint') {
    await T.tap(...(await T.rect('done'))); // the first egg
    await T.z(9000);
  }
  if ((await T.d()).stage === 'draw' && (await T.rect('back'))) await T.tap(...(await T.rect('back')));
  await T.ev(`(async()=>{const k=G.kit;k.mode('play');for(const f of (${FILL[world]})(k)){if(k.things.length>=${world==='wild'?15:23})break;f();await new Promise(r=>requestAnimationFrame(r))}})()`);
}
const med = (l, p = 0.5) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * p))] || 0,
  avg = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length),
  most = (l) => Math.max(0, ...l);

if (process.argv[1].endsWith('t_speed.mjs')) {
  const T = await open({ world, size, wait: false, name: 'speed' }),
    R = { world, size, slow: SLOW, build: {}, rows: {}, pauses: {} };
  try {
    await T.s('Page.addScriptToEvaluateOnNewDocument', { source: COUNT });
    await T.s('Performance.enable');
    await T.s('Page.reload');
    await z(300);
    await T.up();
    await z(500);
    const built = async (key, make) => {
      // the place is built from nothing: what waits for the shaders is in `ready`, what we work out ourselves is in `script`
      await T.s('Emulation.setCPUThrottlingRate', { rate: SLOW });
      await make();
      await T.until('!!Q9.build', 40000);
      const b = await T.ev('Q9.build');
      await T.s('Emulation.setCPUThrottlingRate', { rate: 1 });
      R.build[key] = Object.fromEntries(Object.entries(b).map(([k, v]) => [k, Math.round(v)]));
    };
    await built('empty', async () => (await T.s('Page.reload'), await z(300)));
    await T.until('G.debug().waiting===0', 12000);
    const met = async () => Object.fromEntries((await T.s('Performance.getMetrics')).metrics.map((m) => [m.name, m.value])),
      slow = (v) => T.s('Emulation.setCPUThrottlingRate', { rate: v ? SLOW : 1 }),
      still = async (key, ms = 3500) => {
        await slow(true);
        await z(400);
        await T.ev('zero9();0');
        const a = await met();
        await z(ms);
        const b = await met(),
          q = await T.ev('({...Q9})'),
          n = q.frames.length;
        await slow(false);
        const d = await T.d();
        R.rows[key] = {
          things: d.things.length,
          script: +avg(q.frames).toFixed(2),
          worst: +med(q.frames, 0.95).toFixed(1),
          calls: Math.round(q.calls / n),
          triangles: Math.round(q.tris / n),
          bytes: Math.round(q.bytes / n),
          layout: +((b.LayoutCount - a.LayoutCount) / n).toFixed(2),
          style: +((b.RecalcStyleCount - a.RecalcStyleCount) / n).toFixed(2),
          perSecond: Math.round((n / ms) * 1000),
          save: d.bytes,
        };
      },
      pause = async (key, f, ms = 1600) => {
        await slow(true);
        await z(200);
        await T.ev('zero9();0');
        await f();
        await z(ms);
        const q = await T.ev('({...Q9})');
        await slow(false);
        R.pauses[key] = { longest: Math.round(most([...q.long, ...q.frames])), over50: q.long.length, script: +avg(q.frames).toFixed(1), touch: q.line.length ? +q.line[0].toFixed(1) : undefined, pictures: q.texts };
      },
      kind = { garden: 'tree', wild: 'friend', dress: 'cloth' }[world],
      paperPts = async (l) => {
        const d = await T.d(),
          P = d.paper;
        if (!P) console.log('   no paper', d.stage, d.job, d.part, d.things.length, JSON.stringify(d.ills));
        return l.map(([a, b]) => [P[0] + a * P[2], P[1] - b * P[2]]);
      },
      dense = (l) => l.flatMap((p, i) => (i ? [0.25, 0.5, 0.75, 1].map((k) => p.map((v, j) => l[i - 1][j] + (v - l[i - 1][j]) * k)) : [p])),
      SHAPE = dense({ garden: TREE, wild: DINO, dress: DRESS }[world]),
      act = async (id) => {
        const r = await T.rect(id);
        if (r) await T.tap(...r);
        else console.log('   no button', id);
      },
      acts = async (tag) => {
        const data = { garden: '{}', wild: '{out:1}', dress: "{on:G.kit.things.find(t=>t.kind==='child').id,view:'front',slot:'body',fixed:1}" }[world];
        await T.ev(`G.kit.mode('play');G.kit.begin({kind:'${kind}',data:${data}});0`);
        await z(900);
        const pts = await paperPts(SHAPE);
        await pause(tag + 'draw', () => T.finger(pts, 16));
        await pause(tag + 'ready', () => act('ready'));
        if ((await T.d()).stage === 'paint') {
          const [x, y, r] = (await T.d()).paper;
          await pause(tag + 'paint', () => T.finger(Array.from({ length: 40 }, (_, i) => [x + Math.sin(i / 4) * r * 0.25, y + (i / 39 - 0.5) * r * 0.5]), 16));
          await pause(tag + 'done', () => act('done'), 2200);
        }
        await T.ev(`G.kit.mode('play');0`);
        await z(300);
        await pause(tag + 'choose', () => T.ev(`(()=>{const t=G.kit.things.filter(t=>t.kind!=='child').at(-1);const b=G.kit.body(t);if(b.tap)b.tap([0,0]);G.kit.choose(t)})()`));
        await T.ev(`G.kit.choose(null);0`);
        await z(300);
        const tray = { garden: 'grows', wild: 'gifts', dress: 'kids' }[world];
        if (world === 'garden') {
          await T.ev(`G.kit.choose(G.kit.things.find(t=>t.kind==='tree'));0`);
          await z(800);
        }
        await pause(tag + 'tray', () => act(tray));
        await T.ev(`G.kit.mode('play');0`);
      };
    if (!prof) {
      await T.ev(`G.kit.mode('play');0`);
      await z(600);
      if (!process.env.FULL) {
        // FULL=1: only the full place, so that a run in quiet.sh stays under a minute
        await still('empty');
        await acts('empty ');
      }
    }
    await fill(T);
    await T.until('G.debug().waiting===0', 12000);
    await z(prof ? 6000 : 7000);
    if (prof) {
      if (prof === 'pic') {
        await T.pic('full');
      } else {
        const run = { draw: async () => { await T.ev(`G.kit.begin({kind:'${kind}'});0`); await z(600); }, done: async () => {} }[prof];
        if (run) await run();
        await T.s('Profiler.enable');
        await T.s('Profiler.setSamplingInterval', { interval: 200 });
        await T.ev('zero9();0');
        await T.s('Profiler.start');
        await z(5000);
        const { profile: P } = await T.s('Profiler.stop'),
          n = await T.ev('Q9.frames.length'),
          N = new Map(P.nodes.map((q) => [q.id, q])),
          par = {},
          self = {},
          all = {};
        for (const q of P.nodes) for (const c of q.children || []) par[c] = q.id;
        const nm = (q) => (q.callFrame.functionName || 'anon') + '@' + q.callFrame.lineNumber + ':' + q.callFrame.columnNumber;
        P.samples.forEach((id, i) => {
          const ms = P.timeDeltas[i] / 1000,
            k = nm(N.get(id));
          self[k] = (self[k] || 0) + ms;
          const seen = new Set();
          for (let c = id; c; c = par[c]) {
            const f = nm(N.get(c));
            if (!seen.has(f)) {
              seen.add(f);
              all[f] = (all[f] || 0) + ms;
            }
          }
        });
        const top = (o, m) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, m).map(([k, v]) => (v / n).toFixed(3).padStart(8) + '  ' + k).join('\n');
        console.log(`pictures ${n}, ms for each\nSELF\n${top(self, 40)}\nALL\n${top(all, 60)}`);
      }
    } else {
      await still('full');
      await acts('full ');
      await T.ev("dispatchEvent(new Event('pagehide'));0");
      await built('full', async () => (await T.s('Page.reload'), await z(300)));
      console.table(R.build);
      console.table(R.rows);
      console.table(R.pauses);
      writeFileSync(`out/speed-${world}-${name}.json`, JSON.stringify(R, null, 1));
    }
    await T.clean();
  } finally {
    await T.end();
  }
}
