import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { Closing } from "@/components/Layout";
import { PageShell } from "@/components/site/SiteChrome";
import { DocPage } from "@/components/site/DocPage";

/**
 * The test's pipeline, drawn as four stages: photo, landmarks, three checks, one score.
 * Schematic drawings of the checks, not a result.
 */
function PipelineDiagram() {
  const X = [8, 100, 192, 284];
  const checks = [
    { y: 30, name: "Symmetry" },
    { y: 52, name: "Proportions" },
    { y: 74, name: "Golden ratio" },
  ];
  return (
    <figure className="at-score-fig" aria-label="How an attractiveness test works: photo, landmarks, three checks, one score">
      <svg viewBox="0 0 360 118" role="img">
        <title>From your photo to landmarks to the three checks to one 0–100 score</title>
        {/* 1 · the photo */}
        <rect x={X[0]} y="26" width="68" height="56" rx="8" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.4" />
        <ellipse cx={X[0] + 34} cy="52" rx="18" ry="23" fill="none" stroke="currentColor" strokeWidth="1" />
        <circle cx={X[0] + 27} cy="48" r="1.5" fill="currentColor" />
        <circle cx={X[0] + 41} cy="48" r="1.5" fill="currentColor" />
        <line x1={X[0] + 27} y1="61" x2={X[0] + 41} y2="61" stroke="currentColor" strokeWidth="0.8" />
        <text x={X[0] + 34} y="98" textAnchor="middle" fill="currentColor" fontSize="10">1 · Photo</text>
        {/* arrow */}
        <line x1={X[0] + 72} y1="54" x2={X[1] - 4} y2="54" stroke="currentColor" strokeWidth="1" />
        <path d={`M${X[1] - 8} 50 l6 4 l-6 4`} fill="none" stroke="currentColor" strokeWidth="1" />
        {/* 2 · landmarks */}
        <rect x={X[1]} y="26" width="68" height="56" rx="8" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.4" />
        {[36, 48, 60].map((y, r) =>
          [22, 34, 46].map((dx) => <circle key={`${r}-${dx}`} cx={X[1] + dx} cy={y} r="1.5" fill="currentColor" />)
        )}
        <line x1={X[1] + 18} y1="36" x2={X[1] + 50} y2="36" stroke="currentColor" strokeWidth="0.6" opacity="0.6" />
        <text x={X[1] + 34} y="98" textAnchor="middle" fill="currentColor" fontSize="10">2 · Landmarks</text>
        {/* arrow */}
        <line x1={X[1] + 72} y1="54" x2={X[2] - 4} y2="54" stroke="currentColor" strokeWidth="1" />
        <path d={`M${X[2] - 8} 50 l6 4 l-6 4`} fill="none" stroke="currentColor" strokeWidth="1" />
        {/* 3 · the three checks */}
        <rect x={X[2]} y="14" width="68" height="80" rx="8" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.4" />
        {checks.map((c) => (
          <g key={c.name}>
            <rect x={X[2] + 8} y={c.y - 11} width="52" height="18" rx="4" fill="none" stroke="currentColor" strokeWidth="0.8" />
            <text x={X[2] + 34} y={c.y + 2} textAnchor="middle" fill="currentColor" fontSize="7">{c.name}</text>
          </g>
        ))}
        <text x={X[2] + 34} y="110" textAnchor="middle" fill="currentColor" fontSize="10">3 · Checks</text>
        {/* arrow */}
        <line x1={X[2] + 72} y1="54" x2={X[3] - 4} y2="54" stroke="currentColor" strokeWidth="1" />
        <path d={`M${X[3] - 8} 50 l6 4 l-6 4`} fill="none" stroke="currentColor" strokeWidth="1" />
        {/* 4 · one score */}
        <rect x={X[3]} y="26" width="68" height="56" rx="8" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.4" />
        <text x={X[3] + 34} y="50" textAnchor="middle" fill="currentColor" fontSize="13">0–100</text>
        <text x={X[3] + 34} y="68" textAnchor="middle" fill="currentColor" fontSize="7">one number</text>
        <text x={X[3] + 34} y="98" textAnchor="middle" fill="currentColor" fontSize="10">4 · Score</text>
      </svg>
      <figcaption>Every attractiveness test here runs the same four steps: find the landmarks, run the three geometry checks, and add the subscores into one 0–100 number.</figcaption>
    </figure>
  );
}

