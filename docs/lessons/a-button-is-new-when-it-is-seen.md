# A button is new from the moment it is seen

**Rule:** count the rest of a new button (the time in which it ignores a second tap) from the first drawn picture, not from the line that puts it on the page.

**Why:** On 2026-12-26 a slow double tap on the green tick started the show by accident on two of four sizes. The button was set at once,
but putting on the new dress held the next picture up, so most of the 700 ms had gone by before a child could see the button. The check
only failed when the computer was busy, which is what a phone is like.

**How to apply:** `worldkit-ui.js` sets `changed` again after two animation frames. A check on timing prints the time that really passed
(`kit_test.mjs`, "two taps on the tick"), or a busy computer turns 650 ms into something else unnoticed. A check that fails only
sometimes is looked at, not run again until it passes.
