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
                <a className="ss-primary at-secondary" href={tier.free.href} data-shipsite-cta="free">
                  {tier.free.cta}
                </a>
              ) : tier.once ? (
                <a
                  className="ss-plan-cta"
                  href={`/api/pay/checkout?plan=${tier.once.planId}`}
                  data-shipsite-checkout
                  data-product={tier.once.planId}
                  data-shipsite-cta="paid"
                  data-tier={tier.id}
                >
                  {tier.once.cta}
                </a>
              ) : (
                // Both billing cycles stay in the HTML (Waffo review): the toggle below only
                // switches which one is visible, it never removes the other cycle's anchor.
                <>
                  {tier.monthly ? (
                    <a
                      className="ss-plan-cta"
                      href={`/api/pay/checkout?plan=${tier.monthly.planId}${tier.monthly.intro ? `&offer=${tier.monthly.intro.offer}` : ""}`}
                      data-shipsite-checkout
                      data-product={tier.monthly.planId}
                      data-shipsite-cta="paid"
                      data-tier={tier.id}
                      data-cycle="monthly"
                      hidden={cycle !== "monthly"}
                    >
                      {tier.monthly.intro
                        ? `Start ${tier.name} — ${tier.monthly.intro.price} first month`
                        : `Start ${tier.name} — ${tier.monthly.price} ${tier.monthly.per}`}
                    </a>
                  ) : null}
                  {tier.annual ? (
                    <a
                      className="ss-plan-cta"
                      href={`/api/pay/checkout?plan=${tier.annual.planId}`}
                      data-shipsite-checkout
                      data-product={tier.annual.planId}
                      data-shipsite-cta="paid"
                      data-tier={tier.id}
                      data-cycle="annual"
                      hidden={cycle !== "annual"}
                    >
                      {`Start ${tier.name} — ${tier.annual.price} ${tier.annual.per}`}
                    </a>
                  ) : null}
                </>
              )}
              <p className="at-fine">{terms}</p>
            </article>
          );
        })}
      </div>
    </>
  );
}
