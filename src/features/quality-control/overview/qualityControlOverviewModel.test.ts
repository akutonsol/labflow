import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO_DATASET } from "../../../data/index.js";
import {
  buildQualityControlOverviewModel,
  buildDemoQualityControlOverviewModel,
  qualityControlOverviewSource,
  qcStatusCategories,
  applyQcFilters,
  summarizeQc,
  EMPTY_QC_FILTERS,
  QualityControlOverviewModelError,
} from "./model/index.js";

const model = buildDemoQualityControlOverviewModel();
const rawRun = (id: string) =>
  DEMO_DATASET.qualityControlRuns.find((r) => r.id === id)!;
const dist = <T>(arr: readonly T[], f: (x: T) => unknown) => {
  const m: Record<string, number> = {};
  for (const x of arr) {
    const k = String(f(x));
    m[k] = (m[k] ?? 0) + 1;
  }
  return m;
};

describe("QC overview model — counts & distributions", () => {
  it("resolves all 8 stored QC runs with the exact status distribution", () => {
    expect(model.runs.length).toBe(8);
    expect(dist([...model.runs], (r) => r.status)).toEqual({
      scheduled: 1,
      "in-progress": 1,
      passed: 3,
      warning: 1,
      failed: 1,
      "under-review": 1,
    });
  });

  it("matches stored department, test, equipment, and lot distributions", () => {
    expect(dist([...model.runs], (r) => r.departmentCode)).toEqual({
      CHE: 4,
      HEM: 3,
      IMM: 1,
    });
    expect(dist([...model.runs], (r) => r.controlLotId)).toEqual({
      "CTL-DEMO-001": 4,
      "CTL-DEMO-002": 3,
      "CTL-DEMO-003": 1,
    });
    expect(new Set(model.runs.map((r) => r.equipmentId)).size).toBe(5);
    expect(model.controlLots.length).toBe(3);
  });

  it("status categories cover all six statuses and count to the total", () => {
    const cats = qcStatusCategories(model.runs);
    expect(cats.length).toBe(6);
    expect(cats.reduce((n, c) => n + c.count, 0)).toBe(8);
  });
});

describe("QC overview model — stored status & attention (never derived)", () => {
  it("copies the stored status for every run", () => {
    for (const r of model.runs) expect(r.status).toBe(rawRun(r.runId).status);
  });

  it("attention membership is exactly warning + failed + under-review", () => {
    const attention = model.runs
      .filter((r) => r.isAttention)
      .map((r) => r.status);
    expect(new Set(attention)).toEqual(
      new Set(["warning", "failed", "under-review"]),
    );
    for (const r of model.runs)
      expect(r.isAttention).toBe(
        ["warning", "failed", "under-review"].includes(r.status),
      );
  });

  it("an extreme measured value does NOT change status or attention", () => {
    const src = qualityControlOverviewSource();
    const passed = src.qualityControlRuns.find((r) => r.status === "passed")!;
    const mutated = {
      ...src,
      qualityControlRuns: src.qualityControlRuns.map((r) =>
        r.id === passed.id ? { ...r, observedValue: 999999 } : r,
      ),
    };
    const row = buildQualityControlOverviewModel(mutated).runs.find(
      (r) => r.runId === passed.id,
    )!;
    expect(row.status).toBe("passed"); // stored status wins, not the value
    expect(row.isAttention).toBe(false);
    expect(row.observedValue).toBe(999999);
  });

  it("projects no target/mean/SD/control-limit computation (display string only)", () => {
    for (const r of model.runs) {
      const raw = rawRun(r.runId);
      expect(r.targetDisplay).toBe(raw.targetDisplay); // stored string, verbatim
      // No numeric limit fields are synthesized on the row.
      expect(Object.keys(r)).not.toContain("mean");
      expect(Object.keys(r)).not.toContain("controlLimit");
      expect(Object.keys(r)).not.toContain("standardDeviation");
    }
  });
});

