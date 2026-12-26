# Changing worlds: keep them, do not make them again

**What happened.** On a real device changing worlds was very slow. In Chrome with the processor slowed four times it took about one second, so it did not
look like a disaster. In the app in a simulator that had never run the game the first change took 8 seconds. The time goes into translating shaders, which
a slowed processor in Chrome does not show. Loading and running the whole script takes about 0.2 seconds there; splitting it would not be felt.

**What helps.** `worlds.js` keeps a world that is left: out of the page, silent, drawing nothing, without the pictures of the screen's size. The others are
made in small pieces while nobody touches the glass.

**Traps**
- Shared things must be noted per world (`letgo.js`): listeners on window, "dispose" listeners, the tables in `finish.js`.
- A resting world may only be used if its save is still the same text and its graphics context is alive.
- A world nobody has been to must never write a save.
- The frost pane builds itself at its first drawing. Got ready out of sight and never drawn, it later covered the real room with its stand-in picture.
  No check saw it, only the look at the picture did.
- In the app `getProgramParameter` waits behind all work the graphics were given before, up to a second for one new shader. After handing over a shader ask
  nothing for a while, and one shader at a time (`tend` in `worlds.js`).
- Nothing is got ready behind the very first picker: it could hold up the first tap.

**How to measure.** `prototype/speed.mjs door <world>` in Chrome, `prototype/speed-sim.sh` in a new simulator, both only through the quiet lock. On a busy
Mac the same measurement was nearly twice as long. Neither proves how a phone behaves: its graphics, its memory limit and its heat are different.

**Memory.** The app says how much memory the device has (`window.MEMORY`, in GB): below 3.5 one world rests, below 5.5 two, otherwise three. The limits are an
estimate; what a real small device allows has not been measured. A memory warning calls `slim()`, which frees all resting worlds (`t_memory.mjs`).
