# A recorded voice from a speech service

**Rules**
- The list of recordings is made from the code (`spoken()` in `learn-ui.js`, `voices/list.mjs`), never written by hand. It found 101 to 109: `more` asks for
  "100 and up to 9 more", which no list by hand had.
- Digits are spelled out before they are sent, and at least two listeners write down every clip without being told the text. A number has to be the same.
- Words that stand alone (numbers, "Kreis") are recorded about ten in one go, with a line of dots between, and cut at the pauses. Alone, each had another pitch,
  up to an octave apart, and German words came out English: three of three listeners wrote "Christ" for "Kreis".
- The pauses are not silent: the voice breathes. The threshold for cutting is searched for until the number of pieces and their lengths fit. A pause tag made
  it breathe louder. After cutting, listen to the piece as it goes into the app: six English numbers had lost half ("45" was "40") and only listening told.
- A single short syllable (Chinese 一, Italian "sei") cannot be judged alone: every listener wrote another language. The same clips in a row of numbers in mixed order were
  written down right. Mixed, because a listener completes 1 2 3 by itself.
- A majority does not settle a number. Spanish "y doce" was written as "y dos" again and again, also after a second recording. 41 such texts were left out of the packs
  (`voices/left-out.json`, empty since build 14).
- Each clip is a file of its own inside the pack. No seeking, no silence of an encoder, no neighbour.
- Opus at 16 kbit/s is the lower end for a voice at 24 kHz: at 15.5 the high sounds go at once (distance 14 dB instead of 6).
- Write a paid order down before it is sent, with a name to find it again. A time limit ended the script between sending and noting.
- The game speaks only from its recordings, never with a voice of the device (owner, 2026-12-28). A text without a recording is silent and stays on
  the screen; `t_voices.mjs` flags it and also any code that names a voice of the device. Do not put a fallback back in.

**Why:** 2026-12-27, the owner found the voice of the device robotic. 3,633 clips in seven languages; the numbers above were measured on this Mac and in the
simulator (iOS 27.2). Nobody has listened to all clips by ear, and loudness and start on a real device are not checked.

**Terms:** read the terms of a speech service before ordering, above all what they say about games for children. The owner keeps the note about the one used here.
Do not pass such sound off as made by a human; the page for grown-ups says that the voices were made with AI.

**How to apply:** after changing a text, `node t_voices.mjs`; then the steps in `prototype/voices/README.md`.

## Names of buttons (added for the star, build 13)
Two or three words alone are harder than a sentence, for the voice and for those who check it. Italian names were sometimes read with an English
accent, which the listeners noticed. One listener of three who hears exactly the words is enough
for a name (Chinese: the same syllables; French and Russian: letters that sound the same); tasks still need two.

**What brought the last 118 texts home** (build 14, none is left out any more):
- A short text is said between two sentences of its own language, so the voice cannot take it for another one ("Blu" for "blue"), and is cut out.
- The cut is not chosen by a rule: several cuts of each take are listened to, and the one that holds exactly the words is kept.
- "Fluently in one breath" instead of "every word clear": the second one makes a pause after every word.
- A word nobody can tell alone is said with one more word (`FULLER` in `prototype/voices/numbers.mjs`); what is written stays.
- Some failures were only spellings of the same sound (colour, color). They belong in `same.mjs`, and only if the sound really is the same.

**The owner's ear outweighs the listeners.** After three rounds 25 star names still failed, most because the listeners wrote another word that sounds the same
("Mane" as "main", "Nez plus court" as "n'est plus court"). The owner listened to the 25 takes on 2026-12-29 and found them good. The tool's step `accept`
notes each such take by the fingerprint of its sound in `owner-heard.json` beside the recordings; a new take of the same text has to be heard again.
Three French ones were not left to that: all three listeners had heard another word ("Tresses" as "treize", "Peau" as "fou", "Queue" as a gasp), so they are
said with one more word (`FULLER`: "Des tresses", "La peau", "La queue"), were recorded anew and passed. Since then `left-out.json` is empty in all seven languages.

**The start-time check measures the player only once the simulator has settled.** `voices/check.sh` asks that a sentence starts within 100 ms. On
2026-12-29 it failed again and again (first sentence 103 to 250 ms). Three things were told apart, each by playing turn by turn or in fresh simulators:
the packs (old against new in one process, 300 plays each: median 55 against 54 ms), the player (as it was before the device voice was taken out
against now: first sentence 93 to 96 against 88 to 97 ms), and the simulator itself. It was the simulator: one that has just started is busy with
itself for about a minute, and that is also most of the "load" the Mac shows while the check runs. Given 75 seconds, the first sentence starts
after 55 to 67 ms and the later ones after 22 to 43 ms. The check now waits that long; the limit stayed at 100 ms.

**Pack size:** with the star's deeper button names the seven packs are 40.1 MB. The owner raised the limit in `t_voices.mjs` from 30 to 45 MB on 2026-12-29; the limit is a guard against growth nobody noticed, not a rule of Apple.
