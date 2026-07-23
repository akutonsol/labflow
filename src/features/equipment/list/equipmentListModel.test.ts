import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO_DATASET } from "../../../data/index.js";
import {
  buildEquipmentListModel,
  buildDemoEquipmentListModel,
  equipmentListSource,
  applyEquipmentFilters,
  summarizeEquipment,
  EMPTY_EQUIPMENT_FILTERS,
  EquipmentListModelError,
} from "./model/index.js";

const model = buildDemoEquipmentListModel();
const rawEquip = (id: string) =>
  DEMO_DATASET.equipment.find((e) => e.id === id)!;
const row = (id: string) => model.rows.find((r) => r.equipmentId === id)!;

const dist = <T>(arr: readonly T[], f: (x: T) => unknown) => {
  const m: Record<string, number> = {};
  for (const x of arr) {
    const k = String(f(x));
    m[k] = (m[k] ?? 0) + 1;
  }
  return m;
};
const only = (f: Partial<typeof EMPTY_EQUIPMENT_FILTERS>) =>
  applyEquipmentFilters(model.rows, { ...EMPTY_EQUIPMENT_FILTERS, ...f });

describe("equipment model — counts & distributions", () => {
  it("resolves exactly 8 equipment with the exact status distribution", () => {
    expect(model.rows.length).toBe(8);
    expect(dist([...model.rows], (r) => r.status)).toEqual({
      online: 3,
      busy: 2,
      warning: 1,
      maintenance: 1,
      offline: 1,
    });
  });

  it("matches stored department, facility, and manufacturer distributions", () => {
    expect(dist([...model.rows], (r) => r.departmentCode)).toEqual({
      HEM: 2,
      CHE: 2,
      MIC: 1,
      MOL: 1,
      IMM: 1,
      HIS: 1,
    });
    expect(new Set(model.rows.map((r) => r.facilityId)).size).toBe(1);
    expect(dist([...model.rows], (r) => r.manufacturer)).toEqual({
      "Meridian Instruments": 2,
      "Vantage BioSystems": 3,
      "Corelab Systems": 2,
      "Aventa Diagnostics": 1,
    });
  });

  it("each row maps to stored equipment; status copied exactly", () => {
    for (const r of model.rows) {
      expect(rawEquip(r.equipmentId)).toBeDefined();
      expect(r.status).toBe(rawEquip(r.equipmentId).status);
    }
  });
});

describe("equipment model — attention (stored status only)", () => {
  it("attention membership is exactly offline + warning + maintenance", () => {
    const attention = model.rows
      .filter((r) => r.isAttention)
      .map((r) => r.status);
    expect(new Set(attention)).toEqual(
      new Set(["offline", "warning", "maintenance"]),
    );
    expect(model.rows.filter((r) => r.isAttention).length).toBe(3);
  });

  it("mirrors the dashboard equipment-attention set exactly", () => {
    // The Operations Dashboard flags offline/warning/maintenance instruments.
    const dashboardFlagged = new Set(
      DEMO_DATASET.equipment
        .filter((e) => ["offline", "warning", "maintenance"].includes(e.status))
        .map((e) => e.id),
    );
    const modelFlagged = new Set(
      model.rows.filter((r) => r.isAttention).map((r) => r.equipmentId),
    );
    expect(modelFlagged).toEqual(dashboardFlagged);
  });
});

describe("equipment model — maintenance context (stored only)", () => {
  it("counts stored maintenance records per equipment", () => {
    for (const r of model.rows) {
      const stored = DEMO_DATASET.maintenanceRecords.filter(
        (m) => m.equipmentId === r.equipmentId,
      ).length;
      expect(r.maintenance.recordCount).toBe(stored);
    }
    // Every demo equipment happens to have exactly one stored record.
    expect(model.rows.every((r) => r.maintenance.recordCount === 1)).toBe(true);
  });

  it("derives the most-recent record from stored dates and copies its status", () => {
    // HIS1's stored record is 'overdue' (a stored status, shown verbatim).
    expect(row("EQP-DEMO-HIS1").maintenance.latestStatus).toBe("overdue");
    // IMM1's stored record is 'in-progress'.
    expect(row("EQP-DEMO-IMM1").maintenance.latestStatus).toBe("in-progress");
    // MNT statuses are copied, not computed.
    for (const r of model.rows) {
      const rec = DEMO_DATASET.maintenanceRecords.find(
        (m) => m.id === r.maintenance.latestRecordId,
      )!;
      expect(r.maintenance.latestStatus).toBe(rec.status);
      expect(r.maintenance.latestType).toBe(rec.type);
    }
  });

  it("an old maintenance/service date does NOT create an overdue equipment state", () => {
    const src = equipmentListSource();
    const online = src.equipment.find((e) => e.status === "online")!;
    const mutated = {
      ...src,
      equipment: src.equipment.map((e) =>
        e.id === online.id
          ? { ...e, lastMaintenanceAt: "2000-01-01T00:00:00-06:00" }
          : e,
      ),
    };
    const r = buildEquipmentListModel(mutated).rows.find(
      (x) => x.equipmentId === online.id,
    )!;
    expect(r.status).toBe("online"); // stored status wins, no derived overdue
    expect(r.isAttention).toBe(false);
    // No overdue/due-soon fields are synthesized on the row.
    expect(Object.keys(r)).not.toContain("overdue");
    expect(Object.keys(r)).not.toContain("dueSoon");
    expect(Object.keys(r)).not.toContain("daysUntilService");
  });

  it("missing maintenance stays missing (no fabricated record)", () => {
    const src = equipmentListSource();
    const m = buildEquipmentListModel({ ...src, maintenanceRecords: [] });
    for (const r of m.rows) {
      expect(r.maintenance.recordCount).toBe(0);
      expect(r.maintenance.latestRecordId).toBeNull();
      expect(r.maintenance.latestStatus).toBeNull();
    }
  });
});

