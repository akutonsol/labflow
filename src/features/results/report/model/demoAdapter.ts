/**
 * Demo adapter for the report preview — the **only** report file that reaches the
 * data layer. It assembles a `ReportPreviewSource` from the frozen `DEMO_DATASET`
 * (read-only) and delegates to the pure `buildReportPreviewLookup`. No mutation,
 * no write method — the preview generates, signs, delivers, and persists nothing.
 *
 * **Replacing with an API:** reimplement `reportPreviewSource()` to assemble a
 * `ReportPreviewSource` from governed order/result/report endpoints (plus related
 * collections and applicable reference ranges); keep calling
 * `buildReportPreviewLookup`. Real report generation/signing/delivery belongs
 * behind separate governed services, not this adapter. See CUSTOMIZATION.md.
 */
import { DEMO_DATASET } from "../../../../data/dataset.js";
import { buildReportPreviewLookup } from "./buildReportPreviewModel.js";
import type { ReportPreviewLookup, ReportPreviewSource } from "./types.js";

export function reportPreviewSource(): ReportPreviewSource {
  return {
    organization: DEMO_DATASET.organizations[0],
    facility: DEMO_DATASET.facilities[0],
    departments: DEMO_DATASET.departments,
    orders: DEMO_DATASET.orders,
    orderedTests: DEMO_DATASET.orderedTests,
    testDefinitions: DEMO_DATASET.testDefinitions,
    specimens: DEMO_DATASET.specimens,
    demoPatients: DEMO_DATASET.demoPatients,
    clients: DEMO_DATASET.clients,
    referringProviders: DEMO_DATASET.referringProviders,
    collectionSites: DEMO_DATASET.collectionSites,
    facilities: DEMO_DATASET.facilities,
    results: DEMO_DATASET.results,
    reports: DEMO_DATASET.reports,
    referenceRanges: DEMO_DATASET.referenceRanges,
  };
}

/** Build the report preview lookup for an order id over the demo dataset. */
export function buildDemoReportPreviewLookup(
  orderId: string,
): ReportPreviewLookup {
  return buildReportPreviewLookup(reportPreviewSource(), orderId);
}
