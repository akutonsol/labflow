/**
 * Quality Control feature area. Phase 7A ships the read-only QC operations overview
 * (`/quality-control`); Phase 7B adds the read-only QC Runs Registry
 * (`/quality-control/runs`); Phase 7C adds the read-only QC Run Detail
 * (`/quality-control/runs/:qcRunId`). The control-lot overview is not yet built.
 */
export {
  QualityControlOverviewPage,
  type QualityControlOverviewPageProps,
} from "./overview/components/QualityControlOverviewPage.js";
export {
  QualityControlRunsPage,
  type QualityControlRunsPageProps,
} from "./runs/components/QualityControlRunsPage.js";
export {
  QualityControlRunDetailsPage,
  type QualityControlRunDetailsPageProps,
} from "./detail/components/QualityControlRunDetailsPage.js";
