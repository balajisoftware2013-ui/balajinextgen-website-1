# V3.7 upgrade — read START_HERE_V3.7.txt first

Sales Desk, Hire Staff and Balaji NextGen Services use the existing client authentication and database collections. No new schema is required for saving these records.

# V3.6 upgrade — read START_HERE_V3.6.txt first

Industry demo uses localhost:9012 and data-demo-industries; local/live stays at 9011. The older instructions below may reference previous demo ports or versions.

# InvenNex 3.5 COMPLETE
**Count Smart. Verify Better.**  
Powered by Balaji NextGen Solutions.
Multi-role stock verification and field operations workspace: InvenNex Owner, InvenNex Partner, InvenNex Coach, InvenNex Approver and InvenNex Control. Original StockPro files are preserved in `legacy/`.

## Start on Windows
1. Extract the entire ZIP (do not run from inside the ZIP).
2. Install Node.js 20 or newer if it is not already installed.
3. Double-click **START_INVENNEX_DEMO.cmd**. Leave the server window open.
4. Open http://localhost:9011. Use the demo role buttons to sign in.

No npm installation is required. On macOS/Linux use `node server.js` from the extracted directory. Stop the server using Ctrl+C in its terminal.

Demo credentials (sample data only):
| Role | Email | Password |
|---|---|---|
| InvenNex Control (Super Admin) | admin@balaji.demo | DemoAdmin!2027 |
| Owner | owner@balaji.demo | DemoOwner!2027 |
| Field staff | staff@balaji.demo | DemoStaff!2027 |
| Fleet coach | coach@balaji.demo | DemoCoach!2027 |
| Approval authority | approval@balaji.demo | DemoApproval!2027 |

A sample assigned visit and sample items are included so that you can open the staff visit directly. Never upload real Aadhaar, bank documents, staff or client photographs to this demo.

## V3.5 combined release
- Official supplied Balaji NextGen master image replaces the Service 360 variant (no crop).
- All five workspaces: email/password or employee login code/password (Settings; SNV-XXXXXXXX; existing SM- codes are accepted). Mobile/password works only after Admin > Settings > Manage account login mobile assigns a unique number with account-holder confirmation. Registration still requires email. No SMS/OTP or automatic password recovery. The Forgot password option directs users to the administrator.
- Owner > Customer QR: enable catalogue, select products, optionally publish image, selling price and quantity, print QR, allow customer order requests, review and accept/reject, prepare and complete. Order request is not payment or stock deduction. The customer receipt link is private. The QR pages are currently English; core interfaces support EN/BN/HI.
- Revised 1 min 26 sec all-role illustrated demo includes customer QR and official branding.
- Cloud reporting adds Customer Orders (latest 5,000 summaries, no names or access/receipt tokens). D1 retains full stored order records. Redeploy the updated Google Script and Worker while retaining the existing configuration/keys. The next changed revision triggers report sync.

