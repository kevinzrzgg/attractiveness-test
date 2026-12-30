import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { PageShell } from "@/components/site/SiteChrome";
import { PageSections, Faq, BackToTool , rich} from "@/components/site/PageBits";
import { HeroTool } from "@/components/Layout";
import FaceTool from "@/components/site/FaceTool";
import StartNow from "@/components/site/StartNow";
const ui = uiStringsFor("en");

export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  // The approved "faq" and "start-now" sections are markers: Faq and BackToTool
  // render them once, so no heading id is duplicated.
  const faqSection = content.sections.find((s) => s.id === "faq");
  const closing = content.sections.find((s) => s.id === "start-now");
  const sections = content.sections.filter((s) => s.id !== "faq" && s.id !== "start-now");
  return (
    <PageShell config={config}>
      <HeroTool id="tool" title={content.h1} lead={rich(content.heroText)} intro={<p className="at-fine">Page last updated <time dateTime="2026-12-30">30 December 2026</time></p>}>
        <StartNow toolId="tool" />
        <FaceTool mode="attractiveness" toolId="tool" sampleSrc="/images/sample-face.jpg" />
      </HeroTool>
      <PageSections sections={sections} />
      <Faq items={content.faq} title={faqSection?.title} lead={faqSection?.body} />
      <BackToTool id="start-now" title={closing?.title ?? "Ready to see your score?"} line={closing?.body ?? ""} actionLabel="Rate my face" toolId="tool" />
    </PageShell>
  );
}
