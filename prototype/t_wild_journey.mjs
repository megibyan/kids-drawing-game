/* The journey of the wild land (wild-journey.js), played with a finger on the real screens. Run after ./build-world.sh wild:
     node t_wild_journey.mjs <check> <w>x<h> [mood 0|1] [friends]
   way: the whole way with pictures | bad: bad drawings at every place | leave, turn, reopen: in every phase | lose: the graphics go away on the way
   | fingers: five at once, wild taps, a finger that leads | none: nobody there, an egg comes first | full: 16 things | row: buttons and German | free: memory after five journeys */
import { open, OUTLINE, WEIRD } from './kit_test.mjs';
import { DINO, PONY } from './t_wild_shapes.mjs';
const [, , check = 'way', size = '1194x834', mood = '0', many = '3', ...more] = process.argv,
  dense = (P, n = 5) => P.flatMap((p, i) => (i ? Array.from({ length: n }, (_, k) => P[i - 1].map((a, j) => a + ((p[j] - a) * (k + 1)) / n)) : [p])),
  LONG = [[-0.95, -0.1], [-0.6, 0.05], [-0.3, 0.2], [0.1, 0.15], [0.3, 0.3], [0.42, 0.8], [0.55, 0.95], [0.8, 0.9], [0.85, 0.78], [0.62, 0.72], [0.58, 0.3], [0.42, -0.1], [0.4, -0.6], [0.2, -0.6], [0.15, -0.2], [-0.3, -0.2], [-0.35, -0.6], [-0.55, -0.6], [-0.55, -0.15], [-0.95, -0.1]],
  CAT = [[-0.45, -0.6], [-0.55, 0], [-0.45, 0.45], [-0.4, 0.8], [-0.15, 0.55], [0.15, 0.55], [0.4, 0.8], [0.45, 0.45], [0.55, 0], [0.45, -0.6], [0.2, -0.6], [0.15, -0.4], [-0.15, -0.4], [-0.2, -0.6], [-0.45, -0.6]],
  WING = [[0, 0], [-0.5, 0.6], [-0.15, 0.85], [0.15, 0.5], [0, 0]],
  HORN = [[-0.1, -0.2], [0.05, 0.5], [0.15, -0.2], [-0.1, -0.2]];
const T = await open({ world: 'wild', size, name: 'journey-' + check + '-' + mood, hash: check === 'row' ? 'de&notch' : 'en' }),
  z = T.z,
  J = 'WILD9.X.journey';
/** Friends without the long way over the paper; the drawings are the ones of the other tests. */
const friends = (n) =>
  T.ev(`(()=>{const k=G.kit,S=${JSON.stringify([DINO, PONY, LONG, CAT, OUTLINE].map((p) => dense(p, 3)))},W=${JSON.stringify(dense(WING, 3))},H=${JSON.stringify(dense(HORN, 3))},
    C=['#7fd08a','#ffb0d8','#7cc4f5','#ffcf5a','#b9a2f2','#ff9a86','#8fe0d0','#f2e08a'],D=['dino','uni','dino','dino','uni'];
    if(k.job)document.querySelector('[data-act=done]'); for(const t of [...k.things])k.remove(t); k.bin.length=0;
    k.state.mood=${mood};WILD9.X.place.setMood(${mood});
    for(let i=0;i<${n};i++){const q=i%5,parts={body:k.artFrom([S[q]],{base:C[i%8]})};
      if(i%5===1)parts.horn=Object.assign(k.artFrom([H],{base:'#ffd257'}),{frame:{x:.36,y:.62,s:.22}});
      if(i%5===2)parts.wings=Object.assign(k.artFrom([W],{base:'#ffc7ea'}),{frame:{x:-.1,y:.35,s:.42}});
      k.add('friend',{parts,s:[1,1.1,1.4,.7,.8][q],data:{out:1,[D[q]]:1}})}
    k.mode('play');return k.things.length})()`);
