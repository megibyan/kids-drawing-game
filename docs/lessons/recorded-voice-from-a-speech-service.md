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
- A majority does not settle a number. Spanish "y doce" was written as "y dos" again and again, also after a second recording. 41 such texts are left to the voice of the device
  (`voices/left-out.json`).
- Each clip is a file of its own inside the pack. No seeking, no silence of an encoder, no neighbour.
- Opus at 16 kbit/s is the lower end for a voice at 24 kHz: at 15.5 the high sounds go at once (distance 14 dB instead of 6).
- Write a paid order down before it is sent, with a name to find it again. A time limit ended the script between sending and noting.
- Asking `AVSpeechSynthesizer` only whether it speaks held up the main thread for about 190 ms the first time. Make it when it is needed.

**Why:** 2026-12-27, the owner found the voice of the device robotic. 3,633 clips in seven languages; the numbers above were measured on this Mac and in the
simulator (iOS 27.2). Nobody has listened to all clips by ear, and loudness and start on a real device are not checked.

**Terms:** read the terms of a speech service before ordering, above all what they say about games for children. The owner keeps the note about the one used here.
Do not pass such sound off as made by a human; the page for grown-ups says that the voices were made with AI.

**How to apply:** after changing a text, `node t_voices.mjs`; then the steps in `prototype/voices/README.md`.
