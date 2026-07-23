/**
 * Inventory Registry model barrel. Pure core (types, builder, filters) + data-layer
 * adapter. Only the adapter reaches the dataset; the model is Zod-free and imports
 * no React. Consumed by the registry components and tests.
 */
export * from "./types.js";
export { buildInventoryListModel } from "./buildInventoryListModel.js";
export {
  EMPTY_INVENTORY_FILTERS,
  applyInventoryFilters,
  parseInventoryFilters,
  serializeInventoryFilters,
  countActiveInventoryFilters,
  summarizeActiveInventoryFilters,
  summarizeInventory,
} from "./filters.js";
export {
  inventoryListSource,
  buildDemoInventoryListModel,
} from "./demoAdapter.js";
