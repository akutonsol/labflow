/**
 * Pure builder + lookup for the equipment detail model. Deterministic, read-only, no
 * mutation, no wall clock, no instrument connectivity, no readiness/uptime/
 * utilization logic. **Equipment status is copied from storage — never derived**
 * from maintenance dates, QC, work counts, the wall clock, or missing data. Each
 * maintenance record's status/type/dates are copied verbatim (a stored `overdue`
 * status is shown as-is); no overdue/due-soon/days-until is computed and no date is
 * compared to the current time. `lastMaintenanceAt`/`nextMaintenanceAt` are the
 * stored equipment fields — never recomputed from maintenance records. An unknown id
 * returns a `{ kind: "not-found" }` lookup (never a fabricated item); a broken
 * required relationship (department, facility, organization) throws a controlled
 * `EquipmentDetailModelError`. Maintenance/QC/work collections may be empty.
 */
import {
  EQUIPMENT_STATUS_METADATA,
  QUALITY_CONTROL_STATUS_METADATA,
  QUALITY_CONTROL_STATUS_VALUES,
  WORK_ITEM_STATUS_METADATA,
  WORK_ITEM_STATUS_VALUES,
} from "../../../../domain/definitions.js";
import type { StaffRole } from "../../../../domain/index.js";
import { toEpochMinutes } from "../../../../demo/clock.js";
import {
  isEquipmentAttentionStatus,
  isActiveWorkItemStatus,
  isQcAttentionStatus,
} from "../../shared/index.js";
import { deriveMaintenanceActivity } from "./maintenanceActivity.js";
import {
  EquipmentDetailModelError,
  type EquipmentDetailLookup,
  type EquipmentDetailModel,
  type EquipmentDetailSource,
  type EquipmentMaintenanceRecordView,
  type StatusCount,
} from "./types.js";

/** Buyer-readable labels for the stored staff roles this detail may surface. */
const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  "laboratory-director": "Laboratory director",
  "section-supervisor": "Section supervisor",
  "medical-laboratory-scientist": "Medical laboratory scientist",
  "accessioning-technician": "Accessioning technician",
  "quality-manager": "Quality manager",
  "inventory-coordinator": "Inventory coordinator",
  administrator: "Administrator",
};

const MAINTENANCE_TYPE_LABELS: Record<string, string> = {
  preventive: "Preventive",
  corrective: "Corrective",
  calibration: "Calibration",
  verification: "Verification",
};
const MAINTENANCE_STATUS_META: Record<
  string,
  { label: string; tone: EquipmentMaintenanceRecordView["statusTone"] }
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

/** Stored date used to order a maintenance record: completed → scheduled. */
function maintenanceStamp(r: {
  completedAt: string | null;
  scheduledAt: string;
}): string {
  return r.completedAt ?? r.scheduledAt;
}

