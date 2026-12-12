import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { PageShell } from "@/components/site/SiteChrome";
import { PageSections, Faq, BackToTool , rich} from "@/components/site/PageBits";
import { HeroTool } from "@/components/Layout";
import FaceTool from "@/components/site/FaceTool";
const ui = uiStringsFor("en");

export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  return (
    <PageShell config={config}>
      <HeroTool id="tool" title={content.h1} lead={rich(content.heroText)} intro={<p className="at-fine">Page last updated <time dateTime="2026-12-12">12 December 2026</time></p>}>
        <FaceTool mode="attractiveness" toolId="tool" sampleSrc="/images/sample-face.jpg" />
      </HeroTool>
      <PageSections sections={content.sections} />
      <Faq items={content.faq} />
      <BackToTool id="start-now" title="Test your own face" line="One photo, a few seconds, nothing leaves your device." actionLabel="Rate my face" toolId="tool" />
    </PageShell>
  );
}
