// The little tasks on the screen: first start asks the age, the bubble waits its time, every kind of task can be answered, missed and left.
// ./build.sh && node t_learn_ui.mjs <size> <start | a | b | c> [pics]
import { open, OUTLINE } from './kit_test.mjs';
const [size = '402x874', part = 'start', pics] = process.argv.slice(2),
  [W, H] = size.split('x').map(Number),
  z = (ms) => new Promise((r) => setTimeout(r, ms));
const T = await open({ page: 'play.html', hash: 'learn', size, name: 'learn-' + part, wait: false });
// as on a new device: play.html alone begins in Christmas
await T.s('Page.addScriptToEvaluateOnNewDocument', { source: `if(!sessionStorage.fresh){sessionStorage.fresh=1;localStorage.clear()}` }); // the page that is left saves once more, so it is emptied on arrival
await T.ev(`location.href=location.href.replace('play.html','play.html?first')`);
await z(900);
const at = (q) => T.ev(`(()=>{const b=document.querySelector(${JSON.stringify(q)});if(!b)return null;const r=b.getBoundingClientRect();return JSON.stringify([r.x+r.width/2,r.y+r.height/2,r.width,r.height])})()`).then((v) => v && JSON.parse(v)),
  hit = async (q) => { const r = await at(q); if (!r) return false; await T.tap(r[0], r[1]); await z(120); return true; };
/** Everything lies on the glass and nothing on anything else; what is tapped is big enough. */
const lies = () => T.ev(`(()=>{const W=innerWidth,H=innerHeight,R=(e)=>e.getBoundingClientRect(),l=[...document.querySelectorAll('.ln .show span.th,.ln .show .big,.ln button,.ln .top p')].filter(e=>R(e).width),bad=[];
  for(const e of l){const r=R(e);if(r.left<-1||r.top<-1||r.right>W+1||r.bottom>H+1)bad.push('outside '+e.className+[r.left|0,r.top|0,r.right|0,r.bottom|0]);if(e.tagName==='BUTTON'&&Math.min(r.width,r.height)<64)bad.push('small '+(r.width|0)+'x'+(r.height|0));}
  for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){if(l[i].contains(l[j])||l[j].contains(l[i]))continue;const a=R(l[i]),b=R(l[j]);if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>4&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>4)bad.push('on one another '+l[i].className+'/'+l[j].className);}
  return bad.slice(0,3).join(' | ')})()`);
T.ok('the first start asks the age', await T.until(`!!document.querySelector('[data-age=b]')`, 9000));
await z(700); await T.pic('age');
T.ok('cakes: ' + ((await lies()) || 'fine'), !(await lies()));
await hit('[data-age=b]'); await z(500);
T.ok('then the door', await T.ev(`!document.querySelector('.ln')&&!!document.querySelector('.dr')`));
T.ok('kept on the device', (await T.ev(`JSON.parse(localStorage.getItem('play-learn')).age`)) === 'b');
await hit('[data-world=garden]');
T.ok('the garden', await T.until(`G.world==='garden'&&G.kit&&G.debug().ready`, 25000));
if (part === 'start') T.ok('nothing while the first drawing lies there', await T.ev(`G.learn.note===null`));
await T.ev(`(()=>{const P=${JSON.stringify(OUTLINE)};for(const [x,c] of [[-1,'#ff8fc4'],[1,'#7bd08a']])G.kit.add('flower',{art:G.kit.artFrom([P],{base:c}),x,z:0})})()`);
if (part === 'start') {
  await T.ev(`(()=>{const c=G.learn.clock();for(let i=0;i<400;i++)c.tick(1,false,2)})()`);
  await z(2500);
  T.ok('due, but never while a drawing lies open', await T.ev(`G.debug().stage==='draw'&&!document.querySelector('.ln-b')`));
  await T.ev(`G.learn.clock().done()`);
}
await T.act('back');
T.ok('two things stand there', await T.until(`G.debug().stage==='play'&&G.kit.things.length===2`, 6000));
if (part === 'start') {
// five minutes of play in a moment: the clock is told, a finger touched the glass a moment ago
await T.ev(`(()=>{const c=G.learn.clock();for(let i=0;i<290;i++)c.tick(1,false,2)})()`);
await z(1500); T.ok('before five minutes: nothing', !(await at('.ln-b')));
await T.ev(`(()=>{const c=G.learn.clock();for(let i=0;i<12;i++)c.tick(1,false,2)})()`);
await T.tap(W / 2, H * 0.42);
T.ok('then the bubble comes by itself', await T.until(`!!document.querySelector('.ln-b')`, 9000));
await z(500); await T.pic('bubble');
const on = await T.ev(`(()=>{const a=document.querySelector('.ln-b').getBoundingClientRect();return [...document.querySelectorAll('.xt button')].filter(b=>b.offsetWidth&&getComputedStyle(b).visibility!=='hidden').filter(b=>{const r=b.getBoundingClientRect();return r.left<a.right&&r.right>a.left&&r.top<a.bottom&&r.bottom>a.top}).map(b=>b.dataset.act).join()})()`);
T.ok('the bubble covers no button: ' + (on || 'none'), !on);
await hit('.ln-b'); T.ok('a tap opens the task', await T.until(`!!document.querySelector('.ln .sheet')`, 3000));
await hit('[data-close]'); await z(300); T.ok('and it can be left', await T.ev(`!document.querySelector('.ln')&&G.learn.note===null`));
}

