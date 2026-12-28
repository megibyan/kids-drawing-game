---
name: ig-caption
description: "Use when writing or linting a caption for a Reel or post on the Instagram account of this game: visible first line, body for parents, search terms, at most five hashtags. Drafts only, nothing is posted. Not for game development, in-game text or App Store text."
license: MIT
---

# ig-caption

> **From:** Jakeschincariol/instagram-agent-skill at commit d03c56b, MIT. **Changed for this project on 2026-12-28:**
> - Removed comment-keyword, DM, save and share asks; the only ask left is a plain "link in bio".
> - `caption.py`: fails engagement bait, counts hashtags in any script, limit 5.
> - Removed the pointer to `/ig-human`; marked the hashtag cap as a secondary source and dropped other unchecked platform claims.
>
> **Read first:** the project skill `promoting-to-parents` — where it and this skill disagree, it wins.

One tool lives in this folder and it runs:

```bash
python3 -I caption.py caption.txt
python3 -I caption.py caption.txt --keywords "drawing game,ages 3"
```

It prints the caption the way the feed prints it: the first 125 characters in a
box, everything else behind the tap. Read that box before you read anything
else you wrote.

## First, decide which job this caption has

This is the decision that ruins captions when it is skipped.

**Job A: the video already hooked them.** A Reel carries its own hook in the
first two seconds, spoken and on screen. The caption is not a second hook and
competing with the video is how you lose both. Its job is the context a
parent needs and the words people search.

**Job B: the caption is the content.** A photo, a single image, a carousel
cover that opens a loop. Here line one is the hook and it works exactly like a
Reel hook: concrete and short. Do not open a question the post does not answer.

Ask which one you are writing. If the user has a Reel with a strong hook,
write A and say why.

## The shape

```
Line 1      125 characters of visible space. Job A: what the clip shows, plainly.
            Job B: the hook.
            Never a greeting, never a hashtag, never an emoji as the first
            character.
Body        short paragraphs, one line of white space between each. Two to six
            of them. This is where the search terms live.
The ask     none, or one plain pointer to the parent: "link in bio".
Hashtags    up to five, on their own line at the bottom, or none.
```

Limit is 2,200 characters and almost nothing needs 2,200. A caption that earns
the tap and then delivers 600 characters beats one that delivers 1,800.

## Hashtags

Use at most five, specific, as topic labels. The app's cap is reported as five a post since
18 December 2025 (secondary source:
https://www.socialmediatoday.com/news/instagrams-implementing-new-limits-on-hashtag-use/808309/).
Hashtags in any script are counted.

`#viral`, `#fyp`, `#explorepage`, `#foryou` describe nothing. Cut them.

## Search terms matter more than hashtags now

Instagram search is said to read the caption text (upstream, not checked). So the phrase the user wants to be
found for goes in the caption as a phrase a parent would type, in a sentence
that reads normally. "Drawing game" as words in line three, not
"#drawinggame" in a block at the bottom.

Ask for two or three of those terms, then pass them to the linter:

```bash
python3 -I caption.py draft.txt --keywords "drawing game,ages 3"
```

## Rules

- **Speak to the parent.** No imperative to get, buy or download that a child could read as meant
  for them, in any language.
- **No engagement bait.** No asking to comment, DM, save, share, tag or follow. No urgency or loss
  wording. `caption.py` fails the English forms; check other languages by eye.
- **No link in the caption.** It is reported that URLs in captions are not clickable. Put the link
  in the profile.
- **One pointer at most.** `caption.py` counts them.
- **Emoji as punctuation, not decoration.** The linter flags anything over 4 per 100 characters.
- **Alt text is worth 20 seconds.** For carousels and photos, write it.
- The linter's "concrete" check only sees digits and Latin capitals. A WARN on a Russian or Chinese
  caption may mean nothing.

## The loop

1. Decide Job A or Job B and say which.
2. Draft it.
3. Read it once for stock phrases and cut them.
4. Run `caption.py` with the user's search terms. Fix every FAIL. Decide on
   every WARN out loud rather than silently.
5. Print the copy-ready block, then the receipt:

```
CAPTION READY
job:        A - the reel carries the hook
visible:    118 of 125 characters used before the cut
ask:        one, link in bio
hashtags:   3
search:     "drawing game" in line 3, "ages 3" in line 5
linter:     READY
```

Nothing is posted. The user pastes it.
