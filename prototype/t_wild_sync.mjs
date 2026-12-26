// Two devices, one child: real saves of the wild land, joined by sync.js. Nothing that was made may be lost or doubled.   node t_wild_sync.mjs
import { open } from './kit_test.mjs';
import { DINO, PONY } from './t_wild_shapes.mjs';
import { joinWorld } from './sync.js';
const T = await open({ world: 'wild', size: '402x874', name: 'sync' }),
  copy = (o) => JSON.parse(JSON.stringify(o)),
  read = async () => {
    await T.ev('G.kit.save(0);0');
    await T.z(500);
    return JSON.parse(await T.ev(`localStorage.getItem('world-wild-v1')`));
  };
try {
  await T.z(600);
  await T.act('done');
  await T.act('back');
  await T.ev(`(()=>{const k=G.kit;[...k.things].forEach(t=>k.remove(t));const F=(P,c)=>k.artFrom([P.flatMap((p,m)=>{const q=P[(m+1)%P.length];return Array.from({length:5},(_,
h)=>[p[0]+(q[0]-p[0])*h/5,p[1]+(q[1]-p[1])*h/5])})],{base:c});
    window.F9=F;k.add('friend',{parts:{body:F(${JSON.stringify(DINO)},'#8fdc8a')},data:{out:1,dino:1}});k.add('friend',{parts:{body:F(${JSON.stringify(PONY)},'#ffc7ea')},data:{out:1,uni:1}});
    for(const g of ['treat','flower','cloud','hill','rainbow'])k.add(g,{parts:{body:F(${JSON.stringify(DINO)},'#ffd257')}});return 1})()`);
  const base = await read();
  const lists = Object.entries(base).filter(([, v]) => Array.isArray(v));
  console.log('   lists in the save:', lists.map(([k, v]) => `${k} (${v.length})`).join(', '));
  T.ok(
    'every made thing lies in `things` and has an id of its own',
    base.things.length === 7 && new Set(base.things.map((t) => t.id)).size === 7 && base.things.every((t) => typeof t.id === 'string' && t.id.length > 6),
  );
  T.ok(
    'things in the bin have theirs too',
    base.bin.every((e) => e.was || e.thing.id),
  );
  await T.reopen();
  T.ok('the ids are the same after reopening', (await read()).things.map((t) => t.id).join() === base.things.map((t) => t.id).join());
  const horn = base.things[2].parts.body,
    [d, p] = base.things,
    at = (o, id) => o.things.find((t) => t.id === id);
  // here: a horn, two stamps and other eyes for the dinosaur, and a new egg. There: wings for the same dinosaur, one stamp, the pony is thrown away
  const here = copy(base),
    there = copy(base);
  here.at += 1000;
  there.at += 2000;
  at(here, d.id).parts.horn = horn;
  at(here, d.id).parts.stamp = horn;
  at(here, d.id).data.stamps = [
    { id: 'sa1', x: 0, y: 0, r: 0 },
    { id: 'sa2', x: 0.2, y: 0, r: 0 },
  ];
  at(here, d.id).data.looks = { eye: [0.4, 0.5], mouth: [0.6, 0.3] };
  here.things.push({ ...copy(d), id: 'tnewhere', parts: { egg: horn }, data: {} });
  at(there, d.id).parts.wings = horn;
  at(there, d.id).data.stamps = [{ id: 'sb1', x: -0.3, y: 0.1, r: 0 }];
  there.things = there.things.filter((t) => t.id !== p.id);
  there.bin = [...there.bin, { i: 1, thing: copy(p) }];
  for (const [n, a, b] of [
    ['here first', there, here],
    ['there first', here, there],
  ]) {
    const j = joinWorld(base, a, b),
      q = at(j, d.id);
    T.ok(
      `${n}: one dinosaur with horn, wings and stamp (${Object.keys(q.parts).join()})`,
      j.things.filter((t) => t.id.startsWith(d.id)).length === 1 && ['body', 'horn', 'wings', 'stamp'].every((k) => q.parts[k]),
    );
    T.ok(`${n}: the stamps of both (${q.data.stamps.map((s) => s.id).join()})`, q.data.stamps.length === 3);
    T.ok(`${n}: the moved eyes stay`, !!q.data.looks);
    T.ok(
      `${n}: the new egg is there, the pony is in the bin and not in the meadow`,
      !!at(j, 'tnewhere') && !at(j, p.id) && j.bin.some((e) => e.thing && e.thing.id === p.id),
    );
    T.ok(`${n}: nothing doubled (${j.things.length})`, j.things.length === 7);
  }
  const first = joinWorld(null, there, here);
  T.ok(
    'two devices that never met: everything of both',
    ['tnewhere', d.id, p.id].every((id) => at(first, id)),
  );
  // walking about is not a change
  const walked = copy(base);
  walked.at += 5000;
  walked.things.forEach((t) => ((t.x += 0.4), (t.z -= 0.2)));
  T.ok('friends that only walked are not doubled', joinWorld(base, walked, here).things.length === 8);
  // and the page opens what was joined
  const j = joinWorld(base, there, here);
  await T.ev(
    `dispatchEvent(new Event('pagehide'));localStorage.setItem('world-wild-v1',${JSON.stringify(JSON.stringify(j))});window.G.stop&&G.stop();localStorage.setItem('world-wild-v1',
${JSON.stringify(JSON.stringify(j))});0`,
  );
  await T.s('Page.reload');
  await T.z(400);
  await T.up();
  await T.z(1500);
  T.ok('the joined save opens: ' + (await T.d()).things.length + ' things', (await T.d()).things.length === 7 && (await T.d()).things.every((t) => t.alive));
  await T.pic('joined');
  await T.clean();
} catch (e) {
  T.ok('DRIVER ' + e.message, false);
}
process.exit((await T.end()) ? 1 : 0);
