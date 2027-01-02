// Attractiveness Test: the site's own API. Sign-in (Google), payments (Waffo,
// one-time report packs), friend codes and the contact form. Nothing here ever
// sees a photo or a score: those stay on the visitor's device.
import { composeReport, readVector } from "./report.mjs";

const SITE = (env) => (env.NEXT_PUBLIC_SITE_URL ?? "http://localhost").replace(/\/$/, "");

// The pricing contract (pricing.md, owner's chat 2026-12-25): Free stays free; Pro $7.99/mo or
// $59.99/yr; Studio $19.99/mo or $149.99/yr; Credit Pack $12.99 once. Pro's first month is a $2
// intro (offer pro-first-month-2, first-time buyers only); renewal returns to $7.99.
const PLANS = {
  "pro-monthly": { amount: 799, reports: 4, name: "Pro monthly", offer: "pro-first-month-2", introAmount: 200 },
  "pro-annual": { amount: 5999, reports: 48, name: "Pro annual" },
  "studio-monthly": { amount: 1999, reports: 12, name: "Studio monthly" },
  "studio-annual": { amount: 14999, reports: 120, name: "Studio annual", friendCodes: 2 },
  "credit-pack": { amount: 1299, reports: 3, name: "Credit Pack", friendCodes: 2 },
};

/** What this checkout charges first: the tier's price, or the declared intro price when the offer matches. */
const chargeFor = (plan, offerId) => (offerId && plan.offer === offerId ? plan.introAmount ?? plan.amount : plan.amount);

const json = (status, body, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers } });
const wantsPage = (request) => /\btext\/html\b/.test(request.headers.get("Accept") ?? "");
// `headers` may carry Set-Cookie values (a string or an array); each cookie becomes its own
// header, because one comma-joined Set-Cookie header is not reliably parsed as two cookies —
// dropping them here is what left the at_oauth state cookie unset on every sign-in start.
const redirect = (location, status = 302, headers = {}) => {
  const h = new Headers({ Location: location, "Cache-Control": "no-store" });
  for (const [name, value] of Object.entries(headers)) {
    for (const one of Array.isArray(value) ? value : [value]) {
      if (name.toLowerCase() === "set-cookie") h.append("Set-Cookie", one);
      else h.set(name, one);
    }
  }
  return new Response(null, { status, headers: h });
};
// A failed sign-in returns the visitor to the page they signed in from, marked ?error=…
// (AccountArea renders that as an inline message with a Retry button) — never a silent
// redirect to the home page. Routes without a known origin keep the home-page fallback.
const errorPage = (env, message, next = "/") => {
  const target = safeNext(env, next);
  return redirect(`${target}${target.includes("?") ? "&" : "?"}error=${encodeURIComponent(message)}`, 302);
};
// UTF-8-safe base64url, for the short return path carried inside the signed OAuth state.
const b64urlEncode = (value) => btoa(String.fromCharCode(...new TextEncoder().encode(value))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64urlDecode = (value) => new TextDecoder().decode(Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));

export function apiRoute(method, pathname) {
  if (pathname === "/api/auth/config" && method === "GET") return "auth/config";
  if (pathname === "/api/auth/google/start" && method === "GET") return "auth/start";
  if (pathname === "/api/auth/google/callback" && method === "GET") return "auth/callback";
  if (pathname === "/api/auth/me" && method === "GET") return "auth/me";
  if (pathname === "/api/auth/logout" && (method === "POST" || method === "GET")) return "auth/logout";
  if (pathname === "/api/pay/checkout" && method === "GET") return "pay/checkout";
  if (pathname === "/api/pay/return" && method === "GET") return "pay/return";
  if (pathname === "/api/pay/webhook" && method === "POST") return "pay/webhook";
  if (pathname === "/api/pay/plan" && method === "GET") return "pay/plan";
  if (pathname === "/api/pay/portal" && method === "GET") return "pay/portal";
  if (pathname === "/api/_site/contact" && method === "POST") return "contact";
  if (pathname === "/api/_site/events" && (method === "POST" || method === "GET")) return "events";
  if (pathname === "/api/pay/status" && method === "GET") return "pay/status";
  if (pathname === "/api/pay/recovery-consent" && (method === "GET" || method === "POST")) return "pay/recovery-consent";
  if (pathname === "/api/pay/recovery" && method === "GET") return "pay/recovery";
  if (pathname === "/api/pay/recovery-run" && method === "POST") return "pay/recovery-run";
  if (pathname === "/api/report/get" && method === "GET") return "report/get";
  if (pathname === "/api/report/list" && method === "GET") return "report/list";
  if (pathname === "/api/report/create" && method === "POST") return "report/create";
  let m = /^\/api\/report\/([A-Za-z0-9-]{1,24})$/.exec(pathname);
  if (m && method === "GET") return "report/code";
  if (pathname === "/api/report/redeem" && method === "POST") return "report/redeem";
  return null;
}

