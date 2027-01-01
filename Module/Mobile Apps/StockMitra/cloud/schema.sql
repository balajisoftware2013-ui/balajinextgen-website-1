-- Run on a new dedicated D1 database. Existing records are never reset.
CREATE TABLE IF NOT EXISTS sm_meta (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL);
INSERT OR IGNORE INTO sm_meta VALUES (1,0);
CREATE TABLE IF NOT EXISTS sm_records (
  collection TEXT NOT NULL, record_id TEXT NOT NULL, ordinal INTEGER NOT NULL,
  client_id TEXT NOT NULL DEFAULT '', payload TEXT NOT NULL CHECK(json_valid(payload)),
  PRIMARY KEY(collection,record_id)
);
CREATE INDEX IF NOT EXISTS sm_records_order ON sm_records(collection,ordinal);
CREATE INDEX IF NOT EXISTS sm_records_client ON sm_records(client_id);
CREATE TABLE IF NOT EXISTS sm_guard (ok INTEGER NOT NULL CHECK(ok=1));
CREATE TABLE IF NOT EXISTS sm_sync_log (
  id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER, synced_at TEXT, status TEXT
);
CREATE TABLE IF NOT EXISTS sm_backup_log (
  id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, backup_id TEXT NOT NULL,
  parts INTEGER NOT NULL, backed_up_at TEXT NOT NULL
);
