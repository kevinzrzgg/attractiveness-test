import type { ReactNode } from "react";
import { Section } from "@/components/Layout";
import type { PageContent } from "@/lib/content";
import { Faq, PageSections, rich } from "@/components/site/PageBits";

/** A reading page (policy, terms): its title and lead, then its sections in their approved order, then its questions. */
export function DocPage({ content, children, updated, asides, faqTitle, faqLead, beforeFaq }: { content: PageContent; children?: ReactNode; updated?: { iso: string; label: string }; asides?: Record<string, ReactNode>; faqTitle?: string; faqLead?: string; beforeFaq?: ReactNode }) {
  return (
    <>
      <Section id="top" title={content.h1} level={1} lead={rich(content.heroText ?? "")} className="at-doc-head" />
      {children}
      <PageSections sections={content.sections} asides={asides} />
      {beforeFaq}
      {content.faq?.length ? <Faq items={content.faq} title={faqTitle} lead={faqLead} /> : null}
      {updated ? <p className="at-fine">Page last updated <time dateTime={updated.iso}>{updated.label}</time></p> : null}
    </>
  );
}
