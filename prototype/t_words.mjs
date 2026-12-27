// Every language has every word, with its numbers, in a form that goes with them. No browser. node t_words.mjs
import { readFileSync, readdirSync } from 'node:fs';
globalThis.window = { LANG_OVERRIDE: 'en' };
globalThis.document = { documentElement: {} };
const { tables, pickLang } = await import('./words.js'),
  { pickVoice, voiceTags } = await import('./say.js');
let bad = 0;
const ok = (t, v) => (v || bad++, console.log(v ? '  ok  ' : ' FAIL ', t)),
  none = (t, l) => ok(t + (l.length ? ': ' + JSON.stringify(l.slice(0, 8)) : ''), !l.length),
  NEW = ['fr', 'it', 'es', 'ru', 'zh'],
  ALL = ['de', ...NEW],
  keys = Object.keys(tables.de),
  count = (s) => (s.match(/\{n\}/g) || []).length;
/** words.js as it is on a device with this language. */
const load = async (l) => ((window.LANG_OVERRIDE = l), import('./words.js?' + l));

// 1. what the game says is in the tables
const src = readdirSync('.').filter((f) => /^[a-z-]+\.js$/.test(f) && !/^(words|lab\.bundle|sound|stub|kitdemo)/.test(f)),
  said = new Set();
