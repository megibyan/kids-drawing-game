---
name: yt-retention
description: "Use when reading a YouTube Studio audience-retention CSV for a video on the YouTube channel of this game, to find where viewers leave. Local script, no network. Not for player retention inside the game; the app has no analytics."
license: MIT
---

# yt-retention

> **From:** Jakeschincariol/youtube-agent-skill at commit a2feb21, MIT. **Changed for this project on 2026-12-28:**
> - `retention.py`: `--transcript` now stops with a clear message (it needed a skill that is not here).
> - Script and text now say that for clips of 30 s or less only the cliffs mean anything.
> - Replaced the pointer to `/yt-package`; dropped the closing "ship it?" ritual.
>
> **Read first:** the project skill `promoting-to-parents` — where it and this skill disagree, it wins.

The retention graph is the only honest feedback YouTube gives you. Almost nobody exports it.

```bash
python3 -I retention.py retention.csv --duration 25
```

Getting the file (upstream's description, not checked): Studio -> a video -> Analytics -> Engagement -> the audience-retention chart ->
the download icon -> "Audience retention".

For a clip of 30 seconds or less the script counts the whole clip as the opening and does not
measure the slide: read the cliffs only.

## Three different problems

- **HOOK LEAK** - what is lost in the first 30 seconds. Under 25% is healthy. Fix this
  first: change what is shown at the very start. The limit is upstream's rule of thumb, not checked,
  and was not written for short clips.
- **CLIFFS** - single steep drops. A cliff is a moment: a change of scene that makes no sense
  yet, a long setup. Look at what is on screen at that second.
- **SLIDE** - the steady bleed across the middle. A flat slide is pacing. The fix is cutting, not
  rewriting.

## What to hand back

Name the single biggest leak and one change for it. Not a list of five. Then, only if asked, the
rest. And if the hook leak is healthy and the slide is flat, say the video is fine and the problem
is the title or thumbnail - use `yt-title-optimizer`.

## The gate

Nothing here publishes. The script reads one CSV file and prints. Changes to videos are the owner's.
