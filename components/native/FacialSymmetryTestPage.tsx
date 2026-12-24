import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { PageShell } from "@/components/site/SiteChrome";
import FaceTool from "@/components/site/FaceTool";
import { CopySection, Faq, BackToTool } from "@/components/site/PageBits";
import { HeroTool } from "@/components/Layout";

/** The verdict words the score maps to, drawn once as one scale with tick marks
 *  (the plan draws this section as "reading column with the score bands as a small
 *  drawn scale"; the numbers are the tool's own verdictBand thresholds). */
function BandScale() {
  const ticks = [35, 50, 65, 80];
  const names: Array<[string, number]> = [
    ["Unusual", 17.5],
    ["Below average", 42.5],
    ["Average", 57.5],
    ["Above average", 72.5],
    ["Striking", 90],
  ];
  const x = (at: number) => 16 + (at / 100) * 328;
  return (
    <figure aria-label="Symmetry verdict bands: Unusual under 35, Below average 35 to 49, Average 50 to 64, Above average 65 to 79, Striking 80 and up">
      <svg viewBox="0 0 360 96" role="img">
        <title>How the symmetry test words a score: five bands between 0 and 100</title>
        <line x1="16" y1="46" x2="344" y2="46" stroke="currentColor" strokeWidth="1.5" />
        {([[0, "0"], ...ticks.map((t) => [t, String(t)] as [number, string]), [100, "100"]] as Array<[number, string]>).map(([at, label]) => (
          <g key={at}>
            <line x1={x(at)} y1="38" x2={x(at)} y2="54" stroke="currentColor" strokeWidth="1.5" />
            <text x={x(at)} y="30" textAnchor={at === 0 ? "start" : at === 100 ? "end" : "middle"} fontSize="10">
              {label}
            </text>
          </g>
        ))}
        {names.map(([name, at], i) => (
          <text key={name} x={x(at)} y={i % 2 === 0 ? 74 : 88} textAnchor="middle" fontSize="10.5">
            {name}
          </text>
        ))}
      </svg>
      <figcaption className="ss-hint">The words the test prints beside your score, from 0 to 100.</figcaption>
    </figure>
  );
}

export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const closing = content.sections.find((s) => s.id === "closing");
  const sections = content.sections.filter((s) => s.id !== "closing");
  return (
    <PageShell config={config}>
      <HeroTool
        id="tool"
        title={content.h1}
        lead={content.heroText}
        intro={
          <p className="at-fine">
            Page last updated <time dateTime="2026-12-21">21 December 2026</time>
          </p>
        }
      >
        <FaceTool mode="symmetry" toolId="tool" sampleSrc="/images/sample-face.jpg" />
      </HeroTool>
      {sections.map((section, i) => (
        <CopySection
          key={section.id}
          section={section}
          band={i % 3 === 1}
          aside={section.id === "what-the-score-means" ? <BandScale /> : undefined}
        />
      ))}
      <Faq
        items={content.faq}
        title="Questions about this test"
        lead="Short answers about the symmetry score, the marks and retaking the photo."
      />
      <BackToTool
        id="closing"
        title={closing?.title ?? "Check your symmetry now"}
        line={closing?.body ?? "Score your symmetry free."}
        actionLabel="Score my symmetry"
        toolId="tool"
      />
    </PageShell>
  );
}
