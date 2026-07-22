/**
 * Demo adapter for the specimen detail — the **only** detail file that reaches
 * the data layer. It reads the frozen `DEMO_DATASET` collections (read-only,
 * deterministic) and delegates to the pure `buildSpecimenDetailLookup`. It
 * performs **no** mutation and offers no write method: this route is read-only.
 *
 * **Replacing with an API:** reimplement `specimenDetailSource()` to assemble a
 * `SpecimenDetailSource` from `GET /specimens/:id` (and the related collections
 * it needs); keep calling `buildSpecimenDetailLookup`. No component changes — they
 * only ever see the resulting view model. See CUSTOMIZATION.md.
 */
import { DEMO_DATASET } from "../../../../data/dataset.js";
import { buildSpecimenDetailLookup } from "./buildSpecimenDetailModel.js";
import type { SpecimenDetailLookup, SpecimenDetailSource } from "./types.js";

export function specimenDetailSource(): SpecimenDetailSource {
  return {
    organization: DEMO_DATASET.organizations[0],
    facility: DEMO_DATASET.facilities[0],
    departments: DEMO_DATASET.departments,
    specimens: DEMO_DATASET.specimens,
    aliquots: DEMO_DATASET.aliquots,
    orders: DEMO_DATASET.orders,
    orderedTests: DEMO_DATASET.orderedTests,
    testDefinitions: DEMO_DATASET.testDefinitions,
    demoPatients: DEMO_DATASET.demoPatients,
    collectionSites: DEMO_DATASET.collectionSites,
    facilities: DEMO_DATASET.facilities,
    workItems: DEMO_DATASET.workItems,
    results: DEMO_DATASET.results,
    equipment: DEMO_DATASET.equipment,
    clients: DEMO_DATASET.clients,
    referringProviders: DEMO_DATASET.referringProviders,
  };
}

/** Build the specimen detail lookup for an id over the demo dataset. */
export function buildDemoSpecimenDetailLookup(
  specimenId: string,
): SpecimenDetailLookup {
  return buildSpecimenDetailLookup(specimenDetailSource(), specimenId);
}
