// CSP script-src (CSP_SCRIPT_SRC wrangler var):
//   unset / anything else -> no script-src of either kind (the default). The
//                            enforced header still carries base-uri,
//                            object-src, frame-src, frame-ancestors and
//                            form-action on every response.
//   "enforce"             -> script-src joins the enforced header, by an
//                            explicit per-site decision.
// The default used to be Content-Security-Policy-Report-Only with no report
// endpoint: it enforced nothing, reported nowhere, and every browser logged a
// console error about it on every page, which the QA tester reported as the
// site's defect (Mashup Creator run_0a7bd2d5-2e9-infra-qa, 2026-11-14).
// Enforcing by default is not safe yet: the sites' ad and analytics tags load
// scripts the allowlist cannot foresee, and a blocked script is a broken tool
// or lost revenue that nothing on the page reports.
// The enforce allowlist comes from dist/__shipsite/csp.json (written by the
// postbuild generate-csp-manifest.mjs): per-route sha256 hashes for inline
// scripts plus the sanctioned external script hosts, with 'wasm-unsafe-eval'
// and blob: for the in-browser tools (WebAssembly decoders, blob-URL workers
// and audio worklets). A missing manifest or an unmapped route fails open: no
// script-src is sent for that response, with a console note so the gap is
// observable.
import { handleApi, fulfillStripeEvent } from "./backend/api.mjs";
// Platform kit, rewritten by the build: broker sign-in and the owner relay.
import { handleShipsiteAuth } from "./lib/shipsite-auth.mjs";
import { handleShipsiteRelay } from "./lib/shipsite-relay.mjs";
import { checkoutHandoff } from "./lib/shipsite-checkout.mjs";

const cspManifestCache = new WeakMap();

// The site's analytics report through its own Content-Security-Policy. A
// feature that reaches another host (sign-in, payments, a model download)
// adds that host to the header's connect-src or script-src; the measurement
// hosts stay beside it, whatever else the header names. Pitch Changer
// (2026-12-10): the build that turned sign-in on wrote `connect-src 'self'`
// plus Google's sign-in hosts, and every GA4 and Plausible hit was refused
// while the page still carried both tags. withMeasurementHosts runs on the
// final header, so the header can grow anywhere above it. A directive the
// header leaves out allows everything already; with default-src only, the
// directive is spelled out from it. Must stay a superset of what
// shared/measurement-csp.ts reads on the live page.
const MEASUREMENT_SCRIPT_HOSTS = [
  "https://www.googletagmanager.com", "https://*.googletagmanager.com",
  "https://www.google-analytics.com", "https://*.google-analytics.com",
  "https://www.clarity.ms", "https://*.clarity.ms",
  "https://static.cloudflareinsights.com",
  "https://cloudflareinsights.com",
  "https://plausible.io",
];
const MEASUREMENT_CONNECT_HOSTS = [
  ...MEASUREMENT_SCRIPT_HOSTS,
  "https://*.analytics.google.com", "https://www.google.com",
];

// The face tool's own hosts (lib/face/landmarker.ts): the MediaPipe WASM
// runtime loads from jsDelivr (script + fetch), the face_landmarker model is
// fetched from Google's model storage. Without them in script-src the tool
// dies on the enforced CSP with data-state="error" and no task_start,
// task_complete or export can ever be recorded (run_1d011c29-118, 2026-12-24).
const FACE_TOOL_HOSTS = ["https://cdn.jsdelivr.net", "https://storage.googleapis.com"];

