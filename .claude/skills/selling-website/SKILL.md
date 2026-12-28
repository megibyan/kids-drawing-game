---
name: selling-website
description: Use for any work on the game's website in `site/` (wakeydoodle.com) - concept, design, copy, motion, 3D, build, review, publishing. Holds the owner's bar, the page's structure, the one action, Apple's badge rules, the limits, and which `web-*` skill does what. Not for the game itself, the App Store listing (use aso) or social posts (use promoting-to-parents).
---

# The website that sells Wakey Doodle

Researched 2026-12-28; sources at the end. The owner rejected two versions that day. Read this before touching `site/`.

## The owner's bar, in the owner's words

- "make it … impressive, immersive, 3d, shiny, tidy … perfect", "4k nice and sexy designs only"
- "it should be our selling machine … a real monster website"
- "it's for ppl not robots, and it's not from 1980s, it needs to be fucking cool"
- "it should be cool, but simple, esthetic at the same time"
- "imagine it's there already" (the App Store page) and "the site can do whatever, it doesn't have to reuse the game engine, it should sell!"

What failed, so it is not built again: screenshots inside drawn phone frames, gradient spotlights and reflections, the system font, tidy fact tables ("Offline: Works without the internet."), a page where nothing happens, a button that leads to an empty channel.

## One idea, shown

The page has ONE idea: **a child's wobbly line becomes somebody alive.** The first screen shows that happening or lets the visitor do it. Everything else is quiet: lots of air, one typeface family, a tight palette, no decoration that is not the idea. Before adding an element, name what it would cost to leave it out; if nothing, leave it out.

## The order of work

1. Concept: two or three directions as pictures of a real first screen (built, not described). The owner picks. Never build a full page on an unpicked direction.
2. Build the picked direction with `web-art-direction` as the one art director (not `frontend-design` beside it).
3. Judge with `web-design-jury` from screenshots at 390, 1440 and 3840 wide; fix; stop when no finding is above "minor", or after three rounds. Its scores run about one point under real award juries: do not chase 8.
4. Audit with `web-quality-audit`; the first screen's main content must show within 2.5 s on a throttled phone.
5. Publish: the owner sees every film before it is public (`review-before-upload` in memory). Upload as described in `site/README.md`.

## The page

One action everywhere: **Download on the App Store.** Sections, each with a selling job and a feeling:

| # | Section | Sells | The parent feels |
|---|---|---|---|
| 1 | Line becomes creature; headline; badge; "Christmas world free"; QR on desktop | the product | "that could be my kid's" |
| 2 | Three drawings, before and after, odd ones kept | it keeps the child's shape | a laugh, then tenderness |
| 3 | Four worlds, one sentence and one picture each | range | "they'd love the dinosaurs" |
| 4 | What you pay: free world, the real prices, no subscription | no trap | relief |
| 5 | Your kid, your rules: no ads, offline, tasks can be off | objections | trust |
| 6 | A short note from the maker | a real person, in place of ratings | warmth |
| 7 | Four or five questions, then the badge again | the close | "why not try it" |

Until the store address exists (`appStoreUrl` in `site/impressum.local.json`), the same button states honestly what it does: with an App Store pre-order it is Apple's "Pre-order" badge; without, "Coming to the App Store". No e-mail list: the site collects nothing.

## Voice

Written for a parent, by a person. Short, concrete, a little funny: "Three legs? Still alive." A sentence that could stand in a specification ("big buttons, simple taps and drags") is rewritten as a moment at home. `web-copywriting` gives the method; `promoting-to-parents` wins wherever they differ.

## Pictures and 3D

- Only the game's present look. The pictures in `docs/store/` and `docs/images/` from before 2026-12-27 show an older, blob-shaped style: not on the site.
- The engine renders what the site needs without engine code on the site: full scenes with and without the creature plus a mask (`PART=frames` of `prototype/store/make.sh`), transparent creatures up to 4096 px and turntables (scripts kept from the study in `prototype/out/site-study-2026-12-28/scripts/`; move them into `site/tools/` when first used).
- Real-time 3D (`web-threejs`) earns its place only where the visitor changes what is seen. It always has a still that shows first and stays if WebGL fails.
- Shipping the game's own line-to-creature code to the browser makes it readable by anyone. **The owner decides that, each time it is proposed**: ask "May the website carry the game's creature code, readable by competitors, so that a visitor's own line becomes a real creature?"

