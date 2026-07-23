/**
 * Quality Control Runs Registry — pure, read-only, presentation-ready contracts.
 *
 * A read-only projection of **all** stored fictional quality-control runs and
 * their stored workflow context. **Every QC status is copied from storage — never
 * calculated** (no Westgard rules, no mean/SD/control-limit computation, no
 * pass/fail evaluation). `observedValue` and `targetDisplay` are copied verbatim;
 * `targetDisplay` is never parsed into numeric bounds. Attention membership is
 * decided ONLY by the stored status. The registry projects **no** patient/order/
 * specimen/result/work-item data. No React/CSS/colors/icons; entity types are
 * imported type-only so no Zod reaches a browser bundle.
 */
import type {
  QualityControlStatus,
  EquipmentStatus,
  InventoryStatus,
  SemanticTone,
} from "../../../../domain/definitions.js";
import type {
  Organization,
  Facility,
  Department,
  QualityControlRun,
  ControlLot,
  TestDefinition,
  Equipment,
  StaffUser,
} from "../../../../domain/index.js";

/** One QC run row for the registry. Presentation-ready; stored fields only. */
export interface QcRunListRow {
  readonly runId: string;
  // Stored status (copied — never calculated).
  readonly status: QualityControlStatus;
  readonly statusLabel: string;
  readonly statusTone: SemanticTone;
  /** Stored review flag: this run's stored status is an attention status. */
  readonly isAttention: boolean;
  // Stored measurement + target (copied verbatim; target never parsed).
  readonly observedValue: number | null;
  readonly targetDisplay: string;
  readonly warningText: string | null;
  // Timing (stored ISO timestamps).
  readonly scheduledAt: string;
  readonly startedAt: string | null;
  readonly completedAt: string | null;
  readonly reviewedAt: string | null;
  /** Ordering key: most recent stored stage (completed → started → scheduled). */
  readonly timestamp: string;
  // Test definition (OPTIONAL — a run may not reference a test).
  readonly testDefinitionId: string | null;
  readonly testCode: string | null;
  readonly testName: string | null;
  readonly unit: string | null;
  // Control lot (required).
  readonly controlLotId: string;
  readonly lotNumber: string;
  readonly lotName: string;
  readonly lotStatus: InventoryStatus;
  readonly lotStatusLabel: string;
  readonly lotStatusTone: SemanticTone;
  readonly lotExpiresAt: string;
  // Equipment (required).
  readonly equipmentId: string;
  readonly equipmentName: string;
  readonly equipmentStatus: EquipmentStatus;
  readonly equipmentStatusLabel: string;
  readonly equipmentStatusTone: SemanticTone;
  // Organization (required).
  readonly departmentId: string;
  readonly departmentName: string;
  readonly departmentCode: string;
  // Reviewer (OPTIONAL staff — projected ONLY when a stored `reviewedById`
  // resolves to a staff member; never inferred from `reviewedAt`).
  readonly reviewerName: string | null;
  readonly reviewerRole: string | null;
  /** Lowercased identifiers + relationship context for search (no result payload). */
  readonly searchText: string;
}

/** An option for a filter select. */
export interface QcRunFilterOption {
  readonly id: string;
  readonly label: string;
}

/**
 * A restrained summary from stored QC fields only. The six lifecycle counts map
 * 1:1 to canonical `QualityControlStatus` and **sum to the total**. `attention` is
 * an **overlapping** subset (stored status ∈ warning/failed/under-review). No pass
 * rate, failure rate, compliance percentage, quality/trend score, turnaround,
 * readiness, or equipment-performance figure is ever calculated.
 */
export interface QcRunsSummary {
  readonly total: number;
  readonly filtered: number;
  readonly isFiltered: boolean;
  readonly scheduled: number;
  readonly inProgress: number;
  readonly passed: number;
  readonly warning: number;
  readonly failed: number;
  readonly underReview: number;
  readonly attention: number;
}

/** The full, presentation-ready QC runs registry view model. */
export interface QualityControlRunsModel {
  readonly rows: readonly QcRunListRow[];
  readonly departments: readonly QcRunFilterOption[];
  readonly tests: readonly QcRunFilterOption[];
  readonly equipment: readonly QcRunFilterOption[];
  readonly controlLots: readonly QcRunFilterOption[];
  readonly meta: {
    readonly organizationName: string;
    readonly facilityName: string;
    readonly dataContextLabel: string;
    readonly timezone: string;
  };
}

/** Attention filter tri-state. */
export type QcRunsAttentionFilter = "all" | "needs-attention" | "no-attention";

/** Filter state. AND across categories; `all`/empty = no restriction. */
export interface QcRunsFilters {
  readonly search: string;
  readonly status: string;
  readonly department: string;
  readonly test: string;
  readonly equipment: string;
  readonly lot: string;
  readonly attention: QcRunsAttentionFilter;
}

/** Thrown when a required QC-run relationship cannot resolve. */
export class QualityControlRunsModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "QualityControlRunsModelError";
  }
}

/* --------------------------------------------------------------- source ---- */
export interface QualityControlRunsSource {
  readonly organization: Organization | undefined;
  readonly facility: Facility | undefined;
  readonly departments: readonly Department[];
  readonly qualityControlRuns: readonly QualityControlRun[];
  readonly controlLots: readonly ControlLot[];
  readonly testDefinitions: readonly TestDefinition[];
  readonly equipment: readonly Equipment[];
  readonly staffUsers: readonly StaffUser[];
}
