import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO_DATASET } from "../../../data/index.js";
import {
  buildEquipmentDetailLookup,
  buildDemoEquipmentDetailLookup,
  equipmentDetailSource,
  EquipmentDetailModelError,
  type EquipmentDetailModel,
} from "./model/index.js";

const rawEquip = (id: string) =>
  DEMO_DATASET.equipment.find((e) => e.id === id)!;

function model(id: string): EquipmentDetailModel {
  const lookup = buildDemoEquipmentDetailLookup(id);
  if (lookup.kind !== "found") throw new Error(`expected found for ${id}`);
  return lookup.model;
}

describe("equipment detail model — identity & status", () => {
  const cases: Array<[string, string]> = [
    ["EQP-DEMO-HEM1", "online"],
    ["EQP-DEMO-HEM2", "busy"],
    ["EQP-DEMO-IMM1", "maintenance"],
    ["EQP-DEMO-MIC1", "warning"],
    ["EQP-DEMO-HIS1", "offline"],
  ];
  it("resolves each stored status verbatim with copied identity fields", () => {
    for (const [id, status] of cases) {
      const m = model(id);
      expect(m.identity.status).toBe(status);
      const raw = rawEquip(id);
      expect(m.identity.name).toBe(raw.name);
      expect(m.identity.manufacturer).toBe(raw.manufacturer);
      expect(m.identity.model).toBe(raw.model);
      expect(m.identity.serialNumber).toBe(raw.serialNumber);
    }
  });

  it("attention flag is stored-status only (offline/warning/maintenance)", () => {
    expect(model("EQP-DEMO-HIS1").identity.isAttention).toBe(true); // offline
    expect(model("EQP-DEMO-MIC1").identity.isAttention).toBe(true); // warning
    expect(model("EQP-DEMO-IMM1").identity.isAttention).toBe(true); // maintenance
    expect(model("EQP-DEMO-HEM1").identity.isAttention).toBe(false); // online
    expect(model("EQP-DEMO-HEM2").identity.isAttention).toBe(false); // busy
  });

  it("projects stored placement (organization/facility/department)", () => {
    const m = model("EQP-DEMO-HEM1");
    expect(m.placement.organizationName).toBeTruthy();
    expect(m.placement.facilityName).toBeTruthy();
    expect(m.placement.departmentName).toBeTruthy();
    expect(m.placement.departmentCode).toBe("HEM");
  });
});

describe("equipment detail model — maintenance (stored only)", () => {
  it("shows every stored maintenance record for the equipment, copied verbatim", () => {
    for (const id of DEMO_DATASET.equipment.map((e) => e.id)) {
      const m = model(id);
      const stored = DEMO_DATASET.maintenanceRecords.filter(
        (r) => r.equipmentId === id,
      );
      expect(m.maintenanceRecords.length).toBe(stored.length);
      for (const view of m.maintenanceRecords) {
        const raw = stored.find((r) => r.id === view.recordId)!;
        expect(view.status).toBe(raw.status); // copied, not computed
        expect(view.type).toBe(raw.type);
        expect(view.scheduledAt).toBe(raw.scheduledAt);
        expect(view.completedAt).toBe(raw.completedAt ?? null);
      }
    }
  });

  it("shows a stored 'overdue' maintenance status verbatim (HIS1)", () => {
    const m = model("EQP-DEMO-HIS1");
    expect(m.maintenanceRecords[0]!.status).toBe("overdue");
    expect(m.maintenanceRecords[0]!.statusLabel).toBe("Overdue");
  });

  it("copies stored equipment dates and never recomputes them from records", () => {
    for (const id of DEMO_DATASET.equipment.map((e) => e.id)) {
      const m = model(id);
      const raw = rawEquip(id);
      expect(m.dates.lastMaintenanceAt).toBe(raw.lastMaintenanceAt ?? null);
      expect(m.dates.nextMaintenanceAt).toBe(raw.nextMaintenanceAt ?? null);
    }
  });

  it("projects performer only from a stored performedById (name + role)", () => {
    // HEM1's record was performed by USR-DEMO-010 (Helen Zhao, quality-manager).
    const rec = model("EQP-DEMO-HEM1").maintenanceRecords[0]!;
    expect(rec.performerName).toBe("Helen Zhao");
    expect(rec.performerRole).toBe("Quality manager");
    // MIC1's record has no performer stored.
    const noPerformer = model("EQP-DEMO-MIC1").maintenanceRecords[0]!;
    expect(noPerformer.performerName).toBeNull();
  });

  it("an empty maintenance source yields an honest empty state", () => {
    const src = equipmentDetailSource();
    const lookup = buildEquipmentDetailLookup(
      { ...src, maintenanceRecords: [] },
      "EQP-DEMO-HEM1",
    );
    if (lookup.kind !== "found") throw new Error("expected found");
    expect(lookup.model.maintenanceRecords).toEqual([]);
    expect(lookup.model.maintenanceSummary.recordCount).toBe(0);
    expect(lookup.model.maintenanceActivity).toEqual([]);
    // Stored equipment dates are still shown (they are not from records).
    expect(lookup.model.dates.lastMaintenanceAt).not.toBeNull();
  });
});

