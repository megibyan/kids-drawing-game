# Saves of several worlds and their way through iCloud

**Rules**
- A key on the ignore list of the comparison is checked against real saves of every world. `t` meant a time in one place and the painting in another.
- "Joined" counts only for the text the page was given, not for one that arrived meanwhile.
- One damaged part costs that part only. The raw text stays under `-bad`. A file that cannot be read is treated as missing, never as emptied.
- Write first, delete last. Nothing is saved while pictures are still being read.
- The page and the app compare saves with the same rules (`sync.js`, `Cloud.swift`); `swift-sync-test/run.sh` holds them side by side.

**Why:** 2026-12-26. A reviewer who had not written the code lost work in four ways although all tests were green: a repainted animal was never sent,
newer text was marked as joined at the start, one damaged thing emptied a world, and "bring back" could leave neither copy.

**Known limit:** an old build (up to 6) beside a new one uploads at every opening. Nothing is lost. It ends when all devices are updated.
