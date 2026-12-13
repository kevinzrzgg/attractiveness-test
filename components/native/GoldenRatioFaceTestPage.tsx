import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { PageShell } from "@/components/site/SiteChrome";
import FaceTool from "@/components/site/FaceTool";
import { CopySection, Faq, BackToTool } from "@/components/site/PageBits";
import { HeroTool } from "@/components/Layout";

export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const byId = Object.fromEntries(content.sections.map((s) => [s.id, s]));
  const anchors = ["ratios", "reading-your-score", undefined];
  const order = ["which-gaps", "follow-the-marks", "not-a-rank"];
  return (
    <PageShell config={config}>
      <HeroTool id="tool" title={content.h1} lead={content.heroText} intro={<p className="at-fine">Page last updated <time dateTime="2026-12-12">12 December 2026</time></p>}>
        <FaceTool mode="golden" toolId="tool" sampleSrc="/images/sample-face.jpg" />
      </HeroTool>
      <div id="how-it-works">
        {order.map((id, i) => {
          const section = byId[id];
          return section ? <div key={id} id={anchors[i]}><CopySection section={section} band={i % 2 === 1} /></div> : null;
        })}
      </div>
      <Faq items={content.faq} title="Questions" lead="Short answers about proportions and scores." />
      <div id="start-now">
        <BackToTool
          id="check-the-ratio"
          title="Check the ratio on your photo"
          line={byId["check-the-ratio"]?.body ?? "Choose a front-facing photo, then read the gap marks and the ratio score."}
          actionLabel="Choose a photo"
          toolId="tool"
        />
      </div>
    </PageShell>
  );
}
