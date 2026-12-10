-- One message row per visitor message: a "msg_<16 hex>" id, the page it came from and the payload as JSON.
CREATE TABLE IF NOT EXISTS shipsite_contact_messages_new (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT NOT NULL,
  name TEXT,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL
);

INSERT OR IGNORE INTO shipsite_contact_messages_new (id, path, payload, name, email, message, created_at)
SELECT
  'msg_' || lower(hex(randomblob(8))),
  page,
  json_object('name', COALESCE(name, ''), 'email', email, 'message', message),
  name, email, message, created_at
FROM shipsite_contact_messages;

DROP TABLE shipsite_contact_messages;
ALTER TABLE shipsite_contact_messages_new RENAME TO shipsite_contact_messages;
CREATE INDEX IF NOT EXISTS shipsite_contact_messages_created ON shipsite_contact_messages (created_at);
