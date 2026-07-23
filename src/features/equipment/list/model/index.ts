/**
 * Equipment Registry model barrel. Pure core (types, builder, filters) +
 * data-layer adapter. Only the adapter reaches the dataset; the model is Zod-free
 * and imports no React. Consumed by the registry components and tests.
 */
export * from "./types.js";
export { buildEquipmentListModel } from "./buildEquipmentListModel.js";
export {
  EMPTY_EQUIPMENT_FILTERS,
  applyEquipmentFilters,
  parseEquipmentFilters,
  serializeEquipmentFilters,
  countActiveEquipmentFilters,
  summarizeActiveEquipmentFilters,
  summarizeEquipment,
} from "./filters.js";
export {
  equipmentListSource,
  buildDemoEquipmentListModel,
} from "./demoAdapter.js";
