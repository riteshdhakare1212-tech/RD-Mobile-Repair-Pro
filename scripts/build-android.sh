#!/usr/bin/env bash
set -euo pipefail

echo "=== Building RD Mobile Repair Pro Web Bundle ==="
npm ci
npm run build

echo "=== Preserving custom RD logo mipmap icons ==="
TMP_ICONS="$(mktemp -d)"
if [ -d "android/app/src/main/res" ]; then
  cp -r android/app/src/main/res/mipmap-* "$TMP_ICONS/" 2>/dev/null || true
fi

echo "=== Syncing Capacitor Android Project ==="
npx cap sync android

if [ -d "$TMP_ICONS" ]; then
  cp -rf "$TMP_ICONS"/mipmap-* android/app/src/main/res/ 2>/dev/null || true
  rm -rf "$TMP_ICONS"
fi

if [ ! -f "android/gradlew" ]; then
  echo "Generating Gradle wrapper via Android Studio / Capacitor..."
  rm -rf android_fresh
  echo "Note: Run 'npx cap add android' once on Node 24+ if gradlew is missing, then restore android/app/src/main/AndroidManifest.xml and mipmap icons."
  exit 1
fi

chmod +x android/gradlew
cd android

echo "=== Building Release APK ==="
./gradlew assembleRelease

echo "=== Building Google Play Store AAB ==="
./gradlew bundleRelease

echo ""
echo "Build complete!"
echo "APK: android/app/build/outputs/apk/release/app-release.apk (or app-release-unsigned.apk)"
echo "AAB: android/app/build/outputs/bundle/release/app-release.aab"
