#!/bin/bash
# All App Store pictures, one command:   prototype/store/make.sh [all | en-US de-DE ...]
#   WORK  the private copy everything runs in      OUT  where <locale>/<iphone|ipad|mid|duo>-<1..6>.jpg, header.png and search.png go      FRESH=1  shoot frames again that are there already
#   DEV="iphone duo"  only these devices (mid is made from the frames of iphone)
#   PART=frames | captions   only one half. A frame that is there is kept, so a run that was cut short goes on where it stopped.
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"; SRC="$(dirname "$HERE")"; TMP="${TMPDIR:-/tmp}"
WORK="${WORK:-${TMP%/}/doodle-store}"; OUT="${OUT:-$WORK/shots}"; PART="${PART:-both}"
mkdir -p "$WORK/prototype" "$OUT"
rsync -a --exclude out --exclude prof --exclude node_modules "$SRC/" "$WORK/prototype/"
[ -e "$WORK/prototype/node_modules" ] || ln -s "$SRC/node_modules" "$WORK/prototype/node_modules"
cd "$WORK/prototype" || exit 1
export LISTING="$SRC/../docs/store/listing.json"
# every locale of the store text that has captions, in the order of that file
if [ $# -eq 0 ] || [ "$1" = all ]; then set -- $(node -p "Object.entries(JSON.parse(require('fs').readFileSync(process.env.LISTING))).filter(e=>Array.isArray(e[1].captions)).map(e=>e[0]).join(' ')"); fi
bad=0
shoot() { # device, scene, language: at most 105 s, tried twice
  local f="out/store/$1-$2.png"; [ "$2" = 6 ] && f="out/store/$1-6-$3.png"
  [ -z "${FRESH:-}" ] && [ -s "$f" ] && return 0
  for try in 1 2; do
    rm -f "$f"
    perl -e 'alarm 105; exec @ARGV' node store/shoot.mjs "$1" "$2" "$3" > "out/store/log-$1-$2-$3.txt" 2>&1 && [ -s "$f" ] && { echo "  ok   frame $1 $2 $3"; return 0; }
  done
  rm -f "$f"; echo " FAIL  frame $1 $2 $3, see $PWD/out/store/log-$1-$2-$3.txt"; return 1
}
export DEV="${DEV:-iphone ipad mid duo}"
# all devices of one scene, never more than three browsers
group() { local n="$1" l="$2" p=""; shift 2; for d in "$@"; do shoot $d "$n" "$l" & p="$p $!"; done; for q in $p; do wait $q || bad=1; done; }
SHOOT=""; case " $DEV " in *" iphone "*|*" mid "*) SHOOT="iphone";; esac; for d in ipad duo; do case " $DEV " in *" $d "*) SHOOT="$SHOOT $d";; esac; done
if [ "$PART" != captions ]; then
  ./build.sh || exit 1
  mkdir -p out/store
  for n in 1a 1b 2 3 4 5; do group $n en $SHOOT; done
  for l in "$@"; do group 6 "${l%%-*}" $SHOOT; done
  [ -n "${FRESH:-}" ] && rm -f out/store/{head,search}-wide-*.png
  for d in head search; do [ -s out/store/$d-wide-m.png ] || perl -e 'alarm 105; exec @ARGV' node store/shoot.mjs $d wide > out/store/log-$d.txt 2>&1 || { echo " FAIL  frames $d"; bad=1; }; done
fi
if [ "$PART" != frames ]; then
  for l in "$@"; do node store/compose.mjs out/store "$OUT" "$l" || bad=1; done
  [ -s "$OUT/header.png" ] && [ -s "$OUT/search.png" ] && [ -z "${FRESH:-}" ] || perl -e 'alarm 105; exec @ARGV' node store/half.mjs out/store "$OUT" || bad=1
  for f in "$OUT"/*/*.jpg; do # what the store asks for
    want=1320x2868; case $f in */ipad-*) want=2064x2752;; */mid-*) want=1206x2622;; */duo-*) want=2007x2853;; esac
    got=$(sips -g pixelWidth -g pixelHeight -g hasAlpha "$f" | awk '/Width/{w=$2}/Height/{h=$2}/Alpha/{a=$2}END{print w"x"h" "a}')
    [ "$got" = "$want no" ] || { echo " FAIL  $f is $got"; bad=1; }
  done
  echo "pictures: $(ls "$OUT"/*/*.jpg | wc -l | tr -d ' ') in $OUT"
fi
exit $bad
