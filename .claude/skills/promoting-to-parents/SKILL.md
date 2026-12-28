---
name: promoting-to-parents
description: "Gives the rules and the plan for promoting this game on YouTube and Instagram: who is spoken to, what copy and clips may never say, account setup, the posting plan, what a posting package holds, measuring and stopping. Use before writing any title, caption, description, hashtag, thumbnail, cover, clip text or store promotion text, before posting, and when judging results. It wins over every other promotion skill (yt-*, ig-*, aso, app-store-featured, app-launch, press-and-pr, review-management). Not for making the video files (promo-clips) and not for the store submission itself."
---

# Promoting the game to parents

This skill governs all promotion. Where another skill says something else, this one wins. The `yt-*` and `ig-*` skills, `aso`, `app-store-featured`, `app-launch`, `press-and-pr` and `review-management` follow it.

Marks on facts: **[P]** primary page, **[S]** secondary, **[1]** single source, **[T]** tested, **[I]** inference. Sources: [references/sources.md](references/sources.md). As of 2026-12-28.

## Who and how much

- Speak to **parents**, about their child. The buyer is the parent; a child of this age cannot install an app [I, the owner agreed to the plan built on it].
- Names: "Malwunder" in German, "Wakey Doodle" everywhere else.
- Expect little. Shorts and Reels are a small side-bet; the store page and word of mouth among parents are the main channels. Eight Shorts on a new channel: **zero to about fifteen installs** [I]. Say this number whenever you propose work. It is for eight clips; for fewer it is not estimated.

## Hard rules (every language, every piece)

Pieces: copy, title, description, caption, hashtag, thumbnail, cover, clip, card, comment reply.

1. **No call to children to buy, or to ask an adult to.** German UWG, annex to § 3(3), no. 28 [P]. In "Runes of Magic" (BGH I ZR 34/12) a line in the informal "du" with a link to paid items was held unlawful [P for 2013]; a mixed audience does not help (2014) [S]. Used here: no "get", "buy" or "download" order in any voice. **No lawyer has looked at this.**
2. No urgency, countdowns or scarcity.
3. No engagement bait (comment a word, tag someone, follow to see).
4. No streaks, no rewards for coming back, no pleading or sad character (`.claude/rules/kids-game-rules.md`).
5. No invented proof: no ratings, user counts, quotes, awards or "best" that we cannot show.
6. App Store previews: no prices, no seasonal or dated references; say which features need a purchase; only footage from the app; fit for all ages [P].
7. Only the game's own footage, on every platform. No stock, no other app, no filmed children, hands or devices.

Stricter than the sources, decided by the author: promotion words contain **no order verb at all** (not even "draw"). A writer can check this without judging who it addresses.

### Check each line of a draft

| Banned | Example | Write instead |
|---|---|---|
| Order to get, buy, download | "Get it now!" / "Hol dir Malwunder!" | "Wakey Doodle is on the App Store." / "Malwunder gibt es im App Store." |
| Ask an adult | "Ask Mum for it" | "For parents: a drawing game for your child." |
| Any other order verb | "Draw it. It comes alive!" | "Your child's drawing comes to life." |
| Urgency, countdown, scarcity | "Only this week!" | Delete the line. |
| Engagement bait | "Comment DRAW for the link" | "The link is in our profile." |
| Return reward, streak | "Come back tomorrow for a surprise" | "Four places to play in." |
| Invented proof | "Kids love it!" | "A drawing game for ages 3 to 8." |
| Pleading character | "The cat misses you" | "The cat eats the apple." |
| Price or season in a preview | "Free for Christmas" | Delete the line. |

## YouTube setup

1. The owner names the Google account. Never a work account.
2. The owner creates the channel, named for the game.
3. The owner gets "advanced features" on the channel: needed for the Related video link and links in descriptions [P]. How to get it: not checked.
4. Profile link to the App Store with the `youtube` campaign token (up to 14 links) [P].
5. Impressum: a commercial German channel needs one (§ 5 DDG); a link to the site's Impressum is reported to be enough [S]. **Ask: "Which Impressum page should the channel and the profile link to?"** Without an answer nothing is posted. Do not write the Impressum into this public repository.
6. Audience setting, decided per video. **Ask before each upload (one question may list the clips of a batch): "Is <clip> 'made for kids'? No: we label it general audience, and it must visibly speak to parents. Yes: autoplay on home, cards and end screens, comments, the notification bell, personalised ads, the miniplayer and save to playlist are switched off."**
   - The list of lost features is not complete ("and more") [P]. Whether links survive: not checked. YouTube may override the choice and lock it [P].
   - Cartoon figures and simple games count towards "made for kids"; no single factor decides [P]. Our reading: clips that speak to parents are general audience; pure gameplay can be judged made for kids whatever the label says [I].
   - **No:** every clip opens with a card to parents (`promo-clips`), and title and description speak to parents.
   - **Yes:** no card, title or description mentions the App Store or getting the game.

