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

export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const links = (content.ctas ?? []).filter((c) => c.href && (!c.action || c.action === "link"));
  const primary = links[0];
  const rest = links.slice(1);
  return (
    <PageShell config={config}>
      <DocPage content={content} updated={{ iso: "2026-12-22", label: "22 December 2026" }}>
        <ScaleDiagram />
        {rest.length ? (
          <p>
            {rest.map((c) => (
              <a key={c.href} className="at-quiet" href={c.href}>{c.label}</a>
            ))}
          </p>
        ) : null}
      </DocPage>
      {primary ? (
        <Closing id="score-your-face" title={primary.label} action={<a className="ss-primary" href={primary.href}>{primary.label}</a>} />
      ) : null}
    </PageShell>
  );
}
