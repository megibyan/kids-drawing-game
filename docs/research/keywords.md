# Search words for the App Store (as of 2026-12-27)

Continues [app-name-2.md](app-name-2.md). Texts live in [`docs/store/listing.json`](../store/listing.json).


## Second round, 2026-12-27: what changed the lists

The owner found the first lists poor. They were: they favoured words with weak rivals ("doodle", "scribble") over what parents type. The sections below this one describe the first round and
stay as evidence; where they disagree, this section counts.

**Finding.** Parents search for *games + learning + age*, in every language: "toddler games for 3 year olds", "lernspiele ab 3", "jeux enfant 3 ans", "giochi bambini 3 anni",
"juegos para niños de 3 años", "развивающие игры для детей 3 лет", "儿童益智游戏".

| Evidence | Number | Source |
|---|---|---|
| preschool games / toddler games / learning games for kids / kids games | Apple popularity 42.3 / 41.4 / 41.3 / 40.9 (scale ends near 47) | AppSigma, US, 12 Oct 2026; single source |
| apps in the first ten with every searched word in name or subtitle | 56 % of places; 9 % had none | the same |
| age in name or subtitle | 17 of 42 apps in the first tens | the same |
| a new app with 18 ratings in place 5 for "toddler" | one example; the usual app there has 47,952 ratings | the same |

**Method.** Apple's own search suggestions for 50 to 60 beginnings of words per store. A phrase counts more the fewer letters it needs and the higher it stands. Left out: brands, other apps,
other subjects (foreign languages, tracing with a projector, colouring by number, seasonal words) and words seen in fewer than four phrases. Then: how much of that weight can our name, subtitle
and keywords together answer? A program searched for the best 100 characters; the result was read and corrected by hand. This compares lists; it predicts no downloads.

| List | Fitting phrases | First list | Now | Best found by the program, same name and subtitle |
|---|---|---|---|---|
| de-DE | 258 | 14 % | 57 % | 60 % |
| fr-FR | 194 | 19 % | 74 % | 81 % |
| fr-CA | 45 | new | 80 % | few data |
| it | 138 | 18 % | 91 % | 92 % |
| es-ES | 198 | 24 % | 86 % | 86 % |
| en-GB | 323 | new | 69 % | 71 % |
| en-AU | 289 | new | 65 % | 68 % |
| en-US | 309 | not measured | 73 % | 74 % |
| es-MX | 186 | not measured | 84 % | 84 % |
| ru | 248 | 33 % (second list) | 51 % | 51 % |

German words are long, so fewer fit. Russian words change their endings; the program counts every ending as its own word, so 51 % is a careful number (whether Apple joins them is not known). zh-Hans: 26 % when every pair of signs of a phrase must stand in our texts, a stricter count than the first one (16 % to 35 %).

**What it costs.** Big apps stand on "games" phrases, so a new app will not be seen there soon. The three-word phrases with an age or with drawing are the realistic part.
Left out although often searched: "free", "gratis", "kostenlos" (Apple does not want prices in names and texts), brands, "no ads" in English (its suggestions are card and number puzzles).

## Verdict

- **The names stay.** They hold the phrase parents type. **English keeps its subtitle**; the other six languages get one with the second form of the word "draw" beside "3D".
- **Do not fight for the big words.** In the US no app in the first ten for "drawing games", "coloring", "kids games", "toddler games" or "dinosaur games" has fewer than 1,850 ratings.
  A new app has a chance where apps with under 100 ratings already stand in the first ten: "art for kids", "shapes", "doodle for kids", "anzieh spiele", "verkleiden", "dinosauri", "disfraces", "единорог", "独角兽".
- **Four more locales: en-GB, en-AU, fr-CA, es-MX.** The app speaks all of these languages, so nothing untrue is said. es-MX brings most: a Spanish page for Mexico and a second Spanish list for the US.
- **Every keyword field is exactly 100 bytes.** Russian and Chinese could probably be almost twice as long, see "Bytes or characters".
- **Expect little at first.** Apple also ranks by downloads and ratings, and this app has none. Words open the door; they do not carry the app up.

