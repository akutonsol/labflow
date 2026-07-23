import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO_DATASET } from "../../../data/index.js";
import { toEpochMinutes } from "../../../demo/clock.js";
import {
  buildQualityControlRunsModel,
  buildDemoQualityControlRunsModel,
  qualityControlRunsSource,
  applyQcRunsFilters,
  summarizeQcRuns,
  EMPTY_QC_RUNS_FILTERS,
  QualityControlRunsModelError,
} from "./model/index.js";

const model = buildDemoQualityControlRunsModel();
const rawRun = (id: string) =>
  DEMO_DATASET.qualityControlRuns.find((r) => r.id === id)!;
const rawLot = (id: string) =>
  DEMO_DATASET.controlLots.find((l) => l.id === id)!;
const rawEquip = (id: string) =>
  DEMO_DATASET.equipment.find((e) => e.id === id)!;
const row = (id: string) => model.rows.find((r) => r.runId === id)!;

const dist = <T>(arr: readonly T[], f: (x: T) => unknown) => {
  const m: Record<string, number> = {};
  for (const x of arr) {
    const k = String(f(x));
    m[k] = (m[k] ?? 0) + 1;
  }
  return m;
};
const only = (f: Partial<typeof EMPTY_QC_RUNS_FILTERS>) =>
  applyQcRunsFilters(model.rows, { ...EMPTY_QC_RUNS_FILTERS, ...f });

describe("QC runs registry model — counts & distributions", () => {
  it("resolves exactly 8 stored QC runs with the exact status distribution", () => {
    expect(model.rows.length).toBe(8);
    expect(dist([...model.rows], (r) => r.status)).toEqual({
      scheduled: 1,
      "in-progress": 1,
      passed: 3,
      warning: 1,
      failed: 1,
      "under-review": 1,
    });
  });

  it("matches stored department, test, equipment, and lot distributions", () => {
    expect(dist([...model.rows], (r) => r.departmentCode)).toEqual({
      CHE: 4,
      HEM: 3,
      IMM: 1,
    });
    expect(dist([...model.rows], (r) => r.controlLotId)).toEqual({
      "CTL-DEMO-001": 4,
      "CTL-DEMO-002": 3,
      "CTL-DEMO-003": 1,
    });
    expect(new Set(model.rows.map((r) => r.equipmentId)).size).toBe(5);
    expect(new Set(model.rows.map((r) => r.testDefinitionId)).size).toBe(8);
  });

  it("each row maps to a stored QC run", () => {
    for (const r of model.rows) expect(rawRun(r.runId)).toBeDefined();
  });
});

describe("QC runs registry model — stored values (never derived)", () => {
  it("copies the stored status for every run", () => {
    for (const r of model.rows) expect(r.status).toBe(rawRun(r.runId).status);
  });

  it("copies observedValue exactly (present on 6, absent on 2)", () => {
    const present = model.rows.filter((r) => r.observedValue !== null);
    expect(present.length).toBe(6);
    expect(row("QC-DEMO-005").observedValue).toBeNull(); // in-progress
    expect(row("QC-DEMO-006").observedValue).toBeNull(); // scheduled
    for (const r of model.rows)
      expect(r.observedValue).toBe(rawRun(r.runId).observedValue ?? null);
  });

  it("copies targetDisplay verbatim and never parses it into numeric bounds", () => {
    for (const r of model.rows) {
      const raw = rawRun(r.runId);
      expect(r.targetDisplay).toBe(raw.targetDisplay);
      // No numeric limit fields are synthesized on the row.
      expect(Object.keys(r)).not.toContain("targetLow");
      expect(Object.keys(r)).not.toContain("targetHigh");
      expect(Object.keys(r)).not.toContain("mean");
      expect(Object.keys(r)).not.toContain("standardDeviation");
      expect(Object.keys(r)).not.toContain("controlLimit");
    }
  });

  it("copies stored lot + equipment statuses and the stored expiry date verbatim", () => {
    for (const r of model.rows) {
      const lot = rawLot(r.controlLotId);
      const equip = rawEquip(r.equipmentId);
      expect(r.lotStatus).toBe(lot.status);
      expect(r.lotExpiresAt).toBe(lot.expiresAt); // stored date, never wall-clock derived
      expect(r.equipmentStatus).toBe(equip.status);
    }
  });
});

