/**
 * Pure builder for the orders list model. Deterministic, no mutation, no wall
 * clock (date ordering uses epoch-minute parsing, not display strings), no
 * clinical logic, no workflow transitions. A broken required relationship
 * raises a controlled `OrderListModelError`; an empty source yields an empty
 * (but valid) model.
 */
import {
  ORDER_STATUS_METADATA,
  ORDER_PRIORITY_METADATA,
  type OrderPriority,
} from "../../../../domain/definitions.js";
import { toEpochMinutes } from "../../../../demo/clock.js";
import {
  OrderListModelError,
  type OrderDepartmentRef,
  type OrderListModel,
  type OrderListRow,
  type OrderListSource,
} from "./types.js";

const PRIORITY_RANK: Record<OrderPriority, number> = {
  stat: 0,
  urgent: 1,
  routine: 2,
};

function indexById<T extends { readonly id: string }>(
  items: readonly T[],
): ReadonlyMap<string, T> {
  const map = new Map<string, T>();
  for (const item of items) map.set(item.id, item);
  return map;
}

/** Concise test summary: first two names, then "+N". */
function summarizeTests(names: readonly string[]): string {
  if (names.length === 0) return "—";
  if (names.length <= 2) return names.join(", ");
  return `${names.slice(0, 2).join(", ")} +${names.length - 2}`;
}

export function buildOrderListModel(source: OrderListSource): OrderListModel {
  const { organization, facility } = source;
  if (!organization)
    throw new OrderListModelError("organization metadata is missing.");
  if (!facility) throw new OrderListModelError("facility metadata is missing.");

  const patientsById = indexById(source.demoPatients);
  const clientsById = indexById(source.clients);
  const providersById = indexById(source.referringProviders);
  const sitesById = indexById(source.collectionSites);
  const orderedTestsById = indexById(source.orderedTests);
  const testDefsById = indexById(source.testDefinitions);
  const departmentsById = indexById(source.departments);

  const specimensByOrder = new Map<
    string,
    (typeof source.specimens)[number][]
  >();
  for (const s of source.specimens) {
    const list = specimensByOrder.get(s.orderId);
    if (list) list.push(s);
    else specimensByOrder.set(s.orderId, [s]);
  }

  const req = <T>(value: T | undefined, what: string, id: string): T => {
    if (value === undefined)
      throw new OrderListModelError(`${what} not found for order ${id}.`);
    return value;
  };

  const rows: OrderListRow[] = source.orders.map((order) => {
    const patient = req(patientsById.get(order.patientId), "patient", order.id);
    const client = req(clientsById.get(order.clientId), "client", order.id);
    const provider = req(
      providersById.get(order.referringProviderId),
      "provider",
      order.id,
    );
    const site = req(
      sitesById.get(order.collectionSiteId),
      "collection site",
      order.id,
    );

    const testNames: string[] = [];
    const testCodes: string[] = [];
    const deptRefs = new Map<string, OrderDepartmentRef>();
    for (const otId of order.orderedTestIds) {
      const ot = req(orderedTestsById.get(otId), "ordered test", order.id);
      const def = req(
        testDefsById.get(ot.testDefinitionId),
        "test definition",
        order.id,
      );
      testNames.push(def.name);
      testCodes.push(def.code);
      if (!deptRefs.has(def.departmentId)) {
        const dept = req(
          departmentsById.get(def.departmentId),
          "department",
          order.id,
        );
        deptRefs.set(dept.id, {
          id: dept.id,
          code: dept.code,
          name: dept.name,
        });
      }
    }

    const specimens = specimensByOrder.get(order.id) ?? [];
    const accessionNumbers = specimens.map((s) => s.accessionNumber);
    const receivedSpecimenCount = specimens.filter(
      (s) => s.receivedAt !== undefined,
    ).length;

    const searchParts = [
      order.orderNumber,
      patient.displayName,
      patient.id,
      client.organizationName,
      provider.displayName,
      ...testNames,
      ...testCodes,
      ...accessionNumbers,
    ];

    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      patientId: patient.id,
      patientDisplayName: patient.displayName,
      clientId: client.id,
      clientName: client.organizationName,
      providerId: provider.id,
      providerDisplayName: provider.displayName,
      collectionSiteId: site.id,
      collectionSiteName: site.name,
      priority: order.priority,
      status: order.status,
      orderedAt: order.orderedAt,
      collectedAt: order.collectedAt ?? null,
      receivedAt: order.receivedAt ?? null,
      orderedTestCount: order.orderedTestIds.length,
      specimenCount: order.specimenIds.length,
      receivedSpecimenCount,
      departments: [...deptRefs.values()],
      testSummary: summarizeTests(testNames),
      searchText: searchParts.join(" ").toLowerCase(),
    };
  });

  const sorted = [...rows].sort(compareOrders);

  return {
    rows: sorted,
    collectionSites: [...source.collectionSites]
      .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
      .map((s) => ({ id: s.id, name: s.name })),
    meta: {
      organizationName: organization.name,
      facilityName: facility.name,
      dataContextLabel: "Fictional demonstration data",
    },
  };
}

/**
 * Default ordering:
 *   1. priority — STAT → urgent → routine
 *   2. active (non-terminal) before terminal (completed / cancelled)
 *   3. newest `orderedAt` first (epoch-parsed, not display strings)
 *   4. stable order id (ascending) tie-break
 */
export function compareOrders(a: OrderListRow, b: OrderListRow): number {
  const pr = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
  if (pr !== 0) return pr;

  const at = ORDER_STATUS_METADATA[a.status].terminal ? 1 : 0;
  const bt = ORDER_STATUS_METADATA[b.status].terminal ? 1 : 0;
  if (at !== bt) return at - bt;

  const ao = toEpochMinutes(a.orderedAt);
  const bo = toEpochMinutes(b.orderedAt);
  if (ao !== bo) return bo - ao; // newest first

  return a.orderId < b.orderId ? -1 : a.orderId > b.orderId ? 1 : 0;
}

/** Operational status order for the Status column (documented, not alphabetical). */
export const ORDER_STATUS_SORT_ORDER = Object.keys(
  ORDER_STATUS_METADATA,
) as (keyof typeof ORDER_STATUS_METADATA)[];

export { PRIORITY_RANK, ORDER_PRIORITY_METADATA };
