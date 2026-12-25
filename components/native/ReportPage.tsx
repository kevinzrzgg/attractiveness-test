import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { PageShell } from "@/components/site/SiteChrome";
import { PageSections, Faq, BackToTool, paragraphs, rich } from "@/components/site/PageBits";
import { Section } from "@/components/Layout";

// Sales and sign-in are off while the site launches free (lib/site-config.json:
// publicSalesAllowed false), so this page carries no sign-in, code or checkout control.
export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const ui = uiStringsFor("en");
  return (
    <PageShell config={config}>
      <Section id="report" title={content.h1} level={1} lead={rich(content.heroText)}>
        <div className="at-card at-card-quiet">
          <p>{ui.report.notYet}</p>
          <BackToTool title="No report here yet" line="A written report appears here after you buy Pro, Studio, or a Credit Pack and sign in." actionLabel={ui.report.tryFree} href="/" />
        </div>
        {paragraphs(content.description)}
      </Section>
      <PageSections sections={content.sections} />
      <Faq items={content.faq} />
    </PageShell>
  );
}
