import { joinSaves as j, joinWorld as w, packSave, takeIn, essence } from './sync.js';
import { REAL, changes } from './sync-cases.mjs';
const T = (n, hung = []) => ({ world: [[n, 1]], painted: [], snowed: [], hung, strings: [], rot: Math.random(), pic: 'p' + Math.random() }), toy = (id, tex = id) => ({ id, tex, name: id, points: [[0, 0], [1, 1], [2, 0]] });
const D = (o) => ({ keptS: [], own: [], cards: [], gifts: [], flakes: [], lines: [], trash: [], notes: { trees: 1 }, used: 5, cur: null, ...o }), names = (d) => [...d.keptS, ...(d.cur ? [d.cur] : [])].map((t) => t.world[0][0]).sort().join();
let bad = 0; const ok = (n, v) => { if (!v) bad++; console.log(v ? '  ok  ' : ' FAIL ', n); }; let r;
const base = D({ cur: T(1), keptS: [T(2)], own: [toy('a')] });
r = j(null, base, D({})); ok('empty new device takes everything', names(r) === '1,2' && r.own.length === 1);
r = j(null, D({ cur: T(1) }), D({ cur: T(9) })); ok('first time, both have trees: both stay, mine in front', names(r) === '1,9' && r.cur.world[0][0] === 9);
r = j(base, base, base); ok('nothing changed: nothing doubled', names(r) === '1,2');
r = j(base, D({ ...base, cur: T(1, [{ id: 'a', u: .5, a: 0, s: 1 }]) }), base); ok('only the other one changed: taken over, not doubled', names(r) === '1,2' && r.cur.hung.length === 1);
r = j(base, base, D({ ...base, cur: T(1, [{ id: 'a', u: .5, a: 0, s: 1 }]) })); ok('only this one changed: kept', names(r) === '1,2' && r.cur.hung.length === 1);
r = j(base, D({ ...base, cur: T(1, [{ id: 'a', u: .1, a: 0, s: 1 }]) }), D({ ...base, cur: T(1, [{ id: 'a', u: .9, a: 0, s: 1 }]) })); ok('both changed the same tree: both versions stay', names(r) === '1,1,2');
r = j(base, D({ ...base, keptS: [] }), base); ok('thrown away on the other one: gone here', names(r) === '1');
r = j(base, D({}), D({ ...base, cur: T(5), keptS: [T(1), T(2)] })); ok('cleared there, new tree here: the new tree stays', names(r) === '5');
r = j(base, D({ ...base, own: [toy('a', 'NEW'), toy('b')] }), D({ ...base, own: [toy('a'), toy('c')] })); ok('toys from both, the changed one wins', r.own.map((t) => t.id).sort().join() === 'a,b,c' && r.own.find((t) => t.id === 'a').tex === 'NEW');
r = j(base, D({ cur: T(1), keptS: [T(2)], own: [] }), D({ ...base, cur: T(3, [{ id: 'a', u: .5, a: 0, s: 1 }]), keptS: [T(1), T(2)] })); ok('toy thrown away there but hanging here: still drawn on the tree', r.own.length === 1 && r.own[0].out === true);
r = j(null, D({ flakes: ['x'], lines: [null] }), D({ cur: T(1), flakes: ['x', 'y'], lines: [null, [[0, 0]]] })); ok('snowflakes joined with their lines', r.flakes.join() === 'x,y' && r.lines[1]);

