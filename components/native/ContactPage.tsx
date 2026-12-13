"use client";

import { useState, type FormEvent } from "react";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";
import { Section } from "@/components/Layout";
import { PageShell } from "@/components/site/SiteChrome";
import { PageSections, Faq } from "@/components/site/PageBits";


export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const ui = uiStringsFor("en");
  return (
    <PageShell config={config}>
      <ContactForm ui={ui} title={content.h1} lead={content.heroText} />
      <PageSections sections={content.sections} />
      <Faq items={content.faq} />
    </PageShell>
  );
}

function ContactForm({ ui, title, lead }: { ui: UiStrings; title: string; lead: string }) {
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
    <Section id="contact" title={title} level={1} lead={lead}>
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
        <button className="ss-primary" type="submit" aria-busy={status === "busy"} style={{ width: "fit-content" }}>
          {status === "busy" ? c.sending : c.send}
        </button>
      </form>
      <p className="at-fine">Page last updated <time dateTime="2026-12-12">12 December 2026</time></p>
    </Section>
  );
}
