# Measuring

## What to read

| Where | What | Note |
|---|---|---|
| App Store Connect | Total first-time downloads; search impressions for the two names; campaigns `youtube` and `instagram` | A campaign shows only after first-time downloads from five users [P]. Whether impressions can be split by search word: not checked; if the page shows no such split, write "not available". |
| YouTube Studio | Views per video | Names of other metrics: not checked. The owner reads and reports; no browser automation. |
| Instagram Insights | Views, reach, likes, comments, saves, shares, average watch time, skip rate [P] | Some are missing under 100 followers; data can lag 48 hours; media metrics are kept two years, account metrics 90 days [P]. |

## The ledger: `docs/promotion/ledger.md`

`ledger.md` holds what was posted and the numbers read; `plan.md` beside it holds what is planned. Neither exists until the work starts: create both on first use. The repository is public: no account names, handles, video links or tokens. A clip is named by its file name.

Table 1, one row per post and platform:

| Column | Content |
|---|---|
| Posted | Date |
| Platform | `youtube` or `instagram` |
| Clip | File name |
| Language | `en` or `de` |
| Seconds | Length |
| Audience | The setting chosen, and whether the platform changed it |
| Views day 7 | Number |
| Average watch time | Number, or "not available" |
| Shares | Number, or "not available" |
| Saves | Number, or "not available" |
| Read on | Date the numbers were read |
| Note | One line of fact |

Table 2, one row per window:

| Column | Content |
|---|---|
| Window | From and to |
| First-time downloads | Total |
| Search impressions "Wakey Doodle" | Number, or "not available" |
| Search impressions "Malwunder" | Number, or "not available" |
| Campaign `youtube` | Number, or "not shown" |
| Campaign `instagram` | Number, or "not shown" |

## The plan: `docs/promotion/plan.md`

| Column | Content |
|---|---|
| Planned | Date |
| Platform | `youtube` or `instagram` |
| Clip | File name |
| Language | `en` or `de` |

Above the table: the owner's answers that still hold (language, number of clips).

## When

Days and windows are the author's choice and arbitrary.
- Each post: read 7 days later (past the 48 h lag).
- Windows: (A) the same number of days before the first post as (B) holds; (B) from the first post to 14 days after the last post.

## The stop question

Show, side by side: table 2 for A and B; the sum of views per platform; the expected result of 0 to about 15 installs [I]; the hours of work spent, if the ledger notes hold them. Say that numbers this small cannot be told apart from chance [I]. Then ask: **"Make another batch of clips, or stop?"**
- Another batch: repeat the plan with new material (`promo-clips`); the batch is as many clips as the filmed pictures give without repeating one.
- Stop: post nothing more; leave the videos up.

## Background (for judging expectations only)

- New channel, Shorts views: median 115 with 1–99 subscribers, 1,141 with 100–999 (one vendor, not a random sample); another vendor: median 1,312 under 1,000 [S].
- Views to installs: no reliable benchmark; anecdotes, mostly TikTok with a tappable link, 0.08 to 1.5 installs per 1,000 views [S].
- US adults 30–49: YouTube 91%, Facebook 78%, Instagram 64%, TikTok 45% [P].
- Parents of 3–6-year-olds find children's apps through family and friends 44.7%, teachers and librarians 32.6%, store search 30.8%; social video was not on the list of answers (US, 2016, not a probability sample) [P].
- App Store downloads from search: 59% overall, 35% for games, 70% for other apps (2020) [P, dated].
