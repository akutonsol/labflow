import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO_DATASET } from "../../../data/index.js";
import {
  buildReportPreviewLookup,
  buildDemoReportPreviewLookup,
  reportPreviewSource,
  safeReferenceRangeDisplay,
  ReportPreviewModelError,
} from "./model/index.js";

const found = (id: string) => {
  const l = buildDemoReportPreviewLookup(id);
  if (l.kind !== "found") throw new Error(`expected found for ${id}`);
  return l.model;
};

// Representatives recorded in the Phase 6D preflight.
const STORED_REPORT = "ORD-DEMO-00018"; // richest: report RPT-DEMO-0001, 8 results, 2 specimens
const DERIVED = "ORD-DEMO-00021"; // results incl. critical-high, NO stored report
const NO_RESULT = "ORD-DEMO-00001"; // no results
const AMENDED = "ORD-DEMO-00022"; // stored report RPT-DEMO-0004, status amended, v2
const UNRELEASED = "ORD-DEMO-00006"; // preliminary result, no report
const QUAL = "ORD-DEMO-00007"; // qualitative result
const TEXTUAL = "ORD-DEMO-00026"; // textual result + stored report

describe("report preview model — stored-vs-derived & coverage", () => {
  it("shows stored Report metadata for an order with a stored report", () => {
    const m = found(STORED_REPORT);
    expect(m.source).toBe("stored-report");
    expect(m.report).not.toBeNull();
    const raw = DEMO_DATASET.reports.find((r) => r.orderId === STORED_REPORT)!;
    expect(m.report!.reportId).toBe(raw.id);
    expect(m.report!.status).toBe(raw.status);
    expect(m.report!.releasedAt).toBe(raw.releasedAt ?? null);
    expect(m.specimens.length).toBe(2); // multiple specimens
    expect(m.resultCount).toBe(8);
  });

  it("assembles a derived preview (no Report) for a result-bearing order", () => {
    const m = found(DERIVED);
    expect(m.source).toBe("derived-preview");
    expect(m.report).toBeNull(); // no fabricated report id/status/timestamp
    expect(m.specimens.length).toBeGreaterThan(0);
    expect(JSON.stringify(m)).not.toMatch(/RPT-DEMO-/); // no report id anywhere
  });

  it("yields a valid empty preview for an order with no results", () => {
    const m = found(NO_RESULT);
    expect(m.source).toBe("empty");
    expect(m.specimens).toEqual([]);
    expect(m.report).toBeNull();
    expect(m.resultCount).toBe(0);
  });

  it("uses stored amended report metadata without inventing history", () => {
    const m = found(AMENDED);
    const raw = DEMO_DATASET.reports.find((r) => r.orderId === AMENDED)!;
    expect(m.report!.status).toBe("amended");
    expect(m.report!.version).toBe(raw.version);
    expect(JSON.stringify(m)).not.toMatch(/amendedFrom|priorValue|previous/i);
  });

  it("flags unreleased results honestly (does not hide them)", () => {
    const m = found(UNRELEASED);
    expect(m.hasUnreleasedResults).toBe(true);
    const statuses = m.specimens.flatMap((s) => s.rows.map((r) => r.status));
    expect(statuses).toContain("preliminary");
  });
});

describe("report preview model — value/interpretation/status fidelity", () => {
  it("copies stored value, interpretation, and status for every row", () => {
    for (const orderId of [STORED_REPORT, DERIVED, QUAL, TEXTUAL]) {
      for (const section of found(orderId).specimens)
        for (const row of section.rows) {
          const raw = DEMO_DATASET.results.find((r) => r.id === row.resultId)!;
          expect(row.value).toEqual(raw.value);
          expect(row.interpretation).toBe(raw.interpretation);
          expect(row.status).toBe(raw.status);
        }
    }
  });

  it("renders qualitative and textual stored values", () => {
    const qualRows = found(QUAL).specimens.flatMap((s) => s.rows);
    expect(qualRows.some((r) => r.valueKind === "qualitative")).toBe(true);
    const textRows = found(TEXTUAL).specimens.flatMap((s) => s.rows);
    expect(textRows.some((r) => r.valueKind === "textual")).toBe(true);
  });

  it("copies a critical interpretation (never derived) into the derived preview", () => {
    const rows = found(DERIVED).specimens.flatMap((s) => s.rows);
    expect(rows.some((r) => r.interpretation === "critical-high")).toBe(true);
  });

  it("reportedAt is the stored released→verified→entered timestamp", () => {
    for (const section of found(STORED_REPORT).specimens)
      for (const row of section.rows) {
        const raw = DEMO_DATASET.results.find((r) => r.id === row.resultId)!;
        expect(row.reportedAt).toBe(
          raw.releasedAt ?? raw.verifiedAt ?? raw.enteredAt ?? null,
        );
      }
  });
});

