// The site's own counter.  node --test site/worker.test.mjs
// The worker and the client are tested as the build writes them: the placeholder replaced, nothing imported.
// The build tests need prototype/node_modules (as the build does) and use a made-up local file, never the owner's.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = dirname(fileURLToPath(import.meta.url));
const EVENTS = { drew: [], scene: ['places', 'price', 'rules', 'ask', 'get'], fx: ['tear', 'turn', 'draw', 'slide', 'none'], social: ['youtube', 'instagram'], lang: ['en', 'de', 'fr', 'it', 'es', 'ru', 'zh'] };
const HOST = 'wakeydoodle.com', STORE = 'https://apps.apple.com/app/id1234567890';
const UA = {
  phone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
  tablet: 'Mozilla/5.0 (iPad; CPU OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 16; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36',
  desktop: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15',
};
const importText = (src) => import(`data:text/javascript;base64,${Buffer.from(src).toString('base64')}`);
const source = readFileSync(join(site, 'worker.js'), 'utf8');
async function worker(config = {}) {
  const full = { host: HOST, store: STORE, events: EVENTS, pages: ['/', '/de/', '/privacy/'], headers: [], ...config };
  return (await importText(source.replace('/*@CONFIG*/ null', () => JSON.stringify(full)))).default;
}
const PAGE = '<!DOCTYPE html><p>hello</p>';
function env({ stats, status = 200, type = 'text/html; charset=utf-8' } = {}) {
  const points = [], asked = [];
  return {
    points, asked,
    STATS: stats === undefined ? { writeDataPoint: (p) => points.push(p) } : stats,
    ASSETS: { fetch: async (r) => { asked.push(r.url); return new Response(status === 304 ? null : PAGE, { status, headers: { 'content-type': type, etag: '"a"' } }); } },
  };
}
function request(path, { method = 'GET', headers = {}, host = HOST, country = 'DE', body } = {}) {
  const r = new Request(`https://${host}${path}`, { method, headers: { 'user-agent': UA.phone, ...headers }, body });
  if (country) Object.defineProperty(r, 'cf', { value: { country } });
  return r;
}
async function run(path, options, envOptions, config) {
  const e = env(envOptions);
  const res = await (await worker(config)).fetch(request(path, options), e);
  return { res, e, points: e.points };
}
const fields = (p) => Object.fromEntries(['kind', 'path', 'country', 'refHost', 'device', 'label', 'detail', 'fx'].map((k, i) => [k, p.blobs[i]]));

