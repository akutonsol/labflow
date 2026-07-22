/**
 * Specimen list model barrel. Pure core (types, builder, filters) + data-layer
 * adapter. Only the adapter reaches the dataset; the model is Zod-free and
 * imports no React. Consumed by the specimen-list components and tests.
 */
export * from "./types.js";
export {
  buildSpecimenListModel,
  PRIORITY_RANK,
  SPECIMEN_STATUS_ATTENTION_RANK,
  SPECIMEN_STATUS_SORT_ORDER,
  SPECIMEN_INTEGRITY_SORT_ORDER,
} from "./buildSpecimenListModel.js";
export {
  EMPTY_SPECIMEN_FILTERS,
  applySpecimenFilters,
  parseSpecimenFilters,
  serializeSpecimenFilters,
  countActiveSpecimenFilters,
  summarizeActiveSpecimenFilters,
  summarizeSpecimens,
} from "./filters.js";
export {
  specimenListSource,
  buildDemoSpecimenListModel,
} from "./demoAdapter.js";
