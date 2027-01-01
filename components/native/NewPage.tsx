import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { PageShell } from "@/components/site/SiteChrome";
import FaceTool from "@/components/site/FaceTool";
import { CopySection, BackToTool, rich } from "@/components/site/PageBits";
import { HeroTool } from "@/components/Layout";

/** Schematic of the three horizontal bands the tool draws: hairline, brow, nose base, chin. */
function ThirdsSchematic() {
  return (
    <figure>
      <svg viewBox="0 0 280 220" role="img" aria-label="A face divided into three equal bands by lines at the hairline, brow, nose base and chin">
        <title>Equal facial thirds: hairline to brow, brow to nose base, nose base to chin</title>
        <ellipse cx="90" cy="110" rx="52" ry="78" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <line x1="30" y1="32" x2="150" y2="32" stroke="currentColor" strokeWidth="1.5" />
        <line x1="30" y1="84" x2="150" y2="84" stroke="currentColor" strokeWidth="1.5" />
        <line x1="30" y1="136" x2="150" y2="136" stroke="currentColor" strokeWidth="1.5" />
        <line x1="30" y1="188" x2="150" y2="188" stroke="currentColor" strokeWidth="1.5" />
        <text x="168" y="62" fill="currentColor" fontSize="12">upper</text>
        <text x="168" y="114" fill="currentColor" fontSize="12">middle</text>
        <text x="168" y="166" fill="currentColor" fontSize="12">lower</text>
        <text x="30" y="26" fill="currentColor" fontSize="10">hairline</text>
        <text x="30" y="78" fill="currentColor" fontSize="10">brow</text>
        <text x="30" y="130" fill="currentColor" fontSize="10">nose base</text>
        <text x="30" y="206" fill="currentColor" fontSize="10">chin</text>
      </svg>
      <figcaption className="ss-hint">The four lines the tool draws. Equal length means the three bands between them match.</figcaption>
    </figure>
  );
}

/** Worked shares from the sample photo, shown beside the example so the result is visible without running the tool. */
function SampleShares() {
  return (
    <figure>
      <table>
        <caption>Sample photo band shares (illustrative until you run the sample)</caption>
        <thead>
          <tr>
            <th>Band</th>
            <th>Share of face length</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Upper third</td>
            <td>about one third</td>
          </tr>
          <tr>
            <td>Middle third</td>
            <td>about one third</td>
          </tr>
          <tr>
            <td>Lower third</td>
            <td>about one third</td>
          </tr>
        </tbody>
      </table>
      <figcaption className="ss-hint">Press Try the sample photo above. The result lists the three percentages this photo actually measured.</figcaption>
    </figure>
  );
}

export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const closing = content.sections.find((s) => s.id === "symmetry-and-the-full-score");
  const sections = content.sections.filter((s) => s.id !== "symmetry-and-the-full-score");
  const asideFor = (id: string) =>
    id === "what-equal-length-means" || id === "equal-length" ? (
      <ThirdsSchematic />
    ) : id === "worked-example-from-the-sample-photo" || id === "worked-example" ? (
      <SampleShares />
    ) : undefined;
  return (
    <PageShell config={config}>
      <HeroTool id="tool" title={content.h1} lead={content.heroText}>
        <FaceTool mode="thirds" toolId="tool" sampleSrc="/images/sample-face.jpg" />
      </HeroTool>
      {sections.map((section, i) => (
        <CopySection
          key={section.id}
          section={section}
          band={i % 3 === 1}
          aside={asideFor(section.id)}
        />
      ))}
      <p className="at-fine">
        Related: <a href="/face-measurements/">the four measurements the score reads from a photo</a>
        {" · "}
        <a href="/golden-ratio-face-test/">the golden-ratio face test</a>
        {" · "}
        <a href="/facial-symmetry-test/">the facial symmetry test</a>
      </p>
      <BackToTool
        id="symmetry-and-the-full-score"
        title={closing?.title ?? "Symmetry and the full score"}
        line={closing ? rich(closing.body) : "Open the symmetry test or the full attractiveness test when you want more than the three bands."}
        actionLabel="Check the three bands"
        toolId="tool"
      />
    </PageShell>
  );
}
