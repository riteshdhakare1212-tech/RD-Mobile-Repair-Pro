# RD Mobile Repair Pro — Android APK & AAB Build Guide

This container does not include the Android SDK or Java/Gradle compiler, so compiled `.apk` and `.aab` binaries cannot be built directly inside AI Studio. Everything needed to install on Android **and** compile both binaries is now included in this repository.

## Option 1: Install Immediately on Android (PWA — No APK Needed)
1. Open the app URL in **Chrome on Android**.
2. Tap **My Account** → **Install Android App** (or Chrome menu `⋮` → **Install app**).
3. The app installs full-screen with the **RD Mobile Repair Pro** icon, dark `#060A12` theme, offline caching, rear camera photo capture, and video uploads.

## Option 2: Get Downloadable APK & AAB via GitHub Actions (Recommended, No Local Android Studio)
1. Push this repository to a GitHub repository.
2. Open the **Actions** tab → select **Build Android APK & AAB** → click **Run workflow**.
3. When the job finishes, download both artifacts:
   - `RD-Mobile-Repair-Pro-APK` (installable Android `.apk`)
   - `RD-Mobile-Repair-Pro-AAB` (Google Play Store `.aab`)

### Optional: Sign Release APK & AAB in GitHub Actions
Generate your upload keystore once on your computer:
```bash
keytool -genkey -v -keystore rd-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias rdpro
```
Then add these repository secrets in GitHub (**Settings → Secrets and variables → Actions**):
- `ANDROID_KEYSTORE_BASE64` (output of `base64 -w 0 rd-release.jks`)
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS` (`rdpro`)
- `ANDROID_KEY_PASSWORD`

Never commit `.jks` or `keystore.properties` files to git.

## Option 3: Build Locally with Android Studio
**Requirements:** Node.js 24+, Java JDK 21, and Android Studio (API 35 SDK).

1. Install packages and build the web bundle:
   ```bash
   npm install
   npm run build
   ```
2. Back up your customized Android files and generate the Gradle wrapper once:
   ```bash
   mkdir -p /tmp/rd_backup/res
   cp android/app/src/main/AndroidManifest.xml /tmp/rd_backup/
   cp android/app/src/main/java/com/rdmobilerepair/pro/MainActivity.java /tmp/rd_backup/
   cp android/app/src/main/res/values/*.xml /tmp/rd_backup/res/
   cp -r android/app/src/main/res/mipmap-* /tmp/rd_backup/res/
   cp -r android/app/src/main/res/xml /tmp/rd_backup/res/
   cp android/app/build.gradle /tmp/rd_backup/app_build.gradle
   cp android/variables.gradle /tmp/rd_backup/variables.gradle
   rm -rf android
   npx cap add android
   cp /tmp/rd_backup/AndroidManifest.xml android/app/src/main/AndroidManifest.xml
   mkdir -p android/app/src/main/java/com/rdmobilerepair/pro
   cp /tmp/rd_backup/MainActivity.java android/app/src/main/java/com/rdmobilerepair/pro/MainActivity.java
   cp /tmp/rd_backup/res/*.xml android/app/src/main/res/values/
   cp -rf /tmp/rd_backup/res/mipmap-* android/app/src/main/res/
   cp -rf /tmp/rd_backup/res/xml android/app/src/main/res/
   cp /tmp/rd_backup/app_build.gradle android/app/build.gradle
   cp /tmp/rd_backup/variables.gradle android/variables.gradle
   npx cap sync android
   ```
3. Build signed APK & AAB using Android Studio (`Build → Generate Signed Bundle / APK...`) or run:
   ```bash
   ./scripts/build-android.sh
   ```
   Output files:
   - APK: `android/app/build/outputs/apk/release/app-release.apk`
   - AAB: `android/app/build/outputs/bundle/release/app-release.aab`

## Android Permissions Configured
- `CAMERA` (optional hardware feature so all devices can install)
- `READ_MEDIA_IMAGES` & `READ_MEDIA_VIDEO` (Android 13+)
- `READ_EXTERNAL_STORAGE` (maxSdkVersion 32 for Android 12 and below)
- `FileProvider` (`@xml/file_paths`) for reliable rear-camera photo capture inside Customer Details
