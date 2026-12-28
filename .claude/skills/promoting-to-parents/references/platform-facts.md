# Platform facts

As of 2026-12-28. Marks: [P] primary, [S] secondary, [1] single source, [I] inference. Full source list: [sources.md](sources.md).

## YouTube

| Fact | Value | Mark | Source |
|---|---|---|---|
| Short | Square or vertical, up to three minutes (uploads after 2025-12-08) | P | https://support.google.com/youtube/answer/15424877?hl=en |
| Clickable links | Profile links (up to 14), "Related video" on a Short, links in an ordinary video's description (needs advanced features). Not in Shorts descriptions or comments | P (the page's table was ambiguous for the clickable list) | https://support.google.com/youtube/answer/13748639?hl=en |
| Related video | Details page, Show more; needs advanced features; target public or unlisted | P | https://support.google.com/youtube/answer/57407?hl=en |
| "Made for kids" removes | Autoplay on home, cards, end screens, comments, bell, personalised ads, miniplayer, save to playlist and more; YouTube may override and lock | P | https://support.google.com/youtube/answer/9527654?hl=en |
| What counts as made for kids | Subject, child actors, characters or toys that appeal to children incl. cartoon figures, language for children, simple songs or games, early education; no single factor decides; mixed audience counts as made for kids | P | https://support.google.com/youtube/answer/9528076?hl=en |
| Hashtags | Over 60: all ignored; up to three shown by the title | P | https://support.google.com/youtube/answer/6390658?hl=en |
| Title, description, tags | 100, 5,000, 500 characters | 1, not checked | no page |
| Upload API | `videos.insert`: 1 unit, own bucket, 100 uploads a day | P | https://developers.google.com/youtube/v3/docs/videos/insert |
| Unaudited projects | No longer forced to private (since 2026-11-02) | P | https://developers.google.com/youtube/v3/guides/quota_and_compliance_audits and https://developers.google.com/youtube/v3/revision_history |
| OAuth "Testing" | Authorisation and refresh token end after seven days | P | https://support.google.com/cloud/answer/15549945 |
| Analytics API | `yt-analytics.readonly` and `youtube.readonly`; no audit mentioned | P | https://developers.google.com/youtube/analytics/reference/reports/query |
| Automated access | Forbidden with three exceptions | P | https://www.youtube.com/t/terms |

## Instagram

| Fact | Value | Mark | Source |
|---|---|---|---|
| Publishing by API | Professional account; with Instagram Login no Facebook Page; Standard Access for own account | P | https://developers.facebook.com/docs/instagram-platform/content-publishing/ and https://developers.facebook.com/docs/instagram-platform/overview/ |
| Reel by API | `media_type=REELS`; public `video_url` or resumable upload | P (Page needed for resumable: 1, not confirmed) | https://developers.facebook.com/docs/instagram-platform/content-publishing/ |
| Scheduling, limit | No scheduling; container ends after 24 h; 100 API posts per 24 h (page also says 50) | P | https://developers.facebook.com/docs/instagram-platform/content-publishing/ |
| Caption | 2,200 characters, 30 hashtags, 20 mentions | P | https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media |
| Cover | JPEG, at most 8 MB, 9:16 recommended (`cover_url` or `thumb_offset`) | P | https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media |
| Hashtags in the app | At most five since 2025-12-18 | S | https://www.socialmediatoday.com/news/instagrams-implementing-new-limits-on-hashtag-use/808309/ |
| Insights | Views, reach, likes, comments, saved, shares, average watch time, skip rate; gaps under 100 followers; 48 h lag | P | https://developers.facebook.com/docs/instagram-platform/insights/ |
| Not recommended to non-followers | Other app's watermark, low resolution, reposted or unoriginal, mostly text, over three minutes | S | https://buffer.com/resources/instagram-reels-length/ |
| Caption links | Not clickable | S (user reports) | https://techcrunch.com/2023/04/18/instagram-takes-on-linktree-and-others-with-support-for-up-to-5-links-in-bio/ |
| Profile links | Up to five | S | https://techcrunch.com/2023/04/18/instagram-takes-on-linktree-and-others-with-support-for-up-to-5-links-in-bio/ |
| "Made for kids" switch | None for a post | not checked beyond the pages above | none |

The video file limits are in the `promo-clips` skill: [specs.md](../../promo-clips/references/specs.md).
