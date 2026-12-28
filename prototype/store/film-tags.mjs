// The pages the labels are photographed from: as large as the film, clear around the label, which stands in the middle just under the top line of buttons (in that line it covered the star).   node store/film-tags.mjs
import { writeFileSync } from 'node:fs';
import { TAGS } from './film-shots.mjs';
for (const [dev, top, type] of [['phone', 244, 38], ['ipad', 210, 42]]) for (const [l, two] of Object.entries(TAGS)) for (const [k, t] of Object.entries(two))
  writeFileSync(`out/film/tag-${dev}-${l}-${k}.html`, `<!doctype html><meta charset="utf-8"><html lang="${l}"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600&display=block"><style>@font-face{font-family:Round;font-weight:100 900;src:url(file:///System/Library/Fonts/SFNSRounded.ttf)}
body{margin:0;text-align:center;font:600 ${type}px/1 ${l === 'ru' ? 'Round' : l === 'zh' ? "'PingFang SC'" : 'Fredoka'},sans-serif;color:#1b2a63}span{display:inline-block;margin-top:${top}px;padding:.42em .85em .44em;border-radius:2em;background:rgba(255,253,246,.94);box-shadow:0 .08em .3em rgba(10,25,60,.28)}</style><span>${t}</span>`);
