// The one analysis step behind every face tool: the photo's data URL goes in,
// the landmarks and the measured face come out. The model file is imported
// lazily so a page never loads it before the visitor picks a photo.
import { measureFace, type FaceMeasure, type Landmarks } from "./measure";

export type AnalyseStage = "loading-model" | "detecting" | "measuring";

export type AnalyseResult = { points: Landmarks; measure: FaceMeasure } | { points: null; measure: null };

/** "unreadable" when the browser cannot decode the file; null points = no face found. */
export async function analysePhoto(url: string, onStage?: (stage: AnalyseStage) => void): Promise<AnalyseResult> {
  const img = new Image();
  await new Promise<void>((ok, no) => {
    img.onload = () => ok();
    img.onerror = () => no(new Error("unreadable"));
    img.src = url;
  });
  onStage?.("detecting");
  const { detectFace } = await import("./landmarker");
  const points = await detectFace(img);
  if (!points) return { points: null, measure: null };
  onStage?.("measuring");
  return { points, measure: measureFace(points) };
}

/** A data URL from a visitor's file; null when it cannot be read. */
export function fileToDataUrl(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => resolve(null);
    fr.readAsDataURL(file);
  });
}
