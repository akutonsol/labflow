import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO_DATASET } from "../../../data/index.js";
import {
  buildWorkItemDetailLookup,
  buildDemoWorkItemDetailLookup,
  workItemDetailSource,
  deriveWorkItemActivity,
  WorkItemDetailModelError,
} from "./model/index.js";

const found = (id: string) => {
  const l = buildDemoWorkItemDetailLookup(id);
  if (l.kind !== "found") throw new Error(`expected found for ${id}`);
  return l.model;
};

// Representative work items (recorded in the Phase 5C preflight).
const RICH_COMPLETED = "WRK-DEMO-000023";
const BLOCKED = "WRK-DEMO-000020";
const AWAITING = "WRK-DEMO-000017";
const QUEUED = "WRK-DEMO-000001"; // also no-equipment + no-staff + exception
const IN_PROGRESS = "WRK-DEMO-000008";

const wiRaw = (id: string) => DEMO_DATASET.workItems.find((w) => w.id === id)!;
const NO_RESULT = DEMO_DATASET.workItems.find(
  (w) => !DEMO_DATASET.results.some((r) => r.workItemId === w.id),
)!.id;
const NO_EQUIP = DEMO_DATASET.workItems.find((w) => !w.equipmentId)!.id;
const NO_STAFF = DEMO_DATASET.workItems.find((w) => !w.assignedUserId)!.id;

describe("work-item detail model", () => {
  it("resolves every known work item without throwing", () => {
    for (const w of DEMO_DATASET.workItems) {
      const m = found(w.id);
      expect(m.identity.workItemId).toBe(w.id);
      expect(m.identity.status).toBe(w.status);
    }
  });

  it("projects a rich completed item with all stored context", () => {
    const w = wiRaw(RICH_COMPLETED);
    const m = found(RICH_COMPLETED);
    expect(m.identity.status).toBe("completed");
    expect(m.core.queuedAt).toBe(w.queuedAt);
    expect(m.core.completedAt).toBe(w.completedAt ?? null);
    expect(m.assignment.staffName).toBeTruthy();
    expect(m.assignment.staffRoleLabel).toBeTruthy();
    expect(m.assignment.equipmentName).toBeTruthy();
    expect(m.assignment.equipmentStatus).toBeTruthy();
    expect(m.result).not.toBeNull();
    expect(m.relationships.order.orderNumber).toBeTruthy();
    expect(m.relationships.specimen.accessionNumber).toMatch(/^ACC-DEMO-/);
  });

  it("projects a queued item (no equipment, no staff) as explicitly unassigned", () => {
    const m = found(QUEUED);
    expect(m.identity.status).toBe("queued");
    expect(m.assignment.equipmentId).toBeNull();
    expect(m.assignment.equipmentName).toBeNull();
    expect(m.assignment.staffId).toBeNull();
    expect(m.assignment.staffName).toBeNull();
  });

  it("projects a blocked item and its stored operational exception", () => {
    const w = wiRaw(BLOCKED);
    const m = found(BLOCKED);
    expect(m.identity.status).toBe("blocked");
    expect(m.identity.operationalException).toBe(
      w.operationalException ?? null,
    );
    expect(m.identity.operationalExceptionLabel).toBeTruthy();
  });

  it("projects an awaiting-review and an in-progress item", () => {
    expect(found(AWAITING).identity.status).toBe("awaiting-review");
    expect(found(IN_PROGRESS).identity.status).toBe("in-progress");
  });

  it("handles an item with no result (presence null, no fabricated value)", () => {
    const m = found(NO_RESULT);
    expect(m.result).toBeNull();
    expect(m.relationships.result).toBeNull();
  });

  it("handles optional relationship absence explicitly", () => {
    expect(found(NO_EQUIP).assignment.equipmentName).toBeNull();
    expect(found(NO_STAFF).assignment.staffName).toBeNull();
  });

  it("returns not-found for an unknown id (never a fabricated item)", () => {
    expect(buildDemoWorkItemDetailLookup("WRK-DEMO-999999").kind).toBe(
      "not-found",
    );
  });

  it("throws WorkItemDetailModelError for a broken required relationship", () => {
    const src = workItemDetailSource();
    expect(() =>
      buildWorkItemDetailLookup({ ...src, specimens: [] }, RICH_COMPLETED),
    ).toThrow(WorkItemDetailModelError);
    expect(() =>
      buildWorkItemDetailLookup({ ...src, orders: [] }, RICH_COMPLETED),
    ).toThrow(WorkItemDetailModelError);
    expect(() =>
      buildWorkItemDetailLookup(
        { ...src, organization: undefined },
        RICH_COMPLETED,
      ),
    ).toThrow(WorkItemDetailModelError);
  });

  it("does not mutate the base source", () => {
    const src = workItemDetailSource();
    const before = JSON.stringify(src.workItems);
    buildWorkItemDetailLookup(src, RICH_COMPLETED);
    expect(JSON.stringify(src.workItems)).toBe(before);
    // Deterministic.
    expect(JSON.stringify(found(RICH_COMPLETED))).toBe(
      JSON.stringify(found(RICH_COMPLETED)),
    );
  });

  it("projects no result values, interpretation, or sensitive fields", () => {
    const s = JSON.stringify(found(RICH_COMPLETED));
    expect(s).not.toMatch(/"value"|"unit"|referenceRange|interpretation/i);
    expect(s).not.toMatch(/enteredById|verifiedById|reviewedById/i);
    expect(s).not.toMatch(
      /dateOfBirth|administrativeSex|\bMRN\b|medicalRecordNumber|insurance|diagnosis/i,
    );
  });

  it("assigned staff is stored — not inferred — and carries no performance claim", () => {
    const w = wiRaw(RICH_COMPLETED);
    const m = found(RICH_COMPLETED);
    const staff = DEMO_DATASET.staffUsers.find(
      (u) => u.id === w.assignedUserId,
    )!;
    expect(m.assignment.staffName).toBe(staff.displayName);
    // Only display name + role — no productivity/schedule/contact fields.
    const s = JSON.stringify(m.assignment);
    expect(s).not.toMatch(/productivity|workload|schedule|email|phone/i);
  });
});

