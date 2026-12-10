import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { PageShell } from "@/components/site/SiteChrome";
import { Faq, BackToTool, paragraphs, rich } from "@/components/site/PageBits";
import { Section, Closing } from "@/components/Layout";
import { PLANS } from "@/lib/pricing";

const ui = uiStringsFor("en");

export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const byId = Object.fromEntries(content.sections.map((s) => [s.id, s]));
  const plans = byId.plans;
  const comparison = byId.comparison;
  const table = comparison?.table;
  const billing = content.sections.find((s) => s.id === "faq");
  return (
    <PageShell config={config}>
      <Section id="plans" title={content.h1} level={1} lead={content.heroText}>
        {plans ? paragraphs(plans.body) : null}
        <p className="at-note">{ui.pricing.salesPaused}</p>
        <div className="at-plans ss-cards">
          {PLANS.map((p) => (
            <article key={p.id} className="at-tier" data-featured={p.featured ? "" : undefined} data-shipsite-tier={p.id}>
              <h3>{p.name}</h3>
              <p className="at-price">{p.priceLabel}</p>
              <p>{p.gain}</p>
              <ul>
                {p.benefits.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
              {p.hrefFree ? (
                <a className="ss-primary at-secondary" href={p.hrefFree}>
                  {p.cta}
                </a>
              ) : (
                <p className="at-fine" data-shipsite-tier-state="paused">{ui.pricing.comingSoon}</p>
              )}
              <p className="at-fine">{p.terms}</p>
            </article>
          ))}
        </div>
      </Section>
      {table ? (
        <Section id="comparison" title={comparison.title} band>
          {paragraphs(comparison.body)}
          <div className="at-table-wrap">
            <table className="at-table">
              <caption>{table.caption}</caption>
              <thead>
                <tr>
                  {table.columns.map((c) => (
                    <th key={c} scope="col">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row) => (
                  <tr key={row.cells[0]}>
                    <th scope="row">{row.cells[0]}</th>
                    {row.cells.slice(1).map((c, i) => (
                      <td key={i}>{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      ) : null}
            {billing ? <Faq items={content.faq} title={billing.title} lead={billing.body} /> : null}
<Closing id="back-to-tool" title="Start with the free test" line="The score on your photo costs nothing. Pay only if you want the full written report." action={<a className="ss-primary" href="/#tool">{content.ctas?.[0]?.label ?? "Score my face free"}</a>} />
    </PageShell>
  );
}
