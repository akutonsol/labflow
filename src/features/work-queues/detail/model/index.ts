/**
 * Work-item detail model barrel. Pure core (types, builder, activity) + data-layer
 * adapter. Only the adapter reaches the dataset; the model is Zod-free and imports
 * no React. Consumed by the detail components and tests.
 */
export * from "./types.js";
export { buildWorkItemDetailLookup } from "./buildWorkItemDetailModel.js";
export { deriveWorkItemActivity } from "./activity.js";
export {
  workItemDetailSource,
  buildDemoWorkItemDetailLookup,
} from "./demoAdapter.js";
