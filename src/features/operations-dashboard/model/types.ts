/**
 * Operations Overview dashboard — pure view-model contracts.
 *
 * These types describe a **presentation-ready but framework-free** data model:
 * stable keys, labels, numbers, units, semantic tones, abstract indicator keys,
 * entity IDs, and ISO timestamps. There are intentionally **no** React nodes,
 * CSS class names, raw colors, or icon components here — Phase 2B maps these
 * abstract shapes onto components, charts, and tokens.
 *
 * Nothing in this layer performs a clinical calculation: every value is an
 * aggregate over **stored** fictional fields (see docs/PRODUCT_SPEC.md §5).
 */
import type { SemanticTone } from "../../../domain/definitions.js";
import type {
  WorkItemStatus,
  OrderPriority,
  SpecimenStatus,
  SpecimenIntegrity,
  EquipmentStatus,
  OperationalException,
} from "../../../domain/definitions.js";

/* --------------------------------------------------------------- source ---- */
/**
 * Entity types are imported **type-only** (erased at build), so this pure model
 * never pulls Zod or the runtime schema barrel into a bundle.
 */
import type {
  Organization,
  Facility,
  Department,
  StaffUser,
  TestDefinition,
  OrderedTest,
  Specimen,
  WorkItem,
  Result,
  Equipment,
  QualityControlRun,
} from "../../../domain/index.js";

/** The collections the dashboard aggregates. Injected, never imported globally. */
export interface DashboardSource {
  readonly organization: Organization | undefined;
  readonly facility: Facility | undefined;
  readonly departments: readonly Department[];
  readonly staffUsers: readonly StaffUser[];
  readonly testDefinitions: readonly TestDefinition[];
  readonly orderedTests: readonly OrderedTest[];
  readonly specimens: readonly Specimen[];
  readonly workItems: readonly WorkItem[];
  readonly results: readonly Result[];
  readonly equipment: readonly Equipment[];
  readonly qualityControlRuns: readonly QualityControlRun[];
}

/** The deterministic clock anchors — passed in, never read from the wall clock. */
export interface DashboardClock {
  /** `YYYY-MM-DD` "today". */
  readonly today: string;
  /** ISO date-time "now". */
  readonly now: string;
}

/* ------------------------------------------------------------- metadata ---- */
export interface DashboardWindow {
  readonly key: "trailing-14-day";
  readonly days: number;
  /** Inclusive `YYYY-MM-DD` start (today − 13 days). */
  readonly startDate: string;
  /** Inclusive `YYYY-MM-DD` end (today). */
  readonly endDate: string;
  readonly label: string;
}

export interface DashboardMeta {
  readonly organizationName: string;
  readonly facilityName: string;
  readonly dashboardLabel: string;
  readonly dashboardDescription: string;
  readonly today: string;
  readonly now: string;
  readonly timezone: string;
  /** e.g. "Fictional demonstration data". */
  readonly dataContextLabel: string;
  readonly window: DashboardWindow;
}

/* ------------------------------------------------------------------ KPI ---- */
/** Direction of a period-over-period change. `flat` when the delta is zero. */
export type ChangeDirection = "up" | "down" | "flat";

export interface KpiComparison {
  /** Value for the immediately preceding demonstration day. */
  readonly previousValue: number;
  /** current − previous (may be negative). */
  readonly changeAmount: number;
  /** Percentage change vs. the previous value; `null` when previous is 0. */
  readonly changePercent: number | null;
  readonly direction: ChangeDirection;
  readonly contextLabel: string;
}

interface KpiBase {
  readonly key: string;
  readonly label: string;
  readonly description: string;
  readonly value: number;
  readonly unit: string | null;
  readonly tone: SemanticTone;
  readonly contextLabel: string;
}

export interface KpiSpecimensReceived extends KpiBase {
  readonly key: "specimens-received-today";
  /** Present only when the prior demonstration day has data. */
  readonly comparison: KpiComparison | null;
}

