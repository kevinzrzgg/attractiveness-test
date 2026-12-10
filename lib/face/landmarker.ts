// Loads MediaPipe's Face Landmarker (478 points) from the pinned npm build; nothing is uploaded.
import { FilesetResolver, FaceLandmarker } from "@mediapipe/tasks-vision";

export const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm";
export const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

let pending: Promise<FaceLandmarker> | null = null;

export function loadLandmarker(): Promise<FaceLandmarker> {
  pending ??= (async () => {
    const fileset = await FilesetResolver.forVisionTasks(WASM_URL);
    const lm = await FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate: "CPU" },
      runningMode: "IMAGE",
      numFaces: 1,
      outputFaceBlendshapes: false,
      outputFacialTransformationMatrixes: false,
    });
    return lm;
  })().catch((e) => {
    pending = null;
    throw e;
  });
  return pending;
}

/** Finds the one face; null when there is none. */
export async function detectFace(image: HTMLImageElement) {
  const lm = await loadLandmarker();
  const res = lm.detect(image);
  const face = res.faceLandmarks?.[0];
  if (!face || face.length < 468) return null;
  return face.map((p) => ({ x: p.x, y: p.y, z: p.z ?? 0 }));
}
