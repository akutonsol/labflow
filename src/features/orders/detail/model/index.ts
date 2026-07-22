/**
 * Order-detail model barrel — a pure core (types, activity, builder) plus a
 * data-layer adapter (`demoAdapter`). Importing the adapter reaches the dataset;
 * importing the pure surface does not. No UI/React here.
 */
export * from "./types.js";
export { buildOrderDetailModel } from "./buildOrderDetailModel.js";
export { deriveOrderActivity } from "./activity.js";
export type { OrderActivityInput } from "./activity.js";
export {
  categoryOf,
  filterActivityByCategory,
  activityCategoryCounts,
  ACTIVITY_CATEGORIES,
  ACTIVITY_DEFAULT_LIMIT,
} from "./activityCategories.js";
export type {
  ActivityCategory,
  ActivityCategoryCounts,
} from "./activityCategories.js";
export { orderDetailSource, buildDemoOrderDetailModel } from "./demoAdapter.js";
