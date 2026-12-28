// Builds the website into site/out. No dependencies.  node site/build.mjs [--release]
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { qrSvg } from './qr.mjs';

const site = dirname(fileURLToPath(import.meta.url));
const repo = join(site, '..');
const out = join(site, 'out');
const release = process.argv.includes('--release');
const read = (...p) => readFileSync(join(...p), 'utf8');
const fail = (msg) => { console.error(`ERROR: ${msg}`); rmSync(out, { recursive: true, force: true }); process.exit(1); };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------- the owner's values ----------
const REQUIRED = ['name', 'street', 'city', 'country', 'email', 'host'];
const example = JSON.parse(read(site, 'impressum.example.json'));
const localFile = join(site, 'impressum.local.json');
let local = null;
if (existsSync(localFile)) {
  // the parser's message can quote the file, so it is not printed
  try { local = JSON.parse(read(localFile)); } catch { fail('site/impressum.local.json is not valid JSON'); }
}
const value = (k) => String(local?.[k] ?? '').trim();

const problems = []; // field names only, never values: build logs get pasted around
if (!local) problems.push('site/impressum.local.json is missing');
else {
  for (const k of REQUIRED) if (!value(k)) problems.push(`"${k}" is empty`);
  for (const k of Object.keys(example)) {
    const v = value(k);
    if (v && k !== 'country' && (v === example[k] || /example\.(com|org|net)|muster|made-up|__\w+__/i.test(v))) problems.push(`"${k}" holds an example value or a placeholder`);
  }
  if (value('legalForm') && !value('representative')) problems.push('"legalForm" is set, so "representative" is needed (§ 5 (1) no. 1)');
  if (!value('register') !== !value('registerNumber')) problems.push('"register" and "registerNumber" go together (§ 5 (1) no. 4)');
  if (value('appStoreUrl') && !value('appStoreUrl').startsWith('https://apps.apple.com/')) problems.push('"appStoreUrl" does not start with https://apps.apple.com/');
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
  return markdown(found.slice(heading.length + 1));
}
const privacyDate = read(repo, 'PRIVACY.md').match(/\*\*Date: (\d{4})-(\d\d)-(\d\d)\.\*\*/) ?? fail('PRIVACY.md: no date line');
const [, Y, M, D] = privacyDate;

// ---------- pages ----------
const YOUTUBE = 'https://www.youtube.com/@wakeydoodleapp';
const INSTAGRAM = 'https://www.instagram.com/wakeydoodleapp/';
// false until the first film is public on both: until then no button or tile promises films that are not there
const FILMS_UP = false;

const T = {
  en: {
    brand: 'Wakey Doodle', home: '/', privacy: '/privacy/', support: '/support/', legal: '/legal/',
    nav: { home: 'The game', support: 'Help', privacy: 'Privacy', legal: 'Legal notice' }, other: 'Deutsch',
  },
  de: {
    brand: 'Malwunder', home: '/de/', privacy: '/de/datenschutz/', support: '/de/hilfe/', legal: '/impressum/',
    nav: { home: 'Das Spiel', support: 'Hilfe', privacy: 'Datenschutz', legal: 'Impressum' }, other: 'English',
  },
};

// ---------- pictures: every width that site/tools/make-images.sh writes ----------
const WIDTHS = [480, 720, 1080, 1320];
const srcset = (name, widths = WIDTHS) => widths.map((w) => `/img/${name}-${w}.webp ${w}w`).join(', ');
const HERO_SIZES = '(min-width: 60em) 22vw, 62vw';
const SHOT_SIZES = '(min-width: 60em) 24vw, 70vw';
const shot = (name, alt, sizes, lazy = true) =>
  `<img src="/img/${name}-720.webp" srcset="${srcset(name)}" sizes="${sizes}" width="1320" height="2868" alt="${esc(alt)}"${lazy ? ' loading="lazy" decoding="async"' : ' fetchpriority="high"'}>`;

