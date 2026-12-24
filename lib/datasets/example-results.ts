import raw from "./example-results.json";

export type ExampleSub = { label: string; value: number };
export type ExampleResult = { src: string; label: string; alt: string; overall: number; band: string; subs: ExampleSub[] };
export type ExampleDoc = { generatedBy: string; note: string; samples: ExampleResult[] };

export const exampleResults = raw as unknown as ExampleDoc;
