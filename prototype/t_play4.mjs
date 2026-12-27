// Finding and understanding the voice, as a child and a grown-up who have never seen it. A pretended microphone "speaks" syllables.
// The flag for the sandbox lets the test browser read the sound file.
// node t_play4.mjs <walk|dub|ways|no> <size>          WAV=file.wav speaks something else
import { writeFileSync, mkdirSync } from 'node:fs';
import { open } from './kit_test.mjs';
const [what = 'walk', size = '402x874'] = process.argv.slice(2);
mkdirSync('out', { recursive: true });
let wav = process.env.WAV;
if (!wav) {
  // 6 s of syllables with rests between the words, over a quiet room
  const R = 16000,
    n = R * 6,
    b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0), b.writeUInt32LE(36 + n * 2, 4), b.write('WAVEfmt ', 8), b.writeUInt32LE(16, 16), b.writeUInt16LE(1, 20), b.writeUInt16LE(1, 22);
  b.writeUInt32LE(R, 24), b.writeUInt32LE(R * 2, 28), b.writeUInt16LE(2, 32), b.writeUInt16LE(16, 34), b.write('data', 36), b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const t = i / R,
      word = t % 1.5 < 1 ? Math.max(0, Math.sin(t * Math.PI * 2 * 3.5)) : 0;
    b.writeInt16LE((Math.random() - 0.5) * 120 + word * 9000 * (Math.sin(t * 1700) + 0.4 * Math.sin(t * 5100)), 44 + i * 2);
  }
  wav = `${process.cwd()}/out/syllables.wav`;
  writeFileSync(wav, b);
}
const T = await open({
    world: 'dress',
    size,
    hash: 'de',
    name: 'play4' + what,
    flags: ['--use-fake-device-for-media-stream', '--disable-features=AudioServiceSandbox', `--use-file-for-fake-audio-capture=${wav}`, what === 'no' ? '--deny-permission-prompts' : '--use-fake-ui-for-media-stream'],
  }),
  { z } = T,
  stage = () => T.ev('G.kit.stage'),
  s0 = (i = 0) => T.ev(`(({voice,len,vat,vl,tr})=>({voice,len,vat,vl,tr:tr&&tr.length}))(G.kit.state.plays[0].scenes[${i}])`),
  mics = () => T.ev('__on'),
  names = () => T.ev(`new Promise(r=>{const o=indexedDB.open('voices',1);o.onupgradeneeded=()=>o.result.createObjectStore('v');o.onsuccess=()=>{const q=o.result.transaction('v').objectStore('v').getAllKeys();q.onsuccess=()=>{o.result.close();r(q.result.sort().join())}}})`),
  hold = async (id) => {
    await z(900); // a new button rests
    const g = await T.rect(id);
    await T.s('Input.dispatchMouseEvent', { type: 'mousePressed', x: g[0], y: g[1], button: 'left', buttons: 1, clickCount: 1 });
    await z(1700);
    await T.s('Input.dispatchMouseEvent', { type: 'mouseReleased', x: g[0], y: g[1], button: 'left', clickCount: 1 });
  },
  mouth = (k = 'child') => T.ev(`(()=>{const t=G.kit.things.find(t=>t.kind==='${k}'),b=G.kit.body(t);return b.fig?b.fig.body.face.uMouth.value.x:0})()`),
  size9 = () => T.ev(`(()=>{const e=document.querySelector('[data-mouthpiece]');return e?+/scale\\(([\\d.]+)/.exec(e.getAttribute('transform')||'scale(0)')[1]:0})()`),
  /** the smallest and the largest value while ms go by; a picture at a large one */
  range = async (f, ms, shot) => {
    let a = 9,
      b = -9,
      done = false;
    for (const e = Date.now() + ms; Date.now() < e; await z(35)) {
      const v = await f();
      a = Math.min(a, v);
      b = Math.max(b, v);
      if (shot && !done && v > shot[1]) {
        done = true;
        await T.pic(shot[0]);
      }
    }
    return [a, b];
  };
await T.ev(`(()=>{window.__on=0;window.__asks=0;const g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async(c)=>{__asks++;const s=await g(c);__on++;s.getTracks().forEach(t=>{const f=t.stop.bind(t);t.stop=()=>{if(t.readyState==='live')__on--;f()}});return s}})()`);
await z(900);
await T.act('kid-c');
await z(300);
if (await T.has('back')) await T.act('back');
await T.ev(`(()=>{const k=G.kit;k.choose(null);k.tray(null);k.say()})()`);
if (what !== 'dub')
  await T.ev(`(()=>{const k=G.kit,l=Array.from({length:40},(_,i)=>[Math.cos(i/39*6.283)*.6,Math.sin(i/39*6.283)*.5]);k.add('piece',{art:k.artFrom([l],{tidy:.5}),data:{face:1,move:'walk'}})})()`);
