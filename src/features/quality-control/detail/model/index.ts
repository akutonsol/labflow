/**
 * QC run detail model barrel. Pure core (types, activity, builder/lookup) +
 * data-layer adapter. Only the adapter reaches the dataset; the model is Zod-free
 * and imports no React. Consumed by the detail components and tests.
 */
export * from "./types.js";
export { deriveQualityControlRunActivity } from "./activity.js";
export { buildQualityControlRunDetailLookup } from "./buildQualityControlRunDetailModel.js";
export {
  qualityControlRunDetailSource,
  buildDemoQualityControlRunDetailLookup,
} from "./demoAdapter.js";
