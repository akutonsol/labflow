/**
 * Reagents & Supplies Browser model barrel. Pure core (types, builder, filters +
 * selection) + data-layer adapter. Only the adapter reaches the dataset; the model
 * is Zod-free and imports no React. Consumed by the browser components and tests.
 */
export * from "./types.js";
export { buildInventoryItemsModel } from "./buildInventoryItemsModel.js";
export {
  EMPTY_INVENTORY_ITEM_FILTERS,
  applyInventoryItemFilters,
  parseInventoryItemFilters,
  serializeInventoryItemFilters,
  countActiveInventoryItemFilters,
  parseSelectedItem,
  parseInventoryItemTab,
  summarizeActiveInventoryItemFilters,
} from "./filters.js";
export {
  inventoryItemsSource,
  buildDemoInventoryItemsModel,
} from "./demoAdapter.js";
