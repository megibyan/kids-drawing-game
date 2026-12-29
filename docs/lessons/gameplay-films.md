# Gameplay films: only the game, but like a film

Made on 2026-12-29 on the Mac: four films of 24 to 27 s, one per world, from the game's own pictures. Checked on the Mac only.

- **Move the camera with `cam.setViewOffset`, not by enlarging the picture.** The game draws the part you look at in full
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
