"use client";

import { useState, type FormEvent } from "react";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";
import { PageShell } from "@/components/site/SiteChrome";
import { CopySection, paragraphs, rich, type CopySection as CopySectionT } from "@/components/site/PageBits";


export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const ui = uiStringsFor("en");
  const happens = content.sections[0]!;
  const write = content.sections[1]!;
  const instead = content.sections[2]!;
  return (
    <PageShell config={config}>
      <section id="contact" aria-labelledby="contact-title" className="at-contact-hero">
        <h1 id="contact-title">{content.h1}</h1>
        <p className="at-lead">{rich(content.heroText)}</p>
        <div className="at-contact-grid">
          <ContactForm ui={ui} />
          <aside className="at-contact-aside" aria-label="How to reach the site and what happens next">
            <AsideCard section={write} />
            <AsideCard section={happens} />
          </aside>
        </div>
      </section>
      <CopySection section={instead} />
    </PageShell>
  );
}

function AsideCard({ section }: { section: CopySectionT }) {
  return (
    <div className="at-aside-card">
      <h2>{section.title}</h2>
      {paragraphs(section.body)}
    </div>
  );
}

function ContactForm({ ui }: { ui: UiStrings }) {
  const c = ui.contact;
  const [status, setStatus] = useState<"" | "busy" | "ok" | "fail" | "invalid">("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "");
    const message = String(data.get("message") ?? "").trim();
    if (!message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus("invalid");
      return;
    }
    setStatus("busy");
    try {
      const res = await fetch("/api/_site/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, message }) });
      setStatus(res.ok ? "ok" : "fail");
      if (res.ok) form.reset();
    } catch {
      setStatus("fail");
    }
  }
  return (
    <form className="at-form" data-shipsite-contact onSubmit={submit} noValidate>
      <label>
        {c.emailLabel}
        <input type="email" name="email" autoComplete="email" required />
      </label>
      <label>
        {c.messageLabel}
        <textarea name="message" required />
      </label>
      <p className="at-status" data-shipsite-status role="status" aria-live="polite">
        {status === "busy" ? c.sending : status === "ok" ? c.sent : status === "fail" ? c.failed : status === "invalid" ? c.invalid : ""}
      </p>
      <button className="ss-primary" type="submit" aria-busy={status === "busy"}>
        {status === "busy" ? c.sending : c.send}
      </button>
    </form>
  );
}
