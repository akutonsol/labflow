/**
 * Quality Control overview — pure, read-only, presentation-ready contracts.
 *
 * A read-only projection of the fictional stored quality-control runs and control
 * lots. **Every QC status is copied from storage — never calculated** (no
 * Westgard rules, no mean/SD/control-limit computation, no pass/fail evaluation).
 * Attention membership is decided ONLY by the stored status. QC carries **no**
 * patient/order/specimen/result data, so none is projected. No React/CSS/colors/
 * icons; entity types are imported type-only so no Zod reaches a browser bundle.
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
} from "../../../../domain/index.js";

export type { QualityControlStatus } from "../../../../domain/definitions.js";

/**
 * The stored QC statuses that receive **attention** treatment. Membership is by
 * stored status ONLY (never derived from a measured value, target, limit,
 * equipment state, lot expiry, elapsed time, or trend direction). The canonical
 * definition lives in `quality-control/shared` so the overview and the runs
 * registry share one source; it is re-exported here for the overview's consumers.
 */
export {
  QC_ATTENTION_STATUSES,
  type QcAttentionStatus,
} from "../../shared/qcStatus.js";

/** One QC run row. Presentation-ready; stored fields only. */
export interface QcRunRow {
  readonly runId: string;
  readonly status: QualityControlStatus;
  readonly statusLabel: string;
  readonly statusTone: SemanticTone;
  /** Stored review flag: this run's stored status is an attention status. */
  readonly isAttention: boolean;
  readonly scheduledAt: string;
  readonly startedAt: string | null;
  readonly completedAt: string | null;
  /** Most recent stored timestamp: completed → started → scheduled. */
  readonly timestamp: string;
  /** Stored measured value (optional — some runs have none). */
  readonly observedValue: number | null;
  /** Stored human-facing target text (e.g. "70–99 mg/dL"). Never numeric limits. */
  readonly targetDisplay: string;
  /** Stored warning/review note (optional, presentation-safe). */
  readonly warningText: string | null;
  readonly reviewedAt: string | null;
  // Test (optional — a run may not reference a test definition).
  readonly testDefinitionId: string | null;
  readonly testCode: string | null;
  readonly testName: string | null;
  readonly unit: string | null;
  // Control lot (required).
  readonly controlLotId: string;
  readonly lotNumber: string;
  readonly lotName: string;
  // Equipment (required).
  readonly equipmentId: string;
  readonly equipmentName: string;
  readonly equipmentStatus: EquipmentStatus;
  // Organization (required).
  readonly departmentId: string;
  readonly departmentName: string;
  readonly departmentCode: string;
}

/** One control-lot context row (restrained; stored fields only). */
export interface QcLotContext {
  readonly lotId: string;
  readonly lotNumber: string;
  readonly lotName: string;
  readonly status: InventoryStatus;
  readonly statusLabel: string;
  readonly statusTone: SemanticTone;
  /** Stored expiration date (displayed as-is; never compared to the wall clock). */
  readonly expiresAt: string;
  /** Count of test definitions the stored lot covers. */
  readonly testCount: number;
  /** Count of stored QC runs referencing this lot. */
  readonly runCount: number;
}

/** One status-distribution category (stored status counts — never calculated). */
export interface QcStatusCategory {
  readonly status: QualityControlStatus;
  readonly label: string;
  readonly tone: SemanticTone;
  readonly count: number;
  readonly percentage: number | null;
}

/** An option for a filter select. */
export interface QcFilterOption {
  readonly id: string;
  readonly label: string;
}

/**
 * A restrained summary from stored QC fields only. The six status counts map 1:1
 * to canonical `QualityControlStatus` and **sum to the total**. `attention` is an
 * **overlapping** subset (stored status ∈ warning/failed/under-review). No pass
 * rate, failure percentage, compliance score, quality score, trend conclusion, or
 * testing-readiness is ever calculated.
 */
export interface QcSummary {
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
  readonly controlLotsRepresented: number;
}

/** The full, presentation-ready QC overview view model. */
export interface QualityControlOverviewModel {
  readonly runs: readonly QcRunRow[];
  readonly lots: readonly QcLotContext[];
  readonly departments: readonly QcFilterOption[];
  readonly tests: readonly QcFilterOption[];
  readonly equipment: readonly QcFilterOption[];
  readonly controlLots: readonly QcFilterOption[];
  readonly meta: {
    readonly organizationName: string;
    readonly facilityName: string;
    readonly dataContextLabel: string;
    readonly timezone: string;
  };
}

/** Filter state. AND across categories; `all` = no restriction. */
export interface QcFilters {
  readonly department: string;
  readonly status: string;
  readonly test: string;
  readonly equipment: string;
  readonly lot: string;
}

/** Thrown when a required QC relationship cannot resolve. */
export class QualityControlOverviewModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "QualityControlOverviewModelError";
  }
}

/* --------------------------------------------------------------- source ---- */
export interface QualityControlOverviewSource {
  readonly organization: Organization | undefined;
  readonly facility: Facility | undefined;
  readonly departments: readonly Department[];
  readonly qualityControlRuns: readonly QualityControlRun[];
  readonly controlLots: readonly ControlLot[];
  readonly testDefinitions: readonly TestDefinition[];
  readonly equipment: readonly Equipment[];
}
