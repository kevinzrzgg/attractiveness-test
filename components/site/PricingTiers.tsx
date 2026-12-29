"use client";

import { useState } from "react";
import { TIERS, ANNUAL_SAVE, type BillingCycle, type Billing, type Tier } from "@/lib/pricing";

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

/**
 * One paid cycle's checkout anchor. Both cycles stay in the HTML (aria/hidden toggles only which
 * shows) so every plan-naming control links straight to /api/pay/checkout?plan=<tier id>, with
 * data-shipsite-checkout and data-product matching the plan the Worker charges.
 */
function paidAnchor(tier: Tier, billing: Billing, cycle: BillingCycle, active: boolean) {
  const intro = billing.intro;
  const href = `/api/pay/checkout?plan=${billing.planId}${intro ? `&offer=${intro.offer}` : ""}`;
  const cta = intro
    ? `Start ${tier.name} — ${intro.price} first month`
    : `Start ${tier.name} — ${billing.price} ${billing.per}`;
  return (
    <a
      className="ss-plan-cta"
      href={href}
      data-shipsite-checkout
      data-product={billing.planId}
      data-shipsite-cta="paid"
      data-tier={tier.id}
      data-cycle={cycle}
      hidden={!active}
    >
      {cta}
    </a>
  );
}


/**
 * The four plans the owner set (Free / Pro / Studio / Credit Pack, Pro and Studio with monthly
 * and annual billing, Pro's $2 first month). Paid CTAs keep the checkout marks; the plan id in
 * the checkout href is the contract the Worker charges with.
 */
export function PricingTiers() {
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  return (
    <>
      <CycleSwitch cycle={cycle} setCycle={setCycle} />
      <div className="at-plans ss-cards">
        {TIERS.map((tier) => {
          const billing = billingFor(tier, cycle);
          const intro = tier.monthly?.intro && cycle === "monthly" ? tier.monthly.intro : undefined;
          const planId = tier.free ? undefined : tier.once ? tier.once.planId : billing?.planId;
          const href = tier.free
            ? tier.free.href
            : `/api/pay/checkout?plan=${planId}${intro ? `&offer=${intro.offer}` : ""}`;
          const price = tier.free ? "$0" : tier.once ? tier.once.price : intro ? intro.price : billing?.price ?? "";
          const per = tier.free ? "" : tier.once ? " once" : billing?.per ?? "";
          const cta = tier.free
            ? tier.free.cta
            : tier.once
              ? tier.once.cta
              : intro
                ? `Start ${tier.name} — $2 first month`
                : `Start ${tier.name} — ${billing?.price ?? ""} ${billing?.per ?? ""}`;
          const terms = tier.free ? tier.free.terms : tier.once ? tier.once.terms : billing?.terms ?? "";
          return (
            <article key={tier.id} className="at-tier" data-featured={tier.featured ? "" : undefined} data-shipsite-tier={tier.id}>
              <h3>{tier.name}</h3>
              <p className="at-price">
                {price}
                {per ? <span className="at-per">{per}</span> : null}
              </p>
              {intro ? (
                <p className="at-fine" data-shipsite-intro-note>
                  {intro.note}
                </p>
              ) : null}
              <p>{tier.gain}</p>
              <ul>
                {tier.benefits.map((benefit) => (
                  <li key={benefit}>{benefit}</li>
                ))}
              </ul>
              {tier.free ? (
                <a className="ss-primary at-secondary" href={href} data-shipsite-cta="free">
                  {cta}
                </a>
              ) : tier.monthly && tier.annual ? (
                <>
                  {paidAnchor(tier, tier.monthly, "monthly", cycle === "monthly")}
                  {paidAnchor(tier, tier.annual, "annual", cycle === "annual")}
                </>
              ) : (
                <a
                  className="ss-plan-cta"
                  href={href}
                  data-shipsite-checkout
                  data-product={planId}
                  data-shipsite-cta="paid"
                  data-tier={tier.id}
                >
                  {cta}
                </a>
              )}
              <p className="at-fine">{terms}</p>
            </article>
          );
        })}
      </div>
      <p className="at-fine">
        Prefer one-off reports instead of a plan?{" "}
        <a href="/api/pay/checkout?plan=deep-report" data-shipsite-checkout data-product="deep-report">
          Get Deep Report — $7.99 once
        </a>{" "}
        ·{" "}
        <a href="/api/pay/checkout?plan=reports-3-pack" data-shipsite-checkout data-product="reports-3-pack">
          Get 3 Reports — $12.99 once
        </a>
      </p>
    </>
  );
}
