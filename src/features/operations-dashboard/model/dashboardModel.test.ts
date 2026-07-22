/// <reference types="node" />
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type {
  Department,
  Equipment,
  Facility,
  Organization,
  OrderedTest,
  QualityControlRun,
  Result,
  Specimen,
  StaffUser,
  TestDefinition,
  WorkItem,
} from "../../../domain/index.js";
import type { DashboardClock, DashboardSource } from "./types.js";
import { DashboardModelError } from "./types.js";
import { buildOperationsDashboardModel } from "./buildDashboardModel.js";
import { buildDemoOperationsDashboardModel } from "./demoAdapter.js";
import { WORK_ITEM_STATUS_METADATA } from "../../../domain/definitions.js";

/* ------------------------------------------------------------ factories ---- */

const CLOCK: DashboardClock = {
  today: "2026-07-21",
  now: "2026-07-21T09:30:00-05:00",
};

const ORG: Organization = {
  id: "ORG-DEMO-001",
  name: "Northstar Diagnostics",
  code: "NSD",
  primaryFacilityId: "FAC-DEMO-001",
  facilityIds: ["FAC-DEMO-001"],
};
const FAC: Facility = {
  id: "FAC-DEMO-001",
  organizationId: "ORG-DEMO-001",
  name: "Northstar Central Laboratory",
  code: "NCL",
  type: "central-laboratory",
  address: {
    line1: "1 Demo Way",
    city: "Northgate",
    region: "MN",
    postalCode: "55401",
    country: "USA",
  },
  timezone: "America/Chicago",
  departmentIds: [],
  active: true,
};

const DEP_DEFS: readonly [string, string, string, Department["discipline"]][] =
  [
    ["DEP-DEMO-HEM", "HEM", "Hematology", "hematology"],
    ["DEP-DEMO-CHE", "CHE", "Clinical Chemistry", "clinical-chemistry"],
    ["DEP-DEMO-MIC", "MIC", "Microbiology", "microbiology"],
    ["DEP-DEMO-MOL", "MOL", "Molecular Diagnostics", "molecular-diagnostics"],
    ["DEP-DEMO-IMM", "IMM", "Immunology", "immunology"],
    ["DEP-DEMO-HIS", "HIS", "Histopathology", "histopathology"],
  ];
const DEPARTMENTS: readonly Department[] = DEP_DEFS.map(
  ([id, code, name, discipline]) => ({
    id,
    facilityId: "FAC-DEMO-001",
    name,
    code,
    discipline,
    active: true,
  }),
);

function makeSource(overrides: Partial<DashboardSource> = {}): DashboardSource {
  return {
    organization: ORG,
    facility: FAC,
    departments: DEPARTMENTS,
    staffUsers: [],
    testDefinitions: [],
    orderedTests: [],
    specimens: [],
    workItems: [],
    results: [],
    equipment: [],
    qualityControlRuns: [],
    ...overrides,
  };
}

let seq = 0;
function nextId(prefix: string): string {
  seq += 1;
  return `${prefix}-${String(seq).padStart(6, "0")}`;
}

function specimen(o: Partial<Specimen> = {}): Specimen {
  return {
    id: o.id ?? nextId("SPC-DEMO"),
    accessionNumber: o.accessionNumber ?? nextId("ACC-DEMO"),
    orderId: "ORD-DEMO-00001",
    patientId: "PT-DEMO-0001",
    specimenType: "serum",
    containerType: "sst",
    status: o.status ?? "received",
    integrity: o.integrity ?? "acceptable",
    collectionSiteId: "SITE-DEMO-RIVERSIDE",
    destinationFacilityId: "FAC-DEMO-001",
    departmentId: o.departmentId ?? "DEP-DEMO-HEM",
    collectedAt: o.collectedAt,
    receivedAt: o.receivedAt,
    accessionedAt: o.accessionedAt,
    completedAt: o.completedAt,
    rejectionReason: o.rejectionReason,
    aliquotIds: [],
    orderedTestIds: [],
    ...o,
  };
}

