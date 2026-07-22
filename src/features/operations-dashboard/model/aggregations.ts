/**
 * Pure aggregations for the operations dashboard.
 *
 * Each builder turns injected source collections + a deterministic clock into
 * one part of the view model. Labels and tones come from the lightweight domain
 * metadata (never hand-written); numbers come from **stored** fixture fields.
 * No function here interprets a result value, computes criticality, or performs
 * any clinical/QC calculation — see docs/PRODUCT_SPEC.md and DEMO_DATA.md.
 */
import {
  WORK_ITEM_STATUS_METADATA,
  SPECIMEN_STATUS_METADATA,
  SPECIMEN_INTEGRITY_METADATA,
  EQUIPMENT_STATUS_METADATA,
  RESULT_INTERPRETATION_METADATA,
  OPERATIONAL_EXCEPTION_METADATA,
  ORDER_PRIORITY_METADATA,
  QUALITY_CONTROL_STATUS_METADATA,
  WORK_ITEM_STATUS_VALUES,
  type ResultInterpretation,
} from "../../../domain/definitions.js";
import type {
  Department,
  StaffUser,
  TestDefinition,
  OrderedTest,
  Specimen,
  WorkItem,
  Result,
} from "../../../domain/index.js";
import { datePart } from "../../../demo/clock.js";
import type {
  DashboardClock,
  DashboardSource,
  KpiSpecimensReceived,
  KpiPendingAccessioning,
  KpiActiveWork,
  KpiAwaitingReview,
  KpiTatCompliance,
  KpiComparison,
  DepartmentVolumeSeries,
  DepartmentVolumeCategory,
  TurnaroundTrendSeries,
  TurnaroundTrendPoint,
  WorkItemStatusSeries,
  WorkItemStatusCategory,
  WorkItemStatusCount,
  AttentionList,
  PriorityQueueRow,
  SpecimenActivityRow,
  SpecimenActivityEventType,
  EquipmentAttentionRow,
  ExceptionFeedItem,
} from "./types.js";
import {
  averageOf,
  countBy,
  dueStateOf,
  indexById,
  isActiveWorkItem,
  isOnDate,
  minutesBetween,
  percentageOf,
  priorityRank,
  severityLabel,
  toneSeverity,
  trailingDateWindow,
  windowStartDate,
  workItemUrgencyRank,
} from "./selectors.js";

/* -------------------------------------------------------- tunable limits --- */
/** Documented display limits and presentation thresholds (not clinical). */
export const DASHBOARD_CONSTANTS = {
  windowDays: 14,
  priorityQueueLimit: 6,
  recentActivityLimit: 6,
  equipmentAttentionLimit: 6,
  exceptionFeedLimit: 8,
  /**
   * Presentation-only threshold for the pending-accessioning KPI tone. It is an
   * arbitrary demonstration value — **not** a clinical or regulatory standard.
   */
  pendingAccessioningWarningMinutes: 120,
} as const;

/* -------------------------------------------------------------- lookups ---- */
export interface Lookups {
  readonly departmentsById: ReadonlyMap<string, Department>;
  readonly staffById: ReadonlyMap<string, StaffUser>;
  readonly testDefById: ReadonlyMap<string, TestDefinition>;
  readonly orderedTestById: ReadonlyMap<string, OrderedTest>;
  readonly specimensById: ReadonlyMap<string, Specimen>;
}

export function buildLookups(source: DashboardSource): Lookups {
  return {
    departmentsById: indexById(source.departments),
    staffById: indexById(source.staffUsers),
    testDefById: indexById(source.testDefinitions),
    orderedTestById: indexById(source.orderedTests),
    specimensById: indexById(source.specimens),
  };
}

