// Local stand-in: the platform's builder rewrites this file from shared/selling-funnel.ts on every build.
export function installShipsiteFunnel(track) {
  const w = typeof window === "undefined" ? null : window;
  if (!w) return;
  const props = (el) => { const o = {}; for (const a of el.attributes) { const n = a.name.replace(/^data-shipsite-/, "").replace(/-([a-z])/g, (_, c) => c.toUpperCase()); if (a.name.startsWith("data-shipsite-")) o[n] = a.value; } return o; };
  const seen = new WeakSet();
  const report = () => w.document.querySelectorAll("[data-shipsite-paywall]").forEach((el) => { if (seen.has(el) || !(el.offsetWidth || el.offsetHeight)) return; seen.add(el); track("paywall_shown", props(el)); });
  report(); new MutationObserver(report).observe(w.document.documentElement, { subtree: true, childList: true });
  w.document.addEventListener("click", (e) => { const el = e.target?.closest?.("[data-shipsite-cta]"); if (el) track("cta_click", props(el)); }, true);
}