/** One face photographed five ways: the conditions that swing a photo score while the face stays the same. */
function SwingsDiagram() {
  const swings = [
    { x: 40, label: "Light", tilt: -8, shade: true },
    { x: 108, label: "Angle", tilt: 0, shade: false, shift: 6 },
    { x: 176, label: "Tilt", tilt: 14, shade: false },
    { x: 244, label: "Expression", tilt: 0, shade: false, smile: true },
    { x: 312, label: "Filters", tilt: 0, shade: false, blur: true },
  ];
  return (
    <figure className="at-score-fig" aria-label="The same face photographed five ways: light, angle, tilt, expression and filters">
      <svg viewBox="0 0 360 118" role="img">
        <title>The same face photographed with different light, angle, tilt, expression and filters reads as five different scores</title>
        {swings.map((s) => (
          <g key={s.label}>
            <rect x={s.x - 30} y="14" width="60" height="76" rx="8" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.4" />
            <ellipse
              cx={(s.x ?? 0) + (s.shift ?? 0)}
              cy="50"
              rx="16"
              ry="21"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              transform={`rotate(${s.tilt} ${s.x + (s.shift ?? 0)} 50)`}
              opacity={s.blur ? 0.55 : 1}
            />
            {s.shade ? (
              <path d={`M${s.x - 22} 32 Q${s.x} 22 ${s.x + 22} 30`} fill="none" stroke="currentColor" strokeWidth="2" opacity="0.6" />
            ) : null}
            {s.smile ? (
              <path d={`M${s.x - 7} 60 Q${s.x} 66 ${s.x + 7} 60`} fill="none" stroke="currentColor" strokeWidth="0.8" />
            ) : (
              <line x1={s.x - 6} y1="62" x2={s.x + 6} y2="62" stroke="currentColor" strokeWidth="0.8" />
            )}
            <text x={s.x} y="104" textAnchor="middle" fill="currentColor" fontSize="8">{s.label}</text>
          </g>
        ))}
        <text x="180" y="10" textAnchor="middle" fill="currentColor" fontSize="9">same face, five photos</text>
      </svg>
      <figcaption>Light, angle, tilt, expression and filters change the reading while the face stays the same — which is why the score describes one photo, not a person.</figcaption>
    </figure>
  );
}

export default function Page({ content, config }: { content: PageContent; config: SiteConfig }) {
  const links = (content.ctas ?? []).filter((c) => c.href && (!c.action || c.action === "link"));
  const primary = links[0];
  const rest = links.slice(1);
  return (
    <PageShell config={config}>
      <DocPage
        content={content}
        updated={{ iso: "2026-12-23", label: "23 December 2026" }}
        asides={{
          "how-the-test-reads-geometry": <PipelineDiagram />,
          "what-changes-the-score": <SwingsDiagram />,
        }}
        faqTitle="Questions this page answers"
        beforeFaq={primary ? (
          <Closing
            id="take-the-free-test"
            title="Try the free test"
            line="One front-facing photo in your browser: a 0–100 score with symmetry, proportions and golden-ratio subscores, the photo never uploaded."
            action={<a className="ss-primary" href={primary.href}>{primary.label}</a>}
          />
        ) : null}
      >
        <p>
          <a className="ss-primary" href={primary.href}>{primary.label}</a>
        </p>
        {rest.length ? (
          <p>
            {rest.map((c) => (
              <a key={c.href} className="at-quiet" href={c.href}>{c.label}</a>
            ))}
          </p>
        ) : null}
      </DocPage>
      <p className="at-fine">
        Related: <a href="/attractiveness-scale/">what the 0–100 score bands mean</a> ·{" "}
        <a href="/face-attractiveness-score/">what the result report includes</a> ·{" "}
        <a href="/attractiveness-score-explained/">how the 0–100 score is built, subscore by subscore</a> ·{" "}
        <a href="/facial-symmetry-test/">run the symmetry check on your own photo</a>
      </p>
    </PageShell>
  );
}
