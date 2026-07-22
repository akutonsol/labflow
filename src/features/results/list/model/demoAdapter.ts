/**
 * Demo adapter for the Results Registry — the **only** results file that reaches
 * the data layer. It assembles a `ResultsListSource` from the frozen
 * `DEMO_DATASET` (read-only) and delegates to the pure `buildResultsListModel`.
 * No mutation, no write method.
 *
 * **Replacing with an API:** reimplement `resultsListSource()` to assemble a
 * `ResultsListSource` from `GET /results` (plus the related collections and the
 * applicable reference ranges); keep calling `buildResultsListModel`. See
 * CUSTOMIZATION.md.
 */
import { DEMO_DATASET } from "../../../../data/dataset.js";
import { buildResultsListModel } from "./buildResultsListModel.js";
import type { ResultsListModel, ResultsListSource } from "./types.js";

export function resultsListSource(): ResultsListSource {
  return {
    organization: DEMO_DATASET.organizations[0],
    facility: DEMO_DATASET.facilities[0],
    departments: DEMO_DATASET.departments,
    results: DEMO_DATASET.results,
    workItems: DEMO_DATASET.workItems,
    orderedTests: DEMO_DATASET.orderedTests,
    testDefinitions: DEMO_DATASET.testDefinitions,
    specimens: DEMO_DATASET.specimens,
    orders: DEMO_DATASET.orders,
    demoPatients: DEMO_DATASET.demoPatients,
    facilities: DEMO_DATASET.facilities,
    staffUsers: DEMO_DATASET.staffUsers,
    referenceRanges: DEMO_DATASET.referenceRanges,
  };
}

/** Build the Results Registry model over the demo dataset. */
export function buildDemoResultsListModel(): ResultsListModel {
  return buildResultsListModel(resultsListSource());
}
