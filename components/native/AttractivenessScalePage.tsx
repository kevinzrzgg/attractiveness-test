import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { Closing } from "@/components/Layout";
import { PageShell } from "@/components/site/SiteChrome";
import { DocPage } from "@/components/site/DocPage";

/**
 * The 0–100 range the page explains, drawn as four bands.
 * The numbers are the page's own bands (0–25, 26–50, 51–75, 76–100), not a result.
 */
function ScaleDiagram() {
  const bands = [
    { range: "0–25", name: "Further from the model" },
    { range: "26–50", name: "Below the middle" },
    { range: "51–75", name: "Around the middle" },
    { range: "76–100", name: "Closer to the model" },
  ];
  return (
    <figure className="at-score-fig" aria-label="The 0 to 100 attractiveness scale in four bands">
      <svg viewBox="0 0 360 92" role="img">
        <title>The attractiveness scale runs from 0 to 100 in four equal bands</title>
        {bands.map((b, i) => {
          const x = 8 + i * 88;
          return (
            <g key={b.range}>
              <rect x={x} y="16" width="80" height="36" rx="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <text x={x + 40} y="39" textAnchor="middle" fill="currentColor" fontSize="13">{b.range}</text>
              <text x={x + 40} y="68" textAnchor="middle" fill="currentColor" fontSize="8">{b.name}</text>
            </g>
          );
        })}
        <text x="8" y="86" fill="currentColor" fontSize="9">0</text>
        <text x="352" y="86" textAnchor="end" fill="currentColor" fontSize="9">100</text>
      </svg>
      <figcaption>Four equal bands on the 0–100 scale. A higher number means closer to the model, not a rank of people.</figcaption>
    </figure>
  );
}

function ThreeDrawings() {
  const P = [4, 124, 244];
  return (
    <figure className="at-score-fig" aria-label="Three schematic drawings: symmetry, proportions and golden-ratio spacing">
      <svg viewBox="0 0 360 118" role="img">
        <title>The three checks drawn on a face: symmetry, proportions and golden-ratio spacing</title>
        {P.map((x) => (
          <rect key={x} x={x} y="8" width="108" height="86" rx="8" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.4" />
        ))}
        <g>
          <line x1={P[0] + 54} y1="14" x2={P[0] + 54} y2="88" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" />
          <circle cx={P[0] + 32} cy="34" r="2.5" fill="currentColor" />
          <circle cx={P[0] + 76} cy="34" r="2.5" fill="currentColor" />
          <circle cx={P[0] + 38} cy="66" r="2.5" fill="currentColor" />
          <circle cx={P[0] + 70} cy="66" r="2.5" fill="currentColor" />
          <line x1={P[0] + 32} y1="34" x2={P[0] + 76} y2="34" stroke="currentColor" strokeWidth="0.7" opacity="0.6" />
          <line x1={P[0] + 38} y1="66" x2={P[0] + 70} y2="66" stroke="currentColor" strokeWidth="0.7" opacity="0.6" />
          <text x={P[0] + 54} y="106" textAnchor="middle" fill="currentColor" fontSize="10">1 · Symmetry</text>
        </g>
        <g>
          <ellipse cx={P[1] + 54} cy="48" rx="28" ry="37" fill="none" stroke="currentColor" strokeWidth="1" />
          <line x1={P[1] + 22} y1="26" x2={P[1] + 86} y2="26" stroke="currentColor" strokeWidth="0.8" strokeDasharray="3 3" />
          <line x1={P[1] + 22} y1="44" x2={P[1] + 86} y2="44" stroke="currentColor" strokeWidth="0.8" strokeDasharray="3 3" />
          <line x1={P[1] + 22} y1="62" x2={P[1] + 86} y2="62" stroke="currentColor" strokeWidth="0.8" strokeDasharray="3 3" />
          <line x1={P[1] + 22} y1="80" x2={P[1] + 86} y2="80" stroke="currentColor" strokeWidth="0.8" strokeDasharray="3 3" />
          <text x={P[1] + 54} y="21" textAnchor="middle" fill="currentColor" fontSize="6">hairline</text>
          <text x={P[1] + 54} y="75" textAnchor="middle" fill="currentColor" fontSize="6">chin</text>
          <text x={P[1] + 54} y="106" textAnchor="middle" fill="currentColor" fontSize="10">2 · Proportions</text>
        </g>
        <g>
          <line x1={P[2] + 34} y1="34" x2={P[2] + 74} y2="34" stroke="currentColor" strokeWidth="1.5" />
          <text x={P[2] + 54} y="29" textAnchor="middle" fill="currentColor" fontSize="6">eyes</text>
          <line x1={P[2] + 34} y1="70" x2={P[2] + 74} y2="70" stroke="currentColor" strokeWidth="1.5" />
          <text x={P[2] + 54} y="80" textAnchor="middle" fill="currentColor" fontSize="6">mouth</text>
          <line x1={P[2] + 54} y1="38" x2={P[2] + 54} y2="66" stroke="currentColor" strokeWidth="1" />
          <line x1={P[2] + 50} y1="42" x2={P[2] + 54} y2="38" stroke="currentColor" strokeWidth="1" />
          <line x1={P[2] + 50} y1="62" x2={P[2] + 54} y2="66" stroke="currentColor" strokeWidth="1" />
          <text x={P[2] + 62} y="54" fill="currentColor" fontSize="7">1 : 1.618</text>
          <text x={P[2] + 54} y="106" textAnchor="middle" fill="currentColor" fontSize="10">3 · Golden ratio</text>
        </g>
      </svg>
      <figcaption>The three checks as they are drawn on your photo: paired points against a centre line, the thirds of the face, and the spacing measured between features.</figcaption>
    </figure>
  );
}

