// Builds the website into site/out. No dependencies.  node site/build.mjs [--release]
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = dirname(fileURLToPath(import.meta.url));
const repo = join(site, '..');
const out = join(site, 'out');
const release = process.argv.includes('--release');
const REPO_URL = 'https://github.com/megibyan/kids-drawing-game';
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
    if (!/^(https:\/\/|\/)/.test(u)) fail(`a relative link in the source would break on the website: ${u}`);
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

// Takes one language out of a source file. `swaps` turns words that only make sense inside the
// repository into words for the website; a swap that no longer matches stops the build.
function section(file, heading, swaps) {
  const md = read(repo, file);
  const found = md.split(/^## /m).find((p) => p.startsWith(heading + '\n'));
  if (!found) fail(`${file}: no section "## ${heading}"`);
  let text = found.slice(heading.length + 1);
  for (const [from, to] of swaps) {
    if (!text.includes(from)) fail(`${file} (${heading}): expected the words "${from}"; update the swaps in site/build.mjs`);
    text = text.replaceAll(from, to);
  }
  return markdown(text);
}
const privacyDate = read(repo, 'PRIVACY.md').match(/\*\*Date: (\d{4})-(\d\d)-(\d\d)\.\*\*/) ?? fail('PRIVACY.md: no date line');
const [, Y, M, D] = privacyDate;
const issues = ['(../../issues)', `(${REPO_URL}/issues)`];

// ---------- pages ----------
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

function page(lang, key, title, description, body) {
  const t = T[lang], o = lang === 'en' ? 'de' : 'en';
  const link = (k) => `<a href="${t[k]}"${k === key ? ' aria-current="page"' : ''}>${t.nav[k]}</a>`;
  const html = `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; img-src 'self'">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="icon" href="/img/icon.png">
<link rel="stylesheet" href="/style.css">
</head>
<body>
<header><div class="wrap">
<a class="brand" href="${t.home}"><img src="/img/icon.png" alt="" width="40" height="40">${t.brand}</a>
<nav>${link('home')} ${link('support')} <a href="${T[o][key]}" lang="${o}" hreflang="${o}">${t.other}</a></nav>
</div></header>
<main class="wrap${key === 'home' ? '' : ' text'}">
${body}
</main>
<footer><div class="wrap">${link('privacy')} ${link('legal')} ${link('support')}</div></footer>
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
    shots: [
      ['alive.jpg', 675, 900, 'Above, a line drawing of an animal on an egg; below, the same shape alive as a turquoise dinosaur with yellow dots', 'A drawn line becomes somebody who looks back.'],
      ['garden.jpg', 640, 640, 'A white rabbit and a striped cat in front of a tree with red apples', 'In the garden, plants grow and animals walk about.'],
      ['wild.jpg', 640, 640, 'A spiked dinosaur and a unicorn in front of an egg and a knitted rainbow', 'Among dinosaurs and unicorns, eggs hatch.'],
    ],
    sections: [
      ['Four worlds', ['<strong>Garden with animals:</strong> trees, flowers, rabbits, cats, a house, a swing, a boat.', '<strong>Dinosaurs and unicorns:</strong> who is inside the egg is up to the child.', '<strong>Dress-up:</strong> a drawn dress, cape or crown becomes cloth, ready for a play.', '<strong>Christmas:</strong> a tree, its toys, presents and lights.']],
      ['Play and learn', ['Now and then small tasks practise counting, shapes, patterns and first plus and minus, often with the child’s own drawings.', 'A miss costs nothing: first comes a hint, then help.', 'You choose the age group, and how often tasks come, or none at all.']],
      ['Made for small hands', ['No reading needed to play.', 'Big buttons, simple taps and drags.', 'No countdowns, no streaks, nobody begs your child to stay.']],
      ['For grown-ups', ['No ads, no account, no links to other apps or websites in the game.', 'The Christmas world is free. Each further world is a one-time purchase behind a check for grown-ups. No subscription.', 'Works without the internet.', 'We collect no data. <a href="/privacy/">Privacy policy</a>']],
    ],
  },
  de: {
    title: 'Malwunder: ein Malspiel für Kinder', h1: 'Was dein Kind malt, wird lebendig.',
    lead: 'Malwunder ist ein Malspiel für 3 bis 8 Jahre, auf iPhone und iPad. Was dein Kind malt, wacht in 3D auf und behält seine eigene Form: langer Hals, krummer Schwanz, drei Beine.',
    soon: 'Malwunder gibt es noch nicht im App Store.', onStore: 'Malwunder gibt es im App Store.', slot: 'hier steht der App-Store-Link, sobald die Store-Seite öffentlich ist.',
    shots: [
      ['alive.jpg', 675, 900, 'Oben die gezeichnete Linie eines Tiers auf einem Ei, unten dieselbe Form lebendig als türkiser Dino mit gelben Punkten', 'Aus einer Linie wird jemand, der zurückschaut.'],
      ['garden.jpg', 640, 640, 'Ein weißer Hase und eine gestreifte Katze vor einem Baum mit roten Äpfeln', 'Im Garten wachsen Pflanzen und laufen Tiere umher.'],
      ['wild.jpg', 640, 640, 'Ein Dino mit Zacken und ein Einhorn vor einem Ei und einem gestrickten Regenbogen', 'Bei Dinos und Einhörnern schlüpfen Eier.'],
    ],
    sections: [
      ['Vier Welten', ['<strong>Garten mit Tieren:</strong> Bäume, Blumen, Hasen, Katzen, ein Haus, eine Schaukel, ein Boot.', '<strong>Dinos und Einhörner:</strong> Wer im Ei wohnt, bestimmt das Kind.', '<strong>Verkleiden:</strong> Aus einem gemalten Kleid, Umhang oder einer Krone wird Stoff für ein Theaterstück.', '<strong>Weihnachten:</strong> ein Baum, Anhänger, Geschenke und Lichter.']],
      ['Spielen und lernen', ['Ab und zu üben kleine Aufgaben Zählen, Formen, Muster und erstes Plus und Minus, oft mit den eigenen Bildern des Kindes.', 'Danebentippen kostet nichts: Erst kommt ein Hinweis, dann Hilfe.', 'Du wählst die Altersgruppe und wie oft Aufgaben kommen, oder gar keine.']],
      ['Für kleine Hände gemacht', ['Zum Spielen muss niemand lesen.', 'Große Knöpfe, einfaches Tippen und Ziehen.', 'Kein Countdown, keine Serien, niemand bettelt dein Kind an zu bleiben.']],
      ['Für Erwachsene', ['Keine Werbung, kein Konto, im Spiel keine Links zu anderen Apps oder Webseiten.', 'Die Weihnachtswelt ist kostenlos. Jede weitere Welt ist ein einmaliger Kauf hinter einer Sperre für Erwachsene. Kein Abo.', 'Läuft ohne Internet.', 'Wir sammeln keine Daten. <a href="/de/datenschutz/">Datenschutzerklärung</a>']],
    ],
  },
};

// The part about the website itself. Not from PRIVACY.md, which covers the app only.
const host = value('host') ? esc(value('host')) : '__HOST__';
const WEBSITE = {
  en: `<h2>This website</h2>
<p>The policy above is about the app. This part is about wakeydoodle.com.</p>
<p>The website sets no cookies and has no analytics. It loads nothing from other servers.</p>
<p>To deliver a page, our hosting provider processes your IP address. The provider is: <strong>${host}</strong>. The legal basis is our legitimate interest in delivering the website (Art. 6 (1) (f) GDPR).</p>
<p>Who is responsible for the website, and how to reach us, is in the <a href="/legal/">legal notice</a>. Your rights under data protection law, including a complaint to a data protection authority, apply here too.</p>
<p>Some links lead to other websites, for example GitHub or Apple. Their own rules apply there.</p>`,
  de: `<h2>Diese Website</h2>
<p>Die Erklärung oben gilt für die App. Dieser Teil gilt für wakeydoodle.com.</p>
<p>Die Website setzt keine Cookies und hat keine Auswertung. Sie lädt nichts von anderen Servern.</p>
<p>Um eine Seite auszuliefern, verarbeitet unser Hosting-Anbieter deine IP-Adresse. Anbieter ist: <strong>${host}</strong>. Rechtsgrundlage ist unser berechtigtes Interesse daran, die Website auszuliefern (Art. 6 Abs. 1 lit. f DSGVO).</p>
<p>Wer für die Website verantwortlich ist und wie du uns erreichst, steht im <a href="/impressum/">Impressum</a>. Deine Rechte aus dem Datenschutzrecht, auch die Beschwerde bei einer Datenschutzbehörde, gelten auch hier.</p>
<p>Manche Links führen auf andere Websites, zum Beispiel GitHub oder Apple. Dort gelten deren Regeln.</p>`,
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
copyFileSync(join(site, 'style.css'), join(out, 'style.css'));
for (const f of ['icon.png', 'alive.jpg', 'garden.jpg', 'wild.jpg']) copyFileSync(join(repo, 'docs', 'images', f), join(out, 'img', f));

const storeUrl = value('appStoreUrl');
for (const lang of ['en', 'de']) {
  const h = HOME[lang], de = lang === 'de';
  const store = storeUrl
    ? `<p class="store"><a href="${esc(storeUrl)}">${h.onStore}</a></p>`
    : `<p class="store">${h.soon}</p>${release ? '' : `\n<p class="note">PLACEHOLDER __APP_STORE_LINK__: ${h.slot}</p>`}`;
  page(lang, 'home', h.title, h.lead, `<div class="text">
<h1>${h.h1}</h1>
<p class="lead">${h.lead}</p>
${store}
</div>
<div class="shots">
${h.shots.map(([f, w, hh, alt, cap]) => `<figure><img src="/img/${f}" width="${w}" height="${hh}" alt="${esc(alt)}"><figcaption>${cap}</figcaption></figure>`).join('\n')}
</div>
<div class="text">
${h.sections.map(([name, items]) => `<h2>${name}</h2>\n<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`).join('\n')}
</div>`);

  const privacy = section('PRIVACY.md', de ? 'Deutsch' : 'English', de
    ? [issues, ['der Security-Seite dieses Repositorys', 'der Security-Seite des Projekts auf GitHub'], ['im Verlauf dieser Datei', `im <a-history>Verlauf der Datei PRIVACY.md auf GitHub</a-history>`]]
    : [issues, ['the Security page of this repository', 'the Security page of the project on GitHub'], ['in the history of this file', `in the <a-history>history of the file PRIVACY.md on GitHub</a-history>`]])
    .replace(/&lt;(\/?)a-history&gt;/g, (_, end) => (end ? '</a>' : `<a href="${REPO_URL}/commits/main/PRIVACY.md">`));
  const title = de ? 'Datenschutzerklärung' : 'Privacy policy';
  // The app's own privacy note names this page in all seven languages, so the five short versions are shown on the English page.
  const short = [['Français', 'fr'], ['Italiano', 'it'], ['Español', 'es'], ['Русский', 'ru'], ['简体中文', 'zh-Hans']];
  const others = de ? '' : short.map(([h, code]) => `<section lang="${code}"><h2 id="${code}">${h}</h2>\n${section('PRIVACY.md', h, [issues])}</section>`).join('\n');
  const jump = de ? '' : `\n<p>${short.map(([h, code]) => `<a href="#${code}" lang="${code}">${h}</a>`).join(' · ')} · <a href="/de/datenschutz/" lang="de">Deutsch</a></p>`;
  page(lang, 'privacy', `${title}: ${T[lang].brand}`, `${title} ${T[lang].brand}`, `<h1>${title}</h1>
<p>${de ? `Stand: ${D}.${M}.${Y}. Für die App auf iPhone und iPad.` : `Date: ${Y}-${M}-${D}. For the iPhone and iPad app.`}</p>${jump}
${privacy}
${WEBSITE[lang]}
${others}`);

  const help = de ? 'Hilfe' : 'Help';
  page(lang, 'support', `${help}: ${T[lang].brand}`, `${help} ${T[lang].brand}`, `<h1>${help}</h1>
<p>${de ? `Kontakt ohne GitHub: E-Mail-Adresse im <a href="/impressum/">Impressum</a>.` : `Contact without GitHub: the e-mail address is in the <a href="/legal/">legal notice</a>.`}</p>
${section('SUPPORT.md', de ? 'Deutsch' : 'English', [issues])}`);

  page(lang, 'legal', `${LEGAL[lang].title}: ${T[lang].brand}`, LEGAL[lang].title, legalBody(lang));
}

// ---------- every internal link and picture must exist ----------
const files = readdirSync(out, { recursive: true }).map(String);
const broken = [];
for (const f of files.filter((f) => f.endsWith('.html'))) {
  for (const [, u] of read(out, f).matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
    if (!existsSync(join(out, u.endsWith('/') ? u + 'index.html' : u))) broken.push(`${f} -> ${u}`);
  }
}
if (broken.length) fail(`broken internal links:\n  ${broken.join('\n  ')}`);

console.log(`Built ${files.filter((f) => f.endsWith('.html')).length} pages into site/out${release ? ' (release)' : ''}.`);
if (problems.length) console.warn(`WARNING: not fit to publish:\n  - ${problems.join('\n  - ')}`);