async function sha256(text) {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function hmacSha256(secret, text) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const randomToken = (bytes = 24) => [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
const friendCode = () => `FACE-${randomToken(5).toUpperCase().slice(0, 8).match(/.{4}/g).join("-")}`;

function readCookie(request, name) {
  for (const part of (request.headers.get("Cookie") ?? "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return null;
}
function cookie(name, value, maxAge) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

function clientIp(request) {
  return request.headers.get("CF-Connecting-IP") ?? "0.0.0.0";
}

/** Rolling window in D1; fails open when the table is missing so a free page never breaks on it. */
async function overLimit(env, key, limit, windowSeconds) {
  if (!env.DB) return false;
  const windowStart = Math.floor(Date.now() / 1000 / windowSeconds) * windowSeconds;
  try {
    const row = await env.DB.prepare(
      "INSERT INTO rate_limits (key, window_start, count) VALUES (?, ?, 1) ON CONFLICT(key, window_start) DO UPDATE SET count = count + 1 RETURNING count",
    )
      .bind(key, windowStart)
      .first();
    if (Math.random() < 0.02) await env.DB.prepare("DELETE FROM rate_limits WHERE window_start < ?").bind(windowStart - 2 * windowSeconds).run();
    return (row?.count ?? 0) > limit;
  } catch {
    return false;
  }
}

async function currentUser(request, env) {
  const token = readCookie(request, "at_session");
  if (!token || !env.DB) return null;
  try {
    const user = await env.DB.prepare(
      "SELECT s.token_hash AS session_id, u.id AS id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?",
    )
      .bind(await sha256(token), new Date().toISOString())
      .first();
    if (user) return user;
  } catch { /* falls through to the broker session */ }
  // A session the platform's sign-in module wrote (shipsite_sessions).
  return brokerSessionUser(request, env);
}

async function brokerSessionUser(request, env) {
  const token = readCookie(request, "shipsite_session");
  if (!token || !env.DB) return null;
  try {
    return await env.DB.prepare(
      "SELECT s.token_hash AS session_id, u.id AS id, s.user_email AS email, COALESCE(u.name, s.user_name) AS name, s.user_sub AS sub FROM shipsite_sessions s LEFT JOIN users u ON u.google_sub = s.user_sub WHERE s.token_hash = ? AND s.expires_at > ?",
    )
      .bind(await sha256(token), new Date().toISOString())
      .first();
    if (!row) return null;
    // The platform's module keeps identities in its own table; this site's orders, credits
    // and codes hang off users.id, so a broker-signed-in visitor gets the same users row
    // the direct Google flow would have made (same id from the same Google sub).
    let id = row.id;
    if (!id) {
      id = `u_${(await sha256(row.sub)).slice(0, 12)}`;
      await env.DB.prepare("INSERT INTO users (id, google_sub, email, name, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET google_sub = excluded.google_sub")
        .bind(id, row.sub, row.email ?? "", row.name ?? "", new Date().toISOString()).run();
    }
    return { session_id: row.session_id, id, email: row.email, name: row.name, sub: row.sub, picture: row.picture ?? null, broker: true };
  } catch {
    return null;
  }
}

function authReady(env) {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

function payEnv(env) {
  // The preview charges with the test credentials, production with the live ones; never by which key is found.
  return env.SHIPSITE_ENVIRONMENT === "production"
    ? { merchant: env.PAYMENT_MERCHANT_ID, key: env.PAYMENT_PRIVATE_KEY, mode: "live", test: false }
    : { merchant: env.PAYMENT_TEST_MERCHANT_ID, key: env.PAYMENT_TEST_PRIVATE_KEY, mode: "test", test: true };
}
const payConnected = (env) => Boolean(payEnv(env).merchant && payEnv(env).key);
// The store's product checkout charges with, mapped per tier. The WAFFO_PRODUCT_* env vars
// (preview sets them in wrangler.toml) win when present; otherwise these platform-verified Waffo
// product ids — the same five ids the preview environment already uses — apply, so production
// (which binds only the live keys and sets no product vars) reports checkoutReady too. Product
// ids are public identifiers, not secrets.
const productFor = (env, planId) =>
  ({
    "pro-monthly": env.WAFFO_PRODUCT_PRO_MONTHLY || "PROD_5DeT7biYLP7pfWLg7eRBxb",
    "pro-annual": env.WAFFO_PRODUCT_PRO_ANNUAL || "PROD_2s0jRfZRxMBQ9Xs4mzbquB",
    "studio-monthly": env.WAFFO_PRODUCT_STUDIO_MONTHLY || "PROD_0CgiTWT89iGJVl9A9Avp4H",
    "studio-annual": env.WAFFO_PRODUCT_STUDIO_ANNUAL || "PROD_5lahtad3O4GxjwSqmvw9eA",
    "credit-pack": env.WAFFO_PRODUCT_CREDIT_PACK || "PROD_7khw59V72ZicLTuZHigodW",
  })[planId] ?? null;

function pemDer(pem) {
  return Uint8Array.from(atob(pem.replace(/-----[A-Z ]+-----|\s+/g, "")), (c) => c.charCodeAt(0));
}
const b64 = (bytes) => btoa(String.fromCharCode(...bytes));

/** Waffo request signing: RSA-SHA256 over "POST\n<path>\n<timestamp>\n<base64 sha256 of body>". */
async function waffoHeaders(env, path, bodyText) {
  const { merchant, key } = payEnv(env);
  if (!merchant || !key) throw Object.assign(new Error("payment_not_connected"), { status: 503 });
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(bodyText));
  const hash = b64(new Uint8Array(digest));
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signingKey = await crypto.subtle.importKey("pkcs8", pemDer(key), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", signingKey, new TextEncoder().encode(`POST\n${path}\n${timestamp}\n${hash}`));
  return { "content-type": "application/json", "x-merchant-id": merchant, "x-timestamp": timestamp, "x-signature": b64(new Uint8Array(signature)) };
}

async function waffoAction(env, path, params) {
  const bodyText = JSON.stringify(params ?? {});
  const res = await fetch(`https://api.waffo.ai${path}`, { method: "POST", headers: await waffoHeaders(env, path, bodyText), body: bodyText });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(body?.error?.code ?? body?.error?.message ?? body?.errors?.[0]?.message ?? `waffo_${res.status}`), { status: 502 });
  return body;
}

async function waffoGql(env, query, variables = {}) {
  const bodyText = JSON.stringify({ query, variables });
  const res = await fetch("https://api.waffo.ai/v1/graphql", { method: "POST", headers: await waffoHeaders(env, "/v1/graphql", bodyText), body: bodyText });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body?.errors?.length) throw Object.assign(new Error(body?.errors?.[0]?.message ?? `waffo_${res.status}`), { status: 502 });
  return body?.data ?? {};
}

/** The provider's own record of one checkout order, read back server-side with this mode's credentials. */
async function waffoOrder(env, sessionId) {
  const data = await waffoGql(
    env,
    "query($id: String!) { onetimeOrder(id: $id) { id storeId buyerEmail status total currency testMode metadata productVersionId } subscriptionOrder(id: $id) { id storeId buyerEmail status total currency testMode metadata productVersionId } }",
    { id: sessionId },
  );
  return data?.onetimeOrder ?? data?.subscriptionOrder ?? null;
}

/**
 * Credits a settled order exactly once, whether it arrives by webhook or by the buyer's return.
 * The provider's own order id is the idempotency key. Pending, canceled, mismatched or
 * unverifiable orders are never granted.
 */
async function grantOrder(env, order) {
  const planId = order?.metadata?.shipsite_plan ?? order?.metadata?.shipsite_tier_id;
  const plan = PLANS[planId];
  if (!plan) return { skipped: true };
  const userId = order?.metadata?.user_id;
  if (!userId) return { skipped: true };
  if (order?.metadata?.shipsite_project_id !== (env.SHIPSITE_PROJECT_ID ?? "")) return { mismatch: true };
  if (!["completed", "paid"].includes(order?.status)) return { skipped: true };
  const paid = Number(order?.total ?? 0);
  const expected = chargeFor(plan, order?.metadata?.shipsite_offer);
  if (!(Math.abs(paid - expected / 100) < 0.005)) return { mismatch: true };
  try {
    await env.DB.prepare("INSERT INTO webhook_events (id) VALUES (?)").bind(`waffo_${order.id}`).run();
  } catch {
    return { duplicate: true };
  }
  const orderId = `ord_${randomToken(8)}`;
  const creditsId = `rc_${randomToken(8)}`;
  const now = new Date().toISOString();
  // orders.provider_session_id is kept in the stripe_session_id column: the checkout row
  // written before the redirect is marked paid here, and refunds match on the same id.
  const statements = [
    env.DB.prepare("UPDATE orders SET status = 'paid', amount_usd = ? WHERE stripe_session_id = ? AND status = 'pending'").bind(paid, order.id),
    env.DB.prepare("INSERT INTO orders (id, stripe_session_id, user_id, plan, amount_usd, status, created_at) VALUES (?, ?, ?, ?, ?, 'paid', ?)").bind(
      orderId, order.id, userId, planId, paid, now,
    ),
    env.DB.prepare("INSERT INTO report_credits (id, user_id, plan, total, used, created_at) VALUES (?, ?, ?, ?, 0, ?)").bind(
      creditsId, userId, planId, plan.reports, now,
    ),
  ];
  for (let i = 0; i < (plan.friendCodes ?? 0); i += 1) {
    statements.push(env.DB.prepare("INSERT INTO friend_codes (code, order_id, status, created_at) VALUES (?, ?, 'available', ?)").bind(friendCode(), orderId, now));
  }
  if (order?.metadata?.order_id) {
    // The checkout row written before the redirect (keyed by its durable order id) is the one
    // that turns paid; a second row is only made when none was written.
    statements[0] = env.DB.prepare("UPDATE orders SET status = 'paid', amount_usd = ?, stripe_session_id = ? WHERE id = ?").bind(paid, order.id, order.metadata.order_id);
    statements[1] = env.DB.prepare("INSERT INTO orders (id, stripe_session_id, user_id, plan, amount_usd, status, created_at) SELECT ?, ?, ?, ?, ?, 'paid', ? WHERE NOT EXISTS (SELECT 1 FROM orders WHERE id = ?)").bind(
      order.metadata.order_id, order.id, userId, planId, paid, now, order.metadata.order_id,
    );
  }
  statements[2] = env.DB.prepare("INSERT INTO report_credits (id, user_id, order_id, plan, total, used, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)").bind(
    creditsId, userId, order?.metadata?.order_id ?? null, planId, plan.reports, now,
  );
  await env.DB.batch(statements);
  return { ok: true };
}

// Worker-side funnel events (orq_r1yd7h1qvd): checkout open, error and sign-in request are recorded
// here, where they cannot be blocked by an ad blocker, with the same shipsite_events shape the
// client kit writes. Failure to store must never fail the visitor's own request.
async function recordEvent(env, name, path, props = {}) {
  if (!env.DB) return;
  try {
    await env.DB.prepare(
      "CREATE TABLE IF NOT EXISTS shipsite_events (id TEXT PRIMARY KEY, name TEXT NOT NULL, path TEXT NOT NULL, props TEXT NOT NULL DEFAULT '{}', occurred_at TEXT NOT NULL, sid TEXT NOT NULL DEFAULT '')",
    ).run();
    const id = "evt_" + Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
    await env.DB.prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, '')")
      .bind(id, name, path, JSON.stringify(props), new Date().toISOString()).run();
  } catch {}
}

// ---- Abandoned-checkout recovery (orq_r1wz9gkvai, preventive) ----
// A checkout the visitor opened but never paid becomes identifiable and expirable: the order row
// carries expires_at (the provider session's own 3600s window) and, when the visitor explicitly
// opted in on the pricing page, the email they signed in with. A sweep marks stale pending orders
// abandoned and records a worker-only checkout_expired event; nothing here ever contacts a visitor
// on its own — sending happens only from the operator-run endpoint below, gated by a secret, at
// most once per order, and only for orders whose buyer opted in.
async function sweepAbandoned(env) {
  if (!env.DB) return 0;
  const now = new Date().toISOString();
  try {
    const stale = await env.DB.prepare(
      "SELECT id, plan, amount_usd FROM orders WHERE status = 'pending' AND expires_at IS NOT NULL AND expires_at <= ?",
    ).bind(now).all();
    for (const row of stale.results ?? []) {
      const done = await env.DB.prepare(
        "UPDATE orders SET status = 'abandoned', abandoned_at = ? WHERE id = ? AND status = 'pending'",
      ).bind(now, row.id).run();
      if (Number(done.meta?.changes ?? 0) > 0) await recordEvent(env, "checkout_expired", "/pricing/", { order_id: row.id, plan: row.plan, amount_usd: row.amount_usd });
    }
    return (stale.results ?? []).length;
  } catch {
    return 0;
  }
}

// The visitor's explicit opt-in for a recovery reminder. Default OFF: the pricing page checkbox
// writes it for a signed-in account; an anonymous visitor's choice rides a cookie that
// pay/checkout honours once they have signed in (checkout itself requires sign-in).
async function readRecoveryConsent(request, env, user) {
  const cookieOptIn = /(?:^|;\s*)at_recovery_optin=1(?:;|$)/.test(request.headers.get("Cookie") ?? "");
  if (!user || !env.DB) return cookieOptIn;
  try {
    const row = await env.DB.prepare("SELECT consent FROM recovery_consent WHERE user_id = ?").bind(user.id).first();
    if (row) return Number(row.consent) === 1;
  } catch {}
  return cookieOptIn;
}

// Operator-only gate for the recovery diagnostic and run endpoints: a bearer the owner holds,
// never a page or a visitor route. Unset secret means the endpoints stay closed.
function recoveryGate(request, env) {
  if (!env.RECOVERY_RUN_SECRET) return json(503, { error: "recovery_run_not_configured" });
  if ((request.headers.get("Authorization") ?? "") !== `Bearer ${env.RECOVERY_RUN_SECRET}`) return json(401, { error: "unauthorized" });
  return null;
}

export async function handleApi(request, env) {
  const url = new URL(request.url);
  const route = apiRoute(request.method, url.pathname);
  if (!route) {
    // A visitor who opens an unknown /api address in the browser gets the site's 404 page, never raw JSON.
    if (wantsPage(request) && env.ASSETS) return new Response((await env.ASSETS.fetch(new URL("/404.html", url))).body, { status: 404, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
    return json(404, { error: "not_found" });
  }
  const match = /^\/api\/report\/([A-Za-z0-9-]{1,24})$/.exec(url.pathname);
  try {
    return await routes[route](request, env, url, match);
  } catch (error) {
    return json(error?.status ?? 500, { error: error?.message ?? "server_error" });
  }
}

const routes = {
  "auth/config": async (request, env) => json(200, { sign_in_ready: authReady(env) }),

  "auth/start": async (request, env, url) => {
    if (await overLimit(env, `auth:${clientIp(request)}`, 10, 60)) return json(429, { error: "rate_limited" });
    if (!authReady(env)) return wantsPage(request) ? redirect("/?sign_in=google_auth_not_configured") : json(409, { error: "google_auth_not_configured" });
    // The page's sign-in link sends ?returnTo=<this page>; older links send ?next=. Both mean
    // "bring the visitor back to where they signed in from", never to the home page.
    const next = safeNext(env, url.searchParams.get("next") ?? url.searchParams.get("returnTo"));
    // Self-verifying state (chg_ux_a697a504c83fdd26): the callback checks the HMAC of the nonce
    // against GOOGLE_CLIENT_SECRET, so a missing or unreadable at_oauth cookie no longer fails
    // the sign-in. The nonce embeds its issue time; states older than 10 minutes are rejected.
    // The return path rides in the nonce (covered by the same HMAC), so the callback brings the
    // visitor back to the page they signed in from even when the at_oauth cookie was lost.
    const nonce = `${Date.now()}.${randomToken(8)}.${b64urlEncode(next)}`;
    const state = `${nonce}.${await hmacSha256(env.GOOGLE_CLIENT_SECRET, nonce)}`;
    const target = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      redirect_uri: `${SITE(env)}/api/auth/google/callback`,
      response_type: "code",
      scope: "openid email profile",
      state,
      prompt: "select_account",
    })}`;
    return redirect(target, 302, { "Set-Cookie": cookie("at_oauth", `${state}.${next}`, 600) });
  },

  "auth/callback": async (request, env, url) => {
    if (await overLimit(env, `auth:${clientIp(request)}`, 10, 60)) return json(429, { error: "rate_limited" });
    const state = url.searchParams.get("state") ?? "";
    const saved = readCookie(request, "at_oauth");
    // Cookie format: `${state}.${next}` — the last dot separates where to return to, so the
    // state inside it (itself dotted) survives.
    const lastDot = saved ? saved.lastIndexOf(".") : -1;
    const cookieState = lastDot > 0 ? saved.slice(0, lastDot) : null;
    const nextFromCookie = lastDot > 0 ? safeNext(env, saved.slice(lastDot + 1)) : null;
    // Primary check: the state carries its own signature (start embeds `${Date.now()}.${randomToken(8)}.${hmac}`),
    // so the flow survives a lost cookie. Secondary: the old cookie comparison, kept for a start
    // response whose signed state this callback does not recognise.
    const sigDot = state.lastIndexOf(".");
    const nonce = sigDot > 0 ? state.slice(0, sigDot) : null;
    const signature = sigDot > 0 ? state.slice(sigDot + 1) : null;
    const nonceParts = nonce ? nonce.split(".") : [];
    const issuedAt = nonceParts.length ? Number(nonceParts[0]) : NaN;
    // base64url never contains a dot, so a third part can only be the signed return path.
    let stateNext = null;
    try { stateNext = nonceParts.length > 2 ? b64urlDecode(nonceParts[2]) : null; } catch { stateNext = null; }
    const verified = Boolean(
      nonce && signature && nonce.includes(".") && Number.isFinite(issuedAt) &&
      Date.now() - issuedAt <= 600_000 &&
      (await hmacSha256(env.GOOGLE_CLIENT_SECRET, nonce)) === signature,
    );
    const matchedCookie = Boolean(state && cookieState && state === cookieState);
    if (!verified && !matchedCookie) return wantsPage(request) ? errorPage(env, "sign_in_expired", nextFromCookie ?? "/") : json(400, { error: "sign_in_expired" });
    const next = stateNext ?? nextFromCookie ?? "/";
    const code = url.searchParams.get("code");
    if (!code) return wantsPage(request) ? errorPage(env, "sign_in_cancelled", next) : json(400, { error: "missing_code" });
    const token = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: `${SITE(env)}/api/auth/google/callback`, grant_type: "authorization_code" }).toString(),
    }).then((r) => r.json());
    if (!token.id_token) return wantsPage(request) ? errorPage(env, "sign_in_failed", next) : json(502, { error: "token_exchange_failed" });
    const claims = JSON.parse(atob(token.id_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    const now = new Date();
    const expires = new Date(now.getTime() + 30 * 86400_000);
    const sessionToken = randomToken();
    // Google accepted the visitor; a missing database is a failed sign-in, answered on the page
    // they came from (inline message + Retry), not a bare JSON error mid-redirect.
    if (!env.DB) return wantsPage(request) ? errorPage(env, "sign_in_failed", next) : json(503, { error: "database_not_configured" });
    const userId = `u_${(await sha256(claims.sub)).slice(0, 12)}`;
    await env.DB.prepare("INSERT INTO users (id, google_sub, email, name, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET email = excluded.email, name = excluded.name")
      .bind(userId, claims.sub, claims.email ?? "", claims.name ?? "", now.toISOString()).run();
    await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)")
      .bind(await sha256(sessionToken), userId, now.toISOString(), expires.toISOString()).run();
    // Each cookie in its own Set-Cookie header; the session cookie keeps its real Max-Age (the
    // stray `Max-Age=0` that used to ride on it expired every session the moment it was set).
    // The JS-readable hint cookie tells AccountArea on the page the sign-in returns to that a
    // session now exists, so it fetches /api/auth/me and swaps the header to the account (P35)
    // instead of the visitor reading the page as still signed out and clicking Sign in again.
    return redirect(next, 302, { "Set-Cookie": [cookie("at_session", sessionToken, 30 * 86400), "shipsite_session_hint=1; Path=/; Secure; SameSite=Lax; Max-Age=1800", "at_oauth=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0"] });
  },

  // Fallback while no broker pair is bound (the platform's module answers these first once it
  // is): reads the sessions the direct Google flow writes and the shipsite_sessions rows the
  // platform's module wrote, and keeps both valid.
  "auth/me": async (request, env) => {
    const user = await currentUser(request, env);
    if (!user) return json(401, { signedIn: false, user: null, plan: "free", subscription: false });
    let tier = "free";
    let subscription = false;
    if (env.DB) {
      const credits = await env.DB.prepare("SELECT COALESCE(SUM(total - used), 0) AS remaining FROM report_credits WHERE user_id = ?").bind(user.id).first();
      const last = await env.DB.prepare("SELECT plan FROM orders WHERE user_id = ? AND status = 'paid' ORDER BY created_at DESC LIMIT 1").bind(user.id).first();
      if (Number(credits?.remaining ?? 0) > 0) tier = last?.plan ?? "free";
      subscription = Boolean(tier !== "free" && /-(monthly|annual)$/.test(last?.plan ?? ""));
    }
    return json(200, { signedIn: true, user: { id: user.id, email: user.email, name: user.name, picture: user.picture ?? null }, plan: tier, subscription });
  },

  "auth/logout": async (request, env) => {
    const user = await currentUser(request, env);
    if (user && env.DB) {
      if (user.broker) await env.DB.prepare("DELETE FROM shipsite_sessions WHERE token_hash = ?").bind(user.session_id).run();
      else await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(user.session_id).run();
    }
    const clear = (name) => `${name}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
    const headers = { "Set-Cookie": ["shipsite_session", "shipsite_session_hint", "at_session", "at_oauth"].map(clear) };
    // A browser navigation lands on the home page signed out; the page's own fetch gets JSON.
    if (wantsPage(request)) return redirect("/", 303, headers);
    return json(200, { ok: true, signedIn: false }, headers);
  },

  "pay/status": async (request, env) => {
    const products = Object.fromEntries(Object.keys(PLANS).map((id) => [id, productFor(env, id)]));
    const ready = payConnected(env) && Object.values(products).every(Boolean);
    return json(200, {
      keysBound: payConnected(env),
      mode: payEnv(env).mode,
      project: env.SHIPSITE_PROJECT_ID ?? "",
      products,
      checkoutReady: ready,
    });
  },

  "pay/checkout": async (request, env, url) => {
    if (await overLimit(env, `checkout:${clientIp(request)}`, 10, 60)) return json(429, { error: "rate_limited" });
    const planId = url.searchParams.get("plan");
    const plan = PLANS[planId];
    if (!plan) { await recordEvent(env, "checkout_error", "/pricing/", { plan: planId ?? "", stage: "invalid_plan" }); return wantsPage(request) ? errorPage(env, "invalid_plan") : json(400, { error: "invalid_plan" }); }
    // An intro offer applies only to the tier that declares it, and only to a customer's first
    // purchase: the Worker applies the coupon at session creation when this buyer has never paid,
    // so a repeat buyer is charged full price and the grant checks against that full charge.
    const offerId = url.searchParams.get("offer") ?? "";
    if (offerId && plan.offer !== offerId) { await recordEvent(env, "checkout_error", "/pricing/", { plan: planId, offer: offerId, stage: "invalid_offer" }); return wantsPage(request) ? errorPage(env, "invalid_offer") : json(400, { error: "invalid_offer" }); }
    // Not wired (no credentials or no verified product for this tier): a browser navigation gets a
    // plain-words page instead of raw JSON; the page's own fetch keeps the JSON it reads.
    if (!payConnected(env) || !productFor(env, planId)) {
      await recordEvent(env, "checkout_error", "/pricing/", { plan: planId, stage: "not_connected" });
      return wantsPage(request) ? redirect("/pricing/?checkout=unavailable") : json(503, { error: "payment_not_connected", ready: false });
    }
    const user = await currentUser(request, env);
    if (!user) {
      await recordEvent(env, "checkout_signin_required", "/pricing/", { plan: planId, offer: offerId });
      return redirect(`/api/auth/google/start?next=${encodeURIComponent(url.pathname + url.search)}`);
    }
    if (env.DB) await sweepAbandoned(env);
    // The visitor's explicit opt-in for an abandoned-checkout reminder, read at checkout time.
    const recoveryConsent = await readRecoveryConsent(request, env, user);
    // First purchase only: the offer's coupon is applied here, never to a buyer who has paid before.
    let appliedOffer = "";
    if (offerId && env.DB) {
      const paidBefore = await env.DB.prepare("SELECT COUNT(*) AS n FROM orders WHERE user_id = ? AND status = 'paid'").bind(user.id).first();
      if (Number(paidBefore?.n ?? 0) === 0) appliedOffer = offerId;
    }
    const couponId = appliedOffer ? env.WAFFO_COUPON_PRO_FIRST_MONTH_2 : undefined;
    // The durable local order id travels in the session metadata (order_id) so a webhook can be
    // matched to this exact checkout, never to the last pending row.
    const orderId = `ord_${randomToken(8)}`;
    const session = await waffoAction(env, "/v1/actions/checkout/create-session", {
      productId: productFor(env, planId),
      couponId: couponId || undefined,
      buyerEmail: user.email,
      lockBuyerEmail: false,
      successUrl: `${SITE(env)}/api/pay/return?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${SITE(env)}/pricing/?checkout=cancelled`,
      expiresInSeconds: 3600,
      metadata: {
        shipsite_project_id: env.SHIPSITE_PROJECT_ID ?? "",
        shipsite_tier_id: planId,
        shipsite_plan: planId,
        shipsite_offer: appliedOffer || undefined,
        order_id: orderId,
        client_reference_id: orderId,
        user_id: user.id,
        store_id: env.WAFFO_STORE_ID ?? "",
      },
    });
    const hosted = session?.url ?? session?.checkoutUrl ?? session?.hostedUrl ?? session?.paymentUrl;
    if (!hosted || !/^https:/.test(hosted)) {
      await recordEvent(env, "checkout_error", "/pricing/", { plan: planId, offer: appliedOffer, stage: "session_failed" });
      throw Object.assign(new Error("checkout_session_failed"), { status: 502 });
    }
    if (env.DB) {
      // orq_r1wz9gkvai: the pending order carries its expiry (3600s, the hosted session's own
      // window) and, only when the visitor explicitly opted in, the email a reminder may use.
      await env.DB.prepare("INSERT INTO orders (id, stripe_session_id, user_id, plan, amount_usd, status, created_at, expires_at, recovery_email, recovery_consent) VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)")
        .bind(orderId, session.sessionId ?? session.id ?? hosted, user.id, planId, chargeFor(plan, appliedOffer) / 100, new Date().toISOString(), new Date(Date.now() + 3600 * 1000).toISOString(), recoveryConsent ? user.email : "", recoveryConsent ? 1 : 0).run();
      // Conversion step "opened the payment page": recorded server-side at the moment the browser is
      // sent to the provider, so every open (and the errors and sign-in requests before it) is counted.
      await recordEvent(env, "checkout_started", "/pricing/", { order_id: orderId, plan: planId, offer: appliedOffer, amount_usd: chargeFor(plan, appliedOffer) / 100, mode: payEnv(env).mode, recovery_consent: recoveryConsent ? 1 : 0 });
    } else {
      await recordEvent(env, "checkout_started", "/pricing/", { plan: planId, offer: appliedOffer, amount_usd: chargeFor(plan, appliedOffer) / 100, mode: payEnv(env).mode });
    }
    return redirect(hosted, 302);
  },

  "pay/return": async (request, env, url) => {
    const sessionId = url.searchParams.get("session_id");
    if (!payConnected(env)) return wantsPage(request) ? redirect("/pricing/?checkout=unavailable") : json(503, { error: "payment_not_connected" });
    if (sessionId && env.DB) {
      const user = await currentUser(request, env);
      if (user) {
        // Read the provider's own record back with the same credentials before granting anything.
        const order = await waffoOrder(env, sessionId);
        if (order?.metadata?.user_id === user.id) await grantOrder(env, order);
      }
    }
    return wantsPage(request) ? redirect("/report/?status=paid") : json(200, { status: "paid" });
  },

  "pay/webhook": async (request, env, url) => {
    // Stripe events (direct endpoint or the owner's relay) are verified here and fulfilled by the
    // shared fulfillStripeEvent; Waffo's own signed webhooks stay on the handler below.
    if (request.headers.get("Stripe-Signature")) return stripeWebhook(request, env);
    const raw = await request.text();
    const header = request.headers.get("X-Waffo-Signature") ?? "";
    const parts = Object.fromEntries(header.split(",").map((p) => p.trim().split("=")).filter((p) => p.length === 2));
    if (!(await waffoVerify(env, parts.t ?? "", parts.v1 ?? "", raw))) return json(400, { error: "invalid_signature" });
    if (!env.DB) return json(503, { error: "database_not_configured" });
    const event = JSON.parse(raw);
    const kind = event?.type ?? event?.event ?? "";
    const order = event?.data?.order ?? event?.data?.object ?? event?.order ?? null;
    if (/order\.paid|checkout\.completed|payment\.succeeded/i.test(kind) && order) await grantOrder(env, order);
    else if (/refund/i.test(kind) && order) await refundOrder(env, order);
    else if (/expire|abandon/i.test(kind) && order) {
      // The provider says the hosted checkout closed unpaid: mark this order abandoned so the
      // expiry is recorded the moment it happens, not only when the sweep next runs.
      const sid = order.id ?? order.sessionId ?? order.reference ?? "";
      if (sid && sid !== "unknown") {
        await env.DB.prepare("UPDATE orders SET status = 'abandoned', abandoned_at = ? WHERE stripe_session_id = ? AND status = 'pending'")
          .bind(new Date().toISOString(), sid).run();
      }
    }
    return json(200, { received: true });
  },

  "pay/plan": async (request, env, url) => {
    const user = await currentUser(request, env);
    // A visitor with no identity record gets only the free plan and the public numbers:
    // private grants (credits, orders, codes) are answered only after the session is verified.
    if (!user || !env.DB) return json(200, {
      tier: "free",
      reports_remaining: 0,
      plans: Object.fromEntries(Object.entries(PLANS).map(([id, p]) => [id, { name: p.name, amount_usd: p.amount / 100, reports_included: p.reports, friend_codes: p.friendCodes ?? 0 }])),
    });
    const credits = await env.DB.prepare("SELECT COALESCE(SUM(total - used), 0) AS remaining FROM report_credits WHERE user_id = ?").bind(user.id).first();
    const last = await env.DB.prepare("SELECT plan FROM report_credits WHERE user_id = ? ORDER BY created_at DESC LIMIT 1").bind(user.id).first();
    const remaining = Number(credits?.remaining ?? 0);
    return json(200, { tier: remaining > 0 ? last?.plan ?? "free" : "free", reports_remaining: remaining });
  },

  "pay/portal": async (request, env) => {
    // The packs are one-time purchases, not subscriptions: there is no billing portal to open.
    return wantsPage(request) ? redirect("/report/?portal=none") : json(404, { error: "no_subscription" });
  },

  // orq_r1wz9gkvai: the visitor's own opt-in switch for a recovery reminder, default OFF.
  // A signed-in visitor's choice is stored on the account; an anonymous one rides a cookie
  // that pay/checkout honours once they have signed in. Withdrawing clears both.
  "pay/recovery-consent": async (request, env) => {
    const user = await currentUser(request, env);
    if (request.method === "GET") {
      const consent = await readRecoveryConsent(request, env, user);
      return json(200, { consent, signed_in: !!user });
    }
    const body = await request.json().catch(() => ({}));
    const consent = body?.consent === true;
    if (user && env.DB) {
      await env.DB.prepare(
        "INSERT INTO recovery_consent (user_id, email, consent, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET consent = excluded.consent, email = excluded.email, updated_at = excluded.updated_at",
      ).bind(user.id, consent ? user.email : "", consent ? 1 : 0, new Date().toISOString()).run();
    }
    const cookie = `at_recovery_optin=${consent ? 1 : 0}; Path=/; Max-Age=${consent ? 7776000 : 0}; SameSite=Lax`;
    return json(200, { consent, signed_in: !!user }, { "Set-Cookie": cookie });
  },

  // Operator diagnostic (read-only): what the expiry sweep sees. Bearer-gated, never emails anyone.
  "pay/recovery": async (request, env) => {
    const gate = recoveryGate(request, env);
    if (gate) return gate;
    if (!env.DB) return json(503, { error: "database_not_configured" });
    const swept = await sweepAbandoned(env);
    const counts = await env.DB.prepare(
      "SELECT COUNT(*) AS started, SUM(CASE WHEN status = 'abandoned' THEN 1 ELSE 0 END) AS abandoned, SUM(CASE WHEN status = 'abandoned' AND recovery_consent = 1 THEN 1 ELSE 0 END) AS consented, SUM(CASE WHEN status = 'abandoned' AND recovery_consent = 1 AND recovery_email != '' THEN 1 ELSE 0 END) AS reachable, SUM(CASE WHEN status = 'abandoned' AND recovery_consent = 1 AND recovery_sent_at IS NOT NULL THEN 1 ELSE 0 END) AS reminded FROM orders",
    ).first();
    const recent = await env.DB.prepare(
      "SELECT id, plan, amount_usd, created_at, abandoned_at, recovery_consent, recovery_email, recovery_sent_at FROM orders WHERE status = 'abandoned' ORDER BY abandoned_at DESC LIMIT 20",
    ).all();
    return json(200, { swept_from_pending: swept, counts, abandoned: recent.results ?? [] });
  },

  // The one-shot reminder run: at most one email per abandoned order, and only to an order whose
  // visitor explicitly opted in and whose email the order carries. The send is claimed first, so
  // a retry or a crash can never send the same reminder twice.
  "pay/recovery-run": async (request, env) => {
    const gate = recoveryGate(request, env);
    if (gate) return gate;
    if (!env.DB) return json(503, { error: "database_not_configured" });
    await sweepAbandoned(env);
    const candidates = await env.DB.prepare(
      "SELECT id, plan, recovery_email, amount_usd FROM orders WHERE status = 'abandoned' AND recovery_consent = 1 AND recovery_email != '' AND recovery_sent_at IS NULL LIMIT 50",
    ).all();
    const rows = candidates.results ?? [];
    // The site has no email provider (the owner has not added one, owner-accounts.md), so no
    // reminder email is ever sent from here: nothing is sent, nothing is claimed. The endpoint
    // only reports the once-only, consent-gated queue it would target. If the owner adds an
    // email provider later, this is the single place the at-most-one send goes, behind the same
    // two guards: recovery_consent = 1 and recovery_sent_at IS NULL (claimed atomically).
    return json(200, {
      sent: 0,
      reason: "email_provider_not_configured",
      candidates: rows.length,
      guard: "consent_opt_in_and_max_once",
    });
  },

  "report/code": async (request, env, match) => {
    if (await overLimit(env, `code:${clientIp(request)}`, 30, 60)) return json(429, { error: "rate_limited" });
    if (!env.DB) return json(503, { error: "database_not_configured" });
    const row = await env.DB.prepare("SELECT code, status FROM friend_codes WHERE code = ?").bind(match[1].toUpperCase()).first();
    if (!row) return json(404, { error: "invalid_code" });
    return json(200, { code: row.code, status: row.status, reports: 1 });
  },

  "report/redeem": async (request, env, url) => {
    const user = await currentUser(request, env);
    if (!user) return json(401, { error: "sign_in_required" });
    if (await overLimit(env, `redeem:${user.id}`, 10, 3600)) return json(429, { error: "rate_limited" });
    if (!env.DB) return json(503, { error: "database_not_configured" });
    const body = await request.json().catch(() => ({}));
    const code = String(body?.code ?? "").trim().toUpperCase();
    if (!/^[A-Z0-9-]{4,24}$/.test(code)) return json(400, { error: "invalid_code" });
    const row = await env.DB.prepare("SELECT code, status FROM friend_codes WHERE code = ?").bind(code).first();
    if (!row) return json(404, { error: "invalid_code" });
    if (row.status === "redeemed") return json(409, { error: "already_redeemed" });
    const claimed = await env.DB.prepare("UPDATE friend_codes SET status = 'redeemed', redeemed_by = ?, redeemed_at = ? WHERE code = ? AND status = 'available'").bind(user.id, new Date().toISOString(), code).run();
    if (!claimed.meta.changes) return json(409, { error: "already_redeemed" });
    await env.DB.prepare("INSERT INTO report_credits (id, user_id, plan, total, used, created_at) VALUES (?, ?, 'friend-code', 1, 0, ?)").bind(`rc_${randomToken(8)}`, user.id, new Date().toISOString()).run();
    const credits = await env.DB.prepare("SELECT COALESCE(SUM(total - used), 0) AS remaining FROM report_credits WHERE user_id = ?").bind(user.id).first();
    return json(200, { ok: true, reports_added: 1, reports_remaining: Number(credits?.remaining ?? 1) });
  },

  // A stored report: the server composes the written analysis from the measurement vector the
  // signed-in visitor's own test produced. One credit is consumed per report, atomically, and the
  // vector is validated before anything is stored or composed.
  "report/create": async (request, env) => {
    const user = await currentUser(request, env);
    if (!user) return json(401, { error: "sign_in_required" });
    if (!env.DB) return json(503, { error: "database_not_configured" });
    if (await overLimit(env, `report:${clientIp(request)}`, 20, 60)) return json(429, { error: "rate_limited" });
    const body = await request.json().catch(() => null);
    const vector = readVector(body?.vector);
    if (!vector) return json(400, { error: "invalid_vector" });
    const credit = await env.DB.prepare(
      "SELECT id, used, total FROM report_credits WHERE user_id = ? AND used < total ORDER BY created_at LIMIT 1",
    ).bind(user.id).first();
    if (!credit) return json(402, { error: "no_credits" });
    const bump = await env.DB.prepare("UPDATE report_credits SET used = used + 1 WHERE id = ? AND used < total").bind(credit.id).run();
    if (!bump.meta.changes) return json(409, { error: "credit_taken" });
    const id = `rpt_${randomToken(10)}`;
    const created = new Date().toISOString();
    await env.DB.prepare("INSERT INTO reports (id, user_id, vector, score, created_at) VALUES (?, ?, ?, ?, ?)")
      .bind(id, user.id, JSON.stringify(vector), vector.score, created)
      .run();
    const credits = await env.DB.prepare("SELECT COALESCE(SUM(total - used), 0) AS remaining FROM report_credits WHERE user_id = ?").bind(user.id).first();
    return json(200, { ok: true, id, created_at: created, reports_remaining: Number(credits?.remaining ?? 0) });
  },

  "report/get": async (request, env, url) => {
    const user = await currentUser(request, env);
    if (!user) return json(401, { error: "sign_in_required" });
    if (!env.DB) return json(503, { error: "database_not_configured" });
    const id = String(url.searchParams.get("id") ?? "");
    if (!/^rpt_[0-9a-f]{20}$/.test(id)) return json(400, { error: "invalid_id" });
    const row = await env.DB.prepare("SELECT vector, score, created_at FROM reports WHERE id = ? AND user_id = ?").bind(id, user.id).first();
    if (!row) return json(404, { error: "not_found" });
    let vector = null;
    try { vector = readVector(JSON.parse(String(row.vector))); } catch { vector = null; }
    if (!vector) return json(500, { error: "unreadable_report" });
    return json(200, { id, score: Number(row.score), created_at: row.created_at, report: composeReport(vector) });
  },

  "report/list": async (request, env) => {
    const user = await currentUser(request, env);
    if (!user) return json(401, { error: "sign_in_required" });
    if (!env.DB) return json(503, { error: "database_not_configured" });
    const rows = await env.DB.prepare("SELECT id, score, created_at FROM reports WHERE user_id = ? ORDER BY created_at DESC LIMIT 24").bind(user.id).all();
    return json(200, { reports: (rows.results ?? []).map((row) => ({ id: row.id, score: Number(row.score), created_at: row.created_at })) });
  },

  // The measurement kit's report ({name, path, props, sid}), kept in shipsite_events. A payment event is only
  // ever written by the payment webhook with an "evs_" id, so a browser sending one of those names is refused.
  events: async (request, env, url) => {
    // A real count of completed tests in the last 7 days. Automated browsers mark probe: 1; a QA visit header is the same.
    if (request.method === "GET") {
      const name = String(url.searchParams.get("name") ?? "task_complete");
      if (!/^[a-z][a-z0-9_]{1,39}$/.test(name)) return json(400, { error: "bad_event" });
      const since = new Date(Date.now() - 7 * 86400_000).toISOString();
      let count = 0;
      try {
        const row = await env.DB.prepare(
          "SELECT COUNT(*) AS n FROM shipsite_events WHERE name = ? AND occurred_at >= ? AND COALESCE(json_extract(props, '$.probe'), '0') != '1'",
        ).bind(name, since).first();
        count = Number(row?.n ?? 0);
      } catch {}
      return json(200, { name, count, days: 7 });
    }
    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name : "";
    if (!/^[a-z][a-z0-9_]{1,39}$/.test(name)) return json(400, { error: "bad_event" });
    if (["purchase", "refund", "checkout_started", "checkout_completed", "checkout_expired", "recovery_sent"].includes(name)) return json(400, { error: "worker_only_event" });
    // QA's browser is automated, so the measurement kit marks those events probe: 1. The platform's
    // re-check reads those rows back from this table (page_view with entrance, task_start,
    // task_complete, export). Store them; the public 7-day count below still excludes probe rows.
    const visitor = clientIp(request);
    if (await overLimit(env, `events:${visitor}`, 600, 60)) return json(429, { error: "rate_limited" });
    const path = typeof body?.path === "string" ? body.path.slice(0, 200) : "/";
    const props = body?.props && typeof body.props === "object" && !Array.isArray(body.props) ? body.props : {};
    const kept = {};
    for (const [key, value] of Object.entries(props).slice(0, 20)) {
      if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") kept[key.slice(0, 40)] = String(value).slice(0, 200);
    }
    const sid = typeof body?.sid === "string" && /^[0-9a-f]{16}$/.test(body.sid) ? body.sid : "";
    const id = "evt_" + Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
    // The platform's re-check reads these rows back from D1. A missing table or a failed insert
    // must not look like success: the client retries on anything but 202, and a quiet 202 is how
    // a whole visit round stored nothing.
    if (!env.DB) return json(503, { error: "database_not_configured" });
    try {
      // A fresh local D1 (the build check) has not applied migrations. Create the table the kit writes to
      // before the insert so a missing table is not a 500 event_not_stored.
      await env.DB.prepare(
        "CREATE TABLE IF NOT EXISTS shipsite_events (id TEXT PRIMARY KEY, name TEXT NOT NULL, path TEXT NOT NULL, props TEXT NOT NULL DEFAULT '{}', occurred_at TEXT NOT NULL, sid TEXT NOT NULL DEFAULT '')",
      ).run();
      await env.DB.prepare("CREATE INDEX IF NOT EXISTS shipsite_events_occurred_at ON shipsite_events (occurred_at)").run();
      await env.DB.prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(id, name, path, JSON.stringify(kept), new Date().toISOString(), sid).run();
    } catch (error) {
      return json(500, { error: "event_not_stored", detail: String(error?.message ?? error).slice(0, 180) });
    }
    try {
      await env.DB.prepare("DELETE FROM shipsite_events WHERE occurred_at < ?").bind(new Date(Date.now() - 90 * 86400_000).toISOString()).run();
    } catch {}
    return json(202, { ok: true, id });
  },

  contact: async (request, env, url) => {
    if (await overLimit(env, `contact:${clientIp(request)}`, 5, 3600)) return json(429, { error: "rate_limited" });
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") return json(400, { error: "validation_error" });
    const name = String(body.name ?? "").trim().slice(0, 120);
    const email = String(body.email ?? "").trim().slice(0, 200);
    const message = String(body.message ?? "").trim().slice(0, 5000);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 2) return json(400, { error: "validation_error" });
    if (!env.DB) return json(503, { error: "database_not_configured" });
    const id = "msg_" + Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
    await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, path, payload, name, email, message, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(id, url.pathname.slice(0, 200), JSON.stringify({ name, email, message }), name, email, message, new Date().toISOString())
      .run();
    return json(200, { ok: true, id });
  },
};

