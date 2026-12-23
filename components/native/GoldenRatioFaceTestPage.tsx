import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { PageShell } from "@/components/site/SiteChrome";
import FaceTool from "@/components/site/FaceTool";
import { CopySection, Faq, BackToTool, paragraphs, PointList } from "@/components/site/PageBits";
import { HeroTool, Section } from "@/components/Layout";

/** Schematic of the golden-section cut the page explains: the whole against its two parts. */
function GoldenCut() {
  return (
    <figure>
      <svg viewBox="0 0 360 118" role="img" aria-label="A line cut so that the whole is to the long part as the long part is to the short part">
        <title>The golden cut: whole to long part equals long part to short part, 1.618</title>
        <line x1="20" y1="60" x2="340" y2="60" stroke="currentColor" strokeWidth="1.5" />
        <line x1="20" y1="52" x2="20" y2="68" stroke="currentColor" strokeWidth="1.5" />
        <line x1="218" y1="52" x2="218" y2="68" stroke="currentColor" strokeWidth="1.5" />
        <line x1="340" y1="52" x2="340" y2="68" stroke="currentColor" strokeWidth="1.5" />
        <text x="180" y="38" textAnchor="middle" fill="currentColor" fontSize="11">the whole</text>
        <text x="119" y="88" textAnchor="middle" fill="currentColor" fontSize="11">the long part</text>
        <text x="279" y="88" textAnchor="middle" fill="currentColor" fontSize="11">the short part</text>
        <text x="180" y="110" textAnchor="middle" fill="currentColor" fontSize="11">whole : long = long : short = 1.618</text>
      </svg>
      <figcaption className="ss-hint">Schematic of the cut that produces 1.618: move the cut until both ratios agree.</figcaption>
    </figure>
  );
}

/** Schematic of one overlay mark: the eye-gap comparison, whose target is 1. */
function OverlayMark() {
  return (
    <figure>
      <svg viewBox="0 0 360 112" role="img" aria-label="The space between the eyes measured against one eye's width, whose target is 1">
        <title>One mark on the photo: the eye gap against one eye's width, target 1</title>
        <circle cx="50" cy="34" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="150" cy="34" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <line x1="50" y1="70" x2="150" y2="70" stroke="currentColor" strokeWidth="1.5" />
        <line x1="50" y1="62" x2="50" y2="78" stroke="currentColor" strokeWidth="1.5" />
        <line x1="150" y1="62" x2="150" y2="78" stroke="currentColor" strokeWidth="1.5" />
        <text x="100" y="56" textAnchor="middle" fill="currentColor" fontSize="11">the gap</text>
        <line x1="150" y1="70" x2="250" y2="70" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 3" />
        <line x1="250" y1="62" x2="250" y2="78" stroke="currentColor" strokeWidth="1.5" />
        <text x="200" y="56" textAnchor="middle" fill="currentColor" fontSize="11">one eye&apos;s width</text>
        <text x="150" y="100" textAnchor="middle" fill="currentColor" fontSize="11">target 1: the two lengths match</text>
      </svg>
      <figcaption className="ss-hint">Schematic of one mark: the line connects the two points of the comparison, and the label names the pair with the ratio this photo measured.</figcaption>
    </figure>
  );
}

export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const closing = content.sections.find((s) => s.id === "check-the-ratio");
  const sections = content.sections.filter((s) => s.id !== "check-the-ratio");
  return (
    <PageShell config={config}>
      <HeroTool id="tool" title={content.h1} lead={content.heroText} intro={<p className="at-fine">Page last updated <time dateTime="2026-12-21">21 December 2026</time></p>}>
        <FaceTool mode="golden" toolId="tool" sampleSrc="/images/sample-face.jpg" />
      </HeroTool>
      {sections.map((section, i) =>
        section.id === "phi-origin" ? (
          /* The golden-cut schematic spans the reading column instead of
             sitting in an aside: its short content left a ~287px empty column
             beside it at 1440px (post-launch layout finding). */
          <Section key={section.id} id={section.id} title={section.title} band={i % 3 === 1}>
            {paragraphs(section.body)}
            <PointList items={section.items} />
            <GoldenCut />
          </Section>
        ) : (
          <CopySection key={section.id} section={section} band={i % 3 === 1} aside={section.id === "overlay-reading" ? <OverlayMark /> : undefined} />
        ),
      )}
      <Faq items={content.faq} title="Questions about this test" lead="Short answers about the ratios, the overlay and retaking the photo." />
      <p className="at-fine">
        Related: <a href="/face-measurements/">the four measurements the score reads from a photo</a>
      </p>
      <div id="start-now">
        <BackToTool
          id="check-the-ratio"
          title="Check the ratio on your photo"
          line={closing?.body ?? "Choose a front-facing photo, then read the gap marks and the ratio score."}
          actionLabel="Choose a photo"
          toolId="tool"
        />
      </div>
    </PageShell>
  );
}
