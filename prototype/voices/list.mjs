// Every text the game can speak, taken from the game itself. node voices/list.mjs de -> JSON [{ text, say }]
// text: exactly what say() hands on, the key in the pack. say: the same spelled out, what is recorded. star: true if it is a name the star says (names.mjs).
const lang = process.argv[2] || 'en';
globalThis.window = { LANG_OVERRIDE: lang };
globalThis.document = { documentElement: {} };
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { SKILLS, makeTask } = await import('../learn.js'),
  { spoken } = await import('../learn-ui.js'),
  { plain } = await import('../say.js'),
  { aloud } = await import('./numbers.mjs'),
  { names } = await import('./names.mjs'),
  { t } = await import('../words.js');
/** A made-up chance that is the same every time. The rarest text of all comes once in about 750 tasks of its step, and each step is asked for 60000 of them. */
export function* tasks(each = 60000, seed = 7) {
  let s = seed;
  const rnd = () => (((s = (s * 1664525 + 1013904223) >>> 0) ^ (s >>> 15)) >>> 0) / 4294967296;
  for (const age of Object.keys(SKILLS))
    for (let step = 0; step < 3; step++)
      for (const skill of SKILLS[age]) {
        const steps = { [age]: Object.fromEntries(SKILLS[age].map((k) => [k, { step, run: 0 }]))};
        // the skill is the first thing makeTask draws
        const l = SKILLS[age], i = l.indexOf(skill);
        for (let n = 0; n < each / l.length; n++) {
          let first = true;
          yield makeTask(age, steps, null, () => (first ? ((first = false), (i + 0.5) / l.length) : rnd()));
        }
      }
}
/** The names the star says, as they stand in the pack. */
export const starTexts = () => new Set(names().map((n) => plain(t(n))));
export function texts(seed) {
  const all = new Set();
  for (const t of tasks(60000, seed)) for (const s of spoken(t)) all.add(plain(s));
  for (const n of starTexts()) all.add(n);
  return [...all].sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
}
if (import.meta.url === new URL(process.argv[1], 'file://').href) {
  const star = starTexts(),
    out = JSON.stringify(texts(+process.argv[3] || 7).map((text) => ({ text, say: aloud(text, lang), star: star.has(text) || undefined })));
  process.stdout.write(out);
}
