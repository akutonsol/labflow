/**
 * Inventory feature area. Phase 9A ships the read-only Inventory Registry
 * (`/inventory`); Phase 9B adds the read-only Reagents & Supplies Browser
 * (`/inventory/items`). Lot Details (`/inventory/lots/:lotId`) is not yet built.
 */
export {
  InventoryPage,
  type InventoryPageProps,
} from "./list/components/InventoryPage.js";
export {
  InventoryItemsPage,
  type InventoryItemsPageProps,
} from "./items/components/InventoryItemsPage.js";
