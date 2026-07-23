/**
 * QC Runs Registry model barrel. Pure core (types, builder, filters) + data-layer
 * adapter. Only the adapter reaches the dataset; the model is Zod-free and imports
 * no React. Consumed by the registry components and tests.
 */
export * from "./types.js";
export { buildQualityControlRunsModel } from "./buildQualityControlRunsModel.js";
export {
  EMPTY_QC_RUNS_FILTERS,
  applyQcRunsFilters,
  parseQcRunsFilters,
  serializeQcRunsFilters,
  countActiveQcRunsFilters,
  summarizeActiveQcRunsFilters,
  summarizeQcRuns,
} from "./filters.js";
export {
  qualityControlRunsSource,
  buildDemoQualityControlRunsModel,
} from "./demoAdapter.js";
