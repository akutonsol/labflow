/**
 * The canonical demonstration dataset for Northstar Diagnostics.
 *
 * One frozen, readonly object assembled from the fixture collections. Every
 * value is deterministic (no randomness, no runtime clock) and schema-valid.
 * `Object.freeze` guards each collection and the container against accidental
 * mutation; repositories return copies so consumers can never mutate this.
 *
 * All content is fictional and for UI demonstration only.
 */
import type {
  Organization,
  Facility,
  Department,
  CollectionSite,
  StaffUser,
  Client,
  ReferringProvider,
  DemoPatient,
  TestDefinition,
  TestPanel,
  ReferenceRange,
  Order,
  OrderedTest,
  Specimen,
  Aliquot,
  WorkItem,
  Result,
  Report,
  QualityControlRun,
  ControlLot,
  Equipment,
  MaintenanceRecord,
  InventoryItem,
  ReagentLot,
} from "../domain/index.js";
import * as fx from "./fixtures/index.js";

export interface DemoDataset {
  readonly organizations: readonly Organization[];
  readonly facilities: readonly Facility[];
  readonly departments: readonly Department[];
  readonly collectionSites: readonly CollectionSite[];
  readonly staffUsers: readonly StaffUser[];
  readonly clients: readonly Client[];
  readonly referringProviders: readonly ReferringProvider[];
  readonly demoPatients: readonly DemoPatient[];
  readonly testDefinitions: readonly TestDefinition[];
  readonly testPanels: readonly TestPanel[];
  readonly referenceRanges: readonly ReferenceRange[];
  readonly orders: readonly Order[];
  readonly orderedTests: readonly OrderedTest[];
  readonly specimens: readonly Specimen[];
  readonly aliquots: readonly Aliquot[];
  readonly workItems: readonly WorkItem[];
  readonly results: readonly Result[];
  readonly reports: readonly Report[];
  readonly qualityControlRuns: readonly QualityControlRun[];
  readonly controlLots: readonly ControlLot[];
  readonly equipment: readonly Equipment[];
  readonly maintenanceRecords: readonly MaintenanceRecord[];
  readonly inventoryItems: readonly InventoryItem[];
  readonly reagentLots: readonly ReagentLot[];
}

/** The keys of every collection in the dataset, in a stable order. */
export const DATASET_COLLECTION_KEYS = [
  "organizations",
  "facilities",
  "departments",
  "collectionSites",
  "staffUsers",
  "clients",
  "referringProviders",
  "demoPatients",
  "testDefinitions",
  "testPanels",
  "referenceRanges",
  "orders",
  "orderedTests",
  "specimens",
  "aliquots",
  "workItems",
  "results",
  "reports",
  "qualityControlRuns",
  "controlLots",
  "equipment",
  "maintenanceRecords",
  "inventoryItems",
  "reagentLots",
] as const satisfies readonly (keyof DemoDataset)[];

/** Deep-freeze a collection: each item, its array-valued fields, and the array. */
function freeze<T>(arr: readonly T[]): readonly T[] {
  const copy = arr.slice();
  for (const item of copy) {
    if (item && typeof item === "object") {
      for (const value of Object.values(item)) {
        if (Array.isArray(value)) Object.freeze(value);
      }
      Object.freeze(item);
    }
  }
  return Object.freeze(copy);
}

export const DEMO_DATASET: DemoDataset = Object.freeze({
  organizations: freeze(fx.ORGANIZATIONS),
  facilities: freeze(fx.FACILITIES),
  departments: freeze(fx.DEPARTMENTS),
  collectionSites: freeze(fx.COLLECTION_SITES),
  staffUsers: freeze(fx.STAFF_USERS),
  clients: freeze(fx.CLIENTS),
  referringProviders: freeze(fx.REFERRING_PROVIDERS),
  demoPatients: freeze(fx.DEMO_PATIENTS),
  testDefinitions: freeze(fx.TEST_DEFINITIONS),
  testPanels: freeze(fx.TEST_PANELS),
  referenceRanges: freeze(fx.REFERENCE_RANGES),
  orders: freeze(fx.ORDERS),
  orderedTests: freeze(fx.ORDERED_TESTS),
  specimens: freeze(fx.SPECIMENS),
  aliquots: freeze(fx.ALIQUOTS),
  workItems: freeze(fx.WORK_ITEMS),
  results: freeze(fx.RESULTS),
  reports: freeze(fx.REPORTS),
  qualityControlRuns: freeze(fx.QUALITY_CONTROL_RUNS),
  controlLots: freeze(fx.CONTROL_LOTS),
  equipment: freeze(fx.EQUIPMENT),
  maintenanceRecords: freeze(fx.MAINTENANCE_RECORDS),
  inventoryItems: freeze(fx.INVENTORY_ITEMS),
  reagentLots: freeze(fx.REAGENT_LOTS),
});
