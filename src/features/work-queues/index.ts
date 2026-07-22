/**
 * Work Queues feature area. Phase 5A ships the read-only unified work queue;
 * Phase 5B adds the read-only department work queue. Both share the reusable
 * internals under `shared/`.
 */
export {
  WorkQueuesPage,
  type WorkQueuesPageProps,
} from "./list/components/WorkQueuesPage.js";
export {
  DepartmentQueuePage,
  type DepartmentQueuePageProps,
} from "./department/components/DepartmentQueuePage.js";
