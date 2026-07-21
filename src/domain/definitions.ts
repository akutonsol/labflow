/**
 * LabFlow domain — **lightweight, Zod-free public entry** for presentation code.
 *
 * Re-exports only the browser-safe definitions: the semantic tone vocabulary and
 * metadata interfaces, the workflow status **values / union types / metadata /
 * transitions**, the classification **values / types / metadata**, and the
 * `ResultValue` TypeScript shape. It intentionally does NOT export any Zod schema,
 * so importing from here never pulls Zod into the bundle.
 *
 * Runtime validation lives behind `src/domain/index.ts` (schemas) and is used at
 * data boundaries — not in UI components.
 */
export * from "./workflow/metadata.js";
export * from "./workflow/statuses.js";
export * from "./workflow/classifications.js";
export * from "./workflow/transitions.js";
export type { ResultValue } from "./results/resultValue.js";
