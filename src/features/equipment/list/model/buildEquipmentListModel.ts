/**
 * Pure builder for the Equipment Registry model. Deterministic, read-only, no
 * mutation, no wall clock, no instrument connectivity, no readiness/uptime/
 * utilization logic. **Equipment status is copied from storage — never derived**
 * from maintenance dates, QC runs, work counts, the wall clock, or missing data.
 * Maintenance context (record count, latest record, dates) is derived only from
 * stored maintenance relationships and stored dates — **no** overdue/due-soon/
 * days-until calculation and **no** comparison to the current time. A broken
 * required relationship (department, facility, organization) raises a controlled
 * `EquipmentListModelError`; an empty source yields a valid empty model.
 */
import {
  EQUIPMENT_STATUS_METADATA,
  type EquipmentStatus,
  type SemanticTone,
} from "../../../../domain/definitions.js";
import type {
  MaintenanceStatus,
  MaintenanceType,
} from "../../../../domain/index.js";
import { toEpochMinutes } from "../../../../demo/clock.js";
import {
  EquipmentListModelError,
  EQUIPMENT_ATTENTION_STATUSES,
  ACTIVE_WORK_ITEM_STATUSES,
  type EquipmentListModel,
  type EquipmentListRow,
  type EquipmentListSource,
  type EquipmentMaintenanceSummary,
} from "./types.js";

const ATTENTION_SET = new Set<EquipmentStatus>(EQUIPMENT_ATTENTION_STATUSES);
const ACTIVE_WORK_SET = new Set<string>(ACTIVE_WORK_ITEM_STATUSES);

/** Buyer-readable labels for stored maintenance types (display text only). */
const MAINTENANCE_TYPE_LABELS: Record<MaintenanceType, string> = {
  preventive: "Preventive",
  corrective: "Corrective",
  calibration: "Calibration",
  verification: "Verification",
};

/** Buyer-readable labels + tones for stored maintenance statuses (verbatim). */
const MAINTENANCE_STATUS_META: Record<
  MaintenanceStatus,
  { label: string; tone: SemanticTone }
> = {
  scheduled: { label: "Scheduled", tone: "info" },
  "in-progress": { label: "In progress", tone: "info" },
  completed: { label: "Completed", tone: "success" },
  overdue: { label: "Overdue", tone: "danger" },
};

function indexById<T extends { readonly id: string }>(
  items: readonly T[],
): ReadonlyMap<string, T> {
  const map = new Map<string, T>();
  for (const item of items) map.set(item.id, item);
  return map;
}

/** Stored date used to order maintenance records: completed → scheduled. */
function maintenanceStamp(r: {
  completedAt?: string;
  scheduledAt: string;
}): string {
  return r.completedAt ?? r.scheduledAt;
}

