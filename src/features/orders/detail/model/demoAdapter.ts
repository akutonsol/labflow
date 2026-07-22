/**
 * Demo/production adapter for the order-detail model — the **only** detail file
 * that reaches the data layer. It reads the frozen `DEMO_DATASET` collections
 * and delegates to the pure `buildOrderDetailModel`.
 *
 * **Replacing the demo data with an API:** reimplement `orderDetailSource()` to
 * assemble an `OrderDetailSource` from `GET /orders/:id` (and the related
 * collections it needs), then keep calling `buildOrderDetailModel(source, id)`.
 * The lookup contract (found / not-found / thrown model error) and every child
 * component stay the same. No Zod enters the browser.
 */
import { DEMO_DATASET } from "../../../../data/dataset.js";
import { buildOrderDetailModel } from "./buildOrderDetailModel.js";
import type { OrderDetailLookup, OrderDetailSource } from "./types.js";

/** Assemble the order-detail source from the canonical Northstar demo dataset. */
export function orderDetailSource(): OrderDetailSource {
  return {
    organization: DEMO_DATASET.organizations[0],
    facility: DEMO_DATASET.facilities[0],
    departments: DEMO_DATASET.departments,
    orders: DEMO_DATASET.orders,
    orderedTests: DEMO_DATASET.orderedTests,
    specimens: DEMO_DATASET.specimens,
    aliquots: DEMO_DATASET.aliquots,
    workItems: DEMO_DATASET.workItems,
    results: DEMO_DATASET.results,
    demoPatients: DEMO_DATASET.demoPatients,
    clients: DEMO_DATASET.clients,
    referringProviders: DEMO_DATASET.referringProviders,
    collectionSites: DEMO_DATASET.collectionSites,
    staffUsers: DEMO_DATASET.staffUsers,
    testDefinitions: DEMO_DATASET.testDefinitions,
  };
}

/** Look up one order's detail model by id (found / not-found; throws on broken relations). */
export function buildDemoOrderDetailModel(orderId: string): OrderDetailLookup {
  return buildOrderDetailModel(orderDetailSource(), orderId);
}
