"use client";

import { uiStringsFor } from "@/lib/ui-strings";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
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
  const siblings = (config.toolSpecs ?? [])
    .filter((t) => t.id !== "attractiveness-test")
    .map((t) => ({ label: (t as { navLabel?: string; title: string }).navLabel ?? (t as { title: string }).title, href: (t as { route?: string }).route ?? "" }))
    .filter((l) => l.href);
  const guides = ["/attractiveness-scale/", "/face-measurements/", "/what-is-an-attractiveness-test/"];
  const faceTests = [
    ...siblings,
    ...(config.routes ?? [])
      .filter((r) => guides.includes(r.path))
      .map((r) => ({ label: r.navLabel ?? r.path, href: r.path })),
  ];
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
      links={navLinks(nav.filter((l) => l.href !== "/pricing/"), pathname)}
      group={{
        // The group's parent label is a real link to the overview page (QA chg_ux_93bd53aaa64faddc:
        // a dead click before). Header renders it inside <summary>, so the arrow still toggles
        // the disclosure and the label itself navigates.
        label: (
          <Link href="/what-is-an-attractiveness-test/" aria-current={pathname.replace(/\/$/, "") === "/what-is-an-attractiveness-test" ? "page" : undefined}>
            {ui.chrome.faceTests}
          </Link>
        ),
        links: navLinks(faceTests, pathname),
      }}
      actions={
        <>
          <AccountArea />
          <Link href="/pricing/" className="at-header-cta" data-shipsite-nav-pricing>
            {ui.chrome.pricing}
          </Link>
        </>
      }
    />
  );
}

const LEGAL: LinkLike[] = [
  { label: "Privacy Policy", href: "/privacy/" },
  { label: "Terms of Service", href: "/terms/" },
  { label: "Cookie Policy", href: "/cookies/" },
  { label: "Refund Policy", href: "/refund/" },
];

export function SiteFooter({ config }: { config: SiteConfig }) {
  const ui = uiStringsFor("en");
  const contactEmail = (config as { contactEmail?: string }).contactEmail ?? (config as { supportEmail?: string }).supportEmail;
  const groups = (config.footerGroups ?? []) as unknown as { title: string; links: LinkLike[] }[];
  return (
    <Footer
      className="at-footer"
      smallprint={
        <>
          <p>{ui.entertainmentOnly}</p>
          <p>
            {ui.footerNote ? `${ui.footerNote} ` : ""}
            {contactEmail ? (
              <>
                <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
              </>
            ) : null}
          </p>
          <ul className="at-footer-legal">
            {LEGAL.map((l) => (
              <li key={l.href}>
                <Link href={l.href}>{l.label}</Link>
              </li>
            ))}
          </ul>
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

const SIGN_IN_ERRORS = ["sign_in_state_mismatch", "sign_in_failed", "sign_in_cancelled"] as const;
const SIGN_IN_NOTICE = "Sign-in didn't finish. Please try again — pick your account and continue.";

// A Google sign-in that does not complete lands back on the page with ?error=…: without this
// notice the visitor had no idea whether they were signed in. The param is stripped afterwards so
// a reload does not repeat the notice.
function SignInNotice() {
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const error = params.get("error");
    if (error && (SIGN_IN_ERRORS as readonly string[]).includes(error)) {
      setMessage(SIGN_IN_NOTICE);
      params.delete("error");
      const rest = params.toString();
      window.history.replaceState(null, "", `${window.location.pathname}${rest ? `?${rest}` : ""}${window.location.hash}`);
    }
  }, []);
  if (!message) return null;
  return (
    <div className="at-signin-notice" role="status">
      <p>{message}</p>
      <button type="button" onClick={() => setMessage(null)}>
        Dismiss
      </button>
    </div>
  );
}

export function PageShell({ config, children }: { config: SiteConfig; children: ReactNode }) {
  return (
    <>
      <AnalyticsTags />
      <SiteEvents />
      <SkipLink />
      <SignInNotice />
      <SiteHeader config={config} />
      <main id="main">{children}</main>
      <SiteFooter config={config} />
    </>
  );
}
