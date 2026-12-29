// Builds the website into site/out.  node site/build.mjs [--release] [--local=FILE] [--out=DIR] [--no-events]
// Needs Node, and esbuild and three.js from prototype/node_modules (npm install in prototype/) for the home page's creature.
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, cpSync, renameSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { qrSvg } from './qr.mjs';

const site = dirname(fileURLToPath(import.meta.url));
const repo = join(site, '..');
const option = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const out = resolve(option('out') ?? join(site, 'out'));
const release = process.argv.includes('--release');
const events = !process.argv.includes('--no-events'); // the second layer of the counting: count.js and POST /e
if (option('out') && existsSync(out) && !existsSync(join(out, 'index.html')) && readdirSync(out).length) { console.error('ERROR: --out names a folder that is not a built site'); process.exit(1); }
const read = (...p) => readFileSync(join(...p), 'utf8');
const fail = (msg) => { console.error(`ERROR: ${msg}`); rmSync(out, { recursive: true, force: true }); process.exit(1); };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------- the local file ----------
const example = JSON.parse(read(site, 'impressum.example.json'));
const localFile = resolve(option('local') ?? join(site, 'impressum.local.json')); // another file: to try a state without touching the owner's
let local = null;
if (existsSync(localFile)) {
  // the parser's message can quote the file, so it is not printed
  try { local = JSON.parse(read(localFile)); } catch { fail('site/impressum.local.json is not valid JSON'); }
}
const value = (k) => String(local?.[k] ?? '').trim();
// Only the host and the store address are printed. Whatever else an older local file holds (a name, an address) is not
// used, and the check at the end makes sure that none of it reaches a written file.
const REQUIRED = ['host'];

const problems = []; // field names only, never values: build logs get pasted around
if (!local) problems.push('site/impressum.local.json is missing');
else {
  for (const k of REQUIRED) if (!value(k)) problems.push(`"${k}" is empty`);
  for (const k of Object.keys(example)) {
    const v = value(k);
    if (v && (v === example[k] || /example\.(com|org|net)|muster|made-up|__\w+__/i.test(v))) problems.push(`"${k}" holds an example value or a placeholder`);
  }
  if (value('appStoreUrl') && !value('appStoreUrl').startsWith('https://apps.apple.com/')) problems.push('"appStoreUrl" does not start with https://apps.apple.com/');
  if (value('appStoreId') && !/^\d+$/.test(value('appStoreId'))) problems.push('"appStoreId" is not a number');
}
if (release && problems.length) fail(`release build refused:\n  - ${problems.join('\n  - ')}`);

// ---------- a small Markdown reader, enough for PRIVACY.md and SUPPORT.md ----------
const inline = (s) => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
    if (!/^(https:\/\/|mailto:|\/)/.test(u)) fail(`a relative link in the source would break on the website: ${u}`);
    return `<a href="${u}">${t}</a>`;
  });
const cells = (row) => row.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