// A phone with thickness, glass and its reflection in the floor.
const phone = (picture, mirror) => `<div class="phone"><i></i><i></i><i></i><i></i><div class="face">${picture}<span class="sheen"></span></div></div>
<div class="reflect" aria-hidden="true"><div class="face">${mirror}</div></div>`;

function page(lang, key, title, description, body) {
  const t = T[lang], o = lang === 'en' ? 'de' : 'en', home = key === 'home';
  // email_off: Cloudflare would otherwise hide every address behind a script, which the policy below blocks
  const link = (k) => `<a href="${t[k]}"${k === key ? ' aria-current="page"' : ''}>${t.nav[k]}</a>`;
  const other = `<a href="${T[o][key]}" lang="${o}" hreflang="${o}">${t.other}</a>`;
  const brand = `<a class="brand" href="${t.home}"><img src="/img/icon.png" alt="" width="256" height="256">${t.brand}</a>`;
  const preload = home ? `
<link rel="preload" as="image" type="image/webp" imagesrcset="${srcset('alive')}" imagesizes="${HERO_SIZES}" fetchpriority="high">
<link rel="preload" as="image" type="image/webp" imagesrcset="${srcset('dino', [520, 1043])}" imagesizes="${HERO_SIZES}">
<script src="/site.js" defer></script>` : '';
  const html = `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; img-src 'self' data:; script-src 'self'">
<meta name="theme-color" content="#a81f3c">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="icon" href="/img/icon.png">
<link rel="stylesheet" href="/style.css">${preload}
</head>
<body class="${home ? 'home' : 'inner'}">
<!--email_off-->
<header class="top"><div class="wrap">
${brand}
<nav>${link('home')} ${link('support')} ${other}</nav>
</div></header>
<main${home ? '' : ' class="reading"'}>
${body}
</main>
<footer><div class="wrap">${brand}<nav>${link('privacy')} ${link('support')} ${link('legal')} ${other}</nav></div></footer>
<!--/email_off-->
</body>
</html>
`;
  const dir = join(out, t[key]);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), html);
}