function departmentName(lookups: Lookups, id: string): string | null {
  return lookups.departmentsById.get(id)?.name ?? null;
}
function departmentCode(lookups: Lookups, id: string): string | null {
  return lookups.departmentsById.get(id)?.code ?? null;
}
function testDefForWorkItem(
  lookups: Lookups,
  workItem: WorkItem,
): TestDefinition | undefined {
  const ordered = lookups.orderedTestById.get(workItem.orderedTestId);
  return ordered
    ? lookups.testDefById.get(ordered.testDefinitionId)
    : undefined;
}

/* ================================================================= KPIs ==== */

export function buildSpecimensReceivedKpi(
  source: DashboardSource,
  clock: DashboardClock,
): KpiSpecimensReceived {
  const received = source.specimens.filter((s) => s.receivedAt !== undefined);
  const value = received.filter((s) =>
    isOnDate(s.receivedAt, clock.today),
  ).length;

  const [previousDate] = trailingDateWindow(clock.today, 2); // yesterday
  const previousValue = received.filter((s) =>
    isOnDate(s.receivedAt, previousDate!),
  ).length;
  const hasHistory = received.some(
    (s) => datePart(s.receivedAt!) < clock.today,
  );

  let comparison: KpiComparison | null = null;
  if (hasHistory) {
    const changeAmount = value - previousValue;
    comparison = {
      previousValue,
      changeAmount,
      changePercent: percentageOf(changeAmount, previousValue),
      direction: changeAmount > 0 ? "up" : changeAmount < 0 ? "down" : "flat",
      contextLabel: "vs. previous day",
    };
  }

  return {
    key: "specimens-received-today",
    label: "Specimens received today",
    description:
      "Specimens whose stored received timestamp falls on the demonstration date.",
    value,
    unit: "specimens",
    tone: value === 0 ? "neutral" : "info",
    contextLabel: "Received today",
    comparison,
  };
}

export function buildPendingAccessioningKpi(
  source: DashboardSource,
  clock: DashboardClock,
): KpiPendingAccessioning {
  const waiting = source.specimens.filter(
    (s) =>
      s.status === "received" &&
      s.receivedAt !== undefined &&
      s.accessionedAt === undefined,
  );
  const value = waiting.length;

  let oldestWaitingMinutes: number | null = null;
  for (const s of waiting) {
    const mins = minutesBetween(s.receivedAt!, clock.now);
    if (oldestWaitingMinutes === null || mins > oldestWaitingMinutes) {
      oldestWaitingMinutes = mins;
    }
  }

  const threshold = DASHBOARD_CONSTANTS.pendingAccessioningWarningMinutes;
  const overThreshold =
    oldestWaitingMinutes !== null && oldestWaitingMinutes > threshold;

  return {
    key: "pending-accessioning",
    label: "Pending accessioning",
    description:
      "Received specimens that do not yet have a stored accession timestamp.",
    value,
    unit: "specimens",
    tone: value === 0 ? "neutral" : overThreshold ? "warning" : "info",
    contextLabel: "Awaiting accessioning",
    oldestWaitingMinutes,
    warningThresholdMinutes: threshold,
  };
}

export function buildActiveWorkKpi(
  source: DashboardSource,
  clock: DashboardClock,
): KpiActiveWork {
  const active = source.workItems.filter((w) => isActiveWorkItem(w.status));

  const byStatus: WorkItemStatusCount[] = WORK_ITEM_STATUS_VALUES.filter(
    (status) => isActiveWorkItem(status),
  ).map((status) => {
    const meta = WORK_ITEM_STATUS_METADATA[status];
    return {
      status,
      label: meta.label,
      count: active.filter((w) => w.status === status).length,
      tone: meta.tone,
    };
  });

  const blockedCount = active.filter((w) => w.status === "blocked").length;
  const statCount = active.filter((w) => w.priority === "stat").length;
  const overdueCount = active.filter(
    (w) => dueStateOf(w.targetCompletionAt, clock.now).isOverdue,
  ).length;

  return {
    key: "active-work-items",
    label: "Active work items",
    description:
      "Work items in an open state (queued, assigned, in progress, awaiting review, or blocked).",
    value: active.length,
    unit: "items",
    tone:
      active.length === 0 ? "neutral" : overdueCount > 0 ? "warning" : "info",
    contextLabel: "In progress now",
    byStatus,
    blockedCount,
    statCount,
    overdueCount,
  };
}

