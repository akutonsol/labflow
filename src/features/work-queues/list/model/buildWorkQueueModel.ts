/**
 * Pure builder for the unified work queue model. Deterministic, read-only, no
 * mutation, no wall clock (ordering uses epoch-minute parsing), no clinical
 * logic, no SLA/turnaround/urgency calculation, no status transitions. A broken
 * required relationship raises a controlled `WorkQueueModelError`; an empty
 * source yields an empty (but valid) model.
 */
import {
  WORK_ITEM_STATUS_VALUES,
  OPERATIONAL_EXCEPTION_VALUES,
  OPERATIONAL_EXCEPTION_METADATA,
  type OrderPriority,
  type WorkItemStatus,
  type OperationalException,
} from "../../../../domain/definitions.js";
import { toEpochMinutes } from "../../../../demo/clock.js";
import {
  WorkQueueModelError,
  SPECIMEN_TYPE_LABELS,
  type WorkQueueModel,
  type WorkQueueRow,
  type WorkQueueSource,
} from "./types.js";

/** Business priority order (STAT → urgent → routine). */
export const PRIORITY_RANK: Record<OrderPriority, number> = {
  stat: 0,
  urgent: 1,
  routine: 2,
};

/**
 * Active-status **attention** order for the default sort — items needing
 * hands-on attention first: blocked (stalled) → awaiting review → not-yet-started
 * (queued, assigned) → in progress → completed (terminal, always last). A
 * demonstration presentation order, not clinical prioritization.
 */
export const WORK_STATUS_ATTENTION_RANK: Record<WorkItemStatus, number> = {
  blocked: 0,
  "awaiting-review": 1,
  queued: 2,
  assigned: 3,
  "in-progress": 4,
  completed: 5,
};

/** Documented lifecycle order for the Work-status column sort. */
export const WORK_STATUS_SORT_ORDER: readonly WorkItemStatus[] =
  WORK_ITEM_STATUS_VALUES;

/** Deterministic canonical order for the Exception column sort. */
export const EXCEPTION_SORT_ORDER: readonly OperationalException[] =
  OPERATIONAL_EXCEPTION_VALUES;

function indexById<T extends { readonly id: string }>(
  items: readonly T[],
): ReadonlyMap<string, T> {
  const map = new Map<string, T>();
  for (const item of items) map.set(item.id, item);
  return map;
}

/** The stored timestamp used to age a work item for the default order. */
function operationalStamp(row: {
  startedAt: string | null;
  queuedAt: string | null;
  completedAt: string | null;
}): number {
  const stamp = row.startedAt ?? row.queuedAt ?? row.completedAt;
  return stamp ? toEpochMinutes(stamp) : Number.POSITIVE_INFINITY;
}

export function buildWorkQueueModel(source: WorkQueueSource): WorkQueueModel {
  const { organization, facility } = source;
  if (!organization)
    throw new WorkQueueModelError("organization metadata is missing.");
  if (!facility) throw new WorkQueueModelError("facility metadata is missing.");

  const departmentsById = indexById(source.departments);
  const orderedTestsById = indexById(source.orderedTests);
  const testDefsById = indexById(source.testDefinitions);
  const specimensById = indexById(source.specimens);
  const ordersById = indexById(source.orders);
  const patientsById = indexById(source.demoPatients);
  const facilitiesById = indexById(source.facilities);
  const equipmentById = indexById(source.equipment);
  const resultsByWorkItem = new Map(
    source.results.map((r) => [r.workItemId, r] as const),
  );

  const req = <T>(value: T | undefined, what: string, id: string): T => {
    if (value === undefined)
      throw new WorkQueueModelError(`${what} not found for work item ${id}.`);
    return value;
  };

  const rows: WorkQueueRow[] = source.workItems.map((wi) => {
    const ot = req(
      orderedTestsById.get(wi.orderedTestId),
      "ordered test",
      wi.id,
    );
    const def = req(
      testDefsById.get(ot.testDefinitionId),
      "test definition",
      wi.id,
    );
    const specimen = req(specimensById.get(wi.specimenId), "specimen", wi.id);
    const order = req(ordersById.get(specimen.orderId), "order", wi.id);
    const patient = req(patientsById.get(specimen.patientId), "patient", wi.id);
    const department = req(
      departmentsById.get(wi.departmentId),
      "department",
      wi.id,
    );
    const destinationFacility = req(
      facilitiesById.get(specimen.destinationFacilityId),
      "destination facility",
      wi.id,
    );

    // Optional relationships.
    const equipment = wi.equipmentId
      ? req(equipmentById.get(wi.equipmentId), "equipment", wi.id)
      : null;
    const result = resultsByWorkItem.get(wi.id) ?? null;

    const specimenTypeLabel =
      SPECIMEN_TYPE_LABELS[specimen.specimenType] ?? specimen.specimenType;
    const exceptionLabel = wi.operationalException
      ? OPERATIONAL_EXCEPTION_METADATA[wi.operationalException].label
      : null;

    const searchText = [
      wi.id,
      specimen.accessionNumber,
      specimen.id,
      order.orderNumber,
      patient.displayName,
      patient.id,
      def.name,
      def.code,
      department.name,
      department.code,
      equipment?.name ?? "",
      equipment?.id ?? "",
      exceptionLabel ?? "",
      specimenTypeLabel,
    ]
      .join(" ")
      .toLowerCase();

    return {
      workItemId: wi.id,
      workItemStatus: wi.status,
      queuedAt: wi.queuedAt ?? null,
      startedAt: wi.startedAt ?? null,
      completedAt: wi.completedAt ?? null,
      operationalException: wi.operationalException ?? null,
      operationalExceptionLabel: exceptionLabel,
      orderedTestId: ot.id,
      orderedTestStatus: ot.status,
      testDefinitionId: def.id,
      testCode: def.code,
      testName: def.name,
      specimenId: specimen.id,
      accessionNumber: specimen.accessionNumber,
      specimenType: specimen.specimenType,
      specimenTypeLabel,
      specimenStatus: specimen.status,
      integrity: specimen.integrity,
      orderId: order.id,
      orderNumber: order.orderNumber,
      priority: order.priority,
      demoPatientId: patient.id,
      patientDisplayName: patient.displayName,
      destinationFacilityName: destinationFacility.name,
      departmentId: department.id,
      departmentName: department.name,
      departmentCode: department.code,
      equipmentId: equipment?.id ?? null,
      equipmentName: equipment?.name ?? null,
      equipmentStatus: equipment?.status ?? null,
      hasResult: result !== null,
      resultStatus: result ? result.status : null,
      searchText,
    };
  });

  /*
   * Default operational order (a demonstration presentation order, NOT clinical
   * prioritization): stored exception present → priority (STAT→urgent→routine) →
   * active-status attention rank → oldest operational timestamp → stable id.
   * Urgency derives ONLY from the stored order priority + stored exception flag.
   */
  const ordered = [...rows].sort((a, b) => {
    const exc =
      (a.operationalException ? 0 : 1) - (b.operationalException ? 0 : 1);
    if (exc !== 0) return exc;
    const pr = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (pr !== 0) return pr;
    const st =
      WORK_STATUS_ATTENTION_RANK[a.workItemStatus] -
      WORK_STATUS_ATTENTION_RANK[b.workItemStatus];
    if (st !== 0) return st;
    const ts = operationalStamp(a) - operationalStamp(b);
    if (ts !== 0) return ts;
    return a.workItemId < b.workItemId
      ? -1
      : a.workItemId > b.workItemId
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
