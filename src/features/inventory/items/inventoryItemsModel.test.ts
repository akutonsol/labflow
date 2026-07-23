import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO_DATASET } from "../../../data/index.js";
import {
  buildInventoryItemsModel,
  buildDemoInventoryItemsModel,
  inventoryItemsSource,
  applyInventoryItemFilters,
  parseSelectedItem,
  EMPTY_INVENTORY_ITEM_FILTERS,
  InventoryItemsModelError,
} from "./model/index.js";

const model = buildDemoInventoryItemsModel();
const rawItem = (id: string) =>
  DEMO_DATASET.inventoryItems.find((i) => i.id === id)!;
const item = (id: string) => model.items.find((r) => r.itemId === id)!;

const dist = <T>(arr: readonly T[], f: (x: T) => unknown) => {
  const m: Record<string, number> = {};
  for (const x of arr) {
    const k = String(f(x));
    m[k] = (m[k] ?? 0) + 1;
  }
  return m;
};
const only = (f: Partial<typeof EMPTY_INVENTORY_ITEM_FILTERS>) =>
  applyInventoryItemFilters(model.items, {
    ...EMPTY_INVENTORY_ITEM_FILTERS,
    ...f,
  });

describe("inventory items model — counts & distributions", () => {
  it("resolves exactly 18 items mapping to stored data", () => {
    expect(model.items.length).toBe(18);
    for (const r of model.items) expect(rawItem(r.itemId)).toBeDefined();
  });

  it("matches stored category + status distributions", () => {
    expect(dist([...model.items], (r) => r.category)).toEqual({
      reagent: 9,
      consumable: 7,
      calibrator: 1,
      control: 1,
    });
    expect(dist([...model.items], (r) => r.status)).toEqual({
      "in-stock": 13,
      "low-stock": 1,
      expiring: 1,
      expired: 1,
      "out-of-stock": 1,
      quarantined: 1,
    });
  });

  it("resolves 20 lots; two items hold multiple lots; central-stock explicit", () => {
    const totalLots = model.items.reduce((n, r) => n + r.lots.length, 0);
    expect(totalLots).toBe(20);
    expect(
      model.items
        .filter((r) => r.lotCount > 1)
        .map((r) => r.itemId)
        .sort(),
    ).toEqual(["INV-DEMO-001", "INV-DEMO-017"]);
    // Central stock: department is null (rendered "Central stock" in the UI).
    expect(model.items.filter((r) => r.departmentId === null).length).toBe(2);
    expect(item("INV-DEMO-016").departmentId).toBeNull();
  });
});

describe("inventory items model — stored fields copied (never derived)", () => {
  it("copies item status/quantity/reorder/unit exactly", () => {
    for (const r of model.items) {
      const raw = rawItem(r.itemId);
      expect(r.status).toBe(raw.status);
      expect(r.quantityOnHand).toBe(raw.quantityOnHand);
      expect(r.reorderLevel).toBe(raw.reorderLevel);
      expect(r.unitOfMeasure).toBe(raw.unitOfMeasure);
    }
  });

  it("copies every stored lot field verbatim (status/dates/quantity/manufacturer)", () => {
    for (const r of model.items)
      for (const lot of r.lots) {
        const raw = DEMO_DATASET.reagentLots.find((l) => l.id === lot.lotId)!;
        expect(lot.status).toBe(raw.status);
        expect(lot.manufacturer).toBe(raw.manufacturer);
        expect(lot.quantityRemaining).toBe(raw.quantityRemaining);
        expect(lot.receivedAt).toBe(raw.receivedAt);
        expect(lot.openedAt).toBe(raw.openedAt ?? null);
        expect(lot.expiresAt).toBe(raw.expiresAt);
      }
  });

  it("projects manufacturer context only through the stored lot relationship", () => {
    // INV-001 has two Meridian lots → one distinct manufacturer.
    expect(item("INV-DEMO-001").manufacturers).toEqual([
      "Meridian Instruments",
    ]);
    // An item with no lots has no manufacturers (synthetic).
    const src = inventoryItemsSource();
    const m = buildInventoryItemsModel({ ...src, reagentLots: [] });
    for (const r of m.items) {
      expect(r.lots).toEqual([]);
      expect(r.manufacturers).toEqual([]);
      expect(r.earliestExpiresAt).toBeNull();
    }
  });
});