export function buildAwaitingReviewKpi(
  source: DashboardSource,
  clock: DashboardClock,
  lookups: Lookups,
): KpiAwaitingReview {
  const awaiting = source.results.filter((r) => r.status === "awaiting-review");
  const value = awaiting.length;

  const workItemPriority = (result: Result): string | undefined =>
    source.workItems.find((w) => w.id === result.workItemId)?.priority;

  const urgentCount = awaiting.filter((r) => {
    const p = workItemPriority(r);
    return p === "stat" || p === "urgent";
  }).length;

  let oldestWaitingMinutes: number | null = null;
  for (const r of awaiting) {
    const stamp = r.reviewedAt ?? r.enteredAt;
    if (!stamp) continue;
    const mins = minutesBetween(stamp, clock.now);
    if (oldestWaitingMinutes === null || mins > oldestWaitingMinutes) {
      oldestWaitingMinutes = mins;
    }
  }

  const criticalCount = awaiting.filter((r) =>
    isCriticalInterpretation(r.interpretation),
  ).length;

  void lookups; // reserved for future name resolution; kept for a stable signature

  return {
    key: "awaiting-result-review",
    label: "Awaiting result review",
    description:
      "Result records whose stored status is awaiting review (the single canonical source).",
    value,
    unit: "results",
    tone: value === 0 ? "neutral" : "warning",
    contextLabel: "Needs review",
    source: "result-status",
    urgentCount,
    oldestWaitingMinutes,
    criticalCount,
  };
}

export function buildTurnaroundComplianceKpi(
  source: DashboardSource,
  clock: DashboardClock,
): KpiTatCompliance {
  const startDate = windowStartDate(
    clock.today,
    DASHBOARD_CONSTANTS.windowDays,
  );
  const eligible = source.workItems.filter(
    (w) =>
      w.status === "completed" &&
      w.completedAt !== undefined &&
      w.targetCompletionAt !== undefined &&
      datePart(w.completedAt) >= startDate &&
      datePart(w.completedAt) <= clock.today,
  );
  const denominator = eligible.length;
  const numerator = eligible.filter(
    (w) => minutesBetween(w.completedAt!, w.targetCompletionAt!) >= 0,
  ).length;

  const percent = percentageOf(numerator, denominator);

  return {
    key: "turnaround-compliance",
    label: "Turnaround-time compliance",
    description:
      "Share of completed work items in the trailing window whose stored completion met the stored target. Fictional operational target — not a regulatory threshold.",
    value: percent ?? 0,
    unit: "%",
    tone: complianceTone(percent),
    contextLabel: `Last ${DASHBOARD_CONSTANTS.windowDays} days`,
    numerator,
    denominator,
    percent,
  };
}

function complianceTone(percent: number | null) {
  if (percent === null) return "neutral" as const;
  if (percent >= 95) return "success" as const;
  if (percent >= 85) return "warning" as const;
  return "danger" as const;
}

function isCriticalInterpretation(value: ResultInterpretation): boolean {
  return value === "critical-low" || value === "critical-high";
}

/* ======================================================= visualizations ==== */

export function buildSpecimensByDepartment(
  source: DashboardSource,
  clock: DashboardClock,
): DepartmentVolumeSeries {
  const todaysReceived = source.specimens.filter((s) =>
    isOnDate(s.receivedAt, clock.today),
  );
  const total = todaysReceived.length;
  const counts = countBy(todaysReceived, (s) => s.departmentId);

  // Canonical department order = the fixtures' declared order (stable colors).
  const categories: DepartmentVolumeCategory[] = source.departments.map(
    (dept) => {
      const count = counts.get(dept.id) ?? 0;
      return {
        departmentId: dept.id,
        code: dept.code,
        label: dept.name,
        count,
        percentage: percentageOf(count, total),
      };
    },
  );

  return {
    key: "specimens-by-department",
    label: "Specimens by department",
    description: "Today's received specimens grouped by owning department.",
    total,
    categories,
  };
}

