// Two devices, one child: joins what this device holds with what the other device saved.
// `base` is what both had last time. A thing only one side has is new if base lacks it, and thrown away if base has it.
// Changed on both sides means both stay: no tree is ever lost.
const J = JSON.stringify, KEY = 'grow-tree-v1';
const treeId = (o) => J([o.world, o.form || null, o.cover || null, o.painted, o.snowed, o.hung, o.strings]);
const same = { tree: treeId, card: (c) => J(c.state) + (c.photo || '').length, gift: (g) => J([g.id, g.ribbon, g.shape, g.toyId, g.art, (g.paper || '').length]), flake: (f) => f[0], trash: (e) => J({ ...e, tree: e.tree && treeId(e.tree) }) };
function lists(id, base, cloud, local) {
  const B = new Set(base.map(id)), C = new Set(cloud.map(id)), Lo = new Set(local.map(id)), out = [], seen = new Set();
  const add = (o, other) => { const k = id(o); if (!seen.has(k) && (other.has(k) || !B.has(k))) { seen.add(k); out.push(o); } };
  cloud.forEach((o) => add(o, Lo)); local.forEach((o) => add(o, C)); return out;
}
const trees = (d) => [...(d.keptS || []), ...(d.cur ? [d.cur] : [])], flakes = (d) => (d.flakes || []).map((f, i) => [f, d.lines && d.lines[i]]);
export function joinSaves(base, cloud, local) {
  base = base || {}; if (!cloud) return local; if (!local) return cloud;
  const has = (d) => trees(d).length + (d.own || []).length + (d.cards || []).length + (d.gifts || []).length + (d.at ? 1 : 0) > 0;
  if (!has(local) && !has(base)) return { ...cloud, sound: local.sound };
  const all = lists(same.tree, trees(base), trees(cloud), trees(local)), ids = all.map(treeId), pick = (d) => { const i = d.cur ? ids.indexOf(treeId(d.cur)) : -1; return i < 0 ? null : i; }, inBase = (d) => trees(base).some((t) => treeId(t) === treeId(d.cur));
  let i = pick(local); const c = pick(cloud); let mine = i !== null; if (c !== null && (i === null || (c !== i && inBase(local) && !inBase(cloud)))) { i = c; mine = false; } // go on with the tree that was changed last
  const cur = i === null ? null : all[i], f = lists(same.flake, flakes(base), flakes(cloud), flakes(local));
  const gifts = lists(same.gift, base.gifts || [], cloud.gifts || [], local.gifts || []), byId = new Map(); gifts.forEach((g) => byId.set(g.id, g));
  const out = { ...cloud, ...local, keptS: all.filter((_, k) => k !== i), cur, at: mine || (!cur && local.at) ? local.at : null, gifts: [...byId.values()], cards: lists(same.card, base.cards || [], cloud.cards || [], local.cards || []), flakes: f.map((q) => q[0]), lines: f.map((q) => q[1] || null), trash: lists(same.trash, base.trash || [], cloud.trash || [], local.trash || []).slice(-60), draft: local.draft || cloud.draft, used: Math.max(local.used || 0, cloud.used || 0), notes: { ...cloud.notes } };
  for (const k in local.notes || {}) out.notes[k] = Math.max(local.notes[k] || 0, (cloud.notes || {})[k] || 0);
  const M = (d) => new Map((d.own || []).map((t) => [t.id, t])), b = M(base), a = M(cloud), l = M(local), rest = J([out.keptS, cur, out.gifts, out.trash, out.draft]), own = [];
  for (const id of new Set([...a.keys(), ...l.keys()])) {
    const x = a.get(id), y = l.get(id), z = b.get(id), t = !y || (x && z && y.tex === z.tex && J(y.points) === J(z.points)) ? x || y : y, inn = (q) => !!q && !q.out, keep = (inn(x) && inn(y)) || (inn(x) && !inn(z)) || (inn(y) && !inn(z)) || (out.at && out.at.id === id);
    if (keep || rest.includes(J(id))) own.push({ ...t, out: !keep });
  }
  out.own = own; const live = new Set(own.filter((t) => !t.out).map((t) => t.id)); out.walk = [...new Set([...(cloud.walk || []), ...(local.walk || [])])].filter((id) => live.has(id)); out.worn = [0, 1, 2].map((n) => [local.worn, cloud.worn].map((w) => w && w[n]).find((id) => id && live.has(id)) || null);
  return out;
}
// ---- The other worlds (garden, dinosaurs, dress-up). They have their own keys here, but travel in the same text as the trees:
//   { ...the Christmas game, worlds: { line: { id, past }, 'world-garden-v1': {...}, 'world-wild-v1': {...} } }
// One record, so there is one stamp and one moment in which everything is new. The app packs it when it sends (Cloud.swift); packSave() below is the
// same in the page and is what the tests hold against. A key of a world that this version does not know yet travels along untouched.
// `line` tells whether the other text grew out of ours. An older version of the app knows nothing of `worlds`: it sends them away empty, or sends an old
// copy back. Then what is missing there is not believed to be thrown away. In doubt a thing comes back; it is never lost.
export const WORLD = /^world-[a-z]+-v\d+$/;
const ROOM = 1500000; // characters for one world; beyond this the oldest things in its bin go first
// Only what moves with nobody touching the glass may be passed over (measured on real saves, t_saves.mjs): the place of a thing itself. The same names deeper
// down are the child's work: `t` in a part is its painting, x and y in `f` say where a coat sits. In doubt a name counts: the twin in Cloud.swift is made().
const LOOSE = new Set(['x', 'y', 'z']), isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const bare = (v, inside) => { // names in one order: two equal things must never count as two
  if (Array.isArray(v)) return v.map((q) => bare(q, inside)); if (!isObj(v)) return v; const thing = !inside && v.id !== undefined, out = {}; // a stamp on an animal has an id too, but it stays where it was pressed
  for (const k of Object.keys(v).sort()) if (k !== 'home' && !(thing && LOOSE.has(k)) && v[k] !== null && v[k] !== undefined) out[k] = bare(v[k], inside || thing); return out; };
