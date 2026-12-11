"use client";

import { useEffect, useState } from "react";

/** Real completed tests in the last 7 days. Zero stays zero: the line never invents a count. */
export function WeekResults() {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/_site/events?name=task_complete")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (live && data && typeof data.count === "number") setCount(data.count);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  if (count === null) return null;
  const noun = count === 1 ? "result" : "results";
  return (
    <p className="at-fine" data-shipsite-week-results data-count={count}>
      {count} real {noun} in the last 7 days.
    </p>
  );
}