// Home. Copy for parents: no order verbs, no urgency (.claude/skills/promoting-to-parents).
const HOME = {
  en: {
    title: 'Wakey Doodle: a drawing game for children', h1: 'Your child’s drawing comes to life.',
    lead: 'Wakey Doodle is a drawing game for ages 3 to 8, on iPhone and iPad. What your child draws wakes up in 3D and keeps its own shape: long neck, crooked tail, three legs and all.',
    soon: 'Wakey Doodle is not on the App Store yet.', onStore: 'Wakey Doodle is on the App Store.', slot: 'the App Store link goes here once the store page is public.',
    watch: 'Watch the game on YouTube', insta: 'Wakey Doodle on Instagram', watchSoon: 'Wakey Doodle on YouTube',
    caption: 'A drawn line becomes somebody who looks back.',
    aliveAlt: 'On a phone: above, a child’s line drawing of an animal on an egg; below, a meadow', dinoAlt: 'The same shape alive: a turquoise dinosaur with yellow dots, stepping out of the phone',
    worldsTitle: 'Four worlds', free: 'Free', paid: 'One-time purchase',
    worlds: [
      ['garden', 'Garden with animals', 'In the garden, plants grow and animals walk about.', 'Trees, flowers, rabbits, cats, a house, a swing, a boat.', 'A white rabbit and a striped cat in front of a tree with red apples'],
      ['wild', 'Dinosaurs and unicorns', 'Among dinosaurs and unicorns, eggs hatch.', 'Who is inside the egg is up to the child.', 'A spiked dinosaur and a unicorn in front of an egg and a knitted rainbow'],
      ['dress', 'Dress-up', 'A drawn dress, cape or crown becomes cloth, ready for a play.', '', 'Two dolls in a castle hall, one in a crown and a dotted dress, one in a mask and a cape'],
      ['christmas', 'Christmas', 'A tree, its toys, presents and lights.', '', 'A Christmas tree full of baubles and lights in the snow under a full moon'],
    ],
    facts: [
      ['Play and learn', ['Now and then small tasks practise counting, shapes, patterns and first plus and minus, often with the child’s own drawings.', 'A miss costs nothing: first comes a hint, then help.', 'You choose the age group, and how often tasks come, or none at all.']],
      ['Made for small hands', ['No reading needed to play.', 'Big buttons, simple taps and drags.', 'No countdowns, no streaks, nobody begs your child to stay.']],
    ],
    grownTitle: 'For grown-ups: what you pay, and what you don’t',
    grown: [
      ['Price', 'The Christmas world is free. Each further world is a one-time purchase behind a check for grown-ups. No subscription.'],
      ['In the game', 'No ads, no account, no links to other apps or websites in the game.'],
      ['Offline', 'Works without the internet.'],
      ['Data', 'We collect no data. <a href="/privacy/">Privacy policy</a>'],
    ],
    follow: 'Watch and follow', films: 'Short films from the game', scan: 'Scan with your phone',
    followSoon: 'Follow Wakey Doodle', channel: 'The game’s channel', profile: 'The game’s profile',
  },
  de: {
    title: 'Malwunder: ein Malspiel für Kinder', h1: 'Was dein Kind malt, wird lebendig.',
    lead: 'Malwunder ist ein Malspiel für 3 bis 8 Jahre, auf iPhone und iPad. Was dein Kind malt, wacht in 3D auf und behält seine eigene Form: langer Hals, krummer Schwanz, drei Beine.',
    soon: 'Malwunder gibt es noch nicht im App Store.', onStore: 'Malwunder gibt es im App Store.', slot: 'hier steht der App-Store-Link, sobald die Store-Seite öffentlich ist.',
    watch: 'Das Spiel auf YouTube ansehen', insta: 'Malwunder auf Instagram', watchSoon: 'Malwunder auf YouTube',
    caption: 'Aus einer Linie wird jemand, der zurückschaut.',
    aliveAlt: 'Auf einem iPhone: oben die von einem Kind gezeichnete Linie eines Tiers auf einem Ei, unten eine Wiese', dinoAlt: 'Dieselbe Form lebendig: ein türkiser Dino mit gelben Punkten, der aus dem Telefon steigt',
    worldsTitle: 'Vier Welten', free: 'Kostenlos', paid: 'Einmaliger Kauf',
    worlds: [
      ['garden', 'Garten mit Tieren', 'Im Garten wachsen Pflanzen und laufen Tiere umher.', 'Bäume, Blumen, Hasen, Katzen, ein Haus, eine Schaukel, ein Boot.', 'Ein weißer Hase und eine gestreifte Katze vor einem Baum mit roten Äpfeln'],
      ['wild', 'Dinos und Einhörner', 'Bei Dinos und Einhörnern schlüpfen Eier.', 'Wer im Ei wohnt, bestimmt das Kind.', 'Ein Dino mit Zacken und ein Einhorn vor einem Ei und einem gestrickten Regenbogen'],
      ['dress', 'Verkleiden', 'Aus einem gemalten Kleid, Umhang oder einer Krone wird Stoff für ein Theaterstück.', '', 'Zwei Puppen in einem Schlosssaal, eine mit Krone und Punktekleid, eine mit Maske und Umhang'],
      ['christmas', 'Weihnachten', 'Ein Baum, Anhänger, Geschenke und Lichter.', '', 'Ein Weihnachtsbaum voller Kugeln und Lichter im Schnee unter dem Vollmond'],
    ],
    facts: [
      ['Spielen und lernen', ['Ab und zu üben kleine Aufgaben Zählen, Formen, Muster und erstes Plus und Minus, oft mit den eigenen Bildern des Kindes.', 'Danebentippen kostet nichts: Erst kommt ein Hinweis, dann Hilfe.', 'Du wählst die Altersgruppe und wie oft Aufgaben kommen, oder gar keine.']],
      ['Für kleine Hände gemacht', ['Zum Spielen muss niemand lesen.', 'Große Knöpfe, einfaches Tippen und Ziehen.', 'Kein Countdown, keine Serien, niemand bettelt dein Kind an zu bleiben.']],
    ],
    grownTitle: 'Für Erwachsene: was du bezahlst und was nicht',
    grown: [
      ['Preis', 'Die Weihnachtswelt ist kostenlos. Jede weitere Welt ist ein einmaliger Kauf hinter einer Sperre für Erwachsene. Kein Abo.'],
      ['Im Spiel', 'Keine Werbung, kein Konto, im Spiel keine Links zu anderen Apps oder Webseiten.'],
      ['Ohne Netz', 'Läuft ohne Internet.'],
      ['Daten', 'Wir sammeln keine Daten. <a href="/de/datenschutz/">Datenschutzerklärung</a>'],
    ],
    follow: 'Ansehen und folgen', films: 'Kurze Filme aus dem Spiel', scan: 'Mit dem Handy scannen',
    followSoon: 'Malwunder folgen', channel: 'Der Kanal zum Spiel', profile: 'Das Profil zum Spiel',
  },
};

