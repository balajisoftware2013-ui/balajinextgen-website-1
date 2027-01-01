# InvenNex • Cloud setup (V3.5 pilot)
**Powered by Balaji NextGen Solutions**

## 1. Architecture
All five existing role views use the same Node application API. In cloud mode, the application commits business records to a dedicated Cloudflare D1 database; it does not maintain a local JSON database. D1 stores individual JSON records by collection and ID, with a transaction-protected revision. This is a pilot storage schema, not a high-volume normalized ERP schema. The Node host remains necessary for sessions, authorization, static UI, camera processing and the local Tally connector.

- D1: user IDs/password hashes, role access, clients, book/physical stock, jobs, visit/attendance metadata, media identifiers, requests/reviews, quotes/payments/withdrawals, resources, tickets, notices, audit, and settings.
- Private Google Drive media folder: encrypted stock/shop/check-in/check-out/verification photos, profile proofs, uniforms and learning files. Media are encrypted using AES-256-GCM before leaving Node; images are only returned through role-checked app media endpoint.
- Private Google Drive database backup folder: encrypted full D1 application-state backup when revision changes, scheduled daily at 01:30 IST (20:00 UTC); image bytes are already in the separate media folder.
- Private Google Sheet: reporting tabs (Clients, Staff, Stock, Storage Locations, Stock Movements, Visits, Withdrawals, Referrals, Customer Orders, Tickets, Media Index), every 15 minutes after a change. No passwords, Aadhaar/bank proof, media bytes, precise GPS coordinates, personal contact info, stock cost or ticket messages in Sheets. Sheet edits do not update D1. Customer Orders tab contains only summary data (latest 5,000 records), excluding customer names, catalogue and receipt tokens. D1 retains the full stored orders. Login mobile identifiers remain private.
- Do not share Drive folders or Sheets with clients; owners/approvers must use account-scoped app views. Drive files are encrypted and not directly previewable.
- Session tokens are intentionally in Node memory and users must sign in again after restart. The only anonymous business API is the owner-enabled QR catalogue and order request/status feature; no private stock cost, staff documents or internal locations are published. Google OAuth sign-in is a separate, not-yet-implemented integration.

## 2. Prepare credentials
Install Node.js 20+ and use PowerShell/terminal. Use only your organization's Google and Cloudflare accounts. Generate four independent random secrets:
```powershell
node -e "for(const n of ['STORAGE_TOKEN','BRIDGE_SECRET','BNX_MEDIA_KEY','BACKUP_KEY_HEX']) console.log(n+'='+require('crypto').randomBytes(32).toString('hex'))"
```
Save all securely in a password manager. Do not post secrets in chat, Sheet, frontend, or repository. For migrating existing non-demo data, the media key must instead be the original 32 bytes in local media.key, encoded as hex; keep original backup.

## 3. Google Drive + Sheets
1. Open https://script.google.com/ and create a project InvenNex Storage Bridge.
2. Copy `cloud/google/Code.gs` into Code.gs. Under Project Settings > Script properties, set **BRIDGE_SECRET** to the generated value only.
3. Run **setupStockMitra**, review and authorize requested Drive/Sheets permissions as business account owner. It creates two private folders and a report spreadsheet. Confirm neither is public/shared. It stores their IDs in Script Properties.
4. Deploy > New deployment > Web app. Execute as **Me**. Access: **Anyone** (only if organization allows); this is a machine-to-machine webhook, not a public data page. Every POST requires signed HMAC and short-lived timestamp. If organization prohibits anonymous web-app deployment, do not weaken organization policy: use an authorized Drive/Sheets API connector instead. Copy the HTTPS URL ending in /exec. Do not share URL or secret.
5. Do not change script properties, delete media or regenerate keys without a planned migration. Apps Script endpoint response does not disclose private file IDs/URLs. Report tabs are managed and overwritten; add separate local reporting tabs rather than editing synced data.

