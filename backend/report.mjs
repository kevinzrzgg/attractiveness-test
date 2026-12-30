// The report composer: a signed-in visitor's measurement vector becomes a written analysis,
// deterministically, on this site's own Worker. No model, no external key: the same vector always
// reads the same. Every fact it states is the engine's own (lib/face/measure.ts):
//   - overall score = symmetry*0.4 + proportion*0.3 + golden*0.3, sub-scores clamped between 1 and 99;
//   - proportion = thirds*0.55 + balance*0.45; golden = four classical ratios*0.8 + thirds*0.2;
//   - symmetry = 100*exp(-(meanGap/0.062)^1.25): a mean gap of 6.2% of face width lands near 37;
//   - each ratio's deviation is |value - target|/target/0.4, clamped 0..1, so 1.0 = 40% off;
//   - pairs, roll and yaw are shares of face width / degrees / nose-offset from the centre line.

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const f2 = (n) => (Math.round(n * 100) / 100).toFixed(2);
const pct = (n) => `${Math.round(Math.abs(n) * 100)}%`;
const bandOf = (score) => (score >= 80 ? "Striking" : score >= 65 ? "Above average" : score >= 50 ? "Average" : score >= 35 ? "Below average" : "Unusual");

function isNum(v) {
  return typeof v === "number" && Number.isFinite(v);
}

// A vector is accepted only when it is complete and in range: the composer never prints a
// number it cannot stand behind.
export function readVector(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const scalars = [raw.score, raw.symmetry, raw.proportion, raw.golden];
  if (!scalars.every(isNum) || !isNum(raw.roll) || !isNum(raw.yaw)) return null;
  if (scalars.some((s) => s < 0 || s > 100) || raw.roll < -45 || raw.roll > 45 || raw.yaw < 0 || raw.yaw > 1) return null;
  if (!Array.isArray(raw.ratios) || !Array.isArray(raw.pairs) || !raw.ratios.length || !raw.pairs.length) return null;
  const ratios = raw.ratios.slice(0, 8);
  const pairs = raw.pairs.slice(0, 16);
  for (const r of ratios) {
    if (!isNum(r.value) || !isNum(r.target) || !isNum(r.deviation) || r.value <= 0 || r.target <= 0 || r.deviation < 0 || r.deviation > 1.5) return null;
    if (typeof r.label !== "string" || r.label.length > 64) return null;
  }
  for (const p of pairs) {
    if (!isNum(p.l) || !isNum(p.r) || !isNum(p.gap) || Math.abs(p.l) > 2 || Math.abs(p.r) > 2 || Math.abs(p.gap) > 2) return null;
    if (typeof p.name !== "string" || p.name.length > 40) return null;
  }
  return {
    score: raw.score,
    symmetry: raw.symmetry,
    proportion: raw.proportion,
    golden: raw.golden,
    roll: raw.roll,
    yaw: raw.yaw,
    ratios: ratios.map((r) => ({ label: r.label, value: r.value, target: r.target, deviation: r.deviation })),
    pairs: pairs.map((p) => ({ name: p.name, l: p.l, r: p.r, gap: p.gap })),
    mode: raw.mode === "symmetry" || raw.mode === "golden" ? raw.mode : "attractiveness",
  };
}

export function composeReport(vector) {
  const lead = vector.mode === "symmetry"
    ? { name: "symmetry score", value: vector.symmetry }
    : vector.mode === "golden"
      ? { name: "golden ratio score", value: vector.golden }
      : { name: "overall score", value: vector.score };
  const band = bandOf(lead.value);
  const ranked = [...vector.ratios].sort((a, b) => a.deviation - b.deviation);
  const best = ranked[0];
  const worst = ranked[ranked.length - 1];
  const meanGap = vector.pairs.reduce((sum, p) => sum + Math.abs(p.gap), 0) / vector.pairs.length;
  const worstPair = [...vector.pairs].sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap))[0];

  const sections = [];

  const overall = [
    `Your ${lead.name} of ${Math.round(lead.value)} puts this photo in the ${band} band. The score weighs symmetry 40%, facial proportion 30% and golden ratios 30%: your symmetry reads ${Math.round(vector.symmetry)}, proportion ${Math.round(vector.proportion)} and golden ratios ${Math.round(vector.golden)}.`,
  ];
  if (best && worst && best !== worst) {
    overall.push(`The ratio that pulls your result up most is ${best.label.toLowerCase()} at ${f2(best.value)} against the classical target of ${f2(best.target)}; the one that holds it down most is ${worst.label.toLowerCase()} at ${f2(worst.value)} against ${f2(worst.target)}.`);
  }
  overall.push("The engine never prints a perfect 100: its sub-scores are clamped between 1 and 99, so every result leaves room for a face that fits the classical reference a little closer.");
  sections.push({ title: "Your overall score", body: overall.join("\n\n") });

  const proportions = vector.ratios.map((r) => {
    const off = Math.round(clamp(r.deviation, 0, 1) * 40);
    const verdict = r.deviation <= 0.1
      ? "well within the range most faces show"
      : r.deviation <= 0.35
        ? "a modest step away from the reference"
        : "the furthest from the classical reference";
    return `${r.label} reads ${f2(r.value)} against the classical target of ${f2(r.target)} — about ${off}% off the reference, ${verdict}.`;
  }).join("\n\n");
  sections.push({ title: "Every proportion, one by one", body: proportions });

  const symmetry = [];
  if (worstPair) {
    symmetry.push(`The widest gap sits at your ${worstPair.name.toLowerCase()}: the left side reads ${pct(worstPair.l)} of face width from the centre line, the right ${pct(worstPair.r)} — a difference of ${pct(worstPair.gap)}.`);
  }
  symmetry.push(`Your symmetry score of ${Math.round(vector.symmetry)} is the engine's curve over the mean gap between mirrored points: a mean gap of 6.2% of face width lands near a score of 37, and every step smaller rises steeply from there. Your mean gap reads ${pct(meanGap)} of face width.`);
  sections.push({ title: "Symmetry, point by point", body: symmetry.join("\n\n") });

  const reading = [];
  if (Math.abs(vector.roll) >= 3) {
    reading.push(`Your eye line tilts by about ${Math.round(Math.abs(vector.roll))} degrees in this photo; the engine levels the photograph before measuring, but a straight-on shot still gives the cleanest read.`);
  }
  if (vector.yaw >= 0.5) {
    reading.push(`Your nose sits about ${pct(vector.yaw * 0.09)} of face width off the centre line, so the face is turned away from front-on: a front-facing photograph gives the steadiest read.`);
  }
  reading.push("This report reads the geometry of one photograph — lines and distances, not expression, grooming, style or anything else a camera cannot see. It is entertainment: a curiosity about proportion, never a judgement of a person.");
  reading.push("Try another photo any time: run the test again and press Write my full report, and this page opens the newest result. Every report you have written stays on your account.");
  sections.push({ title: "How to read this result", body: reading.join("\n\n") });

  return { lead: lead.name, score: Math.round(lead.value), band, sections };
}
