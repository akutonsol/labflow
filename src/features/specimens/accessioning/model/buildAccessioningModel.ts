/**
 * Pure builder for the accessioning queue model. Deterministic, read-only, no
 * mutation, no wall clock (ordering uses epoch-minute parsing), no clinical
 * logic, no specimen-acceptance inference, no status transitions. A broken
 * required relationship raises a controlled `AccessioningModelError`; an empty
 * source yields an empty (but valid) model.
 *
 * Rejected and completed specimens are **excluded** from the queue — they are
 * not available for an accessioning demonstration. No status is reinterpreted.
 */
import {
  OPERATIONAL_EXCEPTION_METADATA,
  type OrderPriority,
  type SpecimenStatus,
} from "../../../../domain/definitions.js";
import { toEpochMinutes } from "../../../../demo/clock.js";
import {
  AccessioningModelError,
  SPECIMEN_TYPE_LABELS,
  CONTAINER_TYPE_LABELS,
  type AccessioningModel,
  type AccessioningQueueGroup,
  type AccessioningRow,
  type AccessioningSource,
  type AccessioningTestRef,
} from "./types.js";

/** Business priority order (STAT → urgent → routine). */
export const PRIORITY_RANK: Record<OrderPriority, number> = {
  stat: 0,
  urgent: 1,
  routine: 2,
};

/** Queue-group order for the default sort. */
export const QUEUE_GROUP_RANK: Record<AccessioningQueueGroup, number> = {
  ready: 0,
  incoming: 1,
  other: 2,
};

/** Map a stored specimen status to its queue group, or null if excluded. */
function queueGroupFor(status: SpecimenStatus): AccessioningQueueGroup | null {
  if (status === "received") return "ready";
  if (status === "collected") return "incoming";
  if (
    status === "expected" ||
    status === "accessioned" ||
    status === "in-processing"
  )
    return "other";
  return null; // rejected + completed are excluded from the queue
}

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

/** The operational timestamp used to age a specimen for the default order. */
function operationalStamp(row: {
  receivedAt: string | null;
  collectedAt: string | null;
  accessionedAt: string | null;
}): number {
  const stamp = row.receivedAt ?? row.collectedAt ?? row.accessionedAt;
  return stamp ? toEpochMinutes(stamp) : Number.POSITIVE_INFINITY;
}

