/**
 * Result Entry Workbench model barrel. Pure core (types, builder, draft,
 * validation) + data-layer adapter. Only the adapter reaches the dataset; the
 * model is Zod-free and imports no React. Consumed by the workbench components and
 * tests.
 */
export * from "./types.js";
export { buildResultWorkbenchLookup } from "./buildResultWorkbenchModel.js";
export {
  RESULT_DRAFT_FIELD_IDS,
  TEXTUAL_VALUE_MAX,
  QUALITATIVE_VALUE_MAX,
  UNIT_MAX,
  NOTE_MAX,
  emptyResultDraft,
  draftFromExistingResult,
  draftWithValueKind,
  type ResultDraft,
  type ResultDraftField,
  type ValueKindChoice,
  type InterpretationChoice,
} from "./draft.js";
export {
  validateResultDraft,
  parseNumericDraftValue,
  type ResultDraftError,
} from "./validation.js";
export {
  resultWorkbenchSource,
  buildDemoResultWorkbenchLookup,
} from "./demoAdapter.js";