describe("work-item detail activity derivation", () => {
  it("emits an event ONLY when its stored timestamp exists", () => {
    for (const raw of DEMO_DATASET.workItems) {
      const m = found(raw.id);
      const w = wiRaw(raw.id);
      const specimen = DEMO_DATASET.specimens.find(
        (s) => s.id === w.specimenId,
      )!;
      const result =
        DEMO_DATASET.results.find((r) => r.workItemId === w.id) ?? null;

      const expected = [
        w.queuedAt,
        w.startedAt,
        w.completedAt,
        specimen.collectedAt,
        specimen.receivedAt,
        specimen.accessionedAt,
        result?.enteredAt,
        result?.verifiedAt,
        result?.releasedAt,
      ].filter((t) => t != null).length;
      expect(m.activity.length).toBe(expected);
      // Every event has a real timestamp.
      for (const e of m.activity) expect(typeof e.timestamp).toBe("string");
    }
  });

  it("is sorted newest-first with a deterministic key tie-break", () => {
    const m = found(RICH_COMPLETED);
    for (let i = 1; i < m.activity.length; i++) {
      const prev = m.activity[i - 1]!;
      const cur = m.activity[i]!;
      expect(prev.timestamp >= cur.timestamp).toBe(true);
    }
    // Determinism.
    const a = deriveWorkItemActivity({
      workItem: wiRaw(RICH_COMPLETED),
      specimen: DEMO_DATASET.specimens.find(
        (s) => s.id === wiRaw(RICH_COMPLETED).specimenId,
      )!,
      result:
        DEMO_DATASET.results.find((r) => r.workItemId === RICH_COMPLETED) ??
        null,
      testLabel: "X · Y",
    });
    const b = deriveWorkItemActivity({
      workItem: wiRaw(RICH_COMPLETED),
      specimen: DEMO_DATASET.specimens.find(
        (s) => s.id === wiRaw(RICH_COMPLETED).specimenId,
      )!,
      result:
        DEMO_DATASET.results.find((r) => r.workItemId === RICH_COMPLETED) ??
        null,
      testLabel: "X · Y",
    });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it("invents no result activity when no result exists", () => {
    const m = found(NO_RESULT);
    expect(m.activity.every((e) => e.category !== "result")).toBe(true);
  });
});

describe("work-item detail model source hygiene", () => {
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