export function buildAccessioningModel(
  source: AccessioningSource,
): AccessioningModel {
  const { organization, facility } = source;
  if (!organization)
    throw new AccessioningModelError("organization metadata is missing.");
  if (!facility)
    throw new AccessioningModelError("facility metadata is missing.");

  const patientsById = indexById(source.demoPatients);
  const sitesById = indexById(source.collectionSites);
  const facilitiesById = indexById(source.facilities);
  const departmentsById = indexById(source.departments);
  const ordersById = indexById(source.orders);
  const orderedTestsById = indexById(source.orderedTests);
  const testDefsById = indexById(source.testDefinitions);
  const aliquotsById = indexById(source.aliquots);

  const exceptionBySpecimen = new Map<string, string>();
  for (const wi of source.workItems) {
    if (wi.operationalException && !exceptionBySpecimen.has(wi.specimenId))
      exceptionBySpecimen.set(
        wi.specimenId,
        OPERATIONAL_EXCEPTION_METADATA[wi.operationalException].label,
      );
  }

  const req = <T>(value: T | undefined, what: string, id: string): T => {
    if (value === undefined)
      throw new AccessioningModelError(`${what} not found for specimen ${id}.`);
    return value;
  };

  const rows: AccessioningRow[] = [];
  for (const specimen of source.specimens) {
    const queueGroup = queueGroupFor(specimen.status);
    if (queueGroup === null) continue; // exclude rejected + completed

    const order = req(ordersById.get(specimen.orderId), "order", specimen.id);
    const patient = req(
      patientsById.get(specimen.patientId),
      "patient",
      specimen.id,
    );
    const site = req(
      sitesById.get(specimen.collectionSiteId),
      "collection site",
      specimen.id,
    );
    const destinationFacility = req(
      facilitiesById.get(specimen.destinationFacilityId),
      "destination facility",
      specimen.id,
    );
    const department = req(
      departmentsById.get(specimen.departmentId),
      "department",
      specimen.id,
    );

    const orderedTests: AccessioningTestRef[] = [];
    for (const otId of specimen.orderedTestIds) {
      const ot = req(orderedTestsById.get(otId), "ordered test", specimen.id);
      const def = req(
        testDefsById.get(ot.testDefinitionId),
        "test definition",
        specimen.id,
      );
      orderedTests.push({ code: def.code, name: def.name });
    }

    for (const aliquotId of specimen.aliquotIds)
      req(aliquotsById.get(aliquotId), "aliquot", specimen.id);

    const specimenTypeLabel =
      SPECIMEN_TYPE_LABELS[specimen.specimenType] ?? specimen.specimenType;
    const containerTypeLabel =
      CONTAINER_TYPE_LABELS[specimen.containerType] ?? specimen.containerType;

    const searchText = [
      specimen.accessionNumber,
      specimen.id,
      order.orderNumber,
      patient.displayName,
      patient.id,
      specimenTypeLabel,
      specimen.specimenType,
      containerTypeLabel,
      department.name,
      department.code,
      site.name,
      site.code,
      ...orderedTests.map((t) => t.name),
      ...orderedTests.map((t) => t.code),
    ]
      .join(" ")
      .toLowerCase();

    rows.push({
      specimenId: specimen.id,
      accessionNumber: specimen.accessionNumber,
      orderId: order.id,
      orderNumber: order.orderNumber,
      priority: order.priority,
      demoPatientId: patient.id,
      patientDisplayName: patient.displayName,
      specimenType: specimen.specimenType,
      specimenTypeLabel,
      containerType: specimen.containerType,
      containerTypeLabel,
      status: specimen.status,
      integrity: specimen.integrity,
      collectionSiteId: site.id,
      collectionSiteName: site.name,
      collectionSiteCode: site.code,
      destinationFacilityId: destinationFacility.id,
      destinationFacilityName: destinationFacility.name,
      destinationFacilityCode: destinationFacility.code,
      departmentId: department.id,
      departmentName: department.name,
      departmentCode: department.code,
      collectedAt: specimen.collectedAt ?? null,
      receivedAt: specimen.receivedAt ?? null,
      accessionedAt: specimen.accessionedAt ?? null,
      orderedTests,
      orderedTestCount: specimen.orderedTestIds.length,
      testSummary: summarizeTests(orderedTests.map((t) => t.name)),
      aliquotCount: specimen.aliquotIds.length,
      operationalException: exceptionBySpecimen.get(specimen.id) ?? null,
      queueGroup,
      eligible: queueGroup === "ready",
      searchText,
    });
  }

  // Default order: queue group → priority → oldest operational time → id.
  rows.sort((a, b) => {
    const g = QUEUE_GROUP_RANK[a.queueGroup] - QUEUE_GROUP_RANK[b.queueGroup];
    if (g !== 0) return g;
    const p = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (p !== 0) return p;
    const t = operationalStamp(a) - operationalStamp(b);
    if (t !== 0) return t;
    return a.specimenId < b.specimenId
      ? -1
      : a.specimenId > b.specimenId
        ? 1
        : 0;
  });

  const departments = [...source.departments]
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    .map((d) => ({ id: d.id, name: d.name, code: d.code }));

  const groups = {
    ready: rows.filter((r) => r.queueGroup === "ready").length,
    incoming: rows.filter((r) => r.queueGroup === "incoming").length,
    other: rows.filter((r) => r.queueGroup === "other").length,
    total: rows.length,
  };

  return {
    rows,
    departments,
    groups,
    meta: {
      organizationName: organization.name,
      facilityName: facility.name,
      dataContextLabel: "Fictional demonstration data",
      timezone: "America/Chicago",
    },
  };
}
