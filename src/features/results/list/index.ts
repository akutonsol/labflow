/**
 * Results Registry list feature (Phase 6A). A read-only registry at `/results`,
 * the first surface authorized to display fictional result payloads. The route
 * lazy-imports `components/ResultsPage`. No mutation.
 */
export * from "./model/index.js";
export {
  ResultsPage,
  type ResultsPageProps,
} from "./components/ResultsPage.js";
