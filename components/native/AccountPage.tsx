import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { PageShell } from "@/components/site/SiteChrome";
import { DocPage } from "@/components/site/DocPage";
import { AccountPanel } from "@/components/site/AccountPanel";

/** Your Account: the sign-in checkpoint and the visitor's own plan ledger lead, then the approved sections. */
export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  return (
    <PageShell config={config}>
      <DocPage content={content}>
        <AccountPanel />
      </DocPage>
    </PageShell>
  );
}
