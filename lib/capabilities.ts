// The site's three face tools, as contracts QA addresses by
// [data-capability=<id>][data-operation=analyze]. Each runner is the same
// in-browser engine FaceTool drives; the photo never leaves the device.
import type { CapabilityContract, CapabilityInput, CapabilityResult, CapabilityRunner, CapabilityValue } from "./capability-runtime";
import { analysePhoto, fileToDataUrl } from "./face/analyse";

const PHOTO: CapabilityInput = { id: "photo", kind: "file", label: "Your photo", placeholder: "Choose photo", required: true, accept: ["image/*"] };

function contract(id: string, title: string, summary: string, output: string): CapabilityContract {
  return {
    id,
    title,
    summary,
    operation: "analyze",
    params: {},
    execution: "client",
    privacy: "in-browser",
    privacyNote: "The photo is read and analysed in the visitor's browser. Nothing is sent to a server.",
    inputs: [{ ...PHOTO }],
    outputs: [{ kind: "value", label: output }],
    states: { idle: "Choose a photo", working: "Analysing your photo", success: "Your result", error: "Something went wrong", empty: "No result yet" },
    validation: [{ id: "no-face", rule: "a face is detected", message: "No face found. Use a front-facing photo." }],
    limits: { maxInputBytes: 12 * 1024 * 1024, notes: "One front-facing photo." },
    telemetry: [],
  };
}

const IDS = ["attractiveness-test", "symmetry-test", "golden-ratio-test"] as const;

export const capabilityContracts: CapabilityContract[] = [
  contract(IDS[0], "Attractiveness Test", "An overall 0-100 score with a symmetry, a proportion and a golden-ratio subscore, drawn on your photo.", "Overall score with three subscores drawn on your photo"),
  contract(IDS[1], "Facial Symmetry Test", "How alike the left and right halves of the face are, pair by pair, drawn on your photo.", "Symmetry score with the measured pairs drawn on your photo"),
  contract(IDS[2], "Golden Ratio Face Test", "How close the face's proportions are to the golden ratio, drawn on your photo.", "Golden-ratio score with the measured distances drawn on your photo"),
];

async function run(values: Record<string, CapabilityValue>): Promise<CapabilityResult> {
  const photo = values.photo;
  const file = Array.isArray(photo) ? photo[0] : photo;
  const url = typeof file === "string" ? file : file instanceof File ? await fileToDataUrl(file) : null;
  if (!url) return { status: "empty", message: "Choose a photo" };
  try {
    const { points, measure } = await analysePhoto(url);
    if (!points || !measure) return { status: "empty", message: "No face found. Use a front-facing photo." };
    return {
      status: "success",
      value: { label: "Overall score", value: String(Math.round(measure.score)) },
      diagnostics: [
        { label: "Symmetry", value: String(Math.round(measure.symmetry)) },
        { label: "Proportion", value: String(Math.round(measure.proportion)) },
        { label: "Golden ratio", value: String(Math.round(measure.golden)) },
      ],
    };
  } catch (e) {
    return { status: "error", message: e instanceof Error && e.message === "unreadable" ? "The file could not be read as an image." : "The model could not be loaded." };
  }
}

export const capabilityRunners: Record<string, CapabilityRunner> = Object.fromEntries(IDS.map((id) => [id, run]));

export function capabilityById(id?: string): CapabilityContract | undefined {
  return id ? capabilityContracts.find((contract) => contract.id === id) : undefined;
}
