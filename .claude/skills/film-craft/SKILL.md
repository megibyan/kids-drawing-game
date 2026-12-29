---
name: film-craft
description: Makes a promo film of this game feel directed instead of assembled - story and cut order, hits on the beat, a music stop before the reveal, pencil and lettering, colour grade, sound effects, ducking, ffmpeg commands that work on this Mac, and the look-measure-fix loop. Use when cutting, re-cutting or judging a gameplay film, story film, trailer, Short or Reel, or when an ffmpeg command is needed. Not for filming the game or the delivery sizes (promo-clips), nor for what the words may say or posting (promoting-to-parents).
---

# Film craft

`promoting-to-parents` wins on words, `promo-clips` on filming and file format. This skill owns the edit. Sources and marks: [references/sources.md](references/sources.md). ffmpeg: [references/ffmpeg.md](references/ffmpeg.md).

## The method

1. **One sentence first.** Hero, want, obstacle, what a drawing does about it, ending. "A dino looks for a friend; every obstacle is solved by a drawing." A shot that does not serve the sentence is out.
2. **Map the take before cutting.** Numbered contact sheet, the finger log, and the exact picture of every hit (hatch, lamp, landing). Look at every hand-over at 2-picture steps: faults hide there.
3. **Lay hits on bars, then fill between.** 120 beats a minute at 30 pictures a second: beat = 15 pictures, bar = 60. Start of the clip = hit in the source − (bar − start in the film).
4. **Cut, render, look, measure, fix.** Pictures at every hit and join, not only one a second.

## Rules

**Story**
- **A hook, not a fairy tale** (owner, 2026-12-29: calm "a hero looks for a friend" films were "still boring"). A funny claim and the drawing that proves it stand in the first picture; the first surprise comes by second 2.
- Then a series with the same shape: claim, egg, reveal, joke; a new one every 4 seconds, so the viewer waits for the next. The last one breaks the pattern and grows. Surprise first, then several short joys: Teixeira ([sources](references/sources.md)).
- The joke is in the gap between the words and the picture ("He is happy." under a grumpy face). A child's own wobbly drawing is the hero, not a neat one.
- The first picture is already the game being played: the pencil is drawing. No logo, no empty view.
- Problem quiet, solution full. The score drops out while something is in the way and returns when the drawing works.
- Never cut away the moment a drawing becomes real. It is the promise of the game.
- Three obstacles at most, and the third is different (day, day, dark).
- One full stop of the music, one bar long, before the last reveal. One thing sounds in it.
- The last shot goes on living under the name.

**Cut**
- Hard cut. If the next clip runs on in the source, join it at the exact next picture. No dissolve between two busy pictures.
- The camera stands still: no zoom or push added in the edit (owner's decision).
- Faster shots average the pictures they run over, so the movement keeps its blur. Sound of a faster shot goes through `atempo`, which keeps the pitch.

**On the picture**
- The finger is a drawn pencil on the real finger log. It enters 11 pictures early and leaves in 9. Hidden when the finger carries a thing.
- Words are storybook lettering, one word at a time, 4 pictures apart, one word in yellow. At most two rows. A line stays at least characters ÷ 15 seconds.
- Lettering keeps off faces, feet and the thing being drawn.
- Grade: light contrast curve, faint edge shade. A story change of light (dusk, lamp) is done in the grade.

**Sound**
- Four layers: score, the game's own sound, effects, the place. A place starts 8 pictures before its picture.
- An added effect needs an action on the screen: pencil on paper, a drawing turning real, a drip. No whoosh on a cut.
- The score ducks up to 8 dB under game sound and effects, 50 ms in, 450 ms out. If it is ducked all the time the threshold is wrong: average duck 2–4 dB.
- Loudness by one steady gain and a limiter, not by one-pass `loudnorm`: that lifts the stop.

## Tools

`scripts/` holds the editor. `tales.py` is the cut list, the only file edited for a new story.

| File | Does |
|---|---|
| `tales.py` | clips (first picture, length, join, options), drops, quiet parts, stops, title |
| `art.py` | photographs lettering and pencil once with Chrome |
| `score.py`, `beat2.py` | the project's own instruments and score, 120 a minute |
| `tale.py` | pictures, pencil, words, grade, sound, mix, file |
| `check.sh` | format, decode, loudness, order, black, freeze, contact sheet |
| `all.sh` | all of it, films in parallel |

```bash
export TAKES=<work copy>/prototype/out/s CARD=<name card, 1080x1920 PNG with alpha> FONT=<repo>/site/fonts/bricolage.woff2 PY=<python with numpy and Pillow> OUT=<folder outside the repo>
bash .claude/skills/film-craft/scripts/all.sh dinos garden xmas dress
```

A take is a folder of numbered 1080x1920 JPGs, `sound-N.f32` (48 kHz stereo) and `shot.json` (frames, finger log). Never film inside the repository (`promo-clips`).

## Done when

- [ ] The checks of `promo-clips` pass.
- [ ] Every hit in the cut list was looked at within one picture of its bar.
- [ ] Every line of words was looked at: not cut off, not over a face or feet, two rows at most.
- [ ] No picture from a broken hand-over is in the film.
- [ ] In the stop the score is under −50 dB and the entry after it is louder than the score before it, unless the film ends quietly on purpose (garden: good night).
- [ ] Watched without sound the story is still clear.
- [ ] The report says what nobody has heard: a Mac run measures sound, it does not listen. **The owner listens before anything is posted.**

> Rejected: installing a ready video skill whole. Why each one lost: [references/sources.md](references/sources.md#left-out).
