/**
 * The `ResultValue` discriminated-union **TypeScript shape** — lightweight and
 * Zod-free, safe for presentation code (e.g. `LaboratoryValue`). The runtime
 * `ResultValueSchema` in `results.ts` is built to satisfy exactly this contract
 * (a compile-time assertion there keeps them in sync), so the shape is defined
 * in one place and never duplicated in a component.
 */
export type ResultValue =
  | { kind: "numeric"; value: number; unit?: string }
  | { kind: "textual"; value: string }
  | { kind: "qualitative"; value: string };
