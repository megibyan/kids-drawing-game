// The privacy policy can be read in the app, without a link, in every language. node t_privacy.mjs <world> <lang> <size>
import { open } from './kit_test.mjs';
const [world = 'garden', l = 'en', size = '402x874'] = process.argv.slice(2), z = (ms) => new Promise((r) => setTimeout(r, ms));
const T = await open({ page: 'play.html', hash: 'learn', size, name: `privacy-${world}-${l}`, wait: false });
await T.s('Page.addScriptToEvaluateOnNewDocument', { source: `window.LANG_OVERRIDE='${l}';if(!sessionStorage.fresh){sessionStorage.fresh=1;localStorage.clear();localStorage.setItem('world-last','${world}');localStorage.setItem('play-learn','{"age":"b","every":5,"asked":true}')}` });
await T.ev('location.reload()'); await z(1200);
T.ok('the place', await T.until(`window.G&&G.world==='${world}'&&(G.debug().ready||G.debug().stage==='draw')`, 25000)); await z(900);
const g = await T.ev(`(()=>{const r=document.querySelector('[data-act=grown]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`), m = (type) => T.s('Input.dispatchMouseEvent', { type, x: g[0], y: g[1], button: 'left', buttons: 1, clickCount: 1 });
await m('mousePressed'); await z(1700); await m('mouseReleased');
T.ok('behind the gear', await T.until(`!!document.querySelector('.pp summary')`, 4000));
await T.ev(`(()=>{const m=document.querySelector('.card .mid');m.scrollTop=m.scrollHeight;const c=document.querySelector('.card');c.scrollTop=c.scrollHeight})()`); await z(250);
const r = await T.ev(`(()=>{const r=document.querySelector('.pp summary').getBoundingClientRect();return [r.x+60,r.y+r.height/2]})()`);
await T.tap(...r); await z(400);
T.ok('a tap opens the text', await T.ev(`document.querySelector('.pp').open&&document.querySelectorAll('.pp p').length>=8`));
T.ok('no link leads out', await T.ev(`!document.querySelector('.card a[href]')`));
await T.pic('open');
process.exit((await T.end()) ? 1 : 0);