export function buildTurnaroundTrend(
  source: DashboardSource,
  clock: DashboardClock,
): TurnaroundTrendSeries {
  const dates = trailingDateWindow(clock.today, DASHBOARD_CONSTANTS.windowDays);
  const completed = source.workItems.filter(
    (w) =>
      w.status === "completed" &&
      w.completedAt !== undefined &&
      w.targetCompletionAt !== undefined,
  );

  const points: TurnaroundTrendPoint[] = dates.map((date) => {
    const onDay = completed.filter((w) => datePart(w.completedAt!) === date);
    const compliantCount = onDay.filter(
      (w) => minutesBetween(w.completedAt!, w.targetCompletionAt!) >= 0,
    ).length;
    const durations = onDay.map((w) =>
      minutesBetween(w.queuedAt, w.completedAt!),
    );
    return {
      date,
      completedCount: onDay.length,
      compliantCount,
      noncompliantCount: onDay.length - compliantCount,
      compliancePercent: percentageOf(compliantCount, onDay.length),
      averageCompletionMinutes: averageOf(durations),
    };
  });

  return {
    key: "turnaround-trend",
    label: "Turnaround-time trend",
    description: `Daily completed work and target compliance across the trailing ${DASHBOARD_CONSTANTS.windowDays}-day window.`,
    points,
  };
}

export function buildWorkItemStatusDistribution(
  source: DashboardSource,
): WorkItemStatusSeries {
  const open = source.workItems.filter((w) => isActiveWorkItem(w.status));
  const total = open.length;
  const counts = countBy(open, (w) => w.status);

  const categories: WorkItemStatusCategory[] = WORK_ITEM_STATUS_VALUES.filter(
    (status) => isActiveWorkItem(status),
  ).map((status) => {
    const meta = WORK_ITEM_STATUS_METADATA[status];
    const count = counts.get(status) ?? 0;
    return {
      status,
      label: meta.label,
      count,
      percentage: percentageOf(count, total),
      tone: meta.tone,
    };
  });

  return {
    key: "work-item-status-distribution",
    label: "Work-item status distribution",
    description:
      "Shape of the open workload (completed excluded, blocked included).",
    total,
    categories,
  };
}

/* ============================================================ attention ==== */

export function buildPriorityWorkQueue(
  source: DashboardSource,
  clock: DashboardClock,
  lookups: Lookups,
): AttentionList<PriorityQueueRow> {
  const active = source.workItems.filter((w) => isActiveWorkItem(w.status));

  const rows: PriorityQueueRow[] = active.map((w) => {
    const due = dueStateOf(w.targetCompletionAt, clock.now);
    const specimen = lookups.specimensById.get(w.specimenId);
    const testDef = testDefForWorkItem(lookups, w);
    const exceptionMeta = w.operationalException
      ? OPERATIONAL_EXCEPTION_METADATA[w.operationalException]
      : null;
    return {
      workItemId: w.id,
      specimenId: w.specimenId,
      accessionNumber: specimen?.accessionNumber ?? null,
      testName: testDef?.name ?? null,
      testCode: testDef?.code ?? null,
      departmentId: w.departmentId,
      departmentName: departmentName(lookups, w.departmentId),
      departmentCode: departmentCode(lookups, w.departmentId),
      priority: w.priority,
      priorityLabel: ORDER_PRIORITY_METADATA[w.priority].label,
      status: w.status,
      statusLabel: WORK_ITEM_STATUS_METADATA[w.status].label,
      targetCompletionAt: w.targetCompletionAt ?? null,
      isOverdue: due.isOverdue,
      minutesOverdue: due.minutesOverdue,
      minutesUntilDue: due.minutesUntilDue,
      assignedStaffName: w.assignedUserId
        ? (lookups.staffById.get(w.assignedUserId)?.displayName ?? null)
        : null,
      operationalException: w.operationalException ?? null,
      operationalExceptionLabel: exceptionMeta?.label ?? null,
      tone: exceptionMeta?.tone ?? WORK_ITEM_STATUS_METADATA[w.status].tone,
    };
  });

  const sorted = [...rows].sort(comparePriorityQueue);

  return {
    key: "priority-work-queue",
    label: "Priority work queue",
    description:
      "Most urgent active work items — STAT first, overdue before on-target.",
    items: sorted.slice(0, DASHBOARD_CONSTANTS.priorityQueueLimit),
    totalAvailable: sorted.length,
    limit: DASHBOARD_CONSTANTS.priorityQueueLimit,
    emptyLabel: "No active work items",
  };
}