| Locale | Name | Subtitle | Keywords (100 bytes each) |
|---|---|---|---|
| en-US | `Wakey Doodle: Drawing for Kids` (30) | `Your art comes alive in 3D` (26) | `draw,toddler,preschool,learning,paint,finger,coloring,shapes,numbers,story,unicorn,dinosaur,dress up` |
| en-GB | `Wakey Doodle: Drawing for Kids` (30) | `Your art comes alive in 3D` (26) | `draw,toddler,preschool,learning,paint,finger,colouring,shapes,story,unicorn,animal,dinosaur,dress up` |
| en-AU | `Wakey Doodle: Drawing for Kids` (30) | `Your art comes alive in 3D` (26) | `magic,sketch,creative,imagination,pretend play,kindergarten,numbers,counting,scribble,princess,maths` |
| de-DE | `Malwunder: Malen für Kinder` (27) | `Zeichnen wird in 3D lebendig` (28) | `kinderspiele,lernspiele,anzieh spiele,zahlen,lernen,formen,verkleiden,ausmalen,dino,einhorn,tier,mal` |
| fr-FR | `Wakey Doodle: Dessin Enfant` (27) | `Dessiner : tout s'anime en 3D` (29) | `coloriage,apprendre,licorne,dinosaure,habillage,animaux,peinture,maternelle,princesse,chiffres,3 ans` |
| fr-CA | `Wakey Doodle: Dessin Enfant` (27) | `Dessiner : tout s'anime en 3D` (29) | `coloriage,apprendre,licorne,dinosaure,habillage,animaux,peinture,maternelle,princesse,chiffres,3 ans` |
| it | `Wakey Doodle: Disegno Bambini` (29) | `Disegnare: tutto vive in 3D` (27) | `dinosauri,unicorni,vestire,vestiti,travestimenti,imparare,pittura,colorare,bambole,magia,creatività` |
| es-ES | `Wakey Doodle Dibujo para Niños` (30) | `Dibujar: todo cobra vida en 3D` (30) | `colorear,pintar,disfraces,unicornio,dinosaurios,aprender,formas,contar,creatividad,infantil,muñecas` |
| es-MX | `Wakey Doodle Dibujo para Niños` (30) | `Dibujar: todo cobra vida en 3D` (30) | `disfraces,preescolar,unicornio,dinosaurios,aprender,colorear,formas,números,pintar,infantil,3 años` |
| ru | `Wakey Doodle: рисовалка детям` (29) | `Рисовать — и всё оживает в 3D` (29) | `детей,раскраска,единорог,одевалки,динозавры,учимся,draw` |
| zh-Hans | `Wakey Doodle：儿童画画游戏` (19) | `宝宝涂鸦，在3D世界里活过来` (14) | `学画画,涂色画板,简笔画,独角兽,小恐龙,动物花园,幼儿园早教,数数认识形状` |

## The owner's question: "3d", "draw" and the like

Name, subtitle and keywords are searched together within one language. A word in the name or subtitle needs no second place; Apple says not to repeat it.
"3D" could not stand in the keyword field anyway: Apple wants words longer than two characters.

| Locale | draw | drawing | 3D | color / coloring | paint | kids | games |
|---|---|---|---|---|---|---|---|
| en-US | keyword | name | subtitle | keyword `coloring` | keyword | name | left out |
| en-GB | keyword | name | subtitle | keyword `colouring` | keyword | name | left out |
| en-AU | only through "drawing"; `draw` is in en-GB, which Australia reads too | name | subtitle | en-GB list | en-GB list | name | left out |
| de-DE | `mal` keyword | `Malen` name, `Zeichnen` subtitle | subtitle | `ausmalen` keyword | `Malen` name | `Kinder` name | in `kinderspiele`, `lernspiele`, `anzieh spiele` |
| fr-FR, fr-CA | `Dessiner` subtitle | `Dessin` name | subtitle | `coloriage` keyword | `peinture` keyword | `Enfant` name | left out |
| it | `Disegnare` subtitle | `Disegno` name | subtitle | `colorare` keyword | `pittura` keyword | `Bambini` name | left out |
| es-ES, es-MX | `Dibujar` subtitle | `Dibujo` name | subtitle | `colorear` keyword | `pintar` keyword | `Niños` name | left out |
| ru | `Рисовать` subtitle, `draw` keyword | `рисовалка` name | subtitle | `раскраска` keyword | no word of its own | `детям` name, `детей` keyword | left out |
| zh-Hans | `画画` name | `画画` name | subtitle | `涂色画板` keyword | `涂鸦` subtitle | `儿童` name, `宝宝` subtitle | `游戏` name |

**Is "draw" found through "drawing"? Mostly yes, but it does not rank the same. So "draw" was added.** Tested in the US web store:

| Test | Result |
|---|---|
| Small app's own name + the *other* form, where neither name nor subtitle shows that form ("Dabble draw") | found: "drawing" to "draw" 2 of 2, "draw" to "drawing" 6 of 6, "coloring" to "color" 8 of 8 |
| The same apps + an unrelated word ("plumbing") | found 1 of 16 |
| The same + a nearer unrelated word ("cartoon") | found 2 of 8 |
| "draw for kids" and "drawing for kids": apps in both first tens | 4 of 10 |
| "color for kids" and "coloring for kids" | 6 of 10 |
| "unicorn dress" and "unicorns dress" | 9 of 10 |

Weak point: the keyword fields of those apps cannot be seen and may hold the other form. Hence `draw` costs five bytes as insurance. `color` was not added: "coloring" led to it every time.
"draw" alone is out of reach (weakest of the first ten: 81,406 ratings); it helps "draw for kids" and "kids draw".

