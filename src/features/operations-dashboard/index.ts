/**
 * Operations Overview dashboard feature.
 *
 * Phase 2A ships the pure data model and aggregation layer; Phase 2B adds the
 * buyer-facing UI that consumes it. The route lazy-imports
 * `components/OperationsDashboardPage` directly so the whole feature (and
 * Recharts) stays in a split chunk off the main shell.
 */
export * from "./model/index.js";
export {
  OperationsDashboardPage,
  type OperationsDashboardPageProps,
} from "./components/OperationsDashboardPage.js";
