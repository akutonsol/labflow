import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO_DATASET } from "../../../data/index.js";
import {
  buildSpecimenDetailLookup,
  buildDemoSpecimenDetailLookup,
  specimenDetailSource,
  deriveSpecimenActivity,
  SpecimenDetailModelError,
} from "./model/index.js";

const RICH = "SPC-DEMO-000020"; // completed: 4 tests, 4 work items, 4 results, 0 aliquots
const WITH_ALIQUOT = "SPC-DEMO-000007";
const WITH_EXCEPTION = "SPC-DEMO-000012";
const EXPECTED = "SPC-DEMO-000001"; // status expected, no collected/received timestamps

function found(id: string) {
  const l = buildDemoSpecimenDetailLookup(id);
  if (l.kind !== "found") throw new Error(`expected found for ${id}`);
  return l.model;
}

describe("specimen detail model", () => {
  it("resolves a rich specimen (order/patient/site/facility/department/tests/work/results)", () => {
    const m = found(RICH);
    expect(m.identity.accessionNumber).toBeTruthy();
    expect(m.order.orderNumber).toBeTruthy();
    expect(m.order.patientDisplayName).toBeTruthy();
    expect(m.collection.collectionSiteName).toBeTruthy();
    expect(m.routing.destinationFacilityName).toBeTruthy();
    expect(m.routing.departmentName).toBeTruthy();
    expect(m.tests.length).toBe(4);
    expect(m.routing.workItemCount).toBe(4);
    // Work + result context resolves (status only — no values).
    expect(m.tests.some((t) => t.workItemStatus !== null)).toBe(true);
    expect(m.tests.some((t) => t.hasResult && t.resultStatus !== null)).toBe(
      true,
    );
    expect(m.tests.some((t) => t.equipmentName !== null)).toBe(true);
  });

  it("handles a specimen with no aliquots and one with aliquots", () => {
    expect(found(RICH).aliquots).toEqual([]);
    const al = found(WITH_ALIQUOT);
    expect(al.aliquots.length).toBeGreaterThan(0);
    expect(al.aliquots[0]!.aliquotId).toBeTruthy();
  });

  it("surfaces a stored operational exception when present", () => {
    const m = found(WITH_EXCEPTION);
    expect(m.operationalException).toBeTruthy();
    expect(
      m.tests.some((t) => t.operationalException !== null) ||
        m.operationalException !== null,
    ).toBe(true);
  });

  it("returns not-found for an unknown specimen (no fabricated specimen)", () => {
    expect(buildDemoSpecimenDetailLookup("SPC-DEMO-NOPE").kind).toBe(
      "not-found",
    );
  });

  it("throws a controlled error for a broken required relationship", () => {
    const src = specimenDetailSource();
    // Remove the orders so an existing specimen's order cannot resolve.
    expect(() =>
      buildSpecimenDetailLookup({ ...src, orders: [] }, RICH),
    ).toThrow(SpecimenDetailModelError);
    expect(() =>
      buildSpecimenDetailLookup({ ...src, organization: undefined }, RICH),
    ).toThrow(SpecimenDetailModelError);
  });

  it("handles optional-relationship absence (a specimen with no work items)", () => {
    const m = found(EXPECTED);
    expect(m.routing.workItemCount).toBe(0);
    expect(m.tests.every((t) => t.workItemStatus === null)).toBe(true);
    expect(m.tests.every((t) => t.hasResult === false)).toBe(true);
  });

  it("does not mutate the source", () => {
    const src = specimenDetailSource();
    const before = JSON.stringify({
      specimens: src.specimens,
      workItems: src.workItems,
      results: src.results,
    });
    buildSpecimenDetailLookup(src, RICH);
    expect(
      JSON.stringify({
        specimens: src.specimens,
        workItems: src.workItems,
        results: src.results,
      }),
    ).toBe(before);
  });

  it("projects no result values, ranges, interpretation, or sensitive fields", () => {
    const s = JSON.stringify(found(RICH));
    expect(s).not.toMatch(/"value"|"unit"|referenceRange|interpretation/i);
    expect(s).not.toMatch(
      /dateOfBirth|administrativeSex|\bMRN\b|insurance|diagnosis|homeAddress|"phone"|"email"/i,
    );
  });
});

describe("specimen activity derivation", () => {
  it("emits an event for every stored timestamp and none for missing ones", () => {
    const m = found(RICH);
    // Gather the real stored timestamps for this specimen's entities.
    const spec = DEMO_DATASET.specimens.find((s) => s.id === RICH)!;
    const wis = DEMO_DATASET.workItems.filter((w) => w.specimenId === RICH);
    const wiIds = new Set(wis.map((w) => w.id));
    const res = DEMO_DATASET.results.filter((r) => wiIds.has(r.workItemId));
    const stored = new Set<string>();
    const addStamps = (obj: object, keys: readonly string[]) => {
      const rec = obj as Record<string, unknown>;
      for (const k of keys)
        if (typeof rec[k] === "string") stored.add(rec[k] as string);
    };
    addStamps(spec, [
      "collectedAt",
      "receivedAt",
      "accessionedAt",
      "completedAt",
    ]);
    for (const w of wis) addStamps(w, ["queuedAt", "startedAt", "completedAt"]);
    for (const r of res)
      addStamps(r, ["enteredAt", "verifiedAt", "releasedAt"]);

    expect(m.activity.length).toBeGreaterThan(0);
    // Every event timestamp is a real stored timestamp (nothing invented).
    for (const e of m.activity) expect(stored.has(e.timestamp)).toBe(true);
    // No event describes a user/scanner/label/printer.
    for (const e of m.activity)
      expect(`${e.title} ${e.description}`).not.toMatch(
        /\bby\b|scanned?|barcode|printed?|label printer/i,
      );
  });

  it("sorts newest-first deterministically", () => {
    const m = found(RICH);
    for (let i = 1; i < m.activity.length; i++)
      expect(m.activity[i - 1]!.timestamp >= m.activity[i]!.timestamp).toBe(
        true,
      );
  });

  it("emits no events when all timestamps are missing", () => {
    const events = deriveSpecimenActivity({
      specimen: {
        ...DEMO_DATASET.specimens[0]!,
        collectedAt: undefined,
        receivedAt: undefined,
        accessionedAt: undefined,
        completedAt: undefined,
      },
      aliquots: [],
      workItems: [],
      results: [],
      testLabelByWorkItem: new Map(),
      testLabelByResult: new Map(),
    });
    expect(events).toEqual([]);
  });
});

describe("specimen detail source hygiene", () => {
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
    }
  });
});
