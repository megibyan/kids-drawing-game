#!/bin/bash
# run.sh [folder with Cloud.swift and Main.swift]: typechecks both for the app, then plays two devices over a folder as cloud. Nothing leaves the Mac.
set -e; H="$(cd "$(dirname "$0")" && pwd)"; A="${1:-$H/../../ios/App}"; R="$(mktemp -d)"; trap 'rm -rf "$R"' EXIT
SDK=$(xcrun --sdk iphonesimulator --show-sdk-path)
for v in 5 6; do xcrun swiftc -typecheck -D DEBUG -swift-version $v -target arm64-apple-ios17.0-simulator -sdk "$SDK" "$A/Cloud.swift" "$A/Main.swift" "$A/Silent.swift" -parse-as-library; echo "  ok   typecheck, Swift $v"; done
mkdir "$R/src" "$R/run"; cp "$A/Cloud.swift" "$H/OldCloud.swift" "$H/main.swift" "$R/src/"
python3 - "$A/Main.swift" "$R/src/Store.swift" <<'E'
import sys
m = open(sys.argv[1]).read(); s = m[m.index('final class Store {'):m.index('final class GameController')]; a = 'init() {\n        dir = URL.applicationSupportDirectory.appending(path: "saves")'
assert a in s; open(sys.argv[2], 'w').write('import Foundation\n' + s.replace(a, 'init(_ d: String) {\n        dir = URL(filePath: d)'))
E
xcrun swiftc -D DEBUG -swift-version 5 "$R"/src/*.swift -o "$R/t"
cd "$H/.."; for p in "sync.js new" "swift-sync-test/oldsync.js old"; do set -- $p; npx esbuild "$1" --bundle --format=iife --global-name=S --outfile="$R/run/$2.js" --log-level=error; done
node "$H/cases.mjs" make "$R/run"; "$R/t" "$R/run"; node "$H/cases.mjs" check "$R/run"
