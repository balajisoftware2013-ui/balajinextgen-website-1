BNX709 DIRECT POSTING TEST PACKAGE — NOT PRODUCTION
Contains existing BNX697 local connector and BNX708 XML generator.
No automatic DSR extraction, router integration, persistent duplicate protection or reposting.
1. Keep existing dashboard and router unchanged.
2. Add GS file and run RUN_BNX708_SELF_TEST (no posting).
3. Start connector on Windows with Tally open on port 9000.
4. Test existing dashboard connection only. Do not post production vouchers using this package.
Sales always use Sales voucher type in the generator. Other voucher types are selected by transaction kind.
Connector requires local approval. No new direct posting integration is included.