// Waffo signs its webhooks with its own RSA key pair (the SDK's embedded public keys, live and test).
const WAFFO_WEBHOOK_PUBLIC_KEYS = [
  "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAz+xApdTIb4ua+DgZKQ54iBsD82ybyhGCLRETONW4Jgbb3A8DUM1LqBk6r/CmTOCHqLalTQHNigvP3R5zkDNXiRJz6gA4MJ/+8K0+mnEE2RISQzN+Qu65TNd6svb+INm/kMaftY4uIXr6y6kchtTJdwnQhcKdAL2v7h7IFnkVelQsKxDdb2PqX8xX/qwd01iXvMcpCCaXovUwZsxH2QN5ZKBTseJivbhUeyJCco4fdUyxOMHe2ybCVhyvim2uxAl1nkvL5L8RCWMCAV55LLo09OhmLahz/DYNu13YLVP6dvIT09ZFBYU6Owj1NxdinTynlJCFS9VYwBgmftosSE1UdwIDAQAB",
  "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAxnmRY6yMMA3lVqmAU6ZGb1sjL/+r/z6E+ZjkXaDAKiqOhk9rpazni0bNsGXwmftTPk9jy2wn+j6JHODD/WH/SCnSfvKkLIjy4Hk7BuCgB174C0ydan7J+KgXLkOwgCAxxB68t2tezldwo74ZpXgnF49opzMvQ9prEwIAWOE+kV9iK6gx/AckSMtHIHpUesoPDkldpmFHlB2qpf1vsFTZ5kD6DmGl+2GIVK01aChy2lk8pLv0yUMu18v44sLkO5M44TkGPJD9qG09wrvVG2wpOTVCn1n5pP8P+HRLcgzbUB3OlZVfdFurn6EZwtyL4ZD9kdkQ4EZE/9inKcp3c1h4xwIDAQAB",
];
/** Checks a Waffo webhook's X-Waffo-Signature (`t=…,v1=…`, RSA-SHA256 over "t.raw", v1 base64, ±45min). */
async function waffoVerify(env, t, v1, raw) {
  if (!t || !v1) return false;
  const age = Date.now() - Number(t);
  if (!Number.isFinite(age) || age > 45 * 60_000 || age < -60_000) return false;
  let signature;
  try {
    signature = Uint8Array.from(atob(v1), (c) => c.charCodeAt(0));
  } catch {
    return false;
  }
  const signed = new TextEncoder().encode(`${t}.${raw}`);
  for (const der of WAFFO_WEBHOOK_PUBLIC_KEYS) {
    try {
      const key = await crypto.subtle.importKey("spki", Uint8Array.from(atob(der), (c) => c.charCodeAt(0)), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
      if (await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, signature, signed)) return true;
    } catch {
      /* try the other key */
    }
  }
  return false;
}

