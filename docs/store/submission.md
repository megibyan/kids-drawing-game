# App Store Connect: answers and reasons

As of 2026-12-27, build 10. Checked against the code and Apple's live pages of the same day. No lawyer has looked at this.
Texts for the store: `listing.json`. Privacy: [PRIVACY.md](../../PRIVACY.md), public at `https://wakeydoodle.com/privacy/`. Help: [SUPPORT.md](../../SUPPORT.md), public at `https://wakeydoodle.com/support/`. The site is built from these two files by `site/build.mjs` and uploaded by hand, so a change to either needs a new upload.

## Before submitting

| | What | Why |
|---|---|---|
| **Must** | A link to the privacy policy inside the app | Guideline 5.1.1(i): "in the App Store Connect metadata field and within the app in an easily accessible manner". The app has short sentences behind the gear, no link and no full text. A link out needs a parental gate (1.3) |
| **Must** | Privacy and help pages on the game's own website | Their addresses go into App Store Connect: `https://wakeydoodle.com/privacy/` and `https://wakeydoodle.com/support/`, live since 2026-12-28 (all pages answered from the Mac). Whether App Store Connect already holds these two addresses was not looked at |
| **Must** | The build has the seven languages | The texts promise it. In work on 2026-12-27, not in build 10 |
| **Must** | Screenshot 6 (little tasks) | A caption exists, a picture does not |
| Should | A harder gate than press and hold | The gear opens after 1.3 to 1.4 s. Apple calls gates "adult-level tasks"; a child can hold a button. Needed at the latest for a link |
| Should | The mirror card also names the shape of the face | It says "its hair, its skin, its eyes" stay. Numbers for the shape of the face stay as well (`SHAPE` in `likeness.js`) and go to iCloud when that is on |
| Should | Support contact that is not only a public page | Apple: the support address "must lead to actual contact information (legal address, email address, telephone number), as may be required by local law" |
| Should | "Clear everything" in Christmas renamed | It clears only the Christmas world |
| Should | Version number 1.0.0 | The project says 0.1.0 |

## App information

