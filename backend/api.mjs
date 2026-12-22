// Attractiveness Test: the site's own API. Sign-in (Google), payments (Waffo,
// one-time report packs), friend codes and the contact form. Nothing here ever
// sees a photo or a score: those stay on the visitor's device.
import { WaffoPancake, verifyWebhook } from "@waffo/pancake-ts";

const SITE = (env) => (env.NEXT_PUBLIC_SITE_URL ?? "http://localhost").replace(/\/$/, "");

const PLANS = {
  "deep-report": { amount: 799, reports: 1, name: "Deep Report" },
  "reports-3-pack": { amount: 1299, reports: 3, name: "3 Reports", friendCodes: 2 },
};

const json = (status, body, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers } });
const wantsPage = (request) => /\btext\/html\b/.test(request.headers.get("Accept") ?? "");
const redirect = (location, status = 302) => new Response(null, { status, headers: { Location: location, "Cache-Control": "no-store" } });
const errorPage = (env, message) => redirect(`/?error=${encodeURIComponent(message)}`);

export function apiRoute(method, pathname) {
  if (pathname === "/api/auth/config" && method === "GET") return "auth/config";
  if (pathname === "/api/auth/google/start" && method === "GET") return "auth/start";
  if (pathname === "/api/auth/google/callback" && method === "GET") return "auth/callback";
  if (pathname === "/api/auth/me" && method === "GET") return "auth/me";
  if (pathname === "/api/auth/logout" && method === "POST") return "auth/logout";
  if (pathname === "/api/pay/checkout" && method === "GET") return "pay/checkout";
  if (pathname === "/api/pay/return" && method === "GET") return "pay/return";
  if (pathname === "/api/pay/webhook" && method === "POST") return "pay/webhook";
  if (pathname === "/api/pay/plan" && method === "GET") return "pay/plan";
  if (pathname === "/api/_site/contact" && method === "POST") return "contact";
  if (pathname === "/api/_site/events" && (method === "POST" || method === "GET")) return "events";
  if (pathname === "/api/pay/status" && method === "GET") return "pay/status";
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
      "SELECT s.id AS session_id, u.id AS id, u.email, u.name, u.picture FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?",
    )
      .bind(await sha256(token), new Date().toISOString())
      .first();
    return user ?? null;
  } catch {
    return null;
  }
}

