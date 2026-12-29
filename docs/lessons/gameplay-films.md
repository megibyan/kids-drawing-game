# Gameplay films: only the game, but like a film

**The first version was rejected by the owner: "random elements with weird zoom in and zoom out".** It was a list of features,
cut on the beat, with a push of the camera on every cut. The second version tells a story. What changed:

- **One hero from the first second to the last, and a problem that a drawing solves.** River: a line becomes a bridge. The game
  already holds such stories: the journey in the dinosaur land, the animal that comes with each new toy on the Christmas tree.
- **Film the whole story in one session,** so that place, colours and clothes stay the same. Cut out the waiting afterwards.
- **The camera stands still inside a scene.** Scenes change with a short soft fade (7 pictures). No zooms.
- **One short line per scene, like a picture book.** No order verbs. The label must not cover the hero.

Below: the technical notes from the first version. They still hold, apart from moving the camera for its own sake.

Made on 2026-12-29 on the Mac: four films of 24 to 27 s, one per world, from the game's own pictures. Checked on the Mac only.

- **Choose a closer view with `cam.setViewOffset`, not by enlarging the picture.** The game draws the part you look at in full
  sharpness, and it works in every world without touching the game's own camera.
- **Hide the buttons with opacity 0, not `display: none`.** The film script can still press them.
- **Finger positions are positions on the screen.** With a moved camera a point on a thing must be converted first. A stroke
  for the string of lights that starts on the snow turns the tree instead, and no error is shown: look at the pictures.
- **Show the finger only for real strokes** (five pictures or more). Short taps on hidden buttons look like stray dots.
- **120 beats a minute at 30 pictures a second is 15 pictures a beat.** Cut on multiples of 15, and put each "it comes alive"
  on the first beat of a bar (60 pictures). Quiet music while the line is drawn, full music when the thing wakes up.
- **Check the order of the story.** Lights drawn after a shot in which they already hang look like a mistake.
- **The generated backgrounds (`prototype/plates`) are not in git.** A fresh copy of the branch needs them copied in.
- **Delete the old result before making a new one.** A script that fails at once leaves the old film, and every check passes on it.

## A check that cannot fail (2026-12-29)

`ffmpeg -v error … blackdetect,freezedetect` prints nothing, also for a film that is black from end to end: both filters report at the level "info". The films had been called clean on the strength of it. Run them with `-v info`, and prove a new check once on a file that must fail. The films were checked again: clean.

The studio look has a fault at the hand-over of the dog's drawing in the garden: for about seven pictures the page stands off to the side with black edges. The film cuts around it; the game still has it.

The edit itself now has a skill: `.claude/skills/film-craft/`.

## The third version: a joke every four seconds (2026-12-29)

The calm stories looked good but were "still boring". The film `fam` shows a child's drawings of the family hatching one after the other, each with a dry line. The owner found it more interactive, but not to their taste and not funny: keep the pace (a reveal every four seconds), not the ugly drawings and jokes.

- Strokes of legs that start inside the body run into the mouth in the finished skin. Start them just below the body.
- Faults seen in the studio look: a hatched friend stands there at full size for about four pictures before it grows out of the egg. The film cuts them out; the game still has it.
- Small speech bubbles over the friends were switched off in the filming copy only.

## The fourth version: no hard cuts (2026-12-29)

The owner asked for smoother transitions: "right now they are just hard stop, new scene hard start". The films `wow`, `duck` and `race` were made for that; the owner has not judged them yet.

- The hardness had three causes: hard cuts, an old scene that froze during a fade, and a score that was chopped. All three had to go.
- **One take with gliding speed beats any transition.** The race is 1519 pictures without a cut, played faster while the dinosaurs run and nearly at normal speed while a line is drawn.
- A join that lets the old scene run on also runs into its broken hand-over pictures and brings in the pencil of the next drawing. Hold the scene at its last clean picture (`lim`).
- Long fur in the studio look makes a small mouth look scratched. For a sweet close-up the duck with fur and big eyes works; the rabbit does not.
- A butterfly keeps the size it is placed with: look at it beside the hero's face before filming.
- A picture sheet can be an old one when the command that makes it failed: write to a new name.

The owner has since seen them: they "are fine".

## A learning tale and a long film of the real game (2026-12-29)

`asks`: a dinosaur the child drew hatches and asks the game's own little tasks. `long`: the game as it is today, with buttons, through all four worlds, a little task and the page for grown-ups. The owner has not judged them yet.

- **The voices were missing and the sound check did not notice.** Loud pictures around a task were taken for speech; they were chimes. Chrome's offline recorder answers "Unable to decode audio data" for the Opus clips in the voice pack, and the game rightly stays silent on an error. Check a voice where nothing else sounds: the second question measured −167 dB.
- The finger of a film answers faster than a child. "2 and 3 more: how many?" takes 3.4 s and was tapped away after 1.7 s. The picture under a task is calm enough to run back and forth once; that gives the time without a freeze.
- An egg page and a paint page are only seconds long in a take: map the edges (`ranges`) first, then cut.
