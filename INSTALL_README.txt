BALAJI NEXTGEN SOLUTIONS - MOBILE APPS WEBSITE UPDATE
Updated website gallery only; 27 app cards.

1. Extract this ZIP.
2. Open your existing balajinextgen-website-1 website-root folder (the folder
   containing index.html, mobile-apps.html, Dashboard, Module, assets, downloads).
3. Back up your existing mobile-apps.html, then copy these three items from the
   extracted folder into the root:
      mobile-apps.html                   (replace)
      assets/app-icons/                 (merge into existing assets)
      downloads/BalajiEducationHub-v5.apk (copy into existing downloads)
   Do not replace/delete other contents of assets or downloads. No need to put
   the APK or website icon folder under Module/Mobile Apps.
4. Redeploy the updated website through your existing Netlify process.
5. Open https://balajinextgen.in/mobile-apps.html and check all icons, the
   Education search filter, and Education Hub -> Install App / Download APK.
   The new APK link is:
   https://balajinextgen.in/downloads/BalajiEducationHub-v5.apk

Education Hub web link remains Dashboard/Education/Index.html.
The APK is exactly the supplied file (4,872,193 bytes; 4.87 MB decimal).
SHA-256: b67899ececdb78138f1166290f4dbcacfe66a97404d8a0c872c3879cead6591f
The actual orange Android launcher icon and the original Education Hub logo
were extracted from the supplied APK; the APK was NOT rebuilt or re-signed.
Its archive integrity and unchanged bytes were confirmed. Its signing
certificate, Android device installation, and live website were not tested.
Only install a build you trust. No Google Play listing has been asserted.

StockMitra retains its actual burgundy logo and future secure application URL
configuration. Its cloud connection is still pending.
Other gallery icons are newly styled website images of generic function
symbols, not replacements for native app launcher icons. Lucide glyph license
is included in the assets/app-icons folder.

No native apps, APK launchers, databases, backend or website navigation were
replaced by this update; only website gallery presentation and Education
download / install options were revised.

STOCKMITRA DEMO VIDEO UPDATE
The StockMitra card and installation panel now link to a public illustrated
78-second demo with 11 selectable chapters and subtitles in English, Bengali,
and Hindi. All five roles are covered, with an extra staff wallet chapter.
Copy assets/stockmitra-demo/ into your website's existing assets folder.
The video player URL after deployment is:
https://www.balajinextgen.in/assets/stockmitra-demo/stockmitra-demo.html
This update retains the previously supplied Education APK and all 27 app icons.
Video has no music or narration; English on-screen explanations and optional
translated summary subtitles are provided. All data in the video are simulated.

STOCKMITRA PARTNER RECRUITMENT / REFERRAL AND ANDROID UPDATE
StockMitra card now uses the same pattern as Education Hub:
  Open Demo (or Open App after live setup), Install App, green Android button.
The public DEMO GUIDE can be installed from the HTTPS website as a browser
web app with the name StockMitra Demo. It is NOT the full stock counting app
and it is NOT a native APK. The green button says Install Android Demo until
a verified application URL is connected. The referral CTA requests access
while the live app is pending.

To activate the actual app, set the public meta tag named stockmitra-app-url
in mobile-apps.html to the verified HTTPS StockMitra application origin
(the Node app UI, NOT the D1 Worker storage gateway). The Open App, Install
Android App and Join as Partner buttons then link to the actual app.
Only after you have built and verified a real signed Android APK, set the
stockmitra-android-apk meta tag to its HTTPS URL. The green button will
then say Download Android APK. Do not point it to the Education APK.
Use the existing deployment process and test on an Android device.

The card advertises part-time stock counting opportunities for adults,
including students and professionals. One-time ₹300 referral rewards
require qualifying paid visits at least 30 days apart, active verified
accounts and Super Admin approval. No guaranteed assignments, no joining fee.
