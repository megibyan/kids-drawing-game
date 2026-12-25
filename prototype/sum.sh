#!/bin/bash
cd "$(dirname "$0")"; for n in "$@"; do echo "== $n: $(grep -c '^  ok' d-$n.txt) ok"; grep -v '^[0-9]' d-$n.txt | grep -v '^  ok' | cut -c1-400; done