// ---- the other worlds: joined per thing, in one text with the trees
const an = (id, o = {}) => ({ id, points: [[0, 0], [1, 1]], tex: 'tex-' + id, x: Math.random(), ...o }), G = (things, o = {}) => ({ at: 1000, things, bin: [], day: .5, ...o }), ids = (d, k = 'things') => d[k].map((t) => t.id).sort().join(), copy = (o) => JSON.parse(JSON.stringify(o));
const J2 = JSON.stringify, g0 = G([an('a'), an('b')]);
console.log('one world, two devices');
r = w(g0, g0, g0); ok('nothing changed: the same text', JSON.stringify(r.things) === JSON.stringify(g0.things));
r = w(g0, G([...g0.things, an('c')]), G([...g0.things, an('d')])); ok('new on both: all four there', ids(r) === 'a,b,c,d');
r = w(null, G([an('c')]), G([an('d')])); ok('first time: both stay', ids(r) === 'c,d');
r = w(g0, G([g0.things[1]], { bin: [g0.things[0]] }), copy(g0)); ok('taken away there: gone here, and in the bin here', ids(r) === 'b' && ids(r, 'bin') === 'a');
r = w(g0, copy(g0), G([g0.things[1]], { bin: [g0.things[0]] })); ok('taken away here: stays away', ids(r) === 'b' && ids(r, 'bin') === 'a');
r = w(g0, G([g0.things[1]], { bin: [{ thing: g0.things[0], i: 0 }] }), copy(g0)); ok('the same with a wrapped bin', ids(r) === 'b' && r.bin.length === 1 && r.bin[0].thing.id === 'a');
{ const b = G([g0.things[1]], { bin: [g0.things[0]] }); r = w(b, copy(g0), copy(b)); ok('brought back there: alive here and no longer in the bin', ids(r) === 'a,b' && !r.bin.length); }
{ const c = copy(g0); c.things[0].x = 9; c.at = 3000; const l = copy(g0); l.things[0].x = 5; l.at = 2000; r = w(g0, c, l); ok('walked about on both: one rabbit, not two, where it was last', ids(r) === 'a,b' && r.things.find((t) => t.id === 'a').x === 9); }
{ const c = copy(g0); c.things[0].tex = 'red'; r = w(g0, c, copy(g0)); ok('painted there only: painted here', r.things.find((t) => t.id === 'a').tex === 'red' && r.things.length === 2); }
{ const c = copy(g0), l = copy(g0); c.things[0].tex = 'red'; l.things[0].tex = 'blue'; r = w(g0, c, l); ok('painted on both: both stay, each with its own id', r.things.map((t) => t.tex).sort().join() === 'blue,red,tex-b' && new Set(r.things.map((t) => t.id)).size === 3);
  const n = w(l, r, copy(l)); ok('and the next exchange adds nothing', n.things.length === 3); }
{ const c = G([g0.things[1]], { bin: [g0.things[0]] }), l = copy(g0); l.things[0].tex = 'blue'; r = w(g0, c, l); ok('thrown away there, painted here: the painted one stays, the old one is in the bin under another name', r.things.some((t) => t.id === 'a' && t.tex === 'blue') && r.bin.length === 1 && r.bin[0].id !== 'a'); }
r = w(g0, G([]), copy(g0), false); ok('an old copy came back without our things: nothing is taken away', ids(r) === 'a,b');
r = w(g0, copy(g0), G([g0.things[1]]), false); ok('but what was taken away here stays away', ids(r) === 'b');
r = w({ worn: { a: 1 }, parts: { p: [an('k')] } }, { at: 5, worn: { a: 1, b: 2 }, parts: { p: [an('k'), an('m')] } }, { at: 9, worn: { a: 3 }, parts: { p: [an('n')] } }); ok('things inside a list by figure are joined too', r.parts.p.map((t) => t.id).sort().join() === 'm,n' && r.worn.a === 3 && r.worn.b === 2);

