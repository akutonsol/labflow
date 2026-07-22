/**
 * Department work queue feature (Phase 5B). A read-only, department-scoped queue
 * at `/work-queues/:departmentId`, built on the shared Work Queue internals. The
 * route lazy-imports `components/DepartmentQueuePage`. No mutation.
 */
export * from "./model/index.js";
export {
  DepartmentQueuePage,
  type DepartmentQueuePageProps,
} from "./components/DepartmentQueuePage.js";
