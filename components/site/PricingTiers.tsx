"use client";

import { useState } from "react";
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
          const annual = !tier.free && !tier.once && cycle === "annual";
          const price = tier.free ? "$0" : tier.once ? tier.once.price : intro ? intro.price : annual ? billing?.monthlyEquivalent ?? billing?.price ?? "" : billing?.price ?? "";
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
          return (
            <article key={tier.id} className="at-tier" data-featured={tier.featured ? "" : undefined} data-shipsite-tier={tier.id}>
              <h3>{tier.name}</h3>
              <p className="at-price">
                {price}
                {per ? <span className="at-per">{per}</span> : null}
                {intro ? <s className="at-price-was">{tier.monthly?.price}</s> : null}
              </p>
              {billedNote ? <p className="at-fine">{billedNote}</p> : null}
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
                <ul className="at-upsell" aria-label="Not included on Free">
                  <li>Deep Reports every month</li>
                  <li>The full written report as a page</li>
                </ul>
              ) : null}
              {tier.free ? (
                <a className="ss-primary at-secondary" href={href} data-shipsite-cta="free">
                  {cta}
                </a>
              ) : (
                <a
                  className="ss-plan-cta"
                  href={href}
                  data-shipsite-checkout
                  data-product={planId}
                  data-shipsite-cta="paid"
                  data-shipsite-moment="page"
                  data-shipsite-offer={intro ? intro.offer : undefined}
                  data-tier={tier.id}
                >
                  {cta}
                </a>
              )}
              {saving ? <p className="at-save">Save {saving} compared to monthly.</p> : null}
              <p className="at-fine">{terms}</p>
            </article>
          );
        })}
      </div>
    </>
  );
}
