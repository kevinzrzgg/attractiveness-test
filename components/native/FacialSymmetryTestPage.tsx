import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { PageShell } from "@/components/site/SiteChrome";
import FaceTool from "@/components/site/FaceTool";
import { CopySection, Faq, BackToTool } from "@/components/site/PageBits";
import { HeroTool } from "@/components/Layout";

export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  // The approved "start-now" section is a marker: BackToTool renders it once,
  // so its heading id is not duplicated by a rendered copy of the section.
  const closing = content.sections.find((s) => s.id === "start-now");
  const sections = content.sections.filter((s) => s.id !== "start-now");
  return (
    <PageShell config={config}>
      <HeroTool id="tool" title={content.h1} lead={content.heroText} intro={<p className="at-fine">Page last updated <time dateTime="2026-12-21">21 December 2026</time></p>}>
        <FaceTool mode="symmetry" toolId="tool" sampleSrc="/images/sample-face.jpg" />
      </HeroTool>
      {sections.map((section, i) => (
        <CopySection key={section.id} section={section} band={i % 3 === 1} />
      ))}
      <Faq items={content.faq} title="Questions about this test" lead="Short answers about the symmetry score, the marks and retaking the photo." />
      <BackToTool
        id="start-now"
        title={closing?.title ?? "Test your facial symmetry"}
        line={closing?.body ?? "The tool at the top of this page is ready for your photo."}
        actionLabel="Choose a photo"
        toolId="tool"
      />
    </PageShell>
  );
}
