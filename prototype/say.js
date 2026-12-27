// A sentence is spoken by the voice of the device: in the app by Swift (ios/App/Speak.swift), in a browser by the browser. Nothing leaves the device in the app.
// Silence is never an error: whatever is spoken is on the screen as well.
import { lang } from './words.js';
const port = () => window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.speak;
export function say(text) {
  try {
    if (port()) return void port().postMessage({ text: String(text), lang });
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text));
    u.lang = lang === 'de' ? 'de-DE' : 'en-US';
    u.rate = 0.9;
    speechSynthesis.speak(u);
  } catch (e) {
    /* then it is only seen */
  }
}
export const hush = () => {
  try {
    if (port()) port().postMessage({ text: '', lang });
    else if (window.speechSynthesis) speechSynthesis.cancel();
  } catch (e) {
    /* nothing to stop */
  }
};
