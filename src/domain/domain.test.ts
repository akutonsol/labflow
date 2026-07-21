import { describe, it, expect } from "vitest";
import {
  OrganizationSchema,
  FacilitySchema,
  DepartmentSchema,
  CollectionSiteSchema,
  StaffUserSchema,
  ClientSchema,
  ReferringProviderSchema,
  DemoPatientSchema,
  TestDefinitionSchema,
  TestPanelSchema,
  ReferenceRangeSchema,
  OrderSchema,
  OrderedTestSchema,
  SpecimenSchema,
  AliquotSchema,
  WorkItemSchema,
  ResultSchema,
  ResultValueSchema,
  ReportSchema,
  QualityControlRunSchema,
  ControlLotSchema,
  EquipmentSchema,
  MaintenanceRecordSchema,
  InventoryItemSchema,
  ReagentLotSchema,
  OrderIdSchema,
  SpecimenIdSchema,
  IsoDateSchema,
  IsoDateTimeSchema,
} from "./index.js";
import type { z } from "zod";

const dt = "2026-07-21T09:30:00-05:00";
const addr = {
  line1: "1 Demo Way",
  city: "Demo City",
  region: "DS",
  postalCode: "00000",
  country: "Demoland",
};

/** One minimal valid example per entity schema. */
const EXAMPLES: ReadonlyArray<[string, z.ZodType, unknown]> = [
  [
    "Organization",
    OrganizationSchema,
    {
      id: "ORG-DEMO-001",
      name: "Northstar Diagnostics",
      code: "NSD",
      primaryFacilityId: "FAC-DEMO-001",
      facilityIds: ["FAC-DEMO-001"],
    },
  ],
  [
    "Facility",
    FacilitySchema,
    {
      id: "FAC-DEMO-001",
      organizationId: "ORG-DEMO-001",
      name: "Northstar Central Laboratory",
      code: "NCL",
      type: "central-laboratory",
      address: addr,
      timezone: "America/Chicago",
      departmentIds: ["DEP-DEMO-001"],
      active: true,
    },
  ],
  [
    "Department",
    DepartmentSchema,
    {
      id: "DEP-DEMO-001",
      facilityId: "FAC-DEMO-001",
      name: "Hematology",
      code: "HEM",
      discipline: "hematology",
      active: true,
    },
  ],
  [
    "CollectionSite",
    CollectionSiteSchema,
    {
      id: "SITE-DEMO-RIVERSIDE",
      organizationId: "ORG-DEMO-001",
      name: "Riverside Collection Center",
      code: "RVS",
      address: addr,
      timezone: "America/Chicago",
      operatingStatus: "open",
      active: true,
    },
  ],
  [
    "StaffUser",
    StaffUserSchema,
    {
      id: "USR-DEMO-001",
      displayName: "Dr. Maya Chen",
      initials: "MC",
      role: "laboratory-director",
      departmentIds: [],
      facilityIds: ["FAC-DEMO-001"],
      active: true,
    },
  ],
  [
    "Client",
    ClientSchema,
    {
      id: "CLT-DEMO-001",
      organizationName: "Downtown Clinic",
      code: "DTC",
      type: "clinic",
      active: true,
    },
  ],
  [
    "ReferringProvider",
    ReferringProviderSchema,
    {
      id: "PRV-DEMO-001",
      displayName: "Dr. Sam Rivera",
      clientId: "CLT-DEMO-001",
      active: true,
    },
  ],
  [
    "DemoPatient",
    DemoPatientSchema,
    {
      id: "PT-DEMO-0042",
      displayName: "Demo Patient 42",
      dateOfBirth: "1990-05-14",
      administrativeSex: "female",
    },
  ],
  [
    "TestDefinition",
    TestDefinitionSchema,
    {
      id: "TST-DEMO-HGB",
      code: "HGB",
      name: "Hemoglobin",
      shortName: "Hgb",
      departmentId: "DEP-DEMO-001",
      specimenTypes: ["whole-blood"],
      resultKind: "numeric",
      defaultUnit: "g/dL",
      turnaroundTargetMinutes: 60,
      active: true,
    },
  ],
  [
    "TestPanel",
    TestPanelSchema,
    {
      id: "PNL-DEMO-CBC",
      code: "CBC",
      name: "Complete Blood Count",
      testDefinitionIds: ["TST-DEMO-HGB"],
      active: true,
    },
  ],
  [
    "ReferenceRange",
    ReferenceRangeSchema,
    {
      id: "REF-DEMO-HGB-F",
      testDefinitionId: "TST-DEMO-HGB",
      applicabilitySex: "female",
      lowerBound: 12,
      upperBound: 15.5,
      unit: "g/dL",
      displayText: "12.0–15.5 g/dL",
      active: true,
    },
  ],
  [
    "Order",
    OrderSchema,
    {
      id: "ORD-DEMO-01042",
      orderNumber: "N-01042",
      patientId: "PT-DEMO-0042",
      clientId: "CLT-DEMO-001",
      referringProviderId: "PRV-DEMO-001",
      collectionSiteId: "SITE-DEMO-RIVERSIDE",
      destinationFacilityId: "FAC-DEMO-001",
      priority: "routine",
      status: "received",
      orderedAt: dt,
      orderedTestIds: ["OTS-DEMO-001"],
      specimenIds: ["SPC-DEMO-009331"],
      createdById: "USR-DEMO-001",
    },
  ],
  [
    "OrderedTest",
    OrderedTestSchema,
    {
      id: "OTS-DEMO-001",
      orderId: "ORD-DEMO-01042",
      testDefinitionId: "TST-DEMO-HGB",
      status: "queued",
      priority: "routine",
      orderedAt: dt,
    },
  ],
  [
    "Specimen",
    SpecimenSchema,
    {
      id: "SPC-DEMO-009331",
      accessionNumber: "ACC-DEMO-004120",
      orderId: "ORD-DEMO-01042",
      patientId: "PT-DEMO-0042",
      specimenType: "whole-blood",
      containerType: "edta-tube",
      status: "accessioned",
      integrity: "acceptable",
      collectionSiteId: "SITE-DEMO-RIVERSIDE",
      destinationFacilityId: "FAC-DEMO-001",
      departmentId: "DEP-DEMO-001",
      aliquotIds: [],
      orderedTestIds: ["OTS-DEMO-001"],
    },
  ],
  [
    "Aliquot",
    AliquotSchema,
    {
      id: "ALQ-DEMO-001",
      parentSpecimenId: "SPC-DEMO-009331",
      label: "A1",
      departmentId: "DEP-DEMO-001",
      status: "created",
      createdAt: dt,
      orderedTestIds: ["OTS-DEMO-001"],
    },
  ],
  [
    "WorkItem",
    WorkItemSchema,
    {
      id: "WRK-DEMO-051820",
      orderedTestId: "OTS-DEMO-001",
      specimenId: "SPC-DEMO-009331",
      departmentId: "DEP-DEMO-001",
      priority: "routine",
      status: "queued",
      queuedAt: dt,
    },
  ],
  [
    "Result",
    ResultSchema,
    {
      id: "RES-DEMO-078210",
      orderedTestId: "OTS-DEMO-001",
      workItemId: "WRK-DEMO-051820",
      testDefinitionId: "TST-DEMO-HGB",
      specimenId: "SPC-DEMO-009331",
      value: { kind: "numeric", value: 13.9, unit: "g/dL" },
      interpretation: "normal",
      status: "pending",
    },
  ],
  [
    "Report",
    ReportSchema,
    {
      id: "RPT-DEMO-001",
      orderId: "ORD-DEMO-01042",
      resultIds: ["RES-DEMO-078210"],
      status: "draft",
      version: 1,
    },
  ],
  [
    "QualityControlRun",
    QualityControlRunSchema,
    {
      id: "QC-DEMO-002145",
      equipmentId: "EQP-DEMO-014",
      departmentId: "DEP-DEMO-001",
      controlLotId: "CTL-DEMO-001",
      scheduledAt: dt,
      status: "scheduled",
      targetDisplay: "5.0 ± 0.3 mmol/L",
    },
  ],
  [
    "ControlLot",
    ControlLotSchema,
    {
      id: "CTL-DEMO-001",
      lotNumber: "CL-0087",
      name: "Chemistry Control L2",
      manufacturer: "Demo Controls Inc.",
      receivedAt: dt,
      expiresAt: dt,
      status: "in-stock",
      testDefinitionIds: ["TST-DEMO-HGB"],
    },
  ],
  [
    "Equipment",
    EquipmentSchema,
    {
      id: "EQP-DEMO-014",
      name: "Chemistry Analyzer 1",
      model: "CX-9",
      manufacturer: "Demo Instruments",
      serialNumber: "SN-0001",
      facilityId: "FAC-DEMO-001",
      departmentId: "DEP-DEMO-001",
      status: "online",
      active: true,
    },
  ],
  [
    "MaintenanceRecord",
    MaintenanceRecordSchema,
    {
      id: "MNT-DEMO-001",
      equipmentId: "EQP-DEMO-014",
      type: "preventive",
      scheduledAt: dt,
      status: "scheduled",
    },
  ],
  [
    "InventoryItem",
    InventoryItemSchema,
    {
      id: "INV-DEMO-001",
      name: "CBC Reagent Pack",
      code: "RGT-CBC",
      category: "reagent",
      facilityId: "FAC-DEMO-001",
      status: "in-stock",
      quantityOnHand: 12,
      reorderLevel: 4,
      unitOfMeasure: "pack",
      reagentLotIds: ["LOT-DEMO-0087"],
      active: true,
    },
  ],
  [
    "ReagentLot",
    ReagentLotSchema,
    {
      id: "LOT-DEMO-0087",
      inventoryItemId: "INV-DEMO-001",
      lotNumber: "L-0087",
      manufacturer: "Demo Reagents",
      receivedAt: dt,
      expiresAt: dt,
      quantityRemaining: 8,
      status: "in-stock",
    },
  ],
];