console.log('as the world kit saves it');
{ const art = (n) => ({ p: [[0, 0], [1, 0], [1, 1]], tex: n }), U = (parts, o = {}) => ({ id: 'u1', kind: 'unicorn', x: 0, z: 0, s: 1, parts, data: { age: 1 }, ...o }), KT = (things, o = {}) => ({ v: 1, at: 10, t: 1, seen: {}, notes: {}, state: {}, now: null, things, bin: [], cards: [], ...o }), k0 = KT([U({ body: art('b') })]);
  r = w(k0, KT([U({ body: art('b'), horn: art('h') })]), KT([U({ body: art('b'), tail: art('t') })])); ok('a horn there, a tail here: one unicorn with both', r.things.length === 1 && Object.keys(r.things[0].parts).sort().join() === 'body,horn,tail');
  r = w(k0, KT([U({ body: art('red') })]), KT([U({ body: art('blue') })])); ok('its body painted on both: two unicorns', r.things.length === 2 && new Set(r.things.map((t) => t.id)).size === 2);
  r = w(k0, KT([U({ body: art('red') }, { x: 3 })]), KT([U({ body: art('b') }, { data: { age: 7 }, s: 2 })], { at: 20 })); ok('painted there, grown and moved here: one, red, big', r.things.length === 1 && r.things[0].parts.body.tex === 'red' && r.things[0].s === 2 && r.things[0].data.age === 7);
  r = w(null, KT([U({ body: art('cat') })]), KT([U({ body: art('dog') })])); ok('the same id for two different things: both stay', r.things.length === 2);
  r = w(k0, KT([], { bin: [{ i: 0, thing: k0.things[0] }] }), KT(k0.things, { cards: [{ state: 1, photo: 'p', pic: 'q' }] })); ok('in the bin there, a card made here', !r.things.length && r.bin[0].thing.id === 'u1' && r.cards.length === 1);
  r = w(k0, KT(k0.things, { now: { stage: 'draw', strokes: [[1]] } }), KT(k0.things, { now: { stage: 'paint', art: 1 } })); ok('half finished on both: this one goes on, unmixed', J2(r.now) === J2({ stage: 'paint', art: 1 })); r = w(k0, KT(k0.things, { now: { stage: 'draw' } }), KT(k0.things)); ok('half finished there only: goes on here', r.now.stage === 'draw'); }