function workItem(o: Partial<WorkItem> = {}): WorkItem {
  return {
    id: o.id ?? nextId("WRK-DEMO"),
    orderedTestId: o.orderedTestId ?? "OT-DEMO-00001",
    specimenId: o.specimenId ?? "SPC-DEMO-000001",
    departmentId: o.departmentId ?? "DEP-DEMO-HEM",
    equipmentId: o.equipmentId,
    assignedUserId: o.assignedUserId,
    priority: o.priority ?? "routine",
    status: o.status ?? "queued",
    queuedAt: o.queuedAt ?? "2026-07-21T06:00:00-05:00",
    startedAt: o.startedAt,
    targetCompletionAt: o.targetCompletionAt,
    completedAt: o.completedAt,
    operationalException: o.operationalException,
    holdReason: o.holdReason,
    ...o,
  };
}

function result(o: Partial<Result> = {}): Result {
  return {
    id: o.id ?? nextId("RES-DEMO"),
    orderedTestId: "OT-DEMO-00001",
    workItemId: o.workItemId ?? "WRK-DEMO-000001",
    testDefinitionId: "TST-DEMO-001",
    specimenId: "SPC-DEMO-000001",
    value: { kind: "numeric", value: 1 },
    interpretation: o.interpretation ?? "normal",
    status: o.status ?? "awaiting-review",
    enteredAt: o.enteredAt,
    reviewedAt: o.reviewedAt,
    ...o,
  };
}

function equipment(o: Partial<Equipment> = {}): Equipment {
  return {
    id: o.id ?? nextId("EQP-DEMO"),
    name: o.name ?? "Analyzer",
    model: o.model ?? "Model-X",
    manufacturer: "Demo Instruments",
    serialNumber: "SN-0001",
    facilityId: "FAC-DEMO-001",
    departmentId: o.departmentId ?? "DEP-DEMO-HEM",
    status: o.status ?? "online",
    lastCommunicationAt: o.lastCommunicationAt,
    nextMaintenanceAt: o.nextMaintenanceAt,
    active: true,
    ...o,
  };
}

function qcRun(o: Partial<QualityControlRun> = {}): QualityControlRun {
  return {
    id: o.id ?? nextId("QC-DEMO"),
    equipmentId: "EQP-DEMO-000001",
    departmentId: "DEP-DEMO-HEM",
    controlLotId: "CTL-DEMO-001",
    scheduledAt: o.scheduledAt ?? "2026-07-21T05:00:00-05:00",
    status: o.status ?? "passed",
    targetDisplay: "5.0 ± 0.3",
    ...o,
  };
}

function staff(o: Partial<StaffUser>): StaffUser {
  return {
    id: o.id ?? nextId("STF-DEMO"),
    displayName: o.displayName ?? "Demo Staff",
    initials: "DS",
    role: "medical-laboratory-scientist",
    departmentIds: [],
    facilityIds: [],
    active: true,
    ...o,
  };
}

function testDef(o: Partial<TestDefinition>): TestDefinition {
  return {
    id: o.id ?? nextId("TST-DEMO"),
    code: o.code ?? "GLU",
    name: o.name ?? "Glucose",
    shortName: "GLU",
    departmentId: o.departmentId ?? "DEP-DEMO-CHE",
    specimenTypes: ["serum"],
    resultKind: "numeric",
    turnaroundTargetMinutes: 60,
    active: true,
    ...o,
  };
}

function orderedTest(o: Partial<OrderedTest>): OrderedTest {
  return {
    id: o.id ?? nextId("OT-DEMO"),
    orderId: "ORD-DEMO-00001",
    testDefinitionId: o.testDefinitionId ?? "TST-DEMO-001",
    status: "queued",
    priority: "routine",
    orderedAt: "2026-07-21T05:00:00-05:00",
    ...o,
  };
}

const build = (o: Partial<DashboardSource> = {}) =>
  buildOperationsDashboardModel(makeSource(o), CLOCK);

/* ============================================================== tests ====== */

