import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO_DATASET } from "../../../data/index.js";
import {
  buildQualityControlRunDetailLookup,
  buildDemoQualityControlRunDetailLookup,
  qualityControlRunDetailSource,
  QualityControlRunDetailModelError,
  type QualityControlRunDetailModel,
} from "./model/index.js";

const rawRun = (id: string) =>
  DEMO_DATASET.qualityControlRuns.find((r) => r.id === id)!;

function model(id: string): QualityControlRunDetailModel {
  const lookup = buildDemoQualityControlRunDetailLookup(id);
  if (lookup.kind !== "found") throw new Error(`expected found for ${id}`);
  return lookup.model;
}

describe("QC run detail model — status representatives", () => {
  const cases: Array<[string, string]> = [
    ["QC-DEMO-006", "scheduled"],
    ["QC-DEMO-005", "in-progress"],
    ["QC-DEMO-001", "passed"],
    ["QC-DEMO-002", "warning"],
    ["QC-DEMO-003", "failed"],
    ["QC-DEMO-007", "under-review"],
  ];
  it("resolves one run per stored status with the stored status copied exactly", () => {
    for (const [id, status] of cases) {
      const m = model(id);
      expect(m.identity.status).toBe(status);
      expect(m.measurement.status).toBe(rawRun(id).status);
      expect(m.identity.runId).toBe(id);
    }
  });
});

describe("QC run detail model — stored values (never derived)", () => {
  it("copies observedValue exactly (present and absent)", () => {
    expect(model("QC-DEMO-001").measurement.observedValue).toBe(92);
    expect(model("QC-DEMO-005").measurement.observedValue).toBeNull(); // in-progress
    expect(model("QC-DEMO-006").measurement.observedValue).toBeNull(); // scheduled
    for (const r of DEMO_DATASET.qualityControlRuns)
      expect(model(r.id).measurement.observedValue).toBe(
        r.observedValue ?? null,
      );
  });

  it("copies targetDisplay verbatim and never parses it into bounds", () => {
    for (const r of DEMO_DATASET.qualityControlRuns) {
      const m = model(r.id);
      expect(m.measurement.targetDisplay).toBe(r.targetDisplay);
      const keys = Object.keys(m.measurement);
      for (const forbidden of [
        "targetLow",
        "targetHigh",
        "mean",
        "standardDeviation",
        "controlLimit",
      ])
        expect(keys).not.toContain(forbidden);
    }
  });

  it("copies stored lot + equipment statuses and stored expiry verbatim", () => {
    const m = model("QC-DEMO-003");
    const lot = DEMO_DATASET.controlLots.find((l) => l.id === m.lot.lotId)!;
    const eq = DEMO_DATASET.equipment.find(
      (e) => e.id === m.equipment.equipmentId,
    )!;
    expect(m.lot.status).toBe(lot.status);
    expect(m.lot.expiresAt).toBe(lot.expiresAt); // stored date, not wall-clock
    expect(m.equipment.status).toBe(eq.status);
  });

  it("copies stored warningText where present; null otherwise", () => {
    expect(model("QC-DEMO-002").measurement.warningText).toBe(
      rawRun("QC-DEMO-002").warningText,
    );
    expect(model("QC-DEMO-001").measurement.warningText).toBeNull();
  });
});

describe("QC run detail model — status non-derivation", () => {
  it("an extreme observed value does NOT change status or attention", () => {
    const src = qualityControlRunDetailSource();
    const passed = src.qualityControlRuns.find((r) => r.status === "passed")!;
    const mutated = {
      ...src,
      qualityControlRuns: src.qualityControlRuns.map((r) =>
        r.id === passed.id ? { ...r, observedValue: 999999 } : r,
      ),
    };
    const lookup = buildQualityControlRunDetailLookup(mutated, passed.id);
    if (lookup.kind !== "found") throw new Error("expected found");
    expect(lookup.model.measurement.status).toBe("passed");
    expect(lookup.model.identity.isAttention).toBe(false);
    expect(lookup.model.measurement.observedValue).toBe(999999);
  });

  it("targetDisplay, equipment status, and lot expiry do not alter QC status", () => {
    const src = qualityControlRunDetailSource();
    const run = src.qualityControlRuns.find((r) => r.id === "QC-DEMO-001")!;
    const mutated = {
      ...src,
      qualityControlRuns: src.qualityControlRuns.map((r) =>
        r.id === run.id ? { ...r, targetDisplay: "0–0 impossible" } : r,
      ),
      equipment: src.equipment.map((e) => ({
        ...e,
        status: "offline" as const,
      })),
      controlLots: src.controlLots.map((l) => ({
        ...l,
        expiresAt: "2000-01-01T00:00:00-06:00",
        status: "expired" as const,
      })),
    };
    const lookup = buildQualityControlRunDetailLookup(mutated, run.id);
    if (lookup.kind !== "found") throw new Error("expected found");
    expect(lookup.model.measurement.status).toBe(run.status); // unchanged
    expect(lookup.model.identity.isAttention).toBe(false);
  });

  it("attention comes only from shared stored-status membership", () => {
    expect(model("QC-DEMO-002").identity.isAttention).toBe(true); // warning
    expect(model("QC-DEMO-003").identity.isAttention).toBe(true); // failed
    expect(model("QC-DEMO-007").identity.isAttention).toBe(true); // under-review
    expect(model("QC-DEMO-001").identity.isAttention).toBe(false); // passed
    expect(model("QC-DEMO-005").identity.isAttention).toBe(false); // in-progress
  });
});

