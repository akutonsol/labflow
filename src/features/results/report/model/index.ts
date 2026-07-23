/**
 * Report preview model barrel. Pure core (types, builder, reference context) +
 * data-layer adapter. Only the adapter reaches the dataset; the model is Zod-free
 * and imports no React. Consumed by the report components and tests.
 */
export * from "./types.js";
export { buildReportPreviewLookup } from "./buildReportPreviewModel.js";
export { safeReferenceRangeDisplay } from "./referenceContext.js";
export {
  reportPreviewSource,
  buildDemoReportPreviewLookup,
} from "./demoAdapter.js";
