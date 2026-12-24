// The owner's ladder (offer-decisions.md, 2026-12-24): four tiers — Free, Pro, Studio and a
// one-off Credit Pack. Pro and Studio are subscriptions with monthly or annual billing; Pro's
// first month is $2 (new subscribers; reports are generated on the site's own server, so the
// intro price still covers its cost) and renewal returns to the regular price.
export type BillingPeriod = "monthly" | "annual";

export type BillingOption = {
  id: string; // the checkout plan id, e.g. "pro-monthly"
  period: BillingPeriod;
  priceLabel: string;
  per: string;
  cta: string;
  note?: string; // shown under the price while the intro applies
  terms: string;
  offer?: string; // the intro offer id carried to checkout
};

export type Plan = {
  id: string;
  name: string;
  priceLabel?: string;
  per?: string;
  gain: string;
  benefits: string[];
  cta: string;
  hrefFree?: string;
  terms: string;
  featured?: boolean;
  billing?: BillingOption[];
};

export const FREE_BENEFITS = [
  "Full test: overall 0–100 score with its component breakdown",
  "Annotated landmark overlay and per-component explanations",
  "Saveable, shareable result card",
  "Retest with new photos as often as you like",
  "No sign-up; your photo never leaves your device",
];

export const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    priceLabel: "$0",
    gain: "See your score and what moves it, without an account.",
    benefits: FREE_BENEFITS,
    cta: "Take the free test",
    hrefFree: "/",
    terms: "Runs in your browser. No account and no cap.",
  },
  {
    id: "pro",
    name: "Pro",
    gain: "The full Deep Report, every month, for less than buying reports one at a time.",
    benefits: [
      "3 Deep Reports every month",
      "30+ measurement details per report",
      "Web report instantly, plus a PDF emailed to you",
      "7-day full refund",
    ],
    cta: "Start Pro — $2 first month",
    terms: "First month $2, then $7.99 every month. Cancel anytime.",
    featured: true,
    billing: [
      {
        id: "pro-monthly",
        period: "monthly",
        priceLabel: "$2",
        per: "first month",
        cta: "Start Pro — $2 first month",
        note: "Then $7.99 every month. For new subscribers; renewal returns to the regular price.",
        terms: "First month $2, then $7.99 every month. Cancel anytime.",
        offer: "pro-first-month-2",
      },
      {
        id: "pro-annual",
        period: "annual",
        priceLabel: "$59.99",
        per: "/year",
        cta: "Start Pro — $59.99 a year",
        terms: "$59.99 every 12 months (about $5.00 a month). Cancel anytime.",
      },
    ],
  },
  {
    id: "studio",
    name: "Studio",
    gain: "For regular testers, creators and studios that run many faces a month.",
    benefits: [
      "15 Deep Reports every month",
      "2 friend codes every month — friends get a report free",
      "Web report instantly, plus a PDF emailed to you",
      "7-day full refund",
    ],
    cta: "Start Studio — $19.99 a month",
    terms: "$19.99 every month. Cancel anytime.",
    billing: [
      {
        id: "studio-monthly",
        period: "monthly",
        priceLabel: "$19.99",
        per: "/month",
        cta: "Start Studio — $19.99 a month",
        terms: "$19.99 every month. Cancel anytime.",
      },
      {
        id: "studio-annual",
        period: "annual",
        priceLabel: "$149.99",
        per: "/year",
        cta: "Start Studio — $149.99 a year",
        terms: "$149.99 every 12 months (about $12.50 a month). Cancel anytime.",
      },
    ],
  },
  {
    id: "credit-pack",
    name: "Credit Pack",
    priceLabel: "$12.99",
    per: "once",
    gain: "Compare photos or test with friends — three Deep Reports in one payment, no subscription.",
    benefits: [
      "3 Deep Reports that never expire",
      "Costs less than buying one-off reports three times",
      "2 friend codes so friends get a report free",
      "7-day full refund",
    ],
    cta: "Get the Credit Pack — $12.99 once",
    terms: "One-time payment. No subscription, nothing renews.",
  },
];
