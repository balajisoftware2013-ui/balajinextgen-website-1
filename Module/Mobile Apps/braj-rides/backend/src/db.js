const { Pool } = require('pg');
const cfg = require('./config');
const pool = new Pool({ connectionString: cfg.dbUrl });
module.exports = {
  query: (t, p) => pool.query(t, p),
  pool,
};
