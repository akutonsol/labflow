import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO_DATASET } from "../../../data/index.js";
import {
  buildInventoryListModel,
  buildDemoInventoryListModel,
  inventoryListSource,
  applyInventoryFilters,
  summarizeInventory,
  EMPTY_INVENTORY_FILTERS,
  InventoryListModelError,
} from "./model/index.js";

const model = buildDemoInventoryListModel();
const rawItem = (id: string) =>
  DEMO_DATASET.inventoryItems.find((i) => i.id === id)!;
const row = (id: string) => model.rows.find((r) => r.itemId === id)!;

const dist = <T>(arr: readonly T[], f: (x: T) => unknown) => {
  const m: Record<string, number> = {};
  for (const x of arr) {
    const k = String(f(x));
    m[k] = (m[k] ?? 0) + 1;
  }
  return m;
};
const only = (f: Partial<typeof EMPTY_INVENTORY_FILTERS>) =>
  applyInventoryFilters(model.rows, { ...EMPTY_INVENTORY_FILTERS, ...f });

describe("inventory model — counts & distributions", () => {
  it("resolves exactly 18 items with the exact status distribution", () => {
    expect(model.rows.length).toBe(18);
    expect(dist([...model.rows], (r) => r.status)).toEqual({
      "in-stock": 13,
      "low-stock": 1,
      expiring: 1,
      expired: 1,
      "out-of-stock": 1,
      quarantined: 1,
    });
  });

  it("matches stored category, department, and facility distributions", () => {
    expect(dist([...model.rows], (r) => r.category)).toEqual({
      reagent: 9,
      consumable: 7,
      calibrator: 1,
      control: 1,
    });
    // Two central items store no department.
    expect(model.rows.filter((r) => r.departmentId === null).length).toBe(2);
    expect(new Set(model.rows.map((r) => r.facilityId)).size).toBe(1);
  });

  it("each row maps to a stored item; status copied exactly", () => {
    for (const r of model.rows) {
      expect(rawItem(r.itemId)).toBeDefined();
      expect(r.status).toBe(rawItem(r.itemId).status);
    }
  });

  it("resolves 20 reagent lots across items; two items hold multiple lots", () => {
    const totalLots = model.rows.reduce((n, r) => n + r.lotCount, 0);
    expect(totalLots).toBe(20);
    const multi = model.rows.filter((r) => r.lotCount > 1);
    expect(multi.map((r) => r.itemId).sort()).toEqual([
      "INV-DEMO-001",
      "INV-DEMO-017",
    ]);
    // Every demo item has at least one lot.
    expect(model.rows.every((r) => r.lotCount >= 1)).toBe(true);
  });
});

describe("inventory model — attention (stored status only)", () => {
  it("attention membership is exactly the non-in-stock stored statuses", () => {
    const attn = model.rows.filter((r) => r.isAttention).map((r) => r.status);
    expect(new Set(attn)).toEqual(
      new Set([
        "low-stock",
        "expiring",
        "expired",
        "out-of-stock",
        "quarantined",
      ]),
    );
    expect(model.rows.filter((r) => r.isAttention).length).toBe(5);
    for (const r of model.rows)
      expect(r.isAttention).toBe(r.status !== "in-stock");
  });
});

