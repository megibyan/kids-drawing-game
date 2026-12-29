// Every text the game can speak has a recording, in every language. node t_voices.mjs [folder with the packs]
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LANGS, word, aloud } from './voices/numbers.mjs';
import { form, same } from './voices/same.mjs';
const HERE = fileURLToPath(new URL('.', import.meta.url)), DIR = process.argv[2] || HERE + '../ios/App/voices/';
// doubtful recordings are not shipped. There is no voice of the device: such a text is silent, and is flagged here like any other without a clip
const OUT = JSON.parse(readFileSync(HERE + 'voices/left-out.json', 'utf8'));
let bad = 0;
const ok = (n, c) => (c || bad++, console.log(c ? '  ok  ' : ' FAIL ', n));
// the browser's reader, with a page that does not exist
globalThis.window = { LANG_OVERRIDE: 'en' }; globalThis.document = { documentElement: {} };
const { openPack } = await import('./say.js');
let all = 0;
for (const lang of LANGS) {
  // another seed than the recordings were listed with: chance must not decide which texts there are
  const list = JSON.parse(execFileSync(process.execPath, [HERE + 'voices/list.mjs', lang, '11'], { encoding: 'utf8', maxBuffer: 1e8 })), f = `${DIR}/${lang}.voice`;
  if (!existsSync(f)) { ok(`${lang}: there is a pack`, false); continue; }
  const b = readFileSync(f), clip = openPack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  all += b.length;
  const out = new Set(OUT[lang] || []), without = list.filter((x) => { const c = clip(x.text); return !c || c.byteLength < 500; });
  ok(`${lang}: none of the ${out.size} doubtful ones is in the pack`, [...out].every((t) => !clip(t)));
  ok(`${lang}: ${list.length} texts, ${without.length} without a clip (they stay silent): ${without.slice(0, 3).map((x) => x.text + (out.has(x.text) ? ' (left out)' : '')).join(' | ')}`, !without.length);
  // the star shows the name of every button and can only say what was recorded (names.mjs)
  const star = list.filter((x) => x.star), mute = without.filter((x) => x.star);
  ok(`${lang}: ${star.length} names of the star, ${mute.length} without a clip: ${mute.slice(0, 5).map((x) => x.text).join(' | ')}`, star.length > 250 && !mute.length);
  // two different numbers must never share a clip
  const at = new Map();
  let twice = 0;
  for (const x of list) { const c = clip(x.text), k = c && Buffer.from(c).toString('base64'); if (!c) continue; if (at.has(k) && at.get(k) !== x.say) twice++; at.set(k, x.say); }
  ok(`${lang}: no two texts share a sound by mistake`, !twice);
  ok(`${lang}: no digit is left for a machine to read`, list.every((x) => !/\d/.test(x.say)));
}
// 45 MB were accepted by the owner on 2026-12-29, when the star's deeper button names brought the packs to 40.1 MB:
// the limits before (25, then 30) were round numbers, no rule of Apple, and below 16 kbit/s the high sounds are gone
ok(`all packs together ${(all / 1e6).toFixed(1)} MB, 45 at most`, all <= 45e6);
// the game speaks only from its own recordings: no code of it may name a voice of the device
const code = ['./', '../ios/App/'].flatMap((d) => readdirSync(HERE + d).filter((f) => /^(?!t_|lab\.bundle).*\.(js|swift)$/.test(f)).map((f) => d + f)),
  device = code.filter((f) => /speechSynthesis|SpeechSynthesis|AVSpeechSynthesi|AVSpeechUtterance/.test(readFileSync(HERE + f, 'utf8')));
ok(`no voice of the device in ${code.length} files of the game: ${device.join(' ')}`, code.length > 20 && !device.length);
// whoever adds a speak() to the tasks has to tell spoken() about it
const ui = readFileSync(HERE + 'learn-ui.js', 'utf8'), calls = [...ui.matchAll(/\bspeak\((.*?)\)[;,)]/g)].map((m) => m[1]).sort();
ok('what openTask speaks is what spoken() lists: ' + calls.join(' ; '), JSON.stringify(calls) === JSON.stringify(['String(from + i + 1', 'String(n', 'String(v', 'cheer(task', 'text', 'text', 'text'].sort()));
ok('two before a measure word', aloud('2个，再加12个，一共有几个？', 'zh') === '两个，再加十二个，一共有几个？' && aloud('2', 'zh') === '二。');
ok('one that went away, in Russian', aloud('Было 5, ушло 1. Сколько осталось?', 'ru') === 'Было пять, ушёл один. Сколько осталось?' && aloud('Было 15, ушло 11. Сколько осталось?', 'ru').includes('ушло одиннадцать'));
// the checking of recordings itself: every number is told from every other one
for (const lang of LANGS) {
  const l = Array.from({ length: 120 }, (_, i) => form(word(i + 1, lang), lang));
  ok(`${lang}: number words are read back as their numbers`, l.every((v, i) => v === String(i + 1)));
}
ok('a wrong number is noticed', !same({ language: 'de', text: '4 und noch 40: Wie viele sind das?' }, { lang: 'de', say: 'Vier und noch vierzehn: Wie viele sind das?' }) && !same({ language: 'fr', text: '80 17' }, { lang: 'fr', say: 'Quatre-vingt-dix-sept.' }));
console.log(bad ? bad + ' wrong' : 'all good');
process.exit(bad ? 1 : 0);
