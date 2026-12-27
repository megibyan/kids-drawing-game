// The new languages on the screen: the cakes, a little task, the grown-ups' pages; every question fits. Pictures in out/. node t_words_pics.mjs <fr | it | es | ru | zh | de> <size>
// It looks at lab.bundle.js as it is; PAGE=out/... takes another page.
import { open } from './kit_test.mjs';
const [l = 'fr', size = '402x874'] = process.argv.slice(2),
  z = (ms) => new Promise((r) => setTimeout(r, ms));
globalThis.window = { LANG_OVERRIDE: l === 'zh' ? 'zh-Hans' : l };
globalThis.document = { documentElement: {} };
const { t, tables } = await import('./words.js');
const T = await open({ page: process.env.PAGE || 'play.html', hash: 'learn', size, name: 'words-' + l, wait: false });
const fresh = (more) => T.s('Page.addScriptToEvaluateOnNewDocument', { source: `window.LANG_OVERRIDE='${window.LANG_OVERRIDE}';if(sessionStorage.at!=='${more[0]}'){sessionStorage.at='${more[0]}';localStorage.clear();${more[1]}}` });
/** Text wider than its box or outside the glass. */
const lies = () =>
  T.ev(`(()=>{const bad=[],R=document.querySelector('.ln')||document.querySelector('.card');for(const e of R.querySelectorAll('*')){if(['STYLE','SCRIPT'].includes(e.tagName)||e.closest('[data-tech],[data-raw],svg'))continue;const own=[...e.childNodes].filter(n=>n.nodeType===3&&n.data.trim());if(!own.length||!e.offsetWidth)continue;
    const g=document.createRange();g.selectNodeContents(e);const q=g.getBoundingClientRect(),b=e.getBoundingClientRect(),h=(e.closest('button,.mid,.sheet,.card')||R).getBoundingClientRect(),tall=!e.closest('.mid');if(q.left<h.left-1||q.right>h.right+1||q.left<0||q.right>innerWidth+1||e.scrollWidth>e.clientWidth+1&&e.clientWidth||tall&&(q.top<h.top-1||q.bottom>h.bottom+1||q.bottom>innerHeight+1))bad.push(own[0].data.trim().slice(0,40)+' '+[q.left,q.right,h.left,h.right,q.top,q.bottom,h.top,h.bottom].map(Math.round))}for(const b of document.querySelectorAll('.ln .top .r')){const r=b.getBoundingClientRect(),h=b.closest('.sheet').getBoundingClientRect();if(r.right>h.right-6||r.left<h.left+6)bad.push('button pushed away by '+Math.round(Math.max(r.right-h.right,h.left-r.left)+12)+' px')}return bad.join(' | ')})()`);
const fits = async (n) => { const b = await lies(); T.ok(n + (b ? ' ' + b : ' fits'), !b); };
const hold = async () => {
  const g = await T.ev(`(()=>{const r=document.querySelector('[data-act=grown]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
  await T.s('Input.dispatchMouseEvent', { type: 'mousePressed', x: g[0], y: g[1], button: 'left', buttons: 1, clickCount: 1 });
  await z(1700);
  await T.s('Input.dispatchMouseEvent', { type: 'mouseReleased', x: g[0], y: g[1], button: 'left', clickCount: 1 });
  T.ok('the grown-ups’ page', await T.until(`!!document.querySelector('.card .mid')`, 4000));
  await z(350);
};
const pages = async (n) => {
  await fits(n);
  for (let i = 0; i < 4; i++) {
    await T.pic(n + i);
    if (!(await T.ev(`(()=>{const m=document.querySelector('.card .mid'),y=m.scrollTop;m.scrollTop+=m.clientHeight*.92;return m.scrollTop>y+4})()`))) break;
    await z(200);
  }
};
// the first start
await fresh(['first', '']);
await T.ev(`location.href=location.href.replace('.html','.html?first')`);
await z(900);
T.ok('the cakes', await T.until(`!!document.querySelector('[data-age=b]')`, 12000));
await z(600);
T.ok('the question: ' + t('How old is the child?'), await T.ev(`document.querySelector('.ln p').textContent===${JSON.stringify(t('How old is the child?'))}`));
await fits('cakes');
await T.pic('age');
// the garden: its page and a task
await fresh(['garden', `localStorage.setItem('world-last','garden');localStorage.setItem('play-learn','{"age":"c","every":5,"asked":true}')`]);
await T.ev(`location.reload()`);
await z(1200);
T.ok('the garden', await T.until(`window.G&&G.world==='garden'&&(G.debug().ready||G.debug().stage==='draw')`, 25000));
await z(900);
await T.ev(`G.learn.ask()`);
T.ok('the bubble', await T.until(`!!document.querySelector('.ln-b')`, 4000));
await T.ev(`document.querySelector('.ln-b').click()`);
T.ok('the task', await T.until(`!!document.querySelector('.ln .task p')`, 4000));
await z(500);
await fits('task');
await T.pic('task');
const fill = (k) => t(k.replace(/\{n\}/, 20).replace(/\{n\}/, 19)),
  asks = Object.keys(tables.de).filter((k) => /\?$|^Give me/.test(k) && k !== 'How old is the child?').map(fill);
for (const s of asks) {
  await T.ev(`document.querySelector('.ln .top p').textContent=${JSON.stringify(s)}`);
  await fits(s);
}
const width = (v) => Math.max(...v.split(/[\s\u00ad]/).map((w) => w.length)),
  wide = asks.slice().sort((a, b) => width(b) - width(a))[0];
await T.ev(`document.querySelector('.ln .top p').textContent=${JSON.stringify(wide)}`);
await T.pic('longest');
await T.ev(`G.learn.note.close()`);
await z(300);
await hold();
await pages('garden');
await T.act('wipe');
await z(200);
await fits('tap again');
await T.pic('wipe');
// Christmas has a page of its own
await fresh(['xmas', `localStorage.setItem('world-last','xmas');localStorage.setItem('play-learn','{"age":"b","every":5,"asked":true}')`]);
await T.ev(`location.reload()`);
await z(1200);
T.ok('Christmas', await T.until(`window.G&&!!document.querySelector('[data-act=grown]')`, 25000));
await z(1200);
await hold();
await pages('xmas');
// the cards that ask a grown-up for the microphone and the camera, and the sign beside the gear
await fresh(['dress', `localStorage.setItem('world-last','dress');localStorage.setItem('play-learn','{"age":"b","every":0,"asked":true}')`]);
await T.ev(`location.reload()`);
await z(1200);
T.ok('dress-up', await T.until(`window.G&&G.world==='dress'&&!!G.kit&&!!document.querySelector('[data-act=grown]')`, 25000));
await z(900);
for (const a of ['askVoice', 'askFace']) {
  await T.ev(`G.kit.${a}(()=>{});0`);
  T.ok(a, await T.until(`!!document.querySelector('.card .mid')`, 4000));
  await z(300);
  await fits(a);
  await T.pic(a);
  await T.act(a === 'askVoice' ? 'voice-no' : 'face-no');
  await z(400);
}
const tip = await T.ev(`(()=>{const r=document.querySelector('.tip').getBoundingClientRect();return [Math.round(r.left),Math.round(r.right),innerWidth]})()`);
T.ok('the sign beside the gear is on the glass: ' + tip, tip[0] >= 0 && tip[1] <= tip[2]);
T.ok('no errors: ' + (await T.ev(`S.join(' | ')`)), !(await T.ev(`S.length`)));
process.exit((await T.end()) ? 1 : 0);
