/**
 * Demo adapter for the Inventory Registry — the **only** inventory file that reaches
 * the data layer. It assembles an `InventoryListSource` from the frozen
 * `DEMO_DATASET` (read-only) and delegates to the pure `buildInventoryListModel`. No
 * mutation, no write/purchasing method — the registry orders nothing, adjusts no
 * quantity, and changes no lot state. It reads only inventory-relevant collections
 * (inventory items, reagent lots, departments, facilities); it never reads patients/
 * orders/specimens/work items/result values.
 *
 * **Replacing with an API:** reimplement `inventoryListSource()` to assemble an
 * `InventoryListSource` from governed inventory-item/reagent-lot/facility/department
 * endpoints; keep calling `buildInventoryListModel`. Real purchasing/stock/lot
 * actions belong behind separate governed services. See CUSTOMIZATION.md.
 */
import { DEMO_DATASET } from "../../../../data/dataset.js";
import { buildInventoryListModel } from "./buildInventoryListModel.js";
import type { InventoryListModel, InventoryListSource } from "./types.js";

export function inventoryListSource(): InventoryListSource {
  return {
    organization: DEMO_DATASET.organizations[0],
    departments: DEMO_DATASET.departments,
    facilities: DEMO_DATASET.facilities,
    inventoryItems: DEMO_DATASET.inventoryItems,
    reagentLots: DEMO_DATASET.reagentLots,
  };
}

/** Build the inventory registry model over the demo dataset. */
export function buildDemoInventoryListModel(): InventoryListModel {
  return buildInventoryListModel(inventoryListSource());
}