describe("equipment model — QC & work context (stored relationships)", () => {
  it("counts related QC runs from stored relationships", () => {
    for (const r of model.rows) {
      const stored = DEMO_DATASET.qualityControlRuns.filter(
        (q) => q.equipmentId === r.equipmentId,
      ).length;
      expect(r.qcRunCount).toBe(stored);
      expect(r.qcRepresented).toBe(stored > 0);
    }
    // CHE1 has 3 QC runs; MIC1/MOL1/HIS1 have none.
    expect(row("EQP-DEMO-CHE1").qcRunCount).toBe(3);
    expect(row("EQP-DEMO-MIC1").qcRepresented).toBe(false);
    expect(model.rows.filter((r) => r.qcRepresented).length).toBe(5);
  });

  it("counts related + active work items from stored statuses", () => {
    const activeStatuses = new Set([
      "queued",
      "assigned",
      "in-progress",
      "awaiting-review",
    ]);
    for (const r of model.rows) {
      const related = DEMO_DATASET.workItems.filter(
        (w) => w.equipmentId === r.equipmentId,
      );
      expect(r.workItemCount).toBe(related.length);
      expect(r.activeWorkItemCount).toBe(
        related.filter((w) => activeStatuses.has(w.status)).length,
      );
      // Active never exceeds total; both come from stored data.
      expect(r.activeWorkItemCount).toBeLessThanOrEqual(r.workItemCount);
    }
  });
});

describe("equipment model — relationships, ordering, privacy", () => {
  it("throws for a broken required relationship", () => {
    const src = equipmentListSource();
    for (const broken of [
      { departments: [] },
      { facilities: [] },
      { organization: undefined },
    ]) {
      expect(() => buildEquipmentListModel({ ...src, ...broken })).toThrow(
        EquipmentListModelError,
      );
    }
  });

  it("default order puts attention equipment first, then canonical status", () => {
    const attnRows = model.rows.filter((r) => r.isAttention);
    const firstThree = model.rows.slice(0, 3);
    expect(new Set(firstThree)).toEqual(new Set(attnRows));
    // Within attention, canonical status order: maintenance < warning < offline.
    expect(firstThree.map((r) => r.status)).toEqual([
      "maintenance",
      "warning",
      "offline",
    ]);
  });

  it("projects NO patient / order / specimen / result-value data", () => {
    const s = JSON.stringify(model);
    expect(s).not.toMatch(/PT-DEMO-|ORD-DEMO-|SPC-DEMO-|ACC-DEMO-|RES-DEMO-/);
    expect(s).not.toMatch(
      /patient|dateOfBirth|administrativeSex|\bMRN\b|diagnosis|observedValue/i,
    );
  });

  it("does not mutate the source", () => {
    const src = equipmentListSource();
    const before = JSON.stringify([src.equipment, src.maintenanceRecords]);
    buildEquipmentListModel(src);
    applyEquipmentFilters(model.rows, EMPTY_EQUIPMENT_FILTERS);
    summarizeEquipment(model, model.rows, false);
    expect(JSON.stringify([src.equipment, src.maintenanceRecords])).toBe(
      before,
    );
  });

  it("yields a valid empty model for an empty equipment set", () => {
    const src = equipmentListSource();
    const m = buildEquipmentListModel({ ...src, equipment: [] });
    expect(m.rows).toEqual([]);
    expect(m.departments).toEqual([]);
    expect(m.manufacturers).toEqual([]);
  });
});

describe("equipment model — filters, search, summary", () => {
  it("filters by status, department, facility, manufacturer, maintenance, qc", () => {
    expect(only({ status: "online" }).length).toBe(3);
    expect(only({ status: "offline" }).length).toBe(1);
    expect(only({ department: "DEP-DEMO-HEM" }).length).toBe(2);
    expect(only({ manufacturer: "Vantage BioSystems" }).length).toBe(3);
    expect(only({ maintenance: "has-records" }).length).toBe(8);
    expect(only({ maintenance: "no-records" }).length).toBe(0);
    expect(only({ qc: "represented" }).length).toBe(5);
    expect(only({ qc: "not-represented" }).length).toBe(3);
    // Combined AND.
    const combined = only({ status: "online", qc: "represented" });
    expect(
      combined.every((r) => r.status === "online" && r.qcRepresented),
    ).toBe(true);
  });

  it("search is case-insensitive over identity + placement (no result data)", () => {
    expect(only({ search: "vantage" }).length).toBe(3); // manufacturer
    expect(only({ search: "mhx5" }).length).toBe(2); // serial prefix
    expect(only({ search: "hematology" }).length).toBe(2); // name
    expect(only({ search: "zzzz" }).length).toBe(0);
  });

  it("summary status buckets sum to total; overlapping subsets are correct", () => {
    const s = summarizeEquipment(model, model.rows, false);
    expect(s.online + s.busy + s.maintenance + s.warning + s.offline).toBe(8);
    expect(s.attention).toBe(3);
    expect(s.withMaintenance).toBe(8);
    expect(s.inQc).toBe(5);
  });
});

describe("equipment model source hygiene", () => {
  it("the model dir computes no readiness/uptime/overdue and uses no wall clock", () => {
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
        /uptime|utilization|readiness|overdueDays|dueSoon|daysUntil/i,
      );
    }
  });
});