## Workflow
- Owner imports or creates inventory, including photos, SKU, warehouse location, internal cost and selling price. Tally book stock uses a read-only export; CSV/XML/JSON imports support other software sources.
- Owner requests one-time, weekly (one or two days), or monthly verification with billing preference, stock/area/value and estimated hours. Configure quotation rates under Admin Settings. Admin confirms final quotation; owner accepts; admin assigns manager- and coach-verified staff.
- Staff may register and submit photo, **masked** identity proof, last four Aadhaar digits, redacted bank proof and bank last four digits; skills, qualification and experience are optional. Manager and fleet coach review separately. Owner sees only role card/photo for assigned staff. The owner cannot download Aadhaar or banking documents. This is an intentional privacy safeguard, not external Aadhaar verification.
- Staff opens workplace map. Check-in requires photo and device GPS. The InvenNex camera offers a live preview (where supported), plus a device-photo fallback. The image is stamped with InvenNex branding and Balaji NextGen Solutions company credit, visit ID, device date/time, assigned site address, staff name, GPS coordinates and accuracy. Server separately records receipt time. Optional client site pin/radius produces an inside/outside-site indicator. No continuous tracking or reverse-geocoding service. Device time, location and images can be manipulated; this is evidence, not tamper-proof attestation.
- At check-in the book snapshot is frozen. Staff has a blind stock count (no book quantity/cost) per SKU and location, manual quantity, scanner-assisted SKU lookup and evidence photo. BarcodeDetector requires a compatible browser. Visible barcode-region detection from a photo is basic assistive functionality, not automatic general object counting. Manual confirmation remains required.
- Check-out requires photo and GPS plus all lines counted. The independent approval authority reviews when required, then owner accepts or returns for recount, rates 1–5 stars, records satisfaction and optionally adds tips. A new visit is required for recount. Short/excess and value differences can be exported; books never change automatically.
- Admin schedules subsequent recurring visits from approved jobs (separate new request; not an unattended scheduler).
- Admin marks actual client receipts with unique payment reference; wallet becomes eligible only after approved visit and full receipt including agreed tip. Weekly performance review enables the 3% component. Staff can request a withdrawal; admin approves and records external paid reference. The system records payment, but does not send or collect money.
- Staff can request leave, part-time/permanent hiring, uniform/kit (one month eligibility in clean mode) and upload receipt photo. Owner can request hiring and operations advice. Fleet coach logs call outcome, performance/behaviour, notes, consented photo, leave and can hold/block staff; admin can restore access. Admin logs rewards (coupons, gifts, Diamond earphones), resource files (PDF/PPTX), announcements, support tickets and audit events. Six-month reward, one-year optional insurance and kit four-instalment/full-payment options are request/review processes, not automatic policy or coverage.
- 10 themes, burgundy default; one-second branded animated intro with optional short sound cue after sign-in (subject to browser playback restrictions). User-initiated built-in text-to-speech for announcements and training. In-app notifications generated for job/status/payment events; no push, SMS or WhatsApp integration.

## Fleet monitor
InvenNex Coach and InvenNex Control can open **Fleet monitor** to check staff name, unique InvenNex ID, connection status, account status, travel mode, last authenticated activity, visit/client and check-in/out times. There are search/filter controls and a CSV export. The screen refreshes every 25 seconds while visible; signed-in staff send a heartbeat from a visible browser tab. ONLINE means authenticated activity within the last three minutes, not proof of physical presence or continuous connectivity. Logout and account hold are reflected as offline (unless another active session exists at logout). Staff select their travel mode under Profile. Only authorized Coach/Admin accounts can access the fleet monitor. No continuous GPS tracking, and the supplied screenshot's personal staff records are not imported.

## Internal field dispatch (Super Admin only)
InvenNex Control provides a separate **Dispatch** dashboard for accepted unassigned visits and free, assigned, en route, at site, returning, unavailable, unverified and held/blocked staff. Coach and Owner accounts cannot access this internal dashboard. Staff can set Available or Personal / unavailable from Home or Visits; no reason or private-location data is requested. New assignment is paused while unavailable; staff can still complete existing visits. Optional En route/Returning/Finish trip buttons are self-reported, and staff may go straight to another assigned client rather than return. At site status is derived from the verified app check-in workflow (photo and device GPS required). Dashboard refreshes every 25 seconds while visible. Travel status is not evidence of continuous GPS location; no personal activity is monitored.

## Returning staff and page-by-page drill-down
Super Admin / InvenNex Control → Dispatch → select a stage card, or open Returning staff directly. Each stage has a dedicated detail view, card or table mode, search, 10/20/50 records per page, first/previous/next/last pagination, and previous/next person in a selected staff detail. For returning staff, overdue estimates sort first, followed by expected return time and unspecified ETA. Phone links use the staff member's submitted work-contact number and initiate the device telephone app; no imported contact list or automatic calling. Staff optionally enter expected remaining return minutes when choosing Returning, and can update the estimate. Admin may record a staff-confirmed revision with a remark. Return overdue is an informational timing indicator only, with no automatic incentive reduction or account restriction. ETA is not route/GPS-derived. These dispatch details are restricted to the Super Admin role. The supplied reference screenshot is not an imported personal staff directory.

