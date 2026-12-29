# A website page is not one file, and a test is not a visitor's hand

Four faults on wakeydoodle.com on 2026-12-28 that every check of mine had passed. Each rule names what the check missed.

**Rules**
- **A changed file gets a new address.** `site/build.mjs` writes every stylesheet and script with a fingerprint of its content
  in its name (`/style.2b91b4c3.css`; `stage.js` names its modules the same way), so such a file may be kept for a year. The domain lets browsers keep such files for four hours while
  pages are always fresh; a new page with an old stylesheet showed the YouTube and Instagram marks as two big black shapes.
  A drawing that must not break carries its own colours and size as attributes; the stylesheet only refines them.
- **Settle from where a gesture began, not from where its momentum left the page.** A trackpad swipe is a stream of wheel events
  that fades over about a second. `scenes.js` picked the next stop from the position after the momentum, so a swipe that passed a
  scene by a few pixels was sent on to the following one ("it constantly auto-scrolls from there"). Time wheel events by
  `e.timeStamp`. Test with a decaying stream of about 60 events 16 ms apart, from above and from below; single notches prove nothing.
- **Measure what the type needs; do not guess it per screen.** The front word stood a fixed number of pixels above the bottom of
  an upright screen. Type that grows with the width ran through it on an upright tablet, and one more line of small print did the
  same on phones in three languages. `layout()` in `stage.js` now sets that room from the copy's measured top. Upright sizes are
  held by the height as well as the width. Check upright tablets (768x1024, 820x1180), not only phones.
- **The page grows after the first scroll.** Once a creature comes along the tour gets its length, so a link from the top to a
  later scene is aimed at where the scene was and stops short. `tabs.js` looks again when the travelling has stopped. A scene that
  stays put while the next slides over it cannot be a link's target either: it is "already here"; "#top" names no element on purpose.
- **A robots rule is a prefix.** `Disallow: /e` would have shut search engines out of all of `/es/`; the counter's address is `/e$`.
- **Cloudflare does not apply `_headers` or `_redirects` to what a worker returns** (its documents; not yet seen on the live site).
  `_routes.json` keeps the worker to the pages, and `build.mjs` hands it the `_headers` rules from the same list.

- **Chromium is not Safari.** Walk the site in WebKit as well (Playwright's WebKit with a matching `playwright-core`; on
  2026-12-29 the last sheet ran 3 to 9 px over in four languages and the Russian rules sheet 89 px, with Chromium showing 0
  for the first). Sheets are measured per language, at 360x640 and 375x667 too, before and after the creature has arrived:
  its room changes a sheet's height. A screenshot taken through WebKit adds a style element of the tool's own, which the
  page's policy refuses: that console error belongs to the test.
- **A corner, a hint or a ring that lies on the page is checked against what is under it.** The marker hint crossed its own
  line of text on 17 of 18 upright sizes; the turn effect's folded corner hides while writing lies under it; a focus ring
  stays after the hand moved from keys to a finger unless the page notes how it was last touched.
- **Signing a domain is two steps with a pause between them.** DNSSEC was switched on at the DNS host and the DS record
  entered at the registrar minutes later: some resolvers answered with failures for about two minutes. Let the signed zone
  be served for a while first. To move name servers later, take the DS record out first and wait.

**Why:** all four were found by the owner or by looking at a size nobody had opened, after "42 page views without errors".
Chromium on a Mac with synthetic notches is one hand on one screen with an empty cache.
