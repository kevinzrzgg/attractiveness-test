import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { Closing } from "@/components/Layout";
import { PageShell } from "@/components/site/SiteChrome";
import { DocPage } from "@/components/site/DocPage";

/**
 * The four proportion checks, drawn once on one face: the three stacked thirds,
 * face length against cheekbone width, and the eye gap against the nose width.
 * Schematic only — not a result, not a real face.
 */
function ProportionsFigure() {
  return (
    <figure className="at-score-fig" aria-label="The facial thirds and proportion comparisons drawn on one front-facing face">
      <svg viewBox="0 0 360 150" role="img">
        <title>Facial thirds, face length against width, and eye spacing against nose width on one face</title>
        <g fill="none" stroke="currentColor" strokeWidth="1.4">
          <ellipse cx="180" cy="80" rx="50" ry="56" />
          {/* thirds: hairline, brows, nose base, chin */}
          <line x1="146" y1="30" x2="214" y2="30" />
          <line x1="150" y1="56" x2="210" y2="56" />
          <line x1="158" y1="86" x2="202" y2="86" />
          <line x1="160" y1="124" x2="200" y2="124" />
          <line x1="234" y1="30" x2="234" y2="124" strokeDasharray="3 3" />
          {/* width across the cheekbones */}
          <line x1="130" y1="72" x2="230" y2="72" />
          {/* eye gap and nose width */}
          <line x1="158" y1="66" x2="202" y2="66" />
          <line x1="164" y1="94" x2="196" y2="94" />
        </g>
        <g fontSize="10" fill="currentColor">
          <text x="238" y="34">hairline</text>
          <text x="238" y="60">brows</text>
          <text x="238" y="90">nose base</text>
          <text x="238" y="128">chin</text>
          <text x="126" y="76" textAnchor="end">width</text>
          <text x="154" y="62" textAnchor="end">eye gap</text>
          <text x="200" y="98">nose width</text>
        </g>
      </svg>
      <figcaption>The proportion checks read from one front-facing photo: three stacked zones between hairline and chin, the face's length against its cheekbone width, and the eye gap against the nose width.</figcaption>
    </figure>
  );
}

export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const links = (content.ctas ?? []).filter((c) => c.href && (!c.action || c.action === "link"));
  const primary = links[0];
  const rest = links.slice(1);
  return (
    <PageShell config={config}>
      <DocPage content={content} updated={{ iso: "2026-12-25", label: "25 December 2026" }}>
        <ProportionsFigure />
        {rest.length ? (
          <p>
            {rest.map((c) => (
              <a key={c.href} className="at-quiet" href={c.href}>{c.label}</a>
            ))}
          </p>
        ) : null}
      </DocPage>
      {primary ? (
        <Closing id="check-your-proportions" title={primary.label} action={<a className="ss-primary" href={primary.href}>{primary.label}</a>} />
      ) : null}
    </PageShell>
  );
}
