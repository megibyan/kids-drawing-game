#!/bin/bash
# The App Store previews: <language>-phone.mp4 (886 x 1920, also for iPhone Duo) and <language>-ipad.mp4 (1200 x 1600, the real layout of an iPad), about 25 s, 30 pictures a second.
#   store/film.sh [out folder] [language ...]      DEV="phone ipad"      FILM=shots | join  only one half      FRESH=1  take the shots again that are there already
# Run in a copy of prototype/ that has been built (build.sh). Nothing beyond Chrome, node and the Swift compiler of Xcode. Two browsers at a time.
# Only the little task shows words: it is filmed in every language, everything else once for each size. A run that was cut short goes on where it stopped. The cut is CUT in film-shots.mjs.
cd "$(dirname "$0")/.." || exit 1; OUT=${1:-out/store/film}; shift; LANGS="${*:-en de fr it es ru zh}"; DEVS="${DEV:-phone ipad}"; mkdir -p "$OUT" out/film out/film-ipad
of() { [ "$1" = ipad ] && echo out/film-ipad || echo out/film; }
if [ "$FILM" != join ]; then
  # the shots are taken without the music of the place (it would begin anew at every cut); it comes in one piece from the shot 'music', taken with the game as it is
  if [ ! -s film.bundle.js ] || [ -n "$FRESH" ]; then
    mkdir -p out/film-src && rsync -a --include='*.js' --include='*.txt' --include='*.jpg' --include='*/' --exclude='out/' --exclude='node_modules' --exclude='prof/' --exclude='*' ./ out/film-src/ && ln -sfn "$PWD/node_modules" out/film-src/node_modules
    sed "s/if (!MOODS\[m\]) m = 'off';/m = 'off';/" sound.js > out/film-src/sound.js; cmp -s sound.js out/film-src/sound.js && { echo "FAIL: the line that chooses the music is no longer in sound.js"; exit 1; }
    (cd out/film-src && npx esbuild main.js --loader:.txt=text --bundle --minify --loader:.jpg=dataurl --format=iife --global-name=TreeLab --outfile=../../film.bundle.js --log-level=error) || exit 1
  fi
  sed 's/lab.bundle.js/film.bundle.js/' play.html > film.html
  jobs=(); for d in $DEVS; do for s in cat feed swing hatch dress xmas; do jobs+=("$d $s en $s"); done; for l in $LANGS; do jobs+=("$d task $l task-$l"); done; done; jobs+=("phone music en music")
  take() { local d=$1 s=$2 l=$3 o; o="$(of $1)"; [ -z "$FRESH" ] && [ -f "$o/$4/whole" ] && return 0
    DEV=$d FILM_LANG=$l perl -e 'alarm 150; exec @ARGV' node store/film.mjs $s $o > "$o/$4.txt" 2>&1 && ! grep -q "FAIL\|ERRORS" "$o/$4.txt" && touch "$o/$4/whole"; grep -hE "pictures|FAIL|ERRORS" "$o/$4.txt" | sed "s/^/$d $l/" | cut -c1-200; [ -f "$o/$4/whole" ] || echo "FAIL $*"; }
  for ((i = 0; i < ${#jobs[@]}; i += 2)); do take ${jobs[i]} & [ -n "${jobs[i+1]}" ] && take ${jobs[i+1]} & wait; done
fi
[ "$FILM" = shots ] && exit 0
ln -sfn ../film/music out/film-ipad/music
swiftc -O store/film.swift -o out/film/join 2>&1 | grep "error:" && exit 1
node store/film-tags.mjs || exit 1; bad=0
for d in $DEVS; do
  o=$(of $d); size=886x1920; [ $d = ipad ] && size=1200x1600; export FILM_SIZE=$size
  for l in $LANGS; do
    for k in buy free; do t=out/film/tag-$d-$l-$k; [ -s $t.png ] && [ $t.png -nt store/film-shots.mjs ] && [ $t.png -nt store/film-tags.mjs ] || perl -e 'alarm 40; exec @ARGV' "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --no-first-run --allow-file-access-from-files --user-data-dir="$PWD/prof/tag" --hide-scrollbars --default-background-color=00000000 --window-size=${size/x/,} --virtual-time-budget=8000 --screenshot="$PWD/$t.png" "file://$PWD/$t.html" 2>/dev/null; cp $t.png $o/tag-$l-$k.png || { echo "FAIL label $t"; exit 1; }; done
    CUT=$(node -e "import('./store/film-shots.mjs').then((m) => console.log(m.CUT.map(([s, a, b, k]) => [m.SHOTS[s].words ? s + '-$l' : s, a, b, '$l-' + k].join(':')).join(' ')))")
    f="$OUT/$l-$d"; out/film/join $o "$f.mp4" 0.55 1 $CUT && out/film/join check "$f.mp4" > "$o/check-$l.txt" && out/film/join sheet "$f.mp4" "$f.jpg" 15 && echo "ok $l-$d $(grep -h 'seconds\|vide\|soun\|pictures' "$o/check-$l.txt" | tr '\n' ' ')" || { echo "FAIL $f"; bad=1; }
  done
done
rm -rf prof/tag "$OUT"/*.sb-*; exit $bad
