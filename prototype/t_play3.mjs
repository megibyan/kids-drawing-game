// The own play with the voice of the child (Chrome's test microphone). node t_play3.mjs <size>
import { open } from './kit_test.mjs';
const [size = '402x874'] = process.argv.slice(2),
  T = await open({ world: 'dress', size, hash: 'en', name: 'play3', flags: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }),
  { z } = T,
  s0 = () => T.ev('(({voice,len})=>({voice,len}))(G.kit.state.plays[0].scenes[0])');
await z(900);
await T.act('kid-c');
await z(300);
if (await T.has('back')) await T.act('back');
await T.ev(`(()=>{const k=G.kit;k.choose(null);k.tray(null);k.say();
  window.__on=0;const g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async(c)=>{const s=await g(c);__on++;s.getTracks().forEach(t=>{const f=t.stop.bind(t);t.stop=()=>{if(t.readyState==='live')__on--;f()}});return s}})()`);
T.ok('allowed by the grown-up', await T.ev('TreeLab.voice.voiceSwitch(true)'));
await T.act('plays');
await T.act('story-ball');
await z(600);
await T.act('scene-0');
await z(1500);
await T.act('rec');
await z(2600);
await T.act('rec-stop');
await z(1500);
T.ok('it is shown at once with the voice: ' + (await T.ev('G.kit.stage')), (await T.ev('G.kit.stage')) === 'heard');
T.ok('the voice is kept with the scene: ' + JSON.stringify(await s0()), (await s0()).voice.length > 5);
await T.act('good');
await z(400);
T.ok('the microphone is closed: ' + (await T.ev('__on')), (await T.ev('__on')) === 0);
await T.act('scene-0');
await z(900);
await T.act('rec');
await z(30);
await T.ev(`document.querySelector('[data-act="rec-stop"]').dispatchEvent(new MouseEvent('click',{bubbles:true,detail:0}))`);
await z(3200);
T.ok('stopped at once: the microphone is closed too: ' + (await T.ev('__on')), (await T.ev('__on')) === 0);
T.ok('and the scene from before is still there', (await s0()).len > 2 && (await s0()).voice.length > 5);
await T.act('premiere');
await z(4000);
T.ok('premiere', (await T.ev('G.kit.stage')) === 'premiere');
await T.act('stop');
await z(500);
// the door in the middle of a recording: it ends well, and nothing goes on behind it
await T.act('scene-1');
await z(1500);
await T.act('rec');
await z(1500);
await T.ev('G.pause?G.pause(true):0');
await z(1500);
T.ok('the door: the scene is kept, the microphone closed: ' + (await T.ev('[G.kit.stage,__on,G.kit.state.plays[0].scenes[1].len]')), (await T.ev('__on')) === 0 && (await T.ev('G.kit.stage')) === 'studio' && (await T.ev('G.kit.state.plays[0].scenes[1].len')) > 1);
await T.ev('G.pause(false)');
// leaving the world in the middle: the new take is thrown away, the old one stays
const names = () => T.ev(`new Promise(r=>{const o=indexedDB.open('voices',1);o.onsuccess=()=>{const q=o.result.transaction('v').objectStore('v').getAllKeys();q.onsuccess=()=>{o.result.close();r(q.result.sort().join())}}})`);
const before = await names();
await T.act('scene-1');
await z(1200);
await T.act('rec');
await z(1500);
await T.ev('G.stop()');
await z(1200);
T.ok('left while recording: microphone closed, takes as before: ' + before, (await T.ev('__on')) === 0 && (await names()) === before && before.split(',').length === 2);
await T.end();
process.exit(0);
