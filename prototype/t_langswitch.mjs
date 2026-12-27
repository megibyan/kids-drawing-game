// The language behind the gear: node t_langswitch.mjs <size> <world>   (./build.sh first)
import { open } from './kit_test.mjs';
const [size = '402x874', world = 'xmas'] = process.argv.slice(2), z = (ms) => new Promise((r) => setTimeout(r, ms));
const T = await open({ page: 'play.html', hash: 'room', size, name: `lang-${world}`, wait: false }), { ok, ev, until } = T;
await until(`!!window.G&&!!G.debug()`, 20000); await z(1500);
if (world !== 'xmas') { await ev(`G.go('${world}')`); ok('the world', await until(`G.world==='${world}'&&G.debug().ready`, 25000)); }
const gear = async () => { const g = await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>/grown-ups|Erwachsene|家长|大人/.test(b.getAttribute('aria-label')||'')&&b.getBoundingClientRect().width);if(!b)return null;const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`); ok('the gear', !!g); if (!g) return;
  await T.s('Input.dispatchMouseEvent', { type: 'mousePressed', x: g[0], y: g[1], button: 'left', clickCount: 1 }); await z(1900); await T.s('Input.dispatchMouseEvent', { type: 'mouseReleased', x: g[0], y: g[1], button: 'left', clickCount: 1 }); await z(700); };
await gear();
ok('seven languages, this one marked', (await ev(`document.querySelectorAll('[data-to]').length+[...document.querySelectorAll('[data-to][aria-pressed=true]')].map(b=>b.dataset.to).join()`)) === '7en');
ok('big enough and on the glass', await ev(`[...document.querySelectorAll('[data-to]')].every(b=>{const r=b.getBoundingClientRect();return r.height>=44&&r.left>=0&&r.right<=innerWidth&&r.top>=0})`));
await T.pic('en'); const p = await ev(`(()=>{const r=document.querySelector('[data-to=de]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
await T.tap(p[0], p[1]); ok('German after a tap', await until(`document.documentElement.lang==='de'&&!!window.G&&!!G.debug()`, 25000)); await z(2500);
ok('the same world', (await ev(`G.world`)) === world); await gear();
ok('its page is German', /Für Erwachsene/.test(await ev(`document.body.textContent`)) && /Sprache/.test(await ev(`document.querySelector('[data-lang]').textContent`))); await T.pic('de');
await T.end();
