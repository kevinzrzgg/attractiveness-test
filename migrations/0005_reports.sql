-- Reports: the written analyses the server composes from a visitor's measurement vector.
-- One row per report, owned by the signed-in account whose credit paid for it.
CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  vector TEXT NOT NULL,
  score REAL NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS reports_user_created ON reports (user_id, created_at DESC);
