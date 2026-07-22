import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO_DATASET } from "../../../data/index.js";
import { WORK_ITEM_STATUS_VALUES } from "../../../domain/index.js";
import {
  buildWorkQueueModel,
  buildDemoWorkQueueModel,
  workQueueSource,
  applyWorkQueueFilters,
  parseWorkQueueFilters,
  summarizeWorkQueue,
  EMPTY_WORK_QUEUE_FILTERS,
  PRIORITY_RANK,
  WorkQueueModelError,
} from "./model/index.js";

const model = buildDemoWorkQueueModel();
const validDeptIds = new Set(model.departments.map((d) => d.id));
const filter = (f: Partial<typeof EMPTY_WORK_QUEUE_FILTERS>) =>
  applyWorkQueueFilters(model.rows, { ...EMPTY_WORK_QUEUE_FILTERS, ...f });

describe("work queue model", () => {
  it("resolves every stored work item (62)", () => {
    expect(model.rows.length).toBe(62);
    expect(model.rows.length).toBe(DEMO_DATASET.workItems.length);
    const wiIds = new Set(DEMO_DATASET.workItems.map((w) => w.id));
    for (const r of model.rows) expect(wiIds.has(r.workItemId)).toBe(true);
  });

  it("has the exact stored status distribution", () => {
    const dist: Record<string, number> = {};
    for (const r of model.rows)
      dist[r.workItemStatus] = (dist[r.workItemStatus] ?? 0) + 1;
    expect(dist).toEqual({
      queued: 4,
      assigned: 3,
      "in-progress": 10,
      "awaiting-review": 3,
      blocked: 2,
      completed: 40,
    });
  });

  it("has the exact priority + exception + equipment + result distributions", () => {
    const prio: Record<string, number> = {};
    for (const r of model.rows) prio[r.priority] = (prio[r.priority] ?? 0) + 1;
    expect(prio).toEqual({ routine: 52, urgent: 7, stat: 3 });
    expect(model.rows.filter((r) => r.operationalException).length).toBe(5);
    expect(model.rows.filter((r) => r.equipmentId).length).toBe(55);
    expect(model.rows.filter((r) => !r.equipmentId).length).toBe(7);
    expect(model.rows.filter((r) => r.hasResult).length).toBe(56);
    expect(model.rows.filter((r) => !r.hasResult).length).toBe(6);
  });

  it("summary buckets use stored statuses and cover the total", () => {
    const s = summarizeWorkQueue(model, model.rows, false);
    expect(s).toMatchObject({
      total: 62,
      queued: 7, // queued + assigned
      inProgress: 15, // in-progress + awaiting-review + blocked
      completed: 40,
      exception: 5,
    });
    expect(s.queued + s.inProgress + s.completed).toBe(62);
  });

  it("throws a controlled error for a broken required relationship", () => {
    const src = workQueueSource();
    expect(() => buildWorkQueueModel({ ...src, orderedTests: [] })).toThrow(
      WorkQueueModelError,
    );
    expect(() => buildWorkQueueModel({ ...src, specimens: [] })).toThrow(
      WorkQueueModelError,
    );
    expect(() =>
      buildWorkQueueModel({ ...src, organization: undefined }),
    ).toThrow(WorkQueueModelError);
  });

  it("handles optional-relationship absence (unassigned equipment / no result)", () => {
    const unassigned = model.rows.find((r) => r.equipmentId === null)!;
    expect(unassigned.equipmentName).toBeNull();
    expect(unassigned.equipmentStatus).toBeNull();
    const noResult = model.rows.find((r) => !r.hasResult)!;
    expect(noResult.resultStatus).toBeNull();
  });

  it("returns a valid empty model for an empty source", () => {
    const empty = buildWorkQueueModel({
      organization: DEMO_DATASET.organizations[0],
      facility: DEMO_DATASET.facilities[0],
      departments: [],
      workItems: [],
      orderedTests: [],
      testDefinitions: [],
      specimens: [],
      orders: [],
      demoPatients: [],
      facilities: DEMO_DATASET.facilities,
      equipment: [],
      results: [],
    });
    expect(empty.rows).toEqual([]);
  });

  it("orders exception → priority → attention → time → id", () => {
    // All exception rows come before all non-exception rows.
    const firstNonExc = model.rows.findIndex((r) => !r.operationalException);
    expect(
      model.rows.slice(0, firstNonExc).every((r) => r.operationalException),
    ).toBe(true);
    expect(
      model.rows.slice(firstNonExc).every((r) => !r.operationalException),
    ).toBe(true);
    // Within the non-exception block, STAT precedes routine.
    const nonExc = model.rows.slice(firstNonExc);
    for (let i = 1; i < nonExc.length; i++)
      expect(
        PRIORITY_RANK[nonExc[i - 1]!.priority] <=
          PRIORITY_RANK[nonExc[i]!.priority],
      ).toBe(true);
  });

  it("does not mutate the source", () => {
    const src = workQueueSource();
    const before = JSON.stringify(src.workItems);
    const m = buildWorkQueueModel(src);
    applyWorkQueueFilters(m.rows, {
      ...EMPTY_WORK_QUEUE_FILTERS,
      status: "queued",
    });
    expect(JSON.stringify(src.workItems)).toBe(before);
  });

  it("projects no result values, interpretation, ranges, user, or sensitive fields", () => {
    const s = JSON.stringify(model.rows);
    expect(s).not.toMatch(/"value"|"unit"|referenceRange|interpretation/i);
    expect(s).not.toMatch(/assignedUserId|enteredById|reviewedById/i);
    expect(s).not.toMatch(
      /dateOfBirth|administrativeSex|\bMRN\b|insurance|diagnosis|homeAddress|"phone"|"email"/i,
    );
  });
});

