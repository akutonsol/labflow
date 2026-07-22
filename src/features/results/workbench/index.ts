/**
 * Result Entry Workbench feature (Phase 6B). A frontend-only, work-item-centered
 * result-entry demonstration at `/results/items/:workItemId`. The route
 * lazy-imports `components/ResultWorkbenchPage`. No mutation, no persistence, no
 * write adapter.
 */
export * from "./model/index.js";
export {
  ResultWorkbenchPage,
  type ResultWorkbenchPageProps,
} from "./components/ResultWorkbenchPage.js";
