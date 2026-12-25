// The pricing contract's ladder as the owner set it (2026-12-24): one free tier,
// the Pro and Studio subscriptions (each with monthly and yearly billing) and the
// one-time Credit Pack. Pro carries the $2 first-month intro offer, renewal at the
// regular price. The ids are the checkout contract's plan ids.
export type Billing = "month" | "year" | "once";

export type PlanVariant = {
  /** The checkout plan id; the backend and the payment platform charge with it. */
  id: string;
  tier: string;
  name: string;
  billing: Billing;
  priceLabel: string;
  per?: string;
  cta: string;
  href: string;
  terms: string;
  featured?: boolean;
};

export type Plan = {
  tier: string;
  name: string;
  gain: string;
  benefits: string[];
  variants: PlanVariant[];
};

const PRO_REPORTS = [
  "3 Deep Reports every month: each measurement read in depth",
  "30+ measurement details beyond the free breakdown",
  "Web report instantly, plus a PDF emailed to you",
  "2 friend codes every month so friends get a report free",
  "Cancel anytime in your account",
];

const STUDIO_REPORTS = [
  "10 Deep Reports every month: each measurement read in depth",
  "30+ measurement details beyond the free breakdown",
  "Web report instantly, plus a PDF emailed to you",
  "10 friend codes every month so friends get a report free",
  "Cancel anytime in your account",
];

export const FREE_BENEFITS = [
  "Full test: overall 0–100 score with its component breakdown",
  "Annotated landmark overlay and per-component explanations",
  "Saveable, shareable result card",
  "Retest with new photos as often as you like",
  "No sign-up; your photo never leaves your device",
];

export const PLANS: Plan[] = [
  {
    tier: "free",
    name: "Free",
    gain: "See your score and what moves it, without an account.",
    benefits: FREE_BENEFITS,
    variants: [
      {
        id: "free",
        tier: "free",
        name: "Free",
        billing: "once",
        priceLabel: "$0",
        cta: "Take the free test",
        href: "/",
        terms: "Runs in your browser. No account and no cap.",
      },
    ],
  },
  {
    tier: "pro",
    name: "Pro",
    gain: "The full written analysis, three photos at a time, every month.",
    benefits: PRO_REPORTS,
    variants: [
      {
        id: "pro-monthly",
        tier: "pro",
        name: "Pro",
        billing: "month",
        priceLabel: "$7.99",
        per: "/month",
        cta: "Start Pro — $2 for the first month",
        href: "/api/pay/checkout?plan=pro-monthly&offer=pro-first-month-2",
        terms: "$2 for your first month, then $7.99 billed monthly. New Pro customers only; renewals return to the regular price. Cancel anytime.",
        featured: true,
      },
      {
        id: "pro-annual",
        tier: "pro",
        name: "Pro",
        billing: "year",
        priceLabel: "$59.99",
        per: "/year",
        cta: "Get Pro — $59.99 /year",
        href: "/api/pay/checkout?plan=pro-annual",
        terms: "$59.99 billed once every 12 months — 37% less than paying monthly. Cancel anytime.",
      },
    ],
  },
  {
    tier: "studio",
    name: "Studio",
    gain: "The full written analysis in volume: for coaches, photographers and repeat testers.",
    benefits: STUDIO_REPORTS,
    variants: [
      {
        id: "studio-monthly",
        tier: "studio",
        name: "Studio",
        billing: "month",
        priceLabel: "$19.99",
        per: "/month",
        cta: "Get Studio — $19.99 /month",
        href: "/api/pay/checkout?plan=studio-monthly",
        terms: "$19.99 billed monthly. Cancel anytime.",
      },
      {
        id: "studio-annual",
        tier: "studio",
        name: "Studio",
        billing: "year",
        priceLabel: "$149.99",
        per: "/year",
        cta: "Get Studio — $149.99 /year",
        href: "/api/pay/checkout?plan=studio-annual",
        terms: "$149.99 billed once every 12 months — 37% less than paying monthly. Cancel anytime.",
      },
    ],
  },
  {
    tier: "credit-pack",
    name: "Credit Pack",
    gain: "Three Deep Reports in one payment, no subscription.",
    benefits: [
      "3 Deep Reports that never expire",
      "2 friend codes so friends get a report free",
      "One-time payment; nothing renews",
      "7-day full refund",
    ],
    variants: [
      {
        id: "credit-pack",
        tier: "credit-pack",
        name: "Credit Pack",
        billing: "once",
        priceLabel: "$12.99",
        per: "once",
        cta: "Get 3 Reports — $12.99 once",
        href: "/api/pay/checkout?plan=credit-pack",
        terms: "One-time payment. No subscription, nothing renews.",
      },
    ],
  },
];