## English, Bengali and Hindi
English is the primary/default UI language. Switch **English / বাংলা / हिन्दी** from the login screen, top-right selector, or Settings → Display language, in any of the five role workspaces. A signed-in user's chosen language is stored in their account and this browser. The offline translation dictionary covers navigation, form labels, status, buttons, dashboards, dispatch, inventory/counting, payments, verification and common messages. Canonical internal role/status codes, item/client names, account identifiers, user-written notes, uploaded documents, exports and evidence remain source data rather than being automatically translated. Untranslated specialized text or unexpected server messages fall back to English. Browser speech uses the selected language if installed. Native language speakers should review terminology and on-device display before live rollout.
 
Role app names: **InvenNex Control** (Super Admin), **InvenNex Owner** (Client/Business Owner), **InvenNex Partner** (Field Stock Associate), **InvenNex Coach** (Fleet Coach), **InvenNex Approver** (Approval Authority).
 
## Payout basis (draft, for business confirmation)
| Component | Rate / condition |
|---|---|
| Fixed fee | 40% of approved client fee, after full receipt |
| Satisfaction incentive | 15%, after positive owner satisfaction |
| Weekly incentive | 3%, admin confirms timing/quality |
| Unresolved benefits component | 2% — shown separately, **not credited or deducted automatically** |
| Company share | Proposed 40% when all staff components are approved |
| Owner tips | 100% of confirmed tip, after receipt |

Thus currently up to **58% plus tip** is payable; 2% remains a proposed policy component pending confirmation. No automatic insurance, uniform deductions or statutory wage/tax calculation. The example rank thresholds (Bronze, Silver, Gold, Platinum, Diamond) are configurable in source and are placeholders pending your business policy. Get professional review before implementing payroll, employment, privacy, tax, insurance, retention or deductions.

## Connect TallyPrime
1. Start the app on the same PC as TallyPrime.
2. Open the correct Tally company and enable its local HTTP/XML interface (default port 9000).
3. Sign in as owner → Inventory → Import / sync → enter exact company name → Read and preview → Confirm import.
4. Book balance is read from Tally; matching SKU/location is updated, absent rows are retained. Tally location/batch breakdown is not implemented in the generic StockItem collection; review totals and locations before accepting.
5. The new connector is **read-only**. It does not post stock adjustments into Tally. For other ERP apps use mapped CSV/XML/JSON. Live APIs need software names and API specifications/credentials. No Tally installation was available for a live test.

CSV format: `name,sku,qty,cost,price,unit,location`. Download the template from Import / sync. Legacy StockPro JSON export containing `items` is also supported. Existing local browser inventory is not automatically migrated. Use legacy export and import in the new app. The original standalone app remains in legacy with its original behavior and connector; keep it local and separate from the new workspace.

## Clean workspace and production requirements
The default demo is loopback-only and stored in `data-demo/`. For a clean local workspace create a private initial administrator password (12+ characters) using the environment variable `BNX_ADMIN_PASSWORD`, select `BNX_MODE=local`, and run `node server.js`. On Windows the START_INVENNEX_LOCAL.cmd script uses these variables. Demo and local DBs are separate. Initial administrator login is admin@balaji.demo with your private chosen password; create client owners and coach/approver accounts from Admin. Staff self-registration is available. Change initial passwords from Settings.

The app is a local prototype, **not a hosted or signed Android/iOS app**. Its responsive interface and manifest are installable where the browser permits. It is not an offline PWA. The Node service is deliberately bound to loopback. For external staff access, a reviewed deployment behind a configured HTTPS reverse proxy is needed. In clean mode, set BNX_PUBLIC_ORIGIN to the exact HTTPS origin to allow that host and use secure session cookies; keep the Node port private. GPS and camera need browser permission and secure origin. Do not publish the demo or the unreviewed prototype.

