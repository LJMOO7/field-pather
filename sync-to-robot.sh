#!/bin/bash
# Copies the field picker into a robot checkout's deploy folder, which the robot serves on port 5800.
# Usage:
#   ./sync-to-robot.sh ../2026CampClaude           copy the page in and record which commit it came from
#   ./sync-to-robot.sh --check ../2026CampClaude   only report whether the robot's copy matches this checkout
set -euo pipefail

CHECK=0
if [ "${1:-}" = "--check" ]; then CHECK=1; shift; fi
if [ $# -ne 1 ]; then
  echo "Usage: $0 [--check] <robot checkout>" >&2; exit 2
fi

HERE="$(cd "$(dirname "$0")" && pwd)"
DEPLOY="$(cd "$1" && pwd)/src/main/deploy"
if [ ! -d "$DEPLOY" ]; then
  echo "error: $DEPLOY doesn't exist. Point this at the robot repo's top folder." >&2; exit 2
fi

FILES=(pather.html pather.js)

if [ "$CHECK" = 1 ]; then
  status=0
  for f in "${FILES[@]}"; do
    cmp -s "$HERE/$f" "$DEPLOY/$f" || { echo "differs: $f"; status=1; }
  done
  diff -rq "$HERE/pather-fields" "$DEPLOY/pather-fields" || status=1
  if [ "$status" = 0 ]; then echo "The robot's copy matches this checkout."; else echo "Run without --check to update it."; fi
  exit "$status"
fi

for f in "${FILES[@]}"; do cp "$HERE/$f" "$DEPLOY/$f"; done
# Replace the whole field image folder so removed images don't linger. (The robot's own pather/ folder is left alone.)
rm -rf "$DEPLOY/pather-fields"
cp -R "$HERE/pather-fields" "$DEPLOY/pather-fields"

version="$(git -C "$HERE" rev-parse HEAD 2>/dev/null || echo unknown)"
if [ -n "$(git -C "$HERE" status --porcelain -- "${FILES[@]}" pather-fields 2>/dev/null)" ]; then
  version="$version (with uncommitted changes)"
fi
printf 'LJMOO7/field-picker %s\n' "$version" > "$DEPLOY/field-picker.version"
echo "Copied the field picker into $DEPLOY ($version)."
echo "Commit the change in the robot repo, then deploy as usual."
