/**
 * Pure builder for the QC Runs Registry model. Deterministic, read-only, no
 * mutation, no wall clock, no clinical logic. **Status is copied from storage —
 * never calculated** (no Westgard rules, no mean/SD/control-limit computation, no
 * pass/fail evaluation); attention membership is decided ONLY by the stored
 * status. `observedValue`/`targetDisplay` are copied verbatim (target never parsed
 * into bounds). Lot expiry + lot/equipment statuses are stored values, never
 * compared to the current time. A missing required relationship (equipment,
 * control lot, department, facility, organization) raises a controlled
 * `QualityControlRunsModelError`; the optional test definition and the optional
 * reviewer stay optional. An empty source yields a valid empty model.
 */
import {
  QUALITY_CONTROL_STATUS_METADATA,
  INVENTORY_STATUS_METADATA,
  EQUIPMENT_STATUS_METADATA,
} from "../../../../domain/definitions.js";
import type { StaffRole } from "../../../../domain/index.js";
import { toEpochMinutes } from "../../../../demo/clock.js";
import { isAttentionStatus } from "../../shared/index.js";
import {
  QualityControlRunsModelError,
  type QcRunListRow,
  type QualityControlRunsModel,
  type QualityControlRunsSource,
} from "./types.js";

/** Buyer-readable labels for the stored staff roles this registry may surface. */
const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  "laboratory-director": "Laboratory director",
  "section-supervisor": "Section supervisor",
  "medical-laboratory-scientist": "Medical laboratory scientist",
  "accessioning-technician": "Accessioning technician",
  "quality-manager": "Quality manager",
  "inventory-coordinator": "Inventory coordinator",
  administrator: "Administrator",
};

function indexById<T extends { readonly id: string }>(
  items: readonly T[],
): ReadonlyMap<string, T> {
  const map = new Map<string, T>();
  for (const item of items) map.set(item.id, item);
  return map;
}

/** The stored timestamp used to order a run (most recent stored stage). */
function runStamp(row: {
  completedAt: string | null;
  startedAt: string | null;
  scheduledAt: string;
}): string {
  return row.completedAt ?? row.startedAt ?? row.scheduledAt;
}

