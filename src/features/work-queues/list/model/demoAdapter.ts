/**
 * Demo/production adapter for the unified work queue — the **only** work-queue
 * file that reaches the data layer. It reads the frozen `DEMO_DATASET`
 * collections (read-only, deterministic) and delegates to the pure
 * `buildWorkQueueModel`. It performs **no** mutation and offers no write method:
 * this screen never persists.
 *
 * **Replacing with an API:** reimplement `workQueueSource()` to assemble a
 * `WorkQueueSource` from `GET /work-items` (and the related collections it
 * needs); keep calling `buildWorkQueueModel`. No child/column changes — they only
 * ever see the resulting view model. See CUSTOMIZATION.md.
 */
import { DEMO_DATASET } from "../../../../data/dataset.js";
import { buildWorkQueueModel } from "../../shared/model/index.js";
import type {
  WorkQueueModel,
  WorkQueueSource,
} from "../../shared/model/index.js";

export function workQueueSource(): WorkQueueSource {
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

/** Build the work queue model over the demo dataset. */
export function buildDemoWorkQueueModel(): WorkQueueModel {
  return buildWorkQueueModel(workQueueSource());
}
