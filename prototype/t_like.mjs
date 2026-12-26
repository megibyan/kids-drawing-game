// The whole way: what the camera measured (as the app sends it) -> likeness.js -> dress-face.js. Without a browser:  node t_like.mjs
import { build } from 'esbuild';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
mkdirSync('out', { recursive: true });
await build({ stdin: { contents: "export * from './likeness.js'; export { withLook } from './dress-body.js'; export { NUMBERS } from './dress-face.js'", resolveDir: '.' }, bundle: true, format: 'esm', platform: 'node', outfile: 'out/like9.mjs', logLevel: 'error', loader: { '.jpg': 'dataurl', '.png': 'dataurl', '.webp': 'dataurl' } });
const { likeness, SHAPE, withLook, NUMBERS } = await import(pathToFileURL('out/like9.mjs').href);
let bad = 0;
const ok = (n, v) => { if (!v) bad++; console.log(v ? '  ok  ' : ' FAIL ', n); };
const K = { hair: 'puffs', hairC: 0x1b1412, skin: 0x5a3320, iris: 0x3a2214 }, // the child who stood on the stage: dark
  M = { skin: '#e8b998', hair: '#6b4a30', hairSure: 1, iris: '#5b7f9b', bald: 0, len: 0.12, curl: 0.1, up: 0.1, glasses: 0, light: 0.9, browC: '#5a3d28', beard: 0, top: 2, vol: 0, grown: 1 };
const doll = (m, was = {}) => withLook(K, likeness(m, was).look);
const lum = (c) => { const n = typeof c === 'string' ? parseInt(c.slice(1), 16) : c; return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; };
ok('both sides know the same numbers', SHAPE.every((k) => !NUMBERS || NUMBERS.includes(k)));
const a = doll({ ...M, shape: { noseHump: 2.5, noseBend: 1.5, noseBig: 1, wide: -1 } });
ok(`a light skin is light, not that of the child on the stage (${lum(a.skin).toFixed(2)})`, lum(a.skin) > 0.6);
ok('the hump arrives ' + a.f.noseHump, a.f.noseHump >= 0.5);
ok('the bend arrives at the same side ' + a.f.noseBend, a.f.noseBend >= 0.25);
ok('a narrow face is narrow ' + a.f.wide, a.f.wide < -0.3);
ok('parted at the left of the mirror: the doll parts at the left of the picture (its 3)', a.top === 3);
ok('a grown-up has the nose of one', a.grown === 1);
for (const k of SHAPE) {
  const p = doll({ ...M, shape: { [k]: 3 } }).f[k], n = doll({ ...M, shape: { [k]: -3 } }).f[k];
  if (!(p >= 0.5 && n <= -0.5)) ok(`${k} arrives both ways: ${p} ${n}`, false);
}
ok('every number arrives both ways', !bad);
const flat = doll({ ...M, shape: Object.fromEntries(SHAPE.map((k) => [k, 0])) });
ok('somebody quite average is measured too, not the doll of before', !!flat.f && !Object.keys(flat.f).length);
ok('a beard comes, with its colour', (() => { const d = doll({ ...M, beard: 4, beardC: '#4a3020' }); return d.beard === 4 && d.beardC !== undefined; })());
ok('nothing measured: no face is invented', !likeness({}, {}).look.f && likeness({}, {}).look.skin === undefined);
console.log(bad ? `  ${bad} FAILED` : '  all fine');
process.exit(bad ? 1 : 0);