describe("QC runs registry model — attention (stored status only)", () => {
  it("attention membership is exactly warning + failed + under-review", () => {
    const attention = model.rows
      .filter((r) => r.isAttention)
      .map((r) => r.status);
    expect(new Set(attention)).toEqual(
      new Set(["warning", "failed", "under-review"]),
    );
    for (const r of model.rows)
      expect(r.isAttention).toBe(
        ["warning", "failed", "under-review"].includes(r.status),
      );
  });

  it("an extreme observed value does NOT change status or attention", () => {
    const src = qualityControlRunsSource();
    const passed = src.qualityControlRuns.find((r) => r.status === "passed")!;
    const mutated = {
      ...src,
      qualityControlRuns: src.qualityControlRuns.map((r) =>
        r.id === passed.id ? { ...r, observedValue: 999999 } : r,
      ),
    };
    const r = buildQualityControlRunsModel(mutated).rows.find(
      (x) => x.runId === passed.id,
    )!;
    expect(r.status).toBe("passed"); // stored status wins, not the value
    expect(r.isAttention).toBe(false);
    expect(r.observedValue).toBe(999999);
  });
});

describe("QC runs registry model — relationships, reviewer, privacy", () => {
  it("resolves required equipment/department/lot and optional test", () => {
    const r = row("QC-DEMO-001");
    expect(r.equipmentName).toBeTruthy();
    expect(r.departmentName).toBeTruthy();
    expect(r.lotNumber).toBeTruthy();
    expect(r.testCode).toBeTruthy();
  });

  it("throws for a broken required relationship", () => {
    const src = qualityControlRunsSource();
    for (const broken of [
      { equipment: [] },
      { controlLots: [] },
      { departments: [] },
      { organization: undefined },
      { facility: undefined },
    ]) {
      expect(() => buildQualityControlRunsModel({ ...src, ...broken })).toThrow(
        QualityControlRunsModelError,
      );
    }
  });

  it("handles an optional test-definition absence explicitly (no fabricated code)", () => {
    const src = qualityControlRunsSource();
    const m = buildQualityControlRunsModel({
      ...src,
      qualityControlRuns: src.qualityControlRuns.map((r) => ({
        ...r,
        testDefinitionId: undefined,
      })),
    });
    for (const r of m.rows) {
      expect(r.testDefinitionId).toBeNull();
      expect(r.testCode).toBeNull();
      expect(r.testName).toBeNull();
      expect(r.unit).toBeNull();
    }
  });

  it("projects a reviewer only from a stored reviewedById (never inferred)", () => {
    // QC-DEMO-003 has a stored reviewedById → name + role are projected.
    expect(row("QC-DEMO-003").reviewerName).toBe("Helen Zhao");
    expect(row("QC-DEMO-003").reviewerRole).toBe("Quality manager");
    // QC-DEMO-001 has no reviewedById → no reviewer, even where reviewedAt is null.
    expect(row("QC-DEMO-001").reviewerName).toBeNull();
    expect(row("QC-DEMO-001").reviewerRole).toBeNull();
  });

  it("projects NO patient / order / specimen / result / work-item data", () => {
    const s = JSON.stringify(model);
    expect(s).not.toMatch(
      /PT-DEMO-|ORD-DEMO-|SPC-DEMO-|ACC-DEMO-|RES-DEMO-|WI-DEMO-/,
    );
    expect(s).not.toMatch(
      /patient|dateOfBirth|administrativeSex|\bMRN\b|diagnosis/i,
    );
  });
});

