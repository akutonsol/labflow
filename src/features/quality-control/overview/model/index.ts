/**
 * QC overview model barrel. Pure core (types, builder, filters) + data-layer
 * adapter. Only the adapter reaches the dataset; the model is Zod-free and imports
 * no React. Consumed by the overview components and tests.
 */
export * from "./types.js";
export {
  buildQualityControlOverviewModel,
  qcStatusCategories,
} from "./buildQualityControlOverviewModel.js";
export {
  EMPTY_QC_FILTERS,
  applyQcFilters,
  parseQcFilters,
  serializeQcFilters,
  countActiveQcFilters,
  summarizeActiveQcFilters,
  summarizeQc,
} from "./filters.js";
export {
  qualityControlOverviewSource,
  buildDemoQualityControlOverviewModel,
} from "./demoAdapter.js";
