"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";
import { Section } from "@/components/Layout";
import { PageShell } from "@/components/site/SiteChrome";
import { PageSections, paragraphs, rich } from "@/components/site/PageBits";
import { useAccount } from "@/components/AccountArea";


export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const ui = uiStringsFor("en");
  const open = content.sections[0]!;
  // A report opens in place: /report/?r=rpt_… reads that one report and renders it here.
  const [rid, setRid] = useState<string | null>(null);
  useEffect(() => {
    setRid(new URLSearchParams(window.location.search).get("r"));
  }, []);
  return (
    <PageShell config={config}>
      <Section id={open.id} title={content.h1} level={1} lead={content.heroText}>
        {rid ? <ReportView ui={ui} rid={rid} /> : paragraphs(open.body)}
        {rid ? null : <ReportList ui={ui} />}
        <ReportCard ui={ui} />
        {open.steps?.length ? (
          <ol className="at-steps">
            {open.steps.map((step, index) => (
              <li key={index}>
                <strong>{step.title}</strong>
                {step.body ? rich(step.body) : null}
              </li>
            ))}
          </ol>
        ) : null}
      </Section>
      <PageSections sections={content.sections.slice(1)} />
    </PageShell>
  );
}

function ReportCard({ ui }: { ui: UiStrings }) {
  const r = ui.report;
  const account = useAccount();
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  const [signInPrompt, setSignInPrompt] = useState(false);
  const [busy, setBusy] = useState(false);
  const [balance, setBalance] = useState<number | null>(null);
  const [returnTo, setReturnTo] = useState("/report/");

  useEffect(() => {
    setReturnTo(`${window.location.pathname}${window.location.search}`);
  }, []);

  // The account's credit balance: the Worker answers reports_remaining only to a verified session.
  useEffect(() => {
    if (account.status !== "signed-in") {
      setBalance(null);
      return;
    }
    fetch("/api/pay/plan", { credentials: "same-origin", headers: { accept: "application/json" }, cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((body: unknown) => {
        const remaining = (body as { reports_remaining?: unknown } | null)?.reports_remaining;
        if (typeof remaining === "number") setBalance(Number(remaining));
      })
      .catch(() => undefined);
  }, [account.status]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const value = code.trim();
    if (!value) {
      setSignInPrompt(false);
      setNote(r.enterCode);
      return;
    }
    setBusy(true);
    setNote("");
    try {
      // What the code itself says comes first: a wrong code never reaches sign-in.
      const check = await fetch(`/api/report/${encodeURIComponent(value)}`, { credentials: "same-origin", headers: { accept: "application/json" }, cache: "no-store" });
      if (check.status === 404) { setNote(r.notFound); return; }
      if (!check.ok) { setNote(r.failed); return; }
      const info = await check.json().catch(() => null) as { status?: string } | null;
      if (info?.status === "redeemed") { setNote(r.alreadyUsed); return; }
      // The code is real: the identity checkpoint, then the redemption itself.
      if (account.status !== "signed-in") { setSignInPrompt(true); return; }
      const redeem = await fetch("/api/report/redeem", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", accept: "application/json" },
        body: JSON.stringify({ code: value }),
      });
      if (redeem.status === 404) { setNote(r.notFound); return; }
      if (redeem.status === 409) { setNote(r.alreadyUsed); return; }
      if (redeem.status === 401) { setSignInPrompt(true); return; }
      if (!redeem.ok) { setNote(r.failed); return; }
      const done = await redeem.json().catch(() => null) as { reports_remaining?: unknown } | null;
      setCode("");
      setSignInPrompt(false);
      if (typeof done?.reports_remaining === "number") setBalance(Number(done.reports_remaining));
      setNote(r.redeemed);
    } catch {
      setNote(r.failed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="at-form at-report-card" data-shipsite-report-code onSubmit={submit} noValidate>
      <label>
        {r.codeLabel}
        <input
          name="code"
          value={code}
          autoComplete="off"
          spellCheck={false}
          placeholder="FACE-12AB-34CD"
          onChange={(event) => { setCode(event.target.value); if (note) setNote(""); }}
        />
      </label>
      <button className="ss-primary" type="submit" aria-busy={busy}>
        {busy ? r.loading : r.redeem}
      </button>
      <p className="at-status" role="status" aria-live="polite">
        {signInPrompt
          ? <a href={`/api/auth/google/start?returnTo=${encodeURIComponent(returnTo)}`} data-shipsite-google-login="true">{r.signIn}</a>
          : note}
      </p>
      {account.status === "signed-in" && balance !== null
        ? <p className="at-fine">{balance > 0 ? r.remaining(balance) : r.noReports}</p>
        : null}
    </form>
  );
}

function ReportView({ ui, rid }: { ui: UiStrings; rid: string }) {
  const r = ui.report;
  const [view, setView] = useState<
    | { kind: "loading" }
    | { kind: "denied" }
    | { kind: "error" }
    | { kind: "ready"; lead: string; score: number; band: string; sections: Array<{ title: string; body: string }>; createdAt: string }
  >({ kind: "loading" });
  const [returnTo, setReturnTo] = useState(`/report/?r=${encodeURIComponent(rid)}`);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setReturnTo(`${window.location.pathname}${window.location.search}`);
  }, []);

  useEffect(() => {
    let dead = false;
    setView({ kind: "loading" });
    fetch(`/api/report/get?id=${encodeURIComponent(rid)}`, { credentials: "same-origin", headers: { accept: "application/json" }, cache: "no-store" })
      .then(async (res) => {
        const body = (await res.json().catch(() => null)) as { report?: { lead?: unknown; score?: unknown; band?: unknown; sections?: unknown }; created_at?: unknown } | null;
        if (dead) return;
        const score = body?.report && typeof body.report.score === "number" ? body.report.score : NaN;
        if (res.ok && body?.report && typeof body.report.lead === "string" && typeof body.report.band === "string" && Number.isFinite(score) && Array.isArray(body.report.sections)) {
          setView({
            kind: "ready",
            lead: body.report.lead,
            score,
            band: body.report.band,
            sections: body.report.sections as Array<{ title: string; body: string }>,
            createdAt: typeof body.created_at === "string" ? body.created_at : "",
          });
        } else if (res.status === 401) setView({ kind: "denied" });
        else setView({ kind: "error" });
      })
      .catch(() => { if (!dead) setView({ kind: "error" }); });
    return () => { dead = true; };
  }, [rid, attempt]);

  if (view.kind === "loading") {
    return <p className="at-status" aria-busy="true">{r.loadingReport}</p>;
  }
  if (view.kind === "denied") {
    return (
      <div className="at-form at-report-card">
        <p className="at-status" role="status">{r.signIn}</p>
        <a className="ss-primary" href={`/api/auth/google/start?returnTo=${encodeURIComponent(returnTo)}`} data-shipsite-google-login="true">{r.signIn}</a>
      </div>
    );
  }
  if (view.kind === "error") {
    return (
      <div className="at-form at-report-card">
        <p className="at-status" role="status">{r.viewError}</p>
        <button type="button" className="at-btn-quiet" onClick={() => setAttempt((a) => a + 1)}>{r.tryAgain}</button>
      </div>
    );
  }
  return (
    <article className="at-report-open">
      <header className="at-report-head">
        <p className="at-report-score"><b>{view.score}</b><small>/ 100</small></p>
        <div>
          <p className="at-report-band">{view.band}</p>
          <p className="at-fine">{view.lead.replace(/^./, (c) => c.toUpperCase())}</p>
          {view.createdAt ? <p className="at-fine">{r.writtenOn(view.createdAt)}</p> : null}
        </div>
      </header>
      {view.sections.map((section, index) => (
        <section key={index}>
          <h2>{section.title}</h2>
          {section.body.split("\n\n").map((para, paraIndex) => (
            <p key={paraIndex}>{para}</p>
          ))}
        </section>
      ))}
    </article>
  );
}

function ReportList({ ui }: { ui: UiStrings }) {
  const r = ui.report;
  const account = useAccount();
  const [list, setList] = useState<Array<{ id: string; score: number; created_at: string }> | null>(null);
  const [balance, setBalance] = useState<number | null>(null);

  useEffect(() => {
    if (account.status !== "signed-in") {
      setList(null);
      setBalance(null);
      return;
    }
    let dead = false;
    fetch("/api/report/list", { credentials: "same-origin", headers: { accept: "application/json" }, cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((body: unknown) => {
        const reports = (body as { reports?: unknown } | null)?.reports;
        if (!dead) setList(Array.isArray(reports) ? (reports as Array<{ id: string; score: number; created_at: string }>) : []);
      })
      .catch(() => { if (!dead) setList([]); });
    fetch("/api/pay/plan", { credentials: "same-origin", headers: { accept: "application/json" }, cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((body: unknown) => {
        const remaining = (body as { reports_remaining?: unknown } | null)?.reports_remaining;
        if (!dead && typeof remaining === "number") setBalance(Number(remaining));
      })
      .catch(() => undefined);
    return () => { dead = true; };
  }, [account.status]);

  if (account.status !== "signed-in" || list === null) return null;
  return (
    <div className="at-report-list">
      <h2>{r.yourReports}</h2>
      {list.length > 0 ? (
        <ul>
          {list.map((item) => (
            <li key={item.id}>
              <a href={`/report/?r=${item.id}`}>{r.openReport}</a>
              <span className="at-report-meta">
                {item.score}/100, {r.writtenOn(item.created_at)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <>
          <p>{balance !== null && balance > 0 ? r.creditReady : r.notYet}</p>
          <p className="at-report-links">
            <a href="/#tool">{r.runTest}</a>
            <a href="/#tool">{r.tryFree}</a>
          </p>
        </>
      )}
    </div>
  );
}