export interface KpiPendingAccessioning extends KpiBase {
  readonly key: "pending-accessioning";
  /** Oldest waiting time in whole minutes; `null` when none are waiting. */
  readonly oldestWaitingMinutes: number | null;
  /** Presentation (not clinical) threshold, in minutes, used only for `tone`. */
  readonly warningThresholdMinutes: number;
}

export interface WorkItemStatusCount {
  readonly status: WorkItemStatus;
  readonly label: string;
  readonly count: number;
  readonly tone: SemanticTone;
}

export interface KpiActiveWork extends KpiBase {
  readonly key: "active-work-items";
  readonly byStatus: readonly WorkItemStatusCount[];
  readonly blockedCount: number;
  readonly statCount: number;
  /** Active items whose stored target is earlier than `now`. */
  readonly overdueCount: number;
}

export interface KpiAwaitingReview extends KpiBase {
  readonly key: "awaiting-result-review";
  /** Canonical source of this KPI, for documentation/traceability. */
  readonly source: "result-status";
  /** Subset traceable to a STAT/urgent work item. */
  readonly urgentCount: number;
  /** Oldest waiting time in whole minutes; `null` when not traceable. */
  readonly oldestWaitingMinutes: number | null;
  /** Awaiting-review results whose **stored** interpretation is critical-*. */
  readonly criticalCount: number;
}

export interface KpiTatCompliance extends KpiBase {
  readonly key: "turnaround-compliance";
  /** Compliant completed items in the window. */
  readonly numerator: number;
  /** All eligible completed items in the window. */
  readonly denominator: number;
  /** `value` restated as a fraction, or `null` when denominator is 0. */
  readonly percent: number | null;
}

export interface DashboardKpis {
  readonly specimensReceivedToday: KpiSpecimensReceived;
  readonly pendingAccessioning: KpiPendingAccessioning;
  readonly activeWorkItems: KpiActiveWork;
  readonly awaitingResultReview: KpiAwaitingReview;
  readonly turnaroundCompliance: KpiTatCompliance;
}

/* -------------------------------------------------------- visualizations --- */
export interface DepartmentVolumeCategory {
  readonly departmentId: string;
  readonly code: string;
  readonly label: string;
  readonly count: number;
  /** Share of today's received specimens; `null` when the total is 0. */
  readonly percentage: number | null;
}

export interface DepartmentVolumeSeries {
  readonly key: "specimens-by-department";
  readonly label: string;
  readonly description: string;
  readonly total: number;
  readonly categories: readonly DepartmentVolumeCategory[];
}

export interface TurnaroundTrendPoint {
  readonly date: string;
  readonly completedCount: number;
  readonly compliantCount: number;
  readonly noncompliantCount: number;
  /** Compliance percentage for the day; `null` when nothing completed. */
  readonly compliancePercent: number | null;
  /** Mean completion duration in whole minutes; `null` when nothing completed. */
  readonly averageCompletionMinutes: number | null;
}

export interface TurnaroundTrendSeries {
  readonly key: "turnaround-trend";
  readonly label: string;
  readonly description: string;
  readonly points: readonly TurnaroundTrendPoint[];
}

export interface WorkItemStatusCategory {
  readonly status: WorkItemStatus;
  readonly label: string;
  readonly count: number;
  /** Share of the open workload; `null` when the workload is 0. */
  readonly percentage: number | null;
  readonly tone: SemanticTone;
}

export interface WorkItemStatusSeries {
  readonly key: "work-item-status-distribution";
  readonly label: string;
  readonly description: string;
  /** Open workload only (completed excluded, blocked included). */
  readonly total: number;
  readonly categories: readonly WorkItemStatusCategory[];
}

export interface DashboardVisualizations {
  readonly specimensByDepartment: DepartmentVolumeSeries;
  readonly turnaroundTrend: TurnaroundTrendSeries;
  readonly workItemStatusDistribution: WorkItemStatusSeries;
}

