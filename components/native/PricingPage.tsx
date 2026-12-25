import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { PageShell } from "@/components/site/SiteChrome";
import { Faq, paragraphs } from "@/components/site/PageBits";
import { Plans, PlanCard, Section, Closing } from "@/components/Layout";
import { PLANS } from "@/lib/pricing";
import { WeekResults } from "@/components/site/WeekResults";

export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const byId = Object.fromEntries(content.sections.map((s) => [s.id, s]));
  const plans = byId.plans;
  const comparison = byId.comparison;
  const table = comparison?.table;
  const faq = byId.faq;
  const updated = (content as { updated?: string }).updated ?? "2026-12-25";
  const updatedLabel = new Date(`${updated}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
  return (
    <PageShell config={config}>
      <Section id="plans" title={content.h1} level={1} lead={content.heroText}>
        <p className="at-fine">Page last updated <time dateTime={updated}>{updatedLabel}</time></p>
        {plans ? paragraphs(plans.body) : null}
        <p className="at-fine" data-shipsite-refund-cancel>
          Pro and Studio renew until you cancel — cancel anytime in your account and no further charge is made. A full refund is given when a report never arrives, will not open, or you were charged twice.{" "}
          <a href="/refund/">Read the refund policy</a>.
        </p>
        <WeekResults />
        <Plans
          periods={{ month: "Monthly", year: "Yearly — save 37%" }}
          defaultPeriod="month"
        >
          {PLANS.flatMap((plan) =>
            plan.variants.map((variant) => (
              <PlanCard
                key={variant.id}
                name={plan.name}
                price={variant.priceLabel}
                period={variant.per}
                terms={variant.terms}
                features={plan.benefits}
                featured={variant.featured}
                billing={variant.billing === "once" ? undefined : variant.billing}
                action={
                  <a
                    className={plan.tier === "free" ? "ss-primary at-secondary" : "ss-plan-cta"}
                    href={variant.href}
                    data-shipsite-checkout={plan.tier === "free" ? undefined : true}
                    data-product={plan.tier === "free" ? undefined : variant.id}
                    data-shipsite-cta={plan.tier === "free" ? undefined : "paid"}
                    data-tier={plan.tier === "free" ? undefined : plan.tier}
                    data-shipsite-offer={variant.id === "pro-monthly" ? "pro-first-month-2" : undefined}
                  >
                    {variant.cta}
                  </a>
                }
              >
                {plan.tier === "free" ? null : <p className="at-fine" data-shipsite-gain>{plan.gain}</p>}
              </PlanCard>
            ))
          )}
        </Plans>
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
      {faq ? <Faq items={content.faq} title={faq.title} lead={faq.body} /> : null}
      <Closing id="back-to-tool" title="Start with the free test" line="The score on your photo costs nothing. Pay only if you want the full written report." action={<a className="ss-primary" href="/#tool">{content.ctas?.[0]?.label ?? "Score my face free"}</a>} />
    </PageShell>
  );
}
