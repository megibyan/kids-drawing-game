# Kids' game development on iOS: what was chosen and why

As of 2026-12-25.

## Engine: SpriteKit for 2D

- The iOS 27.3 SDK headers for SpriteKit contain no deprecation markers (checked locally in Xcode 27.3).
- Apple calls SceneKit "soft-deprecated" and points 3D work to RealityKit
  ([Apple](https://developer.apple.com/documentation/RealityKit/bringing-your-scenekit-projects-to-realitykit)).
- Not found: any Apple statement on SpriteKit's future. A 3D concept would change this choice to RealityKit.

## Skills

| Candidate | Decision | Reason |
|---|---|---|
| [Kids-Game-Skills](https://github.com/zakariaf/Kids-Game-Skills), MIT, commit `e725b3f` | Installed (11 skills) | The only free one found for children's games on SpriteKit; covers concept to review |
| [Axiom](https://github.com/CharlesWiltgen/Axiom), MIT, commit `1df6cbc` | Installed `axiom-games` only | SpriteKit mechanics and faults; the rest is general iOS |
| [swift-ios-skills](https://github.com/dpearson2699/swift-ios-skills) | Rejected | PolyForm Perimeter licence; overlaps Axiom |
| [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills), Apache-2.0 | Rejected | Godot, Unity, Unreal and web; no SpriteKit |
| [app-store-review-skill](https://github.com/safaiyeh/app-store-review-skill) | Not now | Useful before submission, not before |
| Paid kids' design skills on Agensi | Rejected | Paid, contents not inspectable |

Checked before installing Kids-Game-Skills: no network calls (its two voice and listening scripts are unfilled templates),
no hidden characters, its own validator passes, and its Swift examples typecheck (Swift 5 mode; one needs the `SafePlay` shim
it describes). **Weak points:** new, no stars, one author, one finished game. Its ages 6-9 rules are marked by the author as
unproven, and its numbers are design experience, not research.

## Evidence behind the rules

| Rule | Source | Confidence |
|---|---|---|
| Targets of 2 cm x 2 cm; tap, swipe and drag at 3-5; precise dragging is hard; allow tap and drag | [Nielsen Norman Group](https://www.nngroup.com/articles/children-ux-physical-development/) | Medium: a recommendation from observation; no miss rates given |
| Avoid multi-finger, double-tap and pinch; no text-only errors; most under 5 cannot read | [Google](https://developers.google.com/building-for-kids/designing-engaging-apps) | Medium: agrees with the above |
| Children miss small targets more than adults | [Woodward 2016](https://init.cise.ufl.edu/wp-content/uploads/sites/378/2017/05/Woodward-et-al-CHI2016_0.pdf) | Low here: search summary only, the paper did not load |
| Manipulative patterns to avoid | [Radesky 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9206186/): only 26 of 133 preschoolers' apps had none | High for the patterns; the sample is one group of 160 children |
| Learning is active, engaged, meaningful, social; unrelated effects distract | [Hirsh-Pasek 2015](https://www.psychologicalscience.org/publications/educational-apps.html) | Medium: summary read, not the full paper |
| Kids Category: 1.3 and 2.3.8 | [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) | High: read word for word |
| Kids Category: 5.1.4 | Same page | Medium: extracted by a tool; re-read before submission |
| Unused SDK code can cause rejection | [Expo forum](https://forums.expo.dev/t/app-rejected-by-app-store-on-kids-category-because-of-presence-of-code-collecting-analytics-or-ads/45243) and other developer reports | Low to medium: search summary of anecdotes |

**Where sources disagree:** one laboratory study found 2-3 year olds can rotate and scale with two fingers
([Nacher](https://riunet.upv.es/bitstream/handle/10251/64752/IJHCS-Nacher.pdf?sequence=2), search summary only). The rule stays
tap and drag, because what a child can do in a test is not what they find unprompted.

## Not carried over from DigitalGuide

Expo and React Native, Supabase, its CI workflows, its pull-request approval rules and its long command guard. They serve that
app's stack and second contributor. Its TestFlight release script is the model to adapt when there is a build to ship.
