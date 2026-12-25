#!/bin/bash
# run.sh "script look WxH name" ... : play-throughs side by side, then a short summary
cd "$(dirname "$0")"; for a in "$@"; do set -- $a; rm -f out/play-$4-*.jpg; node $1 $2 $3 $4 > d-$4.txt 2>&1 & done; wait
