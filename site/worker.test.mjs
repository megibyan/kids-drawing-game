// The site's own counter.  node --test site/worker.test.mjs
// The worker and the client are tested as the build writes them: the placeholder replaced, nothing imported.
// The build tests need prototype/node_modules (as the build does) and use a made-up local file, never the owner's.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = dirname(fileURLToPath(import.meta.url));
const EVENTS = { drew: [], scene: ['places', 'price', 'rules', 'ask', 'get'], fx: ['tear', 'turn', 'draw', 'none'], social: ['youtube', 'instagram'], lang: ['en', 'de', 'fr', 'it', 'es', 'ru', 'zh'] };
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

// ---------- the build ----------
const LANGS = ['en', 'de', 'fr', 'it', 'es', 'ru', 'zh'];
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
    for (const p of [...b.sitemap, '/yt', '/ig', '/qr', '/e', '/go/appstore']) assert.ok(inWorker(routes, p), p);
    const assets = new Set(['/robots.txt', '/sitemap.xml', '/licences.txt', '/impressum', '/impressum/', '/legal', '/legal/', '/creature.js', '/doodle.js']);
    for (const p of b.sitemap) {
      const html = b.read(`${p}index.html`);
      for (const [, u] of html.matchAll(/(?:src|href)="(\/[^"#?]*\.[a-z0-9]+)(?:\?[^"]*)?"/g)) assets.add(u);
      for (const [, set] of html.matchAll(/srcset="([^"]+)"/g)) for (const c of set.split(',')) assets.add(c.trim().split(' ')[0]);
    }
    assert.ok(assets.has('/count.js'));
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
      assert.match(html, /<script src="\/count\.js\?v=[0-9a-f]{8}" type="module"><\/script>/);
    }
    const home = b.read('index.html');
    assert.ok(home.indexOf('/count.js') < home.indexOf('/stage.js'));
    assert.match(home, /class="badge" href="\/go\/appstore"/);
    assert.match(home, /href="https:\/\/wakeydoodle\.com\/go\/appstore"[^>]*data-qr/);
    assert.ok(!home.includes(STORE));
  });
  await t.test('robots.txt shuts out /go/ and /e without shutting out /es/', () => {
    const robots = b.read('robots.txt');
    assert.match(robots, /^Disallow: \/go\/$/m);
    assert.match(robots, /^Disallow: \/e\$$/m);
  });
  await t.test('fallbacks in _redirects, _headers as before', () => {
    assert.match(b.read('_redirects'), new RegExp(`^/go/appstore ${STORE} 302$`, 'm'));
    assert.match(b.read('_redirects'), /^\/yt \/ 302$/m);
    assert.equal(b.read('_headers'), '/fonts/bricolage.*\n  ! Cache-Control\n  Cache-Control: public, max-age=31536000, immutable\n\nhttps://:project.pages.dev/*\n  X-Robots-Tag: noindex\n\nhttps://:version.:project.pages.dev/*\n  X-Robots-Tag: noindex\n');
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
    assert.ok(!existsSync(join(off.out, 'count.js')));
    for (const p of [...off.sitemap.map((s) => `${s}index.html`), '404.html']) assert.doesNotMatch(off.read(p), /count\.js|connect-src/);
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
      new Function('navigator', 'document', b.read('count.js'))({ sendBeacon: (u, body) => sent.push(`${u} ${body}`), ...navigator }, document);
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
