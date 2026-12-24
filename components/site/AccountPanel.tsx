"use client";

import { useEffect, useState } from "react";
import { uiStringsFor } from "@/lib/ui-strings";
import { AccountArea } from "@/components/AccountArea";
import { PLANS } from "@/lib/pricing";

type PlanInfo = { tier?: string; reports_remaining?: number; subscription?: unknown | null };

/** The tier's display name for its contract id. */
function tierName(tier: string | undefined): string {
  if (!tier) return "Free";
  const plan = PLANS.find((p) => p.id === tier);
  if (plan) return plan.name;
  return tier.charAt(0).toUpperCase() + tier.slice(1);
}

/**
 * The account page's working surface: a sign-in checkpoint naming the step, then the
 * visitor's own ledger — account, plan, report credits — as labelled rows.
 */
export function AccountPanel() {
  const ui = uiStringsFor("en");
  const [state, setState] = useState<"loading" | "out" | "in" | "error">("loading");
  const [email, setEmail] = useState("");
  const [plan, setPlan] = useState<PlanInfo | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const me = await fetch("/api/auth/me", { headers: { accept: "application/json" } });
        const meData = await me.json().catch(() => ({}));
        if (!alive) return;
        if (!me.ok || !meData?.user) { setState("out"); return; }
        setEmail(String(meData.user.email ?? ""));
        const planRes = await fetch("/api/pay/plan", { headers: { accept: "application/json" } });
        const planData = planRes.ok ? await planRes.json().catch(() => null) : null;
        if (!alive) return;
        setPlan(planData ?? { tier: "free" });
        setState("in");
      } catch {
        if (alive) setState("error");
      }
    })();
    return () => { alive = false; };
  }, []);

  if (state === "loading") {
    return <p className="at-ledger-note" role="status">{ui.account.loading}</p>;
  }
  if (state === "error") {
    return <p className="at-ledger-note" role="alert">{ui.account.signInError}</p>;
  }

  if (state === "out") {
    return (
      <div className="at-ledger" data-state="signed-out">
        <p className="at-ledger-lead">{ui.account.signInLead}</p>
        <AccountArea layout="list" pricingHref="/pricing/" />
      </div>
    );
  }

  const remaining = typeof plan?.reports_remaining === "number" ? plan.reports_remaining : null;
  return (
    <div className="at-ledger" data-state="signed-in">
      <dl className="at-ledger-rows">
        <div className="at-ledger-row">
          <dt>{ui.account.accountLabel}</dt>
          <dd>{email}</dd>
        </div>
        <div className="at-ledger-row">
          <dt>{ui.account.planLabel}</dt>
          <dd>{tierName(plan?.tier)}</dd>
        </div>
        {remaining !== null ? (
          <div className="at-ledger-row">
            <dt>{ui.account.quotaLabel}</dt>
            <dd>{remaining}</dd>
          </div>
        ) : null}
        <div className="at-ledger-row">
          <dt>{ui.account.savedLabel}</dt>
          <dd>{ui.account.noSaved}</dd>
        </div>
      </dl>
      <p className="at-ledger-actions">
        {plan?.subscription ? <a className="at-btn at-btn-secondary" href="/api/pay/portal">{ui.account.manage}</a> : null}
        <a className="at-btn at-btn-secondary" href="/pricing/">{ui.account.viewPlans}</a>
      </p>
    </div>
  );
}

export default AccountPanel;
