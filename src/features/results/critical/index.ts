/**
 * Critical Results workspace feature (Phase 6C). A read-only master-detail view of
 * the fictional results with a stored critical-low/high interpretation, plus a
 * presentation-only acknowledgment demonstration at `/results/critical`. The route
 * lazy-imports `components/CriticalResultsPage`. No mutation, no persistence, no
 * acknowledgment/notification, no write adapter.
 */
export * from "./model/index.js";
export {
  CriticalResultsPage,
  type CriticalResultsPageProps,
} from "./components/CriticalResultsPage.js";