describe("work queue filters", () => {
  it("status/department/priority/exception/equipment/result filters work", () => {
    expect(
      filter({ status: "in-progress" }).every(
        (r) => r.workItemStatus === "in-progress",
      ),
    ).toBe(true);
    expect(filter({ status: "in-progress" }).length).toBe(10);
    const dep = model.departments[0]!;
    expect(
      filter({ department: dep.id }).every((r) => r.departmentId === dep.id),
    ).toBe(true);
    expect(
      filter({ priority: "stat" }).every((r) => r.priority === "stat"),
    ).toBe(true);
    expect(filter({ exception: "any-exception" }).length).toBe(5);
    expect(filter({ exception: "no-exception" }).length).toBe(57);
    expect(
      filter({ exception: "instrument-hold" }).every(
        (r) => r.operationalException === "instrument-hold",
      ),
    ).toBe(true);
    expect(filter({ equipment: "unassigned" }).length).toBe(7);
    expect(filter({ result: "not-recorded" }).length).toBe(6);
  });

  it("combines filters with AND semantics", () => {
    const rows = filter({ status: "completed", priority: "routine" });
    expect(
      rows.every(
        (r) => r.workItemStatus === "completed" && r.priority === "routine",
      ),
    ).toBe(true);
  });

  it("search is case-insensitive and trimmed", () => {
    const r0 = model.rows[0]!;
    expect(
      filter({ search: `  ${r0.accessionNumber.toUpperCase()}  ` }).length,
    ).toBe(filter({ search: r0.accessionNumber.toLowerCase() }).length);
    expect(filter({ search: r0.testName }).length).toBeGreaterThan(0);
    expect(filter({ search: r0.workItemId }).length).toBeGreaterThan(0);
  });

  it("invalid URL filter values fall back safely", () => {
    const params = new URLSearchParams(
      "status=NOPE&priority=magic&exception=x&equipment=z&result=w&department=Q&q=" +
        "x".repeat(500),
    );
    const parsed = parseWorkQueueFilters(params, validDeptIds);
    expect(parsed).toMatchObject({
      status: "all",
      priority: "all",
      exception: "all",
      equipment: "all",
      result: "all",
      department: "all",
    });
    expect(parsed.search.length).toBeLessThanOrEqual(200);
    // Canonical values pass.
    expect(WORK_ITEM_STATUS_VALUES.includes("in-progress")).toBe(true);
    expect(
      parseWorkQueueFilters(
        new URLSearchParams("status=in-progress&exception=any-exception"),
        validDeptIds,
      ),
    ).toMatchObject({ status: "in-progress", exception: "any-exception" });
  });
});

describe("work queue model source hygiene", () => {
  it("the model dir has no React/CSS/raw colors/wall-clock", () => {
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
      expect(code).not.toMatch(/\boverdue\b|\bsla\b|turnaroundCompliance/i);
    }
  });
});
