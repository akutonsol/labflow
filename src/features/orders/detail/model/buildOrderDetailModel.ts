/**
 * Pure builder for the order-detail model. Deterministic, ID-relationships only,
 * no mutation, no wall clock, no clinical derivation, no status transitions.
 *
 * Lookup outcomes:
 *   - order not in the source        → { kind: "not-found" }
 *   - order present, relations resolve → { kind: "found", model }
 *   - order present, a REQUIRED relation broken → throws OrderDetailModelError
 */
import { ORDER_DETAIL_TABS, OrderDetailModelError } from "./types.js";
import type {
  OrderDetailLookup,
  OrderDetailSource,
  OrderTestRow,
  OrderSpecimenRow,
} from "./types.js";
import { deriveOrderActivity } from "./activity.js";

function indexById<T extends { readonly id: string }>(
  items: readonly T[],
): ReadonlyMap<string, T> {
  const map = new Map<string, T>();
  for (const item of items) map.set(item.id, item);
  return map;
}

export function buildOrderDetailModel(
  source: OrderDetailSource,
  orderId: string,
): OrderDetailLookup {
  const order = source.orders.find((o) => o.id === orderId);
  if (!order) return { kind: "not-found", orderId };

  const { organization, facility } = source;
  if (!organization)
    throw new OrderDetailModelError("organization metadata is missing.");
  if (!facility)
    throw new OrderDetailModelError("facility metadata is missing.");

  const patientsById = indexById(source.demoPatients);
  const clientsById = indexById(source.clients);
  const providersById = indexById(source.referringProviders);
  const sitesById = indexById(source.collectionSites);
  const staffById = indexById(source.staffUsers);
  const departmentsById = indexById(source.departments);
  const orderedTestsById = indexById(source.orderedTests);
  const testDefsById = indexById(source.testDefinitions);
  const specimensById = indexById(source.specimens);
  const workItemsById = indexById(source.workItems);
  const resultsById = indexById(source.results);

  const req = <T>(value: T | undefined, what: string): T => {
    if (value === undefined)
      throw new OrderDetailModelError(
        `${what} not found for order ${orderId}.`,
      );
    return value;
  };

  const patient = req(patientsById.get(order.patientId), "patient");
  const client = req(clientsById.get(order.clientId), "client");
  const provider = req(
    providersById.get(order.referringProviderId),
    "referring provider",
  );
  const site = req(sitesById.get(order.collectionSiteId), "collection site");
  if (order.destinationFacilityId !== facility.id)
    throw new OrderDetailModelError(
      `destination facility ${order.destinationFacilityId} not found for order ${orderId}.`,
    );
  const creator = staffById.get(order.createdById); // display nicety, optional

  const dept = (id: string) => req(departmentsById.get(id), "department");

  const tests: OrderTestRow[] = order.orderedTestIds.map((otId) => {
    const ot = req(orderedTestsById.get(otId), "ordered test");
    const def = req(testDefsById.get(ot.testDefinitionId), "test definition");
    const d = dept(def.departmentId);
    const specimen = ot.specimenId
      ? specimensById.get(ot.specimenId)
      : undefined;
    const workItem = ot.workItemId
      ? workItemsById.get(ot.workItemId)
      : undefined;
    const result = ot.resultId ? resultsById.get(ot.resultId) : undefined;
    return {
      orderedTestId: ot.id,
      testDefinitionId: def.id,
      code: def.code,
      name: def.name,
      shortName: def.shortName,
      departmentId: d.id,
      departmentCode: d.code,
      departmentName: d.name,
      priority: ot.priority,
      status: ot.status,
      specimenId: specimen?.id ?? null,
      accessionNumber: specimen?.accessionNumber ?? null,
      workItemId: workItem?.id ?? null,
      workItemStatus: workItem?.status ?? null,
      targetCompletionAt: ot.targetCompletionAt ?? null,
      resultId: result?.id ?? null,
      resultStatus: result?.status ?? null,
      resultInterpretation: result?.interpretation ?? null,
    };
  });

  const specimens: OrderSpecimenRow[] = order.specimenIds.map((sid) => {
    const s = req(specimensById.get(sid), "specimen");
    const d = dept(s.departmentId);
    return {
      specimenId: s.id,
      accessionNumber: s.accessionNumber,
      specimenType: s.specimenType,
      containerType: s.containerType,
      departmentId: d.id,
      departmentCode: d.code,
      departmentName: d.name,
      status: s.status,
      integrity: s.integrity,
      collectedAt: s.collectedAt ?? null,
      receivedAt: s.receivedAt ?? null,
      accessionedAt: s.accessionedAt ?? null,
      completedAt: s.completedAt ?? null,
      rejectionReason: s.rejectionReason ?? null,
      aliquotCount: s.aliquotIds.length,
      orderedTestCount: s.orderedTestIds.length,
    };
  });

  const orderTestIds = new Set(order.orderedTestIds);
  const orderSpecimens = order.specimenIds
    .map((id) => specimensById.get(id))
    .filter((s): s is NonNullable<typeof s> => s !== undefined);
  const orderWorkItems = source.workItems.filter((w) =>
    orderTestIds.has(w.orderedTestId),
  );
  const orderResults = source.results.filter((r) =>
    orderTestIds.has(r.orderedTestId),
  );

  const activity = deriveOrderActivity({
    order,
    specimens: orderSpecimens,
    workItems: orderWorkItems,
    results: orderResults,
  });

  return {
    kind: "found",
    model: {
      meta: {
        organizationName: organization.name,
        facilityName: facility.name,
        dataContextLabel: "Fictional demonstration data",
        timezone: "America/Chicago",
        tabs: ORDER_DETAIL_TABS,
      },
      identity: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        priority: order.priority,
        status: order.status,
        orderedAt: order.orderedAt,
        collectedAt: order.collectedAt ?? null,
        receivedAt: order.receivedAt ?? null,
        createdByName: creator?.displayName ?? null,
        clinicalNote: order.clinicalNote ?? null,
        orderedTestCount: order.orderedTestIds.length,
        specimenCount: order.specimenIds.length,
      },
      patient: {
        id: patient.id,
        displayName: patient.displayName,
        dateOfBirth: patient.dateOfBirth,
        administrativeSex: patient.administrativeSex,
      },
      clientProvider: {
        clientId: client.id,
        clientCode: client.code,
        clientName: client.organizationName,
        clientType: client.type,
        providerId: provider.id,
        providerDisplayName: provider.displayName,
        providerCredentials: provider.credentials ?? null,
        providerSpecialty: provider.specialty ?? null,
        collectionSiteName: site.name,
        collectionSiteCode: site.code,
        destinationFacilityName: facility.name,
        destinationFacilityCode: facility.code,
      },
      tests,
      specimens,
      activity,
    },
  };
}
