/** Public prices. Amounts are US cents. Intro applies only to the first Pro month. */

export type Billing = "month" | "year" | "once";

export type PlanOffer = {
  id: string;
  name: string;
  billing: Billing;
  /** Checkout plan id. */
  planId: string;
  amountCents: number;
  /** Amount charged on later periods. Equals amountCents when there is no intro. */
  renewalCents: number;
  intro: boolean;
  reports: number;
  pdfEmail: boolean;
  priceLabel: string;
  periodLabel: string;
  billedLabel: string;
  terms: string;
  href: string;
};

export type PublicPlan = {
  id: "free" | "pro" | "studio" | "credit-pack" | "deep-report" | "reports-3-pack";
  name: string;
  featured?: boolean;
  quiet?: boolean;
  switchable: boolean;
  benefits: string[];
  gain: string;
  cta: string;
  offers: PlanOffer[];
};

const PRO_MONTH = "/api/pay/checkout?plan=pro-monthly&offer=pro-first-month-2";
const PRO_YEAR = "/api/pay/checkout?plan=pro-annual";
const STUDIO_MONTH = "/api/pay/checkout?plan=studio-monthly";
const STUDIO_YEAR = "/api/pay/checkout?plan=studio-annual";
const PACK = "/api/pay/checkout?plan=credit-pack";
const DEEP = "/api/pay/checkout?plan=deep-report";
const THREE = "/api/pay/checkout?plan=reports-3-pack";

export const PLANS: PublicPlan[] = [
  {
    id: "free",
    name: "Free",
    quiet: true,
    switchable: false,
    gain: "The on-device score, with no account and no limit.",
    benefits: [
      "On-device attractiveness score",
      "Symmetry, proportion and golden-ratio marks",
      "Retest as often as you like",
    ],
    cta: "Start the free test",
    offers: [
      {
        id: "free",
        name: "Free",
        billing: "once",
        planId: "free",
        amountCents: 0,
        renewalCents: 0,
        intro: false,
        reports: 0,
        pdfEmail: false,
        priceLabel: "$0",
        periodLabel: "",
        billedLabel: "",
        terms: "Free stays free. The written report is a paid add-on.",
        href: "/#start-now",
      },
    ],
  },
  {
    id: "pro",
    name: "Pro",
    featured: true,
    switchable: true,
    gain: "8 written face-analysis reports each month.",
    benefits: [
      "Written face-analysis report from your measurements",
      "8 reports per month",
      "First month $2.00, then $5.99/month",
    ],
    cta: "Get Pro",
    offers: [
      {
        id: "pro-monthly",
        name: "Pro",
        billing: "month",
        planId: "pro-monthly",
        amountCents: 200,
        renewalCents: 599,
        intro: true,
        reports: 8,
        pdfEmail: false,
        priceLabel: "$2.00",
        periodLabel: "first month",
        billedLabel: "then $5.99/month",
        terms: "Intro price is the first month only. Renewal returns to $5.99/month and continues until you cancel.",
        href: PRO_MONTH,
      },
      {
        id: "pro-annual",
        name: "Pro",
        billing: "year",
        planId: "pro-annual",
        amountCents: 4788,
        renewalCents: 4788,
        intro: false,
        reports: 8,
        pdfEmail: false,
        priceLabel: "$3.99",
        periodLabel: "/month",
        billedLabel: "$47.88 billed once a year",
        terms: "$47.88 is billed once a year. That is $3.99 per month. Renews at $47.88/year until you cancel. 8 reports per month.",
        href: PRO_YEAR,
      },
    ],
  },
  {
    id: "studio",
    name: "Studio",
    switchable: true,
    gain: "40 written reports each month, plus a PDF by email.",
    benefits: [
      "Written face-analysis report from your measurements",
      "40 reports per month",
      "PDF of each report by email",
    ],
    cta: "Get Studio",
    offers: [
      {
        id: "studio-monthly",
        name: "Studio",
        billing: "month",
        planId: "studio-monthly",
        amountCents: 1499,
        renewalCents: 1499,
        intro: false,
        reports: 40,
        pdfEmail: true,
        priceLabel: "$14.99",
        periodLabel: "/month",
        billedLabel: "",
        terms: "Billed $14.99 every month until you cancel. No intro price. 40 reports per month, each with a PDF by email.",
        href: STUDIO_MONTH,
      },
      {
        id: "studio-annual",
        name: "Studio",
        billing: "year",
        planId: "studio-annual",
        amountCents: 11988,
        renewalCents: 11988,
        intro: false,
        reports: 40,
        pdfEmail: true,
        priceLabel: "$9.99",
        periodLabel: "/month",
        billedLabel: "$119.88 billed once a year",
        terms: "$119.88 is billed once a year. That is $9.99 per month. Renews at $119.88/year until you cancel. 40 reports per month, each with a PDF by email.",
        href: STUDIO_YEAR,
      },
    ],
  },
  {
    id: "credit-pack",
    name: "Credit Pack",
    switchable: false,
    gain: "5 report credits, one payment, no subscription.",
    benefits: [
      "5 written face-analysis reports",
      "Credits do not expire",
      "Usable without a subscription",
    ],
    cta: "Buy 5 credits — $9.99",
    offers: [
      {
        id: "credit-pack",
        name: "Credit Pack",
        billing: "once",
        planId: "credit-pack",
        amountCents: 999,
        renewalCents: 999,
        intro: false,
        reports: 5,
        pdfEmail: false,
        priceLabel: "$9.99",
        periodLabel: "once",
        billedLabel: "5 credits, no expiry",
        terms: "One-time purchase of 5 report credits. Not a subscription. Nothing renews. Credits do not expire and work without a plan.",
        href: PACK,
      },
    ],
  },
  {
    id: "deep-report",
    name: "Deep Report",
    switchable: false,
    gain: "One written report that explains every measurement on this photo.",
    benefits: [
      "One written face-analysis report",
      "Every measurement explained once",
      "Delivered on the report page",
    ],
    cta: "Get Deep Report",
    offers: [
      {
        id: "deep-report",
        name: "Deep Report",
        billing: "once",
        planId: "deep-report",
        amountCents: 799,
        renewalCents: 799,
        intro: false,
        reports: 1,
        pdfEmail: false,
        priceLabel: "$7.99",
        periodLabel: "once",
        billedLabel: "1 written report",
        terms: "One-time purchase of one written report. Not a subscription. Nothing renews.",
        href: DEEP,
      },
    ],
  },
  {
    id: "reports-3-pack",
    name: "3 Reports",
    switchable: false,
    gain: "Three written reports, one payment, to share with friends.",
    benefits: [
      "3 written face-analysis reports",
      "Lower price per report than one Deep Report",
      "One payment, no subscription",
    ],
    cta: "Get 3 Reports",
    offers: [
      {
        id: "reports-3-pack",
        name: "3 Reports",
        billing: "once",
        planId: "reports-3-pack",
        amountCents: 1299,
        renewalCents: 1299,
        intro: false,
        reports: 3,
        pdfEmail: false,
        priceLabel: "$12.99",
        periodLabel: "once",
        billedLabel: "3 written reports",
        terms: "One-time purchase of three written reports. Not a subscription. Nothing renews.",
        href: THREE,
      },
    ],
  },
];

export function offerByPlanId(planId: string): PlanOffer | undefined {
  for (const plan of PLANS) {
    const found = plan.offers.find((offer) => offer.planId === planId);
    if (found) return found;
  }
  return undefined;
}