export function buildQualityControlRunsModel(
  source: QualityControlRunsSource,
): QualityControlRunsModel {
  const { organization, facility } = source;
  if (!organization)
    throw new QualityControlRunsModelError("organization metadata is missing.");
  if (!facility)
    throw new QualityControlRunsModelError("facility metadata is missing.");

  const departmentsById = indexById(source.departments);
  const equipmentById = indexById(source.equipment);
  const lotsById = indexById(source.controlLots);
  const testDefsById = indexById(source.testDefinitions);
  const staffById = indexById(source.staffUsers);

  const req = <T>(value: T | undefined, what: string, id: string): T => {
    if (value === undefined)
      throw new QualityControlRunsModelError(
        `${what} not found for QC run ${id}.`,
      );
    return value;
  };

  const rows: QcRunListRow[] = source.qualityControlRuns.map((run) => {
    const department = req(
      departmentsById.get(run.departmentId),
      "department",
      run.id,
    );
    const equipment = req(
      equipmentById.get(run.equipmentId),
      "equipment",
      run.id,
    );
    const lot = req(lotsById.get(run.controlLotId), "control lot", run.id);
    // Test definition is OPTIONAL on a QC run.
    const testDef = run.testDefinitionId
      ? req(testDefsById.get(run.testDefinitionId), "test definition", run.id)
      : null;
    // Reviewer is OPTIONAL. Only project a staff actor when a stored
    // `reviewedById` resolves — never infer an actor from `reviewedAt`.
    const reviewer = run.reviewedById
      ? (staffById.get(run.reviewedById) ?? null)
      : null;

    const statusMeta = QUALITY_CONTROL_STATUS_METADATA[run.status];
    const lotMeta = INVENTORY_STATUS_METADATA[lot.status];
    const equipmentMeta = EQUIPMENT_STATUS_METADATA[equipment.status];

    const observedValue = run.observedValue ?? null;
    const warningText = run.warningText ?? null;

    // Search corpus: identifiers + relationship context + presentation-safe
    // stored warning text only. No patient/order/specimen/result/staff data.
    const searchText = [
      run.id,
      testDef?.code,
      testDef?.name,
      lot.lotNumber,
      lot.id,
      equipment.id,
      equipment.name,
      department.name,
      department.code,
      warningText,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return {
      runId: run.id,
      status: run.status,
      statusLabel: statusMeta.label,
      statusTone: statusMeta.tone,
      isAttention: isAttentionStatus(run.status),
      observedValue,
      targetDisplay: run.targetDisplay,
      warningText,
      scheduledAt: run.scheduledAt,
      startedAt: run.startedAt ?? null,
      completedAt: run.completedAt ?? null,
      reviewedAt: run.reviewedAt ?? null,
      timestamp: runStamp({
        completedAt: run.completedAt ?? null,
        startedAt: run.startedAt ?? null,
        scheduledAt: run.scheduledAt,
      }),
      testDefinitionId: testDef ? testDef.id : null,
      testCode: testDef ? testDef.code : null,
      testName: testDef ? testDef.name : null,
      unit: testDef ? (testDef.defaultUnit ?? null) : null,
      controlLotId: lot.id,
      lotNumber: lot.lotNumber,
      lotName: lot.name,
      lotStatus: lot.status,
      lotStatusLabel: lotMeta.label,
      lotStatusTone: lotMeta.tone,
      lotExpiresAt: lot.expiresAt,
      equipmentId: equipment.id,
      equipmentName: equipment.name,
      equipmentStatus: equipment.status,
      equipmentStatusLabel: equipmentMeta.label,
      equipmentStatusTone: equipmentMeta.tone,
      departmentId: department.id,
      departmentName: department.name,
      departmentCode: department.code,
      reviewerName: reviewer ? reviewer.displayName : null,
      reviewerRole: reviewer
        ? (STAFF_ROLE_LABELS[reviewer.role] ?? reviewer.role)
        : null,
      searchText,
    };
  });

  // Deterministic newest-first order by stored timestamp; stable run-id tie-break.
  const ordered = [...rows].sort((a, b) => {
    const diff = toEpochMinutes(b.timestamp) - toEpochMinutes(a.timestamp);
    if (diff !== 0) return diff;
    return a.runId < b.runId ? 1 : a.runId > b.runId ? -1 : 0;
  });

  // Filter options — only values actually present in the runs.
  const optionsFrom = (
    idOf: (row: QcRunListRow) => string | null,
    labelOf: (row: QcRunListRow) => string,
  ) => {
    const seen = new Map<string, string>();
    for (const r of ordered) {
      const id = idOf(r);
      if (id) seen.set(id, labelOf(r));
    }
    return [...seen.entries()]
      .map(([id, label]) => ({ id, label }))
      .sort((a, b) => (a.label < b.label ? -1 : 1));
  };

  return {
    rows: ordered,
    departments: optionsFrom(
      (r) => r.departmentId,
      (r) => r.departmentName,
    ),
    tests: optionsFrom(
      (r) => r.testDefinitionId,
      (r) =>
        r.testCode ? `${r.testCode} · ${r.testName}` : (r.testName ?? ""),
    ),
    equipment: optionsFrom(
      (r) => r.equipmentId,
      (r) => r.equipmentName,
    ),
    controlLots: optionsFrom(
      (r) => r.controlLotId,
      (r) => `${r.lotNumber} · ${r.lotName}`,
    ),
    meta: {
      organizationName: organization.name,
      facilityName: facility.name,
      dataContextLabel: "Fictional demonstration data",
      timezone: "America/Chicago",
    },
  };
}
