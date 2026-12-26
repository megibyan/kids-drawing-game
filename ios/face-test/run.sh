#!/bin/bash
# The measuring of the magic mirror (the first half of ios/App/Face.swift, and FaceShape.swift) on the Mac, without a simulator and without a camera.
# Every face is drawn here in code. `run.sh <folder>` also writes the drawn faces there, to look at or for FACE_TEST=<folder> in the simulator.
set -e; [ -z "$1" ] || { mkdir -p "$1"; set -- "$(cd "$1" && pwd)"; }; cd "$(dirname "$0")"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
swiftc -O -o "$T/face" ../App/Face.swift ../App/FaceShape.swift draw.swift person.swift persons.swift main.swift
"$T/face" "$@"
