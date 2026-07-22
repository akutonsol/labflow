/**
 * Shared work-queue model barrel — the reusable core consumed by BOTH the
 * unified queue (`list/`) and the department queue (`department/`). Pure,
 * Zod-free, React-free; only route-level demo adapters reach the dataset.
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
