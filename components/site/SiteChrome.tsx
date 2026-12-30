"use client";

import { uiStringsFor } from "@/lib/ui-strings";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Footer, Header } from "@/components/Layout";
import { AccountArea } from "@/components/AccountArea";
import { SiteEvents } from "@/components/SiteEvents";
import type { SiteConfig } from "@/lib/site-config";
import AnalyticsTags from "@/components/AnalyticsTags";

type LinkLike = { label: string; href: string };

function navLinks(links: LinkLike[], pathname: string) {
  const norm = (h: string) => (h === "/" ? "/" : h.replace(/\/$/, ""));
  return links.map((l) => (
    <Link key={l.href} href={l.href} aria-current={norm(l.href) === norm(pathname) ? "page" : undefined}>
      {l.label}
    </Link>
  ));
}

export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const ui = uiStringsFor("en");
  const pathFromHook = usePathname();
  const pathname = currentPath ?? pathFromHook ?? "";
  const nav = (config.nav ?? []) as LinkLike[];
  return (
    <Header
      className="at-header"
      menuLabel={ui.menuLabel}
      brand={
        <Link href="/" className="at-brand" aria-label="Attractiveness Test">
          {config.brandLogo ? (
            <img className="brand-logo" src={config.brandLogo} alt="" width="28" height="28" />
          ) : (
            <img className="brand-logo" src="/brand/logo.svg" alt="" width="28" height="28" />
          )}
          <span>Attractiveness Test</span>
        </Link>
      }
      links={navLinks(nav, pathname)}
      actions={<AccountArea />}
    />
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const ui = uiStringsFor("en");
  const note = config.footerNote ?? "";
  const email = note.match(/[\w.+-]+@[\w-]+\.[\w.-]+/)?.[0] ?? "";
  const at = email ? note.indexOf(email) : -1;
  const groups = (config.footerGroups ?? []) as unknown as { title: string; links: LinkLike[] }[];
  return (
    <Footer
      className="at-footer"
      smallprint={
        <>
          <p>{ui.entertainmentOnly}</p>
          <p>
            {at >= 0 ? (
              <>
                {note.slice(0, at).trimEnd()} <a href={`mailto:${email}`}>{email}</a>
                {note.slice(at + email.length)}
              </>
            ) : (
              note
            )}
          </p>
          <p>© {new Date().getFullYear()} {ui.chrome.copyright}</p>
        </>
      }
    >
      {groups.map((g) => (
        <div key={g.title} className="at-footer-col">
          <h2>{g.title}</h2>
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
            {g.links.map((l) => (
              <li key={l.href}>
                <Link href={l.href}>{l.label}</Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Footer>
  );
}

export function SkipLink() {
  const ui = uiStringsFor("en");
  return (
    <a href="#main" className="at-skip">
      {ui.skipToContent}
    </a>
  );
}

export function PageShell({ config, children }: { config: SiteConfig; children: ReactNode }) {
  return (
    <>
      <AnalyticsTags />
      <SiteEvents />
      <SkipLink />
      <SiteHeader config={config} />
      <main id="main">{children}</main>
      <SiteFooter config={config} />
    </>
  );
}
