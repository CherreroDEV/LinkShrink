export function initialize(db) {
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS links (
      code TEXT PRIMARY KEY COLLATE NOCASE,
      url TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS clicks (
      code TEXT NOT NULL REFERENCES links(code),
      timestamp TEXT NOT NULL,
      device TEXT NOT NULL,
      browser TEXT NOT NULL,
      referrer TEXT
    );
    CREATE INDEX IF NOT EXISTS clicks_by_link ON clicks(code, timestamp);
  `);
  return db;
}
