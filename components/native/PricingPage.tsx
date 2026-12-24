import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { PageShell } from "@/components/site/SiteChrome";
import { Faq, BackToTool, paragraphs } from "@/components/site/PageBits";
import { Section, Closing } from "@/components/Layout";
import { PLANS } from "@/lib/pricing";
import PlanCards from "@/components/native/PlanCards";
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
        <p className="at-fine">Page last updated <time dateTime="2026-12-24">24 December 2026</time></p>
        {plans ? paragraphs(plans.body) : null}
        <p className="at-fine" data-shipsite-offer-terms>{ui.pricing.paidNote}</p>
        <p className="at-fine" data-shipsite-refund-cancel>
          Pro and Studio are subscriptions with monthly or annual billing that renew until you cancel, and the Credit Pack is a single payment. A full refund is given when a report never arrives, will not open, or you were charged twice.{" "}
          <a href="/refund/">Read the refund policy</a>.
        </p>
        <WeekResults />
        <PlanCards plans={PLANS} />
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