## 4. Cloudflare D1 and Worker
From the extracted application's root:
```powershell
cd cloud
npx.cmd wrangler login
npx.cmd wrangler d1 info invennex-db
```
The existing database UUID is preconfigured. Verify it matches your account before proceeding.
```powershell
npx.cmd wrangler d1 execute invennex-db --remote --file=schema.sql
npx.cmd wrangler deploy
npx.cmd wrangler secret put STORAGE_TOKEN
npx.cmd wrangler secret put GOOGLE_BRIDGE_URL
npx.cmd wrangler secret put GOOGLE_BRIDGE_SECRET
npx.cmd wrangler secret put BACKUP_KEY_HEX
npx.cmd wrangler deploy
```
Paste the corresponding values at each Wrangler secret prompt; never paste the secrets into source files. Capture the Worker origin from deploy (e.g. https://invennex-storage.YOUR-SUBDOMAIN.workers.dev). It is a storage API, not the app's UI page. Keep cron triggers enabled. D1 config and SQL can also be managed in the Cloudflare dashboard; avoid applying to an existing unrelated DB.

## 5. Start the application
Return to app root. For an empty D1 database, use PowerShell in the extracted folder:
```powershell
powershell -ExecutionPolicy RemoteSigned -File .\START_INVENNEX_CLOUD.ps1
```
Enter the Worker HTTPS origin, STORAGE_TOKEN, original BNX_MEDIA_KEY, real company admin email and a new 12+ character password. If the downloaded script is blocked, review source and unblock only this trusted script. Open http://localhost:9011 and sign in with that email/password. On later starts the existing D1 users are loaded, and the admin password entry does not reset them. For remote access, run Node on an always-on trusted host behind an HTTPS reverse proxy with BNX_PUBLIC_ORIGIN set to the exact public HTTPS origin, no direct port exposure. Tally stays on the computer/network where Tally is available; remote hosted app needs a separately authorized local Tally connector.

For manual CLI management, set these variables in a trusted shell (or use OS secret injection; placeholders below must be replaced securely):
```powershell
$env:BNX_CLOUD_URL = 'https://YOUR-WORKER.workers.dev'
$env:BNX_CLOUD_TOKEN = 'YOUR_STORAGE_TOKEN'
$env:BNX_MEDIA_KEY = 'YOUR_ORIGINAL_MEDIA_KEY_HEX'
node cloud/maintenance.js health
node cloud/maintenance.js sync
node cloud/maintenance.js backup
```
Do not save this command session/history with real secrets. The three variables are server-only. The backup encryption key must remain in Worker secret storage and a secure recovery vault. The app does not need it.

## 6. Existing clean local data (optional, before first startup)
Do not migrate demo records. Stop old Node app, securely back up the existing data-local directory, and securely transfer the existing media.key's original hex value into BNX_MEDIA_KEY. Confirm the D1 database is dedicated and empty (revision 0). Set three env variables in Step 5, then:
```powershell
node cloud/maintenance.js migrate 'C:\PATH\TO\data-local' CONFIRM_NEW_EMPTY_D1
```
This uploads encrypted media and then commits business state. Existing D1 is never overwritten. For a large database, pause and build an appropriately sized import. Retain the original backup until verified. After migration, launch cloud app. No plaintext local cache is written in cloud mode.

## 7. Verify
- Sign in as admin; add a test client, staff and test stock, and run test visit/check-in with non-sensitive media.
- Check D1 revision increments through the health command. Restart Node and confirm data remains.
- Check a matching .enc file exists in private media folder; it should not be previewable as original photo. Photo should be accessible only to allowed app roles.
- Manually run sync. Confirm reporting tabs and report revision via health; edit a test report cell and confirm D1 is unaffected.
- Run backup. Health should show backup revision, unique backup ID and part count. Confirm all matching encrypted parts in private backup folder. Daily job only writes a new revision.
- For offline verification, download matching backup parts privately into a protected folder and run:
```powershell
# Inject original BACKUP_KEY_HEX from password manager securely first.
node cloud/restore-export.js 'C:\PRIVATE\BACKUP-PARTS' 'BACKUP-ID-FROM-HEALTH' 'C:\PRIVATE\db.json'
```
The export verifies the AES-GCM authentication tag and never overwrites existing output or live D1. Export is plaintext; keep protected and remove after verification. This is not an automatic live disaster-recovery procedure. Preserve original media key and private media files; an administrator must separately validate recovery to a new database, not overwrite production.

## 8. Limits and rollout
Existing local workflow regression tests and mocked D1/Google integration tests included. Actual Cloudflare account, Apps Script deployment, quotas, camera devices, network conditions and production security have not been validated. Test only with synthetic data until account-specific privacy/security review. Pilot limit 5,000 total records and ~7 MB aggregate database payload; a single large record/commit can be rejected earlier. Large stock imports and long-term audit growth require a normalized, paginated, production storage redesign. One Node instance only; serialized cloud requests may slow during image uploads. If D1/Drive save status is uncertain, server stops accepting operations until restart/reload; failed commits may leave encrypted unreferenced Drive files requiring admin reconciliation. Reporting/backup may fail independently of committed app records; health shows last successful revision. Google and Cloudflare usage is subject to plan limits and possible charges. No paid service is required to run a small qualifying pilot, but no unlimited free service guarantee. Keep backups, retention and explicit document consent. No full Aadhaar images or unredacted bank proofs. Users see masked information only. Keep Google sign-in as next step after verified storage (Google Cloud OAuth consent screen, web client with exact origin, ID token verification and linking to existing verified account; never grant admin based solely on email or allow unverified staff).

## V2.7 upgrade note
Do not create a second database or Google folder for an existing deployment.
Stop the current Node host; redeploy updated Code.gs to the existing bridge,
then deploy the updated worker.mjs against the original D1 binding and secrets.
Start V2.7 only after the Worker knows the referrals collection. The schema
stays compatible; no reset. See the README for the recruitment/reward policy.

## V2.8 upgrade — warehouse / rack directory
Back up and stop current app. Redeploy Code.gs (same existing Google bridge
project and folder IDs); then redeploy worker.mjs (same D1 binding/secrets).
Start V2.8 with the same encryption key and configuration. There is no SQL
migration or reset required: client records contain the location directory,
stock and job snapshots carry stable location metadata, and moves are existing
ledger records. After the next data change, run report sync and check Stock,
Storage Locations and Stock Movements tabs. Do not rerun Google setup. Stock
and movements continue to be committed to D1; report sync remains a private
one-way reporting mirror, not a Google Sheet editing interface.

## V2.9 upgrade — Business OS connector
Stop Node and take your usual secure backup. Keep the original app secrets,
D1 binding and Google folder IDs. Deploy the updated worker.mjs to the
existing Worker; it adds two optional reporting columns to the Stock tab.
No D1 SQL reset is needed. The client record contains only a connection-key
hash and link metadata; stock rows use stable source item IDs. Use the same
existing Google Code.gs from V2.8 (redeploy the supplied one if upgrading
from an earlier version). Start V2.9 and pair the correct client using the
owner/admin Inventory → Business OS sync tool. The Business OS HTML must
use the Node APP HTTPS address, never your private D1 Worker URL.
