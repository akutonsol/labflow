/**
 * Results Registry model barrel. Pure core (types, builder, filters) + data-layer
 * adapter. Only the adapter reaches the dataset; the model is Zod-free and imports
 * no React. Consumed by the registry components and tests.
 */
export * from "./types.js";
export {
  buildResultsListModel,
  formatResultValue,
  PRIORITY_RANK,
  INTERPRETATION_SORT_ORDER,
  RESULT_STATUS_SORT_ORDER,
  VALUE_KIND_ORDER,
  INTERPRETATION_ATTENTION_RANK,
  STATUS_ATTENTION_RANK,
} from "./buildResultsListModel.js";
export {
  EMPTY_RESULTS_FILTERS,
  FLAGGED_INTERPRETATIONS,
  CRITICAL_INTERPRETATIONS,
  applyResultsFilters,
  parseResultsFilters,
  serializeResultsFilters,
  countActiveResultsFilters,
  summarizeActiveResultsFilters,
  summarizeResults,
} from "./filters.js";
export { resultsListSource, buildDemoResultsListModel } from "./demoAdapter.js";
