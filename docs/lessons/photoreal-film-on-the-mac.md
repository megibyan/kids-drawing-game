# A photoreal promo film, made free on the Mac

Written 2026-12-29. Everything ran on a Mac (Apple silicon, 36 GB); nothing was judged on a phone.

**What worked:** still picture first, then motion, then the edit. Never text straight to video.

| Step | Model | Time each | Note |
|---|---|---|---|
| First still | Z-Image Turbo (`mflux`, 9 steps, 768x1344) | 45 s | faces and rooms real at the first try |
| Same people in the next scene | FLUX.2 klein 4B edit (`mflux`, 4 steps) | 25-60 s | the first still is the reference |
| Motion with sound | LTX-2.5, distilled, 4-second clips at 576x1024, 24 fps | 4-5 min on a quiet Mac, 10-14 min on a busy one | open MLX port; the clip brings its own sound |
| Game on the tablet | own script | 1-2 min | real pictures from `prototype/store/film.mjs` on a green screen |

Licences were read on the model pages in December 2026; read them again before the next use. LTX-2.5 forbids passing its output off as
made by people, so the upload form must say that the film is synthetic.

**What we learned**
1. **Put the best picture in the middle, not at the start.** A clip that starts from the finished laugh has nowhere to go. With the still as
   picture 48 to 72 of 121, the model invents the calm before it: the turn, the notice, the laugh.
2. **A room that turns into a world needs two pictures:** the finished world, and the same picture edited back into a plain room. First and
   last picture given, the model films the change between them, and everybody stays in place.
3. **An editing model leaves the old pose behind** (a third hand, legs in an empty chair, two mothers). Count hands, legs and people in every
   still before it is animated. Do not ask again for the whole scene: edit the good picture and name only what goes.
4. **Say what is there, not only what is not.** "The armchair is empty, bare leather" works better than "no person".
5. **The hand on the tablet is a cut-out that follows the recorded pencil path** (`log` in `shot.json`), so it always touches the line.
   Look for the green screen in one large area: a green rug has green dots too.
6. **The film must show what the game shows, and the same child in every scene:** colour of the dinosaur, the egg, the cape. Film the game first, then write the picture texts.
7. A scene drawn in code (dolls, own renderer) was turned down by the owner; no amount of polish made it look real.
8. **A speech recogniser invents sentences** for laughter and music. The small Whisper model reported the same sentence in two different films,
   running on past the end of one of them. Check single clips, not the mix; look at the confidence; run a doubtful clip twice. It is a hint, not
   proof: somebody still has to listen before posting. With several files in one call, `mlx_whisper` here wrote them all to one name.
9. A queue that waits with `pgrep -f name` can find itself and wait for ever. Wait for a file or a line in a log.

Rules on words, labels and posting: skill `promoting-to-parents`. The owner looks at every film before it goes anywhere.
