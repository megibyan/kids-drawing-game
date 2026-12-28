# Findability and recognition, wakeydoodle.com (as of 2026-12-28, measured 21:50 to 22:10 UTC)

Companion files in this folder: `web-findability-outreach.md` (full listing table), `parents-brand.md`, `skills-notes.md`, `web-findability/SKILL.md` (draft). Nothing in the repository was edited.

## 1. Verdict
1. **Deploy what is already committed.** The live site is an older build: every unknown address, `robots.txt` and `sitemap.xml` answer 200 with the home page, the new titles are missing, no structured data. Then the owner verifies the domain in Search Console and Bing Webmaster Tools.
2. **Separate the name.** Check the YouTube channel **"Wakey Doodles"** (created 2026-12-26, same idea) is not yours; in German lead with "Mal-App" because "Malwunder" is already used for children's 3D pens in Berlin; search the EU and German trademark registers by hand.
3. **Get the store page up and point everything at it**, then nominate for Apple featuring and send about ten personal mails.
4. **Small site changes:** Organization markup with the two profiles, `max-image-preview:large`, `favicon.ico` and touch icon.
Not worth doing: FAQ, app or video markup; `llms.txt`; blog or per-query pages; mass directories; paid review sites; Product Hunt; a Wikidata entry.

## 2. What a crawler sees today

### Live (measured)
```sh
curl -s -D- https://wakeydoodle.com/ ; curl -s .../de/ .../robots.txt .../sitemap.xml
curl -sIL <variant> | grep -iE '^(HTTP|location|cache-control|content-type)'
```
| Item | Live now |
|---|---|
| title | `Wakey Doodle: your child’s drawing comes to life` (old) |
| description | `Your child draws a wobbly outline. It wakes up as a soft 3D friend. For iPhone and iPad, ages 3 to 8. The Christmas world is free.` |
| canonical | `https://wakeydoodle.com/` |
| hreflang | en, de, fr, it, es, ru, zh-Hans, x-default (→ en); absolute |
| Open Graph / Twitter | type, site_name, locale, title, description, url, image 1200×630 with alt; `summary_large_image` |
| share image | `/img/share-en.png`, 98,640 bytes |
| structured data | **none** (`grep -c ld+json` = 0) |
| robots.txt, sitemap.xml, llms.txt, favicon.ico, apple-touch-icon.png | **200, home page HTML** (41,959 bytes) |
| `/nope` | **200** (soft 404) |
| `*.pages.dev` | 200 |
| bot user agents (Googlebot, bingbot, OAI-SearchBot, GPTBot, ClaudeBot, Claude-SearchBot, Perplexity, Facebook, Twitter, WhatsApp) | all 200 (spoofed agent from here; real bot IPs not tested) |

### Committed, not deployed (preview built to this folder, `preview/`)
`node site/build.mjs --local=<nonexistent> --out=<scratch>` at about 21:50 UTC (HEAD a2463b2).

| Lang | Home title | Words without JavaScript |
|---|---|---|
| en | Wakey Doodle: a drawing game where doodles come alive | 395 |
| de | Malwunder: Malen für Kinder, ohne Werbung | 383 |
| fr | Wakey Doodle : le dessin d’enfant qui prend vie | 430 |
| it | Wakey Doodle: disegno per bambini che prende vita | 408 |
| es | Wakey Doodle: dibujos de niños que cobran vida | 425 |
| ru | Wakey Doodle: рисовалка для детей, рисунок оживает | 354 |
| zh | Wakey Doodle：儿童画画游戏，画会活过来 | 1,062 characters |

Headings: one `h1` (screen-reader text), five `h2`, seven `h3` (four worlds, three parent questions). All images have descriptive alt text in each language. **The canvas is not a problem:** the text is real HTML and does not depend on it.

HEAD has since moved to 72eefbc ("the site counts its own visits; nothing is switched on yet"), which changes `build.mjs`, `robots.txt` and adds a worker. That preview does not include it.