describe("QC run detail model — relationships, reviewer, optional test", () => {
  it("resolves required equipment/department/lot/facility/organization", () => {
    const m = model("QC-DEMO-001");
    expect(m.equipment.name).toBeTruthy();
    expect(m.routing.departmentName).toBeTruthy();
    expect(m.routing.facilityName).toBeTruthy();
    expect(m.routing.organizationName).toBeTruthy();
    expect(m.lot.lotNumber).toBeTruthy();
  });

  it("throws for a broken required relationship", () => {
    const src = qualityControlRunDetailSource();
    for (const broken of [
      { equipment: [] },
      { controlLots: [] },
      { departments: [] },
      { organization: undefined },
      { facility: undefined },
    ]) {
      expect(() =>
        buildQualityControlRunDetailLookup(
          { ...src, ...broken },
          "QC-DEMO-001",
        ),
      ).toThrow(QualityControlRunDetailModelError);
    }
  });

  it("handles an optional test-definition absence (no fabricated code)", () => {
    const src = qualityControlRunDetailSource();
    const lookup = buildQualityControlRunDetailLookup(
      {
        ...src,
        qualityControlRuns: src.qualityControlRuns.map((r) =>
          r.id === "QC-DEMO-001" ? { ...r, testDefinitionId: undefined } : r,
        ),
      },
      "QC-DEMO-001",
    );
    if (lookup.kind !== "found") throw new Error("expected found");
    expect(lookup.model.test.testDefinitionId).toBeNull();
    expect(lookup.model.test.testCode).toBeNull();
    expect(lookup.model.identity.testCode).toBeNull();
  });

  it("projects a reviewer only from a stored reviewedById (never inferred)", () => {
    // QC-DEMO-003 has a stored reviewedById → review context present.
    const reviewed = model("QC-DEMO-003");
    expect(reviewed.review).not.toBeNull();
    expect(reviewed.review!.reviewerName).toBe("Helen Zhao");
    expect(reviewed.review!.reviewerRole).toBe("Quality manager");
    // QC-DEMO-001 has no reviewedById → no review context.
    expect(model("QC-DEMO-001").review).toBeNull();
  });

  it("returns not-found for an unknown run (no fabrication)", () => {
    const lookup = buildDemoQualityControlRunDetailLookup("QC-DEMO-999");
    expect(lookup.kind).toBe("not-found");
    if (lookup.kind === "not-found") expect(lookup.runId).toBe("QC-DEMO-999");
  });
});

describe("QC run detail model — activity derivation", () => {
  it("emits one event per stored timestamp, newest first", () => {
    // QC-DEMO-003: scheduled + started + completed + reviewed → 4 events.
    const rich = model("QC-DEMO-003");
    expect(rich.activity.length).toBe(4);
    for (let i = 1; i < rich.activity.length; i++)
      expect(
        rich.activity[i - 1]!.timestamp >= rich.activity[i]!.timestamp,
      ).toBe(true);
    // Reviewed event carries reviewer attribution.
    const reviewed = rich.activity.find((e) => e.key.endsWith(":reviewed"))!;
    expect(reviewed.actor).toBe("Helen Zhao");
  });

  it("missing timestamps create no events", () => {
    // QC-DEMO-006 scheduled only → 1 event (Scheduled).
    const sparse = model("QC-DEMO-006");
    expect(sparse.activity.length).toBe(1);
    expect(sparse.activity[0]!.key.endsWith(":scheduled")).toBe(true);
    // QC-DEMO-005 in-progress: scheduled + started, no completed/reviewed → 2.
    const mid = model("QC-DEMO-005");
    expect(mid.activity.length).toBe(2);
    expect(mid.activity.some((e) => e.key.endsWith(":completed"))).toBe(false);
    expect(mid.activity.some((e) => e.key.endsWith(":reviewed"))).toBe(false);
  });

  it("a run without reviewedById has no reviewed event even with other stamps", () => {
    // QC-DEMO-001 passed: scheduled+started+completed, no review → 3, no actor.
    const m = model("QC-DEMO-001");
    expect(m.activity.length).toBe(3);
    expect(m.activity.some((e) => e.key.endsWith(":reviewed"))).toBe(false);
    for (const e of m.activity) expect(e.actor).toBeNull();
  });
});

describe("QC run detail model — privacy & integrity", () => {
  it("projects NO patient / order / specimen / result / work-item data", () => {
    const s = JSON.stringify(model("QC-DEMO-003"));
    expect(s).not.toMatch(
      /PT-DEMO-|ORD-DEMO-|SPC-DEMO-|ACC-DEMO-|RES-DEMO-|WI-DEMO-/,
    );
    expect(s).not.toMatch(
      /patient|dateOfBirth|administrativeSex|\bMRN\b|diagnosis/i,
    );
  });

  it("does not mutate the source", () => {
    const src = qualityControlRunDetailSource();
    const before = JSON.stringify([src.qualityControlRuns, src.controlLots]);
    buildQualityControlRunDetailLookup(src, "QC-DEMO-003");
    buildQualityControlRunDetailLookup(src, "QC-DEMO-999");
    expect(JSON.stringify([src.qualityControlRuns, src.controlLots])).toBe(
      before,
    );
  });
});

describe("QC run detail model source hygiene", () => {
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