// Own simple glyphs, not the platforms' logos: a play mark and a framed picture.
const PLAY = '<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M7 4.8c0-1.4 1.5-2.2 2.7-1.5l10.6 7.2a1.8 1.8 0 0 1 0 3L9.700 20.700c-1.2.700-2.700-.1-2.700-1.500z"/></svg>';
const PICTURE = '<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M5 17l5-5 3 3 2.500-2.500L19 16"/></g><circle cx="15.500" cy="8.500" r="1.900" fill="currentColor"/></svg>';

// The drawing on the sheet behind the phone, after the drawing in the game.
const DRAWING = '<svg viewBox="0 420 1170 1060" aria-hidden="true" focusable="false"><path fill="none" stroke="#1c2a5e" stroke-width="30" stroke-linecap="round" stroke-linejoin="round" d="M60 975C150 950 330 905 420 895s100 45 145 40 50-85 45-135-10-160 30-230 140-95 230-92 235 82 240 182-70 140-180 185c-60 20-75 45-75 115 0 120-35 190-35 290 0 80 10 150-60 170s-100-30-100-100-60-110-100-105-75 45-80 115-60 100-120 95-70-75-75-175-65-120-145-190S40 990 60 975z"/><circle cx="915" cy="615" r="34" fill="#1c2a5e"/><path fill="none" stroke="#1c2a5e" stroke-width="22" stroke-linecap="round" d="M955 725q55 30 105-20"/></svg>';

// The crayon line under the headline: the game's navy stroke with its light halo, drawn once.
const CRAYON_PATH = 'M8 38C70 20 130 46 200 34s110-24 180-8 120 22 176 4c34-11 58-24 52-32s-30 2-20 20 46 26 104 14';
const CRAYON = `<svg class="crayon" viewBox="0 0 700 68" aria-hidden="true" focusable="false"><path class="halo" pathLength="1" d="${CRAYON_PATH}"/><path class="line" pathLength="1" d="${CRAYON_PATH}"/></svg>`;