describe("inventory items model — status/date independence", () => {
  it("an extreme quantity below reorder does NOT derive low-stock", () => {
    const src = inventoryItemsSource();
    const inStock = src.inventoryItems.find((i) => i.status === "in-stock")!;
    const m = buildInventoryItemsModel({
      ...src,
      inventoryItems: src.inventoryItems.map((i) =>
        i.id === inStock.id
          ? { ...i, quantityOnHand: 0, reorderLevel: 999 }
          : i,
      ),
    });
    const r = m.items.find((x) => x.itemId === inStock.id)!;
    expect(r.status).toBe("in-stock");
    expect(r.isAttention).toBe(false);
  });

  it("old/future lot expiry does NOT derive expired/expiring; lot status unchanged", () => {
    const src = inventoryItemsSource();
    const inStock = src.inventoryItems.find((i) => i.status === "in-stock")!;
    const lotId = inStock.reagentLotIds[0]!;
    const m = buildInventoryItemsModel({
      ...src,
      reagentLots: src.reagentLots.map((l) =>
        l.id === lotId ? { ...l, expiresAt: "2000-01-01T00:00:00-06:00" } : l,
      ),
    });
    const r = m.items.find((x) => x.itemId === inStock.id)!;
    expect(r.status).toBe("in-stock"); // item status unchanged
    const lot = r.lots.find((l) => l.lotId === lotId)!;
    expect(lot.status).toBe(
      src.reagentLots.find((l) => l.id === lotId)!.status,
    ); // lot status copied, not recomputed
    expect(r.earliestExpiresAt).toBe("2000-01-01T00:00:00-06:00"); // stored date
  });

  it("item status is independent from lot statuses", () => {
    // INV-005 is stored 'low-stock' with a stored 'low-stock' lot; INV-013 is
    // 'expired' with an 'expired' lot — both copied, neither derived.
    expect(item("INV-DEMO-005").status).toBe("low-stock");
    expect(item("INV-DEMO-013").status).toBe("expired");
    // A control item stored 'quarantined' keeps that status.
    expect(item("INV-DEMO-018").status).toBe("quarantined");
  });
});

describe("inventory items model — ordering, relationships, privacy", () => {
  it("lots are ordered by canonical status → stored expiry → id", () => {
    // INV-017 has two in-stock SST lots; order is deterministic by expiry then id.
    const lots = item("INV-DEMO-017").lots;
    expect(lots.length).toBe(2);
    for (let i = 1; i < lots.length; i++)
      expect(lots[i - 1]!.expiresAt <= lots[i]!.expiresAt).toBe(true);
  });

  it("default order puts attention items first, then canonical status", () => {
    const firstFive = model.items.slice(0, 5);
    expect(firstFive.every((r) => r.isAttention)).toBe(true);
    expect(firstFive.map((r) => r.status)).toEqual([
      "low-stock",
      "expiring",
      "expired",
      "out-of-stock",
      "quarantined",
    ]);
  });

  it("throws for a broken required relationship", () => {
    const src = inventoryItemsSource();
    for (const broken of [{ facilities: [] }, { organization: undefined }]) {
      expect(() => buildInventoryItemsModel({ ...src, ...broken })).toThrow(
        InventoryItemsModelError,
      );
    }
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
    const src = inventoryItemsSource();
    const before = JSON.stringify([src.inventoryItems, src.reagentLots]);
    buildInventoryItemsModel(src);
    applyInventoryItemFilters(model.items, EMPTY_INVENTORY_ITEM_FILTERS);
    expect(JSON.stringify([src.inventoryItems, src.reagentLots])).toBe(before);
  });

  it("yields a valid empty model for an empty item set", () => {
    const src = inventoryItemsSource();
    const m = buildInventoryItemsModel({ ...src, inventoryItems: [] });
    expect(m.items).toEqual([]);
    expect(m.categories).toEqual([]);
  });
});

describe("inventory items model — filters, search, selection", () => {
  it("filters by category, status, department, lot context", () => {
    expect(only({ category: "consumable" }).length).toBe(7);
    expect(only({ status: "in-stock" }).length).toBe(13);
    expect(only({ department: "DEP-DEMO-CHE" }).length).toBe(5);
    expect(only({ lots: "multiple-lots" }).length).toBe(2);
    expect(only({ lots: "one-lot" }).length).toBe(16);
    expect(only({ lots: "no-lots" }).length).toBe(0);
  });

  it("search matches identity, storage, lot number, and manufacturer", () => {
    expect(only({ search: "cbc-24" }).length).toBe(1); // stored lot number
    expect(only({ search: "meridian" }).length).toBeGreaterThan(0); // manufacturer
    expect(only({ search: "che-b" }).length).toBeGreaterThan(0); // storage
    expect(only({ search: "zzzz" }).length).toBe(0);
  });

  it("resolves a valid selection and clears an unknown one", () => {
    const validIds = new Set(model.items.map((r) => r.itemId));
    expect(parseSelectedItem("INV-DEMO-001", validIds)).toBe("INV-DEMO-001");
    expect(parseSelectedItem("INV-DEMO-999", validIds)).toBeNull();
    expect(parseSelectedItem(null, validIds)).toBeNull();
  });
});

describe("inventory items model source hygiene", () => {
  it("the model dir computes no low-stock/reorder/expiry/suitability, no wall clock", () => {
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
        /daysOfSupply|reorderAmount|belowReorder|suitability|usableQuantity|expiringSoon/i,
      );
    }
  });
});
