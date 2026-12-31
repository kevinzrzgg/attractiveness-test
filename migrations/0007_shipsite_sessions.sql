-- Sessions written by the platform's sign-in module (HttpOnly cookie shipsite_session);
-- token_hash is the SHA-256 hex of the cookie token. Same shape as the module's own
-- CREATE TABLE IF NOT EXISTS, so either may run first.
CREATE TABLE IF NOT EXISTS shipsite_sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL,
  user_sub TEXT NOT NULL,
  user_email TEXT,
  user_name TEXT,
  user_picture TEXT,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS shipsite_sessions_token_hash ON shipsite_sessions (token_hash);
-- Stripe event ids fulfilled through /api/pay/relay (the platform's receiver dedupes here).
CREATE TABLE IF NOT EXISTS shipsite_relay_events (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  processed_at_ms INTEGER NOT NULL
);
-- Stripe subscriptions this site's fulfilment has seen, for renewals and cancels.
CREATE TABLE IF NOT EXISTS shipsite_subscriptions (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  plan TEXT NOT NULL,
  status TEXT NOT NULL,
  current_period_end TEXT,
  livemode INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);
