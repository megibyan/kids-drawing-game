# A quick line has only two points

**What happened.** On a warm phone a diamond drawn with four quick lines became a stick, and with a stray dot beside it a ball. Every line had arrived
with its two ends only. The question "does this line lie inside the shape?" was asked of its points, and the ends of each line lie on its neighbours:
so every line was "inside" and was dropped. No test saw it, because tests draw slowly.

**What works.**
1. Put points between the ends before asking anything of a line (`bodyFromStrokes` in `prototype/lab.js`, shared by all worlds).
2. Take every place the finger told of, not one per picture: `getCoalescedEvents()`. Without it a quick curve is angular as soon as pictures get slow.

**The check.** `prototype/t_two_points.mjs`: the same shapes with 2 and with 41 points per line must give the same body.
