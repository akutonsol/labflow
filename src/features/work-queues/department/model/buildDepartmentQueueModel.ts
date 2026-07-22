/**
 * Pure builder + lookup for the department work queue. It **reuses** the shared
 * `buildWorkQueueModel` (never rewriting a `WorkQueueRow`) and scopes the rows to
 * one department. An unknown department id returns a deliberate `not-found`
 * lookup; a broken **required** relationship (organization/facility) throws
 * `DepartmentQueueModelError`. Deterministic; read-only; no wall clock, no
 * clinical logic, no capacity/SLA/staffing calculation.
 */
import {
  buildWorkQueueModel,
  type WorkQueueRow,
  type WorkQueueSource,
} from "../../shared/model/index.js";
import {
  DepartmentQueueModelError,
  type DepartmentEquipmentRef,
  type DepartmentQueueLookup,
  type DepartmentQueueSummary,
} from "./types.js";

export function buildDepartmentQueueLookup(
  source: WorkQueueSource,
  departmentId: string,
): DepartmentQueueLookup {
  const { organization } = source;
  if (!organization)
    throw new DepartmentQueueModelError("organization metadata is missing.");

  const department = source.departments.find((d) => d.id === departmentId);
  if (!department) return { kind: "not-found", departmentId };

  const facility = source.facilities.find(
    (f) => f.id === department.facilityId,
  );
  if (!facility)
    throw new DepartmentQueueModelError(
      `facility not found for department ${department.id}.`,
    );

  // Reuse the shared row projection (validates every row relationship) and scope.
  const full = buildWorkQueueModel(source);
  const rows: readonly WorkQueueRow[] = full.rows.filter(
    (r) => r.departmentId === department.id,
  );

  // Department context — stored/counted facts only (no utilization/capacity).
  const testIds = new Set(rows.map((r) => r.testDefinitionId));
  const equipmentById = new Map<string, DepartmentEquipmentRef>();
  for (const r of rows)
    if (r.equipmentId && r.equipmentName && r.equipmentStatus)
      equipmentById.set(r.equipmentId, {
        id: r.equipmentId,
        name: r.equipmentName,
        status: r.equipmentStatus,
      });
  const equipment = [...equipmentById.values()].sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );

  return {
    kind: "found",
    model: {
      departmentId: department.id,
      departmentName: department.name,
      departmentCode: department.code,
      facilityName: facility.name,
      rows,
      context: {
        facilityName: facility.name,
        departmentCode: department.code,
        representedTestCount: testIds.size,
        equipment,
        unassignedEquipmentCount: rows.filter((r) => r.equipmentId === null)
          .length,
      },
      meta: {
        organizationName: organization.name,
        dataContextLabel: "Fictional demonstration data",
        timezone: "America/Chicago",
      },
    },
  };
}

/**
 * Department summary from stored department-scoped work items. Lifecycle buckets
 * (activeWork/awaitingReview/blocked/completed) sum to the total; `exception` is
 * an overlapping subset. No performance/lateness/productivity/capacity metric.
 */
export function summarizeDepartmentQueue(
  rows: readonly WorkQueueRow[],
  filteredCount: number,
  isFiltered: boolean,
): DepartmentQueueSummary {
  const count = (pred: (r: WorkQueueRow) => boolean) =>
    rows.filter(pred).length;
  return {
    total: rows.length,
    filtered: filteredCount,
    isFiltered,
    activeWork: count(
      (r) =>
        r.workItemStatus === "queued" ||
        r.workItemStatus === "assigned" ||
        r.workItemStatus === "in-progress",
    ),
    awaitingReview: count((r) => r.workItemStatus === "awaiting-review"),
    blocked: count((r) => r.workItemStatus === "blocked"),
    completed: count((r) => r.workItemStatus === "completed"),
    exception: count((r) => r.operationalException !== null),
  };
}
