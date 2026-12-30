-- orq_r1wz9gkvai (abandoned-payment recovery, preventive):
-- a checkout start is identifiable and expirable; a reminder may be sent at most once,
-- and only to a buyer who explicitly opted in (consent flag default OFF on the checkout page).
ALTER TABLE orders ADD COLUMN expires_at TEXT;
ALTER TABLE orders ADD COLUMN abandoned_at TEXT;
ALTER TABLE orders ADD COLUMN recovery_email TEXT;
ALTER TABLE orders ADD COLUMN recovery_consent INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN recovery_sent_at TEXT;

-- The visitor's explicit opt-in, per signed-in account. The pricing page writes it;
-- nothing here is ever read into a page for visitors who did not opt in.
CREATE TABLE IF NOT EXISTS recovery_consent (
  user_id TEXT PRIMARY KEY,
  email TEXT NOT NULL DEFAULT '',
  consent INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);