/**
 * Ordering: priority (STAT→urgent→routine) → overdue before on-target →
 * operational urgency of the status → earliest target → stable id tie-break.
 */
function comparePriorityQueue(
  a: PriorityQueueRow,
  b: PriorityQueueRow,
): number {
  const pr = priorityRank(a.priority) - priorityRank(b.priority);
  if (pr !== 0) return pr;
  if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
  const ur = workItemUrgencyRank(a.status) - workItemUrgencyRank(b.status);
  if (ur !== 0) return ur;
  const at = a.targetCompletionAt ?? "￿";
  const bt = b.targetCompletionAt ?? "￿";
  if (at !== bt) return at < bt ? -1 : 1;
  return a.workItemId < b.workItemId ? -1 : a.workItemId > b.workItemId ? 1 : 0;
}

const SPECIMEN_EVENTS: readonly {
  type: SpecimenActivityEventType;
  field: "collectedAt" | "receivedAt" | "accessionedAt" | "completedAt";
  label: string;
}[] = [
  { type: "collected", field: "collectedAt", label: "Collected" },
  { type: "received", field: "receivedAt", label: "Received" },
  { type: "accessioned", field: "accessionedAt", label: "Accessioned" },
  { type: "completed", field: "completedAt", label: "Completed" },
];

export function buildRecentSpecimenActivity(
  source: DashboardSource,
  lookups: Lookups,
): AttentionList<SpecimenActivityRow> {
  const rows: SpecimenActivityRow[] = [];
  for (const s of source.specimens) {
    const statusMeta = SPECIMEN_STATUS_METADATA[s.status];
    const integrityMeta = SPECIMEN_INTEGRITY_METADATA[s.integrity];
    for (const ev of SPECIMEN_EVENTS) {
      const timestamp = s[ev.field];
      if (timestamp === undefined) continue;
      rows.push({
        key: `${s.id}:${ev.type}`,
        specimenId: s.id,
        accessionNumber: s.accessionNumber,
        eventType: ev.type,
        eventLabel: ev.label,
        timestamp,
        departmentId: s.departmentId,
        departmentName: departmentName(lookups, s.departmentId),
        departmentCode: departmentCode(lookups, s.departmentId),
        specimenStatus: s.status,
        specimenStatusLabel: statusMeta.label,
        integrity: s.integrity,
        integrityLabel: integrityMeta.label,
        tone: statusMeta.tone,
      });
    }
  }

  const sorted = [...rows].sort(compareSpecimenActivity);

  return {
    key: "recent-specimen-activity",
    label: "Recent specimen activity",
    description: "Latest specimen events across the laboratory.",
    items: sorted.slice(0, DASHBOARD_CONSTANTS.recentActivityLimit),
    totalAvailable: sorted.length,
    limit: DASHBOARD_CONSTANTS.recentActivityLimit,
    emptyLabel: "No recent specimen activity",
    note: "Presentation view derived only from stored specimen timestamps; rejection has no dedicated timestamp and emits no synthetic event.",
  };
}

const EVENT_ORDER: Readonly<Record<SpecimenActivityEventType, number>> = {
  completed: 0,
  accessioned: 1,
  received: 2,
  collected: 3,
};

