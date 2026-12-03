# Braj Rides: ride app for Mathura, Vrindavan and Govardhan

Everything in one folder.

```
braj-rides/
  backend/      Node.js API + live updates + automation, PostgreSQL/PostGIS
  admin/        Admin panel (one HTML file, served by the API at /admin)
  rider-app/    Rider app, Android (Expo / React Native). English (default), Hindi, Gujarati, Bengali, Marathi, Punjabi
  driver-app/   Driver app, Android (Expo / React Native). English (default), Hindi, Gujarati
  docs/         Play Store steps and launch plan
  docker-compose.yml
```

## 1. Run the backend and admin (10 minutes)

```bash
cp backend/.env.example backend/.env      # set JWT_SECRET, ADMIN_USER, ADMIN_PASS
docker compose up --build
```

- API: http://localhost:4000 (health check at /health)
- Admin panel: http://localhost:4000/admin
- Tables and starter data (fares, fixed-fare cards, packages) are created automatically.
- With `OTP_MODE=dev` the login code is printed in the server log and returned by the API, so you can test without SMS.

Run the automated test of the whole ride flow (needs the API running):

```bash
cd backend && npm install && API=http://localhost:4000 npm run test:e2e
```

A second test covers language saving, quick chat, account deletion and the public pages. Run it on a fresh database:

```bash
API=http://localhost:4000 npm run test:i18n
```

## 2. Run the apps on your phone

```bash
cd rider-app        # then the same for driver-app
npm install
npx expo install --fix     # aligns package versions with the current Expo SDK
```

1. In `app.json` set `extra.apiUrl` to your server. For testing on Wi-Fi use your PC's address, e.g. `http://192.168.1.5:4000`.
2. In `rider-app/app.json` put your Google Maps Android key (Google Cloud Console, enable "Maps SDK for Android").
3. `npx expo start`, then open with the Expo Go app (or `npx expo run:android`).

## 2b. Languages, quick chat, account deletion

- **Language.** English is the default. If the phone is set to a supported language the app starts in it. The choice is saved on the phone and on the server, and can be changed any time in Settings. Server error messages are translated in the app. To add a language, add its block to `src/i18n.js` in the app and its code to the `lang` lists in `backend/src/routes/*.js`.
- **Quick chat.** Rider and driver exchange ready-made messages ("I am here", "Please wait 2 minutes"). Each person reads them in their own language. Free typing is not offered on purpose: it needs a translation service and moderation.
- **Account deletion.** Settings, Delete my account (both apps), plus public pages at `/privacy` and `/delete-account` for the Play Store forms. Set `SUPPORT_EMAIL`, `SUPPORT_PHONE`, `COMPANY_NAME` in `backend/.env`, and have a lawyer read the privacy page before you publish.
- **SMS text.** India needs a DLT-approved template. Register the exact text in `notify.js` with your SMS provider.

## 3. What is automated

| Automation | Where |
|---|---|
| Nearest-driver dispatch, scored by distance, rating and accept rate | `backend/src/dispatch.js` |
| 15-second offer timer, then auto-offer to the next driver (up to 4) | `dispatch.js` |
| Driver gives up a ride after accepting: ride goes back to search automatically | `routes/driver.js` |
| Fixed fares for temple routes, metered fares elsewhere, festival surge on metered fares only | `fare.js`, admin "Fares and surge" |
| Scheduled rides wake up 10 minutes before pickup | `jobs.js` |
| Stuck searches retried; idle drivers set offline after 10 minutes | `jobs.js` |
| Commission: 10% (set `COMMISSION_PCT`). Cash rides add to what the driver owes; UPI rides add to what we owe | `routes/driver.js` |
| Weekly payout list every Monday 6 am IST (UPI earnings minus cash commission owed) | `jobs.js` |
| Driver blocked from going online if commission owed is over ₹500 | `routes/driver.js` |
| Auto-block a driver after 10+ ratings averaging under 3.5 (admin can unblock) | `routes/rider.js` |
| WhatsApp / SMS messages for OTP, approvals, driver coming, payouts | `backend/src/notify.js` (currently prints to log) |

## 4. Honest status: what works and what you still need to add

Tested: the backend ran against a real PostGIS database with 13 ride-flow checks (login, KYC approval, fixed vs metered fare, offer over socket, OTP start, commission, ratings, decline and no-driver, scheduled rides) and 21 language, chat and account-deletion checks. All pass.

Not yet tested on a device: the two mobile apps and the admin panel were syntax-checked but not run on a phone or in a browser. Expect small fixes in the first test round.

Still to add before real customers:

1. **SMS / WhatsApp provider.** Fill in `notify.js` (MSG91, Gupshup or Meta WhatsApp Cloud API) and set `OTP_MODE=prod`. Until then nobody can log in outside dev mode.
2. **UPI payments.** Riders can choose UPI and the money logic is in place, but no payment gateway is connected. Add Razorpay or Cashfree to take the payment, then mark the ride paid.
3. **Driver photo and document upload.** KYC currently stores document numbers only. Add file storage (Cloudinary, S3 or Firebase Storage) and send the URL as `photoUrl`. Verify Aadhaar, licence and RC manually in the admin panel at first.
4. **Push notifications.** Offers reach drivers over a live socket while the app is open. For when the app is in the background, add Firebase Cloud Messaging.
5. **Background location for drivers.** Location is sent while the driver app is open. For tracking with the screen off you need `expo-task-manager` background location, which Google reviews closely at Play Store submission.
6. **Fixed fares and landmark coordinates are placeholders.** Check every point on a map and set fares together with local drivers (admin, Fares and surge).
7. **Route distance.** Distance is straight-line x 1.3. Replace `backend/src/geo.js` with Google Directions, OSRM or Mappls for road distance.
8. **Hosting.** Use a server with HTTPS (AWS Mumbai, DigitalOcean Bangalore, Railway). The apps will not work against plain http in production builds.

## 5. Legal check before launch

Bike taxis and aggregators are regulated by state transport rules. Confirm with the UP transport department what a platform needs for bike, e-rickshaw and auto services in Mathura district before you take payments. See `docs/PLAY_STORE.md`.
