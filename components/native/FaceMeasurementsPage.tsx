import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { Closing } from "@/components/Layout";
import { PageShell } from "@/components/site/SiteChrome";
import { DocPage } from "@/components/site/DocPage";

/**
 * The four measurements the page explains, drawn once on one face:
 * the eye gap, the width-to-height comparison, the jaw angle, the midface stack.
 * Schematic only — not a result, not a real face.
 */
function FourMeasurementsFigure() {
  return (
    <figure className="at-score-fig" aria-label="Four measurements drawn on one front-facing face">
      <svg viewBox="0 0 360 130" role="img">
        <title>The eye gap, the width-to-height ratio, the jaw angle and the midface ratio on one face</title>
        <g fill="none" stroke="currentColor" strokeWidth="1.4">
          <ellipse cx="180" cy="68" rx="52" ry="58" />
          <circle cx="152" cy="50" r="5" />
          <circle cx="208" cy="50" r="5" />
          <line x1="157" y1="50" x2="203" y2="50" />
          <line x1="128" y1="60" x2="232" y2="60" />
          <line x1="180" y1="36" x2="180" y2="108" strokeDasharray="3 3" />
          <path d="M144 100L180 90L216 100" />
          <line x1="152" y1="55" x2="152" y2="100" strokeDasharray="3 3" />
        </g>
        <g fontSize="10" fill="currentColor">
          <text x="180" y="16" textAnchor="middle">eye gap</text>
          <text x="124" y="56" textAnchor="end">width</text>
          <text x="236" y="56">height</text>
          <text x="246" y="102">jaw angle</text>
          <text x="144" y="116" textAnchor="end">midface</text>
        </g>
      </svg>
      <figcaption>Four comparisons read from one front-facing photo: a gap between the eyes, a width against a height, an angle at the jaw and a stacked midface length.</figcaption>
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
        <FourMeasurementsFigure />
        {rest.length ? (
          <p>
            {rest.map((c) => (
              <a key={c.href} className="at-quiet" href={c.href}>{c.label}</a>
            ))}
          </p>
        ) : null}
      </DocPage>
      {primary ? (
        <Closing id="measure-your-face" title={primary.label} action={<a className="ss-primary" href={primary.href}>{primary.label}</a>} />
      ) : null}
    </PageShell>
  );
}
