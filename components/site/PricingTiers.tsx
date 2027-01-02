"use client";

import { useState, useEffect, useRef, type CSSProperties, type Dispatch, type MouseEvent as ReactMouseEvent, type SetStateAction } from "react";
import { TIERS, ANNUAL_SAVE, type BillingCycle, type Tier } from "@/lib/pricing";
import { uiStringsFor } from "@/lib/ui-strings";
import { mayReport, track } from "@/lib/shipsite-events";

const ui = uiStringsFor("en");

const textAction: CSSProperties = {
  font: "inherit",
  color: "inherit",
  background: "none",
  border: "none",
  padding: 0,
  marginInline: "0.35em",
  textDecoration: "underline",
  cursor: "pointer",
};

type CheckoutIssue = {
  tierId: string;
  cycle: BillingCycle;
  reason: string;
  notified: boolean;
  notifyMode: "logged" | "contact";
};

let checkoutBusy = false;

function safeHttps(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

function reasonFor(status: number, code: string): string {
  if (code === "checkout_unavailable" || status === 502 || status === 503 || status === 504) return ui.pricing.checkoutRefused;
  if (status === 0 || code === "network") return ui.pricing.checkoutUnreachable;
  return ui.pricing.checkoutFailed;
}

function trackCheckout(
  name: "checkout_error" | "checkout_notify_later",
  planId: string,
  offer: string | undefined,
  extra: Record<string, string | number> = {},
) {
  if (!mayReport() || !planId) return;
  const props: Record<string, string | number> = { plan_id: planId, moment: "page", ...extra };
  if (offer) props.offer_id = offer;
  track(name, props);
}

async function readCheckout(response: Response): Promise<{ redirect?: string; code: string }> {
  const type = response.headers.get("content-type") || "";
  if (type.includes("json")) {
    const data = (await response.json().catch(() => null)) as { redirect?: unknown; error?: unknown } | null;
    return {
      redirect: safeHttps(data?.redirect) ?? undefined,
      code: typeof data?.error === "string" ? data.error.slice(0, 80) : "",
    };
  }
  const text = await response.text().catch(() => "");
  if (/checkout_unavailable/i.test(text) || /Purchases are temporarily unavailable/i.test(text)) {
    return { code: "checkout_unavailable" };
  }
  return { code: "" };
}

function resolveTierId(tierId: string | null): string {
  if (tierId && TIERS.some((tier) => tier.id === tierId)) return tierId;
  return TIERS.find((tier) => tier.featured)?.id || TIERS.find((tier) => !tier.free)?.id || "pro";
}

// The checkout link stays the purchase path. A readable failure stays on this
// page under the button; a real payment or sign-in redirect still follows it.
async function startCheckout(
  href: string,
  meta: { tierId: string; cycle: BillingCycle; planId: string; offer?: string },
  setIssue: Dispatch<SetStateAction<CheckoutIssue | null>>,
): Promise<void> {
  if (checkoutBusy) return;
  checkoutBusy = true;
  try {
    const response = await fetch(href, {
      method: "GET",
      headers: { "X-Shipsite-Checkout": "inline-v1", Accept: "application/json" },
      credentials: "same-origin",
      redirect: "manual",
      cache: "no-store",
    });
    if (response.type === "opaqueredirect" || (response.status >= 300 && response.status < 400) || response.status === 401 || response.status === 403) {
      window.location.assign(href);
      return;
    }
    const body = await readCheckout(response);
    if (response.ok && body.redirect) {
      window.location.assign(body.redirect);
      return;
    }
    if (response.ok && !body.code) {
      window.location.assign(href);
      return;
    }
    const code = body.code || String(response.status || "network");
    trackCheckout("checkout_error", meta.planId, meta.offer, { code: code.slice(0, 40) });
    setIssue({
      tierId: meta.tierId,
      cycle: meta.cycle,
      reason: reasonFor(response.ok ? 503 : response.status, body.code),
      notified: false,
      notifyMode: "logged",
    });
  } catch {
    trackCheckout("checkout_error", meta.planId, meta.offer, { code: "network" });
    setIssue({
      tierId: meta.tierId,
      cycle: meta.cycle,
      reason: ui.pricing.checkoutUnreachable,
      notified: false,
      notifyMode: "logged",
    });
  } finally {
    checkoutBusy = false;
  }
}

function purgeGenericUnavailable(): { tierId: string | null } | null {
  const phrase = "Purchases are temporarily unavailable";
  const hits: Text[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode())) {
    if (!node.textContent?.includes(phrase)) continue;
    if (node.parentElement?.closest("[data-shipsite-checkout-error]")) continue;
    hits.push(node as Text);
  }
  if (!hits.length) return null;
  let tierId: string | null = null;
  for (const text of hits) {
    const host = text.parentElement;
    if (!host || host.closest(".at-plans-wrap")) {
      const tier = host?.closest("[data-shipsite-tier]")?.getAttribute("data-shipsite-tier") ?? null;
      if (!tierId && tier) tierId = tier;
      continue;
    }
    const tier = host.closest("[data-shipsite-tier]")?.getAttribute("data-shipsite-tier") ?? null;
    if (!tierId && tier) tierId = tier;
    let target: HTMLElement = host;
    let block: HTMLElement | null = host;
    while (block && block !== document.body) {
      if (block.querySelector(".at-plans-wrap, .at-tier, [data-shipsite-checkout]")) break;
      target = block;
      block = block.parentElement;
    }
    if (target !== document.body && !target.querySelector(".at-plans-wrap, .at-tier, [data-shipsite-checkout]")) target.remove();
  }
  return { tierId };
}

