#!/bin/sh
# Builds an Android app for real phones, on the live database.
set -eu
cd "$(dirname "$0")/../apps/mobile"

# Android only updates an app signed with the same key, so keep a backup.
KEY="$HOME/.android/spending-tracker.jks"
PASS_FILE="$KEY.pass"
if [ ! -f "$KEY" ] || [ ! -f "$PASS_FILE" ]; then
  echo "Missing $KEY or $PASS_FILE. Restore the backup. A new key can't update installed apps." >&2
  exit 1
fi
PASS=$(cat "$PASS_FILE")

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
JAVA_HOME=$(mise where java@21)
export JAVA_HOME
# Wins over the development address in .env.local.
export EXPO_PUBLIC_CONVEX_URL=https://proper-toad-871.ap-southeast-2.convex.cloud

bunx expo prebuild -p android --no-install --clean
cd android
# expo-updates needs more than Expo's default 512 MB of metaspace.
./gradlew assembleRelease \
  -Dorg.gradle.jvmargs="-Xmx4g -XX:MaxMetaspaceSize=1g" \
  -PreactNativeArchitectures=arm64-v8a \
  -Pandroid.injected.signing.store.file="$KEY" \
  -Pandroid.injected.signing.store.password="$PASS" \
  -Pandroid.injected.signing.key.alias=spending-tracker \
  -Pandroid.injected.signing.key.password="$PASS"
# publish-update.sh compares updates with this file, so it must be the one people get.
cp app/build/outputs/apk/release/app-release.apk "$HOME/Downloads/spending-tracker.apk"
ls -lh "$HOME/Downloads/spending-tracker.apk"
