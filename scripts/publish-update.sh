#!/bin/sh
# Sends the code on main to installed Android apps. docs/PLAN.md says when.
set -eu
cd "$(dirname "$0")/.."
LIVE=proper-toad-871
APK="$HOME/Downloads/spending-tracker.apk"
stop() { echo "Not published. $1" >&2; exit 1; }

# The server goes first: the new app may need functions that only main has.
git fetch -q origin main
SHA=$(git rev-parse HEAD)
[ -z "$(git status --porcelain)" ] && [ "$SHA" = "$(git rev-parse origin/main)" ] ||
  stop "Run this on main, up to date, with no changes."
GH_TOKEN=$(gh auth token --user orlantquijada)
export GH_TOKEN
[ "$(gh api "repos/orlantquijada/spending-tracker/commits/$SHA/check-runs" \
  --jq '.check_runs[] | select(.name == "Cloudflare Pages").conclusion')" = success ] ||
  stop "The live deploy of this commit hasn't succeeded."

bun install --frozen-lockfile
cd apps/mobile
# Phones ignore an update whose native code differs from theirs.
NEW=$(bunx expo-updates runtimeversion:resolve --platform android | jq -r .runtimeVersion)
[ "$NEW" = "$(unzip -p "$APK" assets/fingerprint)" ] ||
  stop "Native code changed since $APK. Run: bun run build:apk"

# Wins over the development address in .env.local.
export EXPO_PUBLIC_CONVEX_URL="https://$LIVE.ap-southeast-2.convex.cloud"
bunx expo export --platform android --clear
grep -raq "$LIVE" dist/_expo || stop "The live database isn't in the bundle."
! grep -raq hearty-robin-360 dist/_expo || stop "The development database is in the bundle."

bunx eas-cli@28.5.0 update --skip-bundler --platform android --channel production \
  --environment production --non-interactive --message "$(git log -1 --format=%s)"