function TwoPhotos() {
  return (
    <figure className="at-score-fig" aria-label="Two photo examples: one hard to read, one readable">
      <svg viewBox="0 0 360 118" role="img">
        <title>A lifted chin with hair over a brow is hard to read; a level head with clear features is where the drawings are placed</title>
        <rect x="4" y="8" width="168" height="86" rx="8" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.4" />
        <rect x="188" y="8" width="168" height="86" rx="8" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.4" />
        <g>
          <ellipse cx="88" cy="54" rx="26" ry="34" fill="none" stroke="currentColor" strokeWidth="1" transform="rotate(14 88 54)" />
          <path d="M70 32 Q84 26 100 30 M74 40 Q86 34 102 38 M78 47 Q88 43 103 46" fill="none" stroke="currentColor" strokeWidth="0.8" />
          <line x1="22" y1="24" x2="34" y2="36" stroke="currentColor" strokeWidth="1.5" />
          <line x1="34" y1="24" x2="22" y2="36" stroke="currentColor" strokeWidth="1.5" />
          <text x="88" y="106" textAnchor="middle" fill="currentColor" fontSize="10">Hard to read</text>
        </g>
        <g>
          <ellipse cx="272" cy="54" rx="26" ry="34" fill="none" stroke="currentColor" strokeWidth="1" />
          <line x1="244" y1="34" x2="300" y2="34" stroke="currentColor" strokeWidth="0.8" strokeDasharray="3 3" />
          <line x1="244" y1="54" x2="300" y2="54" stroke="currentColor" strokeWidth="0.8" strokeDasharray="3 3" />
          <line x1="244" y1="74" x2="300" y2="74" stroke="currentColor" strokeWidth="0.8" strokeDasharray="3 3" />
          <line x1="318" y1="24" x2="324" y2="30" stroke="currentColor" strokeWidth="1.5" />
          <line x1="324" y1="30" x2="336" y2="18" stroke="currentColor" strokeWidth="1.5" />
          <text x="272" y="106" textAnchor="middle" fill="currentColor" fontSize="10">Readable</text>
        </g>
      </svg>
      <figcaption>A lifted chin or hair over a brow hides the points the checks need — retake it; a level head with clear features is the photo the drawings are placed on.</figcaption>
    </figure>
  );
}

export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const links = (content.ctas ?? []).filter((c) => c.href && (!c.action || c.action === "link"));
  const primary = links[0];
  const rest = links.slice(1);
  return (
    <PageShell config={config}>
      <DocPage
        content={content}
        updated={{ iso: "2026-12-22", label: "22 December 2026" }}
        asides={{
          "one-number-three-drawings": <ThreeDrawings />,
          "lighting-makeup-and-retakes": <TwoPhotos />,
        }}
      >
        <ScaleDiagram />
        {rest.length ? (
          <p>
            {rest.map((c) => (
              <a key={c.href} className="at-quiet" href={c.href}>{c.label}</a>
            ))}
          </p>
        ) : null}
        <p className="at-fine">
          Related: <a href="/psl-test/">what this site's 0–100 score reads as on the community's PSL 1–8 scale</a>
        </p>
      </DocPage>
      {primary ? (
        <Closing id="score-your-face" title={primary.label} action={<a className="ss-primary" href={primary.href}>{primary.label}</a>} />
      ) : null}
    </PageShell>
  );
}