const made = (o) => J(bare(o, false));
/** What counts as made in one world; the app sends nothing as long as this stays the same (differ() in Cloud.swift). */
export const essence = (w) => { const { at, used, notes, seen, now, v, port, t, state, ...rest } = w || {}, { sel, cur, dress, ...look } = isObj(state) ? state : {}; return made({ ...rest, ...(isObj(state) ? { state: look } : {}) }); };
const short = (t) => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36); };
const things = (...a) => a.some((l) => (l || []).some((o) => isObj(o) && o.id !== undefined));
const BIN = /^(bin|trash|gone)$/, inner = (e) => (e.id !== undefined ? e : Object.values(e).find((v) => isObj(v) && v.id !== undefined)); // a thing in the bin, bare or wrapped
// The same thing on both sides. Null: a drawing on it was changed on both, so there have to be two of it.
function joinOne(x, y, z, newer) {
  if (J(x) === J(y) || J(x) === J(z)) return y; if (J(y) === J(z)) return x;
  if (!isObj(x.parts) || !isObj(y.parts)) return made(x) === made(y) ? (newer === 'cloud' ? x : y) : z && made(x) === made(z) ? y : z && made(y) === made(z) ? x : null;
  const old = (z && z.parts) || {}, parts = {}, same9 = (a, b) => made(a || null) === made(b || null); // a horn drawn here and a tail drawn there belong to one unicorn
  for (const k of new Set([...Object.keys(x.parts), ...Object.keys(y.parts)])) {
    const a = x.parts[k], b = y.parts[k], c = old[k]; if (a && b && !same9(a, b) && !(z && (same9(a, c) || same9(b, c)))) return null;
    const v = same9(a, b) ? b : z && same9(a, c) ? b : z && same9(b, c) ? a : a || b; if (v) parts[k] = v;
  }
  const { parts: p1, ...a } = x, { parts: p2, ...b } = y, { parts: p3, ...c } = z || {}; return { ...joinAny(z ? c : undefined, a, b, newer, true, false), parts };
}
/** Things with an id, from both sides. `sure`: the other side grew out of `base`, so what is missing there was taken away there. */
function joinThings(base, cloud, local, newer, sure) {
  const M = (l) => new Map(l.filter(isObj).map((o) => [o.id, o])), b = M(base), c = M(cloud), l = M(local), out = [], extra = [];
  for (const id of new Set([...c.keys(), ...l.keys()])) { // the order of the cloud, on every device: two orders would send each other their own for ever
    const x = c.get(id), y = l.get(id), z = b.get(id);
    if (x && y) {
      const one = joinOne(x, y, z, newer); if (one) out.push(one); else { out.push(y); extra.push({ ...x, id: `${id}~${short(made(x))}` }); } // changed on both: both stay
    } else if (x) { if (!z || made(x) !== made(z)) out.push(x); } // gone here, unless it was changed there since
    else if (!z || !sure || made(y) !== made(z)) out.push(y);
  }
  const have = new Set(out.map((o) => o.id)); return [...out, ...extra.filter((o) => !have.has(o.id))];
}
function joinAny(b, c, l, newer, sure, top) {
  if (c === undefined) return sure && b !== undefined && J(l) === J(b) ? undefined : l; if (l === undefined) return b !== undefined && J(c) === J(b) ? undefined : c;
  if (J(c) === J(l) || J(c) === J(b)) return l; if (sure && J(l) === J(b)) return c;
  if (Array.isArray(c) && Array.isArray(l)) {
    const B = Array.isArray(b) ? b : []; if (things(B, c, l)) return joinThings(B, c, l, newer, sure);
    if (top && [...c, ...l].every((o) => isObj(o) || typeof o === 'string')) return lists(made, sure ? B : B.filter((o) => !l.some((q) => made(q) === made(o))), c, l);
  } else if (isObj(c) && isObj(l)) {
    const out = {}; for (const k of new Set([...Object.keys(c), ...Object.keys(l)])) { const v = joinAny(isObj(b) ? b[k] : undefined, c[k], l[k], newer, sure, false); if (v !== undefined) out[k] = v; } return out;
  }
  return newer === 'cloud' ? c : l;
}
/** One world from two devices. What the child made has to lie in arrays of things with an `id`, whatever the arrays are called. */
export function joinWorld(base, cloud, local, sure = true) {
  if (!isObj(cloud)) return local; if (!isObj(local)) return cloud; const newer = (cloud.at || 0) > (local.at || 0) ? 'cloud' : 'local', b = isObj(base) ? base : {}, out = {};
  for (const k of new Set([...Object.keys(cloud), ...Object.keys(local)])) { if (k === 'at' || k === 'now') continue; const v = joinAny(b[k], cloud[k], local[k], newer, sure, true); if (v !== undefined) out[k] = v; }
  { const [c, l, o] = [cloud.now, local.now, b.now].map((v) => v || null), v = !l || J(l) === J(o) || (c && c.job && !l.job && J(c) !== J(o)) ? c : l; if (v) out.now = v; } // what the finger is in the middle of: one or the other, never a mixture
  if (cloud.at || local.at) out.at = Math.max(cloud.at || 0, local.at || 0);
  const live = new Map(); for (const k in out) if (!BIN.test(k) && Array.isArray(out[k])) out[k].forEach((o) => { if (isObj(o) && o.id !== undefined) live.set(o.id, o); });
  for (const k in out) if (BIN.test(k) && Array.isArray(out[k])) out[k] = out[k].flatMap((e) => { // what is alive is not in the bin too; an older version of it there gets a name of its own
    const o = isObj(e) && inner(e), a = o && live.get(o.id); if (!a) return [e]; if (made(a) === made(o)) return []; const id = `${o.id}~${short(made(o))}`;
    return live.has(id) ? [] : [o === e ? { ...e, id } : Object.fromEntries(Object.entries(e).map(([n, v]) => [n, v === o ? { ...o, id } : v]))]; });
  return out;
}
const fit = (w, room) => { let s = J(w); if (s.length <= room) return s; const o = { ...w }; for (const k in o) if (BIN.test(k) && Array.isArray(o[k])) { o[k] = o[k].slice(); while (s.length > room && o[k].length) { o[k].shift(); s = J(o); } } return s; };
const grew = (from, to) => !!(from && to && (from.id === to.id || (to.past || []).includes(from.id)));
/** The text that is sent: the trees and every other world. `get(key)` reads a save, `keys` are all keys there are, `baseText` is the last common text. */
export function packSave(get, keys, baseText, newId = () => Math.random().toString(36).slice(2, 9)) {
  const parse = (s) => { try { return JSON.parse(s); } catch (e) { return null; } }, base = parse(baseText) || {}, W = {};
  for (const k of keys.filter((q) => WORLD.test(q)).sort()) { const v = parse(get(k)); if (isObj(v)) W[k] = v; }
  for (const k in base.worlds || {}) if (WORLD.test(k) && !W[k] && isObj(base.worlds[k])) W[k] = base.worlds[k]; // never taken in here (this device was updated just now): not thrown away
  let game = parse(get(KEY)); if (!Object.keys(W).length) return game ? J({ ...game, worlds: undefined }) : null; if (!game) { game = { ...base }; }
  const o = base.worlds && base.worlds.line, line = { id: newId(), past: o ? [...(o.past || []), o.id].slice(-300) : [] }; return J({ ...game, worlds: { line, ...W } });
}
/** Called by the app before the game starts. True: what is now saved here holds both sides, in every world. False: nothing was touched, it is tried again. */
export function takeIn(baseText, cloudText) {
  const read = (s) => { try { return JSON.parse(s); } catch (e) { return null; } }, apart = (d) => { if (!isObj(d)) return [d, null]; const { worlds, ...game } = d; return [game, isObj(worlds) ? worlds : null]; };
  const [cloud, cw] = apart(read(cloudText)); if (!cloud) return false; const [base, bw] = apart(read(baseText)), was = new Map(), put = (k, v) => { if (!was.has(k)) was.set(k, localStorage.getItem(k)); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); };
  const undo = () => { for (const k of was.keys()) localStorage.removeItem(k); for (const [k, v] of was) if (v !== null) localStorage.setItem(k, v); };
  try {
    const mine = localStorage.getItem(KEY), [local] = apart(read(mine)); let gone = false, sizes = [() => null];
    if (Object.keys(cloud).length) { const n = joinSaves(base, cloud, local); gone = local && trees(local).length && !trees(n).length; sizes = [() => J(n), () => J({ ...n, trash: [] })]; }
    const worlds = []; if (cw) { const sure = grew(bw && bw.line, cw.line); for (const k of Object.keys(cw).filter((q) => WORLD.test(q))) worlds.push([k, joinWorld(bw && bw[k], cw[k], read(localStorage.getItem(k)), sure)]); }
    // got from the cloud by a version that did not know worlds, and never shown here
    for (const k of Object.keys(bw || {})) if (WORLD.test(k) && isObj(bw[k]) && !(cw && cw[k]) && !read(localStorage.getItem(k))) worlds.push([k, bw[k]]);
    const ways = worlds.flatMap(([k]) => [k + '-old', k + '-bad']); // copies go before anything in a bin does
    // all or nothing: half a joined game would later look as if the other half had been thrown away
    for (const [i, f] of sizes.entries()) for (const room of [ROOM, ROOM - 1, 0]) try {
      if (i || room < ROOM) { undo(); put(KEY + '-old', null); for (const k of ways) put(k, null); } const g = f(); if (g !== null) put(KEY, g); for (const [k, w] of worlds) put(k, fit(w, room));
      if (gone) try { localStorage.setItem(KEY + '-old', mine); } catch (e) { /* no room for the way back */ } return true;
    } catch (e) { /* too big: try with less */ }
  } catch (e) { /* unreadable: leave everything as it is */ }
  undo(); return false;
}
