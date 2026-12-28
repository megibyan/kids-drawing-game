---
name: yt-channel-optimizer
description: "Use when setting up or auditing the page of the YouTube channel of this game: name and handle, banner, profile picture, About text, trailer, playlists, links. Drafts and advice only, nothing is changed on YouTube. Not for single video titles or descriptions, the App Store page or game development."
license: MIT
---

# YouTube Channel Optimizer

> **From:** sergebulaev/youtube-skills at commit ace74da, MIT. **Changed for this project on 2026-12-28:**
> - Drafts only; copied the shared reference files into `references/` and repaired the links.
> - Adapted to a channel that shows only the game (no presenter face, no newsletter, no sales goal).
> - Added the audience setting, Impressum and account rules from the project fact sheet.
> - Removed pointers to skills that are not in this project.
>
> **Read first:** the project skill `promoting-to-parents` — where it and this skill disagree, it wins.

Audit the parts of a YouTube channel page against what actually converts a
one-time video-viewer into a subscriber in 2026, then rewrite each part that
needs it. A viewer clicks through from one video to the channel page in a moment
of interest. That moment decides whether they subscribe or leave. This skill
fixes the page so the answer is subscribe.

## Before you start

Read these before the first draft (paths are from this skill's folder):

- `references/voice-rules.md`: the voice rules every draft follows.
- `references/operating-rules.md`: drafts only; posting needs the owner's go.
- `docs/store/listing.json` in the project: the store text in each language. Take facts from there.

## When to use

- User pastes their channel URL or @handle and asks for an audit
- "Rewrite my channel About", "fix my banner", "set my trailer"
- A channel with real videos but a default or empty channel page
- Any of: "optimize my YouTube channel", "channel audit", "what trailer should I set"

Not for writing a single video's title (use `yt-title-optimizer`) or the video
description (use `yt-description-writer`).

## This channel

- It shows only the game. No presenter, no face.
- The audience setting ("made for kids" or not) is the owner's choice. On a made-for-kids channel
  posts and several features are removed (https://support.google.com/youtube/answer/9527654?hl=en).
- A commercial German channel is reported to need an Impressum, and a link to the site's Impressum is
  reported to be enough (secondary source, not checked by a lawyer: https://www.it-recht-kanzlei.de/lg-trier-impressum-youtube.html).
- Creating a channel needs the owner to name the account first. Never automate YouTube Studio in a browser.

## Input

- Channel URL / @handle (or a screenshot of the channel home tab, signed out)
- Goal: **more subscribers** / **more views** / **help a parent find the game** -
  the trailer, About text and section order change by goal
- Optional: their best-performing videos, to pick a trailer and featured video
- Note whether the channel already has 3+ playlists to lay out

## Output

1. **Scorecard** (parts, pass / needs-work / fail)
2. **Priority fixes** ranked by impact (trailer, banner, and About first)
3. **Before -> After** rewrites for each failing part
4. **Trailer + featured-video picks** with the reason for each
5. **Section-order recommendation** matched to the goal

## Steps

1. **Intake.** Collect the channel state + goal. Ask the owner for screenshots of the
   channel home tab both **signed out** (non-subscriber sees the trailer) and as a subscriber
   (sees the featured video); do not open it with a browser tool. The two audiences see different things; audit both.
2. **Score the parts** against the scorecard below.
3. **Fix the channel name + @handle.** Name is the game's brand plus a
   searchable topic ("Wakey Doodle: {topic}"; German "Malwunder"). The @handle is short, memorable,
   no numbers if avoidable. The name field is searchable; set it with intent.
4. **Rewrite the About + keywords.** First 2 lines carry the value prop (they show
   in the sidebar preview). Structure: who the channel is for (parents), what they see,
   and only facts that are true. No invented proof. No upload promise the owner
   has not made. Weave the real search phrases people type into natural
   sentences; do not keyword-stuff. Add links, and a contact address only if the owner gives one (never write it into the repository).
5. **Set the channel trailer (non-subscribers).** The trailer made by `promo-clips`: what the
   game is and what the channel shows. No pressure to subscribe. This is the single highest-
   leverage slot for subscriber conversion. Not a random recent upload.
6. **Set the featured video (subscribers).** Returning subscribers see this
   instead. Use your best recent video or the one you want watched next, matched
   to the goal (a flagship or a series opener).
7. **Lay out featured sections + playlists.** Group videos into 3+ named playlists
   by topic or series, then arrange them as sections. Playlists lift session
   watch time (autoplay into the next video) and tell a new visitor what the
   channel is about at a glance. Order sections by the goal: lead with the series
   that converts, not "Uploads" by default.
8. **Order the sections.** Trailer/featured first, then the strongest playlist,
   then popular uploads. Bury generic "Recent uploads" below the curated rows.
9. **Banner check (2560x1440).** Design inside the **1235x338 centered safe area**
   so it reads on mobile and TV where the edges crop. One line that says what
   the game is, high contrast, not a busy
   collage. It reinforces the About, it does not repeat it.
10. **Profile picture check.** The app icon or a clean logo, high contrast, recognizable
    at the small circle size it renders at across watch pages and search.
11. **Watermark + links.** A logo watermark is optional. Add the goal-matched link
    (App Store page with the `youtube` campaign token) to the profile links, plus the
    Impressum link; no other primary link.
12. **Deliver the before/after diff** + the one-visit test: a stranger who clicks
    through from a single video should, from the trailer + banner + About alone,
    know what the game is and what the channel shows.

## Channel scorecard

| # | Part | Pass criteria (2026) |
|---|------|----------------------|
| 1 | **Channel name + @handle** | Real name or brand + a searchable topic; @handle short and memorable, no stray numbers |
| 2 | **Banner (2560x1440)** | One line saying what the game is, inside the 1235x338 mobile/TV safe area, high contrast, readable small |
| 3 | **Profile picture** | App icon or clean logo, high contrast, recognizable at small circle size |
| 4 | **About + keywords** | First 2 lines carry the value prop; who/what, true facts only; real search phrases in natural sentences, no stuffing |
| 5 | **Channel trailer** | Present, the `promo-clips` trailer, a made-for-non-subscribers pitch matched to the goal, not a random upload |
| 6 | **Featured video** | Present, the best or most goal-relevant video for returning subscribers |
| 7 | **Sections + playlists** | 3+ named playlists laid out as sections, curated rows above generic uploads |
| 8 | **Section order** | Trailer/featured first, converting playlist next, "Recent uploads" buried below |
| 9 | **Watermark** | Optional logo watermark |
| 10 | **Links** | One goal-matched primary link in the banner row; extras only if they earn the slot |

## Hard rules

Global voice rules: `references/voice-rules.md`. Additional skill-specific
rules:

- Audit the channel page as **both** a non-subscriber (trailer) and a subscriber
  (featured video). They are two different first impressions.
- The banner must be designed inside the **1235x338 safe area** centered in the
  2560x1440 canvas. Anything outside it is cropped on mobile and TV. Never put the
  value prop near the edges.
- The trailer is the highest-leverage slot for subscriber conversion. A channel
  with no trailer leaves that slot empty; always recommend setting one.
- First 2 lines of the About carry the whole value prop (they show in the preview
  before "more"). Lead with the viewer's benefit, not a mission statement.
- Real search phrases in natural sentences. Never a comma-separated keyword dump.
- One primary link. A wall of links dilutes the click.
- At most one em dash in the About text (about one per 100 words). No "leverage", "fundamentally", "unlock".

## Related skills

- `yt-title-optimizer` - title the videos the channel will host
- `yt-description-writer` - the per-video description and chapters
