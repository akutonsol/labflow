import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO_DATASET } from "../../../data/index.js";
import { buildDemoWorkQueueModel } from "../list/model/index.js";
import {
  buildDepartmentQueueLookup,
  buildDemoDepartmentQueueLookup,
  departmentQueueSource,
  summarizeDepartmentQueue,
  DepartmentQueueModelError,
} from "./model/index.js";

const found = (id: string) => {
  const l = buildDemoDepartmentQueueLookup(id);
  if (l.kind !== "found") throw new Error(`expected found for ${id}`);
  return l.model;
};

/** Ground-truth per-department row counts from the shared unified model. */
const unified = buildDemoWorkQueueModel();
const expectedCounts = new Map<string, number>();
for (const r of unified.rows)
  expectedCounts.set(
    r.departmentId,
    (expectedCounts.get(r.departmentId) ?? 0) + 1,
  );

describe("department queue model", () => {
  it("resolves every known department with the exact scoped row count", () => {
    for (const dep of DEMO_DATASET.departments) {
      const m = found(dep.id);
      expect(m.departmentId).toBe(dep.id);
      expect(m.departmentName).toBe(dep.name);
      expect(m.rows.length).toBe(expectedCounts.get(dep.id) ?? 0);
      expect(m.rows.every((r) => r.departmentId === dep.id)).toBe(true);
    }
  });

  it("richest = Clinical Chemistry (30); sparsest = Histopathology (1)", () => {
    expect(found("DEP-DEMO-CHE").rows.length).toBe(30);
    expect(found("DEP-DEMO-HIS").rows.length).toBe(1);
  });

  it("has exact status/priority/exception distributions for CHE", () => {
    const m = found("DEP-DEMO-CHE");
    const status: Record<string, number> = {};
    for (const r of m.rows)
      status[r.workItemStatus] = (status[r.workItemStatus] ?? 0) + 1;
    expect(status).toEqual({
      blocked: 1,
      "in-progress": 4,
      queued: 3,
      assigned: 2,
      completed: 20,
    });
    const prio: Record<string, number> = {};
    for (const r of m.rows) prio[r.priority] = (prio[r.priority] ?? 0) + 1;
    expect(prio).toEqual({ stat: 1, urgent: 5, routine: 24 });
    expect(m.rows.filter((r) => r.operationalException).length).toBe(3);
  });

  it("summary lifecycle buckets sum to the total; exception overlaps", () => {
    const m = found("DEP-DEMO-CHE");
    const s = summarizeDepartmentQueue(m.rows, m.rows.length, false);
    expect(s.activeWork + s.awaitingReview + s.blocked + s.completed).toBe(30);
    expect(s.exception).toBe(3);
    // Exception count is a subset (some exception rows are also completed etc.).
    expect(s.exception).toBeLessThanOrEqual(s.total);
  });

  it("resolves stored equipment context and result presence", () => {
    const m = found("DEP-DEMO-MIC");
    expect(m.context.equipment.length).toBeGreaterThan(0);
    expect(m.context.equipment[0]!.status).toBeTruthy(); // stored equipment status
    expect(m.context.representedTestCount).toBeGreaterThan(0);
    // CHE has unassigned equipment.
    expect(found("DEP-DEMO-CHE").context.unassignedEquipmentCount).toBe(5);
    // Result context (workflow status only) is present on some rows.
    expect(m.rows.some((r) => r.hasResult)).toBe(true);
  });

  it("returns not-found for an unknown department (no fabricated department)", () => {
    expect(buildDemoDepartmentQueueLookup("DEP-DEMO-NOPE").kind).toBe(
      "not-found",
    );
  });

  it("throws DepartmentQueueModelError for a broken required relationship", () => {
    const src = departmentQueueSource();
    expect(() =>
      buildDepartmentQueueLookup({ ...src, facilities: [] }, "DEP-DEMO-CHE"),
    ).toThrow(DepartmentQueueModelError);
    expect(() =>
      buildDepartmentQueueLookup(
        { ...src, organization: undefined },
        "DEP-DEMO-CHE",
      ),
    ).toThrow(DepartmentQueueModelError);
  });

  it("does not mutate the base rows or the source", () => {
    const src = departmentQueueSource();
    const before = JSON.stringify(src.workItems);
    buildDepartmentQueueLookup(src, "DEP-DEMO-CHE");
    expect(JSON.stringify(src.workItems)).toBe(before);
    // Deterministic.
    expect(JSON.stringify(found("DEP-DEMO-CHE").rows)).toBe(
      JSON.stringify(found("DEP-DEMO-CHE").rows),
    );
  });

  it("projects no result values, interpretation, user, or sensitive fields", () => {
    const s = JSON.stringify(found("DEP-DEMO-CHE"));
    expect(s).not.toMatch(/"value"|"unit"|referenceRange|interpretation/i);
    expect(s).not.toMatch(/assignedUserId|enteredById/i);
    expect(s).not.toMatch(
      /dateOfBirth|administrativeSex|\bMRN\b|insurance|diagnosis|homeAddress/i,
    );
  });
});

describe("department queue model source hygiene", () => {
  it("the model dir has no React/CSS/raw colors/wall-clock/capacity metrics", () => {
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
      expect(code).not.toMatch(
        /utilization|capacity|staffing|\bsla\b|overdue|productivity/i,
      );
    }
  });
});
