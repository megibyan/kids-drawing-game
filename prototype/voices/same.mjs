// Is what a listener wrote the same as what should be said? Numbers have to be equal and in the same order; the other words too, without signs and accents of spelling.
import { word, LANGS } from './numbers.mjs';
const tables = {};
/** Number words to digits, the longest first, so that vingt-quatre is not 20 and 4. */
function table(lang) {
  if (tables[lang]) return tables[lang];
  const l = [];
  for (let n = 0; n < 200; n++) l.push([bare(word(n, lang)), n]);
  if (lang === 'de') l.push(['ein', 1], ['hundert', 100], ...Array.from({ length: 99 }, (_, i) => ['hundert' + bare(word(i + 1, 'de')), 101 + i]));
  if (lang === 'fr') l.push(['une', 1]);
  if (lang === 'es') l.push(['un', 1], ['una', 1]);
  if (lang === 'it') l.push(['un', 1], ['una', 1]);
  if (lang === 'ru') l.push(['одна', 1], ['одно', 1], ['две', 2]);
  if (lang === 'zh') l.push(['两', 2]);
  if (lang === 'en') l.push(['hundred', 100], ['a hundred', 100], ...Array.from({ length: 99 }, (_, i) => ['one hundred and ' + bare(word(i + 1, 'en')), 101 + i]));
  return (tables[lang] = l.sort((a, b) => b[0].length - a[0].length));
}
const bare = (s) => s.toLowerCase().normalize('NFD').replace(/(?<=\p{Script=Latin})\p{M}/gu, '').normalize('NFC').replace(/ё/g, 'е').replace(/ß/g, 'ss').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export function form(text, lang) {
  // words that sound alike and are written differently
  text = text.normalize('NFKC');
  if (lang === 'zh') text = text.replace(/\s/g, '').replace(/一共[由幽]/g, '一共有').replace(/[在再][家加]/g, '再加');
  if (lang === 'es') text = text.replace(/cu[aá]nto son/gi, 'cuántos son');
  if (lang === 'ru') text = text.replace(/(^|\s)и\s+(еще|ще|e еще)(?=\s)/gi, '$1и ещё');
  if (lang === 'en') text = text.replace(/colour/gi, 'color');
  if (lang === 'de') text = text.replace(/darauf setzen/gi, 'daraufsetzen').replace(/\bStil\b/g, 'Stiel');
  if (lang === 'fr') text = text.replace(/(dessiner) ses\b/gi, '$1 ces').replace(/, et une?\b/gi, ' et 1').replace(/^(un|1) (au|o)\b/i, 'un haut');
  if (lang === 'ru') text = text.replace(/с начала/gi, 'сначала');
  let s = bare(text.replace(/\b\d\d:\d\d(:\d\d)?\s/g, (m) => (m.startsWith('00:0') && m.length < 7 ? ' ' : m))); // times some listeners put in front
  if (lang === 'zh') {
    s = s.replace(/ /g, '');
    for (const [w, n] of table(lang)) s = s.replaceAll(w, ` ${n} `);
  } else for (const [w, n] of table(lang)) s = s.replace(new RegExp(`(?<![\\p{L}\\p{N}])${w}(?![\\p{L}\\p{N}])`, 'gu'), ` ${n} `);
  s = s.replace(/\s+/g, ' ').trim();
  return lang === 'zh' ? s.replace(/(?<!\d) | (?!\d)/g, '') : s;
}
export const same = (heard, x) => {
  // a number alone is sometimes written like a time: 00:13
  const n = form(x.say, x.lang), t = /^(?:00:)+0*(\d+)$/.exec(heard.text.trim());
  if (/^\d+$/.test(n) && t) return t[1] === n;
  // which language a listener names does not matter when it wrote exactly these words: a foreign reading is written down as other words
  return form(heard.text, x.lang) === form(x.say, x.lang);
};
export { LANGS };
