// The share pictures of the head tags (img/share-<code>.png, 1200x630, one per language): the first screen's two words and the
// dinosaur, photographed from a built and served site without its copy. Chrome with --remote-debugging-port, then:
//   node site/tools/share.mjs http://127.0.0.1:8000/ 9222 [codes…]   (then build again)
// Russian and Chinese are set in the system faces of the computer that runs this.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [url = 'http://127.0.0.1:8000/', port = '9222', ...codes] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const lang of codes.length ? codes : ['en', 'de', 'fr', 'it', 'es', 'ru', 'zh']) {
  const path = lang === 'en' ? '' : `${lang}/`;
  const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const wait = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); wait.get(m.id)?.(m.result); };
  const send = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); // the picture, not the invitation
  await send('Page.bringToFront');
  // "/" would follow the browser's language away from English
  await send('Page.enable');
  if (lang === 'en') await send('Page.addScriptToEvaluateOnNewDocument', { source: "Object.defineProperty(navigator, 'languages', { get: () => ['en'] })" });
  await send('Page.navigate', { url: url + path });
  await sleep(2000);
  await send('Runtime.evaluate', { expression: `for (const e of document.querySelectorAll('.top nav, .langs, .pitch, #own, .more, .edge')) e.style.display = 'none'` });
  await sleep(300);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(fileURLToPath(new URL(`../img/share-${lang}.png`, import.meta.url)), Buffer.from(shot.data, 'base64'));
  await fetch(`http://127.0.0.1:${port}/json/close/${tab.id}`);
  ws.close();
}
