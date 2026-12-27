// The doll says it back: the short way to the voice, from the first row. A pretended microphone "speaks"; the flag for the sandbox lets the test browser read it.
// node t_talk.mjs <walk|rest|ways|no> <size>      walk: talks without a rest, ended by the square; rest: a sentence, then silence; ways: every way out; no: refused
import { writeFileSync, mkdirSync } from 'node:fs';
import { open } from './kit_test.mjs';
const [what = 'walk', size = '402x874'] = process.argv.slice(2);
mkdirSync('out', { recursive: true });
// rest: a quiet room, from 1 to 3 s somebody speaks, then nothing any more
const R = 16000,
  n = R * (what === 'rest' ? 40 : 6),
  b = Buffer.alloc(44 + n * 2);
b.write('RIFF', 0), b.writeUInt32LE(36 + n * 2, 4), b.write('WAVEfmt ', 8), b.writeUInt32LE(16, 16), b.writeUInt16LE(1, 20), b.writeUInt16LE(1, 22);
b.writeUInt32LE(R, 24), b.writeUInt32LE(R * 2, 28), b.writeUInt16LE(2, 32), b.writeUInt16LE(16, 34), b.write('data', 36), b.writeUInt32LE(n * 2, 40);
for (let i = 0; i < n; i++) {
  const t = i / R,
    on = what === 'rest' ? t > 1 && t < 3 : t % 1.5 < 1,
    word = on ? Math.max(0, Math.sin(t * Math.PI * 2 * 3.5)) : 0;
  b.writeInt16LE((Math.random() - 0.5) * 120 + word * 9000 * (Math.sin(t * 1700) + 0.4 * Math.sin(t * 5100)), 44 + i * 2);
}
const wav = `${process.cwd()}/out/talk-${what}-${size}.wav`;
writeFileSync(wav, b);
const T = await open({
    world: 'dress',
    size,
    hash: 'de',
    name: 'talk-' + what,
    flags: ['--use-fake-device-for-media-stream', '--disable-features=AudioServiceSandbox', `--use-file-for-fake-audio-capture=${wav}`, what === 'no' ? '--deny-permission-prompts' : '--use-fake-ui-for-media-stream'],
  }),
  { z } = T,
  stage = () => T.ev('G.kit.stage'),
  mics = () => T.ev('__on'),
  box = (go) =>
    T.ev(
      `new Promise(r=>{const o=indexedDB.open('voices',1);o.onupgradeneeded=()=>o.result.createObjectStore('v');o.onsuccess=()=>{const s=o.result.transaction('v').objectStore('v'),k=s.getAllKeys(),v=s.getAll();v.onsuccess=()=>{o.result.close();r(${go})}}})`,
    ),
  names = () => box('k.result.join()'),
  bytes = () => box('v.result.map(q=>q.size).join()'),
  crossed = (id) => T.ev(`document.querySelector('[data-act="${id}"]').innerHTML.includes('M9 9l30 30')`),
  // it swells with the voice: only while it is heard or spoken into
  mouth = () => T.ev(`(()=>{const t=G.kit.things.find(t=>t.id===G.kit.state.cur);return G.kit.body(t).fig.body.face.uMouth.value.x})()`),
  most = async (f, ms, shot) => {
    let m = -9;
    for (const e = Date.now() + ms; Date.now() < e; await z(40)) {
      const v = await f();
      if (shot && m < 0.5 && v >= 0.5) await T.pic(shot);
      m = Math.max(m, v);
    }
    return +m.toFixed(2);
  },
  hold = async (id) => {
    await z(900); // a new button rests
    const g = await T.rect(id);
    await T.s('Input.dispatchMouseEvent', { type: 'mousePressed', x: g[0], y: g[1], button: 'left', buttons: 1, clickCount: 1 });
    await z(1700);
    await T.s('Input.dispatchMouseEvent', { type: 'mouseReleased', x: g[0], y: g[1], button: 'left', clickCount: 1 });
  },
  rows = () =>
    T.ev(
      `(()=>{const l=[...document.querySelectorAll('.row button:not(.in9)')].map(b=>[b.dataset.act,b.getBoundingClientRect()]);return {n:l.length,rows:new Set(l.map(q=>Math.round(q[1].top/12))).size,seen:l.every(([,r])=>r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight),first:Math.min(...l.map(q=>q[1].top)),talk:(l.find(q=>q[0]==='talk')||[0,{top:-1}])[1].top}})()`,
    ),
  // the test tells at once what was played: every voice that begins
  played = () => T.ev('__played');
