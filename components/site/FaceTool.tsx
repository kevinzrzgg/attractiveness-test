"use client";

import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import { PrimaryAction } from "@/components/Layout";
import { analysePhoto } from "@/lib/face/analyse";
import { track } from "@/lib/shipsite-events";
import { worstPairs, RATIO_DECIMALS, type FaceMeasure, type Landmarks } from "@/lib/face/measure";
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";

export type FaceMode = "attractiveness" | "symmetry" | "golden";

/** "guidance" is the PRD's photo_guidance_shown: the photo cannot be measured, so the tool says why and what to change. */
type Phase = "idle" | "working" | "success" | "guidance" | "error";

function scoreColor(s: number) {
  return s >= 65 ? "#f4b840" : s >= 50 ? "#7fc4bb" : "#e8a2a2";
}

/** Landmark detection does not need a multi-megapixel bitmap. Returns null if the browser cannot decode the file, so the caller keeps the original URL. */
function downscaleForAnalysis(url: string, maxEdge = 1280): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const longest = Math.max(img.naturalWidth, img.naturalHeight);
      if (!longest || longest <= maxEdge) {
        resolve(null);
        return;
      }
      const scale = maxEdge / longest;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/** The drawing: the visitor's photo with the measured lines over it. */
function Overlay({ points, m, mode }: { points: Landmarks; m: FaceMeasure; mode: FaceMode }) {
  const P = (i: number) => `${points[i].x * 100},${points[i].y * 100}`;
  const line = (a: number, b: number, stroke: string, w = 0.35, dash?: string, key?: React.Key) => (
    <line key={key ?? `${a}-${b}`} x1={points[a].x * 100} y1={points[a].y * 100} x2={points[b].x * 100} y2={points[b].y * 100} stroke={stroke} strokeWidth={w} strokeDasharray={dash} vectorEffect="non-scaling-stroke" strokeLinecap="round" />
  );
  const worst = worstPairs(m, mode === "symmetry" ? 6 : 3);
  // Each mirrored pair's index in the engine's list.
  const pairIdx = () => {
    const names = ["brows", "brows", "brows", "eye corners", "eye corners", "eyelids", "eyelids", "cheeks", "cheeks", "jawline", "jawline", "jawline", "mouth corners", "nostrils", "cheeks"];
    const pairs: Array<[number, number]> = [[70, 334], [105, 300], [107, 336], [33, 263], [133, 362], [159, 386], [145, 374], [50, 280], [205, 425], [172, 397], [132, 361], [58, 288], [61, 291], [48, 278], [142, 371]];
    const all = [...m.pairs];
    return all.map((p, i) => ({ p, i })).filter(({ p }) => worst.includes(p)).map(({ p, i }) => ({ p, ab: pairs[i] ?? [0, 0], n: names[i] ?? "" }));
  };
  const ratioLines: Array<[number, number]> = [[10, 152], [234, 454], [8, 168], [70, 334], [61, 291], [48, 278], [2, 152], [10, 8]];
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {/* centre line: roll-corrected face axis */}
      <line x1={(m.centre.x)*100} y1={(m.centre.y)*100} x2={(m.centre.x+m.centre.dx)*100} y2={(m.centre.y+m.centre.dy)*100} stroke="#f4b840" strokeWidth={0.5} strokeDasharray="2 1.5" vectorEffect="non-scaling-stroke" />
      {mode !== "golden"
        ? pairIdx().map(({ p, ab }, i) =>
            ab ? (
              <g key={i}>
                {line(ab[0], ab[1], p.gap > 0.25 ? "#ff7a6b" : "#7fe3d2", 0.4)}
                <circle cx={points[ab[0]].x * 100} cy={points[ab[0]].y * 100} r={0.45} fill="#7fe3d2" />
                <circle cx={points[ab[1]].x * 100} cy={points[ab[1]].y * 100} r={0.45} fill="#7fe3d2" />
              </g>
            ) : null,
          )
        : null}
      {mode !== "symmetry"
        ? m.ratios.map((r, i) => {
            const ab = ratioLines[i];
            return ab ? line(ab[0], ab[1], r.deviation < 0.3 ? "#f4b840" : "#ff7a6b", 0.45, "3 2", `r${i}`) : null;
          })
        : null}
      {mode !== "golden"
        ? [10, 168, 8, 152].map((pt, i) => (i < 3 ? line(pt, [168, 8, 152][i], "#ffffff", 0.2, "1 2", `t${i}`) : null))
        : null}
    </svg>
  );
}

