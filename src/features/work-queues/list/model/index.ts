/**
 * Work queue model barrel. Pure core (types, builder, filters) + data-layer
 * adapter. Only the adapter reaches the dataset; the model is Zod-free and
 * imports no React. Consumed by the work-queue components and tests.
 */
export * from "./types.js";
export {
  buildWorkQueueModel,
  PRIORITY_RANK,
  WORK_STATUS_ATTENTION_RANK,
  WORK_STATUS_SORT_ORDER,
  EXCEPTION_SORT_ORDER,
} from "./buildWorkQueueModel.js";
export {
  EMPTY_WORK_QUEUE_FILTERS,
  applyWorkQueueFilters,
  parseWorkQueueFilters,
  serializeWorkQueueFilters,
  countActiveWorkQueueFilters,
  summarizeActiveWorkQueueFilters,
  summarizeWorkQueue,
} from "./filters.js";
export { workQueueSource, buildDemoWorkQueueModel } from "./demoAdapter.js";
