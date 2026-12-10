BNX768 NEW DEVELOPMENT WORKER
Extract beside balajinextgen-website-1 inside erp. Do not overwrite existing files.
Cloudflare Dashboard > Workers & Pages > Create Worker > balaji-nextgen-api > Deploy > Edit code. Paste worker.js and deploy. If name already exists verify it is the development worker before editing.
Test assigned workers.dev URL with /api/health.
Alternatively run npx wrangler login and npx wrangler deploy from this folder after verifying account and target.
No secrets, database writes or custom domain changes. Health check only. Rollback: remove only the new development worker if unused.
