import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO_DATASET } from "../../../data/index.js";
import {
  buildResultWorkbenchLookup,
  buildDemoResultWorkbenchLookup,
  resultWorkbenchSource,
  draftFromExistingResult,
  draftWithValueKind,
  emptyResultDraft,
  validateResultDraft,
  parseNumericDraftValue,
  ResultWorkbenchModelError,
  type ResultDraft,
} from "./model/index.js";

const found = (id: string) => {
  const l = buildDemoResultWorkbenchLookup(id);
  if (l.kind !== "found") throw new Error(`expected found for ${id}`);
  return l.model;
};

// Representatives recorded in the Phase 6B preflight.
const NUMERIC = "WRK-DEMO-000005"; // neutral range REF-DEMO-TSH
const QUALITATIVE = "WRK-DEMO-000012";
const TEXTUAL = "WRK-DEMO-000054";
const NO_RESULT = "WRK-DEMO-000001"; // also missing equipment + has exception
const CRITICAL_LOW = "WRK-DEMO-000058";
const WITHHELD_RANGE = "WRK-DEMO-000011"; // sex-specific range → withheld

const draftBase: ResultDraft = {
  valueKind: "numeric",
  value: "5.4",
  unit: "mmol/L",
  interpretation: "normal",
  note: "",
  confirmed: true,
};

describe("workbench model — resolution", () => {
  it("resolves an existing numeric result with its stored value + neutral range", () => {
    const m = found(NUMERIC);
    expect(m.existingResult).not.toBeNull();
    expect(m.existingResult!.valueKind).toBe("numeric");
    expect(m.context.referenceRangeDisplay).toBeTruthy(); // neutral → shown
    expect(m.context.defaultUnit).toBeTruthy();
  });

  it("resolves qualitative and textual existing results", () => {
    expect(found(QUALITATIVE).existingResult!.valueKind).toBe("qualitative");
    expect(found(TEXTUAL).existingResult!.valueKind).toBe("textual");
  });

  it("handles a no-result work item (no baseline, no fabricated id)", () => {
    const m = found(NO_RESULT);
    expect(m.existingResult).toBeNull();
    expect(JSON.stringify(m)).not.toMatch(/RES-DEMO-/);
  });

  it("copies the stored interpretation for a critical result (never derived)", () => {
    const m = found(CRITICAL_LOW);
    const raw = DEMO_DATASET.results.find(
      (r) => r.workItemId === CRITICAL_LOW,
    )!;
    expect(m.existingResult!.interpretation).toBe(raw.interpretation);
    expect(m.existingResult!.interpretation).toBe("critical-low");
  });

  it("withholds a sex/age-specific reference range", () => {
    expect(found(WITHHELD_RANGE).context.referenceRangeDisplay).toBeNull();
  });

  it("handles optional equipment absence and a stored exception", () => {
    const m = found(NO_RESULT);
    expect(m.context.equipmentName).toBeNull();
    expect(m.context.operationalExceptionLabel).toBeTruthy();
  });

  it("returns not-found for an unknown work item (no fabricated item)", () => {
    expect(buildDemoResultWorkbenchLookup("WRK-DEMO-999999").kind).toBe(
      "not-found",
    );
  });

  it("throws ResultWorkbenchModelError for a broken required relationship", () => {
    const src = resultWorkbenchSource();
    expect(() =>
      buildResultWorkbenchLookup({ ...src, specimens: [] }, NUMERIC),
    ).toThrow(ResultWorkbenchModelError);
    expect(() =>
      buildResultWorkbenchLookup({ ...src, organization: undefined }, NUMERIC),
    ).toThrow(ResultWorkbenchModelError);
  });

  it("projects no sensitive patient or staff fields", () => {
    const s = JSON.stringify(found(NUMERIC));
    expect(s).not.toMatch(
      /dateOfBirth|administrativeSex|\bMRN\b|medicalRecordNumber|diagnosis/i,
    );
    expect(s).not.toMatch(/enteredById|verifiedById|email|phone/i);
  });

  it("does not mutate the source", () => {
    const src = resultWorkbenchSource();
    const before = JSON.stringify(src.results);
    buildResultWorkbenchLookup(src, NUMERIC);
    expect(JSON.stringify(src.results)).toBe(before);
  });
});

