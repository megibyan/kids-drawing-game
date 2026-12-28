// What only the browser knows, told to the site's own counter (worker.js): a drawing was made, a scene was reached, which
// effect ran, a tap on a social link, a language chosen. One short line "name|value|fx" per happening, to this site only.
// No identifier, nothing read from or written to storage, nothing about the drawing. A browser that says it does not want
// to be counted (Global Privacy Control, Do Not Track) sends nothing.
// The rest of the site says what happened with:
//   document.dispatchEvent(new CustomEvent('wd:count', { detail: { name, value } }))
(() => {
  if (navigator.globalPrivacyControl === true || navigator.doNotTrack === '1') return;
  const ALLOWED = /*@EVENTS*/ null; // filled in by build.mjs, the same list the worker accepts
  const ONCE = { drew: () => 'drew', scene: (value) => `scene ${value}`, fx: () => 'fx' };
  const done = new Set();
  let fx = '';
  function send(name, value = '') {
    if (!Object.hasOwn(ALLOWED, name)) return;
    const values = ALLOWED[name];
    if (values.length ? !values.includes(value) : value !== '') return;
    const key = ONCE[name]?.(value);
    if (key) { if (done.has(key)) return; done.add(key); }
    if (name === 'fx') fx = value;
    try { navigator.sendBeacon('/e', `${name}|${value}|${fx}`); } catch { /* counting is never worth an error */ }
  }
  document.addEventListener('wd:count', (e) => send(e.detail?.name, e.detail?.value ?? ''));
  // the two things this file can see by itself: the social links and the language menu
  const tapped = (e) => {
    if (e.button > 1) return; // 0 the usual click, 1 the middle button (a new tab)
    const a = e.target.closest?.('a[href]');
    if (!a) return;
    if (a.dataset.lang) return send('lang', a.dataset.lang);
    const social = a.href.match(/^https:\/\/www\.(youtube|instagram)\.com\//);
    if (social) send('social', social[1]);
  };
  document.addEventListener('click', tapped, true);
  document.addEventListener('auxclick', tapped, true);
})();
