import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { PageShell } from "@/components/site/SiteChrome";
import { PageSections, Faq, BackToTool, rich, paragraphs } from "@/components/site/PageBits";
import { HeroTool } from "@/components/Layout";
import FaceTool from "@/components/site/FaceTool";

/** The sample pair: the same photo, then the same photo with marks drawn in code. Not a stored score. */
function SamplePair() {
  return (
    <div className="at-sample-pair" role="group" aria-label="One sample: photo, then the same photo with marks">
      <figure className="at-fig">
        <img src="/images/sample-face.jpg" alt="Sample front-facing photo before marks" width={480} height={600} />
        <figcaption>The photo</figcaption>
      </figure>
      <figure className="at-fig">
        <div className="at-marked">
        <img src="/images/sample-face.jpg" alt="" width={480} height={600} />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <line x1="50" y1="18" x2="50" y2="88" stroke="#f4b840" strokeWidth="0.6" strokeDasharray="2 1.4" vectorEffect="non-scaling-stroke" />
          <line x1="32" y1="38" x2="68" y2="38" stroke="#7fe3d2" strokeWidth="0.45" vectorEffect="non-scaling-stroke" />
          <line x1="36" y1="52" x2="64" y2="52" stroke="#7fe3d2" strokeWidth="0.45" vectorEffect="non-scaling-stroke" />
          <line x1="38" y1="68" x2="62" y2="68" stroke="#ff7a6b" strokeWidth="0.45" vectorEffect="non-scaling-stroke" />
          <circle cx="32" cy="38" r="0.7" fill="#7fe3d2" />
          <circle cx="68" cy="38" r="0.7" fill="#7fe3d2" />
          <circle cx="36" cy="52" r="0.7" fill="#7fe3d2" />
          <circle cx="64" cy="52" r="0.7" fill="#7fe3d2" />
          <circle cx="38" cy="68" r="0.7" fill="#ff7a6b" />
          <circle cx="62" cy="68" r="0.7" fill="#ff7a6b" />
        </svg>
        </div>
        <figcaption>The same photo with marks</figcaption>
      </figure>
    </div>
  );
}

export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const sample = content.sections.find((s) => s.id === "sample-pair");
  const closer = content.sections.find((s) => s.id === "test-your-face");
  const rest = content.sections.filter((s) => s.id !== "sample-pair" && s.id !== "test-your-face");
  return (
    <PageShell config={config}>
      <HeroTool id="tool" title={content.h1} lead={rich(content.heroText)} intro={<p className="at-fine">Page last updated <time dateTime="2026-12-12">12 December 2026</time></p>}>
        <FaceTool mode="attractiveness" toolId="tool" sampleSrc="/images/sample-face.jpg" />
      </HeroTool>
      {sample ? (
        <section className="ss-section" id="sample-pair" aria-labelledby="sample-pair-title">
          <h2 id="sample-pair-title">{sample.title}</h2>
          {paragraphs(sample.body)}
          <SamplePair />
        </section>
      ) : null}
      <PageSections sections={rest} />
      {closer ? <BackToTool id="test-your-face" title={closer.title} line={closer.body} actionLabel="Test my photo" href="#tool" /> : null}
      <Faq items={content.faq} />
    </PageShell>
  );
}