Data is persisted in a single JSON file, and uploaded evidence is AES-256-GCM encrypted at rest using a key stored in the local data directory. Protect the entire directory, key and backups. Passwords are scrypt-hashed; sessions are memory-only and expire after 12 hours. Role checks and client scopes are applied in server APIs. This is not a full production security design. Missing pieces include database migrations and concurrency at scale, full access auditing, document review/retention/deletion policies, malware scanning, backups and recovery, MFA/password recovery, real-time notifications, reliable geocoding, object counting, Tally live acceptance, mobile field testing, coverage and payout providers. Do not use real sensitive records until production review. The proposed deployment to Balaji NextGen Solutions' existing Cloudflare/D1 infrastructure remains separate work.

## Tests
Run `npm test` (offline localization, return timing, end-to-end workflow, and three-language render/pagination smoke tests).
- The end-to-end API test validates roles, blind count snapshots, check-in/check-out photo and GPS requirements, approval ordering, payment gate, incentive, tip, withdrawal amount, coach hold, fleet visibility, presence, transport, and visit status. It uses a temporary demo database and synthetic photo.
- The render smoke test exercises the UI markup functions for all five roles; not a browser visual/device test. The browser binary was unavailable in the build environment, so real camera/location permission and rendering on devices were not validated.
- To manually test, use each demo role, walk the workflow, check that each sees only its allowed data and confirm before migrating live stock.

Generated 2027-01-01 · InvenNex 2.4

## Cloud storage pilot
See cloud/SETUP.md for the D1, Worker, private Drive and reporting Sheets setup. Local demo is unchanged.

## Android browser installation (V2.5.1)
The sign-in screen and Settings have the three-language Install InvenNex control. On a supported Android browser, a secure HTTPS app origin can offer browser installation via the captured install prompt. If no prompt is offered, use the browser's Install app / Add to Home screen menu. A standalone install hides the install action and shows status. The service worker does not cache account information, API responses, photos, or other private data; a connection remains required for work. The app must be served by the InvenNex Node host, not directly from a static Netlify directory. Localhost is for desktop testing, not a mobile public URL.

For the Balaji NextGen website, replace the website-root mobile-apps.html with the separate updated HTML. Its InvenNex install panel shows "Cloud setup in progress" until configured. After HTTPS app deployment and testing, edit only the public meta tag named stockmitra-app-url in that HTML to the app origin. Optionally configure stockmitra-android-apk or stockmitra-google-play to actual verified HTTPS release URLs. Do not use the storage Worker URL. No signed APK or Play Store release is included; Android browser installation is a PWA install, not a native APK.

Keep the full Node project and private configuration outside the published Netlify website directory. Never put D1, Cloudflare, encryption, Google Bridge or administrator secrets in public HTML or a published project.

## All-role demo video (V2.6)
The app includes a public, 78-second illustrated workflow guide with 11 chapters
covering Owner, Partner, Approver, Coach and Control plus earnings and setup.
The sign-in screen, each role's Home dashboard and each role's Resources page
provide a Watch demo video link. Home and Resources links start at the user's
role chapter, and preserve the interface language. The player includes
English, Bengali and Hindi summary subtitle tracks, playback controls and
MP4 download. No real client records or personal data appear.
The standalone player is /stockmitra-demo.html. The public MP4 uses HTTP byte
ranges for seeking, separate from private media access.

When upgrading, stop the existing local server and keep a backup of the previous
project, original encryption keys, administrator secrets, local data and/or
existing D1. Replace application source code from V2.6; do not overwrite user
data, secret values or live D1. Use the existing cloud settings and original
key; no schema reset is needed for this video update. The full Node project
must remain outside the publicly deployed static Netlify directory.
Tests: npm test; npm run test:cloud; npm run test:video. Actual Android device
installation and live hosting remain unverified.

