import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { PageShell } from "@/components/site/SiteChrome";
import { DocPage } from "@/components/site/DocPage";

/** The three numbers the attractiveness test returns from one photo. Drawn, not a stock picture. */
function ScoreDiagram() {
  const scores = [
    { name: "Symmetry", value: "L / R" },
    { name: "Proportions", value: "thirds" },
    { name: "Golden ratio", value: "1.618" },
  ];
  return (
    <figure className="at-score-fig" aria-label="One photo becomes three subscores and one face rating">
      <svg viewBox="0 0 360 168" role="img">
        <title>One front-facing photo becomes symmetry, proportion and golden-ratio subscores, then one 0–100 face rating</title>
        <rect x="12" y="28" width="72" height="92" rx="8" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="48" cy="58" r="14" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M34 104c6-12 22-12 28 0" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <text x="48" y="140" textAnchor="middle" fill="currentColor" fontSize="11">Your photo</text>
        {scores.map((s, i) => {
          const x = 128 + i * 78;
          return (
            <g key={s.name}>
              <line x1="84" y1="74" x2={x + 28} y2="52" stroke="currentColor" strokeWidth="1" opacity="0.5" />
              <rect x={x} y="28" width="56" height="48" rx="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <text x={x + 28} y="48" textAnchor="middle" fill="currentColor" fontSize="10">{s.value}</text>
              <text x={x + 28} y="92" textAnchor="middle" fill="currentColor" fontSize="10">{s.name}</text>
            </g>
          );
        })}
        <rect x="140" y="118" width="160" height="32" rx="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <text x="220" y="138" textAnchor="middle" fill="currentColor" fontSize="12">Face rating 0–100</text>
      </svg>
      <figcaption>One photo, three measurements, one rating.</figcaption>
    </figure>
  );
}

export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  return (
    <PageShell config={config}>
      <DocPage content={content} updated={{ iso: "2026-12-12", label: "12 December 2026" }}>
        <ScoreDiagram />
      </DocPage>
    </PageShell>
  );
}
