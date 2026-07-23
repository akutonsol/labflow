/**
 * Quality Control Run Detail — pure, read-only, presentation-ready contracts.
 *
 * A read-only projection of ONE stored fictional quality-control run and its
 * stored relationships. **The observed value, target context, and status are
 * stored independently — the status is never calculated** (no Westgard rules, no
 * mean/SD/control-limit computation, no pass/fail evaluation). `observedValue` and
 * `targetDisplay` are copied verbatim; the target is never parsed into bounds.
 * Attention membership is decided ONLY by the stored status. The detail projects
 * **no** patient/order/specimen/result/work-item data. No React/CSS/colors/icons;
 * entity types are imported type-only so no Zod reaches a browser bundle.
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

/** Header identity for the QC run record. */
export interface QcRunDetailIdentity {
  readonly runId: string;
  readonly status: QualityControlStatus;
  readonly statusLabel: string;
  readonly statusTone: SemanticTone;
  readonly isAttention: boolean;
  readonly testCode: string | null;
  readonly testName: string | null;
  readonly equipmentName: string;
  readonly lotNumber: string;
}

/** QC measurement facts (section A). Stored, independent of the status. */
export interface QcRunMeasurement {
  readonly observedValue: number | null;
  readonly unit: string | null;
  readonly targetDisplay: string;
  readonly status: QualityControlStatus;
  readonly statusLabel: string;
  readonly statusTone: SemanticTone;
  readonly warningText: string | null;
}

/** Test-definition context (section B). OPTIONAL relationship. */
export interface QcRunTestContext {
  readonly testDefinitionId: string | null;
  readonly testCode: string | null;
  readonly testName: string | null;
  readonly unit: string | null;
}

/** Control-lot context (section B). Required relationship; stored fields only. */
export interface QcRunLotContext {
  readonly lotId: string;
  readonly lotNumber: string;
  readonly lotName: string;
  readonly manufacturer: string;
  readonly status: InventoryStatus;
  readonly statusLabel: string;
  readonly statusTone: SemanticTone;
  /** Stored expiration date (displayed as-is; never compared to the wall clock). */
  readonly expiresAt: string;
}

/** Equipment context (section C). Required relationship; stored fields only. */
export interface QcRunEquipmentContext {
  readonly equipmentId: string;
  readonly name: string;
  readonly model: string | null;
  readonly manufacturer: string | null;
  readonly serialNumber: string | null;
  readonly status: EquipmentStatus;
  readonly statusLabel: string;
  readonly statusTone: SemanticTone;
}

/** Organizational routing (section C). Required relationships. */
export interface QcRunRouting {
  readonly departmentName: string;
  readonly departmentCode: string;
  readonly facilityName: string;
  readonly organizationName: string;
}

/**
 * Stored review context (section D). Present ONLY when a stored `reviewedById`
 * exists. The reviewer is a fictional display name + role — never an approver/
 * authorizer/signer, and never inferred from `reviewedAt`.
 */
export interface QcRunReviewContext {
  readonly reviewerId: string;
  readonly reviewerName: string | null;
  readonly reviewerRole: string | null;
  readonly reviewedAt: string | null;
}

/** One derived, read-only activity event (from a stored timestamp). */
export interface QcRunActivityEvent {
  readonly key: string;
  readonly title: string;
  readonly description: string;
  readonly timestamp: string;
  readonly relatedEntityId: string;
  readonly relatedEntityType: "qualityControlRun" | "review";
  readonly tone: SemanticTone;
  readonly indicatorKey: string;
  /** Reviewer attribution — set ONLY on the Reviewed event when both exist. */
  readonly actor: string | null;
}

/** The full, presentation-ready QC run detail model. */
export interface QualityControlRunDetailModel {
  readonly identity: QcRunDetailIdentity;
  readonly measurement: QcRunMeasurement;
  readonly test: QcRunTestContext;
  readonly lot: QcRunLotContext;
  readonly equipment: QcRunEquipmentContext;
  readonly routing: QcRunRouting;
  readonly review: QcRunReviewContext | null;
  readonly activity: readonly QcRunActivityEvent[];
  readonly meta: {
    readonly organizationName: string;
    readonly facilityName: string;
    readonly dataContextLabel: string;
    readonly timezone: string;
  };
}

/** Lookup result: found or an intentional not-found (never a fabricated run). */
export type QualityControlRunDetailLookup =
  | { readonly kind: "found"; readonly model: QualityControlRunDetailModel }
  | { readonly kind: "not-found"; readonly runId: string };

/** Thrown when a required QC-run relationship cannot resolve. */
export class QualityControlRunDetailModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "QualityControlRunDetailModelError";
  }
}

/* --------------------------------------------------------------- source ---- */
export interface QualityControlRunDetailSource {
  readonly organization: Organization | undefined;
  readonly facility: Facility | undefined;
  readonly departments: readonly Department[];
  readonly qualityControlRuns: readonly QualityControlRun[];
  readonly controlLots: readonly ControlLot[];
  readonly testDefinitions: readonly TestDefinition[];
  readonly equipment: readonly Equipment[];
  readonly staffUsers: readonly StaffUser[];
}
