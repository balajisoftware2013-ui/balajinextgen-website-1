BNX860 session renewal update — staging only.
Replace only BNX_NEXTGEN_API/bnx-api.js after backup and test on staging website. Existing SQL login still required once per page lifetime; refresh tokens are memory-only. No live writes or printing enabled. No browser or live authentication tests performed. Existing HTML script cache may require hard refresh. Rollback: restore original bnx-api.js.
