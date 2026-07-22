/**
 * Demo/production adapter for the Test Catalog — the **only** catalog file that
 * reaches the data layer. It reads the frozen `DEMO_DATASET` catalog collections
 * and delegates to the pure `buildCatalogModel`. It performs **no** mutation and
 * offers no write/configure method: this browser never persists.
 *
 * **Replacing with an API:** reimplement `catalogSource()` to assemble a
 * `CatalogSource` from `GET /tests`, `GET /panels`, and `GET /reference-ranges`
 * (plus organization/department metadata); keep calling `buildCatalogModel`. See
 * CUSTOMIZATION.md.
 */
import { DEMO_DATASET } from "../../../../data/dataset.js";
import { buildCatalogModel } from "./buildCatalogModel.js";
import type { CatalogModel, CatalogSource } from "./types.js";

export function catalogSource(): CatalogSource {
  return {
    organization: DEMO_DATASET.organizations[0],
    facility: DEMO_DATASET.facilities[0],
    departments: DEMO_DATASET.departments,
    testDefinitions: DEMO_DATASET.testDefinitions,
    testPanels: DEMO_DATASET.testPanels,
    referenceRanges: DEMO_DATASET.referenceRanges,
  };
}

/** Build the read-only catalog model over the demo dataset. */
export function buildDemoCatalogModel(): CatalogModel {
  return buildCatalogModel(catalogSource());
}
