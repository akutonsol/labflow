/**
 * Demo/production adapter for the dashboard model.
 *
 * This is the **only** dashboard-model file that touches the data layer. It
 * reads the frozen `DEMO_DATASET` collections (read-only, deterministic) and the
 * demo clock, then delegates to the pure `buildOperationsDashboardModel`.
 *
 * A buyer swapping in a real backend reimplements just this adapter (assembling
 * a `DashboardSource` from API responses); the pure builder and every selector
 * stay unchanged. Because importing this file pulls the dataset (and its Zod
 * schemas), no route imports it in this phase — the dashboard UI arrives later.
 */
import { DEMO_DATASET } from "../../../data/dataset.js";
import type { DashboardSource } from "./types.js";
import {
  buildOperationsDashboardModel,
  DEMO_DASHBOARD_CLOCK,
} from "./buildDashboardModel.js";

/** Assemble a `DashboardSource` from the canonical Northstar demo dataset. */
export function demoDashboardSource(): DashboardSource {
  return {
    organization: DEMO_DATASET.organizations[0],
    facility: DEMO_DATASET.facilities[0],
    departments: DEMO_DATASET.departments,
    staffUsers: DEMO_DATASET.staffUsers,
    testDefinitions: DEMO_DATASET.testDefinitions,
    orderedTests: DEMO_DATASET.orderedTests,
    specimens: DEMO_DATASET.specimens,
    workItems: DEMO_DATASET.workItems,
    results: DEMO_DATASET.results,
    equipment: DEMO_DATASET.equipment,
    qualityControlRuns: DEMO_DATASET.qualityControlRuns,
  };
}

/** Build the dashboard model over the demo dataset and the frozen demo clock. */
export function buildDemoOperationsDashboardModel() {
  return buildOperationsDashboardModel(
    demoDashboardSource(),
    DEMO_DASHBOARD_CLOCK,
  );
}
