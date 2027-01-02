// Platform-owned. Wrap the site's existing fetch handler, not the provider client.
// Only advertise this on sites whose checkout returns a hosted redirect or sign-in.

const NAMED_CRAWLERS = [
  "googlebot", "bingbot", "gptbot", "claudebot", "oai-searchbot", "perplexitybot",
  "applebot", "yandexbot", "baiduspider", "duckduckbot", "ccbot", "ahrefsbot",
  "semrushbot", "mj12bot", "dotbot", "petalbot",
];

const CRAWLER_UA = new RegExp("(?:^|[^a-z0-9])(?:" + NAMED_CRAWLERS.join("|") + "|bot|crawler|spider)(?:$|[^a-z0-9])", "i");

export function isCheckoutCrawler(userAgent) {
  if (typeof userAgent !== "string" || !userAgent) return false;
  return CRAWLER_UA.test(userAgent);
}

// Also usable by sites that do not opt in to inline hosted redirects.
// Only explicit non-navigation signals on the checkout route can stop dispatch.
export function guardCheckout(request) {
  return checkoutBlock(request, new URL(request.url).pathname);
}

function checkoutBlock(request, pathname) {
  if (!/^\/api\/pay\/checkout\/?$/.test(pathname)) return null;
  if (request.method === "HEAD") {
    return new Response(null, { status: 405, headers: { "Cache-Control": "no-store" } });
  }
  if (request.method !== "GET") return null;
  const preload = ["Sec-Purpose", "Purpose", "X-Moz"].some(name =>
    /(?:^|[,;]\s*)(?:prefetch|prerender)(?=\s*[,;]|$)/i.test(request.headers.get(name) || ""));
  if (!preload && !isCheckoutCrawler(request.headers.get("user-agent"))) return null;
  return new Response("Forbidden", { status: 403, headers: { "Cache-Control": "no-store" } });
}

function checkoutLog(event, fields) {
  const line = JSON.stringify({ source: "checkout", event, at: new Date().toISOString(), ...fields });
  if (event === "checkout_failed" || event === "checkout_coupon_skipped") console.error(line);
  else console.log(line);
}

function withoutOfferRequest(request) {
  const url = new URL(request.url);
  url.searchParams.delete("offer");
  return new Request(url.toString(), { method: "GET", headers: new Headers(request.headers) });
}

async function responseError(response) {
  if (!response) return "no_response";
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

function usableDestination(response, pageUrl) {
  const destination = response?.headers?.get("Location");
  if (![301, 302, 303, 307, 308].includes(response?.status) || !destination) return null;
  let next;
  try { next = new URL(destination, pageUrl); } catch { return null; }
  if (next.protocol !== "https:" || next.username || next.password) return null;
  if (next.origin === pageUrl.origin && /^\/api\/pay\/checkout\/?$/.test(next.pathname)) return null;
  return next;
}

// A rejected intro coupon is recoverable. Missing payment configuration keeps the
// handler's own error so it is not relabeled as a store-wide outage.
function shouldRetryOffer(reason, response) {
  if (!response || response.headers.get("X-Shipsite-Checkout-Policy") === "main") return false;
  if (reason === "payment_not_connected" || reason === "rate_limited" || reason === "invalid_plan" || reason === "database_not_configured") return false;
  if (reason && /coupon|offer|session_failed|checkout_session|placeholder/i.test(reason)) return true;
  return response.status === 502;
}

function isSpecificCheckoutError(reason) {
  return reason === "payment_not_connected" || reason === "database_not_configured" || reason === "invalid_plan" || reason === "invalid_offer" || reason === "rate_limited" || reason === "checkout_session_failed" || /coupon|placeholder/i.test(reason || "");
}

function withoutPolicy(response) {
  if (!response?.headers?.has("X-Shipsite-Checkout-Policy")) return response;
  const headers = new Headers(response.headers);
  headers.delete("X-Shipsite-Checkout-Policy");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export function checkoutHandoff(handle, unavailable = () => false) {
  return async function (request, env, ctx) {
    const url = new URL(request.url);
    const blocked = checkoutBlock(request, url.pathname);
    if (blocked) return blocked;
    if (request.method !== "GET") return handle.call(this, request, env, ctx);
    if (url.pathname === "/api/pay/status") {
      const response = await handle.call(this, request, env, ctx);
      if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) return response;
      const copy = new Response(response.body, response);
      copy.headers.set("X-Shipsite-Checkout", "inline-v1");
      return copy;
    }
    if (!/^\/api\/pay\/checkout\/?$/.test(url.pathname) ||
        request.headers.get("X-Shipsite-Checkout") !== "inline-v1") {
      return handle.call(this, request, env, ctx);
    }
    const reply = (value, status) => Response.json(value, { status, headers: { "Cache-Control": "private, no-store" } });
    const plan = url.searchParams.get("plan") ?? "";
    const offer = url.searchParams.get("offer") ?? "";
    const failed = (reason) => {
      checkoutLog("checkout_failed", {
        reason: reason || "checkout_unavailable",
        plan,
        offer,
        inline: true,
        layer: "handoff",
      });
      return reply({ error: "checkout_unavailable", reason: reason || "checkout_unavailable" }, 503);
    };
    try {
      // Only a fresh explicit refusal for the current live store should skip the provider.
      // A placeholder coupon is not that refusal; the handler is still called so the
      // standard product can check out.
      if (await unavailable(request, env) === true) return failed("store_refused");
      let response = await handle.call(this, request, env, ctx);
      let destination = usableDestination(response, url);
      if (!destination && offer) {
        const reason = await responseError(response);
        if (shouldRetryOffer(reason, response)) {
          checkoutLog("checkout_coupon_skipped", { plan, offer, reason: reason || "non_redirect", charged: "standard", layer: "handoff" });
          const retry = withoutOfferRequest(request);
          response = await handle.call(this, retry, env, ctx);
          destination = usableDestination(response, new URL(retry.url));
        }
      }
      if (!destination) {
        const reason = await responseError(response) || "not_a_redirect";
        if (isSpecificCheckoutError(reason) && (response.headers.get("content-type") ?? "").includes("json")) {
          if (response.headers.get("X-Shipsite-Checkout-Policy") !== "main") {
            checkoutLog("checkout_failed", { plan, offer, reason, status: response.status, degraded: true, layer: "handoff" });
          }
          return withoutPolicy(response);
        }
        return failed(reason);
      }
      // Preserve session cookies (including the sign-in state), never the provider's error body.
      const out = reply({ redirect: destination.href }, 200);
      if (response.headers.has("Set-Cookie")) {
        const cookies = response.headers.getSetCookie?.() ?? response.headers.getAll("Set-Cookie");
        for (const cookie of cookies) out.headers.append("Set-Cookie", cookie);
      }
      return out;
    } catch (error) {
      return failed(error?.message || "exception");
    }
  };
}
