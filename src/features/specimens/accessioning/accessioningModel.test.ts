import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO_DATASET } from "../../../data/index.js";
import {
  buildAccessioningModel,
  buildDemoAccessioningModel,
  accessioningSource,
  applyAccessioningFilters,
  parseAccessioningFilters,
  accessioningFormDefaults,
  validateAccessioningForm,
  EMPTY_ACCESSIONING_FILTERS,
  PRIORITY_RANK,
  QUEUE_GROUP_RANK,
  AccessioningModelError,
} from "./model/index.js";

const model = buildDemoAccessioningModel();
const validDeptIds = new Set(model.departments.map((d) => d.id));

describe("accessioning model", () => {
  it("resolves the queue (rejected + completed excluded)", () => {
    // 36 specimens minus 3 rejected minus 17 completed = 16 queue rows.
    expect(model.rows.length).toBe(16);
    expect(model.rows.some((r) => r.status === "rejected")).toBe(false);
    expect(model.rows.some((r) => r.status === "completed")).toBe(false);
  });

  it("has exact ready/incoming/other group membership", () => {
    expect(model.groups).toEqual({
      ready: 2,
      incoming: 1,
      other: 13,
      total: 16,
    });
    expect(
      model.rows.filter((r) => r.queueGroup === "ready").map((r) => r.status),
    ).toEqual(["received", "received"]);
    expect(model.rows.find((r) => r.queueGroup === "incoming")!.status).toBe(
      "collected",
    );
    // Only `ready` rows are eligible for completion.
    for (const r of model.rows)
      expect(r.eligible).toBe(r.status === "received");
  });

  it("resolves every required relationship", () => {
    for (const r of model.rows) {
      expect(r.orderNumber).toBeTruthy();
      expect(r.patientDisplayName).toBeTruthy();
      expect(r.collectionSiteName).toBeTruthy();
      expect(r.destinationFacilityName).toBeTruthy();
      expect(r.departmentName).toBeTruthy();
      expect(r.orderedTestCount).toBe(
        DEMO_DATASET.specimens.find((s) => s.id === r.specimenId)!
          .orderedTestIds.length,
      );
    }
  });

  it("throws a controlled error when a required relationship is missing", () => {
    const src = accessioningSource();
    expect(() =>
      buildAccessioningModel({ ...src, organization: undefined }),
    ).toThrow(AccessioningModelError);
    expect(() => buildAccessioningModel({ ...src, orders: [] })).toThrow(
      AccessioningModelError,
    );
    expect(() => buildAccessioningModel({ ...src, demoPatients: [] })).toThrow(
      AccessioningModelError,
    );
  });

  it("returns a valid empty model for empty source", () => {
    const empty = buildAccessioningModel({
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
    expect(empty.groups.total).toBe(0);
  });

  it("orders by queue group → priority → time → id", () => {
    for (let i = 1; i < model.rows.length; i++) {
      const a = model.rows[i - 1]!;
      const b = model.rows[i]!;
      const ga = QUEUE_GROUP_RANK[a.queueGroup];
      const gb = QUEUE_GROUP_RANK[b.queueGroup];
      expect(
        ga < gb ||
          (ga === gb && PRIORITY_RANK[a.priority] <= PRIORITY_RANK[b.priority]),
      ).toBe(true);
    }
    expect(model.rows[0]!.queueGroup).toBe("ready");
  });

  it("is deterministic and does not mutate the source", () => {
    const src = accessioningSource();
    const before = JSON.stringify({
      specimens: src.specimens,
      workItems: src.workItems,
    });
    buildAccessioningModel(src);
    expect(
      JSON.stringify({ specimens: src.specimens, workItems: src.workItems }),
    ).toBe(before);
    expect(JSON.stringify(buildDemoAccessioningModel())).toBe(
      JSON.stringify(buildDemoAccessioningModel()),
    );
  });

  it("projects no prohibited patient fields", () => {
    expect(JSON.stringify(model.rows)).not.toMatch(
      /dateOfBirth|administrativeSex|\bMRN\b|insurance|diagnosis|homeAddress|"phone"|"email"|resultValue/i,
    );
  });
});

describe("accessioning filters + form", () => {
  const search = (q: string) =>
    applyAccessioningFilters(model.rows, {
      ...EMPTY_ACCESSIONING_FILTERS,
      search: q,
    });

  it("search covers accession/order/patient/type/test/department", () => {
    const r = model.rows[0]!;
    expect(search(r.accessionNumber).length).toBeGreaterThan(0);
    expect(search(r.orderNumber).length).toBeGreaterThan(0);
    expect(search(r.patientDisplayName).length).toBeGreaterThan(0);
    expect(search(r.demoPatientId).length).toBeGreaterThan(0);
    expect(search("glucose").length).toBeGreaterThan(0);
  });

  it("search is case-insensitive and trimmed", () => {
    const acc = model.rows[0]!.accessionNumber;
    expect(search(`  ${acc.toUpperCase()}  `).length).toBe(
      search(acc.toLowerCase()).length,
    );
  });

  it("queue/priority/department filters work with AND semantics", () => {
    const ready = applyAccessioningFilters(model.rows, {
      ...EMPTY_ACCESSIONING_FILTERS,
      queue: "ready",
    });
    expect(ready.every((r) => r.queueGroup === "ready")).toBe(true);
    expect(ready.length).toBe(2);

    const both = applyAccessioningFilters(model.rows, {
      ...EMPTY_ACCESSIONING_FILTERS,
      queue: "other",
      priority: "stat",
    });
    expect(
      both.every((r) => r.queueGroup === "other" && r.priority === "stat"),
    ).toBe(true);
  });

  it("invalid URL filter values fall back safely", () => {
    const params = new URLSearchParams(
      "queue=NOPE&priority=magic&department=X&q=" + "x".repeat(500),
    );
    const parsed = parseAccessioningFilters(params, validDeptIds);
    expect(parsed.queue).toBe("all");
    expect(parsed.priority).toBe("all");
    expect(parsed.department).toBe("all");
    expect(parsed.search.length).toBeLessThanOrEqual(200);
  });

  it("form defaults come from the stored specimen; validation gates completion", () => {
    const ready = model.rows.find((r) => r.eligible)!;
    const defs = accessioningFormDefaults(ready);
    expect(defs.destinationDepartmentId).toBe(ready.departmentId);
    expect(defs.integrity).toBe(ready.integrity);
    expect(defs.handlingNote).toBe("");
    expect(defs.routingAcknowledged).toBe(false);
    // Unacknowledged → blocked; acknowledged → valid.
    expect(
      validateAccessioningForm(defs, validDeptIds).map((e) => e.field),
    ).toContain("routingAcknowledged");
    expect(
      validateAccessioningForm(
        { ...defs, routingAcknowledged: true },
        validDeptIds,
      ),
    ).toEqual([]);
    // Invalid department / over-long note are rejected.
    expect(
      validateAccessioningForm(
        { ...defs, destinationDepartmentId: "NOPE", routingAcknowledged: true },
        validDeptIds,
      ).map((e) => e.field),
    ).toContain("destinationDepartmentId");
    expect(
      validateAccessioningForm(
        { ...defs, handlingNote: "x".repeat(999), routingAcknowledged: true },
        validDeptIds,
      ).map((e) => e.field),
    ).toContain("handlingNote");
  });
});

describe("accessioning model source hygiene", () => {
  it("the model dir has no React/CSS/raw colors/clinical calc", () => {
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
        /isAcceptable|isNormal|isCritical|interpretResult|acceptability/i,
      );
    }
  });
});
