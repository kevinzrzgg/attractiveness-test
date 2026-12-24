import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { PageShell } from "@/components/site/SiteChrome";
import { Faq, BackToTool, paragraphs } from "@/components/site/PageBits";
import { Section, Closing } from "@/components/Layout";
import { PLANS } from "@/lib/pricing";
import { WeekResults } from "@/components/site/WeekResults";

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
        <p className="at-fine">Page last updated <time dateTime="2026-12-13">13 December 2026</time></p>
        {plans ? paragraphs(plans.body) : null}
        <p className="at-fine" data-shipsite-offer-terms>{ui.pricing.paidNote}</p>
        <p className="at-fine" data-shipsite-refund-cancel>
          Both paid plans are a one-time payment, so nothing renews and there is nothing to cancel. A full refund is given when the report never arrives, will not open, or you were charged twice.{" "}
          <a href="/refund/">Read the refund policy</a>.
        </p>
        <WeekResults />
        <div className="at-plans ss-cards">
          {PLANS.map((p) => (
            <article key={p.id} className="at-tier" data-featured={p.featured ? "" : undefined} data-shipsite-tier={p.id}>
              <h3>{p.name}</h3>
              {p.hrefFree ? <p className="at-price">{p.priceLabel}</p> : null}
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
                <>
                  <a
                    className="at-soon"
                    aria-disabled="true"
                    data-shipsite-checkout
                    data-product={p.id}
                    data-tier={p.id}
                    title={ui.pricing.comingSoon}
                  >
                    {p.cta}
                  </a>
                  <p className="at-fine">{ui.pricing.salesPaused}</p>
                </>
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
      <Closing id="back-to-tool" title="Start with the free test" line="The score on your photo costs nothing. The full written report is coming soon." action={<a className="ss-primary" href="/#tool">{content.ctas?.[0]?.label ?? "Score my face free"}</a>} />
    </PageShell>
  );
}
