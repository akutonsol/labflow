import { describe, it, expect } from "vitest";
import { DEMO_DATASET } from "../../../data/index.js";
import {
  buildOrderDetailModel,
  buildDemoOrderDetailModel,
  orderDetailSource,
  OrderDetailModelError,
  categoryOf,
  filterActivityByCategory,
  activityCategoryCounts,
  ACTIVITY_CATEGORIES,
} from "./model/index.js";
import type { OrderDetailModel } from "./model/types.js";

function found(orderId: string): OrderDetailModel {
  const r = buildDemoOrderDetailModel(orderId);
  if (r.kind !== "found") throw new Error(`expected found for ${orderId}`);
  return r.model;
}

describe("order detail model", () => {
  it("1/2. every order builds a valid model with resolved relationships", () => {
    for (const o of DEMO_DATASET.orders) {
      const r = buildDemoOrderDetailModel(o.id);
      expect(r.kind).toBe("found");
      if (r.kind !== "found") continue;
      const m = r.model;
      expect(m.identity.orderNumber).toBe(o.orderNumber);
      expect(m.patient.displayName).toBeTruthy();
      expect(m.clientProvider.clientName).toBeTruthy();
      expect(m.clientProvider.providerDisplayName).toBeTruthy();
      expect(m.clientProvider.collectionSiteName).toBeTruthy();
      expect(m.tests.length).toBe(o.orderedTestIds.length);
      expect(m.specimens.length).toBe(o.specimenIds.length);
    }
  });

  it("3. an unknown order id returns not-found", () => {
    expect(buildDemoOrderDetailModel("ORD-DEMO-99999").kind).toBe("not-found");
  });

  it("4. a malformed route value returns not-found", () => {
    for (const bad of ["", "../../etc", "not an id", "%2F%2F"])
      expect(buildDemoOrderDetailModel(bad).kind).toBe("not-found");
  });

  it("5. a broken required relationship raises a controlled model error", () => {
    const src = orderDetailSource();
    const id = src.orders[0]!.id;
    const broken = {
      ...src,
      orders: [{ ...src.orders[0]!, patientId: "PT-DEMO-MISSING" }],
    };
    expect(() => buildOrderDetailModel(broken, id)).toThrow(
      OrderDetailModelError,
    );
  });

  it("6. optional related data (work item / result) is handled as null", () => {
    // A draft order has ordered tests but no bench work or results.
    const draft = DEMO_DATASET.orders.find((o) => o.status === "draft")!;
    const m = found(draft.id);
    expect(m.tests.length).toBeGreaterThan(0);
    expect(
      m.tests.every((t) => t.workItemId === null && t.resultId === null),
    ).toBe(true);
  });

  it("7/8. test and specimen rows belong to the order", () => {
    const o = DEMO_DATASET.orders.find((x) => x.orderedTestIds.length > 1)!;
    const m = found(o.id);
    expect(
      m.tests.every((t) => o.orderedTestIds.includes(t.orderedTestId)),
    ).toBe(true);
    expect(m.specimens.every((s) => o.specimenIds.includes(s.specimenId))).toBe(
      true,
    );
  });

  it("9. work-item/result links are reciprocal with ordered tests", () => {
    const m = found("ORD-DEMO-00009");
    for (const t of m.tests) {
      if (t.workItemId) {
        const wi = DEMO_DATASET.workItems.find((w) => w.id === t.workItemId)!;
        expect(wi.orderedTestId).toBe(t.orderedTestId);
      }
      if (t.resultId) {
        const res = DEMO_DATASET.results.find((r) => r.id === t.resultId)!;
        expect(res.orderedTestId).toBe(t.orderedTestId);
      }
    }
  });

  it("10. patient summary carries only the allowed fictional fields", () => {
    const m = found("ORD-DEMO-00009");
    expect(Object.keys(m.patient).sort()).toEqual(
      ["administrativeSex", "dateOfBirth", "displayName", "id"].sort(),
    );
  });

  it("11/12. activity emits only stored timestamps and no synthetic events", () => {
    const m = found("ORD-DEMO-00009");
    expect(m.activity.length).toBeGreaterThan(0);
    for (const e of m.activity) {
      expect(e.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
      expect(["rejected", "cancelled"]).not.toContain(e.eventType);
    }
  });

  it("13. activity is latest-first and deterministic", () => {
    const a = found("ORD-DEMO-00009").activity;
    const b = found("ORD-DEMO-00009").activity;
    expect(a).toEqual(b);
    for (let i = 1; i < a.length; i++)
      expect(a[i - 1]!.timestamp >= a[i]!.timestamp).toBe(true);
  });

  it("14. does not mutate the source collections", () => {
    const src = orderDetailSource();
    const before = JSON.stringify({
      orders: src.orders,
      specimens: src.specimens,
      results: src.results,
    });
    buildOrderDetailModel(src, src.orders[0]!.id);
    expect(
      JSON.stringify({
        orders: src.orders,
        specimens: src.specimens,
        results: src.results,
      }),
    ).toBe(before);
  });

  it("15. model contains no React/CSS/raw colors", () => {
    const json = JSON.stringify(found("ORD-DEMO-00009"));
    expect(json).not.toMatch(
      /#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(|className|\$\$typeof/,
    );
  });

  it("16. result interpretation is the stored value, never derived", () => {
    const m = found("ORD-DEMO-00009");
    for (const t of m.tests) {
      if (t.resultId) {
        const stored = DEMO_DATASET.results.find((r) => r.id === t.resultId)!;
        expect(t.resultInterpretation).toBe(stored.interpretation);
      }
    }
  });
});

describe("activity categories (presentation only)", () => {
  const events = found("ORD-DEMO-00018").activity;

  it("1. the completed order still derives exactly 65 events", () => {
    expect(events).toHaveLength(65);
  });

  it("5/19. every event maps to exactly one non-'all' category", () => {
    const valid = new Set(["order", "specimens", "work-items", "results"]);
    for (const e of events) expect(valid.has(categoryOf(e))).toBe(true);
  });

  it("9. category counts sum coherently (all = total = sum of parts)", () => {
    const c = activityCategoryCounts(events);
    expect(c.all).toBe(events.length);
    expect(c.order + c.specimens + c["work-items"] + c.results).toBe(c.all);
    expect(ACTIVITY_CATEGORIES.map((x) => x.value)).toEqual([
      "all",
      "order",
      "specimens",
      "work-items",
      "results",
    ]);
  });

  it("10/11/12/13. each category filter returns only its events", () => {
    expect(
      filterActivityByCategory(events, "order").every(
        (e) => e.relatedEntityType === "order",
      ),
    ).toBe(true);
    expect(
      filterActivityByCategory(events, "specimens").every(
        (e) => e.relatedEntityType === "specimen",
      ),
    ).toBe(true);
    expect(
      filterActivityByCategory(events, "work-items").every(
        (e) => e.relatedEntityType === "workItem",
      ),
    ).toBe(true);
    expect(
      filterActivityByCategory(events, "results").every(
        (e) => e.relatedEntityType === "result",
      ),
    ).toBe(true);
    expect(filterActivityByCategory(events, "all")).toEqual(events);
  });

  it("14/18. filtering preserves latest-first order and mutates nothing", () => {
    const before = JSON.stringify(events);
    const results = filterActivityByCategory(events, "results");
    for (let i = 1; i < results.length; i++)
      expect(results[i - 1]!.timestamp >= results[i]!.timestamp).toBe(true);
    expect(JSON.stringify(events)).toBe(before); // unchanged
  });
});