// ---------- page views ----------
test('a page view is counted with the right fields, and the page passes through unchanged', async () => {
  const { res, points } = await run('/privacy/?x=1', { headers: { referer: 'https://www.google.com/search?q=secret' } });
  assert.equal(res.status, 200);
  assert.equal(await res.text(), PAGE);
  assert.equal(points.length, 1);
  assert.deepEqual(points[0].indexes, ['view']);
  assert.deepEqual(fields(points[0]), { kind: 'view', path: '/privacy/', country: 'DE', refHost: 'www.google.com', device: 'phone', label: '', detail: '', fx: '' });
  assert.deepEqual(points[0].doubles, [1, 1]);
  assert.ok(!JSON.stringify(points[0]).includes('secret'), 'never the full referrer');
  assert.ok(!JSON.stringify(points[0]).includes('Mozilla'), 'never the User-Agent');
});
test('no referrer is an entry; the own host is not, and is left empty', async () => {
  assert.deepEqual((await run('/', {})).points[0].doubles, [1, 1]);
  for (const referer of [`https://${HOST}/de/`, `https://www.${HOST}/`]) {
    const { points } = await run('/', { headers: { referer } });
    assert.deepEqual(points[0].doubles, [1, 0]);
    assert.equal(fields(points[0]).refHost, '');
  }
});
test('device classes', async () => {
  for (const [ua, device] of [[UA.phone, 'phone'], [UA.tablet, 'tablet'], [UA.android, 'tablet'], [UA.desktop, 'desktop']])
    assert.equal(fields((await run('/', { headers: { 'user-agent': ua } })).points[0]).device, device);
});
test('a returning browser’s revalidation (304) is a view too', async () => {
  assert.equal((await run('/', {}, { status: 304 })).points.length, 1);
});
test('a stylesheet, a missing page and a redirect of the static host are not counted', async () => {
  assert.equal((await run('/style.css', {}, { type: 'text/css' })).points.length, 0);
  assert.equal((await run('/nowhere/', {}, { status: 404 })).points.length, 0);
  assert.equal((await run('/privacy', {}, { status: 308 })).points.length, 0);
});
const unwanted = {
  GPC: { headers: { 'sec-gpc': '1' } }, DNT: { headers: { dnt: '1' } },
  'prefetch (Sec-Purpose)': { headers: { 'sec-purpose': 'prefetch;prerender' } }, 'prefetch (Purpose)': { headers: { purpose: 'prefetch' } },
  'a search robot': { headers: { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' } },
  curl: { headers: { 'user-agent': 'curl/8.7.1' } }, 'a link preview': { headers: { 'user-agent': 'facebookexternalhit/1.1' } },
  'no User-Agent': { headers: { 'user-agent': '' } }, 'a preview host': { host: 'wakey.pages.dev' }, HEAD: { method: 'HEAD' },
};
for (const [name, options] of Object.entries(unwanted)) {
  test(`not counted: ${name}`, async () => {
    for (const path of ['/', '/yt', '/go/appstore']) assert.equal((await run(path, options)).points.length, 0, path);
  });
}

// ---------- only a real visit ----------
const PICTURE = { 'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'no-cors', 'sec-fetch-dest': 'image', referer: 'https://evil.test/' };
test('a picture, a frame or a script fetch of an address is answered but not counted', async () => {
  for (const headers of [PICTURE, { 'sec-fetch-dest': 'iframe', 'sec-fetch-mode': 'navigate' }, { 'sec-fetch-dest': 'empty', 'sec-fetch-mode': 'cors' }, { 'sec-fetch-dest': 'document', 'sec-fetch-mode': 'no-cors' }]) {
    for (const [path, status] of [['/', 200], ['/yt', 302], ['/go/appstore', 302]]) {
      const { res, points } = await run(path, { headers });
      assert.equal(res.status, status);
      assert.equal(points.length, 0, `${path} ${JSON.stringify(headers)}`);
    }
  }
});
test('a navigation is counted, with these headers or (an older browser) without them', async () => {
  for (const headers of [{}, { 'sec-fetch-dest': 'document', 'sec-fetch-mode': 'navigate', 'sec-fetch-site': 'cross-site' }, { 'sec-fetch-dest': 'document' }])
    for (const path of ['/', '/yt', '/go/appstore']) assert.equal((await run(path, { headers })).points.length, 1, path);
});

// ---------- what may be stored of a referrer ----------
const refOf = async (referer) => (await run('/', { headers: { referer } })).points[0];
test('only a public host name is stored, lower-cased', async () => {
  for (const [referer, stored] of [
    ['https://WWW.Google.COM/search', 'www.google.com'], ['https://xn--80ak6aa92e.xn--p1ai/', 'xn--80ak6aa92e.xn--p1ai'],
    ['android-app://com.google.android.gm/', 'com.google.android.gm'], ['android-app://Com.Example.App/', 'com.example.app'], [`https://${'a'.repeat(60)}.${'b'.repeat(36)}.de/`, `${'a'.repeat(60)}.${'b'.repeat(36)}.de`],
    ['http://192.168.1.23:8080/a', ''], ['http://0x7f.1/', ''], ['http://[2001:db8::1]/', ''], ['http://localhost:3000/', ''], ['http://intranet/', ''],
    ['https://call+49-170-1234567.x/', ''], ['https://some_name.example.org/', ''], [`https://${'a'.repeat(60)}.${'b'.repeat(37)}.de/`, ''],
    ['not an address', ''],
  ]) {
    const point = await refOf(referer);
    assert.equal(fields(point).refHost, stored, referer);
    assert.deepEqual(point.doubles, [1, 1], referer);
  }
});

// ---------- robots and people ----------
const agent = (model) => `Mozilla/5.0 (Linux; Android 13; ${model}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36`;
const bot = (name) => `Mozilla/5.0 (compatible; ${name}; +http://example.org/about)`;
const PEOPLE = [UA.phone, UA.tablet, UA.android, UA.desktop, agent('CUBOT P80'), agent('CUBOT NOTE 30'), agent('Cubot KingKong 9'), agent('CUBOT_X30'), agent('Pixel 9'),
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 400.0.0.0',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0'];
const ROBOTS = [...['Googlebot/2.1', 'Google-InspectionTool/1.0', 'GoogleOther', 'GoogleOther-Image/1.0', 'AdsBot-Google', 'Storebot-Google/1.0', 'GPTBot/1.2', 'OAI-SearchBot/1.0', 'ChatGPT-User/1.0',
  'ClaudeBot/1.0', 'Claude-SearchBot/1.0', 'Claude-User/1.0', 'PerplexityBot/1.0', 'Perplexity-User/1.0', 'Bytespider', 'CCBot/2.0', 'Amazonbot/0.1', 'Applebot/0.1', 'bingbot/2.0',
  'DuckDuckBot/1.1', 'YandexBot/3.0', 'Baiduspider/2.0', 'AhrefsBot/7.0', 'SomeNewBot/0.1'].map(bot),
  'Twitterbot/1.0', 'Slackbot-LinkExpanding 1.0', 'TelegramBot (like TwitterBot)', 'facebookexternalhit/1.1', 'WhatsApp/2.23', 'curl/8.7.1', 'Wget/1.21', 'python-requests/2.32', 'Go-http-client/2.0', 'Java/21',
  agent('Pixel 9').replace('Chrome/', 'HeadlessChrome/'), agent('Nexus 5X') + ' (compatible; Googlebot/2.1)'];
test('people are counted, robots are not', async () => {
  for (const [list, expected] of [[PEOPLE, 1], [ROBOTS, 0]])
    for (const ua of list) assert.equal((await run('/', { headers: { 'user-agent': ua } })).points.length, expected, ua);
});

// ---------- lengths and limits ----------
test('a long page address is cut to 96 characters', async () => {
  const long = `/${'a'.repeat(200)}/`;
  assert.equal(fields((await run(long, {}, {}, { pages: [long] })).points[0]).path, long.slice(0, 96));
});
const streamed = (stream, headers = {}) => {
  const e = env(), r = new Request(`https://${HOST}/e`, { method: 'POST', body: stream, duplex: 'half', headers: { 'user-agent': UA.phone, ...same, ...headers } });
  return worker().then((w) => w.fetch(r, e)).then((res) => ({ res, e }));
};
test('a body without a stated length is read no further than the limit', async () => {
  let pulled = 0, cancelled = false;
  const stream = new ReadableStream({
    pull(c) { if (++pulled > 1000) return c.close(); c.enqueue(new TextEncoder().encode('x'.repeat(100))); },
    cancel() { cancelled = true; },
  });
  const { res, e } = await streamed(stream);
  assert.equal(res.status, 204);
  assert.ok(cancelled && pulled < 10, `pulled ${pulled}`);
  assert.equal(e.points.length, 0);
});
test('a stated length over the limit is refused unread', async () => {
  const { res, points } = await beacon('drew||', { 'content-length': '201' });
  assert.equal(res.status, 204);
  assert.equal(points.length, 0);
});
test('a body that breaks off is still answered 204, not handed to the static files', async () => {
  const { res, e } = await streamed(new ReadableStream({ pull(c) { c.error(new Error('gone')); } }));
  assert.equal(res.status, 204);
  assert.equal(e.asked.length, 0);
});
test('an event’s page is stored only if it is one of the site’s own', async () => {
  for (const referer of [`https://${HOST}/anything-a-visitor-typed`, 'https://evil.test/de/', `http://${HOST}/de/`])
    assert.equal(fields((await beacon('drew||', { referer })).points[0]).path, '', referer);
});

// ---------- labels and the store ----------
for (const label of ['yt', 'ig', 'qr']) {
  test(`/${label} goes home and counts`, async () => {
    const { res, points, e } = await run(`/${label}`, {});
    assert.equal(res.status, 302);
    assert.equal(res.headers.get('location'), `https://${HOST}/`);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.equal(e.asked.length, 0);
    assert.deepEqual([fields(points[0]).kind, fields(points[0]).label], ['source', label]);
  });
}
test('/go/appstore goes to the store and counts a tap', async () => {
  const { res, points } = await run('/go/appstore', {});
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), STORE);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.deepEqual([fields(points[0]).kind, fields(points[0]).label], ['tap', 'appstore']);
});
test('/go/appstore without a store address goes home and counts nothing', async () => {
  const { res, points } = await run('/go/appstore', {}, {}, { store: '' });
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), `https://${HOST}/`);
  assert.equal(points.length, 0);
});