## Limits that hold whatever the design

- Self-hosted only: libraries, fonts, films and pictures come from wakeydoodle.com. No cookies, no analytics, no embeds, no request to another host. The privacy text promises this, and it is part of what sells.
- Libraries are allowed on the site without asking (owner, 2026-12-28): GSAP with all plugins (free standard licence), three.js (MIT), Lenis (MIT), fonts under OFL. Record each in `THIRD-PARTY-NOTICES.md` with version and licence.
- No simulated Apple device, no reflection or shadow added to a device picture, nothing coming out of a device screen (Apple's marketing guidelines). The design needs no phone frame.
- The badge: Apple's official localised artwork, self-hosted, at least 40 px high, clear space a quarter of its height, once per layout, never recoloured, tilted or animated, with the trademark credit line in the footer. iPhone visitors also get `<meta name="apple-itunes-app" content="app-id=…">`.
- No invented proof: no stars, awards, seals, numbers or quotes that do not exist (UWG Annex nos. 2, 4, 23c). The site speaks to parents, never urges children (UWG Annex no. 28). "Practises counting" is fine; "makes your child smarter" is not.
- Motion never takes the scroll away from the visitor (measured: scroll-jacking disorients most test participants). `prefers-reduced-motion` gets a finished still and no scrubbing. Sound only after a tap, with a visible off switch. Any film has a pause control.
- The rules of `.claude/rules/kids-game-rules.md` on urgency and lures hold for the site too.
- A child's real drawing or voice appears only with a parent's written consent, without name or face.

## Which skill for what

| Work | Skill |
|---|---|
| Look, type, colour, composition | `web-art-direction` |
| Timed and scroll-linked motion | `web-gsap`; smooth scrolling only if a pinned scene needs it: `web-smooth-scroll` |
| Real-time 3D, shaders, lighting | `web-threejs` |
| Page structure and what makes a visitor act | `web-landing-cro` |
| Words | `web-copywriting`, under `promoting-to-parents` |
| Judging from screenshots | `web-design-jury` |
| Speed, accessibility, the generic search checklist | `web-quality-audit` |
| Being found and recognised: search set-up, structured data, name checks, listings and outreach | `web-findability` |

Rejected: `taste-skill` (its own changelog reports a blind test below no skill at all; an open security issue), `ui-ux-pro-max` (open reports of worse designs), a second art-direction skill beside the first (two directors).

## Honest limits of the site itself

Most installs come from App Store search (65 % of downloads in a 2017-18 report); no reliable figure was found for what an indie app's website adds. The site convinces parents who arrive from films, friends and press. The store page and the films move more.

## Sources

- Apple: marketing guidelines https://developer.apple.com/app-store/marketing/guidelines/ ; Smart App Banners https://developer.apple.com/documentation/webkit/promoting-apps-with-smart-app-banners ; pre-orders https://developer.apple.com/app-store/pre-orders/
- UWG Annex: https://www.gesetze-im-internet.de/uwg_2004/anhang.html
- NN/g: scroll-jacking https://www.nngroup.com/articles/scrolljacking-101/ ; scroll fades https://www.nngroup.com/articles/scroll-fading-101/ ; homepage principles https://www.nngroup.com/articles/homepage-design-principles/
- Speed and sales: https://web.dev/case-studies/milliseconds-make-millions ; https://web.dev/case-studies/vodafone
- What parents want in apps for ages 3 to 7 (591 surveyed): https://pure.uva.nl/ws/files/32810342/2050157918759571.pdf
- GSAP licence: https://gsap.com/community/standard-license/ ; alpha video sizes: https://jakearchibald.com/2024/video-with-transparency/
- References studied for "striking and simple": tocaboca.com, messenger.abeto.co, apple.com/airpods-pro, duolingo.com/abc. None of the children's-app sites looked at uses a child's own drawing in its first screen.
- Not legal advice; no lawyer has read any of it. Figures marked in the research as taken from search summaries: the 65 % share and the 57 % above-the-fold viewing time.
