/**
 * Work-item detail feature (Phase 5C). A read-only work-item detail experience at
 * `/work-queues/items/:workItemId`, built on the shared Work Queue data layer.
 * The route lazy-imports `components/WorkItemDetailsPage`. No mutation.
 */
export * from "./model/index.js";
export {
  WorkItemDetailsPage,
  type WorkItemDetailsPageProps,
} from "./components/WorkItemDetailsPage.js";