for (const label of ['yt', 'ig', 'qr']) {
  test(`/${label}/ behaves like /${label}`, async () => {
    const { res, points, e } = await run(`/${label}/`, {});
    assert.equal(res.status, 302);
    assert.equal(res.headers.get('location'), `https://${HOST}/`);
    assert.equal(e.asked.length, 0);
    assert.deepEqual([fields(points[0]).label, fields(points[0]).path], [label, `/${label}`]);
  });
}

// ---------- events ----------
const same = { origin: `https://${HOST}`, 'sec-fetch-site': 'same-origin', 'content-type': 'text/plain;charset=UTF-8' };
const beacon = (body, headers = {}, config, envOptions) =>
  run('/e', { method: 'POST', body, headers: { ...same, referer: `https://${HOST}/de/`, ...headers } }, envOptions, config);
test('an allowed event is counted', async () => {
  const { res, points, e } = await beacon('scene|price|tear');
  assert.equal(res.status, 204);
  assert.equal(e.asked.length, 0);
  assert.deepEqual(points[0].indexes, ['event']);
  assert.deepEqual(fields(points[0]), { kind: 'event', path: '/de/', country: 'DE', refHost: '', device: 'phone', label: 'scene', detail: 'price', fx: 'tear' });
  assert.deepEqual(points[0].doubles, [1, 0]);
  assert.equal((await beacon('drew||')).points.length, 1);
});
const refused = {
  'an unknown name': ['name|x|'], 'a name every object has': ['constructor||'], 'an unknown value': ['scene|attic|'], 'a value where none belongs': ['drew|cat|'],
  'an unknown effect': ['drew||boom'], 'too many parts': ['drew|||x'], 'too few parts': ['drew'], 'an empty body': [''],
  'an oversized body': [`drew||${' '.repeat(300)}`], 'another origin': ['drew||', { origin: 'https://evil.test' }],
  'a cross-site fetch': ['drew||', { 'sec-fetch-site': 'cross-site' }], 'no sign of where from': ['drew||', { origin: '', 'sec-fetch-site': '' }],
  'another content type': ['drew||', { 'content-type': 'application/json' }], GPC: ['drew||', { 'sec-gpc': '1' }],
};
for (const [name, [body, headers]] of Object.entries(refused)) {
  test(`204 and nothing counted: ${name}`, async () => {
    const { res, points } = await beacon(body, headers);
    assert.equal(res.status, 204);
    assert.equal(points.length, 0);
  });
}
test('with events switched off /e counts nothing', async () => {
  const { res, points } = await beacon('drew||', {}, { events: null });
  assert.equal(res.status, 204);
  assert.equal(points.length, 0);
});

