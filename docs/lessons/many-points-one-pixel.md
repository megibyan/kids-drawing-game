# Many points must not share one pixel of the painting

**Rule:** skin that lies outside the child's drawing takes its colour from a small mirrored piece of the drawing, never from one single point.

**Why:** on 2026-12-26 the flyer had a beige spot on its rump. Nobody had painted beige: the whole rump looked up one point, and that point lay on the soft edge
of a pink stroke on green. One mixed pixel became a big spot. With the mirror (`seats()` in `creatures.js`) the edge of a stroke stays a thin line, and it costs nothing per picture.

**How to apply**
- A spot of a colour nobody chose: take the painting off the body for a picture (`node t_friends.mjs tex <size> flyer`). If the spot goes, it is the way the painting is looked up, not the pattern.
- Tests that wait for something in the game count seconds of the game. On a Mac with much to do, 2.6 seconds of the clock are far less in the game.
