/**
 * Specimen detail feature (Phase 4C). A read-only record at
 * `/specimens/:specimenId`. The route lazy-imports `components/SpecimenDetailsPage`.
 * Read-only — no status transitions, accessioning, aliquot creation, or mutation.
 */
export * from "./model/index.js";
export {
  SpecimenDetailsPage,
  type SpecimenDetailsPageProps,
} from "./components/SpecimenDetailsPage.js";