## V2.7: students, professionals, part-time work and referral rewards
New Partner applicants (18+ declaration) choose Student, Professional or
Other; select Part-time / Full-time / Flexible and optionally give available
days/hours. They may enter a verified Partner's referral code during signup.
Existing profiles remain valid and can set preferences in My Profile.
Managers and fleet coaches see applicant preferences in Staff review.
Verified, active Partners receive a stable invite code, share/copy link,
and Referrals page. Other user roles cannot see referral finances.
One ₹300 reward per new referred account; one referrer at signup. No
referral by registration alone. No self-referral, duplicate email, or
double credit. Review duplicate-person/fraud risk manually (masked IDs
alone cannot establish unique real-world identity). Both Partner accounts
must remain active and manager + coach verified when approving the reward.
Default interpretation of "one month work": at least two owner-approved,
fully paid visits with actual checkout timestamps at least 30 elapsed days
apart, after registration. First eligible visit starts the clock. No
retroactive attribution, no reward for mere waiting or unpaid visits.
Super Admin reviews the evidence and approves or rejects with remarks.
Approved reward increases the referring Partner's available wallet once
and uses the existing withdrawal approval/payment-reference process.
This is a company-funded recruitment reward, separate from the customer's
stock count fee allocation. Confirm payout terms before real launch.

## Cloud upgrade (existing D1/Google storage)
Keep the original media and backup keys, storage token and existing D1 data.
Stop the old Node application. Update the existing Google Apps Script project
with cloud/google/Code.gs and redeploy the existing bridge to serve the new
Referrals report (do NOT run setupStockMitra again). Update the existing
Worker source and deploy with its original database ID and secrets before
starting the new Node application. D1's generic record storage supports the
new referrals collection; no schema reset or new database is required.
Safe reporting adds applicant category/preference and referral IDs/status/
amount. It excludes email, contact, proof, reviewer remarks, keys and passwords.
Backup includes the new collection. Check health, sync and backup with
synthetic data before production. Cloud/live account testing pending.
Run npm test, npm run test:cloud, npm run test:video, npm run test:referrals.

## V2.8 — rack, block, shelf and bin inventory

**Use the existing app database and same InvenNex HTTPS/PWA setup.** This is
an incremental app update, not a second inventory ledger.

### Owner / Super Admin
1. Open Inventory → Add storage location. Enter Warehouse / shop, then
   optional Block / zone, Rack, Shelf and Bin. Example: Main store / Block A /
   Rack 03 / Shelf 2 / Bin 05. Location names are unique per client
   (case-insensitive). Create a location once; reuse it for multiple products.
2. Choose Rack / block view to see each registered location, including empty
   ones. Its cards show SKU-location lines and book value (not a misleading sum
   of mixed units). Grid/Table offers per-item photo, SKU, quantities, price,
   source and physical location. Search by SKU, name, block or rack, or select a
   complete location from the dropdown. View stock opens that location; Add
   product there prefills the storage location. CSV export respects the active
   location/search selection and includes source-location and physical-address
   columns.
3. For internal stock, use Stock in/out with reasons, or Rack transfer. Transfer
   a positive quantity up to the available balance to a registered destination.
   If the SKU is already present there with the same unit and internal source,
   the app merges it and calculates weighted-average cost; otherwise it adds
   a destination row. The source retains its remaining quantity, including a
   zero-balance row. No quantity is created or lost by a transfer. Quantities
   supported for transfers: up to six decimal places. Move records are visible
   in Movement history and can be exported. Existing internal inventory with a
   legacy free-text location can be assigned to a registered location using
   Edit. To move a product already assigned to a rack, use Rack transfer.
4. Tally / external quantities and source location remain authoritative. For
   external stock, Edit can associate **one physical location reference** with
   the stock line. Re-sync preserves the reference using the original SKU /
   source-location key. No external quantity/cost changes or rack transfers
   are permitted here. For an external SKU actually distributed among several
   racks, import distinct location-wise rows from the source; this release
   does not apportion an aggregate Tally balance across multiple bins or write
   back to Tally. Do not duplicate an aggregate imported balance as manual
   stock. Import rejects an existing SKU/source-location key from a different
   source instead of silently changing its source. CSV/JSON imports keep their
   existing free-text location data; the exact registered path in the
   location column can be used to match a registered location.