**Why no "games" in most lists.** Apple advises against "game". The phrases with it are the hardest of all ("kids games", US: middle 133,982 ratings, weakest 11,122).
German is the exception: "anzieh spiele" is suggested first after three letters, and five of its first ten have under 100 ratings. The phrase also brings `spiele` for "dino spiele" and "einhorn spiele".

## Which searches each set covers

Words combine only inside one language list, never across two (AppTweak, Mobile Action, ASO.dev).

| Locale | Examples |
|---|---|
| en-US | drawing for kids, draw for kids, kids drawing, doodle for kids, art for kids, kids art, 3d drawing, paint for kids, finger paint, toddler drawing, preschool learning, shapes for kids, numbers for kids, unicorn coloring, dinosaur drawing, kids dress up |
| en-GB | the same with colouring, and animal drawing, animals for kids, unicorn for kids |
| en-AU | magic drawing, creative kids, scribble, pretend play, kindergarten drawing, maths for kids, counting for kids |
| de-DE | malen für kinder, mal für kinder, 3d zeichnen, zeichnen lernen, zahlen lernen, formen lernen, kinderspiele, lernspiele für kinder, anzieh spiele, dino spiele, einhorn malen, ausmalen für kinder, spiele für kinder |
| fr-FR, fr-CA | dessin enfant, dessiner enfant, coloriage enfant, peinture enfant, dessin enfant 3 ans, licorne, habillage princesse, dessin maternelle |
| it | disegno bambini, disegnare bambini, disegno 3d, imparare a disegnare, colorare bambini, dinosauri, vestire bambole, travestimenti bambini |
| es-ES, es-MX | dibujo para niños, dibujar para niños, dibujo 3d, aprender a dibujar, colorear para niños, pintar para niños, dinosaurios para niños, disfraces; es-MX also dibujo preescolar, niños 3 años |
| ru | рисовалка для детей, рисовать детям, раскраска для детей, учимся рисовать, рисовать 3d, динозавры, одевалки, единорог |
| zh-Hans | 儿童画画, 宝宝画画, 儿童涂鸦, 宝宝涂色, 儿童画板, 儿童简笔画, 学画画, 3d画画, 小恐龙, 独角兽, 认识形状 |

## What changed and why

| Locale | Out | In | Why |
|---|---|---|---|
| en-US | animal, garden, magic, sketch, creative, doll | draw, learning, finger, shapes, numbers, story | "animals", "garden" and "doll games" have no small app in the first ten; "magic drawing" is never suggested. The new words belong to phrases with 3 to 7 small apps |
| de-DE | subtitle "Dein Bild wird ..."; malspiele, kritzeln, tiere, garten, puppe, kreativ, anziehen | subtitle "Zeichnen wird ..."; lernspiele, zahlen, lernen, formen, verkleiden, anzieh spiele, tier, mal | "3d zeichnen" is suggested first after five letters; "kritzeln" never. `zeichnen` moved to the stronger subtitle |
| fr-FR | subtitle "Tes créations ..."; jardin, noël | subtitle "Dessiner : ..."; apprendre, chiffres, 3 ans | "créations" is no word for this search (not measured); "jeux enfant 3 ans" comes first after nine letters |
| it | subtitle "La tua arte ..."; dipingere, animali, giardino, principessa, natale | subtitle "Disegnare: ..."; vestiti, travestimenti, imparare, pittura, magia, creatività | "principessa" is never suggested; "travestimenti" and "vestire" have 6 to 7 small apps |
| es-ES | subtitle "Tu arte ..."; vestir, animales, jardín, princesa | subtitle "Dibujar: ..."; disfraces, aprender, formas, contar, creatividad | 9 of the first 10 for "disfraces" are small |
| ru | subtitle "Твой рисунок ..."; рисование, малышам, дино | subtitle "Рисовать — ..."; детей, динозавры, учимся, draw | "динозавры" and "одевалки" come first after three letters |
| zh-Hans | subtitle "孩子的画 ..."; 换装小公主, 圣诞树, 涂鸦板 | subtitle "宝宝涂鸦 ..."; 学画画, 涂色画板, 动物花园, 数数认识形状 | dress-up results have a middle of 101,455 ratings; 宝宝 and 涂鸦 now stand in the subtitle |

The new subtitles are plainer than the old ones ("Dein Bild wird in 3D lebendig" sounds warmer). That is the price of a searched word in a strong place. No native speaker has read them.

**Looked good, are wrong.** The people who type these want something else: "egg hatching" (poultry incubators), "hatch" (a sleep device), "formes" (fitness), "atelier" (car workshops), "nursery" (parent portals), "reception" (visitor check-in).
"Montessori" would be untrue. "Learn to draw" is not promised: the game teaches no drawing.