// The part about the website itself. Not from PRIVACY.md, which covers the app only.
const host = value('host') ? esc(value('host')) : '__HOST__';
const WEBSITE = {
  en: `<h2>This website</h2>
<p>The policy above is about the app. This part is about wakeydoodle.com.</p>
<p>The website sets no cookies and has no analytics. It loads nothing from other servers.</p>
<p>To deliver a page, our hosting provider processes your IP address. The provider is: <strong>${host}</strong>. The legal basis is our legitimate interest in delivering the website (Art. 6 (1) (f) GDPR).</p>
<p>Who is responsible for the website, and how to reach us, is in the <a href="/legal/">legal notice</a>. Your rights under data protection law, including a complaint to a data protection authority, apply here too.</p>
<p>If you write to our e-mail address, your message is forwarded by Cloudflare to our mailbox at Google (Gmail). We use it to answer you.</p>
<p>Some links lead to other websites, for example Apple, YouTube and Instagram. Their own rules apply there.</p>`,
  de: `<h2>Diese Website</h2>
<p>Die Erklärung oben gilt für die App. Dieser Teil gilt für wakeydoodle.com.</p>
<p>Die Website setzt keine Cookies und hat keine Auswertung. Sie lädt nichts von anderen Servern.</p>
<p>Um eine Seite auszuliefern, verarbeitet unser Hosting-Anbieter deine IP-Adresse. Anbieter ist: <strong>${host}</strong>. Rechtsgrundlage ist unser berechtigtes Interesse daran, die Website auszuliefern (Art. 6 Abs. 1 lit. f DSGVO).</p>
<p>Wer für die Website verantwortlich ist und wie du uns erreichst, steht im <a href="/impressum/">Impressum</a>. Deine Rechte aus dem Datenschutzrecht, auch die Beschwerde bei einer Datenschutzbehörde, gelten auch hier.</p>
<p>Wenn du an unsere E-Mail-Adresse schreibst, leitet Cloudflare deine Nachricht an unser Postfach bei Google (Gmail) weiter. Wir nutzen sie, um dir zu antworten.</p>
<p>Manche Links führen auf andere Websites, zum Beispiel Apple, YouTube und Instagram. Dort gelten deren Regeln.</p>`,
};

const LEGAL = {
  en: {
    title: 'Legal notice', intro: 'Information required by § 5 of the German Digital Services Act (DDG).', missing: 'Not filled in. The details of the provider are missing from this build.', sample: 'Example values. This build must not be published.',
    l: { h_provider: 'Provider', h_contact: 'Contact', l_legalForm: 'Legal form', l_representative: 'Represented by', l_capital: 'Capital', l_email: 'E-mail', l_phone: 'Phone', l_authority: 'Supervisory authority', l_register: 'Register entry', l_registerNumber: 'Register number', l_vatId: 'VAT identification number', l_businessId: 'Business identification number' },
  },
  de: {
    title: 'Impressum', intro: 'Angaben nach § 5 Digitale-Dienste-Gesetz (DDG).', missing: 'Noch nicht ausgefüllt. In diesem Stand fehlen die Angaben zum Anbieter.', sample: 'Beispielwerte. Dieser Stand darf nicht veröffentlicht werden.',
    l: { h_provider: 'Anbieter', h_contact: 'Kontakt', l_legalForm: 'Rechtsform', l_representative: 'Vertreten durch', l_capital: 'Kapital', l_email: 'E-Mail', l_phone: 'Telefon', l_authority: 'Zuständige Aufsichtsbehörde', l_register: 'Registereintrag', l_registerNumber: 'Registernummer', l_vatId: 'Umsatzsteuer-Identifikationsnummer', l_businessId: 'Wirtschafts-Identifikationsnummer' },
  },
};

function legalBody(lang) {
  const t = LEGAL[lang];
  const template = read(site, 'templates', 'impressum.html')
    .replace(/^<!--\n[\s\S]*?\n-->\n/, '')
    .replace(/<!--if (\w+)-->([\s\S]*?)<!--end-->/g, (_, k, inner) => (value(k) ? inner : ''));
  const filled = template.replace(/\{\{(\w+)\}\}/g, (_, k) =>
    t.l[k] ?? (value(k) ? esc(value(k)) : `__${k.toUpperCase()}__`));
  const note = !local || REQUIRED.some((k) => !value(k)) ? t.missing : problems.length ? t.sample : '';
  // without the file no half-empty address is shown, only the notice
  return `<h1>${t.title}</h1>\n${note ? `<p class="note" role="status">${note}</p>\n` : ''}${local ? `<p>${t.intro}</p>\n${filled.replace(/\n{2,}/g, '\n')}` : ''}`;
}

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'img'), { recursive: true });
for (const f of ['style.css', 'site.js']) copyFileSync(join(site, f), join(out, f));
for (const f of readdirSync(join(site, 'img'))) copyFileSync(join(site, 'img', f), join(out, 'img', f));

