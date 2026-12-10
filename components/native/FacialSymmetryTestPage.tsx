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
        <FaceTool mode="symmetry" toolId="tool" sampleSrc="/images/sample-face-2.jpg" />
      </HeroTool>
      <PageSections sections={content.sections} />
      <Faq items={content.faq} />
      <BackToTool title="Measure your symmetry" line="The amber line is your face's centre; each pair is checked across it." actionLabel="Test my symmetry" toolId="tool" />
    </PageShell>
  );
}
