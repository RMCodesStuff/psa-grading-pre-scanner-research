#!/usr/bin/env bash
# Runs every test, four at a time. Logs and screenshots go to tests/out.
cd "$(dirname "$0")" && mkdir -p out && node make-photos.js || exit 1
printf '%s\n' "core.js" "scanner-accuracy.js" "grading-and-selling.js 1280 a" "grading-and-selling.js 1280 b" \
  "grading-and-selling.js 390 a" "grading-and-selling.js 390 b" "scans-and-returns.js 390 c" "scans-and-returns.js 1280 d" \
  "check-listing.js desktop" "check-listing.js phone" "check-listing.js bulk" "check-graded-listing.js" "card-page-scan.js" |
xargs -P 4 -I{} bash -c 'log="out/$(echo "{}" | tr " " "_").log"; timeout 90 node {} > "$log" 2>&1; s=$?; [ $s = 0 ] && echo "ok    {}" || { echo "FAIL  {} (exit $s, see tests/$log)"; exit 1; }'
