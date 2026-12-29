# Website: wakeydoodle.com

The marketing site in the app’s seven languages (en, de, fr, it, es, ru, zh): home, privacy and help in each. No cookies, no third-party analytics, no embeds, nothing loaded from another host. The site counts visits itself (see “Counting”).
The home page runs scripts, all served from this site. What is drawn stays in the browser. The only thing stored is the language chosen in the menu (`localStorage`, key `lang`). The other pages run `lang.js` and `count.js`.
Without scripts, without WebGL or with reduced motion the home page is a plain page with a still of the dinosaur.

| Script | What it does |
|---|---|
| `lang.js` | in the head of every page: lets go of focus after a pointer click in header and footer; on `/` only, goes to the stored language, else the browser’s first match (English otherwise); closes and remembers the language menu. Without scripts `/` is English |
| `boot.js` | in the head: hides the still where the first screen can be drawn on, so it does not flash |
| `stage.js` | the paper, the line, the creature, and its walk down the page (one canvas; no pointer tracking) |
| `scenes.js` | every scene a full-screen sheet: one gesture, one change of scene (wheel, finger, keys, links, the six-point tour); it sends the counter the scenes reached |
| `fx.js`, `fx-tear.js`, `fx-turn.js`, `fx-draw.js`, `fx-slide.js` | how one sheet gives way to the next: one effect per load of the page, picked at random and not remembered; only its file is fetched; a cross-fade with less motion asked for; `?fx=` with `tear`, `turn`, `draw`, `slide` or `none` shows a chosen one |
| `count.js` | on every page: tells the counter what only the browser knows (see “Counting”) |
| `doodle.js` | the six creatures that draw themselves (random, never the same twice in a row). Look at a new one awake, at both sizes, before adding it |
| `creature.js` (built) | the game's own line-to-creature code with three.js |

## Build

```
(cd prototype && npm install)   # once: esbuild and three.js, for the creature file
node site/build.mjs             # preview, into site/out (not in git)
node site/build.mjs --release   # for publishing
python3 -I -m http.server 8000 --bind 127.0.0.1 --directory site/out   # look at it
```

The pages use addresses from the root (`/privacy/`), so look at them through a server, not as files.
`--local=FILE` reads another local file and `--out=DIR` writes elsewhere: to try a state without touching the real one.
`--no-events` leaves out `count.js`, its permission in the pages’ policy and its sentence on the privacy pages.

The build needs Node, and esbuild and three.js from `prototype/node_modules`; without them it stops with a message.
It bundles `creature/wake.js` with the game's own line-to-creature code from `prototype/` into `out/creature.js`.
**Anyone can read that file** (the owner accepted this on 2026-12-28). It is minified and its comments are removed, also those in the shaders.
A change to the game's creature code reaches the website with the next build; draw on the first screen after one.

## Languages

| Code | Address | Texts |
|---|---|---|
| en, de | `/`, `/de/` (privacy `/privacy/`, `/de/datenschutz/`; help `/support/`, `/de/hilfe/`) | objects in `build.mjs`, `PRIVACY.md`, `SUPPORT.md` |
| fr, it, es, ru, zh | `/<code>/`, `/<code>/privacy/`, `/<code>/support/` | `texts/<code>.json` (home and help), the short section of `PRIVACY.md` |

The build stops if a key that the English pages have is missing or empty in any language. `texts/en.reference.json` shows the shape; `texts/REVIEW.md` lists what a native speaker should read (nobody has).
The shipped font has no Cyrillic and no Chinese: `ru` and `zh` are set in the system’s faces (`chrome.css`), so they differ from one device to another.

The help and privacy pages are one system: a band, then sections closed until asked for (on the privacy pages each has an address, `/privacy/#children`; the names are `SECTIONS` in `build.mjs`, and the build stops if their number and the text’s differ). Below 38em the header’s page links move into the language list. The help page groups its questions under topic titles. A new question needs a place in `HELP_TOPICS` in `build.mjs`, or the build stops. Links to one answer: `/support/#q1` … `#q16`, `#delete1` … `#delete4`.

