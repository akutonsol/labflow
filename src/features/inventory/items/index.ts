/**
 * Reagents & Supplies Browser feature (Phase 9B). A read-only master-detail browser
 * of the fictional stored inventory items + reagent lots at `/inventory/items`. The
 * route lazy-imports `components/InventoryItemsPage`. No purchasing, receiving,
 * adjustment, transfer, lot-state change, scanning, or mutation.
 */
export * from "./model/index.js";
export {
  InventoryItemsPage,
  type InventoryItemsPageProps,
} from "./components/InventoryItemsPage.js";
