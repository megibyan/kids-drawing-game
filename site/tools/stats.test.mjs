// node --test site/tools/stats.test.mjs   (no network: the service's answers are made up here)
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { queries, report, fetchAll, settings } from './stats.mjs';

const RECORDED = {
  days: [{ day: '2026-12-26 00:00:00', views: '40', entries: 25 }, { day: '2026-12-27 00:00:00', views: '12', entries: 9 }],
  paths: [{ k: '/', n: '30' }, { k: '/de/', n: '22' }],
  countries: [{ k: 'DE', n: '41' }, { k: '', n: '11' }],
  referrers: [{ k: '', n: '20' }, { k: 'www.google.com', n: '14' }],
  devices: [{ k: 'phone', n: '33' }, { k: 'desktop', n: '19' }],
  sources: [{ k: 'ig', n: '5' }],
  taps: [{ k: 'appstore', n: '7' }],
  events: [
    { name: 'fx', value: 'tear', fx: 'tear', n: '10' }, { name: 'fx', value: 'turn', fx: 'turn', n: '8' },
    { name: 'drew', value: '', fx: 'tear', n: '4' }, { name: 'scene', value: 'price', fx: 'tear', n: '6' },
    { name: 'social', value: 'youtube', fx: 'turn', n: '1' }, { name: 'drew', value: '', fx: '', n: '2' }, { name: 'lang', value: 'fr', fx: '', n: '3' },
  ],
};

