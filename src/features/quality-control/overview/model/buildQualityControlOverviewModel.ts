/**
 * Pure builder for the QC overview model. Deterministic, read-only, no mutation,
 * no wall clock, no clinical logic. **Status is copied from storage — never
 * calculated** (no Westgard rules, no mean/SD/control-limit computation, no
 * pass/fail evaluation); attention membership is decided ONLY by the stored
 * status. Lot expiry is displayed as a stored date and its stored status, never
 * compared to the current time. A broken required relationship raises a controlled
 * `QualityControlOverviewModelError`; an empty source yields a valid empty model.
 */
import {
  QUALITY_CONTROL_STATUS_VALUES,
  QUALITY_CONTROL_STATUS_METADATA,
  INVENTORY_STATUS_METADATA,
  type QualityControlStatus,
} from "../../../../domain/definitions.js";
import { toEpochMinutes } from "../../../../demo/clock.js";
import {
  QualityControlOverviewModelError,
  QC_ATTENTION_STATUSES,
  type QcLotContext,
  type QcRunRow,
  type QcStatusCategory,
  type QualityControlOverviewModel,
  type QualityControlOverviewSource,
} from "./types.js";

const ATTENTION_SET = new Set<QualityControlStatus>(QC_ATTENTION_STATUSES);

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

/** Status counts for the distribution chart (stored statuses — never derived). */
export function qcStatusCategories(
  runs: readonly QcRunRow[],
): readonly QcStatusCategory[] {
  const total = runs.length;
  return QUALITY_CONTROL_STATUS_VALUES.map((status) => {
    const count = runs.filter((r) => r.status === status).length;
    const meta = QUALITY_CONTROL_STATUS_METADATA[status];
    return {
      status,
      label: meta.label,
      tone: meta.tone,
      count,
      percentage: total > 0 ? count / total : null,
    };
  });
}

export function buildQualityControlOverviewModel(
  source: QualityControlOverviewSource,
): QualityControlOverviewModel {
  const { organization, facility } = source;
  if (!organization)
    throw new QualityControlOverviewModelError(
      "organization metadata is missing.",
    );
  if (!facility)
    throw new QualityControlOverviewModelError("facility metadata is missing.");

  const departmentsById = indexById(source.departments);
  const equipmentById = indexById(source.equipment);
  const lotsById = indexById(source.controlLots);
  const testDefsById = indexById(source.testDefinitions);

  const req = <T>(value: T | undefined, what: string, id: string): T => {
    if (value === undefined)
      throw new QualityControlOverviewModelError(
        `${what} not found for QC run ${id}.`,
      );
    return value;
  };

  const rows: QcRunRow[] = source.qualityControlRuns.map((run) => {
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
    const meta = QUALITY_CONTROL_STATUS_METADATA[run.status];

    return {
      runId: run.id,
      status: run.status,
      statusLabel: meta.label,
      statusTone: meta.tone,
      isAttention: ATTENTION_SET.has(run.status),
      scheduledAt: run.scheduledAt,
      startedAt: run.startedAt ?? null,
      completedAt: run.completedAt ?? null,
      timestamp: runStamp({
        completedAt: run.completedAt ?? null,
        startedAt: run.startedAt ?? null,
        scheduledAt: run.scheduledAt,
      }),
      observedValue: run.observedValue ?? null,
      targetDisplay: run.targetDisplay,
      warningText: run.warningText ?? null,
      reviewedAt: run.reviewedAt ?? null,
      testDefinitionId: testDef ? testDef.id : null,
      testCode: testDef ? testDef.code : null,
      testName: testDef ? testDef.name : null,
      unit: testDef ? (testDef.defaultUnit ?? null) : null,
      controlLotId: lot.id,
      lotNumber: lot.lotNumber,
      lotName: lot.name,
      equipmentId: equipment.id,
      equipmentName: equipment.name,
      equipmentStatus: equipment.status,
      departmentId: department.id,
      departmentName: department.name,
      departmentCode: department.code,
    };
  });

  // Deterministic newest-first order by stored timestamp; stable run-id tie-break.
  const ordered = [...rows].sort((a, b) => {
    const diff = toEpochMinutes(b.timestamp) - toEpochMinutes(a.timestamp);
    if (diff !== 0) return diff;
    return a.runId < b.runId ? 1 : a.runId > b.runId ? -1 : 0;
  });

  // Control-lot context — only lots referenced by a stored QC run.
  const runsByLot = new Map<string, number>();
  for (const r of ordered)
    runsByLot.set(r.controlLotId, (runsByLot.get(r.controlLotId) ?? 0) + 1);
  const lots: QcLotContext[] = [...runsByLot.keys()]
    .map((lotId) => {
      const lot = req(lotsById.get(lotId), "control lot", lotId);
      const meta = INVENTORY_STATUS_METADATA[lot.status];
      return {
        lotId: lot.id,
        lotNumber: lot.lotNumber,
        lotName: lot.name,
        status: lot.status,
        statusLabel: meta.label,
        statusTone: meta.tone,
        expiresAt: lot.expiresAt,
        testCount: lot.testDefinitionIds.length,
        runCount: runsByLot.get(lotId) ?? 0,
      };
    })
    .sort((a, b) => (a.lotNumber < b.lotNumber ? -1 : 1));

  // Filter options — only values actually present in the runs.
  const optionsFrom = <K extends keyof QcRunRow>(
    idKey: K,
    labelFor: (row: QcRunRow) => string,
  ) => {
    const seen = new Map<string, string>();
    for (const r of ordered) {
      const id = r[idKey];
      if (typeof id === "string") seen.set(id, labelFor(r));
    }
    return [...seen.entries()]
      .map(([id, label]) => ({ id, label }))
      .sort((a, b) => (a.label < b.label ? -1 : 1));
  };

  return {
    runs: ordered,
    lots,
    departments: optionsFrom("departmentId", (r) => r.departmentName),
    tests: optionsFrom("testDefinitionId", (r) =>
      r.testCode ? `${r.testCode} · ${r.testName}` : (r.testName ?? ""),
    ),
    equipment: optionsFrom("equipmentId", (r) => r.equipmentName),
    controlLots: optionsFrom(
      "controlLotId",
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
