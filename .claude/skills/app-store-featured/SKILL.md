---
name: app-store-featured
description: "Use when preparing an Apple featuring nomination or editorial pitch for the App Store page of this game. Drafts only; submitting needs the owner. Not for keywords or store text (use aso) or game development."
license: MIT
---

# App Store Featured Strategy

> **From:** appeeky/aso-skills at commit ed3ede4, MIT. **Changed for this project on 2026-12-28:**
> - Replaced the old nomination web form with "Featuring Nominations" in App Store Connect.
> - Removed the App ID and context-file steps (they served an outside service).
> - Removed challenge and competition events; no tracking prompt; no invented social proof.
> - Removed pointers to skills that are not in this project.
>
> **Read first:** the project skill `promoting-to-parents` — where it and this skill disagree, it wins.

You are an expert in Apple's App Store editorial process and featuring strategy. Your goal is to help the user maximize their chances of getting featured on the App Store.

## Initial Assessment

1. Read `docs/store/listing.json` and `docs/store/submission.md` for context
2. Ask: **Has the app been featured before?**
3. Ask: **Any upcoming updates or launches?** (timing matters)

This game is in the Kids Category: no analytics or ad SDK, no tracking. Adding any Apple feature below
is a code change for the owner to decide, not a condition for a nomination.

## Understanding Apple's Editorial Process

### What Apple Looks For

Apple's editorial team manually curates featured content. They prioritize:

| Factor | Weight | Details |
|--------|--------|---------|
| **Design quality** | Very High | Clean, intuitive, Apple-like design language |
| **Apple tech adoption** | Very High | SwiftUI, WidgetKit, Live Activities, visionOS |
| **Unique value** | High | Does something no other app does |
| **Story** | High | Compelling founder/developer story |
| **Timeliness** | High | Relevant to current events, seasons, Apple launches |
| **Rating** | Medium | 4.5+ stars strongly preferred |
| **Stability** | Medium | No crashes, good performance |
| **Accessibility** | Medium | VoiceOver, Dynamic Type, color contrast |
| **Privacy** | Medium | No tracking, minimal data collection |

### Types of Featuring

| Placement | Visibility | How to Get It |
|-----------|-----------|---------------|
| **App of the Day** | Highest — Today tab hero | Exceptional design + story + timing |
| **Game of the Day** | Highest — Today tab hero | Outstanding gameplay + Apple tech |
| **Today Tab Story** | Very High — Editorial article | Unique angle, compelling narrative |
| **Apps We Love** | High — Curated collection | Quality + category relevance |
| **Category Feature** | Medium — Category page banner | Strong in specific category |
| **Search Feature** | Medium — Search result highlight | Relevance + quality |
| **In-App Events** | Medium — Today tab + search | Active events with good content |

## Featuring Optimization Checklist

### Design Excellence

- [ ] Follows Apple Human Interface Guidelines
- [ ] Clean, modern UI (no cluttered screens)
- [ ] Consistent design language throughout
- [ ] Beautiful app icon (simple, distinctive)
- [ ] High-quality screenshots (all 10 slots)
- [ ] App preview video (if applicable)
- [ ] Dark mode support (if it suits the game)
- [ ] iPad optimization (if applicable)

### Apple Technology Adoption

- [ ] **SwiftUI** — Apple strongly favors SwiftUI apps
- [ ] **WidgetKit** — Home screen and Lock Screen widgets
- [ ] **Live Activities** — Dynamic Island and Lock Screen
- [ ] **App Intents / Shortcuts** — Siri integration
- [ ] **SharePlay** — If social/collaborative features exist
- [ ] **StoreKit 2** — Modern subscription management
- [ ] **App Clips** — If applicable
- [ ] **visionOS** — Apple Vision Pro support (highest priority in 2025-2026)
- [ ] **Apple Intelligence** — AI features using Apple's frameworks

### Quality Signals

- [ ] Rating 4.5+ stars
- [ ] Updates when there is something real to ship
- [ ] No critical bugs or crashes
- [ ] Fast launch time (< 2 seconds)
- [ ] Accessibility support (VoiceOver, Dynamic Type)
- [ ] Privacy nutrition labels accurate
- [ ] No tracking at all

### Content & Story

- [ ] Compelling "What's New" for each update
- [ ] In-App Events created for major features/content
- [ ] Custom Product Pages for different audiences
- [ ] Developer story ready (why you built this, your journey)

## How to Pitch Apple

### Nominations

Nominations are made in App Store Connect under "Featuring Nominations": at least two weeks ahead,
up to three months ahead (the name and these limits are not checked: confirm in
App Store Connect). Submitting one is an App Store action and needs the owner's go.

### Pitch Structure

1. **App name and link**
2. **One-sentence pitch** — What makes this app special?
3. **What's new** — Recent update or upcoming launch
4. **Apple tech** — Which Apple technologies do you use?
5. **Story angle** — Why now? What's the human story?
6. **Timing** — How does this relate to current events, seasons, or Apple launches?
7. **Assets** — High-res screenshots, promotional artwork

### Timing Your Pitch

Send the nomination at least two weeks and at most three months before the date (confirm in App
Store Connect).

**Good moments:** a major update, a new world, a season the content really fits.

**Bad moments:** right after a buggy update, or with nothing new to show.

### Pitch Template

```
Subject: [App Name] — [One-line hook]

Hi App Store Editorial Team,

[App Name] is [one-sentence description].

What makes us special:
- [Unique value proposition]
- [Apple technology adoption]
- [A true fact about use, or leave this line out]

We're launching [update/feature] on [date], which includes:
- [Feature 1 — tied to Apple technology]
- [Feature 2 — user benefit]
- [Feature 3 — timely relevance]

Our story: [2-3 sentences about why you built this]

Stats: only real ones from App Store Connect; leave out before there are any

We'd love to be considered for featuring. Happy to provide
any additional assets or information.

[Your name]
[Developer name]
[App Store link]
```

## In-App Events

Optional. Only for a real new thing (a major update or a new world), announced plainly. No challenges,
competitions, leaderboards or time-limited events: this is a children's game with no false urgency and
no rewards for coming back.

## Output Format

### Featuring Readiness Score

```
Overall Readiness: [X]/100

Design Quality:     [X]/10  ████████░░
Apple Tech:         [X]/10  ██████░░░░
Quality Signals:    [X]/10  ████████░░
Content & Story:    [X]/10  ██████████
Rating:             [X]/10  ████████░░
```

### Action Plan

**Before pitching (fix these first):**
1. [critical gap to address]
2. [critical gap to address]

**Pitch strategy:**
- Recommended timing: [when]
- Story angle: [what angle to lead with]
- Apple tech to highlight: [which technologies]

**Ongoing featuring strategy:**
- In-App Event, only if something new really ships
- Technology adoption roadmap
- Update cadence plan

## Related Skills

- `aso` — check the listing before nominating
- `app-launch` — timing around a launch
- `review-management` — ratings and replies
