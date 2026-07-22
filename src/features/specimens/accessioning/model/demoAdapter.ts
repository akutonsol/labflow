/**
 * Demo adapter for the accessioning workspace — the **only** accessioning file
 * that reaches the data layer. It reads the frozen `DEMO_DATASET` collections
 * (read-only, deterministic) and delegates to the pure `buildAccessioningModel`.
 * It performs **no** mutation and offers no accession/write method: this
 * workspace is a demonstration and never persists.
 *
 * **Replacing with a real accessioning service:** reimplement
 * `accessioningSource()` to assemble an `AccessioningSource` from your queue/
 * order/patient endpoints; keep calling `buildAccessioningModel`. The completion
 * handler in `AccessioningPage` (which currently only sets local state) is where
 * a real `POST /accessioning` would go. See CUSTOMIZATION.md.
 */
import { DEMO_DATASET } from "../../../../data/dataset.js";
import { buildAccessioningModel } from "./buildAccessioningModel.js";
import type { AccessioningModel, AccessioningSource } from "./types.js";

export function accessioningSource(): AccessioningSource {
  return {
    organization: DEMO_DATASET.organizations[0],
    facility: DEMO_DATASET.facilities[0],
    departments: DEMO_DATASET.departments,
    specimens: DEMO_DATASET.specimens,
    aliquots: DEMO_DATASET.aliquots,
    orders: DEMO_DATASET.orders,
    orderedTests: DEMO_DATASET.orderedTests,
    testDefinitions: DEMO_DATASET.testDefinitions,
    demoPatients: DEMO_DATASET.demoPatients,
    collectionSites: DEMO_DATASET.collectionSites,
    facilities: DEMO_DATASET.facilities,
    workItems: DEMO_DATASET.workItems,
  };
}

/** Build the accessioning model over the demo dataset. */
export function buildDemoAccessioningModel(): AccessioningModel {
  return buildAccessioningModel(accessioningSource());
}
