#!/bin/bash
# speed-sim.sh <game.js> [name]: the changes between worlds in the real app in a simulator of its own (deleted afterwards). Prints JSON:
# PAUSE=1: first waits until the other worlds are got ready, and says how long the picture stood still meanwhile. JSON:
# [answer to the tap, new world on the screen, takes a line, ready, whole, longest gap, shader programs made], all but the last in ms. No signing, no device, no sound.
set -e; cd "$(dirname "$0")"; game=$(cd "$(dirname "${1:?game.js}")" && pwd)/$(basename "$1"); set_=$PWD/out/simset; app=$PWD/out/simapp; id=app.treeidrew.game
[ -d "$app/Build" ] || { (cd ../ios && ./make-project.sh >/dev/null && xcodebuild -project GrowMyTree.xcodeproj -scheme GrowMyTree -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath "$app" CODE_SIGNING_ALLOWED=NO build 2>&1 | tail -3); }
bundle=$(ls -d "$app"/Build/Products/Debug-iphonesimulator/*.app); cp "$game" "$bundle/web/game.js"
# times mean nothing on a busy Mac: run it as ../../quiet.sh ./speed-sim.sh ... (the lock names the process that holds it)
q=$(cat ../../locks/quiet/pid 2>/dev/null || echo 0); [ "$q" = "$PPID" ] || [ "$q" = "$(ps -o ppid= -p $PPID | tr -d " ")" ] || { echo "run it through ../../quiet.sh"; exit 1; }
# everything below touches only the device set in our own out folder
mkdir -p "$set_"; s() { xcrun simctl --set "$set_" "$@"; }
trap 's shutdown all >/dev/null 2>&1; s delete all >/dev/null 2>&1; rm -rf "$set_"' EXIT
rt=$(xcrun simctl list runtimes | grep SimRuntime.iOS | grep -v unavailable | grep -oE 'com.apple.CoreSimulator.SimRuntime.iOS-[0-9]+-[0-9]+$' | tail -1); dev=$(s create speed "iPhone 17" "$rt")
s boot "$dev"; s bootstatus "$dev" >/dev/null; s install "$dev" "$bundle"
f="$(s get_app_container "$dev" $id data)/Library/Application Support/saves/speed"
# SAVES=<folder>: starts with these saves. MEM=1: the trip, then the memory of the page's process, the graphics' process and the app (they belong to this device only)
[ -z "$SAVES" ] || { mkdir -p "$(dirname "$f")"; cp "$SAVES"/* "$(dirname "$f")"/; }
kin() { local c; for c in $(pgrep -P "$1"); do echo "$c"; kin "$c"; done; }
mem() { for p in $(kin "$(pgrep -f "launchd_sim .*$dev" | head -1)"); do n=$(ps -o comm= -p "$p"); case "$n" in *WebKit.WebContent*|*WebKit.GPU*|*GrowMyTree*) echo "$1 $(basename "$n") $(footprint -p "$p" 2>/dev/null | grep -m1 -o 'Footprint: [0-9.]* [KMG]B')";; esac; done; }
if [ -n "$BENCH" ]; then s launch "$dev" $id >/dev/null; for i in $(seq 1 110); do sleep 1; [ -f "$f" ] && grep -q '"done":true' "$f" && break; done; cat "$f"; echo; exit 0; fi # BENCH=1: a script of our own in place of the game
if [ -n "$START" ]; then # START=<world|new>: only the start, four times: first launch, then later ones
  d=$(dirname "$f"); mkdir -p "$d"; [ "$START" = new ] || printf %s "$START" > "$d/world-last"; [ -z "$SAVE" ] || cp "$SAVE" "$d/grow-tree-v1"
  for n in 1 2 3 4; do rm -f "$f"; t0=$(perl -MTime::HiRes=time -e 'printf "%d", time*1000'); SIMCTL_CHILD_QUIET=1 SIMCTL_CHILD_START_JS="window.START9=1;$(cat speed-probe.js speed-sim.js)" s launch "$dev" $id >/dev/null
    for i in $(seq 1 120); do sleep 0.5; [ -f "$f" ] && grep -q '"done":true' "$f" && break; done; echo "launch $n (asked at $t0): $(cat "$f")"; s terminate "$dev" $id; sleep 1; done; exit 0; fi
SIMCTL_CHILD_QUIET=1 SIMCTL_CHILD_START_JS="${PAUSE:+window.PAUSE9=1;}$(cat speed-probe.js speed-sim.js)" s launch "$dev" $id >/dev/null
[ -z "$MEM" ] || { sleep 8; mem start || true; } # a process may be gone before it is asked
for i in $(seq 1 150); do sleep 1; [ -f "$f" ] && grep -q '"done":true' "$f" && break; done; [ -z "$MEM" ] || { mem after || true; sleep 5; mem later || true; }; s io "$dev" screenshot "out/sim-${2:-x}.png" >/dev/null 2>&1 || true; cat "$f" || echo "no times written"; echo
