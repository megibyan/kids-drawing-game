#!/bin/sh
# Makes the website's tracked pictures in site/img from the game's present-style renders. Run when a render changes.
#   sh site/tools/make-images.sh HERO_RENDERS [WORLD_RENDERS]
# HERO_RENDERS: the folder hero-render.mjs wrote (see site/README.md). WORLD_RENDERS: ipad-2.png … ipad-5.png.
# Needs cwebp (Homebrew: webp). The site build itself does not need it.
set -eu
repo=$(cd "$(dirname "$0")/../.." && pwd)
hero=$(cd "${1:?first argument: the folder with still.png}" && pwd)
worlds=${2:-$repo/prototype/out/site-study-2026-12-28/store}
img=$repo/site/img
rm -rf "$img/hero" "$img/worlds"
mkdir -p "$img/hero" "$img/worlds"

# The renders are squares of 3600 px; the poster's frame is this rectangle of them (32:27).
for w in 1280:1080 2560:2160; do
  cwebp -quiet -q 80 -alpha_q 90 -m 6 -sharp_yuv -crop 520 780 2560 2160 -resize ${w%:*} ${w#*:} "$hero/still.png" -o "$img/hero/still-${w%:*}.webp"
done

for n in 2:garden 3:wild 4:dress 5:christmas; do
  for w in 400 640 960 1440; do
    cwebp -quiet -q 80 -m 6 -sharp_yuv -resize $w 0 "$worlds/ipad-${n%:*}.png" -o "$img/worlds/${n#*:}-$w.webp"
  done
done
sips -Z 192 "$repo/docs/images/icon.png" --out "$img/icon.png" >/dev/null
# for clients that ask for these two by name, whatever the page says
sips -Z 180 "$repo/docs/images/icon.png" --out "$img/apple-touch-icon.png" >/dev/null
sips -Z 48 -s format ico "$repo/docs/images/icon.png" --out "$img/favicon.ico" >/dev/null
du -sh "$img"
