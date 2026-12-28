#!/bin/sh
# Proves the QR codes of the built home pages: rasterises every one with headless Chrome and decodes it with
# Vision. Build first (node site/build.mjs). Exits 1 if a code does not say the address its tile links to.
set -eu
cd "$(dirname "$0")/../.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
chrome="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
xcrun swiftc -O -o "$tmp/decode" site/tools/qr-decode.swift
node --input-type=module -e '
  import { readFileSync, writeFileSync } from "node:fs";
  const tmp = process.argv[1];
  let i = 0;
  for (const page of ["", "de/", "fr/", "it/", "es/", "ru/", "zh/"].map((c) => `site/out/${c}index.html`)) {
    for (const [, url, svg] of readFileSync(page, "utf8").matchAll(/<a [^>]*href="(https:[^"]+)"[^>]*data-qr[^>]*>[\s\S]*?(<svg class="qr"[\s\S]*?<\/svg>)/g)) {
      writeFileSync(`${tmp}/${i}.svg`, svg.replace("<svg ", "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"420\" height=\"420\" "));
      writeFileSync(`${tmp}/${i}.url`, url.replace(/&amp;/g, "&"));
      i++;
    }
  }
  if (!i) { console.error("no QR code found in site/out"); process.exit(1); }
' "$tmp"
bad=0
for svg in "$tmp"/*.svg; do
  n=${svg%.svg}
  "$chrome" --headless --disable-gpu --hide-scrollbars --window-size=420,420 --screenshot="$n.png" "file://$svg" >/dev/null 2>&1
  said=$("$tmp/decode" "$n.png")
  echo "$said   (link: $(cat "$n.url"))"
  [ "${said#*: }" = "$(cat "$n.url")" ] || bad=1
done
exit $bad
