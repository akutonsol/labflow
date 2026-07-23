/**
 * Quality Control feature area. Phase 7A ships the read-only QC operations overview
 * (`/quality-control`); Phase 7B adds the read-only QC Runs Registry
 * (`/quality-control/runs`). Future QC screens (run detail, control-lot overview)
 * are not yet built.
 */
export {
  QualityControlOverviewPage,
  type QualityControlOverviewPageProps,
} from "./overview/components/QualityControlOverviewPage.js";
export {
  QualityControlRunsPage,
  type QualityControlRunsPageProps,
} from "./runs/components/QualityControlRunsPage.js";
