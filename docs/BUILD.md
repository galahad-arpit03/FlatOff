# Building and releasing

## You need

- Node.js 22 or later
- For Android: JDK 21 and the Android SDK, platform 36

## Run and test

```bash
cd app
npm ci
npm run dev                                   # app at http://localhost:5173
npm test                                      # booking rules
npx playwright install chromium firefox       # once
npm run build:site                            # website and app into ../_site
npm run test:e2e                              # app on six device types
npm run test:site                             # website
```

## Build the Android app

```bash
cd app
npm run android:sync
cd android
./gradlew assembleRelease
```

The APK is written to `app/android/app/build/outputs/apk/release/`.

### Signing

The release key is kept outside this repository, in `~/.flatoff-signing/`. Gradle reads `keystore.properties` from there, or from the path in `FLATOFF_KEYSTORE_PROPERTIES`:

```properties
storeFile=/full/path/flatoff-release.jks
storePassword=...
keyAlias=flatoff
keyPassword=...
```

**Back this folder up somewhere safe.** Android only accepts updates signed with the same key. If it's lost, everyone has to uninstall the app before installing a new version. Never commit it.

## Publish

- **Website:** the `gh-pages` branch holds the built site. Run `npm run build:site`, then commit the contents of `_site` to that branch.
- **Release:** raise `versionCode` and `versionName` in `app/android/app/build.gradle`, build the APK, commit it with its checksum to the `apk` branch, add `docs/releases/<tag>.md`, then push the tag. The release workflow does the rest.

## Before a Play Store launch

Connect the live backend, publish a full privacy policy, complete the Data safety form, and build an app bundle with `./gradlew bundleRelease`.
