/**
 * Specimen list feature (Phase 4A). A read-only list at `/specimens`. The route
 * lazy-imports `components/SpecimensPage`. No accessioning, transitions, or
 * mutation — nothing here writes.
 */
export * from "./model/index.js";
export {
  SpecimensPage,
  type SpecimensPageProps,
} from "./components/SpecimensPage.js";
