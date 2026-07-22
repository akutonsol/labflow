/**
 * Critical Results model barrel. Pure core (types, builder, filters, acknowledgment
 * draft/validator) + data-layer adapter. Only the adapter reaches the dataset; the
 * model is Zod-free and imports no React. Consumed by the critical components + tests.
 */
export * from "./types.js";
export { buildCriticalResultsModel } from "./buildCriticalResultsModel.js";
export {
  EMPTY_CRITICAL_FILTERS,
  applyCriticalFilters,
  parseCriticalFilters,
  serializeCriticalFilters,
  countActiveCriticalFilters,
  parseSelectedCriticalResult,
  summarizeActiveCriticalFilters,
} from "./filters.js";
export {
  ACK_FIELD_IDS,
  ACK_NOTE_MAX,
  emptyAcknowledgmentDraft,
  validateAcknowledgmentDraft,
  type AcknowledgmentDraft,
  type AcknowledgmentField,
  type AcknowledgmentError,
} from "./acknowledgment.js";
export {
  criticalResultsSource,
  buildDemoCriticalResultsModel,
} from "./demoAdapter.js";
