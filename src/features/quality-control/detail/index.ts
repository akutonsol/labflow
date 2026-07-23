/**
 * Quality Control Run Detail feature (Phase 7C). A read-only detail of ONE
 * fictional stored QC run at `/quality-control/runs/:qcRunId`. The route
 * lazy-imports `components/QualityControlRunDetailsPage`. No QC evaluation,
 * approval, review acknowledgment, rerun, equipment/lot control, or mutation.
 */
export * from "./model/index.js";
export {
  QualityControlRunDetailsPage,
  type QualityControlRunDetailsPageProps,
} from "./components/QualityControlRunDetailsPage.js";
