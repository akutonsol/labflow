/**
 * Demo adapter for the department work queue — the **only** department file that
 * reaches the data layer. It assembles the shared `WorkQueueSource` from the
 * frozen `DEMO_DATASET` (read-only) and delegates to the pure
 * `buildDepartmentQueueLookup`. No mutation, no write method.
 *
 * **Replacing with an API:** reimplement `departmentQueueSource()` to assemble a
 * `WorkQueueSource` from a department-scoped `GET /departments/:id/work-items`
 * (or the shared `GET /work-items`); keep calling `buildDepartmentQueueLookup`.
 * See CUSTOMIZATION.md.
 */
import { DEMO_DATASET } from "../../../../data/dataset.js";
import type { WorkQueueSource } from "../../shared/model/index.js";
import { buildDepartmentQueueLookup } from "./buildDepartmentQueueModel.js";
import type { DepartmentQueueLookup } from "./types.js";

export function departmentQueueSource(): WorkQueueSource {
  return {
    organization: DEMO_DATASET.organizations[0],
    facility: DEMO_DATASET.facilities[0],
    departments: DEMO_DATASET.departments,
    workItems: DEMO_DATASET.workItems,
    orderedTests: DEMO_DATASET.orderedTests,
    testDefinitions: DEMO_DATASET.testDefinitions,
    specimens: DEMO_DATASET.specimens,
    orders: DEMO_DATASET.orders,
    demoPatients: DEMO_DATASET.demoPatients,
    facilities: DEMO_DATASET.facilities,
    equipment: DEMO_DATASET.equipment,
    results: DEMO_DATASET.results,
  };
}

/** Build the department queue lookup for an id over the demo dataset. */
export function buildDemoDepartmentQueueLookup(
  departmentId: string,
): DepartmentQueueLookup {
  return buildDepartmentQueueLookup(departmentQueueSource(), departmentId);
}
