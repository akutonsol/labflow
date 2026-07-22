/**
 * Specimen detail model barrel. Pure core (types, builder, activity) + data-layer
 * adapter. Only the adapter reaches the dataset; the model is Zod-free and imports
 * no React. Consumed by the detail components and tests.
 */
export * from "./types.js";
export { buildSpecimenDetailLookup } from "./buildSpecimenDetailModel.js";
export { deriveSpecimenActivity } from "./activity.js";
export {
  specimenDetailSource,
  buildDemoSpecimenDetailLookup,
} from "./demoAdapter.js";
