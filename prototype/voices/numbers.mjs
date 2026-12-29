// Whole numbers from 0 to 199 as words, so that no speech service has to guess how to read a digit. t_voices.mjs compares them with the number words of the system.
const EN = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '),
  EN10 = ', ,twenty,thirty,forty,fifty,sixty,seventy,eighty,ninety'.split(','),
  DE = 'null eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn'.split(' '),
  DE10 = ',,zwanzig,dreißig,vierzig,fünfzig,sechzig,siebzig,achtzig,neunzig'.split(','),
  FR = 'zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf'.split(' '),
  FR10 = ',,vingt,trente,quarante,cinquante,soixante'.split(','),
  IT = 'zero uno due tre quattro cinque sei sette otto nove dieci undici dodici tredici quattordici quindici sedici diciassette diciotto diciannove'.split(' '),
  IT10 = ',,venti,trenta,quaranta,cinquanta,sessanta,settanta,ottanta,novanta'.split(','),
  ES = 'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'.split(' '),
  ES10 = ',,,treinta,cuarenta,cincuenta,sesenta,setenta,ochenta,noventa'.split(','),
  RU = 'ноль один два три четыре пять шесть семь восемь девять десять одиннадцать двенадцать тринадцать четырнадцать пятнадцать шестнадцать семнадцать восемнадцать девятнадцать'.split(' '),
  RU10 = ',,двадцать,тридцать,сорок,пятьдесят,шестьдесят,семьдесят,восемьдесят,девяносто'.split(','),
  ZH = '零一二三四五六七八九'.split('');
const rest = (n, f, none, some) => (n === 100 ? none : some + f(n - 100));
const F = {
  en: (n) => (n >= 100 ? rest(n, F.en, 'one hundred', 'one hundred ') : n < 20 ? EN[n] : EN10[(n / 10) | 0] + (n % 10 ? '-' + EN[n % 10] : '')),
  de: (n) => (n >= 100 ? rest(n, F.de, 'einhundert', 'einhundert') : n < 20 ? DE[n] : (n % 10 ? (n % 10 === 1 ? 'ein' : DE[n % 10]) + 'und' : '') + DE10[(n / 10) | 0]),
  fr(n) {
    if (n >= 100) return rest(n, F.fr, 'cent', 'cent ');
    if (n < 20) return FR[n];
    if (n < 70) return FR10[(n / 10) | 0] + (n % 10 === 1 ? ' et un' : n % 10 ? '-' + FR[n % 10] : '');
    if (n < 80) return 'soixante' + (n === 71 ? ' et onze' : '-' + FR[n - 60]);
    return n === 80 ? 'quatre-vingts' : 'quatre-vingt-' + FR[n - 80];
  },
  it(n) {
    if (n >= 100) return n === 103 ? 'centotré' : n === 108 ? 'centotto' : rest(n, F.it, 'cento', 'cento');
    if (n < 20) return IT[n];
    const t = IT10[(n / 10) | 0], o = n % 10;
    return (o === 1 || o === 8 ? t.slice(0, -1) : t) + (o ? (o === 3 ? 'tré' : IT[o]) : '');
  },
  es: (n) => (n >= 100 ? rest(n, F.es, 'cien', 'ciento ') : n < 30 ? ES[n] : ES10[(n / 10) | 0] + (n % 10 ? ' y ' + ES[n % 10] : '')),
  ru: (n) => (n >= 100 ? rest(n, F.ru, 'сто', 'сто ') : n < 20 ? RU[n] : RU10[(n / 10) | 0] + (n % 10 ? ' ' + RU[n % 10] : '')),
  zh(n) {
    if (n >= 100) return n === 100 ? '一百' : '一百' + (n < 110 ? '零' + ZH[n - 100] : (n < 120 ? '一' : '') + F.zh(n - 100));
    const t = (n / 10) | 0, o = n % 10;
    return n < 10 ? ZH[n] : (t > 1 ? ZH[t] : '') + '十' + (o ? ZH[o] : '');
  },
};
export const LANGS = Object.keys(F);
export const word = (n, lang) => F[lang](+n);
const end = (s, dot) => (/[.!?…。！？]$/.test(s) ? s : s + dot);
// Words that nobody can tell alone, not even a listener: they are said with one more word. What is written stays as it is.
const FULLER = {
  en: { 'Clothes before these': 'The clothes from before' },
  fr: { 'Dessiner qui est dans l’œuf': 'Dessiner celui qui est dans l’œuf', Tresses: 'Des tresses', Peau: 'La peau', Queue: 'La queue' },
  it: { 'Una gonna': 'Una bella gonna', 'A modo tuo': 'Come piace a te' },
  ru: { Лес: 'Зимний лес', Плащ: 'Красивый плащ', круг: 'Это круг' },
  zh: { 绗缝: '绗缝的布料', 扔掉这出戏: '把这出戏扔掉' },
};
/** What is on the screen, as it is read aloud: the same meaning, only spelled out. */
export function aloud(text, lang) {
  text = (FULLER[lang] || {})[text] || text;
  // before a measure word two is liǎng: 两个, 两排. Twelve stays 十二.
  if (lang === 'zh') return end(text.replace(/(\d+)([个排]?)/g, (m, n, unit) => (n === '2' && unit ? '两' : word(n, lang)) + unit), '。');
  // one that went away takes the masculine in Russian; the sentence on the screen says "ушло 1"
  if (lang === 'ru') text = text.replace(/ушло 1(?!\d)/, 'ушёл 1');
  const s = text.replace(/\d+/g, (n) => word(n, lang)).replace(/\u00a0/g, ' ');
  return end(s[0].toLocaleUpperCase(lang) + s.slice(1), '.');
}
