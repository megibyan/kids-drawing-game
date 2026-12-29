// What the star says about the buttons (hints.js): every name it can show, taken from the sources of the game. All of them are to be recorded (list.mjs);
// one without a recording is shown and not said (say.js never uses a voice of the device), and t_voices.mjs fails for it.
// A new file that makes buttons of a world belongs into FROM; a name put together with a number or a word belongs into BUILT.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
// run by itself (below): words.js takes its language from these as it is read
const MAIN = !!process.argv[1] && import.meta.url === new URL(process.argv[1], 'file://').href,
  ONE = MAIN ? process.argv[2] : undefined;
if (MAIN) {
  globalThis.window = { LANG_OVERRIDE: ONE || 'en' };
  globalThis.document = { documentElement: {} };
  globalThis.localStorage = { getItem: () => null, setItem() {} };
}
const { tables } = await import('../words.js');
const FROM = ('ui worldkit worldkit-ui hints wants dress dress-play dress-talk dress-stage dress-avatar dress-mirror dress-tune creature-look ' +
    'garden garden-play garden-want wild wild-life wild-close wild-journey').split(' '),
  // words of the page for grown-ups, labels on the picture of the places, and what is only read by a screen reader
  NOT = /iCloud|Apple account|Only this device|Record voices|settings|recording|Recording|For grown-ups|[Cc]lear |cleared|Dotted|stays|stay on|space for this game|New things|tidy|robin|A finger shows|What was played|Not now|Press and hold|may use the camera|^The magic mirror$|The child|own voice|Your child|Drawing area|Photo for|^Dress-up$|Dinosaurs and|Drawings|^chosen$|^Garden$|What do the pictures/;
const to = (n) => Array.from({ length: n }, (_, i) => i + 1);
// names that stand nowhere in one piece (ui.js, game.js). A child can make any number of toys; twenty are recorded. Six of its own snowflakes are kept at most
const BUILT = [
  ...['star', 'heart', 'cat', 'fish', 'rocket', 'ball'].map((k) => `Trace a ${k}`),
  ...['heart', 'star'].map((k) => `Little ${k}s instead of needles`),
  ...['snowflake you drew', 'fireworks', 'glowing lights', 'falling snow'].map((k) => `Take away the ${k}`),
  'Toy you were making',
  ...to(20).map((n) => `Toy ${n} you made`),
  ...to(6).map((n) => `Change snowflake ${n}`),
];
export function names() {
  const all = new Set(BUILT);
  for (const f of FROM)
    for (const m of readFileSync(new URL(`../${f}.js`, import.meta.url), 'utf8').matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) if (tables.de[m[1]] !== undefined && !NOT.test(m[1])) all.add(m[1]);
  return [...all];
}

// node voices/names.mjs > ../docs/voices-to-record.md   (from prototype/) says for every name and language whether its pack has a clip
if (MAIN) {
  // the words take their language when they are first read: one process for each
  if (ONE) {
    const { t } = await import('../words.js'),
      { openPack, plain } = await import('../say.js'),
      f = new URL(`../../ios/App/voices/${ONE}.voice`, import.meta.url);
    const b = existsSync(f) ? readFileSync(f) : null,
      clip = b && openPack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
    process.stdout.write(JSON.stringify(names().map((n) => { const c = clip && clip(plain(t(n))); return [plain(t(n)), clip ? !!c && c.byteLength >= 500 : null]; })));
  } else {
    const { LANGS } = await import('./numbers.mjs'),
      all = names(),
      has = LANGS.map((l) => JSON.parse(execFileSync(process.execPath, [fileURLToPath(import.meta.url), l], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))),
      rows = all.map((n, i) => [n, has.map((h) => h[i][1])]).sort((a, b) => a[1].filter(Boolean).length - b[1].filter(Boolean).length || a[0].localeCompare(b[0], 'en', { numeric: true }));
    console.log('Names the helper star can show, and whether each language has a recording of it; a name without one is shown and not said.');
    console.log('Made by `node voices/names.mjs > ../docs/voices-to-record.md`, run in `prototype/` with the packs in `ios/App/voices/`.');
    console.log(`\n${all.length} English names (two that are alike in another language share one recording there).\n`);
    for (const [i, l] of LANGS.entries()) console.log(`- ${l}: ${has[i][0][1] === null ? 'no pack on the machine that made this file' : `${new Set(has[i].filter((h) => !h[1]).map((h) => h[0])).size} recordings missing (${has[i].filter((h) => !h[1]).length} English names)`}`);
    console.log(`\n| Name | ${LANGS.join(' | ')} |\n|---|${LANGS.map(() => '---|').join('')}`);
    for (const [n, h] of rows) console.log(`| ${n} | ${h.map((v) => (v === null ? '?' : v ? 'yes' : 'no')).join(' | ')} |`);
  }
}