export function buildEquipmentDetailLookup(
  source: EquipmentDetailSource,
  equipmentId: string,
): EquipmentDetailLookup {
  const { organization } = source;
  if (!organization)
    throw new EquipmentDetailModelError("organization metadata is missing.");

  const equipment = source.equipment.find((e) => e.id === equipmentId);
  if (!equipment) return { kind: "not-found", equipmentId };

  const req = <T>(value: T | undefined, what: string): T => {
    if (value === undefined)
      throw new EquipmentDetailModelError(
        `${what} not found for equipment ${equipment.id}.`,
      );
    return value;
  };

  const department = req(
    indexById(source.departments).get(equipment.departmentId),
    "department",
  );
  const facility = req(
    indexById(source.facilities).get(equipment.facilityId),
    "facility",
  );
  const staffById = indexById(source.staffUsers);

  const statusMeta = EQUIPMENT_STATUS_METADATA[equipment.status];

  // Maintenance records — stored fields only; newest first.
  const staffLabel = (id: string | undefined, display: string | undefined) => {
    if (id) {
      const staff = staffById.get(id);
      if (staff)
        return {
          name: staff.displayName,
          role: STAFF_ROLE_LABELS[staff.role] ?? staff.role,
        };
    }
    if (display) return { name: display, role: null as string | null };
    return { name: null as string | null, role: null as string | null };
  };

  const maintenanceRecords: EquipmentMaintenanceRecordView[] =
    source.maintenanceRecords
      .filter((m) => m.equipmentId === equipment.id)
      .map((m) => {
        const sm = MAINTENANCE_STATUS_META[m.status] ?? {
          label: m.status,
          tone: "neutral" as const,
        };
        const performer = staffLabel(m.performedById, m.performedByDisplay);
        return {
          recordId: m.id,
          type: m.type,
          typeLabel: MAINTENANCE_TYPE_LABELS[m.type] ?? m.type,
          status: m.status,
          statusLabel: sm.label,
          statusTone: sm.tone,
          scheduledAt: m.scheduledAt,
          completedAt: m.completedAt ?? null,
          nextDueAt: m.nextDueAt ?? null,
          notes: m.notes ?? null,
          performerName: performer.name,
          performerRole: performer.role,
          timestamp: maintenanceStamp({
            completedAt: m.completedAt ?? null,
            scheduledAt: m.scheduledAt,
          }),
        };
      })
      .sort((a, b) => {
        const diff = toEpochMinutes(b.timestamp) - toEpochMinutes(a.timestamp);
        if (diff !== 0) return diff;
        return a.recordId < b.recordId ? 1 : a.recordId > b.recordId ? -1 : 0;
      });

  const latest = maintenanceRecords[0] ?? null;

  // QC context — stored related runs only.
  const relatedRuns = source.qualityControlRuns.filter(
    (r) => r.equipmentId === equipment.id,
  );
  const qcDistribution: StatusCount<
    (typeof QUALITY_CONTROL_STATUS_VALUES)[number]
  >[] = QUALITY_CONTROL_STATUS_VALUES.map((status) => ({
    status,
    label: QUALITY_CONTROL_STATUS_METADATA[status].label,
    tone: QUALITY_CONTROL_STATUS_METADATA[status].tone,
    count: relatedRuns.filter((r) => r.status === status).length,
  })).filter((s) => s.count > 0);
  const qcLatest = relatedRuns
    .map((r) => r.completedAt ?? r.startedAt ?? r.scheduledAt)
    .sort((a, b) => toEpochMinutes(b) - toEpochMinutes(a))[0];

  // Work context — stored related work items only.
  const relatedWork = source.workItems.filter(
    (w) => w.equipmentId === equipment.id,
  );
  const workDistribution: StatusCount<
    (typeof WORK_ITEM_STATUS_VALUES)[number]
  >[] = WORK_ITEM_STATUS_VALUES.map((status) => ({
    status,
    label: WORK_ITEM_STATUS_METADATA[status].label,
    tone: WORK_ITEM_STATUS_METADATA[status].tone,
    count: relatedWork.filter((w) => w.status === status).length,
  })).filter((s) => s.count > 0);

  const model: EquipmentDetailModel = {
    identity: {
      equipmentId: equipment.id,
      name: equipment.name,
      manufacturer: equipment.manufacturer,
      model: equipment.model,
      serialNumber: equipment.serialNumber,
      status: equipment.status,
      statusLabel: statusMeta.label,
      statusTone: statusMeta.tone,
      isAttention: isEquipmentAttentionStatus(equipment.status),
    },
    placement: {
      organizationName: organization.name,
      facilityName: facility.name,
      facilityCode: facility.code,
      departmentName: department.name,
      departmentCode: department.code,
    },
    dates: {
      lastMaintenanceAt: equipment.lastMaintenanceAt ?? null,
      nextMaintenanceAt: equipment.nextMaintenanceAt ?? null,
    },
    maintenanceSummary: {
      recordCount: maintenanceRecords.length,
      latestType: latest ? latest.type : null,
      latestTypeLabel: latest ? latest.typeLabel : null,
      latestStatus: latest ? latest.status : null,
      latestStatusLabel: latest ? latest.statusLabel : null,
      latestStatusTone: latest ? latest.statusTone : null,
      latestDate: latest ? latest.timestamp : null,
    },
    maintenanceRecords,
    maintenanceActivity: deriveMaintenanceActivity(maintenanceRecords),
    qc: {
      runCount: relatedRuns.length,
      distribution: qcDistribution,
      attentionCount: relatedRuns.filter((r) => isQcAttentionStatus(r.status))
        .length,
      latestRunAt: qcLatest ?? null,
    },
    work: {
      workItemCount: relatedWork.length,
      distribution: workDistribution,
      activeCount: relatedWork.filter((w) => isActiveWorkItemStatus(w.status))
        .length,
    },
    meta: {
      organizationName: organization.name,
      facilityName: facility.name,
      dataContextLabel: "Fictional demonstration data",
      timezone: "America/Chicago",
    },
  };

  return { kind: "found", model };
}