const storeUrl = value('appStoreUrl');
function homeBody(lang) {
  const h = HOME[lang];
  const out_ = (url, cls, inner) => `<a class="${cls}" href="${esc(url)}" rel="noopener">${inner}</a>`;
  // one primary action: the store once its address exists, until then the channel
  const watch = FILMS_UP ? h.watch : h.watchSoon;
  const primary = storeUrl ? out_(storeUrl, 'btn primary', h.onStore) : out_(YOUTUBE, 'btn primary', `${PLAY}<span>${watch}</span>`);
  const second = `${storeUrl ? out_(YOUTUBE, 'btn second', `${PLAY}<span>${watch}</span>`) : ''}${out_(INSTAGRAM, 'btn second', `${PICTURE}<span>${h.insta}</span>`)}`;
  const storeQr = storeUrl ? `\n<a class="store-qr" href="${esc(storeUrl)}" rel="noopener" data-qr>${qrSvg(storeUrl)}<span>${h.scan}</span></a>` : '';
  const soon = storeUrl ? '' : `\n<p class="store">${h.soon}</p>${release ? '' : `\n<p class="note">PLACEHOLDER __APP_STORE_LINK__: ${h.slot}</p>`}`;
  const tile = (url, kind, name, glyph, soon) => `<a class="tile ${kind}" href="${url}" rel="noopener" data-qr>
<span class="about"><span class="badge">${glyph}</span><span class="name">${name}</span><span class="what">${FILMS_UP ? h.films : soon}</span></span>
<span class="code">${qrSvg(url)}<span>${h.scan}</span></span>
</a>`;

  return `<section class="hero">
<div class="wrap">
<div class="pitch">
<h1>${h.h1}</h1>
${CRAYON}
<p class="lead">${h.lead}</p>
<div class="actions">${primary}${second}</div>${soon}${storeQr}
</div>
<figure class="stage">
<div class="floor" aria-hidden="true"></div>
<div class="rig">
<div class="sheet" aria-hidden="true">${DRAWING}</div>
<div class="device">
${phone(shot('alive', h.aliveAlt, HERO_SIZES, false), shot('alive', '', HERO_SIZES, false))}
<span class="contact" aria-hidden="true"></span>
<img class="dino" src="/img/dino-520.webp" srcset="${srcset('dino', [520, 1043])}" sizes="${HERO_SIZES}" width="1043" height="1004" alt="${esc(h.dinoAlt)}">
</div>
</div>
<figcaption>${h.caption}</figcaption>
</figure>
</div>
</section>

<section class="worlds" aria-labelledby="worlds">
<h2 id="worlds">${h.worldsTitle}</h2>
<div class="track" role="group" aria-labelledby="worlds" tabindex="0">
${h.worlds.map(([key, name, line, detail, alt]) => `<article class="world ${key}">
<div class="wrap">
<div class="words">
<h3>${name}</h3>
<p class="line">${line}</p>${detail ? `\n<p class="detail">${detail}</p>` : ''}
<p class="tag${key === 'christmas' ? ' is-free' : ''}">${key === 'christmas' ? h.free : h.paid}</p>
</div>
<div class="plinth">
<div class="floor" aria-hidden="true"></div>
<div class="device">
${phone(shot(key, alt, SHOT_SIZES), shot(key, '', SHOT_SIZES))}
</div>
</div>
</div>
</article>`).join('\n')}
</div>
</section>

<div class="facts"><div class="wrap">
${h.facts.map(([name, items]) => `<section>\n<h2>${name}</h2>\n${items.map((i) => `<p>${i}</p>`).join('\n')}\n</section>`).join('\n')}
</div></div>

<section class="grown"><div class="wrap">
<h2>${h.grownTitle}</h2>
<dl>
${h.grown.map(([term, text]) => `<div><dt>${term}</dt><dd>${text}</dd></div>`).join('\n')}
</dl>
</div></section>

<section class="follow"><div class="wrap">
<h2>${FILMS_UP ? h.follow : h.followSoon}</h2>
${storeUrl ? `<div class="actions">${primary}</div>\n` : ''}<div class="tiles">
${tile(YOUTUBE, 'youtube', 'YouTube', PLAY, h.channel)}
${tile(INSTAGRAM, 'instagram', 'Instagram', PICTURE, h.profile)}
</div>
</div></section>`;
}

