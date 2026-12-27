// The pricing ladder the owner set (2026-12-25: "pricing 页,我希望有free、pro、studio和credit pack 这4种，
// 其中pro和studio有月付和年付"; Pro first month $2, renewal back at the preset price). One free tier,
// two subscription tiers with monthly and annual billing, one one-off credit pack. The single Deep Report
// entry offer on the tool keeps its own checkout plan (see backend/api.mjs).
export type BillingCycle = "monthly" | "annual";

export type Billing = {
  /** The checkout plan id the Worker charges with. */
  planId: string;
  price: string;
  per: string;
  terms: string;
  /** First-period intro price, exactly what checkout charges the first time. */
  intro?: { price: string; note: string; offer: string };
};

export type Tier = {
  id: "free" | "pro" | "studio" | "credit-pack";
  name: string;
  gain: string;
  benefits: string[];
  featured?: boolean;
  free?: { cta: string; href: string; terms: string };
  monthly?: Billing;
  annual?: Billing;
  once?: { planId: string; price: string; cta: string; terms: string };
};

export const FREE_BENEFITS = [
  "Full test: overall 0–100 score with its component breakdown",
  "Annotated landmark overlay and per-component explanations",
  "Saveable, shareable result card",
  "Retest with new photos as often as you like",
  "No sign-up; your photo never leaves your device",
];

export const ANNUAL_SAVE = "Save 37%";

export const TIERS: Tier[] = [
  {
    id: "free",
    name: "Free",
    gain: "See your score and what moves it, without an account.",
    benefits: FREE_BENEFITS,
    free: { cta: "Take the free test", href: "/", terms: "Runs in your browser. No account and no cap." },
  },
  {
    id: "pro",
    name: "Pro",
    gain: "Keep the full written report coming, month after month.",
    benefits: [
      "4 Deep Reports every month; the annual plan includes 48 for the year",
      "Each measurement explained in full, 30+ details beyond the free breakdown",
      "Full written report delivered instantly as a page on this site",
      "Cancel any time; reports already granted stay yours",
      "7-day full refund",
    ],
    featured: true,
    monthly: {
      planId: "pro-monthly",
      price: "$7.99",
      per: "/month",
      terms: "Billed monthly. $2 for your first month, then $7.99. Cancel any time.",
      intro: { price: "$2", note: "$2 first month, then $7.99", offer: "pro-first-month-2" },
    },
    annual: {
      planId: "pro-annual",
      price: "$59.99",
      per: "/year",
      terms: "Billed once a year — two months free against monthly. Cancel any time.",
    },
  },
  {
    id: "studio",
    name: "Studio",
    gain: "For creators who rate a whole set of photos and share reports.",
    benefits: [
      "12 Deep Reports every month; the annual plan includes 120 for the year",
      "2 friend codes: a friend gets a report free",
      "Everything in Pro: full written reports delivered as pages on this site",
      "Cancel any time; reports already granted stay yours",
      "7-day full refund",
    ],
    monthly: {
      planId: "studio-monthly",
      price: "$19.99",
      per: "/month",
      terms: "Billed monthly. Cancel any time.",
    },
    annual: {
      planId: "studio-annual",
      price: "$149.99",
      per: "/year",
      terms: "Billed once a year — two months free against monthly. Cancel any time.",
    },
  },
  {
    id: "credit-pack",
    name: "Credit Pack",
    gain: "A few reports without a subscription, bought once.",
    benefits: [
      "3 Deep Reports that never expire",
      "Costs less than buying three Deep Reports one at a time",
      "2 friend codes so friends get a report free",
      "7-day full refund",
    ],
    once: {
      planId: "credit-pack",
      price: "$12.99",
      cta: "Get the Credit Pack — $12.99 once",
      terms: "One-time payment. No subscription, nothing renews.",
    },
  },
];
