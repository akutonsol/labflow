/**
 * Quality Control Runs Registry feature (Phase 7B). A read-only registry of all
 * fictional stored QC runs at `/quality-control/runs`. The route lazy-imports
 * `components/QualityControlRunsPage`. No QC evaluation, approval, rerun, review
 * acknowledgment, equipment/lot control, or mutation.
 */
export * from "./model/index.js";
export {
  QualityControlRunsPage,
  type QualityControlRunsPageProps,
} from "./components/QualityControlRunsPage.js";
