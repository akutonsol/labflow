/**
 * Equipment detail model barrel. Pure core (types, activity, builder/lookup) +
 * data-layer adapter. Only the adapter reaches the dataset; the model is Zod-free
 * and imports no React. Consumed by the detail components and tests.
 */
export * from "./types.js";
export { deriveMaintenanceActivity } from "./maintenanceActivity.js";
export { buildEquipmentDetailLookup } from "./buildEquipmentDetailModel.js";
export {
  equipmentDetailSource,
  buildDemoEquipmentDetailLookup,
} from "./demoAdapter.js";
