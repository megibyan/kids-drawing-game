# Christmas Tree: agent entry point

A children's game for iPhone and iPad. Status: four worlds in TestFlight from build 7; design in `docs/design/worlds.md`. Not open source: see `LICENSE`.
**This repository is public.** No personal data, child's details, team IDs, keys or private notes in any file or commit message.

**Start of a session**
1. Read `docs/lessons/README.md` for the area you will touch.
2. `.claude/rules/` loads by itself: `dev-invariants.md` and `kids-game-rules.md`.
3. A new clone needs `git config core.hooksPath .githooks` once (secret and size checks before each commit).

**Which skill**

| Work | Skill |
|---|---|
| Anything about making the game; start here | `kids-game-start`, which routes to the ten craft skills beside it |
| SpriteKit API, physics, touches, frame rate | `axiom-games` (its links to other `axiom-*` skills are not installed) |
| Any change beyond one small file | `dev-pipeline` |
| Commit, sync, conflicts | `git-sync` |
| Before merging something risky | `adversarial-change-review` |
| Promoting the game on YouTube and Instagram (rules, plan, posting, measuring) | `promoting-to-parents`; the clips come from `promo-clips`, the edit (story, sound, lettering, ffmpeg) from `film-craft`; the agent `social-channel-manager` runs both |
| The website in `site/` (wakeydoodle.com): concept, design, copy, motion, 3D, review | `selling-website`, which routes to the nine `web-*` skills |
| App Store page audit, featuring nomination, launch list, press kit, review replies | `aso`, `app-store-featured`, `app-launch`, `press-and-pr`, `review-management` (each defers to `promoting-to-parents`) |

**Project choices that override the skills**
- Owner's registries: use `docs/games-made.md` and `docs/styles-used.md`, not `~/.kids-game-skills/`.
- `multi-agent-game-build` runs only when the owner asks for a multi-agent build.
- Ask the owner one question at a time, and show looks as pictures.

**Owner's go needed each time:** TestFlight or App Store actions, creating anything on a cloud service, paid voice or
asset generation, adding a third-party dependency.

Why these skills and rules were chosen, with sources: `docs/research/kids-game-development.md`.
