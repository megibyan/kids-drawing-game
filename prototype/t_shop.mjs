// The shop for grown-ups with a pretended App Store (play.html#shop): the locked pictures, the gate, every answer of the store, refunds, China, saves, what is got ready.
// ./build.sh && node t_shop.mjs <size> <part>     parts: gate buy answers rows gear all revoke last tend china none pics     LANG9=de|fr|it|es|ru|zh for pictures
import { open } from './kit_test.mjs';
const [size = '402x874', part = 'gate'] = process.argv.slice(2),
  [W, H] = size.split('x').map(Number),
  L = process.env.LANG9 || 'en',
  z = (ms) => new Promise((r) => setTimeout(r, ms)),
  NOTCH = Math.min(W, H) === 375 && Math.max(W, H) === 667 ? (W > H ? '[0,0,0,0]' : '[20,0,0,0]') : W > H ? '[0,59,21,59]' : W < 360 || W >= 600 ? '[20,0,0,0]' : '[59,0,34,0]';
const T = await open({ page: 'play.html', hash: part === 'none' ? 'room' : 'shop', size, name: `shop-${part}-${L}`, wait: false });
const TOUCH = part !== 'gear';
if (TOUCH) await T.s('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
const { ok, ev, until } = T;
/** A fresh device; `sell` is what the App Store says, `keep` what lies on the device. */
async function fresh(sell = {}, keep = {}) {
  await T.s('Page.addScriptToEvaluateOnNewDocument', { source: `window.SHOP_SLOW=${part === 'answers' ? 1200 : 30000};window.LANG_OVERRIDE='${L}';window.NOTCH=()=>${NOTCH};if(sessionStorage.mark!=='${++turn}'){localStorage.clear();sessionStorage.clear();sessionStorage.mark='${turn}';sessionStorage.setItem('sell',${JSON.stringify(JSON.stringify(sell))});for(const [k,v] of Object.entries(${JSON.stringify(keep)}))localStorage.setItem(k,v)}` });
  await ev(`location.href=location.href.replace(/play.html[^#]*/,'play.html?first${turn}')`);
  await z(500);
  ok('the page is there', await until(`!!window.G&&!!G.debug()`, 15000));
}
let turn = 0;
const at = (q) => ev(`(()=>{const b=document.querySelector(${JSON.stringify(q)});if(!b)return null;const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width,r.height]})()`),
  press = (x, y) => (TOUCH ? T.finger([[x, y]]) : T.tap(x, y)),
  hit = async (q) => { const r = await at(q); if (!r) return ok('there is ' + q, false); await press(r[0], r[1]); await z(120); return true; },
  has = (q) => ev(`!!document.querySelector(${JSON.stringify(q)})`),
  text = () => ev(`(document.querySelector('.gs')||{textContent:''}).textContent`),
  sum = () => ev(`(()=>{const m=document.querySelector('.gs .sum span').textContent.match(/\\d+/g).map(Number);return m})()`),
  type = async (n) => { for (const c of String(n)) { await hit(`.gs [data-n="${c}"]`); } await hit('.gs [data-do=solve]'); },
  door = async () => { ok('the door', await until(`!!document.querySelector('.dr')`, 8000)); await z(700); },
  pass = async () => { const [a, b] = await sum(); await type(a * b); await z(60); },
  card = async (w) => { await hit(`[data-world=${w}]`); ok('the card for grown-ups', await until(`!!document.querySelector('.gs[data-view=gate]')`, 2000)); await z(420); },
  gone = () => until(`!document.querySelector('.gs')`, 3000);
/** Everything lies on the glass, clear of the notch, not on one another, big enough and readable. */
const lies = () => ev(`(()=>{const W=innerWidth,H=innerHeight,N=${NOTCH},R=(e)=>e.getBoundingClientRect(),bad=[],mid=document.querySelector('.gs .mid'),l=[...document.querySelectorAll('.gs button,.gs h2,.gs h3,.gs p,.gs b,.gs h4,.gs .pic,.gs .sum')].filter(e=>R(e).width&&e.textContent+e.innerHTML);
  for(const e of l){const r=R(e),n=(e.dataset.do||e.dataset.buy||e.textContent.slice(0,20)||e.className);if(r.left<N[3]-1||r.top<N[0]-1||r.right>W-N[1]+1||r.bottom>H-N[2]+1)bad.push('outside '+n+[r.left|0,r.top|0,r.right|0,r.bottom|0]);if(e.tagName==='BUTTON'&&(Math.min(r.width,r.height)<43.5))bad.push('small '+n+(r.width|0)+'x'+(r.height|0));if(e.scrollWidth>e.clientWidth+1&&!e.matches('.pic'))bad.push('cut '+n)}
  for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){if(l[i].contains(l[j])||l[j].contains(l[i]))continue;const a=R(l[i]),b=R(l[j]);if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)bad.push('on one another '+l[i].textContent.slice(0,14)+'/'+l[j].textContent.slice(0,14))}
  if(mid.scrollHeight>mid.clientHeight+1)bad.push('scrolls by '+(mid.scrollHeight-mid.clientHeight));if(mid.scrollWidth>mid.clientWidth+1)bad.push('too wide');return bad.slice(0,5).join(' | ')})()`);
const fits = async (t) => { const b = await lies(); ok(`${t} fits: ${b || 'fine'}`, !b); };

if (part === 'gate') {
  await fresh(); await door();
  ok('padlocks on three, none on Christmas', (await ev(`[...document.querySelectorAll('.dr .lk')].map(e=>e.parentNode.dataset.world).sort().join()`)) === 'dress,garden,wild');
  ok('the label says so', /grown-ups/.test(await ev(`document.querySelector('[data-world=garden]').getAttribute('aria-label')`)));
  ok('no price and no word of it for the child', !/€|1,99|Unlock/.test(await ev(`document.querySelector('.dr').outerHTML.replace(/src="[^"]*"/g,'')`)));
  await T.pic('door');
  await hit('[data-world=garden]'); ok('the picture wobbles at once', await ev(`document.querySelector('[data-world=garden]').getAnimations().length>0`));
  ok('the card comes', await until(`!!document.querySelector('.gs')`, 1500)); await z(400);
  ok('no price before the gate', !/€|Unlock/.test(await text()));
  ok('what lies below hears nothing', await ev(`document.querySelector('.dr').inert===true`));
  await fits('the gate'); await T.pic('gate');
  await hit('[data-do=leave]'); ok('the arrow leads back to the door', (await gone()) && (await has('.dr')) && (await ev(`!document.querySelector('.dr').inert`)));
  await z(700); ok('no late click below', !(await has('.gs')) && (await has('.dr')));
  await card('wild'); await press(W / 2, H - 3); ok('a tap beside leads back', (await gone()) && (await has('.dr'))); await z(700);
  await card('dress'); const s1 = await sum(); ok(`an adult's sum: ${s1.join(' x ')}`, s1[0] >= 6 && s1[1] >= 12 && s1[0] * s1[1] >= 72);
  await type(7); const s2 = await sum(); ok('wrong: a new sum', s1.join() !== s2.join() && (await until(`/new one/.test(document.querySelector('.gs').textContent)`, 500)) && !(await ev(`document.querySelector('.gs output').textContent`)));
  await hit('[data-n="1"]'); await hit('[data-n="2"]'); await hit('[data-do=rub]'); ok('the last number can be taken back', (await ev(`document.querySelector('.gs output').textContent`)) === '1'); await hit('[data-do=rub]');
  await type(8); await z(100); await type(9); ok('three wrong: it closes', (await gone()) && (await has('.dr'))); ok('nothing was bought', !(await ev(`SELL.get().asked.join()`)).includes('buy'));
  await z(700); await card('dress'); await pass(); ok('right: the page', (await ev(`document.querySelector('.gs').dataset.view`)) === 'page');
  await z(200); await fits('the page'); await T.pic('page');
  await hit('[data-do=leave]'); await gone(); await z(700); await card('dress'); ok('the sum is asked again every time', (await ev(`document.querySelector('.gs').dataset.view`)) === 'gate');
  await T.s('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape' }); ok('Escape closes the card, not the door', (await gone()) && (await has('.dr')));
  await card('dress'); const [a, b] = await sum(); for (const k of [...String(a * b), 'Enter']) await T.s('Input.dispatchKeyEvent', { type: 'keyDown', key: k }); ok('a keyboard works too', (await ev(`document.querySelector('.gs').dataset.view`)) === 'page');
  await hit('[data-do=leave]'); await gone(); await z(600); await hit('[data-world=xmas]'); ok('Christmas opens as always', await until(`G.world==='xmas'&&!document.querySelector('.dr')`, 9000));
}
if (part === 'buy') {
  await fresh({ wait: 500 }); await door(); await card('garden'); await pass();
  ok('the price is asked for', await until(`/1,99/.test(document.querySelector('.gs .buy').textContent)`, 3000));
  ok('its words', /Unlock · 1,99 €/.test(await text()) && /One-time purchase, no subscription/.test(await text()));
  await hit('.gs .buy'); ok('running: it says so and takes no second tap', /One moment/.test(await text()) && (await ev(`document.querySelector('.gs .buy').disabled`))); await fits('running');
  ok('unlocked', await until(`/Unlocked/.test((document.querySelector('.gs .buy')||{textContent:''}).textContent)`, 2500)); await T.pic('joy');
  ok('the garden opens by itself', await until(`G.world==='garden'&&!document.querySelector('.gs')&&!document.querySelector('.dr')`, 9000)); ok('it is ready', await T.until(`G.debug().ready`, 25000));
  ok('one purchase was asked for', (await ev(`SELL.get().asked.filter(a=>a==='buy:garden').length`)) === 1);
  await ev(`location.reload()`); await z(500); ok('after a new start: at once, without waiting', await until(`window.G&&G.world==='garden'`, 9000));
  await until(`G.debug().ready`, 25000); await ev(`G.open()`); await z(700); ok('no padlock on it', (await ev(`[...document.querySelectorAll('.dr .lk')].map(e=>e.parentNode.dataset.world).sort().join()`)) === 'dress,wild');
}
if (part === 'answers') {
  await fresh({ prices: {} }); await door(); await card('wild'); await pass();
  ok('no connection: said calmly, no button to buy', (await until(`!!document.querySelector('[data-offline]')`, 3000)) && !(await has('.gs .buy'))); await fits('offline'); await T.pic('offline');
  await ev(`SELL.set({prices:{garden:{price:'$1.99'},wild:{price:'$1.99'},dress:{price:'$1.99'}},buy:'cancelled'})`); await hit('[data-do=again]'); ok('try again: the price of that store', await until(`/\\$1.99/.test((document.querySelector('.gs .buy')||{textContent:''}).textContent)`, 3000));
  const note = () => ev(`document.querySelector('.gs .note[role=status]').textContent`), buy = async (r) => { await ev(`SELL.set({buy:'${r}'})`); await hit('.gs .buy'); await z(350); };
  await buy('cancelled'); ok('cancelled: back, and it says that nothing has changed', /nothing has changed/.test(await note()) && (await ev(`!document.querySelector('.gs .buy').disabled`)));
  for (const [r, t] of [['failed', /did not work/], ['offline', /cannot be reached/], ['off', /switched off/]]) { await buy(r); ok(r + ': ' + (await note()), t.test(await note()) && (await ev(`!document.querySelector('.gs .buy').disabled`))); await fits(r); }
  await buy('pending'); ok('pending: waiting for approval, not offered twice', /Waiting for approval/.test(await text()) && !(await has('.gs .buy'))); await fits('pending'); await T.pic('pending');
  ok('still locked', await ev(`G.shop.locked('wild')`)); await hit('[data-do=leave]'); await gone(); await z(600);
  await card('wild'); await pass(); await z(200); ok('another visit: the note and the button', /Waiting/.test(await text()) && (await has('.gs .buy'))); await fits('pending, second visit'); await hit('[data-do=leave]'); await gone(); await z(500);
  await ev(`SELL.push({owned:['wild'],pending:[]})`); await z(100); ok('allowed later: the padlock goes, nobody is moved', !(await has('[data-world=wild] .lk')) && (await has('.dr')));
  await card('dress'); await pass(); await z(150); await hit('[data-do=restore]'); await z(300); ok('nothing to restore', /No purchases were found/.test(await note())); await fits('nothing to restore'); await T.pic('nothing');
  await ev(`SELL.set({restore:'cancelled'})`); await hit('[data-do=restore]'); await z(300); ok('restore cancelled: it says so', /nothing has changed/.test(await note())); await fits('cancelled');
  await ev(`SELL.set({restore:['garden']})`); await hit('[data-do=restore]'); await z(300); ok('another one restored: a tick', /are back/.test(await note()) && (await has('[data-row=garden] .ok')));
  await ev(`SELL.set({code:'cancelled'})`); await hit('[data-do=code]'); await z(300); ok('code sheet closed: it says so', /nothing has changed/.test(await note())); await T.pic('cancelled');
  // the App Store says nothing for a long time (here 1.2 s, in the game 30 s)
  await ev(`SELL.set({restore:'nothing',wait:4000})`); await hit('[data-do=restore]'); await z(500); ok('it is asked', (await ev(`document.querySelector('[data-do=restore]').disabled`)));
  ok('no answer for long: said calmly, everything can be used again', (await until(`/taking a while/.test(document.querySelector('.gs .note[role=status]').textContent)`, 3000)) && (await ev(`!document.querySelector('[data-do=restore]').disabled`))); await fits('taking a while');
  await ev(`Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))`); ok('while an answer is open nobody is thrown out', await has('.gs'));
  await z(3500); await ev(`SELL.set({wait:60})`); await ev(`document.dispatchEvent(new Event('visibilitychange'))`); ok('put away with nothing open: the card goes', await gone()); await ev(`delete document.hidden`); await z(500);
  await card('dress'); await pass(); await z(200);
  await ev(`SELL.set({code:['dress']})`); await hit('[data-do=code]'); ok('a code opens the world', await until(`G.world==='dress'&&!document.querySelector('.gs')`, 9000));
}
if (part === 'rows') {
  await fresh(); await door(); await card('garden'); await pass(); await z(200);
  await hit('[data-row=wild] [data-buy]'); await z(300); ok('another one bought: a tick, the card stays', (await has('[data-row=wild] .ok')) && (await has('.gs .buy'))); await fits('with a tick'); await T.pic('tick');
  await hit('[data-row=dress] [data-buy]'); await z(300); await hit('.gs .buy'); ok('all three behind one gate', await until(`G.world==='garden'&&!document.querySelector('.gs')`, 9000));
  ok('nothing is locked any more', await ev(`!['garden','wild','dress'].some(G.shop.locked)`));
}
if (part === 'gear') {
  for (const w of ['xmas', 'garden']) {
    await fresh({ owned: w === 'garden' ? ['garden'] : [] }, { 'world-last': w }); ok(w, await until(`G.world==='${w}'&&(G.debug().ready||G.debug().stage==='draw')`, 25000)); await z(900);
    const g = await at('[data-act=grown]'); await T.s('Input.dispatchMouseEvent', { type: 'mousePressed', x: g[0], y: g[1], button: 'left', buttons: 1, clickCount: 1 }); await z(1700); await T.s('Input.dispatchMouseEvent', { type: 'mouseReleased', x: g[0], y: g[1], button: 'left', clickCount: 1 });
    ok('the part about worlds', await until(`document.querySelectorAll('[data-shop]').length===1`, 3000)); ok('no price there', !/€|1,99/.test(await ev(`document.querySelector('.card').textContent`)));
    await ev(`(()=>{const m=document.querySelector('.card .mid');m.scrollTop+=document.querySelector('[data-shop]').getBoundingClientRect().top-m.getBoundingClientRect().top-20})()`); await z(300); await T.pic('gear-' + w); await hit('[data-shop-open]'); ok('the gate here too', await until(`!!document.querySelector('.gs[data-view=gate]')`, 2000)); await z(400); await fits('gate without a picture'); await T.pic('gate-gear'); await pass(); await z(250);
    ok('three rows, and all together only while none is open', (await ev(`document.querySelectorAll('.gs .row').length`)) === (w === 'xmas' ? 4 : 3) && (await has('[data-row=all]')) === (w === 'xmas')); await fits('page behind the gear'); await T.pic('page-gear');
    await hit('[data-row=wild] [data-buy]'); await z(300); ok('bought, nobody is moved', (await has('[data-row=wild] .ok')) && (await ev(`G.world`)) === w); await hit('[data-do=leave]'); await gone(); ok('the panel is still there', await has('.card [data-shop]'));
  }
}
if (part === 'all') {
  await fresh({}, { 'world-last': 'xmas' }); await until(`G.world==='xmas'&&G.debug().ready`, 25000); await z(600); await ev(`G.manage()`); ok('the card', await until(`!!document.querySelector('.gs')`, 2000)); await z(400); await pass(); await fits('the list'); await T.pic('list');
  await ev(`SELL.set({buy:'pending'})`); await hit('[data-buy=all]'); await z(300); ok('waiting: all three say so, nothing is offered twice', (await ev(`document.querySelectorAll('.gs .row small').length`)) === 3 && !(await has('[data-buy]'))); await fits('all waiting');
  await ev(`SELL.push({owned:['garden','wild','dress'],pending:[]})`); await z(200); ok('allowed: three ticks', (await ev(`document.querySelectorAll('.gs .ok').length`)) === 3);
  await fresh({ code: ['all'] }); await door(); await card('wild'); await pass(); await hit('[data-do=code]'); ok('one code: that world opens', await until(`G.world==='wild'&&!document.querySelector('.gs')`, 9000)); ok('and the others too', await ev(`['garden','wild','dress'].every(w=>!G.shop.locked(w))`));
}
if (part === 'revoke') {
  await fresh({ owned: ['garden', 'dress'] }, { 'world-last': 'garden' }); ok('the garden', await until(`G.world==='garden'&&G.debug().ready`, 25000));
  await ev(`(()=>{const p=Array.from({length:30},(_,i)=>[Math.sin(i/29*6.283)*.5,Math.cos(i/29*6.283)*.5]);G.kit.add('flower',{art:G.kit.artFrom([p],{base:'#ff8fc4'}),x:0,z:0})})()`); await z(1500); await ev(`dispatchEvent(new Event('pagehide'))`);
  const before = await ev(`JSON.parse(localStorage.getItem('world-garden-v1')).things?.length??localStorage.getItem('world-garden-v1').length`); ok('something was made: ' + before, before > 0);
  await ev(`SELL.push({owned:['dress']})`); await z(200); ok('given back while playing: nobody is thrown out', (await ev(`G.world`)) === 'garden');
  await ev(`G.open()`); await z(700); ok('the padlock is there', await has('[data-world=garden] .lk')); await card('garden'); await pass(); await z(200); ok('the card says that nothing is lost', /Everything made here is safe/.test(await text())); await fits('nothing is lost'); await T.pic('safe'); await hit('[data-do=leave]'); await gone(); await z(600);
  await hit('[data-back]'); ok('back leads to Christmas', await until(`G.world==='xmas'`, 9000));
  await z(1500); ok('it does not rest in memory', await ev(`!G.resters.some(r=>r.id==='garden')`)); ok('what was made is kept', (await ev(`JSON.parse(localStorage.getItem('world-garden-v1')).things?.length??localStorage.getItem('world-garden-v1').length`)) === before);
  await ev(`G.go('garden')`); await z(300); ok('no other way in', (await ev(`G.world`)) === 'xmas');
  await ev(`SELL.push({owned:['garden','dress']})`); await ev(`G.go('garden')`); ok('bought again: everything is there', (await until(`G.world==='garden'&&G.debug().ready`, 25000)) && (await ev(`G.kit.things.length`)) === 1);
}
if (part === 'last') {
  await fresh({ owned: [] }, { 'world-last': 'wild', 'world-wild-v1': '{"mine":1}' }); ok('the last world is locked: Christmas', await until(`G.world==='xmas'`, 9000)); await until(`G.debug().ready!==false`, 20000);
  ok('its save is untouched', (await ev(`localStorage.getItem('world-wild-v1')`)) === '{"mine":1}'); ok('no card comes by itself', !(await has('.gs')));
}
if (part === 'tend') {
  await fresh({ owned: ['wild'] }, { 'world-last': 'xmas' }); await until(`G.debug().ready!==false`, 20000);
  ok('the bought one is got ready', await until(`G.resters.some(r=>r.id==='wild')`, 30000)); await until(`G.resters.every(r=>r.whole)`, 40000); await z(6000); ok('the locked ones are not: ' + (await ev(`G.resters.map(r=>r.id).join()`)), (await ev(`G.resters.map(r=>r.id).join()`)) === 'wild');
  await ev(`SELL.push({owned:[]})`); await z(100); ok('given back: its memory too', (await ev(`G.resters.length`)) === 0);
  await ev(`SELL.push({owned:['dress']})`); ok('a new one is got ready without a restart', await until(`G.resters.some(r=>r.id==='dress')`, 30000));
}
if (part === 'china') {
  await fresh({ free: true }); await door(); ok('no padlock', !(await has('.lk'))); await hit('[data-world=garden]'); ok('the garden opens', await until(`G.world==='garden'&&G.debug().ready`, 25000)); await z(900);
  const g = await at('[data-act=grown]'); await press(g[0], g[1]); await T.s('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: g[0], y: g[1], id: 1 }] }); await z(1700); await T.s('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  ok('the panel', await until(`!!document.querySelector('.card')`, 3000)); await z(300); ok('nothing about a shop there', !(await has('[data-shop]'))); await ev(`G.shop.sell(null)`); ok('and no way to it', !(await has('.gs')));
  await fresh({}); await door(); await card('wild'); await ev(`SELL.push({free:true})`); ok('found out late: the card goes, the world opens', await until(`G.world==='wild'&&!document.querySelector('.gs')`, 9000));
}
if (part === 'none') {
  await fresh(); ok('the door', await until(`!!document.querySelector('.dr')`, 8000)); await z(600); ok('no padlock, no shop', !(await has('.lk')) && (await ev(`G.shop===null&&!window.shopChanged`)));
  await hit('[data-world=wild]'); ok('open as ever', await until(`G.world==='wild'`, 9000));
  // the logic alone: an app that never answers, one that fails, nonsense from outside
  const { createShop, makeSum } = await import('./shop.js'); globalThis.window = {}; const real = setTimeout; globalThis.setTimeout = (f, ms) => real(f, ms / 100);
  const mute = createShop({ state: { owned: ['garden', 'nonsense'], pending: 'x' }, ask: () => new Promise(() => {}) }); ok('an app that never answers: no price, the known worlds stay', (await mute.load()) === false && !mute.locked('garden') && mute.locked('wild') && !mute.locked('xmas'));
  const broken = createShop({ state: { owned: ['wild'] }, ask: async () => { throw Error('x'); } }); ok('an app that fails', (await broken.buy('garden')) === 'failed' && !broken.locked('wild')); window.shopChanged(null); window.shopChanged({ owned: 5 }); ok('nonsense changes nothing', !broken.locked('wild')); globalThis.setTimeout = real;
  const all = Array.from({ length: 5000 }, () => makeSum()); ok('sums: 72 to 171, never the same twice', all.every((s) => s.answer === s.a * s.b && s.answer >= 72 && s.answer <= 171) && all.every((s) => makeSum(s.id).id !== s.id) && new Set(all.map((s) => s.id)).size === 32);
}
if (part === 'pics') {
  await fresh({ wait: 0 }); await door(); await T.pic('door'); await card('garden'); await fits('gate'); await T.pic('gate'); await pass(); await z(300); await fits('page'); await T.pic('page');
  await ev(`SELL.set({buy:'pending'})`); await hit('.gs .buy'); await z(300); await fits('pending'); await T.pic('pending');
}
ok('no errors: ' + (await ev(`S.concat(G.lines).join(' | ')`)), !(await ev(`S.length+G.lines.length`)));
process.exit((await T.end()) ? 1 : 0);