// ---------- it must never break the site ----------
test('a throwing or missing counter still serves everything', async () => {
  for (const stats of [{ writeDataPoint: () => { throw new Error('boom'); } }, null]) {
    const page = await run('/', {}, { stats });
    assert.equal(page.res.status, 200);
    assert.equal(await page.res.text(), PAGE);
    assert.equal(page.e.asked.length, 1, 'fetched once');
    assert.equal((await run('/yt', {}, { stats })).res.status, 302);
    assert.equal((await beacon('drew||', {}, undefined, { stats })).res.status, 204);
  }
});
test('anything else that throws hands the request to the static files', async () => {
  const { res, e } = await run('/', {}, {}, { headers: 5 });
  assert.equal(res.status, 200);
  assert.equal(await res.text(), PAGE);
  assert.ok(e.asked.length >= 1);
});

// ---------- headers ----------
test('a page gets the headers _headers would have set, only where missing', async () => {
  const headers = [['https://:project.pages.dev/*', [['X-Robots-Tag', 'noindex']]], ['https://:version.:project.pages.dev/*', [['X-Robots-Tag', 'noindex']]], ['/*', [['etag', '"other"']]]];
  for (const host of ['wakey.pages.dev', 'abc.wakey.pages.dev']) {
    const { res } = await run('/', { host }, {}, { headers });
    assert.equal(res.headers.get('x-robots-tag'), 'noindex', host);
    assert.equal(res.headers.get('etag'), '"a"');
    assert.equal(await res.text(), PAGE);
  }
  assert.equal((await run('/', {}, {}, { headers })).res.headers.get('x-robots-tag'), null);
});