export function buildEquipmentListModel(
  source: EquipmentListSource,
): EquipmentListModel {
  const { organization } = source;
  if (!organization)
    throw new EquipmentListModelError("organization metadata is missing.");

  const departmentsById = indexById(source.departments);
  const facilitiesById = indexById(source.facilities);

  const req = <T>(value: T | undefined, what: string, id: string): T => {
    if (value === undefined)
      throw new EquipmentListModelError(
        `${what} not found for equipment ${id}.`,
      );
    return value;
  };

  // Group stored maintenance records / QC runs / work items by equipment id.
  const maintenanceByEquipment = new Map<
    string,
    typeof source.maintenanceRecords
  >();
  for (const rec of source.maintenanceRecords) {
    const list = maintenanceByEquipment.get(rec.equipmentId) ?? [];
    maintenanceByEquipment.set(rec.equipmentId, [...list, rec]);
  }
  const qcCountByEquipment = new Map<string, number>();
  for (const run of source.qualityControlRuns)
    qcCountByEquipment.set(
      run.equipmentId,
      (qcCountByEquipment.get(run.equipmentId) ?? 0) + 1,
    );
  const workByEquipment = new Map<string, { total: number; active: number }>();
  for (const wi of source.workItems) {
    if (!wi.equipmentId) continue;
    const agg = workByEquipment.get(wi.equipmentId) ?? { total: 0, active: 0 };
    agg.total += 1;
    if (ACTIVE_WORK_SET.has(wi.status)) agg.active += 1;
    workByEquipment.set(wi.equipmentId, agg);
  }

  const rows: EquipmentListRow[] = source.equipment.map((e) => {
    const department = req(
      departmentsById.get(e.departmentId),
      "department",
      e.id,
    );
    const facility = req(facilitiesById.get(e.facilityId), "facility", e.id);
    const statusMeta = EQUIPMENT_STATUS_METADATA[e.status];

    // Maintenance summary — stored records + stored dates only (no due/overdue calc).
    const records = maintenanceByEquipment.get(e.id) ?? [];
    let maintenance: EquipmentMaintenanceSummary;
    if (records.length === 0) {
      maintenance = {
        recordCount: 0,
        latestRecordId: null,
        latestType: null,
        latestTypeLabel: null,
        latestStatus: null,
        latestStatusLabel: null,
        latestStatusTone: null,
        latestDate: null,
      };
    } else {
      // Most recent by stored date; stable id tie-break. Copy-then-sort.
      const latest = [...records].sort((a, b) => {
        const diff =
          toEpochMinutes(maintenanceStamp(b)) -
          toEpochMinutes(maintenanceStamp(a));
        if (diff !== 0) return diff;
        return a.id < b.id ? 1 : a.id > b.id ? -1 : 0;
      })[0]!;
      const sm = MAINTENANCE_STATUS_META[latest.status];
      maintenance = {
        recordCount: records.length,
        latestRecordId: latest.id,
        latestType: latest.type,
        latestTypeLabel: MAINTENANCE_TYPE_LABELS[latest.type] ?? latest.type,
        latestStatus: latest.status,
        latestStatusLabel: sm.label,
        latestStatusTone: sm.tone,
        latestDate: maintenanceStamp(latest),
      };
    }

    const qcRunCount = qcCountByEquipment.get(e.id) ?? 0;
    const work = workByEquipment.get(e.id) ?? { total: 0, active: 0 };

    const searchText = [
      e.id,
      e.name,
      e.manufacturer,
      e.model,
      e.serialNumber,
      department.name,
      department.code,
      facility.name,
      facility.code,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return {
      equipmentId: e.id,
      name: e.name,
      manufacturer: e.manufacturer,
      model: e.model,
      serialNumber: e.serialNumber,
      status: e.status,
      statusLabel: statusMeta.label,
      statusTone: statusMeta.tone,
      isAttention: ATTENTION_SET.has(e.status),
      departmentId: department.id,
      departmentName: department.name,
      departmentCode: department.code,
      facilityId: facility.id,
      facilityName: facility.name,
      facilityCode: facility.code,
      lastServicedAt: e.lastMaintenanceAt ?? null,
      maintenance,
      qcRunCount,
      qcRepresented: qcRunCount > 0,
      workItemCount: work.total,
      activeWorkItemCount: work.active,
      searchText,
    };
  });

  // Default order: (1) attention first, (2) canonical status order, (3) name,
  // (4) stable id. This is a DISPLAY ordering, not a readiness prioritization.
  const statusIndex = (s: EquipmentStatus) =>
    EQUIPMENT_STATUS_METADATA[s] ? statusOrder.indexOf(s) : statusOrder.length;
  const ordered = [...rows].sort((a, b) => {
    if (a.isAttention !== b.isAttention) return a.isAttention ? -1 : 1;
    const si = statusIndex(a.status) - statusIndex(b.status);
    if (si !== 0) return si;
    if (a.name !== b.name) return a.name < b.name ? -1 : 1;
    return a.equipmentId < b.equipmentId ? -1 : 1;
  });

  const optionsFrom = (
    idOf: (r: EquipmentListRow) => string,
    labelOf: (r: EquipmentListRow) => string,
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
    facilities: optionsFrom(
      (r) => r.facilityId,
      (r) => r.facilityName,
    ),
    manufacturers: optionsFrom(
      (r) => r.manufacturer,
      (r) => r.manufacturer,
    ),
    meta: {
      organizationName: organization.name,
      facilityName: source.facilities[0]?.name ?? "",
      dataContextLabel: "Fictional demonstration data",
      timezone: "America/Chicago",
    },
  };
}

/** Canonical EquipmentStatus display order (for sorting only). */
const statusOrder: readonly EquipmentStatus[] = [
  "online",
  "busy",
  "maintenance",
  "warning",
  "offline",
];
