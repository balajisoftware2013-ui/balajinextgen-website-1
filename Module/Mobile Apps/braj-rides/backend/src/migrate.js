const fs = require('fs');
const path = require('path');
const db = require('./db');
(async () => {
  for (const f of ['schema.sql', 'seed.sql']) {
    await db.query(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
    console.log('applied', f);
  }
  await db.pool.end();
})().catch((e) => { console.error(e); process.exit(1); });
