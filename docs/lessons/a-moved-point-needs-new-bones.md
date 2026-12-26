# A point that is moved after it was given its bones needs new ones

**Rule:** whoever moves points of a skinned form works out their bone weights again from the new place. And a point with no neighbour must
not stay at zero without anybody noticing.

**Why:** On 2026-12-26 the new rolled hem looked right on a standing child. As soon as the child twirled, straps hung in the air under the
skirt. There were two causes: the hem was smoothed after the weights were given, and one point at a tip of the drawing had no inner neighbour, kept the
depth 0 and hung on the wrong bone. Every check was green, for none of them looked at a dress in motion.

**How to apply:** look at cloth in motion and from the side (hold `mover.yawRate` at 9, turn `yaw` to 0, 0.8 and 1.57), beside the
last version. To find the place, list the edges that are short at rest and long in motion: they name the point at once.