**Link path:** Short → "Related video" → ordinary trailer → App Store link in its description; and the channel profile link [P]. Links in Shorts descriptions and comments are not clickable [P], so put none there.

**Limits:** more than 60 hashtags and all are ignored, up to three show by the title [P]. Use at most three. Title 100, description 5,000, tags 500 characters [1, not checked].

**Never** drive YouTube Studio with a browser tool. The terms forbid automated access with three exceptions; whether this case is covered is unclear [P], so the author rules it out.

## Instagram setup

1. The owner names the Meta account. Never a work account.
2. The owner creates the account and switches it to **professional** (needed for the API [P]).
3. Profile link to the App Store with the `instagram` token (up to five links [S]). Caption links are not clickable [S].
4. Impressum link, as for YouTube [I].
5. Caption up to 2,200 characters, 20 mentions [P]. **At most five hashtags** (the app's cap [S]; the API page says 30 [P]).
6. Each Reel gets a cover: JPEG, at most 8 MB, 9:16 recommended [P].
7. Instagram has no "made for kids" switch for a post: not checked beyond the pages read. The card to parents and the hard rules stay.
8. Never drive Instagram with a browser tool (author's decision; its terms: not checked).

**One clean master, uploaded natively to each platform.** Never download from one to post on the other: Reels with another app's mark or reposted material are not recommended to non-followers [S].

## Plan for the first batch

8 clips of 15–30 s and one ordinary trailer, over four weeks. The same clip goes to both platforms the same day.

| When | What |
|---|---|
| Week 1, Monday | Trailer on YouTube (wider than tall, so it is not a Short [P]) |
| Weeks 1–4, Tuesday and Friday, 18:00 owner's time | One clip on YouTube (related video: the trailer) and on Instagram |

**The cadence, the days and the hour are the author's choice and arbitrary**: no evidence for them was found.

Before the first post: `curl -sIL <App Store link> | grep '^HTTP' | tail -1` shows 200. If not, post nothing.

**The clips that exist:** `promo-clips` counts the pictures filmed. On 2026-12-28 they gave two clips without repeating a picture, not eight; it holds the owner question for that. With fewer clips the plan keeps its days and ends earlier.

**Ask: "In which language is the first batch of clips: English or German?"** English selects "Wakey Doodle" and the `en` films; German selects "Malwunder" and the `de` films.

## Posting

Default: **the owner uploads by hand** from a package made ready: [references/package.md](references/package.md). Publishing needs the owner's go.

API posting is used only if the owner says yes to: **"Do you want posting by API? It needs a Google Cloud project (YouTube) and a Meta developer app (Instagram), which you create or name, plus an upload tool that we do not have. Otherwise you upload by hand."** What must exist: [references/package.md](references/package.md#api-path).

## Measuring and stopping

- Campaign links: one token per platform, `ct=youtube` and `ct=instagram` (`pt=` is the provider). Never one per clip. A campaign shows only after first-time downloads from five users [P], so the report may stay empty.
- No analytics SDK in the app. Read only App Store Connect, YouTube Studio and Instagram Insights.
- Keep `docs/promotion/plan.md` and `docs/promotion/ledger.md`. Columns and read-out days: [references/measuring.md](references/measuring.md).
- Judge on **total first-time downloads** and **App Store search impressions for "Wakey Doodle" and "Malwunder"**.
- Stop rule: 14 days after the last post, show the numbers and **ask: "Make another batch of clips, or stop?"** Post nothing further until answered.

## Only the owner may do or approve

- Name the Google and Meta accounts.
- Create a channel, an account, a Google Cloud project or a Meta developer app.
- Publish anything, on any platform.
- Anything paid (ads, boosts, tools, voices, generated assets).
- Any new dependency.
- The Impressum.
- Any App Store Connect action, also making a campaign link.

Never write account names, handles, links to the accounts, keys or tokens into a file of this repository.

## References

| File | What it holds |
|---|---|
| [references/platform-facts.md](references/platform-facts.md) | YouTube and Instagram facts as tables |
| [references/package.md](references/package.md) | The posting package; the API path |
| [references/measuring.md](references/measuring.md) | What to read, the ledger, the stop question |
| [references/left-out.md](references/left-out.md) | Tools and skills looked at and left out |
| [references/sources.md](references/sources.md) | Every source with its mark |
