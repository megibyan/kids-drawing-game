// The language of the game, for the grown-ups' page behind the gear of every world (worlds.js puts it in).
// Every language is written in itself, so that the right one is found from any other. All texts are made when the page starts, so a new language starts
// the page again; before that everything is saved the way it is when the app is left.
import { lang, t as tr } from './words.js';
export const LANGS = [['en', 'English'], ['de', 'Deutsch'], ['fr', 'Français'], ['it', 'Italiano'], ['es', 'Español'], ['ru', 'Русский'], ['zh', '简体中文']];
const SAVED = 600; // ms the last save gets to reach the files of the app
let going = false;

export const langPart = () => `<div data-lang role="group" aria-label="${tr('Language')}" style="margin:0 0 18px"><h3 style="margin:0 0 8px">${tr('Language')}</h3><div style="display:flex;flex-wrap:wrap;gap:8px">${LANGS.map(([l, n]) => `<button type="button" data-raw data-to="${l}" lang="${l === 'zh' ? 'zh-Hans' : l}" aria-pressed="${l === lang}" style="min-height:60px;padding:6px 16px;border:0;border-radius:30px;font:inherit;font-weight:700;cursor:pointer;${l === lang ? 'background:#1d4fb8;color:#fff' : 'background:#e3e9fa;color:#17245c'}">${n}</button>`).join('')}</div></div>`;

export function setLang(to) {
  if (going || to === lang || !LANGS.some(([l]) => l === to)) return;
  going = true;
  window.dispatchEvent(new Event('pagehide')); // every world saves
  const app = window.webkit && webkit.messageHandlers && webkit.messageHandlers.language;
  setTimeout(() => {
    going = false;
    if (app) return app.postMessage(to);
    try {
      localStorage.setItem('play-lang', to);
    } catch (e) {
      return; // nothing can be kept here: it stays as it is
    }
    location.reload();
  }, SAVED);
}
