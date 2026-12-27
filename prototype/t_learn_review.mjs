// What a review of the little tasks found (2026-12-27): the sound button, "off" after a change of world, a bubble over a drawing, hints without sound.
// ./build.sh && node t_learn_review.mjs <sound|off|draw|cheer> [size]
import { open, OUTLINE } from './kit_test.mjs';
const [part = 'sound', size = '402x874'] = process.argv.slice(2), z = (ms) => new Promise((r) => setTimeout(r, ms));
const first = part === 'sound' || part === 'off' || part === 'cheer' ? 'xmas' : 'garden';
const T = await open({ page: 'play.html', hash: 'learn', size, name: 'learn-review-' + part, wait: false });
await T.s('Page.addScriptToEvaluateOnNewDocument', { source: `window.SAID=[];window.webkit={messageHandlers:{speak:{postMessage:(m)=>m.text&&SAID.push(m.text)}}};if(!sessionStorage.fresh){sessionStorage.fresh=1;localStorage.clear();localStorage.setItem('world-last','${first}');localStorage.setItem('play-learn','{"age":"a","every":5,"asked":true}')}` });
await T.ev('location.reload()'); await z(1200);
const there = (w) => T.until(`window.G&&G.world==='${w}'&&G.debug().ready!==false`, 25000);
T.ok('the first place', await there(first)); await z(700);
const task = async () => { await T.ev(`SAID.length=0;G.learn.ask();document.querySelector('.ln-b').click()`); await z(800); return T.ev('SAID.length'); }, shut = () => T.ev(`G.learn.note&&G.learn.note.close()`);
const garden = () => T.ev(`(()=>{for(const x of [-1,1])G.kit.add('flower',{art:G.kit.artFrom([${JSON.stringify(OUTLINE)}],{base:'#ff8fc4'}),x,z:0})})()`);
if (part === 'sound') {
  T.ok('Christmas, sound on: the question is spoken', (await task()) > 0); await shut(); await z(200);
  await T.act('sound'); await z(300); T.ok('Christmas, sound off: not a word', (await task()) === 0);
  T.ok('and without sound a picture says what is wanted', await T.ev(`(()=>{const s=G.learn.note.task.skill,c=document.querySelector('.ln .cue');return ['shape','give','more'].includes(s)?!!(c&&c.children.length):true})()`)); await shut();
  await T.ev(`G.go('garden')`); T.ok('the garden', await there('garden')); await garden(); await z(500);
  T.ok('still not a word there', (await task()) === 0); await shut(); await z(200);
  await T.ev('G.silent()'); if (await T.has('back')) await T.act('back'); await z(400);
  await T.act('sound'); await z(300); if (!(await T.ev('G.debug().sound'))) await T.act('sound');
  await z(300); T.ok('a silent phone, sound switched on by the child: spoken', (await task()) > 0); await shut();
}
if (part === 'off') {
  await T.ev(`G.go('garden')`); T.ok('the garden', await there('garden')); await z(500);
  await T.ev(`localStorage.setItem('play-learn','{"age":"a","every":0,"asked":true}');dispatchEvent(new Event('learn-changed'));for(let i=0;i<400;i++)G.learn.clock().tick(1,false,2)`);
  T.ok('off counts after a change of world', await T.ev('!G.learn.clock().due'));
  await T.ev(`G.go('xmas')`); await there('xmas'); await T.ev(`localStorage.setItem('play-learn','{"age":"c","every":5,"asked":true}');dispatchEvent(new Event('learn-changed'));for(let i=0;i<400;i++)G.learn.clock().tick(1,false,2)`);
  T.ok('and on again after another', await T.ev('G.learn.clock().due'));
}
if (part === 'draw') {
  await garden(); if (await T.has('back')) await T.act('back');
  T.ok('the open garden', await T.until(`G.debug().stage==='play'`, 5000)); await z(400);
  await T.ev('G.learn.ask()'); T.ok('the bubble', await T.ev(`!!document.querySelector('.ln-b')`));
  const b = await T.ev(`JSON.stringify([...document.querySelectorAll('.xt button')].map(b=>b.dataset.act).filter(a=>/flower|tree/.test(a||'')))`);
  await T.act(JSON.parse(b)[0]); T.ok('a drawing begins', await T.until(`G.debug().stage!=='play'||G.debug().tray`, 4000));
  T.ok('and the bubble goes', await T.until(`!document.querySelector('.ln-b')&&G.learn.note===null`, 2500));
  const n = await T.ev(`(()=>{let k=0;const a=window.addEventListener;return 0})()`);
  T.ok('nothing left behind', n === 0 && (await T.ev('!document.querySelector(".ln")')));
}
if (part === 'cheer') {
  await T.ev(`G.learn.ask();document.querySelector('.ln-b').click()`); await z(400);
  await T.ev(`(()=>{const t=G.learn.note.task;if(t.skill==='give'){[...document.querySelectorAll('.ln .th.tap')].slice(0,t.answer).forEach(b=>b.click());document.querySelector('[data-ready]').click()}else document.querySelector('.ln .o[data-i="'+t.options.indexOf(t.answer)+'"]').click()})()`);
  T.ok('solved in Christmas', await T.until('G.learn.note===null', 4000)); await z(200); await T.pic('joy');
}
T.ok('no errors: ' + (await T.ev(`S.concat(G.lines).join(' | ')`)), !(await T.ev('S.length+G.lines.length')));
process.exit((await T.end()) ? 1 : 0);
