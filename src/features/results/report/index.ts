/**
 * Order Result Report Preview feature (Phase 6D). A read-only, print-optimized
 * preview of stored fictional results arranged in a report layout at
 * `/results/reports/:orderId`. The route lazy-imports `components/ReportPreviewPage`.
 * No report generation, signing, delivery, persistence, or file creation.
 */
export * from "./model/index.js";
export {
  ReportPreviewPage,
  type ReportPreviewPageProps,
} from "./components/ReportPreviewPage.js";
