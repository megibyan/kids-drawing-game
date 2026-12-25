#!/bin/bash
cd "$(dirname "$0")"; npx esbuild main.js --bundle --minify --loader:.jpg=dataurl --format=iife --global-name=TreeLab --outfile=lab.bundle.js 2>&1 | tail -4