for (const f of src) {
  const s = readFileSync(f, 'utf8');
  for (const m of s.matchAll(/\btr\(\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`([^`]*)`)\s*\)/g)) said.add((m[1] ?? m[2] ?? m[3]).replace(/\\'/g, "'").replace(/\$\{(?:[^{}]|\{[^}]*\})*\}/g, '{n}'));
}
none(`${said.size} texts in tr() are known`, [...said].filter((k) => !Object.hasOwn(tables.de, k.replace(/\d+/g, '{n}')) && !Object.hasOwn(tables.de, k)));

for (const l of ALL) {
  const T = tables[l];
  none(l + ': every key', keys.filter((k) => !Object.hasOwn(T, k)));
  none(l + ': no key too many', Object.keys(T).filter((k) => !keys.includes(k)));
  none(l + ': nothing empty, no spaces at the ends', keys.filter((k) => !T[k] || T[k] !== T[k].trim() || / {2}/.test(T[k])));
  none(l + ': as many numbers', keys.filter((k) => count(k) !== count(T[k])));
  none(l + ': forms are written right', keys.filter((k) => /[{}|]/.test(T[k].replace(/\{n\}/g, '').replace(/\{(\d):([^{}|]+)((?:\|[^{}|]+){1,2})\}/g, (m, i) => (+i >= 1 && +i <= count(k) ? '' : m)))));
  none(l + ': nothing that breaks a label', keys.filter((k) => /["<>&\\]/.test(T[k].replace('<br>', '')) || /<br>/.test(k) !== /<br>/.test(T[k])));
  none(l + ': file names stay plain', keys.filter((k) => /\.jpg$/.test(k) && !/^[a-z-]+\.jpg$/.test(T[k])));
  none(l + ': a question stays a question', keys.filter((k) => /\?$/.test(k) && !/[?？]$/.test(T[k])));
}
const latin = (s) => s.replace(/iCloud|Apple|\.jpg|\{[^}]*\}|<br>/g, '').match(/[a-z]/i);
none('ru: no Latin letters left', keys.filter((k) => !/\.jpg$/.test(k) && latin(tables.ru[k])));
none('zh: no Latin letters left', keys.filter((k) => !/\.jpg$/.test(k) && latin(tables.zh[k])));
none('zh: Chinese marks', keys.filter((k) => !/\.jpg$/.test(k) && /[,;:?!()]/.test(tables.zh[k].replace(/\{[^}]*\}/g, ''))));
none('fr, it, es: no Cyrillic', ['fr', 'it', 'es'].flatMap((l) => keys.filter((k) => /[Ѐ-ӿ]/.test(tables[l][k]))));
none('es: both marks', keys.filter((k) => (tables.es[k].match(/[¿¡]/g) || []).length !== (tables.es[k].match(/[?!]/g) || []).length));
none('fr: a space that holds before ? ! : ;', keys.filter((k) => /[^\u00a0][?!:;]/.test(tables.fr[k].replace(/\{\d:/g, '{'))));
const SAME = new Set(['triangle', 'rectangle', 'Moustache', 'Zigzag', 'Orange', 'Turquoise', 'tree-card.jpg', 'tree-card-back.jpg', 'Locs']);
for (const l of NEW) none(l + ': nothing left in English', keys.filter((k) => tables[l][k] === k && !SAME.has(k)));

// 2. sentences with numbers, 0 to 120
const ROWS = (a, b) => `${a} rows of ${b}: how many?`, WENT = (a, b) => `There were ${a}, and ${b} went away. How many are left?`, MORE = (a, b) => `${a} and ${b} more: how many?`;
const ruForm = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? b : c),
  one = (n, a, b) => (n === 1 ? a : b),
  oneFr = (n, a, b) => (n < 2 ? a : b);
const WANT = {
  en: { rows: (a, b) => `${a} ${one(a, 'row', 'rows')} of ${b}: how many?`, went: (a, b) => `There ${one(a, 'was', 'were')} ${a}, and ${b} went away. How many are left?`, more: MORE },
  de: { rows: (a, b) => `${a} ${one(a, 'Reihe', 'Reihen')} mit je ${b}: Wie viele sind das?`, went: (a, b) => `Es ${one(a, 'war', 'waren')} ${a}, und ${b} ${one(b, 'ist', 'sind')} weg. Wie viele sind noch da?`, more: (a, b) => `${a} und noch ${b}: Wie viele sind das?` },
  fr: { rows: (a, b) => `${a} ${oneFr(a, 'rangée', 'rangées')} de ${b}\u00a0: combien en tout\u00a0?`, went: (a, b) => `Il y en avait ${a}, et ${b} ${oneFr(b, 'est parti', 'sont partis')}. Combien en reste-t-il\u00a0?`, more: (a, b) => `${a} et encore ${b}\u00a0: combien en tout\u00a0?` },
  it: { rows: (a, b) => `${a} ${one(a, 'fila', 'file')} da ${b}: quanti sono in tutto?`, went: (a, b) => `Ce n’${one(a, 'era', 'erano')} ${a} e ${b} ${one(b, 'è andato', 'sono andati')} via. Quanti ne restano?`, more: (a, b) => `${a} e ancora ${b}: quanti sono in tutto?` },
  es: { rows: (a, b) => `${a} ${one(a, 'fila', 'filas')} de ${b}: ¿cuántos son?`, went: (a, b) => `Había ${a} y se ${one(b, 'fue', 'fueron')} ${b}. ¿Cuántos quedan?`, more: (a, b) => `${a} y ${b} más: ¿cuántos son?` },
  ru: { rows: (a, b) => `${a} ${ruForm(a, 'ряд', 'ряда', 'рядов')} по ${b}. Сколько всего?`, went: (a, b) => `Было ${a}, ушло ${b}. Сколько осталось?`, more: (a, b) => `${a} и ещё ${b}. Сколько всего?` },
  zh: { rows: (a, b) => `有${a}排，每排${b}个，一共有几个？`, went: (a, b) => `原来有${a}个，走了${b}个，还剩几个？`, more: (a, b) => `${a}个，再加${b}个，一共有几个？` },
};
for (const l of Object.keys(tables)) {
  const { t, lang } = await load(l), wrong = [], left = [];
  for (let a = 0; a <= 120; a++)
    for (const b of new Set([0, 1, 2, 3, 5, 11, 21, a, 120 - a])) for (const [k, en] of [['rows', ROWS], ['went', WENT], ['more', MORE]]) { const s = t(en(a, b)); if (s !== WANT[l][k](a, b)) wrong.push(s); }
  for (let a = 0; a <= 120; a++)
    for (const k of keys.filter((x) => x.includes('{n}'))) { const s = t(k.replace(/\{n\}/g, a)); if (/[{}|]|undefined/.test(s) || (s.match(/\d+/g) || []).join() !== Array(count(k)).fill(a).join()) left.push(s); }
  ok(l + ' is on', lang === l);
  none(l + ': the three sums, 0 to 120', wrong);
  none(l + ': every sentence with a number, 0 to 120', left);
  const mic = (n) => t(keys.find((k) => k.startsWith('The microphone listens')).replace('{n}', n));
  if (l === 'ru') ok('ru: 1 секунды, 2 секунд, 21 секунды, 30 секунд', [1, 2, 21, 30].every((n, i) => mic(n).includes(`${n} ${['секунды', 'секунд', 'секунды', 'секунд'][i]}.`)));
  ok(l + ': numbers given apart', t('Card {n}', { n: 7 }) === t('Card 7') && t('{x} apples', { x: 2 }) === '2 apples' && t('Not in any table 5') === 'Not in any table 5');
  console.log('       ' + t(ROWS(2, 2)) + ' | ' + t(WENT(5, 1)) + ' | ' + t(MORE(1, 1)));
}

// 3. which language
for (const [l, w] of [[['zh-Hans'], 'zh'], [['zh-Hans-CN'], 'zh'], [['zh-CN'], 'zh'], [['zh-SG'], 'zh'], [['zh'], 'zh'], [['zh_CN'], 'zh'], [['zh-Hans-HK'], 'zh'], [['zh-Hant'], 'zh'], [['zh-TW', 'fr-FR'], 'fr'], [['zh-HK', 'en-US'], 'en'], [['zh-Hant-TW', 'nl'], 'zh'], [['de'], 'de'], [['de-AT'], 'de'], [['DE-de'], 'de'], [['fr-CA'], 'fr'], [['it'], 'it'], [['es-419'], 'es'], [['ru-UA'], 'ru'], [['pl', 'ru'], 'ru'], [['pl'], 'en'], [['den'], 'en'], [['en-GB', 'de'], 'en'], [[], 'en'], [[undefined], 'en'], [['constructor'], 'en']])
  ok(`${l.join(', ') || 'nothing'} -> ${w}`, pickLang(l) === w);
await load('zh-Hans');
ok('the page says zh-Hans', document.documentElement.lang === 'zh-Hans');

// 4. which voice
const V = ['en-US', 'de-DE', 'zh-HK', 'zh-CN', 'zh-TW', 'es-MX', 'es-ES', 'fr-CA', 'fr-FR', 'it-IT', 'ru_RU'].map((lang) => ({ lang })),
  v = (code, wish, l = V) => pickVoice(l, voiceTags(code, wish))?.lang;
ok('voices: ' + [v('zh'), v('es'), v('es', 'es-MX'), v('es', 'es-419'), v('es', 'es-AR'), v('es', 'es-ES'), v('fr'), v('it'), v('ru'), v('de'), v('en')], [v('zh'), v('es'), v('es', 'es-MX'), v('es', 'es-419'), v('es', 'es-AR'), v('es', 'es-ES'), v('fr'), v('it'), v('ru'), v('de'), v('en')].join() === 'zh-CN,es-ES,es-MX,es-MX,es-MX,es-ES,fr-FR,it-IT,ru_RU,de-DE,en-US');
ok('no voice: silent', !v('ru', '', V.slice(0, 3)) && !v('zh', '', V.slice(0, 3)) && v('fr', '', [{ lang: 'fr-CA' }]) === 'fr-CA');

// 5. the texts of the system
const ios = '../ios/App/', dir = { en: 'en', de: 'de', fr: 'fr', it: 'it', es: 'es', ru: 'ru', zh: 'zh-Hans' }, plist = readFileSync(ios + 'Info.plist', 'utf8'), regions = readFileSync('../ios/make-project.sh', 'utf8').match(/knownRegions = \(([^)]*)/)[1];
for (const l in dir) {
  const o = Object.fromEntries([...readFileSync(`${ios}${dir[l]}.lproj/InfoPlist.strings`, 'utf8').matchAll(/^"(\w+)" = "([^"]+)";$/gm)].map((m) => [m[1], m[2]]));
  ok(l + ': camera, microphone, photos, name', ['NSCameraUsageDescription', 'NSMicrophoneUsageDescription', 'NSPhotoLibraryAddUsageDescription'].every((k) => o[k]) && o.CFBundleDisplayName === (l === 'de' ? 'Malwunder' : 'Wakey Doodle') && plist.includes(`<string>${dir[l]}</string>`) && regions.replace(/"/g, '').split(', ').includes(dir[l]));
}
console.log(bad ? bad + ' wrong' : 'all right');
process.exit(bad ? 1 : 0);
