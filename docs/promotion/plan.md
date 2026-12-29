# Promotion plan

Rules: `.claude/skills/promoting-to-parents/SKILL.md`. Setup kit: [setup.md](setup.md).

## Owner's answers that still hold

| Question | Answer |
|---|---|
| Dedicated YouTube channel and Instagram account | Wanted; the owner signs up by hand |
| Which Google account | A new one, used only for the game (2026-12-28) |
| Which Instagram account | A new one, signed up with the address of that Google account, linked to nothing private (2026-12-28) |
| Name of the channel and the account | Wakey Doodle, handle candidates as in the setup kit (2026-12-28) |
| Language of the first batch | English follows from the name; the owner was asked about the name, not about the clips |
| Website | wakeydoodle.com, bought by the owner on 2026-12-28 for one year; built from `site/`; hosted on Cloudflare Pages by uploading the built folder (owner's answer, 2026-12-28). Live since 2026-12-28: all eight pages answer at Cloudflare for the bare domain and for www (checked from the Mac; this Mac's own DNS cache still showed the registrar's parked page for the bare domain at that moment) |
| Impressum page | None. The website's legal notice was removed at the owner's decision on 2026-12-28; its old address redirects to the home page (seen 2026-12-29), so the Impressum link on the channel leads there too. No lawyer has looked at it; § 5 DDG asks a commercial site for one |
| Trailer | The owner chose the long film of the real game (88 s, wide) on 2026-12-29 and asked for it to be published on YouTube. Uploaded the same day as **private**, in the owner's browser at the owner's word (the owner dropped the file in, the assistant did the rest); audience "not made for kids", checks without a finding. Made public the same evening at the owner's word, before the app is in the store. Left: the App Store link in the description once the app is live; a one-time channel verification makes the links clickable. The app was not found in the store search (US, DE, GB) that day |
| Four tales (Christmas, dinosaurs, dress-up, garden) | Published on 2026-12-29 as Shorts on YouTube and, with the long film, as Reels on Instagram, at the owner's word, all on one day and before the app is in the store. Audience "not made for kids": the owner's decision. Each description says that the look shown is not in the app yet. The "related video" link to the trailer is missing: it needs the owner's one-time channel verification |
| Review before upload | The owner sees every video and every Short before it is uploaded, each one, not once for a batch (2026-12-28) |
| YouTube channel | Created on 2026-12-28 on the game's own Google account, by the assistant in the owner's browser with the owner's go: English name and a handle from the setup kit, fitted logo, English banner, English description, keywords, country Germany, links to the website and the Impressum, support address as contact. The audience setting is "review for every video". Videos: see the ledger. Not done: App Store link; intermediate features (a phone check) and advanced features (intermediate plus a video check, an identity document or channel history, as the Studio page said on 2026-12-28), both the owner's to do |
| Instagram account | Signed up by the owner; set up on 2026-12-28 by an agent in the owner's browser: name field, English bio, fitted logo, Business account with the category "Video Game", no contact details shown, no Facebook link. The handle is the same as on YouTube. Not done: the two profile links, which Instagram lets you edit only in its phone app |
| Number of clips | Two for now, in English: the films held two clips without a repeated picture on 2026-12-28 (decided for the owner, who asked for the gaps to be closed; the plan asks for eight). The review package is in `prototype/out/promo/2026-12-28/` (`short1.mp4`, `short2.mp4`, `review.md`); it waits for the owner's look. No trailer: it needs new shots. The clips are cut from the morning's films of 2026-12-28, made before build 16 |

## Shape of the first batch

One trailer in week 1 (Monday, YouTube), then one clip on Tuesday and Friday at 18:00, the same clip on both platforms. Days and hour are arbitrary. No post before the App Store link answers 200. No dates are set yet.

Expected result of 8 Shorts on a new channel: zero to about fifteen installs (inference, not a measurement).

| Planned | Platform | Clip | Language |
|---|---|---|---|

## The website's look

- New since 2026-12-28, at the owner's wish ("impressive, immersive, 3D", "a selling showroom", "4K"): a lit stage with the phone, the drawing sheet and the dinosaur stepping out; the four worlds as exhibits, each with "Free" or "One-time purchase"; what a grown-up pays and does not pay; links and QR codes to YouTube and Instagram. No film on the site: the clips still wait for the owner's look.
- No price, rating, review or number is shown, because none exists yet.
- Until the first film is public the links say "Wakey Doodle on YouTube" and "The game's channel", not "Watch": switch `FILMS_UP` in `site/build.mjs` with the first upload.
- Checked on the Mac in Chrome: QR codes decoded to their addresses, no console message, nothing loaded from another host, live on both addresses. Not tried in Safari or on a phone or tablet.

## Open around the films

- The label that says what costs money ("One-time purchase", "Free") stood in the top line of buttons and covered the star. Since 2026-12-28 it stands just under that line (`prototype/store/film-tags.mjs`). Seen clear of every button in the two English clips; the fourteen re-joined store films were made from footage of 2026-12-27 that predates the star button, so they do not prove the new place against the present layout, least of all on iPad, where the label touches the tip of the crown.
- The previews in App Store Connect still show the old place. New previews need a fresh run of `store/film.sh` and the owner's go for the upload.
- Where the two labels change, they overlap for a few pictures.

## Open around the site

- The owner has not yet read the new German text (home page, the section about the website, the labels of the legal notice). No lawyer has looked at any of it.
- Done on 2026-12-28: the Cloudflare account (free plan) exists, the name servers of the domain point to Cloudflare (seen at the .com registry from the Mac), and mail to the support address of the domain is forwarded to the game's own mailbox. A test mail to the support address arrived (owner's report, 2026-12-28). Replying from the support address is not set up.
- The site is uploaded by hand: `node site/build.mjs --release`, zip the contents of `site/out`, upload the zip as a new deployment of the Pages project `wakeydoodle`. The parking records for the bare domain and www are replaced; a `_domainconnect` record and a DMARC record copied from the registrar remain.
- `docs/store/submission.md` and the privacy note inside the app name the website since 2026-12-28. The note reaches players with the next build. Whether App Store Connect holds the two website addresses was not looked at; changing them there needs the owner's go.
- `listing.json` no longer says the device voice reads the tasks (changed 2026-12-28 in all eleven store languages; the new sentences were not read by native speakers). The text in App Store Connect is unchanged until the owner sends it.
- On this network the bare domain showed nothing for a time on 2026-12-28: the resolver of the router still held the registrar's old records, whose parking server no longer answers. Public resolvers (1.1.1.1, 8.8.8.8, 9.9.9.9) gave Cloudflare's addresses, and www worked.
