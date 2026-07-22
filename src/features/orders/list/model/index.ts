/**
 * Orders list model barrel — a pure core (types, builder, filters) plus a
 * data-layer adapter (`demoAdapter`). Importing the adapter reaches the dataset;
 * importing the pure surface does not. No UI/React here.
 */
export * from "./types.js";
export {
  buildOrderListModel,
  compareOrders,
  ORDER_STATUS_SORT_ORDER,
  PRIORITY_RANK,
} from "./buildOrderListModel.js";
export {
  EMPTY_ORDER_FILTERS,
  applyOrderListFilters,
  parseOrderListFilters,
  serializeOrderListFilters,
  countActiveFilters,
  summarizeActiveFilters,
  summarizeOrders,
} from "./filters.js";
export { orderListSource, buildDemoOrderListModel } from "./demoAdapter.js";
