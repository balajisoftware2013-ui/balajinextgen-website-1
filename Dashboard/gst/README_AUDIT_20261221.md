# Balaji NextGen GST — 2026-12-21 audited UI and stability release

## Install
1. Make a copy of the existing website GST folder and download a current all-client workpaper backup from Client Manager. Store that backup securely; it contains accounting information.
2. Extract this ZIP. For the existing website, replace **gst/gst.html** with the included gst.html, at exactly the existing website path. Store the remaining package alongside it if deploying to a staging environment.
3. Keep the parent ERP's erp-config.js, logo assets, approved API configuration, origin, and surrounding website paths unchanged. The existing Apps Script and Tally connector files are included unchanged; **do not redeploy them just for this update**.
4. Deploy the static website normally. Test on a non-production preview first, then refresh using Ctrl+F5. Do not clear site data: saved GST workpapers remain scoped to the site's browser origin.
5. Before going live, confirm the checklist below using a test client. Do not post real Tally vouchers or submit GST returns during testing.

## Changes
- Professional light workspace with a clean white navigation, themed active state, readable sections, grouped/collapsible menu, consistent action buttons and clearer spacing. All five existing theme choices remain.
- One responsive sidebar controller: visible Show/Hide menu on desktop; desktop preference stored locally; mobile opens a drawer and closes through the close button, overlay, Escape or a navigation selection. Resizing synchronizes state. Alt+M toggles without conflicting with the existing G then M Client Manager shortcut. Hidden navigation is inert and cannot receive focus.
- Navigation is deduplicated by known module/handler; only the selected page is marked active. Existing IDs, actions, links, and return modules are retained. Unexpected extension actions are preserved in Other tools.
- Removed the redundant mobile hamburger implementation, a hidden duplicate cloud-trial button, and unused hidden coupon inputs. Existing login, trial, subscriptions, coupon policy and GST tools are retained.
- Established a shared GST state reference, so onboarding, folder status and backup/client footer use actual client state.
- Removed the conflicting timer-based rewrapping of drawGST/showPage. Repeated wrappers previously grew over time when nav and data checks wrapped each other's functions. Status counters collect monthly totals without scanning every source array once per cell. No periodic nav/data hook reassignment.
- Moved the client/save/backup bar into the workspace layout rather than floating over report tables. Global search results use buttons and delegated actions, not inline executable user-input strings.
- All-client quick backup now downloads a JSON file; Client Manager and quick backup call the same downloader. New backup files include workpapers and client directory metadata only; account/session/licence preferences are excluded. Restore confirms replacement, validates the backup header and JSON, waits for IndexedDB transaction completion, refreshes stale local cache, and does not restore account/licence settings. Existing backup format remains readable for workpapers. Storage failure is reported when neither persistence path can save the newest workpaper.
- Reconciliation no longer silently overwrites same-key portal rows in a Map. Repeated GSTIN + invoice number (case-insensitive) + invoice date keys are labelled Ambiguous / duplicate and kept for review. No actual invoices are deleted or auto-merged. Workflow comparison preserves separate source rows. Autopilot wording and duplicate-risk treatment make clear that matching does not establish ITC eligibility or filing readiness.
- ITR screen cache includes client ID and GSTIN. Copy confirmation appears only when clipboard operation succeeds.
- Removed Python __pycache__ compiled artifact; source and connector scripts preserved.

## Verification actually performed
| Test | Result |
| --- | --- |
| 3 HTML files parsed: duplicate static IDs | 0 duplicates |
| 100 JavaScript, Apps Script and inline handler syntax checks | All passed |
| Combined inline-script declaration/syntax check | Passed |
| Top-level Apps Script duplicate function names across included GS files | 0 found |
| 3 JSON files parsed | Passed |
| 2 Python connector sources parsed | Passed |
| Desktop toggle, persistence, mobile overlay, resize, Escape, aria-expanded and inert (isolated DOM simulation) | Passed |
| Exact reconcile, mismatch, missing on either side, case-insensitive duplicate, date suggestion (synthetic fixtures) | Passed |
| Backup scope, restored IndexedDB values and current read, invalid backup (simulated storage) | Passed |

Re-run the focused tests using Node.js:
- node gst/qa/check_navigation_reconciliation.js
- node gst/qa/check_backup_restore.js

The tests use synthetic records and simulated DOM/storage, not actual browser UI or customer data. Full Chromium rendering was unavailable in this execution environment. No production login, cloud save, Apps Script execution, Tally connection/posting, GSTN upload, return filing, current statutory-rate verification, or browser visual inspection was performed. The parent project configuration and referenced remote services are outside this ZIP.

## Staging acceptance checklist (before live replacement)
- Sign in using an authorized test user; confirm only that client's GSTIN and workpapers appear. Check guest/registered/trial/subscribed behavior.
- On Chrome/Edge: 1440x900, 1024x768, 390x844 and 320x640. Show/hide menu, click each group, reload, resize, press Alt+M and Escape. Check search dropdown, modal positioning, print preview and tables.
- Open Dashboard, Client Manager, all source uploads, Auto Desk, Express, Autopilot, GSTR-1/2B/3B/9/9C, Reconciliation, HSN, ITC Mapping, Reports and ledger. Verify navigation and active state; verify one visible control per action.
- With a synthetic client, import a small sales, purchases and GSTR-2B dataset; compare reported amounts against approved workpapers. Confirm duplicate exceptions are visible without deleting real records.
- Download a backup, inspect it, restore it on a test browser profile, then verify client registry, periods and source totals. Keep the previous backup until confirmed. Existing workpapers with the same storage keys are replaced on confirmed restore.
- Check Tally capture in read-only mode, uploaded return documents, report/PDF/Excel output, and cloud save if configured. Do not use production filing or posting as a smoke test.
- Review the original service's client-side coupon/licence/authentication controls separately for server-side enforcement before commercial release. A UI gate is not a secure authorization boundary.

Business returns and tax calculations in the original package were not independently certified; this is a frontend audit and targeted stability fix. GST preparation outputs remain workpapers pending review and applicable portal verification.

## Sidebar V2 — left-side Show / Hide control
- The only sidebar control is permanently in the top-left global header, separate from the scrolling status indicators. It reads **Hide sidebar** when open and **Show sidebar** when closed.
- On desktop the sidebar is removed from layout entirely when hidden; reopen with the same button. Desktop preference and navigation scroll position are retained.
- On mobile the drawer and overlay are contained beneath the global header, keeping the switch reachable. Click outside, select a page, press Escape, or tap the switch again to close. Main content is inert while the drawer is open.
- Dashboard and routine return work are prioritized above help and setup; less frequently used groups start collapsed, but existing saved group preferences are retained.
- No backend or business logic changed in V2. The focused controller simulation, backup and reconciliation regressions, all 36 inline scripts and combined syntax, plus layout structure/duplicate-ID checks passed. Full browser rendering is still unavailable in this execution environment.
- Extract the full ZIP to a normal folder, rather than opening the HTML directly inside the ZIP preview or a temporary extraction. Replace the existing website's gst.html, retaining its original directory placement so relative ERP configuration and assets resolve.
