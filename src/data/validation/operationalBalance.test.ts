import { describe, it, expect } from "vitest";
import { DEMO_DATASET, validateDemoDataset } from "../index.js";
import {
  buildDemoOperationsDashboardModel,
  ACTIVE_WORK_ITEM_STATUSES,
  DASHBOARD_CONSTANTS,
} from "../../features/operations-dashboard/index.js";
import {
  evaluateOperationalBalance,
  DEMONSTRATION_BALANCE_BANDS,
  type OperationalBalanceInput,
} from "./operationalBalance.js";
import {
  SPECIMEN_INTEGRITY_VALUES,
  RESULT_INTERPRETATION_VALUES,
  OPERATIONAL_EXCEPTION_VALUES,
} from "../../domain/index.js";

/** Assemble the balance input from the unchanged dashboard model + dataset. */
function balanceInput(): OperationalBalanceInput {
  const m = buildDemoOperationsDashboardModel();
  const k = m.kpis;
  const results = DEMO_DATASET.results;
  const criticalResults = results.filter((r) =>
    r.interpretation.startsWith("critical"),
  ).length;
  const activeExceptions = DEMO_DATASET.workItems.filter(
    (w) => w.operationalException && w.status !== "completed",
  ).length;
  const qcAttention = DEMO_DATASET.qualityControlRuns.some((q) =>
    ["failed", "warning", "under-review"].includes(q.status),
  );
  const exceptionVariants = [
    ...(criticalResults > 0 ? ["critical-result"] : []),
    ...(activeExceptions > 0 ? ["work-item-exception"] : []),
    ...(DEMO_DATASET.specimens.some((s) => s.status === "rejected")
      ? ["rejected-specimen"]
      : []),
    ...(qcAttention ? ["qc-run"] : []),
  ];
  const cmp = k.specimensReceivedToday.comparison;
  return {
    receivedToday: k.specimensReceivedToday.value,
    previousDayReceived: cmp?.previousValue ?? 0,
    dayOverDayPercentAbs: Math.abs(cmp?.changePercent ?? 0),
    pendingAccessioning: k.pendingAccessioning.value,
    activeWork: k.activeWorkItems.value,
    blockedActive: k.activeWorkItems.blockedCount,
    statActive: k.activeWorkItems.statCount,
    overdueActive: k.activeWorkItems.overdueCount,
    awaitingReview: k.awaitingResultReview.value,
    awaitingReviewCritical: k.awaitingResultReview.criticalCount,
    tatPercent: k.turnaroundCompliance.percent,
    tatDenominator: k.turnaroundCompliance.denominator,
    tatNoncompliant:
      k.turnaroundCompliance.denominator - k.turnaroundCompliance.numerator,
    criticalResults,
    activeExceptions,
    exceptionCandidates: m.attention.criticalExceptions.totalAvailable,
    exceptionVariants,
    equipmentAttentionStatuses: [
      ...new Set(
        DEMO_DATASET.equipment
          .filter((e) =>
            ["offline", "warning", "maintenance"].includes(e.status),
          )
          .map((e) => e.status),
      ),
    ],
    normalEquipment: DEMO_DATASET.equipment.filter((e) =>
      ["online", "busy"].includes(e.status),
    ).length,
    totalEquipment: DEMO_DATASET.equipment.length,
  };
}

