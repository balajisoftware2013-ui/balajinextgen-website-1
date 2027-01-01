# StockMitra 2.4
**Count Smart. Verify Better.**  
Powered by Balaji NextGen Solutions.
Multi-role stock verification and field operations workspace: StockMitra Owner, StockMitra Partner, StockMitra Coach, StockMitra Approver and StockMitra Control. Original StockPro files are preserved in `legacy/`.

## Start on Windows
1. Extract the entire ZIP (do not run from inside the ZIP).
2. Install Node.js 20 or newer if it is not already installed.
3. Double-click **START_STOCKMITRA_DEMO.cmd**. Leave the server window open.
4. Open http://localhost:9011. Use the demo role buttons to sign in.

No npm installation is required. On macOS/Linux use `node server.js` from the extracted directory. Stop the server using Ctrl+C in its terminal.

Demo credentials (sample data only):
| Role | Email | Password |
|---|---|---|
| StockMitra Control (Super Admin) | admin@balaji.demo | DemoAdmin!2027 |
| Owner | owner@balaji.demo | DemoOwner!2027 |
| Field staff | staff@balaji.demo | DemoStaff!2027 |
| Fleet coach | coach@balaji.demo | DemoCoach!2027 |
| Approval authority | approval@balaji.demo | DemoApproval!2027 |

A sample assigned visit and sample items are included so that you can open the staff visit directly. Never upload real Aadhaar, bank documents, staff or client photographs to this demo.

## Workflow
- Owner imports or creates inventory, including photos, SKU, warehouse location, internal cost and selling price. Tally book stock uses a read-only export; CSV/XML/JSON imports support other software sources.
- Owner requests one-time, weekly (one or two days), or monthly verification with billing preference, stock/area/value and estimated hours. Configure quotation rates under Admin Settings. Admin confirms final quotation; owner accepts; admin assigns manager- and coach-verified staff.
- Staff may register and submit photo, **masked** identity proof, last four Aadhaar digits, redacted bank proof and bank last four digits; skills, qualification and experience are optional. Manager and fleet coach review separately. Owner sees only role card/photo for assigned staff. The owner cannot download Aadhaar or banking documents. This is an intentional privacy safeguard, not external Aadhaar verification.
- Staff opens workplace map. Check-in requires photo and device GPS. The StockMitra camera offers a live preview (where supported), plus a device-photo fallback. The image is stamped with StockMitra branding and Balaji NextGen Solutions company credit, visit ID, device date/time, assigned site address, staff name, GPS coordinates and accuracy. Server separately records receipt time. Optional client site pin/radius produces an inside/outside-site indicator. No continuous tracking or reverse-geocoding service. Device time, location and images can be manipulated; this is evidence, not tamper-proof attestation.
- At check-in the book snapshot is frozen. Staff has a blind stock count (no book quantity/cost) per SKU and location, manual quantity, scanner-assisted SKU lookup and evidence photo. BarcodeDetector requires a compatible browser. Visible barcode-region detection from a photo is basic assistive functionality, not automatic general object counting. Manual confirmation remains required.
- Check-out requires photo and GPS plus all lines counted. The independent approval authority reviews when required, then owner accepts or returns for recount, rates 1–5 stars, records satisfaction and optionally adds tips. A new visit is required for recount. Short/excess and value differences can be exported; books never change automatically.
- Admin schedules subsequent recurring visits from approved jobs (separate new request; not an unattended scheduler).
- Admin marks actual client receipts with unique payment reference; wallet becomes eligible only after approved visit and full receipt including agreed tip. Weekly performance review enables the 3% component. Staff can request a withdrawal; admin approves and records external paid reference. The system records payment, but does not send or collect money.
- Staff can request leave, part-time/permanent hiring, uniform/kit (one month eligibility in clean mode) and upload receipt photo. Owner can request hiring and operations advice. Fleet coach logs call outcome, performance/behaviour, notes, consented photo, leave and can hold/block staff; admin can restore access. Admin logs rewards (coupons, gifts, Diamond earphones), resource files (PDF/PPTX), announcements, support tickets and audit events. Six-month reward, one-year optional insurance and kit four-instalment/full-payment options are request/review processes, not automatic policy or coverage.
- 10 themes, burgundy default; one-second branded animated intro with optional short sound cue after sign-in (subject to browser playback restrictions). User-initiated built-in text-to-speech for announcements and training. In-app notifications generated for job/status/payment events; no push, SMS or WhatsApp integration.

## Fleet monitor
StockMitra Coach and StockMitra Control can open **Fleet monitor** to check staff name, unique StockMitra ID, connection status, account status, travel mode, last authenticated activity, visit/client and check-in/out times. There are search/filter controls and a CSV export. The screen refreshes every 25 seconds while visible; signed-in staff send a heartbeat from a visible browser tab. ONLINE means authenticated activity within the last three minutes, not proof of physical presence or continuous connectivity. Logout and account hold are reflected as offline (unless another active session exists at logout). Staff select their travel mode under Profile. Only authorized Coach/Admin accounts can access the fleet monitor. No continuous GPS tracking, and the supplied screenshot's personal staff records are not imported.

## Internal field dispatch (Super Admin only)
StockMitra Control provides a separate **Dispatch** dashboard for accepted unassigned visits and free, assigned, en route, at site, returning, unavailable, unverified and held/blocked staff. Coach and Owner accounts cannot access this internal dashboard. Staff can set Available or Personal / unavailable from Home or Visits; no reason or private-location data is requested. New assignment is paused while unavailable; staff can still complete existing visits. Optional En route/Returning/Finish trip buttons are self-reported, and staff may go straight to another assigned client rather than return. At site status is derived from the verified app check-in workflow (photo and device GPS required). Dashboard refreshes every 25 seconds while visible. Travel status is not evidence of continuous GPS location; no personal activity is monitored.

