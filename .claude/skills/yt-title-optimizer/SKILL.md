---
name: yt-title-optimizer
description: "Use when writing or reworking the title of a video or Short for the YouTube channel of this game. Returns 3 to 5 honest variants under 100 characters for parents. Drafts only, nothing is posted. Not for game development, in-game text or App Store text (use aso)."
license: MIT
---

# YouTube Title Optimizer

> **From:** sergebulaev/youtube-skills at commit ace74da, MIT. **Changed for this project on 2026-12-28:**
> - Removed the publish and URL-parser steps (`lib/`); drafts only.
> - Copied the shared reference files into `references/` and repaired the links.
> - Removed formulas built on loss, money claims or unclosed curiosity (Y4, Y11, the "nobody tells you" form).
> - Removed pointers to skills that are not in this project.
>
> **Read first:** the project skill `promoting-to-parents` — where it and this skill disagree, it wins.

Titles are half the click. This skill turns a topic or a draft title
into a shortlist of titles that earn the click honestly, then leaves the
final pick (and the A/B test) to you.

## Before you start

Read these before the first draft (paths are from this skill's folder):

- `references/voice-rules.md`: the voice rules every draft follows.
- `references/operating-rules.md`: drafts only; posting needs the owner's go.
- `docs/store/listing.json` in the project: the store text in each language. Take facts from there.

## When to use

- User says "give me title ideas for this video"
- User has a flat or clickbait title and wants sharper, honest options
- User wants titles for browsing or for search
- User wants A/B variants to drop into YouTube's Test & Compare

## Formulas this skill uses

| Code | Formula | Best for |
|---|---|---|
| Y1 | Plain question | a parent's question the video answers fully |
| Y2 | Number list | a finite set the video shows completely |
| Y3 | How I | a true making-of |
| Y5 | Before and after | both states are in the video |
| Y6 | Versus | a fair comparison (search-friendly) |

Full skeletons in `references/hook-formulas.md`.

## Steps

1. **Gather inputs.** The topic or rough title, the real payoff of the video, the
   parent it is for, the main search phrase if any, and whether it is long-form or a
   Short. If a URL is given, ask the user to paste the current title and what the
   video actually shows. Do not fetch or automate YouTube Studio.
2. **Decide the job.** Browse-first (lead with the thing on screen) or
   search-first (lead with the exact query phrase). Most videos want browse; how-
   to and comparison videos lean search.
3. **Shortlist 2 to 3 formulas** that fit the payoff, then draft.
4. **Write 3 to 5 titles.** Each one:
   - Under 100 chars, ideally 40 to 60, click-deciding words first.
   - One specific number where the claim allows it.
   - A concrete noun and an honest reason to watch. No mystery titles.
   - Complements a thumbnail (note what the thumbnail should carry instead).
   - At most one em dash, and a title rarely wants one (a colon reads cleaner);
     no ALL CAPS, 0 to 1 emoji.
5. **Humanizer pass.** Scrub 2026 AI vocabulary (a title is one line: any
   marker such as "leverage" or "game-changer" gets replaced), break stacked
   or hollow rule-of-three, strip reveal bridges ("Here's what nobody tells
   you") and sincerity framing ("honestly?", "real talk"). Replace an excess
   em dash with a colon, never a period.
6. **Tag each variant** with its formula, char count, and primary goal, and flag
   the one to lead the Test & Compare with.
7. **Approval card.** Show the variants with char counts. The user picks or asks
   for another round.
8. **On approval.** Hand the chosen title over. The owner types it into Studio.

## Hard rules

Global voice rules: `references/voice-rules.md`. Additional skill-specific
rules:

- 100-char hard cap. Aim 40 to 60 so mobile does not truncate the payoff.
- Front-load: the words that decide the click go before any colon.
- Title and thumbnail never repeat the same words. Note the split every time.
- The title cannot promise more than the first 30 seconds shows.
- No fear, loss or urgency wording.
- Always return at least 3 variants. One title is not a recommendation.

## Anti-patterns (skill will refuse)

- Clickbait the video does not honor ("you won't believe what happened").
- ALL CAPS titles or 3+ emoji for fake intensity.
- Keyword-stuffing the title to chase search.
- More than one em dash in a title, or a dash where a colon does the job.
- Vague mystery with no concrete noun ("This changes everything").
- Repeating the thumbnail's words in the title.

## Resources

- `references/hook-formulas.md` - title skeletons and the pairing table
- `references/algorithm-heuristics.md` - packaging, the 60-char cutoff
- `references/title-checklist.md` - the per-title scrub and fit list

## Related skills

- `yt-description-writer` - the description and chapters
- `yt-channel-optimizer` - the channel page
