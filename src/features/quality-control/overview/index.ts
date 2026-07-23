/**
 * Quality Control overview feature (Phase 7A). A read-only overview of the
 * fictional stored QC runs + control lots at `/quality-control`. The route
 * lazy-imports `components/QualityControlOverviewPage`. No QC evaluation, approval,
 * equipment control, or mutation.
 */
export * from "./model/index.js";
export {
  QualityControlOverviewPage,
  type QualityControlOverviewPageProps,
} from "./components/QualityControlOverviewPage.js";
