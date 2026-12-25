# Draw new things from the numbers that are saved

**Rule:** round first, then draw; anything computed from an outline must give the same result for the live and the saved outline.

**Why:** (2026-12-25) a star hung lower after reopening, and ribbons changed colour. The live outline had more digits than the
saved one, and the search for its top skipped the closing edge.

**How to apply:** `prototype/t_stay.mjs` hangs six toys, reloads, and compares their places.