/** `policy` with the measurement hosts (plus `extraHosts`: the site's own Plausible and ad hosts from csp.json) in its connect-src and script-src. */
export function withMeasurementHosts(policy, extraHosts = []) {
  const parts = String(policy ?? "").split(";").map((part) => part.trim()).filter(Boolean);
  const named = (name) => parts.findIndex((part) => part.split(/\s+/)[0].toLowerCase() === name);
  const fallback = named("default-src");
  for (const [directive, hosts] of [["connect-src", MEASUREMENT_CONNECT_HOSTS], ["script-src", MEASUREMENT_SCRIPT_HOSTS]]) {
    let at = named(directive);
    if (at < 0) {
      // No default-src either: spell the directive out so the measurement hosts
      // are allowed even when the rest of the header only names base-uri. When
      // this fallback CREATES script-src (the enforced manifest above did not
      // run), 'self' and 'unsafe-inline' must ride along: a script-src naming
      // only the measurement hosts would block every first-party chunk and
      // inline bootstrap script — strictly more broken than no directive at
      // all (attractiveness-test production, 2026-12-24). 'unsafe-inline' is
      // the sanctioned fallback here because the per-route hashes the enforced
      // header uses are exactly what is missing in this fail-open case; when
      // the enforced header did set script-src, its hashes and 'self' are kept
      // and browsers ignore the redundant 'unsafe-inline' beside hashes.
      parts.push(fallback < 0
        ? `${directive} ${directive === "script-src" ? "'self' 'unsafe-inline'" : "'self'"}`
        : `${directive} ${parts[fallback].split(/\s+/).slice(1).join(" ")}`.trim());
      at = parts.length - 1;
    }
    const [name, ...sources] = parts[at].split(/\s+/);
    const kept = sources.filter((source) => source.toLowerCase() !== "'none'");
    const have = new Set(kept.map((source) => source.toLowerCase()));
    const added = [...hosts, ...extraHosts.filter((host) => /^https:\/\/[a-z0-9*.-]+$/i.test(String(host)))].filter((host) => !have.has(host.toLowerCase()) && have.add(host.toLowerCase()));
    if (!added.length && kept.length === sources.length) continue;
    parts[at] = [name, ...(kept.length || added.length ? [...kept, ...added] : ["'none'"])].join(" ");
  }
  return parts.join("; ");
}

function loadCspManifest(env, requestUrl) {
  let cached = cspManifestCache.get(env.ASSETS);
  if (!cached) {
    cached = env.ASSETS.fetch(new URL("/__shipsite/csp.json", requestUrl))
      .then(async (response) => {
        if (!response.ok) throw new Error(`status_${response.status}`);
        const manifest = await response.json();
        if (!manifest || typeof manifest !== "object" || typeof manifest.routes !== "object" || manifest.routes === null) {
          throw new Error("malformed_manifest");
        }
        return manifest;
      })
      .catch((error) => {
        console.warn(`csp-manifest-unavailable: withholding script-src (fail-open): ${error?.message ?? error}`);
        return null;
      });
    cspManifestCache.set(env.ASSETS, cached);
  }
  return cached;
}

