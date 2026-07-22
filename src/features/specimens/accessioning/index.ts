/**
 * Accessioning workspace feature (Phase 4B). A frontend-only demonstration at
 * `/specimens/accessioning`. The route lazy-imports `components/AccessioningPage`.
 * Nothing here persists — no dataset mutation, status transition, accession
 * number, aliquot, work item, network request, or storage write.
 */
export * from "./model/index.js";
export {
  AccessioningPage,
  type AccessioningPageProps,
} from "./components/AccessioningPage.js";
