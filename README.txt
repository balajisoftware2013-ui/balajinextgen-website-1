BNX860 SAFE CONSOLIDATED - NOT LIVE SQL CUTOVER
Back up deployed files. Replace only the two Dashboard HTML files initially.
SQL diagnostic floating buttons are opt-in via ?sqlDiagnostics=1 (or &sqlDiagnostics=1).
Normal ERP login and legacy billing are unchanged. No automatic SQL authentication or live SQL writes implemented.
API files are reference copies of previous releases; worker V6 already deployed, do not redeploy unnecessarily.
LOCAL_ONLY gateway files must not be published to Netlify. Registration/configuration only, no physical print engine.
Keep QZ and all SQL write/print controls disabled. Do not clear pending local transactions.
Production cutover requires verified authentication, complete live data reconciliation, transactional UI integration and physical print testing.
