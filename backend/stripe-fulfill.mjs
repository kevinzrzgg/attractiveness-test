// Stripe fulfilment shared by /api/pay/webhook (verified against STRIPE_WEBHOOK_SECRET)
// and /api/pay/relay (verified by the platform's relay module). It takes an ALREADY
// VERIFIED event: no signature check happens here. Every write goes through the site's
// own grant and refund rules, so a Stripe order and a store order credit the same way.
const PAID_TYPES = new Set(["checkout.session.completed", "checkout.session.async_payment_succeeded"]);
const REFUND_TYPES = new Set(["charge.refunded", "refund.created", "refunds.refund.created"]);

/** Fulfilled with the site's own order rules so this module stays free of import cycles. */
export function createStripeFulfillment({ grantOrder, refundOrder, planKnown, isSubscription }) {
  return async function fulfillStripeEvent(event, env) {
    if (!event || typeof event.id !== "string" || !event.id) return { received: false, error: "missing_event_id" };
    if (!env.DB) return { received: false, error: "database_not_configured" };
    if (!PAID_TYPES.has(event.type) && !REFUND_TYPES.has(event.type)) return { received: true, ignored: event.type };

    // Dedupe by Stripe event id across both delivery paths before any effect.
    try {
      await env.DB.prepare("INSERT INTO webhook_events (id, processed_at) VALUES (?, ?)").bind(`stripe_evt_${event.id}`, new Date().toISOString()).run();
    } catch {
      return { received: true, duplicate: true };
    }

    const object = event.data?.object ?? {};
    const metadata = { ...(object.metadata ?? {}) };
    const projectId = env.SHIPSITE_PROJECT_ID ?? "";

    if (REFUND_TYPES.has(event.type)) {
      const refundId = String(object.id ?? object.refund_id ?? event.id);
      const refund = { refundId, id: object.metadata?.order_id ?? object.id ?? event.id };
      if (object.charge) refund.charge = object.charge;
      if (object.payment_intent) refund.paymentIntent = object.payment_intent;
      if (metadata.shipsite_project_id && metadata.shipsite_project_id !== projectId) return { received: true, ignored: "project_mismatch" };
      const done = await refundOrder(env, refund);
      return { received: true, refunded: done !== false };
    }

    // checkout.session.* from here on.
    const session = object;
    const meta = { ...(session.metadata ?? {}) };
    if (meta.shipsite_project_id && meta.shipsite_project_id !== projectId) return { received: true, ignored: "project_mismatch" };
    if (session.livemode === false && env.SHIPSITE_ENVIRONMENT === "production") return { received: true, ignored: "test_event_in_live_mode" };

    const planId = meta.shipsite_tier_id ?? meta.shipsite_plan ?? "";
    if (!planId || !planKnown(planId)) return { received: false, error: "unknown_plan" };

    // Bind the session to this project's saved checkout: the pending order row written before
    // the redirect, else the metadata this site put on the session.
    let saved = null;
    try {
      saved = await env.DB.prepare("SELECT id, user_id, plan FROM orders WHERE stripe_session_id = ? ORDER BY created_at DESC LIMIT 1")
        .bind(String(session.id ?? meta.order_id ?? "")).first();
    } catch { /* read failure is handled by the binding check below */ }
    const userId = meta.user_id ?? meta.client_reference_id ?? saved?.user_id ?? null;
    if (!userId) return { received: false, error: "order_unbound" };
    if (saved?.plan && saved.plan !== planId) return { received: false, error: "plan_mismatch" };

    if (session.payment_status !== "paid") {
      // An unpaid or asynchronously pending session stays pending: nothing is credited yet.
      return { received: true, pending: true };
    }
    const amount = Number(session.amount_total ?? 0) / 100;
    const order = {
      id: session.id ?? meta.order_id,
      status: "paid",
      total: amount,
      currency: String(session.currency ?? "usd").toLowerCase(),
      livemode: session.livemode !== false,
      metadata: { ...meta, user_id: userId, shipsite_plan: planId, shipsite_tier_id: planId, shipsite_project_id: projectId, shipsite_offer: meta.shipsite_offer ?? meta.offer ?? "" },
      subscription: isSubscription(planId),
    };
    const result = await grantOrder(env, order);
    if (!result?.ok) return { received: false, error: result?.error ?? (result?.duplicate ? "duplicate" : result?.mismatch ? "amount_or_project_mismatch" : "not_granted"), result };
    return { received: true };
  };
}
