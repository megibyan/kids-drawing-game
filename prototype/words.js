// Words in the player's language. The English text is the key; anything missing from the table stays English.
// Only what is shown or read aloud goes through t(). What is saved or compared (toy names, colour names, ids) stays English.
// A number in the text matches {n}: 'Card 3' finds 'Card {n}'. A word that goes with a number: '{n} {1:Reihe|Reihen}' takes its form from the first
// number, {2:...} from the second; two forms are one|other, three are one|few|many (Russian). No other way of counting is needed so far. In the game it is imported as tr, because t is often time there.
import KIT from './words-kit.js'; import GARDEN from './words-garden.js'; import WILD from './words-wild.js'; import DRESS from './words-dress.js'; import CREATURES from './words-creatures.js';
// the other languages have one file each
import FR from './words-fr.js'; import IT from './words-it.js'; import ES from './words-es.js'; import RU from './words-ru.js'; import ZH from './words-zh.js';
import SHOP from './words-shop.js'; // the shop for grown-ups: all languages in one file
const XMAS = {
  // places, finishes, colours
  'Dining room': 'Esszimmer', Forest: 'Wald', 'Toy table': 'Spieltisch', 'Ice garden': 'Eisgarten',
  Glass: 'Glas', Glitter: 'Glitzer', Wool: 'Wolle', 'Shiny foil': 'Glanzfolie', Sugar: 'Zucker', Lantern: 'Laterne',
  Red: 'Rot', Orange: 'Orange', Yellow: 'Gelb', Green: 'Grün', Turquoise: 'Türkis', Blue: 'Blau', Purple: 'Lila', Pink: 'Rosa', Brown: 'Braun', White: 'Weiß', Black: 'Schwarz', Rainbow: 'Regenbogen',
  'Many colours': 'Bunt', 'Warm white': 'Warmweiß',
  // around the tree
  'Drawing area': 'Malfläche', 'Leave the show': 'Vorstellung beenden', 'Photo for the toy': 'Foto für den Anhänger', 'Change the place': 'Anderen Ort wählen', 'Garden with animals': 'Garten mit Tieren', 'All my trees': 'Alle meine Bäume',
  'For grown-ups': 'Für Erwachsene', 'For grown-ups: press and hold': 'Erwachsene: lang drücken', 'Bring back what was taken away': 'Weggenommenes zurückholen',
  'Time of day': 'Tageszeit', Night: 'Nacht', Sunset: 'Abendrot', Day: 'Tag', 'Lamp on or off': 'Lampe an oder aus', 'Take a picture of the tree': 'Den Baum fotografieren', 'Lights on the tree on or off': 'Lichter am Baum an oder aus', 'Sound is on': 'Ton ist an', 'Sound is off': 'Ton ist aus',
  'Take the last line back': 'Letzten Strich zurücknehmen', Ready: 'Fertig', Done: 'Fertig', Undo: 'Rückgängig', Back: 'Zurück', Close: 'Schließen', Saved: 'Gespeichert',
  'Back to my last tree': 'Zurück zu meinem letzten Baum', 'Back to the tree': 'Zurück zum Baum', 'Back to painting': 'Zurück zum Malen',
  'Colour it again': 'Neu anmalen', Smaller: 'Kleiner', Bigger: 'Größer', 'Put it back in the box': 'Zurück in die Kiste legen', 'Throw it away': 'Wegwerfen',
  'Draw the shape of this tree again': 'Die Form dieses Baums neu malen', 'Thin branches': 'Dünne Zweige', 'Normal branches': 'Normale Zweige', 'Thick branches': 'Dichte Zweige', Needles: 'Nadeln', 'Choose another kind of tree': 'Eine andere Baumart wählen', 'Fir tree': 'Tannenbaum', 'Nordmann fir': 'Nordmanntanne', 'Spruce with cones': 'Fichte mit Zapfen', 'Pine with long needles': 'Kiefer mit langen Nadeln', 'Blue spruce': 'Blaufichte', 'Snowy fir': 'Verschneite Tanne', 'Golden larch': 'Goldene Lärche', 'Little hearts instead of needles': 'Kleine Herzen statt Nadeln', 'Little stars instead of needles': 'Kleine Sterne statt Nadeln', 'Draw your own leaf': 'Ein eigenes Blatt malen',
  Toys: 'Anhänger', 'Draw lights on the tree': 'Lichter an den Baum malen', 'Paint the tree': 'Den Baum anmalen', 'Change the tree: its shape and its branches': 'Den Baum verändern: Form und Zweige', 'Pull the tree into shape and change its branches': 'Den Baum in Form ziehen und die Zweige verändern',
  'Sky: snowflakes, snow, fireworks, glowing lights': 'Himmel: Schneeflocken, Schnee, Feuerwerk, fliegende Lichter', 'Rubber: take things away': 'Radiergummi: Dinge wegnehmen', 'Start the show': 'Vorstellung starten',
  'Draw a new toy': 'Einen neuen Anhänger malen', 'All your toys': 'Alle deine Anhänger', 'Wrap a present': 'Ein Geschenk einpacken', 'Wrap one more present': 'Noch ein Geschenk einpacken', 'Change the wrapping': 'Die Verpackung ändern', 'Throw this present away': 'Dieses Geschenk wegwerfen', 'Draw the top of the tree': 'Die Baumspitze malen',
  'Tree lights on or off': 'Baumlichter an oder aus', 'Take the last lights off': 'Letzte Lichterkette abnehmen',
  'Draw your own snowflake': 'Eine eigene Schneeflocke malen', 'Change snowflake {n}': 'Schneeflocke {n} ändern', 'Paint with snow': 'Mit Schnee malen', Fireworks: 'Feuerwerk', 'Lights fly to the tree': 'Lichter fliegen zum Baum', 'Throw this snowflake away': 'Diese Schneeflocke wegwerfen', 'Let it snow': 'Schneien lassen',
  'Take away the snowflake you drew': 'Deine gemalte Schneeflocke wegnehmen', 'Take away the fireworks': 'Das Feuerwerk wegnehmen', 'Take away the glowing lights': 'Die fliegenden Lichter wegnehmen', 'Take away the falling snow': 'Den fallenden Schnee wegnehmen',
  // making a toy
  'Hang it on the tree': 'An den Baum hängen', 'Thin brush': 'Dünner Pinsel', 'Big brush': 'Dicker Pinsel', 'Fill the whole toy': 'Den ganzen Anhänger ausmalen', 'What it is made of': 'Woraus er gemacht ist', 'Put a photo on the toy': 'Ein Foto auf den Anhänger setzen', 'Draw the shape again': 'Die Form neu malen',
  'Trace a star': 'Einen Stern nachmalen', 'Trace a heart': 'Ein Herz nachmalen', 'Trace a cat': 'Eine Katze nachmalen', 'Trace a fish': 'Einen Fisch nachmalen', 'Trace a rocket': 'Eine Rakete nachmalen', 'Trace a ball': 'Eine Kugel nachmalen',
  Toy: 'Anhänger', 'Toy {n} you made': 'Dein Anhänger {n}', 'Toy you were making': 'Dein angefangener Anhänger',
  // albums
  'Take a new picture': 'Ein neues Foto machen', 'Card {n}': 'Karte {n}', 'Throw away card {n}': 'Karte {n} wegwerfen', 'Draw a new tree': 'Einen neuen Baum malen', 'Tree {n}': 'Baum {n}', 'Throw away tree {n}': 'Baum {n} wegwerfen',
  // the grown-ups' panel
  'The space for this game is full.': 'Der Platz für dieses Spiel ist voll.', 'New things may not be kept. Throwing away a few old cards or trees makes room.': 'Neues bleibt vielleicht nicht erhalten. Ein paar alte Karten oder Bäume wegzuwerfen schafft Platz.',
  'How much we tidy the drawing': 'Wie stark die Zeichnung geglättet wird', 'Exactly as drawn': 'Genau wie gemalt', 'A little help': 'Etwas Hilfe', 'Picture-perfect': 'Ganz glatt',
  'Dotted: the child\'s line. Coloured: what grows. The tree changes when you close this.': 'Gepunktet: die Linie des Kindes. Farbig: was daraus wächst. Der Baum ändert sich beim Schließen.', 'The robin shows what to do': 'Das Rotkehlchen zeigt, wie es geht',
  'What was played here': 'Was hier gespielt wurde', '{n} min. Trees grown: {n}. Toys made: {n}. Light strings: {n}. Paint strokes: {n}. Snowflakes: {n}. Magic touches: {n}. Photos: {n}.': '{n} Min. Gewachsene Bäume: {n}. Gebastelte Anhänger: {n}. Lichterketten: {n}. Pinselstriche: {n}. Schneeflocken: {n}. Zaubereien: {n}. Fotos: {n}.',
  'Go on playing on other devices (iCloud)': 'Auf anderen Geräten weiterspielen (iCloud)', 'For your devices with the same Apple account.': 'Für deine Geräte mit demselben Apple Account.', 'Everything is saved in your iCloud.': 'Alles ist in deiner iCloud gesichert.', 'This device is not signed in to iCloud.': 'Dieses Gerät ist nicht bei iCloud angemeldet.', 'iCloud cannot be reached now. The game will try again.': 'iCloud ist gerade nicht erreichbar. Das Spiel versucht es wieder.', 'Connecting to iCloud…': 'Verbindung mit iCloud …',
  'Drawings and photos stay on this device and in your own iCloud. Nobody else can see them.': 'Zeichnungen und Fotos bleiben auf diesem Gerät und in deiner eigenen iCloud. Niemand sonst kann sie sehen.',
  'Drawings and photos stay on this device. Nothing is sent anywhere.': 'Zeichnungen und Fotos bleiben auf diesem Gerät. Nichts wird verschickt.',
  'Clear everything': 'Alles löschen', 'Tap again to clear everything': 'Zum Löschen noch einmal tippen', 'Bring back what was cleared': 'Gelöschtes zurückholen',
  // picture card
  'Picture card': 'Bildkarte', 'White photo': 'Weißer Rand', Gingerbread: 'Lebkuchen', 'Snowy branches': 'Verschneite Zweige', 'Stars at night': 'Sterne in der Nacht', 'Candy stripes': 'Zuckerstangen', Knitted: 'Gestrickt',
  'For grown-ups: press and hold to save the card': 'Für Erwachsene: gedrückt halten, um die Karte zu sichern', 'For<br>grown-ups': 'Für<br>Große', 'Turn the card over': 'Die Karte umdrehen', 'Thin pen': 'Dünner Stift', 'Thick pen': 'Dicker Stift', 'Stickers of your toys': 'Sticker von deinen Anhängern',
  'The finished card': 'Die fertige Karte', 'Press and hold the picture to save it': 'Bild gedrückt halten, um es zu sichern', 'tree-card.jpg': 'baumkarte.jpg', 'tree-card-back.jpg': 'baumkarte-rueckseite.jpg',
  // wrapping paper
  'Wrapping paper': 'Geschenkpapier', 'One big picture': 'Ein großes Bild', 'The same picture again and again': 'Das gleiche Bild immer wieder', 'Mirror pattern': 'Spiegelmuster', 'Square box': 'Eckige Schachtel', 'Round box': 'Runde Schachtel', 'Tall box': 'Hohe Schachtel',
  'Close the holes': 'Die Löcher schließen', 'Open the holes': 'Die Löcher öffnen',
  'Draw on the paper again': 'Wieder auf das Papier malen', 'Colour the whole paper': 'Das ganze Papier anmalen', 'Stamp your toy': 'Mit deinem Anhänger stempeln', 'Wrap the present': 'Das Geschenk einpacken',
  'Red ribbon': 'Rote Schleife', 'Orange ribbon': 'Orange Schleife', 'Yellow ribbon': 'Gelbe Schleife', 'Green ribbon': 'Grüne Schleife', 'Turquoise ribbon': 'Türkise Schleife', 'Blue ribbon': 'Blaue Schleife', 'Purple ribbon': 'Lila Schleife', 'Pink ribbon': 'Rosa Schleife', 'White ribbon': 'Weiße Schleife',
};
// each world brings its own words (words-<world>.js); what Christmas already says is not said differently elsewhere
const DE = { ...SHOP.de, ...CREATURES, ...KIT, ...GARDEN, ...WILD, ...DRESS, ...XMAS };
// English is its own table; only sentences whose words change with a number stand here
const EN = {
  '{n} rows of {n}: how many?': '{n} {1:row|rows} of {n}: how many?', 'There were {n}, and {n} went away. How many are left?': 'There {1:was|were} {n}, and {n} went away. How many are left?',
  'The microphone listens only after the red button and until the red square, {n} seconds at most. All that time a microphone is seen moving.': 'The microphone listens only after the red button and until the red square, {n} {1:second|seconds} at most. All that time a microphone is seen moving.',
};
export const tables = { en: EN, de: DE, fr: { ...SHOP.fr, ...FR }, it: { ...SHOP.it, ...IT }, es: { ...SHOP.es, ...ES }, ru: { ...SHOP.ru, ...RU }, zh: { ...SHOP.zh, ...ZH } };
/** The first language of the list that the game has. 'zh-Hans', 'zh-CN', 'fr', 'es_MX' all count. Traditional Chinese (zh-Hant, zh-TW, zh-HK) gets the
    simplified table only when no other language of the list is there: most of it can be read, English often not. Nothing at all: English. */