Each language shows Apple’s badge in that language, unmodified, as fetched from Apple’s marketing tools on 2026-12-29 (`store()` in `build.mjs`, `vendor/badge-<code>.svg`; Spanish is Apple’s artwork for Spain). A language without a file of its own falls back to the English badge.

## For search engines

The build writes `sitemap.xml`, `robots.txt` (shuts out `/go/` and `/e$`), `404.html` and `_headers`, and structured data (`WebSite`) into `/`.
`site/lastmod.json` (in git) holds a fingerprint and a day per page, for the sitemap's `lastmod`: a release build from the owner's own local file moves the day when a page's words change. Commit it with the change.

## Counting

No third party, no cookie, no identifier, no stored IP address or User-Agent. Data points go to Cloudflare Workers Analytics Engine (kept three months).
**Not yet run on Cloudflare**: everything here is tested on the Mac with a made-up counter only.

| Part | What it does |
|---|---|
| `worker.js` → `out/_worker.js` | counts page views, `/yt` `/ig` `/qr` (profile bios and printed codes; all lead to `/`) and taps through `/go/appstore` (the badge and its QR code point there). Takes `count.js`’s messages at `POST /e`. The data layout is at the top of the file |
| `count.js` | says `drew`, `scene`, `fx`, `social`, `lang`. Social and language taps it sees itself; the rest of the site says the others with `document.dispatchEvent(new CustomEvent('wd:count', { detail: { name, value } }))`. The allowed values are `EVENTS` in `build.mjs` |
| `_routes.json` | the worker runs for the pages, `/go/*`, `/yt`, `/ig`, `/qr`, `/e`; all else is a plain file |
| `tools/stats.mjs` | prints the numbers: `node site/tools/stats.mjs 30` |

Not counted: Global Privacy Control, Do Not Track, prefetches, robots, `HEAD`, any host but `wakeydoodle.com` (so no `*.pages.dev` preview).
iPads that present themselves as Macs are counted as computers.

Once, in the Cloudflare dashboard (the account’s owner): the Pages project → Settings → Bindings → add **Analytics Engine**, variable `STATS`, a dataset name; then upload again. Without the binding the site works and nothing is counted.

`stats.mjs` takes these from the environment only; put none of them in a file here: `CF_ACCOUNT_ID`, `CF_AE_DATASET` (the dataset name), `CF_API_TOKEN` (permission “Account Analytics: Read”).

Tests: `node --test site/worker.test.mjs site/tools/stats.test.mjs site/menu.test.mjs`.

**Daily request limit.** Every page view runs the worker. Cloudflare's free plan allows 100,000 worker requests a day, shared by Pages Functions and Workers on the account and reset at midnight UTC; static files are free and unlimited (https://developers.cloudflare.com/pages/functions/pricing/). When the limit is used up, "fail open" means the static files are still served and "fail closed" means an error page is returned instead (https://developers.cloudflare.com/pages/functions/routing/). Anyone can use the limit up, for example by calling `/e`. Before the first upload the account's owner sets **Workers & Pages → the Pages project → Settings → Runtime → Fail open / closed** to **Fail open**. (Read 2026-12-28; the page names no default.)

## The two store states

With an address, the badge and its QR code lead to `/go/appstore`, which the worker forwards (a plain local server answers 404 there).

| `appStoreUrl` | Release build | Preview |
|---|---|---|
| empty | "Coming to the App Store" / "Bald im App Store", no badge | Apple's badge with a placeholder note (on narrow screens the note is only at the foot of the page) |
| set | Apple's badge links to it, with its QR code beside it on wide screens | the same |

`appStoreId` (digits, optional) adds Apple's banner for iPhone visitors (`apple-itunes-app`).

## What is where