/** First the painting table with the first egg is left. */
const clear = async () => {
  if ((await T.d()).stage === 'paint') {
    await z(600);
    await T.act('done');
    await T.until(async () => (await T.d()).stage === 'draw', 3000);
  }
  if ((await T.d()).stage === 'draw') await T.act('back');
};
const j = () => T.ev(`(()=>{const j=${J};return j?{phase:j.phase,at:j.at,x:j.x,there:!!j.there,dark:j.dark,n:j.party.length,ways:j.ways.map(Boolean),lines:j.at<3?j.lines.length:0,p:j.party.map(f=>[+f.c.x.toFixed(2),+f.c.y.toFixed(2),f.done,!!f.ride])}:null})()`);
/** Points of the land as places on the glass. */
const glass = (l) =>
  T.ev(`(()=>{const V=new WILD9.THREE.Vector3(),K=G.debug().size[2],z=${J}.at===2?-.55:0;return ${JSON.stringify(l)}.map(([x,y])=>G.kit.px(V.set(x,y,z)).map(q=>q*K))})()`);
const line = async (l, ms = 8) => T.drag(await glass(dense(l, 5)), ms);
const phase = (p, at, ms = 25000) => T.until(`${J}&&${J}.phase==='${p}'&&${J}.at===${at}`, ms);
const DRAW = [
  [[5.55, 0.05], [6.2, 0.55], [7, 0.75], [7.8, 0.5], [8.45, 0]],
  [[13.4, 0], [13.42, 0.35], [13.85, 0.38], [13.87, 0.75], [14.3, 0.78], [14.33, 1.2], [14.75, 1.2], [14.8, 1.75], [15.3, 1.78]],
  Array.from({ length: 11 }, (_, i) => [24.4 + Math.sin((i * Math.PI) / 5) * (i % 2 ? 0.36 : 0.8), 3.55 + Math.cos((i * Math.PI) / 5) * (i % 2 ? 0.36 : 0.8)]),
];
const go = async (n = +many) => {
  await friends(n);
  await z(900);
  await T.act('journey');
};
const pass = async (k, l = [DRAW[k]]) => {
  T.ok(`place ${k}: the first one waits`, await phase('wait', k));
  for (const q of l) await line(q);
  T.ok(`place ${k}: they go over`, await T.until(`${J}.at===${k + 1}`, 30000));
};
try {
  await clear();
  if (check === 'way') {
    await go();
    await z(500);
    await T.pic('off');
    for (let k = 0; k < 3; k++) {
      await phase('wait', k);
      if (more.includes('short') && k < +more[1]) {
        await line(DRAW[k]);
        await phase('go', k + 1, 40000);
        continue;
      }
      await z(700);
      await T.pic(`${k}-wait`);
      await line(DRAW[k]);
      await z(200);
      await T.pic(`${k}-drawn`);
      await phase('test', k);
      await T.until(`${J}.phase==='cross'`, 9000);
      await z(300);
      await T.pic(`${k}-test`);
      await z(1300);
      await T.pic(`${k}-cross`);
      const c = await T.d();
      console.log('   calls', c.calls, 'triangles', c.triangles, 'waiting', c.waiting);
      T.ok(`place ${k} is behind them`, await phase('go', k + 1, 40000));
    }
    T.ok('at the nest', await phase('nest', 3));
    await z(1800);
    await T.pic('nest');
    const n = (await T.d()).things.length;
    await T.tap(...(await glass([[32.4, 2.6]]))[0]);
    await z(700);
    let d = await T.d();
    T.ok('the new egg is to be painted', d.stage === 'paint' && d.part === 'egg' && d.things.length === n + 1);
    await T.pic('egg');
    await T.act('done');
    await T.until(async () => (await T.d()).stage === 'draw', 4000);
    await T.act('back'); // no animal for this egg now
    await T.until(async () => (await T.d()).stage === 'chosen', 4000);
    await z(300);
    await T.act('chosen');
    await z(900);
    d = await T.d();
    T.ok('home again', d.stage === 'play' && !(await j()));
    await T.pic('home');
  }
  if (check === 'at') {
    // straight to one place: at <size> <mood> <friends> <place> <drawing as JSON, or nothing>
    await friends(+many);
    await T.ev(`G.kit.state.journey={at:${more[0]},draw:[[],[],[]]};G.kit.mode('journey');0`);
    await phase(+more[0] > 2 ? 'nest' : 'wait', +more[0]);
    await z(more[2] ? 0 : 1200);
    await T.pic('at' + more[0]);
    if (more[1]) {
      for (const l of JSON.parse(more[1])) await line(l, 6);
      await z(150);
      await T.pic('drawn');
      await phase('cross', +more[0]);
      await z(1500);
      await T.pic('over');
    }
  }
  // straight to a place, without the way before it
  const jump = async (at, draw = [[], [], []]) => {
    await T.ev(`G.kit.state.journey=${JSON.stringify({ at, draw })};G.kit.mode('journey');0`);
    return phase(at > 2 ? 'nest' : 'wait', at);
  };
  const homeNow = async () =>
    T.ev(`(()=>{const k=G.kit,c=k.cam;WILD9.X.fx.free();/* the ground may just tremble under a hop */return {stage:k.stage,cam:[...c.position.toArray(),c.fov].map(q=>+(+q.toFixed(3)+0)).join(),desk:k.view.desk.parent===c&&k.view.desk.intensity,kids:k.world.children.length,j:!!k.state.journey,
      t:k.things.map(t=>[t.id,+t.x.toFixed(2),+t.z.toFixed(2),t.s].join()),size:k.things.map(t=>+k.body(t).friend.size.toFixed(3)),seen:k.things.every(t=>k.body(t).root.visible&&!k.body(t).held9)}})()`);
  /** What must be the same after the journey as before it. */
  const sameHome = (t, a, b) => {
    const ok = b.stage === 'play' && a.cam === b.cam && b.desk === a.desk && b.kids <= a.kids + 1 && !b.j && b.seen && a.t.join('|') === b.t.join('|') && a.size.join() === b.size.join();
    if (!T.ok(t, ok)) console.log('   ', JSON.stringify(a), '\n   ', JSON.stringify(b));
  };
  /** Friends walk at home, so their places are read while the kit is still. */
  const PLACES = `G.kit.things.map(t=>[t.id,t.s].join())`;
  const rest = async () => {
    const h = await homeNow();
    h.t = await T.ev(PLACES);
    return h;
  };
  if (check === 'leave') {
    await friends(+many);
    await z(800);
    const a = await rest();
    const out9 = async (n) => {
      await T.act('journey-home');
      T.ok('   home from ' + n, await T.until(`!${J}&&G.kit.stage==='play'`, 6000));
      await z(500);
      sameHome('   as before: ' + n, a, await rest());
    };
    await T.act('journey');
    await z(150);
    await out9('the first moment');
    await T.act('journey');
    await z(1500);
    await out9('behind the curtain');
    for (let k = 0; k < 4; k++) {
      T.ok('at place ' + k, await jump(k));
      await out9('place ' + k);
    }
    await jump(0);
    await line(DRAW[0]);
    await out9('a line on the river');
    await jump(0);
    await line(DRAW[0]);
    await phase('test', 0);
    await z(900);
    await out9('the test');
    await jump(2);
    await line(DRAW[2]);
    await phase('cross', 2);
    await z(900);
    await out9('the lit cave');
    await T.pic('home');
  }
  if (check === 'turn') {
    await friends(+many);
    await z(800);
    const a = await rest();
    await go();
    await z(300);
    await T.turn();
    T.ok('turned at the start: the river', await phase('wait', 0));
    await z(1200);
    await T.pic('turned');
    await line(DRAW[0]);
    await T.turn();
    T.ok('turned with a line: they go over', await T.until(`${J}.at===1`, 40000));
    T.ok('the rock', await phase('wait', 1));
    await line(DRAW[1]);
    await phase('cross', 1);
    await T.turn();
    T.ok('turned on the stairs', await phase('wait', 2, 40000));
    await z(1200);
    await T.pic('cave');
    await T.turn();
    await z(600);
    await T.act('journey-home');
    await T.until(`!${J}&&G.kit.stage==='play'`, 6000);
    await z(500);
    const b = await rest();
    T.ok('home in the same picture as before ' + (a.cam === b.cam ? '' : a.cam + ' / ' + b.cam), a.cam === b.cam && b.seen);
    await T.pic('home');
  }
  if (check === 'reopen') {
    await friends(+many);
    await z(800);
    await T.act('journey');
    await z(500);
    const again = async (n, at, lines) => {
      const q = await T.ev(PLACES);
      await T.reopen();
      T.ok(`reopened ${n}: on the way`, await T.until(`${J}&&${J}.there&&${J}.dark<.5`, 15000));
      const s = await T.ev(`({at:G.kit.state.journey.at,n:G.kit.state.journey.draw.map(l=>l.length).join(),p:${PLACES}})`);
      T.ok(`   place ${s.at}, lines ${s.n}, all friends`, s.at === at && s.n === lines && s.p.join() === q.join());
    };
    await again('at the start', 0, '0,0,0');
    await phase('wait', 0);
    await line([[5.6, 0.2], [6.6, 0.7]]);
    await again('with a line', 0, '1,0,0');
    T.ok('the friends go over it by themselves', await T.until(`${J}.at===1`, 30000));
    await phase('wait', 1);
    await line(DRAW[1]);
    await phase('test', 1);
    await again('in the test', 1, '1,1,0');
    T.ok('up the rock', await T.until(`${J}.at===2`, 30000));
    await again('before the cave', 2, '1,1,0');
    await phase('wait', 2);
    await line(DRAW[2]);
    await phase('cross', 2);
    await z(700);
    await again('in the cave', 2, '1,1,1');
    T.ok('the nest', await phase('nest', 3, 40000));
    await again('at the nest', 3, '1,1,1');
    await z(800);
    await T.pic('nest');
    await T.act('journey-home');
    T.ok('home', await T.until(`!${J}&&G.kit.stage==='play'`, 6000));
    await T.reopen();
    T.ok('reopened at home', (await T.ev(`G.kit.stage==='play'&&!G.kit.state.journey`)) && !(await j()));
  }
  if (check === 'lose') {
    await friends(+many);
    await jump(1, [DRAW.slice(0, 1), [], []]);
    await line(DRAW[1]);
    console.log('   lost', await T.ev('lose()'));
    await z(1500);
    T.ok('the way is built anew', await T.until(`${J}&&${J}.there&&${J}.dark<.1&&G.debug().ready`, 25000));
    T.ok('and goes on', await phase('wait', 2, 40000));
    await z(900);
    await T.pic('anew');
    await T.act('journey-home');
    T.ok('home', await T.until(`!${J}&&G.kit.stage==='play'`, 6000));
    await z(500);
    await T.pic('home');
  }
  if (check === 'fingers') {
    await friends(+many);
    await jump(0);
    const P = await glass([[5.6, 0], [6, 0.8], [6.6, 0.3], [7.4, 0.9], [8, 0.2]]),
      five = (d) => P.map(([x, y], i) => ({ x: x + d * (i % 2 ? 1 : 0.6), y: y - d * 0.4 * (i % 3), id: i + 1, radiusX: 12, radiusY: 12, force: 1 }));
    await T.s('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: five(0) });
    for (let d = 5; d < 70; d += 5) {
      await T.s('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: five(d) });
      await z(16);
    }
    await T.s('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await z(100);
    const q = await j();
    T.ok('five fingers draw five lines: ' + q.lines, q.lines === 5);
    await T.pic('five');
    T.ok('and they carry', await T.until(`${J}.at===1`, 30000));
    // a storm of taps and strokes at every moment, buttons left out
    let n = 0;
    for (const e = Date.now() + 14000; Date.now() < e; n++) {
      const x = 90 + ((n * 137) % (T.W - 220)),
        y = 150 + ((n * 91) % (T.H - 300));
      if (n % 3) await T.tap(x, y);
      else await T.drag([[x, y], [x + 40, y - 30], [x + 90, y + 20]], 4);
      await z(60);
    }
    T.ok('a storm of taps: still on the way or further', !!(await j()));
    await T.clean('nothing broke');
    T.ok('it ends at the nest', await T.until(async () => {
      const s = await j();
      if (!s || s.phase === 'nest') return true;
      if (s.phase === 'wait' && !s.lines) await line(DRAW[s.at]);
      return false;
    }, 70000));
  }
  if (check === 'lead') {
    await friends(+many);
    await T.ev(`G.kit.state.journey={at:1,draw:[${JSON.stringify([DRAW[0]])},[],[]]};G.kit.mode('journey');0`);
    await T.until(`${J}&&${J}.there&&${J}.dark<.2`, 15000);
    const [p] = await glass([[9.6, 0.3]]);
    const at = [{ x: p[0], y: p[1], id: 1, radiusX: 12, radiusY: 12, force: 1 }];
    await T.s('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at });
    await z(4500);
    const a = await j();
    await z(700);
    const b = await j();
    T.ok('they stay with the finger', a && b.phase === 'go' && Math.abs(a.p[1][0] - b.p[1][0]) < 0.6);
    await T.s('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    T.ok('and go on without it', await phase('wait', 1));
    const [f] = await T.ev(`(()=>{const c=${J}.party[1].c,V=new WILD9.THREE.Vector3(c.x,c.y+c.size*.4,c.z+.2),K=G.debug().size[2];return [G.kit.px(V).map(q=>q*K)]})()`);
    await T.tap(...f);
    await z(120);
    T.ok('a tap makes a friend hop', await T.ev(`${J}.party.some(f=>f.c.act||f.c.air||f.late)`));
  }
  if (check === 'none') {
    await friends(0);
    await z(400);
    await T.act('journey');
    await z(500);
    let d = await T.d();
    T.ok('nobody there: an egg to paint', d.stage === 'paint' && d.part === 'egg');
    await T.act('done');
    await T.until(async () => (await T.d()).stage === 'draw', 4000);
    await T.draw(dense(DINO, 3));
    await T.act('ready');
    for (let i = 0; i < 6 && (d = await T.d()).stage !== 'play' && !(await j()); i++) {
      await z(700);
      for (const b of ['done', 'ready', 'back', 'chosen']) if (await T.has(b)) {
        await T.act(b);
        break;
      }
    }
    T.ok('the journey begins with the first friend', await T.until(`!!${J}`, 25000));
    T.ok('and comes to the river', await phase('wait', 0));
    await T.pic('one');
  }
  if (check === 'full') {
    await friends(8);
    await T.ev(`for(let i=0;!G.kit.full&&i<9;i++)G.kit.add('friend',{parts:{egg:{...G.kit.things[0].parts.body}}});0`).catch(() => 0);
    const n = (await T.d()).things.length;
    await jump(3);
    await z(2500);
    await T.pic('nest');
    await T.act('journey-egg');
    if (n >= 16) {
      await z(900);
      await T.pic('opens');
      await z(1900);
      await T.pic('feast');
      T.ok('home after the feast', await T.until(`!${J}&&G.kit.stage==='play'`, 9000));
    } else await z(1500);
    const d = await T.d();
    T.ok(`${n} things: ${d.stage}`, n < 16 ? d.stage === 'paint' : d.stage === 'play' && d.things.length === n);
  }
  if (check === 'row') {
    await friends(+many);
    await z(600);
    const see = async (n) => {
      const r = await T.ev(`(()=>{const H=[...document.querySelectorAll('[data-act],[data-time]')].filter(b=>b.offsetWidth&&getComputedStyle(b).visibility!=='hidden').map(b=>{const r=b.getBoundingClientRect();return [b.dataset.act||'time',r.x,r.y,r.right,r.bottom,b.getAttribute('aria-label')||'']});
        const bad=[];H.forEach((a,i)=>{if(a[1]<0||a[2]<0||a[3]>innerWidth+.5||a[4]>innerHeight+.5)bad.push('out '+a[0]);H.slice(i+1).forEach(b=>{if(Math.min(a[3],b[3])-Math.max(a[1],b[1])>1&&Math.min(a[4],b[4])-Math.max(a[2],b[2])>1)bad.push(a[0]+'/'+b[0])})});
        return {bad,names:H.filter(b=>b[0].startsWith('journey')).map(b=>b[5])}})()`);
      T.ok(`${n}: no overlap ${r.bad.join(' ')} | ${r.names.join(', ')}`, !r.bad.length && !r.names.some((t) => /\b(go|the|home|ready|paint|last)\b/i.test(t)));
    };
    await see('home');
    for (let k = 0; k < 4; k++) {
      await jump(k);
      await z(600);
      await see('place ' + k);
      if (k < 3) {
        await line(DRAW[k]);
        await see('drawn ' + k);
        await T.pic('drawn' + k);
      } else await T.pic('nest');
      await T.act('journey-home');
      await T.until(`!${J}&&G.kit.stage==='play'`, 6000);
    }
  }
  if (check === 'calm') {
    await T.s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await friends(+many);
    await T.ev('G.kit.save&&G.kit.save(0);0');
    await z(500);
    await T.reopen();
    T.ok('calm', await T.ev('G.kit.calm'));
    await T.act('journey');
    await phase('wait', 0);
    const xs = await T.ev(`new Promise(r=>{const l=[];let n=0;const f=()=>{const j=${J};j&&l.push([j.x,j.dark]);++n<700?requestAnimationFrame(f):r(l)};f()})`);
    T.ok('the camera stands still', new Set(xs.map((q) => q[0].toFixed(3))).size === 1);
    for (let k = 0; k < 3; k++) {
      const log = T.ev(`new Promise(r=>{const l=[];const e=performance.now()+14000;const f=()=>{const j=${J};j&&l.push([j.x,j.dark]);performance.now()<e?requestAnimationFrame(f):r(l)};f()})`);
      await line(DRAW[k]);
      const l = await log,
        moved = l.filter((q, i) => i && Math.abs(q[0] - l[i - 1][0]) > 0.001);
      T.ok(`place ${k}: moves only behind the curtain (${moved.length})`, moved.every((q) => q[1] >= 0.99));
      T.ok('   next place', await phase(k < 2 ? 'wait' : 'nest', k + 1, 40000));
    }
    await z(800);
    await T.pic('nest');
  }
  if (check === 'fast') {
    // the longest pictures of a journey, with everything that is shown for the first time
    await friends(+many);
    await z(2500);
    await T.ev(`(()=>{let l=performance.now();window.F9=[];const f=n=>{const j=${J};F9.push([Math.round(n-l),j?j.phase+j.at+(j.dark>.98?' curtain':''):'home']);l=n;requestAnimationFrame(f)};requestAnimationFrame(f)})();0`);
    await T.act('journey');
    for (let k = 0; k < 3; k++) {
      await phase('wait', k);
      await line(DRAW[k]);
      await phase('go', k + 1, 40000);
    }
    await phase('nest', 3);
    await z(1000);
    await T.act('journey-home');
    await z(1500);
    const l = await T.ev('F9'),
      by = {};
    for (const [ms, p] of l) ((by[p] = by[p] || { n: 0, sum: 0, top: [] }).n++, (by[p].sum += ms), by[p].top.push(ms));
    for (const p in by) console.log('  ', p.padEnd(14), 'pictures', by[p].n, 'mean', (by[p].sum / by[p].n).toFixed(1), 'longest', by[p].top.sort((a, b) => b - a).slice(0, 4).join(' '));
  }
  if (check === 'seen') {
    // everybody stands in the picture: the middle of each body, and how much of its width is on the glass
    await friends(+many);
    for (let k = 0; k < 4; k++) {
      await jump(k);
      await z(5000);
      const l = await T.ev(`(()=>{const V=new WILD9.THREE.Vector3(),B=new WILD9.THREE.Box3(),K=G.debug().size[2];return ${J}.party.map(f=>{f.c.root.updateMatrixWorld(true);B.setFromObject(f.c.mesh);const y=(B.min.y+B.max.y)/2,m=(B.min.z+B.max.z)/2,a=G.kit.px(V.set(B.min.x,y,m))[0]*K,b=G.kit.px(V.set(B.max.x,y,m))[0]*K;return Math.round(100*(Math.min(innerWidth,b)-Math.max(0,a))/(b-a))})})()`);
      T.ok(`place ${k}: seen in per cent ${l.join(' ')}`, l.every((q) => q >= 70));
      await T.pic('seen' + k);
      await T.act('journey-home');
      await T.until(`!${J}&&G.kit.stage==='play'`, 6000);
    }
  }
  if (check === 'free') {
    await friends(+many);
    await z(600);
    const mem = () => T.ev(`(()=>{const i=G.kit.renderer.info;return [i.memory.geometries,i.memory.textures,i.programs.length]})()`);
    const l = [await mem()];
    for (let i = 0; i < 5; i++) {
      for (let k = 0; k < 4; k += i ? 3 : 1) {
        await jump(k, DRAW.map((d) => [d]));
        await z(300);
        if (!i) l.push(await mem());
        await T.act('journey-home');
        await T.until(`!${J}&&G.kit.stage==='play'`, 6000);
        await z(200);
      }
      l.push(await mem());
    }
    console.log('   geometries, textures, programs', JSON.stringify(l));
    T.ok('five journeys leave nothing behind', l.at(-1)[0] <= l.at(-5)[0] + 1 && l.at(-1)[1] <= l.at(-5)[1] + 1);
  }
  if (check === 'lose') {
    const e = await T.errors(),
      l = [...e.page, ...e.ills].filter((q) => !/graphics lost|WEBGL_lose_context/.test(JSON.stringify(q))); // the test itself takes the graphics away
    T.ok('no other error ' + JSON.stringify(l), !l.length);
  } else await T.clean();
} catch (e) {
  T.ok('DRIVER ' + e.message, false);
  console.log(JSON.stringify(await j().catch(() => null)), JSON.stringify(await T.errors().catch(() => null)));
  await T.pic('stopped').catch(() => {});
}
process.exit((await T.end()) ? 1 : 0);
