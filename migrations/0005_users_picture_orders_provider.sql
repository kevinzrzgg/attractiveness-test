-- 0005: the Google avatar on users, and the Waffo order binding on orders.
ALTER TABLE users ADD COLUMN picture TEXT;
ALTER TABLE orders ADD COLUMN provider TEXT NOT NULL DEFAULT 'waffo';
ALTER TABLE orders ADD COLUMN provider_order_id TEXT;
