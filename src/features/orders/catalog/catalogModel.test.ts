import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO_DATASET } from "../../../data/index.js";
import { RESULT_KIND_VALUES } from "../../../domain/index.js";
import {
  buildCatalogModel,
  buildDemoCatalogModel,
  catalogSource,
  applyCatalogFilters,
  parseCatalogFilters,
  parseCatalogView,
  EMPTY_CATALOG_FILTERS,
  CATALOG_RESULT_KIND_VALUES,
  CatalogModelError,
} from "./model/index.js";

const model = buildDemoCatalogModel();

describe("catalog model", () => {
  it("1/2/3. resolves 18 tests, 4 panels, 15 reference ranges", () => {
    expect(model.tests.length).toBe(18);
    expect(model.panels.length).toBe(4);
    expect(model.meta.totalReferenceRanges).toBe(15);
    // Every stored range resolved onto exactly one test.
    expect(model.tests.reduce((n, t) => n + t.referenceRanges.length, 0)).toBe(
      15,
    );
  });

  it("4. all six departments represented", () => {
    expect(model.departments.length).toBe(6);
    expect(model.meta.departmentCount).toBe(6);
    const deptIds = new Set(model.tests.map((t) => t.departmentId));
    expect(deptIds.size).toBe(6);
  });

  it("5. every test resolves its department", () => {
    for (const t of model.tests) {
      expect(t.departmentName.length).toBeGreaterThan(0);
      expect(t.departmentCode.length).toBeGreaterThan(0);
    }
  });

  it("6. every range resolves to a real test (else build throws)", () => {
    const ids = new Set(model.tests.map((t) => t.testDefinitionId));
    for (const t of model.tests) {
      expect(ids.has(t.testDefinitionId)).toBe(true);
      for (const r of t.referenceRanges) expect(r.id).toBeTruthy();
    }
  });

  it("7. every panel member resolves; no duplicate members", () => {
    for (const p of model.panels) {
      expect(p.members.length).toBe(p.memberCount);
      const ids = p.members.map((m) => m.id);
      expect(new Set(ids).size).toBe(ids.length); // no duplicates
      for (const m of p.members) expect(m.name.length).toBeGreaterThan(0);
    }
  });

  it("8. a missing required relationship fails with a controlled error", () => {
    const src = catalogSource();
    expect(() =>
      buildCatalogModel({ ...src, organization: undefined }),
    ).toThrow(CatalogModelError);
    expect(() => buildCatalogModel({ ...src, departments: [] })).toThrow(
      CatalogModelError,
    );
    // An orphaned reference range.
    expect(() =>
      buildCatalogModel({
        ...src,
        referenceRanges: [
          { ...src.referenceRanges[0]!, testDefinitionId: "TST-DEMO-NOPE" },
        ],
      }),
    ).toThrow(CatalogModelError);
  });

  it("9. empty source returns a valid empty model", () => {
    const empty = buildCatalogModel({
      organization: DEMO_DATASET.organizations[0],
      facility: DEMO_DATASET.facilities[0],
      departments: [],
      testDefinitions: [],
      testPanels: [],
      referenceRanges: [],
    });
    expect(empty.tests).toEqual([]);
    expect(empty.panels).toEqual([]);
    expect(empty.meta.totalTests).toBe(0);
    expect(empty.meta.totalReferenceRanges).toBe(0);
  });

  it("10/11. sorting is deterministic and the source is unchanged", () => {
    const src = catalogSource();
    const before = JSON.stringify({
      tests: src.testDefinitions,
      panels: src.testPanels,
      ranges: src.referenceRanges,
    });
    const a = buildCatalogModel(src);
    const b = buildCatalogModel(src);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    // Tests sorted department → name → code.
    const keys = a.tests.map((t) => `${t.departmentName}|${t.name}|${t.code}`);
    expect(keys).toEqual([...keys].sort());
    // Panels sorted name → code.
    const pkeys = a.panels.map((p) => `${p.name}|${p.code}`);
    expect(pkeys).toEqual([...pkeys].sort());
    expect(
      JSON.stringify({
        tests: src.testDefinitions,
        panels: src.testPanels,
        ranges: src.referenceRanges,
      }),
    ).toBe(before);
  });

  it("local result-kind values match the domain enum (drift protection)", () => {
    expect([...CATALOG_RESULT_KIND_VALUES].sort()).toEqual(
      [...RESULT_KIND_VALUES].sort(),
    );
  });
});

describe("catalog filters", () => {
  it("13. search covers name/short/code/department/specimen/panel", () => {
    const search = (q: string) =>
      applyCatalogFilters(model.tests, {
        ...EMPTY_CATALOG_FILTERS,
        search: q,
      }).map((t) => t.code);
    expect(search("glucose")).toContain("GLU"); // name
    expect(search("GLU")).toContain("GLU"); // code
    // department name and code
    expect(search("hematology").length).toBeGreaterThan(0);
    // specimen requirement
    expect(search("serum").length).toBeGreaterThan(0);
    // panel membership (CBC members surface when searching the panel code)
    expect(search("cbc").length).toBeGreaterThan(0);
  });

  it("14. department filter works", () => {
    const hem = model.departments.find((d) => d.name === "Hematology")!;
    const rows = applyCatalogFilters(model.tests, {
      ...EMPTY_CATALOG_FILTERS,
      department: hem.id,
    });
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.departmentId === hem.id)).toBe(true);
  });

  it("15. result-kind filter works", () => {
    const rows = applyCatalogFilters(model.tests, {
      ...EMPTY_CATALOG_FILTERS,
      resultKind: "numeric",
    });
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.resultKind === "numeric")).toBe(true);
  });

  it("16. filters combine with AND semantics", () => {
    const che = model.departments.find((d) => d.name === "Clinical Chemistry")!;
    const rows = applyCatalogFilters(model.tests, {
      search: "",
      department: che.id,
      resultKind: "numeric",
    });
    expect(
      rows.every(
        (r) => r.departmentId === che.id && r.resultKind === "numeric",
      ),
    ).toBe(true);
  });

  it("17. invalid filter/view values fall back safely", () => {
    const validDepts = new Set(model.departments.map((d) => d.id));
    const params = new URLSearchParams(
      "department=NOPE&resultKind=magic&q=" + "x".repeat(500),
    );
    const parsed = parseCatalogFilters(params, validDepts);
    expect(parsed.department).toBe("all");
    expect(parsed.resultKind).toBe("all");
    expect(parsed.search.length).toBeLessThanOrEqual(200);
    expect(parseCatalogView("bogus")).toBe("tests");
    expect(parseCatalogView("panels")).toBe("panels");
  });
});

describe("catalog model source hygiene", () => {
  it("12. the model dir has no React/CSS/raw colors/clinical calculation", () => {
    const dir = join(dirname(fileURLToPath(import.meta.url)), "model");
    const files = readdirSync(dir).filter((f) => f.endsWith(".ts"));
    for (const f of files) {
      const raw = readFileSync(join(dir, f), "utf8");
      // Strip comments so explanatory prose ("performs no interpretation") does
      // not trip the clinical-term guard — we are checking executable code.
      const code = raw
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\/\/.*$/gm, "");
      expect(code).not.toMatch(/from ["']react["']/);
      expect(code).not.toMatch(/className|tailwind/);
      expect(code).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      // No interpretation/criticality calculation or recommendation logic.
      expect(code).not.toMatch(
        /isNormal|isAbnormal|isCritical|interpretResult|recommend|diagnos/i,
      );
    }
  });
});