**Christmas** is out of the lists until autumn. Apple calls seasonal words highly competitive, but small apps stand in 7 of the first 10 for "christmas tree" (US) and all 10 for "weihnachtsbaum".
In October, put `christmas,tree` / `weihnachtsbaum` / `noël,sapin` / `natale` / `navidad` / `ёлка` / `圣诞树` in with a new version, in place of story, formen, chiffres, magia, contar, учимся, 学画画.
Keywords change only with a version, so plan one.

## Which languages each store reads

Apple's table (App Store localizations) lists the languages a store supports. AppTweak (tested with invented words) and ASO.dev (updated 2026-11-25) say the same ones are searched. Apple does not state that second part.

| Store | Reads | What that means here |
|---|---|---|
| United States | en-US, es-MX, fr, ru, zh-Hans, and ar, zh-Hant, ko, pt-BR, vi | es-MX is new space |
| Great Britain | en-GB; AppTweak adds en-AU, Apple and ASO.dev do not | British words now |
| Canada | en-CA, fr-CA | the French page did not reach Canada before |
| Australia | en-AU, en-GB | two English lists, so they hold different words |
| Germany, Austria | de, en-GB | |
| Switzerland | de, fr, it, en-GB | |
| France, Italy, Spain, Mexico, Russia, China | own language, en-GB (Spain also Catalan, Russia also Ukrainian) | |

- **en-GB replaces, it does not add.** In the owner's other app the en-US list was found in the German and French stores without an en-GB one (measured 2026-12-06). en-GB gives British spelling and words, not a second list.
- **en-CA was left out** for the same reason: it would only replace the English text shown there.
- **zh-Hant and pt-BR were left out.** The app does not speak them. A page in a language suggests the app has it (guideline 2.3 asks for accurate metadata). zh-Hant becomes honest once the game has traditional characters.
- **No English words in es-MX to gain US space.** It is a known trick; the list would no longer describe the page it belongs to.
- **Pictures:** the four new locales need screenshots too, or App Store Connect shows those of another language. Captions are in `listing.json`; en-GB and en-AU can use the English files, fr-CA the French, es-MX the Spanish.

## Bytes or characters

Apple's help page says "up to 100 bytes"; its search page and product page say "100 characters". In the owner's other app App Store Connect **saved a Russian list of 100 characters and 189 bytes** (2026-12-06).
`listing.json` keeps to 100 bytes, as asked. If App Store Connect accepts them, these are better:

```
ru       детей,раскраска,рисование,единорог,одевалки,динозавры,учимся,малышам,творчество,фигуры,сказки,draw
zh-Hans  学画画,涂色画板,简笔画,独角兽,小恐龙,动物花园,幼儿园早教,数数认识形状,宝宝画画,儿童涂色,换装小公主,圣诞树,小动物,认形状
```
(98 characters / 181 bytes; 66 / 172.) A refused save changes nothing.

## The measurements

- **Suggested** = letters typed before Apple suggests the term, and its place in the list. Asked at 3, 5 and 9 letters and the full term (Chinese: 1, 2, full), so the true number can be lower. "Never" = not even at the full term.
- **First ten** = the search page of the App Store on the web, iPhone, that country. Rating counts from Apple's lookup service, same country.
- **Score** = demand x reachable x relevance, 0 to 25. Demand: 5 (up to 3 letters), 4 (up to 5), 3 (up to 9), 2 (more), 0.5 (never); a Chinese character counts as three letters. Reachable: apps under 100 ratings in the first ten, at most 5.
  Relevance, judged by hand: 1, 0.5, or 0 where people want something else. The weights are this study's own; use the order, not the number.

