import { describe, it, expect } from "vitest";
import {
  DEMO_DATASET,
  validateDemoDataset,
  assertValidDemoDataset,
  DatasetValidationError,
  type DemoDataset,
} from "../index.js";
import {
  ORDER_STATUS_VALUES,
  SPECIMEN_STATUS_VALUES,
  WORK_ITEM_STATUS_VALUES,
  RESULT_STATUS_VALUES,
  QUALITY_CONTROL_STATUS_VALUES,
  EQUIPMENT_STATUS_VALUES,
  INVENTORY_STATUS_VALUES,
  ORDER_PRIORITY_VALUES,
  DEPARTMENT_DISCIPLINE_VALUES,
} from "../../domain/index.js";

/** A deep, mutable clone for fault-injection tests. */
function clone(): DemoDataset {
  return structuredClone(DEMO_DATASET) as DemoDataset;
}
type Mut = Record<string, unknown>;

describe("dataset validity", () => {
  it("passes full schema + cross-entity validation", () => {
    const result = validateDemoDataset(DEMO_DATASET);
    if (!result.ok) console.error(result.issues.slice(0, 10));
    expect(result.ok).toBe(true);
    expect(result.issues).toHaveLength(0);
  });

  it("does not throw via assertValidDemoDataset", () => {
    expect(() => assertValidDemoDataset(DEMO_DATASET)).not.toThrow();
  });

  it("has globally unique ids across the namespace", () => {
    const ids = new Set<string>();
    let total = 0;
    for (const key of Object.keys(DEMO_DATASET) as (keyof DemoDataset)[]) {
      for (const row of DEMO_DATASET[key] as ReadonlyArray<{ id: string }>) {
        ids.add(row.id);
        total++;
      }
    }
    expect(ids.size).toBe(total);
  });
});

describe("fault detection", () => {
  it("detects duplicate ids", () => {
    const d = clone();
    (d.orders[1] as Mut).id = d.orders[0]!.id;
    expect(
      validateDemoDataset(d).issues.some((i) => i.code === "duplicate-id"),
    ).toBe(true);
  });

  it("detects a missing reference", () => {
    const d = clone();
    (d.orders[0] as Mut).clientId = "CLT-DEMO-999";
    expect(
      validateDemoDataset(d).issues.some((i) => i.code === "missing-ref"),
    ).toBe(true);
  });

  it("detects a reciprocal mismatch", () => {
    const d = clone();
    const ot = d.orderedTests.find((t) => t.workItemId);
    const otherOt = d.orderedTests.find((t) => t.id !== ot!.id)!;
    const wi = d.workItems.find((w) => w.id === ot!.workItemId)!;
    (wi as Mut).orderedTestId = otherOt.id;
    expect(
      validateDemoDataset(d).issues.some((i) => i.code === "reciprocal"),
    ).toBe(true);
  });

  it("detects invalid timestamp order", () => {
    const d = clone();
    const wi = d.workItems.find((w) => w.completedAt)!;
    (wi as Mut).completedAt = "2000-01-01T00:00:00-05:00";
    expect(
      validateDemoDataset(d).issues.some((i) => i.code === "timestamp-order"),
    ).toBe(true);
  });

  it("detects invalid status/timestamp combinations", () => {
    const d = clone();
    const released = d.results.find((r) => r.status === "released")!;
    delete (released as Mut).releasedAt;
    expect(
      validateDemoDataset(d).issues.some((i) => i.code === "coherence"),
    ).toBe(true);
  });

  it("detects a rejected specimen without a reason", () => {
    const d = clone();
    const rejected = d.specimens.find((s) => s.status === "rejected")!;
    delete (rejected as Mut).rejectionReason;
    const issues = validateDemoDataset(d).issues;
    expect(
      issues.some(
        (i) => i.entity === "specimens" && /rejection reason/.test(i.message),
      ),
    ).toBe(true);
  });

  it("detects a quarantined lot without a reason", () => {
    const d = clone();
    const lot = d.reagentLots.find((l) => l.status === "quarantined")!;
    delete (lot as Mut).quarantinedReason;
    const issues = validateDemoDataset(d).issues;
    expect(
      issues.some(
        (i) => i.entity === "reagentLots" && /reason/.test(i.message),
      ),
    ).toBe(true);
  });

  it("throws DatasetValidationError from assert on invalid data", () => {
    const d = clone();
    (d.orders[0] as Mut).clientId = "CLT-DEMO-999";
    expect(() => assertValidDemoDataset(d)).toThrow(DatasetValidationError);
  });
});

describe("operational coverage", () => {
  const setOf = <T>(rows: readonly T[], key: (r: T) => string) =>
    new Set(rows.map(key));

  it("includes every order/specimen/work/result/qc/equipment/inventory status", () => {
    expect(setOf(DEMO_DATASET.orders, (o) => o.status)).toEqual(
      new Set(ORDER_STATUS_VALUES),
    );
    expect(setOf(DEMO_DATASET.specimens, (s) => s.status)).toEqual(
      new Set(SPECIMEN_STATUS_VALUES),
    );
    expect(setOf(DEMO_DATASET.workItems, (w) => w.status)).toEqual(
      new Set(WORK_ITEM_STATUS_VALUES),
    );
    expect(setOf(DEMO_DATASET.results, (r) => r.status)).toEqual(
      new Set(RESULT_STATUS_VALUES),
    );
    expect(setOf(DEMO_DATASET.qualityControlRuns, (q) => q.status)).toEqual(
      new Set(QUALITY_CONTROL_STATUS_VALUES),
    );
    expect(setOf(DEMO_DATASET.equipment, (e) => e.status)).toEqual(
      new Set(EQUIPMENT_STATUS_VALUES),
    );
    expect(setOf(DEMO_DATASET.inventoryItems, (i) => i.status)).toEqual(
      new Set(INVENTORY_STATUS_VALUES),
    );
  });

  it("includes every order priority", () => {
    expect(setOf(DEMO_DATASET.orders, (o) => o.priority)).toEqual(
      new Set(ORDER_PRIORITY_VALUES),
    );
  });

  it("includes all six department disciplines", () => {
    expect(setOf(DEMO_DATASET.departments, (d) => d.discipline)).toEqual(
      new Set(DEPARTMENT_DISCIPLINE_VALUES),
    );
  });

  it("keeps critical interpretations a small minority", () => {
    const critical = DEMO_DATASET.results.filter((r) =>
      r.interpretation.startsWith("critical"),
    ).length;
    expect(critical).toBeGreaterThan(0);
    expect(critical / DEMO_DATASET.results.length).toBeLessThan(0.1);
  });
});

describe("determinism", () => {
  it("anchors timestamps to the demo clock, not the wall clock", () => {
    // Archetype 1: ordered at day 0, 08:00 local → fixed value, never "now".
    const first = DEMO_DATASET.orders.find((o) => o.id === "ORD-DEMO-00001")!;
    expect(first.orderedAt).toBe("2026-07-21T08:00:00-05:00");
  });

  it("re-validates identically (no hidden state)", () => {
    expect(validateDemoDataset(DEMO_DATASET).ok).toBe(
      validateDemoDataset(DEMO_DATASET).ok,
    );
  });
});