describe("equipment detail model — date/status independence", () => {
  it("an old scheduled date does NOT derive an overdue state", () => {
    const src = equipmentDetailSource();
    const online = src.equipment.find((e) => e.status === "online")!;
    const mutated = {
      ...src,
      maintenanceRecords: src.maintenanceRecords.map((m) =>
        m.equipmentId === online.id
          ? { ...m, scheduledAt: "2000-01-01T00:00:00-06:00" }
          : m,
      ),
    };
    const lookup = buildEquipmentDetailLookup(mutated, online.id);
    if (lookup.kind !== "found") throw new Error("expected found");
    // Maintenance status is still the stored one; equipment status unchanged.
    const rec = lookup.model.maintenanceRecords[0]!;
    expect(rec.status).toBe(
      src.maintenanceRecords.find((m) => m.equipmentId === online.id)!.status,
    );
    expect(lookup.model.identity.status).toBe("online");
  });

  it("a future date does NOT derive a due-soon state; no synthesized fields", () => {
    const m = model("EQP-DEMO-MOL1"); // scheduled record with a future nextDueAt
    const rec = m.maintenanceRecords[0]!;
    expect(Object.keys(rec)).not.toContain("overdue");
    expect(Object.keys(rec)).not.toContain("dueSoon");
    expect(Object.keys(rec)).not.toContain("daysUntil");
    expect(Object.keys(m.identity)).not.toContain("readiness");
  });

  it("maintenance status does not change equipment status", () => {
    const src = equipmentDetailSource();
    const online = src.equipment.find((e) => e.status === "online")!;
    const mutated = {
      ...src,
      maintenanceRecords: src.maintenanceRecords.map((m) =>
        m.equipmentId === online.id ? { ...m, status: "overdue" as const } : m,
      ),
    };
    const lookup = buildEquipmentDetailLookup(mutated, online.id);
    if (lookup.kind !== "found") throw new Error("expected found");
    expect(lookup.model.identity.status).toBe("online"); // unchanged
  });
});