### United States
| Term | Suggested (letters, place) | Ratings: middle / lowest of the first ten | Under 100 ratings | Name has the term | Score |
|---|---|---|---|---|---|
| art for kids | 5, 5 | 78 / 0 | 5 of 10 | 4 | 20 |
| shapes | 5, 9 | 2,075 / 1 | 5 of 10 | 8 | 20 |
| doodle for kids | 8, 1 | 2 / 0 | 7 of 10 | 3 | 15 |
| kids art | 8, 3 | 1,109 / 0 | 5 of 10 | 5 | 15 |
| 3d drawing | 5, 3 | 7,622 / 2 | 5 of 10 | 2 | 10 |
| finger paint | 12, 2 | 7 / 0 | 7 of 10 | 6 | 10 |
| numbers for kids | 16, 3 | 476 / 0 | 5 of 10 | 4 | 10 |
| scribble | 5, 4 | 71 / 0 | 6 of 10 | 5 | 10 |
| christmas tree | 14, 4 | 16 / 0 | 7 of 10 | 9 | 10 |
| paint for kids | 8, 3 | 23,282 / 0 | 3 of 10 | 1 | 9 |
| toddler drawing | 15, 4 | 1,209 / 1 | 4 of 10 | 2 | 8 |
| preschool learning | 5, 10 | 8,770 / 1 | 2 of 10 | 2 | 8 |
| quiet games | 8, 1 | 48 / 0 | 6 of 10 | 2 | 7.5 |
| kids drawing | 8, 3 | 29,241 / 1 | 2 of 10 | 7 | 6 |
| unicorn coloring | 16, 3 | 51 / 0 | 6 of 10 | 9 | 5 |
| dress up games | 3, 4 | 63,283 / 4 | 1 of 10 | 0 | 5 |
| story maker | 8, 1 | 3,161 / 0 | 3 of 10 | 7 | 4.5 |
| drawing for kids | 16, 2 | 32,928 / 0 | 1 of 10 | 3 | 2 |
| magic drawing | never | 1,912 / 0 | 4 of 10 | 5 | 2 |
| coloring for kids | 17, 2 | 79,007 / 0 | 1 of 10 | 3 | 1 |
| draw | never | 246,774 / 81,406 | 0 of 10 | 8 | 0 |
| drawing games | 5, 4 | 181,404 / 36,653 | 0 of 10 | 1 | 0 |
| coloring | 8, 7 | 275,903 / 5,444 | 0 of 10 | 7 | 0 |
| dinosaur games | 3, 1 | 76,121 / 1,853 | 0 of 10 | 2 | 0 |
| kids games | 3, 2 | 133,982 / 11,122 | 0 of 10 | 3 | 0 |
| egg hatching | 5, 3 | 0 / 0 | 10 of 10 | 2 | 0 |
| montessori | 5, 4 | 7 / 0 | 7 of 10 | 9 | 0 |

### Great Britain
| Term | Suggested (letters, place) | Ratings: middle / lowest of the first ten | Under 100 ratings | Name has the term | Score |
|---|---|---|---|---|---|
| art for kids | 5, 2 | 14 / 0 | 7 of 10 | 4 | 20 |
| shapes | 5, 10 | 0 / 0 | 7 of 10 | 8 | 20 |
| drawing for kids | 5, 10 | 2,200 / 0 | 4 of 10 | 4 | 16 |
| kids art | 8, 1 | 16 / 0 | 6 of 10 | 4 | 15 |
| finger paint | 9, 1 | 0 / 0 | 9 of 10 | 9 | 15 |
| paint for kids | 9, 1 | 409 / 0 | 5 of 10 | 1 | 15 |
| unicorn games | 5, 3 | 764 / 0 | 3 of 10 | 1 | 12 |
| animal games for kids | 9, 2 | 146 / 0 | 4 of 10 | 0 | 12 |
| 3d drawing | 5, 4 | 909 / 0 | 5 of 10 | 2 | 10 |
| unicorn colouring | 9, 1 | 800 / 0 | 5 of 10 | 1 | 7.5 |
| kids drawing | 9, 2 | 12,117 / 0 | 2 of 10 | 4 | 6 |
| story maker | 9, 1 | 167 / 0 | 4 of 10 | 7 | 6 |
| math for kids | 9, 1 | 3,615 / 0 | 2 of 10 | 6 | 6 |
| colouring | 3, 2 | 58,739 / 1,065 | 0 of 10 | 5 | 0 |
| dinosaur games | not asked | 3,686 / 20 | 1 of 10 | 2 | - |
| kids games | not asked | 35,693 / 5,045 | 0 of 10 | 2 | - |

### Germany
| Term | Suggested (letters, place) | Ratings: middle / lowest of the first ten | Under 100 ratings | Name has the term | Score |
|---|---|---|---|---|---|
| anzieh spiele | 3, 1 | 66 / 2 | 5 of 10 | 7 | 25 |
| verkleiden | 5, 1 | 38 / 0 | 6 of 10 | 7 | 20 |
| kinderspiele | 9, 1 | 2,095 / 11 | 4 of 10 | 3 | 12 |
| zahlen lernen | 9, 2 | 610 / 0 | 4 of 10 | 4 | 12 |
| formen | 6, 9 | 2,043 / 0 | 4 of 10 | 6 | 12 |
| einhorn spiele | 5, 1 | 410 / 5 | 3 of 10 | 1 | 12 |
| lernspiele für kinder | 21, 5 | 32 / 2 | 7 of 10 | 1 | 10 |
| anziehen | 3, 9 | 766 / 2 | 2 of 10 | 0 | 10 |
| dino spiele | 3, 5 | 679 / 20 | 2 of 10 | 3 | 10 |
| 3d zeichnen | 5, 1 | 912 / 9 | 3 of 10 | 0 | 6 |
| malen für kinder | 3, 3 | 5,943 / 9 | 1 of 10 | 6 | 5 |
| malspiele | 5, 1 | 6,925 / 9 | 1 of 10 | 1 | 4 |
| ausmalen für kinder | 5, 1 | 3,065 / 0 | 2 of 10 | 3 | 4 |
| zeichnen lernen | 5, 5 | 5,409 / 5 | 2 of 10 | 8 | 4 |
| kritzeln | never | 1,138 / 0 | 3 of 10 | 3 | 1.5 |
| malen | 3, 2 | 29,916 / 365 | 0 of 10 | 4 | 0 |
| basteln | 5, 1 | 277 / 0 | 5 of 10 | 3 | 0 |

