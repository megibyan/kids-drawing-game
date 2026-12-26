import { open, OUTLINE } from './kit_test.mjs';
const T = await open({ world: 'kitdemo', name: 'extra', size: process.argv[2] || '402x874' }), z = T.z;
await T.make('plant'); await T.make('stone'); await z(900);
await T.act('camera'); T.ok('card opens', await T.until(async () => (await T.d()).over, 4000)); await z(900); await T.pic('card'); console.log('  card buttons', await T.ev(`[...document.querySelectorAll('button')].filter(b=>b.offsetWidth).map(b=>b.dataset.act||b.dataset.a||b.getAttribute('aria-label')).slice(-14).join()`));
await T.reopen(); T.ok('reopen during a card: things there', (await T.d()).things.length === 2);
// two fingers: the second changes the size, neither throws anything away
let d = await T.d(), t = d.things[0]; await T.tap(t.x, t.y); await z(300); if ((await T.d()).stage !== 'chosen') await T.tap(t.x, t.y); d = await T.d(); t = d.things.find((q) => q.id === d.chosen);
const P = (type, id, x, y) => T.ev(`(()=>{const c=document.elementFromPoint(${x},${y});c.dispatchEvent(new PointerEvent('${type}',{pointerId:${id},clientX:${x},clientY:${y},bubbles:true,cancelable:true}))})();0`);
await P('pointerdown', 11, t.x, t.y); await P('pointerdown', 12, t.x + 40, t.y + 20); await P('pointermove', 12, t.x + 70, t.y + 60); await z(100); const s1 = (await T.d()).things.find((q) => q.id === t.id).s; T.ok(`pinch ${t.s} -> ${s1}`, s1 > t.s); await P('pointerup', 12, t.x + 70, t.y + 60); await P('pointerup', 11, t.x, t.y); await z(200);
d = await T.d(); T.ok('still there', d.things.length === 2); await T.act('chosen');
// a cancelled drag comes home
d = await T.d(); t = d.things[1]; await P('pointerdown', 13, t.x, t.y); await P('pointermove', 13, t.x - 30, t.y); await P('pointermove', 13, t.x - 90, t.y); await z(200); await P('pointercancel', 13, t.x - 90, t.y); await z(300); const u = (await T.d()).things[1]; T.ok('cancelled drag returns it', Math.hypot(u.at[0] - t.at[0], u.at[1] - t.at[1]) < .02);
// clear, and bring back
const g = await T.rect('grown'), hold = async () => { await T.s('Input.dispatchMouseEvent', { type: 'mousePressed', x: g[0], y: g[1], button: 'left', buttons: 1, clickCount: 1 }); await z(1500); await T.s('Input.dispatchMouseEvent', { type: 'mouseReleased', x: g[0], y: g[1], button: 'left', clickCount: 1 }); };
await hold(); await T.act('wipe'); T.ok('one tap clears nothing', (await T.d()).things.length === 2); await T.act('wipe'); await z(300); d = await T.d(); T.ok('cleared, paper is open: ' + d.stage, d.things.length === 0 && d.stage === 'draw');
await T.make('stone'); await z(500); const g2 = await T.rect('grown'); g[0] = g2[0]; g[1] = g2[1]; await hold(); await T.act('unwipe'); T.ok('brought back', await T.until(async () => (await T.d()).things.length === 2, 4000));
// the memory of the device is full
await T.ev(`window.SP=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new DOMException('full','QuotaExceededError')};0`); await T.make('stone'); await z(1500); d = await T.d(); T.ok('goes on with full memory', d.things.length === 3); await T.ev(`Storage.prototype.setItem=SP;0`);
// many things: size of the save and work per picture
await T.ev(`(()=>{const a=G.kit.things[0].art;for(let i=0;i<30&&!G.kit.full;i++)G.kit.add('plant',{art:{...a},s:.6});})();0`); await T.ev('G.kit.save(0);0'); await z(2500); d = await T.d(); T.ok(`${d.things.length} things: ${d.bytes} bytes, ${d.calls} calls, ${d.triangles} triangles`, d.bytes < 1.5e6 && d.calls < 150 && d.triangles < 250000); await T.pic('many');
await T.ev(`G.kit.begin({kind:'plant'});0`); T.ok('a full place says so and opens no paper', (await T.d()).stage === 'play');
// a damaged save
await T.ev(`G.stop();localStorage.setItem('world-kitdemo-v1','{"things":[{"kind":"plant"');0`); await T.s('Page.reload'); await z(400); T.ok('damaged save: still starts', await T.up()); await T.make('plant'); T.ok('and plays', (await T.d()).things.length === 1); d = await T.d(); T.ok('kept aside', await T.ev(`!!localStorage.getItem('world-kitdemo-v1-bad')`)); console.log('  ills', d.ills);
await T.s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); await T.reopen(); await T.make('plant'); T.ok('reduced motion: made', (await T.d()).things.length === 2); T.ok('page errors ' + JSON.stringify((await T.errors()).page.filter((e) => !/SyntaxError|unreadable/.test(e))), !(await T.errors()).page.length); await T.end(); process.exit(0);
