---
name: promo-clips
description: "Makes the video files for promoting this game: films the game with the project's own film pipeline, cuts clips from the shots, reframes them to 1080 x 1920 for YouTube Shorts and Instagram Reels and to 1920 x 1080 for the trailer, lays word cards over them and checks every file. Use when a promo clip, Reel, Short, trailer, cover or a refreshed App Store preview video is needed. Not for what the words may say or when to post (promoting-to-parents), not for store screenshots and not for changing the game or its film tooling (dev-pipeline)."
---

# Promo clips

Every clip comes from the project's own films of the game. Words and posting are governed by [promoting-to-parents](../promoting-to-parents/SKILL.md); read it first.

Rejected: third-party video skills. One drives a binary that cannot be read, several are made for talking heads or generated video, one has no licence file, and the project already films itself ([list](../promoting-to-parents/references/left-out.md)).

## The pipeline (read from the files; do not edit them here)

| File in `prototype/store/` | What it does |
|---|---|
| `film.sh` | `store/film.sh [out folder] [language ...]`, with `DEV="phone ipad"`, `FILM=shots` or `join`, `FRESH=1`. Bundles the game, takes the shots (two browsers at a time), compiles `film.swift` to `out/film/join`, photographs the labels, joins, checks, makes a contact sheet |
| `film.mjs` | One shot, frame by frame on a stopped clock, 30 pictures a second, with the game's own sound. Knows `DEV=phone` (443 x 960 points) and `DEV=ipad` (1032 x 1376), both at 2x |
| `film-shots.mjs` | The shots (`SHOTS`), the cut (`CUT`), the labels (`TAGS`: "One-time purchase", "Free") |
| `film-tags.mjs` | The pages the labels are photographed from |
| `film.swift` | Joins shots, music and labels with AVFoundation: H.264 High 4.0, AAC stereo 48 kHz |

Results: `<language>-phone.mp4` (886 x 1920) and `<language>-ipad.mp4` (1200 x 1600), about 25 s, languages `en de fr it es ru zh`. Only the `task` shot shows words in the game.

Needs: Chrome, node, the Swift compiler, the packages in `prototype/package.json` (`esbuild`, `three`), and `ffmpeg` for the steps after filming.

Time limits in the scripts: 150 s for each shot, 40 s for each label. No limit for a whole run is written. Run `film.sh` in the background.

## Steps

1. **Film in a copy.** `film.sh` writes into the folder it stands in, so it never runs in the repository. Commands: [recipes.md](references/recipes.md#1-film-in-a-copy). If `prototype/node_modules` is missing, run `npm ci` in `prototype/` (restores the listed packages, adds none). A line with `FAIL` in the output stops the work.
2. **Cut the clips** with `out/film/join`, naming shots and pictures on the command line. No file changes. [recipes.md](references/recipes.md#2-cut-the-clips)
3. **Make the cards** (below). [recipes.md](references/recipes.md#3-cards)
4. **Make the vertical master.** See "Size".
5. **Make the trailer:** the whole `<language>-phone.mp4` on a 1920 x 1080 frame, so that YouTube does not treat it as a Short. [recipes.md](references/recipes.md#5-trailer)
6. **Check every file.** See "Checks".
7. **Keep the files:** copy them out of the work copy into `prototype/out/promo/<date>/` of the repository ([recipes.md](references/recipes.md#7-keep-the-files)), then fill the [package](../promoting-to-parents/references/package.md).

## How many clips

The plan asks for 8 clips of 15–30 s. A run on 2026-12-28 (Mac, `en`, phone) gave 1002 pictures in all shots without `music`: **33.4 s**. The author's rule: **no picture appears in two clips** (repeated material is not recommended to non-followers [S]). That allows two clips; both cuts are in the recipes. The trailer is not counted as a clip.

Count again after each filming (command in [recipes.md](references/recipes.md#count-the-material)). If the total is under 3600 pictures (8 x 15 s), **ask the owner: "The films hold N seconds of different pictures; eight clips need 120. Shall new shots be added to the game's film tooling, or shall we post only as many clips as there are?"**
- Add shots: a change to `film-shots.mjs` through `dev-pipeline`, not part of this skill. Then count again.
- Fewer clips: cut as many as the count allows and write the new number into `docs/promotion/plan.md`.

## Size: look, then decide

```bash
grep -nE '1080|540, *960' prototype/store/film.mjs
grep -n '1080x1920' prototype/store/film.sh
```

- **Both print a line:** the pipeline knows the size. Film with the `DEV` value written on the line `film.sh` printed, cut from those shots, and use that file as the source in recipe 4.
- **Either prints nothing** (the state on 2026-12-28): use the 886 x 1920 cut as the source in recipe 4.

Recipe 4 is the same in both cases; it also sets the loudness.

> Note: adding a native 1080 x 1920 size to `film.mjs` is a change to the game's tooling. It goes through the `dev-pipeline` skill and is not part of this skill.

## Words on the film

This ffmpeg has no `drawtext` and no `subtitles` filter [T]. A card is a transparent PNG made by headless Chrome and laid over the film [T].

- One card file per clip and language. Never two languages on one card.
- Every card begins "For parents:" (German "Für Eltern:").
- Text: the caption of that language in `docs/store/listing.json` (`en` → `en-US`, `de` → `de-DE`) **if it holds no order verb**; otherwise a new sentence written under the hard rules of `promoting-to-parents`. "Draw it. It comes alive!" holds one.
- If the owner answered "made for kids": no card names the App Store or getting the game.
- Never cover or remove the label "One-time purchase": it says which part must be bought.
- System font only, so the card needs no network.

## Checks after every render

Run [the commands](references/recipes.md#6-checks). Expected:

| Check | Short and Reel master | Trailer |
|---|---|---|
| Video | h264, High, level 40, 1080 x 1920, 30/1, yuv420p, progressive | the same, 1920 x 1080 |
| Audio | aac, 48000, 2 channels | the same |
| Duration | 15.0 to 30.0 s | the length of the source |
| Integrated loudness | -15 to -13 LUFS | the same |
| True peak | -1.0 dBFS or lower | the same |
| First of `moov` / `mdat` | `moov` | `moov` |
| One frame per language, opened and looked at | card inside the picture, every letter drawn, purchase label whole | the same |

The loudness and peak limits are the author's (arbitrary). The -14 LUFS target is a convention of the trade; no platform page was read for it [not checked].

**A file that fails a check is not handed over.** Name the environment beside each result: Mac, simulator or real device. All checks here run on the Mac; they say nothing about how a clip looks or sounds on a phone. Before the first post the owner watches one clip on a real device.

## Where files go

Finished clips are build output and are **not committed**: `prototype/out/promo/<date>/`. `prototype/.gitignore` holds `out/`. Confirm before writing; it must print a line:

```bash
git check-ignore -v prototype/out/promo/x.mp4
```

The root `out/` is **not** ignored; put nothing there.

## Needs the owner

- Any new dependency or tool.
- Any paid voice or asset.
- Publishing.
- To know: `film-tags.mjs` makes the label pages load the font Fredoka from fonts.googleapis.com, so filming makes a network call. State it; do not change it here.

## References

| File | What it holds |
|---|---|
| [references/recipes.md](references/recipes.md) | Commands and measured results |
| [references/specs.md](references/specs.md) | Output targets per platform |
| [references/sources.md](references/sources.md) | Sources and marks |