describe("workbench draft — cloning & non-mutation", () => {
  it("clones a draft from a stored result by value, not by reference", () => {
    const m = found(NUMERIC);
    const existing = m.existingResult!;
    const draft = draftFromExistingResult(existing);
    expect(draft.valueKind).toBe(existing.valueKind);
    expect(draft.value).toBe(String(existing.value.value));
    expect(draft.interpretation).toBe(existing.interpretation);
    expect(draft.confirmed).toBe(false);
    // Editing the draft never touches the stored object.
    const raw = DEMO_DATASET.results.find((r) => r.workItemId === NUMERIC)!;
    const rawBefore = JSON.stringify(raw);
    const edited = {
      ...draft,
      value: "999999",
      interpretation: "critical-high",
    };
    void edited;
    expect(JSON.stringify(raw)).toBe(rawBefore);
    expect(existing.value).toEqual(raw.value);
  });

  it("empty draft seeds only the unit from stored test metadata", () => {
    const d = emptyResultDraft("mmol/L");
    expect(d).toEqual({
      valueKind: "",
      value: "",
      unit: "mmol/L",
      interpretation: "",
      note: "",
      confirmed: false,
    });
  });

  it("changing value kind clears the incompatible value", () => {
    const d: ResultDraft = { ...draftBase, valueKind: "numeric", value: "5.4" };
    expect(draftWithValueKind(d, "textual").value).toBe("");
    expect(draftWithValueKind(d, "numeric")).toBe(d); // same kind → unchanged
  });
});

describe("workbench draft — validation", () => {
  const errs = (d: Partial<ResultDraft>) =>
    validateResultDraft({ ...draftBase, ...d });
  const fields = (d: Partial<ResultDraft>) => errs(d).map((e) => e.field);

  it("passes a complete valid draft", () => {
    expect(errs({})).toEqual([]);
  });

  it("requires a value kind", () => {
    expect(fields({ valueKind: "" })).toContain("valueKind");
  });

  it("rejects a blank numeric value (never coerced to zero)", () => {
    expect(fields({ valueKind: "numeric", value: "" })).toContain("value");
    expect(fields({ valueKind: "numeric", value: "   " })).toContain("value");
    expect(parseNumericDraftValue("")).toBeNull();
    expect(parseNumericDraftValue("   ")).toBeNull();
  });

  it("rejects NaN and Infinity numeric values", () => {
    expect(fields({ valueKind: "numeric", value: "abc" })).toContain("value");
    expect(fields({ valueKind: "numeric", value: "Infinity" })).toContain(
      "value",
    );
    expect(parseNumericDraftValue("Infinity")).toBeNull();
    expect(parseNumericDraftValue("-Infinity")).toBeNull();
    expect(parseNumericDraftValue("NaN")).toBeNull();
    expect(parseNumericDraftValue("0")).toBe(0); // a real zero is valid
    expect(parseNumericDraftValue("3.14")).toBe(3.14);
  });

  it("rejects whitespace-only textual and qualitative values", () => {
    expect(fields({ valueKind: "textual", value: "   " })).toContain("value");
    expect(fields({ valueKind: "qualitative", value: "  " })).toContain(
      "value",
    );
  });

  it("bounds unit, note, textual and qualitative lengths", () => {
    expect(fields({ unit: "x".repeat(25) })).toContain("unit");
    expect(fields({ note: "x".repeat(281) })).toContain("note");
    expect(fields({ valueKind: "textual", value: "x".repeat(2001) })).toContain(
      "value",
    );
    expect(
      fields({ valueKind: "qualitative", value: "x".repeat(81) }),
    ).toContain("value");
  });

  it("requires interpretation and confirmation", () => {
    expect(fields({ interpretation: "" })).toContain("interpretation");
    expect(fields({ confirmed: false })).toContain("confirmed");
  });
});

describe("workbench model source hygiene", () => {
  it("the model dir has no React/CSS/raw colors/wall-clock/generated ids", () => {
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
    }
  });
});
