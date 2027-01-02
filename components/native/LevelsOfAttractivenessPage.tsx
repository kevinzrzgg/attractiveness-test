import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { Closing } from "@/components/Layout";
import { PageShell } from "@/components/site/SiteChrome";
import { DocPage } from "@/components/site/DocPage";

/**
 * The levels-of-attractiveness guide, rendered through the shared DocPage
 * pattern: the tool entry sits above the sections (so the worked examples
 * land below it), a closing tool call precedes the FAQ, and the page links
 * back to the /attractiveness-scale/ hub in its CTAs and related strip.
 */
export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const links = (content.ctas ?? []).filter((c) => c.href && (!c.action || c.action === "link"));
  const primary = links[0];
  const rest = links.slice(1);
  return (
    <PageShell config={config}>
      <DocPage
        content={content}
        updated={{ iso: "2027-01-02", label: "2 January 2027" }}
        faqTitle="Questions this page answers"
        beforeFaq={primary ? (
          <Closing
            id="take-the-free-test"
            title="Try the free test"
            line="One front-facing photo in your browser: a 0–100 score with symmetry, proportions and golden-ratio subscores, the photo never uploaded."
            action={<a className="ss-primary" href={primary.href}>{primary.label}</a>}
          />
        ) : null}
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
        Related: <a href="/attractiveness-scale/">what the 0–100 score bands mean</a> ·{" "}
        <a href="/face-attractiveness-score/">what the result report includes</a> ·{" "}
        <a href="/what-is-an-attractiveness-test/">whether the score can be trusted</a>
      </p>
    </PageShell>
  );
}