for (const lang of ['en', 'de']) {
  const h = HOME[lang], de = lang === 'de';
  page(lang, 'home', h.title, h.lead, homeBody(lang));

  const privacy = section('PRIVACY.md', de ? 'Deutsch' : 'English');
  const title = de ? 'Datenschutzerklärung' : 'Privacy policy';
  // The app's own privacy note names this page in all seven languages, so the five short versions are shown on the English page.
  const short = [['Français', 'fr'], ['Italiano', 'it'], ['Español', 'es'], ['Русский', 'ru'], ['简体中文', 'zh-Hans']];
  const others = de ? '' : short.map(([h, code]) => `<section lang="${code}"><h2 id="${code}">${h}</h2>\n${section('PRIVACY.md', h)}</section>`).join('\n');
  const jump = de ? '' : `\n<p class="jump">${short.map(([h, code]) => `<a href="#${code}" lang="${code}">${h}</a>`).join(' ')} <a href="/de/datenschutz/" lang="de">Deutsch</a></p>`;
  page(lang, 'privacy', `${title}: ${T[lang].brand}`, `${title} ${T[lang].brand}`, `<h1>${title}</h1>
<p>${de ? `Stand: ${D}.${M}.${Y}. Für die App auf iPhone und iPad.` : `Date: ${Y}-${M}-${D}. For the iPhone and iPad app.`}</p>${jump}
${privacy}
${WEBSITE[lang]}
${others}`);

  const help = de ? 'Hilfe' : 'Help';
  page(lang, 'support', `${help}: ${T[lang].brand}`, `${help} ${T[lang].brand}`, `<h1>${help}</h1>
${section('SUPPORT.md', de ? 'Deutsch' : 'English')}`);

  page(lang, 'legal', `${LEGAL[lang].title}: ${T[lang].brand}`, LEGAL[lang].title, legalBody(lang));
}

// ---------- every internal link and picture must exist ----------
const files = readdirSync(out, { recursive: true }).map(String);
const broken = [];
for (const f of files.filter((f) => f.endsWith('.html'))) {
  const html = read(out, f);
  const sets = [...html.matchAll(/srcset="([^"]+)"/g)].flatMap(([, v]) => v.split(',').map((c) => c.trim().split(' ')[0]));
  for (const u of [...[...html.matchAll(/(?:href|src)="(\/[^"#?]*)/g)].map((m) => m[1]), ...sets]) {
    if (!existsSync(join(out, u.endsWith('/') ? u + 'index.html' : u))) broken.push(`${f} -> ${u}`);
  }
}
if (broken.length) fail(`broken internal links:\n  ${broken.join('\n  ')}`);

console.log(`Built ${files.filter((f) => f.endsWith('.html')).length} pages into site/out${release ? ' (release)' : ''}.`);
if (problems.length) console.warn(`WARNING: not fit to publish:\n  - ${problems.join('\n  - ')}`);