### France
| Term | Suggested (letters, place) | Ratings: middle / lowest of the first ten | Under 100 ratings | Name has the term | Score |
|---|---|---|---|---|---|
| habillage | 5, 1 | 3,136 / 8 | 2 of 10 | 6 | 8 |
| animaux | 5, 6 | 1,675 / 4 | 2 of 10 | 6 | 8 |
| licorne | 7, 1 | 709 / 43 | 2 of 10 | 4 | 6 |
| jeux habillage | 9, 2 | 2,491 / 17 | 2 of 10 | 3 | 6 |
| jeux enfant 3 ans | 9, 1 | 17,532 / 8 | 2 of 10 | 1 | 6 |
| coloriage enfant | 9, 4 | 3,841 / 1 | 2 of 10 | 5 | 3 |
| gribouillage | never | 8 / 0 | 7 of 10 | 3 | 2.5 |
| déguisement | never | 2 / 0 | 6 of 9 | 3 | 2.5 |
| apprendre à dessiner | 20, 2 | 1,241 / 43 | 2 of 10 | 1 | 2 |
| dessin enfant | 5, 7 | 4,646 / 210 | 0 of 9 | 3 | 0 |
| dessin | 3, 2 | 11,718 / 163 | 0 of 10 | 0 | 0 |
| coloriage | 3, 2 | 28,305 / 972 | 0 of 10 | 10 | 0 |

### Italy
| Term | Suggested (letters, place) | Ratings: middle / lowest of the first ten | Under 100 ratings | Name has the term | Score |
|---|---|---|---|---|---|
| dinosauri | 3, 6 | 524 / 0 | 4 of 10 | 0 | 20 |
| vestire | 5, 7 | 62 / 2 | 6 of 10 | 6 | 20 |
| unicorni | 5, 6 | 646 / 8 | 4 of 10 | 0 | 16 |
| travestimenti | 9, 2 | 2 / 0 | 7 of 8 | 3 | 15 |
| giochi di vestire | 17, 1 | 147 / 1 | 5 of 10 | 2 | 10 |
| creatività | 9, 1 | 1,079 / 36 | 3 of 10 | 0 | 9 |
| disegnare per bambini | 5, 7 | 2,359 / 58 | 2 of 10 | 1 | 8 |
| pittura | 5, 1 | 2,414 / 5 | 2 of 10 | 3 | 8 |
| disegno 3d | 9, 1 | 358 / 2 | 3 of 10 | 0 | 4.5 |
| imparare a disegnare | 20, 2 | 776 / 0 | 4 of 10 | 0 | 4 |
| scarabocchi | never | 0 / 0 | 9 of 10 | 8 | 2.5 |
| disegno bambini | 5, 8 | 2,645 / 400 | 0 of 10 | 1 | 0 |
| disegni per bambini | 9, 2 | 4,507 / 2,029 | 0 of 9 | 1 | 0 |

### Spain
| Term | Suggested (letters, place) | Ratings: middle / lowest of the first ten | Under 100 ratings | Name has the term | Score |
|---|---|---|---|---|---|
| disfraces | 9, 2 | 7 / 0 | 9 of 10 | 9 | 15 |
| formas | 6, 8 | 136 / 0 | 4 of 10 | 6 | 12 |
| unicornio | 5, 4 | 407 / 27 | 2 of 10 | 3 | 8 |
| unicornios | 10, 2 | 173 / 13 | 4 of 10 | 1 | 8 |
| creatividad | 11, 1 | 451 / 3 | 4 of 10 | 0 | 8 |
| juegos de dinosaurios | 21, 1 | 1,633 / 0 | 2 of 9 | 0 | 4 |
| dibujo para niños | 9, 2 | 3,097 / 2 | 1 of 10 | 2 | 3 |
| aprender a dibujar | 18, 2 | 933 / 2 | 3 of 10 | 2 | 3 |
| garabatos | never | 0 / 0 | 9 of 10 | 5 | 2.5 |
| colorear | 5, 8 | 7,138 / 129 | 0 of 10 | 4 | 0 |

