# The posting package and the API path

## The package

One folder per post: `prototype/out/promo/package/<date>-<clip>/`. It is build output and is not committed (`prototype/.gitignore` holds `out/`). The owner gets the folder's full path. The video and cover are copied from `prototype/out/promo/<date>/` (`promo-clips`) and renamed as below.

| Item | YouTube Short | YouTube trailer | Instagram Reel |
|---|---|---|---|
| Video | `short.mp4` (the clean master) | `trailer.mp4`, 1920 x 1080 | `short.mp4` (the same file) |
| Text file | `youtube.txt` | `youtube.txt` | `instagram.txt` |
| Title | Yes, up to 100 characters [1, not checked] | Yes, same limit | None |
| Description or caption | Description without links | Description with the App Store link (`ct=youtube`); no link and no mention if the video is "made for kids" | Caption without links, up to 2,200 characters [P] |
| Hashtags | At most 3 | At most 3 | At most 5 |
| Audience setting | The owner's answer to the audience question | The same | No such switch (not checked beyond the pages read) |
| Related video | The trailer [P] | None | None |
| Cover | None prepared (Short thumbnail rules: not checked) | None prepared (thumbnail rules: not checked) | `cover.jpg`, 1080 x 1920, under 8 MB [P] |
| Date and time | From the plan | From the plan | From the plan |

The text file holds one line per field above, in this order, ready to paste. Every line passes the table "Check each line of a draft" in [../SKILL.md](../SKILL.md).

Schedule and audience are set per video in YouTube Studio at upload [P]. Scheduling in the Instagram app: not checked; the owner posts on the day.

## API path

Only after the owner's yes to the question in [../SKILL.md](../SKILL.md). The owner creates or names every item. Neither app is created by an agent.

| Platform | Must exist first |
|---|---|
| YouTube | A Google Cloud project; an OAuth consent screen; scope `youtube.upload` or wider [P]. In "Testing", authorisation and refresh token end after seven days [P]. |
| Instagram | A professional account; a Meta developer app; permissions `instagram_business_basic` and `instagram_business_content_publish`; Standard Access is enough for the owner's own account [P]. No Facebook Page with "Instagram Login" [P]. |
| Both | An upload tool. None of seven read was fit (see [left-out.md](left-out.md)). Adding or writing one is a new dependency or new code: the owner's go. |

Limits and traps:
- YouTube: `videos.insert` costs 1 unit in its own bucket, 100 uploads a day [P]. Unaudited projects are no longer forced to private (since 2026-11-02; some translated pages still say the old rule) [P]. Check the first API upload by hand.
- Instagram: the video comes from a public `video_url` or a resumable upload from a local file [P]. That the resumable way needs Facebook Login and a Page: [1], not confirmed. No scheduling in the API; a container ends after 24 hours; 100 API posts in 24 hours (the same page also says 50) [P].
- Instagram tokens: one hour, exchangeable for 60 days, refreshable [P].
- Keys and tokens stay outside this repository.