const want = { a: ['count', 'give', 'more', 'pattern', 'shape'], b: ['count', 'sum', 'less', 'pattern', 'shape', 'more'], c: ['sum', 'less', 'groups', 'more', 'pattern'] };
const task = () => T.ev(`JSON.stringify(G.learn.note&&G.learn.note.task)`).then((v) => v && JSON.parse(v));
async function bring(skill) {
  for (let i = 0; i < 60; i++) {
    await T.ev(`G.learn.ask();document.querySelector('.ln-b:last-of-type').click()`);
    const t = await task();
    if (t && t.skill === skill) return t;
    await T.ev(`G.learn.note.close()`); await z(70);
  }
}
for (const age of part === 'start' ? '' : part) {
  await T.ev(`(()=>{const s={};for(const k of ${JSON.stringify(want[age])})s[k]={step:2,run:0};localStorage.setItem('play-learn',JSON.stringify({age:'${age}',every:5,asked:true,steps:{${age}:s}}));dispatchEvent(new Event('learn-changed'))})()`);
  for (const skill of want[age]) {
    const t = await bring(skill);
    if (!t) { T.ok(age + ' ' + skill + ' comes', false); continue; }
    await z(450);
    const a = await lies(); if (pics) await T.pic(`${age}-${skill}`);
    const wrong = t.options.findIndex((o) => o !== t.answer), right = t.options.indexOf(t.answer);
    let b = '';
    for (let k = 0; k < 3; k++) { // three misses: hint, fewer answers, together
      const q = skill === 'give' ? '[data-ready]' : await T.ev(`(()=>{const b=[...document.querySelectorAll('.ln .o:not(.off)')].find(b=>+b.dataset.i!==${right});return b?'.ln .o[data-i="'+b.dataset.i+'"]':''})()`);
      if (!q) break;
      await hit(q); await z(1500); b = b || (await lies());
      if (pics && k === 0) await T.pic(`${age}-${skill}-hint`);
    }
    if (skill !== 'give') await hit(`.ln .o[data-i="${right}"]`); else await hit('[data-ready]');
    const done = await T.until(`!document.querySelector('.ln')`, 4000);
    T.ok(`${age} ${skill}: ${a || b || 'fine'}, solved after ${wrong < 0 && skill !== 'give' ? '?' : 'misses'}`, !a && !b && done);
    if (!done) await T.ev('G.learn.note&&G.learn.note.close()');
  }
}
if (part !== 'start') T.ok('help is remembered', await T.ev(`Object.values(JSON.parse(localStorage.getItem('play-learn')).steps['${part}']).every(s=>s.run===-1)`));
T.ok('the garden goes on', await T.ev(`G.debug().stage==='play'&&G.kit.things.length===2`));
await T.ev(`location.reload()`); await z(1500); await T.until(`window.G&&G.debug().ready`, 25000);
T.ok('opened again: no question about the age', !(await at('[data-age=b]')));
T.ok('no errors: ' + (await T.ev(`G.lines.join(' | ')`)), !(await T.ev(`G.lines.length`)));
process.exit((await T.end()) ? 1 : 0);
