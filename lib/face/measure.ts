// The face measurement engine: pure maths on 478 face landmarks (the MediaPipe Face Landmarker layout).
// Everything runs in the visitor's browser; nothing here reads the network or the site's config.
//
// Landmark indices used (right = the subject's right, which is on the left of the picture):
//   oval sides 234 / 454, forehead top 10, chin 152, nose tip 1, nose base 2,
//   alar (nostril outer) 48 / 278, mouth corners 61 / 291, upper lip 0, lower lip 17,
//   brows outer 70 / 334, mid 105 / 300, inner 107 / 336.

export type Pt = { x: number; y: number; z: number };

export type Landmarks = Pt[];

export type Ratio = {
  id: string;
  /** Distance name, shown as the label on the photo ("Face length: width"). */
  label: string;
  a: [number, number];
  b: [number, number];
  value: number;
  /** The reference the ratio is read against. */
  target: number;
  /** 0 when on target, 1 when 40% or more off it. */
  deviation: number;
};

export type Pair = { name: string; r: number; l: number; gap: number }; // r, l: each side's distance from the centre line, as a share of face width

export type Third = { name: string; length: number };

export type FaceMeasure = {
  score: number;
  symmetry: number;
  proportion: number;
  golden: number;
  /** Degrees the eye line tilts (roll). */
  roll: number;
  /** 0 front-facing, 1 a strong turn. */
  yaw: number;
  pairs: Pair[];
  thirds: Third[];
  ratios: Ratio[];
  /** Points for the drawing: centre line ends and the face box. */
  centre: { x: number; y: number; dx: number; dy: number };
  width: number;
};

export const GOLDEN = 1.618;

const SYMMETRY_PAIRS: Array<[number, number, string]> = [
  [70, 334, "brows"], [105, 300, "brows"], [107, 336, "brows"],
  [33, 263, "eye corners"], [133, 362, "eye corners"], [159, 386, "eyelids"], [145, 374, "eyelids"],
  [50, 280, "cheeks"], [205, 425, "cheeks"], [172, 397, "jawline"], [132, 361, "jawline"], [58, 288, "jawline"],
  [61, 291, "mouth corners"], [48, 278, "nostrils"], [142, 371, "cheeks"],
];

