V675 launch preparation (not an Android build)
1. Deploy manifest and both PNGs beside the V674 steward-mobile.html. Keep existing service worker unchanged. Verify exact live HTTPS URL and manifest in Chrome DevTools.
2. Use https://www.pwabuilder.com/ or Bubblewrap to package that verified URL. Set package in.balajinextgen.happyserve. Keep signing keys private.
3. In Play Console create app and obtain Play app signing SHA-256. Replace placeholder in assetlinks.example.json and deploy as /.well-known/assetlinks.json on exact launch origin; merge existing entries.
4. Build signed AAB with current Play target API requirements. Test login, offline recovery, duplicate order prevention, KOT printers, back navigation and external links on Android.
5. Complete privacy policy, data safety, app access reviewer credentials, testing and release requirements in Play Console.
Icons are upscaled from existing embedded 167px icon; replace with original high-resolution artwork before production if needed. No AAB, signing key, live deployment or device tests included.
