/**
 * Unified work-queue model barrel. Re-exports the shared work-queue core and
 * adds the unified queue's demo-data adapter (the only file that reaches the
 * dataset). Consumed by the unified page and tests.
 */
export * from "../../shared/model/index.js";
export { workQueueSource, buildDemoWorkQueueModel } from "./demoAdapter.js";
