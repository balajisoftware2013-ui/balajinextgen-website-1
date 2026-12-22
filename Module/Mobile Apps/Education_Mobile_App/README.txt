BALAJI EDUCATION HUB | MOBILE SOURCE PROJECT

ANDROID (Windows)
Install Node.js 22 and Android Studio with Android SDK 35 and JDK 21. Extract the ZIP. Run SETUP_ANDROID.bat (internet required). It installs dependencies, generates the native Android project and icons, syncs assets and opens Android Studio. In Android Studio wait for Gradle sync, then Run on a phone or emulator. For Play Store use Build > Generate Signed Bundle / APK > Android App Bundle. Choose your own secure signing key. App ID in.balajinextgen.education is a proposed ID; confirm before publishing.

PWA / CLOUDFLARE
Upload all contents of www to an HTTPS hosting folder, not just index.html. Open the URL in Chrome and select Install app / Add to Home screen. iPhone Safari: Share > Add to Home Screen. Local app shell can be cached; YouTube and remote libraries require internet.

IOS NATIVE (Mac only)
Install Xcode and Node.js 22. Run npm install, npx cap add ios, npx capacitor-assets generate --ios, npx cap sync ios, npx cap open ios. Configure signing in Xcode.

LIMITATIONS
This is source code, not a compiled APK/AAB or IPA. Native projects are generated on setup, not included as prebuilt folders. Existing HTML is preserved with localStorage-based data; it is not a secure multi-user backend. YouTube playback depends on availability and embedding permissions. Voice recognition, file import/export, external links and all native features must be tested on actual devices; some browser APIs may need native plugins. No live payments, secure login or cloud synchronization added. Review privacy policy, content permissions and Play Store requirements before release.