5. Approval Authority can view the client inventory and locations, but cannot
   create stocks, locations or transfers. Field Partners see only the storage
   addresses in their assigned visit snapshot; no book quantities, costs or
   live stock balances. Count screen groups by location, filters by location
   and count status, shows each location's completed/total lines and restricts
   barcode matching to the selected location. On check-in the app captures
   immutable location/quantity snapshots; a subsequent movement will not
   retroactively change the count baseline. Reconcile activity after check-in
   as part of review. Count approval still never changes book stock on its own.
6. Directory limit: 500 locations per client, 5,000 across the instance, within
   the existing D1 pilot limits. Directory locations are stable (no deletion
   or renaming in V2.8) to preserve movement history and visit snapshots. Free-
   text legacy locations remain visible; registered names are user-entered
   data, not dynamically translated. Major interface labels remain available
   in English, Bengali and Hindi.

### Upgrade from V2.7

Make a secure backup, then stop the existing Node host. Keep the same
data-local directory for local deployment, or the same D1 database binding
and original media encryption key for cloud. Do not run demo mode over your
actual client data. Deploy updated `cloud/google/Code.gs` into your **existing**
Google Apps Script project/deployment (do not run setup again), then updated
`cloud/worker.mjs` against the original D1 binding and existing secrets.
Start the new app. No SQL schema reset, no duplicate folders or spreadsheets.
The existing internal, private Google Sheet reporting adds physical address
columns to Stock and two tabs (Storage Locations and Stock Movements). A new
data revision and sync update them. Private movement remarks and user documents
are not included in the stock movement reporting tab. Encrypted backup preserves
full data including storage directories and ledger. 
Use `START_INVENNEX_DEMO.cmd` to test in an isolated demo directory; use the
same existing real local/cloud launcher for deployment. Existing app catalog
and install PWA links remain compatible; the native Android APK and public
live URL are not built/deployed by this package.

### Verification
```sh
npm test
npm run test:locations
npm run test:cloud
npm run test:referrals
npm run test:video
```
Verified with Node tests and mocked Cloudflare D1/Google reporting, including
transfer conservation, duplicate location prevention, client isolation,
protected external balances, location assignment surviving resync, count
snapshots, role UI render smoke and restart persistence. Actual live
Cloudflare/Google setup, physical mobile device and full browser visual
rendering are not verified here. The installed browser executable was
unavailable in the test environment.

## V2.9 — Business OS direct stock sync + Escape

This release adds a one-way inventory connector to the **companion updated
balaji-business-os.html** and InvenNex. Do not connect either app to the
Cloudflare storage Worker URL: the connector must target the InvenNex
Node application's own HTTPS origin.

### Link the same client (one-time per key)
1. Open Business OS with the correct owner account. Inventory Center contains
   **InvenNex stock sync**. Select **Yes**. Copy the displayed Business OS
   client ID and exact website origin (not the Google spreadsheet ID).
2. In InvenNex Owner or Super Admin, choose the matching client in Inventory
   → Business OS sync. Enter the Business OS client ID and website origin.
   Generate the connection key. Copy the displayed InvenNex app URL and the
   key. Only owner/admin can receive this key. Keep it private; it can be used
   to update this client's external stock. It is valid for 30 days and can be
   replaced or disabled. Generating a replacement revokes the old key.
3. Return to Business OS, paste the app URL and connection key. Click Verify
   connection to see the target client. Click **Sync stock now**. If verifying
   for the first time via Sync, confirm the displayed target. Subsequent Sync
   clicks update the same Business OS item IDs without duplicates.
