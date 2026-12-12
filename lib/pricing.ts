// The pricing contract's ladder, as the pages show it: one free tier and two one-time reports. No subscription.
export type Plan = {
  id: string;
  name: string;
  priceLabel: string;
  per?: string;
  gain: string;
  benefits: string[];
  cta: string;
  hrefFree?: string;
  terms: string;
  featured?: boolean;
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
    id: "deep-report",
    name: "Deep Report",
    priceLabel: "$7.99",
    gain: "Every measurement explained in full, not just the summary.",
    benefits: [
      "One Deep Report: each measurement read in depth",
      "30+ measurement details beyond the free breakdown",
      "Web report instantly, plus a PDF emailed to you",
      "7-day full refund",
    ],
    cta: "Get Deep Report — $7.99 once",
    terms: "One-time payment. No subscription, nothing renews.",
    featured: true,
  },
  {
    id: "reports-3-pack",
    name: "3 Reports",
    priceLabel: "$12.99",
    gain: "Compare photos or test with friends with three Deep Reports in one purchase.",
    benefits: [
      "3 Deep Reports that never expire",
      "Costs less than buying three Deep Reports one at a time",
      "2 friend codes so friends get a report free",
      "7-day full refund",
    ],
    cta: "Get Deep Report — $7.99 once",
    terms: "One-time payment. No subscription, nothing renews.",
  },
];
