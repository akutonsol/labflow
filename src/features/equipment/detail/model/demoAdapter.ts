/**
 * Demo adapter for the equipment detail — the **only** detail file that reaches the
 * data layer. It assembles an `EquipmentDetailSource` from the frozen `DEMO_DATASET`
 * (read-only) and delegates to the pure `buildEquipmentDetailLookup`. No mutation,
 * no write/control method — the detail connects to no instrument, changes no state,
 * and schedules no maintenance. It reads only equipment-relevant collections (plus
 * staff, for performer display); it never reads patients/orders/specimens/result
 * values.
 *
 * **Replacing with an API:** reimplement `equipmentDetailSource()` to assemble an
 * `EquipmentDetailSource` from governed equipment/facility/department/maintenance/
 * QC-run/work-item/staff endpoints; keep calling `buildEquipmentDetailLookup`. Real
 * instrument control/telemetry belongs behind separate governed services. See
 * CUSTOMIZATION.md.
 */
import { DEMO_DATASET } from "../../../../data/dataset.js";
import { buildEquipmentDetailLookup } from "./buildEquipmentDetailModel.js";
import type { EquipmentDetailLookup, EquipmentDetailSource } from "./types.js";

export function equipmentDetailSource(): EquipmentDetailSource {
  return {
    organization: DEMO_DATASET.organizations[0],
    departments: DEMO_DATASET.departments,
    facilities: DEMO_DATASET.facilities,
    equipment: DEMO_DATASET.equipment,
    maintenanceRecords: DEMO_DATASET.maintenanceRecords,
    qualityControlRuns: DEMO_DATASET.qualityControlRuns,
    workItems: DEMO_DATASET.workItems,
    staffUsers: DEMO_DATASET.staffUsers,
  };
}

/** Resolve an equipment detail lookup by id over the demo dataset. */
export function buildDemoEquipmentDetailLookup(
  equipmentId: string,
): EquipmentDetailLookup {
  return buildEquipmentDetailLookup(equipmentDetailSource(), equipmentId);
}
