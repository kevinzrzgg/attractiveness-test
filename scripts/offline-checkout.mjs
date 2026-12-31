// Offline checkout harness (no network): plays the approved pricing contract against this
// site's own handlers with a mock provider and an in-memory DB, capturing every request.
// Per .shipsite/plan/offline-checkout.json: plans are empty, so only rejection tests run.
// Run: node scripts/offline-checkout.mjs   (never shipped, never in the build)
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";

if (!globalThis.crypto) globalThis.crypto = webcrypto;
const captured = [];
globalThis.fetch = async (url, init) => {
  captured.push({ url: String(url), method: init?.method ?? "GET", body: init?.body ?? null });
  return new Response(JSON.stringify({ error: { code: "offline_harness" } }), { status: 400 });
};

const { handleApi, fulfillStripeEvent } = await import("../backend/api.mjs");
const PROJECT = "prj_6f60a179-dc5";

// Minimal in-memory DB: keyed on the leading SQL verb and table.
function mockDb(seed = {}) {
  const tables = { orders: [], report_credits: [], friend_codes: [], webhook_events: [], shipsite_subscriptions: [], users: [], ...seed };
  const put = { orders: (r) => tables.orders.push(r), report_credits: (r) => tables.report_credits.push(r), friend_codes: (r) => tables.friend_codes.push(r),
    webhook_events: (r) => tables.webhook_events.push(r), shipsite_subscriptions: (r) => { const i = tables.shipsite_subscriptions.findIndex((x) => x.id === r.id); if (i >= 0) tables.shipsite_subscriptions[i] = { ...tables.shipsite_subscriptions[i], ...r }; else tables.shipsite_subscriptions.push(r); } };
  function run(sql, ...args) {
    const s = sql.replace(/\s+/g, " ").trim();
    let m;
    if ((m = s.match(/^SELECT \* FROM (\w+) WHERE (\w+) = \?/))) return tables[m[1]].find((r) => r[m[2]] === args[0]) ?? null;
    if ((m = s.match(/^SELECT id FROM webhook_events WHERE id IN \((\?[, ]*)\)/))) return tables.webhook_events.find((r) => args.includes(r.id)) ?? null;
    if ((m = s.match(/^SELECT (.*?) FROM (\w+)(?: WHERE (.*))?$/))) return tables[m[2]][0] ?? null;
    if ((m = s.match(/^INSERT INTO (\w+)/))) { put[m[1]]?.(rowFrom(s, args)); return null; }
    if ((m = s.match(/^UPDATE (\w+) SET (.*?) WHERE (\w+) = \?$/))) {
      const sets = m[2].split(",").map((p) => p.trim().split(" = ")[0].trim());
      let i = 0;
      for (const r of tables[m[1]].filter((r) => r[m[3]] === args[args.length - 1])) {
        sets.forEach((k, j) => { const v = args[j]; if (k === "status" && v === "'available'") return; r[k] = v; });
        i += 1;
      }
      return null;
    }
    if ((m = s.match(/^INSERT OR IGNORE INTO (\w+)/))) { put[m[1]]?.(rowFrom(s, args)); return null; }
    if (s.startsWith("DELETE FROM")) { const t = s.match(/DELETE FROM (\w+) WHERE (\w+) = \?/); tables[t[1]] = tables[t[1]].filter((r) => r[t[2]] !== args[0]); return null; }
    return null;
  }
  // Builds a row object from the column list of an INSERT and its bound args.
  function rowFrom(s, args) {
    const cols = s.match(/\(([^)]*)\)\s*VALUES/)[1].split(",").map((c) => c.trim());
    const vals = s.match(/VALUES \((.*)\)/)[1].split(",").map((v) => v.trim());
    const row = {};
    let a = 0;
    cols.forEach((c, i) => { row[c] = vals[i] === "?" ? args[a++] : vals[i].replace(/^'|'$/g, ""); });
    return row;
  }
  const stmt = (sql) => ({ sql, bind: (...args) => ({ sql, args, first: async () => run(sql, ...args), run: async () => run(sql, ...args) }), _args: [],
    first: async () => run(sql), run: async () => run(sql) });
  return { tables, prepare: stmt, batch: async (st) => { for (const s of st) await run(s.sql, ...(s.args ?? [])); } };
}