## Returning staff and page-by-page drill-down
Super Admin / StockMitra Control → Dispatch → select a stage card, or open Returning staff directly. Each stage has a dedicated detail view, card or table mode, search, 10/20/50 records per page, first/previous/next/last pagination, and previous/next person in a selected staff detail. For returning staff, overdue estimates sort first, followed by expected return time and unspecified ETA. Phone links use the staff member's submitted work-contact number and initiate the device telephone app; no imported contact list or automatic calling. Staff optionally enter expected remaining return minutes when choosing Returning, and can update the estimate. Admin may record a staff-confirmed revision with a remark. Return overdue is an informational timing indicator only, with no automatic incentive reduction or account restriction. ETA is not route/GPS-derived. These dispatch details are restricted to the Super Admin role. The supplied reference screenshot is not an imported personal staff directory.

## English, Bengali and Hindi
English is the primary/default UI language. Switch **English / বাংলা / हिन्दी** from the login screen, top-right selector, or Settings → Display language, in any of the five role workspaces. A signed-in user's chosen language is stored in their account and this browser. The offline translation dictionary covers navigation, form labels, status, buttons, dashboards, dispatch, inventory/counting, payments, verification and common messages. Canonical internal role/status codes, item/client names, account identifiers, user-written notes, uploaded documents, exports and evidence remain source data rather than being automatically translated. Untranslated specialized text or unexpected server messages fall back to English. Browser speech uses the selected language if installed. Native language speakers should review terminology and on-device display before live rollout.
 
Role app names: **StockMitra Control** (Super Admin), **StockMitra Owner** (Client/Business Owner), **StockMitra Partner** (Field Stock Associate), **StockMitra Coach** (Fleet Coach), **StockMitra Approver** (Approval Authority).
 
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
The default demo is loopback-only and stored in `data-demo/`. For a clean local workspace create a private initial administrator password (12+ characters) using the environment variable `BNX_ADMIN_PASSWORD`, select `BNX_MODE=local`, and run `node server.js`. On Windows the START_STOCKMITRA_LOCAL.cmd script uses these variables. Demo and local DBs are separate. Initial administrator login is admin@balaji.demo with your private chosen password; create client owners and coach/approver accounts from Admin. Staff self-registration is available. Change initial passwords from Settings.

The app is a local prototype, **not a hosted or signed Android/iOS app**. Its responsive interface and manifest are installable where the browser permits. It is not an offline PWA. The Node service is deliberately bound to loopback. For external staff access, a reviewed deployment behind a configured HTTPS reverse proxy is needed. In clean mode, set BNX_PUBLIC_ORIGIN to the exact HTTPS origin to allow that host and use secure session cookies; keep the Node port private. GPS and camera need browser permission and secure origin. Do not publish the demo or the unreviewed prototype.

Data is persisted in a single JSON file, and uploaded evidence is AES-256-GCM encrypted at rest using a key stored in the local data directory. Protect the entire directory, key and backups. Passwords are scrypt-hashed; sessions are memory-only and expire after 12 hours. Role checks and client scopes are applied in server APIs. This is not a full production security design. Missing pieces include database migrations and concurrency at scale, full access auditing, document review/retention/deletion policies, malware scanning, backups and recovery, MFA/password recovery, real-time notifications, reliable geocoding, object counting, Tally live acceptance, mobile field testing, coverage and payout providers. Do not use real sensitive records until production review. The proposed deployment to Balaji NextGen Solutions' existing Cloudflare/D1 infrastructure remains separate work.

## Tests
Run `npm test` (offline localization, return timing, end-to-end workflow, and three-language render/pagination smoke tests).
- The end-to-end API test validates roles, blind count snapshots, check-in/check-out photo and GPS requirements, approval ordering, payment gate, incentive, tip, withdrawal amount, coach hold, fleet visibility, presence, transport, and visit status. It uses a temporary demo database and synthetic photo.
- The render smoke test exercises the UI markup functions for all five roles; not a browser visual/device test. The browser binary was unavailable in the build environment, so real camera/location permission and rendering on devices were not validated.
- To manually test, use each demo role, walk the workflow, check that each sees only its allowed data and confirm before migrating live stock.

Generated 2027-01-01 · StockMitra 2.4

## Cloud storage pilot
See cloud/SETUP.md for the D1, Worker, private Drive and reporting Sheets setup. Local demo is unchanged.

## Android browser installation (V2.5.1)
The sign-in screen and Settings have the three-language Install StockMitra control. On a supported Android browser, a secure HTTPS app origin can offer browser installation via the captured install prompt. If no prompt is offered, use the browser's Install app / Add to Home screen menu. A standalone install hides the install action and shows status. The service worker does not cache account information, API responses, photos, or other private data; a connection remains required for work. The app must be served by the StockMitra Node host, not directly from a static Netlify directory. Localhost is for desktop testing, not a mobile public URL.

For the Balaji NextGen website, replace the website-root mobile-apps.html with the separate updated HTML. Its StockMitra install panel shows "Cloud setup in progress" until configured. After HTTPS app deployment and testing, edit only the public meta tag named stockmitra-app-url in that HTML to the app origin. Optionally configure stockmitra-android-apk or stockmitra-google-play to actual verified HTTPS release URLs. Do not use the storage Worker URL. No signed APK or Play Store release is included; Android browser installation is a PWA install, not a native APK.

Keep the full Node project and private configuration outside the published Netlify website directory. Never put D1, Cloudflare, encryption, Google Bridge or administrator secrets in public HTML or a published project.
