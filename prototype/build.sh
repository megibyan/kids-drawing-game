#!/bin/bash
cd "$(dirname "$0")"; npx esbuild sound-helper.js --bundle --minify --format=iife --outfile=sound-helper.txt --log-level=error; npx esbuild main.js --loader:.txt=text --bundle --minify --loader:.jpg=dataurl --format=iife --global-name=TreeLab --outfile=lab.bundle.js 2>&1 | tail -40; exit ${PIPESTATUS[0]}
