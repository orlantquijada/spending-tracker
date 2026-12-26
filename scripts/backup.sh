#!/bin/sh
# Saves one copy of the live database a day. docs/PLAN.md says how to restore one.
# launchd runs it every hour, so a failed or missed copy is tried again.
set -eu
umask 077
cd "$(dirname "$0")/.."
export PATH="$HOME/.local/share/mise/installs/node/24/bin:/usr/bin:/bin"

DIR="$HOME/Backups/spending-tracker"
COPY="$DIR/$(date +%Y-%m-%d).zip"
mkdir -p "$DIR"
[ ! -f "$COPY" ] || exit 0

echo "== $(date)"
rm -f "$DIR/unfinished.zip"
timeout 1200 node node_modules/convex/bin/main.js export \
  --deployment proper-toad-871 --path "$DIR/unfinished.zip"
# A cut-off or empty file must never count as a copy. Everyone starts with categories.
unzip -tq "$DIR/unfinished.zip"
[ -n "$(unzip -p "$DIR/unfinished.zip" categories/documents.jsonl | head -c 1)" ]
mv "$DIR/unfinished.zip" "$COPY"

# Keep the newest 90. This runs only after a good copy, so failures delete nothing.
ls -r "$DIR"/????-??-??.zip | tail -n +91 | tr '\n' '\0' | xargs -0 rm -f
