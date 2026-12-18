FOLDER-WISE DEPLOY (replace the old files with these)

1) apps-script/   -> Google Apps Script project (Code.gs files)
   - ServiceDesk_Code.gs  : replace the whole old file
   - BNX_Login_Fix.gs     : replace the whole old file
   THEN: Deploy > Manage deployments > pencil icon > Version: "New version" > Deploy.
   (Saving alone does NOT update the live /exec link. The URL stays the same.)
   Everyone logs in once more after this deploy (old 12-hour tokens end).

2) service-one/   -> your Dashboard/service-one folder (same folder as in your screenshot)
   service-one.html, balaji-staff-portal.html, service-portal.html, service-desk.html,
   service-one-sw.js, service-one-config.js, service-one.webmanifest,
   bnx-icon-192.png, bnx-icon-512.png
   Keep tasks.html here as it is (no change needed).

3) erp-modules/   -> put each file back in the folder it came from
   01_new_company_wizard.html, super-admin-dashboard.html, erp-control.html

UNCHANGED (no session code): user-control.html, industry_master.html, tasks.html,
erp-access-control.html, client-management.html.
client-management.html points to 02_client_master_dashboard.html - that file was not uploaded; make sure it exists.

After uploading: open the site once, then close and reopen it (the app update installs on the second open),
or clear site data once on phones that had the old app installed.
