"use client";

import { useState } from "react";
import type { PublicPlan } from "@/lib/pricing";

/** Per-card Monthly / Annual switch, top-right. Default monthly. Free has none. Credit Pack is one-time. */
export function BillingCard({ plan }: { plan: PublicPlan }) {
  const [annual, setAnnual] = useState(false);
  const offer = plan.switchable ? (annual ? plan.offers[1] : plan.offers[0]) : plan.offers[0];
  if (!offer) return null;
  const paid = offer.amountCents > 0;
  return (
    <article
      className={plan.quiet ? "at-tier at-tier-quiet" : "at-tier"}
      data-featured={plan.featured ? "" : undefined}
      data-shipsite-tier={plan.id}
      data-billing={offer.billing}
    >
      <header className="at-tier-head">
        <h3>{plan.name}</h3>
        {plan.switchable ? (
          <fieldset className="at-bill-switch">
            <legend className="ss-visually-hidden">Billing period for {plan.name}</legend>
            <label>
              <input
                type="radio"
                name={`bill-${plan.id}`}
                value="month"
                checked={!annual}
                onChange={() => setAnnual(false)}
              />
              Monthly
            </label>
            <label>
              <input
                type="radio"
                name={`bill-${plan.id}`}
                value="year"
                checked={annual}
                onChange={() => setAnnual(true)}
              />
              Annual
            </label>
          </fieldset>
        ) : null}
      </header>
      <p className="at-price">
        <span className="at-price-num">{offer.priceLabel}</span>
        {offer.periodLabel ? <span className="at-price-unit"> {offer.periodLabel}</span> : null}
      </p>
      {offer.billedLabel ? <p className="at-fine at-billed">{offer.billedLabel}</p> : null}
      <p>{plan.gain}</p>
      <ul>
        {plan.benefits.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
      {paid ? (
        <a
          className="ss-plan-cta"
          href={offer.href}
          data-shipsite-checkout=""
          data-product={offer.planId}
          data-shipsite-cta="paid"
          data-tier={plan.id}
          data-offer={offer.intro ? "pro-first-month-2" : undefined}
        >
          {plan.cta}
        </a>
      ) : (
        <a className="ss-primary at-secondary" href={offer.href}>
          {plan.cta}
        </a>
      )}
      <p className="at-fine" data-shipsite-offer-terms={offer.intro ? "" : undefined}>
        {offer.terms}
      </p>
    </article>
  );
}
