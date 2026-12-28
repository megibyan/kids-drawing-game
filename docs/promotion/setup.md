# Setup kit: YouTube channel and Instagram account

As of 2026-12-28. You sign up by hand; everything to paste is below. After sign-up, do not write into this repository which handle was taken, any account address or any link to the accounts. One exception since 2026-12-28, at the owner's wish to have the links on the website: the public addresses of the channel and of the profile stand in `site/build.mjs`, nowhere else.

Marks in the checklist: **checked** = a primary page was read for the fact; **secondary** = a secondary source; **not checked** = no page was read. Menu names and click paths were **not checked** anywhere.

## 1. Names and handles

The owner chose the English name on 2026-12-28: use the first row. The German row is kept for the German text and clips.

| Answer | Channel and account name | Handle, in order of preference |
|---|---|---|
| English (the name everywhere outside German) | `Wakey Doodle` | 1. `wakeydoodle` 2. `wakeydoodleapp` 3. `wakeydoodlegame` |
| German | `Malwunder` | 1. `malwunder` 2. `malwunderapp` 3. `malwunderspiel` |

Availability cannot be known before sign-up. Take the first candidate that **both** platforms accept: check it on Instagram before confirming it on YouTube. If number 1 is gone on either, try number 2 on both, then 3. If all three are gone on one platform, stop and ask for new candidates.

## 2. YouTube channel page

**Name field**

- English: `Wakey Doodle: Drawing Game`
- German: `Malwunder: Malspiel in 3D`

**Description**, one box, the chosen language first. The limit of this field is not checked.

English:

```text
For parents: your child's drawing comes to life in 3D, and keeps its own shape.

Wakey Doodle is a drawing game for ages 3 to 8, on iPhone and iPad. This channel shows the game itself: what a drawing turns into in the garden, with dinosaurs and unicorns, at dress-up and at Christmas.

No reading is needed to play. No ads, no account. The Christmas world is free; each further world is a one-time purchase behind a check for grown-ups. No subscription.
```

German:

```text
Für Eltern: Was dein Kind malt, wird in 3D lebendig und behält seine eigene Form.

Malwunder ist ein Malspiel für 3 bis 8 Jahre, auf iPhone und iPad. Dieser Kanal zeigt das Spiel selbst: was aus einem Bild wird, im Garten, bei Dinos und Einhörnern, beim Verkleiden und an Weihnachten.

Zum Spielen muss niemand lesen. Keine Werbung, kein Konto. Die Weihnachtswelt ist kostenlos; jede weitere Welt ist ein einmaliger Kauf hinter einer Sperre für Erwachsene. Kein Abo.
```

**Channel keywords** (the keyword field, not the description)

```text
Wakey Doodle, Malwunder, drawing game, 3D drawing app, preschool drawing, drawing for ages 3 to 8, parents, Malspiel, Malen in 3D, Ausmalen, Malen mit Vorschulkindern, Eltern
```

**Profile links**

| Link title | Address |
|---|---|
| `Wakey Doodle on the App Store` / `Malwunder im App Store` | `__APP STORE CAMPAIGN LINK, ct=youtube__` |
| `Impressum` | `https://wakeydoodle.com/impressum/` |

- App Store link: neither the address nor the app id is in the repository. It comes from App Store Connect, where you make a campaign link with the campaign token `youtube` (the provider token `pt=` is filled in there). The game was in TestFlight when this was written; add the link only once it opens a public store page.
- Test before pasting: `curl -sIL "<link>" | grep '^HTTP' | tail -1` shows 200.
- Impressum: the page of the game's own site, live since 2026-12-28.

**Trailer, featured video, playlists, watermark:** none at sign-up; they need videos. Later: the `promo-clips` trailer as channel trailer.

## 3. Instagram profile

**Name field** (30 characters, not checked against an Instagram page)

- English: `Wakey Doodle | drawing game`
- German: `Malwunder | Malspiel in 3D`

**Bio** (150 characters, not checked against an Instagram page)

English:

```text
For parents: your child's drawing comes to life in 3D.
Ages 3–8 · iPhone and iPad
No ads. No account.
```

German:

