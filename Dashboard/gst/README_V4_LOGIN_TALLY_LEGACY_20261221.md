# Balaji NextGen GST Compliance Suite V4
Build GST-2026.12.21-ca-suite-v4 | 21 December 2026

## Installation
1. Back up all client workpapers in Client Manager; back up the existing website directory and its published gst-coupons.json.
2. Replace the existing Dashboard/gst/gst.html with this release's gst.html. Maintain the same website origin/browser profile. The full package preserves the existing connector, ERP and other integration files.
3. Keep the original configured gst-coupons.json if it contains live QR, UPI or coupons; do not replace that data with the blank sample. The previous uncustomized ₹500/₹1,400/₹5,000 defaults migrate to the new prices at runtime. If you customized local/remote prices, verify them in Super admin → Payment QR and prices and set the new prices explicitly.
4. Publish updated configuration from Super admin. Do not publish customer payment receipts, client workpapers or passwords.
5. Refresh the normal website URL in Edge/Chrome. The local File URL may be unable to fetch external config; use the same hosted origin or the existing configuration import.

## Login and coupon
- New responsive two-panel sign-in screen. Sign in / Free trial / Coupon or activate tabs. One optional guest button, visible account recovery instructions and a password visibility toggle. Existing ERP and trial API calls are unchanged.
- Coupon tab calls the existing validator; coupon does not sign a user into ERP/cloud or grant authenticated server access. Valid activation codes can open eligible local tools; published existing codes and expiration policies are retained.
- Subscription dialog and explicit mobile registration appear above login. No automatic WhatsApp messaging from login, registration, payment, activation or offer. Optional existing supplier/support tools outside these flows remain unchanged.
- Pricing: monthly ₹299/30 days; quarterly ₹849/90 days; yearly ₹2,999/365 days. Public special offer code BALAJI199 changes monthly payment to ₹199 for 30 days. The offer is configurable in Super admin and has no automatic end date in this build. It does NOT activate the app. Manual bank verification and separate activation code still required. Existing customized published prices must be checked/updated in admin. QR and UPI remain administrator-configured.
- QR/payment transfer is still an explicit user action, with no live bank verification or centralized receipt queue.

## Auto Tally client onboarding
- Client Manager → Add client, or dashboard's first-client action. New unified dialog attempts a read-only Tally company list via 127.0.0.1:9001 (connector) or 9000 (Tally), including when no GST client exists yet. If necessary, use Connector setup and run the supplied Windows connector once.
- Load the required company in Tally, enable TallyPrime connectivity (Both, port 9000) and allow the browser's local-network access where required. Detection cannot be guaranteed if Tally/connector does not answer.
- A single returned company populates name and exact Tally company. A single returned GSTIN is used; otherwise choose the reported GSTIN or enter it manually. The state code is derived from the GSTIN. The generated local ID is GST-<GSTIN> (logged-in workspace uses its existing company ID); prior identities are reused, not duplicated.
- Select/confirm before saving. Multiple reported registrations and known mismatched GSTINs are not automatically mapped for capture. Tally must return reliable registration information; no automatic import is certified for multi-registration companies. Filing frequency and registration type are not inferred from the Tally name. Manual profile creation is still available.
- Existing Tally auto-capture methods remain, with stricter company/registration matching and reset of stale connection state on client switch. User must test with a real company before enabling live capture.

## Existing workbook architecture review
User supplied BalajiGST.xlsx. Read-only inspection identified 16 worksheets and 23 valid-format distinct GSTIN rows in the Client sheet: 18 active, 5 inactive; 15 monthly, 8 quarterly. Other worksheets include summary, status, supplier comparison, invoice mismatch/unmatched, annual GSTR9/9C, monthly GSTR1 vs 3B, sales/B2B/B2CS, credit ledger, HSN, portal 2B and book ITC. These correspond to existing GST suite modules. The workbook was not modified or included in the release.

### New workbook-based functionality
- Client Manager → Import existing Excel clients; select BalajiGST.xlsx (Client worksheet) or a CSV export of Client. Preview and select, including active-only option. New profiles only; duplicates and existing GSTINs skipped. Import name, GSTIN, state, registration type, return frequency, group, active/inactive and data status. Do not import user name, password, financial-year hyperlinks, invoice transactions, formulas or filing statuses. No real user records are bundled in the HTML.
- The client directory can be filtered by GSTIN/name/group, return frequency and active/inactive. Non-monthly or explicitly unconfirmed frequency is flagged for manual schedule verification in the updated monthly due-date views rather than assuming the standard monthly schedule.
- The CA Review Desk includes supplier-wise counts, tax-head deltas, books-only, 2B-only, other exceptions, earlier-FY invoice date indicator and CSV export. Earlier-FY is a review indicator, not eligibility or entitlement. Invalid source groups yield incomplete totals rather than automatic clearance.
- Existing individual invoice, annual returns, ledger and HSN modules have not been duplicated. Import of legacy invoice/return formula data, FY links, official filing status and portal or Tally authentication requires a distinct validated migration; no live GST amounts are embedded.
- Excel import needs the existing SheetJS reader (internet first time) or manual CSV export as an offline fallback. On the actual Windows system verify the selected .xlsx's Client sheet preview before importing.

## Test scope
Node.js:
  node qa/check_login_tally_legacy_v4.js
  node qa/check_ca_suite.js
  node qa/check_navigation_reconciliation.js
  node qa/check_backup_restore.js

Automated tests simulate login tabs, Tally company XML fields, missing/multiple GSTIN, promo pricing and client import (synthetic non-sensitive rows/CSV), local receipt, duplicate prevention, review group accuracy, supplier tax-head aggregation, client backup/restore and sidebar behavior. All inline scripts compile. ZIP contents are checked. This environment could not run an actual desktop/mobile browser or connect to the user's local Tally, real ERP backend or GSTN. Real browser acceptance, XLSX client preview with existing reader, and statutory calculation validation must be performed before production deployment. Local browser coupons, payment receipts and user profiles are not server-side auth/security; secure centralized review and payment automation remain future work.