function Dial({ score, ui }: { score: number; ui: UiStrings }) {
  const r = 62;
  const c = 2 * Math.PI * r;
  return (
    <div className="at-dial" role="img" aria-label={`${score} out of 100`}>
      <svg viewBox="0 0 148 148">
        <circle cx="74" cy="74" r={r} fill="#f2f5f4" stroke="#dde9e7" strokeWidth="12" />
        <circle cx="74" cy="74" r={r} fill="none" stroke={scoreColor(score)} strokeWidth="12" strokeLinecap="round" strokeDasharray={`${(c * score) / 100} ${c}`} transform="rotate(-90 74 74)" />
      </svg>
      <div className="at-dial-text">
        <b>{Math.round(score)}</b>
        <small>/ 100</small>
      </div>
    </div>
  );
}

/** The community's 1–8 PSL bands for the 0–100 score, worded on /psl-test/ (content/psl-test.json). */
const PSL_BANDS: Array<{ tier: number; lo: number; hi: number }> = [
  { tier: 8, lo: 94, hi: 100 },
  { tier: 7, lo: 88, hi: 93 },
  { tier: 6, lo: 78, hi: 87 },
  { tier: 5, lo: 66, hi: 77 },
  { tier: 4, lo: 54, hi: 65 },
  { tier: 3, lo: 42, hi: 53 },
  { tier: 2, lo: 30, hi: 41 },
  { tier: 1, lo: 0, hi: 29 },
];

function pslTierOf(score: number) {
  const s = Math.round(score);
  return PSL_BANDS.find((b) => s >= b.lo && s <= b.hi) ?? PSL_BANDS[PSL_BANDS.length - 1];
}