function compareSpecimenActivity(
  a: SpecimenActivityRow,
  b: SpecimenActivityRow,
): number {
  const ta = minutesBetween(b.timestamp, a.timestamp); // >0 when a is later
  if (ta !== 0) return ta > 0 ? -1 : 1;
  if (a.accessionNumber !== b.accessionNumber) {
    return (a.accessionNumber ?? "") < (b.accessionNumber ?? "") ? -1 : 1;
  }
  const eo = EVENT_ORDER[a.eventType] - EVENT_ORDER[b.eventType];
  if (eo !== 0) return eo;
  return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
}

const EQUIPMENT_ATTENTION_STATUSES = new Set([
  "offline",
  "warning",
  "maintenance",
]);
const EQUIPMENT_SEVERITY_RANK: Readonly<Record<string, number>> = {
  offline: 0,
  warning: 1,
  maintenance: 2,
};
const EQUIPMENT_REASON: Readonly<Record<string, string>> = {
  offline: "Offline — not reporting to the network.",
  warning: "Reported a warning — needs attention.",
  maintenance: "In scheduled maintenance.",
};

export function buildEquipmentAttention(
  source: DashboardSource,
  lookups: Lookups,
): AttentionList<EquipmentAttentionRow> {
  const flagged = source.equipment.filter((e) =>
    EQUIPMENT_ATTENTION_STATUSES.has(e.status),
  );

  const rows: EquipmentAttentionRow[] = flagged.map((e) => ({
    equipmentId: e.id,
    name: e.name,
    model: e.model,
    departmentId: e.departmentId,
    departmentName: departmentName(lookups, e.departmentId),
    departmentCode: departmentCode(lookups, e.departmentId),
    status: e.status,
    statusLabel: EQUIPMENT_STATUS_METADATA[e.status].label,
    lastCommunicationAt: e.lastCommunicationAt ?? null,
    nextMaintenanceAt: e.nextMaintenanceAt ?? null,
    reason: EQUIPMENT_REASON[e.status] ?? "Needs attention.",
    tone: EQUIPMENT_STATUS_METADATA[e.status].tone,
  }));

  const sorted = [...rows].sort(compareEquipment);

  return {
    key: "equipment-attention",
    label: "Equipment attention",
    description:
      "Instruments reporting offline, warning, or maintenance states.",
    items: sorted.slice(0, DASHBOARD_CONSTANTS.equipmentAttentionLimit),
    totalAvailable: sorted.length,
    limit: DASHBOARD_CONSTANTS.equipmentAttentionLimit,
    emptyLabel: "All instruments nominal",
  };
}

function compareEquipment(
  a: EquipmentAttentionRow,
  b: EquipmentAttentionRow,
): number {
  const sr =
    (EQUIPMENT_SEVERITY_RANK[a.status] ?? 9) -
    (EQUIPMENT_SEVERITY_RANK[b.status] ?? 9);
  if (sr !== 0) return sr;
  const an = a.nextMaintenanceAt ?? "￿";
  const bn = b.nextMaintenanceAt ?? "￿";
  if (an !== bn) return an < bn ? -1 : 1;
  return a.equipmentId < b.equipmentId
    ? -1
    : a.equipmentId > b.equipmentId
      ? 1
      : 0;
}

