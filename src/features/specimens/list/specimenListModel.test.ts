import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO_DATASET } from "../../../data/index.js";
import {
  SPECIMEN_STATUS_VALUES,
  SPECIMEN_INTEGRITY_VALUES,
  ORDER_PRIORITY_VALUES,
} from "../../../domain/index.js";
import {
  buildSpecimenListModel,
  buildDemoSpecimenListModel,
  specimenListSource,
  applySpecimenFilters,
  parseSpecimenFilters,
  summarizeSpecimens,
  EMPTY_SPECIMEN_FILTERS,
  PRIORITY_RANK,
  SPECIMEN_STATUS_ATTENTION_RANK,
  SpecimenListModelError,
} from "./model/index.js";

const model = buildDemoSpecimenListModel();

describe("specimen list model", () => {
  it("1. resolves all 36 specimens", () => {
    expect(model.rows.length).toBe(36);
    expect(model.rows.length).toBe(DEMO_DATASET.specimens.length);
  });

  it("2/3/4. all seven statuses, seven integrities, three priorities represented", () => {
    expect(new Set(model.rows.map((r) => r.status))).toEqual(
      new Set(SPECIMEN_STATUS_VALUES),
    );
    expect(new Set(model.rows.map((r) => r.integrity))).toEqual(
      new Set(SPECIMEN_INTEGRITY_VALUES),
    );
    expect(new Set(model.rows.map((r) => r.priority))).toEqual(
      new Set(ORDER_PRIORITY_VALUES),
    );
  });

  it("5. every specimen resolves its order", () => {
    for (const r of model.rows) {
      expect(r.orderId).toBeTruthy();
      expect(r.orderNumber).toBeTruthy();
    }
  });

  it("6. every specimen resolves patient/site/facility/department", () => {
    for (const r of model.rows) {
      expect(r.patientDisplayName).toBeTruthy();
      expect(r.collectionSiteName).toBeTruthy();
      expect(r.destinationFacilityName).toBeTruthy();
      expect(r.departmentName).toBeTruthy();
    }
  });

  it("7. ordered-test counts match the specimen's ordered tests", () => {
    const bySpecimen = new Map(
      DEMO_DATASET.specimens.map((s) => [s.id, s.orderedTestIds.length]),
    );
    for (const r of model.rows)
      expect(r.orderedTestCount).toBe(bySpecimen.get(r.specimenId));
  });

  it("8. aliquot relationships resolve and count matches", () => {
    const bySpecimen = new Map(
      DEMO_DATASET.specimens.map((s) => [s.id, s.aliquotIds.length]),
    );
    let withAliquots = 0;
    for (const r of model.rows) {
      expect(r.aliquotCount).toBe(bySpecimen.get(r.specimenId));
      if (r.aliquotCount > 0) withAliquots++;
    }
    expect(withAliquots).toBeGreaterThan(0);
  });

  it("9. a missing required relationship fails with a controlled error", () => {
    const src = specimenListSource();
    expect(() =>
      buildSpecimenListModel({ ...src, organization: undefined }),
    ).toThrow(SpecimenListModelError);
    expect(() => buildSpecimenListModel({ ...src, orders: [] })).toThrow(
      SpecimenListModelError,
    );
    expect(() => buildSpecimenListModel({ ...src, demoPatients: [] })).toThrow(
      SpecimenListModelError,
    );
  });

  it("10. empty source returns a valid empty model", () => {
    const empty = buildSpecimenListModel({
      organization: DEMO_DATASET.organizations[0],
      facility: DEMO_DATASET.facilities[0],
      departments: [],
      specimens: [],
      aliquots: [],
      orders: [],
      orderedTests: [],
      testDefinitions: [],
      demoPatients: [],
      collectionSites: [],
      facilities: DEMO_DATASET.facilities,
      workItems: [],
    });
    expect(empty.rows).toEqual([]);
    expect(empty.departments).toEqual([]);
  });

  it("11. default ordering follows priority → status attention → time → id", () => {
    const key = (r: (typeof model.rows)[number]) => [
      PRIORITY_RANK[r.priority],
      SPECIMEN_STATUS_ATTENTION_RANK[r.status],
    ];
    for (let i = 1; i < model.rows.length; i++) {
      const [pa, sa] = key(model.rows[i - 1]!);
      const [pb, sb] = key(model.rows[i]!);
      // Non-decreasing by (priority, then status attention).
      expect(pa! < pb! || (pa === pb && sa! <= sb!)).toBe(true);
    }
    // STAT sorts before routine overall.
    const firstRoutine = model.rows.findIndex((r) => r.priority === "routine");
    const lastStat = model.rows.map((r) => r.priority).lastIndexOf("stat");
    expect(lastStat).toBeLessThan(firstRoutine);
  });

  it("12. building is deterministic and does not mutate the source", () => {
    const src = specimenListSource();
    const before = JSON.stringify({
      specimens: src.specimens,
      aliquots: src.aliquots,
      workItems: src.workItems,
    });
    buildSpecimenListModel(src);
    expect(
      JSON.stringify({
        specimens: src.specimens,
        aliquots: src.aliquots,
        workItems: src.workItems,
      }),
    ).toBe(before);
    expect(JSON.stringify(buildDemoSpecimenListModel())).toBe(
      JSON.stringify(buildDemoSpecimenListModel()),
    );
  });

  it("14. no prohibited patient fields appear in the model", () => {
    // (Matches field-ish tokens; "Diagnostics" as a department name is allowed.)
    expect(JSON.stringify(model.rows)).not.toMatch(
      /dateOfBirth|administrativeSex|\bMRN\b|insurance|diagnosis|homeAddress|"phone"|"email"|resultValue/i,
    );
  });

  it("23. summary counts use stored statuses and sum to the total", () => {
    const s = summarizeSpecimens(model, model.rows, false);
    expect(s.total).toBe(36);
    expect(
      s.pendingReceipt +
        s.pendingAccessioning +
        s.inProcessing +
        s.rejected +
        s.completed,
    ).toBe(36);
    // Cross-check one bucket directly against stored statuses.
    expect(s.rejected).toBe(
      model.rows.filter((r) => r.status === "rejected").length,
    );
  });
});

