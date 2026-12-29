// The header's menu.  node --test site/menu.test.mjs
// On a phone the language menu also holds the links to the other pages. Its entries must not carry a class name that the
// styles of the page give a meaning of their own: `.page` is a whole sheet of the scenes (position: absolute; inset: 0),
// and menu entries named so lay over all seven languages and took every tap (found by the owner on a phone, 2026-12-29).
// Needs prototype/node_modules (as the build does) and uses a made-up local file, never the owner's.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = dirname(fileURLToPath(import.meta.url));
const tmp = mkdtempSync(join(tmpdir(), 'wd-menu-'));
writeFileSync(join(tmp, 'local.json'), JSON.stringify({ host: 'Example Hosting GmbH (made-up), Musterstadt', appStoreUrl: '', appStoreId: '' }));
execFileSync(process.execPath, [join(site, 'build.mjs'), `--local=${join(tmp, 'local.json')}`, `--out=${join(tmp, 'out')}`], { stdio: 'pipe' });
const out = join(tmp, 'out');
test.after(() => rmSync(tmp, { recursive: true, force: true }));

const css = (start) => readFileSync(join(out, readdirSync(out).find((f) => f.startsWith(start) && f.endsWith('.css'))), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
// every selector of a stylesheet, media queries opened up
const selectors = (text) => [...text.replace(/@[^{]+\{/g, '').matchAll(/([^{}]+)\{/g)].flatMap((m) => m[1].split(',')).map((s) => s.trim()).filter(Boolean);
const menuOf = (html) => html.match(/<details class="langs">[\s\S]*?<\/details>/)[0];

for (const page of ['index.html', 'de/index.html', 'support/index.html', 'privacy/index.html']) {
  test(`${page}: no entry of the menu is styled by a rule that does not name the menu`, () => {
    const menu = menuOf(readFileSync(join(out, page), 'utf8'));
    const classes = new Set([...menu.matchAll(/<(?:li|a|ul)\b[^>]*\bclass="([^"]+)"/g)].flatMap((m) => m[1].split(/\s+/)));
    const strangers = [];
    for (const sheet of ['style.', 'chrome.']) for (const s of selectors(css(sheet))) {
      if (s.includes('.langs')) continue;
      for (const c of classes) if (new RegExp(`\\.${c}(?![\\w-])`).test(s)) strangers.push(`${sheet}css: ${s}`);
    }
    assert.deepEqual(strangers, []);
  });
  test(`${page}: the menu offers the seven languages and, for a phone, the other pages`, () => {
    const menu = menuOf(readFileSync(join(out, page), 'utf8'));
    assert.equal([...menu.matchAll(/<a [^>]*data-lang="/g)].length, 7);
    assert.equal([...menu.matchAll(/<li class="[^"]+"><a /g)].length, 2);
  });
}
