"use client";

/**
 * The homepage's one primary CTA (orq_rq1fjh1djm): "Start now", above the fold,
 * anchored to the upload area in the tool below it. Clicking it opens the photo
 * picker directly, so a first-time visitor's first click is the action that
 * starts the tool — no scan, no second decision.
 */
export default function StartNow({ toolId }: { toolId: string }) {
  return (
    <div className="at-hero-start">
      <a
        className="ss-primary"
        href={`#${toolId}`}
        onClick={(e) => {
          const input = document.querySelector<HTMLElement>(`section[data-tool="${toolId}"] [data-tool-input="photo"]`);
          if (input) {
            e.preventDefault();
            input.click();
          }
        }}
      >
        Start now
      </a>
      <p className="at-hint">Upload a front-facing photo — you get a score out of 100.</p>
    </div>
  );
}
