---
name: yt-description-writer
description: "Use when writing or reworking the description of a video or Short for the YouTube channel of this game: first 150 characters, chapters, keywords, links, hashtags, addressed to parents. Drafts only, nothing is posted. Not for game development or App Store text (use aso)."
license: MIT
---

# YouTube Description Writer

> **From:** sergebulaev/youtube-skills at commit ace74da, MIT. **Changed for this project on 2026-12-28:**
> - Removed the memory, voice-profile, judge and publish steps; drafts only.
> - Copied the shared reference files into `references/` and repaired the links.
> - Fixed the hashtag limit (60, not 15) with its source.
> - Removed the subscribe ask; added the rule against telling children to buy.
>
> **Read first:** the project skill `promoting-to-parents` — where it and this skill disagree, it wins.

The description does three jobs: it hooks the reader in its first 150 characters,
it feeds YouTube and Google search, and it organizes the video with chapters and
links. This skill writes all three layers.

## Before you start

Read these before the first draft (paths are from this skill's folder):

- `references/voice-rules.md`: the voice rules every draft follows.
- `references/operating-rules.md`: drafts only; posting needs the owner's go.
- `docs/store/listing.json` in the project: the store text in each language. Take facts from there.

## When to use

- User says "write the description for this video"
- User has a video and wants chapters, keywords, and links structured
- User wants the first 150 chars optimized for the search/suggested snippet
- User is about to upload and needs the `content` that ships with the video

## The three layers of a description

| Layer | Chars | Job |
|---|---|---|
| **Hook** | first ~150 | the only text visible before "Show more"; also the search/suggested snippet. Lead with the payoff or the question and the search phrase. |
| **Body** | ~150 to 1,000 | expand the value, restate the promise, place the main keywords naturally, link the key resource. |
| **Furniture** | rest, up to 5,000 | chapters, links, social, credits, hashtags. Skimmable, labeled. |

## Steps

**Grounding.** Figures, quotes and opinions come from what the user gave you or
from `docs/store/`. If a point needs the owner's view and they have not given one,
write `[MY TAKE]`; never invent it. Copy quotes word for word, or do not quote.

**Never invent the specifics.** The rules below ask for a concrete number, a date and a named entity, because that is what separates a real post from a generated one. Take them from what the user actually said in this conversation. **Do not invent a figure, a date, a client name or a result, and do not soften a vague claim into a plausible-looking number.** If the user has nothing concrete for a beat, ask them once, and if they still have nothing, drop the claim rather than decorate it. A published invented number is a retraction; a missing one is only a weaker post.

1. **Gather inputs.** The title (so the description complements it), the video's
   payoff, the main search phrase plus 3 to 5 secondary keywords, the chapter
   beats with timestamps, the links the owner gave, and whether it
   is long-form or a Short. Put no link in a Short's description. If a URL is given, ask the user to paste the text.
   Say which audience setting the owner chose for this video; do not choose it.
2. **Write the first 150 chars as a second hook.** Lead with what the video
   shows or the parent's question, work the primary keyword in naturally, and make it read well as a
   standalone snippet. This is not "welcome back to the channel".
3. **Write the body.** 2 to 4 short paragraphs that restate the promise and place
   the keywords without stuffing. Put the single most important link here.
4. **Add chapters.** Timestamps starting at `0:00`, each label short and
   descriptive. YouTube needs at least 3 chapters and a `0:00` start to enable
   the chapter UI. For a Short, skip chapters.
5. **Add the furniture.** Links section, at most one plain line for the
   parent about what the channel shows, and at most three relevant hashtags at the
   very end (up to three are shown by the title: https://support.google.com/youtube/answer/6390658?hl=en).
   Links in Shorts descriptions are not clickable (https://support.google.com/youtube/answer/13748639?hl=en).
6. **Humanizer pass and length check.** Scrub 2026 AI vocabulary by paragraph
   density (one marker is fine; three in one paragraph means rewrite it), cap
   em dashes at about one per 100 words (replace the excess with a comma,
   colon or line break, never a period), strip reveal bridges and sincerity
   openers ("let me be honest"); never add a hedge or confession the creator
   did not write. Keep the whole thing under 5,000 chars. Confirm the first
   150 read well truncated.
7. **Approval card.** Show the description with a marked 150-char cutoff and the
   total char count. No `[MY TAKE]` may remain on the card.
8. **On approval.** Hand the text over. The owner pastes it into Studio.

## Hard rules

Global voice rules: `references/voice-rules.md`. Additional skill-specific
rules:

- Never write the author's opinion for them. No position in what they gave you: `[MY TAKE]`, resolved by the author before approval.
- Quotes are copied word for word from the source, or not quoted at all.
- 5,000-char hard cap. The first 150 chars carry the hook and the search phrase.
- The first line is never boilerplate ("Hi everyone, welcome back").
- Chapters: at least 3, first one at `0:00`, short labels. Long-form only.
- Keywords appear in natural sentences, never as a comma-separated dump.
- Hashtags: at most three, at the end. More than 60 and all are ignored; up to three are shown by the title (https://support.google.com/youtube/answer/6390658?hl=en).
- No imperative to get, buy or download that a child could read as meant for them. Speak to the adult.
- Every link is labeled so the reader knows what it is before clicking.

## Anti-patterns (skill will refuse)

- A boilerplate greeting in the first 150 chars.
- A keyword dump or a tag wall pretending to be a description.
- Hashtag piles (over 60, YouTube ignores all of them).
- Em dashes above the cap (more than about one per 100 words), or an em dash swapped for a period.
- "Smash that like button and subscribe" dead phrasing.
- Chapters that do not start at `0:00` (the UI will not render them).
- Raw unlabeled links.

## Resources

- `references/algorithm-heuristics.md` - the 150-char snippet, chapters, search signals
- `references/voice-rules.md` - the voice rules
- `references/description-template.md` - the skeleton with chapters, links, hashtags

## Related skills

- `yt-title-optimizer` - the title the description goes with