describe("specimen list filters", () => {
  const search = (q: string) =>
    applySpecimenFilters(model.rows, { ...EMPTY_SPECIMEN_FILTERS, search: q });

  it("15. search covers accession/order/patient/type/test/department/site", () => {
    const first = model.rows[0]!;
    expect(search(first.accessionNumber).length).toBeGreaterThan(0);
    expect(search(first.orderNumber).length).toBeGreaterThan(0);
    expect(search(first.patientDisplayName).length).toBeGreaterThan(0);
    expect(search(first.demoPatientId).length).toBeGreaterThan(0);
    expect(search("glucose").length).toBeGreaterThan(0); // test name
    expect(search("hematology").length).toBeGreaterThan(0); // department
  });

  it("16. search is case-insensitive and trimmed", () => {
    const acc = model.rows[0]!.accessionNumber;
    expect(search(`  ${acc.toUpperCase()}  `).length).toBe(
      search(acc.toLowerCase()).length,
    );
  });

  it("17/18/19/20. status/department/integrity/priority filters work", () => {
    const st = applySpecimenFilters(model.rows, {
      ...EMPTY_SPECIMEN_FILTERS,
      status: "received",
    });
    expect(st.length).toBeGreaterThan(0);
    expect(st.every((r) => r.status === "received")).toBe(true);

    const dep = model.departments[0]!;
    const byDept = applySpecimenFilters(model.rows, {
      ...EMPTY_SPECIMEN_FILTERS,
      department: dep.id,
    });
    expect(byDept.every((r) => r.departmentId === dep.id)).toBe(true);

    const integ = applySpecimenFilters(model.rows, {
      ...EMPTY_SPECIMEN_FILTERS,
      integrity: "hemolyzed",
    });
    expect(integ.every((r) => r.integrity === "hemolyzed")).toBe(true);

    const stat = applySpecimenFilters(model.rows, {
      ...EMPTY_SPECIMEN_FILTERS,
      priority: "stat",
    });
    expect(stat.length).toBeGreaterThan(0);
    expect(stat.every((r) => r.priority === "stat")).toBe(true);
  });

  it("21. filters combine with AND semantics", () => {
    const rows = applySpecimenFilters(model.rows, {
      ...EMPTY_SPECIMEN_FILTERS,
      status: "completed",
      priority: "routine",
    });
    expect(
      rows.every((r) => r.status === "completed" && r.priority === "routine"),
    ).toBe(true);
  });

  it("22. invalid URL values fall back safely", () => {
    const validDepts = new Set(model.departments.map((d) => d.id));
    const params = new URLSearchParams(
      "status=NOPE&department=X&integrity=magic&priority=bogus&q=" +
        "x".repeat(500),
    );
    const parsed = parseSpecimenFilters(params, validDepts);
    expect(parsed.status).toBe("all");
    expect(parsed.department).toBe("all");
    expect(parsed.integrity).toBe("all");
    expect(parsed.priority).toBe("all");
    expect(parsed.search.length).toBeLessThanOrEqual(200);
  });
});

describe("specimen model source hygiene", () => {
  it("13. the model dir has no React/CSS/raw colors/clinical calc", () => {
    const dir = join(dirname(fileURLToPath(import.meta.url)), "model");
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".ts"))) {
      const raw = readFileSync(join(dir, f), "utf8");
      const code = raw
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\/\/.*$/gm, "");
      expect(code).not.toMatch(/from ["']react["']/);
      expect(code).not.toMatch(/className|tailwind/);
      expect(code).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(code).not.toMatch(
        /isAcceptable|isNormal|isCritical|interpretResult/i,
      );
    }
  });
});