| File | What it is | Needs |
|---|---|---|
| `img/hero/still-1280.webp`, `still-2560.webp` | the dinosaur for the first screen without the live one, and for the share pictures | |
| `img/share-<code>.png` | the 1200×630 pictures of the head tags, one per language (`share-en.png` stands in for a missing one) | |
| `img/worlds/`, `img/icon.png` | the four worlds in four widths, the icon | |
| `chrome.css` | the language menu, type for ru and zh, long first-screen words, the reading pages | |
| `texts/` | the five other languages | |
| `vendor/` | Apple's App Store badges, one per language (unmodified) | |
| `fonts/` | Bricolage Grotesque (OFL), cut down to Latin, packed as WOFF2 | |
| `tools/hero-render.mjs` | renders the still from the game | a copy of `prototype/`, Chrome |
| `tools/make-images.sh` | makes `img/hero`, `img/worlds` and the icon from the renders | `cwebp` |
| `tools/share.mjs` | photographs the share pictures from a served build (all seven, or the codes given) | Chrome; system faces for ru and zh |
| `qr.mjs` | the QR encoder of the build (byte mode, level M, versions 1 to 10) | |
| `tools/check-qr.sh` | run after a build: decodes every QR code on the home pages and compares it with its link | Chrome, Xcode |

Making the pictures again, from the repository's root:

```
cp -R prototype /tmp/proto && cp site/tools/hero-render.mjs /tmp/proto/
(cd /tmp/proto && node hero-render.mjs /tmp/hero)
sh site/tools/make-images.sh /tmp/hero          # the worlds come from prototype/out/site-study-2026-12-28/store (ipad-2…5.png)
```

The world pictures and the hero renders are not in git; only the web-sized files are (about 2 MB).

Colours are the tokens at the top of `style.css` (`--field`, `--ink`, `--paper`, `--soft`, `--mist`, `--pop`). Scripts read them, the build writes the marker cursor and the theme colour from them; after a change run `tools/share.mjs` again. The creatures' body colours are in `doodle.js` and `stage.js`.

The head tags' absolute addresses use `ORIGIN` in `build.mjs` (`https://wakeydoodle.com`). The share pictures are photographs of the built page:
after a change to the first screen, build, serve, run `tools/share.mjs`, build again.

`FILMS_UP` near the top of the pages part of `build.mjs` is `false` until the first film is public on YouTube and Instagram. While it is `false`, no text promises films; set it to `true` with the first upload, build and publish again.

Looked at on the Mac in headless Chrome only (390, 1440 and 3840 wide). Safari, an iPhone and an iPad have not been tried.

## The local file

```
cp site/impressum.example.json site/impressum.local.json
```

The file keeps its old name so that an existing one goes on working. It is ignored by git and must stay so.

| Key | Meaning |
|---|---|
| `host` | hosting provider, named in the privacy pages (required) |
| `appStoreUrl` | the public store page; may stay empty |
| `appStoreId` | the app's number in the store; may stay empty |

The site has no legal notice (the owner's decision, 2026-12-28; no lawyer has looked at it, and § 5 DDG asks a commercial site for one). Nothing else in the file is printed. If an older file still holds a name or an address, every build ends by checking that the name, street, postcode and city occur in no written file (it names the file and the field, never the value).

## What `--release` checks

It stops with exit code 1, writes nothing and removes `site/out` if: the local file is missing or not valid JSON; `host` is empty; a value is the example value or looks like a placeholder; `appStoreUrl` is not an `https://apps.apple.com/` address; `appStoreId` is not a number. It does not check that the values are true. Without `--release` the same points are warnings.

## Still a placeholder

- **App Store link** (`appStoreUrl`): see "The two store states".
- **Host name** (`host`, shown as `__HOST__`): hosting is not chosen.

## E-mail addresses on Cloudflare

Every page body stands between `<!--email_off-->` and `<!--/email_off-->`. Without them Cloudflare replaces each address with a script, which the pages' `Content-Security-Policy` blocks, so visitors read "[email protected]". After an upload, look at the privacy and help pages.

## Where the texts come from

The English and German privacy and help pages are made from `PRIVACY.md` and `SUPPORT.md` at build time; the other five privacy pages from their short section of `PRIVACY.md` with one line leading to the English policy, their help pages from `texts/`. Their text is taken as it is, one `## ` section per language; the build stops if a section is missing or holds a relative link. The section "This website" on the privacy pages and the home page text are in `build.mjs`; the drawing sheet's sentences are there too. The YouTube and Instagram addresses are in `build.mjs`.

Deployment, the hosting account and the domain settings are the owner's decisions. Nothing here deploys.
