import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { PageShell } from "@/components/site/SiteChrome";
import FaceTool from "@/components/site/FaceTool";
import { CopySection, Faq, BackToTool } from "@/components/site/PageBits";
import { HeroTool } from "@/components/Layout";

export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const closing = content.sections.find((s) => s.id === "check-symmetry");
  const sections = content.sections.filter((s) => s.id !== "check-symmetry");
  return (
    <PageShell config={config}>
      <HeroTool id="tool" title={content.h1} lead={content.heroText} intro={<p className="at-fine">Page last updated <time dateTime="2026-12-21">21 December 2026</time></p>}>
        <FaceTool mode="symmetry" toolId="tool" sampleSrc="/images/sample-face.jpg" />
      </HeroTool>
      {sections.map((section, i) => (
        <CopySection key={section.id} section={section} band={i % 3 === 1} />
      ))}
      <Faq items={content.faq} title="Questions about this test" lead="Short answers about the symmetry score, the marks and retaking the photo." />
      <div id="start-now">
        <BackToTool
          id="check-symmetry"
          title="Check symmetry on your photo"
          line={closing?.body ?? "Choose a front-facing photo, then read the left-right marks and the symmetry score."}
          actionLabel="Choose a photo"
          toolId="tool"
        />
      </div>
    </PageShell>
  );
}
