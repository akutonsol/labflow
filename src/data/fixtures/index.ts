/** Raw fixture collections (unfrozen). The canonical frozen dataset is in dataset.ts. */
export {
  ORGANIZATIONS,
  FACILITIES,
  DEPARTMENTS,
  COLLECTION_SITES,
} from "./organization.js";
export {
  STAFF_USERS,
  CLIENTS,
  REFERRING_PROVIDERS,
  DEMO_PATIENTS,
} from "./people.js";
export { TEST_DEFINITIONS, TEST_PANELS, REFERENCE_RANGES } from "./catalog.js";
export {
  ORDERS,
  ORDERED_TESTS,
  SPECIMENS,
  ALIQUOTS,
  WORK_ITEMS,
  RESULTS,
  REPORTS,
} from "./operations.js";
export { CONTROL_LOTS, QUALITY_CONTROL_RUNS } from "./quality.js";
export { EQUIPMENT, MAINTENANCE_RECORDS } from "./equipment.js";
export { INVENTORY_ITEMS, REAGENT_LOTS } from "./inventory.js";