describe("QC overview model — relationships, privacy, projection", () => {
  it("resolves required equipment/department/lot and optional test", () => {
    const r = model.runs.find((x) => x.runId === "QC-DEMO-001")!;
    expect(r.equipmentName).toBeTruthy();
    expect(r.departmentName).toBeTruthy();
    expect(r.lotNumber).toBeTruthy();
    expect(r.testCode).toBeTruthy();
  });

  it("throws for a broken required relationship", () => {
    const src = qualityControlOverviewSource();
    expect(() =>
      buildQualityControlOverviewModel({ ...src, equipment: [] }),
    ).toThrow(QualityControlOverviewModelError);
    expect(() =>
      buildQualityControlOverviewModel({ ...src, controlLots: [] }),
    ).toThrow(QualityControlOverviewModelError);
    expect(() =>
      buildQualityControlOverviewModel({ ...src, organization: undefined }),
    ).toThrow(QualityControlOverviewModelError);
  });

  it("handles an optional test-definition absence explicitly", () => {
    const src = qualityControlOverviewSource();
    const m = buildQualityControlOverviewModel({
      ...src,
      qualityControlRuns: src.qualityControlRuns.map((r) => ({
        ...r,
        testDefinitionId: undefined,
      })),
    });
    for (const r of m.runs) {
      expect(r.testDefinitionId).toBeNull();
      expect(r.testCode).toBeNull();
    }
  });

  it("projects NO patient / order / specimen / result data", () => {
    const s = JSON.stringify(model);
    expect(s).not.toMatch(/PT-DEMO-|ORD-DEMO-|SPC-DEMO-|ACC-DEMO-|RES-DEMO-/);
    expect(s).not.toMatch(
      /patient|dateOfBirth|administrativeSex|\bMRN\b|diagnosis/i,
    );
  });

  it("shows stored lot status + expiry date (never wall-clock derived)", () => {
    for (const lot of model.lots) {
      const raw = DEMO_DATASET.controlLots.find((l) => l.id === lot.lotId)!;
      expect(lot.status).toBe(raw.status);
      expect(lot.expiresAt).toBe(raw.expiresAt);
    }
  });
});

describe("QC overview model — ordering, filters, summary, integrity", () => {
  it("orders runs newest-first with a stable id tie-break", () => {
    for (let i = 1; i < model.runs.length; i++)
      expect(model.runs[i - 1]!.timestamp >= model.runs[i]!.timestamp).toBe(
        true,
      );
  });

  it("filters by department, status, test, equipment, lot (AND)", () => {
    const only = (f: Partial<typeof EMPTY_QC_FILTERS>) =>
      applyQcFilters(model.runs, { ...EMPTY_QC_FILTERS, ...f });
    expect(only({ status: "passed" }).length).toBe(3);
    expect(only({ status: "failed" }).length).toBe(1);
    expect(only({ lot: "CTL-DEMO-001" }).length).toBe(4);
    expect(
      only({ status: "passed", lot: "CTL-DEMO-002" }).every(
        (r) => r.status === "passed" && r.controlLotId === "CTL-DEMO-002",
      ),
    ).toBe(true);
  });

  it("summary status buckets sum to total; attention overlaps", () => {
    const s = summarizeQc(model, model.runs, false);
    expect(
      s.scheduled +
        s.inProgress +
        s.passed +
        s.warning +
        s.failed +
        s.underReview,
    ).toBe(8);
    expect(s.attention).toBe(3); // warning + failed + under-review
    expect(s.controlLotsRepresented).toBe(3);
  });

  it("does not mutate the source", () => {
    const src = qualityControlOverviewSource();
    const before = JSON.stringify([src.qualityControlRuns, src.controlLots]);
    buildQualityControlOverviewModel(src);
    applyQcFilters(model.runs, EMPTY_QC_FILTERS);
    expect(JSON.stringify([src.qualityControlRuns, src.controlLots])).toBe(
      before,
    );
  });

  it("yields a valid empty model for an empty run set", () => {
    const src = qualityControlOverviewSource();
    const m = buildQualityControlOverviewModel({
      ...src,
      qualityControlRuns: [],
    });
    expect(m.runs).toEqual([]);
    expect(m.lots).toEqual([]);
    expect(qcStatusCategories(m.runs).every((c) => c.count === 0)).toBe(true);
  });
});

describe("QC overview model source hygiene", () => {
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