await T.ev(`(()=>{window.__on=0;window.__asks=0;window.__played=0;const g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async(c)=>{__asks++;const s=await g(c);__on++;s.getTracks().forEach(t=>{const f=t.stop.bind(t);t.stop=()=>{if(t.readyState==='live')__on--;f()}});return s};
const d=AudioContext.prototype.decodeAudioData;AudioContext.prototype.decodeAudioData=function(...a){__played++;return d.apply(this,a)}})()`);
await z(900);
await T.act('kid-c');
await z(300);
await T.ev(`(()=>{const k=G.kit;k.choose(null);k.tray(null);k.say()})()`);
await T.ev(
  `(()=>{const k=G.kit,l=Array.from({length:40},(_,i)=>[Math.cos(i/39*6.283)*.3,Math.sin(i/39*6.283)*.3-.2]);k.add('cloth',{art:k.artFrom([l],{tidy:.5}),data:{on:k.things.find(t=>t.kind==='child').id,view:'front'}});k.say()})()`,
);
await z(1800);
const r0 = await rows();
T.ok('the microphone is in the first row, two rows at most, all on the glass: ' + JSON.stringify(r0), r0.talk >= 0 && Math.abs(r0.talk - r0.first) < 4 && r0.rows <= 2 && r0.seen);
T.ok('the place can still be reached', await T.has('places'));
T.ok('it does not look switched off', !(await crossed('talk')) && (await T.ev('__asks')) === 0);
await T.pic('row');
await T.act('talk');
await z(400);
T.ok('first the card for grown-ups', (await T.has('voice-yes')) && (await T.ev('__asks')) === 0);
if (what === 'walk') {
  await T.pic('card');
  await T.act('voice-yes');
  await z(500);
  T.ok('a short tap is not enough', (await T.has('voice-yes')) && (await T.ev('__asks')) === 0);
}
await hold('voice-yes');
if (what === 'no') {
  await z(900);
  T.ok('refused: the card says where to change it', (await T.has('voice-no')) && (await T.ev(`document.querySelector('.card b').textContent.includes('nicht erlaubt')`)));
  await T.act('voice-no');
  await z(500);
  T.ok('back at the row, now crossed', (await stage()) === 'play' && (await crossed('talk')));
  await T.pic('refused');
  await T.act('talk');
  await z(400);
  T.ok('a tap brings the card again', await T.has('voice-yes'));
  await T.act('voice-no');
  await z(300);
  await T.act('plays');
  await T.act('story-ball');
  await z(600);
  await T.act('scene-0');
  await z(1800);
  T.ok('crossed in the play as well', await crossed('mic'));
  await T.clean();
  process.exit((await T.end()) ? 1 : 0);
}
T.ok('allowed: it listens at once', (await T.until('G.kit.stage==="talk"', 1500)) && (await T.until('__on===1', 2500)));
await z(700);
const r1 = await rows();
T.ok('the sign and the square, one row: ' + JSON.stringify(r1), (await T.has('mic-live')) && (await T.has('rec-stop')) && r1.rows === 1 && r1.seen);
const shut = async (t) => T.ok(`${t}: microphone closed`, await T.until('__on===0', 1500));
if (what === 'rest') {
  const t0 = Date.now();
  T.ok('the doll keeps its mouth shut while it listens', (await most(mouth, 1500)) < 0.3);
  await T.pic('listening');
  T.ok('it stops by itself after the last word', await T.until('G.kit.stage==="said"', 6000));
  console.log('   after', Date.now() - t0 + 700, 'ms');
  await shut('silence');
  const t1 = Date.now();
  T.ok('the doll says it', await T.until('__played===1', 2500));
  const m = await most(mouth, 1100, 'saying');
  T.ok(`its mouth moves, ${Date.now() - t1} ms: ${m}`, m > 0.4);
  T.ok('it ends', await T.until(`!TreeLab.voice||TreeLab.voice.voiceLevel()<0`, 4000));
  await T.pic('said');
  await T.act('say');
  T.ok('one tap: once more', await T.until('__played===2', 2000));
  // two dolls: a tap on the other one lets that one say it
  await z(2600);
  const other = await T.ev(`(()=>{const k=G.kit,a=k.things.find(t=>t.kind==='child');k.add('child',{x:.75,z:0,data:{...a.data,k:'b',home:undefined}});a.x=-.45;k.body(a).root.position.x=-.45;return k.things.filter(t=>t.kind==='child')[1].id})()`);
  await z(1600);
  const p = (await T.d()).things.find((t) => t.id === other);
  await T.tap(p.x, p.y);
  T.ok('a tap on another doll: that one says it', (await T.until('__played===3', 2000)) && (await T.ev('G.kit.state.cur')) === other);
  T.ok('with its own mouth', (await most(mouth, 1100, 'other')) > 0.4);
  await z(1500);
  await T.act('stop');
  await z(700);
  T.ok('back: nothing is kept', (await stage()) === 'play' && (await names()) === '');
  // a doll that was tapped has it too
  await T.ev(`G.kit.choose(G.kit.things.find(t=>t.kind==='child'));0`);
  await z(900);
  const r3 = await rows();
  T.ok('a chosen doll has the microphone: ' + JSON.stringify(r3), (await T.has('talk')) && r3.rows <= 2 && r3.seen);
  await T.pic('chosen');
  await T.act('talk');
  T.ok('and it listens', (await T.until('__on===1', 2500)) && (await stage()) === 'talk');
  await T.act('rec-stop');
}
if (what === 'walk') {
  T.ok('the doll listens with its mouth shut', (await most(mouth, 1200)) < 0.3);
  await T.pic('listening');
  await T.act('rec-stop');
  await shut('the red square');
  T.ok('the doll says it at once', (await T.until('__played===1', 2000)) && (await stage()) === 'said');
  const m = await most(mouth, 1500, 'saying');
  T.ok('with a moving mouth: ' + m, m > 0.4);
  const r2 = await rows();
  T.ok('one row: ' + JSON.stringify(r2), r2.rows === 1 && r2.seen);
  await z(1500);
  const one = await bytes();
  await T.act('talk');
  T.ok('anew by one tap, without the card', (await T.until('__on===1', 2500)) && !(await T.has('voice-yes')));
  await z(4200);
  await T.act('rec-stop');
  await z(1200);
  const two = await bytes();
  T.ok(`the new one took the place of the old one: ${one} -> ${two}`, (await names()) === 'doll-said' && !two.includes(',') && one !== two);
  await z(2500);
  await T.act('talk');
  await T.until('__on===1', 2500);
  await z(100);
  await T.ev(`dispatchEvent(new Event('pagehide'));0`);
  T.ok('a call while it listens: closed, the crossed sign, then back to what was said before', (await T.until('__on===0', 800)) && (await T.until('G.kit.stage==="said"', 5000)) && (await bytes()) === two);
  // sound off
  await z(900);
  await T.act('sound');
  const p0 = await played();
  await z(300);
  await T.act('say');
  await z(900);
  T.ok('sound off: silent, as in the plays', (await played()) === p0);
  await T.act('sound');
  T.ok('switched on again: now it is heard', await T.until(`__played===${p0 + 1}`, 1500));
  // 12 s at most
  await z(3000);
  await T.act('talk');
  await T.until('__on===1', 2500);
  const t0 = Date.now();
  T.ok('it ends by itself when somebody never stops', await T.until('G.kit.stage==="said"', 14500));
  T.ok('after ' + (Date.now() - t0) + ' ms', Math.abs(Date.now() - t0 - 12000) < 1200);
  await z(1500);
  // behind the gear
  await hold('grown');
  await z(600);
  const quiet = await T.ev('TreeLab.voice.voiceLevel()<0');
  T.ok('behind the panel nothing sounds', quiet);
  await T.ev(`(()=>{const e=document.querySelector('[data-voice]');e.checked=false;e.onchange()})()`);
  await z(400);
  await T.ev(`document.querySelector('[data-act="voice-forget"]').scrollIntoView()`);
  await T.act('voice-forget');
  await z(700);
  T.ok('"Delete all recordings" deletes it too', (await names()) === '');
  await T.act('close');
  await z(500);
  T.ok('and the row is the first one again, not crossed', (await stage()) === 'play' && !(await crossed('talk')));
}
if (what === 'ways') {
  const again = async () => {
    await z(900);
    await T.act('talk');
    await T.until('__on===1', 2500);
    await z(900);
  };
  await T.ev('G.pause(true)');
  await shut('the door');
  T.ok('nothing kept, the first row', (await stage()) === 'play' && (await names()) === '');
  await T.ev('G.pause(false)');
  await again();
  await hold('grown');
  await shut('the panel of the grown-ups');
  await z(500);
  await T.act('close');
  await again();
  await T.act('camera');
  await shut('a photo card');
  await z(900);
  const g = await T.ev(`(()=>{const r=document.querySelector('[data-k="done"]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
  await T.tap(...g);
  await z(700);
  if (await T.has('talk')) {
    await again();
    await T.turn();
    await z(700);
    T.ok('turned: it listens on, and the sign is still seen: ' + (await stage()), (await mics()) === 1 && (await T.has('mic-live')));
    await T.pic('turned');
    if (await T.has('rec-stop')) await T.act('rec-stop');
    await T.turn();
    await z(1200);
    if (await T.has('stop')) await T.act('stop');
    await again();
    await T.ev('lose()');
    await shut('graphics lost');
    await T.until('G.debug().ready===true', 15000);
    await again();
  } else T.ok('the card can be closed', false);
  await T.ev(`Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));0`);
  await shut('the background');
  await T.ev(`delete document.hidden;0`);
  T.ok('afterwards the first row', await T.until('G.kit.stage==="play"', 5000));
  await again();
  await T.ev('G.stop()');
  await shut('the world is left');
  T.ok('nothing is left behind', (await names()) === '');
  process.exit((await T.end()) ? 1 : 0);
}
await T.clean();
process.exit((await T.end()) ? 1 : 0);