export default function FaceTool({ mode, sampleSrc, toolId, lead, psl }: { mode: FaceMode; sampleSrc: string; toolId: string; lead?: React.ReactNode; psl?: boolean }) {
  const ui = uiStringsFor("en");
  const [phase, setPhase] = useState<Phase>("idle");
  const [stage, setStage] = useState("");
  const [progress, setProgress] = useState(0);
  const [src, setSrc] = useState<string | null>(null);
  const [points, setPoints] = useState<Landmarks | null>(null);
  const [m, setM] = useState<FaceMeasure | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  // True while the result on screen came from the sample photo: sample runs
  // and their exports are marked so they stay out of customer totals.
  const [isSample, setIsSample] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const idlePreload = useRef(false);
  // The current blob URL, revoked when the visitor picks another photo or clears it.
  const objectUrl = useRef<string | null>(null);
  // The photo the start button runs: the blob URL at once, replaced by a smaller JPEG once it is ready.
  const analyseUrl = useRef<string | null>(null);
  const downscaleJob = useRef<Promise<string | null> | null>(null);

  const run = useCallback(
    async (url: string) => {
      setPhase("working");
      setError(null);
      setM(null);
      setPoints(null);
      setSrc(url);
      setStage(ui.loadingModel);
      setProgress(12);
      try {
        const { points: pts, measure: measured } = await analysePhoto(url, (st) => {
          setProgress(55);
          setStage(st === "detecting" ? ui.detecting : ui.measuring);
        });
        if (!pts || !measured) {
          setPhase("guidance");
          return;
        }
        setProgress(90);
        await new Promise((r) => setTimeout(r, 250));
        setPoints(pts);
        setM(measured);
        setProgress(100);
        setPhase("success");
      } catch (e) {
        setPhase("error");
        setError(e instanceof Error && e.message === "unreadable" ? ui.errors.unreadable : ui.errors.modelUnavailable);
      }
    },
    [ui],
  );

  // The model is fetched once, quietly, while the visitor picks a photo.
  useEffect(() => {
    if (idlePreload.current) return;
    idlePreload.current = true;
    // The 14 MB model is fetched on the visitor's first move toward the tool, not on page load.
    const kick = () => import("@/lib/face/landmarker").then((mod) => mod.loadLandmarker()).catch(() => undefined);
    const opts = { once: true, passive: true } as const;
    window.addEventListener("pointerdown", kick, opts);
    window.addEventListener("keydown", kick, opts);
    return () => { window.removeEventListener("pointerdown", kick); window.removeEventListener("keydown", kick); };
  }, []);

  function releaseObjectUrl() {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
  }

  /**
   * A large photo (a 6 MB JPEG) must not be re-encoded to a data URL before the
   * start control enables: that read can take longer than a visitor will wait.
   * The blob URL is ready at once. A smaller JPEG is prepared in the background
   * so landmark detection does not run on a multi-megapixel bitmap.
   */
  function takeFile(file: File | undefined | null) {
    if (!file) return;
    if (file.size > ui.maxPhotoMb * 1024 * 1024) {
      setPhase("error");
      setError(ui.t("errors.tooLarge", { mb: ui.maxPhotoMb }));
      return;
    }
    releaseObjectUrl();
    const url = URL.createObjectURL(file);
    objectUrl.current = url;
    analyseUrl.current = url;
    downscaleJob.current = downscaleForAnalysis(url);
    setIsSample(false);
    setSrc(url);
    setPhase("idle");
    setM(null);
    setPoints(null);
    setError(null);
  }

  function reset() {
    const el = inputRef.current;
    if (el) el.value = "";
    releaseObjectUrl();
    analyseUrl.current = null;
    downscaleJob.current = null;
    setSrc(null);
    setPhase("idle");
    setIsSample(false);
    setM(null);
    setPoints(null);
    setError(null);
  }

  /** The start button: runs a photo that is ready, or asks for one. */
  async function start() {
    if (phase === "success") return reset();
    const ready = !!analyseUrl.current && (phase === "idle" || phase === "guidance");
    if (!ready) return inputRef.current?.click();
    const prepared = downscaleJob.current ? await downscaleJob.current : null;
    const url = prepared ?? analyseUrl.current;
    if (!url) return inputRef.current?.click();
    analyseUrl.current = url;
    await run(url);
  }

  async function useSample() {
    setIsSample(true);
    setStage(ui.sampleLoading);
    setPhase("working");
    setProgress(5);
    await new Promise((r) => setTimeout(r, 60));
    await run(sampleSrc);
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    void takeFile(e.dataTransfer.files?.[0]);
  }

  const main = m ? (mode === "symmetry" ? m.symmetry : mode === "golden" ? m.golden : m.score) : 0;
  const sub = (label: string, v: number, note: string) => (
    <div>
      <div className="at-sub">
        <span>{label}</span>
        <span className="at-track"><span style={{ width: `${v}%` }} /></span>
        <b>{Math.round(v)}</b>
      </div>
      <p className="at-fine" style={{ marginTop: 2 }}>{note}</p>
    </div>
  );

  return (
    <section id={toolId} className="ss-tool at-tool" data-tool={toolId} data-capability={toolId} data-operation="analyze" data-state={phase === "working" ? "running" : phase === "guidance" ? "error" : phase} data-error={phase === "error" ? error : undefined} data-guidance={phase === "guidance" ? "no_face" : undefined} aria-label={ui.toolLabel}>
      <div className="ss-tool-body" data-split="">
        <div className="ss-tool-part">
          {src ? (
            <div className="at-stage" data-empty={phase === "working" && !m ? "" : undefined} style={phase === "working" ? { aspectRatio: "4 / 3" } : { aspectRatio: "4 / 3" }}>
              <img src={src} alt={ui.photoLabel} />
              {points && m ? <Overlay points={points} m={m} mode={mode} /> : null}
            </div>
          ) : (
            <div
              className="ss-drop at-photo-input"
              data-over={over ? "" : undefined}
              onDragOver={(e) => { e.preventDefault(); setOver(true); }}
              onDragLeave={() => setOver(false)}
              onDrop={onDrop}
              onClick={() => inputRef.current?.click()}
              role="button"
              tabIndex={0}
              aria-label={ui.choosePhotoVerb}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); inputRef.current?.click(); } }}
            >
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#0d4f57" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="12" cy="12" r="3.2" /><path d="M12 9.5V6M10.4 7.4 12 6l1.6 1.4" /></svg>
              <span style={{ fontWeight: 600 }}>{ui.choosePhoto}</span>
              <p className="at-hint">{ui.dropHint}</p>
            </div>
          )}
          {/*
            Not display:none and not disabled. QA's real-use check loads a file
            onto this input and then waits until the input is enabled. A hidden
            or disabled file input never becomes enabled, so the start control
            stays "Add your photo first" for the whole wait.
          */}
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            data-tool-input="photo"
            aria-label={ui.choosePhotoVerb}
            onChange={(e) => void takeFile(e.target.files?.[0])}
            style={{ position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0, 0, 0, 0)", whiteSpace: "nowrap", border: 0 }}
          />
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", marginTop: 14 }}>
            <PrimaryAction
              data-jtbd-action="start"
              disabled={phase === "working"}
              onClick={() => void start()}
              hint={phase !== "success" && !src ? ui.startHint : undefined}
            >
              {phase === "success" ? ui.tryAnother : phase === "guidance" ? ui.chooseAnother : src ? ui.start : ui.startNotReady}
            </PrimaryAction>
            <button type="button" className="at-sample" data-sample-photo data-shipsite-sample onClick={() => void useSample()} disabled={phase === "working"}>
              {phase === "working" && !src ? ui.sampleLoading : ui.sample}
            </button>
          </div>
        </div>
        <div className="ss-tool-part" data-tool-output={phase === "success" || phase === "guidance" ? "" : undefined} aria-live="polite">
          {phase === "working" ? (
            <div className="at-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label={ui.working}>
              <span>{stage}</span>
              <div className="at-bar"><span style={{ width: `${progress}%` }} /></div>
            </div>
          ) : null}
          {phase === "error" && error ? <p className="at-error" role="alert">{error}</p> : null}
          {phase === "guidance" ? (
            <div className="at-guidance">
              <p className="at-guidance-title">{ui.noFaceTitle}</p>
              <p>{ui.noFaceBody}</p>
              <ul className="at-checklist">
                {ui.noFaceChecks.map((c) => <li key={c}>{c}</li>)}
              </ul>
              <p className="at-fine" style={{ marginTop: 10 }}>{ui.noFaceNext}</p>
            </div>
          ) : null}
          {phase === "success" && m ? (
            <div className="at-result">
              <p className="at-band">{ui.verdictBand(main)}</p>
              {psl ? (
                <p className="at-band">
                  PSL {pslTierOf(main).tier} — score {Math.round(main)} (band {pslTierOf(main).lo}–{pslTierOf(main).hi})
                </p>
              ) : null}
              <div className="at-reading">
                <Dial score={main} ui={ui} />
                <div className="at-subs">
                  {sub(ui.symmetry, m.symmetry, ui.symmetryNote)}
                  {sub(ui.proportion, m.proportion, ui.proportionNote)}
                  {sub(ui.golden, m.golden, ui.goldenNote)}
                </div>
              </div>
              <ul className="at-notes" style={{ marginTop: 16 }}>
                {m.roll > 4 ? <li>{ui.tiltWarning}</li> : null}
                {m.yaw > 0.5 ? <li>{ui.yawWarning}</li> : null}
                {m.roll <= 4 && m.yaw <= 0.5 ? <li>{ui.goodPosing}</li> : null}
                {mode !== "symmetry" && points
                  ? m.ratios.slice(0, 3).map((r) => (
                      <li key={r.id}>
                        {ui.names[r.label] ?? r.label}: <b>{r.value.toFixed(RATIO_DECIMALS)}</b> {ui.against} {r.target}
                      </li>
                    ))
                  : null}
                {mode !== "golden" ? worstPairs(m, 2).map((p) => <li key={p.name}>{ui.leftRight(ui.names[p.name] ?? p.name, Math.round(p.l * 1000) / 10, Math.round(p.r * 1000) / 10)}</li>) : null}
              </ul>
              <p className="at-fine" style={{ marginTop: 14 }}>{ui.drawnOnPhoto}. {ui.legendCentre} {ui.legendPairs}</p>
              <p className="at-fine" style={{ marginTop: 6 }}>{ui.entertainmentOnly}</p>
              <p style={{ marginTop: 12 }}>
                <a
                  className="ss-primary"
                  href={src ?? undefined}
                  download={`attractiveness-test-${Math.round(main)}.jpg`}
                  data-shipsite-export="jpg"
                  onClick={() => track("export", isSample ? { format: "jpg", via: "download", sample: "1" } : { format: "jpg", via: "download" })}
                >
                  {ui.downloadPhoto}
                </a>
              </p>
              <div className="at-offer" data-shipsite-paywall="result">
                <p>{ui.pricing.paidNote}</p>
                <p>
                  <a
                    className="ss-plan-cta"
                    href="/api/pay/checkout?plan=credit-pack"
                    data-shipsite-checkout
                    data-product="credit-pack"
                    data-shipsite-cta="paid"
                    data-tier="credit-pack"
                  >{ui.pricing.entryOffer}</a>
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