// ---------- the client, from its source ----------
const CLIENT = readFileSync(join(site, 'count.js'), 'utf8').replace('/*@EVENTS*/ null', () => JSON.stringify(EVENTS));
function client(navigator = {}) {
  const sent = [], on = {};
  const document = { addEventListener: (type, f) => (on[type] ??= []).push(f) };
  new Function('navigator', 'document', CLIENT)({ sendBeacon: (u, body) => sent.push(`${u} ${body}`), ...navigator }, document);
  const emit = (type, event) => (on[type] ?? []).forEach((f) => f(event));
  const count = (name, value) => emit('wd:count', { detail: { name, value } });
  const link = (href, lang) => ({ closest: () => ({ href, dataset: lang ? { lang } : {} }) });
  // what a browser fires for a press of each button: the main one "click", the others "auxclick"
  const press = (button, href = 'https://www.youtube.com/@wakeydoodleapp', lang) => emit(button === 0 ? 'click' : 'auxclick', { button, target: link(href, lang) });
  return { sent, count, press, emit };
}
test('count.js: one message per click of the main or middle button, none for the right one', () => {
  for (const [button, messages] of [[0, 1], [1, 1], [2, 0]]) {
    const c = client();
    c.press(button);
    assert.equal(c.sent.length, messages, `button ${button}`);
  }
  const c = client();
  c.press(0); c.press(0);
  assert.equal(c.sent.length, 2, 'every click counts');
});
test('count.js: a click beside every link, or on another link, says nothing', () => {
  const c = client();
  c.emit('click', { button: 0, target: { closest: () => null } });
  c.press(0, 'https://wakeydoodle.com/support/');
  c.press(0, 'https://evil.test/https://www.youtube.com/');
  assert.deepEqual(c.sent, []);
});
test('count.js: drew, fx and each scene once', () => {
  const c = client();
  for (let i = 0; i < 3; i++) { c.count('drew'); c.count('fx', 'turn'); c.count('scene', 'price'); c.count('scene', 'ask'); }
  assert.deepEqual(c.sent, ['/e drew||', '/e fx|turn|turn', '/e scene|price|turn', '/e scene|ask|turn']);
});
test('count.js: GPC and DNT send nothing', () => {
  for (const off of [{ globalPrivacyControl: true }, { doNotTrack: '1' }]) {
    const c = client(off);
    c.count('drew'); c.count('fx', 'tear'); c.press(0); c.press(1); c.press(0, 'https://wakeydoodle.com/de/', 'de');
    assert.deepEqual(c.sent, []);
  }
});
test('count.js: a sendBeacon that throws or is missing does not reach the page', () => {
  for (const sendBeacon of [() => { throw new Error('refused'); }, undefined]) {
    const c = client({ sendBeacon });
    assert.doesNotThrow(() => { c.count('drew'); c.press(0); c.press(1); });
  }
});

// ---------- the build ----------
const LANGS = ['en', 'de', 'fr', 'it', 'es', 'ru', 'zh'];
// the scripts and stylesheets of a built site, as addresses: each carries the fingerprint of its content in its name
const stamped = (b) => readdirSync(b.out).filter((f) => /\.(js|css)$/.test(f) && f !== '_worker.js').sort().map((f) => `/${f}`);
const hash8 = (bytes) => createHash('sha256').update(bytes).digest('hex').slice(0, 8);
function build(t, { store = STORE, args = [] } = {}) {
  const tmp = mkdtempSync(join(tmpdir(), 'wd-build-'));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  writeFileSync(join(tmp, 'local.json'), JSON.stringify({ host: 'Test Host', appStoreUrl: store }));
  const out = join(tmp, 'out');
  execFileSync(process.execPath, [join(site, 'build.mjs'), '--release', `--local=${join(tmp, 'local.json')}`, `--out=${out}`, ...args], { stdio: 'pipe' });
  const read = (p) => readFileSync(join(out, p), 'utf8');
  const sitemap = [...read('sitemap.xml').matchAll(/<loc>https:\/\/wakeydoodle\.com([^<]*)<\/loc>/g)].map((m) => m[1]);
  return { out, read, sitemap };
}
const matches = (rule, path) => new RegExp(`^${rule.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`).test(path);
const inWorker = (routes, path) => routes.include.some((r) => matches(r, path)) && !routes.exclude.some((r) => matches(r, path));
const privacy = (b, code) => b.read(code === 'en' ? 'privacy/index.html' : code === 'de' ? 'de/datenschutz/index.html' : `${code}/privacy/index.html`);
const websiteParagraphs = (html) => html.split('id="website">')[1].split('</div>')[0].match(/<p[ >]/g).length;

