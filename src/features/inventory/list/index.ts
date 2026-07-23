/**
 * Inventory Registry feature (Phase 9A). A read-only registry of the fictional
 * stored inventory items + reagent-lot context at `/inventory`. The route
 * lazy-imports `components/InventoryPage`. No purchasing, receiving, adjustment,
 * transfer, lot-state change, scanning, or mutation.
 */
export * from "./model/index.js";
export {
  InventoryPage,
  type InventoryPageProps,
} from "./components/InventoryPage.js";
