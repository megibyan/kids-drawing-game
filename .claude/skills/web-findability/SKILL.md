---
name: web-findability
description: Use when the work is being found or recognised on the web for wakeydoodle.com: search-engine setup, titles and descriptions, structured data, favicon and site name, brand-name checks, AI-answer visibility, listings and outreach links. Not for the App Store listing (aso), page performance or accessibility (web-quality-audit), sentences (web-copywriting), press texts (press-and-pr) or video channels (yt-*, ig-*).
---

# Web findability

Checked 2026-12-28. Google's rules change: before changing anything that rests on a row below, open the cited page.

## What belongs elsewhere
| Work | Skill |
|---|---|
| Lighthouse, speed, accessibility, generic SEO checklist | `web-quality-audit` (its `references/seo.md` is older than this file; where they differ, this file holds) |
| Page concept, copy | `selling-website`, `web-copywriting` |
| App Store keywords, featuring, launch list | `aso`, `app-store-featured`, `app-launch` |
| Press mail, press kit | `press-and-pr`, `promoting-to-parents` |
| Channel and profile wording | `yt-channel-optimizer`, `ig-profile` |

## Never
- No third-party tracking, analytics or request on the site. The only counting is the site's own (`site/worker.js`, `site/count.js`, read with `site/tools/stats.mjs`; what it counts is listed on the privacy page), beside Search Console and Bing data.
- No invented proof: no ratings, reviews, awards, download counts. No ratings copied from the App Store into markup [R1].
- No "For Kids" / "For Children" in store text outside the Kids Category rules (`.claude/rules/kids-game-rules.md`).
- No legal notice, owner name or address on any page (owner's decision).
- Nothing is submitted, posted, verified or deployed without the owner's go. Accounts and DNS are the owner's.
- No bought links, link swaps, mass directory lists or seeded forum posts [R2].

## 1. Check what is live, not what is in the repository
Run before any advice; a commit is not a deploy.
```sh
u=https://wakeydoodle.com
curl -s -o /dev/null -w '%{http_code}\n' $u/no-such-page      # want 404
curl -s $u/robots.txt | head -3                               # want "User-agent", not HTML
curl -s $u/sitemap.xml | grep -c '<loc>'                      # want the number of pages the build reports
curl -s $u/ | grep -cE 'application/ld\+json'                 # want 1
curl -s $u/ | grep -E '<title>|name="description"|rel="canonical"|hreflang'
```
- Any line differs from a fresh `node site/build.mjs --local=/nonexistent --out=<scratch>`: report "live is older than the repository" first.

## 2. Structured data: exactly these
| Type | Decision | Reason |
|---|---|---|
| `WebSite` (name, alternateName, url) on `/` only | keep | sets the site name; domain level only [R3] |
| `Organization` (name, url, logo, sameAs: the two profiles) on `/` only, no address, no person | keep | documented properties, none required [R4] |
| `SoftwareApplication` / `MobileApplication` | none | the rich result needs a price and a real rating or review [R5] |
| `FAQPage` | none | rich result ended 2026-05-07 [R6] |
| `VideoObject` | none while no page's main purpose is one embedded video [R7] | |
| `BreadcrumbList` | none | the site has no hierarchy |
Do not expect markup to raise rankings or AI citations [R8]. Mark up only what a reader of the page can see [R9].

## 3. Titles, descriptions, names
- One noun phrase that says what it is (drawing game, Mal-App, …) in the title or the first visible lines of each home page. The texts live in `site/build.mjs` and `site/texts/`.
- German pages lead with "Malwunder", all others with "Wakey Doodle". `WebSite.alternateName` carries the other.
- Google has no length limit and truncates by width; do not fail a title for its character count [R10].
- Non-English text that no native speaker has read is labelled machine-made in the report.

## 4. New content pages
Default: none. A page is added only when all three hold, each checkable:
1. Search Console shows impressions for that question on the domain (a query row exists).
2. The page holds something only this developer has (a recording of the app, a measured fact, their own method), written down in the request.
3. The owner says yes to keeping it current in every language it is published in.
Never a page per keyword, and never machine-translated page sets [R11].

## 5. AI answers
- `robots.txt` allows all. Before and after any Cloudflare change, check that `OAI-SearchBot`, `Claude-SearchBot` and `bingbot` get 200 [R12][R13].
- No `llms.txt`: Google ignores it and most are never requested [R14][R15].
- Keep price, ages, devices, offline and data facts identical on site, App Store, YouTube and Instagram, as plain visible sentences.
- Question to ask the owner, only if they raise AI training: "Should model-training crawlers (GPTBot, ClaudeBot) be allowed?" Yes keeps robots.txt as is; no adds those two Disallow groups and leaves the search bots allowed.

## 6. Recognition
Before any new name, title or handle: search the name in quotes, the iTunes Search API per storefront (`https://itunes.apple.com/search?term=…&entity=software&country=de`), and report collisions with links. A knowledge panel is automatic [R16]: do not create a Wikidata or Wikipedia entry about the own app.

## 7. Listings and outreach
- Order: (1) the store page exists, (2) press kit and facts, (3) personal mails to reviewers who show a dated 2026 item, one at a time.
- Each entry is verified on the site's own page: cost, what it requires, last dated item. Paid review or badge: mark it and leave it out unless the owner asks.
- Question to ask the owner per batch: "Send these (list), with these texts?" Nothing goes out on silence.
- Ledger: what was sent, where, date, answer. Keep addresses of private people out of this public repository.

## 8. Measure (monthly)
Search Console and Bing Webmaster Tools: indexed pages, queries, impressions, countries. The site's own counter (`node site/tools/stats.mjs 30`): visits, linking hosts, the short addresses `/yt` `/ig` `/qr`, store taps. Brand query "wakey doodle" and "malwunder": is the site first? Report numbers, not impressions of progress.

## Sources
- R1 https://developers.google.com/search/docs/appearance/structured-data/review-snippet
- R2 https://developers.google.com/search/docs/essentials/spam-policies
- R3 https://developers.google.com/search/docs/appearance/site-names
- R4 https://developers.google.com/search/docs/appearance/structured-data/organization
- R5 https://developers.google.com/search/docs/appearance/structured-data/software-app
- R6 https://developers.google.com/search/updates
- R7 https://developers.google.com/search/docs/appearance/video
- R8 https://ahrefs.com/blog/schema-ai-citations/
- R9 https://developers.google.com/search/docs/appearance/structured-data/sd-policies
- R10 https://developers.google.com/search/docs/appearance/title-link
- R11 https://developers.google.com/search/docs/essentials/spam-policies (scaled content abuse)
- R12 https://developers.openai.com/api/docs/bots
- R13 https://support.claude.com/en/articles/8896518
- R14 https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
- R15 https://ahrefs.com/blog/llmstxt-study/
- R16 https://support.google.com/knowledgepanel/answer/9163198

The research behind this file, with the listing table and the name collisions: `docs/research/web-findability.md`.

Ideas borrowed (all MIT): coreyhaines31/marketingskills (fact consistency, search vs. training bots), AgriciDaniel/claude-seo (hreflang and sitemap checks, only verified facts in JSON-LD), addyosmani/web-quality-skills (no ranking promises).