describe("operational balance (demonstration-story bands)", () => {
  const input = balanceInput();
  const report = evaluateOperationalBalance(input);

  it("1. full dataset validation remains clean", () => {
    expect(validateDemoDataset(DEMO_DATASET).ok).toBe(true);
  });

  it("passes every demonstration-story band", () => {
    const failing = report.checks.filter((c) => !c.pass);
    if (failing.length) console.error(failing);
    expect(report.ok).toBe(true);
  });

  // Individual bands (mirrors the phase's numbered acceptance checks).
  it("7. received-today in band", () => {
    expect(input.receivedToday).toBeGreaterThanOrEqual(14);
    expect(input.receivedToday).toBeLessThanOrEqual(20);
  });
  it("8/9. previous-day received meaningful, comparison moderate", () => {
    expect(input.previousDayReceived).toBeGreaterThanOrEqual(10);
    expect(input.previousDayReceived).toBeLessThanOrEqual(18);
    expect(input.dayOverDayPercentAbs).toBeLessThan(60);
  });
  it("10. pending accessioning in band", () => {
    expect(input.pendingAccessioning).toBeGreaterThanOrEqual(1);
    expect(input.pendingAccessioning).toBeLessThanOrEqual(3);
  });
  it("11. active work in band", () => {
    expect(input.activeWork).toBeGreaterThanOrEqual(20);
    expect(input.activeWork).toBeLessThanOrEqual(34);
  });
  it("12. blocked active share ≤15% and ≥1", () => {
    expect(input.blockedActive).toBeGreaterThanOrEqual(1);
    expect(input.blockedActive / input.activeWork).toBeLessThanOrEqual(0.15);
  });
  it("13. STAT active share ≤15% and ≥1", () => {
    expect(input.statActive).toBeGreaterThanOrEqual(1);
    expect(input.statActive / input.activeWork).toBeLessThanOrEqual(0.15);
  });
  it("14. overdue active share ≤25% and ≥2", () => {
    expect(input.overdueActive).toBeGreaterThanOrEqual(2);
    expect(input.overdueActive / input.activeWork).toBeLessThanOrEqual(0.25);
  });
  it("15. awaiting review in band with ≤1 critical", () => {
    expect(input.awaitingReview).toBeGreaterThanOrEqual(3);
    expect(input.awaitingReview).toBeLessThanOrEqual(6);
    expect(input.awaitingReviewCritical).toBeLessThanOrEqual(1);
  });
  it("16. TAT compliance 82–95% with denominator ≥25", () => {
    expect(input.tatPercent).not.toBeNull();
    expect(input.tatPercent!).toBeGreaterThanOrEqual(82);
    expect(input.tatPercent!).toBeLessThanOrEqual(95);
    expect(input.tatDenominator).toBeGreaterThanOrEqual(25);
  });
  it("17. at least two completed items remain noncompliant", () =>
    expect(input.tatNoncompliant).toBeGreaterThanOrEqual(2));
  it("18. critical stored interpretations remain 2–3", () => {
    expect(input.criticalResults).toBeGreaterThanOrEqual(2);
    expect(input.criticalResults).toBeLessThanOrEqual(3);
  });
  it("19. active operational exceptions ≤5", () =>
    expect(input.activeExceptions).toBeLessThanOrEqual(5));
  it("20. combined attention candidates 10–16", () => {
    expect(input.exceptionCandidates).toBeGreaterThanOrEqual(10);
    expect(input.exceptionCandidates).toBeLessThanOrEqual(16);
  });
  it("21/22. equipment attention retains offline/warning/maintenance; normal majority", () => {
    for (const s of ["offline", "warning", "maintenance"])
      expect(input.equipmentAttentionStatuses).toContain(s);
    expect(input.normalEquipment * 2).toBeGreaterThan(input.totalEquipment);
  });
  it("23. all four exception-feed variants remain present", () => {
    for (const v of [
      "critical-result",
      "work-item-exception",
      "rejected-specimen",
      "qc-run",
    ])
      expect(input.exceptionVariants).toContain(v);
  });

  it("bands object documents targets (not clinical/industry standards)", () => {
    expect(DEMONSTRATION_BALANCE_BANDS.tatPercent).toEqual([82, 95]);
  });
});

describe("state coverage (every required value has an example)", () => {
  const setOf = <T>(rows: readonly T[], f: (r: T) => string) =>
    new Set(rows.map(f));

  it("2-6. integrity, interpretation, and exception coverage is complete", () => {
    const integrity = setOf(DEMO_DATASET.specimens, (s) => s.integrity);
    for (const v of SPECIMEN_INTEGRITY_VALUES) expect(integrity).toContain(v);

    const interp = setOf(DEMO_DATASET.results, (r) => r.interpretation);
    for (const v of RESULT_INTERPRETATION_VALUES) expect(interp).toContain(v);

    const exceptions = setOf(
      DEMO_DATASET.workItems.filter((w) => w.operationalException),
      (w) => w.operationalException!,
    );
    for (const v of OPERATIONAL_EXCEPTION_VALUES)
      expect(exceptions).toContain(v);
  });
});

describe("aggregation contract unchanged (Phase 2A definitions intact)", () => {
  it("25/28. active-work set and TAT window are the frozen Phase 2A values", () => {
    expect([...ACTIVE_WORK_ITEM_STATUSES].sort()).toEqual(
      [
        "assigned",
        "awaiting-review",
        "blocked",
        "in-progress",
        "queued",
      ].sort(),
    );
    expect(DASHBOARD_CONSTANTS.windowDays).toBe(14);
  });

  it("24. dashboard model is deterministic over the rebalanced fixtures", () => {
    expect(buildDemoOperationsDashboardModel()).toEqual(
      buildDemoOperationsDashboardModel(),
    );
  });

  it("26. source fixture arrays remain immutable (frozen)", () => {
    expect(Object.isFrozen(DEMO_DATASET.workItems)).toBe(true);
    expect(Object.isFrozen(DEMO_DATASET.specimens)).toBe(true);
    expect(Object.isFrozen(DEMO_DATASET.results)).toBe(true);
  });
});