function authReady(env) {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

/** The Worker picks its Waffo keys by the environment it runs in, never by which key it finds. */
function waffoKeys(env) {
  const live = env.SHIPSITE_ENVIRONMENT === "production";
  return {
    merchantId: live ? env.PAYMENT_MERCHANT_ID : env.PAYMENT_TEST_MERCHANT_ID,
    privateKey: live ? env.PAYMENT_PRIVATE_KEY : env.PAYMENT_TEST_PRIVATE_KEY,
    mode: live ? "live" : "test",
  };
}

function waffo(env) {
  const { merchantId, privateKey, mode } = waffoKeys(env);
  if (!merchantId || !privateKey) throw Object.assign(new Error("payment_not_connected"), { status: 503 });
  return { client: new WaffoPancake({ merchantId, privateKey }), mode };
}

/** The id of this site's product a tier charges with, bound per tier in wrangler.toml. */
function productId(env, planId) {
  return env[`WAFFO_PRODUCT_${String(planId).toUpperCase().replace(/-/g, "_")}`] ?? null;
}

/**
 * Credits a paid order exactly once. The same atomic grant serves the signed
 * webhook and the checkout return, keyed by store, mode and order, so a retry
 * or a duplicate callback can never credit twice.
 */
async function fulfill(env, orderId, planId, chargedUsd) {
  const plan = PLANS[planId];
  if (!plan || !env.DB) return { skipped: true };
  const row = await env.DB.prepare("SELECT id, user_id, plan, amount_usd, status FROM orders WHERE id = ? AND provider = 'waffo'").bind(orderId).first();
  if (!row || row.status !== "pending" || row.plan !== planId) return { skipped: true };
  const { mode } = waffoKeys(env);
  try {
    await env.DB.prepare("INSERT INTO webhook_events (id, processed_at) VALUES (?, ?)")
      .bind(`grant_${env.WAFFO_STORE_ID ?? "store"}_${mode}_${orderId}`, new Date().toISOString())
      .run();
  } catch {
    return { duplicate: true };
  }
  const creditsId = `rc_${randomToken(8)}`;
  const now = new Date().toISOString();
  const statements = [
    env.DB.prepare("UPDATE orders SET status = 'paid', amount_usd = COALESCE(?, amount_usd) WHERE id = ? AND status = 'pending'").bind(
      chargedUsd ?? null, orderId,
    ),
    env.DB.prepare("INSERT INTO report_credits (id, user_id, plan, total, used, created_at) VALUES (?, ?, ?, ?, 0, ?)").bind(
      creditsId, row.user_id, planId, plan.reports, now,
    ),
  ];
  for (let i = 0; i < (plan.friendCodes ?? 0); i += 1) {
    statements.push(env.DB.prepare("INSERT INTO friend_codes (code, order_id, status, created_at) VALUES (?, ?, 'available', ?)").bind(friendCode(), orderId, now));
  }
  await env.DB.batch(statements);
  return { ok: true };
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
    const next = safeNext(url.searchParams.get("next"));
    const state = randomToken();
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
    const state = url.searchParams.get("state");
    const saved = readCookie(request, "at_oauth");
    const dot = (saved ?? "").indexOf(".");
    const [expected, next] = dot > 0 ? [saved.slice(0, dot), safeNext(saved.slice(dot + 1))] : [null, "/"];
    if (!state || !expected || state !== expected) return wantsPage(request) ? errorPage(env, "sign_in_state_mismatch") : json(400, { error: "invalid_state" });
    const code = url.searchParams.get("code");
    if (!code) return wantsPage(request) ? errorPage(env, "sign_in_cancelled") : json(400, { error: "missing_code" });
    const token = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: `${SITE(env)}/api/auth/google/callback`, grant_type: "authorization_code" }).toString(),
    }).then((r) => r.json());
    if (!token.id_token) return wantsPage(request) ? errorPage(env, "sign_in_failed") : json(502, { error: "token_exchange_failed" });
    const claims = JSON.parse(atob(token.id_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    const now = new Date();
    const expires = new Date(now.getTime() + 30 * 86400_000);
    const sessionToken = randomToken();
    if (!env.DB) return json(503, { error: "database_not_configured" });
    const userId = `u_${(await sha256(claims.sub)).slice(0, 12)}`;
    await env.DB.prepare("INSERT INTO users (id, google_sub, email, name, picture, created_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET email = excluded.email, name = excluded.name, picture = excluded.picture")
      .bind(userId, claims.sub, claims.email ?? "", claims.name ?? "", typeof claims.picture === "string" ? claims.picture : "", now.toISOString()).run();
    await env.DB.prepare("INSERT INTO sessions (id, token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?)")
      .bind(`s_${randomToken(8)}`, await sha256(sessionToken), userId, now.toISOString(), expires.toISOString()).run();
    return redirect(next, 302, {
      // Two cookies: the session (Max-Age 30 days) and the cleared one-time state. The old single
      // header appended "; Max-Age=0" to the session cookie itself and erased every sign-in.
      "Set-Cookie": [
        cookie("at_session", sessionToken, 30 * 86400),
        "at_oauth=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0",
      ].join(", "),
    });
  },

  "auth/me": async (request, env, url) => {
    // The account area's contract: 401 {signedIn:false} signed out, else signedIn, user, plan and subscription.
    const user = await currentUser(request, env);
    if (!user) return json(401, { signedIn: false, user: null, plan: "free", subscription: false });
    let plan = "free";
    if (env.DB) {
      try {
        const credits = await env.DB.prepare("SELECT COALESCE(SUM(total - used), 0) AS remaining FROM report_credits WHERE user_id = ?").bind(user.id).first();
        const last = await env.DB.prepare("SELECT plan FROM report_credits WHERE user_id = ? ORDER BY created_at DESC LIMIT 1").bind(user.id).first();
        if (Number(credits?.remaining ?? 0) > 0) plan = last?.plan ?? "free";
      } catch {}
    }
    return json(200, { signedIn: true, user: { email: user.email, name: user.name, picture: user.picture ?? null }, plan, subscription: false });
  },

  "auth/logout": async (request, env, url) => {
    const user = await currentUser(request, env);
    if (user && env.DB) await env.DB.prepare("DELETE FROM sessions WHERE id = ?").bind(user.session_id).run();
    return json(200, { ok: true }, { "Set-Cookie": "at_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0" });
  },

  "pay/status": async (request, env) => json(200, { keysBound: Boolean(paymentKey(env)), mode: env.SHIPSITE_ENVIRONMENT === "production" ? "live" : "test" }),

  "pay/checkout": async (request, env, url) => {
    if (await overLimit(env, `checkout:${clientIp(request)}`, 10, 60)) return json(429, { error: "rate_limited" });
    const planId = url.searchParams.get("plan");
    const plan = PLANS[planId];
    if (!plan) return json(400, { error: "invalid_plan" });
    if (!paymentKey(env)) return json(503, { error: "payment_not_connected" });
    const user = await currentUser(request, env);
    if (!user) return redirect(`/api/auth/google/start?next=${encodeURIComponent(url.pathname + url.search)}`);
    const session = await stripe(env, "checkout/sessions", {
      mode: "payment",
      "customer_email": user.email,
      "client_reference_id": user.id,
      "success_url": `${SITE(env)}/api/pay/return?session_id={CHECKOUT_SESSION_ID}`,
      "cancel_url": `${SITE(env)}/pricing/?checkout=cancelled`,
      "metadata[shipsite_project_id]": env.SHIPSITE_PROJECT_ID ?? "",
      "metadata[shipsite_tier_id]": planId,
      "metadata[user_id]": user.id,
      "metadata[plan]": planId,
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": "usd",
      "line_items[0][price_data][unit_amount]": String(plan.amount),
      "line_items[0][price_data][product_data][name]": plan.name,
    });
    return redirect(session.url);
  },

  "pay/return": async (request, env, url) => {
    const sessionId = url.searchParams.get("session_id");
    if (!paymentKey(env)) return json(503, { error: "payment_not_connected" });
    if (sessionId && env.DB) {
      const user = await currentUser(request, env);
      if (user) {
        const session = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, { headers: { Authorization: `Bearer ${paymentKey(env)}` } }).then((r) => r.json());
        if (session?.metadata?.user_id === user.id) await fulfill(env, `ret_${session.id}`, session);
      }
    }
    return wantsPage(request) ? redirect("/report/?status=paid") : json(200, { status: "paid" });
  },

  "pay/webhook": async (request, env, url) => {
    const key = paymentKey(env);
    if (!key) return json(503, { error: "payment_not_connected" });
    const raw = await request.text();
    const header = request.headers.get("Stripe-Signature") ?? "";
    const parts = Object.fromEntries(header.split(",").map((p) => p.trim().split("=")).filter((p) => p.length === 2));
    const secret = env.PAYMENT_WEBHOOK_SECRET || key;
    const signed = await hmacSha256(secret, `${parts.t}.${raw}`);
    if (!parts.t || Math.abs(Date.now() / 1000 - Number(parts.t)) > 300 || !parts.v1 || (await hmacSha256(secret, `${parts.t}.${raw}`)) !== parts.v1) {
      return json(400, { error: "invalid_signature" });
    }
    if (!env.DB) return json(503, { error: "database_not_configured" });
    const event = JSON.parse(raw);
    if (event.type === "checkout.session.completed") await fulfill(env, event.id, event.data?.object ?? {});
    else if (event.type === "charge.refunded") await refund(env, event.id, event.data?.object ?? {});
    return json(200, { received: true });
  },

  "pay/plan": async (request, env, url) => {
    const user = await currentUser(request, env);
    if (!user || !env.DB) return json(200, { tier: "free", reports_remaining: 0 });
    const credits = await env.DB.prepare("SELECT COALESCE(SUM(total - used), 0) AS remaining FROM report_credits WHERE user_id = ?").bind(user.id).first();
    const last = await env.DB.prepare("SELECT plan FROM report_credits WHERE user_id = ? ORDER BY created_at DESC LIMIT 1").bind(user.id).first();
    const remaining = Number(credits?.remaining ?? 0);
    return json(200, { tier: remaining > 0 ? last?.plan ?? "free" : "free", reports_remaining: remaining });
  },

  "pay/portal": async (request, env, url) => {
    if (await overLimit(env, `portal:${clientIp(request)}`, 10, 60)) return json(429, { error: "rate_limited" });
    if (!paymentKey(env)) return json(503, { error: "payment_not_connected" });
    const user = await currentUser(request, env);
    if (!user) return redirect(`/api/auth/google/start?next=${encodeURIComponent("/api/pay/portal")}`);
    const order = env.DB ? await env.DB.prepare("SELECT stripe_session_id FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 1").bind(user.id).first() : null;
    const session = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(order?.stripe_session_id ?? "")}`, { headers: { Authorization: `Bearer ${paymentKey(env)}` } }).then((r) => r.json());
    const customerId = session?.customer;
    if (!customerId) return wantsPage(request) ? redirect("/report/?portal=unavailable") : json(404, { error: "no_customer" });
    const portal = await stripe(env, "billing_portal/sessions", { customer: customerId, return_url: `${SITE(env)}/report/` });
    return redirect(portal.url);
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
    if (["purchase", "refund", "checkout_started", "checkout_completed"].includes(name)) return json(400, { error: "worker_only_event" });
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

async function refund(env, eventId, charge) {
  if (!env.DB) return;
  try {
    await env.DB.prepare("INSERT INTO webhook_events (id) VALUES (?)").bind(eventId).run();
  } catch {
    return;
  }
  const orderId = String(charge.metadata?.order_id ?? "");
  await env.DB.prepare("UPDATE orders SET status = 'refunded' WHERE stripe_session_id = ?").bind(charge.metadata?.session_id ?? "").run();
}

function safeNext(next) {
  if (!next) return "/report/";
  try {
    const target = new URL(next, SITE(env));
    if (target.origin !== SITE(env) || target.pathname.startsWith("/api")) return "/report/";
    return target.pathname + target.search;
  } catch {
    return "/report/";
  }
}
