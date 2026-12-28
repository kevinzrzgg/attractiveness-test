-- Checkout persistence (owner request orq_rd9o1qm12j, B4): every checkout stores an opaque order
-- bound to the buyer, project, store, tier, offer and currency, plus the provider session id the
-- grant joins to and a unique merchant reference created before the redirect.
ALTER TABLE orders ADD COLUMN stripe_session_id TEXT;
ALTER TABLE orders ADD COLUMN merchant_reference TEXT;
ALTER TABLE orders ADD COLUMN project TEXT;
ALTER TABLE orders ADD COLUMN store_id TEXT;
ALTER TABLE orders ADD COLUMN currency TEXT;
ALTER TABLE orders ADD COLUMN offer TEXT;
