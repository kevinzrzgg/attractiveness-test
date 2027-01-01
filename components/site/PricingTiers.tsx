"use client";

import { useState, useEffect } from "react";
import { TIERS, ANNUAL_SAVE, type BillingCycle, type Tier } from "@/lib/pricing";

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
}: {
  tier: Tier;
  cycle: BillingCycle;
  selected: boolean;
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
        >
          {cta}
        </a>
      )}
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
                <TierFace key={face} tier={tier} cycle={face} selected={cycle === face} />
              ))}
            </article>
          );
        })}
      </div>
    </div>
  );
}