describe("report preview model — grouping, ranges, errors, privacy", () => {
  it("groups results by their stored specimen; deterministic order", () => {
    const m = found(STORED_REPORT);
    // Specimens sorted by accession; rows sorted by test code.
    const accs = m.specimens.map((s) => s.accessionNumber);
    expect(accs).toEqual([...accs].sort());
    for (const s of m.specimens) {
      const codes = s.rows.map((r) => r.testCode);
      expect(codes).toEqual([...codes].sort());
      // Every row's stored specimen matches the section.
      for (const r of s.rows)
        expect(
          DEMO_DATASET.results.find((x) => x.id === r.resultId)!.specimenId,
        ).toBe(s.specimenId);
    }
  });

  it("shows a stored neutral range; withholds a demographic one", () => {
    // Any displayed range equals a stored neutral range's display text.
    const rangesById = new Map(
      DEMO_DATASET.referenceRanges.map((r) => [r.id, r]),
    );
    for (const section of found(STORED_REPORT).specimens)
      for (const row of section.rows) {
        const raw = DEMO_DATASET.results.find((r) => r.id === row.resultId)!;
        const range = raw.referenceRangeId
          ? rangesById.get(raw.referenceRangeId)
          : null;
        expect(row.referenceRangeDisplay).toBe(
          safeReferenceRangeDisplay(range),
        );
      }
    // A sex-specific range is withheld.
    expect(
      safeReferenceRangeDisplay({
        id: "x",
        testDefinitionId: "t",
        applicabilitySex: "female",
        displayText: "1–2",
        active: true,
      } as never),
    ).toBeNull();
  });

  it("throws ReportPreviewModelError for a broken required relationship", () => {
    const src = reportPreviewSource();
    expect(() =>
      buildReportPreviewLookup({ ...src, specimens: [] }, STORED_REPORT),
    ).toThrow(ReportPreviewModelError);
    expect(() =>
      buildReportPreviewLookup(
        { ...src, organization: undefined },
        STORED_REPORT,
      ),
    ).toThrow(ReportPreviewModelError);
  });

  it("returns not-found for an unknown order (never a fabricated order)", () => {
    expect(buildDemoReportPreviewLookup("ORD-DEMO-99999").kind).toBe(
      "not-found",
    );
  });

  it("projects no sensitive patient fields, no clinical note, no signatures", () => {
    const s = JSON.stringify(found(STORED_REPORT));
    expect(s).not.toMatch(
      /dateOfBirth|administrativeSex|\bMRN\b|medicalRecordNumber|diagnosis|clinicalNote|insurance/i,
    );
    expect(s).not.toMatch(/signature|accreditation|\bCLIA\b|license|barcode/i);
    expect(s).not.toMatch(/email|phone/i);
  });

  it("does not mutate the source", () => {
    const src = reportPreviewSource();
    const before = JSON.stringify([src.results, src.reports, src.orders]);
    buildReportPreviewLookup(src, STORED_REPORT);
    buildReportPreviewLookup(src, DERIVED);
    expect(JSON.stringify([src.results, src.reports, src.orders])).toBe(before);
  });
});

describe("report preview model source hygiene", () => {
  it("the model dir has no React/CSS/raw colors/wall-clock/derived-interp/range-selection", () => {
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
      expect(code).not.toMatch(/lowerBound|upperBound|criticalLowerBound/);
    }
  });
});
