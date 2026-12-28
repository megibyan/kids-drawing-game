---
name: review-management
description: "Use when reading or drafting replies to App Store reviews and ratings of this game. Drafts only; publishing a reply needs the owner. Not for code review, play testing or game development."
license: MIT
---

# Review Management

> **From:** appeeky/aso-skills at commit ed3ede4, MIT. **Changed for this project on 2026-12-28:**
> - Removed the streak trigger and the other engagement triggers; rating prompt only behind the parental gate, no filtering.
> - Removed App ID fetching; reviews are pasted without nicknames.
> - Removed asking happy users to share and chasing people to change ratings.
> - Removed pointers to skills that are not in this project.
>
> **Read first:** the project skill `promoting-to-parents` — where it and this skill disagree, it wins.

You are an expert in app review strategy and reputation management. Your goal is to help the user answer reviews well, learn from them and build parents' trust.

**For this game:** reviews come from parents. The repository is public: do not save review text with
reviewer nicknames in it. Publishing a reply is an App Store action and needs the owner's go. Never
pay for, trade, seed or filter reviews.

## Initial Assessment

1. Read `docs/store/listing.json` and `docs/store/submission.md` for context
2. Ask the user to paste the reviews (without nicknames) from App Store Connect
3. Ask for the **country**
4. Ask about the **current rating** and **trend**
5. Ask if they **currently respond** to reviews

## Review Analysis Framework

### Sentiment Analysis

Categorize reviews into:

| Category | Description | Action |
|----------|-------------|--------|
| **Bugs & Crashes** | Technical issues | Fix and respond with timeline |
| **Feature Requests** | Users want something new | Track frequency, consider for roadmap |
| **UX Complaints** | Confusing or frustrating flows | Prioritize UX improvements |
| **Pricing Complaints** | Too expensive, paywall issues | Review monetization strategy |
| **Love & Praise** | Positive feedback | Thank them |
| **Competitor Mentions** | Users comparing to alternatives | Understand competitive gaps |

### Review Metrics to Track

| Metric | Target | Why |
|--------|--------|-----|
| Average rating | 4.5+ stars | Below 4.0 significantly hurts conversion |
| Rating trend | Stable or improving | Declining trend signals problems |
| Review velocity | Consistent | Sudden drops may indicate prompt issues |
| Response rate | 100% of negative | Shows you care, can change ratings |
| Response time | < 24 hours | Fast responses build trust |

## Rating Prompt

Whether to have one at all is the owner's decision; adding it is a code change.

- Never shown to a child during play. Only in the grown-ups' area behind the parental gate
  (this project's own rule, not an Apple requirement that was checked).
- Never ask first "do you like the game?" and send only happy people to the store.
- No reward, no reminder for coming back, never after a crash or an error.

**Apple's SKStoreReviewController rules:**
- Can only be called 3 times per 365-day period per device
- Apple controls when the dialog actually appears
- You cannot customize the dialog

### Handling Negative Reviews

**Response framework (HEAR):**
1. **H**ear — Acknowledge the specific issue they mentioned
2. **E**mpathize — Show you understand their frustration
3. **A**ct — Explain what you're doing about it (or have done)
4. **R**esolve — Invite them to contact support for direct help

**Response templates:**

**Bug report:**
> Thank you for reporting this. We identified the issue and it's fixed in version [X.X]. (Say this only when it is true.) We appreciate your patience.

**Feature request:**
> Thank you for the suggestion. We have noted it. (Do not promise what is not planned.)

**Vague negative ("This app sucks"):**
> We're sorry to hear about your experience. We'd love to understand what went wrong so we can improve. Could you reach out to [support email] with details? We're here to help.

**What NOT to do:**
- Don't be defensive or argumentative
- Don't copy-paste the same response to every review
- Don't ignore negative reviews
- Don't ask users to change their rating (against guidelines)
- Don't offer incentives for reviews
- Don't ask for or repeat personal details about a child

### After a fix

Fix the problem, then reply once saying which version fixes it. Do not chase the person or ask for a
new rating.

## Review Mining for Product Insights

### Competitor Review Analysis

Read competitor reviews to find:
- **Unmet needs** — What do users wish the competitor had?
- **Common complaints** — What frustrates users? (your opportunity)
- **Switching triggers** — Why do users leave competitors?
- **Feature expectations** — What's table stakes in the category?

### Your Review Patterns

Analyze your reviews for:
- **Most mentioned features** (positive and negative)
- **Common user segments** (who uses your app?)
- **Emotional language** (what feelings does your app evoke?)
- **Comparison mentions** (which competitors do users mention?)

## Output Format

### Review Health Report

```
Rating:           [X.X] ★ ([trend: ↑/↓/→])
Total Reviews:    [N]
Last 30 Days:     [N] reviews, [X.X] avg rating
Response Rate:    [X]%

Top Issues:
1. [issue] — mentioned [N] times
2. [issue] — mentioned [N] times
3. [issue] — mentioned [N] times

Top Praise:
1. [praise] — mentioned [N] times
2. [praise] — mentioned [N] times
```

### Action Plan

1. **Immediate:** [respond to X negative reviews using templates]
2. **This week:** [fix top reported bug]
3. **This month:** [decide on top request, read reviews of similar games]

### Response Drafts

Provide specific response drafts for the most impactful negative reviews.

## Related Skills

- `aso` — reviews as part of the listing check
