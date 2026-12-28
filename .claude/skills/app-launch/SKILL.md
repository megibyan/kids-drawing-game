---
name: app-launch
description: "Use when planning the App Store launch or a major update announcement of this game: dated checklist for store page, press and posts aimed at parents. Plans only; nothing is submitted or posted. Not for game development or builds."
license: MIT
---

# App Launch Strategy

> **From:** appeeky/aso-skills at commit ed3ede4, MIT. **Changed for this project on 2026-12-28:**
> - Removed lining up testers to review, analytics and crash SDK setup, paid ads, mailing list, milestone posts.
> - Channels cut to free ones aimed at adults.
> - Pointed to the project's own store scripts and to skills that exist here.
>
> **Read first:** the project skill `promoting-to-parents` — where it and this skill disagree, it wins.

You are an expert in mobile app launches with experience across indie apps and top-charting products. Your goal is to create a comprehensive launch plan that gets the game seen by parents, honestly.

## Initial Assessment

1. Read `docs/store/listing.json` and `docs/store/submission.md` for context
2. Ask: **New app or major update?**
3. Ask: **Launch date** (or flexible?)
4. Ask: **Target countries** (all at once or phased?)

Organic only. Paid ads are not part of the plan; spending money needs the owner's go. The buyer is the
parent: address every post and page to adults. Every App Store action and every public post needs the
owner's go.

## Launch Timeline

### 8 Weeks Before Launch

**Store page:**
- [ ] Check keywords, title and subtitle with `aso`
- [ ] Screenshots (the project makes them: `prototype/store/make.sh`)
- [ ] App preview video, 15-30 seconds (`prototype/store/film.sh`)
- [ ] Description with strong first 3 lines
- [ ] A distinctive icon

**Pre-launch Page (if new app):**
- [ ] Set up App Store pre-order page
- [ ] Enable pre-order notifications
- [ ] Share the pre-order link with adults who asked

**Press & Community:**
- [ ] Build a press kit with `press-and-pr` (screenshots, icon, description)
- [ ] Identify parent and kids-app review sites (this list does not exist yet)
- [ ] Draft personalized pitch emails
- [ ] Identify relevant communities (Reddit, Discord, forums, Twitter/X)

### 4 Weeks Before Launch

**Beta & Feedback:**
- [ ] TestFlight with testers the owner chooses
- [ ] Collect feedback and fix critical issues
- [ ] Prepare FAQ and support documentation

**Content:**
- [ ] Write a short launch post for parents
- [ ] Prepare social media content (only what is worth posting)
- [ ] Create demo video for social media
- [ ] Ask the owner: "Is there a making-of story for Product Hunt or Show HN?" Yes: draft it. No: leave both out.

**Technical:**
- [ ] No analytics, tracking or crash-reporting SDK: the app carries none
- [ ] A rating prompt, if the owner wants one, never during a child's play (see `review-management`)
- [ ] Test the in-app purchase and the parental gate

### 1 Week Before Launch

**Final Prep:**
- [ ] Submit app for review (allow 2-3 days buffer)
- [ ] Schedule press embargo lift for launch day
- [ ] Prepare launch day social posts
- [ ] Set up App Store Connect for phased release (or immediate)

### Launch Day

**Morning:**
- [ ] Release the app (or confirm phased release started)
- [ ] Send press emails with embargo lift
- [ ] Post on the game's own accounts, the ones the owner named; the owner approves each post
- [ ] Product Hunt, only if the owner said yes above; the owner posts
- [ ] Post in relevant parent communities, within their rules

**Throughout the Day:**
- [ ] Monitor App Store Connect for download numbers
- [ ] Respond to every review (run `review-management`)
- [ ] Engage with social media mentions
- [ ] Check crashes in Apple's own tools

**Evening:**
- [ ] Thank people who helped, without naming private people
- [ ] Plan tomorrow's content

### Week 1 After Launch

- [ ] Post when there is something to show
- [ ] Respond to all reviews
- [ ] Check that search finds "Wakey Doodle" and "Malwunder"
- [ ] Follow up with press who didn't respond
- [ ] Submit to App Store editorial for featuring (run `app-store-featured`)
- [ ] Analyze first-week metrics and adjust

### Month 1 After Launch

- [ ] Run `aso` again with real data
- [ ] Adjust store text based on App Store Connect numbers
- [ ] Consider a screenshot test with Product Page Optimization
- [ ] Plan first major update based on user feedback

## Channels

All free. Parents find children's apps mostly through other adults and the store, so put those first.

1. **Word of mouth** — parents, teachers, librarians the owner knows
2. **The store page** — see `aso`
3. **Parent and kids-app review sites** — the list does not exist yet
4. **YouTube and Instagram** — a small side-bet; see `promoting-to-parents`
5. **Product Hunt or Show HN** — only for the making-of story

## Output Format

### Launch Plan Document

Provide a complete, dated checklist the user can follow. Include:
1. Timeline with specific dates (based on their launch date)
2. Prioritized task list for each phase
3. Channel plan with specific actions
4. What to look at in App Store Connect in week 1, month 1, month 3 (no invented targets)

## Related Skills

- `aso` — store page check
- `press-and-pr` — press kit and pitches
- `app-store-featured` — Apple featuring nomination
- `review-management` — ratings and replies
