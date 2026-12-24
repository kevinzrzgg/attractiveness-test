import type { ReactNode } from "react";
import type { PageContent, PageSection } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { PageShell } from "@/components/site/SiteChrome";
import { CopySection, rich, Faq, paragraphs } from "@/components/site/PageBits";
import { HeroTool, Section } from "@/components/Layout";
import FaceTool from "@/components/site/FaceTool";
import { exampleResults } from "@/lib/datasets/example-results";

const ui = uiStringsFor("en");

function Decks() {
  return (
    <>
      <ul className="at-decks">
        {exampleResults.samples.map((d) => (
          <li key={d.src} className="at-deck" data-shipsite-sample>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={d.src} alt={d.alt} width={96} height={72} loading="lazy" />
            <div>
              <p className="at-deck-title">
                {d.label}
                <span className="at-tag">{ui.exampleTag}</span>
              </p>
              <p className="at-deck-score">
                <b>{d.overall}</b>
                <small>/100</small>
              </p>
              <div className="at-deck-subs">
                {d.subs.map((s) => (
                  <div key={s.label} className="at-sub">
                    <span>{s.label}</span>
                    <span className="at-track">
                      <span style={{ width: `${s.value}%` }} />
                    </span>
                    <b>{s.value}</b>
                  </div>
                ))}
              </div>
              <p className="at-band-line">{d.band}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="at-fine">{ui.exampleNote}</p>
    </>
  );
}

function ExamplesColumn({ section }: { section: PageSection }) {
  const table = section.table;
  const lastChecked = (table as { lastCheckedAt?: string } | undefined)?.lastCheckedAt;
  const checked = lastChecked
    ? new Date(lastChecked).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    : null;
  return (
    <div className="at-ex-decks">
      <Section id={section.id} title={section.title}>
        {paragraphs(section.body)}
        <Decks />
        {table ? (
          <div className="ss-scroll">
            <table className="at-table">
              {table.caption ? (
                <caption>
                  {rich(table.caption)}
                  {checked ? (
                    <>
                      {" "}
                      <span className="at-table-date">
                        (checked <time dateTime={lastChecked}>{checked}</time>)
                      </span>
                    </>
                  ) : null}
                </caption>
              ) : null}
              <thead>
                <tr>
                  {table.columns.map((c) => (
                    <th key={c} scope="col">
                      {rich(c)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map(({ cells }, i) => (
                  <tr key={i}>
                    {cells.map((cell, j) =>
                      j === 0 ? (
                        <th key={j} scope="row">
                          {rich(cell)}
                        </th>
                      ) : (
                        <td key={j}>{rich(cell)}</td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </Section>
    </div>
  );
}

function TipsColumn({ section }: { section: PageSection }) {
  return (
    <div className="at-ex-tips">
      <Section id={section.id} title={section.title}>
        {paragraphs(section.body)}
        {section.image ? (
          <figure className="at-fig">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={section.image.src} alt={section.image.alt ?? section.title} loading="lazy" width={640} height={400} />
            <figcaption>
              Daylight through a window, phone at eye height — the kind of photo the test reads well. Photo: Ivan S via Pexels.{" "}
              <a href="https://www.pexels.com/photo/woman-taking-a-photo-of-herself-7676433/">Pexels</a>
            </figcaption>
          </figure>
        ) : null}
        <ul className="at-tips">
          {(section.items ?? []).map((it) => (
            <li key={it.title}>
              <strong>{it.title}</strong> {rich(it.body ?? "")}
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

function PlainCards({ section }: { section: PageSection }) {
  return (
    <Section id={section.id} title={section.title}>
      {paragraphs(section.body)}
      <div className="at-plain-cards">
        {(section.items ?? []).map((it) => (
          <div key={it.title}>
            <h3>{it.title}</h3>
            <p>{rich(it.body ?? "")}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

function FinalCta({ section }: { section?: PageSection }) {
  if (!section) return null;
  return (
    <Section id={section.id} title={section.title} className="at-final">
      {paragraphs(section.body)}
    </Section>
  );
}

function HomeBody({ sections, faq }: { sections: PageSection[]; faq: Array<{ question: string; answer: string }> }) {
  const out: ReactNode[] = [];
  for (let i = 0; i < sections.length; i++) {
    const s = sections[i];
    if (s.id === "photo-tips" && sections[i + 1]?.id === "examples") {
      out.push(
        <div key="pair" className="at-exrow">
          <TipsColumn section={s} />
          <ExamplesColumn section={sections[i + 1]} />
        </div>,
      );
      i++;
      continue;
    }
    if (s.id === "faq") {
      out.push(
        <Faq key="faq" plain items={faq} title={s.title} lead={s.body} />,
      );
      continue;
    }
    if (s.id === "get-started") continue;
    if (s.id === "uses") {
      out.push(<PlainCards key={s.id} section={s} />);
      continue;
    }
    out.push(<CopySection key={s.id} section={s} />);
  }
  return <>{out}</>;
}

export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const finalSection = content.sections.find((s) => s.id === "get-started");
  return (
    <PageShell config={config}>
      <HeroTool id="tool" title={content.h1} lead={<p>{rich(content.heroText)}</p>}>
        <FaceTool mode="attractiveness" toolId="tool" sampleSrc="/images/sample-face.jpg" />
      </HeroTool>
      <HomeBody sections={content.sections} faq={content.faq ?? []} />
      <FinalCta section={finalSection} />
    </PageShell>
  );
}
