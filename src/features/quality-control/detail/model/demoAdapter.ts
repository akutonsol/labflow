/**
 * Demo adapter for the QC run detail — the **only** detail file that reaches the
 * data layer. It assembles a `QualityControlRunDetailSource` from the frozen
 * `DEMO_DATASET` (read-only) and delegates to the pure
 * `buildQualityControlRunDetailLookup`. No mutation, no write method — the detail
 * evaluates no control rules, authorizes no testing, and controls no equipment or
 * lot. It reaches only QC-relevant collections (plus staff, for reviewer display);
 * it never reads patients/orders/specimens/results/work items.
 *
 * **Replacing with an API:** reimplement `qualityControlRunDetailSource()` to
 * assemble a `QualityControlRunDetailSource` from governed QC-run/control-lot/test/
 * equipment/department/review endpoints; keep calling
 * `buildQualityControlRunDetailLookup`. Real QC evaluation/actions belong behind
 * separate governed services. See CUSTOMIZATION.md.
 */
import { DEMO_DATASET } from "../../../../data/dataset.js";
import { buildQualityControlRunDetailLookup } from "./buildQualityControlRunDetailModel.js";
import type {
  QualityControlRunDetailLookup,
  QualityControlRunDetailSource,
} from "./types.js";

export function qualityControlRunDetailSource(): QualityControlRunDetailSource {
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

/** Resolve a QC run detail lookup by id over the demo dataset. */
export function buildDemoQualityControlRunDetailLookup(
  runId: string,
): QualityControlRunDetailLookup {
  return buildQualityControlRunDetailLookup(
    qualityControlRunDetailSource(),
    runId,
  );
}
