import type { ReactNode } from "react";

/**
 * Diagrams drawn in code (no stock photography) for the findings that ask every
 * screen of reading text for something the eye can land on. Each figure restates
 * facts already in the page's approved copy; captions stay inside those facts.
 * Colours are the site's own tokens; the mark amber is a darker shade of
 * --amber so a 2px line stays visible on white.
 */
const MARK = "#b9820e";

type FaceProps = { x?: number; y?: number; scale?: number; midline?: boolean };

/** A simple front-facing head in the site's line style. */
function Face({ x = 0, y = 0, scale = 1, midline = false }: FaceProps) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="150" cy="168" rx="92" ry="118" fill="#fff" stroke="var(--teal)" strokeWidth="2" />
      <path d="M126 222 Q150 238 174 222" fill="none" stroke="var(--teal)" strokeWidth="2" />
      <path d="M150 152 L145 192 L158 194" fill="none" stroke="var(--teal)" strokeWidth="2" />
      <circle cx="112" cy="142" r="8" fill="none" stroke="var(--teal)" strokeWidth="2" />
      <circle cx="188" cy="142" r="8" fill="none" stroke="var(--teal)" strokeWidth="2" />
      <path d="M104 118 Q116 112 128 118" fill="none" stroke="var(--teal)" strokeWidth="2" />
      <path d="M172 118 Q184 112 196 118" fill="none" stroke="var(--teal)" strokeWidth="2" />
      {midline ? <line x1="150" y1="32" x2="150" y2="330" stroke={MARK} strokeWidth="2" strokeDasharray="7 6" /> : null}
    </g>
  );
}

function Label({ x, y, text, anchor = "middle", weight = 600, size = 14, fill = "var(--ink)" }: { x: number; y: number; text: string; anchor?: "start" | "middle" | "end"; weight?: number; size?: number; fill?: string }) {
  return <text x={x} y={y} textAnchor={anchor} fontWeight={weight} fontSize={size} fill={fill}>{text}</text>;
}

function Chip({ x, y, w, text }: { x: number; y: number; w: number; text: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height="34" rx="17" fill="#fff" stroke="var(--line)" strokeWidth="1.5" />
      <Label x={x + w / 2} y={y + 22} text={text} size={14} />
    </g>
  );
}

function figure(viewBox: string, caption: string, svg: ReactNode): { viewBox: string; caption: string; svg: ReactNode } {
  return { viewBox, caption, svg };
}