console.log('one text for everything');
const box = (room = 1e9) => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), removeItem: (k) => m.delete(k), setItem(k, v) { v = String(v); let n = k.length + v.length; for (const [q, s] of m) if (q !== k) n += q.length + s.length; if (n > room) throw new Error('QuotaExceededError'); m.set(k, v); } }; };
let nid = 0; const pack = (b, base) => packSave((k) => b.getItem(k), [...b.m.keys()], base, () => 'n' + ++nid), T0 = 'grow-tree-v1', GK = 'world-garden-v1', WK = 'world-wild-v1', on = (b, f) => { const was = globalThis.localStorage; globalThis.localStorage = b; try { return f(); } finally { globalThis.localStorage = was; } }, look = (b, k) => JSON.parse(b.getItem(k));
const A = box(), B = box(); A.setItem(T0, JSON.stringify(base)); A.setItem(GK, JSON.stringify(g0)); A.setItem('world-last', 'garden'); let baseA = pack(A, null), baseB = null;
ok('worlds travel in the text, the last world does not', JSON.parse(baseA).worlds[GK].things.length === 2 && !baseA.includes('world-last'));
const arrive = (b, was, text) => on(b, () => takeIn(was, text));
ok('new device: takes the trees and the garden', arrive(B, null, baseA) && look(B, GK).things.length === 2 && look(B, T0).keptS.length === 1 && !('worlds' in look(B, T0))); baseB = baseA;
{ const d = look(B, GK); d.things.push(an('c')); d.at = 2000; B.setItem(GK, JSON.stringify(d)); B.setItem(WK, JSON.stringify(G([an('dino')]))); } let sent = pack(B, baseB); baseB = sent;
ok('comes back: the new thing and the new world', arrive(A, baseA, sent) && ids(look(A, GK)) === 'a,b,c' && ids(look(A, WK)) === 'dino'); baseA = sent;
{ const d = look(A, GK); d.bin = [d.things.shift()]; d.at = 3000; A.setItem(GK, JSON.stringify(d)); } sent = pack(A, baseA); baseA = sent;
ok('thrown away on one, gone on the other, bring-back there too', arrive(B, baseB, sent) && ids(look(B, GK)) === 'b,c' && ids(look(B, GK), 'bin') === 'a'); baseB = sent;
console.log('together with a version that does not know the worlds');
{ const old = JSON.parse(sent); delete old.worlds; ok('it sends the trees without worlds: ours stay', arrive(B, baseB, JSON.stringify(old)) && ids(look(B, GK)) === 'b,c' && ids(look(B, WK)) === 'dino');
  const before = baseB; { const d = look(B, GK); d.things.push(an('new')); B.setItem(GK, JSON.stringify(d)); } const mine = pack(B, before);
  const passed = { ...JSON.parse(mine), worlds: JSON.parse(before).worlds }; ok('it passes an old copy along: what was made since stays', arrive(B, mine, JSON.stringify(passed)) && ids(look(B, GK)) === 'b,c,new'); }
{ const C = box(); C.setItem(GK, JSON.stringify(g0)); const only = pack(C, null), D9 = box(); D9.setItem(T0, JSON.stringify(base)); ok('only a garden was played there: the trees here stay', arrive(D9, null, only) && names(look(D9, T0)) === '1,2' && ids(look(D9, GK)) === 'a,b');
  const E9 = box(); ok('and an empty device gets no half Christmas game', arrive(E9, null, only) && E9.getItem(T0) === null && ids(look(E9, GK)) === 'a,b'); }
{ const F9 = box(); F9.setItem(T0, JSON.stringify(base)); ok('a text without any world, as today', arrive(F9, null, JSON.stringify(base)) && names(look(F9, T0)) === '1,2' && [...F9.m.keys()].join() === T0); }
{ const F9 = box(); F9.setItem(T0, JSON.stringify(base)); ok('an unreadable text changes nothing', !arrive(F9, null, '{"x') && [...F9.m.keys()].join() === T0); ok('a world of a later version travels along', arrive(F9, null, JSON.stringify({ ...base, worlds: { line: { id: 'q' }, 'world-moon-v1': G([an('m')]) } })) && 'world-moon-v1' in JSON.parse(pack(F9, null)).worlds); }
console.log('size');
const fat = (id, n) => an(id, { tex: 'x'.repeat(n) });
{ const S = box(); const c = { ...base, worlds: { line: { id: 'z' }, [GK]: G([fat('p', 7e5)], { bin: [fat('q', 5e5), fat('s', 5e5)] }) } }; ok('over 1.5 MB: the oldest in the bin goes, nothing alive', arrive(S, null, JSON.stringify(c)) && ids(look(S, GK)) === 'p' && ids(look(S, GK), 'bin') === 's' && S.getItem(GK).length <= 1.5e6); }
{ const S = box(2e6), l = G([fat('l', 6e5)]); S.setItem(T0, JSON.stringify(base)); S.setItem(GK, JSON.stringify(l)); const c = { ...base, worlds: { line: { id: 'z' }, [GK]: G([fat('p', 6e5)], { bin: [fat('q', 6e5)] }), [WK]: G([fat('w', 3e5)]) } }; ok('little room: bins are emptied, all living things there', arrive(S, null, JSON.stringify(c)) && ids(look(S, GK)) === 'l,p' && ids(look(S, WK)) === 'w'); }
{ const S = box(1.5e6), l = JSON.stringify(G([fat('l', 9e5)])), t = JSON.stringify(base); S.setItem(T0, t); S.setItem(GK, l); S.setItem(T0 + '-old', 'way back'); const c = { ...base, worlds: { line: { id: 'z' }, [GK]: G([fat('p', 9e5)]), [WK]: G([an('w')]) } };
  ok('no room at all: says no, and everything is as it was', !arrive(S, null, JSON.stringify(c)) && S.getItem(T0) === t && S.getItem(GK) === l && S.getItem(WK) === null && S.getItem(T0 + '-old') === 'way back'); }
{ const big = { ...base, keptS: Array.from({ length: 30 }, (_, i) => T(i + 50)), cards: [{ state: 1, photo: 'p'.repeat(1.5e6), pic: '' }], worlds: { line: { id: 'z' }, [GK]: G([fat('p', 1.4e6)]), [WK]: G([fat('w', 1.4e6)]), 'world-dress-v1': G([fat('d', 1.4e6)]) } }, S = box(); const t0 = performance.now(); ok('a full game of 5.7 MB is taken in', arrive(S, null, JSON.stringify(big))); console.log('       ms', Math.round(performance.now() - t0)); }
{ let b = null; for (let i = 0; i < 400; i++) b = pack(A, b); ok('the line of forebears stays short: ' + JSON.stringify(JSON.parse(b).worlds.line).length, JSON.parse(b).worlds.line.past.length === 300); }
// ---- real saves of all three worlds (t_saves.mjs; only their pictures are shortened)
const FREE = /^(at|port|t|used|v|seen\..*|notes\..*|now\..*|state\.(sel|cur|dress.*)|\w+:things\.#\.[xz]|bin\.#\.thing\.[xz])$/;
console.log('real saves');
for (const k in REAL) {
  const a = REAL[k], e = essence(a), all = [...changes(a)], wrong = all.filter(([g, [, c]]) => (essence(c) === e) !== FREE.test(g)).map(([g]) => g);
  ok(`${k}: each of ${all.length} kinds of change is noticed, only places and clocks are not ${wrong.join(' ')}`, !wrong.length);
  const walked = copy(a); walked.at += 5000; walked.things.forEach((t) => { t.x += .5; t.z -= .5; }); const lost = [];
  for (const [g, [p, c]] of all) { if (FREE.test(g) || p[0] !== 'things') continue; const get = (o) => p.slice(2).reduce((q, n) => q && q[n], o.things.find((t) => t.id === a.things[p[1]].id)), want = p.slice(2).reduce((q, n) => q[n], c.things[p[1]]);
    for (const [x, y] of [[c, walked], [walked, c]]) { const n = w(a, x, y); if (get(n) !== want || n.things.length !== a.things.length) lost.push(g); } }
  ok(`${k}: changed on one, walked about on the other: the change stays, nothing is doubled ${[...new Set(lost)].join(' ')}`, !lost.length);
const mix = copy(a), there = copy(a); mix.things.reverse(); mix.at += 9000; there.things[0].s += .5; ok(`${k}: another order here, a change there: the order of the cloud, so nothing is sent again`, essence(w(a, there, mix)) === essence(there));
}
console.log('an app that was just updated');
{ const U9 = box(), text = J2({ ...base, worlds: { line: { id: 'q' }, [GK]: g0, [WK]: G([an('dino')]) } }); U9.setItem(T0, JSON.stringify(base)); ok('worlds it never took in are not thrown out of the cloud', JSON.parse(pack(U9, text)).worlds[GK].things.length === 2);
  ok('and are taken in from the last common text', arrive(U9, text, text) && ids(look(U9, GK)) === 'a,b' && names(look(U9, T0)) === '1,2'); const V9 = box(); V9.setItem(T0, JSON.stringify(base));
  ok('also when the cloud has lost them meanwhile', arrive(V9, text, JSON.stringify(base)) && ids(look(V9, GK)) === 'a,b' && ids(look(V9, WK)) === 'dino'); }
{ const S = box(2.6e6); S.setItem(T0, JSON.stringify(base)); S.setItem(GK, J2(G([fat('l', 5e5)]))); S.setItem(GK + '-old', 'o'.repeat(12e5)); S.setItem(GK + '-bad', 'o'.repeat(6e5)); const c = { ...base, worlds: { line: { id: 'z' }, [GK]: G([fat('p', 6e5)], { bin: [fat('q', 2e5)] }) } };
  ok('little room: old copies go before anything in the bin', arrive(S, null, JSON.stringify(c)) && ids(look(S, GK)) === 'l,p' && ids(look(S, GK), 'bin') === 'q'); }
process.exit(bad ? 1 : 0);
