/**
 * Demo adapter for the Equipment Registry — the **only** equipment file that
 * reaches the data layer. It assembles an `EquipmentListSource` from the frozen
 * `DEMO_DATASET` (read-only) and delegates to the pure `buildEquipmentListModel`.
 * No mutation, no write/control method — the registry connects to no instrument,
 * changes no equipment state, and schedules no maintenance. It reads only
 * equipment-relevant collections (equipment, maintenance, QC runs, work items,
 * departments, facilities); it never reads patients/orders/specimens/result values.
 *
 * **Replacing with an API:** reimplement `equipmentListSource()` to assemble an
 * `EquipmentListSource` from governed equipment/facility/department/maintenance/
 * QC-run/work-item endpoints; keep calling `buildEquipmentListModel`. Real
 * instrument control/telemetry belongs behind separate governed services. See
 * CUSTOMIZATION.md.
 */
import { DEMO_DATASET } from "../../../../data/dataset.js";
import { buildEquipmentListModel } from "./buildEquipmentListModel.js";
import type { EquipmentListModel, EquipmentListSource } from "./types.js";

export function equipmentListSource(): EquipmentListSource {
  return {
    organization: DEMO_DATASET.organizations[0],
    departments: DEMO_DATASET.departments,
    facilities: DEMO_DATASET.facilities,
    equipment: DEMO_DATASET.equipment,
    maintenanceRecords: DEMO_DATASET.maintenanceRecords,
    qualityControlRuns: DEMO_DATASET.qualityControlRuns,
    workItems: DEMO_DATASET.workItems,
  };
}

/** Build the equipment registry model over the demo dataset. */
export function buildDemoEquipmentListModel(): EquipmentListModel {
  return buildEquipmentListModel(equipmentListSource());
}
