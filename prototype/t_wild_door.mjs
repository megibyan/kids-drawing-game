// The door is there and works from the first picture at every stage, and what was begun is kept.   node t_wild_door.mjs <size> [en|de]
import { open, OUTLINE } from './kit_test.mjs';
const size = process.argv[2] || '402x874',
  T = await open({
    world: 'wild',
    size,
    name: 'door',
    page: process.env.PAGE || 'out/w-all.html',
    wait: false,
    hash: (process.argv[3] || 'en') + '&notch',
    seed: `()=>{localStorage.setItem('last-world','wild')}`,
  });
const has = async (n) => {
  const q =
    await T.ev(`(()=>{const l=[...document.querySelectorAll('[data-act=door]')].filter(b=>b.offsetWidth&&getComputedStyle(b).visibility!=='hidden');if(l.length!==1)return [l.length];
    const r=l[0].getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,e=document.elementFromPoint(x,y);
    const over=[...document.querySelectorAll('.xt.wk [data-act]')].filter(b=>b!==l[0]&&b.offsetWidth&&getComputedStyle(b).visibility!=='hidden').filter(b=>{const q=b.getBoundingClientRect();return q.left<r.right-1&&q.right>r.left+1&&q.top<r.bottom-1&&q.bottom>r.top+1}).map(b=>b.dataset.act);
    return [1,l[0].contains(e),r.left>=0&&r.top>=0&&r.right<=innerWidth,Math.round(r.width),over.join(),l[0].getAttribute('aria-label')]})()`);
  T.ok(`${n}: one door, free and on the glass ${JSON.stringify(q)}`, q[0] === 1 && q[1] && q[2] && q[3] >= 44 && !q[4]);
};
const through = async (n) => {
  const a = await T.d(),
    k = () =>
      T.ev(
        `(()=>{const o=JSON.parse(localStorage.getItem('world-wild-v1')||'null');return o&&[o.now&&o.now.s,o.now&&o.now.job&&o.now.job.part,(o.now&&o.now.strokes||[]).length,o.things.length]})()`,
      );
  await T.act('door');
  T.ok(n + ': the door opens', await T.until('G.debug().door===true', 4000));
  const s = await k();
  T.ok(`${n}: what was begun is saved ${JSON.stringify(s)}`, !!s && s[0] === a.stage && s[1] === a.part && (a.stage !== 'draw' || s[2] === a.undo));
  await T.z(400);
  // to another world and back again
  const walk = async (w) => {
    await T.until(`!!document.querySelector('[data-world=${w}]')`, 4000);
    await T.z(700);
    const p = await T.ev(`(()=>{const r=document.querySelector('[data-world=${w}]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
    await T.tap(...p);
    T.ok(`${n}: a tap leads to ${w}`, await T.until(`G.debug().world==='${w}'&&!G.debug().door`, 6000));
    await T.up(25000);
  };
  await walk('garden');
  await T.ev(`G.open();0`);
  await walk('wild');
  const b = await T.d();
  T.ok(
    `${n}: goes on where it was (${b.stage}, ${b.part}, ${b.undo})`,
    b.world === 'wild' && b.stage === a.stage && b.part === a.part && (a.stage !== 'draw' || b.undo === a.undo),
  );
};
try {
  if ((await T.d()).world !== 'wild') {
    await T.ev(`localStorage.removeItem('world-wild-v1');G.go('wild');0`);
    await T.until(`G.debug().world==='wild'&&G.debug().stage!=='making'`, 9000);
  }
  await has('first picture, before the place is ready (' + (await T.ev('G.debug().ready')) + ')');
  await T.up();
  await has('painting the first egg');
  await T.pic('egg');
  await T.act('col-3');
  await T.act('thick');
  await T.tap(...(await T.d()).paper);
  await through('painting the first egg');
  await T.z(900);
  await T.pic('egg-after-the-door');
  await T.z(700);
  await T.act('done');
  await T.until(async () => (await T.d()).stage === 'draw');
  await has('drawing who is inside');
  await T.draw(OUTLINE);
  await has('with a line on the paper');
  await T.pic('draw');
  await through('drawing who is inside');
  await T.act('ready');
  await T.until(async () => (await T.d()).part === 'body' && (await T.d()).stage === 'paint');
  await has('painting the creature');
  await T.pic('paint');
  await T.act('patterns');
  await has('with the patterns open');
  await T.act('close-tray');
  await T.z(700);
  await T.act('done');
  await has('hatching');
  await T.until('!!G.kit.things[0].data.out', 9000);
  await has('playing');
  await T.ev('G.kit.choose(G.kit.things[0]);0');
  await T.z(300);
  await has('chosen');
  for (const [b, back] of [
    ['parts', 'parts-back'],
    ['face', 'close-done'],
  ]) {
    await T.act(b);
    await T.z(400);
    await has(b);
    await T.act(back);
    await T.z(300);
  }
  await T.act('stamp');
  await has('drawing a stamp');
  await T.act('back');
  await T.ev(`G.kit.begin({kind:'flower'});0`);
  await has('drawing a flower');
  await T.clean();
} catch (e) {
  T.ok('DRIVER ' + e.message, false);
  console.log(JSON.stringify(await T.d()).slice(0, 500), JSON.stringify(await T.errors()));
  await T.pic('stopped');
}
process.exit((await T.end()) ? 1 : 0);
