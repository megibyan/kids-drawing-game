---
name: ig-audit
description: "Use when reviewing insights or past posts of the Instagram account of this game to find what worked and what to stop. Reads only what the user pastes; posts nothing. Not for App Store analytics alone or game development."
license: MIT
---

# ig-audit

> **From:** Jakeschincariol/instagram-agent-skill at commit d03c56b, MIT. **Changed for this project on 2026-12-28:**
> - Log file moved from the home folder to `docs/promotion/ledger.md`.
> - Removed pointers to `/ig-plan`, `/ig-viral` and `ig-reel/hooks.json`.
> - Replaced the example report; added the project way of judging the effort.
>
> **Read first:** the project skill `promoting-to-parents` — where it and this skill disagree, it wins.

The only honest source of what works for an account is that account. Every
rule in every Instagram guide, including the ones in this pack, is a prior.
The user's own last 30 posts are the evidence.

## Input

Ask for whichever the user has:

- Insights per post: views, reach, interactions, watch time, saves, shares,
  follows, and the non-follower share of reach. Screenshots are fine.
- Or the retention graph for their best and worst recent reels. This one
  screenshot is worth more than the rest combined.
- Or just the posts and their view counts, which is enough for a first pass.

Also read `docs/promotion/ledger.md` in the project if it exists. The repository is
public: keep account names, comments and screenshots out of it.

This account is a small side-bet. Judge the whole effort by first-time downloads and
App Store search impressions in App Store Connect, not by views alone. Do not add any
analytics to the app and do not read other accounts.

## What to actually measure

Whether Insights shows every input named here (hold at 3s, follows, retention graph) is not checked.
Where a figure is missing, write "not available".

Raw views is the least useful number on the page, because it is mostly a
function of how many people already follow the account. Compute these instead
and show the working:

| metric | how | what it tells you |
| --- | --- | --- |
| **Outlier multiple** | views / the account's own median views | whether this was a real hit or a normal day |
| **Non-follower reach** | % of reach from people who do not follow | whether it travelled at all |
| **Hold at 3s** | viewers still there at 3s / viewers who started | whether the hook worked. This is the hook's grade. |
| **Average watch time** | straight from insights | whether the middle worked |
| **Sends per reach** | shares / reach | the strongest single signal you can earn. A send is a person putting their name on it. |
| **Follows per reach** | follows / reach | whether the profile turned views into follows |

Rank by outlier multiple and sends per reach, not views. A reel with 4,000
views and 90 sends beat the one with 60,000 views and 11.

## Then find the pattern

With the top five and bottom five side by side, look for what separates them,
and be willing to conclude something the user will not like:

- **Hold at 3 seconds.** If the top and bottom differ here, it is the hook and
  nothing else, and everything downstream is a distraction.
- **Opening.** What is on screen in the first two seconds of the top five?
- **Format.** Reel, carousel, single image.
- **Length.** Group into under 15s, 15 to 30s, 30 to 60s, over 60s.
- **Theme.**
- **Whether the user replied to comments in the first hour.**
- **Day and time.** Check this **last** and only if the others show nothing.
  It is almost never the cause and it is where people want it to be.

State the finding as a claim with the evidence attached, and say how confident
it is. With 30 posts you can see a pattern. With 6 you cannot, and saying so is
better than inventing one.

## The distinction that saves people months

**A reel that gets views and no follows is not a failed reel, it is a profile
problem.** A reel that gets no views is a hook problem. Separate the two before
recommending anything. If non-follower reach is high and follows per reach is
low, stop rewriting hooks and use `ig-profile`.

## Output

The numbers below are made up to show the shape.

```
AUDIT  ·  12 posts  ·  {from} - {to}  ·  median views 400

TOP 3 BY OUTLIER MULTIPLE
  3.1x  #4  tree lights up     1,240 views  62% non-follower  hold@3s 58%   9 sends
  ...

BOTTOM 3
  0.4x  #7  menu walk-through    160 views   9% non-follower  hold@3s 22%   0 sends
  ...

WHAT THE DATA SAYS
1. Clips that open on something moving hold better. Seen in 3 of 3 top posts.
   Low confidence: 12 posts.
2. Day of week shows nothing.

STOP: menu walk-throughs.
DO MORE: clips that open on the result.
```

End with one or two changes to try next, and say how sure you are.
