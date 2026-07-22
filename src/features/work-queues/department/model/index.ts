/**
 * Department queue model barrel. Pure core (types, builder, summary) + data-layer
 * adapter. Only the adapter reaches the dataset; the model is Zod-free and imports
 * no React.
 */
export * from "./types.js";
export {
  buildDepartmentQueueLookup,
  summarizeDepartmentQueue,
} from "./buildDepartmentQueueModel.js";
export {
  departmentQueueSource,
  buildDemoDepartmentQueueLookup,
} from "./demoAdapter.js";