await T.act('plays');
await T.act('story-ball');
await z(600);
await T.act('scene-0');
await z(2300);
T.ok('a microphone beside the red button, not crossed, nobody asked yet', (await T.has('mic')) && !(await T.ev(`document.querySelector('[data-act="mic"]').innerHTML.includes('M9 9l30 30')`)) && (await T.ev('__asks')) === 0);
if (what === 'walk') await T.pic('off');
await T.act('mic');
await z(400);
T.ok('it brings the card for grown-ups', await T.has('voice-yes'));
if (what === 'walk') {
  await T.pic('card');
  await T.act('voice-yes');
  await z(500);
  T.ok('a short tap is not enough', (await T.has('voice-yes')) && (await T.ev('__asks')) === 0);
}
await hold('voice-yes');
await z(700);
if (what === 'no') {
  T.ok('refused by the device: the card says where to change it', (await T.has('voice-no')) && (await T.ev(`document.querySelector('.card b').textContent.includes('nicht erlaubt')`)));
  await T.ev(`document.querySelector('.card b').scrollIntoView()`);
  await T.pic('refused');
  await T.act('voice-no');
  await z(300);
  await T.act('rec');
  await z(1600);
  T.ok('it plays without a microphone, and shows none', !(await T.has('mic-live')) && (await stage()) === 'rec');
  await T.act('rec-stop');
  await z(700);
  T.ok('the scene is kept', (await stage()) === 'studio' && (await s0()).len > 1);
  await T.clean();
  process.exit((await T.end()) ? 1 : 0);
}
T.ok('allowed: the card is gone, the microphone is on, nothing is recorded yet', !(await T.has('voice-yes')) && (await T.ev('TreeLab.voice.voiceReady()')) && (await mics()) === 0);
if (what === 'walk') {
  await T.pic('on');
  await T.act('mic');
  await z(300);
  T.ok('a tap switches it off', !(await T.ev('TreeLab.voice.voiceReady()')) && (await T.ev('TreeLab.voice.voiceOn()')));
  await T.act('mic');
  await z(300);
  T.ok('and on again, without the card', (await T.ev('TreeLab.voice.voiceReady()')) && !(await T.has('voice-yes')));
}
await T.act('rec');
await z(500);
T.ok('it records and shows it', (await T.has('mic-live')) && (await mics()) === 1);
let r = await range(size9, 2600, what === 'walk' && ['speaking', 0.95]);
T.ok('the microphone moves with the loudness: ' + r, r[1] - r[0] > 0.1);
r = await range(mouth, 1500);
T.ok('the mouth of the doll too, while the child speaks: ' + r, r[1] > 0.4 && r[0] < 0.2);
if (what === 'ways') {
  // every way out ends the microphone and shows nothing that sounds behind something else
  await T.ev('G.pause(true)');
  await z(700);
  T.ok('the door: microphone closed, back behind the curtain', (await mics()) === 0 && (await stage()) === 'studio');
  await T.ev('G.pause(false)');
  await z(300);
  T.ok('the voice is in the scene', !!(await s0()).voice);
  await T.act('scene-1');
  await z(1200);
  await T.act('rec');
  await z(1500);
  await hold('grown');
  await z(900);
  T.ok('the panel of the grown-ups: microphone closed: ' + (await mics()) + (await stage()), (await mics()) === 0 && (await stage()) === 'studio');
  await T.act('close');
  await z(400);
  await T.act('scene-1');
  await z(1200);
  await T.act('rec');
  await z(1500);
  await T.turn();
  await z(900);
  T.ok('turned: microphone closed: ' + (await stage()), (await mics()) === 0 && (await stage()) !== 'rec');
  await T.turn();
  await z(900);
  if (await T.has('good')) await T.act('good');
  await z(300);
  await T.act('scene-1');
  await z(1200);
  await T.act('rec');
  await z(1500);
  await T.ev('lose()');
  await z(3500);
  T.ok('graphics lost: microphone closed: ' + (await stage()), (await mics()) === 0 && (await stage()) !== 'rec');
  await T.until('G.debug().ready===true', 15000);
  if (await T.has('good')) await T.act('good');
  await z(300);
  await T.act('scene-1');
  await z(1200);
  await T.act('rec');
  await z(1300);
  await T.ev(`dispatchEvent(new Event('pagehide'));0`); // what a call or leaving the game does: the recording is thrown away
  await z(1300);
  T.ok('the recording ended by itself: the sign is crossed', (await mics()) === 0 && (await T.has('mic-live')) && !(await T.ev(`!!document.querySelector('[data-mouthpiece]')`)));
  await T.act('rec-stop');
  await z(900);
  T.ok('the scene goes on without it: ' + (await stage()), (await stage()) === 'studio');
  await T.act('scene-0');
  await z(1200);
  await T.act('look');
  await z(900);
  await T.act('dub');
  await z(1500);
  T.ok('speaking anew: it records', (await mics()) === 1);
  const old = (await s0()).voice;
  await T.ev('G.stop()');
  await z(1200);
  T.ok('left the world: closed, the voice from before is still there', (await mics()) === 0 && (await names()).includes(old));
  process.exit((await T.end()) ? 1 : 0);
}
if (what === 'walk') {
  // the friend is led: now the friend speaks
  const f = await T.ev(`(()=>{const t=G.kit.things.find(t=>t.kind==='piece'),b=G.kit.body(t),p=b.root.position,q=G.kit.px(p.clone().setY(p.y+.35)),f=innerWidth/G.kit.W;return [q[0]*f,q[1]*f]})()`);
  await T.drag(Array.from({ length: 12 }, (_, i) => [f[0] - i * 7, f[1] + i * 2]), 30);
  const talks = () => T.ev(`(()=>{let v=0;G.kit.body(G.kit.things.find(t=>t.kind==='piece')).root.traverse(o=>{if(o.isGroup&&o.children.length===2&&o.visible&&o.children[0].scale.z===.3)v=o.scale.y/o.scale.x});return v})()`);
  r = await range(talks, 2200, ['friend', 0.6]);
  T.ok('the friend that is led speaks: ' + r, r[1] > 0.5);
}
await T.act('rec-stop');
await z(300);
T.ok('the microphone is closed at once', (await mics()) === 0);
T.ok('the scene is shown at once: ' + (await stage()), (await stage()) === 'heard');
r = await range(mouth, 3600, what === 'walk' && ['heard', 0.8]);
const a = await s0();
T.ok('the doll speaks with the voice: ' + r + ' ' + JSON.stringify(a), r[1] > 0.4 && !!a.voice && a.vl > 2);
await T.act('dub');
await z(700);
T.ok('one tap says it again: it records and shows it', (await T.has('mic-live')) && (await mics()) === 1 && (await stage()) === 'rec');
r = await range(size9, 1200, what === 'walk' && ['dub', 0.95]);
T.ok('it ends by itself after the last word, or with the red button', (await T.until(async () => (await stage()) === 'heard', 2500)) || (await T.act('rec-stop'), true));
await z(900);
const b = await s0();
T.ok('a new voice, the same play: ' + JSON.stringify(b), b.voice !== a.voice && b.len === a.len && b.tr === a.tr && (await mics()) === 0);
T.ok('the old voice is gone: ' + (await names()), (await names()) === b.voice);
await T.act('dub');
await z(420);
await T.act('rec-stop');
await z(900);
T.ok('stopped by accident: the voice from before stays', (await s0()).voice === b.voice && (await stage()) === 'heard' && (await mics()) === 0);
await T.act('good');
await z(700);
if (what === 'walk') await T.pic('studio');
await T.act('premiere');
await T.until('G.kit.place.open>.8', 8000);
r = await range(mouth, 3500, what === 'walk' && ['premiere', 0.7]);
T.ok('premiere: the mouth moves with the voice: ' + r, r[1] > 0.4);
await T.act('sound');
await z(500);
r = await range(mouth, 600);
T.ok('sound off: silent, the mouth rests: ' + r, r[1] < 0.2);
await T.act('stop');
await z(500);
await T.act('bin-play');
await z(700);
T.ok('thrown away it can still come back', (await names()) === b.voice);
await T.act('story-own');
await z(600);
await T.act('bin-play');
await z(900);
T.ok('and is deleted with the next one: ' + (await names()), (await names()) === '');
const text = await T.ev('JSON.stringify(Object.entries(localStorage).filter(([k])=>k.startsWith("world")))');
T.ok('the save has no sound in it', !/audio\/|data:audio/.test(text));
await T.clean();
process.exit((await T.end()) ? 1 : 0);