function CheckoutFailure({
  issue,
  errorId,
  onRetry,
  onNotify,
}: {
  issue: CheckoutIssue;
  errorId: string;
  onRetry: () => void;
  onNotify: () => void;
}) {
  return (
    <p id={errorId} className="at-fine" role="alert" data-shipsite-checkout-error="">
      {issue.reason}{" "}
      <button type="button" onClick={onRetry} style={textAction}>
        {ui.pricing.checkoutRetry}
      </button>
      {issue.notified ? (
        <span>
          {" "}
          {issue.notifyMode === "contact" ? (
            <>
              {ui.pricing.checkoutNotifyContact}{" "}
              <a href="/contact/">{ui.pricing.checkoutContactLink}</a>
            </>
          ) : (
            ui.pricing.checkoutNotified
          )}
        </span>
      ) : (
        <button type="button" onClick={onNotify} style={textAction}>
          {ui.pricing.checkoutNotify}
        </button>
      )}
    </p>
  );
}

/** The owner's monthly/annual switch (B4/B6): one segmented control, luminance steps, no hairlines. */
function CycleSwitch({ cycle, setCycle }: { cycle: BillingCycle; setCycle: (next: BillingCycle) => void }) {
  return (
    <div className="at-cycle" role="group" aria-label="Billing period">
      <button type="button" aria-pressed={cycle === "monthly"} onClick={() => setCycle("monthly")}>
        Monthly
      </button>
      <button type="button" aria-pressed={cycle === "annual"} onClick={() => setCycle("annual")}>
        Annual <span className="at-cycle-save">{ANNUAL_SAVE}</span>
      </button>
    </div>
  );
}

function billingFor(tier: Tier, cycle: BillingCycle) {
  return cycle === "monthly" ? tier.monthly : tier.annual;
}

function planHref(planId: string, intro?: { offer: string }) {
  return `/api/pay/checkout?plan=${planId}${intro ? `&offer=${intro.offer}` : ""}`;
}

/** Abandoned-checkout recovery reminder consent. Default OFF; nothing is sent without it. */
export function RecoveryConsent() {
  const [consent, setConsent] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch("/api/pay/recovery-consent")
      .then((r) => (r.ok ? r.json() : { consent: false }))
      .then((d: { consent?: boolean }) => {
        if (alive && d.consent) setConsent(true);
      })
      .catch(() => {})
      .finally(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
  }, []);
  const set = (next: boolean) => {
    setConsent(next);
    fetch("/api/pay/recovery-consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consent: next }),
    }).catch(() => {});
  };
  return (
    <label className="at-recovery-consent">
      <input
        type="checkbox"
        checked={consent}
        onChange={(e) => set(e.target.checked)}
        data-shipsite-recovery-consent
        aria-describedby="at-recovery-consent-note"
      />
      <span>
        Email me one reminder if I leave a checkout unfinished. Off by default — we send nothing
        unless you tick this, and at most one reminder ever.
      </span>
    </label>
  );
}

