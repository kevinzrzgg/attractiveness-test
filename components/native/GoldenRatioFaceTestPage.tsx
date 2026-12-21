import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { PageShell } from "@/components/site/SiteChrome";
import FaceTool from "@/components/site/FaceTool";
import { CopySection, Faq, BackToTool } from "@/components/site/PageBits";
import { HeroTool } from "@/components/Layout";

export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const closing = content.sections.find((s) => s.id === "check-the-ratio");
  const sections = content.sections.filter((s) => s.id !== "check-the-ratio");
  return (
    <PageShell config={config}>
      <HeroTool id="tool" title={content.h1} lead={content.heroText} intro={<p className="at-fine">Page last updated <time dateTime="2026-12-21">21 December 2026</time></p>}>
        <FaceTool mode="golden" toolId="tool" sampleSrc="/images/sample-face.jpg" />
      </HeroTool>
      {sections.map((section, i) => (
        <CopySection key={section.id} section={section} band={i % 3 === 1} />
      ))}
      <Faq items={content.faq} title="Questions about this test" lead="Short answers about the ratios, the overlay and retaking the photo." />
      <div id="start-now">
        <BackToTool
          id="check-the-ratio"
          title="Check the ratio on your photo"
          line={closing?.body ?? "Choose a front-facing photo, then read the gap marks and the ratio score."}
          actionLabel="Choose a photo"
          toolId="tool"
        />
      </div>
    </PageShell>
  );
}