function markdown(md) {
  const lines = md.split('\n');
  const html = [];
  for (let i = 0; i < lines.length;) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const h = line.match(/^(#{3,4}) (.*)/);
    if (h) { const n = h[1].length - 1; html.push(`<h${n}>${inline(h[2])}</h${n}>`); i++; continue; }
    if (line.startsWith('|')) {
      const rows = [];
      while (lines[i]?.startsWith('|')) rows.push(cells(lines[i++]));
      const [head, , ...body] = rows;
      html.push(`<table><thead><tr>${head.map((c) => `<th scope="col">${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map((r) =>
        `<tr>${r.map((c, j) => `<td${head.length > 2 && j ? ` data-label="${esc(head[j])}${/[?:]$/.test(head[j]) ? '' : ':'}"` : ''}>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
      continue;
    }
    if (line.startsWith('- ')) {
      const items = [];
      while (lines[i]?.startsWith('- ')) {
        let item = lines[i++].slice(2);
        while (lines[i]?.startsWith('  ')) item += ' ' + lines[i++].trim();
        items.push(item);
      }
      html.push(`<ul>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</ul>`);
      continue;
    }
    const para = [];
    while (lines[i]?.trim() && !/^(\||- |#)/.test(lines[i])) para.push(lines[i++].trim());
    if (!para.length) fail(`Markdown line not understood: ${line}`);
    // a line that opens in bold starts its own line, as in the sources
    html.push(`<p>${para.map((p, j) => (j && p.startsWith('**') ? '<br>' : j ? ' ' : '') + inline(p)).join('')}</p>`);
  }
  return html.join('\n');
}

// Takes one language out of a source file.
function section(file, heading) {
  const md = read(repo, file);
  const found = md.split(/^## /m).find((p) => p.startsWith(heading + '\n'));
  if (!found) fail(`${file}: no section "## ${heading}"`);
  return found.slice(heading.length + 1).trim();
}
const privacyDate = read(repo, 'PRIVACY.md').match(/\*\*Date: (\d{4})-(\d\d)-(\d\d)\.\*\*/) ?? fail('PRIVACY.md: no date line');
const [, Y, M, D] = privacyDate;

// ---------- pages ----------
const ORIGIN = 'https://wakeydoodle.com'; // absolute addresses in the head tags
const YOUTUBE = 'https://www.youtube.com/@wakeydoodleapp';
const INSTAGRAM = 'https://www.instagram.com/wakeydoodleapp/';
// false until the first film is public on both: until then no text promises films that are not there
const FILMS_UP = false;
const storeUrl = value('appStoreUrl');
const appId = /^\d+$/.test(value('appStoreId')) ? value('appStoreId') : '';

const T = {
  en: {
    shareAlt: 'It’s alive! A knitted green dinosaur with three circles on its side.',
    brand: 'Wakey Doodle', home: '/', privacy: '/privacy/', support: '/support/',
    nav: { home: 'Home', support: 'Help', privacy: 'Privacy' }, other: 'Deutsch',
    badge: 'Download on the App Store', soon: 'Coming to the App Store', scan: 'Scan with your phone',
    films: 'Short films from the game', youtube: 'Wakey Doodle on YouTube', insta: 'Wakey Doodle on Instagram',
    marks: 'Apple, the Apple logo, iPhone and iPad are trademarks of Apple Inc., registered in the U.S. and other countries. App Store is a service mark of Apple Inc.',
  },
  de: {
    shareAlt: 'Es lebt! Ein gestrickter grüner Dino mit drei Kringeln an der Seite.',
    brand: 'Malwunder', home: '/de/', privacy: '/de/datenschutz/', support: '/de/hilfe/',
    nav: { home: 'Startseite', support: 'Hilfe', privacy: 'Datenschutz' }, other: 'English',
    badge: 'Laden im App Store', soon: 'Bald im App Store', scan: 'Mit dem Handy scannen',
    films: 'Kurze Filme aus dem Spiel', youtube: 'Malwunder auf YouTube', insta: 'Malwunder auf Instagram',
    marks: 'Apple, das Apple-Logo, iPhone und iPad sind Marken der Apple Inc., die in den USA und weiteren Ländern eingetragen sind. App Store ist eine Dienstleistungsmarke der Apple Inc.',
  },
};

// the two services' own marks beside their names, so that nobody has to read to know where a link goes: YouTube's red
// icon with its white triangle, Instagram's glyph in one colour. Shapes unchanged; see THIRD-PARTY-NOTICES.md.
// Colours and size are written on the drawing itself: with only the stylesheet's, a browser holding an older stylesheet
// showed two big black shapes (2026-12-28). The stylesheet still sets the final size, and white in the footer.
const MARK = {
  YouTube: `<svg class="mark yt" viewBox="0 3.545 24 16.91" width="34" height="24" aria-hidden="true" focusable="false"><path class="plate" fill="#f00" d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814z"/><path class="play" fill="#fff" d="M9.545 15.568V8.432L15.818 12z"/></svg>`,
  Instagram: `<svg class="mark ig" viewBox="0 0 24 24" width="29" height="29" fill="#000" aria-hidden="true" focusable="false"><path d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 1 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm7.846-10.405a1.44 1.44 0 1 1-2.88 0 1.44 1.44 0 0 1 2.88 0z"/></svg>`,
};
const HERO = '/img/hero';
const hash = (data) => createHash('sha256').update(data).digest('hex');
// the font's address carries its content, so browsers may keep it for a year (_headers)
const FONT = `/fonts/bricolage.${hash(readFileSync(join(site, 'fonts', 'bricolage.woff2'))).slice(0, 8)}.woff2`;
const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'${events ? "; connect-src 'self'" : ''}">`;
const PRELOAD = `<link rel="preload" as="font" type="font/woff2" href="${FONT}" crossorigin>`;
// Structured data, on "/" only (where Google reads a site's name). A data block, not a script: the policy does not
// apply to it. No app markup: Google requires a price and ratings for it, and there are none yet.
// the site's name for search engines, and the two profiles as the same sender (no person, no address)
const WEBSITE_LD = JSON.stringify({ '@context': 'https://schema.org', '@graph': [
  { '@type': 'WebSite', name: 'Wakey Doodle', alternateName: ['Malwunder', 'wakeydoodle.com'], url: `${ORIGIN}/` },
  { '@type': 'Organization', name: 'Wakey Doodle', alternateName: 'Malwunder', url: `${ORIGIN}/`, logo: `${ORIGIN}/img/icon.png`, sameAs: [YOUTUBE, INSTAGRAM] },
] });
// one header for every page, on the same sky ground: the name, the other pages (Home, Help, Privacy; never the one you
// are on), the language.
function header(lang, key) {
  const t = T[lang];
  return `<header class="top">
<a class="brand" href="${t.home}">${t.brand}</a>
<nav>${['home', 'support', 'privacy'].filter((k) => k !== key).map((k) => `<a href="${t[k]}">${t.nav[k]}</a>`).join('')}</nav>
${languageMenu(lang, key)}
</header>`;
}

function footer(lang, key) {
  const t = T[lang];
  const link = (k) => `<a href="${t[k]}"${k === key ? ' aria-current="page"' : ''}>${t.nav[k]}</a>`;
  const brand = `<a class="brand" href="${t.home}">${t.brand}</a>`;
  return `<footer>
<div class="foot">
<div>${brand}<nav>${link('privacy')} ${link('support')}</nav></div>
<ul class="social">${[[YOUTUBE, 'YouTube', t.youtube], [INSTAGRAM, 'Instagram', t.insta]].map(([url, name, label]) =>
    `<li><a class="name" href="${url}" rel="noopener" aria-label="${label}">${MARK[name]}${name}</a><a class="qr-link" href="${url}" rel="noopener" data-qr aria-hidden="true" tabindex="-1">${qrSvg(url)}</a></li>`).join('')}</ul>
</div>${FILMS_UP ? `\n<p class="films">${t.films}</p>` : ''}
<p class="marks">${t.marks}</p>
</footer>`;
}

// the scenes of the home page after the first one: their anchors, the index on the page's edge and what may be counted
const SCENES = ['places', 'price', 'rules', 'ask', 'get'];

// every page's address, its alternates and what it says, for the sitemap
const pages = [];
// Browsers do not keep the pages themselves at all, but they keep stylesheets and scripts. A new page with an old
// stylesheet is a broken page, so each of these files carries its content's fingerprint in its name (style.1a2b3c4d.css):
// a changed file is a new file, and an unchanged one may be kept for a year (see HEADERS). The fingerprint is in the name
// and not behind a "?": a server answers "style.css?v=new" with whatever style.css it has at that moment, and a cache
// in between would then keep the old words under the new address. (Filled in below, once the files are written.)
const VER = {};
const v = (f) => VER[f] ?? fail(`no fingerprint for ${f}`);
const alternates = (key) => [...LANGS.map((c) => [LANG[c].tag, ORIGIN + T[c][key]]), ['x-default', ORIGIN + T.en[key]]];

const countTag = () => (events ? `\n<script src="${v('count.js')}" type="module"></script>` : '');

function page(lang, key, title, description, body) {
  const t = T[lang], home = key === 'home';
  const share = existsSync(join(site, 'img', `share-${lang}.png`)) ? lang : 'en';
  const assets = home ? `
<script src="${v('boot.js')}"></script>
<script src="${v('scenes.js')}" type="module"></script>
<script src="${v('stage.js')}" type="module"></script>
<script src="${v('tabs.js')}" type="module"></script>` : '';
  // email_off: Cloudflare would otherwise hide every address behind a script, which the policy below blocks
  const html = `<!DOCTYPE html>
<html lang="${LANG[lang].tag}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${CSP}
<script src="${v('lang.js')}"></script>${countTag()}
<meta name="theme-color" content="${read(site, 'style.css').match(/--field:\s*(#[0-9a-f]+)/i)[1]}">${appId ? `\n<meta name="apple-itunes-app" content="app-id=${appId}">` : ''}
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="max-image-preview:large">
<link rel="canonical" href="${ORIGIN}${t[key]}">
${alternates(key).map(([tag, url]) => `<link rel="alternate" hreflang="${tag}" href="${url}">`).join('\n')}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${t.brand}">
<meta property="og:locale" content="${LANG[lang].locale}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${ORIGIN}${t[key]}">
<meta property="og:image" content="${ORIGIN}/img/share-${share}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(t.shareAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${ORIGIN}/img/share-${share}.png">
<link rel="icon" type="image/png" href="/img/icon.png">
<link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
${PRELOAD}
<link rel="stylesheet" href="${v('style.css')}">
<link rel="stylesheet" href="${v('chrome.css')}">${assets}${t[key] === '/' ? `\n<script type="application/ld+json">${WEBSITE_LD}</script>` : ''}
</head>
<body class="${home ? 'home' : 'inner'}">
<!--email_off-->
${header(lang, key)}
<main${home ? '' : ' class="doc"'}>
${body}
</main>
${footer(lang, key)}
<!--/email_off-->
</body>
</html>
`;
  const dir = join(out, t[key]);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), html);
  const text = `${title} ${description} ${body}`.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  pages.push({ path: t[key], key, hash: hash(text).slice(0, 16) });
}

// The one action. With an address: Apple's badge. Without: a release says honestly that it is coming; a preview shows
// the badge where it will be, with a note.
function store(lang) {
  const t = T[lang];
  // Apple's own artwork in the page's language, unmodified. The widths differ (French is the longest), so each is read.
  const art = `badge-${existsSync(join(site, 'vendor', `badge-${lang}.svg`)) ? lang : 'en'}.svg`;
  const [, w, h] = read(site, 'vendor', art).match(/<svg[^>]*\swidth="([\d.]+)"[^>]*\sheight="([\d.]+)"/);
  const badge = (href, rel = '') => `<a class="badge" href="${esc(href)}"${rel}><img src="/vendor/${art}" alt="${t.badge}" width="${Math.round(w * 40 / h)}" height="40"></a>`;
  const scanned = `${ORIGIN}/go/appstore`;
  if (storeUrl) return `<div class="store">${badge('/go/appstore', ' rel="noopener nofollow"')}<a class="store-qr" href="${scanned}" rel="noopener nofollow" data-qr>${qrSvg(scanned)}<span>${t.scan}</span></a></div>`;
  if (release) return `<div class="store"><p class="coming">${t.soon}</p></div>`;
  return `<div class="store">${badge('#get')}<p class="note">PLACEHOLDER __APP_STORE_LINK__ (${lang === 'de' ? 'Veröffentlichung: „Bald im App Store“' : 'a release says “Coming to the App Store”'})</p></div>`;
}

// Home. Copy for parents: no order verbs towards children, no urgency (.claude/skills/promoting-to-parents).
const HOME = {
  en: {
    title: 'Wakey Doodle: a drawing game where doodles come alive',
    description: 'A drawing game for ages 3 to 8. Your child’s wobbly outline wakes up as a soft 3D friend. No ads, no account, and playing needs no internet.',
    sr: 'It’s alive! Your child’s drawing comes to life.', w1: 'It’s', w2: 'alive!',
    line: 'Your child draws a wobbly outline. It wakes up and looks right back.', fine: 'A drawing game for ages 3 to 8. iPhone and iPad. Christmas world free.',
    dino: 'A knitted green long-necked dinosaur with three round spots on its side, looking at you',
    start: 'Start anywhere. Go all the way round.', touch: 'with your finger', cta: 'Draw one now',
    proof: 'Every circle, stripe and wonky ear ends up where it was drawn.',
    private: 'Your drawing stays in this browser. It is not sent anywhere.',
    invite: 'Draw somebody here.',
    canvas: 'Draw a shape here with a finger or the mouse and it comes to life. Press Enter to watch one being drawn.',
    say: { own: 'Now draw your own', again: 'Draw another', watch: 'Watch: somebody is drawn, and wakes up.', first: 'We’ll go first.', short: 'A bit longer. Go round and come back.', tap: 'It’s awake. Tap it.', calm: 'Awake. Your line, their friend.', asleep: 'That one stayed asleep. Try another.' },
    worldsTitle: 'Four places to wander into', worldsLead: 'Whatever they draw moves in and makes itself at home.',
    worlds: [
      ['garden', 'The garden', 'Draw an apple tree and a rabbit. Tap an apple down, and somebody’s hungry.', 'A garden with a ginger cat, a duckling, a rabbit on a swing and a tree full of apples'],
      ['wild', 'Dinos and unicorns', 'Paint an egg, draw who’s inside, and wait for the crack.', 'A long-necked dinosaur, a triceratops and a unicorn under a knitted rainbow'],
      ['dress', 'Dress-up', 'A scribbled crown becomes a crown to wear. Then comes the play, with applause.', 'Three dressed-up dolls in a castle: a queen with wings, a masked hero and a witch'],
      ['christmas', 'Christmas', 'Their own baubles on their own tree, and lights until it is frankly too much.', 'A decorated Christmas tree in the snow under a full moon'],
    ],
    payTitle: 'Christmas is free.', pay: ['Every other world is paid once. Or all three together, once.', 'A grown-up check comes first, then the price.'], payNo: 'No subscription. No ads.',
    rulesTitle: 'Your kid, your rules.', more: 'More', tabsLabel: 'On this page', tabs: ['Draw', 'Worlds', 'Price', 'Rules', 'Questions', 'The app'], labels: ['No ads', 'No account', 'Works offline', 'Puzzles on your terms', 'Mirror and mic wait', 'No data collected'],
    rules: [
      ['No ads.', 'Nothing jumps in between your child and the drawing.'],
      ['No account.', 'Open it and draw.'],
      ['Works offline.', 'Playing needs no internet. Fine on a plane.'],
      ['Little puzzles, on your terms.', 'Now and then a bit of counting or shapes. Make it rarer, or switch it off.'],
      ['Magic mirror and microphone wait.', 'Both stay off until a grown-up says yes.'],
      ['We collect no data.', 'The app sends us nothing. <a href="/privacy/">How that works</a>'],
    ],
    faqTitle: 'Parents ask',
    faq: [
      ['What ages?', '3 to 8. Nobody needs to read to play.'],
      ['Does it need the internet?', 'Not for playing. Buying a world does, and so does iCloud if you switch it on.'],
      ['What happens to my child’s drawings?', 'They stay on the device. If you switch iCloud on, a copy goes to your own iCloud, which we cannot open. We never get them.'],
    ],
    closeTitle: 'Somebody is waiting to be drawn.', yours: 'Yours is waiting.',
  },
  de: {
    title: 'Malwunder: Mal-App, in der Bilder lebendig werden',
    description: 'Dein Kind malt einen krakeligen Umriss, und er wacht als weicher 3D-Freund auf. Für iPhone und iPad, 3 bis 8 Jahre. Weihnachtswelt kostenlos.',
    sr: 'Es lebt! Was dein Kind malt, wird lebendig.', w1: 'Es', w2: 'lebt!',
    line: 'Dein Kind malt einen krakeligen Umriss. Dann wacht er auf und schaut dich an.', fine: 'Eine Mal-App für Kinder von 3 bis 8. iPhone und iPad. Weihnachtswelt kostenlos.',
    dino: 'Ein gestrickter grüner Langhals-Dino mit drei runden Flecken an der Seite, der dich ansieht',
    start: 'Fang irgendwo an. Einmal ganz herum.', touch: 'mit dem Finger', cta: 'Jetzt malen',
    proof: 'Jeder Kringel, jeder Streifen, jedes schiefe Ohr landet da, wo es gemalt wurde.',
    private: 'Deine Zeichnung bleibt in diesem Browser. Sie wird nirgendwohin gesendet.',
    invite: 'Mal hier jemanden.',
    canvas: 'Mal hier mit dem Finger oder der Maus eine Form, und sie wird lebendig. Mit der Eingabetaste siehst du, wie eine gemalt wird.',
    say: { own: 'Jetzt mal dein eigenes', again: 'Noch eins malen', watch: 'Schau: Jemand wird gemalt und wacht auf.', first: 'Wir fangen an.', short: 'Ein bisschen länger. Einmal herum und zurück.', tap: 'Es ist wach. Tipp es an.', calm: 'Wach. Deine Linie, ein neuer Freund.', asleep: 'Das hier schläft weiter. Versuch ein anderes.' },
    worldsTitle: 'Vier Welten zum Hineinmalen', worldsLead: 'Was dein Kind malt, zieht ein und macht es sich gemütlich.',
    worlds: [
      ['garden', 'Der Garten', 'Mal einen Apfelbaum und einen Hasen. Tipp einen Apfel runter, und jemand hat Hunger.', 'Ein Garten mit einer roten Katze, einem Küken, einem Hasen auf der Schaukel und einem Baum voller Äpfel'],
      ['wild', 'Dinos und Einhörner', 'Mal ein Ei an, mal hinein, wer drin wohnt, und warte aufs Knacken.', 'Ein Langhals-Dino, ein Triceratops und ein Einhorn unter einem gestrickten Regenbogen'],
      ['dress', 'Verkleiden', 'Die Krakelkrone kann man wirklich aufsetzen. Dann kommt das Theaterstück, mit Applaus.', 'Drei verkleidete Puppen im Schloss: eine Königin mit Flügeln, ein Held mit Maske und eine Hexe'],
      ['christmas', 'Weihnachten', 'Selbst gemalter Schmuck am eigenen Baum, und Lichter, bis es wirklich zu viel ist.', 'Ein geschmückter Weihnachtsbaum im Schnee unter dem Vollmond'],
    ],
    payTitle: 'Weihnachten ist gratis.', pay: ['Jede weitere Welt bezahlst du einmal. Oder alle drei zusammen, einmal.', 'Erst eine Rechenaufgabe für Erwachsene, dann der Preis.'], payNo: 'Kein Abo. Keine Werbung.',
    rulesTitle: 'Dein Kind, deine Regeln.', more: 'Mehr', tabsLabel: 'Auf dieser Seite', tabs: ['Malen', 'Welten', 'Preis', 'Regeln', 'Fragen', 'Die App'], labels: ['Ohne Werbung', 'Ohne Konto', 'Geht ohne Internet', 'Rätsel, wie du willst', 'Spiegel und Mikro warten', 'Keine Daten'],
    rules: [
      ['Ohne Werbung.', 'Nichts drängt sich zwischen dein Kind und sein Bild.'],
      ['Ohne Konto.', 'Aufmachen und losmalen.'],
      ['Geht ohne Internet.', 'Zum Spielen braucht es kein Internet. Geht auch im Flugzeug.'],
      ['Kleine Rätsel, wie du willst.', 'Ab und zu etwas Zählen oder Formen. Du kannst sie seltener kommen lassen oder ganz ausschalten.'],
      ['Zauberspiegel und Mikrofon warten.', 'Beide bleiben aus, bis ein Erwachsener Ja sagt.'],
      ['Wir sammeln keine Daten.', 'Die App schickt uns nichts. <a href="/de/datenschutz/">So läuft das</a>'],
    ],
    faqTitle: 'Eltern fragen',
    faq: [
      ['Ab welchem Alter?', '3 bis 8. Zum Spielen muss niemand lesen.'],
      ['Braucht es Internet?', 'Zum Spielen nicht. Zum Kaufen einer Welt schon, und für iCloud, falls du sie einschaltest.'],
      ['Was passiert mit den Bildern meines Kindes?', 'Sie bleiben auf dem Gerät. Schaltest du iCloud ein, geht eine Kopie in deine eigene iCloud, die wir nicht öffnen können. Wir bekommen sie nie.'],
    ],
    yours: 'Deins wartet schon.', closeTitle: 'Da wartet jemand darauf, gemalt&nbsp;zu&nbsp;werden.',
  },
};

// ---------- the seven languages ----------
// English and German are the objects above; the five others are read from site/texts/<code>.json into the same shape.
const LANG = {
  en: { name: 'English', tag: 'en', locale: 'en_US' },
  de: { name: 'Deutsch', tag: 'de', locale: 'de_DE' },
  fr: { name: 'Français', tag: 'fr', locale: 'fr_FR' },
  it: { name: 'Italiano', tag: 'it', locale: 'it_IT' },
  es: { name: 'Español', tag: 'es', locale: 'es_ES' },
  ru: { name: 'Русский', tag: 'ru', locale: 'ru_RU' },
  zh: { name: '简体中文', tag: 'zh-Hans', locale: 'zh_CN' },
};
const LANGS = Object.keys(LANG);
const UI = {
  en: { language: 'Language', privacy: 'Privacy policy', help: 'Help', topics: ['Finding your way', 'Worlds and buying', 'When something goes wrong', 'Little tasks', 'Devices and pictures'] },
  de: { language: 'Sprache', privacy: 'Datenschutzerklärung', help: 'Hilfe', topics: ['Sich zurechtfinden', 'Welten und Kaufen', 'Wenn etwas nicht klappt', 'Kleine Aufgaben', 'Geräte und Bilder'] },
};
// every key the English pages have must be there, in the same shape and not empty
function complete(like, got, where) {
  if (typeof like === 'string') {
    if (typeof got !== 'string' || !got.trim()) fail(`${where} is missing or empty`);
  } else if (Array.isArray(like)) {
    if (!Array.isArray(got) || got.length !== like.length) fail(`${where} must be a list of ${like.length}`);
    like.forEach((v, i) => complete(v, got[i], `${where}.${i}`));
  } else for (const k of Object.keys(like)) complete(like[k], got?.[k], `${where}.${k}`);
}
for (const code of LANGS.filter((c) => !(c in HOME))) {
  let j;
  // the shipped font has no narrow no-break space (French, before ! ? :), so the ordinary one stands in
  try { j = JSON.parse(read(site, 'texts', `${code}.json`).replaceAll('\u202f', '\u00a0')); } catch (e) { fail(`site/texts/${code}.json: ${e.message}`); }
  const { home, privacy, support, other, ...chrome } = T.en;
  complete({ ...chrome, ...HOME.en, languageLabel: 'x', helpTitle: 'x', fullPolicy: 'x', helpTopics: ['x', 'x', 'x', 'x', 'x'] }, j, `site/texts/${code}.json: `);
  if (!j.help?.blocks?.length) fail(`site/texts/${code}.json: help.blocks is missing or empty`);
  const pick = (like) => Object.fromEntries(Object.keys(like).map((k) => [k, j[k]]));
  T[code] = { ...pick(chrome), home: `/${code}/`, privacy: `/${code}/privacy/`, support: `/${code}/support/` };
  HOME[code] = pick(HOME.en);
  UI[code] = { language: j.languageLabel, privacy: j.nav.privacy, help: j.helpTitle, fullPolicy: j.fullPolicy, topics: j.helpTopics, blocks: j.help.blocks };
}

// the language menu: the same place on every page, plain links; on a narrow screen it holds the header's page links too, (lang.js adds closing and remembering)
// The entries for the other pages are `also`, never `page`: that name is a whole sheet of the scenes in style.css and would lay them over the languages (menu.test.mjs).
function languageMenu(lang, key) {
  return `<details class="langs">
<summary><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg><span class="sr">${UI[lang].language}: </span>${LANG[lang].name}</summary>
<ul>${['home', 'support', 'privacy'].filter((k) => k !== key).map((k) => `<li class="also"><a href="${T[lang][k]}">${T[lang].nav[k]}</a></li>`).join('')}${LANGS.map((c) => `<li><a href="${T[c][key]}" lang="${LANG[c].tag}" hreflang="${LANG[c].tag}" data-lang="${c}"${c === lang ? ' aria-current="true"' : ''}>${LANG[c].name}</a></li>`).join('')}</ul>
</details>`;
}

const WORLD_WIDTHS = [400, 640, 960, 1440];
const picture = (name, alt) => `<img src="/img/worlds/${name}-640.webp" srcset="${WORLD_WIDTHS.map((w) => `/img/worlds/${name}-${w}.webp ${w}w`).join(', ')}" sizes="(min-width: 60em) 25vw, 50vw" width="1440" height="1920" alt="${esc(alt)}" loading="lazy" decoding="async">`;

// the hero's own action; with a store address the badge comes first and this one second
function act(lang) {
  const btn = `<button id="cta" type="button" hidden>${HOME[lang].cta}</button>`;
  return storeUrl ? store(lang) + btn : btn + store(lang);
}
function homeBody(lang) {
  const h = HOME[lang];
  const says = Object.entries({ ...h.say, start: h.start, invite: h.invite }).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');
  return `<section class="scene hero" ${says}>
<h1 class="sr">${h.sr}</h1>
<p class="word back" aria-hidden="true">${h.w1}</p>
<div class="beast"><img class="still" src="${HERO}/still-1280.webp" srcset="${HERO}/still-1280.webp 1280w, ${HERO}/still-2560.webp 2560w" sizes="(max-aspect-ratio: 1/1) 100vw, 120.9vh" alt="${esc(h.dino)}" width="1280" height="1080"></div>
<div id="surface" hidden></div>
<canvas id="ink" aria-hidden="true" hidden></canvas>
<canvas id="gl" aria-hidden="true"></canvas>
<div id="pad" tabindex="0" role="img" aria-label="${esc(h.canvas)}" hidden></div>
<div id="invite" aria-hidden="true" hidden><p class="ask">${h.invite}</p><p class="touch">${h.touch}</p>
<svg viewBox="0 0 60 70" focusable="false"><path d="M14 4C44 10 52 34 36 62M22 52c5 5 9 9 14 11 2-6 6-12 12-16"/></svg></div>
<p id="live" class="sr" aria-live="polite"></p>
<div id="hit" aria-hidden="true" hidden></div>
<p class="word front" aria-hidden="true">${h.w2}</p>
<button id="own" type="button" hidden></button>
<a class="more" href="#places">${h.more}</a>
<div class="pitch">
<p class="line">${h.line}</p>
<div class="act">${act(lang)}</div>
<p class="fine">${h.fine}</p>
<ul class="follow">${[[YOUTUBE, 'YouTube', T[lang].youtube], [INSTAGRAM, 'Instagram', T[lang].insta]].map(([url, name, label]) =>
    `<li><a class="qr-link" href="${url}" rel="noopener" data-qr aria-hidden="true" tabindex="-1">${qrSvg(url)}</a><a class="name" href="${url}" rel="noopener" aria-label="${label}">${MARK[name]}${name}</a></li>`).join('')}</ul>
</div>
</section>

<div class="snap" id="places"></div>
<section class="scene places">
<div class="band">
<p class="proof">${h.proof}</p>
<p class="quiet">${h.private}</p>
</div>

<section class="worlds" aria-labelledby="worlds-h">
<header>
<div><h2 id="worlds-h">${h.worldsTitle}</h2><p>${h.worldsLead}</p></div>
</header>
<ul>
${h.worlds.map(([key, name, line, alt]) => `<li>${picture(key, alt)}<h3>${name}</h3><p>${line}</p></li>`).join('\n')}
</ul>
</section>
</section>

<div class="snap" id="price"></div>
<section class="scene pay" aria-labelledby="pay-h">
<h2 id="pay-h">${h.payTitle}</h2>
<div>
${h.pay.map((p) => `<p>${p}</p>`).join('\n')}
<p class="no">${h.payNo}</p>
</div>
</section>

<section class="scene tour" id="rules" aria-labelledby="rules-h">
<div class="stage">
<h2 id="rules-h">${h.rulesTitle}</h2>
<ol class="points">
${h.rules.map(([, rest], i) => `<li><button type="button" class="point">${h.labels[i]}</button><p>${rest}</p></li>`).join('\n')}
</ol>
</div>
</section>

<div class="snap" id="ask"></div>
<section class="scene faq" aria-labelledby="faq-h">
<h2 id="faq-h">${h.faqTitle}</h2>
<div>
<ul>
${h.faq.map(([q, a]) => `<li><h3>${q}</h3><p>${a}</p></li>`).join('\n')}
</ul>
</div>
</section>

<div class="snap" id="get"></div>
<section class="scene close" aria-labelledby="close-h">
<h2 id="close-h" data-yours="${esc(h.yours)}">${h.closeTitle}</h2>
<div class="finale">
<div class="landing" id="spot2" aria-hidden="true"></div>
${store(lang)}
</div>
</section>
${/* "#top" names no element on purpose: scenes.js takes it for the first screen, and without it a browser goes to the top. */ ''}<nav class="tabs" aria-label="${esc(h.tabsLabel)}">
${['top', ...SCENES].map((id, i) => `<a href="#${id}" aria-label="${esc(h.tabs[i])}"><span aria-hidden="true">${h.tabs[i]}</span></a>`).join('\n')}
</nav>`;
}

// The part about the website itself, in the seven languages. Not from PRIVACY.md, which covers the app only.
// `count` and `terms` describe worker.js, `events` describes count.js (left out with --no-events): change them together.
const host = value('host') ? esc(value('host')) : '__HOST__';
const MAIL = '<a href="mailto:support@wakeydoodle.com">support@wakeydoodle.com</a>';
const WEBSITE = {
  en: {
    title: 'This website', intro: 'The policy above is about the app. This part is about wakeydoodle.com.',
    nocookie: 'The website sets no cookies. It loads nothing from other servers.',
    count: 'We count page views and taps on our App Store link ourselves, on our own domain: the page, the country, the linking website and whether it was a phone, tablet or computer. Visits through the short addresses in our profiles and printed codes are counted too. We store no IP address and no identifier, so we cannot recognise you.',
    events: 'A script of this site also tells our counter when somebody draws on the home page or reaches one of its parts, taps a link to YouTube or Instagram or chooses a language, and which effect the home page showed. These messages are counted in the same way. The drawing itself is never sent.',
    terms: 'Our hosting provider, named below, processes this for us; the counts are deleted after three months. Legal basis: our legitimate interest in knowing whether the website is found and used (Art. 6 (1) (f) GDPR). You can object; a browser with Global Privacy Control or Do Not Track switched on is not counted.',
    scripts: 'The pages of this site run scripts, served from this site only. What you draw on the home page stays in your browser and is not sent anywhere.',
    language: 'If you choose a language in the menu, a script from this site remembers it in your browser’s local storage, on your device only; it stores nothing else there.',
    address: `To deliver a page, our hosting provider processes your IP address. The provider is: <strong>${host}</strong>. The legal basis is our legitimate interest in delivering the website (Art. 6 (1) (f) GDPR).`,
    rights: `For questions about the website, write to ${MAIL}. Your rights under data protection law, including a complaint to a data protection authority, apply here too.`,
    mail: 'If you write to our e-mail address, your message is forwarded by Cloudflare to our mailbox at Google (Gmail). We use it to answer you.',
    links: 'Some links lead to other websites, for example Apple, YouTube and Instagram. Their own rules apply there.',
  },
  de: {
    title: 'Diese Website', intro: 'Die Erklärung oben gilt für die App. Dieser Teil gilt für wakeydoodle.com.',
    nocookie: 'Die Website setzt keine Cookies. Sie lädt nichts von anderen Servern.',
    count: 'Wir zählen Seitenaufrufe und das Antippen unseres App-Store-Links selbst, auf unserer eigenen Domain: die Seite, das Land, die verweisende Website und ob es ein Handy, Tablet oder Computer war. Auch Besuche über die kurzen Adressen in unseren Profilen und gedruckten Codes werden gezählt. Wir speichern keine IP-Adresse und keine Kennung und können dich nicht wiedererkennen.',
    events: 'Ein Skript dieser Website meldet unserem Zähler außerdem, wenn jemand auf der Startseite malt oder einen ihrer Abschnitte erreicht, einen Link zu YouTube oder Instagram antippt oder eine Sprache wählt, und welchen Effekt die Startseite gezeigt hat. Diese Meldungen werden genauso gezählt. Die Zeichnung selbst wird nie gesendet.',
    terms: 'Unser Hosting-Anbieter, unten genannt, verarbeitet das in unserem Auftrag; die Zählungen werden nach drei Monaten gelöscht. Rechtsgrundlage ist unser berechtigtes Interesse zu wissen, ob die Website gefunden und genutzt wird (Art. 6 Abs. 1 lit. f DSGVO). Du kannst widersprechen; ein Browser mit eingeschaltetem Global Privacy Control oder „Do Not Track“ wird nicht gezählt.',
    scripts: 'Auf den Seiten dieser Website laufen Skripte, die nur von dieser Website kommen. Was du auf der Startseite malst, bleibt in deinem Browser und wird nirgendwohin gesendet.',
    language: 'Wählst du im Menü eine Sprache, merkt sich ein Skript dieser Website sie im lokalen Speicher deines Browsers, nur auf deinem Gerät; sonst speichert es dort nichts.',
    address: `Um eine Seite auszuliefern, verarbeitet unser Hosting-Anbieter deine IP-Adresse. Anbieter ist: <strong>${host}</strong>. Rechtsgrundlage ist unser berechtigtes Interesse daran, die Website auszuliefern (Art. 6 Abs. 1 lit. f DSGVO).`,
    rights: `Bei Fragen zur Website schreib an ${MAIL}. Deine Rechte aus dem Datenschutzrecht, auch die Beschwerde bei einer Datenschutzbehörde, gelten auch hier.`,
    mail: 'Wenn du an unsere E-Mail-Adresse schreibst, leitet Cloudflare deine Nachricht an unser Postfach bei Google (Gmail) weiter. Wir nutzen sie, um dir zu antworten.',
    links: 'Manche Links führen auf andere Websites, zum Beispiel Apple, YouTube und Instagram. Dort gelten deren Regeln.',
  },
  fr: {
    title: 'Ce site web', intro: 'La politique ci-dessus concerne l’app. Cette partie concerne wakeydoodle.com.',
    nocookie: 'Le site ne dépose aucun cookie. Il ne charge rien depuis d’autres serveurs.',
    count: 'Nous comptons nous-mêmes, sur notre propre domaine, les pages vues et les clics sur notre lien vers l’App Store : la page, le pays, le site d’où vient le lien et s’il s’agissait d’un téléphone, d’une tablette ou d’un ordinateur. Les visites passant par les adresses courtes de nos profils et de nos codes imprimés sont comptées aussi. Nous n’enregistrons ni adresse IP ni identifiant : nous ne pouvons donc pas vous reconnaître.',
    events: 'Un script de ce site signale aussi à notre compteur quand quelqu’un dessine sur la page d’accueil ou atteint l’une de ses parties, appuie sur un lien vers YouTube ou Instagram ou choisit une langue, ainsi que l’effet affiché par la page d’accueil. Ces messages sont comptés de la même façon. Le dessin lui-même n’est jamais envoyé.',
    terms: 'Notre hébergeur, nommé ci-dessous, traite ces données pour notre compte ; les comptages sont supprimés au bout de trois mois. Base juridique : notre intérêt légitime à savoir si le site est trouvé et utilisé (art. 6, paragraphe 1, point f, du RGPD). Vous pouvez vous y opposer ; un navigateur avec Global Privacy Control ou « Do Not Track » activé n’est pas compté.',
    scripts: 'Les pages de ce site exécutent des scripts, fournis uniquement par ce site. Ce que vous dessinez sur la page d’accueil reste dans votre navigateur et n’est envoyé nulle part.',
    language: 'Si vous choisissez une langue dans le menu, un script de ce site la retient dans le stockage local de votre navigateur, sur votre appareil uniquement ; il n’y enregistre rien d’autre.',
    address: `Pour afficher une page, notre hébergeur traite votre adresse IP. L’hébergeur est : <strong>${host}</strong>. La base juridique est notre intérêt légitime à mettre le site à disposition (art. 6, paragraphe 1, point f, du RGPD).`,
    rights: `Pour toute question sur le site, écrivez à ${MAIL}. Vos droits en matière de protection des données, y compris la réclamation auprès d’une autorité de contrôle, s’appliquent ici aussi.`,
    mail: 'Si vous écrivez à notre adresse e-mail, Cloudflare transfère votre message vers notre boîte aux lettres chez Google (Gmail). Nous l’utilisons pour vous répondre.',
    links: 'Certains liens mènent à d’autres sites, par exemple Apple, YouTube et Instagram. Leurs propres règles s’y appliquent.',
  },
  it: {
    title: 'Questo sito', intro: 'L’informativa qui sopra riguarda l’app. Questa parte riguarda wakeydoodle.com.',
    nocookie: 'Il sito non usa cookie. Non carica nulla da altri server.',
    count: 'Siamo noi a contare, sul nostro dominio, le pagine viste e i tocchi sul nostro link all’App Store: la pagina, il paese, il sito da cui arriva il link e se era un telefono, un tablet o un computer. Contiamo anche le visite tramite gli indirizzi brevi presenti nei nostri profili e nei codici stampati. Non salviamo indirizzi IP né identificativi, quindi non possiamo riconoscerti.',
    events: 'Uno script di questo sito comunica inoltre al nostro contatore quando qualcuno disegna nella pagina iniziale o ne raggiunge una delle sezioni, tocca un link a YouTube o Instagram o sceglie una lingua, e quale effetto ha mostrato la pagina iniziale. Questi messaggi vengono contati allo stesso modo. Il disegno non viene mai inviato.',
    terms: 'Il nostro fornitore di hosting, indicato sotto, tratta questi dati per nostro conto; i conteggi vengono cancellati dopo tre mesi. Base giuridica: il nostro legittimo interesse a sapere se il sito viene trovato e usato (art. 6, par. 1, lett. f, GDPR). Puoi opporti; un browser con Global Privacy Control o «Do Not Track» attivo non viene contato.',
    scripts: 'Le pagine di questo sito eseguono script forniti solo da questo sito. Ciò che disegni nella pagina iniziale resta nel tuo browser e non viene inviato da nessuna parte.',
    language: 'Se scegli una lingua nel menu, uno script di questo sito la ricorda nella memoria locale del browser, solo sul tuo dispositivo; non vi salva nient’altro.',
    address: `Per mostrare una pagina, il nostro fornitore di hosting tratta il tuo indirizzo IP. Il fornitore è: <strong>${host}</strong>. La base giuridica è il nostro legittimo interesse a rendere disponibile il sito (art. 6, par. 1, lett. f, GDPR).`,
    rights: `Per domande sul sito, scrivi a ${MAIL}. Anche qui valgono i tuoi diritti in materia di protezione dei dati, compreso il reclamo a un’autorità di controllo.`,
    mail: 'Se scrivi al nostro indirizzo e-mail, Cloudflare inoltra il tuo messaggio alla nostra casella presso Google (Gmail). Lo usiamo per risponderti.',
    links: 'Alcuni link portano ad altri siti, per esempio Apple, YouTube e Instagram. Lì valgono le loro regole.',
  },
  es: {
    title: 'Este sitio web', intro: 'La política anterior trata de la app. Esta parte trata de wakeydoodle.com.',
    nocookie: 'El sitio no usa cookies. No carga nada de otros servidores.',
    count: 'Contamos nosotros mismos, en nuestro propio dominio, las páginas vistas y los toques en nuestro enlace al App Store: la página, el país, el sitio del que viene el enlace y si era un teléfono, una tableta o un ordenador. También se cuentan las visitas a través de las direcciones cortas de nuestros perfiles y de los códigos impresos. No guardamos direcciones IP ni identificadores, así que no podemos reconocerte.',
    events: 'Un script de este sitio avisa además a nuestro contador cuando alguien dibuja en la página de inicio o llega a una de sus partes, toca un enlace a YouTube o Instagram o elige un idioma, y qué efecto mostró la página de inicio. Estos avisos se cuentan del mismo modo. El dibujo en sí nunca se envía.',
    terms: 'Nuestro proveedor de alojamiento, indicado más abajo, trata estos datos por encargo nuestro; los recuentos se borran a los tres meses. Base jurídica: nuestro interés legítimo en saber si la gente encuentra y usa el sitio (art. 6, apartado 1, letra f, del RGPD). Puedes oponerte; un navegador con Global Privacy Control o «Do Not Track» activado no se cuenta.',
    scripts: 'Las páginas de este sitio ejecutan scripts servidos solo por este sitio. Lo que dibujas en la página de inicio se queda en tu navegador y no se envía a ninguna parte.',
    language: 'Si eliges un idioma en el menú, un script de este sitio lo recuerda en el almacenamiento local de tu navegador, solo en tu dispositivo; no guarda allí nada más.',
    address: `Para mostrar una página, nuestro proveedor de alojamiento trata tu dirección IP. El proveedor es: <strong>${host}</strong>. La base jurídica es nuestro interés legítimo en ofrecer el sitio (art. 6, apartado 1, letra f, del RGPD).`,
    rights: `Para preguntas sobre el sitio, escribe a ${MAIL}. Aquí también se aplican tus derechos de protección de datos, incluida la reclamación ante una autoridad de control.`,
    mail: 'Si escribes a nuestra dirección de correo, Cloudflare reenvía tu mensaje a nuestro buzón en Google (Gmail). Lo usamos para responderte.',
    links: 'Algunos enlaces llevan a otros sitios, por ejemplo Apple, YouTube e Instagram. Allí se aplican sus propias normas.',
  },
  ru: {
    title: 'Этот сайт', intro: 'Политика выше относится к приложению. Эта часть — о сайте wakeydoodle.com.',
    nocookie: 'Сайт не использует файлы cookie. Он ничего не загружает с других серверов.',
    count: 'Мы сами, на собственном домене, считаем просмотры страниц и нажатия на нашу ссылку на App Store: страницу, страну, сайт, с которого перешли по ссылке, и тип устройства: телефон, планшет или компьютер. Считаются и посещения по коротким адресам из наших профилей и печатных кодов. Мы не сохраняем ни IP-адрес, ни идентификатор и не можем вас узнать.',
    events: 'Кроме того, скрипт этого сайта сообщает нашему счётчику, когда кто-то рисует на главной странице или доходит до одной из её частей, нажимает ссылку на YouTube или Instagram или выбирает язык, и какой эффект показала главная страница. Эти сообщения считаются так же. Сам рисунок никогда не отправляется.',
    terms: 'Наш хостинг-провайдер, названный ниже, обрабатывает эти данные по нашему поручению; подсчёты удаляются через три месяца. Правовое основание: наш законный интерес знать, находят ли сайт и пользуются ли им (ст. 6 (1) (f) GDPR). Вы можете возразить; браузер с включённым Global Privacy Control или «Do Not Track» не учитывается.',
    scripts: 'На страницах этого сайта работают скрипты только с этого сайта. То, что вы рисуете на главной странице, остаётся в вашем браузере и никуда не отправляется.',
    language: 'Если вы выберете язык в меню, скрипт этого сайта запомнит его в локальном хранилище браузера, только на вашем устройстве; больше он там ничего не сохраняет.',
    address: `Чтобы показать страницу, наш хостинг-провайдер обрабатывает ваш IP-адрес. Провайдер: <strong>${host}</strong>. Правовое основание — наш законный интерес в том, чтобы сайт был доступен (ст. 6 (1) (f) GDPR).`,
    rights: `С вопросами о сайте пишите на ${MAIL}. Ваши права по законам о защите данных, включая жалобу в надзорный орган, действуют и здесь.`,
    mail: 'Если вы напишете на наш адрес электронной почты, Cloudflare перешлёт сообщение в наш почтовый ящик в Google (Gmail). Мы используем его, чтобы ответить вам.',
    links: 'Некоторые ссылки ведут на другие сайты, например на сайты Apple, YouTube и Instagram. Там действуют их правила.',
  },
  zh: {
    title: '本网站', intro: '以上政策针对应用。本部分针对 wakeydoodle.com。',
    nocookie: '本网站不使用 Cookie，也不从其他服务器加载任何内容。',
    count: '我们在自己的域名上自行统计页面浏览量和 App Store 链接的点按次数。记录的内容有：页面、国家或地区、来源网站，以及使用的是手机、平板还是电脑。通过我们社交账号资料和印刷二维码中的短网址进行的访问也会计数。我们不保存 IP 地址，也不保存任何标识符，因此无法认出您。',
    events: '本网站的脚本还会告诉我们的计数器：有人在首页画画或浏览到首页的某个部分、点按 YouTube 或 Instagram 链接，或选择语言，以及首页显示了哪种效果。这些信息按同样方式计数。画作本身绝不会发送。',
    terms: '下文列明的托管服务商代我们处理这些数据；统计数据在三个月后删除。法律依据：我们在了解本网站能否被找到、是否有人使用方面的正当利益（GDPR 第 6 条第 1 款 (f) 项）。您可以提出异议；开启了 Global Privacy Control 或“Do Not Track”的浏览器不会被计数。',
    scripts: '本网站各页面运行的脚本仅来自本网站。您在首页画的内容留在您的浏览器中，不会发送到任何地方。',
    language: '如果您在菜单中选择语言，本网站的脚本会将其记在浏览器的本地存储中，仅保存在您的设备上；除此之外不在那里保存任何内容。',
    address: `为了向您提供页面，我们的托管服务商会处理您的 IP 地址。服务商为：<strong>${host}</strong>。法律依据是我们提供本网站的正当利益（GDPR 第 6 条第 1 款 (f) 项）。`,
    rights: `有关本网站的问题，请写信至 ${MAIL}。您依据数据保护法享有的权利（包括向数据保护机构投诉）在此同样适用。`,
    mail: '如果您发邮件到我们的邮箱，Cloudflare 会将邮件转发到我们在 Google (Gmail) 的邮箱。我们仅用它来回复您。',
    links: '部分链接指向其他网站，例如 Apple、YouTube 和 Instagram。访问这些网站时，适用它们各自的规定。',
  },
};
const WEBSITE_ORDER = ['intro', 'nocookie', 'count', 'events', 'terms', 'scripts', 'language', 'address', 'rights', 'mail', 'links'];
function website(lang) {
  const w = WEBSITE[lang];
  return `<h2>${w.title}</h2>\n${WEBSITE_ORDER.filter((k) => events || k !== 'events').map((k) => `<p>${w[k]}</p>`).join('\n')}`;
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const f of ['chrome.css', 'lang.js', 'style.css', 'boot.js', 'stage.js', 'scenes.js', 'doodle.js', 'tabs.js', 'fx.js', 'fx-tear.js', 'fx-turn.js', 'fx-draw.js', 'fx-slide.js']) copyFileSync(join(site, f), join(out, f));
for (const d of ['img', 'fonts', 'vendor']) cpSync(join(site, d), join(out, d), { recursive: true });
copyFileSync(join(site, 'img', 'favicon.ico'), join(out, 'favicon.ico')); // for clients that ask for it by name (tools/make-images.sh)
renameSync(join(out, 'fonts', 'bricolage.woff2'), join(out, FONT));

// ---------- the counting ----------
// What count.js may send and worker.js accepts, written here only. An empty list: the event has no value.
const EVENTS = { drew: [], scene: SCENES, fx: ['tear', 'turn', 'draw', 'slide', 'none'], social: ['youtube', 'instagram'], lang: LANGS };
// puts a value where a file has its marker: exactly once, or the build stops
function filled(file, marker, data) {
  const parts = read(site, file).split(`/*@${marker}*/ null`);
  if (parts.length !== 2) fail(`${file} should hold the marker @${marker} exactly once`);
  return parts.join(JSON.stringify(data));
}
if (events) writeFileSync(join(out, 'count.js'), filled('count.js', 'EVENTS', EVENTS));
writeFileSync(join(out, 'style.css'), read(out, 'style.css').replace('/fonts/bricolage.woff2', FONT));

// the marker the cursor turns into, in the page's own colours
{
  const token = (n) => read(site, 'style.css').match(new RegExp(`--${n}:\\s*(#[0-9a-f]+)`, 'i'))[1];
  writeFileSync(join(out, 'img', 'marker.svg'), `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><path d="M3 37l3.4-11.5 8.1 8.1z" fill="${token('ink')}"/><path d="M6.4 25.5L27 4.9a3 3 0 014.2 0l3.9 3.9a3 3 0 010 4.2L14.5 33.6z" fill="${token('pop')}" stroke="${token('ink')}" stroke-width="2.4" stroke-linejoin="round"/><path d="M24 8l8 8" stroke="${token('ink')}" stroke-width="2.4"/></svg>`);
}

// the creature: the game's own line-to-creature code and three.js, in one minified file
const modules = join(repo, 'prototype', 'node_modules');
const esbuild = join(modules, '.bin', 'esbuild');
if (!existsSync(esbuild) || !existsSync(join(modules, 'three'))) fail('esbuild and three.js are needed for the home page: run "npm install" in prototype/');
try {
  execFileSync(esbuild, [join(site, 'creature', 'wake.js'), '--bundle', '--format=esm', '--minify', '--legal-comments=none',
    '--banner:js=/*! Includes three.js (MIT): /licences.txt */', `--outfile=${join(out, 'creature.js')}`, '--log-level=error'],
    { env: { ...process.env, NODE_PATH: modules }, stdio: 'inherit' });
} catch { fail('esbuild could not build the creature file'); }
// esbuild drops the JavaScript comments but not those inside the shaders, which are strings. After minifying, the only
// real line breaks left are inside such strings, so "// … end of line" there is a shader comment (URLs keep their ":").
const creature = join(out, 'creature.js');
writeFileSync(creature, read(creature).replace(/(?<![:\\/])\/\/[^\n\x60]*(?=\n)/g, ''));
// fingerprints: a module that names others is marked after them, with their names rewritten, and must name them exactly
// as the page does (the same address is the same module; another address would run scenes.js twice)
{
  const mark = (f) => {
    const named = f.replace(/\.(\w+)$/, (_, ext) => `.${hash(readFileSync(join(out, f))).slice(0, 8)}.${ext}`);
    renameSync(join(out, f), join(out, named));
    VER[f] = `/${named}`;
  };
  const naming = (file, names) => {
    let text = read(out, file);
    for (const f of names) {
      if (text.split(`'./${f}'`).length !== 2) fail(`${file} should name ./${f} exactly once`);
      text = text.replace(`'./${f}'`, `'.${v(f)}'`);
    }
    writeFileSync(join(out, file), text);
    mark(file);
  };
  const effects = ['fx-tear.js', 'fx-turn.js', 'fx-draw.js', 'fx-slide.js'];
  for (const f of ['chrome.css', 'style.css', 'lang.js', 'boot.js', 'doodle.js', 'creature.js', ...effects, ...(events ? ['count.js'] : [])]) mark(f);
  naming('fx.js', effects);
  naming('scenes.js', ['fx.js']);
  naming('tabs.js', ['scenes.js']);
  naming('stage.js', ['doodle.js', 'scenes.js', 'creature.js']);
}
// the legal notice pages are gone; links to them that are still out in the world (the social profiles) land on the home page
// /go/appstore and the three short addresses are the worker's (worker.js). The lines for them here only hold if it does
// not run: then nothing is counted, but no link is dead.
writeFileSync(join(out, '_redirects'), ['/impressum / 302', '/impressum/ / 302', '/legal / 302', '/legal/ / 302',
  '/yt / 302', '/yt/ / 302', '/ig / 302', '/ig/ / 302', '/qr / 302', '/qr/ / 302', `/go/appstore ${storeUrl || '/'} 302`, ''].join('\n'));
writeFileSync(join(out, 'licences.txt'), [
  'Third-party material on this website.',
  `three.js, inside creature.js (MIT)\n\n${read(modules, 'three', 'LICENSE')}`,
  `Bricolage Grotesque, ${FONT.slice(1)} (subset)\n\n${read(site, 'fonts', 'OFL.txt')}`,
  "The App Store badges are Apple's artwork, used under Apple's App Store marketing guidelines.",
].join('\n\n----------\n\n'));

// ---------- the reading pages: a band with the title, then the text, each section closed until asked for ----------
const WAVE = `<svg class="wave" viewBox="0 0 1200 48" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path class="fill" d="M0 49V30C90 12 170 40 280 27S470 6 590 22s210 26 330 8 200-22 280 2V49Z"/><path class="stroke" vector-effect="non-scaling-stroke" d="M0 30C90 12 170 40 280 27S470 6 590 22s210 26 330 8 200-22 280 2"/></svg>`;
const doc = (title, summary, body) => `<div class="doc-top"><div class="wrap">
<h1>${title}</h1>
${summary}
</div></div>
${WAVE}
<div class="wrap body">
${body}
</div>`;
// closed until asked: the browser's own <details>, so it works by keyboard and without scripts. The id stands inside,
// so that a link to it opens it (lang.js does so where the browser does not).
const fold = (id, title, html) => `<details>
<summary>${title}</summary>
<div class="a" id="${id}">${html}</div>
</details>`;
// two very long title words get a place to break on a phone
const breakable = (title) => title.replace('Datenschutzerklärung', 'Datenschutz&shy;erklärung').replace('Конфиденциальность', 'Конфиден&shy;циальность');

// English and German: the full text. The other five: their own short section as written, and the way to the full one.
// All seven end with the part about this website, and have the same sections in the same order.
const PRIVACY_HEADING = { en: 'English', de: 'Deutsch', fr: 'Français', it: 'Italiano', es: 'Español', ru: 'Русский', zh: '简体中文' };
// the sections' addresses (/privacy/#children), the same in every language, in the order of the text
const SECTIONS = ['kept', 'camera', 'icloud', 'purchases', 'from-others', 'children', 'delete', 'rights', 'questions', 'website'];
function privacyBody(lang) {
  const md = section('PRIVACY.md', PRIVACY_HEADING[lang]).replaceAll('\u202f', '\u00a0');
  const full = lang === 'en' || lang === 'de';
  let gist, more, lead, ids, sections, after = '';
  if (full) {
    // what it comes down to, in the text's own words: the bold sentence and the line of "no …"; both move up into the band
    const m = md.match(/^\*\*(.+?)\*\* (.*)\n(.*)\n/) ?? fail('PRIVACY.md: the opening paragraph is not in the expected shape');
    [gist, more] = [m[1], m[3]];
    const [opening, ...parts] = `${markdown(md.replace(m[0], () => `${m[2]}\n`))}\n${website(lang)}`.split(/(?=<h2>)/);
    lead = opening.trim();
    ids = SECTIONS;
    sections = parts.map((part) => {
      const h = part.match(/^<h2>([\s\S]*?)<\/h2>([\s\S]*)$/);
      return [h[1], h[2].trim()];
    });
  } else {
    const lines = md.split('\n').filter((l) => l.trim());
    const items = lines.filter((l) => l.startsWith('- ')).map((l) => l.slice(2));
    if (!items.length || items.length !== lines.length - 1) fail(`PRIVACY.md: "${PRIVACY_HEADING[lang]}" is not one line and a list`);
    const point = /^\*\*(.+?[.:。：])\*\*\s*(.*)$/;
    // a point opens with a bold label ("iCloud :"), or with a bold word that belongs to its sentence ("**Apple** peut …"):
    // that word is then the title, and the sentence stays whole
    const found = items.map((item) => {
      const m = item.match(point), word = !m && item.match(/^\*\*(.+?)\*\*/);
      return m ?? (word ? [item, word[1], item.replace(word[0], () => word[1])] : fail(`PRIVACY.md: "${PRIVACY_HEADING[lang]}": a point does not start in bold`));
    });
    const first = found.shift();
    [gist, more] = [first[1], first[2]];
    lead = markdown(lines[0]);
    ids = SECTIONS;
    const own = website(lang).match(/^<h2>(.*?)<\/h2>\n([\s\S]*)$/);
    // in the list a label with a colon is followed by a small letter ("iCloud : désactivé …"); here the label is a heading
    // and the words under it open a paragraph, so they get their capital
    const capital = (text) => text.replace(/^\p{Ll}/u, (c) => c.toLocaleUpperCase(lang));
    sections = [...found.map((m) => [inline(m[1].replace(/\s*[:：]$/, '')), `<p>${inline(capital(m[2]))}</p>`]), [own[1], own[2]]];
    after = `\n<p class="full"><a href="${T.en.privacy}" hreflang="en">${esc(UI[lang].fullPolicy)}</a></p>`;
  }
  if (sections.length !== ids.length) fail(`PRIVACY.md (${lang}): ${sections.length} sections, but ${ids.length} addresses for them`);
  const date = lang === 'de' ? `Stand: ${D}.${M}.${Y}. Für die App auf iPhone und iPad.` : lang === 'en' ? `Date: ${Y}-${M}-${D}. For the iPhone and iPad app.` : `${Y}-${M}-${D}`;
  return doc(breakable(UI[lang].privacy), `<p class="contact"><strong>${inline(gist)}</strong>${lang === 'zh' ? '' : ' '}${inline(more)}</p>
<p class="meta">${date}</p>`, `<div class="lead a">
${lead}
</div>
<div class="folds sections${full ? '' : ' short'}">
${sections.map(([title, html], i) => fold(ids[i], title, html)).join('\n')}
</div>${after}`);
}

// Help: English and German from SUPPORT.md, the five others from their JSON, written out as the same Markdown.
function helpSource(lang) {
  if (lang === 'en' || lang === 'de') return section('SUPPORT.md', lang === 'de' ? 'Deutsch' : 'English');
  const tr = (cellsOfRow) => {
    if (cellsOfRow.some((c) => c.includes('|'))) fail(`site/texts/${lang}.json: a table cell holds "|"`);
    return `| ${cellsOfRow.join(' | ')} |`;
  };
  return UI[lang].blocks.map((b) => {
    if (b.type === 'table') return [tr(b.head), tr(b.head.map(() => '---')), ...b.rows.map(tr)].join('\n');
    if (b.type === 'heading') return `**${b.text}**`;
    if (b.type === 'list') return b.items.map((i) => `- ${i}`).join('\n');
    if (b.type === 'paragraph') return b.lines.join('\n');
    fail(`site/texts/${lang}.json: unknown help block type "${b.type}"`);
  }).join('\n\n');
}
// Which question of the table (counted from 1) stands under which of the five topic titles. A question added to
// SUPPORT.md or a JSON file has to be given a place here, or the build stops: none can drop off the page unnoticed.
const HELP_TOPICS = [[1, 2, 3, 4], [5, 6, 7], [8, 9, 16, 14], [10, 11, 12], [13, 15]];
const group = (title, folds) => `<div class="group">
<h2>${title}</h2>
${folds.join('\n')}
</div>`;
function helpBody(lang) {
  const chunks = helpSource(lang).split(/\n{2,}/);
  // the last paragraph says whom to write to: it stands in the band
  const contact = chunks.pop().split('\n');
  const [table, heading, list, ...rest] = chunks;
  const deleting = heading?.match(/^\*\*([^*]+)\*\*$/)?.[1];
  if (!table?.startsWith('|') || !deleting || !list?.startsWith('- ') || rest.length) fail(`help (${lang}): expected a table, a bold heading, a list and a last paragraph`);
  const qa = table.split('\n').slice(2).map(cells);
  const placed = HELP_TOPICS.flat().sort((x, y) => x - y);
  if (placed.length !== qa.length || placed.some((n, i) => n !== i + 1)) fail(`help (${lang}): ${qa.length} questions, but HELP_TOPICS places ${placed.length}; every row needs exactly one topic`);
  const topics = HELP_TOPICS.map((numbers, i) => group(UI[lang].topics[i], numbers.map((n) => {
    const [q, a] = qa[n - 1];
    return fold(`q${n}`, inline(q.replace(/^\*\*(.*)\*\*$/, '$1')), `<p>${inline(a)}</p>`);
  })));
  // "what: how" in each point of the list: what is to be deleted is the question, how is the answer
  topics.push(group(inline(deleting), list.split('\n').map((line, i) => {
    const m = line.match(/^- (.+?)\s*[:：]\s*(.+)$/) ?? fail(`help (${lang}): a point under "${deleting}" has no colon`);
    return fold(`delete${i + 1}`, inline(m[1]), `<p>${inline(m[2])}</p>`);
  })));
  return doc(UI[lang].help, `<p class="contact">${inline(contact[0])}</p>
<p class="meta">${inline(contact.slice(1).join(' ')).replace(/<\/?strong>/g, '')}</p>`, `<div class="folds help">\n${topics.join('\n')}\n</div>`);
}

// what a search result shows for the privacy and help pages: a title that says what is inside, and a sentence that answers
// the parent's question. Researched 2026-12-28 (how parents phrase it, per language); not yet read by native speakers.
const HEAD = {
 "en": {
  "privacy": [
   "Wakey Doodle privacy: what happens to drawings",
   "Your child’s drawings stay on the device, or go to your own iCloud if you switch that on. We never get them. No ads and no tracking in the app."
  ],
  "support": [
   "Wakey Doodle help: settings, worlds, sound, drawings",
   "Help for parents: where the settings are, how to open a world, what to do when there is no sound, saving pictures and deleting data."
  ]
 },
 "de": {
  "privacy": [
   "Malwunder Datenschutz: Wo bleiben die Kinderbilder?",
   "Die Bilder deines Kindes bleiben auf dem Gerät, oder in deiner iCloud, wenn du sie einschaltest. Wir bekommen sie nie. Keine Werbung in der App."
  ],
  "support": [
   "Malwunder Hilfe: Einstellungen, Welten, Ton, Bilder",
   "Hilfe für Eltern: wo die Einstellungen sind, wie man eine Welt öffnet, was bei fehlendem Ton hilft, wie man Bilder sichert und Daten löscht."
  ]
 },
 "fr": {
  "privacy": [
   "Confidentialité Wakey Doodle : où vont les dessins ?",
   "Les dessins de votre enfant restent sur l’appareil, ou dans votre iCloud si vous l’activez. Nous ne les recevons jamais. Aucune pub dans l’app."
  ],
  "support": [
   "Aide Wakey Doodle : réglages, mondes, son, images",
   "Aide pour les parents : où sont les réglages, comment ouvrir un monde, que faire sans le son, comment garder une image et effacer les données."
  ]
 },
 "it": {
  "privacy": [
   "Privacy di Wakey Doodle: dove finiscono i disegni?",
   "I disegni di tuo figlio restano sul dispositivo, o nel tuo iCloud se lo attivi. A noi non arrivano mai. Nell’app non c’è pubblicità."
  ],
  "support": [
   "Aiuto Wakey Doodle: impostazioni, mondi, audio, immagini",
   "Aiuto per i genitori: dove sono le impostazioni, come aprire un mondo, cosa fare se non si sente nulla, salvare immagini e cancellare dati."
  ]
 },
 "es": {
  "privacy": [
   "Privacidad de Wakey Doodle: ¿y los dibujos?",
   "Los dibujos de tu peque se quedan en el dispositivo, o en tu iCloud si lo activas. Nunca nos llegan. En la app no hay anuncios ni rastreo."
  ],
  "support": [
   "Ayuda de Wakey Doodle: ajustes, mundos, sonido, imágenes",
   "Ayuda para padres: dónde están los ajustes, cómo abrir un mundo, qué hacer si no hay sonido, cómo guardar imágenes y borrar los datos."
  ]
 },
 "ru": {
  "privacy": [
   "Wakey Doodle: что происходит с рисунками",
   "Рисунки ребёнка остаются на устройстве или в вашем iCloud, если вы его включите. К нам они не попадают. В приложении нет рекламы."
  ],
  "support": [
   "Помощь Wakey Doodle: настройки, миры, звук",
   "Помощь родителям: где настройки, как открыть мир, что делать, если нет звука, как сохранить картинку и удалить данные."
  ]
 },
 "zh": {
  "privacy": [
   "Wakey Doodle 隐私：孩子的画去了哪里",
   "孩子的画留在设备上；如果您开启 iCloud，副本会存进您自己的 iCloud。我们永远收不到这些画。应用里没有广告，也没有跟踪。"
  ],
  "support": [
   "Wakey Doodle 帮助：设置、世界、声音与图片",
   "家长帮助：设置在哪里，怎么解锁一个世界，没有声音怎么办，怎么保存图片和删除数据。"
  ]
 }
};

for (const lang of LANGS) {
  const h = HOME[lang];
  page(lang, 'home', h.title, h.description, homeBody(lang));
  page(lang, 'privacy', HEAD[lang].privacy[0], HEAD[lang].privacy[1], privacyBody(lang));
  page(lang, 'support', HEAD[lang].support[0], HEAD[lang].support[1], helpBody(lang));
}

// ---------- an unknown address ----------
// Cloudflare Pages serves 404.html with status 404. Without it, it answers every unknown address with the home page and 200.
writeFileSync(join(out, '404.html'), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${CSP}
<script src="${v('lang.js')}"></script>${countTag()}
<meta name="theme-color" content="${read(site, 'style.css').match(/--field:\s*(#[0-9a-f]+)/i)[1]}">
<meta name="robots" content="noindex">
<title>Page not found: ${T.en.brand}</title>
<link rel="icon" type="image/png" href="/img/icon.png">
${PRELOAD}
<link rel="stylesheet" href="${v('style.css')}">
<link rel="stylesheet" href="${v('chrome.css')}">
</head>
<body class="inner">
<!--email_off-->
${header('en', 'home')}
<main class="doc">
${doc('Page not found', '<p class="contact">There is nothing at this address.</p>', `<p><a href="${T.en.home}">Go to the home page</a></p>`)}
</main>
${footer('en', '404')}
<!--/email_off-->
</body>
</html>
`);

// ---------- for search engines ----------
// lastmod is the day a page's words last changed: site/lastmod.json keeps a fingerprint and a day for each address.
// Only a release from the owner's own file writes it, so trying something out does not move a date.
const datesFile = join(site, 'lastmod.json');
const before = existsSync(datesFile) ? JSON.parse(read(datesFile)) : {};
const now = new Date(), today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
const dates = Object.fromEntries(pages.map((p) => [p.path, before[p.path]?.hash === p.hash ? before[p.path] : { hash: p.hash, date: today }]));
writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.map((p) => `<url>
<loc>${ORIGIN}${p.path}</loc>
<lastmod>${dates[p.path].date}</lastmod>
${alternates(p.key).map(([tag, url]) => `<xhtml:link rel="alternate" hreflang="${tag}" href="${url}"/>`).join('\n')}
</url>`).join('\n')}
</urlset>
`);
// "/e$": without the "$" the line would also shut out /es/
writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /go/\nDisallow: /e$\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);
// Cloudflare Pages: a year for the font and for every script and stylesheet (their names change with them, see VER);
// the *.pages.dev copies of the site stay out of search.
// Written as _headers and also handed to the worker, whose answers Cloudflare does not apply _headers to.
// For every answer: browsers keep to https for a year; no other site may show this one in a frame (the policy in each
// page's <meta> cannot say that); the site asks for no camera, microphone, place or payment; a window it did not open
// cannot reach it. No "includeSubDomains": a later subdomain should not be bound by a promise made here.
const HEADERS = [
  { url: '/*', set: [['Strict-Transport-Security', 'max-age=31536000'], ['X-Frame-Options', 'DENY'], ['Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()'], ['Cross-Origin-Opener-Policy', 'same-origin']] },
  ...['/fonts/bricolage.*', ...Object.values(VER).sort()].map((url) => ({ url, drop: ['Cache-Control'], set: [['Cache-Control', 'public, max-age=31536000, immutable']] })),
  { url: 'https://:project.pages.dev/*', set: [['X-Robots-Tag', 'noindex']] },
  { url: 'https://:version.:project.pages.dev/*', set: [['X-Robots-Tag', 'noindex']] },
];
writeFileSync(join(out, '_headers'), HEADERS.map((r) => `${r.url}\n${[...(r.drop ?? []).map((n) => `  ! ${n}\n`), ...r.set.map(([n, v]) => `  ${n}: ${v}\n`)].join('')}`).join('\n'));
// The worker (see worker.js) runs for the pages and its own addresses; everything else is served as a plain file.
const routes = { version: 1, include: [...pages.map((p) => p.path), '/go/*', '/yt', '/yt/', '/ig', '/ig/', '/qr', '/qr/', '/e'], exclude: [] };
if (routes.include.length > 100) fail(`_routes.json: ${routes.include.length} rules, Cloudflare allows 100`);
writeFileSync(join(out, '_routes.json'), `${JSON.stringify(routes, null, 1)}\n`);
writeFileSync(join(out, '_worker.js'), filled('worker.js', 'CONFIG', {
  host: new URL(ORIGIN).hostname, store: storeUrl, events: events ? EVENTS : null,
  pages: pages.map((p) => p.path), headers: HEADERS.map((r) => [r.url, r.set]),
}));

// ---------- every internal link and picture must exist ----------
const files = readdirSync(out, { recursive: true }).map(String);
const broken = [];
for (const f of files.filter((f) => f.endsWith('.html'))) {
  const html = read(out, f);
  const sets = [...html.matchAll(/srcset="([^"]+)"/g)].flatMap(([, v]) => v.split(',').map((c) => c.trim().split(' ')[0]));
  const absolute = [...html.matchAll(/<link rel="(?:canonical|alternate)"[^>]*href="([^"]+)"/g)].map((m) => m[1].slice(ORIGIN.length));
  for (const u of [...[...html.matchAll(/(?:href|src)="(\/[^"#?]*)/g)].map((m) => m[1]), ...sets, ...absolute]) {
    if (u !== '/go/appstore' && !existsSync(join(out, u.endsWith('/') ? u + 'index.html' : u))) broken.push(`${f} -> ${u}`);
  }
}
for (const lang of ['en', 'de']) if (!existsSync(join(out, 'img', `share-${lang}.png`))) broken.push(`head tags -> img/share-${lang}.png (make it with site/tools/share.mjs)`);
if (broken.length) fail(`broken internal links:\n  ${broken.slice(0, 20).join('\n  ')}`);
// nothing that identifies the owner may be in any written file
if (local) {
  const needles = [];
  for (const k of ['name', 'street', 'postcode', 'city']) {
    const v = value(k);
    if (!v) continue;
    needles.push([k, v]);
    if (k === 'name') needles.push([k, v.split(/\s+/).at(-1)]);
    if (k === 'city') for (const part of v.split(/\s+/)) needles.push([/\d{4,}/.test(part) ? 'postcode' : k, part]);
  }
  const found = new Set();
  for (const f of readdirSync(out, { recursive: true })) {
    if (!/\.(html|js|css|txt|svg|json|xml)$/.test(f)) continue;
    const text = read(out, f).replaceAll(value('email') || '\0', '');
    for (const [k, v] of needles) if (v.length >= 4 && new RegExp(`(?<![\\p{L}\\d])${v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d])`, 'u').test(text)) found.add(`${f}: "${k}"`);
  }
  if (found.size) fail(`owner details in the output (file and field only):\n  ${[...found].join('\n  ')}`);
}

if (release && !option('local')) writeFileSync(datesFile, `${JSON.stringify(dates, null, 1)}\n`);

console.log(`Built ${pages.length} pages into ${out === join(site, 'out') ? 'site/out' : out}${release ? ' (release)' : ''}.`);
if (problems.length) console.warn(`WARNING: not fit to publish:\n  - ${problems.join('\n  - ')}`);