4. For real accounts the source must have its own working Google cloud
   connection. Business OS first waits for confirmed pending source saves
   then reads the current source database and sends the complete item master
   with current stock (including zero and negative balances), unit, item
   name, stable item ID, SKU/barcode, weighted-average stock cost and selling
   price. It does not send contacts, account balances, tax filings, passwords,
   or other documents. Existing source databases are not rewritten by the
   connector. It does not send a filtered stock list or historical-period
   stock. The destination returns inserted, updated and missing row counts.
5. In InvenNex Inventory filter the Business OS rows; assign a registered
   rack/bin address via Edit (one physical reference for each source row).
   Re-sync retains this physical assignment and uploaded item photos. The
   Business OS book quantities, source location, SKU and cost remain read-only
   in InvenNex. No reverse sync or automatic write-back to Business OS.
   Stock verification continues to use blind immutable check-in snapshots.
6. An item missing from a later source snapshot retains its last balance
   and is highlighted as missing. Reconcile it in the source before the next
   stock audit. Empty snapshots, duplicate IDs/SKUs, and conflicts with
   overlapping pre-existing other-source stock are rejected rather than
   deleting, mixing or double-counting stock. No automatic cross-source
   migration of existing manual/Tally rows is attempted.
7. The Yes/No preference and URL are saved locally per Business OS client.
   The secret is NOT saved in browser storage, Business OS DB or Sheets.
   Paste the key again after reload/logout. Disable the link in InvenNex
   to revoke it; selecting No in Business OS clears the current key from the
   form but does not revoke a still-valid server key.

### Security and hosting
- Exact-origin CORS and a 256-bit random bearer key scoped to one InvenNex
  client and its bound Business OS client ID. Only a SHA-256 hash is stored
  in InvenNex, and the hash is removed from app-state responses, reports
  and audit results. No shared InvenNex admin password or storage Worker
  secret is used by Business OS. A blocked client owner cannot use the key.
- Real use: HTTPS source and HTTPS destination. HTTP is only supported for
  localhost development; `file://` is not authorized. Existing local
  Business OS users can serve the local file from a localhost HTTP server
  and set that exact origin in the link. For a local synthetic demo, run
  InvenNex demo and use Business OS demo mode; never connect a demo source
  to a real destination. Source and InvenNex must both be reachable from
  the browser. Public browser Private Network Access restrictions may block
  an HTTPS website calling a localhost destination; use a proper HTTPS
  InvenNex app host for real cross-site sync.
- The attached Business OS retains its existing auth/cloud workflow (including
  its pre-existing client-side Super Admin mechanism); this integration is
  independent and does not redesign Business OS security. Review that
  existing design before public production deployment.
- Escape closes an open InvenNex dialog/camera first. A second Escape on
  any role's non-Home page returns to Home. Escape does not logout or save
  an unfinished form. The mobile Home menu remains available.
- Existing D1/Sheet limits still apply; up to 5,000 item rows per snapshot
  and the existing ~5,000 total pilot record cap. A large sync can fail if
  it exceeds the destination database limits. Do not divide one full snapshot
  into partial snapshots. Actual live deployments and cross-site browser
  support require account-specific verification. No native APK is included.

### Upgrade
Retain original D1, original private Google folders and media encryption
keys. Stop existing InvenNex Node host. Redeploy updated worker.mjs
against the same D1 binding and existing Google bridge (when upgrading from
before V2.8, also redeploy Code.gs to the existing Apps Script deployment).
Start the V2.9 Node app and replace the website's balaji-business-os.html
with the companion file. No schema reset, no new database, no website
catalog changes required.

### V2.9 tests
```sh
npm test
npm run test:business-os
npm run test:business-os-connector
npm run test:locations
npm run test:cloud
npm run test:referrals
npm run test:video
```
The connector test reads the companion HTML under ../BusinessOS/ as shipped
in the complete package. Node/VM UI checks and local app HTTP integration
with synthetic data passed. Real Cloudflare/Apps Script and actual browser
or Android endpoint deployment were not tested. Simulated cloud tests
include D1 persistence and sanitized Sheets sync of linked Business OS rows.
