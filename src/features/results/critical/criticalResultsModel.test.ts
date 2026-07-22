import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO_DATASET } from "../../../data/index.js";
import {
  buildCriticalResultsModel,
  buildDemoCriticalResultsModel,
  criticalResultsSource,
  applyCriticalFilters,
  EMPTY_CRITICAL_FILTERS,
  validateAcknowledgmentDraft,
  emptyAcknowledgmentDraft,
  CriticalResultsModelError,
} from "./model/index.js";

const model = buildDemoCriticalResultsModel();
const CRITICAL_LOW = "RES-DEMO-000052"; // Sodium 117, released
const CRITICAL_HIGH = "RES-DEMO-000035"; // Potassium 6.7, verified
const EXTREME_NONCRIT = "RES-DEMO-000012"; // numeric 250, interpretation "normal"
const rawById = (id: string) => DEMO_DATASET.results.find((r) => r.id === id)!;

describe("critical results model — membership & distribution", () => {
  it("includes exactly the two stored critical results (1 low, 1 high)", () => {
    expect(model.rows.length).toBe(2);
    expect(
      model.rows.filter((r) => r.interpretation === "critical-low").length,
    ).toBe(1);
    expect(
      model.rows.filter((r) => r.interpretation === "critical-high").length,
    ).toBe(1);
    expect(new Set(model.rows.map((r) => r.resultId))).toEqual(
      new Set([CRITICAL_LOW, CRITICAL_HIGH]),
    );
  });

  it("determines membership from the STORED interpretation only", () => {
    for (const r of model.rows)
      expect(r.interpretation).toBe(rawById(r.resultId).interpretation);
    // Every included row's stored interpretation is a critical flag.
    for (const r of model.rows)
      expect(["critical-low", "critical-high"]).toContain(r.interpretation);
  });

  it("excludes a non-critical record even with an extreme numeric value", () => {
    const extreme = rawById(EXTREME_NONCRIT);
    expect(extreme.value.kind).toBe("numeric");
    expect(extreme.interpretation).toBe("normal");
    if (extreme.value.kind === "numeric")
      expect(extreme.value.value).toBeGreaterThan(100); // an "extreme" number
    expect(model.rows.some((r) => r.resultId === EXTREME_NONCRIT)).toBe(false);
  });

  it("reference range never drives inclusion (a critical row's range is just context)", () => {
    // Rebuild with all reference ranges removed — membership is unchanged.
    const src = criticalResultsSource();
    const m = buildCriticalResultsModel({ ...src, referenceRanges: [] });
    expect(m.rows.length).toBe(2);
    for (const r of m.rows) expect(r.referenceRangeDisplay).toBeNull();
  });

  it("orders critical-low before critical-high, then by id", () => {
    expect(model.rows[0]!.interpretation).toBe("critical-low");
    expect(model.rows[1]!.interpretation).toBe("critical-high");
  });

  it("acknowledgment state is not represented (false), never fabricated", () => {
    expect(model.acknowledgmentRepresented).toBe(false);
    // The stored records carry no acknowledgment/notification fields at all.
    const s = JSON.stringify(model.rows);
    expect(s).not.toMatch(
      /acknowledg|notif|recipient|escalat|contact|deliver|communicat/i,
    );
  });
});

