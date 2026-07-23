/**
 * Demo adapter for the QC Runs Registry — the **only** QC-runs file that reaches
 * the data layer. It assembles a `QualityControlRunsSource` from the frozen
 * `DEMO_DATASET` (read-only) and delegates to the pure
 * `buildQualityControlRunsModel`. No mutation, no write method — the registry
 * evaluates no control rules, authorizes no testing, and controls no equipment or
 * lot. It reaches only QC-relevant collections (plus staff, for reviewer display);
 * it never reads patients/orders/specimens/results/work items.
 *
 * **Replacing with an API:** reimplement `qualityControlRunsSource()` to assemble a
 * `QualityControlRunsSource` from governed QC-run/control-lot/test/equipment/
 * department/staff endpoints; keep calling `buildQualityControlRunsModel`. Real QC
 * evaluation/actions belong behind separate governed services. See CUSTOMIZATION.md.
 */
import { DEMO_DATASET } from "../../../../data/dataset.js";
import { buildQualityControlRunsModel } from "./buildQualityControlRunsModel.js";
import type {
  QualityControlRunsModel,
  QualityControlRunsSource,
} from "./types.js";

export function qualityControlRunsSource(): QualityControlRunsSource {
  return {
    organization: DEMO_DATASET.organizations[0],
    facility: DEMO_DATASET.facilities[0],
    departments: DEMO_DATASET.departments,
    qualityControlRuns: DEMO_DATASET.qualityControlRuns,
    controlLots: DEMO_DATASET.controlLots,
    testDefinitions: DEMO_DATASET.testDefinitions,
    equipment: DEMO_DATASET.equipment,
    staffUsers: DEMO_DATASET.staffUsers,
  };
}

/** Build the QC runs registry model over the demo dataset. */
export function buildDemoQualityControlRunsModel(): QualityControlRunsModel {
  return buildQualityControlRunsModel(qualityControlRunsSource());
}
