import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO_DATASET } from "../../../data/index.js";
import {
  buildResultsListModel,
  buildDemoResultsListModel,
  resultsListSource,
  applyResultsFilters,
  summarizeResults,
  formatResultValue,
  EMPTY_RESULTS_FILTERS,
  ResultsListModelError,
} from "./model/index.js";

const model = buildDemoResultsListModel();
const rawById = (id: string) => DEMO_DATASET.results.find((r) => r.id === id)!;
const dist = <T>(arr: readonly T[], f: (x: T) => unknown) => {
  const m: Record<string, number> = {};
  for (const x of arr) {
    const k = String(f(x));
    m[k] = (m[k] ?? 0) + 1;
  }
  return m;
};

describe("results list model — distributions", () => {
  it("has exactly 56 results, one row per stored result", () => {
    expect(model.rows.length).toBe(56);
    expect(new Set(model.rows.map((r) => r.resultId)).size).toBe(56);
  });

  it("matches the stored status distribution", () => {
    expect(dist([...model.rows], (r) => r.status)).toEqual({
      pending: 3,
      preliminary: 10,
      "awaiting-review": 3,
      verified: 3,
      released: 36,
      amended: 1,
    });
  });

  it("matches the stored value-kind distribution", () => {
    expect(dist([...model.rows], (r) => r.valueKind)).toEqual({
      numeric: 49,
      qualitative: 6,
      textual: 1,
    });
  });

  it("matches the stored interpretation distribution", () => {
    expect(dist([...model.rows], (r) => r.interpretation)).toEqual({
      normal: 50,
      "abnormal-low": 1,
      "abnormal-high": 1,
      "critical-low": 1,
      "critical-high": 1,
      indeterminate: 1,
      "not-applicable": 1,
    });
  });

  it("matches the stored department and priority distributions", () => {
    expect(dist([...model.rows], (r) => r.departmentCode)).toEqual({
      IMM: 5,
      CHE: 26,
      HEM: 18,
      MOL: 4,
      MIC: 2,
      HIS: 1,
    });
    expect(dist([...model.rows], (r) => r.priority)).toEqual({
      routine: 47,
      urgent: 7,
      stat: 2,
    });
  });
});

describe("results list model — value & interpretation fidelity", () => {
  it("displays every ResultValue union variant verbatim from storage", () => {
    for (const kind of ["numeric", "textual", "qualitative"] as const) {
      const row = model.rows.find((r) => r.valueKind === kind)!;
      const raw = rawById(row.resultId);
      expect(row.value).toEqual(raw.value);
    }
  });

  it("copies interpretation from storage — never derives it from the value", () => {
    for (const r of model.rows)
      expect(r.interpretation).toBe(rawById(r.resultId).interpretation);
    // A numeric 'normal' stays normal regardless of the number's magnitude.
    const src = resultsListSource();
    const target = src.results[0]!;
    const mutated = {
      ...src,
      results: [
        {
          ...target,
          value: { kind: "numeric" as const, value: 999999, unit: "g/dL" },
          interpretation: "normal" as const,
        },
      ],
    };
    const m = buildResultsListModel(mutated);
    expect(m.rows[0]!.interpretation).toBe("normal");
  });

  it("stores units, never invents them (textual/qualitative carry no unit)", () => {
    for (const r of model.rows) {
      if (r.valueKind !== "numeric") expect(r.valueUnit).toBeNull();
      else {
        const raw = rawById(r.resultId);
        const rawUnit =
          raw.value.kind === "numeric"
            ? (raw.unit ?? raw.value.unit ?? null)
            : null;
        expect(r.valueUnit).toBe(rawUnit);
      }
    }
  });

  it("numericValue is only set for numeric rows (never coerced from text)", () => {
    for (const r of model.rows)
      expect(r.numericValue === null).toBe(r.valueKind !== "numeric");
  });

  it("formatResultValue passes stored payloads through without normalizing", () => {
    expect(
      formatResultValue({ kind: "numeric", value: 2.1, unit: "mIU/L" }),
    ).toBe("2.1 mIU/L");
    expect(formatResultValue({ kind: "qualitative", value: "Positive" })).toBe(
      "Positive",
    );
  });
});

describe("results list model — reference range withholding", () => {
  it("withholds the range when none is stored", () => {
    const noRange = model.rows.find(
      (r) => !rawById(r.resultId).referenceRangeId,
    )!;
    expect(noRange.referenceRangeDisplay).toBeNull();
  });

  it("shows a stored demographically-neutral range, withholds sex/age-specific", () => {
    const rangesById = new Map(
      DEMO_DATASET.referenceRanges.map((x) => [x.id, x] as const),
    );
    let sawShown = false;
    let sawWithheldDemographic = false;
    for (const r of model.rows) {
      const raw = rawById(r.resultId);
      const range = raw.referenceRangeId
        ? rangesById.get(raw.referenceRangeId)
        : null;
      if (!range) continue;
      const neutral =
        range.applicabilitySex === "any" &&
        range.ageMinYears === undefined &&
        range.ageMaxYears === undefined;
      if (neutral) {
        expect(r.referenceRangeDisplay).toBe(range.displayText);
        sawShown = true;
      } else {
        expect(r.referenceRangeDisplay).toBeNull(); // demographic → withheld
        sawWithheldDemographic = true;
      }
    }
    expect(sawShown).toBe(true);
    expect(sawWithheldDemographic).toBe(true);
    // The range's numeric bounds are never used to derive interpretation.
    for (const r of model.rows)
      expect(r.interpretation).toBe(rawById(r.resultId).interpretation);
  });
});

