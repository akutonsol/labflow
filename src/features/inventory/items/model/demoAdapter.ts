/**
 * Demo adapter for the Reagents & Supplies Browser — the **only** items file that
 * reaches the data layer. It assembles an `InventoryItemsSource` from the frozen
 * `DEMO_DATASET` (read-only) and delegates to the pure `buildInventoryItemsModel`.
 * No mutation, no write/purchasing method — the browser orders nothing, adjusts no
 * quantity, and changes no lot state. It reads only inventory-relevant collections
 * (inventory items, reagent lots, departments, facilities); it never reads patients/
 * orders/specimens/work items/result values.
 *
 * **Replacing with an API:** reimplement `inventoryItemsSource()` to assemble an
 * `InventoryItemsSource` from governed inventory-item/reagent-lot/facility/
 * department endpoints; keep calling `buildInventoryItemsModel`. Real purchasing/
 * stock/lot actions belong behind separate governed services. See CUSTOMIZATION.md.
 */
import { DEMO_DATASET } from "../../../../data/dataset.js";
import { buildInventoryItemsModel } from "./buildInventoryItemsModel.js";
import type { InventoryItemsModel, InventoryItemsSource } from "./types.js";

export function inventoryItemsSource(): InventoryItemsSource {
  return {
    organization: DEMO_DATASET.organizations[0],
    departments: DEMO_DATASET.departments,
    facilities: DEMO_DATASET.facilities,
    inventoryItems: DEMO_DATASET.inventoryItems,
    reagentLots: DEMO_DATASET.reagentLots,
  };
}

/** Build the reagents & supplies browser model over the demo dataset. */
export function buildDemoInventoryItemsModel(): InventoryItemsModel {
  return buildInventoryItemsModel(inventoryItemsSource());
}
