#!/bin/bash
# The app's player against every text of every language, in a simulator of its own that is deleted afterwards. Silent.
set -e; cd "$(dirname "$0")/.."; PACKS=${1:-../ios/App/voices}; T=$(mktemp -d); SIM=
trap '[ -n "$SIM" ] && xcrun simctl delete "$SIM"; rm -rf "$T"' EXIT
mkdir "$T/w"; cp voices/check.swift "$T/w/main.swift"; cp "$PACKS"/*.voice "$T/w/"
node --input-type=module -e 'import{execFileSync as r}from"child_process";const o={},out=JSON.parse((await import("fs")).readFileSync("voices/left-out.json"));for(const l of["en","de","fr","it","es","ru","zh"])o[l]=JSON.parse(r("node",["voices/list.mjs",l,"23"],{encoding:"utf8",maxBuffer:1e8})).map(x=>x.text).filter(t=>!(out[l]||[]).includes(t));process.stdout.write(JSON.stringify(o))' > "$T/w/lists.json"
xcrun -sdk iphonesimulator swiftc -swift-version 5 -D DEBUG -target arm64-apple-ios17.0-simulator "$T/w/main.swift" ../ios/App/Speak.swift -o "$T/w/check"
SIM=$(xcrun simctl create "voices-$$" "iPhone 17 Pro"); xcrun simctl boot "$SIM"; xcrun simctl bootstatus "$SIM" > /dev/null
# A simulator that has just started is still busy with itself for about a minute: measured then, the first sentence starts after 90 to 180 ms,
# whatever the player and the packs are; after 75 s it starts after 55 to 67 ms (2026-12-30). The limit of 100 ms is for the player, so it waits.
sleep "${SETTLE:-75}"
xcrun simctl spawn "$SIM" "$T/w/check"
