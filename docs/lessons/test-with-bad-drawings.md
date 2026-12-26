# Test drawing with the drawings people really make

**Rule:** a test for a drawing tool draws badly: open lines, several strokes, a little too low, too small, wobbly. Then look at the pictures.

**Why:** on 2026-12-26 the owner could not draw a crown or trousers. All tests were green, because they drew clean closed outlines. With 13 realistic
attempts, an open zigzag became a wire net, open trousers came out shredded, and a low crown became a mask.

**How to apply:**
- `t_real.mjs` holds such attempts; add every drawing somebody failed with.
- A setting that changes a drawing belongs beside the drawing and shows its effect at once. Behind the gear nobody found it.
