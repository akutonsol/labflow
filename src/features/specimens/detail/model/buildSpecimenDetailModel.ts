/**
 * Pure builder + lookup for the specimen detail model. Deterministic, read-only,
 * no mutation, no wall clock, no clinical logic, no interpretation. An unknown
 * specimen id returns a `{ kind: "not-found" }` lookup (never a fabricated
 * specimen); a **broken required relationship** of an existing specimen throws a
 * controlled `SpecimenDetailModelError`. Optional relationships (aliquots, work
 * items, results, equipment) are handled explicitly and may be empty.
 */
import { OPERATIONAL_EXCEPTION_METADATA } from "../../../../domain/definitions.js";
import { deriveSpecimenActivity } from "./activity.js";
import {
  SpecimenDetailModelError,
  SPECIMEN_TYPE_LABELS,
  CONTAINER_TYPE_LABELS,
  type SpecimenAliquotRow,
  type SpecimenDetailLookup,
  type SpecimenDetailModel,
  type SpecimenDetailSource,
  type SpecimenTestRow,
} from "./types.js";

function indexById<T extends { readonly id: string }>(
  items: readonly T[],
): ReadonlyMap<string, T> {
  const map = new Map<string, T>();
  for (const item of items) map.set(item.id, item);
  return map;
}

/**
 * Resolve a specimen detail model by id. Returns a discriminated lookup so the
 * page can render a safe not-found state; throws only on a broken required
 * relationship of an existing specimen.
 */
