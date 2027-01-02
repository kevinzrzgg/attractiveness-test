// The words the site's own code writes, in every language the site serves.
// Page copy lives in content/*.json; tool labels, states and errors come from here by key.

export type UiStrings = {
  language: string;
  legendCentre: string; legendPairs: string; against: string; leftRight: (name: string, l: number, r: number) => string;
  t: (key: string, vars?: Record<string, string | number>) => string;
  toolLabel: string;
  photoLabel: string;
  choosePhoto: string;
  choosePhotoVerb: string;
  dropHint: string;
  sample: string;
  sampleLoading: string;
  start: string;
  startNotReady: string;
  startHint: string;
  resultEmpty: string;
  sampleResult: string;
  sampleResultNote: string;
  working: string;
  loadingModel: string;
  detecting: string;
  measuring: string;
  tryAnother: string;
  chooseAnother: string;
  noFaceTitle: string;
  noFaceBody: string;
  noFaceChecks: string[];
  noFaceNext: string;
  outOf: string;
  /** Display names for the measurements the engine reports, keyed by its own labels. */
  names: Record<string, string>;
  symmetry: string;
  proportion: string;
  golden: string;
  verdictBand: (score: number) => string;
  drawnOnPhoto: string;
  symmetryNote: string;
  proportionNote: string;
  goldenNote: string;
  thirdsBands: string;
  thirdsEqual: string;
  thirdsUnequal: string;
  thirdsLengths: (upper: string, middle: string, lower: string) => string;
  tiltWarning: string;
  yawWarning: string;
  goodPosing: string;
  entertainmentOnly: string;
  downloadPhoto: string;
  errors: { noFace: string; unreadable: string; tooLarge: string; modelUnavailable: string };
  maxPhotoMb: number;
  menuLabel: string;
  skipToContent: string;
  footerNote?: string;
  contact: { emailLabel: string; messageLabel: string; send: string; sending: string; sent: string; failed: string; invalid: string };
  pricing: { comingSoon: string; salesPaused: string; paidNote: string; resultTitle: string; resultBullets: string[]; resultButton: string; resultTerms: string; resultWorkaround: string; creditPackBullets: string[]; checkoutRefused: string; checkoutUnreachable: string; checkoutFailed: string; checkoutRetry: string; checkoutNotify: string; checkoutNotified: string; checkoutNotifyContact: string; checkoutContactLink: string };
  report: { codeLabel: string; redeem: string; loading: string; notFound: string; alreadyUsed: string; failed: string; signIn: string; signOut: string; remaining: (n: number) => string; noReports: string; redeemed: string; enterCode: string; notYet: string; tryFree: string; writeMyReport: string; writing: string; reportFailed: string; tryAgain: string; creditReady: string; runTest: string; yourReports: string; openReport: string; writtenOn: (date: string) => string; viewError: string; loadingReport: string; needCredits: string; creditPackButton: string; creditPackTerms: string };
  chrome: { support: string; yourReport: string; pricing: string; privacy: string; terms: string; cookies: string; refunds: string; faceTests: string; copyright: string };
};