| Question | Answer | Reason |
|---|---|---|
| Name, subtitle | `listing.json` | "Malwunder" in German, "Wakey Doodle" elsewhere |
| Primary language | English (U.S.) | Shown where no translation exists |
| Primary category | **Education** | Of the first 20 results, Education is primary in 13 ("drawing for kids", US), 16 ("malen für kinder", DE), 16 ("dessin enfant", FR), 16 ("儿童画画", CN). Apple's examples: "early learning ... colors ... crafts". The little tasks count, compare and name shapes |
| Secondary category | **Entertainment** | The most common pair in all four lists (7, 7, 8 and 9 of 20). Apple's examples: "art creation" |
| Why not Games | | 1 to 3 of 20 in those lists. In China mainland a game needs an approval number |
| Side effect | | With Entertainment the app counts towards Apple's Time Allowance for that category |
| Content rights | **No third-party content** | Drawings are the child's, sound is made in code (`sound-made.js`), pictures are renderings of the game, fonts are the system's. three.js is code under the MIT licence |
| Licence agreement | Apple's standard one | Nothing special is needed |
| Privacy policy address | `https://wakeydoodle.com/privacy/` | Required for every app |
| Trader in the EU (DSA) | **Owner decides** | A legal statement about the owner. A trader's address, phone and e-mail are shown in the store |
| China mainland | **On** (owner's decision, 2026-12-27) | Both compliance forms are answered with "No": no security assessment needed, and no service that generates content with AI (the mirror measures a face on the device and sets our own drawn doll; the voices that read the tasks were made with AI beforehand and are finished recordings in the app). No ICP number is entered. The app contacts no server of ours. Whether Apple or an authority asks for an ICP or NPPA number is still unverified; if so, only China is held back |
| Vietnam | **On** | Games there need a licence. The category is Education, but Apple may still ask for one; if so, take Vietnam out |
| Regulated medical device | Not one | No such category and no medical content |

## Age rating questionnaire

Field names are those of the App Store Connect API (`AgeRatingDeclaration`). Expected result: **4+**.

| Field | Answer | Reason |
|---|---|---|
| `parentalControls` | **No** | Apple means tools to "monitor, manage, or restrict a child's access to in-app content or features that may not be suitable". The gear holds settings and permissions, without a code. "Yes" would promise more on the store page. "Yes" can be argued, because mirror and microphone are locked |
| `ageAssurance` | **No** | The three cakes choose the level of the tasks. Nobody's age is confirmed and nothing is locked by it |
| `unrestrictedWebAccess` | **No** | The web view loads only bundled files (`app://`); every other navigation is cancelled |
| `userGeneratedContent` | **No** | Apple means "broad distribution of content created by users". Drawings stay on the device or in the family's own iCloud |
| `socialMedia` | **No** | No feed and no other users |
| `socialMediaAgeRestricted` | **No** | There is nothing to restrict |
| `messagingAndChat` | **No** | Nobody can be written or spoken to |
| `sharedLocation` | **No** | No location is asked for |
| `advertising` | **No** | None, and no advertising code |
| `profanityOrCrudeHumor` | None | |
| `horrorOrFearThemes` | None | Friendly dinosaurs, a volcano as scenery |
| `alcoholTobaccoOrDrugUseOrReferences` | None | |
| `datingAndRelationships` | **No** | |
| `medicalOrTreatmentInformation` | None | |
| `healthOrWellnessTopics` | **No** | No advice on food, sport or health |
| `matureOrSuggestiveThemes` | None | Dolls wear a long-sleeved suit under everything |
| `sexualContentOrNudity`, `sexualContentGraphicAndNudity` | None | |
| `violenceCartoonOrFantasy`, `violenceRealistic`, `violenceRealisticProlongedGraphicOrSadistic` | None | Nobody is fought or hurt |
| `gunsOrOtherWeapons` | None | Nothing ready-made. A child could draw one |
| `gambling`, `lootBox` | **No** | |
| `gamblingSimulated`, `contests` | None | No points, ranks or prizes |
| `kidsAgeBand` | **5 and under** | see below |
| `ageRatingOverrideV2`, `koreaAgeRatingOverride` | None | |
| `gracRatingClassificationNumber` | empty | Only for apps rated by the Korean board |
| `developerAgeRatingInfoUrl` | empty | Optional |

### Made for Kids: which band

**5 and under.** It cannot be changed once the app is approved.

- Apple places apps "based on their primary audience". The game is built for children who cannot read: pictures, big buttons, taps and simple drags.
- What suits a child of 4 suits one of 7. The other way round the store would promise something for readers.
- Seven of ten similar drawing apps read in the US store show "Made for Ages 0–5"; the other three showed no band.

**Against it:** two of three age groups of the tasks (5-6, 7-8) lie partly or wholly above the band, and parents of older children may pass by. If the owner wants
the game to grow towards school children, 6-8 is the choice, and it has to be made now.

## Privacy label

**Data Not Collected.** Tracking: no.

Apple: "collect" means "transmitting data off the device in a way that allows you and/or your third-party partners to access it" for longer than the request needs.

| What | In the code | Collected? |
|---|---|---|
| Drawings, photos, looks, counters | files in the app; with iCloud on also one record in the private CloudKit database | No. Apple: "Only the user can access their private database, by default ... isn't visible in the developer portal" |
| Camera in the mirror | `Face.swift`: ARKit or front camera and Vision, in memory | No |
| Voice | `Voice.swift`: files in the app, outside backups and iCloud | No |
| Age group, task levels | `play-learn` in the app's files, not in the iCloud record | No |
| Network | no address in `game.js` except two XML names; three.js brings unused loaders. A run through all four worlds in Chrome asked for nothing but the two bundled files | No |
| Diagnostics | no such code. Apple's own reports are Apple's | No |

`PrivacyInfo.xcprivacy` says the same: no tracking, nothing collected, system boot time with reason 35F9.1.

## Version page

| Question | Answer | Reason |
|---|---|---|
| Support address | `https://wakeydoodle.com/support/` | See the contact point above |
| Marketing address | empty | Optional |
| Copyright | **Owner enters it** | Year and name of the rights holder; not written here: personal data stays out of this repository |
| What's new | empty | Not available for a first version |
| Sign-in needed | No | No account |
| Export compliance | **No non-exempt encryption** | `ITSAppUsesNonExemptEncryption` is `false`. No encryption of its own; iCloud uses that of the system |
| Release | By hand | The owner chooses the day |
| Contact for the review | **Owner enters it** | Private, never in this repository |

## Purchases

Four non-consumable in-app purchases. Christmas is free; each of the other worlds is unlocked once, or all three together. No subscription. The price comes from the App Store and is nowhere in the code.

| Product | Unlocks |
|---|---|
| `app.treeidrew.game.world.garden` | Garden with animals |
| `app.treeidrew.game.world.wild` | Dinosaurs and unicorns |
| `app.treeidrew.game.world.dress` | Dress-up |
| `app.treeidrew.game.world.all` | All three. Made so that one code can open everything; offered behind the gear while none is unlocked |

| Rule | How it is met |
|---|---|
| Parental gate (1.3) | Buying, restoring and codes lie behind a multiplication of a one-digit and a two-digit number (72 to 171), typed on a number pad. New every time, never remembered; three wrong answers close it |
| Nothing that lures a child | The picture of a locked world has a small padlock. No price, no sale words, no countdown. Prices appear only after the gate |
| Restore (3.1.1) | "Restore purchases" on the same page |
| Codes | "I have a code" opens the sheet of the App Store (offer codes). No codes of our own |
| Refund | The world is locked again; the drawings stay on the device |
| Drawings from before | Whoever made something in a world while it was open finds it again after unlocking. The page for grown-ups says so |
| China mainland | With that storefront nothing is sold and every world is open: one switch, `freeIn` in `ios/App/Shop.swift` |

The reviewer reads how to get there in the notes below, under PURCHASES.

## Notes for the reviewer

Up to 4000 bytes. Paste as it is, once the privacy link is in the build; the first bracket has to be replaced.

```text
Wakey Doodle is a drawing game for young children. The child draws a shape and it comes alive in 3D. No account, no sign-in, no ads, no analytics, no third-party SDK that sends data. The Christmas world is free; three further worlds are one-time in-app purchases (non-consumable) behind a check for grown-ups. The game works offline.

LINKS
There is no link out of the app. The privacy policy can be read in the app itself: hold the gear, scroll down, tap "Privacy policy".

FIRST START
1. Three cakes ask for an age group (3-4, 5-6, 7-8). It only sets the level of the little tasks and stays on the device. The arrow skips it; then no tasks come.
2. Choose one of four worlds: Christmas, garden, dinosaurs and unicorns, dress-up. The picture button at the top left leads back to this choice.
3. Draw a closed shape with one finger and tap the green check mark.

PURCHASES
On the page with the four worlds (picture button at the top left) tap a picture with a padlock. A card "For grown-ups" asks a multiplication as the parental gate: type the answer, tap the check mark. The next page shows the world, its price, the other locked worlds, "I have a code" (the App Store's own sheet) and "Restore purchases". Also: hold the gear, "Worlds", "Manage worlds"; the gate is asked there too. It is asked every time and closes after three wrong answers. No account.

GROWN-UPS' SETTINGS
Press and HOLD the small gear for about 1.5 seconds. A short tap only shows a hint. There: language, help with drawing, little tasks, iCloud, clearing a world; in the dress-up world also the magic mirror and voice recording.

LITTLE TASKS
After about 5 minutes of active play a friend shows a bubble with a question mark at the top. Tap it to open the task. It never opens by itself. A wrong answer brings a hint, then help. There are no points. Off, 5 or 10 minutes: behind the gear.

CAMERA (two uses)
a) Magic mirror: dress-up world, tap the golden mirror or the button "Me as a doll". A card for grown-ups explains it; press and hold "Press and hold to allow", then iOS asks. Rub the mirror with a finger: a cartoon doll that looks like the child appears and copies the face.
b) Photo on a drawing: while painting a thing, tap the photo button and choose or take a picture (system picker).

FACE DATA
The mirror uses ARKit face tracking where available, otherwise the front camera with the Vision framework. Everything runs on the device in memory. No camera picture and no face mesh is saved, logged or sent. Only the look of the doll is saved: colours of skin, hair and eyes, hair style, brows, beard, glasses and some rounded numbers for the shape of the face. It is kept with the child's drawings until the user changes it, clears it or deletes the app, and is copied to the user's own private iCloud database only if iCloud is switched on. It is not used to identify anybody, nor for advertising, tracking or data mining, and is not shared with us or third parties.

MICROPHONE
Dress-up world: tap the pink microphone in the first row of buttons. The first time a card for grown-ups explains it (press and hold), then iOS asks. Speak; the doll says it back at once. This recording is 12 seconds at most, is replaced by the next one and is deleted when you go back. The same microphone is in "Your own play": choose a story and a scene, tap the microphone, then the red button; 30 seconds at most. It records only while a moving microphone and the red square are shown. Recordings stay on the device and can be deleted behind the gear.

PHOTOS (add only)
Tap the camera, then press and hold the button with the arrow to save a picture card.

ICLOUD
Optional and off by default. Gear, "Go on playing on other devices (iCloud)". It uses the private CloudKit database of the user's Apple Account. We cannot read it.

AGE BAND
Made for ages 5 and under: no reading is needed to play. Older children can go on with harder tasks.
```

## Not checked
- The questionnaire itself in App Store Connect (it needs a login); its order and wording may differ from the help pages.
- Whether a reviewer accepts press and hold as a parental gate, or the question for an age group (5.1.4 speaks of birth dates).
- Rules for games and children's apps outside the EU and the US; whether privacy or consumer law asks the developer for a name and address on the policy page.
- iCloud, camera, microphone and voices on a real device: read in the code only.

## Sources
Apple, read on 2026-12-27: [age rating definitions](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions),
[set an age rating](https://developer.apple.com/help/app-store-connect/manage-app-information/set-an-app-age-rating),
[API fields](https://developer.apple.com/documentation/appstoreconnectapi/ageratingdeclaration), [review guidelines](https://developer.apple.com/app-store/review/guidelines/),
[kids](https://developer.apple.com/kids/), [app privacy details](https://developer.apple.com/app-store/app-privacy-details/),
[private database](https://developer.apple.com/documentation/cloudkit/ckcontainer/privateclouddatabase),
[app and compliance information](https://developer.apple.com/help/app-store-connect/reference/app-information/app-and-compliance-information),
[version information](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information).
[Categories](https://developer.apple.com/app-store/categories/), read on 2026-12-25. Store data: iTunes Search API, search suggestions and US store pages, 2026-12-27.
