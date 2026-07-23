/**
 * Results feature area. Phase 6A ships the read-only Results Registry (`/results`)
 * — the first LabFlow surface authorized to display fictional result payloads.
 * Phase 6B adds the frontend-only Result Entry Workbench
 * (`/results/items/:workItemId`), a presentation-only draft demonstration.
 */
export {
  ResultsPage,
  type ResultsPageProps,
} from "./list/components/ResultsPage.js";
export {
  ResultWorkbenchPage,
  type ResultWorkbenchPageProps,
} from "./workbench/components/ResultWorkbenchPage.js";
export {
  CriticalResultsPage,
  type CriticalResultsPageProps,
} from "./critical/components/CriticalResultsPage.js";
export {
  ReportPreviewPage,
  type ReportPreviewPageProps,
} from "./report/components/ReportPreviewPage.js";
