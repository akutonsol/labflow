/**
 * Demo/production adapter for the orders list.
 *
 * This is the **only** orders-list file that reaches the data layer. It reads
 * the frozen `DEMO_DATASET` collections (read-only, deterministic) and delegates
 * to the pure `buildOrderListModel`.
 *
 * **Replacing the demo data with an API:** reimplement `orderListSource()` to
 * assemble an `OrderListSource` from REST/GraphQL responses (returning the same
 * entity shapes), then keep calling `buildOrderListModel`. No child component or
 * column changes — they only ever see the resulting view model. Because the
 * fixtures are schema-free at read time, no Zod enters the browser bundle.
 */
import { DEMO_DATASET } from "../../../../data/dataset.js";
import { buildOrderListModel } from "./buildOrderListModel.js";
import type { OrderListModel, OrderListSource } from "./types.js";

/** Assemble the orders-list source from the canonical Northstar demo dataset. */
export function orderListSource(): OrderListSource {
  return {
    organization: DEMO_DATASET.organizations[0],
    facility: DEMO_DATASET.facilities[0],
    orders: DEMO_DATASET.orders,
    orderedTests: DEMO_DATASET.orderedTests,
    testDefinitions: DEMO_DATASET.testDefinitions,
    departments: DEMO_DATASET.departments,
    specimens: DEMO_DATASET.specimens,
    demoPatients: DEMO_DATASET.demoPatients,
    clients: DEMO_DATASET.clients,
    referringProviders: DEMO_DATASET.referringProviders,
    collectionSites: DEMO_DATASET.collectionSites,
  };
}

/** Build the orders list model over the demo dataset. */
export function buildDemoOrderListModel(): OrderListModel {
  return buildOrderListModel(orderListSource());
}
