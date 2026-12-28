// Prints the site's own numbers (see worker.js) for the last days:  node site/tools/stats.mjs [days]   (1 to 92, default 30)
// Reads them from Cloudflare's Analytics Engine SQL API. The account, the dataset and the token come from the
// environment only, never from a file: CF_ACCOUNT_ID, CF_AE_DATASET, CF_API_TOKEN (permission "Account Analytics: Read").
// Counts are SUM(_sample_interval): the service may keep only a sample of many points, and that sum undoes it.
import { fileURLToPath } from 'node:url';

export function settings(env) {
  const missing = ['CF_ACCOUNT_ID', 'CF_AE_DATASET', 'CF_API_TOKEN'].filter((k) => !env[k]);
  if (missing.length) throw new Error(`not set in the environment: ${missing.join(', ')}`);
  // only the variable is named: a value, the token above all, must never reach the screen
  if (!/^[0-9a-f]{32}$/i.test(env.CF_ACCOUNT_ID)) throw new Error('CF_ACCOUNT_ID is not an account id (32 hex digits)');
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(env.CF_AE_DATASET)) throw new Error('CF_AE_DATASET is not a dataset name (letters, digits and "_")');
  if (!/^[\x21-\x7e]+$/.test(env.CF_API_TOKEN)) throw new Error('CF_API_TOKEN holds a space, a line break or another character a token cannot have (a wrapped paste?)');
  return { account: env.CF_ACCOUNT_ID, dataset: env.CF_AE_DATASET, token: env.CF_API_TOKEN };
}

// blobs: 1 kind, 2 path, 3 country, 4 refHost, 5 device, 6 label, 7 detail, 8 fx; double2: entry
export function queries(dataset, days) {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(dataset)) throw new Error('the dataset name may hold letters, digits and "_" only');
  if (!Number.isInteger(days) || days < 1 || days > 92) throw new Error('days: a whole number from 1 to 92 (the service keeps three months)');
  const q = (select, where, rest) => `SELECT ${select} FROM ${dataset} WHERE ${where} AND timestamp > NOW() - INTERVAL '${days}' DAY ${rest} FORMAT JSON`;
  const top = (blob, where) => q(`${blob} AS k, SUM(_sample_interval) AS n`, where, 'GROUP BY k ORDER BY n DESC LIMIT 25');
  const view = "blob1 = 'view'";
  return {
    days: q("toStartOfInterval(timestamp, INTERVAL '1' DAY) AS day, SUM(_sample_interval) AS views, SUM(_sample_interval * double2) AS entries", view, 'GROUP BY day ORDER BY day'),
    paths: top('blob2', view),
    countries: top('blob3', view),
    referrers: top('blob4', `${view} AND double2 = 1`),
    devices: top('blob5', view),
    sources: top('blob6', "blob1 = 'source'"),
    taps: top('blob6', "blob1 = 'tap'"),
    events: q('blob6 AS name, blob7 AS value, blob8 AS fx, SUM(_sample_interval) AS n', "blob1 = 'event'", 'GROUP BY name, value, fx ORDER BY n DESC LIMIT 1000'),
  };
}

export async function fetchAll({ account, dataset, token }, days, fetcher = fetch) {
  const out = {};
  for (const [name, sql] of Object.entries(queries(dataset, days))) {
    // No error of the request itself is passed on: its message can quote the header, and with it the token.
    let res, text;
    try {
      res = await fetcher(`https://api.cloudflare.com/client/v4/accounts/${account}/analytics_engine/sql`,
        { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: sql });
      text = await res.text();
    } catch {
      throw new Error(`query "${name}" could not be sent or its answer read (network? token pasted whole?)`);
    }
    if (!res.ok) throw new Error(`query "${name}" was refused: ${res.status} ${text.replaceAll(token, '…').slice(0, 200)}`);
    try { out[name] = JSON.parse(text).data ?? []; } catch { throw new Error(`query "${name}": the answer is not JSON`); }
  }
  return out;
}

const n = (v) => Math.round(Number(v) || 0);
const row = (label, ...numbers) => `  ${String(label).padEnd(28)}${numbers.map((v) => String(v).padStart(9)).join('')}`;

export function report(r, days) {
  const lines = [`wakeydoodle.com, last ${days} days (counted by the site itself; views and visits, not people)`];
  const block = (title, rows) => lines.push('', title, ...(rows.length ? rows : ['  nothing yet']));
  const list = (title, data, empty) => block(title, data.map(({ k, n: count }) => row(k || empty, n(count))));
  const sum = (key) => r.days.reduce((total, d) => total + n(d[key]), 0);
  block('Views and entries per day (UTC; an entry is a view that did not come from a page of the site)',
    [row('day', 'views', 'entries'), ...r.days.map((d) => row(String(d.day).slice(0, 10), n(d.views), n(d.entries))), row('total', sum('views'), sum('entries'))]);
  list('Top pages (views)', r.paths, '(unknown)');
  lines.push('  “/” includes visitors who are then sent on to their language’s page (they count there too)');
  list('Countries (views)', r.countries, '(unknown)');
  list('Where entries came from (referring host)', r.referrers, '(none)');
  list('Devices (views)', r.devices, '(unknown)');
  const count = (data, key) => n(data.find((d) => d.k === key)?.n);
  block('Short addresses', ['yt', 'ig', 'qr'].map((k) => row(k, count(r.sources, k))));
  block('Taps on the App Store link', [row('appstore', count(r.taps, 'appstore'))]);

  const events = (name, value, fx) => r.events
    .filter((e) => e.name === name && (value === null || e.value === value) && (fx === null || e.fx === fx))
    .reduce((total, e) => total + n(e.n), 0);
  const scenes = ['places', 'price', 'rules', 'ask', 'get'];
  const table = [row('effect', 'loads', 'drew', ...scenes, 'social')];
  for (const fx of ['tear', 'turn', 'draw', 'slide', 'none', '']) {
    table.push(row(fx || '(no effect)', events('fx', null, fx), events('drew', null, fx), ...scenes.map((s) => events('scene', s, fx)), events('social', null, fx)));
  }
  block('Per effect (messages from count.js; "loads" are the page loads that said which effect they showed)', table);
  block('Social links tapped', ['youtube', 'instagram'].map((v) => row(v, events('social', v, null))));
  const langs = [...new Set(r.events.filter((e) => e.name === 'lang').map((e) => e.value))];
  block('Language chosen in the menu', langs.map((v) => row(v, events('lang', v, null))));
  return lines.join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const days = Number(process.argv[2] ?? 30);
    const s = settings(process.env);
    console.log(report(await fetchAll(s, days), days));
  } catch (e) {
    console.error(`ERROR: ${e.message}`);
    process.exit(1);
  }
}
