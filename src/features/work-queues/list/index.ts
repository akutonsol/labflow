/**
 * Unified work queue feature (Phase 5A). A read-only queue at `/work-queues`.
 * The route lazy-imports `components/WorkQueuesPage`. No status transitions,
 * assignment, or mutation — nothing here writes.
 */
export * from "./model/index.js";
export {
  WorkQueuesPage,
  type WorkQueuesPageProps,
} from "./components/WorkQueuesPage.js";