/* ------------------------------------------------------------- attention --- */
/** A limited, deterministic list plus the un-truncated total (no silent caps). */
export interface AttentionList<T> {
  readonly key: string;
  readonly label: string;
  readonly description: string;
  readonly items: readonly T[];
  /** Total matching items before the display `limit` was applied. */
  readonly totalAvailable: number;
  readonly limit: number;
  readonly emptyLabel: string;
  /** Optional presentation caveat (e.g. derived-event limitation). */
  readonly note?: string;
}

export interface PriorityQueueRow {
  readonly workItemId: string;
  readonly specimenId: string;
  readonly accessionNumber: string | null;
  readonly testName: string | null;
  readonly testCode: string | null;
  readonly departmentId: string;
  readonly departmentName: string | null;
  readonly departmentCode: string | null;
  readonly priority: OrderPriority;
  readonly priorityLabel: string;
  readonly status: WorkItemStatus;
  readonly statusLabel: string;
  readonly targetCompletionAt: string | null;
  readonly isOverdue: boolean;
  /** Whole minutes past the stored target when overdue; else 0. */
  readonly minutesOverdue: number;
  /** Whole minutes until the stored target when not overdue; else `null`. */
  readonly minutesUntilDue: number | null;
  readonly assignedStaffName: string | null;
  readonly operationalException: OperationalException | null;
  readonly operationalExceptionLabel: string | null;
  readonly tone: SemanticTone;
}

/** Event types are strictly the four **stored** specimen timestamps. */
export type SpecimenActivityEventType =
  "collected" | "received" | "accessioned" | "completed";

export interface SpecimenActivityRow {
  readonly key: string;
  readonly specimenId: string;
  readonly accessionNumber: string | null;
  readonly eventType: SpecimenActivityEventType;
  readonly eventLabel: string;
  readonly timestamp: string;
  readonly departmentId: string;
  readonly departmentName: string | null;
  readonly departmentCode: string | null;
  readonly specimenStatus: SpecimenStatus;
  readonly specimenStatusLabel: string;
  readonly integrity: SpecimenIntegrity;
  readonly integrityLabel: string;
  readonly tone: SemanticTone;
}

export interface EquipmentAttentionRow {
  readonly equipmentId: string;
  readonly name: string;
  readonly model: string;
  readonly departmentId: string;
  readonly departmentName: string | null;
  readonly departmentCode: string | null;
  readonly status: EquipmentStatus;
  readonly statusLabel: string;
  readonly lastCommunicationAt: string | null;
  readonly nextMaintenanceAt: string | null;
  readonly reason: string;
  readonly tone: SemanticTone;
}

export type ExceptionKind =
  "critical-result" | "work-item-exception" | "rejected-specimen" | "qc-run";

export interface ExceptionFeedItem {
  readonly key: string;
  readonly kind: ExceptionKind;
  /** Higher = more severe. Derived from the item's semantic tone. */
  readonly severity: number;
  readonly severityLabel: string;
  readonly label: string;
  readonly description: string;
  readonly relatedEntityType: "result" | "workItem" | "specimen" | "qcRun";
  readonly relatedEntityId: string;
  readonly timestamp: string | null;
  readonly tone: SemanticTone;
  /** Abstract, non-color indicator key (icon resolved later by the UI). */
  readonly indicatorKey: string;
  /** True when a future action on this item would be presentation-only. */
  readonly presentationOnly: boolean;
}

export interface DashboardAttention {
  readonly priorityWorkQueue: AttentionList<PriorityQueueRow>;
  readonly recentSpecimenActivity: AttentionList<SpecimenActivityRow>;
  readonly equipmentAttention: AttentionList<EquipmentAttentionRow>;
  readonly criticalExceptions: AttentionList<ExceptionFeedItem>;
}

/* ------------------------------------------------------------ top model ---- */
export interface OperationsDashboardModel {
  readonly meta: DashboardMeta;
  readonly kpis: DashboardKpis;
  readonly visualizations: DashboardVisualizations;
  readonly attention: DashboardAttention;
}

/** Thrown when required organization/facility metadata is absent. */
export class DashboardModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DashboardModelError";
  }
}
