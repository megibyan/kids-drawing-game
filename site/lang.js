// The website's language. Runs in the head of every page, before anything is painted.
// On the entry address "/" only: a language chosen in the menu wins, else the first of the browser's languages that the
// site has, else English. Everywhere: the menu remembers what was chosen (the one thing this site stores, on the device
// only). Without scripts the menu is still a list of plain links, and "/" stays English.
(() => {
  const CODES = ['en', 'de', 'fr', 'it', 'es', 'ru', 'zh'], KEY = 'lang';
  const stored = () => { try { const c = localStorage.getItem(KEY); return CODES.includes(c) ? c : null; } catch { return null; } };
  if (location.pathname === '/' || location.pathname === '/index.html') {
    const browser = (navigator.languages?.length ? navigator.languages : [navigator.language || ''])
      .map((tag) => tag.split('-')[0].toLowerCase()).find((c) => CODES.includes(c));
    const code = stored() ?? browser ?? 'en';
    if (code !== 'en') {
      document.documentElement.style.visibility = 'hidden'; // not one picture of the English page on the way
      location.replace(`/${code}/${location.search}${location.hash}`);
    }
  }

  // What the pointer pressed in the header or footer lets go of the focus again: otherwise the next key pressed, a
  // screenshot shortcut say, draws the keyboard's ring around it. Keyboard clicks (detail 0) keep their place.
  addEventListener('click', (e) => { if (e.detail) e.target.closest?.('.top a, .top summary, footer a')?.blur(); });

  // A link to a section (/privacy/#children) opens it, also where the browser does not do so by itself.
  const reveal = () => {
    const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    const section = target && target.closest('details');
    if (section) { section.open = true; section.scrollIntoView(); }
  };
  addEventListener('DOMContentLoaded', reveal);
  addEventListener('hashchange', reveal);
  // printed with every section open, and closed again afterwards
  addEventListener('beforeprint', () => { for (const d of document.querySelectorAll('.folds details:not([open])')) { d.open = true; d.dataset.printing = ''; } });
  addEventListener('afterprint', () => { for (const d of document.querySelectorAll('details[data-printing]')) { d.open = false; delete d.dataset.printing; } });

  const open = () => document.querySelector('details.langs[open]');
  addEventListener('click', (e) => {
    const chosen = e.target.closest?.('a[data-lang]');
    if (chosen) { try { localStorage.setItem(KEY, chosen.dataset.lang); } catch { /* storage is off: the link still works */ } }
    const menu = open();
    if (menu && !menu.contains(e.target)) menu.open = false;
  }, true);
  addEventListener('keydown', (e) => {
    const menu = open();
    if (e.key !== 'Escape' || !menu) return;
    menu.open = false;
    menu.querySelector('summary').focus();
  });
  // tabbing out of the open list closes it
  addEventListener('focusin', (e) => {
    const menu = open();
    if (menu && !menu.contains(e.target)) menu.open = false;
  });
})();