describe("inventory model — status independence (never derived)", () => {
  it("an extreme quantity below the reorder level does NOT derive low-stock", () => {
    const src = inventoryListSource();
    const inStock = src.inventoryItems.find((i) => i.status === "in-stock")!;
    const mutated = {
      ...src,
      inventoryItems: src.inventoryItems.map((i) =>
        i.id === inStock.id
          ? { ...i, quantityOnHand: 0, reorderLevel: 999 }
          : i,
      ),
    };
    const r = buildInventoryListModel(mutated).rows.find(
      (x) => x.itemId === inStock.id,
    )!;
    expect(r.status).toBe("in-stock"); // stored status wins
    expect(r.isAttention).toBe(false);
    expect(r.quantityOnHand).toBe(0);
    // No derived stock fields are synthesized on the row.
    for (const forbidden of [
      "belowReorder",
      "lowStock",
      "reorderAmount",
      "daysOfSupply",
    ])
      expect(Object.keys(r)).not.toContain(forbidden);
  });

  it("an old or future lot expiration does NOT derive expired/expiring", () => {
    const src = inventoryListSource();
    const inStock = src.inventoryItems.find((i) => i.status === "in-stock")!;
    const lotId = inStock.reagentLotIds[0]!;
    const mutated = {
      ...src,
      reagentLots: src.reagentLots.map((l) =>
        l.id === lotId ? { ...l, expiresAt: "2000-01-01T00:00:00-06:00" } : l,
      ),
    };
    const r = buildInventoryListModel(mutated).rows.find(
      (x) => x.itemId === inStock.id,
    )!;
    expect(r.status).toBe("in-stock"); // unchanged
    expect(r.isAttention).toBe(false);
    // The nearest expiration is the stored (old) date, shown verbatim.
    expect(r.nearestExpiresAt).toBe("2000-01-01T00:00:00-06:00");
  });

  it("copies stored quantity, reorder level, and unit exactly", () => {
    for (const r of model.rows) {
      const raw = rawItem(r.itemId);
      expect(r.quantityOnHand).toBe(raw.quantityOnHand);
      expect(r.reorderLevel).toBe(raw.reorderLevel);
      expect(r.unitOfMeasure).toBe(raw.unitOfMeasure);
    }
  });
});

describe("inventory model — lot context (stored relationships/dates)", () => {
  it("counts lots and copies their stored statuses", () => {
    for (const r of model.rows) {
      const storedLots = DEMO_DATASET.reagentLots.filter(
        (l) => l.inventoryItemId === r.itemId,
      );
      expect(r.lotCount).toBe(storedLots.length);
      const distTotal = r.lotStatusDistribution.reduce(
        (n, d) => n + d.count,
        0,
      );
      expect(distTotal).toBe(storedLots.length);
    }
  });

  it("nearest expiration is the earliest stored lot expiry date", () => {
    const r = row("INV-DEMO-001"); // two lots
    const storedLots = DEMO_DATASET.reagentLots.filter(
      (l) => l.inventoryItemId === "INV-DEMO-001",
    );
    const earliest = storedLots
      .map((l) => l.expiresAt)
      .sort()
      .at(0);
    // The stored earliest expiry is projected as-is (a date, not a state).
    expect(r.nearestExpiresAt).toBe(
      storedLots.reduce((a, b) => (a.expiresAt < b.expiresAt ? a : b))
        .expiresAt,
    );
    expect(typeof earliest).toBe("string");
  });

  it("projects distinct manufacturers from the item's stored lots", () => {
    // INV-001 has two Meridian lots → one distinct manufacturer.
    expect(row("INV-DEMO-001").manufacturers).toEqual(["Meridian Instruments"]);
  });

  it("handles items with no lots via a synthetic empty source", () => {
    const src = inventoryListSource();
    const m = buildInventoryListModel({ ...src, reagentLots: [] });
    for (const r of m.rows) {
      expect(r.lotCount).toBe(0);
      expect(r.nearestExpiresAt).toBeNull();
      expect(r.lotStatusDistribution).toEqual([]);
      expect(r.manufacturers).toEqual([]);
    }
  });
});

