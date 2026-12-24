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
  exampleTag: string;
  exampleNote: string;
  start: string;
  startNotReady: string;
  startHint: string;
  working: string;
  resultIdle: string;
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
  thirdsLabel: string;
  thirdsZones: { upper: string; middle: string; lower: string };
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
  pricing: { comingSoon: string; entryOffer: string; entryTerms: string; resultTitle: string; resultBullets: string[]; freeKeeps: string; paidNote: string };
  report: { codeLabel: string; redeem: string; loading: string; notFound: string; alreadyUsed: string; signIn: string; signOut: string; remaining: (n: number) => string; noReports: string; redeemed: string; enterCode: string; notYet: string; tryFree: string };
  chrome: { support: string; yourReport: string; pricing: string; privacy: string; terms: string; cookies: string; refunds: string; faceTests: string; guides: string; copyright: string };
  account: { loading: string; signInError: string; signInLead: string; accountLabel: string; planLabel: string; quotaLabel: string; savedLabel: string; noSaved: string; manage: string; viewPlans: string };
};

const en: Omit<UiStrings, "language" | "t"> = {
  toolLabel: "Face rating tool",
  photoLabel: "Your photo",
  choosePhoto: "Choose a photo",
  choosePhotoVerb: "Choose your photo",
  dropHint: "Front-facing, one face, good light. JPG or PNG up to {mb} MB. It never leaves this device.",
  sample: "Try the sample photo",
  sampleLoading: "Loading the sample photo",
  exampleTag: "Sample",
  exampleNote: "Real runs of this test on its sample photos — try one yourself above.",
  start: "Rate my face",
  startNotReady: "Add your photo first",
  startHint: "Add a photo to start",
  working: "Working",
  resultIdle: "Your score, the sub-scores and the drawing on your photo land here once the test runs.",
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
  names: { "Face length: width": "Face length: width", "Nose to mouth width": "Nose to mouth width", "Eye width to nose width": "Eye width to nose width", "Lip to chin: nose to lip": "Lip to chin: nose to lip", brows: "Brows", "eye corners": "Eye corners", eyelids: "Eyelids", cheeks: "Cheeks", jawline: "Jawline", "mouth corners": "Mouth corners", nostrils: "Nostrils" },
  symmetry: "Symmetry",
  proportion: "Proportion",
  golden: "Golden ratio",
  verdictBand: (s) => (s >= 80 ? "Striking" : s >= 65 ? "Above average" : s >= 50 ? "Average" : s >= 35 ? "Below average" : "Unusual"),
  drawnOnPhoto: "Drawn on your photo", legendCentre: "The amber line is your face's centre.", legendPairs: "Teal pairs match well; coral pairs differ most.", against: "against", leftRight: (name, l, r) => `${name}: left ${l}%, right ${r}%`,
  symmetryNote: "How closely the left and right halves of your face mirror each other.",
  proportionNote: "How the lengths of your face's three zones compare.",
  goldenNote: "How close your proportions sit to the golden ratio references.",
  thirdsLabel: "Facial thirds",
  thirdsZones: { upper: "upper", middle: "middle", lower: "lower" },
  tiltWarning: "Your head is tilted in this photo, which lowers the symmetry score. A straight-on shot reads fairer.",
  yawWarning: "Your face is turned away from the camera, which lowers the score. A front-facing shot reads fairer.",
  goodPosing: "Your face is square to the camera, so this reading is a fair one.",
  entertainmentOnly: "For entertainment only. This is not a medical or psychological assessment.",
  downloadPhoto: "Download this photo",
  errors: {
    noFace: "No face found. Use a front-facing photo with one face and good light.",
    unreadable: "We couldn't read that file as an image. Try a JPG or PNG photo.",
    tooLarge: "This picture is over {mb} MB. Choose a smaller one.",
    modelUnavailable: "The face model could not load. Check your connection and try again.",
  },
  maxPhotoMb: 12,
  menuLabel: "Menu",
  skipToContent: "Skip to content",
  contact: { emailLabel: "Your email", messageLabel: "Your message", send: "Send message", sending: "Sending", sent: "Your message was stored. You will get a reply at the email you gave.", failed: "Your message could not be stored. Please try again.", invalid: "Add a message and a valid email." },
  report: { codeLabel: "Friend code", redeem: "Open the report", loading: "Opening", notFound: "No report matches this code. Check it and try again.", alreadyUsed: "This code has already been used.", signIn: "Sign in with Google to open your reports", signOut: "Sign out", remaining: (n) => `${n} ${n === 1 ? "report" : "reports"} left on this account`, noReports: "This account has no reports yet.", redeemed: "Code redeemed.", enterCode: "Enter a friend code first.", notYet: "Deep Reports and friend codes are not open yet: the site launches free first, and every face test on it needs no account. When paid reports open, they will appear on this page.", tryFree: "Take the free test" },
  pricing: {
    comingSoon: "Coming soon",
    entryOffer: "Start Pro — $2 for your first month",
    entryTerms: "Then $4.99 a month. Cancel anytime.",
    resultTitle: "Want every measurement explained?",
    resultBullets: ["5 deep report credits every month", "Your first month is $2, then $4.99 a month", "Full result history saved to your account"],
    freeKeeps: "The score on screen stays free — the plan is only for the written reports.",
    paidNote: "Free keeps the full test with no limit: a 0–100 score, the sub-scores, a short reading, and the drawing on your photo. Pro adds deep report credits — $2 for your first month, then $4.99 a month for 5 credits monthly; Studio gives 20 a month plus friend codes. A Credit Pack is $12.99 once for 3 reports that never expire.",
  },
  chrome: { support: "Support", yourReport: "Your report", pricing: "Pricing", privacy: "Privacy", terms: "Terms", cookies: "Cookies", refunds: "Refunds", faceTests: "Face tests", guides: "Guides", copyright: "Attractiveness Test" },
  account: { loading: "Checking your account", signInError: "Your account could not be checked. Refresh the page and try again.", signInLead: "Sign in to see your plan, your report credits and your saved reports.", accountLabel: "Account", planLabel: "Plan", quotaLabel: "Report credits left", savedLabel: "Saved reports", noSaved: "None yet — reports you buy appear here", manage: "Manage subscription", viewPlans: "View plans" },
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
