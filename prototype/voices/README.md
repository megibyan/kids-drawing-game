# The voice of the game

The little tasks are spoken by recordings that were made once, on the desk of a grown-up. The game itself never talks to a speech service.
A text without a recording is not spoken at all: it is only seen. The game never uses a voice of the device.

| File | What it does |
|---|---|
| `list.mjs` | every text the game can speak, taken from `learn.js`, `learn-ui.js` (`spoken`), `names.mjs` and the words |
| `numbers.mjs` | the texts as they are read aloud: numbers as words, 两个 and not 二个 |
| `sound.mjs`, `same.mjs` | trimming, loudness, faults; comparing what was heard with the text |
| `pack.mjs` | the format of `ios/App/voices/<language>.voice` |
| `check.sh` | the player of the app against every text, in a simulator |

The seven packs (28 MB) are not in this repository, and neither is the tool that orders the recordings; the owner keeps both. Without the packs the app
builds as well and says nothing. For a release they lie in `ios/App/voices/`.

## After a text was changed

`node t_voices.mjs` says which text has no recording, and counts apart the names the helper star says (`names.mjs`: every button of the worlds, deeper
ones too). `node voices/names.mjs > ../docs/voices-to-record.md` writes the list of those names with what each language has. The recordings are WAV files (16 bit, one channel); `left-out.json` lists the texts that did not come out
well; they stay silent until they are recorded again, and `t_voices.mjs` fails for each of them.

## For a page in a browser

The owner's tool can also write packs with AAC inside, which browsers read. The page sets
`window.VOICES = 'voices/'` before the game starts; only the pack of its language is loaded, when the first friend asks something.