`lang.js` sends a visitor on `/` to their browser language by script. Google says Googlebot sends no `Accept-Language` and recommends separate URLs with hreflang, which the site has ([Google](https://developers.google.com/search/docs/specialty/international/locale-adaptive-pages)). Leave it; after verification, check with URL Inspection that `/` renders as English (inferred).

## 3. Site changes, ready to apply

### A. Deploy (owner's go)
Evidence: table above; Cloudflare serves the home page for unknown paths until a top-level `404.html` exists ([docs](https://developers.cloudflare.com/pages/configuration/serving-pages/)). Risk: the deploy would also carry the new counter commit, so decide that first. Afterwards:
```sh
u=https://wakeydoodle.com; curl -s -o /dev/null -w '%{http_code}\n' $u/nope; curl -s $u/robots.txt; curl -s $u/sitemap.xml | grep -c '<loc>'; curl -s $u/ | grep -c 'ld+json'
```
Expected: 404, a text file, 21, 1.

### B. German home title (`site/build.mjs`, `HOME.de.title`)
`title: 'Malwunder: Mal-App, in der Bilder lebendig werden',` (49 characters)
Why: "App" separates it from the pens and books of the same name; "Mal-App" is what autocomplete shows (`../seo/wording.md`). This replaces the earlier pick B. "Ohne Werbung" stays visible on the page. Risk: loses "ohne Werbung" from the title. No native-speaker issue: German only, not reviewed by a second reader.

### C. Organization markup (`site/build.mjs`, replace the `WEBSITE_LD` line)
```js
const WEBSITE_LD = JSON.stringify({ '@context': 'https://schema.org', '@graph': [
  { '@type': 'WebSite', name: 'Wakey Doodle', alternateName: ['Malwunder', 'wakeydoodle.com'], url: `${ORIGIN}/` },
  { '@type': 'Organization', name: 'Wakey Doodle', alternateName: 'Malwunder', url: `${ORIGIN}/`,
    logo: `${ORIGIN}/img/icon.png`, sameAs: [YOUTUBE, INSTAGRAM] },
] });
```
`YOUTUBE` and `INSTAGRAM` are already declared above that line. No address, no person. CSP: a `type="application/ld+json"` block is data and is not executed, so `script-src 'self'` does not apply; the site already does this.
Evidence: no property is required; `sameAs` and `logo` (≥112 px; the icon is 192) are documented ([Organization](https://developers.google.com/search/docs/appearance/structured-data/organization)). Effect on a panel or ranking: **unmeasured**; schema showed no AI-citation gain in an [Ahrefs test](https://ahrefs.com/blog/schema-ai-citations/) (May 2026). Risk: "Organization" describes a brand run by one person.

### D. Large image previews (`site/build.mjs`, `page()`, next to the description meta)
`<meta name="robots" content="max-image-preview:large">`
Evidence: [robots meta doc](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag): without it Google may show the default size. Do not add to `404.html`. Risk: none found.

### E. Icons
In `site/tools/make-images.sh`, after the `icon.png` line (both commands tried here on the source icon):
```sh
sips -Z 180 "$repo/docs/images/icon.png" --out "$img/apple-touch-icon.png" >/dev/null
sips -Z 48 -s format ico "$repo/docs/images/icon.png" --out "$img/favicon.ico" >/dev/null
```
In `build.mjs`: `cpSync(join(site, 'img', 'favicon.ico'), join(out, 'favicon.ico'));` after the asset copies, and in the head `<link rel="apple-touch-icon" href="/img/apple-touch-icon.png">`.
The current 192 px PNG already meets Google's rule (square, >48 px, [doc](https://developers.google.com/search/docs/appearance/favicon-in-search)). This is for clients that ask for `/favicon.ico` or a touch icon (inferred). Low value.

### F. One more parent question (optional; owner confirms the fact first)
Parents who search "bring my child's drawing to life" mostly want to animate a photo of paper (`../seo/wording.md`). A fourth `faq` entry says what this is. It goes in `HOME.en.faq`, `HOME.de.faq` and `faq` in each `site/texts/<code>.json`; the build requires all seven and `texts/en.reference.json` must get it too. **fr, it, es, ru, zh are machine-made and unreviewed.**

| Lang | Question | Answer |
|---|---|---|
| en | Can it bring a drawing on paper to life? | No. Your child draws right on the iPhone or iPad, and that drawing wakes up. |
| de | Wird auch ein Bild auf Papier lebendig? | Nein. Dein Kind malt direkt auf iPhone oder iPad, und dieses Bild wacht auf. |
| fr | Et un dessin fait sur papier, il prend vie ? | Non. Votre enfant dessine directement sur l’iPhone ou l’iPad, et c’est ce dessin-là qui se réveille. |
| it | Prende vita anche un disegno su carta? | No. Il tuo bimbo disegna direttamente su iPhone o iPad, ed è quel disegno che si sveglia. |
| es | ¿Cobra vida un dibujo hecho en papel? | No. Tu peque dibuja directamente en el iPhone o iPad, y ese dibujo es el que despierta. |
| ru | А рисунок на бумаге оживёт? | Нет. Ребёнок рисует прямо на iPhone или iPad, и оживает именно этот рисунок. |
| zh | 画在纸上的画也能活过来吗？ | 不能。孩子直接在 iPhone 或 iPad 上画，活过来的就是这幅画。 |

`PRIVACY.md` says a taken or picked photo can be put on a drawn thing, so the answer must not be read as "no photos at all".

### G. Owner's dashboard or release steps
| Step | Why |
|---|---|
| Cloudflare redirect rule `www` → apex (301) | `www` answers 200 as a copy; canonical covers it, so low value |
| At release, set `appStoreUrl` and `appStoreId` in the local file | Smart App Banner is already built. `app-id` is required; the banner does not show where the app is unavailable ([Apple](https://developer.apple.com/documentation/webkit/promoting-apps-with-smart-app-banners)). Do not set it before the app is live (inferred for pre-orders) |

### Deliberately not adding
| Item | Reason |
|---|---|
| `SoftwareApplication` / `MobileApplication` | rich result needs `name`, `offers.price` and a rating or review ([doc](https://developers.google.com/search/docs/appearance/structured-data/software-app)); [ratings from other sites may not be aggregated](https://developers.google.com/search/docs/appearance/structured-data/review-snippet), so App Store stars cannot be copied |
| `FAQPage` | rich result stopped 2026-05-07 ([updates](https://developers.google.com/search/updates), [SEJ](https://www.searchenginejournal.com/google-drops-faq-rich-results-from-search/574429/)) |
| `VideoObject` | needs a [watch page](https://developers.google.com/search/docs/appearance/video); the site embeds no video |
| `BreadcrumbList` | flat site; desktop only |
| Image sitemap, renamed files | images are plain `<img>` with alt in the HTML ([Google Images](https://developers.google.com/search/docs/appearance/google-images)) |
| Long-lived cache for `?v=` files | no ranking effect |

## 4. What parents search
Phrase tables per language are in `../seo/wording.md` (autocomplete, no volumes). Added here:

| Parents ask | Evidence | Confidence |
|---|---|---|
| What can my toddler do on the tablet on a long train ride or flight, free or without ads? | [urbia](https://www.urbia.de/forum/3-kleinkind/5251731-apps-fuer-kleinkinder), Mumsnet thread titles | medium |
| Is it all right for small children to use tablet apps, and how long? | [urbia](https://www.urbia.de/forum/3-kleinkind/5205984-duerfen-eure-kinder-mit-handy-tablet-spielen) | medium |
| Drawing app for kids, no ads; best one according to Reddit | autocomplete 2026-12-28 | high that typed |
| Is it a drawing app or games? Offline? Ads? Saved? Age? | a comparable app's [FAQ](https://www.maddiedraw.com/drawing-app-for-kids) | low (vendor's choice) |

Page one for every head query (en, de, fr, it, es, ru, zh) is App Store listings, large brands and media, in a US-only search tool. Small one-product pages did appear for long German queries, with unknown traffic.

**Extra pages: no.** The home page and help already answer ads, offline, purchases, data and age. A `/parents/` page was considered (see `parents-brand.md`): it would help visitors but add seven-language upkeep for no expected ranking. Revisit when Search Console shows impressions for a question. Google's [spam policies](https://developers.google.com/search/docs/essentials/spam-policies) name per-query and scaled pages; [helpful content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) warns against pages made for search visits.

**How long:** hours to months ([starter guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide)); 1.74% of new pages reach the top 10 within a year ([Ahrefs](https://ahrefs.com/blog/how-long-does-it-take-to-rank/)). Expect brand searches only for months.

## 5. Brand collisions

| Name | What | Evidence | Weight |
|---|---|---|---|
| **Wakey Doodles** | [YouTube](https://www.youtube.com/@wakeydoodles), joined 2026-12-26, 1 subscriber, 6 videos, 247 views; "Easy drawings that come alive!" | re-fetched by me | high relevance, tiny. **Owner: is it yours?** `build.mjs` names only `@wakeydoodleapp` |
| Wakey Doodle | [YouTube @wakeydoodle](https://www.youtube.com/@wakeydoodle), 2022, 1 video | re-fetched | low; handle taken |
| **Malwunder, Berlin** | [Facebook](https://www.facebook.com/malwunder): children's 3D-effect pens | re-fetched; page's own text, single source | high in DE |
| Malwunder | colouring-book pen names; [a Swiss painting studio](https://www.malwunder.ch/) | search summaries / fetch | medium |
| Apps | no app with any variant in iTunes Search, 12 storefronts | measured | |
| Trademarks | USPTO exact phrase: 0 hits. **EUIPO TMview blocked, DPMA not searched** | | unknown for EU/DE |

Strength: English medium, German medium-high (DE, CH), fr/it/es low, ru/zh low on what was seen.
Do: keep "drawing game"/"Mal-App" beside the name in titles, profile names and store text; singular "Wakey Doodle"; one handle. **Owner:** search TMview, DPMAregister, Swissreg for both names, classes 9, 16, 28, 41; if the pen brand is active, ask a trademark lawyer (not legal advice). Save dated screenshots of the plural channel.

**Looking established:**
| Signal | State |
|---|---|
| Site name | `WebSite` markup committed, not live. One per domain ([doc](https://developers.google.com/search/docs/appearance/site-names)), so German results may show "Wakey Doodle" while titles start "Malwunder" |
| Profiles linked both ways | site links both. YouTube (name "Wakey Doodle: Drawing Game") mentions wakeydoodle.com; Instagram (name "Wakey Doodle \| drawing game", 0 posts): bio link not visible logged out, owner checks |
| Store | en name "Wakey Doodle: Drawing Games" (`docs/store/listing.json`): consistent. Set marketing and support URL to the site |
| Sitelinks | automatic; nothing to mark up |
| Knowledge panel | [automatic](https://support.google.com/knowledgepanel/answer/9163198); not realistic without independent coverage (inferred). No self-made Wikidata item |

## 6. Listings and outreach
30+ candidates with status are in `web-findability-outreach.md`. "Link" was mostly checked on store links, not on links to a developer site: **treat link value as unverified**; the point is readers.

| Rank | Where | Audience | Cost | Needs | Dated activity |
|---|---|---|---|---|---|
| 1 | Apple featuring nomination | App Store | free | release date, ≥2 weeks' notice | undated page |
| 2 | 9to5Mac Indie App Spotlight | iOS users (en) | free | live link, codes, clip | 2026-12-26 |
| 3 | Appysmarts | parents (en) | free evaluation | form, codes | 2026-12-09 or 09-12 (format ambiguous) |
| 4 | appgefahren.de, plus iphone-ticker, Apfelpage | iOS users (de) | free | mail, codes | 2026-12-20 |
| 5 | Swipe Indie Apps Showcase | iPhone users (en) | free | form | 2026-12-23 |
| 6 | TOMMI, Kita category | German educators, libraries | no fee seen | ~20 codes, released within a year | 2026-12-07 |
| 7 | Good Play Guide, free tier | UK parents | free tier; **terms mention samples and invoicing** | written confirmation first | 2026-03-10 |
| 8 | Maestro Roberto | Italian teachers | free (no policy) | mail | 2026-12-28 |
| 9 | Mamamò | Italian parents | free, no promise | mail | site 2026-11; newest app review 2024-05 |
| 10 | Indie App Catalog / indie-apps.com | indie fans | free | store link | 2026-11 (second) |

Also worth one mail: sspai (zh, (address on their contact page)), Applesfera (es, (address on their contact page)), Spieleratgeber NRW (de), igen.fr / iPhon.fr (fr).

**Steps**
1. App Store Connect → Featuring → Nominations → + → App Launch ([Apple](https://developer.apple.com/app-store/getting-featured/)).
2. Mail (address on their contact page), subject "Indie App Spotlight: …", store link, three lines, video, codes ([guide](https://9to5mac.com/guides/indie-app-spotlight/)).
3. https://www.appysmarts.com/suggest.php: name, mail, description ≤400 characters, tick "free evaluation".
4. German mail to (address on their contact page); same facts to iphone-ticker.de/kontakt and (address on their contact page).
5. https://forms.gle/tmaj68CVjYQt68tp8 (from [TapSmart's page](https://swipemag.app/indie-apps-showcase-10-hidden-app-store-gems-for-december-2026/)).
6. Diary June 2027: https://tommi.kids/kindersoftwarepreis/teilnehmen/publisher/ (deadline was reported as 24 August).
7. Mail (address on their contact page) asking whether the free submission costs nothing; only then [the form](https://fundamentallychildren.com/product-submissions-form).
8. Italian mail to (address on their contact page), framed as a classroom activity.
9. Italian mail to (address on their contact page).
10. https://indieappcatalog.com/app/submit and https://indie-apps.com/submit (website link is nofollow; do not add their badge for a followed one).

**An agent can prepare:** press kit (facts, 2-sentence pitch in en/de/it, icon, screenshots, 30 s clip from existing promo renders), the mail drafts, form texts, a ledger. **Only the owner:** send, submit, create accounts, generate promo codes, nominate.
**Paid, leave out:** Screenwise ($195), Educational App Store (fee), Good Play Guide paid tiers (from £495), AppsMamma/Appiod network ($25–349, single source), Indie App Santa ($199+).
**Disconfirming:** Google counts low-quality directory links as link spam; launch platforms mostly help products with an audience (weak sources).

## 7. Other search surfaces and technical health

| Surface | Finding | Action |
|---|---|---|
| Bing (also Yahoo; DuckDuckGo largely) | Ecosia and Qwant are moving to their own index, [Staan](https://blog.ecosia.org/launching-our-european-search-index/) | Bing Webmaster Tools "import from Search Console". IndexNow is optional: skip on 21 pages |
| App Store search | Apple names title, subtitle, keywords, category, downloads, ratings ([Apple](https://developer.apple.com/app-store/search/)); **links are not named** | the site helps people and Google, not store rank (vendor blogs agree, one dissents). Store work: `aso` |
| YouTube | relevance, engagement, quality ([help](https://support.google.com/youtube/answer/16090438), via search summary) | searched words in title and first lines; `yt-*` skills |
| Instagram | name, handle, bio, captions are matched ([Instagram, 2021](https://about.instagram.com/blog/announcements/break-down-how-instagram-search-works/)); public professional posts indexable since 2025-07 (secondary) | professional account, public; `ig-*` skills |
| AI answers | Google: indexed and snippet-eligible is enough; no `llms.txt` or special markup; include the site in "Search generative AI features" in Search Console ([guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)). OpenAI: allow [`OAI-SearchBot`](https://developers.openai.com/api/docs/bots). Anthropic: [`Claude-SearchBot`](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler) | committed `robots.txt` allows all. Check Cloudflare's AI bot settings (sources conflict on 2026 defaults) |
| `llms.txt` | 28% of 137,210 sampled domains have one; 97% of those got no request in May 2026 ([Ahrefs](https://ahrefs.com/blog/llmstxt-study/)) | skip |
| Mentions | brand mentions, above all on YouTube, correlate with AI visibility (Ahrefs, correlation only, search summary) | outreach and clips, not markup |

### Technical health (live, brotli)
| File | Bytes sent | Cache-Control |
|---|---|---|
| HTML `/` | 5,916 | max-age=0 |
| style.css + chrome.css | 7,171 + 4,045 | 14400 |
| boot, lang, scenes, stage, doodle .js | 315 + 1,293 + 3,603 + 15,645 + 1,790 | 14400 |
| creature.js (three.js; 925,584 raw) | 268,404, loaded by `import()` | 14400 |
| font | 143,356 | 14400 (committed: 1 year) |
| hero 1280 / 2560 | 51,056 / 122,614 | 14400 |
| four world pictures (640) | 204,058 together, lazy | 14400 |

TTFB 75–145 ms from Germany. Redirects: http→https 301 (both hosts); `/de`, `/support`, `/index.html` 308 to the slash or root; `www` 200 (no redirect); missing page 200. No HSTS header seen.
**Core Web Vitals:** they are a ranking input, not a heavy one ([Google](https://developers.google.com/search/docs/appearance/page-experience)). Field data exists only for sites with enough visitors ([CrUX](https://developer.chrome.com/docs/crux/methodology/)), so a new site likely has none. Risk is INP/main-thread time on old phones when three.js parses; the code already defers it, splits the work across frames and shows a still. LCP element is probably the hero still or the big word (not measured). Remedy only if Search Console later reports it: trim the three.js imports, delay `load()` to first touch.

## 8. Skills
**Already covered:** `web-quality-audit` (generic crawl, titles, sitemap checklist), `web-copywriting` (copy), `aso` (store), `app-launch`, `app-store-featured`, `press-and-pr`, `promoting-to-parents` (outreach and channel plan), `yt-channel-optimizer`, `ig-profile` (profile search words). `selling-website` has no search content. **Gap:** live-versus-committed check, which markup to use, site name, brand collisions, when not to add pages, AI crawlers, free listings, measurement.

| Candidate (MIT) | Stars / last commit | Why not adopted |
|---|---|---|
| [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) | 69,066 / 2026-12-22 | wrong schema fields, stale FAQ and press advice, SaaS focus |
| [AgriciDaniel/claude-seo](https://github.com/AgriciDaniel/claude-seo) | 37,161 / 2026-12-24 | heavy runtime, hooks, paid APIs, unsupported GEO statistics |
| [addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills) | 3,376 / 2026-08-24 | already in the project as `web-quality-audit` |

**Pick: a small project skill.** Draft: `.claude/skills/web-findability/SKILL.md`.
Found in the existing reference files (not changed): `web-quality-audit/references/seo.md` has paginated-canonical advice (l.75–76), `changefreq`/`priority` (l.87–94) and an invented-rating example (l.174); `STRUCTURED-DATA.md` l.91–97 shows FAQPage without saying it was retired. Line numbers from a sub-review, not re-checked.

## 9. Confidence, references, not verified
| Claim | Confidence |
|---|---|
| Live site is stale; soft 404 | high, measured |
| App markup gives no rich result; FAQ retired; llms.txt ignored by Google | high, primary |
| "Wakey Doodles" and Berlin "Malwunder" exist | high that the pages exist; scale and legal rights unverified |
| Organization markup helps recognition | low |
| Brand searches rank first once indexed | medium |
| Outreach yields anything | low; no data for kids apps |
| Store rank ignores website links | medium |

References are inline; all retrieved 2026-12-28. Source dates where known: Google review-snippet doc updated 2026-09-08; Ahrefs llms.txt study 2026-06-15; Cloudflare serving-pages 2026-11-30; FAQ removal 2026-05 to 06.

**Not verified**
- Whether anything is indexed; search volumes; real result pages per country; "people also ask"; Reddit, eltern.de.
- EU, German, Swiss trademarks; who owns the plural channel.
- Core Web Vitals, rendering, favicon or share preview in a real client (no browser used).
- Instagram bio link; Cloudflare dashboard settings; Smart App Banner behaviour for pre-orders.
- Apple press, Baidu, Yandex indexing; native quality of fr, it, es, ru, zh text.
- Google's updates page was read only to about half of its length, so another retirement could be missed.
- Outreach link attributes to a developer website.