export function buildSpecimenDetailLookup(
  source: SpecimenDetailSource,
  specimenId: string,
): SpecimenDetailLookup {
  const { organization, facility } = source;
  if (!organization)
    throw new SpecimenDetailModelError("organization metadata is missing.");
  if (!facility)
    throw new SpecimenDetailModelError("facility metadata is missing.");

  const specimen = source.specimens.find((s) => s.id === specimenId);
  if (!specimen) return { kind: "not-found", specimenId };

  const req = <T>(value: T | undefined, what: string): T => {
    if (value === undefined)
      throw new SpecimenDetailModelError(
        `${what} not found for specimen ${specimen.id}.`,
      );
    return value;
  };

  const patientsById = indexById(source.demoPatients);
  const sitesById = indexById(source.collectionSites);
  const facilitiesById = indexById(source.facilities);
  const departmentsById = indexById(source.departments);
  const ordersById = indexById(source.orders);
  const orderedTestsById = indexById(source.orderedTests);
  const testDefsById = indexById(source.testDefinitions);
  const aliquotsById = indexById(source.aliquots);
  const workItemsById = indexById(source.workItems);
  const resultsById = indexById(source.results);
  const equipmentById = indexById(source.equipment);
  const clientsById = indexById(source.clients);
  const providersById = indexById(source.referringProviders);

  const order = req(ordersById.get(specimen.orderId), "order");
  const patient = req(patientsById.get(specimen.patientId), "patient");
  const site = req(sitesById.get(specimen.collectionSiteId), "collection site");
  const destinationFacility = req(
    facilitiesById.get(specimen.destinationFacilityId),
    "destination facility",
  );
  const department = req(
    departmentsById.get(specimen.departmentId),
    "department",
  );
  const client = clientsById.get(order.clientId);
  const provider = providersById.get(order.referringProviderId);

  // Work items + results that belong to this specimen (optional, may be empty).
  const workItems = source.workItems.filter(
    (w) => w.specimenId === specimen.id,
  );
  const workItemIds = new Set(workItems.map((w) => w.id));
  const results = source.results.filter((r) => workItemIds.has(r.workItemId));

  // Test/label maps for the activity descriptions (code · name).
  const dep = (id: string) => req(departmentsById.get(id), "department").name;
  const testLabelByWorkItem = new Map<string, string>();
  const testLabelByResult = new Map<string, string>();
  const labelForTestDef = (id: string) => {
    const def = testDefsById.get(id);
    return def ? `${def.code} · ${def.name}` : undefined;
  };
  for (const w of workItems) {
    const ot = orderedTestsById.get(w.orderedTestId);
    const label = ot ? labelForTestDef(ot.testDefinitionId) : undefined;
    if (label) testLabelByWorkItem.set(w.id, label);
  }
  for (const r of results) {
    const label = labelForTestDef(r.testDefinitionId);
    if (label) testLabelByResult.set(r.id, label);
  }

  // Ordered tests on this specimen → resolved rows (no result values).
  const tests: SpecimenTestRow[] = specimen.orderedTestIds.map((otId) => {
    const ot = req(orderedTestsById.get(otId), "ordered test");
    const def = req(testDefsById.get(ot.testDefinitionId), "test definition");
    const workItem = ot.workItemId
      ? req(workItemsById.get(ot.workItemId), "work item")
      : null;
    const result = ot.resultId
      ? req(resultsById.get(ot.resultId), "result")
      : null;
    const equipment =
      workItem && workItem.equipmentId
        ? req(equipmentById.get(workItem.equipmentId), "equipment")
        : null;
    return {
      orderedTestId: ot.id,
      code: def.code,
      name: def.name,
      departmentName: dep(def.departmentId),
      orderedTestStatus: ot.status,
      workItemStatus: workItem ? workItem.status : null,
      equipmentName: equipment ? equipment.name : null,
      operationalException:
        workItem && workItem.operationalException
          ? OPERATIONAL_EXCEPTION_METADATA[workItem.operationalException].label
          : null,
      startedAt: workItem?.startedAt ?? null,
      completedAt: workItem?.completedAt ?? null,
      hasResult: result !== null,
      resultStatus: result ? result.status : null,
    };
  });

  // Aliquots stored on this specimen (optional).
  const aliquots: SpecimenAliquotRow[] = specimen.aliquotIds.map((aId) => {
    const a = req(aliquotsById.get(aId), "aliquot");
    return {
      aliquotId: a.id,
      label: a.label,
      status: a.status,
      departmentName: dep(a.departmentId),
      createdAt: a.createdAt ?? null,
      storageLocation: a.storageLocation ?? null,
      orderedTestCount: a.orderedTestIds.length,
    };
  });

  const activity = deriveSpecimenActivity({
    specimen,
    aliquots: specimen.aliquotIds
      .map((id) => aliquotsById.get(id))
      .filter((a): a is NonNullable<typeof a> => a !== undefined),
    workItems,
    results,
    testLabelByWorkItem,
    testLabelByResult,
  });

  const model: SpecimenDetailModel = {
    identity: {
      specimenId: specimen.id,
      accessionNumber: specimen.accessionNumber,
      specimenType: specimen.specimenType,
      specimenTypeLabel:
        SPECIMEN_TYPE_LABELS[specimen.specimenType] ?? specimen.specimenType,
      containerType: specimen.containerType,
      containerTypeLabel:
        CONTAINER_TYPE_LABELS[specimen.containerType] ?? specimen.containerType,
      status: specimen.status,
      integrity: specimen.integrity,
      priority: order.priority,
    },
    rejectionReason: specimen.rejectionReason ?? null,
    operationalException:
      workItems.find((w) => w.operationalException)?.operationalException !==
      undefined
        ? OPERATIONAL_EXCEPTION_METADATA[
            workItems.find((w) => w.operationalException)!.operationalException!
          ].label
        : null,
    order: {
      orderId: order.id,
      orderNumber: order.orderNumber,
      priority: order.priority,
      demoPatientId: patient.id,
      patientDisplayName: patient.displayName,
      clientName: client?.organizationName ?? "—",
      providerDisplayName: provider?.displayName ?? "—",
    },
    collection: {
      collectionSiteName: site.name,
      collectionSiteCode: site.code,
      collectedAt: specimen.collectedAt ?? null,
      receivedAt: specimen.receivedAt ?? null,
    },
    routing: {
      destinationFacilityName: destinationFacility.name,
      destinationFacilityCode: destinationFacility.code,
      departmentName: department.name,
      departmentCode: department.code,
      accessionedAt: specimen.accessionedAt ?? null,
      completedAt: specimen.completedAt ?? null,
      aliquotCount: specimen.aliquotIds.length,
      orderedTestCount: specimen.orderedTestIds.length,
      workItemCount: workItems.length,
    },
    tests,
    aliquots,
    activity,
    meta: {
      organizationName: organization.name,
      facilityName: facility.name,
      dataContextLabel: "Fictional demonstration data",
      timezone: "America/Chicago",
    },
  };

  return { kind: "found", model };
}
