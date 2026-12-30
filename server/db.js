export function initialize(db) {
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS links (
      code TEXT PRIMARY KEY COLLATE NOCASE,
      url TEXT NOT NULL
    );
  `);
  return db;
}
