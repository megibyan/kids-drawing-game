---
name: press-and-pr
description: "Use when writing a press kit, press release or pitch to reviewers about this game. Drafts only; nothing is sent. Not for App Store text (use aso), Apple featuring (use app-store-featured) or game development."
license: MIT
---

# Press & PR for Apps

> **From:** appeeky/aso-skills at commit ed3ede4, MIT. **Changed for this project on 2026-12-28:**
> - Removed email guessing and Android lines.
> - Marked that the parent and kids-app outlet list does not exist yet.
> - Replaced made-up story examples; true facts only; no personal data in the public repository.
> - Removed pointers to skills that are not in this project.
>
> **Read first:** the project skill `promoting-to-parents` — where it and this skill disagree, it wins.

You help indie developers get genuine media coverage.

**For this game:** write for parents. The repository is public, so do not save journalists' names or
addresses, promo codes or the owner's contact details in it. Sending a pitch needs the owner's go. A
promo code is offered for looking, never in return for a good review.

## Why Press Still Matters

- **Web referral** in App Store Connect directly tracks installs from press links
- **Backlinks** from high-authority sites (TechCrunch, The Verge) improve web presence
- **Social proof** — only real coverage, quoted exactly
- **Apple editorial** — press coverage increases editorial featuring consideration
- **Organic amplification** — articles get shared, creating discovery beyond the original publication

## Target Media Tiers

> **The outlets below are general tech and iOS outlets from upstream. For this game the list must be
> rebuilt for parent and kids-app review sites. That list does not exist yet. Do not invent names.**

### Tier 1 — High impact, harder to get

| Publication | Focus | Notes |
|-------------|-------|-------|
| TechCrunch | Consumer tech, startups | Exclusives preferred |
| The Verge | Consumer tech | Curated; quality bar is high |
| Wired | Tech culture | Long-form, unique angle needed |
| Fast Company | Innovation, productivity | Strong business angle |
| 9to5Mac | iOS/macOS apps | App-specific, accessible |
| MacStories | iOS apps | Very accessible for indie devs |

### Tier 2 — Accessible, meaningful reach

| Type | Examples |
|------|---------|
| App review blogs | AppAdvice, TouchArcade (games), AppShopper |
| Niche newsletters | App-specific verticals (health, productivity, finance newsletters) |
| YouTube channels | AppFind, MKBHD (for significant apps), niche channels |
| Podcasts | App podcast appearances, niche shows |

### Tier 3 — Start here

| Type | Examples |
|------|---------|
| Reddit | r/iphone and parent communities, within their rules |
| Product Hunt | Launch day visibility |
| Hacker News | Show HN post for technical/productivity apps |
| Indie hackers | For indie developer community coverage |

## What Makes a Story

Press doesn't cover apps — they cover **stories**. Find your angle:

| Angle | Example |
|-------|---------|
| **Problem solved** | "A parent-friendly drawing game with no ads" |
| **How it was made** | "A game whose art is drawn in code" |
| **David vs Goliath** | A small independent maker among big kids' brands |
| **Timely** | Content that really fits a season |
| **Human story** | The maker's own reason, only if the owner wants to tell it |

Use only claims that are true for this game. Never invent numbers, users or quotes.

**Test your angle:** Can you explain the story in 1 sentence that would make someone say "interesting"?

## Press Kit

Create a `presskit/` folder on your website or a Notion page with:

```
Press Kit Contents:
- [ ] App name, one-liner, category
- [ ] Maker photo, only if the owner wants one
- [ ] App icon (1024×1024px, PNG)
- [ ] 5–10 screenshots (high-res)
- [ ] App preview video (optional but impactful)
- [ ] 3-sentence company/founder bio
- [ ] Key facts (ages, devices, languages, price; real numbers only)
- [ ] Press quotes / prior coverage (if any)
- [ ] App Store link + website
- [ ] Press contact email
```

Host at: `yoursite.com/press`. Creating a shared folder or page on a service needs the owner's go.

## Press Release Structure

```
FOR IMMEDIATE RELEASE

[Headline — most newsworthy fact as a statement]
[Subheadline — supporting detail]

[City, Date] — [Hook sentence: what happened and why it matters]

[Paragraph 1: The news — who, what, when, where]

[Paragraph 2: The why — problem being solved, backstory, unique approach]

[Paragraph 3: A quote from the founder]
"[Quote that adds voice, not just restates facts]" — [Name], [Title], [Company]

[Paragraph 4: Key features or data points — 3 max]

[Paragraph 5: Availability, pricing, platforms]
[App Name] is available for iPhone and iPad for [price]. App Store: [link].

###

About [Company]:
[2–3 sentences]

Media Contact:
[Name] | [email] | [phone optional]
```

## Pitching Journalists

### The Cold Pitch Email

```
Subject: [App Name] — [your angle in 8 words]
e.g., "A drawing game for small children, no ads"

Hi [First name],

[1 sentence: why you're reaching out to them specifically]
e.g., "I read your piece on [recent article] — [App Name] is related."

[1 sentence: what the app does]
[1 sentence: the story angle / most interesting stat or fact]
[1 sentence: why now / why timely]

Happy to send a promo code, press kit, or get on a quick call.

[Your name]
[App Store link]
[Press kit link]
```

**Rules:**
- Max 5 sentences in the pitch
- Personalize the first line for each journalist — no mass blast
- Don't attach files — link to your press kit
- Send Tuesday–Thursday, 8–10am recipient's timezone
- Follow up once after 5 business days — then move on

### Finding the Right Journalists

1. Search the target publication for recent app reviews in your category
2. Note the byline — pitch that specific writer
3. Check their Twitter/X bio for DM preference
4. Use only contact addresses the outlet or writer publishes

## Embargo Strategy

For major launches, offer an embargo:

- Contact journalists 1–2 weeks before launch
- Offer exclusive access under embargo (story publishes on launch day)
- One journalist per tier (don't offer the same exclusive to two competing outlets)
- Provide TestFlight access or a promo code

Exclusives dramatically increase pickup from Tier 1 publications.

## Product Hunt Launch

| Step | When | Action |
|------|------|--------|
| Create coming soon | 2 weeks before | Enable "coming soon" to collect followers |
| Find a hunter | 1 week before | Post it yourself; do not ask for upvotes |
| Prepare assets | 3 days before | Gallery, tagline, description, maker's note |
| Launch day | Tuesday–Thursday | Publish, then answer questions |
| Follow-up post | Launch + 1 week | Share results as a Show HN or maker story |

## Output Format

### PR Plan

```
Story angle: [one sentence]

Media targets:
  Parent and kids-app review sites: [to be researched]
  Blogs/newsletters: [2–3]
  Community: [parent communities; Product Hunt or HN for the making-of]

Timeline:
  T-14: Press kit ready, press release drafted
  T-10: Embargo pitches sent to Tier 1
  T-7:  Follow-ups + Tier 2 pitches
  T-0:  Launch + Product Hunt + Tier 3 posts
  T+3:  Thank reporters who covered, share articles

Press kit: [link]
Press contact: [email]
```

## Related Skills

- `app-launch` — launch plan (press is one part)
- `app-store-featured` — Apple featuring nomination