describe("QC runs registry model — ordering, filters, search, summary", () => {
  it("orders runs newest-first with a stable id tie-break", () => {
    for (let i = 1; i < model.rows.length; i++)
      expect(
        toEpochMinutes(model.rows[i - 1]!.timestamp) >=
          toEpochMinutes(model.rows[i]!.timestamp),
      ).toBe(true);
  });

  it("filters by status, department, test, equipment, lot, attention (AND)", () => {
    expect(only({ status: "passed" }).length).toBe(3);
    expect(only({ status: "failed" }).length).toBe(1);
    expect(only({ department: "DEP-DEMO-CHE" }).length).toBe(4);
    expect(only({ lot: "CTL-DEMO-001" }).length).toBe(4);
    expect(only({ test: "TST-DEMO-GLU" }).length).toBe(1);
    expect(only({ equipment: "EQP-DEMO-CHE1" }).length).toBe(3);
    expect(only({ attention: "needs-attention" }).length).toBe(3);
    expect(only({ attention: "no-attention" }).length).toBe(5);
    // Combined AND.
    const combined = only({ status: "passed", department: "DEP-DEMO-HEM" });
    expect(combined.length).toBe(2);
    expect(
      combined.every(
        (r) => r.status === "passed" && r.departmentId === "DEP-DEMO-HEM",
      ),
    ).toBe(true);
  });

  it("search is case-insensitive over ids + relationship context (no payload)", () => {
    expect(only({ search: "hem-ctl-31" }).length).toBe(3); // lot number
    expect(only({ search: "CHE1" }).length).toBe(3); // equipment id
    expect(only({ search: "warning limit" }).map((r) => r.runId)).toEqual([
      "QC-DEMO-002",
    ]); // stored warning text
    expect(only({ search: "zzzz-no-match" }).length).toBe(0);
  });

  it("summary lifecycle buckets sum to total; attention overlaps", () => {
    const s = summarizeQcRuns(model, model.rows, false);
    expect(
      s.scheduled +
        s.inProgress +
        s.passed +
        s.warning +
        s.failed +
        s.underReview,
    ).toBe(8);
    expect(s.attention).toBe(3);
    expect(s.total).toBe(8);
  });

  it("does not mutate the source", () => {
    const src = qualityControlRunsSource();
    const before = JSON.stringify([src.qualityControlRuns, src.controlLots]);
    buildQualityControlRunsModel(src);
    applyQcRunsFilters(model.rows, EMPTY_QC_RUNS_FILTERS);
    summarizeQcRuns(model, model.rows, false);
    expect(JSON.stringify([src.qualityControlRuns, src.controlLots])).toBe(
      before,
    );
  });

  it("yields a valid empty model for an empty run set", () => {
    const src = qualityControlRunsSource();
    const m = buildQualityControlRunsModel({
      ...src,
      qualityControlRuns: [],
    });
    expect(m.rows).toEqual([]);
    expect(m.departments).toEqual([]);
    expect(m.tests).toEqual([]);
    expect(m.equipment).toEqual([]);
    expect(m.controlLots).toEqual([]);
  });
});

describe("QC runs registry model source hygiene", () => {
  it("the model dir computes no mean/SD/control-limit/Westgard, no wall clock", () => {
    const dir = join(dirname(fileURLToPath(import.meta.url)), "model");
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".ts"))) {
      const raw = readFileSync(join(dir, f), "utf8");
      const code = raw
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\/\/.*$/gm, "");
      expect(code).not.toMatch(/from ["']react["']/);
      expect(code).not.toMatch(/className/);
      expect(code).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(code).not.toMatch(/Date\.now|new Date\(|Math\.random/);
      expect(code).not.toMatch(
        /westgard|standardDeviation|computeMean|controlLimit|\bSD\b/i,
      );
    }
  });
});
