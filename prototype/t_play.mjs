// The child's own play from the story to the premiere, with real touches. node t_play.mjs <size>
import { open } from './kit_test.mjs';
const [size = '834x1194'] = process.argv.slice(2),
  T = await open({ world: 'dress', size, hash: 'en', name: 'play' }),
  { z } = T,
  line = (p, n = 5) => {
    const c = [];
    for (let i = 1; i < p.length; i++) for (let k = 0; k < n; k++) c.push([0, 1].map((d) => p[i - 1][d] + ((p[i][d] - p[i - 1][d]) * k) / n));
    return [...c, p[p.length - 1]];
  },
  stage = () => T.ev('G.kit.stage'),
  where = (i, k = 'child') => T.ev(`(()=>{const t=G.kit.things.filter(t=>t.kind==='${k}')[${i}];const p=G.kit.body(t).root.position,q=G.kit.px(p.clone().setY(p.y+${k === 'child' ? 0.6 : 0.3}));const f=innerWidth/G.kit.W;return {x:q[0]*f,y:q[1]*f,wx:p.x,wz:p.z,home:t.data.home||null,at:[t.x,t.z]}})()`),
  play = () => T.ev(`(()=>{const p=(G.kit.state.plays||[])[0];return p?{n:G.kit.state.plays.length,len:p.scenes.map(s=>s.len),tr:p.scenes.map(s=>(s.tr||[]).length),pic:!!p.pic,bytes:JSON.stringify(p).length}:null})()`),
  sweep = async (a, b, ms = 40, n = 20) => T.drag(Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]), ms);
const [W] = size.split('x').map(Number);
await z(900);
await T.act('kid-c');
await z(300);
if (await T.has('back')) await T.act('back');
if (await T.has('close-tray')) await T.act('close-tray');
if (await T.has('chosen')) await T.act('chosen');
const home = (await where(0)).at;
await T.act('plays');
await z(300);
await T.pic('stories');
await T.act('story-rescue');
await z(1500);
T.ok('three scenes wait behind the curtain: ' + (await stage()), (await stage()) === 'studio' && (await T.has('scene-2')) && !(await T.has('premiere')));
await T.pic('studio');
await T.act('scene-1');
await T.until(async () => (await T.ev('G.kit.place.now')) === 'city', 9000);
await z(1500);
T.ok('on the roofs', (await stage()) === 'scene' && (await T.has('rec')));
await T.act('wish');
await z(600);
T.ok('it asks for a drawing', (await stage()) === 'draw');
await T.draw(line([[-0.75, -0.35], [-0.4, -0.1], [-0.7, 0.5], [-0.2, 0.25], [0.05, 0.65], [0.2, 0.25], [0.65, 0.25], [0.7, 0], [0.35, -0.05], [0.3, -0.45], [-0.1, -0.6], [-0.5, -0.5], [-0.75, -0.35]]));
await T.act('ready');
await z(500);
await T.act('col-3');
await T.act('fill');
await z(200);
await T.act('done');
await z(2200);
T.ok('back in the scene, the dragon flies: ' + (await stage()), (await stage()) === 'scene' && (await T.ev(`G.kit.things.find(t=>t.kind==='piece').data.move`)) === 'fly');
await T.pic('scene');
await T.act('rec');
await z(500);
T.ok('it is being played', (await stage()) === 'rec');
let a = await where(0);
const x0 = a.wx;
await sweep([a.x, a.y], [a.x + W * 0.28, a.y + 10]);
await z(700);
a = await where(0);
T.ok(`the child goes after the finger: ${x0.toFixed(2)} -> ${a.wx.toFixed(2)}`, a.wx > x0 + 0.15);
let d = await where(0, 'piece');
await sweep([d.x, d.y], [d.x + W * 0.2, d.y - 60]);
await T.pic('playing');
a = await where(0);
await T.tap(a.x, a.y);
await z(1500);
const end = await where(0);
await T.act('rec-stop');
await z(1600);
const P = await play();
T.ok('the scene is kept: ' + JSON.stringify(P), P.len[1] > 2 && P.tr[1] >= 6 && P.pic && P.bytes < 60000);
T.ok('back behind the curtain, now with a premiere', (await stage()) === 'studio' && (await T.has('premiere')));
await T.pic('kept');
await T.act('premiere');
await z(2500);
T.ok('premiere', (await stage()) === 'premiere');
await T.until(async () => (await T.ev('G.kit.place.open')) > 0.8, 6000);
await z(1800);
await T.pic('premiere1');
let far = -9;
for (let i = 0; i < 24 && (await T.ev('G.kit.place.open')) > 0.6; i++) {
  far = Math.max(far, (await where(0)).wx);
  await z(250);
}
T.ok(`the child walks the same way again: ${end.wx.toFixed(2)} and ${far.toFixed(2)}`, Math.abs(end.wx - far) < 0.3);
await z(2600);
await T.pic('bow');
await T.act('stop');
await z(500);
await T.act('stop');
await z(700);
const h = await where(0);
T.ok('everybody is home again: ' + JSON.stringify([home, h.at]), (await stage()) === 'play' && Math.abs(h.wx - home[0]) < 0.05 && !h.home);
await T.act('plays');
await z(400);
await T.pic('shelf');
const id = await T.ev(`G.kit.state.plays[0].id`);
await T.act('play-' + id);
await z(500);
await T.act('bin-play');
await z(600);
T.ok('thrown away, and it can be brought back', (await play()) === null && (await T.has('play-back')));
await T.act('play-back');
await z(400);
T.ok('brought back', (await play()).len[1] > 2);
await T.clean();
await T.end();
process.exit(0);
