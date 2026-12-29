// What the star says about the buttons (hints.js): their names, taken from the sources of the game. Only the buttons one meets first are recorded;
// what lies deeper (every nose, every kind of ear) has no recording yet: the star shows such a name and says nothing (say.js never uses a voice of the device).
import { readFileSync } from 'node:fs';
import { tables } from '../words.js';
const FROM = 'ui worldkit worldkit-ui hints dress dress-play dress-talk garden garden-play wild wild-life wild-close wild-journey'.split(' '),
  // words of the page for grown-ups, places of a list, and what is only read by a screen reader
  NOT = /iCloud|Apple account|Only this device|Record voices|settings|recording|Recording|For grown-ups|[Cc]lear |cleared|Dotted|stays|stay on|space for this game|New things|tidy|robin|A finger shows|What was played|Not now|Press and hold|magic mirror|The child|own voice|Your child|Drawing area|Photo for|Dress-up|Dinosaurs and|Drawings|^chosen$|^Garden$|^(First|Second|Third) scene|^Needles$|What do the pictures/;
export function names() {
  const all = new Set();
  for (const f of FROM)
    for (const m of readFileSync(new URL(`../${f}.js`, import.meta.url), 'utf8').matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) if (tables.de[m[1]] !== undefined && !NOT.test(m[1])) all.add(m[1]);
  return [...all];
}
