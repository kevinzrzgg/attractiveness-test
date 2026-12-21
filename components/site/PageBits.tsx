import type { ReactNode } from "react";
import { Cards, Closing, Points, Section } from "@/components/Layout";
import { Figure } from "@/components/site/Figures";
import type { PageSection } from "@/lib/content";

/** Approved copy marks a bold phrase with **two stars** and a link as [text](url). */
export function rich(text: string): ReactNode {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(/\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|<time datetime="([^"]+)">([^<]+)<\/time>/g)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(m[1] ? <strong key={last}>{m[1]}</strong> : m[4] ? <time key={last} dateTime={m[4]}>{m[5]}</time> : <a key={last} href={m[3]}>{m[2]}</a>);
    last = m.index + m[0].length;
  }
  if (last < text.length || out.length === 0) out.push(text.slice(last));
  return out.length === 1 ? out[0] : out;
}

export type CopyItem = { title?: string; text?: string; body?: string };
export type CopySection = PageSection;

export function paragraphs(body?: string): ReactNode[] {
  if (!body) return [];
  return body.split(/\n\s*\n/).map((p, i) => <p key={i}>{rich(p.trim())}</p>);
}

export function toPoints(items?: CopyItem[] | string[]) {
  return (items ?? []).map((it) => (typeof it === "string" ? { text: rich(it) } : { title: rich(it.title), text: rich(it.text ?? it.body ?? "") }));
}

export function CopySection({ section, level = 2, band, aside, className }: { section: CopySection; level?: 2 | 3; band?: boolean; aside?: ReactNode; className?: string }) {
  const steps = toPoints(section.steps);
  return (
    <Section id={section.id} title={section.title} level={level} band={band} aside={aside} className={className}>
      {paragraphs(section.body)}
      {section.figure ? <Figure name={section.figure} /> : null}
      {section.stepsLayout === "cards" && steps.length ? (
        <Cards>
          {steps.map((s, i) => (
            <div key={i} className="at-card">
              {s.title ? <h3>{rich(String(s.title))}</h3> : null}
              {s.text ? <>{rich(String(s.text))}</> : null}
            </div>
          ))}
        </Cards>
      ) : steps.length && steps.every((s) => s.title || s.text) ? <ol className="at-steps">{steps.map((s, i) => <li key={i}>{s.title ? <><strong>{rich(String(s.title))} </strong></> : null}{s.text ? <>{s.text}</> : null}</li>)}</ol> : null}
      <PointList items={section.items} />
      {section.table && (
        <div className="ss-scroll">
          <table className="at-table">
            {section.table.caption && <caption>{rich(section.table.caption)}</caption>}
            <thead><tr>{section.table.columns.map(column => <th key={column} scope="col">{rich(column)}</th>)}</tr></thead>
            <tbody>
              {section.table.rows.map(({ cells }, i) => (
                <tr key={i}>{cells.map((cell, j) => j === 0
                  ? <th key={j} scope="row">{rich(cell)}</th>
                  : <td key={j}>{rich(cell)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {section.image ? (
        <figure className="at-fig">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={section.image.src} alt={section.image.alt ?? section.title} loading="lazy" width={640} height={400} />
        </figure>
      ) : null}
    </Section>
  );
}

/** The approved sections in their approved order; every third one sits on a band. */
export function PageSections({ sections, asides }: { sections: CopySection[]; asides?: Record<string, ReactNode> }) {
  return <>{sections.map((s, i) => <CopySection key={s.id} section={s} band={i % 3 === 1} aside={asides?.[s.id]} />)}</>;
}

export function ItemCards({ items }: { items: CopyItem[] }) {
  return (
    <Cards>
      {items.map((it, i) => (
        <div key={i} className="at-card">
          {it.title ? <h3>{it.title}</h3> : null}
          {it.text ?? it.body ? <p>{rich(it.text ?? it.body ?? "")}</p> : null}
        </div>
      ))}
    </Cards>
  );
}

export function PointList({ items }: { items?: CopyItem[] | string[] }) {
  const pts = toPoints(items);
  return pts.length ? <Points items={pts} /> : null;
}

export function BackToTool({ title, line, actionLabel, toolId = "tool", href, id = "back-to-tool" }: { title: string; line: string; actionLabel: string; toolId?: string; href?: string; id?: string }) {
  return <Closing id={id} title={title} line={line} action={<a className="ss-primary" href={href ?? "#" + toolId}>{actionLabel}</a>} />;
}

export function Faq({ items = [], title = "Questions people ask", lead }: { items?: Array<{ question: string; answer: string }>; title?: string; lead?: string }) {
  if (items.length === 0) return null;
  return (
    <Section id="faq" title={title}>
      {lead ? <p className="at-faq-lead">{rich(lead)}</p> : null}
      <div className="at-faq">
        {items.map((f, i) => (
          <details key={i}>
            <summary>{f.question}</summary>
            <p>{rich(f.answer)}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}