const FIGURES: Record<string, { viewBox: string; caption: string; svg: ReactNode }> = {
  /* Home — photo-tips: what a photo the test can read looks like. */
  "photo-setup": figure(
    "0 0 720 380",
    "One front-facing photo: face the lens, camera at eye height, chin level, light in front of the face.",
    <>
      <rect x="16" y="16" width="688" height="348" rx="12" fill="var(--surface)" />
      <Face x={130} y={20} midline />
      <line x1="130" y1="162" x2="470" y2="162" stroke={MARK} strokeWidth="2" strokeDasharray="7 6" />
      <rect x="470" y="128" width="104" height="68" rx="10" fill="#fff" stroke="var(--teal)" strokeWidth="2" />
      <circle cx="522" cy="162" r="18" fill="none" stroke="var(--teal)" strokeWidth="2" />
      <circle cx="522" cy="162" r="8" fill="var(--teal)" />
      <Label x={522} y={220} text="Camera at eye height" />
      <Label x={522} y={242} text="Face the lens" size={13} weight={400} fill="var(--ink-soft)" />
      <g stroke={MARK} strokeWidth="2.5">
        <line x1="380" y1="60" x2="330" y2="96" />
        <line x1="404" y1="76" x2="356" y2="118" />
        <line x1="356" y1="52" x2="306" y2="80" />
      </g>
      <circle cx="404" cy="52" r="14" fill="var(--amber)" stroke={MARK} strokeWidth="2" />
      <Label x={430} y={100} text="Light in front of the face" anchor="start" />
      <line x1="150" y1="286" x2="440" y2="286" stroke="var(--teal)" strokeWidth="2" strokeDasharray="7 6" />
      <Label x={452} y={291} text="Chin level" anchor="start" />
    </>
  ),

  /* Facial symmetry — normal-unevenness: the offsets a typical face shows. */
  "face-midline": figure(
    "0 0 720 380",
    "A typical face: one brow a touch higher, the jaw a little wider on one side, the nose bending slightly — the small offsets the score reads.",
    <>
      <Face x={240} y={10} midline />
      <circle cx="344" cy="128" r="10" fill="none" stroke={MARK} strokeWidth="2.5" />
      <circle cx="428" cy="118" r="10" fill="none" stroke={MARK} strokeWidth="2.5" />
      <Label x={560} y={120} text="One brow a touch" anchor="start" />
      <Label x={560} y={140} text="higher" anchor="start" />
      <path d="M300 320 L300 340" stroke={MARK} strokeWidth="2.5" />
      <path d="M380 320 L380 340" stroke={MARK} strokeWidth="2.5" />
      <Label x={500} y={336} text="Jaw a little wider on one side" anchor="start" />
      <path d="M420 200 Q426 212 420 224" fill="none" stroke={MARK} strokeWidth="2.5" />
      <Label x={500} y={216} text="Nose bends a little" anchor="start" />
    </>
  ),

  /* Facial symmetry — subscore-vs-proportion: how the 0–100 score is built. */
  "score-weights": figure(
    "0 0 720 240",
    "How the 0–100 score is built: symmetry 40 points, proportions up to 30, the golden ratio the last 30.",
    <>
      <rect x="60" y="70" width="240" height="56" rx="8" fill="var(--teal)" />
      <rect x="300" y="70" width="180" height="56" rx="8" fill="var(--amber)" />
      <rect x="480" y="70" width="180" height="56" rx="8" fill="var(--surface-alt)" stroke="var(--teal)" strokeWidth="2" />
      <Label x={180} y={104} text="Symmetry · 40" fill="#fff" />
      <Label x={390} y={104} text="Proportions · 30" />
      <Label x={570} y={104} text="Golden ratio · 30" />
      <Label x={60} y={160} text="of the 100 points" anchor="start" size={13} weight={400} fill="var(--ink-soft)" />
    </>
  ),

  /* Golden ratio — golden-answer: the four spacing comparisons. */
  "golden-lines": figure(
    "0 0 720 400",
    "The spacing comparisons drawn on the photo: length to width, nose to mouth, eye gap to eye width, nose-to-lip to lip-to-chin — each against its classical reference.",
    <>
      <Face x={200} y={0} scale={1.1} midline />
      <line x1="380" y1="30" x2="380" y2="298" stroke={MARK} strokeWidth="2.5" />
      <line x1="286" y1="150" x2="474" y2="150" stroke={MARK} strokeWidth="2.5" />
      <line x1="330" y1="142" x2="430" y2="142" stroke={MARK} strokeWidth="2.5" />
      <line x1="352" y1="218" x2="408" y2="218" stroke={MARK} strokeWidth="2.5" />
      <line x1="352" y1="242" x2="408" y2="242" stroke={MARK} strokeWidth="2.5" />
      <Chip x={508} y={60} w={190} text="length : width" />
      <Chip x={508} y={130} w={190} text="eye gap : eye width" />
      <Chip x={508} y={200} w={190} text="nose : mouth" />
      <Chip x={508} y={270} w={190} text="nose-to-lip : lip-to-chin" />
    </>
  ),

  /* Golden ratio — phi-origin: where 1.618 comes from. */
  "phi-cut": figure(
    "0 0 720 240",
    "A line cut so that whole : long equals long : short — both about 1.618 : 1.",
    <>
      <rect x="80" y="80" width="346" height="48" rx="6" fill="var(--teal)" />
      <rect x="426" y="80" width="214" height="48" rx="6" fill="var(--amber)" />
      <Label x={253} y={110} text="long" fill="#fff" />
      <Label x={533} y={110} text="short" />
      <path d="M80 64 L80 56 L426 56 L426 64" fill="none" stroke="var(--ink)" strokeWidth="1.5" />
      <Label x={253} y={44} text="whole : long ≈ 1.618" />
      <path d="M426 148 L426 156 L640 156 L640 148" fill="none" stroke="var(--ink)" strokeWidth="1.5" />
      <Label x={533} y={178} text="long : short ≈ 1.618" />
    </>
  ),

  /* Golden ratio — subscore-built: the five ratio items. */
  "score-build": figure(
    "0 0 720 220",
    "The five golden-ratio items: four compare spacing pairs, one compares the facial thirds.",
    <>
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={100 + i * 108} y="70" width="96" height="64" rx="8" fill="var(--teal)" />
      ))}
      <rect x={532} y="70" width="96" height="64" rx="8" fill="var(--amber)" />
      <Label x={340} y={164} text="4 items — spacing pairs against 1.618" anchor="start" size={13} weight={400} fill="var(--ink-soft)" />
      <Label x={532} y={164} text="1 item — the thirds" anchor="start" size={13} weight={400} fill="var(--ink-soft)" />
    </>
  ),

  /* Golden ratio — overlay-reading: the marked photo the tool returns. */
  "overlay-sample": figure(
    "0 0 720 400",
    "The overlay on a returned photo: each comparison marked with its value and the 1.618 target beside it.",
    <>
      <rect x="16" y="16" width="452" height="368" rx="12" fill="var(--teal-deep)" />
      <Face x={90} y={10} scale={0.95} midline={false} />
      <line x1="332" y1="40" x2="332" y2="300" stroke="var(--amber)" strokeWidth="2.5" />
      <line x1="252" y1="150" x2="412" y2="150" stroke="var(--amber)" strokeWidth="2.5" />
      <Chip x={492} y={120} w={210} text="length : width — 1.52" />
      <Chip x={492} y={168} w={210} text="target 1.618" />
    </>
  ),

  /* Attractiveness scale — what-the-scale-measures: the three checks. */
  "three-checks": figure(
    "0 0 720 330",
    "The three drawings on one photo: the symmetry centre line, the proportions thirds, and the golden-ratio spacing marks.",
    <>
      <Face x={10} y={20} scale={0.62} midline />
      <Label x={112} y={296} text="Symmetry" />
      <Label x={112} y={316} text="the centre line" size={12} weight={400} fill="var(--ink-soft)" />
      <Face x={250} y={20} scale={0.62} midline={false} />
      <line x1={330} y1={62} x2={416} y2={62} stroke={MARK} strokeWidth="2.5" />
      <line x1={330} y1={130} x2={416} y2={130} stroke={MARK} strokeWidth="2.5" />
      <Label x={372} y={296} text="Proportions" />
      <Label x={372} y={316} text="the facial thirds" size={12} weight={400} fill="var(--ink-soft)" />
      <Face x={490} y={20} scale={0.62} midline={false} />
      <line x1={548} y1={108} x2={592} y2={108} stroke={MARK} strokeWidth="2.5" />
      <Label x={632} y={296} text="Golden ratio" />
      <Label x={632} y={316} text="the spacing marks" size={12} weight={400} fill="var(--ink-soft)" />
    </>
  ),

  /* Attractiveness scale — one-number-three-drawings: the worked reading. */
  "worked-marking": figure(
    "0 0 720 420",
    "A worked reading: two marked pairs on one side, a short lower zone, spacing marks around the eyes — one plain note per drawing.",
    <>
      <rect x="16" y="16" width="420" height="388" rx="12" fill="var(--surface)" />
      <Face x={90} y={10} scale={0.95} />
      <circle cx="196" cy="145" r="10" fill="none" stroke={MARK} strokeWidth="2.5" />
      <circle cx="200" cy="236" r="10" fill="none" stroke={MARK} strokeWidth="2.5" />
      <path d="M196 145 L286 118" stroke={MARK} strokeWidth="1.5" />
      <path d="M200 236 L290 234" stroke={MARK} strokeWidth="1.5" />
      <rect x="120" y="212" width="244" height="86" fill="var(--amber)" opacity="0.35" />
      <line x1="120" y1="72" x2="364" y2="72" stroke={MARK} strokeWidth="2" strokeDasharray="6 5" />
      <line x1="120" y1="142" x2="364" y2="142" stroke={MARK} strokeWidth="2" strokeDasharray="6 5" />
      <line x1="120" y1="212" x2="364" y2="212" stroke={MARK} strokeWidth="2" strokeDasharray="6 5" />
      <line x1="206" y1="106" x2="232" y2="106" stroke={MARK} strokeWidth="2.5" />
      <Label x={470} y={80} text="Two marked pairs," anchor="start" />
      <Label x={470} y={100} text="one note" anchor="start" />
      <Label x={470} y={220} text="Short lower zone," anchor="start" />
      <Label x={470} y={240} text="one note" anchor="start" />
      <Label x={470} y={360} text="Spacing marks —" anchor="start" />
      <Label x={470} y={380} text="one note" anchor="start" />
    </>
  ),

  /* Attractiveness scale — what-a-score-is-not. */
  "not-a-verdict": figure(
    "0 0 720 180",
    "The number reads the geometry of one photo — not character, worth or health.",
    <>
      <Chip x={60} y={60} w={150} text="✕ Character" />
      <Chip x={230} y={60} w={130} text="✕ Worth" />
      <Chip x={380} y={60} w={140} text="✕ Health" />
      <rect x={540} y={60} width={150} height="34" rx="17" fill="var(--teal)" />
      <Label x={615} y={82} text="✓ Geometry" fill="#fff" />
      <Label x={360} y={140} size={13} weight={400} fill="var(--ink-soft)" text="what one photo of facial geometry can and cannot say" />
    </>
  ),

  /* About — how-to-read-the-result: what a result shows. */
  "result-read": figure(
    "0 0 720 300",
    "One rating from 0–100, the three subscores behind it, and the marks on your photo to check it against.",
    <>
      <circle cx="150" cy="130" r="86" fill="none" stroke="var(--teal)" strokeWidth="3" />
      <path d="M150 44 A86 86 0 0 1 236 130" fill="none" stroke="var(--amber)" strokeWidth="8" />
      <Label x={150} y={122} text="0–100" size={26} />
      <Label x={150} y={148} text="one rating" size={13} weight={400} fill="var(--ink-soft)" />
      {[["Symmetry", 118], ["Proportions", 158], ["Golden ratio", 198]].map(([name, y]) => (
        <g key={String(name)}>
          <Label x={300} y={Number(y) + 5} text={String(name)} anchor="start" size={14} />
          <rect x={430} y={Number(y) - 8} width={200} height="12" rx="6" fill="var(--surface-alt)" />
          <rect x={430} y={Number(y) - 8} width={140} height="12" rx="6" fill="var(--teal)" />
        </g>
      ))}
      <Label x={300} y={252} text="+ the marks on your photo" anchor="start" size={13} weight={400} fill="var(--ink-soft)" />
    </>
  ),

  /* Contact — what-to-write: the four kinds of message. */
  "message-kinds": figure(
    "0 0 720 200",
    "The four kinds of message this form answers — include the details listed with yours.",
    <>
      {["A result that looks wrong", "A report or a friend code", "A payment", "Your data"].map((text, i) => {
        const x = 40 + i * 165;
        return (
          <g key={text}>
            <rect x={x} y={52} width={150} height={92} rx={12} fill="#fff" stroke="var(--line)" strokeWidth="1.5" />
            <circle cx={x + 24} cy={82} r={12} fill="var(--teal)" />
            <text x={x + 24} y={87} textAnchor="middle" fill="#fff" fontSize={13} fontWeight={700}>{i + 1}</text>
            {text.split(" ").reduce<string[][]>((lines, word) => {
              const last = lines[lines.length - 1];
              if (last && (last.join(" ") + " " + word).length <= 16) last.push(word);
              else lines.push([word]);
              return lines;
            }, []).map((line, j) => (
              <Label key={j} x={x + 75} y={112 + j * 18} text={line.join(" ")} size={12} weight={600} />
            ))}
          </g>
        );
      })}
    </>
  ),

  /* Pricing — the saveable, shareable result card. */
  "result-card": figure(
    "0 0 720 400",
    "The result card each test returns — save it or share it.",
    <>
      <rect x="120" y="16" width="480" height="368" rx="16" fill="#fff" stroke="var(--line)" strokeWidth="2" />
      <rect x="120" y="16" width="480" height="56" rx="16" fill="var(--teal)" />
      <rect x="120" y="48" width="480" height="24" fill="var(--teal)" />
      <Label x={148} y={50} text="Attractiveness Test" anchor="start" fill="#fff" />
      <rect x="148" y="92" width="200" height="264" rx="10" fill="var(--surface)" />
      <Face x={130} y={120} scale={0.62} midline={false} />
      <line x1={255} y1={130} x2={255} y2={300} stroke="var(--amber)" strokeWidth="2.5" />
      <circle cx="492" cy="160" r="52" fill="none" stroke="var(--teal)" strokeWidth="3" />
      <path d="M492 108 A52 52 0 0 1 544 160" fill="none" stroke="var(--amber)" strokeWidth="6" />
      <Label x={492} y={156} text="78" size={24} />
      <Label x={492} y={176} text="of 100" size={11} weight={400} fill="var(--ink-soft)" />
      {[["Symmetry", 246], ["Proportions", 276], ["Golden ratio", 306]].map(([name, y]) => (
        <g key={String(name)}>
          <Label x={392} y={Number(y) + 4} text={String(name)} anchor="start" size={12} />
          <rect x={392} y={Number(y) + 10} width={180} height="8" rx="4" fill="var(--surface-alt)" />
          <rect x={392} y={Number(y) + 10} width={126} height="8" rx="4" fill="var(--teal)" />
        </g>
      ))}
    </>
  ),
};

/** Renders a named diagram inside the page's standard figure card. */
export function Figure({ name }: { name?: string }) {
  if (!name) return null;
  const fig = FIGURES[name];
  if (!fig) return null;
  return (
    <figure className="at-fig">
      <svg viewBox={fig.viewBox} role="img" aria-label={fig.caption}>
        <title>{fig.caption}</title>
        {fig.svg}
      </svg>
      <figcaption>{fig.caption}</figcaption>
    </figure>
  );
}