### Mexico
| Term | Suggested (letters, place) | Ratings: middle / lowest of the first ten | Under 100 ratings | Name has the term | Score |
|---|---|---|---|---|---|
| disfraces | 5, 3 | 1 / 0 | 9 of 10 | 8 | 20 |
| unicornio | 5, 2 | 119 / 0 | 5 of 10 | 4 | 20 |
| preescolar | 5, 5 | 971 / 0 | 5 of 10 | 6 | 20 |
| dibujar para niños | 9, 2 | 272 / 3 | 5 of 10 | 1 | 15 |
| formas | 6, 7 | 6 / 0 | 8 of 10 | 5 | 15 |
| dibujos para niños | 9, 2 | 743 / 0 | 4 of 10 | 0 | 12 |
| dinosaurios | 3, 2 | 1,461 / 41 | 2 of 10 | 2 | 10 |
| juegos de dinosaurios | 21, 1 | 388 / 1 | 5 of 10 | 0 | 10 |
| dibujo para niños | 9, 2 | 6,533 / 0 | 3 of 10 | 1 | 9 |
| infantil | 5, 1 | 3,663 / 18 | 2 of 10 | 1 | 8 |
| dibujo 3d | 9, 1 | 264 / 0 | 5 of 10 | 2 | 7.5 |
| pintar para niños | 9, 1 | 1,482 / 0 | 2 of 10 | 3 | 6 |
| colorear para niños | 19, 1 | 927 / 0 | 4 of 10 | 4 | 4 |
| juegos de 3 años | 16, 1 | 39,748 / 0 | 2 of 10 | 0 | 4 |
| garabatos | never | 0 / 0 | 9 of 10 | 3 | 2.5 |

### Russia
| Term | Suggested (letters, place) | Ratings: middle / lowest of the first ten | Under 100 ratings | Name has the term | Score |
|---|---|---|---|---|---|
| единорог | 3, 6 | 518 / 21 | 3 of 10 | 5 | 15 |
| одевалки | 3, 1 | 697 / 0 | 3 of 10 | 2 | 15 |
| одевалки для девочек | 3, 2 | 4,649 / 13 | 3 of 10 | 0 | 15 |
| малышам | 7, 2 | 7,429 / 0 | 4 of 10 | 0 | 12 |
| рисовалка | 3, 5 | 33,987 / 0 | 2 of 10 | 1 | 10 |
| учимся рисовать | 5, 3 | 103 / 0 | 5 of 10 | 3 | 10 |
| динозавры | 3, 1 | 1,500 / 7 | 2 of 10 | 1 | 10 |
| рисование для детей | 3, 8 | 17,032 / 29 | 1 of 10 | 0 | 5 |
| рисовалка для детей | 5, 9 | 6,800 / 29 | 1 of 10 | 1 | 4 |
| раскраска | 3, 2 | 32,577 / 11 | 1 of 10 | 6 | 2.5 |

### China mainland
| Term | Suggested (letters, place) | Ratings: middle / lowest of the first ten | Under 100 ratings | Name has the term | Score |
|---|---|---|---|---|---|
| 涂鸦板 | 3, 1 | 142 / 0 | 5 of 10 | 1 | 15 |
| 独角兽 | 2, 1 | 143 / 0 | 5 of 10 | 9 | 15 |
| 小恐龙 | 2, 2 | 70 / 0 | 6 of 10 | 1 | 15 |
| 数数 | 2, 7 | 598 / 0 | 4 of 10 | 6 | 12 |
| 宝宝画画 | 4, 4 | 3,698 / 1 | 4 of 10 | 4 | 8 |
| 学画画 | 2, 2 | 1 / 0 | 6 of 10 | 7 | 7.5 |
| 动物园 | 2, 7 | 17 / 0 | 7 of 10 | 9 | 7.5 |
| 儿童涂鸦 | 4, 2 | 10,934 / 0 | 3 of 10 | 2 | 6 |
| 宝宝涂色 | 4, 1 | 5 / 0 | 6 of 10 | 1 | 5 |
| 儿童涂色 | 4, 2 | 5,418 / 0 | 5 of 10 | 5 | 5 |
| 儿童简笔画 | 5, 1 | 965 / 0 | 5 of 10 | 1 | 5 |
| 3d画画 | 4, 1 | 1,921 / 2 | 4 of 10 | 1 | 4 |
| 幼儿园游戏 | 5, 1 | 11,941 / 0 | 2 of 10 | 0 | 4 |
| 儿童画画 | 1, 7 | 27,746 / 4,811 | 0 of 10 | 3 | 0 |
| 画画 | 1, 8 | 56,042 / 2,318 | 0 of 10 | 3 | 0 |

Canada and Australia are as open as Great Britain or more: "doodle for kids" 7 and 8 small apps of 10, "art for kids" 6 and 6, "finger paint" 7 and 9. In Austria and Switzerland "malen für kinder" has 3 (Germany: 1), "zeichnen lernen" 7.

**Google and YouTube** confirm the wording: "drawing games for kids", "drawing app for toddlers", "mal app für kinder", "malen für kinder ab 4", "dessin enfant 3 ans", "disegni per bambini di 4 5 anni", "dibujos para niños de 3 años", "рисование для детей 3 лет".
"App that makes drawings come to life" is typed on Google, but Apple never suggests "drawing comes to life": good for the description and a web page, not for keywords.

## Other levers

