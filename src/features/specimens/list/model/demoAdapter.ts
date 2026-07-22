/**
 * Demo/production adapter for the specimen list — the **only** specimen-list
 * file that reaches the data layer. It reads the frozen `DEMO_DATASET`
 * collections (read-only, deterministic) and delegates to the pure
 * `buildSpecimenListModel`. It performs **no** mutation and offers no
 * accession/reject/transition method: this screen never persists.
 *
 * **Replacing with an API:** reimplement `specimenListSource()` to assemble a
 * `SpecimenListSource` from `GET /specimens` (and the related collections it
 * needs); keep calling `buildSpecimenListModel`. No child/column changes — they
 * only ever see the resulting view model. See CUSTOMIZATION.md.
 */
import { DEMO_DATASET } from "../../../../data/dataset.js";
import { buildSpecimenListModel } from "./buildSpecimenListModel.js";
import type { SpecimenListModel, SpecimenListSource } from "./types.js";

export function specimenListSource(): SpecimenListSource {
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

/** Build the specimen list model over the demo dataset. */
export function buildDemoSpecimenListModel(): SpecimenListModel {
  return buildSpecimenListModel(specimenListSource());
}
