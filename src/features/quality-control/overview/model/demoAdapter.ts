/**
 * Demo adapter for the QC overview — the **only** QC file that reaches the data
 * layer. It assembles a `QualityControlOverviewSource` from the frozen
 * `DEMO_DATASET` (read-only) and delegates to the pure
 * `buildQualityControlOverviewModel`. No mutation, no write method — the overview
 * evaluates no control rules, authorizes no testing, and controls no equipment.
 * It reaches only QC-relevant collections (no patients/orders/specimens/results).
 *
 * **Replacing with an API:** reimplement `qualityControlOverviewSource()` to
 * assemble a `QualityControlOverviewSource` from governed QC-run/control-lot/test/
 * equipment endpoints; keep calling `buildQualityControlOverviewModel`. Real QC
 * evaluation/actions belong behind separate governed services. See CUSTOMIZATION.md.
 */
import { DEMO_DATASET } from "../../../../data/dataset.js";
import { buildQualityControlOverviewModel } from "./buildQualityControlOverviewModel.js";
import type {
  QualityControlOverviewModel,
  QualityControlOverviewSource,
} from "./types.js";

export function qualityControlOverviewSource(): QualityControlOverviewSource {
  return {
    organization: DEMO_DATASET.organizations[0],
    facility: DEMO_DATASET.facilities[0],
    departments: DEMO_DATASET.departments,
    qualityControlRuns: DEMO_DATASET.qualityControlRuns,
    controlLots: DEMO_DATASET.controlLots,
    testDefinitions: DEMO_DATASET.testDefinitions,
    equipment: DEMO_DATASET.equipment,
  };
}

/** Build the QC overview model over the demo dataset. */
export function buildDemoQualityControlOverviewModel(): QualityControlOverviewModel {
  return buildQualityControlOverviewModel(qualityControlOverviewSource());
}