describe("operations dashboard model", () => {
  it("1. is deterministic (same input → deeply equal output)", () => {
    const demo1 = buildDemoOperationsDashboardModel();
    const demo2 = buildDemoOperationsDashboardModel();
    expect(demo1).toEqual(demo2);
  });

  it("2. metadata uses the injected frozen clock", () => {
    const { meta } = build();
    expect(meta.today).toBe("2026-07-21");
    expect(meta.now).toBe("2026-07-21T09:30:00-05:00");
    expect(meta.window).toMatchObject({
      key: "trailing-14-day",
      days: 14,
      startDate: "2026-07-08",
      endDate: "2026-07-21",
    });
    expect(meta.dataContextLabel).toBe("Fictional demonstration data");
  });

  it("3. received-today counts receivedAt, not collectedAt", () => {
    const m = build({
      specimens: [
        specimen({
          collectedAt: "2026-07-21T07:00:00-05:00",
          receivedAt: undefined,
        }),
        specimen({ receivedAt: "2026-07-20T07:00:00-05:00" }),
        specimen({ receivedAt: "2026-07-21T07:00:00-05:00" }),
      ],
    });
    expect(m.kpis.specimensReceivedToday.value).toBe(1);
  });

  it("4. a rejected specimen received today still counts as received", () => {
    const m = build({
      specimens: [
        specimen({
          status: "rejected",
          receivedAt: "2026-07-21T07:00:00-05:00",
        }),
      ],
    });
    expect(m.kpis.specimensReceivedToday.value).toBe(1);
  });

  it("2b. received-today comparison only appears with prior history", () => {
    const noHistory = build({
      specimens: [specimen({ receivedAt: "2026-07-21T07:00:00-05:00" })],
    });
    expect(noHistory.kpis.specimensReceivedToday.comparison).toBeNull();

    const withHistory = build({
      specimens: [
        specimen({ receivedAt: "2026-07-20T07:00:00-05:00" }),
        specimen({ receivedAt: "2026-07-21T07:00:00-05:00" }),
        specimen({ receivedAt: "2026-07-21T08:00:00-05:00" }),
      ],
    });
    expect(withHistory.kpis.specimensReceivedToday.comparison).toMatchObject({
      previousValue: 1,
      changeAmount: 1,
      direction: "up",
    });
  });

  it("5. pending accessioning = received + receivedAt + no accessionedAt", () => {
    const m = build({
      specimens: [
        specimen({
          status: "received",
          receivedAt: "2026-07-21T08:00:00-05:00",
        }), // ✓
        specimen({
          status: "received",
          receivedAt: "2026-07-21T08:00:00-05:00",
          accessionedAt: "2026-07-21T08:30:00-05:00",
        }), // already accessioned
        specimen({
          status: "accessioned",
          receivedAt: "2026-07-21T08:00:00-05:00",
        }),
        specimen({ status: "collected", receivedAt: undefined }),
        specimen({ status: "received", receivedAt: undefined }), // no receivedAt
      ],
    });
    expect(m.kpis.pendingAccessioning.value).toBe(1);
    expect(m.kpis.pendingAccessioning.oldestWaitingMinutes).toBe(90);
  });

  it("6/7. active-work counts the active set and excludes completed", () => {
    const statuses = [
      "queued",
      "assigned",
      "in-progress",
      "awaiting-review",
      "blocked",
      "completed",
    ] as const;
    const m = build({
      workItems: statuses.map((status) => workItem({ status })),
    });
    expect(m.kpis.activeWorkItems.value).toBe(5);
    expect(
      m.kpis.activeWorkItems.byStatus.find((s) => s.status === "completed"),
    ).toBeUndefined();
  });

  it("8. blocked and STAT subsets are correct", () => {
    const m = build({
      workItems: [
        workItem({ status: "blocked", priority: "stat" }),
        workItem({ status: "in-progress", priority: "stat" }),
        workItem({ status: "queued", priority: "routine" }),
        workItem({ status: "completed", priority: "stat" }), // excluded (not active)
      ],
    });
    expect(m.kpis.activeWorkItems.blockedCount).toBe(1);
    expect(m.kpis.activeWorkItems.statCount).toBe(2);
  });

  it("9. overdue is computed against now", () => {
    const m = build({
      workItems: [
        workItem({
          status: "in-progress",
          targetCompletionAt: "2026-07-21T09:00:00-05:00",
        }), // past now
        workItem({
          status: "in-progress",
          targetCompletionAt: "2026-07-21T10:00:00-05:00",
        }), // future
        workItem({ status: "in-progress", targetCompletionAt: undefined }), // no target
      ],
    });
    expect(m.kpis.activeWorkItems.overdueCount).toBe(1);
  });

  it("10. awaiting-review uses the result-status source (not work items)", () => {
    const m = build({
      results: [
        result({ status: "awaiting-review" }),
        result({ status: "awaiting-review" }),
        result({ status: "released" }),
      ],
      workItems: [
        workItem({ status: "awaiting-review" }),
        workItem({ status: "awaiting-review" }),
        workItem({ status: "awaiting-review" }),
      ],
    });
    expect(m.kpis.awaitingResultReview.source).toBe("result-status");
    expect(m.kpis.awaitingResultReview.value).toBe(2);
  });

  it("11. awaiting-review critical subset uses stored interpretation only", () => {
    const m = build({
      results: [
        result({ status: "awaiting-review", interpretation: "critical-high" }),
        result({ status: "awaiting-review", interpretation: "normal" }),
        result({ status: "released", interpretation: "critical-low" }), // wrong status
      ],
    });
    expect(m.kpis.awaitingResultReview.criticalCount).toBe(1);
  });

  it("12/13. TAT numerator/denominator, and zero denominator → null", () => {
    const m = build({
      workItems: [
        workItem({
          status: "completed",
          queuedAt: "2026-07-20T06:00:00-05:00",
          completedAt: "2026-07-20T06:30:00-05:00",
          targetCompletionAt: "2026-07-20T07:00:00-05:00",
        }), // compliant
        workItem({
          status: "completed",
          queuedAt: "2026-07-20T06:00:00-05:00",
          completedAt: "2026-07-20T08:00:00-05:00",
          targetCompletionAt: "2026-07-20T07:00:00-05:00",
        }), // late
        workItem({
          status: "completed",
          completedAt: "2026-07-20T08:00:00-05:00",
          targetCompletionAt: undefined,
        }), // excluded (missing target)
      ],
    });
    expect(m.kpis.turnaroundCompliance.numerator).toBe(1);
    expect(m.kpis.turnaroundCompliance.denominator).toBe(2);
    expect(m.kpis.turnaroundCompliance.percent).toBe(50);

    const empty = build();
    expect(empty.kpis.turnaroundCompliance.percent).toBeNull();
    expect(empty.kpis.turnaroundCompliance.value).toBe(0);
  });

  it("12b. TAT excludes completions outside the 14-day window", () => {
    const m = build({
      workItems: [
        workItem({
          status: "completed",
          completedAt: "2026-07-01T06:30:00-05:00", // before window start
          targetCompletionAt: "2026-07-01T07:00:00-05:00",
        }),
      ],
    });
    expect(m.kpis.turnaroundCompliance.denominator).toBe(0);
  });

  it("14/15. department series covers all six with correct percentages", () => {
    const m = build({
      specimens: [
        specimen({
          departmentId: "DEP-DEMO-HEM",
          receivedAt: "2026-07-21T07:00:00-05:00",
        }),
        specimen({
          departmentId: "DEP-DEMO-HEM",
          receivedAt: "2026-07-21T07:10:00-05:00",
        }),
        specimen({
          departmentId: "DEP-DEMO-CHE",
          receivedAt: "2026-07-21T07:20:00-05:00",
        }),
        specimen({
          departmentId: "DEP-DEMO-CHE",
          receivedAt: "2026-07-20T07:20:00-05:00",
        }), // not today
      ],
    });
    const series = m.visualizations.specimensByDepartment;
    expect(series.categories).toHaveLength(6);
    expect(series.total).toBe(3);
    const hem = series.categories.find((c) => c.code === "HEM")!;
    const his = series.categories.find((c) => c.code === "HIS")!;
    expect(hem.count).toBe(2);
    expect(hem.percentage).toBeCloseTo(66.7, 1);
    expect(his.count).toBe(0);
    expect(his.percentage).toBe(0);
  });

  it("15b. department percentages are null when nothing was received today", () => {
    const m = build();
    expect(
      m.visualizations.specimensByDepartment.categories[0]!.percentage,
    ).toBeNull();
  });

  it("16/17. trend spans the window chronologically, including zero days", () => {
    const m = build({
      workItems: [
        workItem({
          status: "completed",
          completedAt: "2026-07-10T06:30:00-05:00",
          targetCompletionAt: "2026-07-10T07:00:00-05:00",
        }),
      ],
    });
    const points = m.visualizations.turnaroundTrend.points;
    expect(points).toHaveLength(14);
    expect(points[0]!.date).toBe("2026-07-08");
    expect(points.at(-1)!.date).toBe("2026-07-21");
    const dates = points.map((p) => p.date);
    expect([...dates].sort()).toEqual(dates); // chronological
    const zeroDay = points.find((p) => p.date === "2026-07-08")!;
    expect(zeroDay.completedCount).toBe(0);
    expect(zeroDay.compliancePercent).toBeNull();
    const activeDay = points.find((p) => p.date === "2026-07-10")!;
    expect(activeDay.completedCount).toBe(1);
    expect(activeDay.compliancePercent).toBe(100);
  });

  it("18. work-status distribution uses metadata labels and excludes completed", () => {
    const m = build({
      workItems: [
        workItem({ status: "blocked" }),
        workItem({ status: "queued" }),
        workItem({ status: "completed" }),
      ],
    });
    const series = m.visualizations.workItemStatusDistribution;
    expect(series.total).toBe(2);
    expect(series.categories.map((c) => c.status)).not.toContain("completed");
    const blocked = series.categories.find((c) => c.status === "blocked")!;
    expect(blocked.label).toBe(WORK_ITEM_STATUS_METADATA.blocked.label);
    expect(blocked.tone).toBe(WORK_ITEM_STATUS_METADATA.blocked.tone);
  });

  it("19. priority queue orders STAT→urgent, overdue before on-target", () => {
    const m = build({
      workItems: [
        workItem({ id: "WRK-A", priority: "routine", status: "queued" }),
        workItem({
          id: "WRK-B",
          priority: "stat",
          status: "in-progress",
          targetCompletionAt: "2026-07-21T10:00:00-05:00", // on-target
        }),
        workItem({
          id: "WRK-C",
          priority: "stat",
          status: "in-progress",
          targetCompletionAt: "2026-07-21T08:00:00-05:00", // overdue
        }),
      ],
    });
    const ids = m.attention.priorityWorkQueue.items.map((r) => r.workItemId);
    expect(ids).toEqual(["WRK-C", "WRK-B", "WRK-A"]);
    expect(m.attention.priorityWorkQueue.items[0]!.isOverdue).toBe(true);
    expect(m.attention.priorityWorkQueue.items[0]!.minutesOverdue).toBe(90);
  });

  it("19b. priority queue resolves test, department, and staff names", () => {
    const m = build({
      staffUsers: [staff({ id: "STF-1", displayName: "Jordan Blake" })],
      testDefinitions: [
        testDef({
          id: "TST-1",
          code: "GLU",
          name: "Glucose",
          departmentId: "DEP-DEMO-CHE",
        }),
      ],
      orderedTests: [orderedTest({ id: "OT-1", testDefinitionId: "TST-1" })],
      specimens: [specimen({ id: "SPC-1", accessionNumber: "ACC-9" })],
      workItems: [
        workItem({
          id: "WRK-1",
          orderedTestId: "OT-1",
          specimenId: "SPC-1",
          departmentId: "DEP-DEMO-CHE",
          assignedUserId: "STF-1",
          priority: "stat",
          status: "in-progress",
        }),
      ],
    });
    const row = m.attention.priorityWorkQueue.items[0]!;
    expect(row.testName).toBe("Glucose");
    expect(row.testCode).toBe("GLU");
    expect(row.departmentName).toBe("Clinical Chemistry");
    expect(row.departmentCode).toBe("CHE");
    expect(row.accessionNumber).toBe("ACC-9");
    expect(row.assignedStaffName).toBe("Jordan Blake");
  });

  it("20. priority queue tie-break is a stable id ordering", () => {
    const m = build({
      workItems: [
        workItem({
          id: "WRK-Z",
          priority: "stat",
          status: "blocked",
          targetCompletionAt: "2026-07-21T08:00:00-05:00",
        }),
        workItem({
          id: "WRK-A",
          priority: "stat",
          status: "blocked",
          targetCompletionAt: "2026-07-21T08:00:00-05:00",
        }),
      ],
    });
    expect(
      m.attention.priorityWorkQueue.items.map((r) => r.workItemId),
    ).toEqual(["WRK-A", "WRK-Z"]);
  });

  it("21. recent specimen activity is derived only from stored timestamps", () => {
    const m = build({
      specimens: [
        specimen({
          status: "rejected",
          collectedAt: "2026-07-21T06:00:00-05:00",
          receivedAt: "2026-07-21T07:00:00-05:00",
          // no accessionedAt/completedAt → only two events, no synthetic "rejected"
        }),
      ],
    });
    const items = m.attention.recentSpecimenActivity.items;
    expect(items).toHaveLength(2);
    expect(items.map((i) => i.eventType).sort()).toEqual([
      "collected",
      "received",
    ]);
    // latest first
    expect(items[0]!.eventType).toBe("received");
    expect(m.attention.recentSpecimenActivity.note).toMatch(
      /stored specimen timestamps/,
    );
  });

  it("22. equipment attention excludes online/busy", () => {
    const m = build({
      equipment: [
        equipment({ status: "online" }),
        equipment({ status: "busy" }),
        equipment({ status: "warning" }),
        equipment({ status: "maintenance" }),
        equipment({ status: "offline" }),
      ],
    });
    const list = m.attention.equipmentAttention;
    expect(list.totalAvailable).toBe(3);
    expect(list.items.map((e) => e.status)).not.toContain("online");
    expect(list.items.map((e) => e.status)).not.toContain("busy");
  });

  it("23. equipment attention severity order is offline → warning → maintenance", () => {
    const m = build({
      equipment: [
        equipment({ id: "EQP-1", status: "maintenance" }),
        equipment({ id: "EQP-2", status: "warning" }),
        equipment({ id: "EQP-3", status: "offline" }),
      ],
    });
    expect(m.attention.equipmentAttention.items.map((e) => e.status)).toEqual([
      "offline",
      "warning",
      "maintenance",
    ]);
  });

  it("24/25. exception feed includes all four variants; critical uses stored interpretation", () => {
    const m = build({
      results: [
        result({ status: "released", interpretation: "critical-high" }),
      ],
      workItems: [
        workItem({ status: "in-progress", operationalException: "qc-hold" }),
        workItem({ status: "completed", operationalException: "qc-hold" }), // not active → excluded
      ],
      specimens: [specimen({ status: "rejected", integrity: "mislabeled" })],
      qualityControlRuns: [qcRun({ status: "failed" })],
    });
    const kinds = m.attention.criticalExceptions.items.map((i) => i.kind);
    expect(new Set(kinds)).toEqual(
      new Set([
        "critical-result",
        "work-item-exception",
        "rejected-specimen",
        "qc-run",
      ]),
    );
    expect(m.attention.criticalExceptions.totalAvailable).toBe(4);
    const critical = m.attention.criticalExceptions.items.find(
      (i) => i.kind === "critical-result",
    )!;
    expect(critical.severity).toBe(4);
    expect(critical.tone).toBe("critical");
  });

  it("26. no attention list contains duplicate keys", () => {
    const m = buildDemoOperationsDashboardModel();
    for (const list of [
      m.attention.priorityWorkQueue,
      m.attention.recentSpecimenActivity,
      m.attention.equipmentAttention,
      m.attention.criticalExceptions,
    ]) {
      const keys = list.items.map((i) =>
        "key" in i ? (i as { key: string }).key : JSON.stringify(i),
      );
      expect(new Set(keys).size).toBe(keys.length);
    }
    const exKeys = m.attention.criticalExceptions.items.map((i) => i.key);
    expect(new Set(exKeys).size).toBe(exKeys.length);
  });

  it("27. empty collections still produce a valid model", () => {
    const m = build();
    expect(m.kpis.specimensReceivedToday.value).toBe(0);
    expect(m.kpis.turnaroundCompliance.percent).toBeNull();
    expect(m.visualizations.specimensByDepartment.categories).toHaveLength(6);
    expect(m.visualizations.turnaroundTrend.points).toHaveLength(14);
    expect(m.attention.priorityWorkQueue.items).toEqual([]);
    expect(m.attention.criticalExceptions.items).toEqual([]);
  });

  it("27b. missing organization/facility throws a controlled error", () => {
    expect(() =>
      buildOperationsDashboardModel(
        makeSource({ organization: undefined }),
        CLOCK,
      ),
    ).toThrow(DashboardModelError);
    expect(() =>
      buildOperationsDashboardModel(makeSource({ facility: undefined }), CLOCK),
    ).toThrow(DashboardModelError);
  });

  it("28. no output value is NaN or Infinity", () => {
    const json = JSON.stringify(buildDemoOperationsDashboardModel());
    expect(/NaN|Infinity/.test(json)).toBe(false);
  });

  it("29. source collections are not mutated during construction", () => {
    const specimens = [
      specimen({ receivedAt: "2026-07-21T07:00:00-05:00" }),
      specimen({ receivedAt: "2026-07-20T07:00:00-05:00" }),
    ];
    const workItems = [
      workItem({ status: "blocked", priority: "stat" }),
      workItem({ status: "completed" }),
    ];
    const before = JSON.stringify({ specimens, workItems });
    build({ specimens, workItems });
    expect(JSON.stringify({ specimens, workItems })).toBe(before);
    expect(specimens).toHaveLength(2);
    expect(workItems).toHaveLength(2);
  });

  it("30. model contains no React nodes, CSS classes, or raw colors", () => {
    const json = JSON.stringify(buildDemoOperationsDashboardModel());
    expect(json).not.toMatch(/#[0-9a-fA-F]{3,8}\b/); // hex colors
    expect(json).not.toMatch(/className|\$\$typeof|react/i);
    expect(json).not.toMatch(/\brgb\(|hsl\(/);
  });
});

describe("dashboard model source hygiene", () => {
  const MODEL_DIR = dirname(fileURLToPath(import.meta.url));
  const pureFiles = readdirSync(MODEL_DIR).filter(
    (f) =>
      f.endsWith(".ts") &&
      !f.endsWith(".test.ts") &&
      f !== "demoAdapter.ts" &&
      f !== "index.ts",
  );

  it("31. pure model files use no wall clock, randomness, or browser APIs", () => {
    const banned = [
      /\bDate\.now\b/,
      /\bMath\.random\b/,
      /\bnew Date\b/,
      /crypto\.randomUUID/,
      /\blocalStorage\b/,
      /\bsessionStorage\b/,
      /\bfetch\s*\(/,
      /XMLHttpRequest|WebSocket|EventSource|axios/,
      /from ["']react["']/,
    ];
    const offenders: string[] = [];
    for (const file of pureFiles) {
      const src = readFileSync(join(MODEL_DIR, file), "utf8");
      for (const re of banned)
        if (re.test(src)) offenders.push(`${file}: ${re}`);
    }
    expect(offenders).toEqual([]);
  });

  it("31b. pure model files import no Zod schemas or JSX", () => {
    const offenders: string[] = [];
    for (const file of pureFiles) {
      const src = readFileSync(join(MODEL_DIR, file), "utf8");
      if (/from ["']zod["']/.test(src)) offenders.push(`${file}: zod`);
      if (/from ["'][^"']*\/(schemas|classificationSchemas)/.test(src))
        offenders.push(`${file}: schema module`);
    }
    expect(offenders).toEqual([]);
  });
});

describe("dashboard model — Northstar integration", () => {
  const model = buildDemoOperationsDashboardModel();

  it("constructs over the real demo repositories/fixtures", () => {
    expect(model.meta.organizationName).toBe("Northstar Diagnostics");
    expect(model.meta.facilityName).toBe("Northstar Central Laboratory");
  });

  it("populates all five KPIs", () => {
    const k = model.kpis;
    expect(k.specimensReceivedToday.value).toBeGreaterThanOrEqual(0);
    expect(k.pendingAccessioning.value).toBeGreaterThanOrEqual(0);
    expect(k.activeWorkItems.value).toBeGreaterThan(0);
    expect(k.awaitingResultReview.value).toBeGreaterThanOrEqual(0);
    expect(k.turnaroundCompliance.denominator).toBeGreaterThan(0);
  });

  it("populates all three visualizations structurally", () => {
    expect(model.visualizations.specimensByDepartment.categories).toHaveLength(
      6,
    );
    expect(model.visualizations.turnaroundTrend.points).toHaveLength(14);
    expect(
      model.visualizations.workItemStatusDistribution.categories.length,
    ).toBeGreaterThan(0);
  });

  it("provides all four attention datasets", () => {
    expect(model.attention.priorityWorkQueue.items.length).toBeGreaterThan(0);
    expect(model.attention.recentSpecimenActivity.items.length).toBeGreaterThan(
      0,
    );
    expect(model.attention.equipmentAttention.items.length).toBeGreaterThan(0);
    expect(model.attention.criticalExceptions.items.length).toBeGreaterThan(0);
  });

  it("keeps critical items a small subset and normal operations the majority", () => {
    const criticalResults = model.attention.criticalExceptions.items.filter(
      (i) => i.kind === "critical-result",
    ).length;
    expect(criticalResults).toBeLessThanOrEqual(3);
    // Most active work is not blocked.
    const blocked = model.kpis.activeWorkItems.blockedCount;
    expect(blocked).toBeLessThan(model.kpis.activeWorkItems.value);
  });

  it("exposes no patient contact or sensitive narrative fields", () => {
    const json = JSON.stringify(model);
    expect(json).not.toMatch(
      /dateOfBirth|administrativeSex|clinicalNote|rejectionReason"/,
    );
    expect(json).not.toMatch(/patientId|demoMedicalRecordNumber/);
  });
});
