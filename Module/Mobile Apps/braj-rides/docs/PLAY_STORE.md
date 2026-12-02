# Publishing to Google Play

Two apps, so two Play listings: **Braj Rides** (riders) and **Braj Rides Driver**.

## One-time setup
1. Google Play Console developer account (one-time $25). Personal accounts created after Nov 2023 must run a **closed test with at least 12 testers for 14 days** before production. Organisation accounts are exempt. Check the current rule in Play Console when you register.
2. Create an Expo account and install EAS: `npm i -g eas-cli && eas login`.

## Build
```bash
cd rider-app
eas build:configure
eas build -p android --profile preview      # APK to test on phones
eas build -p android --profile production    # AAB to upload to Play
```
Repeat in `driver-app`. EAS manages your signing key; let it, and keep the Expo account safe.

## Store listing needs
- App name, short and full description in Hindi and English
- Icon 512x512, feature graphic 1024x500, at least 2 phone screenshots
- **Privacy policy URL** (required because you collect phone number and location): `https://YOUR-DOMAIN/privacy` (served by the backend).
- **Data safety form**: collects phone number, name, precise location (to provide ride service), shared with drivers during a trip.
- **Location permission declaration**: precise location while the app is in use, needed to set pickup and show nearby drivers. For the driver app, explain live tracking during rides.
- Content rating questionnaire, target audience 18+, app category "Maps and navigation" or "Travel and local".
- Delete-account page URL: `https://YOUR-DOMAIN/delete-account`. The in-app path is Settings, Delete my account.

## Before production
- Set `versionCode` higher on every upload.
- Replace the dev API URL in `app.json` with your HTTPS domain.
- Restrict the Google Maps key to your app's package name and signing SHA-1.
