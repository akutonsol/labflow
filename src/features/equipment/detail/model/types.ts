/**
 * Equipment Detail — pure, read-only, presentation-ready contracts.
 *
 * A read-only projection of ONE stored fictional equipment item with its placement,
 * stored status, stored maintenance history, and **stored** QC / work context.
 * **Nothing here connects to an instrument, monitors telemetry, calculates
 * readiness/uptime/utilization, or performs a maintenance action.** Equipment and
 * maintenance statuses are copied from storage — never derived from dates, the wall
 * clock, or one another. Maintenance/equipment dates are shown as stored values only
 * (no overdue/due-soon/days-until computation). No React/CSS/colors/icons; entity
 * types are imported type-only so no Zod reaches a browser bundle.
 */
import type {
  EquipmentStatus,
  QualityControlStatus,
  WorkItemStatus,
  SemanticTone,
} from "../../../../domain/definitions.js";
import type {
  Organization,
  Facility,
  Department,
  Equipment,
  MaintenanceRecord,
  MaintenanceStatus,
  MaintenanceType,
  QualityControlRun,
  WorkItem,
  StaffUser,
} from "../../../../domain/index.js";

/** The two URL-driven tabs of the equipment detail view. */
export const EQUIPMENT_DETAIL_TABS = ["overview", "maintenance"] as const;
export type EquipmentDetailTab = (typeof EQUIPMENT_DETAIL_TABS)[number];

/** Header + identity facts. Stored fields only. */
export interface EquipmentDetailIdentity {
  readonly equipmentId: string;
  readonly name: string;
  readonly manufacturer: string;
  readonly model: string;
  readonly serialNumber: string;
  readonly status: EquipmentStatus;
  readonly statusLabel: string;
  readonly statusTone: SemanticTone;
  readonly isAttention: boolean;
}

/** Organizational placement. Required relationships. */
export interface EquipmentDetailPlacement {
  readonly organizationName: string;
  readonly facilityName: string;
  readonly facilityCode: string;
  readonly departmentName: string;
  readonly departmentCode: string;
}

/** Stored equipment service dates (verbatim; never recomputed or compared to now). */
export interface EquipmentDetailDates {
  readonly lastMaintenanceAt: string | null;
  readonly nextMaintenanceAt: string | null;
}

/** One stored maintenance record, presentation-ready. Stored fields only. */
export interface EquipmentMaintenanceRecordView {
  readonly recordId: string;
  readonly type: MaintenanceType;
  readonly typeLabel: string;
  readonly status: MaintenanceStatus;
  readonly statusLabel: string;
  readonly statusTone: SemanticTone;
  readonly scheduledAt: string;
  readonly completedAt: string | null;
  readonly nextDueAt: string | null;
  readonly notes: string | null;
  /** Performed-by staff — projected ONLY from a stored `performedById`/display. */
  readonly performerName: string | null;
  readonly performerRole: string | null;
  /** Ordering key: most recent stored date (completed → scheduled). */
  readonly timestamp: string;
}

/** Maintenance summary (Overview C). Derived from stored records + stored dates. */
export interface EquipmentMaintenanceSummary {
  readonly recordCount: number;
  readonly latestType: MaintenanceType | null;
  readonly latestTypeLabel: string | null;
  readonly latestStatus: MaintenanceStatus | null;
  readonly latestStatusLabel: string | null;
  readonly latestStatusTone: SemanticTone | null;
  readonly latestDate: string | null;
}

/** One stored-status count for a distribution (QC or work). */
export interface StatusCount<S extends string> {
  readonly status: S;
  readonly label: string;
  readonly tone: SemanticTone;
  readonly count: number;
}

/** QC context (Overview D). Stored relationships only — no quality conclusion. */
export interface EquipmentQcContext {
  readonly runCount: number;
  readonly distribution: readonly StatusCount<QualityControlStatus>[];
  readonly attentionCount: number;
  /** Most recent stored run timestamp among related runs (never wall clock). */
  readonly latestRunAt: string | null;
}

/** Work context (Overview E). Stored relationships only — no utilization conclusion. */
export interface EquipmentWorkContext {
  readonly workItemCount: number;
  readonly distribution: readonly StatusCount<WorkItemStatus>[];
  readonly activeCount: number;
}

/** One derived, read-only maintenance activity event (from a stored date). */
export interface MaintenanceActivityEvent {
  readonly key: string;
  readonly title: string;
  readonly description: string;
  readonly timestamp: string;
  readonly recordId: string;
  readonly type: MaintenanceType;
  readonly statusLabel: string;
  readonly tone: SemanticTone;
  readonly indicatorKey: string;
  /** Performer attribution — only when the stored record names one. */
  readonly actor: string | null;
}

/** The full, presentation-ready equipment detail model. */
export interface EquipmentDetailModel {
  readonly identity: EquipmentDetailIdentity;
  readonly placement: EquipmentDetailPlacement;
  readonly dates: EquipmentDetailDates;
  readonly maintenanceSummary: EquipmentMaintenanceSummary;
  readonly maintenanceRecords: readonly EquipmentMaintenanceRecordView[];
  readonly maintenanceActivity: readonly MaintenanceActivityEvent[];
  readonly qc: EquipmentQcContext;
  readonly work: EquipmentWorkContext;
  readonly meta: {
    readonly organizationName: string;
    readonly facilityName: string;
    readonly dataContextLabel: string;
    readonly timezone: string;
  };
}

/** Lookup result: found or an intentional not-found (never a fabricated item). */
export type EquipmentDetailLookup =
  | { readonly kind: "found"; readonly model: EquipmentDetailModel }
  | { readonly kind: "not-found"; readonly equipmentId: string };

/** Thrown when a required equipment relationship cannot resolve. */
export class EquipmentDetailModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EquipmentDetailModelError";
  }
}

/* --------------------------------------------------------------- source ---- */
export interface EquipmentDetailSource {
  readonly organization: Organization | undefined;
  readonly departments: readonly Department[];
  readonly facilities: readonly Facility[];
  readonly equipment: readonly Equipment[];
  readonly maintenanceRecords: readonly MaintenanceRecord[];
  readonly qualityControlRuns: readonly QualityControlRun[];
  readonly workItems: readonly WorkItem[];
  readonly staffUsers: readonly StaffUser[];
}