const baseEnv = (db) => ({
  SHIPSITE_PROJECT_ID: PROJECT, SHIPSITE_ENVIRONMENT: "preview", DB: db,
  PAYMENT_TEST_MERCHANT_ID: "", PAYMENT_TEST_PRIVATE_KEY: "", // no sandbox bindings: checkout stays closed
});
const req = (path, { method = "GET", body, headers = {} } = {}) =>
  new Request(`https://example.test${path}`, { method, headers: { Accept: "application/json", "Content-Type": "application/json", ...headers }, body });
const offer = (plan, extra = {}) => `?plan=${plan}${Object.entries(extra).map(([k, v]) => `&${k}=${v}`).join("")}`;

// --- checkout: rejection tests only (no products bound, sales closed) ---
for (const plan of ["pro-monthly", "pro-annual", "studio-monthly", "studio-annual", "credit-pack", "deep-report", "reports-3-pack", "unknown-plan", "lifetime"]) {
  const db = mockDb();
  const res = await handleApi(req(`/api/pay/checkout${offer(plan)}`), baseEnv(db));
  const text = await res.text();
  assert.ok(res.status >= 400, `${plan}: expected a rejection, got ${res.status} ${text}`);
  assert.equal(captured.length, 0, "checkout must not call the provider with no bound products");
}
// wrong period / unknown offer on a known plan is rejected before any provider call
for (const path of ["/api/pay/checkout?plan=pro-monthly&offer=nope", "/api/pay/checkout?plan=pro-monthly&period=year", "/api/pay/checkout?plan=pro-lifetime"]) {
  const res = await handleApi(req(path), baseEnv(mockDb()));
  assert.ok(res.status >= 400, `${path} must be rejected`);
}
console.log("checkout rejections: ok (no product bound, sales closed, 0 provider calls)");

// --- fulfilment: approved plan mapping ---
const contract = [
  ["pro-monthly", 799, 4, 0], ["pro-annual", 5999, 0, 0], ["studio-monthly", 1999, 0, 0], ["studio-annual", 14999, 0, 0], ["credit-pack", 1299, 5, 0],
];
const sess = (over = {}) => ({ id: `evt_${Math.random().toString(36).slice(2)}`, livemode: false, type: "checkout.session.completed", data: { object: {
  id: `cs_${Math.random().toString(36).slice(2)}`, object: "checkout.session", payment_status: "paid", currency: "usd", mode: "payment", amount_total: 0,
  metadata: { shipsite_project_id: PROJECT, shipsite_tier_id: "", order_id: "", user_id: "u_test" }, ...over } } });
const seeded = (plan, orderOver = {}) => mockDb({ orders: [{ id: "ord_1", user_id: "u_test", plan, status: "pending", amount_usd: 0, created_at: "2026-01-01T00:00:00.000Z", ...orderOver }] });

for (const [tier, cents, reports] of contract) {
  const db = seeded(tier);
  const r = await fulfillStripeEvent(sess({ amount_total: cents, metadata: { shipsite_project_id: PROJECT, shipsite_tier_id: tier, order_id: "ord_1", user_id: "u_test" } }), baseEnv(db));
  assert.equal(r.granted, tier, `${tier}: granted`);
  assert.equal(db.tables.orders[0].status, "paid");
  assert.equal(db.tables.orders[0].amount_usd, cents / 100);
  assert.equal(db.tables.report_credits.length, 1);
  assert.equal(db.tables.report_credits[0].total, reports);
}
console.log("fulfilment mapping: ok (5 approved tiers, amounts, credits)");