// Request pathname -> manifest route key. Must stay behavior-identical to
// routeKeyForDistPath in scripts/generate-csp-manifest.mjs.
export function cspRouteKey(pathname) {
  let path = pathname;
  if (path.endsWith("/index.html")) path = path.slice(0, -"/index.html".length);
  else if (path.endsWith(".html")) path = path.slice(0, -".html".length);
  while (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  return path === "" ? "/" : path;
}

// huggingface.co answers a model download whose Referer is a *.workers.dev
// page with a 404 and no CORS header, while the same request with no Referer,
// or with a custom-domain or pages.dev Referer, gets its CDN redirect and
// Access-Control-Allow-Origin (measured 2026-11-17). Under
// strict-origin-when-cross-origin every preview's on-device model failed to
// load and the tool fell back silently (Mashup Creator HTDemucs). A page on
// workers.dev (previews, dev Workers, a site with no domain yet) therefore
// sends no Referer off its own origin; a site on its own domain keeps the
// default policy, so ad networks, partners' referral reports and API keys
// restricted by referrer still see where the visitor came from. Must stay
// behavior-identical to referrerPolicyFor in worker.backend.mjs.
export function referrerPolicyFor(requestUrl) {
  let host = "";
  try { host = new URL(requestUrl).hostname.toLowerCase(); } catch { /* unparsable: strictest */ return "same-origin"; }
  return host === "workers.dev" || host.endsWith(".workers.dev") ? "same-origin" : "strict-origin-when-cross-origin";
}

// Search hygiene the asset layer leaves out (claude-seo audit of Beat Maker,
// 2026-11-18). Must stay behavior-identical to the same functions in
// worker.backend.mjs.
// - A visitor or crawler on plain http is sent to https once, permanently.
//   HSTS only works after a first https visit, and http answered 200, so
//   every page also existed at a second, insecure URL. Local hosts
//   (wrangler dev, the local stack) keep http.
export function httpsRedirectFor(requestUrl) {
  let url;
  try { url = new URL(requestUrl); } catch { return null; }
  if (url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || /^[\d.]+$/.test(host) || host.startsWith("[")) return null;
  url.protocol = "https:";
  return url.toString();
}

// - A page or crawler request is moved with 301. Any other method (a
//   webhook or form POST sent to http) gets 308, because a 301 lets the
//   client resend it as a GET without its body.
export function httpsRedirectStatus(method) {
  return method === "GET" || method === "HEAD" ? 301 : 308;
}

// - The asset layer's trailing-slash redirect (/pricing -> /pricing/) is a
//   307, which says "temporary"; the slash URL is the canonical one for
//   good, so the redirect says so (308 keeps the method like 307 does).
export function permanentRedirectStatus(status) {
  return status === 307 ? 308 : status;
}

// - Next's hashed build output (/_next/static/), and the platform files
//   emit-static-assets.mjs names by their hash (/__shipsite/static/), never
//   change under their name, yet they were served max-age=0, so every page
//   view re-checked every script and stylesheet. Hashed files are cached for
//   a year, on a 304 too, since a revalidation answer replaces the cached
//   headers.
export function cacheControlFor(pathname, status) {
  return (status === 200 || status === 304) && (pathname.startsWith("/_next/static/") || pathname.startsWith("/__shipsite/static/")) ? "public, max-age=31536000, immutable" : null;
}

// A production page requested on the www twin of the configured canonical
// host is moved to the canonical URL (301), so search engines index one host
// and links don't split. Only static public pages: the pathname must be plain
// lowercase segments (or robots.txt / sitemap.xml); API, payment, auth and
// any query carrying credentials never redirect. Uncertain configuration
// (no or non-https canonical, a workers.dev/pages.dev/localhost canonical, a
// non-https or port'd request) and anything but production skips the rule
// entirely: the preview never redirects, and an unparsable or ambiguous host
// pair is served as-is rather than guessed.
export function publicHostRedirect(request, env) {
  if (env.SHIPSITE_ENVIRONMENT !== "production" || !["GET", "HEAD"].includes(request.method)) return null;
  const url = new URL(request.url);
  let site;
  try { site = new URL(env.NEXT_PUBLIC_SITE_URL); } catch { return null; }
  if (site.protocol !== "https:" || site.port || site.pathname !== "/" || url.port || url.protocol !== "https:" ||
      !site.hostname.includes(".") || /(?:^|\.)(?:workers\.dev|pages\.dev|localhost)$/.test(site.hostname)) return null;
  const twin = site.hostname.startsWith("www.") ? site.hostname.slice(4) : "www." + site.hostname;
  if (url.hostname !== twin || !/^\/(?:[a-z0-9-]+\/)*[a-z0-9-]*$|^\/(?:robots\.txt|sitemap\.xml)$/i.test(url.pathname) ||
      /\/(?:api|auth|oauth|callback|login|logout|sign-?in|sign-?up|account|billing|checkout|pay|payment|webhook|admin)(?:\/|$)/i.test(url.pathname) ||
      /(?:^|[?&])(?:code|token|state|session_id)=/i.test(url.search)) return null;
  url.hostname = site.hostname;
  return url.href;
}

// Public hashed stylesheets are immutable under their name, yet a deploy
// window, a partial upload or a stale HTML cache can still ask for a hash the
// asset layer no longer holds (404): the page renders unstyled. While this
// Worker serves a fresh copy, a private edge-cache copy is kept for a month;
// a later 404 for the exact same URL is answered from that copy, so a visitor
// mid-session keeps the stylesheet the page referenced. Only production GETs
// without credentials or range requests, only the hashed CSS shapes, and the
// cache never blocks asset delivery: any cache error falls through to the
// asset layer's own answer. `ctx` is the Worker execution context — the
// cache write runs under waitUntil and is awaited on the request path before
// any response header is applied.
async function retainedStyle(request, response, env, ctx) {
  const url = new URL(request.url);
  if (env.SHIPSITE_ENVIRONMENT !== "production" || request.method !== "GET" || url.search ||
      request.headers.has("Authorization") || request.headers.has("Range") ||
      !/^\/(?:_next\/static\/(?:chunks|css)|__shipsite\/static)\/(?:recipe\.)?[a-z0-9_-]{8,}\.css$/i.test(url.pathname)) return response;
  try {
    const cache = globalThis.caches?.default;
    if (!cache) return response;
    if (response.status === 404) {
      const old = await cache.match(url.href);
      if (old?.status === 200 && old.headers.get("X-Shipsite-Style") === "1" && /^text\/css\b/i.test(old.headers.get("Content-Type"))) return old;
    }
    if (ctx?.waitUntil && response.status === 200 && /^text\/css\b/i.test(response.headers.get("Content-Type")) &&
        !response.headers.has("Set-Cookie") && !/private|no-store/i.test(response.headers.get("Cache-Control"))) {
      const copy = new Response(response.clone().body, { headers: {
        "Content-Type": "text/css; charset=utf-8", "Cache-Control": "public, max-age=2592000, immutable", "X-Shipsite-Style": "1",
      } });
      ctx.waitUntil(cache.put(url.href, copy).catch(() => {}));
    }
  } catch { /* Cache availability never blocks asset delivery. */ }
  return response;
}

function withApiHeaders(response, env) {
  const headers = new Headers(response.headers);
  headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  headers.set("X-Content-Type-Options", "nosniff");
  if (env.SHIPSITE_ENVIRONMENT !== "preview") headers.set("X-Frame-Options", "DENY");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

// Checkout stays on handleApi. A placeholder intro coupon is skipped so the
// standard product still checks out; the offline harness is not an entry point.
const PRODUCT_ENV_KEYS = {
  "pro-monthly": "WAFFO_PRODUCT_PRO_MONTHLY",
  "pro-annual": "WAFFO_PRODUCT_PRO_ANNUAL",
  "studio-monthly": "WAFFO_PRODUCT_STUDIO_MONTHLY",
  "studio-annual": "WAFFO_PRODUCT_STUDIO_ANNUAL",
  "credit-pack": "WAFFO_PRODUCT_CREDIT_PACK",
};

function couponIsUsable(value) {
  if (typeof value !== "string") return false;
  const id = value.trim();
  if (!/^[A-Za-z0-9_-]{8,128}$/.test(id)) return false;
  if (/placeholder|changeme|example|sample|dummy|fixme/i.test(id)) return false;
  if (/^(todo|tbd|xxx+|undefined|null|none|false|test|coupon)$/i.test(id)) return false;
  return true;
}

function checkoutLog(event, fields) {
  const line = JSON.stringify({ source: "checkout", event, at: new Date().toISOString(), ...fields });
  if (event === "checkout_failed" || event === "checkout_coupon_skipped") console.error(line);
  else console.log(line);
}

function withoutOffer(request) {
  const url = new URL(request.url);
  url.searchParams.delete("offer");
  const headers = new Headers(request.headers);
  headers.delete("X-Shipsite-Skipped-Offer");
  return new Request(url.toString(), { method: "GET", headers });
}

function missingCheckoutConfig(env, planId) {
  const missing = [];
  if (env.SHIPSITE_ENVIRONMENT === "production") {
    if (!env.PAYMENT_MERCHANT_ID) missing.push("PAYMENT_MERCHANT_ID");
    if (!env.PAYMENT_PRIVATE_KEY) missing.push("PAYMENT_PRIVATE_KEY");
  } else {
    if (!env.PAYMENT_TEST_MERCHANT_ID) missing.push("PAYMENT_TEST_MERCHANT_ID");
    if (!env.PAYMENT_TEST_PRIVATE_KEY) missing.push("PAYMENT_TEST_PRIVATE_KEY");
  }
  const productKey = PRODUCT_ENV_KEYS[planId];
  if (productKey && !env[productKey]) missing.push(productKey);
  if (!env.WAFFO_STORE_ID) missing.push("WAFFO_STORE_ID");
  if (!env.DB) missing.push("DB");
  if (!env.SHIPSITE_PROJECT_ID) missing.push("SHIPSITE_PROJECT_ID");
  return missing;
}

async function checkoutFailureReason(response) {
  if ([301, 302, 303, 307, 308].includes(response.status)) {
    const location = response.headers.get("Location") ?? "";
    return /[?&]checkout=unavailable\b/.test(location) ? "payment_not_connected" : "";
  }
  if (response.status < 400) return "";
  const type = response.headers.get("content-type") ?? "";
  if (type.includes("json")) {
    const body = await response.clone().json().catch(() => null);
    if (body && typeof body.error === "string" && body.error) return body.error;
  }
  return `http_${response.status}`;
}

function offerFailure(reason, status) {
  if (!reason || reason === "payment_not_connected" || reason === "rate_limited" || reason === "invalid_plan" || reason === "database_not_configured") return false;
  if (/coupon|offer|session_failed|checkout_session|placeholder/i.test(reason)) return true;
  return status === 502;
}

function withCheckoutPolicy(response, request) {
  if (request.headers.get("X-Shipsite-Checkout") !== "inline-v1") return response;
  const headers = new Headers(response.headers);
  headers.set("X-Shipsite-Checkout-Policy", "main");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

async function runCheckout(request, env) {
  const url = new URL(request.url);
  const plan = url.searchParams.get("plan") ?? "";
  const offer = url.searchParams.get("offer") ?? request.headers.get("X-Shipsite-Skipped-Offer") ?? "";
  const coupon = couponIsUsable(env.WAFFO_COUPON_PRO_FIRST_MONTH_2) ? "usable" : "missing";
  checkoutLog("checkout_start", { plan, offer, coupon, project: env.SHIPSITE_PROJECT_ID || undefined, layer: "worker" });
  let current = request;
  let dropped = false;
  if (url.searchParams.get("offer") && coupon !== "usable") {
    current = withoutOffer(request);
    dropped = true;
    checkoutLog("checkout_coupon_skipped", { plan, offer, reason: "coupon_placeholder_or_missing", charged: "standard", layer: "worker" });
  }
  let response = await handleApi(current, env);
  let reason = await checkoutFailureReason(response);
  if (!dropped && url.searchParams.get("offer") && offerFailure(reason, response.status)) {
    checkoutLog("checkout_coupon_skipped", { plan, offer, reason, charged: "standard", layer: "worker" });
    current = withoutOffer(request);
    dropped = true;
    response = await handleApi(current, env);
    reason = await checkoutFailureReason(response);
  }
  if (reason) {
    const missing = missingCheckoutConfig(env, plan);
    const required = missing.filter((name) => name.startsWith("PAYMENT_") || name.startsWith("WAFFO_PRODUCT_"));
    checkoutLog("checkout_failed", {
      plan,
      offer: dropped ? "" : offer,
      reason,
      status: response.status,
      missing: required.length ? required : missing.filter((name) => name !== "WAFFO_STORE_ID" && name !== "DB" && name !== "SHIPSITE_PROJECT_ID"),
      optional_missing: missing.filter((name) => name === "WAFFO_STORE_ID" || name === "DB" || name === "SHIPSITE_PROJECT_ID"),
      degraded: required.length === 0,
      layer: "worker",
    });
  } else {
    checkoutLog("checkout_ready", { plan, offer: dropped ? "" : offer, status: response.status, coupon: dropped ? "skipped" : offer ? "applied" : "none", layer: "worker" });
  }
  return withCheckoutPolicy(response, request);
}

function checkoutStoreRefused(_request, env) {
  // Optional bindings and a missing intro coupon are not a store-wide refusal.
  const flag = String(env?.WAFFO_CHECKOUT_REFUSED ?? "").trim().toLowerCase();
  return flag === "1" || flag === "true";
}

const siteWorker = {
  async fetch(request, env, ctx) {
    const secureUrl = httpsRedirectFor(request.url);
    if (secureUrl) return new Response(null, { status: httpsRedirectStatus(request.method), headers: { Location: secureUrl, "Cache-Control": "public, max-age=3600" } });
    if (new URL(request.url).pathname.startsWith("/api/")) {
      // Broker sign-in first; the site's own handlers below stay the fallback
      // while no bridge pair is bound. Never fall back after a broker error.
      const authResponse = await handleShipsiteAuth(request, env, { projectId: env.SHIPSITE_PROJECT_ID });
      if (authResponse) return withApiHeaders(authResponse, env);
      const relayResponse = await handleShipsiteRelay(request, env, { projectId: env.SHIPSITE_PROJECT_ID, fulfill: (event, e) => fulfillStripeEvent(event, env, e) });
      if (relayResponse) return withApiHeaders(relayResponse, env);
      const pathname = new URL(request.url).pathname;
      const api = /^\/api\/pay\/checkout\/?$/.test(pathname) && request.method === "GET"
        ? await runCheckout(request, env)
        : await handleApi(request, env);
      return withApiHeaders(api, env);
    }

    // Static public pages on the www twin of the canonical host move to the
    // canonical URL; API, payment, auth and preview never redirect (see
    // publicHostRedirect — it returns null for everything uncertain).
    const hostRedirect = publicHostRedirect(request, env);
    if (hostRedirect) return new Response(null, { status: 301, headers: { Location: hostRedirect, "Cache-Control": "public, max-age=3600", "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY" } });
    const upstream = await env.ASSETS.fetch(request);
    const response = await retainedStyle(request, upstream, env, ctx);
    const headers = new Headers(response.headers);
    const cacheControl = cacheControlFor(new URL(request.url).pathname, response.status);
    if (cacheControl) headers.set("Cache-Control", cacheControl);
    // The assets layer answers a miss (404) with no Content-Type header at
    // all. Paired with the nosniff header this worker always sets, firefox
    // reports any such script/style miss as `blocked due to MIME type ("")
    // mismatch` — which reads like a serving bug and buried a propagation
    // 404 behind a MIME mystery (run_2873ca24-9c0-infra, 2026-08-12). A body
    // without a declared type is served as plain text, so the block message
    // names an honest type and the 404 stays diagnosable as a 404.
    if (!headers.has("Content-Type")) headers.set("Content-Type", "text/plain; charset=utf-8");
    const preview = env.SHIPSITE_ENVIRONMENT === "preview";
    headers.set("Content-Security-Policy", `base-uri 'self'; object-src 'none'; frame-src 'self' https://www.youtube-nocookie.com; frame-ancestors ${preview ? "https://shipsite.ai https://www.shipsite.ai" : "'none'"}; form-action 'self' https://accounts.google.com https://connect.stripe.com`);
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
    headers.set("X-Content-Type-Options", "nosniff");
    if (!preview) headers.set("X-Frame-Options", "DENY");
    else headers.delete("X-Frame-Options");
    headers.set("Referrer-Policy", referrerPolicyFor(request.url));
    headers.set("Permissions-Policy", "camera=(), microphone=(self), geolocation=()");
    if (env.CF_VERSION_METADATA?.id) headers.set("X-Shipsite-Worker-Version", env.CF_VERSION_METADATA.id);
    const enforceScriptSrc = String(env.CSP_SCRIPT_SRC ?? "").toLowerCase() === "enforce";
    if (enforceScriptSrc && (headers.get("Content-Type") ?? "").toLowerCase().includes("text/html")) {
      const manifest = await loadCspManifest(env, request.url);
      // Unknown paths serve the exported 404 page, so its hashes are the
      // right ones for every 404 response regardless of the requested path.
      const routeKey = response.status === 404 ? "/404" : cspRouteKey(new URL(request.url).pathname);
      const hashes = manifest?.routes?.[routeKey];
      if (Array.isArray(hashes)) {
        const hosts = Array.isArray(manifest.hosts) ? manifest.hosts : [];
        const scriptSrc = ["script-src 'self' 'wasm-unsafe-eval' blob:", ...hosts, ...FACE_TOOL_HOSTS, ...hashes.map((hash) => `'${hash}'`)].join(" ");
        headers.set("Content-Security-Policy", `${headers.get("Content-Security-Policy")}; ${scriptSrc}; worker-src 'self' blob:`);
      } else if (manifest) {
        console.warn(`csp-route-unmapped:${routeKey} — withholding script-src (fail-open)`);
      }
    }
    // Always spell out script-src and connect-src with the measurement hosts on
    // HTML, even when the header named no restrictive directive: a production
    // page that only set base-uri left GA4's gtag.js blocked (or, once a later
    // directive appeared, unlisted). Preview and production both allow the
    // hosts; the tags themselves load only on the production build.
    if ((headers.get("Content-Type") ?? "").toLowerCase().includes("text/html")) {
      const policy = headers.get("Content-Security-Policy") ?? "";
      const manifest = await loadCspManifest(env, request.url);
      headers.set("Content-Security-Policy", withMeasurementHosts(policy, [...(Array.isArray(manifest?.hosts) ? manifest.hosts : []), ...FACE_TOOL_HOSTS]));
    }
    const status = permanentRedirectStatus(response.status);
    return new Response(response.body, { status, statusText: status === response.status ? response.statusText : "Permanent Redirect", headers });
  },
};

export default {
  fetch: checkoutHandoff((request, env, ctx) => siteWorker.fetch(request, env, ctx), checkoutStoreRefused),
};
