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
      <HeroTool id="tool" title={content.h1} lead={rich(content.heroText)}>
        <FaceTool mode="golden" toolId="tool" sampleSrc="/images/sample-face.jpg" />
      </HeroTool>
      <PageSections sections={content.sections} />
      <Faq items={content.faq} />
      <BackToTool title="Check your own ratios" line="Four distances, each held against 1.618." actionLabel="Measure my ratios" toolId="tool" />
    </PageShell>
  );
}
