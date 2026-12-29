// A sentence is played from recordings (voices/README.md) and from nothing else: the game never speaks with a voice of the device. In the app Swift plays them
// (ios/App/Speak.swift), in a browser this file does. A page that has recordings beside it says where: window.VOICES = 'voices/' (then voices/de.voice and so on).
// Nothing leaves the device in the app.
// Silence is never an error: whatever is spoken is on the screen as well. A text without a recording is only seen (t_voices.mjs flags it).
import { lang } from './words.js';
const port = () => window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.speak;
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
  if (now) now.stop();
  now = null;
};
async function recorded(text, my) {
  warm();
  // a slow line: then this sentence is only seen, and the next one is there
  const p = await Promise.race([pack, new Promise((r) => setTimeout(r, 1500))]),
    clip = p && p(text);
  if (!clip) return;
  air = air || new (window.AudioContext || window.webkitAudioContext)();
  if (air.state !== 'running') air.resume().catch(() => {});
  const sound = await air.decodeAudioData(clip);
  if (my !== turn) return;
  now = air.createBufferSource();
  now.buffer = sound;
  now.connect(air.destination);
  now.start();
}
/** As it is spoken: a soft hyphen only helps a long word to fit on the screen. */
export const plain = (text) => String(text).replace(/\u00ad/g, '');
export function say(text) {
  const s = plain(text);
  try {
    if (port()) return void port().postMessage({ text: s, lang });
    still();
    if (window.VOICES) recorded(s, turn).catch(() => {}); // a clip that cannot be read: only seen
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
