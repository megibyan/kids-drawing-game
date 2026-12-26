// Recording the child's voice (voice.js) in the browser, with the pretended microphone of Chrome. ./build-world.sh dress && node t_voice.mjs [size] [no]
// `no`: the grown-up refuses the permission. The app's own way (ios/App/Voice.swift) needs the simulator.
import { open } from './kit_test.mjs';
import { packSave } from './sync.js';
const [size = '402x874', no] = process.argv.slice(2),
  z = (ms) => new Promise((r) => setTimeout(r, ms));
const T = await open({ world: 'dress', size, name: 'voice' + (no || ''), hash: 'de', flags: ['--use-fake-device-for-media-stream', no ? '--deny-permission-prompts' : '--use-fake-ui-for-media-stream'] });
// counts every question for the microphone, and how many are still open
const spy = `(()=>{const M=navigator.mediaDevices,g=M.getUserMedia.bind(M);window.mics=[];window.asks=0;M.getUserMedia=async(o)=>{window.asks++;const s=await g(o);window.mics.push(...s.getTracks());return s}})()`,
  live = () => T.ev(`mics.filter(t=>t.readyState==='live').length`),
  V = (s) => T.ev(`TreeLab.voice.${s}`),
  keys = () => T.ev(`new Promise(r=>{const o=indexedDB.open('voices',1);o.onupgradeneeded=()=>o.result.createObjectStore('v');o.onsuccess=()=>{const q=o.result.transaction('v').objectStore('v').getAllKeys();q.onsuccess=()=>{o.result.close();r(q.result.join())}}})`);
const panel = async () => {
  const g = await T.rect('grown');
  await T.s('Input.dispatchMouseEvent', { type: 'mousePressed', x: g[0], y: g[1], button: 'left', buttons: 1, clickCount: 1 });
  await z(1500);
  await T.s('Input.dispatchMouseEvent', { type: 'mouseReleased', x: g[0], y: g[1], button: 'left', clickCount: 1 });
  T.ok('the panel has the switch', await T.until(`!!document.querySelector('[data-voice]')`, 4000));
};
const flip = async () => {
  const p = await T.ev(`(()=>{const e=document.querySelector('[data-voice]');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
  await T.finger([p]);
  await z(900);
};
const shown = () => T.ev(`document.querySelector('[data-voice]').checked`);
await T.s('Page.addScriptToEvaluateOnNewDocument', { source: spy });
await T.ev(spy);
await z(500);
T.ok('off at the start', !(await V('voiceOn()')));
T.ok('off: nothing records, plays or stops', !(await V(`voiceRecord('p1-1')`)) && !(await V(`voicePlay('p1-1')`)) && (await V('voiceStop()')) === 0);
await V(`voiceKeep(['x'])`);
await V('voiceHush()');
T.ok('no question for the microphone, no database before the switch', (await T.ev('asks')) === 0 && !(await T.ev('indexedDB.databases().then(d=>d.length)')));
await panel();
T.ok('the switch is off', !(await shown()));
await flip();
if (no) {
  T.ok('refused: the switch goes back, voice stays off', !(await shown()) && !(await V('voiceOn()')) && (await T.ev('asks')) === 1);
  T.ok('refused: the grown-up reads why', await T.ev(`document.querySelector('.card').textContent.includes('Mikrofon ist nicht erlaubt')`));
  await T.pic('refused');
  T.ok('refused: the child goes on without voice', !(await V(`voiceRecord('p1-1')`)) && (await V('voiceStop()')) === 0);
} else {
  T.ok('switched on, the microphone rests', (await shown()) && (await V('voiceOn()')) && (await live()) === 0);
  await T.pic('panel');
  await T.act('close');
  T.ok('it records', await V(`voiceRecord('p1-1')`));
  T.ok('the microphone is open, nothing plays meanwhile', (await live()) === 1 && !(await V(`voicePlay('p1-1')`)));
  await z(2000);
  const s = await V('voiceStop()');
  T.ok(`about 2 s: ${s.toFixed(2)}`, s > 1.8 && s < 3 && (await live()) === 0);
  T.ok('a second stop: nothing', (await V('voiceStop()')) === 0);
  T.ok('it plays, also from the middle; past the end, unknown and odd names do not', (await V(`voicePlay('p1-1')`)) && (await V(`voicePlay('p1-1', 1)`)) && !(await V(`voicePlay('p1-1', 9)`)) && !(await V(`voicePlay('p9-9')`)) && !(await V(`voicePlay('../x')`)) && !(await V('voicePlay()')));
  await V('voiceHush()');
  const size9 = () => T.ev(`new Promise(r=>{const o=indexedDB.open('voices',1);o.onsuccess=()=>{const q=o.result.transaction('v').objectStore('v').get('p1-1');q.onsuccess=()=>{o.result.close();r(q.result.size)}}})`),
    b = await size9();
  T.ok(`small: ${b} bytes`, b > 500 && b < 20000);
  await V(`voiceRecord('p1-1')`);
  await z(600);
  await T.ev(`dispatchEvent(new Event('pagehide'));0`);
  T.ok('leaving throws the new one away, the older one stays', (await V('voiceStop()')) === 0 && (await live()) === 0 && (await size9()) === b);
  await V(`voiceRecord('p1-2')`);
  await z(700);
  T.ok('the next one starts: the one before was kept', (await V(`voiceRecord('p1-3')`)) && (await keys()) === 'p1-1,p1-2');
  await z(700);
  await V('voiceStop()');
  T.ok('three are there', (await keys()) === 'p1-1,p1-2,p1-3');
  await T.reopen();
  T.ok('after a reload: still on, still there, nobody asked', (await V('voiceOn()')) && (await keys()) === 'p1-1,p1-2,p1-3' && (await T.ev('asks')) === 0);
  await T.tap(5, 400); // a browser lets a page sound only after a touch
  T.ok('and it plays', await V(`voicePlay('p1-2')`));
  await V('voiceKeep()');
  await V(`voiceKeep(['p1-1','p1-3'])`);
  T.ok('keep deletes the others; without a list nothing', await T.until(async () => (await keys()) === 'p1-1,p1-3', 2000));
  await T.make(); // something in the save, so that the look into it means something
  await T.ev(`dispatchEvent(new Event('pagehide'));0`);
  await z(300);
  const text = await T.ev('JSON.stringify(Object.entries(localStorage))');
  T.ok('no sound and no name of a recording in what is saved', text.includes('world-dress') && !/audio\/|data:audio|p1-\d/.test(text));
  const saved = new Map(JSON.parse(text)),
    cloud = packSave((k) => saved.get(k) ?? null, [...saved.keys()], null);
  T.ok('the text for iCloud has the clothes, but neither the switch nor a recording', cloud.includes('world-dress') && saved.has('voice-on') && !/voice-|audio\/|p1-\d/.test(cloud));
  await panel();
  T.ok('nothing to delete is offered while it is on', !(await T.has('voice-forget')));
  await flip();
  T.ok('switched off', !(await shown()) && !(await V('voiceOn()')) && !(await V(`voicePlay('p1-1')`)));
  await T.pic('off');
  await T.ev(`document.querySelector('[data-act=voice-forget]').scrollIntoView({block:'center'})`);
  await T.act('voice-forget');
  T.ok('one touch deletes all, then the offer is gone', (await T.until(async () => (await keys()) === '', 2000)) && !(await T.has('voice-forget')));
  await V('voiceForget()');
}
const e = await T.errors();
T.ok('no error ' + JSON.stringify(e), !e.page.length && !e.ills.length);
process.exit((await T.end()) ? 1 : 0);
