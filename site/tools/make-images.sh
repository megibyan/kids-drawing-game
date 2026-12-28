#!/bin/sh
# Makes the website's pictures in site/img from the game's own renders. Run when a render changes.
# Needs cwebp (Homebrew: webp), and Xcode for the cut-out. The site build needs neither.
set -eu
cd "$(dirname "$0")/../.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
xcrun swiftc -O -o "$tmp/cutout" site/tools/cutout.swift
"$tmp/cutout" docs/store/iphone-6.9-1-drawing-comes-alive.jpg "$tmp/dino.png" "$tmp/plate.png" 0 1530 1320 1250

mkdir -p site/img
# $1 source, $2 name, then the widths; 0 means the source's own width
webp() {
  from=$1; name=$2; shift 2
  for w in "$@"; do
    cwebp -quiet -q 84 -alpha_q 100 -m 6 -sharp_yuv -resize "$w" 0 "$from" -o "site/img/$name-$w.webp"
  done
}
for n in 2-garden:garden 3-dinosaurs-unicorns:wild 4-dress-up:dress 5-christmas:christmas; do
  webp "docs/store/iphone-6.9-${n%:*}.jpg" "${n#*:}" 480 720 1080 1320
done
webp "$tmp/plate.png" alive 480 720 1080 1320
webp "$tmp/dino.png" dino 520 1043
sips -Z 192 docs/images/icon.png --out site/img/icon.png >/dev/null
