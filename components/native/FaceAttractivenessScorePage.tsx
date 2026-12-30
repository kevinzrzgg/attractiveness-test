import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { PageShell } from "@/components/site/SiteChrome";
import { CopySection, Faq, paragraphs, PointList } from "@/components/site/PageBits";
import { Section } from "@/components/Layout";

/** Three drawings on one photo: left-right pairs, stacked zones, feature gaps. */
function ScorePartsFigure() {
  return (
    <figure className="at-score-fig" aria-label="Three checks that make one score">
      <svg viewBox="0 0 360 120" role="img">
        <title>Symmetry pairs, stacked zones, and feature gaps</title>
        <g fill="none" stroke="currentColor" strokeWidth="1.4">
          <ellipse cx="60" cy="62" rx="28" ry="38" />
          <line x1="60" y1="28" x2="60" y2="98" strokeDasharray="3 3" />
          <circle cx="50" cy="52" r="3" fill="currentColor" stroke="none" />
          <circle cx="70" cy="52" r="3" fill="currentColor" stroke="none" />
          <path d="M48 74h24" />
          <rect x="128" y="28" width="56" height="22" />
          <rect x="128" y="50" width="56" height="24" />
          <rect x="128" y="74" width="56" height="24" />
          <ellipse cx="292" cy="62" rx="28" ry="38" />
          <path d="M278 50h28M292 50v28M278 78h28" />
        </g>
        <g fontSize="11" fill="currentColor" textAnchor="middle">
          <text x="60" y="16">Pairs</text>
          <text x="156" y="16">Zones</text>
          <text x="292" y="16">Gaps</text>
        </g>
      </svg>
      <figcaption>One overall figure summarises three drawings on the same photo.</figcaption>
    </figure>
  );
}

/** Same outline, two poses: a turned chin shifts the centre line. */
function TwoPhotosFigure() {
  return (
    <figure className="at-score-fig" aria-label="Two photos of one face, two readings">
      <svg viewBox="0 0 320 130" role="img">
        <title>A straight pose and a slight turn</title>
        <g fill="none" stroke="currentColor" strokeWidth="1.4">
          <ellipse cx="78" cy="68" rx="30" ry="40" />
          <line x1="78" y1="32" x2="78" y2="106" strokeDasharray="3 3" />
          <circle cx="66" cy="58" r="3" fill="currentColor" stroke="none" />
          <circle cx="90" cy="58" r="3" fill="currentColor" stroke="none" />
          <path d="M64 82h28" />
          <ellipse cx="230" cy="68" rx="32" ry="40" transform="rotate(-8 230 68)" />
          <line x1="222" y1="32" x2="238" y2="106" strokeDasharray="3 3" />
          <circle cx="214" cy="56" r="3" fill="currentColor" stroke="none" />
          <circle cx="242" cy="60" r="3" fill="currentColor" stroke="none" />
          <path d="M214 84h30" />
        </g>
        <g fontSize="11" fill="currentColor" textAnchor="middle">
          <text x="78" y="16">Facing the lens</text>
          <text x="230" y="16">Chin turned</text>
        </g>
      </svg>
      <figcaption>The face is the same. The points the camera recorded are not.</figcaption>
    </figure>
  );
}

export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const byId = Object.fromEntries(content.sections.map((s) => [s.id, s]));
  const what = byId["what-a-face-attractiveness-score-is"];
  const why = byId["why-the-same-face-can-score-differently"];
  const photo = byId["a-photo-the-test-can-read"];
  const see = byId["see-your-own-score"];
  return (
    <PageShell config={config}>
      <Section id="top" title={content.h1} level={1} lead={content.heroText} className="at-doc-head">
        <p className="at-fine">Page last updated <time dateTime="2026-12-12">12 December 2026</time></p>
      </Section>
      {what ? (
        <Section id={what.id} title={what.title}>
          {paragraphs(what.body)}
          <ScorePartsFigure />
          <PointList items={what.items} />
        </Section>
      ) : null}
      {why ? (
        <CopySection
          section={why}
          band
          aside={<TwoPhotosFigure />}
        />
      ) : null}
      {photo ? <CopySection section={photo} /> : null}
      {see ? (
        <Section id={see.id} title={see.title} band>
          {paragraphs(see.body)}
          <PointList items={see.items} />
          <p><a className="ss-primary" href="/#start-now">See your own score</a></p>
        </Section>
      ) : null}
      <Faq items={content.faq} title="Questions" lead="Short answers about a face attractiveness score." />
      <p className="at-fine">
        Related: <a href="/face-measurements/">the four measurements the score reads, and what each one means</a> · <a href="/attractiveness-score-explained/">how the 0–100 score is built, subscore by subscore</a>
      </p>
    </PageShell>
  );
}