describe("equipment detail model — QC & work context (stored relationships)", () => {
  it("counts related QC runs + attention + distribution from stored data", () => {
    const m = model("EQP-DEMO-CHE1"); // 3 QC runs: passed, warning, under-review
    expect(m.qc.runCount).toBe(3);
    expect(m.qc.attentionCount).toBe(2); // warning + under-review
    const dist = Object.fromEntries(
      m.qc.distribution.map((d) => [d.status, d.count]),
    );
    expect(dist).toEqual({ passed: 1, warning: 1, "under-review": 1 });
    // Equipment with no QC runs projects an empty distribution.
    expect(model("EQP-DEMO-MIC1").qc.runCount).toBe(0);
    expect(model("EQP-DEMO-MIC1").qc.distribution).toEqual([]);
  });

  it("counts related + active work items from stored statuses", () => {
    const activeStatuses = new Set([
      "queued",
      "assigned",
      "in-progress",
      "awaiting-review",
    ]);
    for (const id of DEMO_DATASET.equipment.map((e) => e.id)) {
      const m = model(id);
      const related = DEMO_DATASET.workItems.filter(
        (w) => w.equipmentId === id,
      );
      expect(m.work.workItemCount).toBe(related.length);
      expect(m.work.activeCount).toBe(
        related.filter((w) => activeStatuses.has(w.status)).length,
      );
      const distTotal = m.work.distribution.reduce((n, d) => n + d.count, 0);
      expect(distTotal).toBe(related.length);
    }
  });
});

describe("equipment detail model — activity, ordering, relationships", () => {
  it("derives Scheduled/Completed maintenance events from stored dates, newest first", () => {
    // HEM1: preventive completed → Scheduled + Completed (2 events).
    const m = model("EQP-DEMO-HEM1");
    expect(m.maintenanceActivity.length).toBe(2);
    expect(
      m.maintenanceActivity[0]!.timestamp >=
        m.maintenanceActivity[1]!.timestamp,
    ).toBe(true);
    // The Completed event carries the stored performer as actor.
    const completed = m.maintenanceActivity.find((e) =>
      e.key.endsWith(":completed"),
    )!;
    expect(completed.actor).toBe("Helen Zhao");
    // No 'started' event exists (schema stores no startedAt).
    expect(m.maintenanceActivity.some((e) => e.key.endsWith(":started"))).toBe(
      false,
    );
  });

  it("a scheduled-only record yields a single Scheduled event", () => {
    // MIC1: verification scheduled, no completedAt → 1 event.
    const m = model("EQP-DEMO-MIC1");
    expect(m.maintenanceActivity.length).toBe(1);
    expect(m.maintenanceActivity[0]!.key.endsWith(":scheduled")).toBe(true);
  });

  it("throws for a broken required relationship", () => {
    const src = equipmentDetailSource();
    for (const broken of [
      { departments: [] },
      { facilities: [] },
      { organization: undefined },
    ]) {
      expect(() =>
        buildEquipmentDetailLookup({ ...src, ...broken }, "EQP-DEMO-HEM1"),
      ).toThrow(EquipmentDetailModelError);
    }
  });

  it("returns not-found for an unknown equipment (no fabrication)", () => {
    const lookup = buildDemoEquipmentDetailLookup("EQP-DEMO-ZZ9");
    expect(lookup.kind).toBe("not-found");
    if (lookup.kind === "not-found")
      expect(lookup.equipmentId).toBe("EQP-DEMO-ZZ9");
  });
});

describe("equipment detail model — privacy & integrity", () => {
  it("projects NO patient / order / specimen / result-value data", () => {
    const s = JSON.stringify(model("EQP-DEMO-CHE1"));
    expect(s).not.toMatch(/PT-DEMO-|ORD-DEMO-|SPC-DEMO-|ACC-DEMO-|RES-DEMO-/);
    expect(s).not.toMatch(
      /patient|dateOfBirth|administrativeSex|\bMRN\b|diagnosis|observedValue/i,
    );
  });

  it("does not mutate the source", () => {
    const src = equipmentDetailSource();
    const before = JSON.stringify([src.equipment, src.maintenanceRecords]);
    buildEquipmentDetailLookup(src, "EQP-DEMO-CHE1");
    buildEquipmentDetailLookup(src, "EQP-DEMO-ZZ9");
    expect(JSON.stringify([src.equipment, src.maintenanceRecords])).toBe(
      before,
    );
  });
});

describe("equipment detail model source hygiene", () => {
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
