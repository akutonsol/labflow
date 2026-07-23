/**
 * Equipment Registry — pure, read-only, presentation-ready contracts.
 *
 * A read-only projection of the fictional stored laboratory equipment with its
 * placement, stored status, and **stored** maintenance / QC / work relationships.
 * **Nothing here connects to, monitors, controls, calibrates, or determines the
 * readiness of an instrument.** Equipment status is copied from storage — never
 * derived from maintenance dates, QC runs, work counts, the wall clock, or missing
 * data. Maintenance/installation dates are shown as stored values only (no overdue/
 * due-soon/days-until calculation). No React/CSS/colors/icons; entity types are
 * imported type-only so no Zod reaches a browser bundle.
 */
import type {
  EquipmentStatus,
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
} from "../../../../domain/index.js";

/**
 * Stored equipment statuses that receive **attention** treatment. Mirrors the
 * canonical definition used by the Operations Dashboard's equipment-attention
 * panel (`offline` / `warning` / `maintenance`); a model test guards against drift.
 * Membership is by stored status ONLY — never derived from dates, QC, or work.
 */
export const EQUIPMENT_ATTENTION_STATUSES = [
  "offline",
  "warning",
  "maintenance",
] as const;
export type EquipmentAttentionStatus =
  (typeof EQUIPMENT_ATTENTION_STATUSES)[number];

/**
 * Canonical stored work-item statuses treated as **active** (in the live pipeline):
 * non-terminal and not the `blocked` hold. Used ONLY to count related active work —
 * never to calculate workload, utilization, or capacity.
 */
export const ACTIVE_WORK_ITEM_STATUSES = [
  "queued",
  "assigned",
  "in-progress",
  "awaiting-review",
] as const;

/** The latest stored maintenance record for an equipment (stored fields only). */
export interface EquipmentMaintenanceSummary {
  readonly recordCount: number;
  readonly latestRecordId: string | null;
  readonly latestType: MaintenanceType | null;
  readonly latestTypeLabel: string | null;
  readonly latestStatus: MaintenanceStatus | null;
  readonly latestStatusLabel: string | null;
  readonly latestStatusTone: SemanticTone | null;
  /** Stored scheduled/completed date of the latest record (never wall-clock). */
  readonly latestDate: string | null;
}

/** One equipment row for the registry. Presentation-ready; stored fields only. */
export interface EquipmentListRow {
  readonly equipmentId: string;
  readonly name: string;
  readonly manufacturer: string;
  readonly model: string;
  readonly serialNumber: string;
  // Stored status (copied — never derived).
  readonly status: EquipmentStatus;
  readonly statusLabel: string;
  readonly statusTone: SemanticTone;
  readonly isAttention: boolean;
  // Organization (required).
  readonly departmentId: string;
  readonly departmentName: string;
  readonly departmentCode: string;
  readonly facilityId: string;
  readonly facilityName: string;
  readonly facilityCode: string;
  // Stored equipment service date (verbatim; never compared to the wall clock).
  readonly lastServicedAt: string | null;
  // Maintenance context — derived from stored relationships + stored dates only.
  readonly maintenance: EquipmentMaintenanceSummary;
  // QC context — stored related runs only.
  readonly qcRunCount: number;
  readonly qcRepresented: boolean;
  // Work context — stored related work items only.
  readonly workItemCount: number;
  readonly activeWorkItemCount: number;
  /** Lowercased identifiers + placement context for search (no patient/result data). */
  readonly searchText: string;
}

/** An option for a filter select. */
export interface EquipmentFilterOption {
  readonly id: string;
  readonly label: string;
}

/**
 * A restrained summary from stored fields only. The status counts map 1:1 to
 * canonical `EquipmentStatus` and **sum to the total**. `withMaintenance` and
 * `inQc` are overlapping subsets. No online percentage, uptime, availability,
 * utilization, readiness, maintenance-compliance, failure-rate, or downtime figure
 * is ever calculated.
 */
export interface EquipmentSummary {
  readonly total: number;
  readonly filtered: number;
  readonly isFiltered: boolean;
  readonly online: number;
  readonly busy: number;
  readonly maintenance: number;
  readonly warning: number;
  readonly offline: number;
  readonly attention: number;
  readonly withMaintenance: number;
  readonly inQc: number;
}

/** The full, presentation-ready equipment registry view model. */
export interface EquipmentListModel {
  readonly rows: readonly EquipmentListRow[];
  readonly departments: readonly EquipmentFilterOption[];
  readonly facilities: readonly EquipmentFilterOption[];
  readonly manufacturers: readonly EquipmentFilterOption[];
  readonly meta: {
    readonly organizationName: string;
    readonly facilityName: string;
    readonly dataContextLabel: string;
    readonly timezone: string;
  };
}

/** Maintenance / QC context filter tri-states. */
export type MaintenanceFilter = "all" | "has-records" | "no-records";
export type QcFilter = "all" | "represented" | "not-represented";

/** Filter state. AND across categories; `all`/empty = no restriction. */
export interface EquipmentFilters {
  readonly search: string;
  readonly status: string;
  readonly department: string;
  readonly facility: string;
  readonly manufacturer: string;
  readonly maintenance: MaintenanceFilter;
  readonly qc: QcFilter;
}

/** Thrown when a required equipment relationship cannot resolve. */
export class EquipmentListModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EquipmentListModelError";
  }
}

/* --------------------------------------------------------------- source ---- */
export interface EquipmentListSource {
  readonly organization: Organization | undefined;
  readonly departments: readonly Department[];
  readonly facilities: readonly Facility[];
  readonly equipment: readonly Equipment[];
  readonly maintenanceRecords: readonly MaintenanceRecord[];
  readonly qualityControlRuns: readonly QualityControlRun[];
  readonly workItems: readonly WorkItem[];
}
