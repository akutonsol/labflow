/**
 * Demo adapter for the Critical Results workspace — the **only** critical file
 * that reaches the data layer. It assembles a `CriticalResultsSource` from the
 * frozen `DEMO_DATASET` (read-only) and delegates to the pure
 * `buildCriticalResultsModel`. No mutation, no write method — the workspace never
 * acknowledges, notifies, records, or persists anything.
 *
 * **Replacing with an API:** reimplement `criticalResultsSource()` to assemble a
 * `CriticalResultsSource` from a governed critical-results endpoint (plus the
 * related collections and applicable reference ranges); keep calling
 * `buildCriticalResultsModel`. Any real acknowledgment/notification belongs behind
 * a separate governed service, not this adapter. See CUSTOMIZATION.md.
 */
import { DEMO_DATASET } from "../../../../data/dataset.js";
import { buildCriticalResultsModel } from "./buildCriticalResultsModel.js";
import type { CriticalResultsModel, CriticalResultsSource } from "./types.js";

export function criticalResultsSource(): CriticalResultsSource {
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
    equipment: DEMO_DATASET.equipment,
    staffUsers: DEMO_DATASET.staffUsers,
    referenceRanges: DEMO_DATASET.referenceRanges,
  };
}

/** Build the Critical Results model over the demo dataset. */
export function buildDemoCriticalResultsModel(): CriticalResultsModel {
  return buildCriticalResultsModel(criticalResultsSource());
}
