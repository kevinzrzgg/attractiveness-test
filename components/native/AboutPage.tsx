import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { PageShell } from "@/components/site/SiteChrome";
import { DocPage } from "@/components/site/DocPage";

export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  return (
    <PageShell config={config}>
      <DocPage content={content} />
    </PageShell>
  );
}