```text
Für Eltern: Was dein Kind malt, wird in 3D lebendig.
3–8 Jahre · iPhone und iPad
Ohne Werbung. Ohne Konto.
```

**Links:** `__APP STORE CAMPAIGN LINK, ct=instagram__` (made like the YouTube one, token `instagram`) and `https://wakeydoodle.com/impressum/`.

**Professional account:** choose **Business**; category **App Page**, or **Video Game** if App Page is not offered. The choice is arbitrary and the category list is not checked. Show no contact button, address or phone number on the profile.

**Later, once there are posts:** pin three (the game in action; what it is; what a parent should know), highlights `What it is`, `Ages`, `Price`, `Privacy`, and a cover for every Reel.

Profile score by the `ig-profile` rubric is not given: there is no profile to score yet.

## 4. Pictures

Made from the app icon and `docs/images/`. They are build output in an ignored folder, so they are not in the repository.

| Use | File | Size |
|---|---|---|
| Profile picture, both platforms | `prototype/out/promo/2026-12-28/profile.png` | 1024 x 1024; platform size not checked |
| YouTube banner, English | `prototype/out/promo/2026-12-28/banner-en.png` | 2560 x 1440, name and line inside the middle 1235 x 338 |
| YouTube banner, German | `prototype/out/promo/2026-12-28/banner-de.png` | the same |

The banner sizes come from the `yt-channel-optimizer` skill and were not checked against a YouTube page. In the round crop the far end of the crayon and a little of the drawn line are cut; the figure is whole.

## 5. Checklist

### YouTube first

| | Step | Source | Waits on you |
|---|---|---|---|
| [x] | 1. Create a new Google account used only for the game (the owner's answer of 2026-12-28). Check that this account, and no other, is signed in before the next step | rule of the project | |
| [x] | 2. Create the channel, named for the game (section 1) | not checked | name language |
| [x] | 3. Set the handle | not checked | |
| [x] | 4. Upload `logo-round.png` (the icon fitted to the round crop; `profile.png` is the icon as it is) and the banner | not checked | |
| [x] | 5. Paste description and keywords (section 2) | not checked | |
| [ ] | 6. Get "advanced features" for the channel; needed for the Related video link and for links in descriptions | need: checked; how to get it: not checked | |
| [x] | 7. Leave the channel-wide audience setting open, so that "made for kids" is chosen for each video | not checked | answered per video, before each upload |
| [ ] | 8. Add the App Store link as a profile link (up to 14) | checked | store page must be public |
| [x] | 9. Add the Impressum link as a profile link | secondary (a link to the site's Impressum is reported to be enough; no lawyer has looked) | **Yes: which Impressum page** |

Two facts for later uploads (checked): links in Shorts descriptions and comments are not clickable; the path is Short, "Related video", trailer, link in the trailer's description.

### Then Instagram

| | Step | Source | Waits on you |
|---|---|---|---|
| [x] | 1. Sign up a new Instagram account with the address of the game's new Google account, linked to no Facebook profile and no private Instagram account (the owner's answer of 2026-12-28) | rule of the project | |
| [x] | 2. Create the account with the same handle | not checked | |
| [x] | 3. Switch it to a professional account (section 3) | checked that the API needs it; the steps: not checked | |
| [x] | 4. Upload `logo-round.png`; paste name field and bio | not checked | name language |
| [ ] | 5. Add the App Store link as a profile link (up to five; links in captions are not clickable) | secondary | store page must be public |
| [ ] | 6. Add the website and the Impressum link, in the Instagram phone app: the web page refuses with "Editing your links is only available on mobile" (seen 2026-12-28) | seen on the page | the owner, on the phone |

There is no "made for kids" switch for an Instagram post as far as the pages read go; not checked beyond them.

No Google Cloud project and no Meta developer app is needed for uploading by hand.

**Nothing is posted** until the Impressum is answered, the App Store link answers 200, and you have approved the batch.

## 6. Still open

- App Store campaign links (`youtube`, `instagram`).
- The two Instagram profile links (phone app only).
- YouTube: the phone check for intermediate features, then one of the checks for advanced features.
- More than two clips need new shots.