const en: Omit<UiStrings, "language" | "t"> = {
  toolLabel: "Face rating tool",
  photoLabel: "Your photo",
  choosePhoto: "Choose a photo",
  choosePhotoVerb: "Choose your photo",
  dropHint: "Front-facing, one face, good light. JPG or PNG up to {mb} MB. It never leaves this device.",
  sample: "Try the sample photo",
  sampleLoading: "Loading the sample photo",
  start: "Rate my face",
  startNotReady: "Add your photo first",
  startHint: "Add a photo to start",
  resultEmpty: "Your result lands here: a score out of 100 with symmetry, proportion and golden-ratio subscores, drawn on your photo.",
  sampleResult: "Sample result",
  sampleResultNote: "— from the demo photo. Upload your own photo for your own score.",
  working: "Working",
  loadingModel: "Loading the face model (about 14 MB, once)",
  detecting: "Finding the face and its 478 points",
  measuring: "Measuring symmetry and proportion",
  tryAnother: "Test another photo",
  chooseAnother: "Choose another photo",
  noFaceTitle: "No face found in this photo",
  noFaceBody: "The test can only measure a face it can see, so there is no score for this picture yet. A photo it can read has:",
  noFaceChecks: ["One face, large enough to fill a good part of the frame", "Eyes looking straight at the camera", "Even light on both sides of the face, nothing covering it"],
  noFaceNext: "Pick a different photo, or see how the result looks with the sample photo.",
  outOf: "out of 100",
  names: { "Face length: width": "Face length: width", "Mouth: nose": "Mouth width: nose width", "Eye gap: eye width": "Gap between the eyes: eye width", "Lip to chin: nose to lip": "Lip to chin: nose to lip", brows: "Brows", "eye corners": "Eye corners", eyelids: "Eyelids", cheeks: "Cheeks", jawline: "Jawline", "mouth corners": "Mouth corners", nostrils: "Nostrils" },
  symmetry: "Symmetry",
  proportion: "Proportion",
  golden: "Golden ratio",
  verdictBand: (s) => (s >= 80 ? "Striking" : s >= 65 ? "Above average" : s >= 50 ? "Average" : s >= 35 ? "Below average" : "Unusual"),
  drawnOnPhoto: "Drawn on your photo", legendCentre: "The coral line is your face's centre.", legendPairs: "Moss-green pairs match well; coral pairs differ the most.", against: "against", leftRight: (name, l, r) => `${name}: left ${l}%, right ${r}%`,
  symmetryNote: "How closely the left and right halves of your face mirror each other.",
  proportionNote: "How the lengths of your face's three zones compare.",
  thirdsBands: "Facial thirds",
  thirdsEqual: "The three bands are equal in length.",
  thirdsUnequal: "The three bands are not equal in length.",
  thirdsLengths: (upper: string, middle: string, lower: string) => `Upper ${upper} · middle ${middle} · lower ${lower} (share of face length).`,
  goldenNote: "How close four of your face's distances sit to their classical targets: 1.618, or 1 for the space between your eyes.",
  tiltWarning: "Your head is tilted in this photo, which lowers the symmetry score. A straight-on shot reads fairer.",
  yawWarning: "Your face is turned away from the camera, which lowers the score. A front-facing shot reads fairer.",
  goodPosing: "Your face is square to the camera, so this reading is a fair one.",
  entertainmentOnly: "For entertainment only. This is not a medical or psychological assessment.",
  downloadPhoto: "Download this photo",
  errors: {
    noFace: "No face found. Use a front-facing photo with one face and good light.",
    unreadable: "This file could not be opened as a picture. Try a JPG or PNG.",
    tooLarge: "This picture is over {mb} MB. Choose a smaller one.",
    modelUnavailable: "The face model could not load. Check your connection and try again.",
  },
  maxPhotoMb: 12,
  menuLabel: "Menu",
  skipToContent: "Skip to content",
  contact: { emailLabel: "Your email", messageLabel: "Your message", send: "Send message", sending: "Sending", sent: "Your message was stored. You will get a reply at the email you gave.", failed: "Your message could not be stored. Please try again.", invalid: "Add a message and a valid email." },
  report: { codeLabel: "Friend code", redeem: "Open the report", loading: "Opening", notFound: "No report matches this code. Check it and try again.", alreadyUsed: "This code has already been used.", failed: "This could not be opened just now. Check your connection and try again.", signIn: "Sign in with Google to open your reports", signOut: "Sign out", remaining: (n) => `${n} ${n === 1 ? "report" : "reports"} left on this account`, noReports: "This account has no reports yet.", redeemed: "Code redeemed.", enterCode: "Enter a friend code first.", notYet: "No reports yet. A Deep Report appears here once your account holds one from the Credit Pack ($12.99 once) or a Pro or Studio plan — see the pricing page. The free test needs no account.", tryFree: "Take the free test", writeMyReport: "Write my full report", writing: "Writing your report…", reportFailed: "Your report could not be written. Check your connection and try again.", tryAgain: "Try again", creditReady: "Your report credit is ready. Run the test, then press Write my full report.", runTest: "Run the test now", yourReports: "Your reports", openReport: "Open", writtenOn: (date) => `Written ${date}`, viewError: "Your report could not be loaded. Check your connection and try again.", loadingReport: "Opening your report…", needCredits: "All the reports on your plan are used. The Credit Pack ($12.99 once) adds 3 that never expire.", creditPackButton: "Add 3 reports — $12.99", creditPackTerms: "One-time purchase, never expires." },
  pricing: {
    comingSoon: "Coming soon",
    salesPaused: "Paid plans are not on sale yet. The free test is fully available and needs no account.",
    paidNote: "The score, sub-scores, measurements and drawing above are your free, complete basic result — no account and nothing held back. The entry offer is Pro: $2 for your first month, then $7.99/month, with 4 Deep Reports a month — each writing every measurement up in full, about 30 details beyond the free score, delivered instantly as a page on this site. Prefer a one-off? The Credit Pack ($12.99 once) buys 3 Deep Reports that never expire. Studio ($19.99/month, or $149.99/year) raises that to 12 a month with 2 friend codes. Full refund within 7 days.",
    resultTitle: "Get the full written report of this face",
    resultBullets: [
      "4 Deep Reports every month, each measurement explained in full — 30+ details beyond this score",
      "Delivered instantly as a page on this site, ready to print or share",
      "Cancel any time; reports already granted stay yours",
    ],
    resultButton: "Get Pro — $2 first month",
    resultTerms: "Then $7.99/month. 7-day full refund. Cancel any time.",
    resultWorkaround: "Your score above is the complete free result — no account, nothing held back.",
    creditPackBullets: ["3 Deep Reports that never expire, each measurement explained in full", "Delivered instantly as a page on this site", "One-time purchase — no subscription"],
    checkoutRefused: "Checkout didn't open because the payment service refused this request just now.",
    checkoutUnreachable: "Checkout didn't open because we couldn't reach the payment service.",
    checkoutFailed: "Checkout didn't open because the payment service returned an error instead of a payment page.",
    checkoutRetry: "Try again",
    checkoutNotify: "Notify me later",
    checkoutNotified: "Noted. We logged that you want to hear when checkout is available again.",
    checkoutNotifyContact: "We couldn't log a reminder in this browser.",
    checkoutContactLink: "Write through the contact page",
  },
  chrome: { support: "Support", yourReport: "Your report", pricing: "Pricing", privacy: "Privacy", terms: "Terms", cookies: "Cookies", refunds: "Refunds", faceTests: "Face tests", copyright: "Attractiveness Test" },
};

export function uiStringsFor(language: string): UiStrings {
  const dict = en;
  const fill = (s: string, vars?: Record<string, string | number>) => (vars ? s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`)) : s);
  return {
    ...dict,
    language,
    dropHint: fill(dict.dropHint, { mb: dict.maxPhotoMb }),
    t: (key, vars) => {
      let node: unknown = dict;
      for (const p of key.split(".")) node = (node as Record<string, unknown>)[p];
      return typeof node === "string" ? fill(node, vars) : key;
    },
  };
}

export function formatMessage(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
}
export function formatNumber(n: number, language = "en", digits = 0): string {
  return new Intl.NumberFormat(language, { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n);
}
export function formatPrice(amount: number, currency = "USD", language = "en"): string {
  return new Intl.NumberFormat(language, { style: "currency", currency }).format(amount);
}