function dist(p: Pt, q: Pt): number {
  return Math.hypot(p.x - q.x, p.y - q.y);
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function ratio(id: string, label: string, a: [number, number], b: [number, number], value: number, target: number): Ratio {
  return { id, label, a, b, value, target, deviation: clamp(Math.abs(value - target) / target / 0.4, 0, 1) };
}

/** Measure one face. `points` are in image pixels; `width`/`height` normalise against the picture. */
export function measureFace(points: Landmarks): FaceMeasure {
  const p = points;
  const c = { x: (p[234].x + p[454].x) / 2, y: (p[234].y + p[454].y) / 2 };
  const width = dist(p[234], p[454]);
  // Roll: the angle of the line between the eye centres.
  const er = { x: (p[33].x + p[133].x) / 2, y: (p[33].y + p[133].y) / 2 };
  const el = { x: (p[263].x + p[362].x) / 2, y: (p[263].y + p[362].y) / 2 };
  const roll = (Math.atan2(el.y - er.y, el.x - er.x) * 180) / Math.PI;
  const cos = Math.cos((-roll * Math.PI) / 180);
  const sin = Math.sin((-roll * Math.PI) / 180);
  // The face in roll-corrected coordinates, origin at the face centre.
  const q = (i: number) => {
    const dx = p[i].x - c.x;
    const dy = p[i].y - c.y;
    return { x: dx * cos - dy * sin, y: dx * sin + dy * cos };
  };
  const nose = q(1);
  const yaw = clamp(Math.abs(nose.x) / width / 0.09, 0, 1);

  // Symmetry: each mirrored pair compared across the centre line, in units of face width.
  const pairs: Pair[] = SYMMETRY_PAIRS.map(([r, l, name]) => {
    const a = q(r);
    const b = q(l);
    return { name, r: Math.hypot(a.x, a.y) / width, l: Math.hypot(b.x, b.y) / width, gap: (Math.abs(Math.abs(a.x) - Math.abs(b.x)) + Math.abs(a.y - b.y)) / width };
  });
  const merged: Pair[] = [...new Set(pairs.map((x) => x.name))].map((name) => {
    const g = pairs.filter((x) => x.name === name);
    const avg = (f: (x: Pair) => number) => g.reduce((s, x) => s + f(x), 0) / g.length;
    return { name, r: avg((x) => x.r), l: avg((x) => x.l), gap: avg((x) => x.gap) };
  });
  const meanGap = pairs.reduce((s, x) => s + x.gap, 0) / pairs.length;
  const symmetry = Math.round(clamp(100 * Math.exp(-Math.pow(meanGap / 0.062, 1.25)), 1, 99));

  // Vertical thirds: forehead top to brow line, brow line to nose base, nose base to chin.
  const browY = (q(107).y + q(336).y) / 2;
  const thirds: Third[] = [
    { name: "upper", length: Math.abs(browY - q(10).y) },
    { name: "middle", length: Math.abs(q(2).y - browY) },
    { name: "lower", length: Math.abs(q(152).y - q(2).y) },
  ];
  const meanThird = thirds.reduce((s, t) => s + t.length, 0) / 3;
  const thirdSpread = thirds.reduce((s, t) => s + Math.abs(t.length - meanThird), 0) / 3 / meanThird;
  const thirdsScore = 100 * Math.exp(-Math.pow(thirdSpread / 0.28, 1.2));

  // Side balance: the face centre against the midway of the picture's face box (oval), in face widths.
  const leftSide = Math.abs(q(234).x);
  const rightSide = Math.abs(q(454).x);
  const balance = Math.exp(-Math.pow(Math.abs(leftSide - rightSide) / width / 0.05, 1.3)) * 100;

  // Golden ratios.
  const eyeWidth = (dist(p[33], p[133]) + dist(p[362], p[263])) / 2;
  const noseWidth = dist(p[48], p[278]);
  const ratios: Ratio[] = [
    ratio("face", "Face length: width", [10, 152], [234, 454], dist(p[10], p[152]) / width, GOLDEN),
    ratio("mouth", "Nose to mouth width", [61, 291], [48, 278], dist(p[61], p[291]) / noseWidth, GOLDEN),
    // Neoclassical canon: the nose's base width matches one eye's width, so this pair reads against 1, not 1.618.
    ratio("eyes", "Eye width to nose width", [33, 133], [48, 278], eyeWidth / noseWidth, 1),
    ratio("lip", "Lip to chin: nose to lip", [17, 152], [2, 17], dist(p[17], p[152]) / dist(p[2], p[17]), GOLDEN),
  ];
  const ratioScore = (1 - ratios.reduce((s, r) => s + r.deviation, 0) / ratios.length) * 100;
  const golden = Math.round(clamp(ratioScore * 0.8 + thirdsScore * 0.2, 1, 99));

  const proportion = Math.round(clamp(thirdsScore * 0.55 + balance * 0.45, 1, 99));
  const score = Math.round(clamp(symmetry * 0.4 + proportion * 0.3 + golden * 0.3, 1, 99));

  const top = q(10).y;
  const bottom = q(152).y;
  const span = bottom - top || 1;
  // Back to image coordinates: the centre line from a little above the brow to the chin.
  const toImage = (yy: number) => {
    const x = yy * -sin;
    const y = yy * cos;
    return { x: x + c.x, y: y + c.y };
  };
  const a = toImage(top - span * 0.12);
  const b = toImage(bottom + span * 0.04);

  return {
    score, symmetry, proportion, golden, roll, yaw, pairs: merged, thirds, ratios,
    centre: { x: a.x, y: a.y, dx: b.x - a.x, dy: b.y - a.y },
    width,
  };
}

/** The three pairs furthest off the centre line, most uneven first. */
export function worstPairs(m: { pairs: Pair[] }, count = 3): Pair[] {
  return [...m.pairs].sort((x, y) => y.gap - x.gap).slice(0, count);
}

export const RATIO_DECIMALS = 2;
