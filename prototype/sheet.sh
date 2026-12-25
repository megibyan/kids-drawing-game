#!/bin/bash
cd "$(dirname "$0")"; o=$1; w=$2; h=$3; shift 3; l=$(IFS=,; echo "$*")
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --mute-audio --allow-file-access-from-files --user-data-dir="$PWD/prof/sheet" --hide-scrollbars --window-size=$w,$h --screenshot="$PWD/out/$o.png" "file://$PWD/sheet.html#$l" >/dev/null 2>&1; sips -s format jpeg out/$o.png --out out/$o.jpg >/dev/null