describe("inventory model — relationships, ordering, privacy", () => {
  it("resolves optional department (present + absent)", () => {
    expect(row("INV-DEMO-001").departmentCode).toBe("HEM");
    expect(row("INV-DEMO-016").departmentId).toBeNull(); // central stock, no dept
  });

  it("throws for a broken required relationship", () => {
    const src = inventoryListSource();
    for (const broken of [{ facilities: [] }, { organization: undefined }]) {
      expect(() => buildInventoryListModel({ ...src, ...broken })).toThrow(
        InventoryListModelError,
      );
    }
  });

  it("default order puts attention items first, then canonical status", () => {
    const firstFive = model.rows.slice(0, 5);
    expect(firstFive.every((r) => r.isAttention)).toBe(true);
    // Canonical status order within attention: low-stock < expiring < expired
    // < out-of-stock < quarantined.
    expect(firstFive.map((r) => r.status)).toEqual([
      "low-stock",
      "expiring",
      "expired",
      "out-of-stock",
      "quarantined",
    ]);
  });

  it("projects NO patient / order / specimen / work / result data", () => {
    const s = JSON.stringify(model);
    expect(s).not.toMatch(
      /PT-DEMO-|ORD-DEMO-|SPC-DEMO-|ACC-DEMO-|RES-DEMO-|WRK-DEMO-/,
    );
    expect(s).not.toMatch(
      /patient|dateOfBirth|administrativeSex|\bMRN\b|diagnosis|observedValue/i,
    );
  });

  it("does not mutate the source", () => {
    const src = inventoryListSource();
    const before = JSON.stringify([src.inventoryItems, src.reagentLots]);
    buildInventoryListModel(src);
    applyInventoryFilters(model.rows, EMPTY_INVENTORY_FILTERS);
    summarizeInventory(model, model.rows, false);
    expect(JSON.stringify([src.inventoryItems, src.reagentLots])).toBe(before);
  });

  it("yields a valid empty model for an empty item set", () => {
    const src = inventoryListSource();
    const m = buildInventoryListModel({ ...src, inventoryItems: [] });
    expect(m.rows).toEqual([]);
    expect(m.categories).toEqual([]);
    expect(m.manufacturers).toEqual([]);
  });
});

describe("inventory model — filters, search, summary", () => {
  it("filters by status, category, department, supplier, lots", () => {
    expect(only({ status: "in-stock" }).length).toBe(13);
    expect(only({ status: "quarantined" }).length).toBe(1);
    expect(only({ category: "consumable" }).length).toBe(7);
    expect(only({ department: "DEP-DEMO-CHE" }).length).toBe(5);
    expect(only({ supplier: "Vantage BioSystems" }).length).toBeGreaterThan(0);
    expect(only({ lots: "has-lots" }).length).toBe(18);
    expect(only({ lots: "no-lots" }).length).toBe(0);
    // Combined AND.
    const combined = only({ category: "reagent", status: "in-stock" });
    expect(
      combined.every(
        (r) => r.category === "reagent" && r.status === "in-stock",
      ),
    ).toBe(true);
  });

  it("search is case-insensitive over identity + placement", () => {
    expect(only({ search: "reagent" }).length).toBeGreaterThan(0);
    expect(only({ search: "rgt-glu" }).length).toBe(1); // code
    expect(only({ search: "che-b" }).length).toBeGreaterThan(0); // storage location
    expect(only({ search: "zzzz" }).length).toBe(0);
  });

  it("summary status buckets sum to total; overlapping subsets correct", () => {
    const s = summarizeInventory(model, model.rows, false);
    expect(
      s.inStock +
        s.lowStock +
        s.expiring +
        s.expired +
        s.outOfStock +
        s.quarantined,
    ).toBe(18);
    expect(s.attention).toBe(5);
    expect(s.withLots).toBe(18);
    expect(s.withoutLots).toBe(0);
  });
});

describe("inventory model source hygiene", () => {
  it("the model dir computes no low-stock/reorder/expiry/days-of-supply, no wall clock", () => {
    const dir = join(dirname(fileURLToPath(import.meta.url)), "model");
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".ts"))) {
      const raw = readFileSync(join(dir, f), "utf8");
      const code = raw
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\/\/.*$/gm, "");
      expect(code).not.toMatch(/from ["']react["']/);
      expect(code).not.toMatch(/className/);
      expect(code).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(code).not.toMatch(
        /Date\.now|new Date\(|Math\.random|DEMO_TODAY|DEMO_NOW/,
      );
      expect(code).not.toMatch(
        /daysOfSupply|reorderAmount|belowReorder|stockPercent|daysRemaining|expiringSoon/i,
      );
    }
  });
});