// unpaid stays pending; wrong amount / currency / tier / project / buyer are not granted
{
  const db = seeded("pro-monthly");
  assert.equal((await fulfillStripeEvent(sess({ payment_status: "unpaid" }), baseEnv(db))).pending, true);
  assert.equal(db.tables.orders[0].status, "pending");
}
for (const [over, meta, key] of [
  [{ amount_total: 100 }, { shipsite_tier_id: "pro-monthly", order_id: "ord_1", user_id: "u_test" }, "amount_mismatch"],
  [{ currency: "eur", amount_total: 799 }, { shipsite_tier_id: "pro-monthly", order_id: "ord_1", user_id: "u_test" }, "currency_mismatch"],
  [{ amount_total: 799 }, { shipsite_tier_id: "deep-report", order_id: "ord_1", user_id: "u_test" }, "unknown_tier"],
  [{ amount_total: 799 }, { shipsite_tier_id: "pro-monthly", order_id: "ord_1", user_id: "u_other" }, "buyer_mismatch"],
]) {
  const db = seeded("pro-monthly");
  const r = await fulfillStripeEvent(sess({ ...over, metadata: { shipsite_project_id: PROJECT, ...meta } }), baseEnv(db));
  assert.equal(r.ignored, key, JSON.stringify(over));
  assert.equal(db.tables.orders[0].status, "pending", key);
}
{
  const db = seeded("pro-monthly");
  const r = await fulfillStripeEvent(sess({ amount_total: 799, metadata: { shipsite_project_id: "prj_other", shipsite_tier_id: "pro-monthly", order_id: "ord_1", user_id: "u_test" } }), baseEnv(db));
  assert.equal(r.ignored, "project_mismatch");
}
console.log("fulfilment rejections: ok (pending, amount, currency, tier, buyer, project)");

// dedupe: same event id and same Stripe session grant once
{
  const db = seeded("credit-pack");
  const meta = { shipsite_project_id: PROJECT, shipsite_tier_id: "credit-pack", order_id: "ord_1", user_id: "u_test" };
  const a = await fulfillStripeEvent({ ...sess({ amount_total: 1299, metadata: meta }), id: "evt_dup" }, baseEnv(db));
  const b = await fulfillStripeEvent({ ...sess({ amount_total: 1299, metadata: meta, id: "cs_same" }), id: "evt_other" }, baseEnv(db));
  assert.equal(a.granted, "credit-pack");
  assert.equal(b.duplicate ?? b.granted, "credit-pack");
  assert.equal(db.tables.report_credits.length, 1, "granted once");
}
console.log("dedupe by event id and session: ok");

// subscription mapping: a subscription-mode session records the subscription, a cancel closes it
{
  const db = seeded("pro-monthly");
  const meta = { shipsite_project_id: PROJECT, shipsite_tier_id: "pro-monthly", order_id: "ord_1", user_id: "u_test" };
  await fulfillStripeEvent(sess({ amount_total: 799, mode: "subscription", subscription: "sub_1", metadata: meta }), baseEnv(db));
  assert.equal(db.tables.shipsite_subscriptions[0]?.status, "active");
  const r = await fulfillStripeEvent({ id: "evt_del", livemode: false, type: "customer.subscription.deleted", data: { object: { id: "sub_1", status: "canceled", metadata: { shipsite_tier_id: "pro-monthly" } } } }, baseEnv(db));
  assert.equal(r.subscription, "canceled");
  assert.equal(db.tables.shipsite_subscriptions[0].status, "canceled");
}
// refund closes the order, credits and subscription once
{
  const db = seeded("credit-pack");
  const meta = { shipsite_project_id: PROJECT, shipsite_tier_id: "credit-pack", order_id: "ord_1", user_id: "u_test" };
  await fulfillStripeEvent(sess({ amount_total: 1299, metadata: meta, id: "cs_ref" }), baseEnv(db));
  const ev = { id: "evt_ref", livemode: false, type: "refund.created", data: { object: { id: "re_1", status: "succeeded", metadata: meta } } };
  const r = await fulfillStripeEvent(ev, baseEnv(db));
  assert.equal(r.refunded, "ord_1");
  assert.equal(db.tables.orders[0].status, "refunded");
  const again = await fulfillStripeEvent(ev, baseEnv(db));
  assert.ok(again.duplicate || again.ignored, "refund applied once");
}
console.log("subscription and refund: ok");
console.log(`provider calls captured: ${captured.length} (all mock; none reached the network)`);
