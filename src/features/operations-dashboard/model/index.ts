/**
 * Operations-dashboard model barrel.
 *
 * Splits cleanly into a **pure** core (types, selectors, aggregations, builder)
 * and a data-layer **adapter** (`demoAdapter`). Importing the adapter pulls the
 * dataset; importing only the pure surface does not. No UI/route imports this in
 * Phase 2A.
 */
export * from "./types.js";
export * from "./selectors.js";
export * from "./aggregations.js";
export {
  buildOperationsDashboardModel,
  DEMO_DASHBOARD_CLOCK,
} from "./buildDashboardModel.js";
export {
  demoDashboardSource,
  buildDemoOperationsDashboardModel,
} from "./demoAdapter.js";
