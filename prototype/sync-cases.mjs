// Real saves of the three worlds (made by t_saves.mjs) and one change of every kind in them. For u_sync.mjs and swift-sync-test.
import { readFileSync } from 'node:fs';
export const REAL = JSON.parse(readFileSync(new URL('./saves-real.json', import.meta.url), 'utf8'));
/** One change of every kind of value there is in a save: [where, the changed save]. */
export function changes(save) {
  const out = new Map(), walk = (v, p) => { const g = p.map((k) => (typeof k === 'number' ? '#' : k)).join('.').replace(/#(\.#)+/g, '##');
    if (v && typeof v === 'object') { Object.keys(v).forEach((k) => walk(v[k], [...p, Array.isArray(v) ? +k : k])); return; }
    const world9 = p[0] === 'things' ? `${save.things[p[1]].kind}:` : ''; if (out.has(world9 + g) || p.at(-1) === 'id' || p.at(-1) === 'kind') return;
    const c = JSON.parse(JSON.stringify(save)); let o = c; p.slice(0, -1).forEach((k) => { o = o[k]; }); o[p.at(-1)] = typeof v === 'number' ? v + 1 : typeof v === 'boolean' ? !v : `${v}!`; out.set(world9 + g, [p, c]); };
  walk(save, []); return out;
}
