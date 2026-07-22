/**
 * LabFlow demonstration data — public entry.
 *
 * `DEMO_DATASET` is the canonical frozen fictional dataset; the repositories are
 * a synchronous, read-only query layer over it; `validateDemoDataset` checks a
 * dataset's schema + cross-entity integrity (use it after editing fixtures).
 *
 * A buyer can later replace this layer with a real API by reimplementing the
 * repository objects to return the same shapes from `fetch`/GraphQL/etc. — no
 * consumer changes required.
 */
export {
  DEMO_DATASET,
  DATASET_COLLECTION_KEYS,
  type DemoDataset,
} from "./dataset.js";
export {
  validateDemoDataset,
  assertValidDemoDataset,
  DatasetValidationError,
  type ValidationIssue,
  type ValidationResult,
} from "./validation/validateDataset.js";
export {
  evaluateOperationalBalance,
  DEMONSTRATION_BALANCE_BANDS,
  REQUIRED_EXCEPTION_VARIANTS,
  REQUIRED_EQUIPMENT_ATTENTION_STATUSES,
  type Band,
  type OperationalBalanceInput,
  type OperationalBalanceReport,
  type BalanceCheck,
} from "./validation/operationalBalance.js";
export * from "./repositories/index.js";
