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
/** Called by the app before the game starts. True: what is now saved here holds both sides. */
export function takeIn(baseText, cloudText) {
  const read = (s) => { try { return JSON.parse(s); } catch (e) { return null; } }, cloud = read(cloudText), mine = localStorage.getItem(KEY); if (!cloud) return false;
  const local = read(mine), n = joinSaves(read(baseText), cloud, local), gone = local && trees(local).length && !trees(n).length;
  for (const f of [() => n, () => ({ ...n, trash: [] })]) try { localStorage.setItem(KEY, J(f())); if (gone) try { localStorage.setItem(KEY + '-old', mine); } catch (e) { /* no room for the way back */ } return true; } catch (e) { /* too big: try with less */ }
  if (mine) localStorage.setItem(KEY, mine); return false;
}
