// Provenance for the home page's example decks: runs the real browser tool on the
// site's own sample photos and records what it printed. Re-run after any engine
// change: node checks/compute-example.mjs (needs the built site on $SHIPSITE_URL or localhost:4173).
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";

const BASE = process.env.SHIPSITE_URL || "http://localhost:4173/";
const out = [];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on("pageerror", (e) => console.error("pageerror:", e.message));
await page.goto(BASE, { waitUntil: "load" });

async function capture(src, label, alt) {
  await page.waitForSelector(".at-tool .at-reading", { timeout: 150000 });
  const overall = Number(await page.textContent(".at-tool .at-dial-text b"));
  const band = (await page.textContent(".at-tool .at-band")).trim();
  const subs = await page.$$eval(".at-tool .at-subs .at-sub", (els) =>
    els.map((e) => ({
      label: e.querySelector("span")?.textContent?.trim() ?? "",
      value: Number(e.querySelector("b")?.textContent?.trim() ?? 0),
    }))
  );
  out.push({ src, label, alt, overall, band, subs });
  console.log("captured", label, overall, band, JSON.stringify(subs));
}

// 1) the tool's own sample photo, via the button a visitor would press
await page.click("[data-sample-photo]");
await capture("/images/sample-face.jpg", "Sample: daylight selfie", "The site's sample daylight selfie photo, scored by the test");

// 2) the second sample photo through the same engine
await page.setInputFiles(".at-tool input[type=file]", "public/images/sample-face-2.jpg");
await page.click(".at-tool button.ss-primary");
await capture("/images/sample-face-2.jpg", "Sample: second portrait", "The site's second sample portrait photo, scored by the test");

await browser.close();
const doc = {
  generatedBy: "checks/compute-example.mjs",
  note: "Scores produced by the real browser tool on the site's own sample photos.",
  samples: out,
};
writeFileSync("lib/datasets/example-results.json", JSON.stringify(doc, null, 2) + "\n");
console.log("WROTE lib/datasets/example-results.json");