export function buildCriticalExceptions(
  source: DashboardSource,
): AttentionList<ExceptionFeedItem> {
  const items: ExceptionFeedItem[] = [];

  // Critical results — stored interpretation only, never inferred from a value.
  for (const r of source.results) {
    if (!isCriticalInterpretation(r.interpretation)) continue;
    const meta = RESULT_INTERPRETATION_METADATA[r.interpretation];
    items.push({
      key: `critical-result:${r.id}`,
      kind: "critical-result",
      severity: toneSeverity(meta.tone),
      severityLabel: severityLabel(toneSeverity(meta.tone)),
      label: `Critical result — ${meta.label}`,
      description: "Stored critical interpretation flag (demonstration data).",
      relatedEntityType: "result",
      relatedEntityId: r.id,
      timestamp: r.reviewedAt ?? r.enteredAt ?? null,
      tone: meta.tone,
      indicatorKey: meta.indicator,
      presentationOnly: true,
    });
  }

  // Operational exceptions on active work items.
  for (const w of source.workItems) {
    if (!w.operationalException || !isActiveWorkItem(w.status)) continue;
    const meta = OPERATIONAL_EXCEPTION_METADATA[w.operationalException];
    items.push({
      key: `work-item-exception:${w.id}`,
      kind: "work-item-exception",
      severity: toneSeverity(meta.tone),
      severityLabel: severityLabel(toneSeverity(meta.tone)),
      label: `Work item — ${meta.label}`,
      description: meta.description,
      relatedEntityType: "workItem",
      relatedEntityId: w.id,
      timestamp: w.targetCompletionAt ?? w.startedAt ?? w.queuedAt,
      tone: meta.tone,
      indicatorKey: meta.indicator,
      presentationOnly: true,
    });
  }

  // Rejected specimens.
  for (const s of source.specimens) {
    if (s.status !== "rejected") continue;
    const integrityMeta = SPECIMEN_INTEGRITY_METADATA[s.integrity];
    const timestamp =
      s.completedAt ?? s.accessionedAt ?? s.receivedAt ?? s.collectedAt ?? null;
    items.push({
      key: `rejected-specimen:${s.id}`,
      kind: "rejected-specimen",
      severity: toneSeverity("danger"),
      severityLabel: severityLabel(toneSeverity("danger")),
      label: `Rejected specimen — ${integrityMeta.label}`,
      description: s.rejectionReason ?? "Specimen rejected (see integrity).",
      relatedEntityType: "specimen",
      relatedEntityId: s.id,
      timestamp,
      tone: "danger",
      indicatorKey: integrityMeta.indicator,
      presentationOnly: true,
    });
  }

  // QC runs needing attention.
  for (const q of source.qualityControlRuns) {
    if (
      q.status !== "failed" &&
      q.status !== "warning" &&
      q.status !== "under-review"
    ) {
      continue;
    }
    const meta = QUALITY_CONTROL_STATUS_METADATA[q.status];
    items.push({
      key: `qc-run:${q.id}`,
      kind: "qc-run",
      severity: toneSeverity(meta.tone),
      severityLabel: severityLabel(toneSeverity(meta.tone)),
      label: `QC run — ${meta.label}`,
      description: q.warningText ?? meta.description,
      relatedEntityType: "qcRun",
      relatedEntityId: q.id,
      timestamp: q.completedAt ?? q.startedAt ?? q.scheduledAt,
      tone: meta.tone,
      indicatorKey: meta.tone === "danger" ? "shield-alert" : "flag",
      presentationOnly: true,
    });
  }

  const sorted = [...items].sort(compareException);

  return {
    key: "critical-exceptions",
    label: "Critical & operational exceptions",
    description:
      "Combined attention feed: critical results, work-item exceptions, rejected specimens, and QC runs.",
    items: sorted.slice(0, DASHBOARD_CONSTANTS.exceptionFeedLimit),
    totalAvailable: sorted.length,
    limit: DASHBOARD_CONSTANTS.exceptionFeedLimit,
    emptyLabel: "Nothing needs attention",
  };
}

/** Severity desc → recency desc (missing timestamp last) → stable key. */
function compareException(a: ExceptionFeedItem, b: ExceptionFeedItem): number {
  if (a.severity !== b.severity) return b.severity - a.severity;
  if (a.timestamp !== b.timestamp) {
    if (a.timestamp === null) return 1; // missing timestamps sort last
    if (b.timestamp === null) return -1;
    // Newer first: minutesBetween(b, a) > 0 when a is the later timestamp.
    return minutesBetween(b.timestamp, a.timestamp) > 0 ? -1 : 1;
  }
  return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
}