/**
 * The four plans the owner set (Free / Pro / Studio / Credit Pack, Pro and Studio with monthly
 * and annual billing, Pro's $2 first month). Paid CTAs keep the checkout marks; the plan id in
 * the checkout href is the contract the Worker charges with.
 */
function TierFace({
  tier,
  cycle,
  selected,
  issue,
  setIssue,
}: {
  tier: Tier;
  cycle: BillingCycle;
  selected: boolean;
  issue: CheckoutIssue | null;
  setIssue: Dispatch<SetStateAction<CheckoutIssue | null>>;
}) {
  const billing = billingFor(tier, cycle);
  const intro = tier.monthly?.intro && cycle === "monthly" ? tier.monthly.intro : undefined;
  const planId = tier.free ? undefined : tier.once ? tier.once.planId : billing?.planId;
  const annual = !tier.free && !tier.once && cycle === "annual";
  const price = tier.free
    ? "$0"
    : tier.once
      ? tier.once.price
      : intro
        ? intro.price
        : annual
          ? billing?.monthlyEquivalent ?? billing?.price ?? ""
          : billing?.price ?? "";
  const per = tier.free ? "" : tier.once ? " once" : annual ? "/month" : billing?.per ?? "";
  const billedNote = annual ? billing?.billedNote ?? "" : "";
  const saving = annual ? billing?.savedMoney ?? "" : "";
  const cta = tier.free
    ? tier.free.cta
    : tier.once
      ? tier.once.cta
      : intro
        ? `Start ${tier.name} — $2 first month`
        : `Start ${tier.name} — ${billing?.price ?? ""} ${billing?.per ?? ""}`;
  const terms = tier.free ? tier.free.terms : tier.once ? tier.once.terms : billing?.terms ?? "";
  const hidden = !selected;
  const errorId = `at-checkout-error-${tier.id}-${cycle}`.replace(/[^A-Za-z0-9_-]+/g, "-");
  const showIssue = !!issue && selected && !tier.free && issue.tierId === tier.id && issue.cycle === cycle;
  const runCheckout = () => {
    if (!planId) return;
    void startCheckout(planHref(planId, intro), { tierId: tier.id, cycle, planId, offer: intro?.offer }, setIssue);
  };
  const onCheckout = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!planId || checkoutBusy) return;
    event.preventDefault();
    runCheckout();
  };
  const onNotify = () => {
    const logged = mayReport();
    if (logged) trackCheckout("checkout_notify_later", planId ?? "", intro?.offer);
    setIssue((current) => (current ? { ...current, notified: true, notifyMode: logged ? "logged" : "contact" } : current));
  };
  return (
    <div className="at-tier-face" data-cycle={cycle} hidden={hidden || undefined}>
      <p className="at-price">
        {price}
        {per ? <span className="at-per">{per}</span> : null}
      </p>
      {billedNote ? <p className="at-fine">{billedNote}</p> : null}
      {intro ? (
        <p className="at-fine" data-shipsite-intro-note>
          {intro.note}
        </p>
      ) : null}
      {tier.free ? (
        <a className="ss-primary at-secondary" href={tier.free.href} data-shipsite-cta="free">
          {cta}
        </a>
      ) : (
        <a
          className="ss-plan-cta"
          href={planHref(planId ?? "", intro)}
          data-shipsite-checkout
          data-product={planId}
          data-shipsite-cta="paid"
          data-shipsite-moment="page"
          data-shipsite-offer={intro ? intro.offer : undefined}
          data-tier={tier.id}
          tabIndex={hidden ? -1 : undefined}
          aria-hidden={hidden || undefined}
          aria-describedby={showIssue ? errorId : undefined}
          onClick={onCheckout}
        >
          {cta}
        </a>
      )}
      {showIssue && issue ? <CheckoutFailure issue={issue} errorId={errorId} onRetry={runCheckout} onNotify={onNotify} /> : null}
      {saving ? <p className="at-save">Save {saving} compared to monthly.</p> : null}
      <p className="at-fine">{terms}</p>
    </div>
  );
}

