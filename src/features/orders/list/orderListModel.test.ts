import { describe, it, expect } from "vitest";
import {
  buildOrderListModel,
  buildDemoOrderListModel,
  orderListSource,
  applyOrderListFilters,
  parseOrderListFilters,
  serializeOrderListFilters,
  countActiveFilters,
  summarizeOrders,
  compareOrders,
  EMPTY_ORDER_FILTERS,
  OrderListModelError,
  type OrderListFilters,
  type OrderListRow,
} from "./model/index.js";

const model = buildDemoOrderListModel();
const rows = model.rows;

/** Filters with one field overridden. */
const f = (over: Partial<OrderListFilters>): OrderListFilters => ({
  ...EMPTY_ORDER_FILTERS,
  ...over,
});

describe("order list model", () => {
  it("1. resolves all 28 orders", () => {
    expect(rows).toHaveLength(28);
    expect(rows.every((r) => r.orderNumber && r.patientDisplayName)).toBe(true);
  });

  it("2. an empty source produces a valid empty model", () => {
    const src = orderListSource();
    const m = buildOrderListModel({
      ...src,
      orders: [],
      orderedTests: [],
      specimens: [],
    });
    expect(m.rows).toEqual([]);
    expect(m.collectionSites).toHaveLength(3);
    expect(m.meta.organizationName).toBe("Northstar Diagnostics");
  });

  it("3. a broken required relationship fails with a controlled error", () => {
    const src = orderListSource();
    const broken = {
      ...src,
      orders: [{ ...src.orders[0]!, patientId: "PT-DEMO-MISSING" }],
    };
    expect(() => buildOrderListModel(broken)).toThrow(OrderListModelError);

    const missingOrg = { ...src, organization: undefined };
    expect(() => buildOrderListModel(missingOrg)).toThrow(OrderListModelError);
  });

  it("4. default ordering: priority → non-terminal → newest → id", () => {
    // STAT rows come first, then urgent, then routine.
    const priorities = rows.map((r) => r.priority);
    const firstRoutine = priorities.indexOf("routine");
    const lastStat = priorities.lastIndexOf("stat");
    const lastUrgent = priorities.lastIndexOf("urgent");
    expect(lastStat).toBeLessThan(priorities.indexOf("urgent"));
    expect(lastUrgent).toBeLessThan(firstRoutine);

    // Within equal priority, a non-terminal status sorts before a terminal one.
    const cmp = compareOrders(
      {
        priority: "routine",
        status: "in-progress",
        orderedAt: "2026-07-01T08:00:00-05:00",
        orderId: "ORD-DEMO-A",
      } as OrderListRow,
      {
        priority: "routine",
        status: "completed",
        orderedAt: "2026-07-21T08:00:00-05:00",
        orderId: "ORD-DEMO-B",
      } as OrderListRow,
    );
    expect(cmp).toBeLessThan(0); // active before terminal despite older date
  });

  it("5. does not mutate the source collections", () => {
    const src = orderListSource();
    const before = JSON.stringify({
      orders: src.orders,
      specimens: src.specimens,
    });
    buildOrderListModel(src);
    expect(
      JSON.stringify({ orders: src.orders, specimens: src.specimens }),
    ).toBe(before);
  });

  it("6. rows contain no React/CSS/raw colors", () => {
    const json = JSON.stringify(rows);
    expect(json).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/);
    expect(json).not.toMatch(/className|\$\$typeof/);
  });

  it("7/8. search covers every documented field, case-insensitive and trimmed", () => {
    const sample = rows[0]!;
    const cases = [
      sample.orderNumber,
      sample.patientDisplayName,
      sample.patientId,
      sample.clientName,
      sample.providerDisplayName,
    ];
    for (const term of cases)
      expect(
        applyOrderListFilters(rows, f({ search: term })).length,
      ).toBeGreaterThan(0);
    // Test name search (Glucose exists in the catalog).
    expect(
      applyOrderListFilters(rows, f({ search: "glucose" })).length,
    ).toBeGreaterThan(0);
    // Case-insensitive + trimmed.
    expect(
      applyOrderListFilters(rows, f({ search: "  GLUCOSE  " })).length,
    ).toBe(applyOrderListFilters(rows, f({ search: "glucose" })).length);
  });

  it("9/10/11. status, priority, and site filters each restrict correctly", () => {
    const completed = applyOrderListFilters(rows, f({ status: "completed" }));
    expect(completed.every((r) => r.status === "completed")).toBe(true);
    const stat = applyOrderListFilters(rows, f({ priority: "stat" }));
    expect(stat.every((r) => r.priority === "stat")).toBe(true);
    const siteId = model.collectionSites[0]!.id;
    const bySite = applyOrderListFilters(rows, f({ site: siteId }));
    expect(bySite.every((r) => r.collectionSiteId === siteId)).toBe(true);
  });

  it("12. filters combine with AND semantics", () => {
    const both = applyOrderListFilters(
      rows,
      f({ status: "completed", priority: "urgent" }),
    );
    expect(
      both.every((r) => r.status === "completed" && r.priority === "urgent"),
    ).toBe(true);
    const status = applyOrderListFilters(rows, f({ status: "completed" }));
    expect(both.length).toBeLessThanOrEqual(status.length);
  });

  it("13. invalid URL filter values fall back safely", () => {
    const params = new URLSearchParams({
      status: "not-a-status",
      priority: "SUPERSTAT",
      site: "SITE-NOPE",
      q: "hello",
    });
    const parsed = parseOrderListFilters(
      params,
      new Set(["SITE-DEMO-RIVERSIDE"]),
    );
    expect(parsed).toEqual({
      search: "hello",
      status: "all",
      priority: "all",
      site: "all",
    });
  });

  it("13b. serialize omits defaults; active count is correct", () => {
    expect(serializeOrderListFilters(EMPTY_ORDER_FILTERS)).toEqual({});
    const active = f({ search: "x", status: "completed" });
    expect(serializeOrderListFilters(active)).toEqual({
      q: "x",
      status: "completed",
    });
    expect(countActiveFilters(active)).toBe(2);
  });

  it("14. summary counts are correct and derived from the full model", () => {
    const filtered = applyOrderListFilters(rows, f({ priority: "stat" }));
    const s = summarizeOrders(rows, filtered, true);
    expect(s.total).toBe(28);
    expect(s.filtered).toBe(filtered.length);
    expect(
      s.active +
        rows.filter((r) => ["completed", "cancelled"].includes(r.status))
          .length,
    ).toBe(28);
    expect(s.urgentOrStat).toBe(
      rows.filter((r) => r.priority !== "routine").length,
    );
  });

  it("15. rows carry no patient contact/history/identifiers", () => {
    // No sensitive field keys leak into the view-model rows.
    const forbiddenKeys = [
      "dateOfBirth",
      "administrativeSex",
      "demoMedicalRecordNumber",
      "diagnosis",
      "insurance",
      "address",
      "phone",
      "email",
    ];
    for (const row of rows)
      for (const key of forbiddenKeys)
        expect(Object.prototype.hasOwnProperty.call(row, key)).toBe(false);
    // No stored MRN or DOB values reach the rows.
    expect(JSON.stringify(rows)).not.toMatch(/MRN-DEMO|administrativeSex/);
  });
});