test('the queries: sampled counts, the asked number of days, the named dataset', () => {
  const q = queries('wd_stats', 30);
  assert.deepEqual(Object.keys(q), Object.keys(RECORDED));
  for (const sql of Object.values(q)) {
    assert.match(sql, /SUM\(_sample_interval/);
    assert.match(sql, /FROM wd_stats WHERE /);
    assert.match(sql, /timestamp > NOW\(\) - INTERVAL '30' DAY/);
    assert.match(sql, /FORMAT JSON$/);
    assert.doesNotMatch(sql, /count\(\)/i);
  }
});
test('each query reads its own kind and its own column', () => {
  const q = queries('wd_stats', 7);
  const where = (sql) => sql.match(/ WHERE (.*?) AND timestamp/)[1];
  const select = (sql) => sql.match(/^SELECT (.*?) FROM /)[1];
  assert.equal(where(q.days), "blob1 = 'view'");
  assert.equal(select(q.days), "toStartOfInterval(timestamp, INTERVAL '1' DAY) AS day, SUM(_sample_interval) AS views, SUM(_sample_interval * double2) AS entries");
  for (const [name, column, filter] of [
    ['paths', 'blob2', "blob1 = 'view'"], ['countries', 'blob3', "blob1 = 'view'"], ['referrers', 'blob4', "blob1 = 'view' AND double2 = 1"],
    ['devices', 'blob5', "blob1 = 'view'"], ['sources', 'blob6', "blob1 = 'source'"], ['taps', 'blob6', "blob1 = 'tap'"],
  ]) {
    assert.equal(select(q[name]), `${column} AS k, SUM(_sample_interval) AS n`, name);
    assert.equal(where(q[name]), filter, name);
  }
  assert.equal(select(q.events), 'blob6 AS name, blob7 AS value, blob8 AS fx, SUM(_sample_interval) AS n');
  assert.equal(where(q.events), "blob1 = 'event'");
});
const GOOD = { CF_ACCOUNT_ID: 'a'.repeat(32), CF_AE_DATASET: 'wd_stats', CF_API_TOKEN: 'SECRET-TOKEN_123.x' };
const BROKEN = ['SECRET-TOKEN\nabc', 'SECRET-TOKEN’', 'SECRET\r\nx', 'SECRET TOKEN', 'SECRET\tx', ' SECRET', 'SECRET\n'];
test('a value that does not look right is refused, and only its variable is named', () => {
  assert.deepEqual(settings(GOOD), { account: GOOD.CF_ACCOUNT_ID, dataset: 'wd_stats', token: GOOD.CF_API_TOKEN });
  for (const [name, bad] of [...BROKEN.map((v) => ['CF_API_TOKEN', v]), ['CF_ACCOUNT_ID', 'SECRET'], ['CF_ACCOUNT_ID', `${'a'.repeat(32)}\n`], ['CF_AE_DATASET', 'SECRET;x'], ['CF_AE_DATASET', 'SECRET\n']]) {
    assert.throws(() => settings({ ...GOOD, [name]: bad }), (e) => e.message.includes(name) && !e.message.includes('SECRET'), JSON.stringify(bad));
  }
});
test('the command prints no part of a broken token', () => {
  for (const token of BROKEN) {
    const run = spawnSync(process.execPath, [fileURLToPath(new URL('./stats.mjs', import.meta.url)), '7'], { env: { ...GOOD, CF_API_TOKEN: token }, encoding: 'utf8' });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /CF_API_TOKEN/);
    assert.doesNotMatch(run.stdout + run.stderr, /SECRET/);
  }
});
test('no error of a request shows what was sent', async () => {
  const fail = (fetcher, token = 'SECRET-TOKEN') => fetchAll({ account: 'a'.repeat(32), dataset: 'd', token }, 7, fetcher);
  const quiet = (pattern) => (e) => pattern.test(e.message) && !e.message.includes('SECRET') && !e.cause;
  // the reviewer's case: building the request itself throws, and its message quotes the header
  await assert.rejects(fail(async (url, init) => new Request(url, init), 'SECRET-TOKEN\nabc'), quiet(/could not be sent/));
  await assert.rejects(fail(async () => { throw new TypeError('Bearer SECRET-TOKEN'); }), quiet(/could not be sent/));
  await assert.rejects(fail(async () => new Response(`no: Bearer SECRET-TOKEN ${'z'.repeat(500)}`, { status: 401 })), (e) => quiet(/401 no:/)(e) && e.message.length < 260);
  await assert.rejects(fail(async () => new Response('SECRET-TOKEN is not JSON')), quiet(/not.*JSON/));
});
test('the report says what “/” holds', () => {
  assert.match(report(RECORDED, 7), /^.*“\/” includes visitors who are then sent on to their language’s page.*$/m);
});
test('nothing but a plain name and a plain number gets into a query', () => {
  assert.throws(() => queries('x; DROP', 7));
  for (const days of [0, -1, 1.5, 93, NaN, "1' OR '1"]) assert.throws(() => queries('wd_stats', days), String(days));
});
test('the settings come from the environment, and a missing one is named', () => {
  assert.throws(() => settings({}), /CF_ACCOUNT_ID, CF_AE_DATASET, CF_API_TOKEN/);
  assert.throws(() => settings({ CF_ACCOUNT_ID: '../x', CF_AE_DATASET: 'a', CF_API_TOKEN: 't' }), /CF_ACCOUNT_ID/);
});
test('the answers are fetched with the token and read', async () => {
  const seen = [];
  const names = Object.keys(RECORDED);
  const got = await fetchAll({ account: 'a'.repeat(32), dataset: 'wd_stats', token: 'T' }, 7, async (url, init) => {
    seen.push([url, init.headers.authorization, init.method]);
    return new Response(JSON.stringify({ data: RECORDED[names[seen.length - 1]], rows: 1 }));
  });
  assert.equal(seen.length, names.length);
  assert.deepEqual(seen[0], [`https://api.cloudflare.com/client/v4/accounts/${'a'.repeat(32)}/analytics_engine/sql`, 'Bearer T', 'POST']);
  assert.deepEqual(got, RECORDED);
  await assert.rejects(fetchAll({ account: 'a', dataset: 'd', token: 'SECRET' }, 7, async () => new Response('bad query', { status: 422 })), (e) => /422.*bad query/.test(e.message) && !e.message.includes('SECRET'));
});
test('the report', () => {
  const text = report(RECORDED, 7);
  for (const line of [/last 7 days/, /2026-12-26 +40 +25/, /total +52 +34/, /\/de\/ +22/, /\(unknown\) +11/, /\(none\) +20/, /www\.google\.com +14/, /phone +33/, /ig +5/, /yt +0/, /qr +0/, /appstore +7/,
    /tear +10 +4 .*/, /turn +8 +0/, /\(no effect\) +0 +2/, /youtube +1/, /fr +3/]) assert.match(text, line);
  assert.match(report(Object.fromEntries(Object.keys(RECORDED).map((k) => [k, []])), 1), /total +0 +0/);
});
