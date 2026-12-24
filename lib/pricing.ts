// The pricing contract as the owner revised it (2026-12-24): the browser test is free,
// Pro and Studio are subscriptions with monthly and yearly billing, and a Credit Pack is
// the one-time option for a few reports without a recurring plan. Pro's first month is $2
// for new customers, then the regular price renews. These ids are the plan ids the
// Worker's /api/pay/checkout charges with, so pages and backend must agree on them.
export type Period = "monthly" | "annual" | "once";

export type Plan = {
  /** The plan id the checkout URL and the Worker share. */
  id: string;
  name: string;
  /** The big price on the card: what a buyer is charged today. */
  priceLabel: string;
  /** What the big price buys, next to it: "a month", "first month", "a month, billed yearly". */
  per?: string;
  period: Period;
  gain: string;
  benefits: string[];
  cta: string;
  hrefFree?: string;
  /** Price terms under the button: renewal price, billing note, savings. */
  terms: string;
  featured?: boolean;
  /** The funnel offer this card leads with, when it has one of its own. */
  offer?: { id: string };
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
    period: "once",
    gain: "See your score and what moves it, without an account.",
    benefits: FREE_BENEFITS,
    cta: "Take the free test",
    hrefFree: "/",
    terms: "Runs in your browser. No account and no cap.",
  },
  {
    id: "pro",
    name: "Pro",
    priceLabel: "$2",
    per: "first month",
    period: "monthly",
    gain: "Every measurement explained, five deep reports a month.",
    benefits: [
      "5 deep report credits added every month",
      "Each credit: your score broken down on an annotated photo",
      "All result history saved to your account",
      "Your first month is $2; renews at $4.99 a month",
    ],
    cta: "Start Pro — $2 first month",
    terms: "Then $4.99 a month. Cancel anytime.",
    featured: true,
    offer: { id: "pro-intro" },
  },
  {
    id: "pro-annual",
    name: "Pro yearly",
    priceLabel: "$4.08",
    per: "a month, billed yearly",
    period: "annual",
    gain: "The same Pro, twelve months for the price of ten.",
    benefits: [
      "60 deep report credits added on each yearly payment",
      "Each credit: your score broken down on an annotated photo",
      "All result history saved to your account",
    ],
    cta: "Start Pro yearly",
    terms: "$49 billed yearly. Save 18% against paying monthly.",
  },
  {
    id: "studio",
    name: "Studio",
    priceLabel: "$9.99",
    per: "a month",
    period: "monthly",
    gain: "Twenty deep reports a month, plus friend codes to share.",
    benefits: [
      "20 deep report credits added every month",
      "2 friend codes every month, so a friend gets a report free",
      "All result history saved to your account",
      "Everything in Pro",
    ],
    cta: "Start Studio — $9.99 a month",
    terms: "Renews monthly. Cancel anytime.",
  },
  {
    id: "studio-annual",
    name: "Studio yearly",
    priceLabel: "$8.25",
    per: "a month, billed yearly",
    period: "annual",
    gain: "The same Studio, twelve months for the price of ten.",
    benefits: [
      "240 deep report credits added on each yearly payment",
      "24 friend codes a year, so a friend gets a report free",
      "All result history saved to your account",
    ],
    cta: "Start Studio yearly",
    terms: "$99 billed yearly. Save 17% against paying monthly.",
  },
  {
    id: "credit-pack",
    name: "Credit Pack",
    priceLabel: "$12.99",
    per: "once",
    period: "once",
    gain: "Reports without a subscription: pay once, use them whenever.",
    benefits: [
      "3 deep report credits that never expire",
      "2 friend codes so friends get a report free",
      "Costs less than buying three reports one at a time",
    ],
    cta: "Buy a Credit Pack — $12.99 once",
    terms: "One-time payment. Nothing renews.",
  },
];

/**
 * The entry offer every paywall moment leads with: Pro's $2 first month, the
 * lowest-friction paid way into the site. The Worker applies the store coupon only
 * to a buyer's first subscription, so renewal always charges the regular price.
 */
export const ENTRY_OFFER = {
  id: "pro-intro",
  tierId: "pro",
  button: "Start Pro — $2 for your first month",
  terms: "Then $4.99 a month. Cancel anytime.",
  href: "/api/pay/checkout?plan=pro",
} as const;
