// The site's own counter: a Cloudflare Pages worker ("advanced mode"). build.mjs writes it to <out>/_worker.js with CONFIG
// filled in; _routes.json lets it run only for the pages, /go/*, /yt, /ig, /qr and /e. Tests: worker.test.mjs.
// No cookie, no identifier; the IP address is never read and the User-Agent is never stored.
//
// One data point in the Analytics Engine binding STATS:
//   indexes: [kind]
//   blobs:   [kind, path, country, refHost, device, label, detail, fx]
//   doubles: [1, entry ? 1 : 0]
//     kind    'view' a page | 'source' /yt /ig /qr | 'tap' the store link | 'event' sent by count.js
//     path    the address asked for; for an event, the page it came from (only one of the site's own pages, else '')
//     refHost the linking site's host name only, lower-case; '' if there is none, it is this site, or it is not a public
//             name (an IP address, a single word, odd characters, over 100). A forged referrer can still write a
//             well-formed name here: accepted, it is what every server log holds
//     device  'phone' | 'tablet' | 'desktop'
//     label   source: 'yt' 'ig' 'qr'; tap: 'appstore'; event: its name
//     detail  event: its value
//     fx      event: the page's effect, '' if not known
//     entry   view, source, tap: 1 if the request did not come from a page of this site
//
// A view, a source and a tap are counted only for a navigation: another site's <img>, frame or script is answered, not counted.
//
// Nothing here may break the site: whatever goes wrong, the static files answer. The body of a page is never changed.

const CONFIG = /*@CONFIG*/ null; // { host, store, events: { name: [values] } | null, pages: [paths], headers: [[pattern, [[name, value]]]] }

const LABELS = ['yt', 'ig', 'qr'];
// "bot" at the end of a word (Googlebot/2.1, GPTBot, AdsBot-Google), but not the phones of the maker CUBOT; then the
// robots and tools whose names say it otherwise
const ROBOT = new RegExp([String.raw`(?<!\bcu)bot\b`, 'google-inspectiontool', 'googleother', 'chatgpt-user', 'claude-user', 'perplexity-user',
  'crawl', 'spider', 'slurp', 'preview', 'curl', 'wget', 'python', 'httpclient', 'headless', 'lighthouse', 'facebookexternalhit', 'whatsapp',
  'monitor', 'scrapy', 'go-http', 'okhttp', 'node-fetch', 'axios', '^java/'].join('|'), 'i');
const PUBLIC_NAME = /^(?:[a-z0-9-]+\.)+[a-z0-9-]*[a-z][a-z0-9-]*$/; // dots, and a last part that is not a number
const MOST = 200; // bytes an event may have

const hostOf = (url) => { try { return new URL(url).hostname; } catch { return ''; } };
const bare = (host) => host.replace(/^www\./, '');

// who is counted: a person's browser, on the site's own address, that has not said no
function counted(request, url) {
  const h = request.headers, ua = h.get('user-agent') || '';
  return url.hostname === CONFIG.host
    && h.get('sec-gpc') !== '1' && h.get('dnt') !== '1'
    && !/prefetch|prerender/i.test(`${h.get('sec-purpose')} ${h.get('purpose')} ${h.get('x-purpose')} ${h.get('x-moz')}`)
    && ua !== '' && !ROBOT.test(ua);
}

// A browser that says what a request is for must say "a page"; one too old to say anything is believed.
function navigation(request) {
  const dest = request.headers.get('sec-fetch-dest'), mode = request.headers.get('sec-fetch-mode');
  return (dest === null || dest === 'document') && (mode === null || mode === 'navigate');
}

function device(ua) {
  if (/iPad|Tablet|Silk|PlayBook/i.test(ua) || (/Android/.test(ua) && !/Mobi/.test(ua))) return 'tablet';
  return /Mobi|iPhone|iPod/.test(ua) ? 'phone' : 'desktop';
}

function count(env, request, kind, { path, label = '', detail = '', fx = '' }) {
  try {
    const from = kind === 'event' ? '' : hostOf(request.headers.get('referer'));
    const own = from !== '' && bare(from) === bare(CONFIG.host);
    const name = from.toLowerCase();
    const refHost = !own && name.length <= 100 && PUBLIC_NAME.test(name) ? name : '';
    env.STATS?.writeDataPoint({
      indexes: [kind],
      blobs: [kind, path.slice(0, 96), String(request.cf?.country || ''), refHost, device(request.headers.get('user-agent') || ''), label, detail, fx],
      doubles: [1, kind !== 'event' && !own ? 1 : 0],
    });
  } catch { /* a lost count is better than a lost page */ }
}

