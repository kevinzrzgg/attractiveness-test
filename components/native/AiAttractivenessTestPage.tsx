import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { PageShell } from "@/components/site/SiteChrome";
import FaceTool from "@/components/site/FaceTool";
import { CopySection, Faq } from "@/components/site/PageBits";
import { Closing, HeroTool } from "@/components/Layout";

/** /ai-attractiveness-test/ — the guide on how AI judges facial attractiveness, with the site's own test at the top, as the copy promises. */
export default function AiAttractivenessTestPage({ content, config }: { content: PageContent; config: SiteConfig }) {
  const links = (content.ctas ?? []).filter((c) => c.href && (!c.action || c.action === "link"));
  const primary = links[0];
  const rest = links.slice(1);
  return (
    <PageShell config={config}>
      <HeroTool
        id="tool"
        title={content.h1}
        lead={content.heroText}
        intro={<p className="at-fine">Page last updated <time dateTime="2026-12-30">30 December 2026</time></p>}
      >
        <FaceTool mode="attractiveness" toolId="tool" sampleSrc="/images/sample-face.jpg" />
      </HeroTool>
      {content.sections.map((section, i) => (
        <CopySection key={section.id} section={section} band={i % 3 === 1} />
      ))}
      <Faq items={content.faq} title="Questions" lead="Short answers about how AI judges facial attractiveness." />
      {primary ? (
        <Closing
          id="run-the-test"
          title={primary.label}
          action={<a className="ss-primary" href={primary.href}>{primary.label}</a>}
        />
      ) : null}
      {rest.length ? (
        <p className="at-fine">
          {rest.map((c) => <a key={c.href} href={c.href}>{c.label}</a>)}
        </p>
      ) : null}
    </PageShell>
  );
}