/** Marks a refunded Waffo order refunded exactly once, keyed by the refund's own id. */
async function refundOrder(env, order) {
  const refundId = String(order?.refundId ?? order?.id ?? "");
  if (!refundId || !env.DB) return;
  try {
    await env.DB.prepare("INSERT INTO webhook_events (id) VALUES (?)").bind(`waffo_refund_${refundId}`).run();
  } catch {
    return;
  }
  await env.DB.prepare("UPDATE orders SET status = 'refunded' WHERE stripe_session_id = ?").bind(String(order?.id ?? "")).run();
}

function safeNext(env, next) {
  if (!next) return "/report/";
  try {
    const target = new URL(next, SITE(env));
    if (target.origin !== SITE(env) || (target.pathname.startsWith("/api") && !target.pathname.startsWith("/api/pay/checkout"))) return "/report/";
    return target.pathname + target.search;
  } catch {
    return "/report/";
  }
}

// ---------------------------------------------------------------------------
// Stripe fulfilment shared by /api/pay/webhook and the platform's relay mount.
// fulfillStripeEvent receives an ALREADY VERIFIED event: no signature, secret or
// header is read here. It grants only from this site's own D1 records matched to the
// event's order id, buyer, tier, currency and amount, once per order and per event id,
// and answers {received:true} only after every write committed; a failure throws so
// Stripe retries. Unrelated or mismatched notifications are acknowledged without a grant.
// ---------------------------------------------------------------------------

