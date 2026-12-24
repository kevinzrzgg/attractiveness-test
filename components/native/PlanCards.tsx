"use client";
import { useState } from "react";
import type { Plan } from "@/lib/pricing";

// B1/B3: the pricing cards with the monthly/annual switch the owner asked for.
// Pro and Studio carry both billing options; Free and the one-off Credit Pack
// stay the same under either. The offer id on Pro monthly carries the intro.
export default function PlanCards({ plans }: { plans: Plan[] }) {
  const [period, setPeriod] = useState<"monthly" | "annual">("monthly");
  const hasBilling = plans.some((p) => p.billing?.length);
  return (
    <>
      {hasBilling && (
        <div className="at-billing" role="group" aria-label="Billing period">
          <button type="button" aria-pressed={period === "monthly"} onClick={() => setPeriod("monthly")}>
            Monthly
          </button>
          <button type="button" aria-pressed={period === "annual"} onClick={() => setPeriod("annual")}>
            Annual <span className="at-save">Save 37%</span>
          </button>
        </div>
      )}
      <div className="at-plans">
        {plans.map((p) => {
          const opt = p.billing?.find((o) => o.period === period);
          const label = opt?.priceLabel ?? p.priceLabel;
          const per = opt?.per ?? p.per;
          const planId = opt?.id ?? p.id;
          return (
            <article key={p.id} className="at-tier" data-shipsite-tier={p.id} data-featured={p.featured ? "true" : undefined}>
              <h3>{p.name}</h3>
              {label ? (
                <p className="at-price">
                  {label}
                  {per ? <span className="at-per"> {per}</span> : null}
                </p>
              ) : null}
              {opt?.note ? (
                <p className="at-fine" data-shipsite-offer-terms="">
                  {opt.note}
                </p>
              ) : null}
              <p>{p.gain}</p>
              <ul className="at-benefits">
                {p.benefits.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
              {p.hrefFree ? (
                <a className="at-secondary" href={p.hrefFree}>
                  {p.cta}
                </a>
              ) : (
                <a
                  className="at-primary"
                  href={`/api/pay/checkout?plan=${planId}${opt?.offer ? `&offer=${opt.offer}` : ""}`}
                  data-shipsite-checkout=""
                  data-product={planId}
                  data-shipsite-cta=""
                  {...(opt?.offer ? { "data-shipsite-offer": opt.offer } : {})}
                >
                  {opt?.cta ?? p.cta}
                </a>
              )}
              <p className="at-fine ss-plan-terms">{opt?.terms ?? p.terms}</p>
            </article>
          );
        })}
      </div>
    </>
  );
}
