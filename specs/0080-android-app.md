# The site as an Android app

Task: #155. Before it: `0058-android-ready.md`.

## What it is

The project in `android/` packs the site as a Trusted Web Activity: Chrome shows www.marwaristudbook.com in full screen, without an address bar. There is no second code base. A change of the site is in the app at once, without a new version on Google Play.

## Rules

- The name of the package is `com.marwaristudbook.app`. It can never change once the app is on Google Play.
- `public/.well-known/assetlinks.json` holds the fingerprints of the keys that may sign the app. Without the right one, Chrome shows its address bar.
- Google Play signs again with its own key. Its fingerprint (Play Console, App integrity) has to be added beside ours before the closed test.
- The upload key and its passwords are never in the repository. The build reads them from `STUDBOOK_KEY_FILE`, `STUDBOOK_KEY_ALIAS`, `STUDBOOK_KEY_PASSWORD` and `STUDBOOK_STORE_PASSWORD`.
- A link to a horse opens in the app. Notifications of the site appear under the name of the app.
- Android 7 and newer.
- `versionCode` goes up by one with every upload.

## Build

`cd android && gradle bundleRelease` makes the file for Google Play, `gradle assembleRelease` one to try on a phone. JDK 17 or newer, Android SDK 36.

## Done when

- The site and the project name the same package (`test/android.test.ts`).
- Both files build and are signed with the upload key (by hand).
- On a real phone: no address bar, login with Google, adding a photo, a shared link, a notification (DK, by hand).
