/**
 * Demo adapter for the work-item detail — the **only** detail file that reaches
 * the data layer. It assembles a `WorkItemDetailSource` from the frozen
 * `DEMO_DATASET` (read-only) and delegates to the pure
 * `buildWorkItemDetailLookup`. No mutation, no write method.
 *
 * **Replacing with an API:** reimplement `workItemDetailSource()` to assemble a
 * `WorkItemDetailSource` from a `GET /work-items/:id` (plus the related
 * collections); keep calling `buildWorkItemDetailLookup`. See CUSTOMIZATION.md.
 */
import { DEMO_DATASET } from "../../../../data/dataset.js";
import { buildWorkItemDetailLookup } from "./buildWorkItemDetailModel.js";
import type { WorkItemDetailLookup, WorkItemDetailSource } from "./types.js";

export function workItemDetailSource(): WorkItemDetailSource {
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
    collectionSites: DEMO_DATASET.collectionSites,
    facilities: DEMO_DATASET.facilities,
    staffUsers: DEMO_DATASET.staffUsers,
    equipment: DEMO_DATASET.equipment,
    results: DEMO_DATASET.results,
  };
}

/** Build the work-item detail lookup for an id over the demo dataset. */
export function buildDemoWorkItemDetailLookup(
  workItemId: string,
): WorkItemDetailLookup {
  return buildWorkItemDetailLookup(workItemDetailSource(), workItemId);
}