describe("entity schemas", () => {
  it.each(EXAMPLES)("accepts a minimal valid %s", (_name, schema, value) => {
    expect(schema.safeParse(value).success).toBe(true);
  });

  it("parses each entity independently (no repository graph required)", () => {
    // Parsing an Order does not require its specimens/results to exist.
    expect(
      OrderSchema.safeParse(EXAMPLES.find((e) => e[0] === "Order")![2]).success,
    ).toBe(true);
  });
});

describe("identifier validation", () => {
  it("rejects malformed identifiers at the schema boundary", () => {
    expect(OrderIdSchema.safeParse("ORD-DEMO-01042").success).toBe(true);
    expect(OrderIdSchema.safeParse("ORDER-1").success).toBe(false);
    expect(OrderIdSchema.safeParse("SPC-DEMO-1").success).toBe(false);
    expect(SpecimenIdSchema.safeParse("").success).toBe(false);
  });

  it("rejects an entity carrying a wrong-prefixed id", () => {
    const bad = {
      ...(EXAMPLES.find((e) => e[0] === "Order")![2] as object),
      id: "XORD-1",
    };
    expect(OrderSchema.safeParse(bad).success).toBe(false);
  });
});

describe("date validation", () => {
  it("accepts well-formed ISO dates and date-times", () => {
    expect(IsoDateSchema.safeParse("2026-07-21").success).toBe(true);
    expect(
      IsoDateTimeSchema.safeParse("2026-07-21T09:30:00-05:00").success,
    ).toBe(true);
    expect(IsoDateTimeSchema.safeParse("2026-07-21T09:30Z").success).toBe(true);
  });

  it("rejects malformed or impossible ISO dates/date-times", () => {
    for (const bad of [
      "2026-13-01",
      "2026-02-30",
      "not-a-date",
      "2026/07/21",
      "20260721",
    ]) {
      expect(IsoDateSchema.safeParse(bad).success).toBe(false);
    }
    for (const bad of [
      "2026-07-21 09:30",
      "2026-07-21T25:00",
      "2026-07-21T09:61",
      "2026-02-30T00:00",
    ]) {
      expect(IsoDateTimeSchema.safeParse(bad).success).toBe(false);
    }
  });
});

describe("result value discriminated union", () => {
  it("parses numeric, textual, and qualitative values", () => {
    expect(
      ResultValueSchema.safeParse({
        kind: "numeric",
        value: 5.4,
        unit: "mmol/L",
      }).success,
    ).toBe(true);
    expect(
      ResultValueSchema.safeParse({
        kind: "textual",
        value: "No growth after 48h",
      }).success,
    ).toBe(true);
    expect(
      ResultValueSchema.safeParse({ kind: "qualitative", value: "Positive" })
        .success,
    ).toBe(true);
  });

  it("rejects invalid variants", () => {
    expect(
      ResultValueSchema.safeParse({ kind: "other", value: 1 }).success,
    ).toBe(false);
    expect(
      ResultValueSchema.safeParse({ kind: "numeric", value: "high" }).success,
    ).toBe(false);
    expect(
      ResultValueSchema.safeParse({
        kind: "numeric",
        value: Number.POSITIVE_INFINITY,
      }).success,
    ).toBe(false);
  });
});