| Lever | Does it count? | Now, at no cost | Sure? |
|---|---|---|---|
| Category | Apple: primary and secondary category "are indexed by our search algorithm" | Education and Entertainment stay; neither word is in the lists | High |
| Promotional text | Apple: "doesn't affect your app's search ranking" | Left unchanged; it is for people | High |
| Screenshot captions | Disputed. Appfigures: read since June 2025. ConsultMyApp: 1 of 64 phrases unexplained, "no strong evidence". Apple silent | Captions already say draw, garden, dinos, unicorns, tree, count, shapes. Change nothing for search. The first one to three pictures show in search results | Medium that it does not matter much |
| Ratings | Apple: they influence search | Apple allows its own prompt three times in 365 days and forbids home-made ones. In a game for children under six a child would answer it: do not show it in play. If at all, behind the grown-ups' gear. Ask families and testers to rate after release, without reward | High on the rule, judgement on the rest |
| In-app events | Apple: they show in search and can be searched for. People without the app see screenshots instead | After release: for example a Christmas or Easter event with really new content. "General promotions" are not accepted. Apple's page has no special rule for children's apps | High; effect on a new app unknown |
| Custom product pages | Apple: can appear in search for keywords taken from the approved version; up to 70 | After approval: a dinosaur/unicorn page (`dinosaur`, `unicorn`) and a dress-up page (`dress up`). They improve the picture shown, not the rank | High |
| Apple's tags | Made by Apple from the metadata, the developer can remove wrong ones (press and ASO blogs) | Look at them once the app is live | Medium |
| Description | AppTweak: not a ranking factor | Leave | Medium |

## How sure

| Claim | Confidence | Basis |
|---|---|---|
| Big head words are out of reach now | High | measured in nine stores |
| Small apps do stand in the first ten for the chosen words | High | measured; some may be there through their own name |
| This app will reach the first ten or twenty for them | **Not known** | only the live app can show it |
| Extra languages are searched as listed | Medium to high | Apple's table, two vendors, one own measurement |
| "drawing" also finds "draw", at another rank | Medium | own test, hidden keyword fields |
| Name weighs more than subtitle, subtitle more than keywords | Medium | vendors agree, Apple gives no weights |

**Searched for the opposite:** "cross-localization no longer works 2026" brought no source saying so. The screenshot theory did meet a contrary test, see above.

## Not measured
- Real search volume: Apple publishes none. Its popularity numbers need an Apple Ads account. Letters-before-suggestion is a stand-in.
- The web store's order may differ from an iPhone's.
- Suggestions for the US Spanish, Canadian English, Austrian, Swiss, Taiwanese, Dutch and Brazilian lists were not finished: Apple limits the number of questions. Their first tens were read.
- Whether Chinese phrases like 数数认识形状 are split into words by Apple; `学画画` repeats 画画 from the name because the whole phrase is typed.
- One day in the Christmas week: ranks and suggestions are seasonal.

## Next
1. Enter the texts; try the longer Russian and Chinese lists.
2. Four weeks after release, read App Store Connect's search figures and replace words that bring no views.
3. October: the Christmas words, with a new version.

## Sources
- Apple: [Search](https://developer.apple.com/app-store/search/), [Product page](https://developer.apple.com/app-store/product-page/), [Platform version information](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information), [App Store localizations](https://developer.apple.com/help/app-store-connect/reference/app-information/app-store-localizations), [Review guidelines](https://developer.apple.com/app-store/review/guidelines/) (1.3, 2.3.7, 2.3.8, 2.3.13, 5.6.1), [In-app events](https://developer.apple.com/app-store/in-app-events/), [Custom product pages](https://developer.apple.com/app-store/custom-product-pages/) and [their keywords](https://developer.apple.com/help/app-store-connect/create-custom-product-pages/configure-multiple-product-page-versions), [Ratings](https://developer.apple.com/app-store/ratings-and-reviews/), [Kids](https://developer.apple.com/kids/)
- Vendors, not neutral: [AppTweak on languages](https://www.apptweak.com/en/aso-blog/how-to-benefit-from-cross-localization-on-the-app-store), [ASO.dev on languages](https://aso.dev/aso/cross-localization/), [Mobile Action](https://www.mobileaction.co/blog/app-store-cross-localization/) (search extract), [AppTweak on ranking](https://www.apptweak.com/en/aso-blog/app-store-ranking-factors), [Appfigures on captions](https://appfigures.com/resources/guides/app-store-algorithm-update-2025), [ConsultMyApp on captions](https://consultmyapp.squarespace.com/blog/-is-apple-now-indexing-screenshot-titles-on-the-app-store) (search extract), [TechCrunch on tags](https://techcrunch.com/2025/06/14/the-app-stores-new-ai-generated-tags-are-live-in-the-beta) (search extract)
- Data: App Store search suggestions, App Store web search, iTunes lookup, Google and YouTube suggestions, all 2026-12-27; the store lessons of the owner's other app
