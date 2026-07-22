import { describe, it, expect } from "vitest";
import { DEMO_DATASET } from "../../../data/index.js";
import {
  buildCreateOrderOptions,
  buildDemoCreateOrderOptions,
  createOrderSource,
  createOrderDefaults,
  createOrderFormSchema,
  buildOrderReview,
  CreateOrderOptionsError,
} from "./model/index.js";
import type { CreateOrderFormValues } from "./model/types.js";

const options = buildDemoCreateOrderOptions();
const schema = createOrderFormSchema(options);

/** A fully valid form value set. */
function validValues(): CreateOrderFormValues {
  const client = options.clients[0]!;
  const provider = options.providers.find((p) => p.clientId === client.id)!;
  return {
    ...createOrderDefaults(options),
    patientId: options.patients[0]!.id,
    clientId: client.id,
    referringProviderId: provider.id,
    collectionSiteId: options.collectionSites[0]!.id,
    priority: "routine",
    testDefinitionIds: options.testDefinitions.slice(0, 2).map((t) => t.id),
  };
}

describe("create order options + schema", () => {
  it("1. resolves patients/clients/providers/sites/tests/panels", () => {
    expect(options.patients.length).toBe(DEMO_DATASET.demoPatients.length);
    expect(options.providers.length).toBe(
      DEMO_DATASET.referringProviders.length,
    );
    expect(options.collectionSites.length).toBe(3);
    expect(options.testDefinitions.length).toBe(18);
    expect(options.panels.length).toBe(4);
    // Only clients with a provider are offered (no dead-ends).
    expect(
      options.clients.every((c) =>
        options.providers.some((p) => p.clientId === c.id),
      ),
    ).toBe(true);
  });

  it("2. patient options carry only allowed fictional fields", () => {
    expect(Object.keys(options.patients[0]!).sort()).toEqual(
      ["administrativeSex", "dateOfBirth", "displayName", "id"].sort(),
    );
    expect(JSON.stringify(options.patients)).not.toMatch(/MRN-DEMO|insurance/i);
  });

  it("3. broken required relationships fail with a controlled error", () => {
    const src = createOrderSource();
    expect(() =>
      buildCreateOrderOptions({ ...src, organization: undefined }),
    ).toThrow(CreateOrderOptionsError);
    expect(() => buildCreateOrderOptions({ ...src, departments: [] })).toThrow(
      CreateOrderOptionsError,
    );
  });

  it("4. defaults are neutral and deterministic", () => {
    const d = createOrderDefaults(options);
    expect(d.patientId).toBe("");
    expect(d.clientId).toBe("");
    expect(d.referringProviderId).toBe("");
    expect(d.testDefinitionIds).toEqual([]);
    expect(d.priority).toBe("routine");
    expect(d.destinationFacilityId).toBe(options.destinationFacility.id);
    expect(d.requestedCollectionDate).toBe("2026-07-21");
    expect(d.requestedCollectionTime).toBe("09:30");
  });

  it("5-14. schema validation", () => {
    const v = validValues();
    expect(schema.safeParse(v).success).toBe(true); // 14
    expect(schema.safeParse({ ...v, patientId: "" }).success).toBe(false); // 5
    expect(schema.safeParse({ ...v, clientId: "" }).success).toBe(false); // 6
    const other = options.providers.find((p) => p.clientId !== v.clientId)!;
    expect(
      schema.safeParse({ ...v, referringProviderId: other.id }).success,
    ).toBe(false); // 7
    expect(schema.safeParse({ ...v, referringProviderId: "" }).success).toBe(
      false,
    ); // 8
    expect(schema.safeParse({ ...v, testDefinitionIds: [] }).success).toBe(
      false,
    ); // 9
    const dup = v.testDefinitionIds[0]!;
    expect(
      schema.safeParse({ ...v, testDefinitionIds: [dup, dup] }).success,
    ).toBe(false); // 10
    expect(
      schema.safeParse({ ...v, testDefinitionIds: ["TST-NOPE"] }).success,
    ).toBe(false); // 11
    expect(
      schema.safeParse({ ...v, requestedCollectionDate: "bad" }).success,
    ).toBe(false); // 12
    expect(
      schema.safeParse({ ...v, requestedCollectionTime: "99" }).success,
    ).toBe(false); // 12
    expect(
      schema.safeParse({ ...v, clinicalNote: "x".repeat(400) }).success,
    ).toBe(false); // 13
    expect(
      schema.safeParse({ ...v, collectionInstructions: "y".repeat(400) })
        .success,
    ).toBe(false); // 13
  });

  it("15. panel member ids are all valid catalog tests (dedup done in UI)", () => {
    const testIds = new Set(options.testDefinitions.map((t) => t.id));
    for (const panel of options.panels)
      expect(panel.testDefinitionIds.every((id) => testIds.has(id))).toBe(true);
  });

  it("16/17. building is deterministic and does not mutate the source", () => {
    const src = createOrderSource();
    const before = JSON.stringify({
      patients: src.demoPatients,
      tests: src.testDefinitions,
    });
    buildCreateOrderOptions(src);
    expect(
      JSON.stringify({
        patients: src.demoPatients,
        tests: src.testDefinitions,
      }),
    ).toBe(before);
    expect(buildDemoCreateOrderOptions()).toEqual(
      buildDemoCreateOrderOptions(),
    );
  });

  it("review groups selected tests by department", () => {
    const rev = buildOrderReview(validValues(), options);
    expect(rev.testCount).toBe(2);
    expect(rev.testsByDepartment.length).toBeGreaterThan(0);
    expect(rev.patient?.displayName).toBeTruthy();
  });
});
