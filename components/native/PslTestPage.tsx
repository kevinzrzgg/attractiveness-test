import type { PageContent, PageSection } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { PageShell } from "@/components/site/SiteChrome";
import FaceTool from "@/components/site/FaceTool";
import { CopySection, Faq, BackToTool, rich } from "@/components/site/PageBits";
import { HeroTool, Section } from "@/components/Layout";

/**
 * The score→tier mapping the copy calls "the table below", drawn as a kit table
 * from the section's band items. The tool's PSL line (FaceTool psl) reads the
 * same bands, so the page and the result can never disagree.
 */
function MappingTable({ section }: { section: PageSection }) {
  return (
    <div className="ss-scroll">
      <table className="at-table">
        <caption>This site's 0–100 score mapped onto the community's PSL 1–8 scale</caption>
        <thead>
          <tr>
            <th scope="col">Band</th>
            <th scope="col">What the band reads as</th>
          </tr>
        </thead>
        <tbody>
          {(section.items ?? []).map((it) => (
            <tr key={it.title}>
              <th scope="row">{rich(it.title)}</th>
              <td>{rich(it.body ?? "")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const mapping = content.sections.find((s) => s.id === "from-score-to-psl");
  const closing = content.sections.find((s) => s.id === "get-your-tier");
  const sections = content.sections.filter((s) => s.id !== "get-your-tier");
  return (
    <PageShell config={config}>
      <HeroTool
        id="psl-tool"
        title={content.h1}
        lead={rich(content.heroText)}
        intro={<p className="at-fine">Page last updated <time dateTime="2026-12-27">27 December 2026</time></p>}
      >
        <FaceTool mode="attractiveness" toolId="tool" sampleSrc="/images/sample-face.jpg" psl />
      </HeroTool>
      {sections.map((section, i) =>
        section.id === "from-score-to-psl" && mapping ? (
          <CopySection key={section.id} section={{ ...mapping, items: undefined }} band={i % 3 === 1} aside={<MappingTable section={mapping} />} />
        ) : (
          <CopySection key={section.id} section={section} band={i % 3 === 1} />
        ),
      )}
      <Faq items={content.faq} title="Questions about the PSL test" lead="Short answers about the score, the mapping and retaking the photo." />
      {closing ? (
        <BackToTool
          id="get-your-tier"
          title={closing.title}
          line={closing.body}
          actionLabel="Choose a photo"
          toolId="psl-tool"
        />
      ) : null}
    </PageShell>
  );
}

// Keep Section in the import graph: the mapping table sits in a Section's
// aside column through CopySection, and this comment documents the kit use.
void Section;