/**
 * Both billing cycles stay in the HTML. The Monthly / Annual control only
 * switches which face is visible; it never removes a checkout link.
 */
export function PricingTiers() {
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  const [issue, setIssue] = useState<CheckoutIssue | null>(null);
  const cycleRef = useRef(cycle);
  cycleRef.current = cycle;
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.getAll("checkout").length === 1 && q.get("checkout") === "failed") {
      const plan = q.get("plan");
      const link = plan
        ? Array.from(document.querySelectorAll<HTMLAnchorElement>("a[data-shipsite-checkout]")).find((anchor) => anchor.dataset.product === plan) ?? null
        : null;
      const face = link?.closest<HTMLElement>("[data-cycle]");
      const failedCycle: BillingCycle = face?.dataset.cycle === "annual" ? "annual" : "monthly";
      if (face?.dataset.cycle === "annual" || face?.dataset.cycle === "monthly") setCycle(failedCycle);
      setIssue({
        tierId: resolveTierId(link?.dataset.tier || null),
        cycle: link ? failedCycle : cycleRef.current,
        reason: ui.pricing.checkoutFailed,
        notified: false,
        notifyMode: "logged",
      });
    }
    const sweep = () => {
      const found = purgeGenericUnavailable();
      if (!found) return;
      setIssue((current) => current ?? {
        tierId: resolveTierId(found.tierId),
        cycle: cycleRef.current,
        reason: ui.pricing.checkoutRefused,
        notified: false,
        notifyMode: "logged",
      });
    };
    sweep();
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.("a[href][data-shipsite-checkout]");
      if (!(link instanceof HTMLAnchorElement) || !link.closest(".at-plans-wrap")) return;
      const planId = link.dataset.product || "";
      if (!planId || checkoutBusy) return;
      const face = link.closest<HTMLElement>("[data-cycle]");
      const faceCycle: BillingCycle = face?.dataset.cycle === "annual" ? "annual" : "monthly";
      event.preventDefault();
      void startCheckout(link.href, {
        tierId: resolveTierId(link.dataset.tier || null),
        cycle: faceCycle,
        planId,
        offer: link.dataset.shipsiteOffer || undefined,
      }, setIssue);
    };
    document.addEventListener("click", onClick, true);
    const observer = new MutationObserver(sweep);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => {
      document.removeEventListener("click", onClick, true);
      observer.disconnect();
    };
  }, []);
  return (
    <div className="at-plans-wrap">
      <div className="at-plans ss-cards">
        <div className="at-plans-switch">
          <CycleSwitch cycle={cycle} setCycle={setCycle} />
        </div>
        {TIERS.map((tier) => {
          const cycles: BillingCycle[] = tier.monthly && tier.annual ? ["monthly", "annual"] : ["monthly"];
          return (
            <article key={tier.id} className="at-tier" data-featured={tier.featured ? "" : undefined} data-shipsite-tier={tier.id}>
              <h2>{tier.name}</h2>
              <p>{tier.gain}</p>
              <ul>
                {tier.benefits.map((benefit) => (
                  <li key={benefit}>{benefit}</li>
                ))}
              </ul>
              {tier.free ? (
                <ul className="at-upsell" aria-label="Not included on Free">
                  <li>Deep Reports every month</li>
                  <li>The full written report as a page</li>
                </ul>
              ) : null}
              {cycles.map((face) => (
                <TierFace key={face} tier={tier} cycle={face} selected={cycle === face} issue={issue} setIssue={setIssue} />
              ))}
            </article>
          );
        })}
      </div>
    </div>
  );
}