const redirect = (to) => new Response(null, { status: 302, headers: { location: to, 'cache-control': 'no-store' } });

// The body of a beacon, or null: never more than MOST bytes are read.
async function short(request) {
  if (Number(request.headers.get('content-length') || 0) > MOST) return null;
  if (!request.body) return '';
  const reader = request.body.getReader(), decoder = new TextDecoder();
  let size = 0, text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > MOST) { await reader.cancel(); return null; }
    text += decoder.decode(value, { stream: true });
  }
}

// count.js's messages: "name|value|fx", only from this site's own pages, only names and values from the list
async function event(request, env, url) {
  const h = request.headers, origin = h.get('origin'), site = h.get('sec-fetch-site');
  if (!CONFIG.events || !counted(request, url)) return;
  if (origin ? origin !== url.origin : site !== 'same-origin') return;
  if (site && site !== 'same-origin') return;
  if (!(h.get('content-type') || '').startsWith('text/plain')) return;
  const body = await short(request);
  const parts = body === null ? [] : body.split('|');
  if (parts.length !== 3) return;
  const [name, value, fx] = parts;
  if (!Object.hasOwn(CONFIG.events, name)) return;
  const values = CONFIG.events[name];
  if (values.length ? !values.includes(value) : value !== '') return;
  if (fx !== '' && !CONFIG.events.fx.includes(fx)) return;
  let path = '';
  try { const from = new URL(h.get('referer')); if (from.origin === url.origin && CONFIG.pages.includes(from.pathname)) path = from.pathname; } catch { /* no referrer */ }
  count(env, request, 'event', { path, label: name, detail: value, fx });
}

// Cloudflare does not apply _headers to what a worker returns. The build hands the same rules to the worker, which adds
// what is missing. A pattern is a path, or a whole address with ":name" for one part of the host; "*" is anything.
function matches(pattern, url) {
  const re = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/:[a-z]+/g, '[^./]+').replace(/\*/g, '.*');
  return new RegExp(`^${re}$`).test(pattern.startsWith('/') ? url.pathname : `${url.protocol}//${url.host}${url.pathname}`);
}
function withHeaders(response, url) {
  const missing = CONFIG.headers.filter(([pattern]) => matches(pattern, url)).flatMap(([, set]) => set).filter(([name]) => !response.headers.has(name));
  if (!missing.length) return response;
  const copy = new Response(response.body, response);
  for (const [name, value] of missing) copy.headers.set(name, value);
  return copy;
}

async function answer(request, env) {
  const url = new URL(request.url), path = url.pathname, get = request.method === 'GET';
  if (path === '/e' && request.method === 'POST') {
    try { await event(request, env, url); } catch { /* the answer is the same */ }
    return new Response(null, { status: 204 });
  }
  if (get || request.method === 'HEAD') {
    const person = get && navigation(request) && counted(request, url);
    const label = path.replace(/^\/|\/$/g, '');
    if (LABELS.includes(label)) {
      if (person) count(env, request, 'source', { path: `/${label}`, label });
      return redirect(`${url.origin}/`);
    }
    if (path === '/go/appstore') {
      if (person && CONFIG.store) count(env, request, 'tap', { path, label: 'appstore' });
      return redirect(CONFIG.store || `${url.origin}/`);
    }
  }
  const response = await env.ASSETS.fetch(request);
  // 304: a returning browser asking whether the page it holds is still the one. It shows the page, so it is a view.
  const page = CONFIG.pages.includes(path) && (response.status === 304
    || (response.status === 200 && (response.headers.get('content-type') || '').startsWith('text/html')));
  if (get && page && navigation(request) && counted(request, url)) count(env, request, 'view', { path });
  return response;
}

export default {
  async fetch(request, env) {
    // the rules of _headers go on every answer of the worker, its redirects and the event's 204 included
    try { return withHeaders(await answer(request, env), new URL(request.url)); } catch { return env.ASSETS.fetch(request); }
  },
};
