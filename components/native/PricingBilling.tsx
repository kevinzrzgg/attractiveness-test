"use client";

import { useState } from "react";

type Period = "monthly" | "annual";

/**
 * The billing switch on the pricing page. Both plan sets are in the server-rendered
 * HTML; choosing a period toggles a data attribute on the document root and the
 * stylesheet hides the other set, so the switch works before hydration too.
 */
export function BillingToggle() {
  const [period, setPeriod] = useState<Period>("monthly");
  const choose = (next: Period) => {
    setPeriod(next);
    document.documentElement.dataset.billing = next;
  };
  return (
    <div className="at-billing" role="group" aria-label="Billing period">
      <button type="button" className="at-billing-btn" aria-pressed={period === "monthly"} onClick={() => choose("monthly")}>
        Monthly
      </button>
      <button type="button" className="at-billing-btn" aria-pressed={period === "annual"} onClick={() => choose("annual")}>
        Yearly <span className="at-save">save up to 18%</span>
      </button>
    </div>
  );
}
