# Balaji NextGen GST — CA Compliance & Review Suite
Build: GST-2026.12.21-ca-suite-v3
Date: 21 December 2026

## Deploy safely
1. Back up all clients from Client Manager, and keep a copy of the existing website directory and the existing **gst-coupons.json**. Keep the same browser profile and website origin (host/port) so the existing device-local client records remain accessible.
2. Unzip and replace the site's **gst/gst.html** with the supplied file. The package is a full copy of the previous sidebar-v2 release, with the frontend upgrades, QA and documentation. Tally connector, ERP integration, existing GST workpaper functions and Apps Script files are carried forward unchanged. No backend deployment is required for this frontend upgrade.
3. **Do not overwrite your live configured gst-coupons.json** with the blank example in this ZIP. Keep your current published coupon/payment configuration; any legacy WhatsApp field is ignored. The packaged example does not contain a real UPI ID or QR.
4. Open the normal hosted GST URL, reload, and confirm the build. If using a local copy, extract the entire folder rather than opening from inside the ZIP; publish or import configuration as required. Confirm existing clients and sources before using any tools on live records.

## Before and after
| Area | Before | This release |
|---|---|---|
| Left menu | Sidebar-v2 show/hide and grouped navigation | Retained; CA Review Desk added once under Overview |
| Client monitoring | Client Manager and individual returns | Portfolio for the selected month with counts of local sales, books, 2B, open exception groups and human-review state |
| Reconciliation | Existing exact/smart comparison and notes | Additional CA review worklist using exact groups with tax-head difference (₹0.01 per head), duplicate and date mismatch review, invalid source flags |
| Review evidence | Existing local notes | Case status, owner, action, follow-up date, evidence reference; saved by client/GSTIN/period; changed source invalidates prior case review |
| Month close | Existing autopilot/drafts | Human reviewer checklist; sign-off invalidated by source changes or edited case review; empty registers cannot be automatically treated as nil |
| Reporting | Existing exports | Portfolio CSV, exception CSV, review evidence JSON; local backup/restore includes review records |
| Subscription | Automatic WhatsApp links | Record 12-digit UPI reference in the app, prevent duplicate reference on this device, export receipt for manual bank review, then enter activation code |
| Admin | Existing coupons/pricing | Configure/clear QR, validate UPI format and prices, import receipt, record manual verification/rejection; no automatic unlock |

## No direct WhatsApp subscription flow
The user registration, payment, trial activation and renewal workflows no longer redirect to WhatsApp. Separate explicit supplier-follow-up and support links remain available in their existing modules.

Administrator setup:
- Open Super admin → Payment QR and prices. Enter your real payee and validated UPI ID or upload your real QR; keep or change the existing plan prices (₹500 / ₹1,400 / ₹5,000 defaults). Save payment details. No payee account is assumed or fabricated.
- Download gst-coupons.json and publish next to gst.html on the hosted site. Keep a secure backup of your existing configuration. For a local file, use the configuration import or host on HTTPS.
- Customer registers their name/mobile on their own device, enters already-paid 12-digit UPI RRN, records it, and downloads the receipt JSON. The user must provide the receipt to the administrator using their agreed secure channel. No message is sent automatically. There is no central payment queue yet.
- Import payment receipt JSON under Super admin → Payment review. Compare reference, amount, recipient and actual credit in your bank statement. Only then mark verified and issue an activation code separately with the existing coupon workflow.
- Do not confuse the locally recorded/reflected review status with a gateway or bank confirmation. Payment queue is local and not included in the public coupon configuration or client-workpaper backup. Retain receipt files privately; the previous browser UI still uses device-based coupons and roles rather than secure server-side licensing.

## CA Review Desk method
1. Select month and client. Imported source records are counted; absence of rows is NOT proof of a nil register.
2. Review invoice groups identified by normalized supplier GSTIN, invoice number, and invoice date. Invalid numeric/identity source and inconsistent totals are flagged; no auto-merging of duplicates or potential date differences. Compare taxable value, CGST, SGST, IGST, cess and total in rounded paise. A one-paise variance per head is permitted as a review tolerance, not a statutory rule. Delta = books minus 2B. Missing-side deltas are blank rather than pretending zero tax.
3. Record action, owner, follow-up date, evidence and review status. “Reviewed” requires a named owner, explicit action and evidence note. This does NOT change source data or decide ITC eligibility. If amounts, details or duplicate group membership change, earlier review is shown as stale.
4. Save the human checklist; all open exception groups must be reviewed before internal sign-off. A reviewer must document evidence for empty/nil registers. Recheck whenever source records or exception review changes.
5. Export the evidence JSON/exception CSV or back up all client workpapers from Client Manager. Private workpapers include sensitive client data; use restricted storage. Reviews are local only, not synced to an ERP or shared across team devices.

## QA
Run with Node.js:
    node qa/check_ca_suite.js
    node qa/check_navigation_reconciliation.js
    node qa/check_backup_restore.js

Tests cover script parsing, exact/missing/date/duplicate/invalid group recognition, tax-head mismatch including cancelling totals, stale review, source/nil checklist behavior, CSV formula protection, payment receipt validation, prevention of duplicate UTR, manual review gate, removal of subscription/registration WA links; prior sidebar controls and browser storage restore, plus client-scoped review storage and backup/restore (simulated storage).

## Remaining production gates
- A real desktop Chrome/Edge and mobile-device UI acceptance test is required; the execution environment had no runnable browser binary. Automated tests use Node VM and simulated browser storage, not full browser E2E.
- Existing statutory calculation rules and form/portal formats require independent review with known datasets and a qualified tax specialist. CA sign-off is not statutory certification or proof of return filing.
- Secure centralized firm/tenant authorization, role-based approvals, shared review case database, server-managed subscription and single-use activation codes, bank/gateway verification with authenticated event handling, and immutable access/approval logs are future backend work. Local coupons and browser storage are not production security boundaries.
- GSTN live filing, actual IMS actions, IRN, tax payments and official status checking remain disabled or unconnected. Only add via authorized GSTN/GSP/ASP workflow after security and reconciliation validation.
- Tally/ERP connections were preserved, not live-tested against real client systems in this release.
