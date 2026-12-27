// A sentence is played from recordings (voices/README.md) and only where there is none spoken by the voice of the device: in the app by Swift
// (ios/App/Speak.swift), in a browser here. A page that has recordings beside it says where: window.VOICES = 'voices/' (then voices/de.voice and so on).
// Nothing leaves the device in the app.
// Silence is never an error: whatever is spoken is on the screen as well. A device without a voice for the language stays silent; an English voice reading Russian helps nobody.
import { lang } from './words.js';
const port = () => window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.speak;
const LATIN = /^es[-_](419|mx|us|pr|ar|bo|cl|co|cr|cu|do|ec|gt|hn|ni|pa|pe|py|sv|uy|ve)$/i;
/** Which voices will do, the best first. Cantonese (zh-HK) is another language. */
export const voiceTags = (code, wish = '') => ({ en: ['en-US', 'en'], de: ['de-DE', 'de'], fr: ['fr-FR', 'fr'], it: ['it-IT', 'it'], ru: ['ru-RU', 'ru'], zh: ['zh-CN', 'cmn-CN', 'zh-TW'], es: LATIN.test(wish) ? ['es-MX', 'es-US', 'es'] : ['es-ES', 'es'] })[code] || [];
export function pickVoice(voices, tags) {
  const of = (v) => String(v.lang).replace('_', '-').toLowerCase();
  for (const tag of tags.map((v) => v.toLowerCase())) {
    const l = voices.filter((v) => of(v) === tag || (tag.length === 2 && of(v).startsWith(tag + '-')));
    if (l.length) return l.find((v) => v.default) || l[0];
  }
  return null;
}
const TAGS = voiceTags(lang, [window.LANG_OVERRIDE, ...(navigator.languages || [navigator.language])].find((v) => /^es[-_]/i.test(v || '')));
let wait = null; // a browser may still be looking for its voices: the last sentence waits for them
function speak(text) {
  const voices = speechSynthesis.getVoices();
  if (!voices.length) return void (wait = text);
  const voice = pickVoice(voices, TAGS);
  if (!voice) return;
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = 0.9;
  speechSynthesis.speak(u);
}
if (!port() && window.speechSynthesis && speechSynthesis.addEventListener)
  speechSynthesis.addEventListener('voiceschanged', () => {
    const s = wait;
    wait = null;
    if (s) speak(s);
  });
// ---------------------------------------------------------------- recordings, only for a browser
// A pack: 'WDV1', the length of the list (4 bytes, little end first), the list { text: [start, length] }, then the clips, each a whole small sound file.
export function openPack(buf) {
  const v = new DataView(buf);
  if (v.getUint32(0) !== 0x57445631) throw Error('no pack');
  const from = 8 + v.getUint32(4, true),
    list = new Map(Object.entries(JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, from - 8)))));
  return (text) => {
    const at = list.get(text);
    return at ? buf.slice(from + at[0], from + at[0] + at[1]) : null;
  };
}
let pack = null, // a promise of the pack, or of null
  air = null,
  now = null, // the clip that is heard
  turn = 0; // a new sentence makes every older one that is still on its way worthless
/** Fetches the recordings before they are needed. */
export function warm() {
  if (pack || port() || !window.VOICES) return;
  pack = fetch(`${window.VOICES}${lang}.voice`)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
    .then(openPack)
    .catch(() => null);
}
const still = () => {
  turn++;
  wait = null;
  if (now) now.stop();
  now = null;
  if (window.speechSynthesis) speechSynthesis.cancel();
};
async function recorded(text, my) {
  warm();
  // a slow line: then this sentence is spoken by the browser, and the next one is there
  const p = await Promise.race([pack, new Promise((r) => setTimeout(r, 1500))]),
    clip = p && p(text);
  if (!clip) return false;
  air = air || new (window.AudioContext || window.webkitAudioContext)();
  if (air.state !== 'running') air.resume().catch(() => {});
  const sound = await air.decodeAudioData(clip);
  if (my !== turn) return true;
  now = air.createBufferSource();
  now.buffer = sound;
  now.connect(air.destination);
  now.start();
  return true;
}
/** As it is spoken: a soft hyphen only helps a long word to fit on the screen. */
export const plain = (text) => String(text).replace(/\u00ad/g, '');
export function say(text) {
  const s = plain(text);
  try {
    if (port()) return void port().postMessage({ text: s, lang });
    still();
    const my = turn,
      device = () => my === turn && window.speechSynthesis && speak(s);
    if (!window.VOICES) return void device();
    recorded(s, my).then((ok) => ok || device(), device);
  } catch (e) {
    /* then it is only seen */
  }
}
export const hush = () => {
  try {
    if (port()) port().postMessage({ text: '', lang });
    else still();
  } catch (e) {
    /* nothing to stop */
  }
};