describe("results list model — summary buckets", () => {
  it("lifecycle counts map to canonical status and sum to the total", () => {
    const s = summarizeResults(model, model.rows, false);
    expect(
      s.pending +
        s.preliminary +
        s.awaitingReview +
        s.verified +
        s.released +
        s.amended,
    ).toBe(56);
    expect(s).toMatchObject({
      pending: 3,
      preliminary: 10,
      awaitingReview: 3,
      verified: 3,
      released: 36,
      amended: 1,
    });
  });

  it("flagged = non-normal/non-N-A interpretations; critical ⊂ flagged", () => {
    const s = summarizeResults(model, model.rows, false);
    expect(s.flagged).toBe(5); // abnormal-low/high + critical-low/high + indeterminate
    expect(s.critical).toBe(2); // critical-low + critical-high
    expect(s.critical).toBeLessThanOrEqual(s.flagged);
  });
});

describe("results list model — ordering, filters, sorting, integrity", () => {
  it("uses the demonstration review order (critical → abnormal → normal first tier)", () => {
    const tier = (i: string) =>
      i === "critical-low" || i === "critical-high"
        ? 0
        : i === "normal" || i === "not-applicable"
          ? 2
          : 1;
    for (let i = 1; i < model.rows.length; i++)
      expect(tier(model.rows[i - 1]!.interpretation)).toBeLessThanOrEqual(
        tier(model.rows[i]!.interpretation),
      );
    // Critical results surface at the very top.
    expect(tier(model.rows[0]!.interpretation)).toBe(0);
  });

  it("filters by status, interpretation, department, priority, kind (AND)", () => {
    const only = (f: Partial<typeof EMPTY_RESULTS_FILTERS>) =>
      applyResultsFilters(model.rows, { ...EMPTY_RESULTS_FILTERS, ...f });
    expect(only({ status: "released" }).length).toBe(36);
    expect(only({ interpretation: "critical-high" }).length).toBe(1);
    expect(only({ kind: "qualitative" }).length).toBe(6);
    expect(only({ priority: "stat" }).length).toBe(2);
    expect(
      only({ kind: "numeric", status: "released" }).every(
        (r) => r.valueKind === "numeric" && r.status === "released",
      ),
    ).toBe(true);
  });

  it("search matches identifiers/context but NOT the result payload", () => {
    const only = (q: string) =>
      applyResultsFilters(model.rows, { ...EMPTY_RESULTS_FILTERS, search: q });
    // A textual/qualitative payload word must not be searchable.
    const qual = model.rows.find((r) => r.valueKind === "qualitative")!;
    expect(only(qual.resultId).length).toBe(1); // id is searchable
    if (qual.value.kind === "qualitative") {
      // Searching the stored payload value never surfaces its own result.
      const hits = only(qual.value.value);
      expect(hits.some((r) => r.resultId === qual.resultId)).toBe(false);
      expect(qual.searchText).not.toContain(qual.value.value.toLowerCase());
    }
  });

  it("does not mutate the source", () => {
    const src = resultsListSource();
    const before = JSON.stringify(src.results);
    buildResultsListModel(src);
    applyResultsFilters(buildResultsListModel(src).rows, EMPTY_RESULTS_FILTERS);
    expect(JSON.stringify(src.results)).toBe(before);
  });

  it("throws ResultsListModelError on a broken required relationship / empty org", () => {
    const src = resultsListSource();
    expect(() => buildResultsListModel({ ...src, specimens: [] })).toThrow(
      ResultsListModelError,
    );
    expect(() =>
      buildResultsListModel({ ...src, organization: undefined }),
    ).toThrow(ResultsListModelError);
  });

  it("yields an empty but valid model for an empty result set", () => {
    const src = resultsListSource();
    const m = buildResultsListModel({ ...src, results: [] });
    expect(m.rows).toEqual([]);
    expect(m.departments.length).toBeGreaterThan(0);
  });

  it("projects no sensitive patient or staff fields", () => {
    const s = JSON.stringify(model.rows);
    expect(s).not.toMatch(
      /dateOfBirth|administrativeSex|\bMRN\b|medicalRecordNumber|insurance|diagnosis/i,
    );
    expect(s).not.toMatch(/email|phone|productivity|schedule/i);
  });
});

describe("results list model source hygiene", () => {
  it("the model dir has no React/CSS/raw colors/wall-clock/derived-interp language", () => {
    const dir = join(dirname(fileURLToPath(import.meta.url)), "model");
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".ts"))) {
      const raw = readFileSync(join(dir, f), "utf8");
      const code = raw
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\/\/.*$/gm, "");
      expect(code).not.toMatch(/from ["']react["']/);
      expect(code).not.toMatch(/className|tailwind/);
      expect(code).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(code).not.toMatch(/Date\.now|new Date\(|Math\.random/);
    }
  });
});