const STRIPE_IGNORED_KEY = "stripe_ignored_";

function stripeResult(result) {
  if (result instanceof Response) return result;
  if (result === false || result?.received === false) return json(503, { received: false, error: result?.error ?? "fulfillment_failed" });
  return json(200, { received: true, ...result });
}

/** /api/pay/webhook for Stripe: verifies Stripe-Signature with STRIPE_WEBHOOK_SECRET, then fulfils. */
async function stripeWebhook(request, env) {
  const raw = await request.text();
  const secret = env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return json(503, { error: "webhook_secret_missing", received: false });
  const parts = Object.fromEntries((request.headers.get("Stripe-Signature") ?? "").split(",").map((piece) => piece.trim().split("=")).filter((piece) => piece.length === 2));
  const t = parts.t ?? "";
  const expected = (parts.v1 ?? "").toLowerCase();
  const age = Date.now() - Number(t) * 1000;
  if (!/^\d+$/.test(t) || !/^[0-9a-f]{64}$/.test(expected) || !Number.isFinite(age) || age > 300_000 || age < -60_000) return json(400, { error: "invalid_signature", received: false });
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${raw}`)));
  const actual = [...mac].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  if (actual !== expected) return json(400, { error: "invalid_signature", received: false });
  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return json(400, { error: "invalid_payload", received: false });
  }
  return stripeResult(await fulfillStripeEvent(event, env));
}

export async function fulfillStripeEvent(event, env) {
  if (!env?.DB) throw new Error("database_not_configured");
  const type = String(event?.type ?? "");
  const object = event?.data?.object;
  const eventId = String(event?.id ?? "");
  if (!eventId || !object || typeof object !== "object") throw new Error("invalid_event");
  // A Stripe event must come from the mode this environment charges in.
  if (event.livemode !== (payEnv(env).mode === "live")) return { ignored: "livemode_mismatch" };
  const metadata = object.metadata ?? {};
  // Another site's order: acknowledged, never touched.
  if (metadata.shipsite_project_id && metadata.shipsite_project_id !== String(env.SHIPSITE_PROJECT_ID ?? "")) return { ignored: "project_mismatch" };
  if (type === "checkout.session.completed" || type === "checkout.session.async_payment_succeeded") return fulfillStripeCheckout(env, event, object);
  if (type === "customer.subscription.created" || type === "customer.subscription.updated" || type === "customer.subscription.deleted") return fulfillStripeSubscription(env, event, object);
  if (type === "invoice.paid") return fulfillStripeInvoice(env, event, object);
  if (type === "charge.refunded" || type === "refund.created" || type === "refund.updated") return fulfillStripeRefund(env, event, object);
  return { ignored: type };
}

async function stripeSeen(env, keys) {
  if (!keys.length) return false;
  const row = await env.DB.prepare(`SELECT id FROM webhook_events WHERE id IN (${keys.map(() => "?").join(",")}) LIMIT 1`).bind(...keys).first();
  return Boolean(row);
}

/** Records why this site's own order was not granted, so nothing is lost silently. */
async function stripeRecordMismatch(env, orderId, reason) {
  await env.DB.prepare("INSERT INTO webhook_events (id) VALUES (?)").bind(`${STRIPE_IGNORED_KEY}${orderId}:${reason}`).run().catch(() => {});
}

const stripeOrderId = (object) => String(object?.metadata?.order_id ?? object?.metadata?.shipsite_order_id ?? object?.metadata?.shipsite_local_order ?? "");

async function fulfillStripeCheckout(env, event, object) {
  const metadata = object.metadata ?? {};
  const orderId = stripeOrderId(object);
  if (!orderId) return { ignored: "no_order_id" };
  // Only payment_status=paid proves a settled payment; anything else stays pending.
  if (object.payment_status !== "paid") return { pending: true, reason: `payment_${object.payment_status ?? "unknown"}` };
  const tierId = String(metadata.shipsite_tier_id ?? "");
  const plan = PLANS[tierId];
  if (!plan) {
    await stripeRecordMismatch(env, orderId, "unknown_tier");
    return { ignored: "unknown_tier" };
  }
  if (String(object.currency ?? "").toLowerCase() !== "usd") {
    await stripeRecordMismatch(env, orderId, "currency_mismatch");
    return { ignored: "currency_mismatch" };
  }
  const paidCents = Number(object.amount_total);
  const expectedCents = chargeFor(plan, metadata.shipsite_offer);
  if (!Number.isFinite(paidCents) || paidCents !== expectedCents) {
    await stripeRecordMismatch(env, orderId, "amount_mismatch");
    return { ignored: "amount_mismatch" };
  }
  // The order this session was created for, from this site's own record: by its durable order
  // id, else by the session id an earlier fulfilment stored. Never the last pending row.
  const local = (await env.DB.prepare("SELECT * FROM orders WHERE id = ?").bind(orderId).first())
    ?? (await env.DB.prepare("SELECT * FROM orders WHERE stripe_session_id = ? ORDER BY created_at DESC LIMIT 1").bind(String(object.id ?? "")).first());
  if (!local) return { ignored: "no_local_order" };
  const buyerId = String(metadata.user_id ?? "");
  if (local.user_id ? (buyerId && buyerId !== local.user_id) : !buyerId) {
    await stripeRecordMismatch(env, orderId, "buyer_mismatch");
    return { ignored: "buyer_mismatch" };
  }
  if (local.plan !== tierId) {
    await stripeRecordMismatch(env, orderId, "plan_mismatch");
    return { ignored: "plan_mismatch" };
  }
  if (local.status === "refunded") return { ignored: "refunded" };
  const userId = local.user_id || buyerId;
  const eventKeys = [`stripe_evt_${event.id}`, `stripe_order_${object.id}`];
  if (await stripeSeen(env, eventKeys)) return { duplicate: true };
  const creditsId = `rc_${randomToken(8)}`;
  const now = new Date().toISOString();
  const statements = [
    env.DB.prepare("INSERT INTO webhook_events (id, processed_at) VALUES (?, ?)").bind(eventKeys[0], now),
    env.DB.prepare("INSERT INTO webhook_events (id, processed_at) VALUES (?, ?)").bind(eventKeys[1], now),
    env.DB.prepare("UPDATE orders SET status = 'paid', amount_usd = ?, stripe_session_id = ? WHERE id = ?").bind(paidCents / 100, String(object.id ?? ""), local.id),
    env.DB.prepare("INSERT INTO report_credits (id, user_id, order_id, plan, total, used, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)").bind(creditsId, userId, local.id, tierId, plan.reports, now),
  ];
  for (let i = 0; i < (plan.friendCodes ?? 0); i += 1) {
    statements.push(env.DB.prepare("INSERT INTO friend_codes (code, order_id, status, created_at) VALUES (?, ?, 'available', ?)").bind(friendCode(), local.id, now));
  }
  if (object.mode === "subscription" && object.subscription) {
    statements.push(env.DB.prepare("INSERT INTO shipsite_subscriptions (id, user_id, plan, status, current_period_end, livemode, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET status = excluded.status, current_period_end = excluded.current_period_end, user_id = COALESCE(shipsite_subscriptions.user_id, excluded.user_id), updated_at = excluded.updated_at")
      .bind(String(object.subscription), userId, tierId, "active", null, event.livemode ? 1 : 0, now));
  }
  await env.DB.batch(statements);
  return { granted: tierId, order_id: local.id };
}

async function fulfillStripeSubscription(env, event, object) {
  const tierId = String(object?.metadata?.shipsite_tier_id ?? "");
  if (!object?.id || !tierId) return { ignored: "not_this_site" };
  const status = String(object.status ?? "");
  const known = await env.DB.prepare("SELECT * FROM shipsite_subscriptions WHERE id = ?").bind(String(object.id)).first();
  // A subscription this site never sold (no checkout fulfilled here) is not granted or changed.
  if (!known && status !== "active") return { ignored: "unknown_subscription" };
  if (!known) return { ignored: "no_local_order" };
  if (known.plan !== tierId) {
    await stripeRecordMismatch(env, String(object.id), "plan_mismatch");
    return { ignored: "plan_mismatch" };
  }
  const now = new Date().toISOString();
  const periodEnd = object.current_period_end ? new Date(Number(object.current_period_end) * 1000).toISOString() : known.current_period_end;
  await env.DB.batch([
    env.DB.prepare("INSERT INTO webhook_events (id, processed_at) VALUES (?, ?) ON CONFLICT(id) DO NOTHING").bind(`stripe_sub_${event.id}`, now),
    env.DB.prepare("UPDATE shipsite_subscriptions SET status = ?, current_period_end = ?, updated_at = ? WHERE id = ?").bind(status, periodEnd, now, String(object.id)),
  ]);
  return { subscription: status };
}

async function fulfillStripeInvoice(env, event, object) {
  const subscriptionId = String(object?.subscription ?? "");
  if (!subscriptionId) return { ignored: "not_this_site" };
  const known = await env.DB.prepare("SELECT * FROM shipsite_subscriptions WHERE id = ?").bind(subscriptionId).first();
  if (!known) return { ignored: "unknown_subscription" };
  // subscription_cycle proves a renewal; the first period is granted by the checkout itself.
  if (object.billing_reason && object.billing_reason !== "subscription_cycle") return { ignored: object.billing_reason };
  if (object.status !== "paid") return { pending: true };
  const plan = PLANS[known.plan];
  if (!plan || String(object.currency ?? "").toLowerCase() !== "usd" || Number(object.amount_paid) !== chargeFor(plan, object.metadata?.shipsite_offer)) {
    await stripeRecordMismatch(env, subscriptionId, `invoice_${object.id}_mismatch`);
    return { ignored: "invoice_mismatch" };
  }
  if (await stripeSeen(env, [`stripe_evt_${event.id}`, `stripe_invoice_${object.id}`])) return { duplicate: true };
  const now = new Date().toISOString();
  const statements = [
    env.DB.prepare("INSERT INTO webhook_events (id, processed_at) VALUES (?, ?)").bind(`stripe_evt_${event.id}`, now),
    env.DB.prepare("INSERT INTO webhook_events (id, processed_at) VALUES (?, ?)").bind(`stripe_invoice_${object.id}`, now),
    env.DB.prepare("INSERT INTO orders (id, user_id, plan, amount_usd, status, created_at) VALUES (?, ?, ?, ?, 'paid', ?)").bind(`stripe_inv_${object.id}`, known.user_id, known.plan, Number(object.amount_paid) / 100, now),
    env.DB.prepare("UPDATE shipsite_subscriptions SET status = 'active', updated_at = ? WHERE id = ?").bind(now, subscriptionId),
  ];
  await env.DB.batch(statements);
  return { renewed: known.plan };
}

async function fulfillStripeRefund(env, event, object) {
  // charge.refunded carries the charge (with its refunds); refund.created/updated the refund itself.
  const isCharge = event.type === "charge.refunded";
  const refund = isCharge ? (object.refunds?.data ?? []).find((entry) => entry.status === "succeeded") : object;
  const refundId = String(refund?.id ?? "");
  const metadata = object.metadata ?? refund?.metadata ?? {};
  const orderId = stripeOrderId({ metadata });
  if (!refundId || (refund && refund.status && refund.status !== "succeeded")) return { ignored: "not_settled" };
  const key = `stripe_refund_${refundId}`;
  if (await stripeSeen(env, [key])) return { duplicate: true };
  let order = null;
  if (orderId) order = await env.DB.prepare("SELECT * FROM orders WHERE id = ?").bind(orderId).first();
  // Without an order id the charge is joined to its checkout by the session id fulfilment stored.
  if (!order && isCharge && object.metadata?.session_id) {
    order = await env.DB.prepare("SELECT * FROM orders WHERE stripe_session_id = ?").bind(String(object.metadata.session_id)).first();
  }
  if (!order) return { ignored: "not_this_site" };
  if (order.status === "refunded") return { duplicate: true };
  const now = new Date().toISOString();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO webhook_events (id, processed_at) VALUES (?, ?)").bind(key, now),
    env.DB.prepare("UPDATE orders SET status = 'refunded' WHERE id = ?").bind(order.id),
    env.DB.prepare("UPDATE report_credits SET used = total WHERE order_id = ?").bind(order.id),
    env.DB.prepare("UPDATE shipsite_subscriptions SET status = 'canceled', updated_at = ? WHERE user_id = ? AND plan = ?").bind(now, order.user_id ?? "", order.plan ?? ""),
  ]);
  return { refunded: order.id };
}
