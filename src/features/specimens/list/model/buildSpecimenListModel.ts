/**
 * Pure builder for the specimen list model. Deterministic, no mutation, no wall
 * clock (date ordering uses epoch-minute parsing, never display strings), no
 * clinical logic, no specimen-acceptance inference, no workflow transitions. A
 * broken required relationship raises a controlled `SpecimenListModelError`; an
 * empty source yields an empty (but valid) model.
 */
import {
  SPECIMEN_STATUS_VALUES,
  SPECIMEN_INTEGRITY_VALUES,
  ORDER_PRIORITY_VALUES,
  OPERATIONAL_EXCEPTION_METADATA,
  type OrderPriority,
  type SpecimenStatus,
} from "../../../../domain/definitions.js";
import { toEpochMinutes } from "../../../../demo/clock.js";
import {
  SpecimenListModelError,
  SPECIMEN_TYPE_LABELS,
  CONTAINER_TYPE_LABELS,
  type SpecimenListModel,
  type SpecimenListRow,
  type SpecimenListSource,
} from "./types.js";

/** Business priority order for the default sort and the Priority column. */
export const PRIORITY_RANK: Record<OrderPriority, number> = {
  stat: 0,
  urgent: 1,
  routine: 2,
};

/**
 * Default-order attention rank — a **demonstration presentation order, not a
 * clinical rule**: specimens needing hands-on lab attention first (received,
 * then rejected), then in-flight (collected/expected), then already in the lab
 * (accessioned/in-processing), then completed.
 */
export const SPECIMEN_STATUS_ATTENTION_RANK: Record<SpecimenStatus, number> = {
  received: 0,
  rejected: 1,
  collected: 2,
  expected: 3,
  accessioned: 4,
  "in-processing": 5,
  completed: 6,
};

/** Documented lifecycle order for the Status column sort. */
export const SPECIMEN_STATUS_SORT_ORDER: readonly SpecimenStatus[] =
  SPECIMEN_STATUS_VALUES;

/** Documented integrity order for the Integrity column sort. */
export const SPECIMEN_INTEGRITY_SORT_ORDER: readonly string[] =
  SPECIMEN_INTEGRITY_VALUES;

const PRIORITY_SET = new Set<string>(ORDER_PRIORITY_VALUES);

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

export function buildSpecimenListModel(
  source: SpecimenListSource,
): SpecimenListModel {
  const { organization, facility } = source;
  if (!organization)
    throw new SpecimenListModelError("organization metadata is missing.");
  if (!facility)
    throw new SpecimenListModelError("facility metadata is missing.");

  const patientsById = indexById(source.demoPatients);
  const sitesById = indexById(source.collectionSites);
  const facilitiesById = indexById(source.facilities);
  const departmentsById = indexById(source.departments);
  const ordersById = indexById(source.orders);
  const orderedTestsById = indexById(source.orderedTests);
  const testDefsById = indexById(source.testDefinitions);
  const aliquotsById = indexById(source.aliquots);

  // Stored operational exceptions per specimen (read straight from work items).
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
      throw new SpecimenListModelError(`${what} not found for specimen ${id}.`);
    return value;
  };

  const rows: SpecimenListRow[] = source.specimens.map((specimen) => {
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

    const testNames: string[] = [];
    const testCodes: string[] = [];
    for (const otId of specimen.orderedTestIds) {
      const ot = req(orderedTestsById.get(otId), "ordered test", specimen.id);
      const def = req(
        testDefsById.get(ot.testDefinitionId),
        "test definition",
        specimen.id,
      );
      testNames.push(def.name);
      testCodes.push(def.code);
    }

    // Validate every aliquot relationship resolves (count from the specimen).
    for (const aliquotId of specimen.aliquotIds)
      req(aliquotsById.get(aliquotId), "aliquot", specimen.id);

    const specimenTypeLabel =
      SPECIMEN_TYPE_LABELS[specimen.specimenType] ?? specimen.specimenType;
    const containerTypeLabel =
      CONTAINER_TYPE_LABELS[specimen.containerType] ?? specimen.containerType;
    const operationalException = exceptionBySpecimen.get(specimen.id) ?? null;

    const searchText = [
      specimen.accessionNumber,
      specimen.id,
      order.orderNumber,
      patient.displayName,
      patient.id,
      specimenTypeLabel,
      specimen.specimenType,
      containerTypeLabel,
      specimen.containerType,
      department.name,
      department.code,
      site.name,
      site.code,
      ...testNames,
      ...testCodes,
    ]
      .join(" ")
      .toLowerCase();

    return {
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
      rejectionReason: specimen.rejectionReason ?? null,
      collectedAt: specimen.collectedAt ?? null,
      receivedAt: specimen.receivedAt ?? null,
      accessionedAt: specimen.accessionedAt ?? null,
      completedAt: specimen.completedAt ?? null,
      collectionSiteId: site.id,
      collectionSiteName: site.name,
      collectionSiteCode: site.code,
      destinationFacilityId: destinationFacility.id,
      destinationFacilityName: destinationFacility.name,
      destinationFacilityCode: destinationFacility.code,
      departmentId: department.id,
      departmentName: department.name,
      departmentCode: department.code,
      orderedTestCount: specimen.orderedTestIds.length,
      testSummary: summarizeTests(testNames),
      aliquotCount: specimen.aliquotIds.length,
      operationalException,
      searchText,
    };
  });

  // Default order: priority → status attention → oldest operational time → id.
  const ordered = [...rows].sort((a, b) => {
    const pr = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (pr !== 0) return pr;
    const st =
      SPECIMEN_STATUS_ATTENTION_RANK[a.status] -
      SPECIMEN_STATUS_ATTENTION_RANK[b.status];
    if (st !== 0) return st;
    const ts = operationalStamp(a) - operationalStamp(b);
    if (ts !== 0) return ts;
    return a.specimenId < b.specimenId
      ? -1
      : a.specimenId > b.specimenId
        ? 1
        : 0;
  });

  const departments = [...source.departments]
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    .map((d) => ({ id: d.id, name: d.name }));

  return {
    rows: ordered,
    departments,
    meta: {
      organizationName: organization.name,
      facilityName: facility.name,
      dataContextLabel: "Fictional demonstration data",
      timezone: "America/Chicago",
    },
  };
}

export { PRIORITY_SET };
