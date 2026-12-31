1. Install Android Studio and Node.js.
2. Unzip. In this folder run:  npm install   then   npx cap sync android
3. Android Studio > Open > select the "android" folder. Wait for Gradle sync (internet needed).
4. Press Run to test on a phone.
5. Build > Generate Signed App Bundle or APK.

UPDATING AN OLD APP: in android/app/build.gradle set applicationId to the OLD app's ID,
set versionCode higher than the old one, and sign with the OLD key.
