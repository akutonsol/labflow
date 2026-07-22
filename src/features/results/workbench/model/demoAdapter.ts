/**
 * Demo adapter for the Result Entry Workbench — the **only** workbench file that
 * reaches the data layer. It assembles a `ResultWorkbenchSource` from the frozen
 * `DEMO_DATASET` (read-only) and delegates to the pure `buildResultWorkbenchLookup`.
 * No mutation, no write method — the workbench never creates or edits a result.
 *
 * **Replacing with an API:** reimplement `resultWorkbenchSource()` to assemble a
 * `ResultWorkbenchSource` from `GET /work-items/:id` (plus the related collections,
 * the applicable reference range, and any existing result); keep calling
 * `buildResultWorkbenchLookup`. The completion boundary is where a real
 * result-draft service would be wired. See CUSTOMIZATION.md.
 */
import { DEMO_DATASET } from "../../../../data/dataset.js";
import { buildResultWorkbenchLookup } from "./buildResultWorkbenchModel.js";
import type { ResultWorkbenchLookup, ResultWorkbenchSource } from "./types.js";

export function resultWorkbenchSource(): ResultWorkbenchSource {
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
    collectionSites: DEMO_DATASET.collectionSites,
    equipment: DEMO_DATASET.equipment,
    results: DEMO_DATASET.results,
    referenceRanges: DEMO_DATASET.referenceRanges,
  };
}

/** Build the workbench lookup for a work-item id over the demo dataset. */
export function buildDemoResultWorkbenchLookup(
  workItemId: string,
): ResultWorkbenchLookup {
  return buildResultWorkbenchLookup(resultWorkbenchSource(), workItemId);
}