describe("critical results model — projection & relationships", () => {
  it("resolves stored value, interpretation, status, timestamps and relations", () => {
    const low = model.rows.find((r) => r.resultId === CRITICAL_LOW)!;
    const raw = rawById(CRITICAL_LOW);
    expect(low.value).toEqual(raw.value);
    expect(low.status).toBe(raw.status);
    expect(low.interpretationLabel).toBe("Critical low");
    expect(low.accessionNumber).toMatch(/^ACC-DEMO-/);
    expect(low.orderNumber).toBeTruthy();
    expect(low.workItemId).toMatch(/^WRK-DEMO-/);
    expect(low.departmentName).toBeTruthy();
  });

  it("shows a stored neutral reference range; withholds a demographic one", () => {
    // Both real critical rows point to neutral ranges → shown.
    for (const r of model.rows) expect(r.referenceRangeDisplay).toBeTruthy();
    // Craft a source where the critical result points to a sex-specific range.
    const src = criticalResultsSource();
    const crit = src.results.find((r) => r.id === CRITICAL_LOW)!;
    const demoRange = {
      id: "REF-DEMO-TEST-F",
      testDefinitionId: crit.testDefinitionId,
      applicabilitySex: "female" as const,
      lowerBound: 1,
      upperBound: 2,
      unit: "mmol/L",
      displayText: "1–2 mmol/L",
      active: true,
    };
    const m = buildCriticalResultsModel({
      ...src,
      referenceRanges: [demoRange],
      results: src.results.map((r) =>
        r.id === CRITICAL_LOW ? { ...r, referenceRangeId: demoRange.id } : r,
      ),
    });
    expect(
      m.rows.find((r) => r.resultId === CRITICAL_LOW)!.referenceRangeDisplay,
    ).toBeNull();
  });

  it("handles optional equipment absence explicitly", () => {
    const src = criticalResultsSource();
    const m = buildCriticalResultsModel({
      ...src,
      workItems: src.workItems.map((w) => ({ ...w, equipmentId: undefined })),
    });
    for (const r of m.rows) expect(r.equipmentName).toBeNull();
  });

  it("projects no sensitive patient or staff fields", () => {
    const s = JSON.stringify(model.rows);
    expect(s).not.toMatch(
      /dateOfBirth|administrativeSex|\bMRN\b|medicalRecordNumber|diagnosis/i,
    );
    expect(s).not.toMatch(/enteredById|verifiedById|email|phone/i);
  });
});

describe("critical results model — errors, empty, filters, integrity", () => {
  it("throws CriticalResultsModelError for a broken required relationship", () => {
    const src = criticalResultsSource();
    expect(() => buildCriticalResultsModel({ ...src, specimens: [] })).toThrow(
      CriticalResultsModelError,
    );
    expect(() =>
      buildCriticalResultsModel({ ...src, organization: undefined }),
    ).toThrow(CriticalResultsModelError);
  });

  it("yields a valid empty model when no critical results are stored", () => {
    const src = criticalResultsSource();
    const m = buildCriticalResultsModel({
      ...src,
      results: src.results.filter(
        (r) =>
          r.interpretation !== "critical-low" &&
          r.interpretation !== "critical-high",
      ),
    });
    expect(m.rows).toEqual([]);
    expect(m.departments).toEqual([]);
    expect(m.acknowledgmentRepresented).toBe(false);
  });

  it("filters by interpretation, department, and status (AND)", () => {
    const only = (f: Partial<typeof EMPTY_CRITICAL_FILTERS>) =>
      applyCriticalFilters(model.rows, { ...EMPTY_CRITICAL_FILTERS, ...f });
    expect(only({ interpretation: "critical-low" }).length).toBe(1);
    expect(only({ interpretation: "critical-high" }).length).toBe(1);
    expect(only({ status: "released" }).length).toBe(1);
    expect(only({ status: "verified" }).length).toBe(1);
    expect(
      only({ interpretation: "critical-low", status: "verified" }).length,
    ).toBe(0); // low is released, not verified
  });

  it("does not mutate the source", () => {
    const src = criticalResultsSource();
    const before = JSON.stringify(src.results);
    buildCriticalResultsModel(src);
    applyCriticalFilters(model.rows, EMPTY_CRITICAL_FILTERS);
    expect(JSON.stringify(src.results)).toBe(before);
  });
});

describe("critical acknowledgment draft — validation", () => {
  it("requires the confirmation and bounds the note", () => {
    expect(validateAcknowledgmentDraft(emptyAcknowledgmentDraft())).toEqual([
      { field: "confirmed", message: expect.any(String) },
    ]);
    expect(
      validateAcknowledgmentDraft({ note: "ok", confirmed: true }),
    ).toEqual([]);
    expect(
      validateAcknowledgmentDraft({
        note: "x".repeat(281),
        confirmed: true,
      }).map((e) => e.field),
    ).toContain("note");
  });
});

describe("critical results model source hygiene", () => {
  it("the model dir has no React/CSS/raw colors/wall-clock/derived-criticality", () => {
    const dir = join(dirname(fileURLToPath(import.meta.url)), "model");
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".ts"))) {
      const raw = readFileSync(join(dir, f), "utf8");
      const code = raw
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\/\/.*$/gm, "");
      expect(code).not.toMatch(/from ["']react["']/);
      expect(code).not.toMatch(/className|tailwind/);
      expect(code).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(code).not.toMatch(/Date\.now|new Date\(|Math\.random|crypto\./);
      // Membership must never be decided from the numeric value or bounds.
      expect(code).not.toMatch(/lowerBound|upperBound|criticalLowerBound/);
    }
  });
});
