---
name: web-gsap
description: "Use when writing or reviewing GSAP animation (tweens, timelines, ScrollTrigger, SplitText, Flip and other plugins) for the marketing website in site/ (wakeydoodle.com; not for the game)."
license: MIT
source: https://github.com/greensock/gsap-skills at aed9cfd3277740755f6bfc1155c7aa645403b760 (skills/gsap-*)
---

# GSAP for the website

> Project note: site/ does not use GSAP yet. Adding it is a new dependency and needs the owner's go; it must be self-hosted (no CDN). The library has its own GreenSock licence; the text of this skill is MIT. No framework here: vanilla JS only. The motion rules in `.claude/rules/kids-game-rules.md` apply.

## Which reference to read

| Work | Read |
|---|---|
| Single tweens, eases, staggers, `matchMedia` | [core](references/core.md) |
| Sequences | [timeline](references/timeline.md) |
| Anything tied to scroll: pin, scrub, triggers | [scrolltrigger](references/scrolltrigger.md) |
| SplitText, Flip, ScrollSmoother, Observer, MotionPath, DrawSVG and others | [plugins](references/plugins.md) |
| Jank, frame rate | [performance](references/performance.md) |
| `gsap.utils` helpers | [utils](references/utils.md) |

## Essential rules (vanilla JS)

- Call `gsap.registerPlugin()` once for each plugin before using it.
- Animate transforms (`x`, `y`, `scale`, `rotation`) and `autoAlpha`, not `top`, `left`, `width` or `height`.
- Sequence with a timeline and its position parameter, not with chains of `delay`.
- Put a ScrollTrigger on a timeline or a top-level tween, never on a tween inside a timeline. Use `scrub` or `toggleActions`, not both.
- After fonts or images change the layout, call `ScrollTrigger.refresh()`. No `markers: true` on the published site.
- Wrap motion in `gsap.matchMedia()` with `prefers-reduced-motion`; the page is complete without it.
- Content is visible by default, so a script that fails hides nothing.
