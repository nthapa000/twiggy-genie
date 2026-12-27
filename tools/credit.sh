#!/bin/sh
# fails when a commit in the range carries an AI credit line or an AI author
# usage: sh tools/credit.sh origin/main..HEAD
bad=$(git log --format='%h %ae %ce%n%B' "$1" | grep -Ei '^co-authored-by:.*(claude|anthropic)|^claude-session:|generated with \[?claude|anthropic\.com' || true)
if [ -n "$bad" ]; then
  echo "AI credit line found:" >&2
  echo "$bad" >&2
  exit 1
fi
echo "Commits are clean."
