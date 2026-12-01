V659 CL00010 QR / WhatsApp correction
Based on V656 backend and QR hub, V657 portal and V658 welcome assets.
Upload assets and Dashboard files to existing Netlify paths. Replace existing guest-growth-suite.gs (do not add duplicate). Save, run RUN_V659_CL00010_ReplyImages once, redeploy existing web app as new version. This resets two CL00010 image URLs and disables separate event poster messages for CL00010. Other clients unchanged by installer.
QR Center: Reset image on entrance and menu cards if old individual overrides exist; Set all table images with blank URL to restore defaults. Existing custom images are deliberately preserved until reset.
Test one entrance scan, one menu scan, one table scan. Confirm one intended reply each, correct table, distinct images. Existing WhatsApp messages cannot change. No live webhook test performed. Other legacy CRM wrappers may still send duplicate replies; current CRM source not included. Do not replace router or database.
