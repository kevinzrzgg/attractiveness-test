import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { PageShell } from "@/components/site/SiteChrome";
import { Faq, paragraphs, rich } from "@/components/site/PageBits";
import { Section, Closing } from "@/components/Layout";
import { PLANS } from "@/lib/pricing";
import { WeekResults } from "@/components/site/WeekResults";
import { BillingCard } from "@/components/native/BillingCard";

export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const byId = Object.fromEntries(content.sections.map((s) => [s.id, s]));
  const plans = byId.plans;
  const comparison = byId.comparison;
  const table = comparison?.table;
  const billing = content.sections.find((s) => s.id === "faq");
  return (
    <PageShell config={config}>
      <Section id="plans" title={content.h1} level={1} lead={content.heroText}>
        <p className="at-fine">
          Page last updated <time dateTime="2026-12-25">25 December 2026</time>
        </p>
        {plans ? paragraphs(plans.body) : null}
        <p className="at-fine" data-shipsite-refund-cancel>
          Pro and Studio renew until you cancel. Credit Pack is a one-time purchase and does not renew. A full refund is given when a paid report never arrives, will not open, or you were charged twice.{" "}
          <a href="/refund/">Read the refund policy</a>.
        </p>
        <WeekResults />
        <div className="at-plans ss-cards">
          {PLANS.map((p) => (
            <BillingCard key={p.id} plan={p} />
          ))}
        </div>
      </Section>
      {table ? (
        <Section id="comparison" title={comparison.title} band>
          {paragraphs(comparison.body)}
          <div className="at-table-wrap ss-scroll">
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
                    <th scope="row">{rich(row.cells[0] ?? "")}</th>
                    {row.cells.slice(1).map((c, i) => (
                      <td key={i}>{rich(c)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      ) : null}
      {billing ? <Faq items={content.faq} title={billing.title} lead={billing.body} /> : null}
      <Closing
        id="back-to-tool"
        title="Start with the free test"
        line="The score on your photo costs nothing. Pay only if you want the written face-analysis report."
        action={<a className="ss-primary" href="/#tool">{content.ctas?.[0]?.label ?? "Score my face free"}</a>}
      />
    </PageShell>
  );
}
