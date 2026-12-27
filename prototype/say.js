// A sentence is spoken by the voice of the device: in the app by Swift (ios/App/Speak.swift), in a browser by the browser. Nothing leaves the device in the app.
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
export function say(text) {
  // a soft hyphen only helps a long word to fit on the screen
  const s = String(text).replace(/\u00ad/g, '');
  try {
    if (port()) return void port().postMessage({ text: s, lang });
    if (!window.speechSynthesis) return;
    wait = null;
    speechSynthesis.cancel();
    speak(s);
  } catch (e) {
    /* then it is only seen */
  }
}
export const hush = () => {
  wait = null;
  try {
    if (port()) port().postMessage({ text: '', lang });
    else if (window.speechSynthesis) speechSynthesis.cancel();
  } catch (e) {
    /* nothing to stop */
  }
};