export function pickLang(list) {
  let last = 'en';
  for (const tag of list) {
    const [code, ...rest] = String(tag || '').toLowerCase().split(/[-_]/);
    if (code === 'zh' && !rest.includes('hans') && rest.some((r) => ['hant', 'tw', 'hk', 'mo'].includes(r))) last = 'zh';
    else if (Object.prototype.hasOwnProperty.call(tables, code)) return code;
  }
  return last;
}
/** Chosen behind the gear. The app keeps it as the system does (Main.swift, LANG_OVERRIDE); in a browser it lies here. */
let chosen = null; try { chosen = localStorage.getItem('play-lang'); } catch (e) { /* no storage: the language of the browser */ }
export const lang = pickLang(window.LANG_OVERRIDE ? [window.LANG_OVERRIDE] : tables[chosen] ? [chosen] : navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]);
const TABLE = tables[lang], rules = new Intl.PluralRules(lang);
export const words = lang === 'en' ? DE : TABLE;
document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang; // the system picks the Chinese letters by this
const own = (k) => Object.prototype.hasOwnProperty.call(TABLE, k);
const form = (n, forms) => forms[{ one: 0, few: forms.length > 2 ? 1 : forms.length - 1 }[n === undefined ? '' : rules.select(+n)] ?? forms.length - 1];
export const t = (en, vars) => {
  let s = String(en);
  const key = own(s) ? s : s.replace(/\d+/g, '{n}');
  if (own(key)) {
    const nums = key === s ? [] : s.match(/\d+/g);
    s = TABLE[key].replace(/\{(\d):([^{}]*)\}/g, (m, k, f) => form(nums[k - 1] ?? (vars && vars.n), f.split('|')));
    if (nums.length) s = s.replace(/\{n\}/g, () => nums.shift());
  }
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : s;
};
