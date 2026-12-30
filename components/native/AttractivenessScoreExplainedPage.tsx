import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { PageShell } from "@/components/site/SiteChrome";
import { DocPage } from "@/components/site/DocPage";

/**
 * Guide page: renders the approved copy in content/attractiveness-score-explained.json
 * as it is — hero, sections (with their tables and steps), then the questions —
 * in the same family as the other guide pages.
 */
export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const links = (content.ctas ?? []).filter((c) => c.href && (!c.action || c.action === "link"));
  const primary = links[0];
  const rest = links.slice(1);
  return (
    <PageShell config={config}>
      <DocPage
        content={content}
        updated={{ iso: "2026-12-30", label: "30 December 2026" }}
      >
        {primary ? (
          <p>
            <a className="ss-primary" href={primary.href}>{primary.label}</a>
          </p>
        ) : null}
        {rest.length ? (
          <p>
            {rest.map((c) => (
              <a key={c.href} className="at-quiet" href={c.href}>{c.label}</a>
            ))}
          </p>
        ) : null}
      </DocPage>
      <p className="at-fine">
        Related: <a href="/face-attractiveness-score/">how to read your own score</a> · <a href="/attractiveness-scale/">the scale bands, 0 to 100</a> · <a href="/what-is-an-attractiveness-test/">what an attractiveness test is</a>
      </p>
    </PageShell>
  );
}