test('the built site', async (t) => {
  const b = build(t);
  const routes = JSON.parse(b.read('_routes.json'));
  await t.test('_routes.json is valid and runs the worker only where it must', () => {
    assert.equal(routes.version, 1);
    assert.ok(Array.isArray(routes.include) && routes.include.length && Array.isArray(routes.exclude));
    assert.ok(routes.include.length + routes.exclude.length <= 100);
    assert.equal(b.sitemap.length, 21);
    for (const p of [...b.sitemap, '/yt', '/yt/', '/ig', '/ig/', '/qr', '/qr/', '/e', '/go/appstore']) assert.ok(inWorker(routes, p), p);
    const assets = new Set(['/robots.txt', '/sitemap.xml', '/licences.txt', '/impressum', '/impressum/', '/legal', '/legal/', ...stamped(b)]);
    for (const p of b.sitemap) {
      const html = b.read(`${p}index.html`);
      for (const [, u] of html.matchAll(/(?:src|href)="(\/[^"#?]*\.[a-z0-9]+)(?:\?[^"]*)?"/g)) assets.add(u);
      for (const [, set] of html.matchAll(/srcset="([^"]+)"/g)) for (const c of set.split(',')) assets.add(c.trim().split(' ')[0]);
    }
    assert.ok([...assets].some((a) => /^\/count\.[0-9a-f]{8}\.js$/.test(a)));
    for (const name of ['creature', 'doodle']) assert.ok([...assets].some((a) => a.startsWith(`/${name}.`)), name);
    for (const p of assets) assert.ok(!inWorker(routes, p), p);
  });
  await t.test('the built worker runs with the build’s own settings', async () => {
    const built = (await importText(b.read('_worker.js'))).default;
    const e = env();
    const tap = await built.fetch(request('/go/appstore'), e);
    assert.equal(tap.headers.get('location'), STORE);
    await built.fetch(request('/e', { method: 'POST', body: 'lang|zh|', headers: same }), e);
    assert.equal(e.points.length, 2);
  });
  await t.test('every page: the policy, the client before the other modules, the store link through the site', () => {
    for (const p of [...b.sitemap.map((s) => `${s}index.html`), '404.html']) {
      const html = b.read(p);
      assert.match(html, /default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'"/);
      assert.match(html, /<script src="\/count\.[0-9a-f]{8}\.js" type="module"><\/script>/);
    }
    const home = b.read('index.html');
    assert.ok(home.indexOf('src="/count.') > 0 && home.indexOf('src="/count.') < home.indexOf('src="/stage.'));
    assert.match(home, /class="badge" href="\/go\/appstore"/);
    assert.match(home, /href="https:\/\/wakeydoodle\.com\/go\/appstore"[^>]*data-qr/);
    assert.ok(!home.includes(STORE));
  });
  await t.test('each language shows Apple\'s badge in that language, at its own width', () => {
    const seen = new Set();
    for (const [page, lang] of [['index.html', 'en'], ['de/index.html', 'de'], ['fr/index.html', 'fr'], ['it/index.html', 'it'], ['es/index.html', 'es'], ['ru/index.html', 'ru'], ['zh/index.html', 'zh']]) {
      const img = b.read(page).match(/class="badge"[^>]*><img src="\/vendor\/(badge-(\w+)\.svg)" alt="[^"]+" width="(\d+)" height="40">/);
      assert.ok(img, `${page} has no badge`);
      assert.equal(img[2], lang, `${page} shows the badge of another language`);
      const art = b.read(`vendor/${img[1]}`);
      const [, w, h] = art.match(/<svg[^>]*\swidth="([\d.]+)"[^>]*\sheight="([\d.]+)"/);
      assert.equal(Number(img[3]), Math.round(w * 40 / h), `${page}: the width is not the artwork's`);
      assert.match(art, /<title>Download_on_the_App_Store_Badge_/, `${img[1]} is not Apple's file`);
      assert.ok(!/<script|href=|<image|foreignObject/i.test(art), `${img[1]} holds more than a drawing`);
      seen.add(createHash('sha256').update(art).digest('hex'));
    }
    assert.equal(seen.size, 7, 'two languages share one badge file');
  });
  await t.test('robots.txt shuts out /go/ and /e and nothing of the site', () => {
    // as Google and RFC 9309 read it: the longest rule that matches decides, "*" is anything, "$" the end
    const rules = [...b.read('robots.txt').matchAll(/^(Allow|Disallow): *(\S+)$/gm)].map(([, kind, rule]) => ({ allow: kind === 'Allow', rule,
      re: new RegExp(`^${rule.replace(/\$$/, '').replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}${rule.endsWith('$') ? '$' : ''}`) }));
    const allowed = (path) => rules.filter((r) => r.re.test(path)).sort((x, y) => y.rule.length - x.rule.length || y.allow - x.allow)[0]?.allow ?? true;
    for (const p of ['/go/appstore', '/e']) assert.ok(!allowed(p), p);
    const own = new Set([...b.sitemap, '/sitemap.xml']);
    for (const p of b.sitemap) for (const [, u] of b.read(`${p}index.html`).matchAll(/(?:src|href)="(\/[^"#?]*)/g)) if (!u.startsWith('/go/')) own.add(u);
    for (const p of own) assert.ok(allowed(p), p);
  });
  await t.test('the built worker has the rules of _headers', async () => {
    assert.match(b.read('_headers'), /pages\.dev\/\*\n  X-Robots-Tag: noindex/);
    assert.match(b.read('_headers'), /^\/\*\n  Strict-Transport-Security: max-age=31536000\n  X-Frame-Options: DENY\n  Permissions-Policy: [^\n]+\n  Cross-Origin-Opener-Policy: same-origin\n/);
    const built = (await importText(b.read('_worker.js'))).default;
    for (const path of ['/', '/de/', '/yt']) {
      const h = (await built.fetch(request(path), env())).headers;
      assert.equal(h.get('strict-transport-security'), 'max-age=31536000', path);
      assert.equal(h.get('x-frame-options'), 'DENY', path);
    }
    for (const host of ['wakey.pages.dev', 'abc.wakey.pages.dev'])
      assert.equal((await built.fetch(request('/', { host }), env())).headers.get('x-robots-tag'), 'noindex', host);
  });
  await t.test('fallbacks in _redirects, and the whole of _headers', () => {
    assert.match(b.read('_redirects'), new RegExp(`^/go/appstore ${STORE} 302$`, 'm'));
    assert.match(b.read('_redirects'), /^\/yt \/ 302$/m);
    const year = (url) => `${url}\n  ! Cache-Control\n  Cache-Control: public, max-age=31536000, immutable\n\n`;
    assert.equal(b.read('_headers'), `/*\n  Strict-Transport-Security: max-age=31536000\n  X-Frame-Options: DENY\n  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()\n  Cross-Origin-Opener-Policy: same-origin\n\n${year('/fonts/bricolage.*')}${stamped(b).map(year).join('')}https://:project.pages.dev/*\n  X-Robots-Tag: noindex\n\nhttps://:version.:project.pages.dev/*\n  X-Robots-Tag: noindex\n`);
  });
  await t.test('a script or stylesheet is kept for a year only because its name changes with its content', () => {
    // every one of them carries its fingerprint in its name, and nothing asks for one without it
    const all = readdirSync(b.out).filter((f) => /\.(js|css)$/.test(f) && f !== '_worker.js');
    assert.ok(all.length >= 14, String(all.length));
    for (const f of all) assert.match(f, /^[a-z-]+\.[0-9a-f]{8}\.(js|css)$/, f);
    for (const f of all) assert.equal(hash8(readFileSync(join(b.out, f))), f.split('.')[1], f);
    const texts = [...b.sitemap.map((s) => `${s}index.html`), '404.html', ...all].map((p) => b.read(p)).join('\n');
    const asked = [...texts.matchAll(/(?:src|href)="\/([a-z-]+\.[^"]*?(?:js|css))[^"]*"|'\.\/([^']+\.js)'/g)].map((m) => m[1] ?? m[2]);
    assert.ok(asked.length > 100, String(asked.length));
    for (const name of asked) assert.ok(all.includes(name), name);
    for (const f of all) assert.ok(asked.includes(f), `nothing asks for ${f}`);
  });
  await t.test('ten privacy sections in every language, and no more “no analytics”', () => {
    for (const code of LANGS) {
      const ids = [...privacy(b, code).matchAll(/<div class="a" id="([^"]+)"/g)].map((m) => m[1]);
      assert.deepEqual(ids, ['kept', 'camera', 'icloud', 'purchases', 'from-others', 'children', 'delete', 'rights', 'questions', 'website'], code);
    }
    assert.ok(!privacy(b, 'en').includes('has no analytics'));
    assert.ok(!privacy(b, 'de').includes('hat keine Auswertung'));
  });
  await t.test('--no-events leaves layer 2 out', async (t2) => {
    const off = build(t2, { args: ['--no-events'] });
    assert.ok(!readdirSync(off.out).some((f) => f.startsWith('count.')));
    for (const p of [...off.sitemap.map((s) => `${s}index.html`), '404.html']) assert.doesNotMatch(off.read(p), /\/count\.|connect-src/);
    for (const code of LANGS) assert.equal(websiteParagraphs(privacy(off, code)), websiteParagraphs(privacy(b, code)) - 1, code);
    const built = (await importText(off.read('_worker.js'))).default;
    const e = env();
    assert.equal((await built.fetch(request('/e', { method: 'POST', body: 'drew||', headers: same }), e)).status, 204);
    assert.equal(e.points.length, 0);
  });
  await t.test('without a store address', async (t2) => {
    const none = build(t2, { store: '' });
    assert.match(none.read('_redirects'), /^\/go\/appstore \/ 302$/m);
    assert.doesNotMatch(none.read('index.html'), /go\/appstore/);
  });

  // ---------- the client ----------
  await t.test('count.js sends what is allowed, once where it says once, with the effect', () => {
    const client = (navigator) => {
      const sent = [], on = {};
      const document = { addEventListener: (type, f) => (on[type] ??= []).push(f) };
      new Function('navigator', 'document', b.read(stamped(b).find((f) => f.startsWith('/count.')).slice(1)))({ sendBeacon: (u, body) => sent.push(`${u} ${body}`), ...navigator }, document);
      const emit = (type, event) => (on[type] ?? []).forEach((f) => f(event));
      const count = (name, value) => emit('wd:count', { detail: { name, value } });
      const tap = (href, lang) => emit('click', { button: 0, target: { closest: () => ({ href, dataset: lang ? { lang } : {} }) } });
      return { sent, count, tap, emit };
    };
    const c = client({});
    c.count('drew'); c.count('drew');
    c.count('fx', 'turn'); c.count('fx', 'tear');
    for (const v of ['price', 'price', 'ask', 'attic']) c.count('scene', v);
    c.count('nonsense'); c.emit('wd:count', {});
    c.tap('https://www.youtube.com/@wakeydoodleapp'); c.tap('https://www.instagram.com/wakeydoodleapp/'); c.tap('https://wakeydoodle.com/support/');
    c.tap('https://wakeydoodle.com/de/', 'de');
    assert.deepEqual(c.sent, ['/e drew||', '/e fx|turn|turn', '/e scene|price|turn', '/e scene|ask|turn', '/e social|youtube|turn', '/e social|instagram|turn', '/e lang|de|turn']);
    for (const off of [{ globalPrivacyControl: true }, { doNotTrack: '1' }]) {
      const q = client(off);
      q.count('drew'); q.tap('https://www.youtube.com/@wakeydoodleapp');
      assert.deepEqual(q.sent, []);
    }
  });
});
