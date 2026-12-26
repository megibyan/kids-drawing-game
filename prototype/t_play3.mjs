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
T.ok('the voice is kept with the scene: ' + JSON.stringify(await s0()), (await s0()).voice === 1);
T.ok('the microphone is closed: ' + (await T.ev('__on')), (await T.ev('__on')) === 0);
await T.act('scene-0');
await z(900);
await T.act('rec');
await z(30);
await T.ev(`document.querySelector('[data-act="rec-stop"]').dispatchEvent(new MouseEvent('click',{bubbles:true,detail:0}))`);
await z(3200);
T.ok('stopped at once: the microphone is closed too: ' + (await T.ev('__on')), (await T.ev('__on')) === 0);
await T.act('premiere');
await z(4000);
T.ok('premiere', (await T.ev('G.kit.stage')) === 'premiere');
await T.clean();
await T.end();
process.exit(0);
